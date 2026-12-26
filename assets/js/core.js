// five · shared: live data, the spot rule, real clocks in real time zones, formatting, the terminal
export const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
export const CFG = window.FIVE_CONFIG || {};
export const SUPPLY = 1e9, MIN_BAG = 1e5, MIN_SOL = .0005, FIVE = 17;
const cache = {};
export async function api(a, p){ const k = new URLSearchParams(Object.assign({ a }, p || {})).toString();
  if (cache[k] && Date.now() - cache[k].t < 8000) return cache[k].v;
  const r = await fetch("/api/five?" + k, { headers: { accept: "application/json" } }); const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error((j && j.error) || "unavailable right now"); cache[k] = { t: Date.now(), v: j }; return j; }
export const D = "—";
export const fmt = {
  usd: (v, d) => v == null || !isFinite(v) ? D : "$" + (+v).toLocaleString("en-US", { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }),
  short: v => { if (v == null || !isFinite(v)) return D; const a = Math.abs(v); return "$" + (a >= 1e9 ? (v / 1e9).toFixed(2) + "B" : a >= 1e6 ? (v / 1e6).toFixed(2) + "M" : a >= 1e3 ? (v / 1e3).toFixed(a >= 1e4 ? 0 : 1) + "K" : v.toFixed(2)); },
  num: (v, d) => v == null || !isFinite(v) ? D : (+v).toLocaleString("en-US", { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }),
  pct: v => v == null || !isFinite(v) ? D : (v > 0 ? "+" : "") + v.toFixed(2) + "%",
  deg: (v, p, m) => v == null ? D : Math.abs(v).toFixed(2) + "° " + (v >= 0 ? p : m),
  ago: t => { if (!t) return D; const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? Math.round(s) + "s ago" : s < 3600 ? Math.round(s / 60) + "m ago" : (s / 3600).toFixed(1) + "h ago"; },
  hm: t => t ? new Date(t).toISOString().slice(11, 16) : D,
  short4: a => a ? a.slice(0, 4) + "…" + a.slice(-4) : D };
