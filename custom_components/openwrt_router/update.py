"""Tells when GL.iNet publishes a newer firmware. Installing it stays on the router's page."""

from __future__ import annotations

from homeassistant.components.update import UpdateDeviceClass, UpdateEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .coordinator import OpenWrtCoordinator
from .entity import GlinetEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    coordinator: OpenWrtCoordinator = entry.runtime_data
    if (coordinator.data.get("glinet") or {}).get("update"):
        async_add_entities([FirmwareUpdate(coordinator)])


class FirmwareUpdate(GlinetEntity, UpdateEntity):
    _attr_translation_key = "firmware"
    _attr_device_class = UpdateDeviceClass.FIRMWARE

    def __init__(self, coordinator: OpenWrtCoordinator) -> None:
        super().__init__(coordinator, "firmware_update")

    @property
    def installed_version(self) -> str | None:
        return (self.glinet.get("update") or {}).get("installed")

    @property
    def latest_version(self) -> str | None:
        return (self.glinet.get("update") or {}).get("latest")
