// five · the home page: the world, the intro, real clocks, your hour, the day, one hour, the split, the pot, the ledger
import { Watch } from "./watch.js?v=4";
import { Score } from "./sound.js?v=3";
import { $, $$, api, fmt, set, clock, navSolid, toast, reveal, term, tick, earth, spot, randomWallet, connect, toTop, B58, CFG, MIN_BAG, MIN_SOL, D, CITIES, local, topOf, citiesAt, fiveAt, myHour, sun, fiveLon } from "./core.js?v=3";

const Q = new URLSearchParams(location.search), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const low = Q.has("lowfx") || (navigator.hardwareConcurrency || 8) < 4 || innerWidth <= 700;
const W = new Watch($("#world"), { low, keep: true }); window.__watch = W; let mx = 0, my = 0;
addEventListener("pointermove", e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
const S = new Score(); const live = { you: null, hours: null, coin: null, sol: null, top: null, at: [], next: [] };
clock(); navSolid(); term.init(); reveal(); let sel = null;

const sb = $("#snd"); sb.classList.toggle("off", !S.on);
sb.addEventListener("click", () => { const on = S.toggle(); sb.classList.toggle("off", !on); if (on) { S.wake(); S.bed(); } toast(on ? "sound on" : "sound off"); });
let introOn = false; const wake = () => { if (S.wake() && !introOn) S.bed(); removeEventListener("pointerdown", wake); removeEventListener("keydown", wake); };
addEventListener("pointerdown", wake); addEventListener("keydown", wake);

// the zone where it's 17:xx right now, as an IANA Etc zone, so the watch always has a clock to read
const fiveZone = () => { const off = ((17 - new Date().getUTCHours() + 36) % 24) - 12; return off === 0 ? "Etc/GMT" : "Etc/GMT" + (off > 0 ? "-" : "+") + Math.abs(off); };
let raf = 0; const loop = now => { const y = live.you && live.you.tz && cur === "spot", l = local(y ? live.you.tz : live.at[0] ? live.at[0].tz : fiveZone()); l.ms = Date.now() % 1000; W.frame(now, l, mx, my); raf = requestAnimationFrame(loop); };
document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(loop); });

// ---- intro: ticking in the dark, the watch sweeps from 12:00 to the real 17:xx, five bells
function playIntro(){ const box = $("#intro"), lines = $$("#intro .ln"), dur = 6400; introOn = true; box.hidden = false; document.body.classList.add("intro"); W.sweep(3000);
  const cues = [[.02, "ticks"], [.47, "five"]], fired = new Set(); let t0 = null, done = false;
  const finish = () => { if (done) return; done = true; introOn = false; document.body.classList.remove("intro"); document.documentElement.classList.remove("i"); $("#intro .bk").style.opacity = 0; lines.forEach(l => l.classList.remove("on"));
    setTimeout(() => { box.hidden = true; }, 1400); try { sessionStorage.setItem("five:intro", "1"); } catch (e) {} if (S.ctx) S.bed(); };
  $("#skip").onclick = () => { W.spin = null; finish(); }; $("#tap").onclick = e => { e.stopPropagation(); S.on = true; try { localStorage.setItem("five:snd", "on"); } catch (x) {} sb.classList.remove("off"); S.wake(); $("#tap").remove(); };
  if (S.ctx) $("#tap").remove();
  const step = now => { if (done) return; if (t0 == null) t0 = now; const t = Math.min(1, (now - t0) / dur);
    $("#intro .bk").style.opacity = t < .02 ? 1 : Math.max(0, .9 - (t - .02) / .3);
    lines.forEach(l => l.classList.toggle("on", t >= +l.dataset.at && t < +l.dataset.at + .24));
    cues.forEach(([at, n]) => { if (t >= at && !fired.has(n)) { fired.add(n); S.cue(n); } });
    if (t >= 1) return finish(); requestAnimationFrame(step); };
  requestAnimationFrame(step); }

