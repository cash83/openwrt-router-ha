/* OpenWrt Router — sidebar page for Home Assistant.
 * Plain custom element, no build step and nothing loaded from the internet:
 * it must open the same way at home and through a VPN.
 */

const TEXT = {
  it: {
    title: "Wi-Fi di casa", overview: "Panoramica", eyeNet: "Rete", eyeInternet: "Internet", speed: "Velocità Internet",
    peak: "picco", activeServices: "Servizi attivi", manage: "Gestisci", noServices: "Nessun servizio acceso", live: "Dal vivo", freshOne: "1 dispositivo nuovo", freshMany: "{n} dispositivi nuovi",
    freshNote: "Mai visti prima su questa rete", show: "Guarda", tabNet: "Nodi", tabMobile: "Modem", tabServices: "Servizi",
    kpiRouter: "Router", kpiWifi: "Wi-Fi", pillUp: "Connesso", pillDown: "Assente",
    online: "Internet attivo", offline: "Internet assente",
    publicIp: "IP pubblico", download: "Download", upload: "Upload", devices: "Dispositivi",
    nodes: "Nodi", main: "Router principale", satellite: "Nodo mesh", unreachable: "Non raggiungibile",
    link: "Collegamento", cable: "via cavo", cpu: "CPU", ram: "Memoria", up: "Acceso da",
    lights: "Luci", restart: "Riavvia", rename: "Rinomina", renameTitle: "Nome del nodo",
    renameNote: "Lettere, cifre e trattini. Gli spazi diventano trattini.", save: "Salva", wifi: "Reti Wi-Fi", channel: "Canale", width: "Larghezza",
    standard: "Standard", power: "Potenza", hidden: "Rete nascosta", isolate: "Isola i dispositivi",
    settings: "Impostazioni", allNodes: "su tutti i nodi", clients: "Dispositivi collegati",
    search: "Cerca per nome, IP o MAC", all: "Tutti", wired: "Cavo", sortSignal: "Segnale",
    sortTraffic: "Traffico", sortUsage: "Consumo", sortName: "Nome",
    usage: "Dati usati", usageNote: "da quando è collegato a questo nodo", usageTotal: "Consumo dei dispositivi collegati", sortBy: "Ordina", none: "Nessun dispositivo",
    connectedTo: "Collegato a", since: "da", signal: "Segnale", address: "Indirizzo",
    internet: "Accesso a internet", blocked: "Bloccato", kick: "Scollega e fai riagganciare",
    close: "Chiudi", confirm: "Conferma", cancel: "Annulla",
    fixedIp: "IP fisso", fixedRemove: "Togli l'IP fisso", badIp: "Questo non è un indirizzo.", fixed: "fisso",
    fixedNote: "Lo riceve al prossimo rinnovo, o scollegandolo e ricollegandolo. Al salvataggio i nomi di casa non si risolvono per un istante.",
    askReboot: "Riavviare {name}? I dispositivi collegati a questo nodo perdono la rete per un paio di minuti.",
    askWifiOff: "Spegnere la rete {name} su tutti i nodi? I dispositivi che la usano si scollegano.",
    askWifiChange: "Cambiare {what} della rete {name}? Il Wi-Fi di quella banda si interrompe per circa mezzo minuto.",
    askKick: "Scollegare {name}? Si ricollega da solo al nodo che sente meglio.",
    moveTo: "Collega a {node}", askMove: "Spostare {name} su {node}? Per un minuto gli altri nodi lo rifiutano, così si aggancia lì. Se da lì non prende, torna dove era.",
    working: "Sto applicando…", done: "Fatto", failed: "Non riuscito: ",
    updated: "Aggiornato {n} s fa", noData: "Il router non risponde.", stale: "Questi sono gli ultimi dati letti.", weak: "debole",
    fair: "discreto", good: "buono", excellent: "ottimo", excellentLink: "ottimo",
    day: "g", peers: "nodi collegati", peer: "nodo collegato", auto: "Automatico", powerMax: "Massima", powerMedium: "Media", powerLow: "Bassa", total: "Totale scaricato", totalUp: "Totale caricato",
    topDown: "Scarica di più", topUp: "Carica di più", isNew: "Nuovo", news: "Nuovi", routerPages: "Pagine del router", refresh: "Aggiorna", refreshed: "Dati aggiornati",
    powerHigh: "Alta", mobile: "Rete mobile", connected: "Collegata", notConnected: "Non collegata",
    cells: "Celle in uso", mainCell: "principale", joined: "aggregata", bandwidth: "MHz in totale", dataUsed: "Dati usati", sim: "SIM in uso",
    failover: "Cambia SIM se manca la rete", restartModem: "Riavvia modem", bandsTitle: "Bande",
    bandLock: "Usa solo le bande scelte", bandLockOff: "Adesso il modem sceglie tra tutte le bande.", inUse: "in uso adesso",
    groupLte: "4G", groupNsa: "5G insieme al 4G (NSA)", groupSa: "5G da solo (SA)", allBands: "Tutte", noBands: "Nessuna", apply: "Applica", discard: "Annulla",
    askBands: "Applicare questa scelta? Internet si ferma per qualche secondo. Se qui non arriva nessuna delle bande scelte resti senza internet finché non le cambi, dalla rete di casa.",
    askCellularOff: "Spegnere la connessione mobile? Se il router non ha un'altra linea, internet si ferma.",
    askSim: "Passare alla {name}? Internet si ferma per qualche secondo.", askModem: "Riavviare il modem? Internet si ferma per circa un minuto.",
    sms: "SMS", unread: "da leggere", noSms: "Nessun messaggio", smsGone: "Questo messaggio non è più sul router.", writeSms: "Scrivi", clearSms: "Elimina letti", askClearSms: "Eliminare dal router tutti gli SMS già letti? Non si possono recuperare.",
    askDeleteSms: "Eliminare questo SMS di {name}? Non si può recuperare.", remove: "Elimina", smsTo: "Numero", smsText: "Testo del messaggio", send: "Invia", smsCost: "Parte dalla SIM del router, al costo del tuo piano.",
    askServiceOff: "Spegnere {name} su {node}? Resta spento anche dopo un riavvio. Se adesso sei fuori casa e passi da lì, perdi il collegamento.",
    services: "Servizi del router", vpn: "VPN", fan: "La ventola parte a", fanNow: "ora {rpm} giri, processore {temp} °C", guest: "Rete ospiti",
    limit: "Limite di velocità", limitNote: "In Mb/s. Zero o vuoto per nessun limite.", noLimit: "nessuno", newFirmware: "Firmware {version} disponibile: si installa dalla pagina del router.",
    storage: "Archiviazione di rete", storageOn: "Attiva l'archiviazione di rete", diskFree: "{free} liberi di {total}", usbDisk: "Disco USB", sdCard: "Scheda SD", eject: "Espelli", askEject: "Espellere {name}? Chi lo sta usando perde l'accesso; dopo lo puoi staccare.",
    plugins: "Plug-in", pluginCount: "{installed} installati, {updates} da aggiornare", pluginSearch: "Cerca un pacchetto", pluginNone: "Nessun pacchetto.", pluginUpToDate: "Tutto aggiornato. Cerca un pacchetto per installarlo o toglierlo.", install: "Installa", updateOne: "Aggiorna", refreshList: "Aggiorna l'elenco",
    askInstall: "Installare {name} sul router? Ci può volere qualche minuto.", askUpdate: "Aggiornare {name} sul router? Ci può volere qualche minuto.", askRemove: "Togliere {name} dal router? Le sue funzioni smettono di andare.",
    open: "Apri", connect: "Collega", setUp: "Imposta", routerPanel: "Pannello del router", dns: "DNS",
    dnsModes: { auto: "Automatico: quello dell'operatore", manual: "Scelto a mano", secure: "Cifrato", proxy: "Proxy DNS", adguard: "Passa da AdGuard Home" },
    accountStates: { login: "Da collegare al tuo account", approval: "Da approvare nella pagina di Tailscale", connecting: "Si sta collegando…", connected: "Collegato" },
    accountWait: "Chiedo il collegamento al router. Può volerci mezzo minuto…", accountOpen: "Apri la pagina di accesso",
    accountText: "Entra con il tuo account {name} e conferma il router, poi torna qui. Il collegamento vale solo per questo router: non darlo ad altri.",
    adjust: "Regola {name}", adjustWait: "Leggo le regolazioni dal router…",
    dnsMode: "Tipo", dnsModesShort: { auto: "Automatico (operatore)", manual: "Scelto a mano", secure: "Cifrato" },
    dnsProvider: "Gestore", dnsProto: "Cifratura", dnsServer: "Server", dnsAddress: "Indirizzo {n}", dnsOptional: "facoltativo",
    dnsForce: "Vale per tutti i dispositivi", dnsForceNote: "Anche per quelli con un DNS scelto da loro, se non è cifrato",
    dnsRebind: "Protezione dal DNS rebinding", dnsRebindNote: "Spegnila se un indirizzo di casa non si apre più",
    dnsBack: "Se dopo Internet non si apre, rimetti Automatico.", dnsBusy: "{name} è acceso e risponde lui: per cambiare DNS, prima spegnilo.",
    dnsBad: "Scrivi almeno un indirizzo IPv4, per esempio 1.1.1.1.",
    adguardOpen: "Apri AdGuard Home", adguardNote: "Filtri, elenchi e blocchi si scelgono nel suo pannello.",
    adguardClients: "Riceve lui le richieste dei dispositivi", adguardClientsNote: "Le regole VPN basate sui nomi dei siti smettono di funzionare",
    adguardVpn: "Vale anche per la VPN",
    netLan: "Accesso alla rete di questo router", netWan: "Accesso alla rete a monte", tailscaleApprove: "Poi approvalo nella pagina di Tailscale",
    tailscaleMasq: "Mascheramento IP", tailscaleMasqNote: "I dispositivi di casa escono su Tailscale con l'indirizzo del router",
    tailscaleRun: "Questo router fa da uscita", tailscaleRunNote: "Gli altri tuoi dispositivi possono navigare da qui",
    tailscaleExit: "Naviga attraverso", tailscaleNoExit: "Nessuno: Internet di questo router",
    tailscaleNeedMasq: "Per navigare attraverso un altro dispositivo accendi il Mascheramento IP, altrimenti la casa resta senza Internet.",
    askExit: "Tutta la navigazione di casa passerà da {name}. Se quel dispositivo si spegne, la casa resta senza Internet.",
    askRun: "Gli altri dispositivi del tuo Tailscale potranno navigare da qui, consumando i dati della SIM.",
    zerotierNeed: "Serve l'ID della tua rete", zerotierText: "Lo trovi sul sito di ZeroTier, dove crei la rete. Dopo aver collegato il router, autorizzalo lì.", zerotierId: "ID della rete, 16 caratteri", zerotierSite: "Apri il sito di ZeroTier", badZerotier: "L'ID della rete ha 16 caratteri: cifre e lettere dalla A alla F.",
  },
  en: {
    title: "Home Wi-Fi", overview: "Overview", eyeNet: "Network", eyeInternet: "Internet", speed: "Internet speed",
    peak: "peak", activeServices: "Active services", manage: "Manage", noServices: "No service is on", live: "Live", freshOne: "1 new device", freshMany: "{n} new devices",
    freshNote: "Never seen on this network before", show: "Show", tabNet: "Nodes", tabMobile: "Modem", tabServices: "Services",
    kpiRouter: "Router", kpiWifi: "Wi-Fi", pillUp: "Connected", pillDown: "Down",
    online: "Internet is up", offline: "No internet",
    publicIp: "Public IP", download: "Download", upload: "Upload", devices: "Devices",
    nodes: "Nodes", main: "Main router", satellite: "Mesh node", unreachable: "Unreachable",
    link: "Link", cable: "by cable", cpu: "CPU", ram: "Memory", up: "Running for",
    lights: "Lights", restart: "Restart", rename: "Rename", renameTitle: "Node name",
    renameNote: "Letters, digits and hyphens. Spaces become hyphens.", save: "Save", wifi: "Wi-Fi networks", channel: "Channel", width: "Width",
    standard: "Standard", power: "Power", hidden: "Hidden network", isolate: "Isolate devices",
    settings: "Settings", allNodes: "on every node", clients: "Connected devices",
    search: "Search by name, IP or MAC", all: "All", wired: "Cable", sortSignal: "Signal",
    sortTraffic: "Traffic", sortUsage: "Data used", sortName: "Name",
    usage: "Data used", usageNote: "since it joined this node", usageTotal: "Data used by connected devices", sortBy: "Sort", none: "No devices",
    connectedTo: "Connected to", since: "for", signal: "Signal", address: "Address",
    internet: "Internet access", blocked: "Blocked", kick: "Disconnect and let it rejoin",
    close: "Close", confirm: "Confirm", cancel: "Cancel",
    fixedIp: "Fixed IP", fixedRemove: "Remove the fixed IP", badIp: "That is not an address.", fixed: "fixed",
    fixedNote: "It takes the address when its lease is renewed, or if you disconnect and reconnect it. Saving stops name lookups in the house for a moment.",
    askReboot: "Restart {name}? Devices on this node lose the network for a couple of minutes.",
    askWifiOff: "Turn off {name} on every node? Devices using it will disconnect.",
    askWifiChange: "Change the {what} of {name}? That band drops for about half a minute.",
    askKick: "Disconnect {name}? It rejoins by itself on the node it hears best.",
    moveTo: "Connect to {node}", askMove: "Move {name} to {node}? For one minute the other nodes turn it away, so it joins there. If it cannot hear that node it comes back.",
    working: "Applying…", done: "Done", failed: "Failed: ",
    updated: "Updated {n} s ago", noData: "The router does not answer.", stale: "These are the last readings.", weak: "weak",
    fair: "fair", good: "good", excellent: "excellent", excellentLink: "excellent",
    day: "d", peers: "linked nodes", peer: "linked node", auto: "Auto", powerMax: "Maximum", powerMedium: "Medium", powerLow: "Low", total: "Total downloaded", totalUp: "Total uploaded",
    topDown: "Top downloader", topUp: "Top uploader", isNew: "New", news: "New", routerPages: "Router pages", refresh: "Refresh", refreshed: "Data refreshed",
    powerHigh: "High", mobile: "Mobile network", connected: "Connected", notConnected: "Not connected",
    cells: "Cells in use", mainCell: "main", joined: "combined", bandwidth: "MHz in total", dataUsed: "Data used", sim: "SIM in use",
    failover: "Switch SIM when the network is lost", restartModem: "Restart modem", bandsTitle: "Bands",
    bandLock: "Use only the chosen bands", bandLockOff: "Right now the modem picks from every band.", inUse: "in use now",
    groupLte: "4G", groupNsa: "5G next to 4G (NSA)", groupSa: "5G on its own (SA)", allBands: "All", noBands: "None", apply: "Apply", discard: "Discard",
    askBands: "Apply this choice? The internet stops for a few seconds. If none of the chosen bands reaches this place you stay offline until you change them, from the home network.",
    askCellularOff: "Turn the mobile connection off? If the router has no other line, the internet stops.",
    askSim: "Switch to {name}? The internet stops for a few seconds.", askModem: "Restart the modem? The internet stops for about a minute.",
    sms: "Text messages", unread: "unread", noSms: "No messages", smsGone: "This message is no longer on the router.", writeSms: "Write", clearSms: "Delete read", askClearSms: "Delete every message already read from the router? They cannot be recovered.",
    askDeleteSms: "Delete this message from {name}? It cannot be recovered.", remove: "Delete", smsTo: "Number", smsText: "Message", send: "Send", smsCost: "Sent with the router's SIM, at your plan's price.",
    askServiceOff: "Turn off {name} on {node}? It stays off after a restart too. If you are away and come in through it, you lose the connection.",
    services: "Router services", vpn: "VPN", fan: "Fan starts at", fanNow: "now {rpm} rpm, processor {temp} °C", guest: "Guest network",
    limit: "Speed limit", limitNote: "In Mb/s. Zero or empty for no limit.", noLimit: "none", newFirmware: "Firmware {version} is available: install it from the router's own page.",
    storage: "Network storage", storageOn: "Turn on network storage", diskFree: "{free} free of {total}", usbDisk: "USB disk", sdCard: "SD card", eject: "Eject", askEject: "Eject {name}? Anyone using it loses access; you can unplug it afterwards.",
    plugins: "Plug-ins", pluginCount: "{installed} installed, {updates} to update", pluginSearch: "Search for a package", pluginNone: "No packages.", pluginUpToDate: "Everything is up to date. Search for a package to install or remove it.", install: "Install", updateOne: "Update", refreshList: "Refresh the list",
    askInstall: "Install {name} on the router? It may take a few minutes.", askUpdate: "Update {name} on the router? It may take a few minutes.", askRemove: "Remove {name} from the router? What it does will stop working.",
    open: "Open", connect: "Connect", setUp: "Set up", routerPanel: "Router's own panel", dns: "DNS",
    dnsModes: { auto: "Automatic: your provider's", manual: "Chosen by hand", secure: "Encrypted", proxy: "DNS proxy", adguard: "Through AdGuard Home" },
    accountStates: { login: "Not tied to your account yet", approval: "Waiting for approval on Tailscale's page", connecting: "Connecting…", connected: "Connected" },
    accountWait: "Asking the router for the link. It can take half a minute…", accountOpen: "Open the sign-in page",
    accountText: "Sign in with your {name} account and confirm the router, then come back here. The link is for this router only: do not share it.",
    adjust: "Adjust {name}", adjustWait: "Reading the settings from the router…",
    dnsMode: "Type", dnsModesShort: { auto: "Automatic (provider)", manual: "Chosen by hand", secure: "Encrypted" },
    dnsProvider: "Provider", dnsProto: "Encryption", dnsServer: "Server", dnsAddress: "Address {n}", dnsOptional: "optional",
    dnsForce: "Applies to every device", dnsForceNote: "Also those with a DNS of their own, unless it is encrypted",
    dnsRebind: "DNS rebinding protection", dnsRebindNote: "Turn it off if an address at home no longer opens",
    dnsBack: "If the internet stops opening, go back to Automatic.", dnsBusy: "{name} is on and answers instead: turn it off first to change the DNS.",
    dnsBad: "Give at least one IPv4 address, such as 1.1.1.1.",
    adguardOpen: "Open AdGuard Home", adguardNote: "Filters, lists and blocks are chosen in its own panel.",
    adguardClients: "Devices ask it directly", adguardClientsNote: "VPN rules based on site names stop working",
    adguardVpn: "Applies to the VPN too",
    netLan: "Access to this router's network", netWan: "Access to the network above it", tailscaleApprove: "Then approve it on Tailscale's page",
    tailscaleMasq: "IP masquerading", tailscaleMasqNote: "Devices at home go out on Tailscale with the router's address",
    tailscaleRun: "This router is an exit node", tailscaleRunNote: "Your other devices can reach the internet from here",
    tailscaleExit: "Reach the internet through", tailscaleNoExit: "Nobody: this router's own",
    tailscaleNeedMasq: "To go through another device turn IP masquerading on, or everyone at home loses the internet.",
    askExit: "Everything at home will reach the internet through {name}. If that device goes off, home loses the internet.",
    askRun: "Other devices on your Tailscale will be able to reach the internet from here, using the SIM's data.",
    zerotierNeed: "Needs the ID of your network", zerotierText: "You find it on ZeroTier's site, where you create the network. Once the router has joined, authorise it there.", zerotierId: "Network ID, 16 characters", zerotierSite: "Open ZeroTier's site", badZerotier: "A network ID is 16 characters: digits and letters from A to F.",
  },
};

