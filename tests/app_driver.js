// Runs the app's own scripts outside a phone, for test_app.py:
// node app_driver.js <router address> <login proof> <commands as JSON>
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");

globalThis.window = globalThis;
const kept = new Map();
const storage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, v) };
Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
for (const name of ["glinet.js", "direct.js"]) {
  const file = path.join(__dirname, "../android/app/src/main/assets", name);
  vm.runInThisContext(fs.readFileSync(file, "utf8"), { filename: name });
}

const dead = new Set();
const http = async (url, body) => {
  if ([...dead].some((base) => url.startsWith(base + "/"))) return { status: 0, json: null };
  try {
    const reply = await fetch(url, { method: "POST", body: JSON.stringify(body), redirect: "manual" });
    const text = await reply.text();
    let json = null;
    try { json = JSON.parse(text); } catch (e) { /* a page */ }
    return { status: reply.status, json };
  } catch (error) { return { status: 0, json: null }; }
};

/** Several routers at once: node app_driver.js --many <[{host, proof, password}]> <commands>.
 *  The page is read once before the commands and twice after them; {unplug: host}
 *  among the commands silences a router from there on. */
async function many(routers, commands) {
  const house = new DirectRouters(routers.map(({ host, proof, password }) => (
    { host, router: new DirectRouter(host, "root", password || "prova", http, null, () => proof) })), 1500);
  const said = { connected: "", views: [], outcomes: [] };
  const look = async () => {
    const began = Date.now();
    try { said.views.push({ networks: (await house.handle({ type: "openwrt_router/snapshot" })).networks, ms: Date.now() - began }); }
    catch (error) { said.views.push({ error: error instanceof DirectRouterAuthError ? "auth" : error.message }); }
  };
  try { said.connected = (await house.connect()).base; } catch (error) { said.connected = "refused: " + error.message; }
  await look();
  for (const command of commands) {
    if (command.unplug) { dead.add(command.unplug); continue; }
    try { await house.handle(command); said.outcomes.push("ok"); } catch (error) { said.outcomes.push("refused: " + error.message); }
  }
  for (const one of house.list) one.router.readAt = 0;
  await look();
  for (const one of house.list) one.router.readAt = 0;
  await look();
  return said;
}

(async () => {
  if (process.argv[2] === "--many") {
    process.stdout.write(JSON.stringify(await many(JSON.parse(process.argv[3]), JSON.parse(process.argv[4]))));
    process.exit(0);
  }
  const [base, proof, commands] = process.argv.slice(2);
  const router = new DirectRouter(base, "root", "prova", http, null, () => proof);
  const accepted = await router.authenticate();
  const reply = await router.handle({ type: "openwrt_router/snapshot" });
  const outcomes = [], addresses = [];
  for (const command of JSON.parse(commands)) {
    try {
      const { result } = await router.handle(command);
      outcomes.push("ok");
      if (["account", "settings"].includes(command.action)) addresses.push(result);
    } catch (error) { outcomes.push("refused: " + error.message); }
  }
  process.stdout.write(JSON.stringify({ accepted, glinet: Boolean(router.glinet), data: reply.networks[0].data, outcomes, addresses }));
  process.exit(0);
})().catch((error) => { process.stderr.write(String(error.stack)); process.exit(1); });
