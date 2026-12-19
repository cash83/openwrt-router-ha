"""Write strings.json and the translations from one table, so they cannot drift."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "custom_components" / "openwrt_router"

# key: (English, Italian)
ENTITIES = {
    "sensor": {
        "public_ip": ("Public IP", "IP pubblico"),
        "wan_ip": ("WAN IP", "IP WAN"),
        "gateway": ("Gateway", "Gateway"),
        "dns": ("DNS servers", "Server DNS"),
        "wan_uptime": ("Internet connected for", "Internet collegato da"),
        "download_total": ("Downloaded", "Scaricati"),
        "upload_total": ("Uploaded", "Caricati"),
        "download_speed": ("Download speed", "Velocità download"),
        "upload_speed": ("Upload speed", "Velocità upload"),
        "top_downloader": ("Top downloader", "Chi scarica di più"),
        "top_uploader": ("Top uploader", "Chi carica di più"),
        "network_clients": ("Devices on the network", "Dispositivi in rete"),
        "wired_clients": ("Wired devices", "Dispositivi via cavo"),
        "dhcp_range": ("DHCP range", "Intervallo DHCP"),
        "clients": ("Devices", "Dispositivi"),
        "clients_2g": ("Devices on 2.4 GHz", "Dispositivi a 2,4 GHz"),
        "clients_5g": ("Devices on 5 GHz", "Dispositivi a 5 GHz"),
        "cpu": ("Processor load", "Carico processore"),
        "ram": ("Memory in use", "Memoria usata"),
        "uptime": ("Running for", "Acceso da"),
        "firmware": ("Firmware", "Firmware"),
        "backhaul": ("Link to the network", "Collegamento alla rete"),
        "mesh_signal": ("Mesh link signal", "Segnale collegamento mesh"),
        "mesh_tx_rate": ("Mesh link send rate", "Velocità invio mesh"),
        "mesh_rx_rate": ("Mesh link receive rate", "Velocità ricezione mesh"),
        "radio_channel": ("Wi-Fi {band} current channel", "Canale attuale Wi-Fi {band}"),
        "client_signal": ("Signal", "Segnale"),
        "client_node": ("Connected to", "Collegato a"),
        "modem_operator": ("Operator", "Operatore"),
        "modem_technology": ("Network type", "Tipo di rete"),
        "modem_signal": ("Signal", "Segnale"),
        "modem_bands": ("Bands in use", "Bande in uso"),
        "modem_bandwidth": ("Combined bandwidth", "Larghezza di banda totale"),
        "modem_rsrp": ("Main cell RSRP", "RSRP cella principale"),
        "modem_rsrq": ("Main cell RSRQ", "RSRQ cella principale"),
        "modem_sinr": ("Main cell SINR", "SINR cella principale"),
        "modem_rssi": ("Main cell RSSI", "RSSI cella principale"),
        "modem_rsrp_5g": ("5G RSRP", "RSRP 5G"),
        "modem_rsrq_5g": ("5G RSRQ", "RSRQ 5G"),
        "modem_sinr_5g": ("5G SINR", "SINR 5G"),
        "modem_ip": ("Mobile network IP", "IP sulla rete mobile"),
        "modem_cell_id": ("Cell ID", "ID cella"),
        "sim_data": ("SIM {slot} data used", "Dati usati SIM {slot}"),
        "sms_unread": ("Unread messages", "SMS da leggere"),
        "sms_last": ("Last message", "Ultimo SMS"),
        "plugin_updates": ("Plug-in updates", "Aggiornamenti dei plug-in"),
        "storage_free": ("Free disk space", "Spazio libero sui dischi"),
        "cpu_temperature": ("Processor temperature", "Temperatura processore"),
        "fan_speed": ("Fan speed", "Velocità ventola"),
    },
    "binary_sensor": {
        "internet": ("Internet", "Internet"),
        "node_online": ("Reachable", "Raggiungibile"),
        "cellular_connected": ("Mobile network", "Rete mobile"),
        "way_out": ("Internet through {name}", "Internet tramite {name}"),
    },
    "switch": {
        "leds": ("Lights", "Luci"),
        "wifi_enabled": ("Wi-Fi {band}", "Wi-Fi {band}"),
        "wifi_hidden": ("Wi-Fi {band} hidden network", "Wi-Fi {band} rete nascosta"),
        "wifi_isolate": ("Wi-Fi {band} isolate devices", "Wi-Fi {band} isola i dispositivi"),
        "client_internet": ("Internet access", "Accesso a internet"),
        "wifi_guest": ("Guest Wi-Fi {band}", "Wi-Fi ospiti {band}"),
        "cellular": ("Mobile connection", "Connessione mobile"),
        "band_lock": ("Use only the chosen bands", "Usa solo le bande scelte"),
        "sim_failover": ("Switch SIM when the network is lost", "Cambia SIM se manca la rete"),
        "service_adguard": ("AdGuard Home", "AdGuard Home"),
        "service_tor": ("Tor", "Tor"),
        "service_tailscale": ("Tailscale", "Tailscale"),
        "service_zerotier": ("ZeroTier", "ZeroTier"),
        "service_ddns": ("Dynamic DNS", "DNS dinamico"),
        "service_upnp": ("UPnP", "UPnP"),
        "service_goodcloud": ("GoodCloud", "GoodCloud"),
        "service_goodpas": ("GoodPAS", "GoodPAS"),
        "service_nas": ("Network storage {name}", "Archiviazione di rete {name}"),
        "service_wireguard_server": ("WireGuard server", "Server WireGuard"),
        "vpn_tunnel": ("VPN {name}", "VPN {name}"),
    },
    "select": {
        "wifi_mode": ("Wi-Fi {band} standard", "Wi-Fi {band} standard"),
        "wifi_width": ("Wi-Fi {band} channel width", "Wi-Fi {band} larghezza canale"),
        "wifi_tx_power": ("Wi-Fi {band} transmit power", "Wi-Fi {band} potenza"),
        "wifi_channel": ("Wi-Fi {band} channel", "Wi-Fi {band} canale"),
        "network_mode": ("Network mode", "Modalità di rete"),
        "active_sim": ("SIM in use", "SIM in uso"),
    },
    "text": {
        "bands_lte": ("4G bands", "Bande 4G"),
        "bands_nsa": ("5G NSA bands", "Bande 5G NSA"),
        "bands_sa": ("5G SA bands", "Bande 5G SA"),
    },
    "number": {
        "fan_starts_at": ("Fan starts at", "La ventola parte a"),
    },
    "update": {
        "firmware": ("Firmware", "Firmware"),
    },
    "button": {
        "restart_radio": ("Restart Wi-Fi {band} radio", "Riavvia radio Wi-Fi {band}"),
        "restart_modem": ("Restart modem", "Riavvia modem"),
        "delete_read_sms": ("Delete read messages", "Elimina gli SMS letti"),
    },
}

GLINET_ENTRY = {
    "name": ("Network", "Rete"),
    "description": (
        "Only needed with more than one GL.iNet router.",
        "Serve solo con più di un router GL.iNet.",
    ),
}

TEXT = {
    "config": {
        "step": {
            "user": {
                "title": ("OpenWrt router", "Router OpenWrt"),
                "description": (
                    "Address and login of the main router. Other OpenWrt access points of the "
                    "same network are found on their own and use the same login.",
                    "Indirizzo e accesso del router principale. Gli altri access point OpenWrt "
                    "della stessa rete vengono trovati da soli e usano lo stesso accesso.",
                ),
                "data": {
                    "host": ("Address", "Indirizzo"),
                    "username": ("User name", "Utente"),
                    "password": ("Password", "Password"),
                },
            },
            "reauth_confirm": {
                "title": ("Log in to the router again", "Accedi di nuovo al router"),
                "description": (
                    "The router refused the saved login.",
                    "Il router ha rifiutato l'accesso salvato.",
                ),
                "data": {
                    "username": ("User name", "Utente"),
                    "password": ("Password", "Password"),
                },
            },
        },
        "error": {
            "cannot_connect": (
                "The router did not answer at that address.",
                "Il router non risponde a quell'indirizzo.",
            ),
            "invalid_auth": ("Wrong user name or password.", "Utente o password errati."),
        },
        "abort": {
            "already_configured": ("This router is already set up.", "Questo router è già configurato."),
            "reauth_successful": ("Login updated.", "Accesso aggiornato."),
        },
    },
    "options": {
        "step": {
            "init": {
                "title": ("OpenWrt network options", "Opzioni della rete OpenWrt"),
                "data": {
                    "scan_interval": ("Seconds between two readings", "Secondi tra due letture"),
                    "show_panel": ("Show the Wi-Fi page in the sidebar", "Mostra la pagina Wi-Fi nel menu"),
                    "notify_service": (
                        "Notify when a new device joins",
                        "Avvisa quando si collega un dispositivo nuovo",
                    ),
                    "track_all_clients": (
                        "Create a device for every client",
                        "Crea un dispositivo per ogni client",
                    ),
                    "tracked_clients": ("Clients to follow", "Client da seguire"),
                },
                "data_description": {
                    "notify_service": (
                        "Name of a notify service, for example notify.mobile_app_my_phone. "
                        "Leave empty for no notification; the event openwrt_router_new_device "
                        "is fired either way.",
                        "Nome di un servizio di notifica, per esempio notify.mobile_app_mio_telefono. "
                        "Lascia vuoto per non ricevere notifiche; l'evento openwrt_router_new_device "
                        "viene emesso comunque.",
                    ),
                    "tracked_clients": (
                        "Each one gets a presence tracker, its signal, the node it is on and an "
                        "internet access switch.",
                        "Ognuno riceve un rilevatore di presenza, il segnale, il nodo a cui è "
                        "agganciato e un interruttore per l'accesso a internet.",
                    ),
                },
            }
        }
    },
    "services": {
        "kick_client": {
            "name": ("Disconnect a client", "Scollega un client"),
            "description": (
                "Disconnects a Wi-Fi client so that it joins the access point it hears best.",
                "Scollega un client Wi-Fi, che si riaggancia all'access point che sente meglio.",
            ),
            "fields": {
                "mac": {
                    "name": ("Hardware address", "Indirizzo MAC"),
                    "description": ("Address of the client.", "Indirizzo del client."),
                },
                "ban_seconds": {
                    "name": ("Keep away for", "Tieni lontano per"),
                    "description": (
                        "Seconds during which the node it was on refuses it.",
                        "Secondi durante i quali il nodo su cui era lo rifiuta.",
                    ),
                },
                "entry_id": {
                    "name": ("Network", "Rete"),
                    "description": (
                        "Only needed with more than one OpenWrt network.",
                        "Serve solo con più di una rete OpenWrt.",
                    ),
                },
            },
        },
        "block_client": {
            "name": ("Block internet for a client", "Blocca internet a un client"),
            "description": (
                "Adds or removes a firewall rule that keeps a client off the internet.",
                "Aggiunge o toglie una regola del firewall che tiene un client fuori da internet.",
            ),
            "fields": {
                "mac": {
                    "name": ("Hardware address", "Indirizzo MAC"),
                    "description": ("Address of the client.", "Indirizzo del client."),
                },
                "blocked": {
                    "name": ("Blocked", "Bloccato"),
                    "description": ("On to block, off to allow again.", "Acceso per bloccare, spento per riammettere."),
                },
                "entry_id": {
                    "name": ("Network", "Rete"),
                    "description": (
                        "Only needed with more than one OpenWrt network.",
                        "Serve solo con più di una rete OpenWrt.",
                    ),
                },
            },
        },
        "limit_client": {
            "name": ("Limit a client's speed", "Limita la velocità di un client"),
            "description": (
                "Caps how fast one device can download and upload (GL.iNet routers).",
                "Mette un tetto a download e upload di un dispositivo (router GL.iNet).",
            ),
            "fields": {
                "mac": {
                    "name": ("Hardware address", "Indirizzo MAC"),
                    "description": ("Address of the client.", "Indirizzo del client."),
                },
                "down": {
                    "name": ("Download", "Download"),
                    "description": ("0 for no limit.", "0 per nessun limite."),
                },
                "up": {
                    "name": ("Upload", "Upload"),
                    "description": ("0 for no limit.", "0 per nessun limite."),
                },
                "entry_id": GLINET_ENTRY,
            },
        },
        "send_sms": {
            "name": ("Send a text message", "Invia un SMS"),
            "description": (
                "Sends a text message with the router's SIM (GL.iNet routers with a modem).",
                "Invia un SMS con la SIM del router (router GL.iNet con modem).",
            ),
            "fields": {
                "number": {
                    "name": ("Phone number", "Numero"),
                    "description": ("Who receives it.", "Chi lo riceve."),
                },
                "text": {
                    "name": ("Text", "Testo"),
                    "description": ("What to write.", "Cosa scrivere."),
                },
                "entry_id": GLINET_ENTRY,
            },
        },
        "delete_sms": {
            "name": ("Delete text messages", "Elimina SMS"),
            "description": (
                "Deletes one message, or every message already read when no id is given.",
                "Elimina un messaggio, o tutti quelli già letti se non indichi l'id.",
            ),
            "fields": {
                "id": {
                    "name": ("Message id", "Id del messaggio"),
                    "description": (
                        "The id attribute of the last message sensor, or of the event.",
                        "L'attributo id del sensore Ultimo SMS, o dell'evento.",
                    ),
                },
                "entry_id": GLINET_ENTRY,
            },
        },
        "set_bands": {
            "name": ("Choose mobile bands", "Scegli le bande mobili"),
            "description": (
                "Chooses 4G or 5G and which bands the modem may use. What is left out stays as it is.",
                "Sceglie 4G o 5G e quali bande può usare il modem. Quello che non indichi resta com'è.",
            ),
            "fields": {
                "mode": {
                    "name": ("Network mode", "Modalità di rete"),
                    "description": ("Auto, 5G or 4G.", "Auto, 5G o 4G."),
                },
                "locked": {
                    "name": ("Use only the chosen bands", "Usa solo le bande scelte"),
                    "description": (
                        "Off lets the modem use every band.",
                        "Spento, il modem può usare tutte le bande.",
                    ),
                },
                "lte": {
                    "name": ("4G bands", "Bande 4G"),
                    "description": (
                        "Numbers with commas between them, or all.",
                        "Numeri separati da virgole, oppure tutte.",
                    ),
                },
                "nr_nsa": {
                    "name": ("5G NSA bands", "Bande 5G NSA"),
                    "description": (
                        "5G that works next to 4G. Numbers, or all.",
                        "Il 5G che lavora insieme al 4G. Numeri, oppure tutte.",
                    ),
                },
                "nr_sa": {
                    "name": ("5G SA bands", "Bande 5G SA"),
                    "description": ("5G on its own. Numbers, or all.", "Il 5G da solo. Numeri, oppure tutte."),
                },
                "entry_id": GLINET_ENTRY,
            },
        },
    },
}


def pick(node, index):
    if isinstance(node, tuple):
        return node[index]
    return {key: pick(value, index) for key, value in node.items()}


def build(index: int) -> dict:
    out = pick(TEXT, index)
    out["entity"] = {
        platform: {key: {"name": names[index]} for key, names in entries.items()}
        for platform, entries in ENTITIES.items()
    }
    return out


def main() -> None:
    (ROOT / "translations").mkdir(exist_ok=True)
    for path, index in (("strings.json", 0), ("translations/en.json", 0), ("translations/it.json", 1)):
        (ROOT / path).write_text(
            json.dumps(build(index), indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )
    print("written")


if __name__ == "__main__":
    main()
