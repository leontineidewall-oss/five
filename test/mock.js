// a fake Open-Meteo, Jupiter and Upstash so five runs offline. Time zones come back as Etc/GMT zones by longitude, so tests are repeatable.
module.exports = function(){ const M = { calls: [], down: {}, ledger: null };
  const ok = j => ({ ok: true, status: 200, json: async () => j });
  global.fetch = async (url, o) => { url = String(url); M.calls.push(url);
    if (/open-meteo\.com/.test(url)) { if (M.down.om) return { ok: false, status: 429, json: async () => ({ error: true, reason: "Daily API request limit exceeded" }) };
      const u = new URL(url), lat = +u.searchParams.get("latitude"), lon = +u.searchParams.get("longitude"), z = Math.round(lon / 15);
      const tz = z === 0 ? "Etc/GMT" : "Etc/GMT" + (z > 0 ? "-" : "+") + Math.abs(z);
      return ok({ latitude: lat, longitude: lon, timezone: tz, timezone_abbreviation: (z >= 0 ? "+" : "-") + String(Math.abs(z)).padStart(2, "0"), utc_offset_seconds: z * 3600, current: { time: new Date().toISOString().slice(0, 16), temperature_2m: 21.4, is_day: 1 } }); }
    if (/lite-api\.jup\.ag/.test(url)) { if (M.down.jup) return { ok: false, status: 503, json: async () => ({}) };
      return ok(/So11111111111111111111111111111111111111112/.test(url) ? [{ id: "So11111111111111111111111111111111111111112", symbol: "SOL", usdPrice: 59.86, stats24h: { priceChange: -3.78 } }] : []); }
    if (/upstash/.test(url)) { const c = JSON.parse(o.body); if (!M.ledger) return ok({ result: null }); if (c[0] === "LRANGE") return ok({ result: M.ledger.hours.map(h => JSON.stringify(h)) }); if (c[0] === "GET") return ok({ result: JSON.stringify(M.ledger.sum) }); return ok({ result: null }); }
    return { ok: false, status: 404, json: async () => ({}) }; };
  return M; };
