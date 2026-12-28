# OpenWrt Router for Home Assistant

<img src="icon.png" width="96" align="right" alt="">

**Integration, sidebar page and Android app for routers running OpenWrt.**
Not affiliated with the OpenWrt project.

Routers and access points running OpenWrt, read over ubus (the JSON interface behind LuCI).
One router is the entry point; the other access points of the same network are found
through `usteer` and use the same login.

## What you get

- **A device per node** with the devices attached to it (total, 2.4 GHz, 5 GHz), processor
  and memory load, uptime, firmware, lights, a restart button, and for satellites the mesh
  link (signal and rates).
- **The network as a whole** on the main router: internet state, public IP, WAN address,
  gateway, DNS, traffic totals, current speed, who is using the most, DHCP range.
- **Wi-Fi settings**: on/off, hidden, isolation, standard, channel width, power and channel.
  They are kept equal on every node, except the channel of a band that carries no link
  between nodes, which each node chooses for itself.
- **Clients you choose to follow**: presence, signal, the node they are on, and a switch
  that cuts their internet access.
- **New devices**: a client never seen before is marked "new" for a day, the event
  `openwrt_router_new_device` is fired, and a notify service can be named in the options
  to get a notification on the phone.
- **Data used** by each device since it joined its node (the counters restart when it
  reconnects or changes node).
- **A fixed address**: from a device's card, the address the router should always
  hand it. It is the same reservation LuCI writes, so one made here is the one seen
  there; the device takes it when its lease is renewed.
- **Send a device to a node**: from its card, "connect to" another node. The other nodes
  turn it away for a minute, so it joins the chosen one; afterwards it is free to roam.
- **Services** `openwrt_router.kick_client` and `openwrt_router.block_client`.
- **The router's own sections in that page**: the sliders button at the top right opens
  status, system and network of each node (log, DHCP and static addresses, port forwards,
  services, packages, backup, diagnostics), the same pages the Android app shows.
- **A page in the sidebar** ("Wi-Fi") designed for a phone: state of the network, the
  nodes, the Wi-Fi settings and the list of devices with quick actions. It loads nothing
  from the internet, so it opens the same way at home and through a VPN.

## GL.iNet routers

Routers with GL.iNet's own firmware (4.x) are recognised by themselves: add them like any
other, with the address of their panel, the user `root` and the panel's password. Besides
everything above you get, for what the router really offers:

- **The modem**: operator, 4G/5G technology, signal, the cells in use with band, width,
  RSRP, RSRQ and SINR, data used per SIM, connection on or off, restart.
- **Bands and network mode**: Auto, 5G or 4G, and which 4G, 5G NSA and 5G SA bands the modem
  may use. Choices that would leave it without a network are refused before they are sent.
- **SIMs**: which one is in use, and switching by itself when the network is lost.
- **Text messages**: read, write, delete; `openwrt_router_sms_received` is fired for each
  new one. A notification can open that very message:
  `/openwrt-router/sms/{{ trigger.event.data.entry_id }}/{{ trigger.event.data.id | urlencode }}`.
- **Wi-Fi** through the router's own settings, guest networks included.
- **Devices** with their traffic, wired ones too, and a speed limit for each.
- **DNS**: the provider's, chosen by hand or encrypted, from the page; also for devices with a
  DNS of their own, and rebinding protection.
- **Settings of the services that are on**: network access, masquerading and exit node for
  Tailscale, network and access for ZeroTier, who answers the devices for AdGuard Home.
- **Links**: AdGuard Home's settings, Tailscale's devices, the dynamic DNS address, GoodCloud and
  the router's own panel open from the page. Tailscale and GoodCloud are tied to your account
  from there too: you sign in on their site. The page also says which DNS the router uses.
- **Services**: AdGuard Home, Tor, Tailscale, ZeroTier, dynamic DNS, UPnP, GoodCloud, GoodPAS (once it is
  set up with a GL.iNet account), WireGuard server, VPN tunnels.