export const cls = (el, v) => { if (!el) return; el.classList.remove("up", "dn"); if (v > 0) el.classList.add("up"); else if (v < 0) el.classList.add("dn"); };
export const set = (id, v) => { const e = typeof id === "string" ? document.getElementById(id) : id; if (e) e.textContent = v; return e; };
// real clocks: every city keeps its own IANA time zone, daylight saving and all
export const CITIES = [["Honolulu","US","Pacific/Honolulu",21.31,-157.86],["Anchorage","US","America/Anchorage",61.22,-149.9],["Los Angeles","US","America/Los_Angeles",34.05,-118.24],["Vancouver","Canada","America/Vancouver",49.28,-123.12],
  ["Denver","US","America/Denver",39.74,-104.99],["Mexico City","Mexico","America/Mexico_City",19.43,-99.13],["Chicago","US","America/Chicago",41.88,-87.63],["New York","US","America/New_York",40.71,-74.01],["Toronto","Canada","America/Toronto",43.65,-79.38],
  ["Miami","US","America/New_York",25.76,-80.19],["Havana","Cuba","America/Havana",23.11,-82.37],["Bogotá","Colombia","America/Bogota",4.71,-74.07],["Lima","Peru","America/Lima",-12.05,-77.04],["Caracas","Venezuela","America/Caracas",10.48,-66.9],
  ["Santiago","Chile","America/Santiago",-33.45,-70.67],["Buenos Aires","Argentina","America/Argentina/Buenos_Aires",-34.6,-58.38],["São Paulo","Brazil","America/Sao_Paulo",-23.55,-46.63],["Rio de Janeiro","Brazil","America/Sao_Paulo",-22.91,-43.17],
  ["Nuuk","Greenland","America/Nuuk",64.18,-51.72],["Praia","Cabo Verde","Atlantic/Cape_Verde",14.93,-23.51],["Reykjavík","Iceland","Atlantic/Reykjavik",64.15,-21.94],["Dakar","Senegal","Africa/Dakar",14.72,-17.47],["Lisbon","Portugal","Europe/Lisbon",38.72,-9.14],["Casablanca","Morocco","Africa/Casablanca",33.57,-7.59],
  ["Dublin","Ireland","Europe/Dublin",53.35,-6.26],["London","UK","Europe/London",51.51,-.13],["Accra","Ghana","Africa/Accra",5.6,-.19],["Madrid","Spain","Europe/Madrid",40.42,-3.7],["Paris","France","Europe/Paris",48.86,2.35],["Lagos","Nigeria","Africa/Lagos",6.52,3.38],
  ["Amsterdam","Netherlands","Europe/Amsterdam",52.37,4.9],["Berlin","Germany","Europe/Berlin",52.52,13.4],["Rome","Italy","Europe/Rome",41.9,12.5],["Stockholm","Sweden","Europe/Stockholm",59.33,18.07],["Kinshasa","DR Congo","Africa/Kinshasa",-4.33,15.31],
  ["Athens","Greece","Europe/Athens",37.98,23.73],["Cairo","Egypt","Africa/Cairo",30.04,31.24],["Johannesburg","South Africa","Africa/Johannesburg",-26.2,28.05],["Kyiv","Ukraine","Europe/Kyiv",50.45,30.52],["Istanbul","Türkiye","Europe/Istanbul",41.01,28.98],
  ["Moscow","Russia","Europe/Moscow",55.76,37.62],["Nairobi","Kenya","Africa/Nairobi",-1.29,36.82],["Riyadh","Saudi Arabia","Asia/Riyadh",24.71,46.68],["Tehran","Iran","Asia/Tehran",35.69,51.39],["Dubai","UAE","Asia/Dubai",25.2,55.27],
  ["Kabul","Afghanistan","Asia/Kabul",34.56,69.21],["Karachi","Pakistan","Asia/Karachi",24.86,67.0],["Tashkent","Uzbekistan","Asia/Tashkent",41.3,69.24],["Mumbai","India","Asia/Kolkata",19.08,72.88],["Delhi","India","Asia/Kolkata",28.61,77.21],
  ["Kathmandu","Nepal","Asia/Kathmandu",27.72,85.32],["Dhaka","Bangladesh","Asia/Dhaka",23.81,90.41],["Yangon","Myanmar","Asia/Yangon",16.84,96.17],["Bangkok","Thailand","Asia/Bangkok",13.76,100.5],["Jakarta","Indonesia","Asia/Jakarta",-6.21,106.85],
  ["Hanoi","Vietnam","Asia/Ho_Chi_Minh",21.03,105.85],["Singapore","Singapore","Asia/Singapore",1.35,103.82],["Hong Kong","China","Asia/Hong_Kong",22.32,114.17],["Shanghai","China","Asia/Shanghai",31.23,121.47],["Manila","Philippines","Asia/Manila",14.6,120.98],
  ["Perth","Australia","Australia/Perth",-31.95,115.86],["Seoul","South Korea","Asia/Seoul",37.57,126.98],["Tokyo","Japan","Asia/Tokyo",35.68,139.69],["Adelaide","Australia","Australia/Adelaide",-34.93,138.6],["Darwin","Australia","Australia/Darwin",-12.46,130.84],
  ["Brisbane","Australia","Australia/Brisbane",-27.47,153.03],["Sydney","Australia","Australia/Sydney",-33.87,151.21],["Nouméa","New Caledonia","Pacific/Noumea",-22.28,166.46],["Auckland","New Zealand","Pacific/Auckland",-36.85,174.76],
  ["Fiji","Fiji","Pacific/Fiji",-18.14,178.44],["Apia","Samoa","Pacific/Apia",-13.83,-171.76],["Kiritimati","Kiribati","Pacific/Kiritimati",1.87,-157.43]].map(([name, country, tz, lat, lon]) => ({ name, country, tz, lat, lon }));