const ICON = {
  menu: "M3 6h18v2H3V6m0 5h18v2H3v-2m0 5h18v2H3v-2z",
  refresh: "M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z",
  router: "M20 13H4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2M6 18.5A1.5 1.5 0 1 1 6 15.5a1.5 1.5 0 0 1 0 3m5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3M12 3a9 9 0 0 0-6.36 2.64l1.41 1.41A7 7 0 0 1 12 5a7 7 0 0 1 4.95 2.05l1.41-1.41A9 9 0 0 0 12 3m0 4a5 5 0 0 0-3.54 1.46l1.42 1.42A3 3 0 0 1 12 9a3 3 0 0 1 2.12.88l1.42-1.42A5 5 0 0 0 12 7z",
  down: "M11 4h2v12l5.5-5.5 1.42 1.42L12 19.84l-7.92-7.92L5.5 10.5 11 16V4z",
  up: "M13 20h-2V8l-5.5 5.5-1.42-1.42L12 4.16l7.92 7.92-1.42 1.42L13 8v12z",
  cable: "M4 1h16v8h-3v2h-2V9h-2v2h-2V9H9v2H7V9H4V1m3 12h2v3a3 3 0 0 0 3 3 3 3 0 0 0 3-3v-3h2v3a5 5 0 0 1-4 4.9V23h-2v-2.1A5 5 0 0 1 7 16v-3z",
  light: "M12 2a7 7 0 0 0-4 12.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26A7 7 0 0 0 12 2M9 21a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1H9v1z",
  power: "M16.56 5.44l-1.45 1.45A5.97 5.97 0 0 1 18 12a6 6 0 0 1-12 0c0-2.17 1.16-4.06 2.88-5.12L7.44 5.44A7.96 7.96 0 0 0 4 12a8 8 0 0 0 16 0c0-2.72-1.36-5.12-3.44-6.56M13 3h-2v10h2V3z",
  edit: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25M20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
  tune: "M3 17v2h6v-2H3M3 5v2h10V5H3m10 16v-2h8v-2h-8v-2h-2v6h2M7 9v2H3v2h4v2h2V9H7m14 4v-2H11v2h10m-6-4h2V7h4V5h-4V3h-2v6z",
  close: "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z",
  chevron: "M7.41 8.58L12 13.17l4.59-4.59L18 10l-6 6-6-6 1.41-1.42z",
  dashboard: "M13 3v6h8V3m-8 18h8V11h-8M3 21h8v-6H3m0-2h8V3H3v10z",
  devices: "M4 6h18V4H4c-1.1 0-2 .9-2 2v11H0v3h14v-3H4V6m19 2h-6c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h6c.55 0 1-.45 1-1V9c0-.55-.45-1-1-1m-1 9h-4v-7h4v7z",
  wifi: "M12 21l3.6-4.8A6 6 0 0 0 12 15a6 6 0 0 0-3.6 1.2L12 21m0-18C7.95 3 4.21 4.34 1.2 6.6L3 9a15 15 0 0 1 9-3 15 15 0 0 1 9 3l1.8-2.4C19.79 4.34 16.05 3 12 3m0 6c-2.7 0-5.19.89-7.2 2.4l1.8 2.4A9 9 0 0 1 12 12a9 9 0 0 1 5.4 1.8l1.8-2.4A11.95 11.95 0 0 0 12 9z",
  signal: "M3 21h3v-3H3m5 3h3v-7H8m5 7h3V9h-3m5 12h3V3h-3v18z",
  apps: "M16 20h4v-4h-4m0-2h4v-4h-4m-6-2h4V4h-4m6 4h4V4h-4m-6 10h4v-4h-4m-6 4h4v-4H4m0 10h4v-4H4m6 4h4v-4h-4M4 8h4V4H4v4z",
  web: "M16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2m-5.15 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56M14.34 14H9.66c-.1-.66-.16-1.32-.16-2s.06-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2M12 19.96c-.83-1.2-1.5-2.53-1.91-3.96h3.82c-.41 1.43-1.08 2.76-1.91 3.96M8 8H5.08A7.92 7.92 0 0 1 9.4 4.44C8.8 5.55 8.35 6.75 8 8m-2.92 8H8c.35 1.25.8 2.45 1.4 3.56A8 8 0 0 1 5.08 16m-.82-2C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2M12 4.03c.83 1.2 1.5 2.54 1.91 3.97h-3.82c.41-1.43 1.08-2.77 1.91-3.97M18.92 8h-2.95a15.65 15.65 0 0 0-1.38-3.56c1.84.63 3.37 1.9 4.33 3.56M12 2C6.47 2 2 6.5 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10A10 10 0 0 0 12 2z",
  memory: "M17 17H7V7h10m4 4V9h-2V7a2 2 0 0 0-2-2h-2V3h-2v2h-2V3H9v2H7c-1.11 0-2 .89-2 2v2H3v2h2v2H3v2h2v2a2 2 0 0 0 2 2h2v2h2v-2h2v2h2v-2h2a2 2 0 0 0 2-2v-2h2v-2h-2v-2m-6 2h-2v-2h2m2-2H9v6h6V9z",
  pulse: "M3 13h2.79l4.31-8.21 1.18 8.96 3.22-4.09L17.83 13H21v2h-4l-2.33-2.33-4.75 6.06-1.07-8.12L7 15H3v-2z",
  shield: "M10 17l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9m-6-8L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z",
};

/** How many readings the speed chart keeps: one every five seconds. */
const CHART_SLOTS = 40;

const svg = (name, size = 20) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path fill="currentColor" d="${ICON[name]}"/></svg>`;

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const level = (dbm) => (dbm == null ? 0 : dbm >= -55 ? 4 : dbm >= -65 ? 3 : dbm >= -75 ? 2 : 1);
const levelWord = (t, dbm) => [null, t.weak, t.fair, t.good, t.excellent][level(dbm)];

const bars = (dbm) => {
  const lit = level(dbm);
  const tone = lit >= 3 ? "ok" : lit === 2 ? "mid" : "low";
  return `<span class="bars ${tone}" role="img" aria-label="${dbm ?? ""} dBm">${[1, 2, 3, 4]
    .map((i) => `<i class="${i <= lit ? "on" : ""}" style="height:${4 + i * 3}px"></i>`)
    .join("")}</span>`;
};

const steps = (lit) => `<span class="bars ${lit >= 3 ? "ok" : lit === 2 ? "mid" : "low"}" role="img" aria-label="${lit ?? 0}/4">${[1, 2, 3, 4]
  .map((i) => `<i class="${i <= lit ? "on" : ""}" style="height:${4 + i * 3}px"></i>`).join("")}</span>`;

const GROUPS = ["LTE", "NR-NSA", "NR-SA"];
const MODES = { AUTO: "Auto", NR5G: "5G", LTE: "4G" };
const ZEROTIER_PAGE = "https://my.zerotier.com/";
/** An address a browser can be sent to, or nothing. */
const web = (url) => (/^https?:\/\/[^\s/]/.test(url || "") ? url : null);
const SERVICES = { adguard: "AdGuard Home", tor: "Tor", tailscale: "Tailscale", zerotier: "ZeroTier", ddns: "DDNS", upnp: "UPnP", goodcloud: "GoodCloud", goodpas: "GoodPAS", wireguard_server: "WireGuard server" };
/** Services with something to choose here once they are on. */
const ADJUSTABLE = ["adguard", "tailscale", "zerotier"];
const DNS_NAMES = { controld: "Control D", quad9: "Quad9", cleanbrowsing: "CleanBrowsing", nextdns: "NextDNS", cloudflare: "Cloudflare", adguard_dns: "AdGuard DNS", google_dns: "Google DNS", opendns: "OpenDNS" };
const DNS_PROTOCOLS = { dot: "DNS over TLS", doh: "DNS over HTTPS", doq: "DNS over QUIC", odoh: "Oblivious DoH", dnscrypt: "DNSCrypt" };
const DNS_KNOWN = { Cloudflare: ["1.1.1.1", "1.0.0.1"], Google: ["8.8.8.8", "8.8.4.4"], Quad9: ["9.9.9.9", "149.112.112.112"], AdGuard: ["94.140.14.14", "94.140.15.15"] };
const SHARES = { samba: "Samba", webdav: "WebDAV" };

const rate = (mbit) => {
  if (!mbit) return "0";
  if (mbit < 1) return `${Math.round(mbit * 1000)} kb/s`;
  return `${mbit < 10 ? mbit.toFixed(1) : Math.round(mbit)} Mb/s`;
};

const size = (mb) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${Math.round(mb || 0)} MB`);