// ---- sections drive the world
const secs = $$("main section[data-s]"), rail = $$("#rail a"), links = $$(".links a"), hEl = $("#hour"), hsteps = $$("#hsteps .step"), hbar = $$("#hbar b");
let cur = "", lastStep = -1;
const prog = el => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(.9999, -r.top / (r.height - innerHeight))); };
const RAIL = { hood: "rules", end: "faq" };
function onScroll(){ const mid = innerHeight * .5; let s = secs[0]; for (const e of secs) { const r = e.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { s = e; break; } }
  let st = s.dataset.s;
  if (s === hEl) { const p = prog(hEl) * 6, i = Math.floor(p), f = p - i; st = "h" + i; hbar.forEach((b, k) => b.style.transform = "scaleX(" + (k < i ? 1 : k === i ? f : 0) + ")");
    if (i !== lastStep) { lastStep = i; hsteps.forEach((e, k) => e.classList.toggle("on", k === i)); S.cue("tick"); if (i === 2) S.cue("pin"); if (i === 4) S.cue("pay"); } }
  if (st !== cur) { cur = st; document.body.dataset.s = st; W.go(st); }
  rail.forEach(a => a.classList.toggle("on", a.dataset.for === s.id || a.dataset.for === RAIL[s.id])); links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + s.id)); }
addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll);

// ---- the clocks: who is at 17:xx now, who is next
const hm = t => new Date(t).toISOString().slice(11, 16), names = (l, n) => l.length ? l.slice(0, n || 4).map(c => c.name).join(" · ") + (l.length > (n || 4) ? " +" + (l.length - (n || 4)) : "") : "nowhere on the list";
function hourNow(){ const top = topOf(), at = citiesAt(top), next = citiesAt(top + 36e5); live.top = top; live.at = at; live.next = next;
  tick($("#nNow"), at.length, v => Math.round(v)); set("nNowW", at.length === 1 ? "city" : "cities"); set("sNow", at.length ? at.length + (at.length === 1 ? " city" : " cities") : "0 cities"); set("h2a", at.length + " of " + CITIES.length + " cities");
  set("h2b", String(new Set(at.map(c => local(c.tz).off)).size)); set("upNext", names(next, 5)); set("nextAt", hm(top + 36e5)); set("h0a", hm(top + 36e5) + " UTC");
  const row = (c, on, t) => `<div class="brow${on ? " on" : ""}" data-lat="${c.lat}" data-lon="${c.lon}"><span class="bt"><span class="fl" data-fz="${c.tz}"></span></span><span class="bn"><span class="fl" data-fx="${c.name.toUpperCase().slice(0, 12).padEnd(12)}"></span></span><span class="bc">${c.country}</span><span class="bo">${local(c.tz).off}</span><span class="bs">${on ? "now" : "at " + hm(t) + " UTC"}</span></div>`;
  $("#board").innerHTML = (at.length ? at.map(c => row(c, true)).join("") : `<div class="bsep">No city on the list is at 17:xx this hour. Somewhere off the list is.</div>`) + `<div class="bsep">Up next at ${hm(top + 36e5)} UTC</div>` + next.slice(0, 6).map(c => row(c, false, top + 36e5)).join("");
  $$("#board [data-fx]").forEach((e, i) => { flap(e, " ".repeat(12)); setTimeout(() => flap(e, e.dataset.fx), 120 + i * 90); });
  $$("#board [data-fz]").forEach(e => flap(e, local(e.dataset.fz).txt));
  const items = at.map(c => `<span><i></i>${c.name} <b data-tz="${c.tz}">${local(c.tz).txt}</b></span>`).concat([`<span class="dry">up next at ${hm(top + 36e5)} UTC: ${names(next, 6)}</span>`]).join("");
  $("#tape").innerHTML = `<div class="tr">${items}${items}</div>`; days(); ringNow(); }
// the orbit around the watch: 20 cities, one per zone, their real local time
function ringNow(){ const seen = new Set(), pick = CITIES.filter(c => { const o = local(c.tz).off; if (seen.has(o)) return false; seen.add(o); return true; }).sort((a, b) => local(b.tz).h - local(a.tz).h);
  const at = pick.findIndex(c => local(c.tz).h === 17), list = at > 0 ? pick.slice(at).concat(pick.slice(0, at)) : pick; W.ringText(list.slice(0, 20).map(c => { const l = local(c.tz); return { t: l.txt, n: c.name, on: l.h === 17 }; })); }