const FMT = {}; const fz = tz => FMT[tz] || (FMT[tz] = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", weekday: "short", timeZoneName: "shortOffset" }));
// local clock in a zone at time t: { h, m, s, day, off, txt }
export function local(tz, t){ const p = {}; for (const x of fz(tz).formatToParts(new Date(t == null ? Date.now() : t))) p[x.type] = x.value;
  return { h: +p.hour % 24, m: +p.minute, s: +p.second, day: p.weekday, off: (p.timeZoneName || "GMT").replace("GMT", "UTC").replace(/^UTC$/, "UTC+0"), txt: p.hour + ":" + p.minute }; }
export const topOf = (t, k) => { const d = new Date(t == null ? Date.now() : t); d.setUTCMinutes(0, 0, 0); return d.getTime() + (k || 0) * 36e5; };
// the rule: a clock is in its five o'clock hour at a :00 UTC when it reads 17:xx
export const fiveAt = (tz, top) => local(tz, top).h === FIVE;
export const citiesAt = top => CITIES.filter(c => fiveAt(c.tz, top));
// the next :00 UTC (from now, this hour included) when a zone reads 17:xx
export function myHour(tz, from){ const t0 = topOf(from); for (let k = 0; k < 26; k++) { const t = t0 + k * 36e5; if (t + 36e5 > (from || Date.now()) && fiveAt(tz, t)) return t; } return null; }
// the sun: the point on Earth where it stands overhead
export function sun(t){ const d = new Date(t == null ? Date.now() : t), J = d / 864e5 + 2440587.5, n = J - 2451545, L = (280.46 + .9856474 * n) % 360, g = ((357.528 + .9856003 * n) % 360) * Math.PI / 180;
  const lam = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * Math.PI / 180, eps = (23.439 - 4e-7 * n) * Math.PI / 180, dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), gmst = (280.46061837 + 360.98564736629 * n) % 360, lon = ((ra * 180 / Math.PI - gmst + 540) % 360) - 180;
  return { lat: dec * 180 / Math.PI, lon }; }
// the longitude where the sun's clock reads 17:00 right now
export const fiveLon = t => { const s = sun(t); return ((s.lon + 75 + 540) % 360) - 180; };
// the Earth: 720 x 360 half-degree cells, 0 = sea, otherwise a country
let EARTH = null; export async function earth(){ if (EARTH) return EARTH; const [b, n] = await Promise.all([fetch("/assets/data/earth.bin").then(r => r.arrayBuffer()), fetch("/assets/data/names.json").then(r => r.json())]);
  EARTH = { g: new Uint8Array(b), names: n, cell(lat, lon){ const r = Math.min(359, Math.max(0, Math.floor((90 - lat) / .5))), c = Math.min(719, Math.max(0, Math.floor((lon + 180) / .5))); return this.g[r * 720 + c]; } }; return EARTH; }
export async function sha256(x){ const b = await crypto.subtle.digest("SHA-256", typeof x === "string" ? new TextEncoder().encode(x) : x); return new Uint8Array(b); }
export const hex = b => [...b].map(x => x.toString(16).padStart(2, "0")).join("");
const u32 = (h, i) => ((h[i] << 24) >>> 0) + (h[i + 1] << 16) + (h[i + 2] << 8) + h[i + 3];
// the spot rule: SHA-256 the address; bytes 0-3 give latitude (even over the sphere), bytes 4-7 give longitude; sea? hash the hash and try again
export async function spot(addr){ const E = await earth(); let h = await sha256(String(addr)); const tries = [];
  for (let round = 0; round < 64; round++) { const u = u32(h, 0) / 4294967296, v = u32(h, 4) / 4294967296, lat = Math.asin(2 * u - 1) * 180 / Math.PI, lon = v * 360 - 180, c = E.cell(lat, lon);
    tries.push({ hash: hex(h), lat, lon, land: !!c });
    if (c) return { lat: +lat.toFixed(4), lon: +lon.toFixed(4), round, country: E.names[c - 1], hash: hex(h), first: tries[0].hash, tries };
    h = await sha256(h); }
  return null; }
