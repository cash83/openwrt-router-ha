"""GL.iNet routers: what their own panel knows on top of plain OpenWrt.

GL.iNet firmware is OpenWrt with a second interface next to ubus: JSON-RPC at
`/rpc`, with its own login, and a websocket at `/ws` that pushes the state of
the modem. The modem, the bands, the SIM cards, the text messages, the fan and
the add-on services are only reachable there.

Every reading is optional: a method this model or firmware does not have is
noticed once and left alone, so nothing is offered that the router cannot do.

Nothing here imports Home Assistant, so the module can be run and tested alone.
"""

from __future__ import annotations

import base64
import hashlib
import ipaddress
import json
import logging
import os
import re
import socket
import ssl
import struct
import time
import urllib.parse
from typing import Any, Callable

import requests

_LOGGER = logging.getLogger(__name__)

TIMEOUT = 10
SLOW = 35
PACKAGES = 200  # opkg downloads, unpacks and restarts what depends on it
WS_WAIT = 4.0
ACCESS_DENIED = -32000
METHOD_NOT_FOUND = -32601
LOGIN_PAUSE = 1800

# The modem says "no value" with this number.
NO_VALUE = -32768

TOPICS = (
    "cellular.modems_info",
    "cellular.modems_status",
    "cellular.networks_info",
    "cloud.status",
    "mptun.IPRB_status",
)
# A topic this router never answered would hold up every reading for nothing:
# after a few silences it is only tried now and then.
SILENCES, TRY_AGAIN = 3, 20

TECHNOLOGY = {2: "2G", 3: "3G", 4: "4G", 41: "4G+", 5: "5G SA", 51: "5G NSA"}
NETWORK_MODES = {"AUTO": "Auto", "NR5G": "5G", "LTE": "4G"}
BAND_GROUPS = ("LTE", "NR-NSA", "NR-SA")
TX_POWER = {"Max": "Maximum", "High": "High", "Medium": "Medium", "Low": "Low"}
FAN_MAXIMUM = 90

# key: (service, field that says on or off, fields to send along when changing it)
SERVICES: dict[str, tuple[str, str, tuple[str, ...]]] = {
    "adguard": ("adguardhome", "enabled", ("dns_enabled", "override_vpn")),
    "tor": ("tor", "enable", ("manual", "countries")),
    "tailscale": (
        "tailscale", "enabled",
        ("exit_node_ip", "run_exit_node", "wan_enabled", "lan_enabled", "masq"),
    ),
    "zerotier": ("zerotier", "enabled", ("id", "lan_enabled", "wan_enabled")),
    "ddns": ("ddns", "enable_ddns", ()),
    "upnp": ("upnp", "enabled", ("policy_mode", "rules")),
}

TAILSCALE = {1: "login", 2: "approval", 3: "connected", 4: "connecting"}
TAILSCALE_PAGE = "https://login.tailscale.com/admin/machines"
ZEROTIER_PAGE = "https://my.zerotier.com/"
ADGUARD_PORT = 3000
# What can be chosen for services that are on; DNS has rules of its own.
OPTIONS: dict[str, dict[str, Any]] = {
    "adguard": {"dns_enabled": False, "override_vpn": False},
    "tailscale": {"lan_enabled": False, "wan_enabled": False, "masq": False,
                  "run_exit_node": False, "exit_node_ip": ""},
    "zerotier": {"id": "", "lan_enabled": False, "wan_enabled": False},
}
# The parts of the DNS choice that matter in each mode.
DNS_MODES = {"auto": (), "manual": ("servers",), "secure": ("provider", "proto", "server")}
DNS_SERVERS = 4

ONE_SMS, READ_SMS, RECEIVED_SMS = 10, 1, 12
ALL_PLUGINS = 4
LIST_LOADING = 1


class GlinetError(Exception):
    """A call to the router's own interface failed."""

    def __init__(self, message: str, code: int | None = None) -> None:
        super().__init__(message)
        self.code = code


class GlinetAuthError(GlinetError):
    """The router refused the login."""


# --------------------------------------------------------------- password hash
# The router asks for the crypt(3) hash of the password. Python no longer ships
# crypt, and these three formats are short enough not to need a package.

_ITOA = "./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"


def _to64(value: int, count: int) -> str:
    out = ""
    for _ in range(count):
        out += _ITOA[value & 63]
        value >>= 6
    return out


def _md5_crypt(password: bytes, salt: bytes) -> str:
    salt = salt[:8]
    inner = hashlib.md5(password + salt + password).digest()
    message = password + b"$1$" + salt
    left = len(password)
    while left > 0:
        message += inner[: min(16, left)]
        left -= 16
    left = len(password)
    while left:
        message += b"\0" if left & 1 else password[:1]
        left >>= 1
    digest = hashlib.md5(message).digest()
    for step in range(1000):
        part = password if step & 1 else digest
        if step % 3:
            part += salt
        if step % 7:
            part += password
        digest = hashlib.md5(part + (digest if step & 1 else password)).digest()
    out = ""
    for a, b, c in ((0, 6, 12), (1, 7, 13), (2, 8, 14), (3, 9, 15), (4, 10, 5)):
        out += _to64(digest[a] << 16 | digest[b] << 8 | digest[c], 4)
    return f"$1${salt.decode()}${out}{_to64(digest[11], 2)}"


def _sha_crypt(password: bytes, salt: bytes, bits: int) -> str:
    new: Callable[..., Any] = hashlib.sha256 if bits == 256 else hashlib.sha512
    size = bits // 8
    salt = salt[:16]

    def spread(digest: bytes, length: int) -> bytes:
        return (digest * (length // size + 1))[:length]

    other = new(password + salt + password).digest()
    message = password + salt + spread(other, len(password))
    left = len(password)
    while left:
        message += other if left & 1 else password
        left >>= 1
    digest = new(message).digest()
    p_bytes = spread(new(password * len(password)).digest(), len(password))
    s_bytes = spread(new(salt * (16 + digest[0])).digest(), len(salt))
    for step in range(5000):
        part = p_bytes if step & 1 else digest
        if step % 3:
            part += s_bytes
        if step % 7:
            part += p_bytes
        digest = new(part + (digest if step & 1 else p_bytes)).digest()

    out = ""
    if bits == 256:
        a, b, c = 0, 10, 20
        for _ in range(10):
            out += _to64(digest[a] << 16 | digest[b] << 8 | digest[c], 4)
            a, b, c = c + 1, a + 1, b + 1
        out += _to64(digest[31] << 8 | digest[30], 3)
        return f"$5${salt.decode()}${out}"
    a, b, c = 0, 21, 42
    for _ in range(21):
        out += _to64(digest[a] << 16 | digest[b] << 8 | digest[c], 4)
        a, b, c = b + 1, c + 1, a + 1
    out += _to64(digest[63], 2)
    return f"$6${salt.decode()}${out}"


def crypt_hash(password: str, salt: str, algorithm: int) -> str:
    """crypt(3) for the formats GL.iNet firmware uses (1, 5 and 6)."""
    raw, seed = password.encode(), salt.encode()
    if algorithm == 1:
        return _md5_crypt(raw, seed)
    if algorithm in (5, 6):
        return _sha_crypt(raw, seed, 256 if algorithm == 5 else 512)
    raise GlinetError(f"unknown password format {algorithm}")


# ------------------------------------------------------------------ websocket


def _frame(text: str) -> bytes:
    """One masked text frame, which is all a client has to send here."""
    data, mask = text.encode(), os.urandom(4)
    head = b"\x81"
    if len(data) < 126:
        head += bytes([0x80 | len(data)])
    else:
        head += bytes([0x80 | 126]) + struct.pack(">H", len(data))
    return head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data))


