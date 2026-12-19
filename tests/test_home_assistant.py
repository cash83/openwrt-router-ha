"""The whole integration inside Home Assistant, against the fake GL.iNet router.

Needs pytest-homeassistant-custom-component; without it these are skipped.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")

# Before Home Assistant's own test folder of the same name gets in the way.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import custom_components.openwrt_router  # noqa: E402, F401

from homeassistant import config_entries  # noqa: E402
from homeassistant.const import STATE_UNAVAILABLE  # noqa: E402
from homeassistant.exceptions import HomeAssistantError  # noqa: E402
from homeassistant.helpers import entity_registry as er  # noqa: E402
from homeassistant.setup import async_setup_component  # noqa: E402

from test_glinet import PASSWORD, Router, router  # noqa: E402, F401

DOMAIN = "openwrt_router"

UBUS = {
    "system.board": {"hostname": "GL-X3000", "model": "GL.iNet GL-X3000",
                     "release": {"distribution": "OpenWrt", "version": "21.02-SNAPSHOT"}},
    "system.info": {"uptime": 3600, "load": [32768, 0, 0], "localtime": 1794565502,
                    "memory": {"total": 200, "available": 50}},
    "network.device.status": {"macaddr": "94:83:c4:00:00:01",
                              "statistics": {"rx_bytes": 1048576, "tx_bytes": 1048576}},
    "network.interface.dump": {"interface": [
        {"interface": "wan", "up": False},
        {"interface": "modem_0001_s1", "up": True, "uptime": 60, "l3_device": "rmnet_mhi0",
         "ipv4-address": [{"address": "10.1.2.3", "mask": 24}],
         "route": [{"target": "0.0.0.0", "mask": 0, "nexthop": "10.1.2.1"}]},
        {"interface": "lan", "up": True, "l3_device": "br-lan",
         "ipv4-address": [{"address": "192.168.1.1", "mask": 24}]}]},
}


@pytest.fixture(autouse=True)
def _allow(enable_custom_integrations: Any, socket_enabled: Any) -> None:
    """Load this repository's integration, and let it reach the fake router."""


@pytest.fixture
async def ready(hass: Any, router: Router, monkeypatch: Any) -> None:  # noqa: F811
    """The fake router answering on ubus too, and the parts of Home Assistant the page needs."""
    router.ubus = dict(UBUS)
    monkeypatch.setattr(
        "custom_components.openwrt_router.api.OpenWrtApi._external_ip", lambda self, wan_ip: None)
    hass.config.components.add("frontend")
    assert await async_setup_component(hass, "http", {})
    assert await async_setup_component(hass, "websocket_api", {})


@pytest.fixture
async def entry(hass: Any, router: Router, ready: None) -> Any:  # noqa: F811
    form = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    made = await hass.config_entries.flow.async_configure(
        form["flow_id"], {"host": router.base, "username": "root", "password": PASSWORD})
    await hass.async_block_till_done()
    assert made["type"] == "create_entry", made
    assert made["result"].state is config_entries.ConfigEntryState.LOADED
    yield made["result"]
    await hass.config_entries.async_unload(made["result"].entry_id)
    await hass.async_block_till_done()


def _id(hass: Any, platform: str, key: str) -> str:
    found = [e.entity_id for e in er.async_get(hass).entities.values()
             if e.platform == DOMAIN and e.domain == platform and e.unique_id.endswith(key)]
    assert len(found) == 1, (platform, key, found, sorted(
        e.unique_id for e in er.async_get(hass).entities.values() if e.domain == platform))
    return found[0]


def _state(hass: Any, platform: str, key: str) -> Any:
    return hass.states.get(_id(hass, platform, key))


async def _do(hass: Any, domain: str, service: str, data: dict[str, Any]) -> None:
    await hass.services.async_call(domain, service, data, blocking=True)


async def test_the_router_is_set_up_with_everything_it_offers(hass: Any, entry: Any) -> None:
    assert entry.data["glinet"] is True
    shown = {
        ("sensor", "modem_operator"): "VERY",
        ("sensor", "plugin_updates"): "2",
        ("sensor", "storage_free"): "1.5",
        ("switch", "service_nas_samba"): "on",
        ("switch", "service_goodpas"): "off",
        ("sensor", "modem_technology"): "5G NSA",
        ("sensor", "modem_bands"): "B20 + n78 + n78",
        ("sensor", "modem_bandwidth"): "90",
        ("sensor", "modem_signal"): "100",
        ("sensor", "modem_rsrp"): "-58",
        ("sensor", "modem_rsrp_5g"): "-78",
        ("sensor", "sms_unread"): "1",
        ("sensor", "sms_last"): "4155",
        ("sensor", "gl_fan_speed"): "1800",
        ("sensor", "gl_temperature"): "51",
        ("binary_sensor", "modem_connected"): "on",
        ("switch", "modem_enabled"): "on",
        ("switch", "band_lock"): "off",
        ("switch", "sim_failover"): "off",
        ("switch", "service_adguard"): "off",
        ("switch", "service_tailscale"): "on",
        ("switch", "tunnel_7"): "off",
        ("switch", "guest_2g"): "off",
        ("select", "network_mode"): "Auto",
        ("select", "active_sim"): "SIM 1 (VERY)",
        ("text", "bands_lte"): "1, 3, 7, 20",
        ("number", "fan_starts_at"): "75",
        ("update", "firmware_update"): "on",
    }
    wrong = {k: _state(hass, *k).state for k, v in shown.items() if _state(hass, *k).state != v}
    assert wrong == {}
    assert float(_state(hass, "sensor", "sim1_data").state) == pytest.approx(37.147, abs=0.01)