// split-flap: only the characters that change flip
function flap(el, txt){ const old = el._t; if (old == null || el.children.length !== txt.length) { el.innerHTML = [...txt].map(c => `<s>${c === " " ? "&nbsp;" : c}</s>`).join(""); el._t = txt; return; }
  [...txt].forEach((c, i) => { if (old[i] !== c) { const k = el.children[i]; k.textContent = c === " " ? "\u00a0" : c; k.classList.remove("f"); void k.offsetWidth; k.classList.add("f"); } }); el._t = txt; }
function secTick(){ const now = Date.now(); W.marks(new Date(now).getUTCHours(), live.you && live.you.tz ? new Date(myHour(live.you.tz, now)).getUTCHours() : null); $$("#board [data-fz]").forEach(e => flap(e, local(e.dataset.fz, now).txt));
  { const c = live.at[0], l = local(c ? c.tz : fiveZone(), now); set("heroTime", l.txt); set("heroCity", c ? c.name : "UTC" + (l.off.replace("UTC", "") || "+0")); ring(now); }
  $$("[data-tz]").forEach(e => { const l = local(e.dataset.tz, now); if (e.tagName === "I") e.style.setProperty("--w", ((l.m * 60 + l.s) / 36).toFixed(1) + "%"); else e.textContent = l.h + ":" + String(l.m).padStart(2, "0") + ":" + String(l.s).padStart(2, "0"); });
  const a = live.at[0]; set("sLoc", a ? a.name + " " + local(a.tz, now).txt : D); set("nAt", hm(now) + " UTC");
  if (live.you && live.you.tz) paintYou(now); }

// ---- every :00 UTC is a payout
let lastTop = null, lastSec = null;
function countdown(){ const ms = toTop(), m = Math.floor(ms / 6e4), s = Math.floor(ms / 1e3) % 60, t = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  set("navCd", t); set("cd", t); set("h5b", t); { const r = $("#hring"); if (r) r.style.strokeDashoffset = (ms / 36e5 * 62.83).toFixed(2); } const top = topOf();
  if (lastTop != null && top !== lastTop) { S.cue("five"); hourNow(); term.print(":00 UTC · five o'clock in " + names(live.at, 6) + (CFG.ca ? " · the keeper pays the hour" : " · a payout hour, once $FIVE trades")); setTimeout(potNow, 9e4); }
  if (s === 0 || lastSec == null) ringNow(); lastSec = s; lastTop = top; secTick(); }

async function solNow(){ try { const s = await api("sol"); live.sol = s; set("sSol", fmt.usd(s.price)); } catch (e) {} } solNow(); setInterval(solNow, 6e4);

