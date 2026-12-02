// Bygger ljudet: en mp3 per ord och per fras, plus ljud/lines.js och ljud/rosten.js.
//   SHIPHOLM_API_KEY=… node tools/genljud.mjs
// Rösten är Shipholms omni (speak på Shipholms MCP); nyckeln läses ur miljön och hamnar aldrig i
// repot. Appen krediterar rösten i index.html. Fallgården i appen är webbläsarens talsyntes,
// så en saknad fil gör appen tystare – inte trasig.
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HÄR = dirname(fileURLToPath(import.meta.url));
const ROT = join(HÄR, "..");
const LJUD = join(ROT, "public", "ljud");
mkdirSync(LJUD, { recursive: true });

const src = readFileSync(join(ROT, "public", "app.js"), "utf8");
const start = src.indexOf("/* ==== KÄRNA");
const slut = src.indexOf("/* ==== SLUT PÅ KÄRNAN");
const ren = src.slice(src.indexOf("\n", start), slut);
const G = new Function(ren + " return { ORDBANK, taltOrd };")();

const texter = [];
for (const längd of Object.keys(G.ORDBANK)) {
  for (const w of G.ORDBANK[längd]) texter.push(G.taltOrd(w.o));
}
texter.push("Rätt!", "Fel – prova igen.", "Nivå 1 klar.", "Nivå 2 klar.", "Alla nivåer klara.");

const unika = [...new Set(texter)];
const id = (t) => createHash("sha1").update(t, "utf8").digest("hex").slice(0, 10);

const MCP = "https://api.shipholm.com/mcp";
const FART = 0.95; // lite långsammare, som förr "-4%"

async function mcp(body, sid) {
  const key = process.env.SHIPHOLM_API_KEY;
  if (!key) throw new Error("SHIPHOLM_API_KEY saknas (en API-nyckel till Shipholm)");
  const h = { "Content-Type": "application/json", Accept: "application/json, text/event-stream",
    Authorization: "Bearer " + key };
  if (sid) h["Mcp-Session-Id"] = sid;
  const r = await fetch(MCP, { method: "POST", headers: h, body: JSON.stringify(body) });
  let t = await r.text();
  if (!t.trimStart().startsWith("{")) t = t.split("\n").filter((l) => l.startsWith("data:")).pop().slice(5);
  return [JSON.parse(t), r.headers.get("mcp-session-id") || sid];
}

// rader: [[id, text], …] -> { id: url } för raderna omni läste (aldrig nst som reserv).
async function talaOmni(rader) {
  const [, sid] = await mcp({ jsonrpc: "2.0", id: 1, method: "initialize", params: {
    protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "ordejakt-genljud", version: "1" } } });
  const [r] = await mcp({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "speak",
    arguments: { voice: "omni", speed: FART, lines: rader.map(([id, text]) => ({ id, text })) } } }, sid);
  const res = r.result || {};
  const ut = res.structuredContent || JSON.parse((res.content || [{}])[0].text || "{}");
  const svar = {};
  for (const f of ut.files || []) if ((f.read_by || "omni") === "omni") svar[f.id] = f.url;
  return svar;
}

const finns = (t) => existsSync(join(LJUD, id(t) + ".mp3")) && statSync(join(LJUD, id(t) + ".mp3")).size > 400;
// 20 rader per anrop, ett anrop i taget: omni körs på ett enda grafikkort.
let kvar = unika.filter((t) => !finns(t));
for (let försök = 0; försök < 6 && kvar.length; försök++) {
  if (försök) await new Promise((ok) => setTimeout(ok, 60000));
  for (let i = 0; i < kvar.length; i += 20) {
    const urls = await talaOmni(kvar.slice(i, i + 20).map((t) => [id(t), t]));
    for (const [fid, url] of Object.entries(urls)) {
      const r = await fetch(url);
      if (r.ok) writeFileSync(join(LJUD, fid + ".mp3"), Buffer.from(await r.arrayBuffer()));
    }
    console.log(`${Math.min(i + 20, kvar.length)}/${kvar.length}`);
  }
  kvar = kvar.filter((t) => !finns(t));
}

const lines = {};
let klara = 0;
for (const t of unika) if (finns(t)) { lines[t] = id(t); klara++; }
writeFileSync(join(LJUD, "lines.js"),
  "/* Genererad av tools/genljud.mjs – text till färdig mp3-fil. */\n" +
  "window.__ROST = " + JSON.stringify(lines, null, 1) + ";\n");
copyFileSync(join(HÄR, "rosten.js"), join(LJUD, "rosten.js"));
console.log(`${klara} av ${unika.length} ljudfiler klara`);