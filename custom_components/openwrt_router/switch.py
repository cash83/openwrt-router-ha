"""Switches: lights of each node, Wi-Fi on/off for the network, client access."""

from __future__ import annotations

from functools import partial
from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .api import BAND_LABEL
from .controls import bands
from .coordinator import OpenWrtCoordinator
from .entity import (
    ClientEntity, GlinetEntity, ModemEntity, NodeEntity, has_modem, tracked_clients,
)

_RADIO_SWITCHES = (
    ("enabled", "wifi_enabled", None),
    ("hidden", "wifi_hidden", EntityCategory.CONFIG),
    ("isolate", "wifi_isolate", EntityCategory.CONFIG),
)


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    coordinator: OpenWrtCoordinator = entry.runtime_data
    data = coordinator.data
    entities: list[SwitchEntity] = [
        LedSwitch(coordinator, node_id)
        for node_id, node in data["nodes"].items()
        if node.get("leds") is not None
    ]
    entities += [
        NodeServiceSwitch(coordinator, node_id, key)
        for node_id, node in data["nodes"].items()
        for key in node.get("services") or {}
    ]
    radios = data["nodes"][data["main"]]["radios"]
    for band in bands(data):
        entities += [
            RadioSwitch(coordinator, band, setting, key, category)
            for setting, key, category in _RADIO_SWITCHES
            if setting in radios[band]
        ]
        if radios[band].get("guest"):
            entities.append(GuestWifiSwitch(coordinator, band))
    glinet = data.get("glinet") or {}
    if has_modem(coordinator):
        modem = glinet["modem"]
        entities.append(CellularSwitch(coordinator))
        if modem["bands"]:
            entities.append(BandLockSwitch(coordinator))
        if modem["failover"] is not None and len(modem["sims"]) > 1:
            entities.append(SimFailoverSwitch(coordinator))
    entities += [ServiceSwitch(coordinator, key) for key in glinet.get("services") or {}]
    entities += [TunnelSwitch(coordinator, tunnel) for tunnel in glinet.get("tunnels") or []]
    for mac in tracked_clients(coordinator):
        name = (data["clients"].get(mac) or {}).get("name") or mac
        entities.append(ClientInternetSwitch(coordinator, mac, name))
    async_add_entities(entities)


class LedSwitch(NodeEntity, SwitchEntity):
    _attr_translation_key = "leds"
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: OpenWrtCoordinator, node_id: str) -> None:
        super().__init__(coordinator, node_id, "leds")

    @property
    def is_on(self) -> bool | None:
        return (self.node or {}).get("leds")

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.set_leds, self._node_id, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.set_leds, self._node_id, False)


class NodeServiceSwitch(NodeEntity, SwitchEntity):
    """An add-on service of an OpenWrt node, such as Tailscale."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: OpenWrtCoordinator, node_id: str, key: str) -> None:
        super().__init__(coordinator, node_id, f"service_{key}")
        self._key = key
        self._attr_translation_key = f"service_{key}"

    @property
    def is_on(self) -> bool | None:
        return ((self.node or {}).get("services") or {}).get(self._key)

    async def _set(self, enabled: bool) -> None:
        await self.coordinator.async_run(
            self.coordinator.api.set_node_service, self._node_id, self._key, enabled
        )

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self._set(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self._set(False)


class CellularSwitch(ModemEntity, SwitchEntity):
    """Connects and disconnects the active SIM."""

    _attr_translation_key = "cellular"

    def __init__(self, coordinator: OpenWrtCoordinator) -> None:
        super().__init__(coordinator, "enabled")

    @property
    def is_on(self) -> bool | None:
        return self.modem.get("enabled")

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_cellular, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_cellular, False)


class BandLockSwitch(ModemEntity, SwitchEntity):
    """On while the modem may use only the chosen bands."""

    _attr_translation_key = "band_lock"
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: OpenWrtCoordinator) -> None:
        super().__init__(coordinator, "band_lock")

    @property
    def is_on(self) -> bool | None:
        return (self.modem.get("bands") or {}).get("locked")

    async def _set(self, locked: bool) -> None:
        await self.coordinator.async_run(
            partial(self.coordinator.api.glinet.set_bands, locked=locked)
        )

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self._set(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self._set(False)


class SimFailoverSwitch(ModemEntity, SwitchEntity):
    _attr_translation_key = "sim_failover"
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: OpenWrtCoordinator) -> None:
        super().__init__(coordinator, "sim_failover")

    @property
    def is_on(self) -> bool | None:
        return self.modem.get("failover")

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_failover, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_failover, False)


SHARE_LABEL = {"samba": "Samba", "webdav": "WebDAV"}


class ServiceSwitch(GlinetEntity, SwitchEntity):
    """One of the router's add-on services, such as AdGuard Home or Tailscale."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: OpenWrtCoordinator, key: str) -> None:
        super().__init__(coordinator, f"service_{key}")
        self._key = key
        self._attr_translation_key = f"service_{key}"
        if key.startswith("nas_"):
            self._attr_translation_key = "service_nas"
            self._attr_translation_placeholders = {"name": SHARE_LABEL.get(key[4:], key[4:].upper())}

    @property
    def is_on(self) -> bool | None:
        return (self.glinet.get("services") or {}).get(self._key)

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_service, self._key, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_service, self._key, False)