// ---- the day: a 24-hour ring, one segment per :00 UTC
const arc = (r0, r1, a0, a1) => { const p = (r, a) => [300 + r * Math.sin(a), 300 - r * Math.cos(a)], [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r1} ${r1} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${r0} ${r0} 0 0 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z`; };
function days(){ const d0 = new Date(); d0.setUTCHours(0, 0, 0, 0); const t0 = d0.getTime(), now = Date.now(), K = 2 * Math.PI / 24, g = .012;
  const segs = Array.from({ length: 24 }, (_, k) => { const t = t0 + k * 36e5, l = citiesAt(t), cls = t + 36e5 <= now ? "past" : t <= now ? "now" : "", mine = live.you && live.you.tz && fiveAt(live.you.tz, t), a = k * K, lp = [300 + 240 * Math.sin(a + K / 2), 300 - 240 * Math.cos(a + K / 2)];
    const dots = l.slice(0, 4).map((c, j) => { const rr = 280 - j * 6.5; return `<circle cx="${(300 + rr * Math.sin(a + K / 2)).toFixed(1)}" cy="${(300 - rr * Math.cos(a + K / 2)).toFixed(1)}" r="2.2" fill="#ffc27a"/>`; }).join("");
    return `<g class="seg ${cls}${mine ? " mine" : ""}${sel === k ? " sel" : ""}" data-k="${k}"><path d="${arc(222, 288, a + g, a + K - g)}" fill="rgba(255,228,195,.04)" stroke="rgba(255,228,195,.12)" stroke-width="1"/>${dots}<text x="${lp[0].toFixed(1)}" y="${(lp[1] + 4).toFixed(1)}" text-anchor="middle">${String(k).padStart(2, "0")}</text></g>`; }).join("");
  $("#ring").innerHTML = `<circle cx="300" cy="300" r="214" fill="none" stroke="rgba(255,228,195,.08)"/><circle cx="300" cy="300" r="296" fill="none" stroke="rgba(255,228,195,.06)"/>${segs}<g id="rhand"><line x1="300" y1="214" x2="300" y2="150" stroke="#ffb44a" stroke-width="2" stroke-linecap="round" style="filter:drop-shadow(0 0 6px #ffb44a)"/><circle cx="300" cy="150" r="4" fill="#fff1d6"/></g>
    <text x="300" y="268" text-anchor="middle" style="font:400 15px JB,monospace;fill:#7a6d5c;letter-spacing:.18em">UTC NOW</text><text id="rNow" x="300" y="330" text-anchor="middle" style="font:400 50px IS,serif;fill:#f4eee4">--:--</text>`;
  $$("#ring .seg").forEach(e => { e.addEventListener("click", () => { sel = +e.dataset.k; days(); }); e.addEventListener("mouseenter", () => pick(+e.dataset.k)); e.addEventListener("mouseleave", () => pick(sel)); });
  pick(sel); ring(now); }
function pick(k){ const d0 = new Date(); d0.setUTCHours(0, 0, 0, 0); const now = Date.now(); if (k == null) k = new Date(now).getUTCHours(); const t = d0.getTime() + k * 36e5, l = citiesAt(t), mine = live.you && live.you.tz && fiveAt(live.you.tz, t);
  set("dK", mine ? "Your hour" : t <= now && now < t + 36e5 ? "This hour" : t < now ? "Earlier today" : "Later today"); set("dT", hm(t));
  const dt = t - now; set("dS", l.length + (l.length === 1 ? " city" : " cities") + " on the list · " + (dt > 0 ? "in " + Math.floor(dt / 36e5) + "h " + String(Math.floor(dt / 6e4) % 60).padStart(2, "0") + "m" : now < t + 36e5 ? "now" : "done for today"));
  $("#dL").innerHTML = l.length ? l.map(c => `<div><span>${c.name}</span><b>${local(c.tz, t).txt}</b></div>`).join("") : '<div class="m">No city on the list. Open ocean, or somewhere small.</div>'; }
function ring(now){ const d = new Date(now), f = (d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600) / 24, h = $("#rhand"); if (h) h.setAttribute("transform", `rotate(${(f * 360).toFixed(2)} 300 300)`); set("rNow", d.toISOString().slice(11, 16)); }

// ---- your hour
const card = $("#spotCard");
function paintYou(now){ const y = live.you, l = local(y.tz, now), h = myHour(y.tz, now);
  set("pLoc", l.h + ":" + String(l.m).padStart(2, "0") + ":" + String(l.s).padStart(2, "0")); set("pHour", h ? hm(h) + " UTC" : D);
  if (h) { const ms = h - now; set("pNext", ms <= 0 ? "now · " + (60 + Math.floor(ms / 6e4)) + " min left" : Math.floor(ms / 36e5) + "h " + String(Math.floor(ms / 6e4) % 60).padStart(2, "0") + "m"); } }
function dial(){ const y = live.you, d0 = new Date(); d0.setUTCHours(0, 0, 0, 0); const t0 = d0.getTime(), top = topOf();
  $("#pDial").innerHTML = Array.from({ length: 24 }, (_, k) => { const t = t0 + k * 36e5; return `<div class="${fiveAt(y.tz, t) ? "y" : ""}${t === top ? " n" : ""}" title="${hm(t)} UTC · ${local(y.tz, t).txt} at your spot"></div>`; }).join(""); }
async function find(addr, quiet){ addr = String(addr || "").trim(); if (!B58.test(addr)) { toast("paste a Solana address"); return; }
  const s = await spot(addr); if (!s) { toast("no land in 64 rounds"); return; } live.you = Object.assign({ wallet: addr, tz: null }, s); card.hidden = false;
  set("pPlace", s.country); set("pCoord", fmt.deg(s.lat, "N", "S") + " · " + fmt.deg(s.lon, "E", "W")); set("pRounds", String(s.round + 1));
  $("#pHash").innerHTML = s.tries.map((t, i) => `<div>${i === 0 ? "sha256(address)" : "sha256(again)"} <b>${t.hash.slice(0, 16)}</b>${t.hash.slice(16, 40)}… → ${t.lat.toFixed(2)}, ${t.lon.toFixed(2)} ${t.land ? "<b>land</b>" : "sea"}</div>`).join("");
  ["pTz", "pLoc", "pHour", "pNext"].forEach(id => set(id, "…")); $("#pDial").innerHTML = "";
  W.go("spot"); if (!quiet) S.cue("pin");
  term.print("spot <i>" + fmt.short4(addr) + "</i> → " + s.lat.toFixed(4) + ", " + s.lon.toFixed(4) + " · " + s.country + " · " + (s.round + 1) + " round" + (s.round ? "s" : ""));
  try { const z = await api("zone", { lat: s.lat.toFixed(4), lon: s.lon.toFixed(4) }); if (live.you.wallet !== addr) return; live.you.tz = z.tz; W.spotAt(new Date(myHour(z.tz)).getUTCHours()); set("pTz", z.tz.replace(/_/g, " ") + " · " + local(z.tz).off); paintYou(Date.now()); dial(); days(); hourNow();
    const h = myHour(z.tz); $("#post").href = "https://x.com/intent/post?text=" + encodeURIComponent("My wallet lives in " + s.country + ". Every day at " + hm(h) + " UTC it's five o'clock there, and $FIVE pays me.") + "&url=" + encodeURIComponent(location.origin + "/?w=" + addr);
    term.print("zone " + z.tz + " · your hour " + hm(h) + " UTC"); }
  catch (e) { ["pTz", "pLoc", "pHour", "pNext"].forEach(id => set(id, D)); toast("can't read the time zone there right now"); } }
$("#find").addEventListener("submit", e => { e.preventDefault(); find($("#w").value); });
$("#rnd").addEventListener("click", () => { const a = randomWallet(); $("#w").value = a; find(a); });
$("#mine").addEventListener("click", async () => { try { const a = await connect(); $("#w").value = a; find(a); } catch (e) { toast(e.message); } });
$("#copy").addEventListener("click", () => { if (!live.you) return; navigator.clipboard && navigator.clipboard.writeText(location.origin + "/?w=" + live.you.wallet); toast("link copied"); });
$("#save").addEventListener("click", () => { if (!live.you || !live.you.tz) return; const c = document.createElement("canvas"); c.width = 1200; c.height = 630; const x = c.getContext("2d"), shot = new Image(), h = myHour(live.you.tz);
  shot.onload = () => { const r = Math.max(1200 / shot.width, 630 / shot.height); x.fillStyle = "#070605"; x.fillRect(0, 0, 1200, 630); x.globalAlpha = .9; x.drawImage(shot, 1200 - shot.width * r * 1.1, (630 - shot.height * r) / 2, shot.width * r, shot.height * r); x.globalAlpha = 1;
    const g = x.createLinearGradient(0, 0, 760, 0); g.addColorStop(0, "rgba(7,6,5,.96)"); g.addColorStop(1, "rgba(7,6,5,0)"); x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
    x.fillStyle = "#ffb44a"; x.font = "500 18px JB, monospace"; x.fillText("MY WALLET LIVES IN", 64, 150); x.fillStyle = "#f4eee4"; x.font = "800 72px MR, sans-serif"; x.fillText(live.you.country, 60, 236);
    x.fillStyle = "#b5a894"; x.font = "500 20px JB, monospace"; x.fillText(live.you.tz.replace(/_/g, " ") + " · my hour " + hm(h) + " UTC", 64, 286);
    x.fillText(fmt.short4(live.you.wallet), 64, 322); x.fillStyle = "#ffd08a"; x.font = "400 46px ISI, serif"; x.fillText("When it’s five there, I get paid.", 60, 470); x.fillStyle = "#7a6d5c"; x.font = "500 16px JB, monospace"; x.fillText("$FIVE · " + location.host, 64, 560);
    const a = document.createElement("a"); a.download = "my-five-hour.png"; a.href = c.toDataURL("image/png"); a.click(); };
  shot.src = W.snapshot(); });

// ---- the split: the keeper's math
const cal = { bag: $("#cBag"), rest: $("#cRest"), pot: $("#cPot") };
const sol = (v, d) => v == null || !isFinite(v) ? D : (+v).toFixed(d == null ? (v < .01 ? 5 : v < 1 ? 4 : 3) : d) + " SOL";
function calc(){ const bag = Math.round(Math.pow(10, +cal.bag.value)), rest = Math.round(Math.pow(10, +cal.rest.value)), pot = Math.round(Math.pow(10, +cal.pot.value) * 1e4) / 1e4;
  const w = bag >= MIN_BAG ? bag : 0, share = w > 0 ? w / (w + rest) : 0, out = pot * share;
  set("cBagV", fmt.num(bag) + " FIVE"); set("cRestV", fmt.num(rest) + " FIVE"); set("cPotV", sol(pot));
  set("cW", w ? fmt.num(w) + " FIVE" : "0"); set("cShare", (share * 100).toFixed(share < .01 ? 3 : 2) + "%"); set("cDay", sol(out * 30));
  set("cSt", bag < MIN_BAG ? "bag under 100,000" : out < MIN_SOL ? "owed, carried" : "paid this hour"); set("cOut", sol(out)); }
Object.values(cal).forEach(i => i.addEventListener("input", calc)); calc();

// ---- the pot and the ledger (empty until launch)
async function potNow(){ try { const [c, h] = await Promise.all([api("coin"), api("hours")]); live.coin = c; live.hours = h;
    if (c.live) { set("oHold", fmt.num(c.holders)); set("oMcap", fmt.short(c.mcap)); set("h1a", fmt.num(c.holders)); }
    const hs = h.hours || []; set("h5a", fmt.num(hs.length));
    if (hs.length) { const l = hs[0]; set("oLast", sol(l.paid)); set("oPaid", fmt.num(l.n)); set("potNote", "The keeper's last hour: " + hm(l.t) + " UTC.");
      $("#rows").innerHTML = hs.map(r => `<tr><td>${new Date(r.t).toISOString().slice(5, 16).replace("T", " ")}</td><td>${sol(r.paid)}</td><td>${(r.zones || []).slice(0, 3).join(", ") || D}</td><td>${fmt.num(r.n)}</td><td>${(r.txs || []).slice(0, 2).map(t => `<a href="https://solscan.io/tx/${t}" target="_blank" rel="noopener">${t.slice(0, 6)}…</a>`).join(" ") || D}</td></tr>`).join(""); }
    if (h.sum) { tick($("#sOut"), h.sum.paid, v => sol(v)); tick($("#oSum"), h.sum.paid, v => sol(v)); if (h.sum.now != null) { set("oNow", sol(h.sum.now)); set("h0b", sol(h.sum.now)); } }
    if (c.live && !hs.length) set("heroNote", "live · the first payout is the next :00 UTC"); } catch (e) {} }
potNow(); setInterval(potNow, 3e4);
if (CFG.keeper) set("kAddr", fmt.short4(CFG.keeper));

// ---- the terminal
term.add("hour", "hour <wallet> · your payout hour", async a => { const w = a[0] || randomWallet(); $("#w").value = w; await find(w); $("#spot").scrollIntoView({ behavior: "smooth" }); term.close(); });
term.add("now", "where it's 17:xx right now", () => live.at.length ? live.at.map(c => "  " + c.name.padEnd(16) + local(c.tz).txt + "  " + local(c.tz).off).join("\n") : "no city on the list this hour");
term.add("next", "the next :00 UTC and who's in it", () => hm(topOf() + 36e5) + " UTC in " + Math.ceil(toTop() / 6e4) + " min · " + names(live.next, 8));
term.add("day", "all 24 hours today", () => { const d0 = new Date(); d0.setUTCHours(0, 0, 0, 0); return Array.from({ length: 24 }, (_, k) => { const t = d0.getTime() + k * 36e5; return "  " + hm(t) + "  " + names(citiesAt(t), 5); }).join("\n"); });
term.add("clock", "clock <city> · local time anywhere on the list", a => { const q = (a.join(" ") || "").toLowerCase(), c = CITIES.find(x => x.name.toLowerCase().startsWith(q)); return c ? c.name + " " + local(c.tz).txt + " · " + local(c.tz).off + " · its hour " + hm(myHour(c.tz)) + " UTC" : "not on the list. type day"; });
term.add("split", "split <bag> <others> <pot sol>", a => { const bag = +a[0] || 1e6, rest = +a[1] || 4e7, pot = +a[2] || .5, w = bag >= MIN_BAG ? bag : 0; return "share " + (w / (w + rest) * 100).toFixed(3) + "% · " + sol(pot * w / (w + rest)); });
term.add("rules", "the eight rules", () => ["≥100,000 FIVE at :00 UTC", "spot = SHA-256(address), land only", "your hour: the :00 UTC when your spot reads 17:xx", "pot = fees since the last :00", "share = bag ÷ Σ bags in the hour", "paid in SOL, no swap", "empty hour: pot rolls over", "under 0.0005 SOL: owed"].map((r, i) => "  " + (i + 1) + ". " + r).join("\n"));
term.add("ca", "contract address", () => CFG.ca || "posted here at launch");
term.add("sound", "sound on or off", () => { sb.click(); return S.on ? "sound on" : "sound off"; });

// ---- smooth scroll: wheel and anchor links glide; touch and keyboard stay native
if (!reduce && matchMedia("(pointer:fine)").matches) { let ty = scrollY, cy = scrollY, on = false; const max = () => document.documentElement.scrollHeight - innerHeight;
  addEventListener("wheel", e => { if (e.ctrlKey || e.target.closest(".term,#tout")) return; e.preventDefault(); if (!on) { ty = cy = scrollY; } ty = Math.max(0, Math.min(max(), ty + e.deltaY * (e.deltaMode ? 40 : 1))); on = true; }, { passive: false });
  document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const el = document.querySelector(a.getAttribute("href")); if (!el) return; e.preventDefault(); if (!on) cy = scrollY; ty = Math.min(max(), el.getBoundingClientRect().top + scrollY); on = true; history.replaceState(null, "", a.getAttribute("href")); });
  const glide = () => { if (on) { cy += (ty - cy) * .11; if (Math.abs(ty - cy) < .6) { cy = ty; on = false; } scrollTo(0, cy); } requestAnimationFrame(glide); }; requestAnimationFrame(glide); }
// headlines rise word by word
$$("h1.rv,h2.rv").forEach(h => { let i = 0; const walk = n => { [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(w)); return; } const o = document.createElement("span"), x = document.createElement("span"); o.className = "w"; x.textContent = w; x.style.setProperty("--i", i++); o.appendChild(x); f.appendChild(o); }); c.replaceWith(f); } else if (c.nodeType === 1 && c.tagName !== "BR") walk(c); }); }; walk(h); h.classList.add("words"); });
// ---- start
hourNow(); countdown(); setInterval(countdown, 1000); document.fonts.ready.then(ringNow);
const w0 = Q.get("w"); if (w0 && B58.test(w0)) { $("#w").value = w0; setTimeout(() => { $("#spot").scrollIntoView(); find(w0, true); }, 300); }
if (document.documentElement.classList.contains("i") && !reduce) playIntro(); else { document.documentElement.classList.remove("i"); }
onScroll(); raf = requestAnimationFrame(loop);
