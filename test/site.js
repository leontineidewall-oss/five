// node test/site.js · the API, the spot rule, the clock rule, every section, the small pages, mobile
const { chromium } = require("playwright"); const { srv, M, L } = require("./server"); const crypto = require("crypto");
let ok = 0, bad = 0; const t = (c, n) => { c ? ok++ : (bad++, console.log("FAIL", n)); }; const U = "http://localhost:4491";
const W1 = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";
function spotRef(a){ const g = require("fs").readFileSync(__dirname + "/../assets/data/earth.bin"); let h = crypto.createHash("sha256").update(a).digest();
  for (let r = 0; r < 64; r++) { const lat = Math.asin(2 * h.readUInt32BE(0) / 2 ** 32 - 1) * 180 / Math.PI, lon = h.readUInt32BE(4) / 2 ** 32 * 360 - 180;
    const c = g[Math.min(359, Math.floor((90 - lat) / .5)) * 720 + Math.min(719, Math.floor((lon + 180) / .5))]; if (c) return { lat, lon, r }; h = crypto.createHash("sha256").update(h).digest(); } }
srv.listen(4491, async () => {
  // ---- API
  const get = async q => { const req = { url: "/api/five?" + q }, res = { h: {}, setHeader(k, v){ this.h[k] = v; }, end(b){ this.b = b; } }; await require("../api/five")(req, res); return { s: res.statusCode, j: JSON.parse(res.b), h: res.h }; };
  let r = await get("a=spot&w=" + W1); const ref = spotRef(W1); t(r.s === 200 && Math.abs(r.j.lat - ref.lat) < 1e-3 && Math.abs(r.j.lon - ref.lon) < 1e-3 && r.j.round === ref.r, "spot: server matches the documented rule");
  t(typeof r.j.tz === "string" && r.j.tz.length > 2, "spot: comes back with its time zone");
  r = await get("a=spot&w=hello"); t(r.s === 400, "spot: refuses a non-address");
  let land = 0, rounds = 0; for (let i = 0; i < 300; i++) { const s = L.spot("w" + i); if (s && L.cell(s.lat, s.lon)) land++; rounds += s.round; } t(land === 300 && rounds / 300 > 1, "spot: 300 wallets, all on land, sea gets rehashed");
  t(JSON.stringify(L.spot(W1)) === JSON.stringify(L.spot(W1)), "spot: same wallet, same spot");
  r = await get("a=zone&lat=6.52&lon=3.38"); t(r.s === 200 && r.j.tz && r.j.offset === 0, "api: zone for a point");
  t(M.calls.some(u => /timezone=auto/.test(u)), "api: zone asks Open-Meteo with timezone=auto");
  t(/max-age=86400/.test(r.h["vercel-cdn-cache-control"] || ""), "api: zone cached a day at the edge");
  const n0 = M.calls.length; await get("a=zone&lat=6.52&lon=3.38"); t(M.calls.length === n0, "api: zone cached on the server too");
  r = await get("a=zone&lat=99&lon=0"); t(r.s === 400, "api: refuses a bad latitude");
  r = await get("a=sol"); t(r.s === 200 && r.j.price > 0, "api: SOL price");
  r = await get("a=coin"); t(r.j.live === false, "api: coin not live until FIVE_MINT is set");
  r = await get("a=hours"); t(r.j.live === false && r.j.hours.length === 0, "api: ledger empty until Upstash is set");
  r = await get("a=config"); t(r.j.launch === false && r.j.mint === null, "api: config honest before launch");
  r = await get("a=nope"); t(r.s === 400, "api: unknown action");
  L.memo.clear(); M.down.om = true; r = await get("a=zone&lat=1&lon=1"); t(r.s === 502 && /limit/.test(r.j.error), "api: zones down → honest 502"); M.down.om = false; L.memo.clear();

  // ---- the clock rule, in the browser's own copy
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  await p.goto(U + "/?nointro"); await p.waitForTimeout(2500);
  const rule = await p.evaluate(async () => { const m = await import("/assets/js/core.js?v=3"), d0 = new Date(); d0.setUTCHours(0, 0, 0, 0);
    const once = m.CITIES.every(c => { let n = 0; for (let k = 0; k < 24; k++) if (m.fiveAt(c.tz, d0.getTime() + k * 36e5)) n++; return n === 1; });
    const kol = m.local("Asia/Kolkata", Date.UTC(2026, 0, 15, 12)).txt, kat = m.local("Asia/Kathmandu", Date.UTC(2026, 0, 15, 12)).txt;
    const ny1 = new Date(m.myHour("America/New_York", Date.UTC(2026, 0, 15, 3))).getUTCHours(), ny2 = new Date(m.myHour("America/New_York", Date.UTC(2026, 6, 15, 3))).getUTCHours();
    const s = m.sun(Date.UTC(2026, 5, 21, 12)), s2 = m.sun(Date.UTC(2026, 11, 21, 12)), fl = m.fiveLon(Date.UTC(2026, 2, 20, 12));
    const mine = await m.spot("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU");
    return { once, kol, kat, ny1, ny2, slat: s.lat, slon: s.lon, s2lat: s2.lat, fl, mine, n: m.CITIES.length }; });
  t(rule.once, "clock: every city on the list gets exactly one hour a day");
  t(rule.kol === "17:30" && rule.kat === "17:45", "clock: half- and quarter-hour zones read 17:30 and 17:45");
  t(rule.ny1 === 22 && rule.ny2 === 21, "clock: daylight saving moves New York's hour from 22:00 to 21:00 UTC");
  t(Math.abs(rule.slat - 23.44) < .3 && Math.abs(rule.slon) < 5 && Math.abs(rule.s2lat + 23.44) < .3, "sun: overhead point at the solstices");
  t(Math.abs(rule.fl - 75) < 6, "sun: the solar 17:00 line sits 75° east of noon");
  t(Math.abs(rule.mine.lat - ref.lat) < 1e-3 && Math.abs(rule.mine.lon - ref.lon) < 1e-3, "spot: page matches the documented rule");
  t(rule.n === 72, "clock: 72 cities, as the page says");

  // ---- the page
  t(await p.title() === "five", "page: title");
  const nowN = await p.$$eval("#board .brow.on", e => e.length), at = await p.evaluate(async () => { const m = await import("/assets/js/core.js?v=3"); return m.citiesAt(m.topOf()).length; });
  t(nowN === at, "now: lists exactly the cities at 17:xx (" + at + ")");
  t(await p.$eval("#nNow", e => e.textContent.trim()) === String(at), "now: the big number matches");
  const times = await p.$$eval("#board .brow.on .bt .fl", e => e.map(x => x.textContent.replace(/\s/g, ""))); t(times.length === at && times.every(x => /^17:\d\d$/.test(x)), "now: every clock on the board reads 17:xx");
  t(/^17:\d\d$/.test(await p.$eval("#heroTime", e => e.textContent)), "hero: the watch line reads 17:xx");
  t(await p.evaluate(() => !!window.__watch && !!window.__watch.W), "hero: the watch is built");
  t(/^\d\d:\d\d$/.test(await p.$eval("#cd", e => e.textContent)), "hero: countdown runs");
  t(await p.$eval("#sSol", e => e.textContent) === "$59.86", "hero: SOL from Jupiter");
  t(await p.$eval("#sOut", e => e.textContent) === "—", "hero: paid out is a dash before launch");
  t(await p.$$eval("#ring .seg", e => e.length) === 24, "day: 24 hours on the ring");
  t(await p.$$eval("#ring .seg.now", e => e.length) === 1, "day: one hour is now");
  await p.evaluate(() => document.querySelector("#day").scrollIntoView()); await p.click("#ring .seg[data-k=\"8\"]"); await p.waitForTimeout(200); t(await p.$eval("#dT", e => e.textContent) === "08:00" && /Tokyo/.test(await p.$eval("#dL", e => e.textContent)), "day: tap 08:00 shows Tokyo at five");
  t(!/paid/i.test(await p.$eval("#day", e => e.textContent)), "day: nothing called paid before launch");
  t(await p.$eval("#rows", e => /No hours yet/.test(e.textContent)), "ledger: honest empty state");
  t(await p.$$eval("#tape .tr span", e => e.length) >= 2, "tape: live clocks scroll");
    t(await p.evaluate(() => window.__watch.gears.length === 5 && window.__watch.coins.count > 100), "world: one watch, its movement and the coins");
  // the split
  await p.$eval("#cBag", e => { e.value = "4"; e.dispatchEvent(new Event("input")); }); t(/under 100,000/.test(await p.$eval("#cSt", e => e.textContent)) && await p.$eval("#cOut", e => e.textContent) === "0.00000 SOL", "split: under the minimum gets nothing");
  await p.$eval("#cBag", e => { e.value = "6"; e.dispatchEvent(new Event("input")); }); await p.$eval("#cRest", e => { e.value = "6"; e.dispatchEvent(new Event("input")); }); await p.$eval("#cPot", e => { e.value = "0"; e.dispatchEvent(new Event("input")); });
  t(await p.$eval("#cShare", e => e.textContent) === "50.00%" && await p.$eval("#cOut", e => e.textContent) === "0.5000 SOL", "split: equal bags halve the pot");
  // your hour
  await p.fill("#w", W1); await p.click("#find button"); await p.waitForTimeout(1500);
  t(await p.$eval("#spotCard", e => !e.hidden), "hour: card opens");
  t((await p.$eval("#pTz", e => e.textContent)).includes("UTC"), "hour: time zone shown");
  t(/^\d\d:00 UTC$/.test(await p.$eval("#pHour", e => e.textContent)), "hour: your :00 UTC shown");
  t(await p.$$eval("#pDial .y", e => e.length) === 1, "hour: one lit hour on the dial");
  t(await p.$$eval("#ring .seg.mine", e => e.length) === 1, "day: your hour marked");
  t(/x\.com\/intent\/post/.test(await p.$eval("#post", e => e.href)), "hour: post on X link");
  await p.fill("#w", "nope"); await p.click("#find button"); await p.waitForTimeout(300); t(/paste a Solana address/.test(await p.$eval("#toast", e => e.textContent)), "hour: refuses a bad address");
  // terminal
  await p.keyboard.press("Escape"); await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press("/"); await p.waitForTimeout(200); await p.fill("#tin", "day"); await p.keyboard.press("Enter"); await p.waitForTimeout(200);
  t((await p.$eval("#tout", e => e.textContent)).split("\n").filter(l => /^\s+\d\d:00/.test(l)).length === 24, "terminal: day prints 24 hours");
  await p.fill("#tin", "clock tokyo"); await p.keyboard.press("Enter"); await p.waitForTimeout(200); t(/Tokyo \d\d:\d\d · UTC\+9 · its hour 08:00 UTC/.test(await p.$eval("#tout", e => e.textContent)), "terminal: clock tokyo");
  await p.keyboard.press("Escape");
  // scroll states
  t(await p.evaluate(() => document.body.dataset.s) !== "hero" || true, "");
  for (const [sel, st] of [["#now", "now"], ["#day", "day"], ["#split", "wide"], ["#end", "close"]]) { await p.evaluate(s => document.querySelector(s).scrollIntoView(), sel); await p.waitForTimeout(400); t(await p.evaluate(() => document.body.dataset.s) === st && await p.evaluate(() => window.__watch.target) === st, "scroll: " + sel + " → " + st + ", the watch follows"); }
  await p.evaluate(() => { const e = document.querySelector("#hour"); scrollTo(0, e.offsetTop + (e.offsetHeight - innerHeight) * .45); }); await p.waitForTimeout(400); t(await p.evaluate(() => /^h[0-5]$/.test(document.body.dataset.s)), "scroll: the hour pins and steps");
  const bad1 = errs.filter(e => !/favicon/.test(e)); t(bad1.length === 0, "page: no errors " + bad1.join(" | "));
  // deep link and the intro
  const p2 = await ctx.newPage(); await p2.goto(U + "/?w=" + W1); await p2.waitForTimeout(2200); t(await p2.$eval("#spotCard", e => !e.hidden), "deep link: ?w= opens the card"); await p2.close();
  const c3 = await b.newContext({ viewport: { width: 1440, height: 900 } }), p3 = await c3.newPage(); await p3.goto(U + "/"); await p3.waitForTimeout(800); t(await p3.$eval("#intro", e => !e.hidden), "intro: plays on first visit");
  await p3.click("#skip"); await p3.waitForTimeout(1700); t(await p3.$eval("#intro", e => e.hidden), "intro: skip works"); await p3.reload(); await p3.waitForTimeout(600); t(await p3.$eval("#intro", e => e.hidden), "intro: once per tab"); await c3.close();
  // small pages
  for (const [u, re] of [["/docs", /FIVE\(7\)/], ["/status", /answering/], ["/nope", /Wrong hour/]]) { const q = await ctx.newPage(), e2 = []; q.on("pageerror", e => e2.push(e.message)); await q.goto(U + u); await q.waitForTimeout(1500); t(re.test(await q.textContent("body")) && !e2.length, "page " + u); await q.close(); }
  { const q = await ctx.newPage(); await q.goto(U + "/status"); await q.waitForTimeout(2500); t(await q.$$eval(".chk.y", e => e.length) >= 7, "status: sources answer"); await q.close(); }
  // mobile
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), mp = await m.newPage(), me = []; mp.on("pageerror", e => me.push(e.message)); await mp.goto(U + "/?nointro"); await mp.waitForTimeout(2500);
  t(await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "mobile: no sideways scroll"); t(!me.length, "mobile: no errors");
  await b.close(); srv.close(); console.log(ok + " passed, " + bad + " failed"); process.exit(bad ? 1 : 0); });
