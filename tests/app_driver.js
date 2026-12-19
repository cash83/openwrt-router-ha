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

const http = async (url, body) => {
  try {
    const reply = await fetch(url, { method: "POST", body: JSON.stringify(body), redirect: "manual" });
    const text = await reply.text();
    let json = null;
    try { json = JSON.parse(text); } catch (e) { /* a page */ }
    return { status: reply.status, json };
  } catch (error) { return { status: 0, json: null }; }
};

(async () => {
  const [base, proof, commands] = process.argv.slice(2);
  const router = new DirectRouter(base, "root", "prova", http, null, () => proof);
  const accepted = await router.authenticate();
  const reply = await router.handle({ type: "openwrt_router/snapshot" });
  const outcomes = [];
  for (const command of JSON.parse(commands)) {
    try { await router.handle(command); outcomes.push("ok"); } catch (error) { outcomes.push("refused: " + error.message); }
  }
  process.stdout.write(JSON.stringify({ accepted, glinet: Boolean(router.glinet), data: reply.networks[0].data, outcomes }));
  process.exit(0);
})().catch((error) => { process.stderr.write(String(error.stack)); process.exit(1); });
