"""The app without Home Assistant reads and changes a GL.iNet router as the integration does."""

from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
from pathlib import Path
from typing import Any

import pytest

from test_glinet import CRYPTED, PASSWORD, Router, api, glinet, router, serve  # noqa: F401

pytestmark = pytest.mark.skipif(not shutil.which("node"), reason="needs Node.js 22 or later")

DRIVER = Path(__file__).with_name("app_driver.js")
MAC = "AA:BB:CC:00:00:09"
UBUS = {
    "system.board": {"hostname": "GL-X3000", "model": "GL.iNet GL-X3000",
                     "release": {"distribution": "OpenWrt", "version": "21.02-SNAPSHOT"}},
    "system.info": {"uptime": 3600, "load": [32768, 0, 0], "memory": {"total": 200, "available": 50}},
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

COMMANDS: list[tuple[str, dict[str, Any]]] = [
    ("cellular", {"enabled": False}), ("cellular", {"enabled": True}),
    ("bands", {"mode": "LTE", "bands": {"LTE": [20, 3]}}),
    ("bands", {"mode": "NR5G"}), ("bands", {"locked": False}),
    ("bands", {"bands": {"LTE": [], "NR-NSA": [78], "NR-SA": []}}),
    ("bands", {"bands": {"LTE": [99]}}), ("bands", {"mode": "6G"}),
    ("sim", {"slot": 2}), ("sim", {"slot": 5}), ("failover", {"enabled": True}),
    ("restart_modem", {}), ("send_sms", {"number": "+39 333 000", "text": "ciao"}),
    ("send_sms", {"number": "casa", "text": "ciao"}), ("send_sms", {"number": "4155", "text": ""}),
    ("delete_sms", {"id": "a"}), ("delete_sms", {}),
    ("service", {"service": "adguard", "enabled": True}), ("service", {"service": "tailscale", "enabled": False}),
    ("service", {"service": "goodcloud", "enabled": True}), ("service", {"service": "boh", "enabled": True}),
    ("service", {"service": "wireguard_server", "enabled": True}),
    ("tunnel", {"id": 7, "enabled": True}), ("guest", {"band": "2g", "enabled": True}),
    ("guest", {"band": "5g", "enabled": True}), ("fan", {"temperature": 80}),
    ("limit", {"mac": MAC, "down": 20, "up": 4}), ("limit", {"mac": MAC, "down": 0, "up": 0}),
    ("service", {"service": "nas_dlna", "enabled": True}), ("service", {"service": "nas_ftp", "enabled": True}),
    ("service", {"service": "goodpas", "enabled": True}), ("storage", {}),
    ("eject", {"id": "sda1"}), ("eject", {"id": "sdz9"}), ("plugins", {"search": "nano"}),
    ("install_plugin", {"name": "nano"}), ("install_plugin", {"name": "boh"}),
    ("remove_plugin", {"name": "htop"}), ("remove_plugin", {"name": "base-files"}), ("refresh_plugins", {}),
    ("account", {"service": "tailscale"}), ("account", {"service": "goodcloud"}), ("account", {"service": "tor"}),
    ("zerotier", {"id": "0123456789ABCDEF"}), ("zerotier", {"id": "casa"}),
    *(("settings", {"service": s}) for s in ("dns", "tailscale", "adguard", "casa")),
    *(("configure", {"service": "dns", "values": v}) for v in (
        {"mode": "auto"}, {"force_dns": True}, {"mode": "manual"}, {"other": 1}, {"mode": "proxy"},
        {"mode": "manual", "servers": [" 1.1.1.1", "", "2606:4700:4700::1111", "9.9.9.9#53"]},
        *({"mode": "manual", "servers": s} for s in (
            ["1.1.1.300"], ["casa"], ["01.1.1.1"], ["1.1.1"], ["::1"], ["1.1.1.1", "1::2::3"], ["1.1.1.1#"],
            ["1.1.1.1#70000"], ["1.1.1.1"] * 5, ["1.1.1.1", "fe80::1%1"], "1.1.1.1", ["1.1.1.1", "::ffff:8.8.8.8"])),
        {"mode": "secure", "provider": "cloudflare", "proto": "doh", "server": "cloudflare"},
        {"mode": "secure", "provider": "controld", "proto": "dot", "server": "p0"},
        {"mode": "secure", "provider": "cloudflare", "proto": "doq", "server": "cloudflare"},
        {"mode": "secure", "provider": "nextdns", "proto": "dot", "server": ""})),
    *(("configure", {"service": "tailscale", "values": v}) for v in (
        {"lan_enabled": True}, {"run_exit_node": True}, {"exit_node_ip": "100.64.0.9"}, {"exit_node_ip": "100.64.0.99"},
        {"exit_node_ip": "100.64.0.10"}, {"exit_node_ip": "100.64.0.10", "masq": True}, {"lan_enabled": "1"},
        {"exit_node_ip": "100.64.0.9", "run_exit_node": True}, {"enabled": False})),
    ("configure", {"service": "zerotier", "values": {"lan_enabled": True}}),
    ("constructor", {}),
]
RADIO: list[tuple[str, Any]] = [
    ("enabled", False), ("ssid", " nuova "), ("ssid", ""), ("key", "corta"), ("key", "abbastanza lunga"),
    ("channel", "6"), ("channel", "auto"), ("width", "20"), ("mode", "11n"), ("tx_power", "Low"),
    ("hidden", True), ("isolate", True),
]


def _app(base: str, proof: str, commands: list[dict[str, Any]]) -> dict[str, Any]:
    done = subprocess.run(["node", str(DRIVER), base, proof, json.dumps(commands)],
                          capture_output=True, text=True, encoding="utf-8", timeout=60)
    assert done.returncode == 0, done.stderr
    return json.loads(done.stdout)


def _proof() -> str:
    return hashlib.sha256(f"root:{CRYPTED}:n0".encode()).hexdigest()


def test_the_app_and_the_integration_agree(router: Router, monkeypatch: Any) -> None:  # noqa: F811
    router.ubus = dict(UBUS)
    monkeypatch.setattr(api.OpenWrtApi, "_external_ip", lambda self, wan_ip: None)
    client = api.OpenWrtApi(router.base, "root", PASSWORD)
    assert glinet.attach(client)
    wanted = json.loads(json.dumps(client.collect()))

    outcomes = []

    def attempt(change: Any) -> None:
        try:
            change()
            outcomes.append(True)
        except (glinet.GlinetError, ValueError, TypeError):
            outcomes.append(False)

    for action, args in COMMANDS:
        attempt(lambda: client.glinet.perform(action, dict(args)))  # noqa: B023
    for setting, value in RADIO:
        attempt(lambda: client.glinet.set_radio("2g", setting, value))  # noqa: B023
    for blocked in (True, False):
        attempt(lambda: client.glinet.block_client(MAC, blocked))  # noqa: B023
    attempt(lambda: client.glinet.set_led(False))
    expected = list(router.changes)
    router.changes.clear()

    main = wanted["main"]
    said = _app(router.base, _proof(), [
        *({"type": "openwrt_router/glinet", "action": a, "args": args} for a, args in COMMANDS),
        *({"type": "openwrt_router/action", "action": "radio", "node": main, "band": "2g", "setting": s, "value": v}
          for s, v in RADIO),
        *({"type": "openwrt_router/action", "action": "block", "mac": MAC, "value": v} for v in (True, False)),
        {"type": "openwrt_router/action", "action": "leds", "node": main, "value": False},
    ])
    assert said["accepted"] and said["glinet"]
    assert said["data"]["glinet"] == wanted["glinet"]
    assert said["data"]["main"] == main
    assert said["data"]["network"] == wanted["network"]
    assert said["data"]["nodes"][main]["radios"] == wanted["nodes"][main]["radios"]
    key = MAC.replace(":", "").lower()
    ours, theirs = said["data"]["clients"][key], wanted["clients"][key]
    assert {k: ours[k] for k in theirs if k in ours} == {k: theirs[k] for k in theirs if k in ours}
    assert {"down", "up", "used_down", "limit_down", "blocked", "name"} <= set(ours)
    assert [o == "ok" for o in said["outcomes"]] == outcomes, said["outcomes"]
    assert router.changes == expected
    assert said["addresses"] == [*(client.glinet.account_page(s) for s in ("tailscale", "goodcloud")),
                                 *(client.glinet.settings(s) for s in ("dns", "tailscale"))]


def test_a_wrong_password_leaves_the_rest_of_the_app_working(router: Router) -> None:  # noqa: F811
    """GL.iNet's own side refuses, OpenWrt's accepts: the page still shows the network."""
    router.ubus = dict(UBUS)
    said = _app(router.base, "0" * 64, [{"type": "openwrt_router/glinet", "action": "restart_modem", "args": {}}])
    assert said["accepted"] and said["data"]["glinet"] is None
    assert said["data"]["network"]["wan_up"] is True
    assert said["outcomes"][0].startswith("refused")
    assert router.logins == 1 and not router.changes


def _many(routers: list[dict[str, str]], commands: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    done = subprocess.run(["node", str(DRIVER), "--many", json.dumps(routers), json.dumps(commands or [])],
                          capture_output=True, text=True, encoding="utf-8", timeout=60)
    assert done.returncode == 0, done.stderr
    return json.loads(done.stdout)


@pytest.fixture
def second() -> Any:
    """Another router, with an address, a name and a hardware address of its own."""
    with serve() as state:
        state.ubus = json.loads(json.dumps(UBUS))
        state.ubus["system.board"]["hostname"] = "Salotto"
        state.ubus["network.device.status"]["macaddr"] = "94:83:c4:00:00:99"
        yield state


AWAY = "http://127.0.0.1:9"


def test_two_routers_share_the_page(router: Router, second: Router) -> None:  # noqa: F811
    router.ubus = dict(UBUS)
    said = _many(
        [{"host": second.base, "proof": _proof()}, {"host": router.base, "proof": _proof()}],
        [{"type": "openwrt_router/glinet", "entry_id": f"direct:{router.base}", "action": "restart_modem", "args": {}},
         {"type": "openwrt_router/action", "node": "94:83:C4:00:00:01", "action": "leds", "value": False},
         {"type": "openwrt_router/action", "entry_id": "direct", "node": "94:83:C4:00:00:99", "action": "leds",
          "value": False}])
    assert said["connected"] == second.base
    assert said["outcomes"] == ["ok"] * 3
    for view in said["views"]:
        assert [(n["entry_id"], n["title"], n["ok"], n["problem"]) for n in view["networks"]] == [
            ("direct", "Salotto", True, ""), (f"direct:{router.base}", "GL-X3000", True, "")]
        assert [n["data"]["main"] for n in view["networks"]] == ["94:83:C4:00:00:99", "94:83:C4:00:00:01"]
    assert [c[0] for c in router.changes] == ["modem.reboot_modem", "led.set_config"]
    assert [c[0] for c in second.changes] == ["led.set_config"]


def test_a_router_that_is_away_does_not_hold_up_the_other(second: Router) -> None:
    for routers, up in (([second.base, AWAY], 0), ([AWAY, second.base], 1)):
        said = _many([{"host": host, "proof": _proof()} for host in routers])
        assert said["connected"] == second.base
        for view in said["views"]:
            assert view["ms"] < 5000
            assert [n["ok"] for n in view["networks"]] == [i == up for i in (0, 1)]
            assert view["networks"][up]["data"]["nodes"]
            gone = view["networks"][1 - up]
            assert gone["data"] is None and "non risponde" in gone["problem"]
    said = _many([{"host": AWAY, "proof": ""}, {"host": AWAY + "/", "proof": ""}])
    assert said["connected"] == "refused: unreachable"
    assert [view["error"] for view in said["views"]] == ["unreachable"] * 3


def test_a_router_switched_off_later_keeps_its_last_readings(router: Router, second: Router) -> None:  # noqa: F811
    router.ubus = dict(UBUS)
    said = _many([{"host": second.base, "proof": _proof()}, {"host": router.base, "proof": _proof()}],
                 [{"unplug": router.base}])
    before, *after = (view["networks"] for view in said["views"])
    assert [n["ok"] for n in before] == [True, True]
    for networks in after:
        assert [n["ok"] for n in networks] == [True, False]
        assert "non risponde" in networks[1]["problem"]
        assert networks[1]["data"]["main"] == before[1]["data"]["main"]


def test_a_refused_password_is_not_tried_again(router: Router, second: Router) -> None:  # noqa: F811
    router.ubus = dict(UBUS)
    wrong = {"host": router.base, "proof": "0" * 64, "password": "sbagliata"}
    said = _many([{"host": second.base, "proof": _proof()}, wrong])
    for view in said["views"]:
        assert [n["ok"] for n in view["networks"]] == [True, False]
        assert "ha rifiutato" in view["networks"][1]["problem"] and view["networks"][1]["data"] is None
    assert router.refused == 1
    said = _many([wrong, {"host": second.base, "proof": _proof()}])
    assert said["connected"] == "refused: login refused"
    assert {view["error"] for view in said["views"]} == {"auth"}
    assert router.refused == 2
