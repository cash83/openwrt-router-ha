"""Constants for the OpenWrt Router integration."""

from __future__ import annotations

DOMAIN = "openwrt_router"

CONF_TRACKED = "tracked_clients"
CONF_TRACK_ALL = "track_all_clients"
CONF_SHOW_PANEL = "show_panel"
CONF_GLINET = "glinet"
CONF_NOTIFY = "notify_service"

EVENT_NEW_DEVICE = "openwrt_router_new_device"
EVENT_SMS = "openwrt_router_sms_received"

DEFAULT_SCAN_INTERVAL = 30
MIN_SCAN_INTERVAL = 10
MAX_SCAN_INTERVAL = 3600

PANEL_URL_PATH = "openwrt-router"
PANEL_COMPONENT = "openwrt-router-panel"
PANEL_FILE = "frontend/openwrt-router-panel.js"
PANEL_STATIC_URL = "/openwrt_router_static/openwrt-router-panel.js"
PAGES_FILE = "frontend/openwrt-router-pages.js"
PAGES_STATIC_URL = "/openwrt_router_static/openwrt-router-pages.js"

SERVICE_KICK = "kick_client"
SERVICE_BLOCK = "block_client"
SERVICE_LIMIT = "limit_client"
SERVICE_SEND_SMS = "send_sms"
SERVICE_DELETE_SMS = "delete_sms"
SERVICE_SET_BANDS = "set_bands"
