// five · status: every live source, checked from here
import { $, api, clock, navSolid, term, fmt, spot, earth, topOf, citiesAt, local } from "./core.js?v=3";
clock(); navSolid(); term.init();
const checks = [
  ["Clocks", "IANA time zones in this browser", async () => { const top = topOf(), l = citiesAt(top); return l.length ? "17:xx now in " + l.slice(0, 4).map(c => c.name).join(", ") + (l.length > 4 ? " +" + (l.length - 4) : "") : "no city on the list at 17:xx"; }],
  ["Time zone", "Open-Meteo · timezone=auto", async () => { const z = await api("zone", { lat: 6.52, lon: 3.38 }); return "Lagos → " + z.tz + " · " + local(z.tz).txt; }],
  ["SOL", "Jupiter", async () => { const s = await api("sol"); return fmt.usd(s.price); }],
  ["$FIVE", "the coin", async () => { const c = await api("coin"); return c.live ? (c.price != null ? fmt.usd(c.price, 8) : "set, not indexed yet") : "not launched yet"; }],
  ["Ledger", "the keeper's record", async () => { const l = await api("hours"); return l.live ? l.hours.length + " hours" : "waiting for the first :00 UTC after launch"; }],
  ["Spot rule", "the page and the server agree", async () => { const w = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", [a, b] = await Promise.all([spot(w), api("spot", { w })]); if (a.lat !== b.lat || a.lon !== b.lon) throw new Error("mismatch"); return a.country + " · " + a.lat + ", " + a.lon + (b.tz ? " · " + b.tz : ""); }],
  ["Land grid", "earth.bin", async () => { const E = await earth(); let n = 0; for (const v of E.g) if (v) n++; return n.toLocaleString("en-US") + " land cells · " + E.names.length + " countries"; }],
  ["3D", "WebGL in this browser", async () => { const c = document.createElement("canvas"); if (!(c.getContext("webgl2") || c.getContext("webgl"))) throw new Error("no WebGL"); return "ready"; }]];
(async () => { const box = $("#st"); let bad = 0;
  box.innerHTML = checks.map(([n, w], i) => `<div id="c${i}"><span class="chk"><i></i></span><span><b>${n}</b> · ${w}</span><span>checking…</span><span></span></div>`).join("");
  await Promise.all(checks.map(async ([n, w, fn], i) => { const t = performance.now(), row = $("#c" + i);
    try { const r = await fn(); row.children[0].className = "chk y"; row.children[2].textContent = r; } catch (e) { bad++; row.children[0].className = "chk n"; row.children[2].textContent = e.message || "not answering"; }
    row.children[3].textContent = Math.round(performance.now() - t) + " ms"; }));
  $("#sum").textContent = bad ? bad + " not answering right now. The page shows — wherever it can't read." : "Everything answering."; })();
