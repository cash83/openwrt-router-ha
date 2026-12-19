"""Polls the routers and hands the snapshot to the entities."""

from __future__ import annotations

import logging
import time
from datetime import timedelta
from typing import Any, Callable

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_SCAN_INTERVAL
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed, HomeAssistantError
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.storage import Store
from homeassistant.util import slugify
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import AuthError, OpenWrtApi
from .const import (
    CONF_NOTIFY,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
    EVENT_NEW_DEVICE,
    EVENT_SMS,
    MAX_SCAN_INTERVAL,
    MIN_SCAN_INTERVAL,
)
from .known import mark_new

_LOGGER = logging.getLogger(__name__)

# Since 2026.8 a device is looked up within its config entry and hung from another
# by device id; the older ways stop working in 2027.8.
DEVICES_BY_ID = hasattr(dr.DeviceRegistry, "async_get_device_by_identifier")


class OpenWrtCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """One coordinator per network (main router plus its nodes)."""

    config_entry: ConfigEntry

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, api: OpenWrtApi) -> None:
        seconds = entry.options.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL)
        seconds = max(MIN_SCAN_INTERVAL, min(MAX_SCAN_INTERVAL, int(seconds)))
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=timedelta(seconds=seconds),
        )
        self.api = api
        self._store: Store[dict[str, float]] = Store(hass, 1, f"{DOMAIN}.{entry.entry_id}.clients")
        self._known: dict[str, float] | None = None
        self._known_loaded = False
        self._messages: set[tuple] | None = None

    async def _async_update_data(self) -> dict[str, Any]:
        try:
            data = await self.hass.async_add_executor_job(self.api.collect)
        except AuthError as err:
            raise ConfigEntryAuthFailed(str(err)) from err
        except Exception as err:  # noqa: BLE001 - any failure is "router unreachable"
            raise UpdateFailed(f"OpenWrt router did not answer: {err}") from err
        await self._async_spot_new(data)
        self._spot_messages(data)
        self._follow_names(data)
        return data

    def device(self, node_id: str) -> dr.DeviceEntry | None:
        """The device registered for a node of this network."""
        devices = dr.async_get(self.hass)
        if DEVICES_BY_ID:
            return devices.async_get_device_by_identifier(
                (DOMAIN, node_id), self.config_entry.entry_id
            )
        return devices.async_get_device(identifiers={(DOMAIN, node_id)})

    def _follow_names(self, data: dict[str, Any]) -> None:
        """Carry a node's new name to its device and to the ids of its entities.

        The name can change from here, from the app or on the router itself, so
        it is checked on every reading. A device the user named by hand, and any
        entity id that no longer starts with the old name, are left alone.
        """
        devices = dr.async_get(self.hass)
        entities = er.async_get(self.hass)
        for node_id, node in data["nodes"].items():
            name = node.get("name")
            device = self.device(node_id)
            if not name or device is None or not device.name or device.name == name:
                continue
            old, new = slugify(device.name), slugify(name)
            devices.async_update_device(device.id, name=name)
            if device.name_by_user or not old or not new or old == new:
                continue
            for entry in er.async_entries_for_device(entities, device.id, True):
                domain, _, object_id = entry.entity_id.partition(".")
                if object_id != old and not object_id.startswith(f"{old}_"):
                    continue
                wanted = f"{domain}.{new}{object_id[len(old):]}"
                if entities.async_get(wanted) is None:
                    entities.async_update_entity(entry.entity_id, new_entity_id=wanted)
            _LOGGER.info("Node %s is now called %s", device.name, name)

    def _spot_messages(self, data: dict[str, Any]) -> None:
        """Fire an event for each text message that was not there a moment ago."""
        sms = (data.get("glinet") or {}).get("sms")
        if sms is None:
            return
        now = {(m["id"], m["date"], m["from"], m["body"]): m for m in sms["received"]}
        for mark, message in now.items():
            if self._messages is not None and mark not in self._messages and message["unread"]:
                self.hass.bus.async_fire(
                    EVENT_SMS,
                    {
                        "entry_id": self.config_entry.entry_id,
                        **{k: message[k] for k in ("id", "from", "body", "date", "slot")},
                    },
                )
        self._messages = set(now)

    async def _async_spot_new(self, data: dict[str, Any]) -> None:
        """Flag clients never seen before, and tell Home Assistant about them."""
        if not self._known_loaded:
            self._known = await self._store.async_load()
            self._known_loaded = True
        first_time = self._known is None
        self._known, arrived = mark_new(data["clients"], self._known, time.time())
        if first_time or arrived:
            self._store.async_delay_save(lambda: self._known or {}, 10)
        for client in arrived:
            self.hass.bus.async_fire(
                EVENT_NEW_DEVICE,
                {
                    "entry_id": self.config_entry.entry_id,
                    "mac": client["mac"],
                    "name": client["name"],
                    "ip": client["ip"],
                    "node": client["node"],
                    "connection": client["connection"],
                },
            )
        service = str(self.config_entry.options.get(CONF_NOTIFY) or "").strip()
        if arrived and service:
            await self._async_notify(service, arrived)

    async def _async_notify(self, service: str, arrived: list[dict[str, Any]]) -> None:
        italian = str(self.hass.config.language or "").startswith("it")
        lines = [
            f"{c['name']} ({c['mac']}) - {c['node']}, {c['connection']}" for c in arrived[:8]
        ]
        if len(arrived) > 8:
            lines.append("…")
        title = (
            ("Nuovo dispositivo in rete" if len(arrived) == 1 else "Nuovi dispositivi in rete")
            if italian
            else ("New device on the network" if len(arrived) == 1 else "New devices on the network")
        )
        domain, _, name = service.removeprefix("notify.").rpartition(".")
        try:
            await self.hass.services.async_call(
                domain or "notify", name, {"title": title, "message": "\n".join(lines)}
            )
        except Exception:  # noqa: BLE001 - a wrong service name must not stop the readings
            _LOGGER.warning("Could not send the new-device notification through %s", service)

    async def async_run(self, action: Callable[..., Any], *args: Any) -> Any:
        """Run a blocking router action, then read the new state."""
        try:
            result = await self.hass.async_add_executor_job(action, *args)
        except Exception as err:  # noqa: BLE001 - shown to the user as is
            raise HomeAssistantError(str(err)) from err
        await self.async_request_refresh()
        return result

    @property
    def main(self) -> dict[str, Any]:
        return self.data["nodes"][self.data["main"]]
