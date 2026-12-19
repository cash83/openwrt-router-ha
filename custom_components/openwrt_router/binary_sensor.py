"""Connectivity: the internet link, and each node that is not the main router."""

from __future__ import annotations

from homeassistant.components.binary_sensor import BinarySensorDeviceClass, BinarySensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .coordinator import OpenWrtCoordinator
from .entity import GlinetEntity, ModemEntity, NodeEntity, has_modem


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    coordinator: OpenWrtCoordinator = entry.runtime_data
    data = coordinator.data
    entities: list[BinarySensorEntity] = [InternetSensor(coordinator, data["main"])]
    entities += [
        NodeOnlineSensor(coordinator, node_id)
        for node_id, node in data["nodes"].items()
        if not node["is_main"]
    ]
    if has_modem(coordinator):
        entities.append(CellularSensor(coordinator))
    for name in (data.get("glinet") or {}).get("wans") or {}:
        entities.append(WayOutSensor(coordinator, name))
    async_add_entities(entities)


class CellularSensor(ModemEntity, BinarySensorEntity):
    _attr_translation_key = "cellular_connected"
    _attr_device_class = BinarySensorDeviceClass.CONNECTIVITY

    def __init__(self, coordinator: OpenWrtCoordinator) -> None:
        super().__init__(coordinator, "connected")

    @property
    def is_on(self) -> bool:
        return bool(self.modem.get("connected"))


class WayOutSensor(GlinetEntity, BinarySensorEntity):
    """Whether the internet is reached through one of the router's connections."""

    _attr_translation_key = "way_out"
    _attr_device_class = BinarySensorDeviceClass.CONNECTIVITY
    _attr_entity_registry_enabled_default = False

    def __init__(self, coordinator: OpenWrtCoordinator, name: str) -> None:
        super().__init__(coordinator, f"way_out_{name}")
        self._name = name
        self._attr_translation_placeholders = {"name": name}

    @property
    def is_on(self) -> bool | None:
        way = (self.glinet.get("wans") or {}).get(self._name)
        return None if way is None else way["online"]


class InternetSensor(NodeEntity, BinarySensorEntity):
    _attr_translation_key = "internet"
    _attr_device_class = BinarySensorDeviceClass.CONNECTIVITY

    def __init__(self, coordinator: OpenWrtCoordinator, node_id: str) -> None:
        super().__init__(coordinator, node_id, "internet")

    @property
    def is_on(self) -> bool:
        return bool(self.coordinator.data["network"]["wan_up"])


class NodeOnlineSensor(NodeEntity, BinarySensorEntity):
    _attr_translation_key = "node_online"
    _attr_device_class = BinarySensorDeviceClass.CONNECTIVITY

    def __init__(self, coordinator: OpenWrtCoordinator, node_id: str) -> None:
        super().__init__(coordinator, node_id, "online")

    @property
    def available(self) -> bool:
        # Reporting "disconnected" is the whole point, so stay available.
        return self.coordinator.last_update_success and self.node is not None

    @property
    def is_on(self) -> bool:
        return bool((self.node or {}).get("online"))