class TunnelSwitch(GlinetEntity, SwitchEntity):
    """A VPN tunnel set up on the router."""

    _attr_translation_key = "vpn_tunnel"

    def __init__(self, coordinator: OpenWrtCoordinator, tunnel: dict[str, Any]) -> None:
        super().__init__(coordinator, f"tunnel_{tunnel['id']}")
        self._tunnel = tunnel["id"]
        self._attr_translation_placeholders = {"name": str(tunnel["name"])}

    @property
    def is_on(self) -> bool | None:
        return next((t["enabled"] for t in self.glinet.get("tunnels") or []
                     if t["id"] == self._tunnel), None)

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_tunnel, self._tunnel, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_tunnel, self._tunnel, False)


class GuestWifiSwitch(GlinetEntity, SwitchEntity):
    _attr_translation_key = "wifi_guest"

    def __init__(self, coordinator: OpenWrtCoordinator, band: str) -> None:
        super().__init__(coordinator, f"guest_{band}")
        self._band = band
        self._attr_translation_placeholders = {"band": BAND_LABEL[band]}

    @property
    def is_on(self) -> bool | None:
        radio = ((self.node or {}).get("radios") or {}).get(self._band) or {}
        return (radio.get("guest") or {}).get("enabled")

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_guest, self._band, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_guest, self._band, False)


class RadioSwitch(NodeEntity, SwitchEntity):
    """A Wi-Fi setting that is kept the same on every node."""

    def __init__(
        self,
        coordinator: OpenWrtCoordinator,
        band: str,
        setting: str,
        key: str,
        category: EntityCategory | None,
    ) -> None:
        super().__init__(coordinator, coordinator.data["main"], f"wifi_{band}_{setting}")
        self._band = band
        self._setting = setting
        self._attr_translation_key = key
        self._attr_translation_placeholders = {"band": BAND_LABEL[band]}
        self._attr_entity_category = category

    @property
    def is_on(self) -> bool | None:
        return (((self.node or {}).get("radios") or {}).get(self._band) or {}).get(self._setting)

    async def _set(self, value: bool) -> None:
        await self.coordinator.async_run(
            self.coordinator.api.set_radio, None, self._band, self._setting, value
        )

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self._set(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self._set(False)


class ClientInternetSwitch(ClientEntity, SwitchEntity):
    """On while the client may reach the internet."""

    _attr_translation_key = "client_internet"

    def __init__(self, coordinator: OpenWrtCoordinator, mac: str, name: str) -> None:
        super().__init__(coordinator, mac, "internet", name)
        self._blocked: bool | None = None

    @property
    def is_on(self) -> bool | None:
        client = self.client
        if client is not None:
            self._blocked = client["blocked"]
        return None if self._blocked is None else not self._blocked

    async def _set(self, allowed: bool) -> None:
        label = (self.client or {}).get("name")
        await self.coordinator.async_run(
            self.coordinator.api.block_client, self._mac, not allowed, label
        )
        self._blocked = not allowed

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self._set(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self._set(False)
