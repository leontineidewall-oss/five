// five · the server. Time zones from Open-Meteo, SOL and $FIVE from Jupiter, the hour ledger from Upstash. Nothing here is filled in by hand.
const fs = require("fs"), path = require("path");
const JUP = "https://lite-api.jup.ag", SOL = "So11111111111111111111111111111111111111112";
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function http(url, o, ms){ const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms || 9000);
  try { const r = await fetch(url, Object.assign({ signal: ctl.signal, headers: { accept: "application/json", "content-type": "application/json" } }, o || {}));
    const j = await r.json().catch(() => null); if (!r.ok) { const e = new Error((j && (j.reason || j.error || j.message)) || "http " + r.status); e.status = r.status; throw e; } return j; } finally { clearTimeout(to); } }
const memo = new Map();
async function cached(k, ms, fn){ const m = memo.get(k); if (m && Date.now() - m.t < ms) return m.v; if (m && m.p) return m.p; const p = fn(); memo.set(k, Object.assign(m || {}, { p }));
  try { const v = await p; memo.set(k, { t: Date.now(), v }); return v; } catch (e) { if (m && m.v !== undefined) { memo.set(k, m); delete m.p; return m.v; } memo.delete(k); throw e; } }
const n = v => v == null || v === "" || isNaN(+v) ? null : +v;

// the Earth: a 720 x 360 grid of half-degree cells. 0 = sea, otherwise a country (Natural Earth 1:50m, Antarctica left out)
const EARTH = fs.readFileSync(path.join(__dirname, "..", "assets", "data", "earth.bin")), NAMES = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets", "data", "names.json"), "utf8"));
function cell(lat, lon){ const r = Math.min(359, Math.max(0, Math.floor((90 - lat) / .5))), c = Math.min(719, Math.max(0, Math.floor((lon + 180) / .5))); return EARTH[r * 720 + c]; }
const country = (lat, lon) => { for (const [a, b] of [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5], [.5, .5], [-.5, -.5], [.5, -.5], [-.5, .5]]) { const v = cell(lat + a, lon + b); if (v) return NAMES[v - 1]; } return null; };

// the spot rule, the same one the page runs: SHA-256 the address, read a point, keep hashing until it lands on land
const crypto = require("crypto");
function spot(addr){ let h = crypto.createHash("sha256").update(String(addr), "utf8").digest();
  for (let round = 0; round < 64; round++) { const u = h.readUInt32BE(0) / 4294967296, v = h.readUInt32BE(4) / 4294967296;
    const lat = Math.asin(2 * u - 1) * 180 / Math.PI, lon = v * 360 - 180, c = cell(lat, lon);
    if (c) return { lat: +lat.toFixed(4), lon: +lon.toFixed(4), round, country: NAMES[c - 1], hash: h.toString("hex") };
    h = crypto.createHash("sha256").update(h).digest(); }
  return null; }

// the spot's real time zone: Open-Meteo resolves any point to its IANA zone (timezone=auto). Cached: a spot never moves
const OM = () => process.env.OPEN_METEO_KEY ? { base: "https://customer-api.open-meteo.com/v1/forecast", key: "&apikey=" + encodeURIComponent(process.env.OPEN_METEO_KEY) } : { base: "https://api.open-meteo.com/v1/forecast", key: "" };
async function zone(lat, lon){ lat = n(lat); lon = n(lon); if (lat == null || lon == null || lat < -90 || lat > 90 || lon < -180 || lon > 180) throw Object.assign(new Error("enter a latitude and longitude"), { status: 400 });
  lat = +lat.toFixed(4); lon = +lon.toFixed(4);
  return cached("tz:" + lat + "," + lon, 864e5, async () => { const { base, key } = OM(); const j = await http(base + "?latitude=" + lat + "&longitude=" + lon + "&current=temperature_2m,is_day&timezone=auto" + key, null, 9000);
    if (!j || !j.timezone) throw new Error("can't read the time zone there right now");
    return { lat, lon, tz: j.timezone, abbr: j.timezone_abbreviation || null, offset: n(j.utc_offset_seconds), temp: j.current ? n(j.current.temperature_2m) : null, day: j.current ? j.current.is_day === 1 : null }; }); }
// SOL and $FIVE from Jupiter
async function sol(){ return cached("sol", 3e4, async () => { const l = await http(JUP + "/tokens/v2/search?query=" + SOL); const t = Array.isArray(l) ? l.find(x => x && x.id === SOL) : null;
  if (!t) throw new Error("can't read SOL right now"); return { price: n(t.usdPrice), ch24h: t.stats24h ? n(t.stats24h.priceChange) : null }; }); }
async function coin(){ const m = process.env.FIVE_MINT; if (!m) return { live: false };
  return cached("coin", 2e4, async () => { const l = await http(JUP + "/tokens/v2/search?query=" + m); const t = Array.isArray(l) ? l.find(x => x && x.id === m) : null;
    return { live: true, mint: m, price: t ? n(t.usdPrice) : null, mcap: t ? n(t.mcap) : null, holders: t ? n(t.holderCount) : null, vol24h: t && t.stats24h ? (+(t.stats24h.buyVolume || 0) + +(t.stats24h.sellVolume || 0)) || null : null }; }); }
// the hours: written by the keeper into Upstash; empty until the first :00 UTC after launch
const UP = () => process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN;
async function up(cmd){ const r = await http(process.env.UPSTASH_REDIS_REST_URL, { method: "POST", headers: { authorization: "Bearer " + process.env.UPSTASH_REDIS_REST_TOKEN, "content-type": "application/json" }, body: JSON.stringify(cmd) }); return r && r.result; }
async function hours(){ if (!UP()) return { live: false, hours: [], sum: null };
  return cached("hours", 15e3, async () => { const [rows, sum] = await Promise.all([up(["LRANGE", "five:hours", 0, 47]), up(["GET", "five:sum"])]);
    return { live: true, hours: (rows || []).map(r => { try { return JSON.parse(r); } catch (e) { return null; } }).filter(Boolean), sum: sum ? JSON.parse(sum) : null }; }); }
module.exports = { zone, sol, coin, hours, spot, cell, country, memo };