async def test_changes_reach_the_router(hass: Any, entry: Any, router: Router) -> None:  # noqa: F811
    async def last(domain: str, service: str, platform: str, key: str, **data: Any) -> tuple[str, dict]:
        await _do(hass, domain, service, {"entity_id": _id(hass, platform, key), **data})
        return router.changes[-1]

    assert (await last("select", "select_option", "select", "network_mode", option="4G"))[1][
        "network_mode"] == "LTE"
    assert (await last("text", "set_value", "text", "bands_lte", value="3, 20"))[1][
        "band_list"]["LTE"] == [3, 20]
    assert (await last("select", "select_option", "select", "active_sim", option="SIM 2"))[1][
        "current_sim"] == 2
    assert (await last("switch", "turn_off", "switch", "modem_enabled"))[0] == "modem.disconnect"
    assert (await last("switch", "turn_on", "switch", "service_adguard"))[0] == "adguardhome.set_config"
    assert (await last("number", "set_value", "number", "fan_starts_at", value=80)) == (
        "fan.set_config", {"temperature": 80})
    assert (await last("button", "press", "button", "modem_restart"))[0] == "modem.reboot_modem"
    assert (await last("switch", "turn_on", "switch", "guest_2g"))[1]["iface_name"] == "wlan3"
    await _do(hass, DOMAIN, "send_sms", {"number": "+391234567890", "text": "prova"})
    assert router.changes[-1][0] == "modem.send_sms"
    await _do(hass, DOMAIN, "set_bands", {"mode": "AUTO", "lte": "tutte", "nr_nsa": "n78"})
    assert router.changes[-1][1]["band_list"] == {"LTE": [1, 3, 7, 20], "NR-NSA": [78], "NR-SA": [28, 78]}
    await _do(hass, DOMAIN, "limit_client", {"mac": "AA:BB:CC:00:00:09", "down": 8})
    assert router.changes[-1][0] == "qos.set_speed_limit_rule"
    sent = len(router.changes)
    with pytest.raises(HomeAssistantError):
        await last("text", "set_value", "text", "bands_lte", value="99")
    assert len(router.changes) == sent


async def test_a_new_message_fires_one_event(hass: Any, entry: Any, router: Router) -> None:  # noqa: F811
    heard: list[dict] = []
    hass.bus.async_listen("openwrt_router_sms_received", lambda event: heard.append(event.data))
    coordinator = entry.runtime_data
    await coordinator.async_refresh()
    assert heard == []
    router.replies["modem.get_sms_list"]["list"].append(
        {"name": "d", "status": 0, "phone_number": "+39000", "body": "ciao", "date": "26-12-19 12:00:00"})
    coordinator.api.glinet._changed("modem")
    await coordinator.async_refresh()
    await coordinator.async_refresh()
    await hass.async_block_till_done()
    assert [(m["from"], m["body"]) for m in heard] == [("+39000", "ciao")]
    assert _state(hass, "sensor", "sms_last").attributes["body"] == "ciao"


async def test_wifi_goes_through_the_panel(hass: Any, entry: Any, router: Router) -> None:  # noqa: F811
    main = entry.runtime_data.main
    assert main["radios"]["2g"]["ssid"] == "casa"
    assert entry.runtime_data.data["network"]["wan_ip"] == "10.1.2.3"
    switch = next(e.entity_id for e in er.async_get(hass).entities.values()
                  if e.domain == "switch" and e.translation_key == "wifi_enabled")
    await _do(hass, "switch", "turn_off", {"entity_id": switch})
    assert router.changes[-1] == ("wifi.set_config", {"iface_name": "wlan1", "init": True, "enabled": False})
    assert not [e for e in er.async_get(hass).entities.values() if e.translation_key == "wifi_isolate"]


async def test_losing_the_glinet_side_keeps_the_rest(hass: Any, entry: Any, router: Router) -> None:  # noqa: F811
    def broken() -> None:
        raise OSError("giù")

    entry.runtime_data.api.glinet.collect = broken
    await entry.runtime_data.async_refresh()
    await hass.async_block_till_done()
    assert _state(hass, "sensor", "modem_operator").state == STATE_UNAVAILABLE
    assert entry.runtime_data.last_update_success is True


async def test_a_wrong_password_is_reported(hass: Any, router: Router, ready: None) -> None:  # noqa: F811
    form = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    again = await hass.config_entries.flow.async_configure(
        form["flow_id"], {"host": router.base, "username": "root", "password": "sbagliata"})
    assert again["errors"] == {"base": "invalid_auth"}
    assert router.logins == 0
