// one endpoint: /api/five?a=spot&w= | zone&lat=&lon= | sol | coin | hours | config
const L = require("./_lib");
function send(res, code, body, age){ res.statusCode = code; res.setHeader("content-type", "application/json; charset=utf-8"); res.setHeader("access-control-allow-origin", "*");
  res.setHeader("cache-control", age ? "public, max-age=0, must-revalidate" : "no-store"); if (age) res.setHeader("vercel-cdn-cache-control", "max-age=" + age + ", stale-while-revalidate=" + age * 2); res.end(JSON.stringify(body)); }
const q = (req, k) => (new URL(req.url, "http://x").searchParams.get(k) || "").trim();
const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const A = {
  async spot(req){ const w = q(req, "w"); if (!B58.test(w)) throw Object.assign(new Error("paste a Solana address"), { status: 400 }); const s = L.spot(w); if (!s) throw Object.assign(new Error("no land in 64 rounds"), { status: 404 });
    let z = null; try { z = await L.zone(s.lat, s.lon); } catch (e) {} return [200, Object.assign({ wallet: w }, s, { tz: z && z.tz, offset: z && z.offset }), 86400]; },
  async zone(req){ return [200, await L.zone(q(req, "lat"), q(req, "lon")), 86400]; },
  async sol(){ return [200, await L.sol(), 30]; },
  async coin(){ return [200, await L.coin(), 15]; },
  async hours(){ return [200, await L.hours(), 10]; },
  async config(){ return [200, { launch: !!process.env.FIVE_MINT, mint: process.env.FIVE_MINT || null, keeper: process.env.FIVE_KEEPER || null, zones: process.env.OPEN_METEO_KEY ? "open-meteo commercial" : "open-meteo free" }, 60]; },
};
module.exports = async (req, res) => { const a = A[q(req, "a")]; if (!a) return send(res, 400, { error: "unknown action" });
  try { const [code, b, age] = await a(req); send(res, code, b, code === 200 ? age : 0); } catch (e) { send(res, e.status === 400 || e.status === 404 ? e.status : 502, { error: (e && e.message) || "unavailable right now" }); } };