def read_topics(base: str, session: str, topics: tuple[str, ...], wait: float = WS_WAIT) -> dict[str, Any]:
    """Subscribe, take the first message about each topic, hang up."""
    url = urllib.parse.urlsplit(base)
    secure = url.scheme == "https"
    port = url.port or (443 if secure else 80)
    found: dict[str, Any] = {}
    deadline = time.monotonic() + wait
    link: Any = socket.create_connection((url.hostname, port), timeout=TIMEOUT)
    try:
        if secure:
            context = ssl.create_default_context()
            context.check_hostname = False
            context.verify_mode = ssl.CERT_NONE
            link = context.wrap_socket(link, server_hostname=url.hostname)
        key = base64.b64encode(os.urandom(16)).decode()
        link.sendall(
            (
                f"GET /ws?sid={urllib.parse.quote(session)} HTTP/1.1\r\nHost: {url.netloc}\r\n"
                "Upgrade: websocket\r\nConnection: Upgrade\r\n"
                f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
            ).encode()
        )
        stream = link.makefile("rb")
        if b" 101 " not in stream.readline():
            raise GlinetError("the router did not open its live channel")
        while stream.readline().strip():
            pass
        for topic in topics:
            link.sendall(_frame(json.dumps({"cmd": "subscribe", "name": topic})))
        message = b""
        while set(topics) - set(found):
            left = deadline - time.monotonic()
            if left <= 0:
                break
            link.settimeout(left)
            head = stream.read(2)
            if len(head) < 2:
                break
            size = head[1] & 127
            if size == 126:
                size = struct.unpack(">H", stream.read(2))[0]
            elif size == 127:
                size = struct.unpack(">Q", stream.read(8))[0]
            body = stream.read(size)
            code = head[0] & 15
            if code == 8:
                break
            if code > 8:  # ping and pong: the link is too short-lived to matter
                continue
            message += body
            if not head[0] & 128:
                continue
            try:
                item = json.loads(message)
            except ValueError:
                item = None
            message = b""
            if isinstance(item, dict) and item.get("name") in topics:
                found[item["name"]] = item.get("data")
    except (TimeoutError, OSError):
        if not found:
            raise
    finally:
        link.close()
    return found


# -------------------------------------------------------------------- helpers


def real(value: Any) -> Any:
    """The value, or nothing when the modem says it has none."""
    return None if value in (None, "", NO_VALUE) else value


def web(address: Any) -> str | None:
    """An address a browser can be sent to, or nothing."""
    text = str(address or "").strip()
    return text if re.match(r"https?://[^\s/]", text) else None


def dns_server(text: str) -> int:
    """The IP version of a DNS server written as `address` or `address#port`."""
    address, mark, port = text.partition("#")
    try:
        if mark and not (port.isascii() and port.isdigit() and 1 <= int(port) <= 65535):
            raise ValueError(port)
        if "%" in address:
            raise ValueError(address)
        return ipaddress.ip_address(address).version
    except ValueError as err:
        raise GlinetError(f"{text} is not the address of a DNS server") from err


def cell_label(cell: dict[str, Any]) -> str | None:
    band = real(cell.get("band"))
    if band is None:
        return None
    return f"{'n' if cell.get('network_type') in (5, 51) else 'B'}{band}"


def parse_bands(text: Any, supported: list[int]) -> list[int]:
    """ "3, 7, 20" into bands. "all" is every band the modem has, nothing is none."""
    words = [w for w in re.split(r"[\s,;+]+", str(text or "").strip()) if w]
    if [w.lower() for w in words] in (["all"], ["tutte"]):
        return list(supported)
    bands: set[int] = set()
    for word in words:
        number = re.fullmatch(r"[BbNn]?(\d{1,3})", word)
        if not number:
            raise GlinetError(f"{word} is not a band")
        if int(number.group(1)) not in supported:
            raise GlinetError(f"this modem does not have band {word}")
        bands.add(int(number.group(1)))
    return sorted(bands)


def _mode_label(mode: str) -> str:
    text = str(mode).lower()
    for mark, name in (("be", "Wi-Fi 7"), ("ax", "Wi-Fi 6"), ("ac", "Wi-Fi 5"), ("n", "Wi-Fi 4")):
        if mark in text:
            return f"{name} ({mode})"
    return str(mode)


def find(hosts: list[str], http: requests.Session) -> str | None:
    """The first of these addresses where GL.iNet's own interface answers."""
    for host in dict.fromkeys(hosts):
        for _ in range(2):
            try:
                reply = http.post(
                    f"{host}/rpc",
                    json={"jsonrpc": "2.0", "id": 1, "method": "challenge",
                          "params": {"username": "root"}},
                    timeout=5, allow_redirects=False,
                )
            except requests.exceptions.RequestException:
                break
            target = urllib.parse.urlsplit(reply.headers.get("Location") or "")
            if reply.status_code in (301, 302, 307, 308) and target.scheme == "https" \
                    and not host.startswith("https"):
                host = f"https://{target.netloc}"
                continue
            try:
                answer = reply.json()
            except ValueError:
                break
            if isinstance(answer, dict) and "jsonrpc" in answer and (
                "nonce" in (answer.get("result") or {}) or "error" in answer
            ):
                return host
            break
    return None


