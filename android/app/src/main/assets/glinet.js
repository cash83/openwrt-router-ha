/* The GL.iNet side of a router, for the app without Home Assistant.
 *
 * Same readings and same changes as the integration's glinet.py, in the same
 * shape (tests/test_app.py compares the two). JSON-RPC at /rpc goes through
 * the Android side; the modem's state comes from the websocket at /ws.
 */
(function () {
  "use strict";

  const TOPICS = ["cellular.modems_info", "cellular.modems_status", "cellular.networks_info", "cloud.status", "mptun.IPRB_status"];
  // A topic this router never answered is, after a few silences, only tried now and then.
  const SILENCES = 3, TRY_AGAIN = 20;
  const ALL_PLUGINS = 4, LIST_LOADING = 1;
  const TECHNOLOGY = { 2: "2G", 3: "3G", 4: "4G", 41: "4G+", 5: "5G SA", 51: "5G NSA" };
  const MODES = ["AUTO", "NR5G", "LTE"];
  const GROUPS = ["LTE", "NR-NSA", "NR-SA"];
  const POWER = { Max: "Maximum", High: "High", Medium: "Medium", Low: "Low" };
  const FAN_MAXIMUM = 90;
  const ACCESS_DENIED = -32000, METHOD_NOT_FOUND = -32601, LOGIN_PAUSE = 1800000, WS_WAIT = 4000;
  // key: [service, field that says on or off, fields to send along when changing it]
  const SERVICES = {
    adguard: ["adguardhome", "enabled", ["dns_enabled", "override_vpn"]],
    tor: ["tor", "enable", ["manual", "countries"]],
    tailscale: ["tailscale", "enabled", ["exit_node_ip", "run_exit_node", "wan_enabled", "lan_enabled", "masq"]],
    zerotier: ["zerotier", "enabled", ["id", "lan_enabled", "wan_enabled"]],
    ddns: ["ddns", "enable_ddns", []],
    upnp: ["upnp", "enabled", ["policy_mode", "rules"]],
  };

  const TAILSCALE = { 1: "login", 2: "approval", 3: "connected", 4: "connecting" };
  const TAILSCALE_PAGE = "https://login.tailscale.com/admin/machines";
  const ZEROTIER_PAGE = "https://my.zerotier.com/";
  const ADGUARD_PORT = 3000;
  // What can be chosen for services that are on; DNS has rules of its own.
  const OPTIONS = {
    adguard: { dns_enabled: false, override_vpn: false },
    tailscale: { lan_enabled: false, wan_enabled: false, masq: false, run_exit_node: false, exit_node_ip: "" },
    zerotier: { id: "", lan_enabled: false, wan_enabled: false },
  };
  // The parts of the DNS choice that matter in each mode.
  const DNS_MODES = { auto: [], manual: ["servers"], secure: ["provider", "proto", "server"] };
  const DNS_SERVERS = 4;
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const kind = (value) => (Array.isArray(value) ? "list" : value === null ? "null" : typeof value);

  /** An address a browser can be sent to, or nothing. */
  const web = (address) => {
    const text = String(address || "").trim();
    return /^https?:\/\/[^\s/]/.test(text) ? text : null;
  };
  const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const real = (value) => (value == null || value === "" || value === -32768 ? null : value);
  const round = (value, digits) => Math.round(value * 10 ** digits) / 10 ** digits;
  const cellLabel = (cell) => (real(cell.band) == null ? null : `${[5, 51].includes(cell.network_type) ? "n" : "B"}${cell.band}`);
  const modeLabel = (mode) => {
    const text = String(mode).toLowerCase();
    const found = [["be", "Wi-Fi 7"], ["ax", "Wi-Fi 6"], ["ac", "Wi-Fi 5"], ["n", "Wi-Fi 4"]].find(([mark]) => text.includes(mark));
    return found ? `${found[1]} (${mode})` : String(mode);
  };

  class GlinetError extends Error {
    constructor(message, code) { super(message); this.code = code; }
  }
  class GlinetAuthError extends GlinetError {}

  /** The IP version of a DNS server written as `address` or `address#port`. */
  const dnsServer = (text) => {
    const [address, ...rest] = text.split("#");
    const port = rest.join("#");
    const bad = () => new GlinetError(`${text} non è l'indirizzo di un server DNS`);
    if (rest.length && !(/^\d+$/.test(port) && Number(port) >= 1 && Number(port) <= 65535)) throw bad();
    if (/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){3}$/.test(address) && address.split(".").every((n) => Number(n) < 256)) return 4;
    if (address.includes(":") && /^[0-9a-f:.]+$/i.test(address)) {
      try { if (new URL(`http://[${address}]/`)) return 6; } catch (error) { /* not an address */ }
    }
    throw bad();
  };
  const networkId = (text) => {
    const id = String(text).trim().toLowerCase();
    if (!/^[0-9a-f]{16}$/.test(id)) throw new GlinetError("l'ID della rete ha 16 caratteri, 0-9 e a-f");
    return id;
  };

  const challenge = { jsonrpc: "2.0", id: 1, method: "challenge", params: { username: "root" } };

  /** The first of these addresses where GL.iNet's own interface answers. */
  async function find(hosts, http) {
    for (const host of new Set(hosts)) {
      for (const base of host.startsWith("https") ? [host] : [host, host.replace(/^http:/i, "https:")]) {
        const reply = await http(base + "/rpc", challenge);
        const json = reply && reply.json;
        if (isObject(json) && "jsonrpc" in json && ((json.result && json.result.nonce) || json.error)) return base;
        // Only a router that sends everybody to https is worth asking there.
        if (!reply || ![301, 302, 307, 308].includes(reply.status)) break;
      }
    }
    return null;
  }

  class Glinet {
    /** `prove(user, password, challenge)` gives the login proof; the hashing is done by the Android side. */
    constructor(base, username, password, http, prove) {
      Object.assign(this, { base, username, password, http, prove });
      this.session = null;
      this.refusedUntil = 0;
      this.missing = new Set();
      this.kept = new Map();
      this.topics = {};
      this.silent = {};
      this.readings = 0;
      this.storageService = null;
      this.counted = null;
      this.snapshot = {};
    }

    /** Give a DirectRouter the GL.iNet side of its router, when there is one. */
    static async attach(router, prove) {
      const url = new URL(router.base);
      const base = await find([router.base, `${url.protocol}//${url.hostname}`], router.http);
      if (!base) return false;
      const list = { jsonrpc: "2.0", id: 1, method: "list", params: ["session"] };
      for (const candidate of [router.base, `http://${url.hostname}:8080`, `https://${url.hostname}:8443`]) {
        const reply = await router.http(candidate + "/ubus", list);
        if (reply && isObject(reply.json) && "jsonrpc" in reply.json) { router.base = candidate; break; }
      }
      router.glinet = new Glinet(base, router.username, router.password, router.http, prove);
      return true;
    }

    // ---------------------------------------------------------------- rpc

    async post(method, params, slow) {
      const reply = await this.http(this.base + "/rpc", { jsonrpc: "2.0", id: 1, method, params }, slow);
      if (!reply || reply.status !== 200 || !reply.json) throw new Error("unreachable");
      const error = reply.json.error;
      if (error) throw new GlinetError(String(error.message || JSON.stringify(error)), error.code);
      return reply.json.result;
    }

    /** A refusal is not repeated for a while: the router locks the account after a few. */
    async login() {
      if (Date.now() < this.refusedUntil) throw new GlinetAuthError("il router ha appena rifiutato l'accesso");
      try {
        const asked = await this.post("challenge", { username: this.username });
        const hash = this.prove(this.username, this.password, asked);
        if (!hash) throw new GlinetError("accesso GL.iNet non riconosciuto");
        this.session = (await this.post("login", { username: this.username, hash })).sid;
        if (!this.session) throw new GlinetError("nessuna sessione");
      } catch (error) {
        if (error.message === "unreachable") throw error;
        this.refusedUntil = Date.now() + LOGIN_PAUSE;
        throw new GlinetAuthError("il router ha rifiutato l'accesso: " + error.message, error.code);
      }
    }

    /** `slow` is for what takes minutes, such as installing a package. */
    async call(service, method, args, slow) {
      for (let attempt = 1; ; attempt += 1) {
        if (!this.session) await this.login();
        try {
          const result = await this.post("call", [this.session, service, method, args || {}], slow);
          if (isObject(result) && result.err_code) throw new GlinetError(String(result.err_msg || result.err_code), result.err_code);
          return result;
        } catch (error) {
          if (error.code !== ACCESS_DENIED || attempt > 1) throw error;
          this.session = null;
        }
      }
    }

    /** A reading that may not exist here, asked again at most `every` seconds. */
    async read(service, method, args, every) {
      const name = `${service}.${method}`;
      if (this.missing.has(name)) return null;
      const kept = this.kept.get(name);
      if (kept && every && Date.now() - kept[0] < every * 1000) return kept[1];
      try {
        const result = await this.call(service, method, args);
        this.kept.set(name, [Date.now(), result]);
        return result;
      } catch (error) {
        if (error instanceof GlinetAuthError) throw error;
        if (error.code === METHOD_NOT_FOUND) this.missing.add(name);
        return kept ? kept[1] : null;
      }
    }

    changed(...services) {
      for (const name of [...this.kept.keys()]) if (services.includes(name.split(".")[0])) this.kept.delete(name);
    }

    /** Subscribe, take the first message about each topic, hang up. */
    readTopics(topics) {
      return new Promise((resolve) => {
        const found = {};
        let socket = null;
        const done = () => {
          clearTimeout(timer);
          if (socket) { socket.onclose = socket.onerror = socket.onmessage = null; try { socket.close(); } catch (e) { /* closed */ } }
          resolve(found);
        };
        const timer = setTimeout(done, WS_WAIT);
        try { socket = new WebSocket(this.base.replace(/^http/i, "ws") + "/ws?sid=" + encodeURIComponent(this.session)); } catch (e) { return done(); }
        socket.onopen = () => topics.forEach((name) => socket.send(JSON.stringify({ cmd: "subscribe", name })));
        socket.onmessage = (event) => {
          let item = null;
          try { item = JSON.parse(event.data); } catch (e) { return; }
          if (item && topics.includes(item.name)) found[item.name] = item.data;
          if (topics.every((name) => name in found)) done();
        };
        socket.onerror = socket.onclose = done;
        return undefined;
      });
    }

    async listen() {
      this.readings += 1;
      const asked = TOPICS.filter((t) => (this.silent[t] || 0) < SILENCES || this.readings % TRY_AGAIN === 0);
      const found = await this.readTopics(asked);
      Object.assign(this.topics, found);
      if (Object.keys(found).length) {
        for (const t of asked) this.silent[t] = t in this.topics ? 0 : (this.silent[t] || 0) + 1;
      }
    }

    // ----------------------------------------------------------- readings

    async collect() {
      const status = (await this.read("system", "get_status")) || {};
      if (this.session) await this.listen();
      const info = (await this.read("system", "get_info", {}, 3600)) || {};
      const system = status.system || {};
      const cpu = system.cpu || {};
      const storage = await this.storage(info);
      const services = await this.services(status, storage);
      this.snapshot = {
        model: info.model ?? null, firmware: info.firmware_version ?? null, temperature: cpu.temperature ?? null,
        wans: Object.fromEntries((status.network || []).filter((i) => i.interface)
          .map((i) => [i.interface, { online: Boolean(i.online), up: Boolean(i.up) }])),
        modem: await this.modem(), sms: await this.sms(), fan: await this.fan(info),
        led: ((await this.read("led", "get_config", {}, 300)) || {}).led_enable ?? null,
        storage, plugins: await this.pluginCount(), services,
        accounts: await this.accounts(services), links: this.links(info, services), dns: await this.dns(services),
        tunnels: await this.tunnels(), update: await this.update(info),
      };
      return this.snapshot;
    }

    get modems() { return (this.topics["cellular.modems_info"] || {}).modems || []; }

    async modem() {
      const info = this.modems.find((m) => m.type === 0) || this.modems[0];
      if (!info) return null;
      const bus = info.bus;
      const ofBus = (topic, key) => ((this.topics[topic] || {})[key] || []).filter((i) => i.bus === bus);
      const state = ofBus("cellular.modems_status", "modems")[0] || {};
      const slot = state.current_sim_slot || 1;
      const cards = Object.fromEntries((state.simcard || []).map((c) => [c.slot, c]));
      const card = cards[slot] || {};
      const network = ofBus("cellular.networks_info", "networks").find((n) => n.slot === slot) || {};
      const radio = (await this.read("modem", "get_cell_info", { bus, slot })) || {};
      const chosen = await this.read("modem", "get_band_config", { bus, slot }, 300);
      const failover = await this.read("modem", "get_slot_failover_config", { bus }, 300);
      const traffic = Object.fromEntries((((await this.read("modem", "get_traffic_config", { bus }, 60)) || {}).traffic || [])
        .map((t) => [t.slot, t]));
      const picked = (isObject(chosen) && chosen.band_list) || {};
      const sims = [];
      for (let number = 1; number <= Number(info.sim_slot_num || 1); number += 1) {
        const sim = cards[number] || {};
        const used = (traffic[number] || {}).traffic_total ?? sim.traffic_total;
        sims.push({
          slot: number, name: sim.name || `SIM ${number}`, esim: sim.type === 1, active: number === slot,
          used_bytes: /^\d+$/.test(String(used ?? "")) && used !== 0 ? Number(used) : null,
        });
      }
      const technology = card.technology || radio.network_type;
      return {
        bus, slot, name: info.name ?? null, vendor: info.vendor ?? null, version: info.version ?? null,
        enabled: Boolean(state.dial_enable), connected: card.dial_status === 0,
        technology: TECHNOLOGY[technology] || technology || null, strength: real(card.strength),
        operator: network.carrier || card.name || null, apn: network.apn || card.apn || null,
        interface: network.network_interface ?? null, ip: (network.ipv4 || {}).ip ?? null,
        cell_id: real(radio.cell_id), tac: real(radio.tac),
        cells: (radio.signal || []).map((c) => ({
          band: cellLabel(c), primary: !c.ca, bandwidth: real(c.bandwidth), channel: real(c.earfcn), pci: real(c.pci),
          rsrp: real(c.rsrp), rsrq: real(c.rsrq), sinr: real(c.sinr), rssi: real(c.rssi), strength: real(c.strength),
        })),
        sims,
        bands: !isObject(chosen) || !("network_mode" in chosen) ? null : {
          locked: Boolean(chosen.band_enable), mode: chosen.network_mode || "AUTO",
          chosen: Object.fromEntries(GROUPS.map((g) => [g, [...(picked[g] || [])].sort((a, b) => a - b)])),
          supported: Object.fromEntries(GROUPS.map((g) => [g, [...((info.band || {})[g] || [])]])),
          modes: (info.support_network_type || []).filter((m) => MODES.includes(m)),
        },
        failover: isObject(failover) ? failover.enable_switch ?? null : null,
        sms: Boolean(info.sms_support),
      };
    }

    async sms() {
      const modem = this.modems.find((m) => m.sms_support);
      if (!modem) return null;
      const reply = await this.read("modem", "get_sms_list", { bus: modem.bus }, 60);
      if (!isObject(reply)) return null;
      const received = (reply.list || []).filter((m) => [0, 1].includes(m.status) && m.phone_number).map((m) => ({
        id: m.name ?? null, from: m.phone_number, body: m.body ?? null, date: m.date ?? null, slot: m.slot ?? null, unread: m.status === 0,
      }));
      received.sort((a, b) => (String(a.date || "") < String(b.date || "") ? 1 : String(a.date || "") > String(b.date || "") ? -1 : 0));
      return { unread: received.filter((m) => m.unread).length, received };
    }

    async fan(info) {
      const config = await this.read("fan", "get_config", {}, 300);
      if (!isObject(config) || config.temperature == null) return null;
      return {
        rpm: ((await this.read("fan", "get_status")) || {}).speed || 0, starts_at: config.temperature,
        minimum: (info.software_feature || {}).minimum_temperature || 70, maximum: FAN_MAXIMUM,
      };
    }

    /** Disks on the router and how they are shared, where it can share them. */
    async storage(info) {
      const feature = info.software_feature || {};
      if (!feature.ksmbd && !feature.nas) return null;
      const service = this.storageService = feature.ksmbd ? "ksmbd" : "nas-web";
      const state = await this.read(service, "get_status", {}, 300);
      if (!isObject(state)) return null;
      const enabled = Boolean(state.enable);
      const shares = (enabled && (await this.read(service, "get_proto_config", {}, 300))) || {};
      const disks = (await this.read(service, "get_disk_list", {}, 60)) || {};
      return {
        enabled,
        protocols: Object.fromEntries((shares.res || []).filter((p) => p.name).map((p) => [p.name, Boolean(p.enable)])),
        disks: (disks.disk || []).flatMap((disk) => (disk.part || []).map((part) => ({
          id: part.dev_name ?? null, name: part.label || part.disk_name || null, sd_card: disk.sd_card === 1,
          type: part.fs_type ?? null, free: Math.round(Number(part.free_size || 0)), total: Math.round(Number(part.total_len || 0)),
        }))),
      };
    }

    async pluginCount() {
      const reply = await this.read("plugins", "get_repository_status", {}, 3600);
      if (!isObject(reply)) return null;
      if (reply.status === LIST_LOADING || reply.count_installed == null) {
        this.changed("plugins"); // no numbers while the list is downloaded: ask again next time
        return this.counted;
      }
      this.counted = { installed: Number(reply.count_installed), updates: Number(reply.count_updatable || 0) };
      return this.counted;
    }

    get goodpas() { return (this.topics["mptun.IPRB_status"] || {}).status || {}; }

    async services(status, storage) {
      const found = {};
      for (const [key, [service, field]] of Object.entries(SERVICES)) {
        const config = await this.read(service, "get_config", {}, 120);
        if (isObject(config) && typeof config[field] === "boolean"
          // Nothing to turn on before ZeroTier is told which network to join.
          && (key !== "zerotier" || config.id)) found[key] = config[field];
      }
      const cloud = this.topics["cloud.status"] || {};
      if (typeof cloud.cloud_enable === "boolean") found.goodcloud = cloud.cloud_enable;
      // Nothing to turn on before GoodPAS is set up with a GL.iNet account.
      if (this.goodpas.attempt_to_be) found.goodpas = String(this.goodpas.enabled) === "1";
      for (const [name, shared] of Object.entries((storage || {}).protocols || {})) found[`nas_${name}`] = shared;
      for (const item of status.service || []) {
        if (["wgserver", "wg-server"].includes(item.name)) found.wireguard_server = Boolean(item.status);
      }
      return found;
    }

    /** Services that only work once tied to an account, and how far that is. */
    async accounts(services) {
      const found = {};
      if (services.tailscale) {
        const state = (await this.read("tailscale", "get_status")) || {};
        found.tailscale = { state: TAILSCALE[state.status] || null, address: state.address_v4 || null };
      }
      const zerotier = await this.read("zerotier", "get_config", {}, 120);
      if (isObject(zerotier) && !zerotier.id) found.zerotier = { state: "login", address: null };
      if (services.goodcloud) {
        const cloud = this.topics["cloud.status"] || {};
        found.goodcloud = { state: cloud.username && !cloud.token_invalid ? "connected" : "login", address: null };
      }
      return found;
    }

    /** Where the router and its services have pages of their own. */
    links(info, services) {
      const cloud = this.topics["cloud.status"] || {};
      const found = { panel: this.base };
      if (services.adguard) found.adguard = `http://${new URL(this.base).hostname}:${ADGUARD_PORT}`;
      if (services.tailscale) found.tailscale = TAILSCALE_PAGE;
      if ("zerotier" in services) found.zerotier = ZEROTIER_PAGE;
      if (services.ddns && /^[A-Za-z0-9-]+$/.test(info.ddns || "")) found.ddns = `https://${info.ddns}.glddns.com`;
      if (services.goodcloud && web(cloud.cloud_url)) found.goodcloud = web(cloud.cloud_url);
      if ("goodpas" in services && web(cloud.aw_url)) found.goodpas = web(cloud.aw_url);
      return found;
    }

    /** Who answers for names: "auto" is whoever provides the line. */
    async dns(services) {
      const config = await this.read("dns", "get_config", {}, 120);
      if (!isObject(config) || !config.mode) return null;
      if (services.adguard) return "adguard";
      return config.manual_enable ?? true ? String(config.mode) : "auto";
    }

    async tunnels() {
      const reply = await this.read("vpn-client", "get_tunnel", {}, 60);
      const items = isObject(reply) ? reply.tunnels : reply;
      return (items || []).filter((t) => isObject(t) && t.tunnel_id != null)
        .map((t) => ({ id: t.tunnel_id, name: t.name || `VPN ${t.tunnel_id}`, enabled: Boolean(t.enabled) }));
    }

    async update(info) {
      const reply = await this.read("upgrade", "check_firmware_online", {}, 43200);
      if (!isObject(reply)) return null;
      const installed = reply.current_version || info.firmware_version;
      return { installed, latest: reply.version_new || installed };
    }

    // ------------------------------------------------------------ clients

    async clients() {
      const reply = (await this.read("clients", "get_list")) || {};
      return (reply.clients || []).filter((c) => c.online && c.mac).map((c) => {
        const place = String(c.iface || "").toLowerCase();
        return {
          mac: c.mac, ip: c.ip ?? null, name: c.alias || c.name || null,
          band: place.includes("2.4") || place === "2g" ? "2g" : place.includes("5g") ? "5g" : place.includes("6g") ? "6g" : "wired",
          down: round(((c.rx || 0) * 8) / 1e6, 3), up: round(((c.tx || 0) * 8) / 1e6, 3),
          used_down: round(Number(c.total_rx || 0) / 1048576, 1), used_up: round(Number(c.total_tx || 0) / 1048576, 1),
          blocked: Boolean(c.blocked),
          limit_down: round(((c.limit_rx || 0) * 8) / 1000, 1), limit_up: round(((c.limit_tx || 0) * 8) / 1000, 1),
        };
      });
    }

    async blockClient(mac, blocked) {
      const mode = ((await this.call("black_white_list", "get_config")) || {}).mode || "black";
      // On an allow list, being on it is what lets a device through.
      const add = mode === "black" ? blocked : !blocked;
      await this.call("black_white_list", "set_single_mac", { mode, operate: add ? "add" : "del", mac });
    }

    limitClient(mac, down, up) {
      if (!down && !up) return this.call("qos", "remove_speed_limit_rule", { mac });
      // The router counts these in kilobytes per second.
      return this.call("qos", "set_speed_limit_rule", { mac, download: Math.round(down * 125), upload: Math.round(up * 125) });
    }

    // -------------------------------------------------------------- Wi-Fi

    async wifi() { return ((await this.read("wifi", "get_config", {}, 60)) || {}).res || []; }

    static main(radio) { return (radio.ifaces || []).find((i) => !i.guest && !i.iot) || null; }

    /** The radios as this router's own panel describes them. */
    async overlay(radios) {
      let described;
      try { described = await this.wifi(); } catch (error) {
        if (error instanceof GlinetError) return radios;
        throw error;
      }
      const name = (r) => String(r.band || "").toLowerCase();
      for (const radio of [...described].sort((a, b) => name(a).localeCompare(name(b)))) {
        const band = name(radio), iface = Glinet.main(radio);
        if (!["2g", "5g", "6g"].includes(band) || !iface) continue;
        const width = String(radio.htmode || ""), mode = String(radio.hwmode || "");
        const widest = String((radio.htmodes || {})[mode] || "");
        const widths = {};
        if (/^\d+$/.test(widest)) for (const w of [20, 40, 80, 160, 320]) if (w <= Number(widest)) widths[w] = `${w} MHz`;
        if ((radio.htmodes || {}).auto || width === "auto") widths.auto = "Auto";
        if (!(width in widths)) widths[width] = `${width} MHz`;
        const modes = Object.fromEntries((radio.hwmodes || []).filter(Boolean).map((m) => [m, modeLabel(m)]));
        if (!(mode in modes)) modes[mode] = modeLabel(mode);
        let channel = String(radio.channel || "auto");
        if (channel === "0") channel = "auto";
        const channels = { auto: "Auto" };
        for (const item of radio.channels || []) {
          const number = isObject(item) ? item.channel : item;
          channels[number] = `${number}${isObject(item) && item.dfs ? " (DFS)" : ""}`;
        }
        if (!(channel in channels)) channels[channel] = channel;
        const power = String(radio.txpower || "Max");
        const before = radios[band] || {};
        const guest = (radio.ifaces || []).find((i) => i.guest);
        radios[band] = {
          radio: radio.device ?? null, ifname: before.ifname ?? null, section: before.section ?? null,
          mesh_ifname: before.mesh_ifname ?? null, mesh_mode: before.mesh_mode ?? null, bssid: before.bssid || "",
          ssid: iface.ssid ?? null, channel: before.channel || (channel === "auto" ? null : Number(channel)),
          enabled: Boolean(iface.enabled), hidden: Boolean(iface.hidden), htmode: `${mode} ${width}`.trim(),
          mode, width, channel_setting: channel, tx_power: power,
          guest: guest ? { ssid: guest.ssid ?? null, enabled: Boolean(guest.enabled) } : null,
          options: { mode: modes, width: widths, channel: channels, tx_power: { ...POWER, [power]: POWER[power] || power } },
        };
      }
      return radios;
    }

    async radio(band) {
      this.changed("wifi");
      const radio = (await this.wifi()).find((r) => String(r.band).toLowerCase() === band);
      if (!radio) throw new GlinetError(`questo router non ha una radio ${band}`);
      return radio;
    }

    async setRadio(band, setting, value) {
      const radio = await this.radio(band), iface = Glinet.main(radio);
      if (!iface) throw new GlinetError(`questo router non ha una radio ${band}`);
      const base = { iface_name: iface.name, init: iface.init };
      if (setting === "enabled") return this.writeWifi({ ...base, enabled: Boolean(value) });
      const field = { hidden: "hidden", mode: "hwmode", width: "htmode", channel: "channel", tx_power: "txpower", ssid: "ssid", key: "key" }[setting];
      if (!field) throw new GlinetError("su questo router non si può cambiare");
      if (setting === "channel") value = value === "auto" ? 0 : Number(value);
      else if (setting === "hidden") value = Boolean(value);
      else if (setting === "ssid") {
        value = String(value).trim();
        if (!value || new TextEncoder().encode(value).length > 32) throw new GlinetError("il nome della rete va da 1 a 32 caratteri");
      } else if (setting === "key" && (String(value).length < 8 || String(value).length > 63)) {
        throw new GlinetError("la password del Wi-Fi va da 8 a 63 caratteri");
      }
      // The panel always sends the whole form, so the same is done here.
      const { ssid, encryption, key, hidden, random_bssid } = iface;
      const { device, txpower, hwmode, htmode, channel } = radio;
      return this.writeWifi({ ...base, ssid, encryption, key, hidden, random_bssid, device, txpower, hwmode, htmode, channel, [field]: value });
    }

    async setGuest(band, enabled) {
      const guest = ((await this.radio(band)).ifaces || []).find((i) => i.guest);
      if (!guest) throw new GlinetError("su questa banda non c'è una rete ospiti");
      return this.writeWifi({ iface_name: guest.name, init: guest.init, enabled });
    }

    async writeWifi(form) {
      await this.call("wifi", "set_config", Object.fromEntries(Object.entries(form).filter(([, v]) => v != null)));
      this.changed("wifi");
    }

    // -------------------------------------------------------------- modem

    get here() {
      const modem = this.snapshot.modem;
      if (!modem) throw new GlinetError("questo router non ha un modem, o non risponde");
      return { bus: modem.bus, slot: modem.slot };
    }

    /** Choose 4G/5G and which bands may be used. What is not given stays. */
    async setBands({ mode, locked, bands }) {
      const here = this.here, now = this.snapshot.modem.bands;
      if (!now) throw new GlinetError("questo modem non lascia scegliere le bande");
      mode = mode || now.mode;
      if (!(now.modes.length ? now.modes : MODES).includes(mode)) throw new GlinetError("modalità di rete sconosciuta");
      let chosen = Object.fromEntries(GROUPS.map((g) => [g, [...(now.chosen[g] || [])]]));
      if (!bands && mode !== "LTE" && now.mode === "LTE") {
        for (const g of ["NR-NSA", "NR-SA"]) if (!chosen[g].length) chosen[g] = [...now.supported[g]];
      }
      if (bands) { Object.assign(chosen, bands); if (locked == null) locked = true; }
      if (locked == null) locked = now.locked;
      const form = { ...here, band_enable: locked, network_mode: mode };
      if (locked) {
        if (GROUPS.every((g) => !chosen[g].length)) chosen = Object.fromEntries(GROUPS.map((g) => [g, [...now.supported[g]]]));
        if (mode === "LTE") {
          chosen["NR-NSA"] = []; chosen["NR-SA"] = [];
          if (!chosen.LTE.length) throw new GlinetError("per il 4G serve almeno una banda 4G");
        } else if (mode === "NR5G" && !chosen["NR-NSA"].length && !chosen["NR-SA"].length) {
          throw new GlinetError("per il 5G serve almeno una banda 5G");
        }
        if (chosen["NR-NSA"].length && !chosen.LTE.length) throw new GlinetError("il 5G NSA lavora insieme al 4G: lascia almeno una banda 4G");
        for (const g of GROUPS) {
          const extra = chosen[g].find((b) => !now.supported[g].includes(b));
          if (extra != null) throw new GlinetError(`questo modem non ha la banda ${extra}`);
        }
        form.band_list = Object.fromEntries(GROUPS.map((g) => [g, [...chosen[g]].sort((a, b) => a - b)]));
      }
      await this.call("modem", "set_band_config", form);
    }

    async setSlot(change) {
      const { bus } = this.here;
      const config = (await this.call("modem", "get_slot_failover_config", { bus })) || {};
      await this.call("modem", "set_slot_failover_config", change(config, bus));
    }

    async setSim(slot) {
      if (!((this.snapshot.modem || {}).sims || []).some((s) => s.slot === slot)) throw new GlinetError("questo router non ha quella SIM");
      await this.setSlot((config, bus) => ({ bus, enable_switch: false, current_sim: slot, slot_type: config.slot_type || [] }));
    }

    async sendSms(number, text) {
      number = String(number).replace(/[\s().-]/g, "");
      if (!/^\+?\d{2,20}$/.test(number)) throw new GlinetError("questo non è un numero di telefono");
      if (!text) throw new GlinetError("il messaggio è vuoto");
      await this.call("modem", "send_sms", { ...this.here, phone_number: number, body: text, timeout: 0 });
    }

    // ----------------------------------------------------------- the rest

    async setService(key, enabled) {
      if (key === "goodcloud") {
        const form = { cloud_enable: enabled };
        if (enabled) form.url = (this.topics["cloud.status"] || {}).cloud_url || "https://www.goodcloud.xyz";
        return this.call("cloud", "set_config", form);
      }
      if (key === "wireguard_server") return this.call("wg-server", enabled ? "start" : "stop");
      if (key === "goodpas") {
        return this.call("mptun", (enabled ? "start" : "pause") + (this.goodpas.attempt_to_be === "primary" ? "_service" : "_connect"));
      }
      if (String(key).startsWith("nas_") && this.storageService) return this.share(key.slice(4), enabled);
      if (!SERVICES[key]) throw new GlinetError("servizio sconosciuto");
      const [service, field, along] = SERVICES[key];
      const config = (await this.call(service, "get_config")) || {};
      let form = { [field]: enabled };
      for (const name of along) if (name in config) form[name] = config[name];
      if (key === "upnp") form = { enabled, policy_mode: config.policy_mode || "all", rules: config.rules || [] };
      await this.call(service, "set_config", form);
      return this.changed(service);
    }

    /** The address where the person ties this router to their own account. */
    async accountPage(service) {
      let address = null;
      if (service === "tailscale") {
        address = web(((await this.call("tailscale", "get_auth_url", {}, true)) || {}).auth_url);
      } else if (service === "goodcloud") {
        const reply = (await this.call("cloud", "get_bind_url", {}, true)) || {};
        address = web(reply.url);
        if (address && (address.split("?")[1] || "").includes("=")) address += `&type=${reply.rebind ? 3 : 0}`;
      } else throw new GlinetError("questo servizio non ha un account");
      if (!address) throw new GlinetError("il router non ha ancora dato l'indirizzo: riprova tra poco");
      return address;
    }

    /** What the person can choose for this service, and what is chosen now. */
    async settings(service) {
      if (service === "dns") return this.dnsSettings();
      if (!own(OPTIONS, service)) throw new GlinetError("questo servizio non ha regolazioni qui");
      const [name, field] = SERVICES[service];
      const config = (await this.call(name, "get_config")) || {};
      if (!config[field]) throw new GlinetError("prima accendi il servizio");
      const found = { values: Object.fromEntries(Object.entries(OPTIONS[service]).map(([key, normal]) => [
        key, typeof normal === "boolean" ? Boolean(config[key]) : String(config[key] || normal)])) };
      if (service === "tailscale") {
        const nodes = ((await this.read("tailscale", "get_exit_node_list")) || {}).exit_node_list || [];
        found.lan = config.lan_ip || null;
        found.nodes = nodes.filter((n) => n.ip)
          .map((n) => ({ ip: String(n.ip), name: n.location || null, provider: n.provider || null }));
      }
      return found;
    }

    async dnsSettings() {
      const config = (await this.call("dns", "get_config")) || {};
      const providers = await this.read("dns", "get_info", {}, 3600);
      let busy = null;
      for (const key of ["adguard", "tor"]) {
        const [name, field] = SERVICES[key];
        if (((await this.read(name, "get_config", {}, 120)) || {})[field] === true) busy = busy || key;
      }
      return {
        values: {
          mode: config.manual_enable ?? true ? String(config.mode || "auto") : "auto",
          servers: (config.manual_list || []).map(String),
          provider: config.provider || "",
          proto: config[config.provider === "manual" ? "proto_manual" : "proto"] || "",
          server: String((config.servers_list || [])[0] ?? ""),
          force_dns: Boolean(config.force_dns), rebind_protection: Boolean(config.rebind_protection),
        },
        // Those asking for an account or an address of one's own stay in the router's panel.
        providers: (Array.isArray(providers) ? providers : [])
          .filter((p) => p.provider && !["manual", "nextdns"].includes(p.provider) && (p.sup_proto || []).length && (p.server_list || []).length)
          .map((p) => ({ id: String(p.provider), protocols: p.sup_proto.map(String),
            servers: p.server_list.filter((s) => s.name).map((s) => ({ name: String(s.name), about: s.description || null })) })),
        busy,
      };
    }

    /** Change what differs from now, and leave the rest of the service as it is. */
    async configure(service, values) {
      const found = await this.settings(service);
      const now = found.values;
      if (!isObject(values) || !Object.keys(values).every((key) => own(now, key))) throw new GlinetError("regolazione sconosciuta");
      const want = { ...now, ...values };
      for (const key of Object.keys(now)) if (kind(want[key]) !== kind(now[key])) throw new GlinetError(`${key} non è valido`);
      if (service === "dns") return this.configureDns(found, want);
      if (same(want, now)) return undefined;
      if (service === "tailscale") this.checkExitNode(found, want);
      if (service === "zerotier") want.id = networkId(want.id);
      const [name, field] = SERVICES[service];
      await this.call(name, "set_config", { [field]: true, ...want }, true);
      return this.changed(name);
    }

    /** Refuse what would leave everyone behind the router without the internet. */
    checkExitNode(found, want) {
      if (!want.exit_node_ip) return;
      const node = found.nodes.find((n) => n.ip === want.exit_node_ip);
      if (!node && want.exit_node_ip !== found.values.exit_node_ip) throw new GlinetError("questo nodo di uscita non c'è più");
      if (want.run_exit_node) throw new GlinetError("il router non può fare da uscita mentre ne usa un'altra");
      if (!want.masq && (!want.lan_enabled || (node || {}).provider === "mullvad")) {
        throw new GlinetError("con un nodo di uscita serve il mascheramento IP, altrimenti i dispositivi restano senza Internet");
      }
    }

    async configureDns(found, want) {
      const now = found.values, mode = want.mode;
      const matter = own(DNS_MODES, mode) ? DNS_MODES[mode] : [];
      if (mode !== now.mode || matter.some((key) => !same(want[key], now[key]))) {
        if (found.busy) throw new GlinetError("un altro servizio acceso decide il DNS: prima spegnilo");
        if (!own(DNS_MODES, mode)) throw new GlinetError("tipo di DNS sconosciuto");
        const config = (await this.call("dns", "get_config")) || {};
        const form = { manual_enable: mode !== "auto", mode, override_vpn: Boolean(config.override_vpn), manual_local_dns: Boolean(config.manual_local_dns) };
        if (mode === "manual") {
          const servers = want.servers.map((s) => String(s).trim()).filter(Boolean);
          if (!servers.map(dnsServer).includes(4) || servers.length > DNS_SERVERS) {
            throw new GlinetError(`servono da uno a ${DNS_SERVERS} server DNS, almeno uno IPv4`);
          }
          form.manual_list = servers;
        } else if (mode === "secure") {
          const provider = found.providers.find((p) => p.id === want.provider);
          if (!provider || !provider.protocols.includes(want.proto) || !provider.servers.some((s) => s.name === want.server)) {
            throw new GlinetError("questo DNS cifrato non è tra quelli del router");
          }
          Object.assign(form, { provider: want.provider, proto: want.proto, servers_list: [want.server] });
          if (want.provider === "controld") form.controld_type = 1; // the free plan, the one without an account
        }
        await this.call("dns", "set_config", form, true);
      }
      const options = { rebind_protection: want.rebind_protection, force_dns: want.force_dns };
      if (Object.keys(options).some((key) => options[key] !== now[key])) await this.call("dns", "set_config", options, true);
      this.changed("dns");
    }

    async joinZerotier(network) {
      const id = networkId(network);
      const config = (await this.call("zerotier", "get_config")) || {};
      await this.call("zerotier", "set_config",
        { enabled: true, id, lan_enabled: Boolean(config.lan_enabled), wan_enabled: Boolean(config.wan_enabled) });
      this.changed("zerotier");
    }

    /** The panel always sends every protocol, so the same is done here. */
    async share(protocol, enabled) {
      const protocols = ((await this.call(this.storageService, "get_proto_config")) || {}).res || [];
      if (!protocols.some((p) => p.name === protocol)) throw new GlinetError("questo router non condivide i dischi così");
      await this.call(this.storageService, "set_proto_config",
        { protos: protocols.map((p) => (p.name === protocol ? { ...p, enable: enabled ? 1 : 0 } : p)) }, true);
      this.changed(this.storageService);
    }

    async startStorage() {
      if (!this.storageService) throw new GlinetError("questo router non può condividere dischi");
      await this.call(this.storageService, "start", {}, true);
      this.changed(this.storageService);
    }

    async ejectDisk(id) {
      if (!((this.snapshot.storage || {}).disks || []).some((d) => d.id === id)) throw new GlinetError("quel disco non c'è");
      await this.call(this.storageService, "eject_disk", { dev_name: id });
      this.changed(this.storageService);
    }

    /** Packages of the router: every one, or only the installed or outdated ones. */
    async plugins(search, status, limit = 40) {
      const form = { status: status ?? ALL_PLUGINS, limit, page: 1 };
      if (search) form.search_condition = search;
      const reply = (await this.call("plugins", "get_list", form)) || {};
      return (reply.packages || []).filter((p) => p.name).map((p) => ({
        name: p.name, version: p.version ?? null, new_version: p.new_version || null, size: p.size || null,
        installed: p.status !== 0, updatable: p.status === 2, removable: Boolean(p.uninstallable),
      }));
    }

    async plugin(name) {
      const found = (await this.plugins(name, ALL_PLUGINS, 200)).find((p) => p.name === name);
      if (!found) throw new GlinetError(`il router non conosce il pacchetto ${name}`);
      return found;
    }

    async installPlugin(name) {
      await this.plugin(name);
      await this.call("plugins", "install_package", { name: [name] }, true);
      this.changed("plugins");
    }

    async removePlugin(name) {
      if (!(await this.plugin(name)).removable) throw new GlinetError(`${name} fa parte del firmware e non si può togliere`);
      await this.call("plugins", "remove_package", { name, force: false }, true);
      this.changed("plugins");
    }

    async refreshPlugins() {
      await this.call("plugins", "update_repository", {}, true);
      this.changed("plugins");
    }

    async setLed(enabled) {
      await this.call("led", "set_config", { led_enable: enabled });
      this.changed("led");
    }

    /** One change asked for by the page. */
    async perform(action, args) {
      const on = Boolean(args.enabled);
      const bus = () => this.here.bus;
      const actions = {
        cellular: () => this.call("modem", on ? "set_connect" : "disconnect", this.here),
        bands: () => this.setBands(args),
        sim: () => this.setSim(Number(args.slot)),
        failover: () => this.setSlot((config, id) => ({ ...config, bus: id, enable_switch: on })),
        restart_modem: () => this.call("modem", "reboot_modem", { bus: bus() }),
        send_sms: () => this.sendSms(args.number, args.text),
        delete_sms: () => this.call("modem", "remove_sms", args.id ? { bus: bus(), name: args.id, scope: 10 } : { bus: bus(), scope: 1 }),
        service: () => this.setService(args.service, on),
        account: () => this.accountPage(args.service),
        zerotier: () => this.joinZerotier(args.id),
        settings: () => this.settings(args.service),
        configure: () => this.configure(args.service, args.values),
        tunnel: () => this.call("vpn-client", "set_tunnel", { tunnel_id: args.id, enabled: on }),
        guest: () => this.setGuest(args.band, on),
        fan: () => this.call("fan", "set_config", { temperature: Math.trunc(args.temperature) }),
        limit: () => this.limitClient(args.mac, Number(args.down) || 0, Number(args.up) || 0),
        storage: () => this.startStorage(),
        eject: () => this.ejectDisk(args.id),
        plugins: () => this.plugins(String(args.search || ""), args.status),
        install_plugin: () => this.installPlugin(args.name),
        remove_plugin: () => this.removePlugin(args.name),
        refresh_plugins: () => this.refreshPlugins(),
      };
      if (!Object.prototype.hasOwnProperty.call(actions, action)) throw new GlinetError("comando sconosciuto");
      const result = await actions[action]();
      if (["plugins", "account", "settings"].includes(action)) return result;
      this.changed("modem", "vpn-client", "fan");
      return null;
    }
  }

  window.Glinet = Glinet;
})();
