"""The GL.iNet side, against a small fake router that speaks its real protocol."""

from __future__ import annotations

import base64
import hashlib
import importlib.util
import json
import struct
import sys
import threading
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

import pytest

_DIR = Path(__file__).resolve().parent.parent / "custom_components" / "openwrt_router"


def _load(name: str) -> Any:
    spec = importlib.util.spec_from_file_location(f"openwrt_router_{name}", _DIR / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


glinet = _load("glinet")
api = _load("api")

BUS = "0001:01:00.0"
PASSWORD = "prova"
SALT = "abcdefgh"
CRYPTED = "$5$abcdefgh$9T95mCgVV7Kk8Pi3BuXWfbvaK/LWJRtLyuR4GBTD5R9"
NONE = -32768

# Shapes as a GL-X3000 with firmware 4.11 returns them; identifiers are made up.
TOPICS = {
    "cellular.modems_info": {"modems": [{
        "bus": BUS, "type": 0, "name": "RM520N-GL", "vendor": "Quectel", "version": "RM520NGL",
        "sms_support": True, "sim_slot_num": 2, "support_network_type": ["AUTO", "NR5G", "LTE"],
        "band": {"LTE": [1, 3, 7, 20], "NR-SA": [28, 78], "NR-NSA": [28, 78]}}]},
    "cellular.modems_status": {"modems": [{
        "bus": BUS, "current_sim_slot": 1, "dial_enable": True, "simcard": [
            {"slot": 1, "type": 1, "name": "VERY", "strength": 4, "dial_status": 0,
             "technology": 51, "status": 6, "traffic_total": 5, "apn": "internet.it"},
            {"slot": 2, "type": 0, "status": 9}]}]},
    "cellular.networks_info": {"networks": [
        {"bus": BUS, "slot": 1, "carrier": "VERY", "apn": "internet.it",
         "network_interface": "modem_0001_s1", "ipv4": {"ip": "10.1.2.3"}},
        {"bus": BUS, "slot": 2}]},
    "cloud.status": {"cloud_enable": False, "cloud_url": "https://www.goodcloud.xyz"},
    "mptun.IPRB_status": {"status": {"attempt_to_be": "primary", "enabled": "0"}},
}


def _cell(**values: Any) -> dict[str, Any]:
    return {"rsrp": NONE, "rsrq": NONE, "sinr": NONE, "rssi": NONE, "strength": 4, "ca": 0, **values}


class Router:
    """State of the fake router, and the log of what it was asked to change."""

    def __init__(self) -> None:
        self.logins = 0
        self.refused = 0  # on /ubus
        self.sessions: set[str] = set()
        self.changes: list[tuple[str, dict]] = []
        # Answers on /ubus too when set; GL.iNet's port 80 normally does not.
        self.ubus: dict[str, Any] | None = None
        self.silent: set[str] = set()
        self.subscribed: list[str] = []
        self.replies: dict[str, Any] = {
            "system.get_status": {
                "network": [{"interface": "modem_0001", "online": True, "up": True},
                            {"interface": "wan", "online": False, "up": False}],
                "service": [{"name": "wgserver", "status": 0}],
                "system": {"cpu": {"temperature": 51}}},
            "system.get_info": {"model": "x3000", "firmware_version": "4.11.0",
                                "software_feature": {"minimum_temperature": 70, "nas": True, "ksmbd": False}},
            "nas-web.get_status": {"enable": True},
            "nas-web.get_proto_config": {"res": [
                {"name": "samba", "enable": 1, "share_type": 1, "port": 445},
                {"name": "dlna", "enable": 0, "share_type": 0, "port": 8200}]},
            "nas-web.get_disk_list": {"disk_number": 1, "disk": [{"sd_card": 0, "part": [
                {"uid": "1", "label": "FOTO", "disk_name": "sda1", "dev_name": "sda1", "fs_type": "exfat",
                 "free_size": "1500.4", "total_len": 64000}]}]},
            "plugins.get_repository_status": {"status": 2, "count_all": 900, "count_installed": 310,
                                              "count_updatable": 2},
            "plugins.get_list": {"packages": [
                {"name": "nano", "version": "5.1", "status": 0, "size": 90000, "uninstallable": True},
                {"name": "htop", "version": "3.0", "new_version": "3.1", "status": 2, "uninstallable": True},
                {"name": "base-files", "version": "1", "status": 1, "uninstallable": False}]},
            "modem.get_cell_info": {"cell_id": "1A2B", "tac": "77", "signal": [
                _cell(band=20, network_type=4, bandwidth=10, rsrp=-58, rsrq=-11, sinr=16, rssi=-30,
                      earfcn=6200, pci=11),
                _cell(band=78, network_type=5, bandwidth=40, rsrp=-80, rsrq=-11, ca=1, pci=387),
                _cell(band=78, network_type=5, bandwidth=40, rsrp=-78, rsrq=-11, ca=1, pci=387)]},
            "modem.get_band_config": {"band_enable": False, "network_mode": "AUTO", "band_list": {
                "LTE": [1, 3, 7, 20], "NR-NSA": [28, 78], "NR-SA": [28, 78]}},
            "modem.get_slot_failover_config": {
                "enable_switch": False, "slot_priority": [1, 2], "failover_interval": 300,
                "slot_type": [{"slot": 1, "type": 0}, {"slot": 2, "type": 0}]},
            "modem.get_traffic_config": {"traffic": [{"slot": 1, "traffic_total": "37147655614"},
                                                     {"slot": 2, "traffic_total": "0"}]},
            "modem.get_sms_list": {"list": [
                {"name": "a", "status": 1, "phone_number": "4155", "body": "vecchio", "date": "26-12-01 10:00:00"},
                {"name": "b", "status": 0, "phone_number": "4155", "body": "nuovo", "date": "26-12-19 10:00:00"},
                {"name": "c", "status": 2, "phone_number": "333", "body": "inviato", "date": "26-12-18 10:00:00"}]},
            "fan.get_config": {"temperature": 75, "warn_temperature": 90},
            "fan.get_status": {"speed": 1800},
            "led.get_config": {"led_enable": True},
            "adguardhome.get_config": {"enabled": False, "dns_enabled": True, "override_vpn": False},
            "tailscale.get_config": {"enabled": True, "lan_enabled": True, "wan_enabled": False},
            "tailscale.get_status": {"status": 1},
            "tailscale.get_auth_url": {"auth_url": "https://login.tailscale.com/a/prova"},
            "zerotier.get_config": {"enabled": False, "id": "", "lan_enabled": True, "wan_enabled": False},
            "cloud.get_bind_url": {"url": "https://www.goodcloud.xyz/bind?device=prova", "rebind": True},
            "dns.get_config": {"mode": "auto", "manual_enable": False, "override_vpn": True, "rebind_protection": True},
            "dns.get_info": [
                {"provider": "cloudflare", "sup_proto": ["dot", "doh"], "server_list": [
                    {"name": "cloudflare", "description": "No filter"}, {"name": "cloudflare-security"}]},
                {"provider": "controld", "sup_proto": ["dot"], "server_list": [{"name": "p0"}]},
                {"provider": "nextdns", "sup_proto": ["dot"]}, {"provider": "manual", "sup_proto": ["dot"]}],
            "tailscale.get_exit_node_list": {"exit_node_list": [
                {"ip": "100.64.0.9", "location": "casa-mare"},
                {"ip": "100.64.0.10", "location": "Milan", "provider": "mullvad"}]},
            "vpn-client.get_tunnel": {"tunnels": [{"tunnel_id": 7, "name": "Casa", "enabled": False}]},
            "upgrade.check_firmware_online": {"current_version": "4.11.0", "version_new": "4.12.0"},
            "black_white_list.get_config": {"mode": "black", "black_mac": []},
            "clients.get_list": {"clients": [
                {"mac": "AA:BB:CC:00:00:09", "online": True, "iface": "cable", "ip": "192.168.1.9",
                 "name": "ha", "rx": 125000, "tx": 250000, "limit_rx": 1000, "total_rx": "1048576", "total_tx": "0"},
                {"mac": "AA:BB:CC:00:00:10", "online": False, "iface": "5G"}]},
            "wifi.get_config": {"res": [
                {"band": "2G", "device": "mt798111", "channel": 0, "htmode": "40", "hwmode": "11ax",
                 "txpower": "Max", "hwmodes": ["11n", "11ax"], "htmodes": {"11ax": 40, "11n": 40},
                 "channels": [{"channel": 1}, {"channel": 6}],
                 "ifaces": [{"name": "wlan1", "ssid": "casa", "enabled": True, "hidden": False,
                             "encryption": "psk2", "key": "never-shown", "init": True},
                            {"name": "wlan3", "ssid": "ospiti", "enabled": False, "guest": True,
                             "key": "never-shown"}]}]},
        }


@pytest.fixture
def router() -> Any:
    with serve() as state:
        yield state


@contextmanager
def serve() -> Any:
    """A fake GL.iNet router, answering on a port of its own."""
    state = Router()

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, *_args: Any) -> None:
            pass

        def _json(self, body: dict[str, Any]) -> None:
            data = json.dumps({"jsonrpc": "2.0", "id": 1, **body}).encode()
            self.send_response(200)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_POST(self) -> None:  # noqa: N802
            sent = self.rfile.read(int(self.headers["Content-Length"]))
            if self.path.startswith("/cgi-bin/"):  # the rights file: this router takes none
                self.send_error(404)
                return
            asked = json.loads(sent)
            if self.path == "/ubus" and state.ubus is not None:
                session, obj, method, args = (*asked["params"], {}, {}, {})[:4]
                if (obj, method) == ("session", "login"):
                    right = args["password"] == PASSWORD
                    state.refused += not right
                    self._json({"result": [0, {"ubus_rpc_session": "u1"}] if right else [6]})
                else:
                    reply = state.ubus.get(f"{obj}.{method}")
                    self._json({"result": [4] if reply is None else [0, reply]})
                return
            if self.path != "/rpc":
                self.send_response(302)
                self.send_header("Location", "/")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            method, params = asked["method"], asked["params"]
            denied = {"error": {"code": -32000, "message": "Access denied"}}
            if method == "challenge":
                self._json({"result": {"alg": 5, "salt": SALT, "nonce": "n0", "hash-method": "sha256"}})
            elif method == "login":
                state.logins += 1
                right = hashlib.sha256(f"root:{CRYPTED}:n0".encode()).hexdigest()
                if params["hash"] != right:
                    self._json(denied)
                    return
                session = f"s{state.logins}"
                state.sessions.add(session)
                self._json({"result": {"sid": session}})
            elif params[0] not in state.sessions:
                self._json(denied)
            else:
                name = f"{params[1]}.{params[2]}"
                if name in state.replies:
                    self._json({"result": state.replies[name]})
                elif params[2].startswith("get_"):
                    self._json({"error": {"code": -32601, "message": "Method not found"}})
                else:
                    state.changes.append((name, params[3]))
                    self._json({"result": {}})

        def do_GET(self) -> None:  # noqa: N802
            if self.path.split("sid=")[-1] not in state.sessions:
                self.send_error(403)
                return
            accept = base64.b64encode(hashlib.sha1(
                (self.headers["Sec-WebSocket-Key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()
            ).digest()).decode()
            self.send_response(101)
            self.send_header("Upgrade", "websocket")
            self.send_header("Connection", "Upgrade")
            self.send_header("Sec-WebSocket-Accept", accept)
            self.end_headers()
            while True:
                head = self.rfile.read(2)
                if len(head) < 2 or head[0] & 15 == 8:
                    break
                size = head[1] & 127
                mask, data = self.rfile.read(4), self.rfile.read(size)
                wanted = json.loads(bytes(b ^ mask[i % 4] for i, b in enumerate(data)))
                assert wanted["cmd"] == "subscribe"
                state.subscribed.append(wanted["name"])
                if wanted["name"] in state.silent:
                    continue
                body = json.dumps({"name": wanted["name"], "data": TOPICS[wanted["name"]]}).encode()
                self.wfile.write(b"\x81\x7e" + struct.pack(">H", len(body)) + body
                                 if len(body) > 125 else bytes([0x81, len(body)]) + body)
            self.close_connection = True

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True).start()
    state.base = f"http://127.0.0.1:{server.server_port}"
    yield state
    server.shutdown()
    server.server_close()
    # Whoever asked has hung up by now: let the last answers finish.
    for thread in threading.enumerate():
        if "process_request_thread" in thread.name:
            thread.join(5)


def _client(state: Router, password: str = PASSWORD) -> Any:
    import requests

    return glinet.GlinetApi(state.base, "root", password, requests.Session())


# Expected values come from `openssl passwd -1 / -5 / -6`.
@pytest.mark.parametrize(("algorithm", "password", "salt", "expected"), [
    (1, "prova", "abcdefgh", "$1$abcdefgh$51GCV96I64dUtZlV/X6Cz0"),
    (5, "prova", "abcdefgh", CRYPTED),
    (6, "prova", "abcdefgh", "$6$abcdefgh$Y27pcqDLq6Hlz/2ygGxxZCNDf2dVah/o7n/xo.f1mT7pNNJU3fkmcU14hM."
                             "4WEkjEH0CtnBxp6w2LyilvQspT."),
    (1, "una password piuttosto lunga di oltre trentadue caratteri 123", "Zz9./abc",
     "$1$Zz9./abc$RhXpDLQT6P2e8y5M70zWB/"),
    (5, "una password piuttosto lunga di oltre trentadue caratteri 123", "Zz9./abc",
     "$5$Zz9./abc$ZBT9gfnq07F2X8o1ipxkMm/jyksLFXpFaZjyoLVZ/K6"),
    (6, "una password piuttosto lunga di oltre trentadue caratteri 123", "Zz9./abc",
     "$6$Zz9./abc$65nCkAr8KFBu10MgK.akkl0Di9HQrWK7z4Xo.He6QbbsP96o6lOt1ZxlFiMoJ4Gaw0ZF4H8I3XHbDtUrmqgSi/"),
])
def test_password_hash_matches_crypt(algorithm: int, password: str, salt: str, expected: str) -> None:
    assert glinet.crypt_hash(password, salt, algorithm) == expected


def test_one_reading_describes_modem_messages_and_services(router: Router) -> None:
    data = _client(router).collect()
    modem = data["modem"]
    assert (modem["operator"], modem["technology"], modem["connected"], modem["slot"]) == (
        "VERY", "5G NSA", True, 1)
    assert [c["band"] for c in modem["cells"]] == ["B20", "n78", "n78"]
    assert (modem["cells"][0]["rsrp"], modem["cells"][0]["sinr"]) == (-58, 16)
    assert modem["cells"][1]["sinr"] is None  # the modem's "no value"
    assert [s["used_bytes"] for s in modem["sims"]] == [37147655614, 0]
    assert [s["esim"] for s in modem["sims"]] == [True, False]
    assert modem["bands"]["modes"] == ["AUTO", "NR5G", "LTE"]
    assert data["sms"]["unread"] == 1
    assert [m["body"] for m in data["sms"]["received"]] == ["nuovo", "vecchio"]
    assert data["fan"] == {"rpm": 1800, "starts_at": 75, "minimum": 70, "maximum": 90}
    # Only the services that answered; "tor" does not exist on this router.
    assert data["services"] == {"adguard": False, "tailscale": True, "goodcloud": False,
                                "goodpas": False, "nas_samba": True, "nas_dlna": False,
                                "wireguard_server": False}
    # Tailscale still wants an account, and ZeroTier a network: neither is hidden.
    assert data["accounts"] == {"tailscale": {"state": "login", "address": None},
                                "zerotier": {"state": "login", "address": None}}
    assert data["links"] == {"panel": router.base, "tailscale": glinet.TAILSCALE_PAGE}
    assert data["dns"] == "auto"
    assert data["tunnels"] == [{"id": 7, "name": "Casa", "enabled": False}]
    assert data["update"] == {"installed": "4.11.0", "latest": "4.12.0"}
    assert data["wans"]["modem_0001"]["online"] is True


def test_services_that_are_on_lead_to_their_own_pages(router: Router, monkeypatch: Any) -> None:
    router.replies.update({
        "system.get_info": {**router.replies["system.get_info"], "ddns": "ab12345"},
        "adguardhome.get_config": {"enabled": True}, "ddns.get_config": {"enable_ddns": True},
        "tailscale.get_status": {"status": 3, "address_v4": "100.64.0.1"},
        "zerotier.get_config": {"enabled": True, "id": "0123456789abcdef"},
        "dns.get_config": {"mode": "secure", "manual_enable": True}})
    monkeypatch.setitem(TOPICS, "cloud.status", {
        "cloud_enable": True, "username": "prova", "cloud_url": "https://www.goodcloud.xyz",
        "aw_url": "javascript:alert(1)"})
    data = _client(router).collect()
    assert data["links"] == {
        "panel": router.base, "adguard": "http://127.0.0.1:3000", "tailscale": glinet.TAILSCALE_PAGE,
        "zerotier": glinet.ZEROTIER_PAGE, "ddns": "https://ab12345.glddns.com",
        "goodcloud": "https://www.goodcloud.xyz"}  # and never an address that is not a page
    assert data["accounts"] == {"tailscale": {"state": "connected", "address": "100.64.0.1"},
                                "goodcloud": {"state": "connected", "address": None}}
    assert data["services"]["zerotier"] is True
    assert data["dns"] == "adguard"
    router.replies["adguardhome.get_config"] = {"enabled": False}
    assert _client(router).collect()["dns"] == "secure"


def test_accounts_are_tied_on_the_service_s_own_page(router: Router) -> None:
    client = _client(router)
    client.collect()
    assert client.perform("account", {"service": "tailscale"}) == "https://login.tailscale.com/a/prova"
    assert client.perform("account", {"service": "goodcloud"}) == (
        "https://www.goodcloud.xyz/bind?device=prova&type=3")
    router.replies["tailscale.get_auth_url"] = {}
    for service in ("tailscale", "tor"):
        with pytest.raises(glinet.GlinetError):
            client.perform("account", {"service": service})
    with pytest.raises(glinet.GlinetError):
        client.perform("zerotier", {"id": "troppo corto"})
    assert router.changes == []
    client.perform("zerotier", {"id": " 0123456789ABCDEF "})
    assert router.changes == [("zerotier.set_config", {
        "enabled": True, "id": "0123456789abcdef", "lan_enabled": True, "wan_enabled": False})]


def test_the_dns_is_chosen_from_the_page(router: Router) -> None:
    client = _client(router)
    found = client.perform("settings", {"service": "dns"})
    assert found["values"] == {"mode": "auto", "servers": [], "provider": "", "proto": "", "server": "",
                               "force_dns": False, "rebind_protection": True}
    assert [p["id"] for p in found["providers"]] == ["cloudflare", "controld"] and found["busy"] is None
    assert found["providers"][0]["servers"][0] == {"name": "cloudflare", "about": "No filter"}

    def choose(**values: Any) -> list[Any]:
        router.changes.clear()
        client.perform("configure", {"service": "dns", "values": values})
        return [args for _name, args in router.changes]

    kept = {"override_vpn": True, "manual_local_dns": False}
    assert choose(**found["values"]) == []
    assert choose(mode="manual", servers=[" 1.1.1.1", "", "2606:4700:4700::1111", "9.9.9.9#5353"]) == [
        {"manual_enable": True, "mode": "manual", **kept,
         "manual_list": ["1.1.1.1", "2606:4700:4700::1111", "9.9.9.9#5353"]}]
    assert choose(mode="secure", provider="cloudflare", proto="doh", server="cloudflare-security") == [
        {"manual_enable": True, "mode": "secure", **kept, "provider": "cloudflare", "proto": "doh",
         "servers_list": ["cloudflare-security"]}]
    assert choose(mode="secure", provider="controld", proto="dot", server="p0")[0]["controld_type"] == 1
    assert choose(force_dns=True) == [{"rebind_protection": True, "force_dns": True}]
    for wrong in (
        {"mode": "manual"}, {"mode": "manual", "servers": ["1.1.1.300"]}, {"mode": "manual", "servers": ["casa"]},
        {"mode": "manual", "servers": ["2606:4700:4700::1111"]}, {"mode": "manual", "servers": ["1.1.1.1"] * 5},
        {"mode": "manual", "servers": ["1.1.1.1#0"]}, {"mode": "manual", "servers": "1.1.1.1"},
        {"mode": "secure", "provider": "cloudflare", "proto": "doq", "server": "cloudflare"},
        {"mode": "secure", "provider": "nextdns", "proto": "dot", "server": ""}, {"mode": "proxy"}, {"other": 1},
    ):
        with pytest.raises(glinet.GlinetError):
            choose(**wrong)
        assert router.changes == [], wrong


def test_a_dns_chosen_elsewhere_is_left_alone(router: Router) -> None:
    router.replies["dns.get_config"] = {"mode": "secure", "manual_enable": True, "provider": "nextdns", "proto": "doh"}
    router.replies["adguardhome.get_config"] = {"enabled": True}
    client = _client(router)
    found = client.perform("settings", {"service": "dns"})
    assert found["busy"] == "adguard" and found["values"]["provider"] == "nextdns"
    client.perform("configure", {"service": "dns", "values": {**found["values"], "rebind_protection": True}})
    assert router.changes == [("dns.set_config", {"rebind_protection": True, "force_dns": False})]
    with pytest.raises(glinet.GlinetError):
        client.perform("configure", {"service": "dns", "values": {"mode": "auto"}})


def test_services_that_are_on_are_adjusted_from_the_page(router: Router) -> None:
    client = _client(router)
    for service in ("adguard", "zerotier", "tor", "casa"):  # the first two are off
        with pytest.raises(glinet.GlinetError):
            client.perform("settings", {"service": service})
    router.replies["adguardhome.get_config"]["enabled"] = True
    router.replies["zerotier.get_config"].update(enabled=True, id="0123456789abcdef")
    router.replies["tailscale.get_config"]["lan_ip"] = "192.168.1.0/24"

    def choose(service: str, **values: Any) -> list[Any]:
        router.changes.clear()
        client.perform("configure", {"service": service, "values": values})
        return router.changes[:]

    assert client.perform("settings", {"service": "adguard"}) == {
        "values": {"dns_enabled": True, "override_vpn": False}}
    assert choose("adguard", dns_enabled=True) == []
    assert choose("adguard", dns_enabled=False) == [
        ("adguardhome.set_config", {"enabled": True, "dns_enabled": False, "override_vpn": False})]
    assert choose("zerotier", wan_enabled=True) == [("zerotier.set_config", {
        "enabled": True, "id": "0123456789abcdef", "lan_enabled": True, "wan_enabled": True})]
    with pytest.raises(glinet.GlinetError):
        choose("zerotier", id="")

    found = client.perform("settings", {"service": "tailscale"})
    off = {"lan_enabled": True, "wan_enabled": False, "masq": False, "run_exit_node": False, "exit_node_ip": ""}
    assert found["values"] == off and found["lan"] == "192.168.1.0/24"
    assert found["nodes"][0] == {"ip": "100.64.0.9", "name": "casa-mare", "provider": None}
    assert choose("tailscale", run_exit_node=True) == [
        ("tailscale.set_config", {"enabled": True, **off, "run_exit_node": True})]
    assert choose("tailscale", exit_node_ip="100.64.0.9")[0][1]["exit_node_ip"] == "100.64.0.9"
    assert choose("tailscale", exit_node_ip="100.64.0.10", masq=True)[0][1]["masq"] is True
    for wrong in (
        {"exit_node_ip": "100.64.0.99"}, {"exit_node_ip": "100.64.0.10"},
        {"exit_node_ip": "100.64.0.9", "lan_enabled": False}, {"exit_node_ip": "100.64.0.9", "run_exit_node": True},
        {"lan_enabled": "1"}, {"enabled": False},
    ):
        with pytest.raises(glinet.GlinetError):
            choose("tailscale", **wrong)
        assert router.changes == [], wrong


def test_the_plugins_stay_while_their_list_is_downloaded(router: Router) -> None:
    client = _client(router)
    before = client.collect()["plugins"]
    assert before["installed"] == 310
    ready = router.replies["plugins.get_repository_status"]
    for loading in ({"status": 1}, {"status": 1, "count_installed": 0, "count_updatable": 0}, {}):
        router.replies["plugins.get_repository_status"] = loading
        client.perform("refresh_plugins", {})
        assert client.collect()["plugins"] == before
    router.replies["plugins.get_repository_status"] = {**ready, "count_updatable": 7}
    assert client.collect()["plugins"] == {"installed": 310, "updates": 7}


def test_an_expired_session_is_opened_again_once(router: Router) -> None:
    client = _client(router)
    client.collect()
    router.sessions.clear()
    assert client.collect()["modem"]["operator"] == "VERY"
    assert router.logins == 2


def test_a_refused_password_is_tried_only_once(router: Router) -> None:
    client = _client(router, "sbagliata")
    for _ in range(5):
        with pytest.raises(glinet.GlinetAuthError):
            client.collect()
    assert router.logins == 1


def test_choosing_bands_sends_the_whole_form(router: Router) -> None:
    client = _client(router)
    client.collect()
    client.set_bands(bands={"LTE": [20, 3]})
    assert router.changes[-1] == ("modem.set_band_config", {
        "bus": BUS, "slot": 1, "band_enable": True, "network_mode": "AUTO",
        "band_list": {"LTE": [3, 20], "NR-NSA": [28, 78], "NR-SA": [28, 78]}})
    client.set_bands(mode="NR5G")
    assert router.changes[-1][1] == {"bus": BUS, "slot": 1, "band_enable": False, "network_mode": "NR5G"}
    client.set_bands(mode="LTE", locked=True)
    assert router.changes[-1][1]["band_list"] == {"LTE": [1, 3, 7, 20], "NR-NSA": [], "NR-SA": []}


def test_leaving_4g_only_gives_the_5g_bands_back(router: Router) -> None:
    router.replies["modem.get_band_config"] = {
        "band_enable": True, "network_mode": "LTE", "band_list": {"LTE": [3], "NR-NSA": [], "NR-SA": []}}
    client = _client(router)
    client.collect()
    client.set_bands(mode="AUTO")
    assert router.changes[-1][1]["band_list"] == {"LTE": [3], "NR-NSA": [28, 78], "NR-SA": [28, 78]}


def test_wifi_names_and_passwords_are_checked_before_they_are_sent(router: Router) -> None:
    client = _client(router)
    for setting, value in (("ssid", " "), ("ssid", "x" * 33), ("key", "corta"), ("isolate", True)):
        with pytest.raises(glinet.GlinetError):
            client.set_radio("2g", setting, value)
    assert router.changes == []


def test_a_refused_login_does_not_take_the_wifi_reading_down(router: Router) -> None:
    before = {"2g": {"ssid": "da ubus"}}
    assert _client(router, "sbagliata").overlay(dict(before)) == before


def test_band_choices_that_would_leave_the_modem_offline_are_refused(router: Router) -> None:
    client = _client(router)
    client.collect()
    for choice in (
        {"bands": {"LTE": [], "NR-NSA": [78], "NR-SA": []}},
        {"mode": "NR5G", "bands": {"NR-NSA": [], "NR-SA": []}},
        {"mode": "LTE", "bands": {"LTE": []}},
        {"bands": {"LTE": [99]}},
        {"mode": "3G"},
    ):
        with pytest.raises(glinet.GlinetError):
            client.set_bands(**choice)
    assert router.changes == []


def test_bands_are_read_from_plain_text() -> None:
    assert glinet.parse_bands("B20, 3 n7", [3, 7, 20]) == [3, 7, 20]
    assert glinet.parse_bands("tutte", [3, 7]) == [3, 7]
    assert glinet.parse_bands("", [3, 7]) == []
    for wrong in ("8", "venti"):
        with pytest.raises(glinet.GlinetError):
            glinet.parse_bands(wrong, [3, 7])


def test_sim_messages_and_services_are_changed_as_the_panel_does(router: Router) -> None:
    client = _client(router)
    client.collect()
    client.set_sim(2)
    assert router.changes[-1] == ("modem.set_slot_failover_config", {
        "bus": BUS, "enable_switch": False, "current_sim": 2,
        "slot_type": [{"slot": 1, "type": 0}, {"slot": 2, "type": 0}]})
    client.send_sms("+39 333 1234567", "ciao")
    assert router.changes[-1] == ("modem.send_sms", {
        "bus": BUS, "slot": 1, "phone_number": "+393331234567", "body": "ciao", "timeout": 0})
    client.delete_sms("b")
    assert router.changes[-1][1] == {"bus": BUS, "name": "b", "scope": 10}
    client.set_service("adguard", True)
    assert router.changes[-1] == ("adguardhome.set_config", {
        "enabled": True, "dns_enabled": True, "override_vpn": False})
    client.set_service("goodcloud", True)
    assert router.changes[-1][1] == {"cloud_enable": True, "url": "https://www.goodcloud.xyz"}
    client.set_service("wireguard_server", True)
    assert router.changes[-1][0] == "wg-server.start"
    client.set_tunnel(7, True)
    assert router.changes[-1][1] == {"tunnel_id": 7, "enabled": True}
    with pytest.raises(glinet.GlinetError):
        client.send_sms("non un numero", "ciao")


def test_blocking_follows_the_list_the_router_uses(router: Router) -> None:
    client = _client(router)
    client.block_client("AA:BB:CC:00:00:01", True)
    assert router.changes[-1][1] == {"mode": "black", "operate": "add", "mac": "AA:BB:CC:00:00:01"}
    router.replies["black_white_list.get_config"] = {"mode": "white"}
    client.block_client("AA:BB:CC:00:00:01", True)
    assert router.changes[-1][1]["operate"] == "del"
    client.limit_client("AA:BB:CC:00:00:01", 8, 0)
    assert router.changes[-1][1] == {"mac": "AA:BB:CC:00:00:01", "download": 1000, "upload": 0}  # KB/s


def test_wifi_is_described_and_changed_through_the_panel(router: Router) -> None:
    client = _client(router)
    radio = client.overlay({})["2g"]
    assert (radio["ssid"], radio["enabled"], radio["channel_setting"], radio["width"]) == (
        "casa", True, "auto", "40")
    assert radio["options"]["width"] == {"20": "20 MHz", "40": "40 MHz"}
    assert radio["guest"] == {"ssid": "ospiti", "enabled": False}
    assert "never-shown" not in repr(radio)
    client.set_radio("2g", "enabled", False)
    assert router.changes[-1] == ("wifi.set_config", {"iface_name": "wlan1", "init": True, "enabled": False})
    client.set_radio("2g", "channel", "6")
    name, form = router.changes[-1]
    assert (name, form["channel"], form["device"], form["ssid"]) == ("wifi.set_config", 6, "mt798111", "casa")
    client.set_guest("2g", True)
    assert router.changes[-1][1] == {"iface_name": "wlan3", "enabled": True}


def test_disks_packages_and_goodpas(router: Router) -> None:
    client = _client(router)
    data = client.collect()
    assert data["storage"] == {"enabled": True, "protocols": {"samba": True, "dlna": False}, "disks": [
        {"id": "sda1", "name": "FOTO", "sd_card": False, "type": "exfat", "free": 1500, "total": 64000}]}
    assert data["plugins"] == {"installed": 310, "updates": 2}
    assert data["services"]["goodpas"] is False and data["services"]["nas_samba"] is True
    assert {"plugins", "disks", "service nas_samba", "service goodpas"} <= glinet.features(data)

    client.perform("service", {"service": "nas_dlna", "enabled": True})
    client.perform("service", {"service": "goodpas", "enabled": True})
    client.perform("eject", {"id": "sda1"})
    client.perform("install_plugin", {"name": "nano"})
    client.perform("remove_plugin", {"name": "htop"})
    protocols = router.replies["nas-web.get_proto_config"]["res"]
    assert router.changes == [
        ("nas-web.set_proto_config", {"protos": [protocols[0], {**protocols[1], "enable": 1}]}),
        ("mptun.start_service", {}),
        ("nas-web.eject_disk", {"dev_name": "sda1"}),
        ("plugins.install_package", {"name": ["nano"]}),
        ("plugins.remove_package", {"name": "htop", "force": False})]
    assert [p["name"] for p in client.perform("plugins", {"search": "n"})] == ["nano", "htop", "base-files"]
    for action, args in (("remove_plugin", {"name": "base-files"}), ("install_plugin", {"name": "; reboot"}),
                         ("eject", {"id": "sdz9"}), ("service", {"service": "nas_ftp", "enabled": True})):
        with pytest.raises(glinet.GlinetError):
            client.perform(action, args)
    assert len(router.changes) == 5


def test_storage_is_never_started_by_a_reading(router: Router) -> None:
    router.replies["nas-web.get_status"] = {"enable": False}
    client = _client(router)
    assert client.collect()["storage"]["protocols"] == {}
    assert not router.changes
    client.perform("storage", {})
    assert router.changes == [("nas-web.start", {})]


def test_a_topic_that_never_answers_stops_being_waited_for(router: Router, monkeypatch: Any) -> None:
    router.silent = {"mptun.IPRB_status"}
    original = glinet.read_topics
    monkeypatch.setattr(glinet, "read_topics", lambda base, sid, topics: original(base, sid, topics, 0.3))
    client = _client(router)
    for _ in range(4):
        data = client.collect()
    assert router.subscribed.count("mptun.IPRB_status") == 3
    assert router.subscribed.count("cloud.status") == 4
    assert data["modem"]["operator"] == "VERY" and "goodpas" not in data["services"]


def test_devices_come_with_their_traffic(router: Router) -> None:
    (device,) = _client(router).clients()
    assert (device["name"], device["band"], device["down"], device["up"]) == ("ha", "wired", 1.0, 2.0)
    assert (device["limit_down"], device["limit_up"]) == (8.0, 0.0)


def test_the_router_is_recognised_and_ubus_looked_for_elsewhere(router: Router) -> None:
    client = api.OpenWrtApi(router.base, "root", PASSWORD)
    assert glinet.attach(client) is True
    assert client.glinet.base == router.base
    plain = api.OpenWrtApi("http://127.0.0.1:9", "root", PASSWORD)
    assert glinet.find(["http://127.0.0.1:9"], plain._http) is None


def test_the_way_out_is_the_default_route_when_there_is_no_cable() -> None:
    interfaces = {
        "lan": {"up": True, "route": []},
        "modem_0001_s1": {"up": True, "metric": 40, "route": [{"target": "0.0.0.0", "mask": 0, "nexthop": "10.0.0.1"}]},
        "wwan": {"up": False, "route": [{"target": "0.0.0.0", "mask": 0}]},
    }
    assert api.OpenWrtApi._way_out(interfaces) is interfaces["modem_0001_s1"]
    assert api.OpenWrtApi._way_out({}) is None
