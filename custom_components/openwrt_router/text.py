"""The name of each node, changeable from Home Assistant."""

from __future__ import annotations

from functools import partial
from typing import Any

from homeassistant.components.text import TextEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .api import node_name
from .coordinator import OpenWrtCoordinator
from .entity import ModemEntity, NodeEntity, has_modem
from .glinet import BAND_GROUPS, GlinetError, parse_bands


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    coordinator: OpenWrtCoordinator = entry.runtime_data
    entities: list[TextEntity] = [
        NodeNameText(coordinator, node_id) for node_id in coordinator.data["nodes"]
    ]
    if has_modem(coordinator) and coordinator.data["glinet"]["modem"]["bands"]:
        supported = coordinator.data["glinet"]["modem"]["bands"]["supported"]
        entities += [BandsText(coordinator, group) for group in BAND_GROUPS if supported[group]]
    async_add_entities(entities)


class BandsText(ModemEntity, TextEntity):
    """The bands the modem may use, as numbers with commas between them."""

    _attr_entity_category = EntityCategory.CONFIG
    _attr_native_max = 200

    def __init__(self, coordinator: OpenWrtCoordinator, group: str) -> None:
        key = {"LTE": "bands_lte", "NR-NSA": "bands_nsa", "NR-SA": "bands_sa"}[group]
        super().__init__(coordinator, key)
        self._group = group
        self._attr_translation_key = key

    @property
    def _bands(self) -> dict[str, Any]:
        return self.modem.get("bands") or {"chosen": {}, "supported": {}}

    @property
    def native_value(self) -> str:
        return ", ".join(str(b) for b in self._bands["chosen"].get(self._group) or [])

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"supported": self._bands["supported"].get(self._group)}

    async def async_set_value(self, value: str) -> None:
        try:
            bands = parse_bands(value, self._bands["supported"].get(self._group) or [])
        except GlinetError as err:
            raise HomeAssistantError(str(err)) from err
        await self.coordinator.async_run(
            partial(self.coordinator.api.glinet.set_bands, bands={self._group: bands})
        )


class NodeNameText(NodeEntity, TextEntity):
    """The node's own name, the one its web page and the app show too."""

    _attr_translation_key = "node_name"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_native_min = 1
    _attr_native_max = 63

    def __init__(self, coordinator: OpenWrtCoordinator, node_id: str) -> None:
        super().__init__(coordinator, node_id, "name")

    @property
    def native_value(self) -> str | None:
        node = self.node
        return node["name"] if node else None

    async def async_set_value(self, value: str) -> None:
        name = node_name(value)
        if not name:
            raise HomeAssistantError("A name needs at least one letter or digit")
        # The coordinator carries the new name to the device and its entities.
        await self.coordinator.async_run(self.coordinator.api.rename_node, self._node_id, name)