const duration = (seconds, t) => {
  if (seconds == null) return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d} ${t.day} ${h} h`;
  if (h) return `${h} h ${m} min`;
  return `${m} min`;
};

const STYLE = `
:host{display:flex;flex-direction:column;min-height:100vh;background:var(--primary-background-color,#111);color:var(--primary-text-color,#eee);
  font-family:var(--paper-font-body1_-_font-family,Roboto,system-ui,sans-serif);font-variant-numeric:tabular-nums;
  --ok:var(--success-color,#2e9d5b);--mid:var(--warning-color,#e0a100);--low:var(--error-color,#d6453d);
  --card:var(--card-background-color,#1c1c1e);--line:var(--divider-color,rgba(127,127,127,.25));
  --soft:var(--secondary-text-color,#9a9a9f);--accent:var(--primary-color,#03a9f4);--ink:var(--primary-text-color,#eee);
  --well:color-mix(in srgb,var(--ink) 5%,var(--card));--round:var(--ha-card-border-radius,14px);
  --accent-soft:color-mix(in srgb,var(--accent) 14%,transparent);--accent-ink:color-mix(in srgb,var(--accent) 75%,var(--ink));
  --ok-soft:color-mix(in srgb,var(--ok) 15%,transparent);--ok-ink:color-mix(in srgb,var(--ok) 75%,var(--ink));
  --mid-soft:color-mix(in srgb,var(--mid) 16%,transparent);--mid-ink:color-mix(in srgb,var(--mid) 70%,var(--ink));
  --low-soft:color-mix(in srgb,var(--low) 14%,transparent);--low-ink:color-mix(in srgb,var(--low) 78%,var(--ink));
  --up:var(--accent-color,#8b7cf0)}
*{box-sizing:border-box}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
header{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:8px;height:56px;padding:0 8px;
  background:var(--app-header-background-color,var(--accent));color:var(--app-header-text-color,#fff)}
header h1{flex:1;margin:0;font-size:20px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
header small{font-size:12px;opacity:.8;white-space:nowrap}
.icon[hidden]{display:none}
.icon{display:inline-grid;place-items:center;width:44px;height:44px;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer}
.icon:active{background:rgba(255,255,255,.16)}
.icon.spin svg{animation:spin 1s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
main{flex:1;width:100%;max-width:1040px;margin:0 auto;padding:16px 14px 24px;display:grid;gap:14px;align-content:start}
.page,#hero{display:grid;gap:14px;min-width:0}
.phead{margin:0 2px}
.eye{font-size:13px;font-weight:600;color:var(--soft)}
h2{margin:2px 0 0;font-size:24px;font-weight:800;letter-spacing:-.025em;line-height:1.2}
h3.sect{margin:8px 2px -4px;font-size:17px;font-weight:700}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--round);padding:16px;box-shadow:var(--ha-card-box-shadow,none);min-width:0}
.state{display:flex;align-items:center;gap:14px;font-size:14.5px;line-height:1.4}
.dot{flex:none;width:12px;height:12px;margin-left:5px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 5px var(--ok-soft)}
.dot.off{background:var(--low);box-shadow:0 0 0 5px var(--low-soft)}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.kpi{display:grid;gap:3px;align-content:start;background:var(--card);border:1px solid var(--line);border-radius:var(--round);padding:12px;min-width:0;
  box-shadow:var(--ha-card-box-shadow,none)}
.kpi .lab{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:var(--soft)}
.kpi .lab svg{color:var(--accent-ink);flex:none}
.kpi b{display:flex;align-items:center;gap:8px;min-height:27px;font-size:19px;font-weight:800;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kpi b small{font-size:12.5px;font-weight:500;letter-spacing:0;color:var(--soft)}
.kpi .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mono{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace}
.pill{display:inline-flex;align-items:center;gap:6px;min-height:24px;padding:0 10px;border-radius:99px;background:var(--accent-soft);color:var(--accent-ink);
  font-size:12px;font-weight:600;letter-spacing:0;white-space:nowrap}
.pill i{width:7px;height:7px;border-radius:50%;background:currentColor}
.pill.ok{background:var(--ok-soft);color:var(--ok-ink)}.pill.mid{background:var(--mid-soft);color:var(--mid-ink)}.pill.low{background:var(--low-soft);color:var(--low-ink)}
.pill.live i{animation:blink 1.6s ease-in-out infinite}
@keyframes blink{50%{opacity:.25}}
.chead{display:flex;align-items:center;gap:8px;margin-bottom:12px}
.chead>svg{color:var(--accent-ink);flex:none}.chead h3{flex:1;min-width:0}
.speeds{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:10px}
.speeds>span{display:grid;font-size:12.5px;color:var(--soft)}
.speeds b{font-size:24px;font-weight:800;letter-spacing:-.03em;line-height:1.15;white-space:nowrap}
.speeds .d b{color:var(--accent-ink)}.speeds .u b{color:var(--up)}.speeds .u{text-align:right}
.chart{position:relative;height:150px;background:var(--well);border:1px solid var(--line);border-radius:10px;overflow:hidden}
.chart svg{display:block;width:100%;height:100%}
.chart .peak{position:absolute;top:6px;left:9px;font-size:11px;color:var(--soft)}
.chart .peak.low{top:auto;bottom:6px}
.active{display:flex;flex-wrap:wrap;gap:8px}
.active .pill{min-height:30px;padding:0 12px;font-size:13px}
.facts{display:grid;padding:4px 16px}
.facts>div{display:flex;align-items:baseline;gap:12px;min-height:44px;padding:11px 0;border-bottom:1px solid var(--line);font-size:14px}
.facts>div:last-child{border-bottom:0}
.facts span{flex:1;color:var(--soft)}.facts b{font-weight:600;text-align:right;overflow-wrap:anywhere}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.tile{background:var(--well);border:1px solid var(--line);border-radius:12px;padding:10px 12px;min-width:0}
.tile b{display:flex;align-items:center;gap:3px;font-size:19px;font-weight:800;letter-spacing:-.02em;white-space:nowrap;overflow:hidden}
.tile b svg{color:var(--accent);flex:none}
.tile span{display:block;font-size:12px;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
.node .top{display:flex;align-items:center;gap:12px}
.avatar{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;flex:none;font-weight:700;
  background:var(--accent-soft);color:var(--accent-ink)}
.avatar.sm{width:38px;height:38px;border-radius:11px}
.avatar.warn{background:var(--card);color:var(--mid-ink)}
.node.off .avatar,.row.blocked .avatar{background:var(--low-soft);color:var(--low-ink)}
.node h3,.band h3{margin:0;font-size:17px;font-weight:700}
.sub{font-size:12.5px;color:var(--soft)}
.count{margin-left:auto;text-align:right}
.count b{display:block;font-size:26px;font-weight:800;letter-spacing:-.02em;line-height:1}
.split{display:flex;height:8px;margin:14px 0 6px;border-radius:99px;overflow:hidden;background:var(--well);border:1px solid var(--line)}
.split i{display:block}
.split .a{background:var(--mid)}.split .b{background:var(--accent)}.split .c{background:var(--soft)}
.legend{display:flex;gap:14px;font-size:12px;color:var(--soft)}
.legend i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}
.linkrow{display:flex;align-items:center;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line);font-size:13.5px}
.linkrow .sub{margin-left:auto;text-align:right}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 13px;border:1px solid var(--line);border-radius:99px;
  background:var(--card);color:inherit;font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
.chip.on{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-ink)}
.chip.static{cursor:default;font-weight:500;color:var(--soft);background:var(--well)}
.chip.danger{color:var(--low-ink)}
.bars{display:inline-flex;align-items:flex-end;gap:2px;height:16px;flex:none}
.bars i{width:4px;border-radius:2px;background:var(--line)}
.bars.ok i.on{background:var(--ok)}.bars.mid i.on{background:var(--mid)}.bars.low i.on{background:var(--low)}
.band .top{display:flex;align-items:center;gap:12px}
.toggle{position:relative;margin-left:auto;width:52px;height:32px;border:0;border-radius:99px;background:var(--line);cursor:pointer;flex:none;transition:background .15s}
.toggle::after{content:"";position:absolute;top:4px;left:4px;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .15s;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.toggle.on{background:var(--accent)}.toggle.on::after{transform:translateX(20px)}
.toggle.small{width:44px;height:26px}.toggle.small::after{width:18px;height:18px}.toggle.small.on::after{transform:translateX(18px)}
details{margin-top:12px;border-top:1px solid var(--line)}
summary{display:flex;align-items:center;gap:6px;min-height:44px;font-size:13.5px;color:var(--soft);cursor:pointer;list-style:none}
summary::-webkit-details-marker{display:none}
summary svg{margin-left:auto;flex:none;transition:transform .15s}
details[open]>summary svg{transform:rotate(180deg)}
.fold{margin:0;border:0;min-width:0}.fold>summary{color:inherit}
.field{display:flex;align-items:center;gap:10px;min-height:46px;font-size:14px}
.field label{flex:1}.field small{display:block;color:var(--soft);font-size:11.5px}
select{max-width:58%;min-height:38px;padding:0 10px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:inherit;font:inherit;font-size:14px}
.tools{display:grid;gap:10px}
input[type=search],input[type=text],input[type=tel],input[type=number]{width:100%;height:46px;padding:0 14px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:inherit;font:inherit;font-size:15px;outline:none}
input[type=search]:focus,input[type=text]:focus,input[type=tel]:focus,input[type=number]:focus{border-color:var(--accent)}
.scroll{display:flex;gap:8px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}
.scroll::-webkit-scrollbar{display:none}
.fresh{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid var(--mid);border-radius:var(--round);background:var(--mid-soft)}
.fresh .who{flex:1;min-width:0}.fresh .who b{display:block;font-size:15px}.fresh .who span{display:block;font-size:12.5px;color:var(--soft)}
.list{padding:4px 0}
.row{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:8px 16px;border:0;border-bottom:1px solid var(--line);
  background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.row:last-child{border-bottom:0}
.row:active{background:var(--accent-soft)}
.row .who{flex:1;min-width:0}
.row .who b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .who span{display:block;font-size:12px;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .flow{text-align:right;font-size:11.5px;color:var(--soft);white-space:nowrap;flex:none}
.row .flow b{display:block;font-weight:600;color:var(--primary-text-color)}
.tag{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:99px;background:var(--mid-soft);color:var(--mid-ink);font-size:11px;font-weight:600;font-style:normal;vertical-align:middle}
.row.blocked .who b{color:var(--low-ink);text-decoration:line-through}
.cell{display:flex;align-items:center;gap:10px;min-height:48px;border-bottom:1px solid var(--line);font-size:13.5px}
.cell:last-child{border-bottom:0}.cell b{min-width:40px;font-size:15px}.cell>.sub{margin-left:auto;text-align:right}
.card h3.title{margin:0;font-size:17px;font-weight:700}
.badge{padding:3px 10px;border-radius:99px;background:var(--accent-soft);color:var(--accent-ink);font-size:12.5px;font-weight:700;white-space:nowrap}
.badge.off{background:var(--well);color:var(--soft)}
h4{display:flex;align-items:center;gap:8px;margin:14px 0 0;font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--soft)}
h4 button{margin:0;min-height:36px;padding:0 8px;border:0;background:none;color:var(--accent-ink);font:inherit;font-size:12.5px;letter-spacing:0;text-transform:none;cursor:pointer}
h4 button:first-of-type{margin-left:auto}
.bandset{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.bandset .chip{min-width:48px;justify-content:center;padding:0 10px}
.bandset .chip.now{box-shadow:0 0 0 2px var(--ok)}
.msg{padding:10px 0;border-bottom:1px solid var(--line);font-size:14px}.msg:last-of-type{border-bottom:0}
.msg p{margin:4px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
.msg .head{display:flex;align-items:center;gap:8px}.msg .head b{overflow-wrap:anywhere}
.msg .head .sub{margin-left:auto;white-space:nowrap}
.msg .head button{display:grid;place-items:center;flex:none;width:36px;height:36px;border:0;border-radius:50%;background:none;color:var(--soft);cursor:pointer}
textarea{width:100%;min-height:110px;margin-top:10px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:inherit;font:inherit;font-size:15px;resize:vertical;outline:none}
textarea:focus{border-color:var(--accent)}
input[type=range]{width:46%;accent-color:var(--accent)}
[hidden]{display:none!important}
main.silent>.page:not([data-page=home]){display:none!important}
main.silent>.page[data-page=home]{display:grid!important}
main.silent .phead{display:none}
.empty{padding:28px;text-align:center;color:var(--soft)}
.tabs{position:sticky;bottom:0;z-index:6;display:flex;justify-content:center;gap:2px;padding:6px 8px calc(6px + env(safe-area-inset-bottom));
  background:var(--card);border-top:1px solid var(--line)}
.tabs button{flex:1;max-width:160px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:52px;padding:6px 2px;
  border:0;border-radius:12px;background:none;color:var(--soft);font:inherit;font-size:11.5px;font-weight:600;cursor:pointer}
.tabs button span{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tabs button[aria-current=page]{background:var(--accent-soft);color:var(--accent-ink)}
.veil{position:fixed;inset:0;z-index:20;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55)}
.veil.open{display:flex}
.sheet{width:100%;max-width:520px;max-height:88vh;overflow:auto;padding:8px 18px calc(18px + env(safe-area-inset-bottom));
  background:var(--card);border-radius:22px 22px 0 0;animation:rise .18s ease-out}
@keyframes rise{from{transform:translateY(24px)}}
.grip{width:40px;height:4px;margin:6px auto 12px;border-radius:9px;background:var(--line)}
.sheet h3{margin:0 0 2px;font-size:19px;font-weight:800;letter-spacing:-.02em}
.shead{display:flex;align-items:flex-start;gap:12px}
.shead>div{flex:1;min-width:0}
.sheetx{flex:none;display:flex;align-items:center;justify-content:center;width:34px;height:34px;margin-top:-2px;
  border:0;border-radius:50%;background:var(--line);color:inherit;cursor:pointer}
.kv{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:16px 0;font-size:14px}
.kv dt{color:var(--soft)}.kv dt small{font-size:11.5px}.kv dd{margin:0;text-align:right;word-break:break-all}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;margin-top:10px;border:0;border-radius:12px;
  background:var(--accent);color:var(--text-primary-color,#fff);font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.btn.ghost{background:none;border:1px solid var(--line);color:inherit}
.btn.danger{background:var(--low);color:#fff}
.btn.ghost.danger{background:none;border-color:var(--low);color:var(--low-ink)}
.mini{display:inline-flex;align-items:center;justify-content:center;flex:none;min-height:36px;padding:0 14px;border:1px solid var(--line);border-radius:99px;background:none;color:var(--accent-ink);font:inherit;font-size:13px;font-weight:600;text-decoration:none;cursor:pointer}
.mini.gear{width:36px;padding:0;border-radius:50%}
.mini.solid{border-color:var(--accent);background:var(--accent);color:var(--text-primary-color,#fff)}
.field input[type=text]{width:58%;height:38px;padding:0 10px;border-radius:10px;font-size:14px}
.toggle:disabled,select:disabled{opacity:.45;cursor:default}
a.btn{box-sizing:border-box;text-decoration:none}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.toast{position:fixed;left:50%;box-sizing:border-box;width:max-content;bottom:calc(88px + env(safe-area-inset-bottom));z-index:30;transform:translate(-50%,160px);
  max-width:92vw;padding:12px 18px;border-radius:99px;background:#222;color:#fff;font-size:14px;box-shadow:0 6px 24px rgba(0,0,0,.4);transition:transform .2s}
.toast.show{transform:translate(-50%,0)}
.toast.bad{background:var(--low)}
@media (max-width:700px){.kpis{grid-template-columns:1fr 1fr}}
@media (max-width:420px){main{padding:14px 10px 20px}.tile{padding:10px 9px}.tile b{font-size:16.5px}.card{padding:14px}.row{padding:8px 14px}.facts{padding:2px 14px}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

class OpenWrtRouterPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._networks = [];
    this._filter = "all";
    this._sort = "signal";
    this._query = "";
    this._busy = false;
    this._loadedAt = 0;
    this._openDetails = new Set();
    this._draft = null;
    this._history = {};
    this._hiddenTabs = new Set(["mobile", "services"]);
    try { this._chosen = localStorage.getItem("openwrtNetwork"); } catch (error) { this._chosen = null; }
    try { this._tab = localStorage.getItem("openwrtTab") || "home"; } catch (error) { this._tab = "home"; }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) {
      this._build();
      this._load();
    }
  }

  set narrow(value) {
    this._narrow = value;
    const menu = this.shadowRoot.getElementById("menu");
    if (menu) menu.style.display = value ? "" : "none";
  }

  /** Home Assistant hands over the panel's configuration: where the router's sections are. */
  set panel(value) {
    const url = value && value.config && value.config.pages_url;
    if (!url || this._pages) return;
    this._pages = true;
    const ready = () => { this.routerMenu = true; };
    if (window.RouterPages) return ready();
    const script = document.createElement("script");
    script.src = url;
    script.onload = ready;
    script.onerror = () => { this._pages = false; };
    document.head.appendChild(script);
  }

  /** Home Assistant moved to another address of this page, for example from a notification. */
  set route(value) {
    this._findLink();
    if (this._link && this._networks.length) this._followLink();
  }

  /** /openwrt-router/sms/<network>/<message> asks for that message. */
  _findLink() {
    const found = /^\/openwrt-router\/sms(?:\/([^/]+))?(?:\/(.+))?$/.exec(location.pathname);
    if (!found) return;
    const plain = (part) => { try { return decodeURIComponent(part || ""); } catch (error) { return part; } };
    this._link = { network: plain(found[1]), message: plain(found[2]) };
  }

  _followLink() {
    const { network, message } = this._link;
    const net = this._networks.find((n) => n.entry_id === network);
    if (net) this._chosen = net.entry_id;
    this._render();
    const sms = this.data && this.data.glinet && this.data.glinet.sms;
    if (!sms) return; // not read yet: the next reading tries again
    this._link = null;
    // Once followed, reloading the page must not open it again.
    history.replaceState(history.state, "", "/openwrt-router");
    this._openDetails.add("sms");
    this._tab = "mobile";
    this._renderMobile();
    this._showTab("mobile");
    const card = this.shadowRoot.getElementById("sms");
    if (card) card.scrollIntoView({ block: "center" });
    const found = sms.received.find((m) => String(m.id) === message);
    if (found) this._showSms(found);
    else if (message) this._toast(this.t.smsGone, true);
  }

  /** Shows the button that opens the router's sections. */
  set routerMenu(value) {
    this._routerMenu = Boolean(value);
    const button = this.shadowRoot.getElementById("router");
    if (button) button.hidden = !this._routerMenu;
  }

  get t() {
    const language = (this._hass && this._hass.language) || "en";
    return TEXT[language.startsWith("it") ? "it" : "en"];
  }

  connectedCallback() {
    this._timer = setInterval(() => this._load(true), 5000);
    this._clock = setInterval(() => this._stamp(), 1000);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    clearInterval(this._clock);
  }

  _build() {
    const t = this.t;
    const head = (eye, title, id = "") => `<div class="phead"><div class="eye">${esc(eye)}</div><h2 ${id}>${esc(title)}</h2></div>`;
    const tab = (id, icon, label) => `<button data-tab="${id}">${svg(icon, 22)}<span>${esc(label)}</span></button>`;
    this.shadowRoot.innerHTML = `<style>${STYLE}</style>
      <header>
        <button class="icon" id="menu" aria-label="Menu">${svg("menu", 24)}</button>
        <h1>${esc(t.title)}</h1><small id="stamp"></small>
        <button class="icon" id="router" aria-label="${esc(t.routerPages)}" hidden>${svg("tune", 22)}</button>
        <button class="icon" id="refresh" aria-label="${esc(t.refresh)}">${svg("refresh", 22)}</button>
      </header>
      <main>
        <div class="scroll" id="networks" hidden></div>
        <section class="card" id="stale" hidden></section>
        <div class="page" data-page="home">${head(t.eyeNet, t.overview)}<section id="hero"></section></div>
        <div class="page" data-page="devices">${head(t.eyeNet, t.clients, 'id="clientsTitle"')}
          <section class="tools">
            <input type="search" id="search" placeholder="${esc(t.search)}" autocomplete="off">
            <div class="scroll" id="filters"></div>
          </section>
          <section class="fresh" id="fresh" hidden></section>
          <section class="card list" id="clients" style="padding:0"></section>
        </div>
        <div class="page" data-page="net">${head(t.eyeNet, t.nodes)}<section class="grid" id="nodes"></section>
          <h3 class="sect">${esc(t.wifi)}</h3><section class="grid" id="wifi"></section></div>
        <div class="page" data-page="mobile">${head(t.eyeInternet, t.mobile)}<section class="grid" id="mobile" hidden></section></div>
        <div class="page" data-page="services">${head(t.kpiRouter, t.services)}<section class="card" id="services" hidden></section></div>
      </main>
      <nav class="tabs" id="tabs">${tab("home", "dashboard", t.overview)}${tab("devices", "devices", t.devices)}${tab("net", "router", t.tabNet)}${
        tab("mobile", "signal", t.tabMobile)}${tab("services", "apps", t.tabServices)}</nav>
      <div class="veil" id="veil"><div class="sheet" id="sheet"></div></div>
      <div class="toast" id="toast"></div>`;
    const root = this.shadowRoot;
    root.getElementById("menu").style.display = this._narrow ? "" : "none";
    root.getElementById("menu").addEventListener("click", () =>
      this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })));
    root.getElementById("refresh").addEventListener("click", () => this._refresh());
    root.getElementById("router").hidden = !this._routerMenu;
    root.getElementById("router").addEventListener("click", () => {
      const nodes = this.data ? Object.values(this.data.nodes) : [];
      if (this._pages && window.RouterPages) {
        const entry = this.net && this.net.entry_id;
        window.RouterPages.menu(nodes, (node) => window.RouterPages.hassContext(
          this._hass, entry, nodes.filter((n) => n.online), node, () => this._load(true)));
        return;
      }
      this.dispatchEvent(new CustomEvent("openwrt-router-menu", { bubbles: true, composed: true, detail: { nodes } }));
    });
    root.getElementById("search").addEventListener("input", (event) => {
      this._query = event.target.value.trim().toLowerCase();
      this._renderClients();
    });
    root.getElementById("veil").addEventListener("click", (event) => {
      if (event.target.id === "veil") this._close();
    });
    root.addEventListener("click", (event) => this._click(event));
    root.addEventListener("change", (event) => this._change(event));
    root.addEventListener("input", (event) => {
      if (event.target.id === "fan") root.getElementById("fan-value").textContent = `${event.target.value} °C`;
    });
    root.addEventListener("toggle", (event) => {
      const id = event.target.dataset && event.target.dataset.keep;
      if (!id) return;
      if (event.target.open) this._openDetails.add(id);
      else this._openDetails.delete(id);
    }, true);
    this._showTab(this._tab);
  }

  /** One page at a time, chosen from the bar at the bottom. A page with nothing to show gives way to the overview. */
  _showTab(wanted) {
    const root = this.shadowRoot;
    const id = this._hiddenTabs.has(wanted) || !root.querySelector(`.page[data-page="${wanted}"]`) ? "home" : wanted;
    for (const page of root.querySelectorAll(".page")) page.hidden = page.dataset.page !== id;
    for (const tab of root.querySelectorAll("#tabs button")) {
      tab.hidden = this._hiddenTabs.has(tab.dataset.tab);
      if (tab.dataset.tab === id) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    }
  }

  /** The modem and the services have a page only on routers that have them. */
  _tabHidden(id, hidden) {
    if (hidden === this._hiddenTabs.has(id)) return;
    if (hidden) this._hiddenTabs.add(id);
    else this._hiddenTabs.delete(id);
    this._showTab(this._tab);
  }

  get net() { return this._networks.find((n) => n.entry_id === this._chosen) || this._networks[0]; }
  get data() { return this.net && this.net.data; }

  async _load(quiet = false) {
    if (!this._hass || this._busy) return;
    try {
      const reply = await this._hass.callWS({ type: "openwrt_router/snapshot" });
      this._networks = reply.networks || [];
      this._loadedAt = Date.now();
      for (const net of this._networks) {
        if (!net.data || net.ok === false) continue;
        const kept = this._history[net.entry_id] || (this._history[net.entry_id] = []);
        kept.push({ down: net.data.totals.down || 0, up: net.data.totals.up || 0 });
        if (kept.length > CHART_SLOTS) kept.shift();
      }
      if (this._link) this._followLink();
      else this._render();
    } catch (error) {
      if (!quiet) this._toast(this.t.failed + (error.message || error), true);
    }
  }

  _stamp() {
    const stamp = this.shadowRoot.getElementById("stamp");
    if (stamp && this._loadedAt) {
      stamp.textContent = this.t.updated.replace("{n}", Math.round((Date.now() - this._loadedAt) / 1000));
    }
  }

  _render() {
    const root = this.shadowRoot;
    const data = this.data;
    this._renderNetworks();
    // Nothing of another network stays on screen under the one that does not answer.
    root.querySelector("main").classList.toggle("silent", !data);
    // Old readings stay readable, but say that they are old.
    const stale = root.getElementById("stale");
    stale.hidden = !data || this.net.ok !== false;
    stale.innerHTML = stale.hidden ? "" : `<div class="state"><span class="dot off"></span>${esc(this.net.problem || this.t.noData)} ${esc(this.t.stale)}</div>`;
    if (!data) {
      root.getElementById("hero").innerHTML = `<article class="card"><div class="state"><span class="dot off"></span>${esc((this.net && this.net.problem) || this.t.noData)}</div></article>`;
      return;
    }
    this._renderHero();
    this._renderNodes();
    // Leave the settings alone while a selector is open under the finger.
    const active = root.activeElement;
    if (!(active && (active.tagName === "SELECT" || active.id === "fan"))) {
      this._renderMobile();
      this._renderWifi();
      this._renderServices();
    }
    this._renderFilters();
    this._renderClients();
    if (this._sheetMac) this._renderClientSheet();
  }

  /** With more than one network set up, which of them is on screen. */
  _renderNetworks() {
    const box = this.shadowRoot.getElementById("networks");
    box.hidden = this._networks.length < 2;
    box.innerHTML = box.hidden ? "" : this._networks.map((net) =>
      `<button class="chip ${net === this.net ? "on" : ""}" data-net="${esc(net.entry_id)}">${svg("router", 16)}${esc(net.title)}</button>`).join("");
  }

  /** What the person is choosing, or what the modem is set to. */
  get _bands() {
    const bands = this.data.glinet.modem.bands;
    return this._draft || { mode: bands.mode, locked: bands.locked, chosen: bands.chosen };
  }

  _renderMobile() {
    const t = this.t, gl = this.data.glinet, modem = gl && gl.modem;
    const box = this.shadowRoot.getElementById("mobile");
    box.hidden = !modem;
    this._tabHidden("mobile", !modem);
    if (!modem) { box.innerHTML = ""; return; }
    const number = (value, unit) => (value == null ? "—" : `${value} ${unit}`);
    const toggle = (action, on, small = true) =>
      `<button class="toggle ${small ? "small" : ""} ${on ? "on" : ""}" data-do="${action}" data-value="${on ? "" : "1"}" aria-pressed="${!!on}"></button>`;
    const main = modem.cells.find((c) => c.primary) || modem.cells[0] || {};
    const width = modem.cells.reduce((sum, c) => sum + (c.bandwidth || 0), 0);
    const active = modem.sims.find((s) => s.active) || {};
    const cells = modem.cells.map((c) => `<div class="cell">${steps(c.strength)}<b>${esc(c.band || "—")}</b>
        <span>${esc(number(c.bandwidth, "MHz"))}<br><span class="sub">${esc(c.primary ? t.mainCell : t.joined)}</span></span>
        <span class="sub">RSRP ${esc(number(c.rsrp, "dBm"))}<br>SINR ${esc(number(c.sinr, "dB"))}</span></div>`).join("");
    const sims = modem.sims.length < 2 ? "" : `<h4>${esc(t.sim)}</h4><div class="chips">${modem.sims.map((s) => {
      const name = s.name === `SIM ${s.slot}` ? s.name : `SIM ${s.slot} · ${s.name}`;
      return `<button class="chip ${s.active ? "on" : ""}" ${s.active ? "" : `data-do="sim" data-slot="${s.slot}" data-name="${esc(name)}"`}>${esc(name)}${s.esim ? " (eSIM)" : ""}</button>`;
    }).join("")}</div>`;
    box.innerHTML = `<article class="card band">
        <div class="top"><div class="avatar">${steps(modem.strength)}</div>
          <div style="flex:1;min-width:0"><h3>${esc(modem.operator || modem.name)}</h3>
          <div class="sub">${esc(modem.connected ? t.connected : t.notConnected)}${modem.apn ? ` · ${esc(modem.apn)}` : ""}</div></div>
          <span class="badge ${modem.connected ? "" : "off"}">${esc(modem.technology || "—")}</span>${toggle("cellular", modem.enabled, false)}</div>
        <div class="tiles" style="margin-top:14px">
          <div class="tile"><b>${esc(main.rsrp ?? "—")}</b><span>RSRP dBm</span></div>
          <div class="tile"><b>${width || "—"}</b><span>${esc(t.bandwidth)}</span></div>
          <div class="tile"><b>${active.used_bytes == null ? "—" : esc(size(active.used_bytes / 1048576))}</b><span>${esc(t.dataUsed)}</span></div></div>
        ${cells ? `<h4>${esc(t.cells)}</h4>${cells}` : ""}${sims}
        ${modem.failover == null || modem.sims.length < 2 ? "" : `<div class="field"><label>${esc(t.failover)}</label>${toggle("failover", modem.failover)}</div>`}
        <button class="btn ghost danger" data-do="restart-modem">${svg("power", 18)}${esc(t.restartModem)}</button></article>
      ${modem.bands ? this._bandsCard(modem) : ""}${gl.sms ? this._smsCard(gl.sms) : ""}`;
  }

  _bandsCard(modem) {
    const t = this.t, { mode, locked, chosen } = this._bands, { supported, modes } = modem.bands;
    const now = new Set(modem.cells.map((c) => c.band));
    const names = { LTE: t.groupLte, "NR-NSA": t.groupNsa, "NR-SA": t.groupSa };
    const groups = GROUPS.filter((g) => (supported[g] || []).length && (g === "LTE" || mode !== "LTE")).map((group) =>
      `<h4>${esc(names[group])}<button data-do="band-all" data-group="${group}">${esc(t.allBands)}</button><button data-do="band-none" data-group="${group}">${esc(t.noBands)}</button></h4>
       <div class="bandset">${supported[group].map((band) => {
        const label = `${group === "LTE" ? "B" : "n"}${band}`;
        const on = (chosen[group] || []).includes(band);
        const live = now.has(label) && (group === "LTE" || (group === "NR-SA") === (modem.technology === "5G SA"));
        return `<button class="chip ${on ? "on" : ""} ${live ? "now" : ""}" data-do="band" data-group="${group}" data-band="${band}" aria-pressed="${on}" ${live ? `title="${esc(t.inUse)}"` : ""}>${label}</button>`;
      }).join("")}</div>`).join("");
    return `<article class="card"><details class="fold" data-keep="bands" ${this._openDetails.has("bands") || this._draft ? "open" : ""}><summary><h3 class="title">${esc(t.bandsTitle)}</h3>${svg("chevron", 22)}</summary>
        <div class="chips">${modes.map((m) => `<button class="chip ${m === mode ? "on" : ""}" data-do="band-mode" data-mode="${esc(m)}">${esc(MODES[m] || m)}</button>`).join("")}</div>
        <div class="field"><label>${esc(t.bandLock)}${locked ? "" : `<small>${esc(t.bandLockOff)}</small>`}</label>
          <button class="toggle small ${locked ? "on" : ""}" data-do="band-lock" aria-pressed="${!!locked}"></button></div>
        ${locked ? groups : ""}
        ${this._draft ? `<div class="pair"><button class="btn ghost" data-do="band-discard">${esc(t.discard)}</button><button class="btn" data-do="band-apply">${esc(t.apply)}</button></div>` : ""}</details></article>`;
  }

  _smsCard(sms) {
    const t = this.t;
    const list = sms.received.slice(0, 5).map((m) => `<div class="msg"><div class="head"><b>${esc(m.from)}</b>${m.unread ? `<em class="tag">${esc(t.isNew)}</em>` : ""}
        <span class="sub">${esc(m.date || "")}</span><button data-do="sms-delete" data-id="${esc(m.id)}" data-name="${esc(m.from)}" aria-label="${esc(t.remove)}" title="${esc(t.remove)}">${svg("close", 16)}</button></div>
        <p>${esc(m.body)}</p></div>`).join("");
    return `<article class="card" id="sms"><details class="fold" data-keep="sms" ${this._openDetails.has("sms") ? "open" : ""}><summary><h3 class="title">${esc(t.sms)}${sms.unread ? ` <span class="sub">${sms.unread} ${esc(t.unread)}</span>` : ""}</h3>${svg("chevron", 22)}</summary>
        ${list || `<div class="empty">${esc(t.noSms)}</div>`}
        <div class="${sms.received.some((m) => !m.unread) ? "pair" : ""}">${sms.received.some((m) => !m.unread) ? `<button class="btn ghost" data-do="sms-clear">${esc(t.clearSms)}</button>` : ""}
        <button class="btn" data-do="sms-write">${esc(t.writeSms)}</button></div></details></article>`;
  }

  _renderServices() {
    const t = this.t, gl = this.data.glinet || {}, box = this.shadowRoot.getElementById("services");
    const links = gl.links || {}, accounts = gl.accounts || {};
    // Signed in on the service's site: nothing is left to do in the sheet that led there.
    const tied = this._linking && accounts[this._linking];
    if (tied && ["connected", "approval"].includes(tied.state)) {
      const name = SERVICES[this._linking] || this._linking;
      this._close();
      this._toast(`${name}: ${t.accountStates[tied.state]}`);
    }
    const named = (label, note) => `<label>${esc(label)}${note ? `<small>${esc(note)}</small>` : ""}</label>`;
    const row = (label, note, data, on, more = "") => `<div class="field">${named(label, note)}${more}
        <button class="toggle small ${on ? "on" : ""}" ${data} data-value="${on ? "" : "1"}" aria-pressed="${!!on}"></button></div>`;
    const update = gl.update && gl.update.latest && gl.update.latest !== gl.update.installed
      ? `<div class="sub">${esc(t.newFirmware.replace("{version}", gl.update.latest))}</div>` : "";
    const ask = (key, label) => `<button class="mini" data-do="account" data-service="${esc(key)}">${esc(label)}</button>`;
    const gear = (key, label) => `<button class="mini gear" data-do="adjust" data-service="${esc(key)}" aria-label="${esc(t.adjust.replace("{name}", label))}" title="${esc(t.adjust.replace("{name}", label))}">${svg("tune", 18)}</button>`;
    const note = (key) => {
      const account = accounts[key];
      if (account) return [t.accountStates[account.state], account.address].filter(Boolean).join(" · ");
      return key === "ddns" && links.ddns ? links.ddns.replace("https://", "") : "";
    };
    const beside = (key) => {
      const adjust = gl.services[key] && ADJUSTABLE.includes(key) ? gear(key, SERVICES[key]) : "";
      if ((accounts[key] || {}).state === "login") return adjust + ask(key, t.connect);
      return adjust + (web(links[key]) ? `<a class="mini" href="${esc(links[key])}" target="_blank" rel="noopener noreferrer">${esc(t.open)}</a>` : "");
    };
    const rows = Object.entries(gl.services || {}).map(([key, on]) => row(
      key.startsWith("nas_") ? `${t.storage} ${SHARES[key.slice(4)] || key.slice(4).toUpperCase()}` : SERVICES[key] || key,
      note(key), `data-do="service" data-service="${esc(key)}"`, on, beside(key)))
      .concat(accounts.zerotier ? `<div class="field">${named(SERVICES.zerotier, t.zerotierNeed)}${ask("zerotier", t.setUp)}</div>` : [])
      .concat((gl.tunnels || []).map((v) => row(v.name, t.vpn, `data-do="tunnel" data-id="${esc(v.id)}"`, v.enabled)));
    for (const node of Object.values(this.data.nodes)) {
      for (const [key, on] of Object.entries((node.online && node.services) || {})) {
        rows.push(row(SERVICES[key] || key, node.name, `data-do="node-service" data-node="${esc(node.id)}" data-name="${esc(node.name)}" data-service="${esc(key)}"`, on));
      }
    }
    if (gl.fan) {
      rows.push(`<div class="field"><label for="fan">${esc(t.fan)} <b id="fan-value">${esc(gl.fan.starts_at)} °C</b><small>${esc(t.fanNow.replace("{rpm}", gl.fan.rpm).replace("{temp}", gl.temperature ?? "—"))}</small></label>
        <input type="range" id="fan" min="${esc(gl.fan.minimum)}" max="${esc(gl.fan.maximum)}" value="${esc(gl.fan.starts_at)}"></div>`);
    }
    if (gl.storage) {
      if (!gl.storage.enabled) rows.push(`<button class="btn ghost" data-do="storage">${esc(t.storageOn)}</button>`);
      for (const disk of gl.storage.disks) {
        const name = disk.name || (disk.sd_card ? t.sdCard : t.usbDisk);
        rows.push(`<div class="field"><label>${esc(name)}<small>${esc(disk.sd_card ? t.sdCard : t.usbDisk)} · ${esc(
          t.diskFree.replace("{free}", size(disk.free)).replace("{total}", size(disk.total)))}</small></label>
          <button class="btn ghost" style="width:auto;margin:0;padding:0 16px" data-do="eject" data-id="${esc(disk.id)}" data-name="${esc(name)}">${esc(t.eject)}</button></div>`);
      }
    }
    if (gl.plugins) {
      rows.push(`<button class="btn ghost" data-do="plugins">${esc(t.plugins)} · ${esc(
        t.pluginCount.replace("{installed}", gl.plugins.installed).replace("{updates}", gl.plugins.updates))}</button>`);
    }
    if (gl.dns) rows.unshift(`<div class="field">${named(t.dns, t.dnsModes[gl.dns] || gl.dns)}${gear("dns", t.dns)}</div>`);
    if (web(links.panel)) rows.push(`<a class="btn ghost" href="${esc(links.panel)}" target="_blank" rel="noopener noreferrer">${esc(t.routerPanel)}</a>`);
    box.hidden = !rows.length && !update;
    this._tabHidden("services", box.hidden);
    box.innerHTML = update + rows.join("");
  }

  /** Ties a service to the person's own account: they sign in on its site, not here. */
  async _openAccount(service) {
    const t = this.t, net = this.net, name = SERVICES[service] || service;
    this._sheetMac = null;
    this._pending = null;
    if (service === "zerotier") {
      return this._sheet(`<div class="grip"></div><h3>${esc(name)}</h3><p>${esc(t.zerotierText)}</p>
        <input type="text" id="zerotier-id" placeholder="${esc(t.zerotierId)}" aria-label="${esc(t.zerotierId)}" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false">
        <a class="btn ghost" href="${ZEROTIER_PAGE}" target="_blank" rel="noopener noreferrer">${esc(t.zerotierSite)}</a>
        <div class="pair"><button class="btn ghost" data-do="close">${esc(t.cancel)}</button><button class="btn" data-do="zerotier-go">${esc(t.connect)}</button></div>`);
    }
    const asked = this._accountAsked = {};
    this._linking = service;
    const show = (html) => this._accountAsked === asked && this._sheet(`<div class="grip"></div><h3>${esc(name)}</h3>${html}
      <button class="btn ghost" data-do="close">${esc(t.close)}</button>`);
    show(`<p>${esc(t.accountWait)}</p>`);
    try {
      const reply = await this._hass.callWS({ entry_id: net && net.entry_id, ...this._gl("account", { service }) });
      if (!web(reply.result)) throw new Error("—");
      show(`<p>${esc(t.accountText.replace("{name}", service === "goodcloud" ? "GL.iNet" : name))}</p>
        <a class="btn" href="${esc(reply.result)}" target="_blank" rel="noopener noreferrer">${esc(t.accountOpen)}</a>`);
    } catch (error) {
      show(`<p>${esc(t.failed + (error.message || error))}</p>`);
    }
    return undefined;
  }

  /** What can be chosen for a service, read from the router when asked for. */
  async _openSettings(service) {
    const t = this.t, net = this.net, name = SERVICES[service] || t.dns;
    this._sheetMac = null;
    this._pending = null;
    const asked = this._accountAsked = {};
    const show = (text) => this._sheet(`<div class="grip"></div><h3>${esc(name)}</h3><p>${esc(text)}</p>
      <button class="btn ghost" data-do="close">${esc(t.close)}</button>`);
    show(t.adjustWait);
    try {
      const reply = await this._hass.callWS({ entry_id: net && net.entry_id, ...this._gl("settings", { service }) });
      if (this._accountAsked !== asked) return;
      this._form = { service, name, found: reply.result, values: { ...reply.result.values } };
      this._renderSettings();
    } catch (error) {
      if (this._accountAsked === asked) show(t.failed + (error.message || error));
    }
  }

  _renderSettings() {
    const t = this.t, { service, name, found, values } = this._form;
    const label = (text, note) => `<label>${esc(text)}${note ? `<small>${esc(note)}</small>` : ""}</label>`;
    const toggle = (key, text, note, off = false) => `<div class="field">${label(text, note)}
      <button class="toggle small ${values[key] ? "on" : ""}" data-do="option" data-key="${key}" aria-label="${esc(text)}" aria-pressed="${!!values[key]}" ${off ? "disabled" : ""}></button></div>`;
    const choice = (key, text, options, off = false) => `<div class="field">${label(text)}<select data-option="${key}" aria-label="${esc(text)}" ${off ? "disabled" : ""}>${
      options.map(([value, shown]) => `<option value="${esc(value)}" ${value === values[key] ? "selected" : ""}>${esc(shown)}</option>`).join("")}</select></div>`;
    const parts = [];
    if (service === "dns") {
      const off = Boolean(found.busy);
      const modes = Object.entries(t.dnsModesShort).filter(([mode]) => mode !== "secure" || found.providers.length || values.mode === "secure");
      if (!modes.some(([mode]) => mode === values.mode)) modes.push([values.mode, t.dnsModes[values.mode] || values.mode]);
      if (off) parts.push(`<p>${esc(t.dnsBusy.replace("{name}", SERVICES[found.busy] || found.busy))}</p>`);
      parts.push(choice("mode", t.dnsMode, modes, off));
      if (values.mode === "manual" && !off) {
        parts.push(`<div class="chips">${Object.entries(DNS_KNOWN).map(([who, servers]) =>
          `<button class="chip ${servers.join() === values.servers.filter(Boolean).join() ? "on" : ""}" data-do="dns-known" data-name="${who}">${who}</button>`).join("")}</div>`);
        for (let i = 0; i < Math.max(2, values.servers.length); i += 1) {
          const text = t.dnsAddress.replace("{n}", i + 1);
          parts.push(`<div class="field">${label(text)}<input type="text" data-server="${i}" value="${esc(values.servers[i] || "")}" placeholder="${i ? esc(t.dnsOptional) : "1.1.1.1"}" aria-label="${esc(text)}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`);
        }
      }
      if (values.mode === "secure" && !off) {
        const provider = found.providers.find((p) => p.id === values.provider);
        const listed = (list, value, shown) => (list.includes(value) ? list : [value, ...list]).map((v) => [v, shown(v)]);
        parts.push(choice("provider", t.dnsProvider, listed(found.providers.map((p) => p.id), values.provider, (id) => DNS_NAMES[id] || (id === "manual" ? t.dnsModes.manual : id))));
        if (provider) {
          parts.push(choice("proto", t.dnsProto, provider.protocols.map((p) => [p, DNS_PROTOCOLS[p] || p])));
          parts.push(choice("server", t.dnsServer, provider.servers.map((s) => [s.name, s.about ? `${s.name} · ${s.about}` : s.name])));
        }
      }
      parts.push(toggle("force_dns", t.dnsForce, t.dnsForceNote), toggle("rebind_protection", t.dnsRebind, t.dnsRebindNote));
      if (values.mode !== "auto" && !off) parts.push(`<p>${esc(t.dnsBack)}</p>`);
    } else if (service === "adguard") {
      const page = web(((this.data.glinet || {}).links || {}).adguard);
      parts.push(`<p>${esc(t.adguardNote)}</p>`);
      if (page) parts.push(`<a class="btn ghost" href="${esc(page)}" target="_blank" rel="noopener noreferrer">${esc(t.adguardOpen)}</a>`);
      parts.push(toggle("dns_enabled", t.adguardClients, t.adguardClientsNote), toggle("override_vpn", t.adguardVpn));
    } else if (service === "tailscale") {
      const nodes = found.nodes.map((n) => [n.ip, n.name ? `${n.name} · ${n.ip}` : n.ip]);
      if (values.exit_node_ip && !nodes.some(([ip]) => ip === values.exit_node_ip)) nodes.unshift([values.exit_node_ip, values.exit_node_ip]);
      parts.push(toggle("lan_enabled", t.netLan, [found.lan, t.tailscaleApprove].filter(Boolean).join(" · ")),
        toggle("wan_enabled", t.netWan, t.tailscaleApprove),
        toggle("masq", t.tailscaleMasq, t.tailscaleMasqNote),
        toggle("run_exit_node", t.tailscaleRun, t.tailscaleRunNote, Boolean(values.exit_node_ip)));
      if (nodes.length) parts.push(choice("exit_node_ip", t.tailscaleExit, [["", t.tailscaleNoExit], ...nodes]));
    } else {
      parts.push(`<div class="field">${label(t.zerotierId)}<input type="text" data-option="id" value="${esc(values.id)}" maxlength="16" aria-label="${esc(t.zerotierId)}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`,
        toggle("lan_enabled", t.netLan), toggle("wan_enabled", t.netWan));
    }
    this._sheet(`<div class="grip"></div><h3>${esc(name)}</h3>${parts.join("")}
      <div class="pair"><button class="btn ghost" data-do="close">${esc(t.cancel)}</button><button class="btn" data-do="settings-go">${esc(t.save)}</button></div>`);
  }

  /** Keep what was typed, before the sheet is drawn again or saved. */
  _readSettings() {
    const { values } = this._form, sheet = this.shadowRoot.getElementById("sheet");
    const servers = [...sheet.querySelectorAll("[data-server]")].map((input) => input.value.trim());
    if (servers.length) values.servers = servers;
    for (const input of sheet.querySelectorAll("input[data-option]")) values[input.dataset.option] = input.value.trim();
    return values;
  }

  _chooseSetting(key, value) {
    const values = this._readSettings();
    values[key] = value;
    if (key === "exit_node_ip" && value) values.run_exit_node = false;
    if (key === "provider" || (key === "mode" && value === "secure")) {
      const { providers, values: before } = this._form.found;
      const provider = providers.find((p) => p.id === values.provider) || (before.mode === "secure" ? null : providers[0]);
      if (provider) {
        values.provider = provider.id;
        if (!provider.protocols.includes(values.proto)) values.proto = provider.protocols.includes("dot") ? "dot" : provider.protocols[0];
        if (!provider.servers.some((s) => s.name === values.server)) values.server = provider.servers[0].name;
      }
    }
    this._renderSettings();
  }

  _saveSettings() {
    const t = this.t, { service, found } = this._form, values = this._readSettings(), before = found.values;
    if (service === "dns" && values.mode === "manual") {
      values.servers = values.servers.filter(Boolean);
      if (!found.busy && !values.servers.some((s) => /^(\d{1,3}\.){3}\d{1,3}(#\d+)?$/.test(s))) return this._toast(t.dnsBad, true);
    }
    if (service === "zerotier" && !/^[0-9a-f]{16}$/i.test(values.id)) return this._toast(t.badZerotier, true);
    const exit = service === "tailscale" && values.exit_node_ip ? found.nodes.find((n) => n.ip === values.exit_node_ip) || { ip: values.exit_node_ip } : null;
    if (exit && !values.masq && (!values.lan_enabled || exit.provider === "mullvad")) return this._toast(t.tailscaleNeedMasq, true);
    const message = this._gl("configure", { service, values });
    if (exit && exit.ip !== before.exit_node_ip) return this._ask(t.askExit.replace("{name}", exit.name || exit.ip), message, true);
    if (service === "tailscale" && values.run_exit_node && !before.run_exit_node) return this._ask(t.askRun, message);
    this._close();
    return this._act(message);
  }

  /** The router's packages: the outdated ones, or whatever the person searches for. */
  _openPlugins() {
    const t = this.t;
    this._sheetMac = null;
    this._pending = null;
    this._sheet(`<div class="grip"></div><h3>${esc(t.plugins)}</h3>
      <input type="search" id="plugin-search" placeholder="${esc(t.pluginSearch)}" aria-label="${esc(t.pluginSearch)}" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div id="plugin-list"></div>
      <div class="pair"><button class="btn ghost" data-do="close">${esc(t.close)}</button><button class="btn ghost" data-do="plugins-refresh">${esc(t.refreshList)}</button></div>`);
    const field = this.shadowRoot.getElementById("plugin-search");
    field.addEventListener("input", () => {
      clearTimeout(this._pluginTimer);
      this._pluginTimer = setTimeout(() => this._listPlugins(field.value.trim()), 500);
    });
    this._listPlugins("");
  }

  async _listPlugins(search) {
    const t = this.t, net = this.net;
    const asked = this._pluginAsked = {};
    const show = (html) => {
      const box = this.shadowRoot.getElementById("plugin-list");
      if (box && this._pluginAsked === asked) box.innerHTML = html;
    };
    show(`<p class="sub">${esc(t.working)}</p>`);
    try {
      const reply = await this._hass.callWS({ entry_id: net && net.entry_id, ...this._gl("plugins", { search, status: search ? 4 : 2 }) });
      show(reply.result.map((p) => `<div class="msg"><div class="head"><b>${esc(p.name)}</b></div>
        <p class="sub">${esc(p.version || "")}${p.new_version ? ` → ${esc(p.new_version)}` : ""}</p>
        <div class="pair">${p.installed && p.removable ? `<button class="btn ghost danger" data-do="plugin-remove" data-name="${esc(p.name)}">${esc(t.remove)}</button>` : ""}
        ${p.installed && !p.updatable ? "" : `<button class="btn" data-do="plugin-install" data-name="${esc(p.name)}" data-update="${p.updatable ? "1" : ""}">${esc(p.updatable ? t.updateOne : t.install)}</button>`}</div></div>`).join("")
        || `<p class="sub">${esc(search ? t.pluginNone : t.pluginUpToDate)}</p>`);
    } catch (error) {
      show(`<p class="sub">${esc(t.failed + (error.message || error))}</p>`);
    }
  }

  _showSms(message) {
    const t = this.t;
    this._sheetMac = null;
    this._pending = null;
    this._sheet(`<div class="grip"></div><h3>${esc(message.from)}</h3><div class="msg"><span class="sub">${esc(message.date || "")}</span><p>${esc(message.body)}</p></div>
      <div class="pair"><button class="btn ghost danger" data-do="sms-delete" data-id="${esc(message.id)}" data-name="${esc(message.from)}">${esc(t.remove)}</button>
      <button class="btn" data-do="close">${esc(t.close)}</button></div>`);
  }

  _askSms() {
    const t = this.t;
    this._sheetMac = null;
    this._pending = null;
    this._sheet(`<div class="grip"></div><h3>${esc(t.writeSms)}</h3>
      <input type="tel" id="sms-number" placeholder="${esc(t.smsTo)}" aria-label="${esc(t.smsTo)}" maxlength="24" autocomplete="off">
      <textarea id="sms-text" placeholder="${esc(t.smsText)}" aria-label="${esc(t.smsText)}" maxlength="900"></textarea><p class="sub">${esc(t.smsCost)}</p>
      <div class="pair"><button class="btn ghost" data-do="close">${esc(t.cancel)}</button><button class="btn" data-do="sms-go">${esc(t.send)}</button></div>`);
    this.shadowRoot.getElementById("sms-number").focus();
  }

  _askLimit(mac, name, down, up) {
    const t = this.t;
    this._sheetMac = null;
    this._pending = null;
    const field = (id, label, value) => `<div class="field"><label for="${id}">${esc(label)}</label>
      <input type="number" id="${id}" style="width:46%" min="0" max="10000" step="0.5" inputmode="decimal" value="${Number(value) || ""}"></div>`;
    this._sheet(`<div class="grip"></div><h3>${esc(t.limit)}</h3><div class="sub">${esc(name)}</div>
      ${field("limit-down", t.download, down)}${field("limit-up", t.upload, up)}<p class="sub">${esc(t.limitNote)}</p>
      <div class="pair"><button class="btn ghost" data-do="close">${esc(t.cancel)}</button>
      <button class="btn" data-do="limit-go" data-mac="${esc(mac)}">${esc(t.save)}</button></div>`);
  }

  /** Change the bands on screen only; nothing reaches the modem before "Apply". */
  _edit(change) {
    const { mode, locked, chosen } = this._bands;
    const supported = this.data.glinet.modem.bands.supported;
    const draft = { mode, locked, chosen: Object.fromEntries(GROUPS.map((g) => [g, [...(chosen[g] || [])]])) };
    // Nothing chosen yet, or no 5G band kept while on 4G only: start from all of them.
    const fill = (groups) => groups.forEach((g) => { if (!draft.chosen[g].length) draft.chosen[g] = [...(supported[g] || [])]; });
    if (!this._draft && GROUPS.every((g) => !draft.chosen[g].length)) fill(GROUPS);
    change(draft);
    if (mode === "LTE" && draft.mode !== "LTE") fill(["NR-NSA", "NR-SA"]);
    this._draft = draft;
    this._renderMobile();
  }

  _gl(action, args) { return { type: "openwrt_router/glinet", action, args }; }

  _renderHero() {
    const t = this.t, { network, totals, nodes, main } = this.data;
    const up = network.wan_up, node = nodes[main], modem = this.data.glinet && this.data.glinet.modem;
    const top = (entry, key) => entry && entry[key] > 0.05 ? `${esc(entry.name)} · ${rate(entry[key])}` : "—";
    const used = Object.values(this.data.clients).reduce(
      (sum, c) => ({ down: sum.down + (c.used_down || 0), up: sum.up + (c.used_up || 0) }), { down: 0, up: 0 });
    const kpi = (icon, label, value, note) =>
      `<div class="kpi"><span class="lab">${svg(icon, 16)}${esc(label)}</span><b>${value}</b><span class="sub">${note}</span></div>`;
    const fact = (label, value) => `<div><span>${esc(label)}</span><b>${value}</b></div>`;
    const known = (this.data.glinet && this.data.glinet.services) || Object.values(nodes).some((n) => n.services);
    const active = known ? this._activeServices() : [];
    this.shadowRoot.getElementById("hero").innerHTML = `
      <div class="kpis">
        ${kpi("web", t.eyeInternet, `<span class="pill ${up ? "ok" : "low"}"><i></i>${esc(up ? t.pillUp : t.pillDown)}</span>`,
          `<span class="mono" title="${esc(t.publicIp)}">${esc(network.public_ip || "—")}</span>`)}
        ${kpi("router", t.kpiRouter, esc(node.name), `${esc(t.up)} ${esc(duration(node.uptime, t))}`)}
        ${kpi("wifi", t.kpiWifi, `${totals.clients} <small>${esc(t.devices.toLowerCase())}</small>`,
          `2,4 GHz ${totals.wifi_2g} · 5 GHz ${totals.wifi_5g}${totals.wired ? ` · ${esc(t.wired)} ${totals.wired}` : ""}`)}
        ${modem
          ? kpi("signal", t.tabMobile, `${esc(modem.technology || "—")} ${steps(modem.strength)}`, esc(modem.operator || modem.name || "—"))
          : kpi("memory", t.cpu, `${node.cpu ?? "—"}%`, `${esc(t.ram)} ${node.ram ?? "—"}%`)}
      </div>
      <article class="card">
        <div class="chead">${svg("pulse", 20)}<h3 class="title">${esc(t.speed)}</h3>${this.net.ok === false ? "" : `<span class="pill ok live"><i></i>${esc(t.live)}</span>`}</div>
        <div class="speeds"><span class="d">${esc(t.download)}<b>${esc(rate(totals.down))}</b></span><span class="u">${esc(t.upload)}<b>${esc(rate(totals.up))}</b></span></div>
        ${this._chart()}
      </article>
      ${known ? `<article class="card">
        <div class="chead">${svg("apps", 20)}<h3 class="title">${esc(t.activeServices)}</h3><button class="mini" data-tab="services">${esc(t.manage)}</button></div>
        <div class="active">${active.map((name) => `<span class="pill ok"><i></i>${esc(name)}</span>`).join("") || `<span class="sub">${esc(t.noServices)}</span>`}</div>
      </article>` : ""}
      <article class="card facts">
        ${fact(t.topDown, top(totals.top_down, "down"))}${fact(t.topUp, top(totals.top_up, "up"))}
        ${fact(t.usageTotal, `↓ ${size(used.down)} · ↑ ${size(used.up)}`)}
        ${fact(t.total, size(network.download_mb))}${fact(t.totalUp, size(network.upload_mb))}
      </article>`;
  }

  /** The services that are on; with more than one node, which node runs them. */
  _activeServices() {
    const t = this.t, gl = this.data.glinet || {}, nodes = Object.values(this.data.nodes), found = [];
    for (const [key, on] of Object.entries(gl.services || {})) {
      if (on) found.push(key.startsWith("nas_") ? `${t.storage} ${SHARES[key.slice(4)] || key.slice(4).toUpperCase()}` : SERVICES[key] || key);
    }
    for (const tunnel of gl.tunnels || []) if (tunnel.enabled) found.push(`${t.vpn} ${tunnel.name}`);
    for (const node of nodes) {
      for (const [key, on] of Object.entries((node.online && node.services) || {})) {
        if (on) found.push(nodes.length > 1 ? `${SERVICES[key] || key} · ${node.name}` : SERVICES[key] || key);
      }
    }
    return found;
  }

  /** The last readings of the speed, newest on the right: download above the middle line, upload below it.
   *  Each half has a scale of its own, so a small download still shows next to a large upload. */
  _chart() {
    const points = this._history[this.net.entry_id] || [];
    const W = 320, H = 150, mid = H / 2, step = W / (CHART_SLOTS - 1);
    const half = (key, sign, colour) => {
      if (!points.length) return "";
      const values = points.map((p) => p[key]), high = Math.max(...values), low = Math.min(...values);
      const floor = Math.max(0, low - Math.max(high - low, high * 0.08, 0.001) * 0.6), span = high - floor || 1;
      const dots = values.map((v, i) => [+(W - (points.length - 1 - i) * step).toFixed(1), +(mid + sign * (4 + ((v - floor) / span) * (mid - 14))).toFixed(1)]);
      if (dots.length === 1) dots.unshift([+(dots[0][0] - step).toFixed(1), dots[0][1]]);
      const line = dots.map((p, i) => {
        if (!i) return `M${p[0]} ${p[1]}`;
        const q = dots[i - 1], m = +((q[0] + p[0]) / 2).toFixed(1);
        return `C${m} ${q[1]} ${m} ${p[1]} ${p[0]} ${p[1]}`;
      }).join("");
      return `<linearGradient id="fade-${key}" x1="0" y1="${sign < 0 ? 0 : 1}" x2="0" y2="${sign < 0 ? 1 : 0}"><stop offset="0" style="stop-color:${colour};stop-opacity:.42"/><stop offset="1" style="stop-color:${colour};stop-opacity:0"/></linearGradient>
        <path d="${line}L${W} ${mid}L${dots[0][0]} ${mid}Z" fill="url(#fade-${key})"/>
        <path d="${line}" fill="none" stroke="${colour}" stroke-width="2.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
    };
    const peak = (key) => (points.length ? `${this.t.peak} ${rate(Math.max(...points.map((p) => p[key])))}` : "");
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(this.t.speed)}">
      ${half("down", -1, "var(--accent)")}${half("up", 1, "var(--up)")}<line x1="0" x2="${W}" y1="${mid}" y2="${mid}" stroke="var(--line)" vector-effect="non-scaling-stroke"/></svg>
      <span class="peak">${esc(peak("down"))}</span><span class="peak low">${esc(peak("up"))}</span></div>`;
  }

  _renderNodes() {
    const t = this.t, { nodes } = this.data;
    this.shadowRoot.getElementById("nodes").innerHTML = Object.values(nodes).map((node) => {
      const total = Math.max(1, node.clients || 0);
      const pct = (n) => `${(100 * (n || 0)) / total}%`;
      const mesh = node.mesh;
      const link = node.is_main
        ? (mesh ? `<div class="linkrow">${bars(mesh.signal)}<span>Mesh ${mesh.signal} dBm</span><span class="sub">${mesh.peers} ${esc(mesh.peers === 1 ? t.peer : t.peers)}</span></div>` : "")
        : `<div class="linkrow">${mesh ? bars(mesh.signal) : svg("cable", 18)}
            <span>${esc(t.link)} ${mesh ? `${mesh.signal} dBm · ${esc(levelWord(t, mesh.signal))}` : esc(t.cable)}</span>
            <span class="sub">${mesh ? `↑ ${mesh.tx_rate} · ↓ ${mesh.rx_rate} Mb/s` : ""}</span></div>`;
      return `<article class="card node ${node.online ? "" : "off"}">
        <div class="top"><div class="avatar">${svg("router", 24)}</div>
          <div><h3>${esc(node.name)}</h3><div class="sub">${esc(node.online ? (node.is_main ? t.main : t.satellite) : t.unreachable)} · ${esc(node.host)}</div></div>
          <div class="count"><b>${node.clients ?? 0}</b><span class="sub">${esc(t.devices.toLowerCase())}</span></div></div>
        <div class="split"><i class="a" style="width:${pct(node.clients_2g)}"></i><i class="b" style="width:${pct(node.clients_5g)}"></i><i class="c" style="width:${pct(node.clients_wired)}"></i></div>
        <div class="legend"><span><i style="background:var(--mid)"></i>2,4 GHz ${node.clients_2g || 0}</span><span><i style="background:var(--accent)"></i>5 GHz ${node.clients_5g || 0}</span>${node.clients_wired ? `<span><i style="background:var(--soft)"></i>${esc(t.wired)} ${node.clients_wired}</span>` : ""}</div>
        ${link}
        <div class="chips">
          <span class="chip static">${esc(t.cpu)} ${node.cpu ?? "—"}%</span>
          <span class="chip static">${esc(t.ram)} ${node.ram ?? "—"}%</span>
          <span class="chip static">${esc(duration(node.uptime, t))}</span>
          ${node.leds == null ? "" : `<button class="chip ${node.leds ? "on" : ""}" data-do="leds" data-node="${esc(node.id)}" data-value="${node.leds ? "" : "1"}">${svg("light", 16)}${esc(t.lights)}</button>`}
          ${node.online ? `<button class="chip" data-do="rename" data-node="${esc(node.id)}" data-name="${esc(node.name)}">${svg("edit", 16)}${esc(t.rename)}</button>` : ""}
          <button class="chip danger" data-do="reboot" data-node="${esc(node.id)}" data-name="${esc(node.name)}">${svg("power", 16)}${esc(t.restart)}</button>
        </div></article>`;
    }).join("");
  }

  _carriesLink(band) {
    return Object.values(this.data.nodes).some((node) => node.radios[band] && node.radios[band].mesh_ifname);
  }

  _renderWifi() {
    const t = this.t, { nodes, main } = this.data;
    const select = (band, setting, radio, node, hint) => {
      const options = radio.options[setting] || {};
      const current = String(setting === "channel" ? radio.channel_setting : radio[setting]);
      const label = { channel: t.channel, width: t.width, mode: t.standard, tx_power: t.power }[setting];
      const local = setting === "tx_power" ? { max: t.powerMax, medium: t.powerMedium, low: t.powerLow, Max: t.powerMax, High: t.powerHigh, Medium: t.powerMedium, Low: t.powerLow }
        : setting === "channel" || setting === "width" ? { auto: t.auto } : {};
      return `<div class="field"><label>${esc(label)}${hint ? `<small>${esc(hint)}</small>` : ""}</label>
        <select data-band="${band}" data-setting="${setting}" data-node="${esc(node || "")}" data-ssid="${esc(radio.ssid)}" data-label="${esc(label.toLowerCase())}">
        ${Object.entries(options).map(([value, text]) => `<option value="${esc(value)}" ${value === current ? "selected" : ""}>${esc(local[value] || text)}</option>`).join("")}
        </select></div>`;
    };
    const flag = (band, setting, radio, label) => `<div class="field"><label>${esc(label)}</label>
        <button class="toggle small ${radio[setting] ? "on" : ""}" data-do="radio" data-band="${band}" data-setting="${setting}" data-value="${radio[setting] ? "" : "1"}" data-ssid="${esc(radio.ssid)}" data-label="${esc(label.toLowerCase())}" aria-pressed="${!!radio[setting]}"></button></div>`;

    this.shadowRoot.getElementById("wifi").innerHTML = Object.entries(nodes[main].radios).map(([band, radio]) => {
      const shared = this._carriesLink(band) || Object.keys(nodes).length === 1;
      const channels = shared
        ? select(band, "channel", radio, "", t.allNodes)
        : Object.values(nodes).filter((n) => n.radios[band] && n.online)
            .map((n) => select(band, "channel", n.radios[band], n.id, n.name)).join("");
      const live = Object.values(nodes).filter((n) => n.radios[band] && n.online)
        .map((n) => `${n.name} ${n.radios[band].channel ?? "—"}`).join(" · ");
      const key = `wifi-${band}`;
      return `<article class="card band">
        <div class="top"><div class="avatar">${band === "2g" ? "2.4" : band === "5g" ? "5" : "6"}</div>
          <div><h3>${esc(radio.ssid || "—")}</h3><div class="sub">${esc(t.channel)}: ${esc(live)} · ${esc(radio.width === "auto" ? t.auto : `${radio.width} MHz`)}</div></div>
          <button class="toggle ${radio.enabled ? "on" : ""}" data-do="radio" data-band="${band}" data-setting="enabled" data-value="${radio.enabled ? "" : "1"}" data-ssid="${esc(radio.ssid)}" aria-pressed="${!!radio.enabled}"></button></div>
        <details data-keep="${key}" ${this._openDetails.has(key) ? "open" : ""}><summary>${esc(t.settings)} <span class="sub">(${esc(t.allNodes)})</span>${svg("chevron", 20)}</summary>
          ${channels}${select(band, "width", radio, "")}${select(band, "mode", radio, "")}${select(band, "tx_power", radio, "")}
          ${flag(band, "hidden", radio, t.hidden)}${radio.isolate == null ? "" : flag(band, "isolate", radio, t.isolate)}
        </details>${radio.guest ? `<div class="field"><label>${esc(t.guest)}<small>${esc(radio.guest.ssid)}</small></label>
          <button class="toggle small ${radio.guest.enabled ? "on" : ""}" data-do="guest" data-band="${band}" data-value="${radio.guest.enabled ? "" : "1"}" aria-pressed="${!!radio.guest.enabled}"></button></div>` : ""}</article>`;
    }).join("");
  }

  _renderFilters() {
    const t = this.t, { nodes, totals } = this.data;
    const chips = [["all", `${t.all} ${totals.clients}`]]
      .concat(Object.values(nodes).map((node) => [`node:${node.id}`, `${node.name} ${node.clients ?? 0}`]))
      .concat([["band:2g", `2,4 GHz ${totals.wifi_2g}`], ["band:5g", `5 GHz ${totals.wifi_5g}`]])
      .concat(totals.wired ? [["band:wired", `${t.wired} ${totals.wired}`]] : []);
    const fresh = Object.values(this.data.clients).filter((c) => c.is_new).length;
    if (fresh) chips.splice(1, 0, ["new", `${t.news} ${fresh}`]);
    else if (this._filter === "new") this._filter = "all";
    const sorts = [["signal", t.sortSignal], ["traffic", t.sortTraffic], ["usage", t.sortUsage], ["name", t.sortName]];
    this.shadowRoot.getElementById("filters").innerHTML =
      chips.map(([id, label]) => `<button class="chip ${this._filter === id ? "on" : ""}" data-filter="${esc(id)}">${esc(label)}</button>`).join("") +
      `<span class="chip static">${esc(t.sortBy)}:</span>` +
      sorts.map(([id, label]) => `<button class="chip ${this._sort === id ? "on" : ""}" data-sort="${id}">${esc(label)}</button>`).join("");
  }

  _renderClients() {
    const t = this.t;
    let list = Object.values(this.data.clients);
    const total = list.length;
    const fresh = list.filter((c) => c.is_new).length, banner = this.shadowRoot.getElementById("fresh");
    banner.hidden = !fresh || this._filter === "new";
    banner.innerHTML = banner.hidden ? "" : `<span class="avatar warn">${svg("shield", 22)}</span>
      <span class="who"><b>${esc(fresh === 1 ? t.freshOne : t.freshMany.replace("{n}", fresh))}</b><span>${esc(t.freshNote)}</span></span>
      <button class="mini solid" data-filter="new">${esc(t.show)}</button>`;
    const [kind, value] = this._filter.split(/:(.*)/s);
    if (kind === "node") list = list.filter((c) => c.node_id === value);
    if (kind === "band") list = list.filter((c) => c.band === value);
    if (kind === "new") list = list.filter((c) => c.is_new);
    if (this._query) {
      list = list.filter((c) => `${c.name} ${c.ip || ""} ${c.mac}`.toLowerCase().includes(this._query));
    }
    const by = {
      signal: (a, b) => (a.signal ?? 1) - (b.signal ?? 1),
      traffic: (a, b) => b.down + b.up - (a.down + a.up),
      usage: (a, b) => (b.used_down || 0) + (b.used_up || 0) - ((a.used_down || 0) + (a.used_up || 0)),
      name: (a, b) => a.name.localeCompare(b.name),
    }[this._sort];
    list.sort(by);
    this.shadowRoot.getElementById("clientsTitle").textContent = `${t.clients} · ${
      list.length === total ? total : `${list.length} / ${total}`}`;
    this.shadowRoot.getElementById("clients").innerHTML = list.length ? list.map((c) => `
      <button class="row ${c.blocked ? "blocked" : ""}" data-client="${esc(c.mac)}">
        <span class="avatar sm">${c.band === "wired" ? svg("cable", 18) : bars(c.signal)}</span>
        <span class="who"><b>${esc(c.name)}${c.is_new ? ` <em class="tag">${esc(t.isNew)}</em>` : ""}</b><span>${esc(c.node)} · ${esc(c.band === "wired" ? t.wired : c.connection)}${c.signal == null ? "" : ` · ${c.signal} dBm`}${c.ip ? ` · ${esc(c.ip)}` : ""}${
          !c.static_ip ? "" : c.static_ip === c.ip ? ` · ${esc(t.fixed)}` : ` · ${esc(t.fixed)} ${esc(c.static_ip)}`
        }</span></span>
        <span class="flow">${this._sort === "usage" && c.used_down != null
          ? `<b>↓ ${esc(size(c.used_down))}</b>↑ ${esc(size(c.used_up))}`
          : `<b>↓ ${esc(rate(c.down))}</b>↑ ${esc(rate(c.up))}`}</span>
      </button>`).join("") : `<div class="empty">${esc(t.none)}</div>`;
  }

  _renderClientSheet() {
    const t = this.t;
    const c = Object.values(this.data.clients).find((client) => client.mac === this._sheetMac);
    if (!c) return this._close();
    this._sheet(`<div class="grip"></div>
      <div class="shead"><div>
        <h3>${esc(c.name)}${c.is_new ? ` <em class="tag">${esc(t.isNew)}</em>` : ""}</h3>
        <div class="sub">${esc(t.connectedTo)} ${esc(c.node)} · ${esc(c.band === "wired" ? t.wired : c.connection)}</div>
      </div><button class="sheetx" data-do="close" aria-label="${esc(t.close)}" title="${esc(t.close)}">${svg("close", 20)}</button></div>
      <dl class="kv">
        ${c.signal == null ? "" : `<dt>${esc(t.signal)}</dt><dd>${bars(c.signal)} ${c.signal} dBm · ${esc(levelWord(t, c.signal))}</dd>`}
        <dt>${esc(t.address)}</dt><dd>${esc(c.ip || "—")}</dd><dt>MAC</dt><dd>${esc(c.mac)}</dd>
        ${c.connected == null ? "" : `<dt>${esc(t.connectedTo)} ${esc(c.node)} ${esc(t.since)}</dt><dd>${esc(duration(c.connected, t))}</dd>`}
        <dt>${esc(t.download)}</dt><dd>${esc(rate(c.down))}</dd><dt>${esc(t.upload)}</dt><dd>${esc(rate(c.up))}</dd>
        ${c.used_down == null ? "" : `<dt>${esc(t.usage)}<br><small>${esc(t.usageNote)}</small></dt><dd>↓ ${esc(size(c.used_down))} · ↑ ${esc(size(c.used_up))}</dd>`}
      </dl>
      <div class="field"><label>${esc(t.internet)}${c.blocked ? `<small>${esc(t.blocked)}</small>` : ""}</label>
        <button class="toggle ${c.blocked ? "" : "on"}" data-do="block" data-mac="${esc(c.mac)}" data-value="${c.blocked ? "" : "1"}" aria-pressed="${!c.blocked}"></button></div>
      <button class="btn ghost" data-do="fix" data-mac="${esc(c.mac)}" data-name="${esc(c.name)}" data-label="${esc(c.named ? c.name : "")}"
        data-ip="${esc(c.static_ip || c.ip || "")}" data-fixed="${c.static_ip ? "1" : ""}">${esc(t.fixedIp)}${c.static_ip ? ` · ${esc(c.static_ip)}` : ""}</button>
      ${c.band === "wired" ? "" : Object.values(this.data.nodes).filter((n) => n.online && n.id !== c.node_id).map((n) =>
        `<button class="btn ghost" data-do="move" data-mac="${esc(c.mac)}" data-name="${esc(c.name)}" data-node="${esc(n.id)}" data-nodename="${esc(n.name)}">${esc(t.moveTo.replace("{node}", n.name))}</button>`).join("")}
      ${c.limit_down == null ? "" : `<button class="btn ghost" data-do="limit" data-mac="${esc(c.mac)}" data-name="${esc(c.name)}" data-down="${esc(c.limit_down)}" data-up="${esc(c.limit_up)}">${esc(t.limit)} · ${c.limit_down || c.limit_up ? `↓ ${esc(c.limit_down || "∞")} ↑ ${esc(c.limit_up || "∞")} Mb/s` : esc(t.noLimit)}</button>`}
      ${c.band === "wired" || !c.ifname ? "" : `<button class="btn ghost" data-do="kick" data-mac="${esc(c.mac)}" data-name="${esc(c.name)}">${esc(t.kick)}</button>`}`);
  }

  _sheet(html) {
    this.shadowRoot.getElementById("sheet").innerHTML = html;
    this.shadowRoot.getElementById("veil").classList.add("open");
  }

  _close() {
    this._accountAsked = null;
    this._linking = null;
    this._sheetMac = null;
    this._pending = null;
    this.shadowRoot.getElementById("veil").classList.remove("open");
  }

  _ask(question, message, danger = false) {
    const t = this.t;
    this._sheetMac = null;
    this._pending = message;
    this._sheet(`<div class="grip"></div><h3>${esc(t.confirm)}</h3><p>${esc(question)}</p>
      <div class="pair"><button class="btn ghost" data-do="close">${esc(t.cancel)}</button>
      <button class="btn ${danger ? "danger" : ""}" data-do="go">${esc(t.confirm)}</button></div>`);
  }

  _askName(node, name) {
    const t = this.t;
    this._sheetMac = null;
    this._pending = null;
    this._sheet(`<div class="grip"></div><h3>${esc(t.renameTitle)}</h3>
      <input type="text" id="node-name" value="${esc(name)}" maxlength="63" autocomplete="off" autocapitalize="words" spellcheck="false">
      <p class="sub">${esc(t.renameNote)}</p>
      <div class="pair"><button class="btn ghost" data-do="close">${esc(t.cancel)}</button>
      <button class="btn" data-do="rename-go" data-node="${esc(node)}">${esc(t.save)}</button></div>`);
    const field = this.shadowRoot.getElementById("node-name");
    field.addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.shadowRoot.querySelector('[data-do="rename-go"]').click();
    });
    field.focus();
    field.select();
  }

  /** The address this client should always be handed, or none. */
  _askIp(mac, name, label, address, fixed) {
    const t = this.t;
    this._sheetMac = null;
    this._pending = null;
    this._sheet(`<div class="grip"></div><h3>${esc(t.fixedIp)}</h3><div class="sub">${esc(name)}</div>
      <input type="text" id="fixed-ip" value="${esc(address)}" maxlength="15" inputmode="decimal" autocomplete="off" spellcheck="false">
      <p class="sub">${esc(t.fixedNote)}</p>
      <div class="pair"><button class="btn ghost" data-do="close">${esc(t.cancel)}</button>
      <button class="btn" data-do="fix-go" data-mac="${esc(mac)}" data-label="${esc(label)}">${esc(t.save)}</button></div>
      ${fixed ? `<button class="btn ghost danger" data-do="fix-off" data-mac="${esc(mac)}">${esc(t.fixedRemove)}</button>` : ""}`);
    const field = this.shadowRoot.getElementById("fixed-ip");
    field.addEventListener("keydown", (event) => {
      if (event.key === "Enter") this.shadowRoot.querySelector('[data-do="fix-go"]').click();
    });
    field.focus();
    field.select();
  }

  _click(event) {
    const target = event.target.closest("[data-do],[data-filter],[data-sort],[data-client],[data-net],[data-tab]");
    if (!target) return;
    const t = this.t, d = target.dataset;
    if (d.tab) {
      this._tab = d.tab;
      try { localStorage.setItem("openwrtTab", d.tab); } catch (error) { /* not kept */ }
      this._showTab(d.tab);
      return window.scrollTo(0, 0);
    }
    if (d.filter) { this._filter = d.filter; this._renderFilters(); return this._renderClients(); }
    if (d.sort) { this._sort = d.sort; this._renderFilters(); return this._renderClients(); }
    if (d.net) {
      this._link = null;
      this._chosen = d.net;
      try { localStorage.setItem("openwrtNetwork", d.net); } catch (error) { /* not kept */ }
      this._filter = "all";
      this._draft = null;
      return this._render();
    }
    if (d.client) { this._sheetMac = d.client; return this._renderClientSheet(); }
    const on = d.value === "1";
    switch (d.do) {
      case "close": return this._close();
      case "go": { const message = this._pending; this._close(); return message && this._act(message); }
      case "rename": return this._askName(d.node, d.name);
      case "rename-go": {
        const field = this.shadowRoot.getElementById("node-name");
        const value = field ? field.value.trim() : "";
        if (!value) return field && field.focus();
        this._close();
        return this._act({ action: "rename", node: d.node, value });
      }
      case "storage": return this._act(this._gl("storage", {}));
      case "eject": return this._ask(t.askEject.replace("{name}", d.name), this._gl("eject", { id: d.id }), true);
      case "plugins": return this._openPlugins();
      case "plugins-refresh": this._close(); return this._act(this._gl("refresh_plugins", {}));
      case "plugin-install": return this._ask((d.update ? t.askUpdate : t.askInstall).replace("{name}", d.name), this._gl("install_plugin", { name: d.name }));
      case "plugin-remove": return this._ask(t.askRemove.replace("{name}", d.name), this._gl("remove_plugin", { name: d.name }), true);
      case "cellular": return on ? this._act(this._gl("cellular", { enabled: true }))
        : this._ask(t.askCellularOff, this._gl("cellular", { enabled: false }), true);
      case "failover": return this._act(this._gl("failover", { enabled: on }));
      case "sim": return this._ask(t.askSim.replace("{name}", d.name), this._gl("sim", { slot: Number(d.slot) }));
      case "restart-modem": return this._ask(t.askModem, this._gl("restart_modem", {}), true);
      case "band-mode": return this._edit((draft) => { draft.mode = d.mode; });
      case "band-lock": return this._edit((draft) => { draft.locked = !draft.locked; });
      case "band": return this._edit((draft) => {
        const band = Number(d.band), list = draft.chosen[d.group];
        draft.chosen[d.group] = list.includes(band) ? list.filter((b) => b !== band) : [...list, band].sort((a, b) => a - b);
      });
      case "band-all": return this._edit((draft) => { draft.chosen[d.group] = [...this.data.glinet.modem.bands.supported[d.group]]; });
      case "band-none": return this._edit((draft) => { draft.chosen[d.group] = []; });
      case "band-discard": this._draft = null; return this._renderMobile();
      case "band-apply": {
        const { mode, locked, chosen } = this._draft;
        const bands = locked ? (mode === "LTE" ? { LTE: chosen.LTE } : chosen) : null;
        return this._ask(t.askBands, this._gl("bands", { mode, locked, bands }));
      }
      case "sms-write": return this._askSms();
      case "sms-go": {
        const to = this.shadowRoot.getElementById("sms-number"), text = this.shadowRoot.getElementById("sms-text");
        if (!/^\+?[\d\s().-]{2,}$/.test(to.value.trim())) return to.focus();
        if (!text.value.trim()) return text.focus();
        const message = this._gl("send_sms", { number: to.value.trim(), text: text.value });
        this._close();
        return this._act(message);
      }
      case "sms-delete": return this._ask(t.askDeleteSms.replace("{name}", d.name), this._gl("delete_sms", { id: d.id }), true);
      case "sms-clear": return this._ask(t.askClearSms, this._gl("delete_sms", {}), true);
      case "service": return this._act(this._gl("service", { service: d.service, enabled: on }));
      case "node-service": {
        const message = { action: "service", node: d.node, service: d.service, value: on };
        return on ? this._act(message)
          : this._ask(t.askServiceOff.replace("{name}", SERVICES[d.service] || d.service).replace("{node}", d.name), message, true);
      }
      case "account": return this._openAccount(d.service);
      case "adjust": return this._openSettings(d.service);
      case "option": return this._chooseSetting(d.key, !this._form.values[d.key]);
      case "dns-known": this._form.values.servers = [...DNS_KNOWN[d.name]]; return this._renderSettings();
      case "settings-go": return this._saveSettings();
      case "zerotier-go": {
        const id = this.shadowRoot.getElementById("zerotier-id").value.trim();
        if (!/^[0-9a-f]{16}$/i.test(id)) return this._toast(t.badZerotier, true);
        this._close();
        return this._act(this._gl("zerotier", { id }));
      }
      case "tunnel": {
        const tunnel = this.data.glinet.tunnels.find((v) => String(v.id) === d.id);
        return tunnel && this._act(this._gl("tunnel", { id: tunnel.id, enabled: on }));
      }
      case "guest": return this._act(this._gl("guest", { band: d.band, enabled: on }));
      case "limit": return this._askLimit(d.mac, d.name, d.down, d.up);
      case "limit-go": {
        const read = (id) => Math.max(0, Number(this.shadowRoot.getElementById(id).value) || 0);
        const args = { mac: d.mac, down: read("limit-down"), up: read("limit-up") };
        this._close();
        return this._act(this._gl("limit", args));
      }
      case "leds": return this._act({ action: "leds", node: d.node, value: on });
      case "reboot": return this._ask(t.askReboot.replace("{name}", d.name), { action: "reboot", node: d.node }, true);
      case "block": return this._act({ action: "block", mac: d.mac, value: on });
      case "fix": return this._askIp(d.mac, d.name, d.label, d.ip, d.fixed === "1");
      case "fix-go": {
        const field = this.shadowRoot.getElementById("fixed-ip");
        const value = field ? field.value.trim() : "";
        const parts = value.split(".");
        const valid = parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) < 256);
        if (!valid) { this._toast(t.badIp, true); return field && field.focus(); }
        this._close();
        return this._act({ action: "static_ip", mac: d.mac, value, label: d.label || null });
      }
      case "fix-off": this._close(); return this._act({ action: "static_ip", mac: d.mac, value: "" });
      case "move": return this._ask(t.askMove.replace("{name}", d.name).replace(/\{node\}/g, d.nodename), { action: "move", mac: d.mac, node: d.node });
      case "kick": return this._ask(t.askKick.replace("{name}", d.name), { action: "kick", mac: d.mac });
      case "radio": {
        const message = { action: "radio", node: null, band: d.band, setting: d.setting, value: on };
        if (d.setting === "enabled" && !on) return this._ask(t.askWifiOff.replace("{name}", d.ssid), message, true);
        return this._ask(t.askWifiChange.replace("{what}", d.label || t.settings.toLowerCase()).replace("{name}", d.ssid), message);
      }
      default: return undefined;
    }
  }

  _change(event) {
    if (event.target.id === "fan") {
      const temperature = Number(event.target.value);
      event.target.blur();
      this._act(this._gl("fan", { temperature }));
      return;
    }
    const option = event.target.closest("select[data-option]");
    if (option) { this._chooseSetting(option.dataset.option, option.value); return; }
    const select = event.target.closest("select[data-setting]");
    if (!select) return;
    const d = select.dataset;
    const message = { action: "radio", node: d.node || null, band: d.band, setting: d.setting, value: select.value };
    select.blur();
    this._ask(this.t.askWifiChange.replace("{what}", d.label).replace("{name}", d.ssid), message);
  }

  /** The round arrow: read the routers again now, and say so. */
  async _refresh() {
    if (this._busy) return;
    const net = this.net;
    const button = this.shadowRoot.getElementById("refresh");
    this._busy = true;
    button.classList.add("spin");
    let failure = null;
    try {
      await this._hass.callWS({ type: "openwrt_router/action", entry_id: net && net.entry_id, action: "refresh" });
    } catch (error) {
      failure = error;
    }
    this._busy = false;
    await this._load(true);
    button.classList.remove("spin");
    if (failure) this._toast(this.t.failed + (failure.message || failure), true);
    else this._toast(this.t.refreshed);
  }

  async _act(message, announce = true) {
    if (this._busy) return;
    const net = this.net;
    this._busy = true;
    const refresh = this.shadowRoot.getElementById("refresh");
    refresh.classList.add("spin");
    if (announce) this._toast(this.t.working);
    try {
      await this._hass.callWS({ type: "openwrt_router/action", entry_id: net && net.entry_id, ...message });
      if (message.action === "bands") this._draft = null;
      if (announce) this._toast(this.t.done);
    } catch (error) {
      this._toast(this.t.failed + (error.message || error), true);
    } finally {
      this._busy = false;
      refresh.classList.remove("spin");
      this._load(true);
    }
  }

  _toast(text, bad = false) {
    const toast = this.shadowRoot.getElementById("toast");
    toast.textContent = text;
    toast.className = `toast show ${bad ? "bad" : ""}`;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.remove("show"), bad ? 6000 : 2200);
  }
}

if (!customElements.get("openwrt-router-panel")) {
  customElements.define("openwrt-router-panel", OpenWrtRouterPanel);
}
