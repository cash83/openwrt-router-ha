"""Shared base classes: one device per node, one per tracked client."""

from __future__ import annotations

from typing import Any

from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.device_registry import CONNECTION_NETWORK_MAC, DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .api import mac12
from .const import CONF_TRACK_ALL, CONF_TRACKED, DOMAIN
from .coordinator import DEVICES_BY_ID, OpenWrtCoordinator


def _node_fields(node: dict[str, Any]) -> dict[str, Any]:
    return {
        "identifiers": {(DOMAIN, node["id"])},
        "connections": {(CONNECTION_NETWORK_MAC, node["id"].lower())},
        "manufacturer": "OpenWrt",
        "model": node.get("model"),
        "name": node["name"],
        "sw_version": node.get("firmware"),
        "configuration_url": f"http://{node['host']}",
    }


def register_main(coordinator: OpenWrtCoordinator) -> None:
    """Register the main router first: every other device hangs from its device id."""
    dr.async_get(coordinator.hass).async_get_or_create(
        config_entry_id=coordinator.config_entry.entry_id, **_node_fields(coordinator.main)
    )


def _under_main(coordinator: OpenWrtCoordinator) -> dict[str, Any]:
    """The field that hangs a device from the main router."""
    main = coordinator.data["main"]
    if not DEVICES_BY_ID:
        return {"via_device": (DOMAIN, main)}
    device = coordinator.device(main)
    return {} if device is None else {"via_device_id": device.id}


def node_device(coordinator: OpenWrtCoordinator, node: dict[str, Any]) -> DeviceInfo:
    link = {} if node["is_main"] else _under_main(coordinator)
    return DeviceInfo(**_node_fields(node), **link)


def tracked_clients(coordinator: OpenWrtCoordinator) -> list[str]:
    """MAC addresses (12 hex digits) of the clients that get their own device."""
    options = coordinator.config_entry.options
    wanted = {mac12(m) for m in options.get(CONF_TRACKED, [])}
    if options.get(CONF_TRACK_ALL):
        wanted |= set(coordinator.data["clients"])
    return sorted(m for m in wanted if len(m) == 12)


class NodeEntity(CoordinatorEntity[OpenWrtCoordinator]):
    """An entity that belongs to one access point."""

    _attr_has_entity_name = True

    def __init__(self, coordinator: OpenWrtCoordinator, node_id: str, key: str) -> None:
        super().__init__(coordinator)
        self._node_id = node_id
        self._attr_unique_id = f"{mac12(node_id)}_{key}"
        self._attr_device_info = node_device(coordinator, coordinator.data["nodes"][node_id])

    @property
    def node(self) -> dict[str, Any] | None:
        return self.coordinator.data["nodes"].get(self._node_id)

    @property
    def available(self) -> bool:
        node = self.node
        return super().available and node is not None and node["online"]


class GlinetEntity(NodeEntity):
    """An entity fed by the router's own GL.iNet interface."""

    def __init__(self, coordinator: OpenWrtCoordinator, key: str) -> None:
        super().__init__(coordinator, coordinator.data["main"], f"gl_{key}")

    @property
    def glinet(self) -> dict[str, Any]:
        return self.coordinator.data.get("glinet") or {}

    @property
    def available(self) -> bool:
        return super().available and bool(self.glinet)


class ModemEntity(GlinetEntity):
    """An entity of the cellular modem, which gets a device of its own."""

    def __init__(self, coordinator: OpenWrtCoordinator, key: str) -> None:
        super().__init__(coordinator, f"modem_{key}")
        node = coordinator.data["nodes"][self._node_id]
        modem = self.modem
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, f"{node['id']}_modem")},
            manufacturer=modem.get("vendor"),
            model=modem.get("name"),
            name=f"{node['name']} 5G",
            sw_version=modem.get("version"),
            **_under_main(coordinator),
        )

    @property
    def modem(self) -> dict[str, Any]:
        return self.glinet.get("modem") or {}

    @property
    def available(self) -> bool:
        return super().available and bool(self.modem)


def has_modem(coordinator: OpenWrtCoordinator) -> bool:
    return bool((coordinator.data.get("glinet") or {}).get("modem"))


class ClientEntity(CoordinatorEntity[OpenWrtCoordinator]):
    """An entity that belongs to one tracked client."""

    _attr_has_entity_name = True

    def __init__(self, coordinator: OpenWrtCoordinator, mac: str, key: str, name: str) -> None:
        super().__init__(coordinator)
        self._mac = mac12(mac)
        self._attr_unique_id = f"{self._mac}_{key}"
        colon = ":".join(self._mac[i : i + 2] for i in range(0, 12, 2))
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, f"client_{self._mac}")},
            connections={(CONNECTION_NETWORK_MAC, colon)},
            name=name,
            **_under_main(coordinator),
        )

    @property
    def client(self) -> dict[str, Any] | None:
        return self.coordinator.data["clients"].get(self._mac)