export const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export function randomWallet(){ const A = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"; let s = ""; const r = crypto.getRandomValues(new Uint8Array(44)); for (let i = 0; i < 44; i++) s += A[r[i] % 58]; return s; }
export async function connect(){ const p = (window.phantom && window.phantom.solana) || window.solflare || window.backpack || window.solana;
  if (!p || !p.connect) throw new Error("no Solana wallet found in this browser"); const r = await p.connect(); const k = (r && r.publicKey) || p.publicKey; return k.toString(); }
// the split, exactly as the keeper runs it: bag over all bags in the hour
export const weight = bag => bag >= MIN_BAG ? bag : 0;

export function clock(){ const u = $("#utc"); const tick = () => { if (u) u.textContent = new Date().toISOString().slice(11, 19); }; tick(); setInterval(tick, 1000); }
export const toTop = () => { const d = new Date(), n = new Date(d); n.setUTCMinutes(60, 0, 0); return n - d; };
export function navSolid(){ const n = $("#nav"); if (!n) return; const f = () => n.classList.toggle("solid", scrollY > 30); f(); addEventListener("scroll", f, { passive: true }); }
let tt; export function toast(m){ const t = $("#toast"); if (!t) return; t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2600); }
export function reveal(){ const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" }); $$(".rv").forEach(e => io.observe(e)); }
// numbers that count up when they change
export function tick(el, v, f){ if (!el) return; if (v == null || !isFinite(v)) { el.textContent = D; el._v = null; return; } const a = el._v == null ? 0 : el._v, t0 = performance.now(), d = 900; el._v = v;
  const st = now => { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = f(a + (v - a) * e); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }

// the terminal: / opens it anywhere
export const term = { cmds: {}, hist: [], hi: 0,
  add(name, help, fn){ this.cmds[name] = { help, fn }; },
  print(s){ const o = $("#tout"); if (!o) return; o.insertAdjacentHTML("beforeend", s + "\n"); o.scrollTop = o.scrollHeight; },
  esc: s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])),
  open(){ const t = $("#term"); if (!t) return; t.classList.add("on"); setTimeout(() => $("#tin").focus(), 30); },
  close(){ const t = $("#term"); if (!t) return; t.classList.remove("on"); $("#tin").blur(); },
  async run(line, quiet){ line = String(line || "").trim(); if (!line) return; if (!quiet) this.print("<b>›</b> <i>" + this.esc(line) + "</i>"); this.hist.push(line); this.hi = this.hist.length;
    const [c, ...a] = line.split(/\s+/), k = this.cmds[c.toLowerCase()]; if (!k) return this.print("not a command. type help");
    try { const r = await k.fn(a); if (r) this.print(r); } catch (e) { this.print("error: " + this.esc(e.message || e)); } },
  init(){ const f = $("#tf"), i = $("#tin"); if (!f) return;
    this.add("help", "list commands", () => Object.entries(this.cmds).map(([n, c]) => "  <i>" + n.padEnd(10) + "</i>" + c.help).join("\n"));
    this.add("clear", "clear the screen", () => { $("#tout").innerHTML = ""; });
    this.add("goto", "goto <section>", a => { const s = document.getElementById(a[0] || ""); if (!s) return "sections: " + $$("main section[id]").map(s => s.id).join(", "); s.scrollIntoView({ behavior: "smooth" }); this.close(); });
    this.add("time", "UTC time and the next payout", () => new Date().toISOString().slice(11, 19) + " UTC · next payout in " + Math.ceil(toTop() / 6e4) + " min");
    f.addEventListener("submit", e => { e.preventDefault(); const v = i.value; i.value = ""; this.run(v); });
    i.addEventListener("keydown", e => { if (e.key === "ArrowUp") { this.hi = Math.max(0, this.hi - 1); i.value = this.hist[this.hi] || ""; e.preventDefault(); } if (e.key === "ArrowDown") { this.hi = Math.min(this.hist.length, this.hi + 1); i.value = this.hist[this.hi] || ""; }
      if (e.key === "Tab") { e.preventDefault(); const m = Object.keys(this.cmds).filter(n => n.startsWith(i.value)); if (m.length === 1) i.value = m[0] + " "; else if (m.length) this.print(m.join("  ")); } if (e.key === "Escape") this.close(); });
    addEventListener("keydown", e => { if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); this.open(); } if (e.key === "Escape") this.close(); });
    const b = $("#tbtn"); if (b) b.addEventListener("click", () => this.open());
    this.print("<b>five</b> console. type <i>help</i>. press esc to close."); } };