- **Network storage**: sharing protocols, free space and ejecting the disks.
- **Plug-ins**: how many can be updated; search, install, update and remove from the page.
- **Fan, processor temperature, lights**, and whether a newer firmware is out.
- **Services (actions)** `set_bands`, `send_sms`, `delete_sms` and `limit_client`.

A wrong password is tried once and then not again for half an hour, because the router locks
the account after a few.

## Router side

Each router needs LuCI (`uhttpd-mod-ubus`, `rpcd`, `luci-base`) and, to list the other
nodes, `usteer`. Reading works with the rights a LuCI login already has. Changing things
needs a few more, listed in `openwrt/openwrt-router-ha.json`.

That rights file installs itself: when the integration or the app (in router-only mode)
meets a node that lacks it, or has an older version, it hands the file to the router
through the router's own "restore backup", which a normal login may use, and reloads
`rpcd`. Nothing to copy by hand, also after a firmware upgrade. After changing the file
run `python tools/make_acl.py` and raise the number in its `/openwrt-router-ha/vN` line.

A radio that carries both an access point and the link between nodes does not bring the
access point back after a plain reload. The integration restarts that radio after every
change, which costs about half a minute of Wi-Fi on that band.

## Install

With HACS: add `https://github.com/cash83/openwrt-router-ha` as a custom repository of
type "Integration", install "OpenWrt Router" and restart Home Assistant. By hand: copy
`custom_components/openwrt_router` into the `custom_components` folder and restart.
Then add "OpenWrt Router" from Settings > Devices & services.

## Look

The page follows the theme of Home Assistant: its colours, card corners and shadows. The layout
(pages chosen from a bar at the bottom, tiles with one figure each, the live speed chart) takes after
[OpenHome OS](https://github.com/smazumdar261-IN/openhome-os) by smazumdar261-IN; no code of it is used.

## Development

    python -m pytest tests            # no Home Assistant needed; with Node.js the app is checked too
    python tools/make_translations.py # after editing the texts
    python -m http.server 8770        # then open /preview/index.html (add ?modem for an invented modem)

## Android app ("Wi-Fi di casa")

The `android` folder holds a small app that shows the same page as the sidebar. It can
reach the network in two ways, chosen on its first screen:

- **Home Assistant**: you type its address and sign in on Home Assistant's own login
  page. The app keeps only the refresh token it is handed, encrypted on the phone.
  With the switch on, it asks Home Assistant for its Nabu Casa address and uses it when
  the home address does not answer.
- **Router only**: address, user and password of the OpenWrt router; the app talks to
  it directly (`assets/direct.js` mirrors `api.py`, `assets/glinet.js` mirrors `glinet.py`).
  More than one router can be added, each with its own login; the page shows which to look at.
  Works on the home network or
  through a VPN. The public IP is asked by the router itself (needs the rights file).

The ready-made APK is attached to each [release](https://github.com/cash83/openwrt-router-ha/releases).
It is signed with a development key, so Android asks to allow installation from the
browser or file manager you open it with.

The menu button at the top left opens the one menu of the app: the router's own
sections (status, system, network), drawn by the app in its own style, and the
connection. Per node you get the overview, live traffic, the system log, a scan of the
neighbouring channels, processes, routes, the services, scheduled commands, interfaces,
DHCP with static addresses (add, edit, remove), port forwards (add, switch off, remove),
ping / traceroute / name lookup, and the roaming view. Through Home Assistant these
readings are relayed by the integration, and only the ones listed in `passthrough.py`:
nothing that returns a password, no command with free arguments. The router's web
interface is still one tap away for the firmware upgrade.
The configuration backup of each node is saved to the phone's Download folder, and can be
put back from there (the node restarts).

From the same pages you can also change things: search the package catalogue, install
and remove packages; the Wi-Fi name and password (on every node); the DHCP range, lease
time and the DNS handed to devices; the time zone; and, in router-only mode, the
router's own password (on every node, the app remembers the new one).

Build it yourself (JDK 17, Gradle 8.7, Android SDK 35): `gradle assembleDebug` in `android`.
