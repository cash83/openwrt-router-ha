"""The temperature at which the router's fan starts."""

from __future__ import annotations

from homeassistant.components.number import NumberDeviceClass, NumberEntity, NumberMode
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory, UnitOfTemperature
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .coordinator import OpenWrtCoordinator
from .entity import GlinetEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    coordinator: OpenWrtCoordinator = entry.runtime_data
    if (coordinator.data.get("glinet") or {}).get("fan"):
        async_add_entities([FanStartNumber(coordinator)])


class FanStartNumber(GlinetEntity, NumberEntity):
    _attr_translation_key = "fan_starts_at"
    _attr_device_class = NumberDeviceClass.TEMPERATURE
    _attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS
    _attr_entity_category = EntityCategory.CONFIG
    _attr_mode = NumberMode.SLIDER
    _attr_native_step = 1

    def __init__(self, coordinator: OpenWrtCoordinator) -> None:
        super().__init__(coordinator, "fan_starts_at")
        fan = self.glinet["fan"]
        self._attr_native_min_value = fan["minimum"]
        self._attr_native_max_value = fan["maximum"]

    @property
    def native_value(self) -> float | None:
        return (self.glinet.get("fan") or {}).get("starts_at")

    async def async_set_native_value(self, value: float) -> None:
        await self.coordinator.async_run(self.coordinator.api.glinet.set_fan, value)