class GlinetApi:
    """Login, one reading of everything, and the things that can be changed."""

    def __init__(self, base: str, username: str, password: str, http: requests.Session) -> None:
        self.base = base
        self.username = username
        self.password = password
        self._http = http
        self._session: str | None = None
        self._silent: dict[str, int] = {}
        self._readings = 0
        self._storage_service: str | None = None
        self._plugin_count: dict[str, int] | None = None
        self._refused_until = 0.0
        self._missing: set[str] = set()
        self._kept: dict[str, tuple[float, Any]] = {}
        self._topics: dict[str, Any] = {}
        self.snapshot: dict[str, Any] = {}

    # ------------------------------------------------------------------ rpc

    def _post(self, method: str, params: Any, timeout: int = TIMEOUT) -> Any:
        reply = self._http.post(
            f"{self.base}/rpc",
            json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params},
            timeout=timeout, allow_redirects=False,
        )
        reply.raise_for_status()
        answer = reply.json()
        error = answer.get("error") if isinstance(answer, dict) else None
        if error:
            raise GlinetError(str(error.get("message") or error), error.get("code"))
        return answer.get("result") if isinstance(answer, dict) else None

    def login(self) -> None:
        """Open a session. A refusal is not repeated for a while: the router
        locks the account after a few, and the person would be locked out too."""
        if time.monotonic() < self._refused_until:
            raise GlinetAuthError("the router refused the login a moment ago")
        try:
            asked = self._post("challenge", {"username": self.username})
            secret = crypt_hash(self.password, asked["salt"], int(asked["alg"]))
            method = str(asked.get("hash-method") or "md5")
            if method not in ("md5", "sha256", "sha512"):
                raise GlinetError(f"unknown login method {method}")
            proof = hashlib.new(
                method, f"{self.username}:{secret}:{asked['nonce']}".encode()
            ).hexdigest()
            opened = self._post("login", {"username": self.username, "hash": proof})
            self._session = opened["sid"]
        except (GlinetError, KeyError, TypeError) as err:
            self._refused_until = time.monotonic() + LOGIN_PAUSE
            raise GlinetAuthError(
                f"the router refused the login: {err}", getattr(err, "code", None)
            ) from err

    def call(self, service: str, method: str, args: dict | None = None, *, timeout: int = TIMEOUT) -> Any:
        """Run one call, opening the session again once if it has expired."""
        for attempt in (1, 2):
            if self._session is None:
                self.login()
            try:
                result = self._post("call", [self._session, service, method, args or {}], timeout)
            except GlinetError as err:
                if err.code == ACCESS_DENIED and attempt == 1:
                    self._session = None
                    continue
                raise
            if isinstance(result, dict) and result.get("err_code"):
                raise GlinetError(
                    str(result.get("err_msg") or result["err_code"]), result["err_code"]
                )
            return result
        return None

    def read(self, service: str, method: str, args: dict | None = None, *, every: float = 0,
             timeout: int = TIMEOUT) -> Any:
        """A reading that may not exist here, asked again at most `every` seconds."""
        name = f"{service}.{method}"
        if name in self._missing:
            return None
        kept = self._kept.get(name)
        now = time.monotonic()
        if kept and every and now - kept[0] < every:
            return kept[1]
        try:
            result = self.call(service, method, args, timeout=timeout)
        except GlinetAuthError:
            raise
        except GlinetError as err:
            if err.code == METHOD_NOT_FOUND:
                self._missing.add(name)
            _LOGGER.debug("GL.iNet %s: %s", name, err)
            return kept[1] if kept else None
        except requests.exceptions.RequestException as err:
            _LOGGER.debug("GL.iNet %s did not answer: %s", name, err)
            return kept[1] if kept else None
        self._kept[name] = (now, result)
        return result

    def _changed(self, *services: str) -> None:
        """Forget what was read from these services, so the next poll asks again."""
        for name in [n for n in self._kept if n.split(".", 1)[0] in services]:
            self._kept.pop(name)

    # ------------------------------------------------------------- readings

    def collect(self) -> dict[str, Any]:
        status = self.read("system", "get_status") or {}
        try:
            if self._session:
                self._listen()
        except (GlinetError, OSError) as err:
            _LOGGER.debug("GL.iNet live channel: %s", err)
        info = self.read("system", "get_info", every=3600) or {}
        system = status.get("system") or {}
        self.snapshot = {
            "model": info.get("model"),
            "firmware": info.get("firmware_version"),
            "temperature": (system.get("cpu") or {}).get("temperature"),
            "wans": {
                item["interface"]: {"online": bool(item.get("online")), "up": bool(item.get("up"))}
                for item in status.get("network") or [] if item.get("interface")
            },
            "modem": self._modem(),
            "sms": self._sms(),
            "fan": self._fan(info),
            "led": (self.read("led", "get_config", every=300) or {}).get("led_enable"),
            "storage": (storage := self._storage(info)),
            "plugins": self._plugins(),
            "services": (services := self._services(status, storage)),
            "accounts": self._accounts(services),
            "links": self._links(info, services),
            "dns": self._dns(services),
            "tunnels": self._tunnels(),
            "update": self._update(info),
        }
        return self.snapshot

    def _listen(self) -> None:
        self._readings += 1
        asked = tuple(t for t in TOPICS if self._silent.get(t, 0) < SILENCES
                      or self._readings % TRY_AGAIN == 0)
        found = read_topics(self.base, self._session, asked)
        self._topics.update(found)
        if found:
            for topic in asked:
                self._silent[topic] = 0 if topic in self._topics else self._silent.get(topic, 0) + 1

    def _modem(self) -> dict[str, Any] | None:
        infos = (self._topics.get("cellular.modems_info") or {}).get("modems") or []
        info = next((m for m in infos if m.get("type") == 0), infos[0] if infos else None)
        if info is None:
            return None
        bus = info["bus"]

        def of_bus(topic: str, key: str) -> list[dict[str, Any]]:
            return [i for i in (self._topics.get(topic) or {}).get(key) or [] if i.get("bus") == bus]

        state = next(iter(of_bus("cellular.modems_status", "modems")), {})
        slot = state.get("current_sim_slot") or 1
        cards = {c.get("slot"): c for c in state.get("simcard") or []}
        card = cards.get(slot) or {}
        network = next(
            (n for n in of_bus("cellular.networks_info", "networks") if n.get("slot") == slot), {}
        )
        here = {"bus": bus, "slot": slot}
        radio = self.read("modem", "get_cell_info", here, timeout=SLOW) or {}
        chosen = self.read("modem", "get_band_config", here, every=300, timeout=SLOW)
        failover = self.read("modem", "get_slot_failover_config", {"bus": bus}, every=300, timeout=SLOW)
        traffic = {
            t.get("slot"): t for t in
            (self.read("modem", "get_traffic_config", {"bus": bus}, every=60) or {}).get("traffic") or []
        }
        cells = [
            {
                "band": cell_label(c),
                "primary": not c.get("ca"),
                "bandwidth": real(c.get("bandwidth")),
                "channel": real(c.get("earfcn")),
                "pci": real(c.get("pci")),
                **{k: real(c.get(k)) for k in ("rsrp", "rsrq", "sinr", "rssi", "strength")},
            }
            for c in radio.get("signal") or []
        ]
        bands = None
        if isinstance(chosen, dict) and "network_mode" in chosen:
            picked = chosen.get("band_list") or {}
            bands = {
                "locked": bool(chosen.get("band_enable")),
                "mode": chosen.get("network_mode") or "AUTO",
                "chosen": {g: sorted(picked.get(g) or []) for g in BAND_GROUPS},
                "supported": {g: list((info.get("band") or {}).get(g) or []) for g in BAND_GROUPS},
                "modes": [m for m in info.get("support_network_type") or [] if m in NETWORK_MODES],
            }
        sims = []
        for number in range(1, int(info.get("sim_slot_num") or 1) + 1):
            sim = cards.get(number) or {}
            used = (traffic.get(number) or {}).get("traffic_total", sim.get("traffic_total"))
            sims.append({
                "slot": number,
                "name": sim.get("name") or f"SIM {number}",
                "esim": sim.get("type") == 1,
                "active": number == slot,
                "used_bytes": int(used) if str(used or "").isdigit() else None,
            })
        technology = card.get("technology") or radio.get("network_type")
        return {
            "bus": bus,
            "slot": slot,
            "name": info.get("name"),
            "vendor": info.get("vendor"),
            "version": info.get("version"),
            "enabled": bool(state.get("dial_enable")),
            "connected": card.get("dial_status") == 0,
            "technology": TECHNOLOGY.get(technology, technology),
            "strength": real(card.get("strength")),
            "operator": network.get("carrier") or card.get("name"),
            "apn": network.get("apn") or card.get("apn"),
            "interface": network.get("network_interface"),
            "ip": (network.get("ipv4") or {}).get("ip"),
            "cell_id": real(radio.get("cell_id")),
            "tac": real(radio.get("tac")),
            "cells": cells,
            "sims": sims,
            "bands": bands,
            "failover": failover.get("enable_switch") if isinstance(failover, dict) else None,
            "sms": bool(info.get("sms_support")),
        }

    def _sms(self) -> dict[str, Any] | None:
        modem = self._modem_bus()
        if modem is None:
            return None
        reply = self.read("modem", "get_sms_list", {"bus": modem}, every=60)
        if not isinstance(reply, dict):
            return None
        received = [
            {
                "id": m.get("name"), "from": m.get("phone_number"), "body": m.get("body"),
                "date": m.get("date"), "slot": m.get("slot"), "unread": m.get("status") == 0,
            }
            for m in reply.get("list") or [] if m.get("status") in (0, 1) and m.get("phone_number")
        ]
        received.sort(key=lambda m: str(m["date"] or ""), reverse=True)
        return {"unread": sum(m["unread"] for m in received), "received": received}

    def _modem_bus(self) -> str | None:
        modems = (self._topics.get("cellular.modems_info") or {}).get("modems") or []
        return next((m["bus"] for m in modems if m.get("sms_support")), None)

    def _fan(self, info: dict[str, Any]) -> dict[str, Any] | None:
        config = self.read("fan", "get_config", every=300)
        if not isinstance(config, dict) or config.get("temperature") is None:
            return None
        lowest = (info.get("software_feature") or {}).get("minimum_temperature") or 70
        return {
            "rpm": (self.read("fan", "get_status") or {}).get("speed") or 0,
            "starts_at": config["temperature"],
            "minimum": lowest,
            "maximum": FAN_MAXIMUM,
        }

    def _storage(self, info: dict[str, Any]) -> dict[str, Any] | None:
        """Disks on the router and how they are shared, where it can share them."""
        feature = info.get("software_feature") or {}
        if not (feature.get("ksmbd") or feature.get("nas")):
            return None
        service = self._storage_service = "ksmbd" if feature.get("ksmbd") else "nas-web"
        state = self.read(service, "get_status", every=300)
        if not isinstance(state, dict):
            return None
        enabled = bool(state.get("enable"))
        shares = (self.read(service, "get_proto_config", every=300) or {}) if enabled else {}
        disks = self.read(service, "get_disk_list", every=60) or {}
        return {
            "enabled": enabled,
            "protocols": {p["name"]: bool(p.get("enable")) for p in shares.get("res") or [] if p.get("name")},
            "disks": [
                {"id": part.get("dev_name"), "name": part.get("label") or part.get("disk_name"),
                 "sd_card": disk.get("sd_card") == 1, "type": part.get("fs_type"),
                 "free": round(float(part.get("free_size") or 0)),
                 "total": round(float(part.get("total_len") or 0))}
                for disk in disks.get("disk") or [] for part in disk.get("part") or []
            ],
        }

    def _plugins(self) -> dict[str, int] | None:
        reply = self.read("plugins", "get_repository_status", every=3600)
        if not isinstance(reply, dict):
            return None
        if reply.get("status") == LIST_LOADING or reply.get("count_installed") is None:
            self._changed("plugins")  # no numbers while the list is downloaded: ask again next time
            return self._plugin_count
        self._plugin_count = {"installed": int(reply["count_installed"]),
                              "updates": int(reply.get("count_updatable") or 0)}
        return self._plugin_count

    def _services(self, status: dict[str, Any], storage: dict[str, Any] | None) -> dict[str, bool]:
        found: dict[str, bool] = {}
        for key, (service, field, _along) in SERVICES.items():
            config = self.read(service, "get_config", every=120)
            if isinstance(config, dict) and isinstance(config.get(field), bool):
                # Nothing to turn on before ZeroTier is told which network to join.
                if key != "zerotier" or config.get("id"):
                    found[key] = config[field]
        cloud = self._topics.get("cloud.status") or {}
        if isinstance(cloud.get("cloud_enable"), bool):
            found["goodcloud"] = cloud["cloud_enable"]
        # Nothing to turn on before GoodPAS is set up with a GL.iNet account.
        if self._goodpas.get("attempt_to_be"):
            found["goodpas"] = str(self._goodpas.get("enabled")) == "1"
        for name, shared in ((storage or {}).get("protocols") or {}).items():
            found[f"nas_{name}"] = shared
        running = {s.get("name"): s.get("status") for s in status.get("service") or []}
        for name in ("wgserver", "wg-server"):
            if name in running:
                found["wireguard_server"] = bool(running[name])
        return found

    def _accounts(self, services: dict[str, bool]) -> dict[str, dict[str, Any]]:
        """Services that only work once tied to an account, and how far that is."""
        found: dict[str, dict[str, Any]] = {}
        if services.get("tailscale"):
            state = self.read("tailscale", "get_status") or {}
            found["tailscale"] = {"state": TAILSCALE.get(state.get("status")),
                                  "address": state.get("address_v4") or None}
        zerotier = self.read("zerotier", "get_config", every=120)
        if isinstance(zerotier, dict) and not zerotier.get("id"):
            found["zerotier"] = {"state": "login", "address": None}
        if services.get("goodcloud"):
            cloud = self._topics.get("cloud.status") or {}
            bound = cloud.get("username") and not cloud.get("token_invalid")
            found["goodcloud"] = {"state": "connected" if bound else "login", "address": None}
        return found

    def _links(self, info: dict[str, Any], services: dict[str, bool]) -> dict[str, str]:
        """Where the router and its services have pages of their own."""
        host = urllib.parse.urlsplit(self.base).hostname or ""
        cloud = self._topics.get("cloud.status") or {}
        found = {"panel": self.base}
        if services.get("adguard"):
            found["adguard"] = f"http://{f'[{host}]' if ':' in host else host}:{ADGUARD_PORT}"
        if services.get("tailscale"):
            found["tailscale"] = TAILSCALE_PAGE
        if "zerotier" in services:
            found["zerotier"] = ZEROTIER_PAGE
        if services.get("ddns") and re.fullmatch(r"[A-Za-z0-9-]+", str(info.get("ddns") or "")):
            found["ddns"] = f"https://{info['ddns']}.glddns.com"
        if services.get("goodcloud") and web(cloud.get("cloud_url")):
            found["goodcloud"] = web(cloud["cloud_url"])
        if "goodpas" in services and web(cloud.get("aw_url")):
            found["goodpas"] = web(cloud["aw_url"])
        return found

    def _dns(self, services: dict[str, bool]) -> str | None:
        """Who answers for names: "auto" is whoever provides the line."""
        config = self.read("dns", "get_config", every=120)
        if not isinstance(config, dict) or not config.get("mode"):
            return None
        if services.get("adguard"):
            return "adguard"
        return str(config["mode"]) if config.get("manual_enable", True) else "auto"

    @property
    def _goodpas(self) -> dict[str, Any]:
        return (self._topics.get("mptun.IPRB_status") or {}).get("status") or {}

    def _tunnels(self) -> list[dict[str, Any]]:
        reply = self.read("vpn-client", "get_tunnel", every=60)
        items = reply.get("tunnels") if isinstance(reply, dict) else reply
        return [
            {"id": t["tunnel_id"], "name": t.get("name") or f"VPN {t['tunnel_id']}",
             "enabled": bool(t.get("enabled"))}
            for t in items or [] if isinstance(t, dict) and t.get("tunnel_id") is not None
        ]

    def _update(self, info: dict[str, Any]) -> dict[str, Any] | None:
        reply = self.read("upgrade", "check_firmware_online", every=43200, timeout=SLOW)
        if not isinstance(reply, dict):
            return None
        current = reply.get("current_version") or info.get("firmware_version")
        return {"installed": current, "latest": reply.get("version_new") or current}

    # --------------------------------------------------------------- clients

    def clients(self) -> list[dict[str, Any]]:
        """Devices attached now, with the traffic the router counts for each."""
        reply = self.read("clients", "get_list") or {}
        out = []
        for c in reply.get("clients") or []:
            if not c.get("online") or not c.get("mac"):
                continue
            place = str(c.get("iface") or "").lower()
            band = "2g" if "2.4" in place or place == "2g" else "5g" if "5g" in place \
                else "6g" if "6g" in place else "wired"
            out.append({
                "mac": c["mac"], "band": band, "ip": c.get("ip"),
                "name": c.get("alias") or c.get("name") or None,
                # "rx" is what the device receives, in bytes per second.
                "down": round((c.get("rx") or 0) * 8 / 1e6, 3),
                "up": round((c.get("tx") or 0) * 8 / 1e6, 3),
                "used_down": round(int(c.get("total_rx") or 0) / 1048576, 1),
                "used_up": round(int(c.get("total_tx") or 0) / 1048576, 1),
                "blocked": bool(c.get("blocked")),
                "limit_down": round((c.get("limit_rx") or 0) * 8 / 1000, 1),
                "limit_up": round((c.get("limit_tx") or 0) * 8 / 1000, 1),
            })
        return out

    def block_client(self, mac: str, blocked: bool) -> None:
        config = self.call("black_white_list", "get_config") or {}
        mode = config.get("mode") or "black"
        # On an allow list, being on it is what lets a device through.
        add = blocked if mode == "black" else not blocked
        self.call("black_white_list", "set_single_mac",
                  {"mode": mode, "operate": "add" if add else "del", "mac": mac}, timeout=SLOW)

    def limit_client(self, mac: str, down_mbit: float, up_mbit: float) -> None:
        """Cap a device's speed; zero on both sides takes the cap away."""
        if not down_mbit and not up_mbit:
            self.call("qos", "remove_speed_limit_rule", {"mac": mac}, timeout=SLOW)
            return
        self.call("qos", "set_speed_limit_rule",
                  # The router counts these in kilobytes per second.
                  {"mac": mac, "download": round(down_mbit * 125), "upload": round(up_mbit * 125)},
                  timeout=SLOW)

    # ----------------------------------------------------------------- Wi-Fi

    def _wifi(self) -> list[dict[str, Any]]:
        return (self.read("wifi", "get_config", every=60, timeout=SLOW) or {}).get("res") or []

    @staticmethod
    def _main_iface(radio: dict[str, Any]) -> dict[str, Any] | None:
        return next(
            (i for i in radio.get("ifaces") or [] if not i.get("guest") and not i.get("iot")), None
        )

    def overlay(self, radios: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
        """The radios as this router's own panel describes them.

        Written through its panel a change survives and is applied by the
        vendor's driver, which does not follow OpenWrt's usual settings.
        """
        try:
            described = self._wifi()
        except GlinetError:  # the OpenWrt reading is still better than none
            return radios
        for radio in sorted(described, key=lambda r: str(r.get("band")).lower()):
            band = str(radio.get("band") or "").lower()
            iface = self._main_iface(radio)
            if band not in ("2g", "5g", "6g") or iface is None:
                continue
            width, mode = str(radio.get("htmode") or ""), str(radio.get("hwmode") or "")
            widest = str((radio.get("htmodes") or {}).get(mode) or "")
            widths = {str(w): f"{w} MHz" for w in (20, 40, 80, 160, 320)
                      if widest.isdigit() and w <= int(widest)}
            if (radio.get("htmodes") or {}).get("auto") or width == "auto":
                widths["auto"] = "Auto"
            widths.setdefault(width, f"{width} MHz")
            modes = {str(m): _mode_label(m) for m in radio.get("hwmodes") or [] if m}
            modes.setdefault(mode, _mode_label(mode))
            channel = str(radio.get("channel") or "auto")
            channel = "auto" if channel == "0" else channel
            channels = {"auto": "Auto"}
            for item in radio.get("channels") or []:
                number = item.get("channel") if isinstance(item, dict) else item
                dfs = isinstance(item, dict) and item.get("dfs")
                channels[str(number)] = f"{number}{' (DFS)' if dfs else ''}"
            channels.setdefault(channel, channel)
            power = str(radio.get("txpower") or "Max")
            before = radios.get(band) or {}
            radios[band] = {
                "radio": radio.get("device"),
                "ifname": before.get("ifname"),
                "section": before.get("section"),
                "mesh_ifname": before.get("mesh_ifname"),
                "mesh_mode": before.get("mesh_mode"),
                "bssid": before.get("bssid") or "",
                "ssid": iface.get("ssid"),
                "channel": before.get("channel") or (None if channel == "auto" else int(channel)),
                "enabled": bool(iface.get("enabled")),
                "hidden": bool(iface.get("hidden")),
                "htmode": f"{mode} {width}".strip(),
                "mode": mode,
                "width": width,
                "channel_setting": channel,
                "tx_power": power,
                "guest": next(
                    ({"ssid": i.get("ssid"), "enabled": bool(i.get("enabled"))}
                     for i in radio.get("ifaces") or [] if i.get("guest")), None),
                "options": {"mode": modes, "width": widths, "channel": channels,
                            "tx_power": {**TX_POWER, power: TX_POWER.get(power, power)}},
            }
        return radios

    def set_radio(self, band: str, setting: str, value: Any) -> None:
        self._changed("wifi")
        radio = next((r for r in self._wifi() if str(r.get("band")).lower() == band), None)
        iface = radio and self._main_iface(radio)
        if not radio or not iface:
            raise GlinetError(f"this router has no {band} radio")
        base = {"iface_name": iface["name"], "init": iface.get("init")}
        if setting == "enabled":
            self._write_wifi({**base, "enabled": bool(value)})
            return
        # The panel always sends the whole form, so the same is done here.
        form = {**base, **{k: iface.get(k) for k in ("ssid", "encryption", "key", "hidden", "random_bssid")},
                **{k: radio.get(k) for k in ("device", "txpower", "hwmode", "htmode", "channel")}}
        field = {"hidden": "hidden", "mode": "hwmode", "width": "htmode", "channel": "channel",
                 "tx_power": "txpower", "ssid": "ssid", "key": "key"}.get(setting)
        if field is None:
            raise GlinetError(f"{setting} cannot be changed on this router")
        if setting == "channel":
            value = 0 if value == "auto" else int(value)
        elif setting == "hidden":
            value = bool(value)
        elif setting == "ssid":
            value = str(value).strip()
            if not 1 <= len(value.encode()) <= 32:
                raise GlinetError("the network name must be 1 to 32 characters long")
        elif setting == "key" and not 8 <= len(str(value)) <= 63:
            raise GlinetError("the Wi-Fi password must be 8 to 63 characters long")
        self._write_wifi({**form, field: value})

    def set_guest(self, band: str, enabled: bool) -> None:
        self._changed("wifi")
        radio = next((r for r in self._wifi() if str(r.get("band")).lower() == band), {})
        guest = next((i for i in radio.get("ifaces") or [] if i.get("guest")), None)
        if guest is None:
            raise GlinetError("this router has no guest network on that band")
        self._write_wifi({"iface_name": guest["name"], "init": guest.get("init"), "enabled": enabled})

    def _write_wifi(self, form: dict[str, Any]) -> None:
        self.call("wifi", "set_config", {k: v for k, v in form.items() if v is not None}, timeout=60)
        self._changed("wifi")

    # ----------------------------------------------------------------- modem

    def _here(self) -> dict[str, Any]:
        modem = self.snapshot.get("modem")
        if not modem:
            raise GlinetError("this router has no modem, or it is not answering")
        return {"bus": modem["bus"], "slot": modem["slot"]}

    def set_cellular(self, enabled: bool) -> None:
        self.call("modem", "set_connect" if enabled else "disconnect", self._here(), timeout=SLOW)

    def set_bands(self, *, mode: str | None = None, locked: bool | None = None,
                  bands: dict[str, list[int]] | None = None) -> None:
        """Choose 4G/5G and which bands may be used. What is not given stays."""
        here = self._here()
        now = self.snapshot["modem"].get("bands")
        if not now:
            raise GlinetError("this modem does not let its bands be chosen")
        mode = mode or now["mode"]
        if mode not in (now["modes"] or NETWORK_MODES):
            raise GlinetError(f"unknown network mode {mode}")
        chosen = {g: list(now["chosen"].get(g) or []) for g in BAND_GROUPS}
        if bands is None and mode != "LTE" and now["mode"] == "LTE":
            # While on 4G only, the router keeps no 5G band: coming back wants them all.
            for group in ("NR-NSA", "NR-SA"):
                chosen[group] = chosen[group] or list(now["supported"][group])
        if bands is not None:
            chosen.update(bands)
            locked = True if locked is None else locked
        locked = now["locked"] if locked is None else locked
        form: dict[str, Any] = {**here, "band_enable": locked, "network_mode": mode}
        if locked:
            if not any(chosen.values()):
                chosen = {g: list(now["supported"][g]) for g in BAND_GROUPS}
            if mode == "LTE":
                chosen["NR-NSA"], chosen["NR-SA"] = [], []
                if not chosen["LTE"]:
                    raise GlinetError("4G needs at least one LTE band")
            elif mode == "NR5G" and not (chosen["NR-NSA"] or chosen["NR-SA"]):
                raise GlinetError("5G needs at least one 5G band")
            if chosen["NR-NSA"] and not chosen["LTE"]:
                raise GlinetError("5G NSA works next to 4G: keep at least one LTE band")
            for group, picked in chosen.items():
                extra = set(picked) - set(now["supported"][group])
                if extra:
                    raise GlinetError(f"this modem does not have {group} band {min(extra)}")
            form["band_list"] = {g: sorted(chosen[g]) for g in BAND_GROUPS}
        self.call("modem", "set_band_config", form, timeout=SLOW)
        self._changed("modem")

    def set_sim(self, slot: int) -> None:
        here = self._here()
        config = self.call("modem", "get_slot_failover_config", {"bus": here["bus"]}, timeout=SLOW) or {}
        if slot not in [s["slot"] for s in self.snapshot["modem"]["sims"]]:
            raise GlinetError(f"this router has no SIM slot {slot}")
        self.call("modem", "set_slot_failover_config",
                  {"bus": here["bus"], "enable_switch": False, "current_sim": int(slot),
                   "slot_type": config.get("slot_type") or []}, timeout=SLOW)
        self._changed("modem")

    def set_failover(self, enabled: bool) -> None:
        here = self._here()
        config = self.call("modem", "get_slot_failover_config", {"bus": here["bus"]}, timeout=SLOW) or {}
        self.call("modem", "set_slot_failover_config",
                  {**config, "bus": here["bus"], "enable_switch": enabled}, timeout=SLOW)
        self._changed("modem")

    def restart_modem(self) -> None:
        self.call("modem", "reboot_modem", {"bus": self._here()["bus"]}, timeout=SLOW)

    def send_sms(self, number: str, text: str) -> None:
        number = re.sub(r"[\s().-]", "", str(number))
        if not re.fullmatch(r"\+?\d{2,20}", number):
            raise GlinetError("that is not a phone number")
        if not text:
            raise GlinetError("the message is empty")
        self.call("modem", "send_sms",
                  {**self._here(), "phone_number": number, "body": text, "timeout": 0}, timeout=SLOW)
        self._changed("modem")

    def delete_sms(self, message: str | None = None) -> None:
        """Delete one message, or every one already read."""
        what = {"name": message, "scope": ONE_SMS} if message else {"scope": READ_SMS}
        self.call("modem", "remove_sms", {"bus": self._here()["bus"], **what}, timeout=SLOW)
        self._changed("modem")

    # -------------------------------------------------------------- the rest

    def set_service(self, key: str, enabled: bool) -> None:
        if key == "goodcloud":
            form: dict[str, Any] = {"cloud_enable": enabled}
            if enabled:
                known = (self._topics.get("cloud.status") or {}).get("cloud_url")
                form["url"] = known or "https://www.goodcloud.xyz"
            self.call("cloud", "set_config", form, timeout=SLOW)
            return
        if key == "wireguard_server":
            self.call("wg-server", "start" if enabled else "stop", timeout=SLOW)
            return
        if key == "goodpas":
            primary = self._goodpas.get("attempt_to_be") == "primary"
            self.call("mptun", ("start" if enabled else "pause") + ("_service" if primary else "_connect"),
                      timeout=SLOW)
            return
        if key.startswith("nas_") and self._storage_service:
            self._share(key[4:], enabled)
            return
        if key not in SERVICES:
            raise GlinetError(f"unknown service {key}")
        service, field, along = SERVICES[key]
        form = {field: enabled}
        config = self.call(service, "get_config") or {}
        form.update({k: config[k] for k in along if k in config})
        if key == "upnp":
            form = {"enabled": enabled, "policy_mode": config.get("policy_mode") or "all",
                    "rules": config.get("rules") or []}
        self.call(service, "set_config", form, timeout=60)
        self._changed(service)

    def account_page(self, service: str) -> str:
        """The address where the person ties this router to their own account."""
        if service == "tailscale":
            address = web((self.call("tailscale", "get_auth_url", timeout=SLOW) or {}).get("auth_url"))
        elif service == "goodcloud":
            reply = self.call("cloud", "get_bind_url", timeout=SLOW) or {}
            address = web(reply.get("url"))
            if address and "=" in address.partition("?")[2]:
                address += f"&type={3 if reply.get('rebind') else 0}"
        else:
            raise GlinetError(f"{service} needs no account")
        if not address:
            raise GlinetError("the router gave no address yet: try again in a moment")
        return address

    def settings(self, service: str) -> dict[str, Any]:
        """What the person can choose for this service, and what is chosen now."""
        if service == "dns":
            return self._dns_settings()
        if service not in OPTIONS:
            raise GlinetError(f"{service} has no settings here")
        config = self.call(SERVICES[service][0], "get_config") or {}
        if not config.get(SERVICES[service][1]):
            raise GlinetError(f"turn {service} on first")
        found: dict[str, Any] = {"values": {
            key: type(default)(config.get(key) or default) for key, default in OPTIONS[service].items()}}
        if service == "tailscale":
            nodes = (self.read("tailscale", "get_exit_node_list", timeout=SLOW) or {}).get("exit_node_list")
            found["lan"] = config.get("lan_ip") or None
            found["nodes"] = [
                {"ip": str(n["ip"]), "name": n.get("location") or None, "provider": n.get("provider") or None}
                for n in nodes or [] if n.get("ip")]
        return found

    def _dns_settings(self) -> dict[str, Any]:
        config = self.call("dns", "get_config") or {}
        providers = self.read("dns", "get_info", every=3600, timeout=SLOW)
        busy = None
        for name in ("adguard", "tor"):
            service, field, _along = SERVICES[name]
            if (self.read(service, "get_config", every=120) or {}).get(field) is True:
                busy = busy or name
        by_hand = config.get("provider") == "manual"
        return {
            "values": {
                "mode": str(config.get("mode") or "auto") if config.get("manual_enable", True) else "auto",
                "servers": [str(s) for s in config.get("manual_list") or []],
                "provider": config.get("provider") or "",
                "proto": config.get("proto_manual" if by_hand else "proto") or "",
                "server": str((config.get("servers_list") or [""])[0]),
                "force_dns": bool(config.get("force_dns")),
                "rebind_protection": bool(config.get("rebind_protection")),
            },
            # Those asking for an account or an address of one's own stay in the router's panel.
            "providers": [
                {"id": str(p["provider"]), "protocols": [str(x) for x in p.get("sup_proto") or []],
                 "servers": [{"name": str(s["name"]), "about": s.get("description") or None}
                             for s in p.get("server_list") or [] if s.get("name")]}
                for p in (providers if isinstance(providers, list) else [])
                if p.get("provider") not in (None, "manual", "nextdns") and p.get("sup_proto") and p.get("server_list")
            ],
            "busy": busy,
        }

    def configure(self, service: str, values: dict[str, Any]) -> None:
        """Change what differs from now, and leave the rest of the service as it is."""
        found = self.settings(service)
        now = found["values"]
        if not isinstance(values, dict) or not set(values) <= set(now):
            raise GlinetError(f"unknown setting for {service}")
        want = {**now, **values}
        for key, value in now.items():
            if type(want[key]) is not type(value):
                raise GlinetError(f"{key} is not what it should be")
        if service == "dns":
            self._configure_dns(found, want)
        elif want != now:
            if service == "tailscale":
                self._check_exit_node(found, want)
            if service == "zerotier":
                want["id"] = self._network_id(want["id"])
            name, field, _along = SERVICES[service]
            self.call(name, "set_config", {field: True, **want}, timeout=60)
            self._changed(name)

    @staticmethod
    def _check_exit_node(found: dict[str, Any], want: dict[str, Any]) -> None:
        """Refuse what would leave everyone behind the router without the internet."""
        chosen = want["exit_node_ip"]
        if not chosen:
            return
        node = next((n for n in found["nodes"] if n["ip"] == chosen), None)
        if node is None and chosen != found["values"]["exit_node_ip"]:
            raise GlinetError("this exit node is not there any more")
        if want["run_exit_node"]:
            raise GlinetError("the router cannot be an exit node while it uses another one")
        if not want["masq"] and (not want["lan_enabled"] or (node or {}).get("provider") == "mullvad"):
            raise GlinetError("with an exit node, IP masquerading has to be on or the devices lose the internet")

    def _configure_dns(self, found: dict[str, Any], want: dict[str, Any]) -> None:
        now, mode = found["values"], want["mode"]
        if mode != now["mode"] or any(want[key] != now[key] for key in DNS_MODES.get(mode, ())):
            if found["busy"]:
                raise GlinetError(f"{found['busy']} is on and answers for names: turn it off first")
            if mode not in DNS_MODES:
                raise GlinetError(f"unknown DNS mode {mode}")
            config = self.call("dns", "get_config") or {}
            form: dict[str, Any] = {
                "manual_enable": mode != "auto", "mode": mode, "override_vpn": bool(config.get("override_vpn")),
                "manual_local_dns": bool(config.get("manual_local_dns"))}
            if mode == "manual":
                servers = [s for s in (str(s).strip() for s in want["servers"]) if s]
                if 4 not in [dns_server(s) for s in servers] or len(servers) > DNS_SERVERS:
                    raise GlinetError(f"give one to {DNS_SERVERS} DNS servers, at least one of them IPv4")
                form["manual_list"] = servers
            elif mode == "secure":
                provider = next((p for p in found["providers"] if p["id"] == want["provider"]), None)
                if (provider is None or want["proto"] not in provider["protocols"]
                        or want["server"] not in [s["name"] for s in provider["servers"]]):
                    raise GlinetError("this encrypted DNS is not among the router's own")
                form.update(provider=want["provider"], proto=want["proto"], servers_list=[want["server"]])
                if want["provider"] == "controld":
                    form["controld_type"] = 1  # the free plan, the one without an account
            self.call("dns", "set_config", form, timeout=SLOW)
        options = {key: want[key] for key in ("rebind_protection", "force_dns")}
        if any(now[key] != value for key, value in options.items()):
            self.call("dns", "set_config", options, timeout=SLOW)
        self._changed("dns")

    @staticmethod
    def _network_id(text: Any) -> str:
        network = str(text).strip().lower()
        if not re.fullmatch(r"[0-9a-f]{16}", network):
            raise GlinetError("a ZeroTier network ID is 16 characters, 0-9 and a-f")
        return network

    def join_zerotier(self, network: str) -> None:
        network = self._network_id(network)
        config = self.call("zerotier", "get_config") or {}
        self.call("zerotier", "set_config", {
            "enabled": True, "id": network, "lan_enabled": bool(config.get("lan_enabled")),
            "wan_enabled": bool(config.get("wan_enabled"))}, timeout=60)
        self._changed("zerotier")

    def _share(self, protocol: str, enabled: bool) -> None:
        # The panel always sends every protocol, so the same is done here.
        config = self.call(self._storage_service, "get_proto_config") or {}
        protocols = config.get("res") or []
        if not any(p.get("name") == protocol for p in protocols):
            raise GlinetError(f"this router does not share through {protocol}")
        self.call(self._storage_service, "set_proto_config", {"protos": [
            {**p, "enable": int(enabled)} if p.get("name") == protocol else p for p in protocols
        ]}, timeout=60)
        self._changed(self._storage_service)

    def start_storage(self) -> None:
        if not self._storage_service:
            raise GlinetError("this router cannot share disks")
        self.call(self._storage_service, "start", timeout=60)
        self._changed(self._storage_service)

    def eject_disk(self, disk: str) -> None:
        if not any(d["id"] == disk for d in (self.snapshot.get("storage") or {}).get("disks") or []):
            raise GlinetError("that disk is not there")
        self.call(self._storage_service, "eject_disk", {"dev_name": disk}, timeout=SLOW)
        self._changed(self._storage_service)

    def plugins(self, search: str = "", status: int = ALL_PLUGINS, limit: int = 40) -> list[dict[str, Any]]:
        """Packages of the router: every one, or only the installed or outdated ones."""
        form: dict[str, Any] = {"status": status, "limit": limit, "page": 1}
        if search:
            form["search_condition"] = search
        reply = self.call("plugins", "get_list", form, timeout=SLOW) or {}
        return [
            {"name": p["name"], "version": p.get("version"), "new_version": p.get("new_version") or None,
             "size": p.get("size") or None, "installed": p.get("status") != 0,
             "updatable": p.get("status") == 2, "removable": bool(p.get("uninstallable"))}
            for p in reply.get("packages") or [] if p.get("name")
        ]

    def _plugin(self, name: str) -> dict[str, Any]:
        found = next((p for p in self.plugins(name, limit=200) if p["name"] == name), None)
        if found is None:
            raise GlinetError(f"this router knows no package called {name}")
        return found

    def install_plugin(self, name: str) -> None:
        self._plugin(name)
        self.call("plugins", "install_package", {"name": [name]}, timeout=PACKAGES)
        self._changed("plugins")

    def remove_plugin(self, name: str) -> None:
        if not self._plugin(name)["removable"]:
            raise GlinetError(f"{name} belongs to the firmware and cannot be removed")
        self.call("plugins", "remove_package", {"name": name, "force": False}, timeout=PACKAGES)
        self._changed("plugins")

    def refresh_plugins(self) -> None:
        """Download the list of packages again."""
        self.call("plugins", "update_repository", timeout=PACKAGES)
        self._changed("plugins")

    def set_tunnel(self, tunnel: Any, enabled: bool) -> None:
        self.call("vpn-client", "set_tunnel", {"tunnel_id": tunnel, "enabled": enabled}, timeout=SLOW)
        self._changed("vpn-client")

    def set_led(self, enabled: bool) -> None:
        self.call("led", "set_config", {"led_enable": enabled})
        self._changed("led")

    def set_fan(self, temperature: float) -> None:
        self.call("fan", "set_config", {"temperature": int(temperature)})
        self._changed("fan")

    # ---------------------------------------------------------- by name

    def perform(self, action: str, args: dict[str, Any]) -> Any:
        """One change, or something to read before one, for the sidebar page or the app."""
        on = bool(args.get("enabled"))
        if action == "cellular":
            self.set_cellular(on)
        elif action == "bands":
            self.set_bands(mode=args.get("mode"), locked=args.get("locked"), bands=args.get("bands"))
        elif action == "sim":
            self.set_sim(int(args["slot"]))
        elif action == "failover":
            self.set_failover(on)
        elif action == "restart_modem":
            self.restart_modem()
        elif action == "send_sms":
            self.send_sms(args["number"], args["text"])
        elif action == "delete_sms":
            self.delete_sms(args.get("id"))
        elif action == "service":
            self.set_service(args["service"], on)
        elif action == "account":
            return self.account_page(str(args["service"]))
        elif action == "zerotier":
            self.join_zerotier(args["id"])
        elif action == "settings":
            return self.settings(str(args["service"]))
        elif action == "configure":
            self.configure(str(args["service"]), args["values"])
        elif action == "tunnel":
            self.set_tunnel(args["id"], on)
        elif action == "guest":
            self.set_guest(args["band"], on)
        elif action == "fan":
            self.set_fan(args["temperature"])
        elif action == "limit":
            self.limit_client(args["mac"], float(args.get("down") or 0), float(args.get("up") or 0))
        elif action == "storage":
            self.start_storage()
        elif action == "eject":
            self.eject_disk(args["id"])
        elif action == "plugins":
            return self.plugins(str(args.get("search") or ""), int(args.get("status", ALL_PLUGINS)))
        elif action == "install_plugin":
            self.install_plugin(args["name"])
        elif action == "remove_plugin":
            self.remove_plugin(args["name"])
        elif action == "refresh_plugins":
            self.refresh_plugins()
        else:
            raise GlinetError(f"unknown action {action}")
        return None


def features(data: dict[str, Any] | None) -> set[str]:
    """What this router offers, to notice when something new turns up."""
    if not data:
        return set()
    modem = data.get("modem") or {}
    return (
        {key for key in ("modem", "sms", "fan", "update", "plugins") if data.get(key)}
        | ({"disks"} if (data.get("storage") or {}).get("disks") else set())
        | {key for key in ("bands", "failover") if modem.get(key) is not None}
        | {f"service {key}" for key in data.get("services") or {}}
        | {f"tunnel {tunnel['id']}" for tunnel in data.get("tunnels") or []}
        | {f"way {name}" for name in data.get("wans") or {}}
    )


def attach(api: Any) -> bool:
    """Give an OpenWrtApi the GL.iNet side of its router, when there is one.

    On these routers the panel owns port 80 and ubus sits behind LuCI's own
    port, so the address the person typed is moved there when needed.
    """
    url = urllib.parse.urlsplit(api.base_url)
    plain = f"{url.scheme}://{url.hostname}"
    base = find([api.base_url, plain], api._http)
    if base is None:
        return False
    for candidate in (api.base_url, f"http://{url.hostname}:8080", f"https://{url.hostname}:8443"):
        try:
            answer = api._http.post(
                f"{candidate}/ubus",
                json={"jsonrpc": "2.0", "id": 1, "method": "list", "params": ["session"]},
                timeout=5, allow_redirects=False,
            ).json()
        except (requests.exceptions.RequestException, ValueError):
            continue
        if isinstance(answer, dict) and "jsonrpc" in answer:
            api.base_url = candidate
            break
    api.glinet = GlinetApi(base, api.username, api.password, api._http)
    return True
