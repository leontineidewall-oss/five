// five · the world: one glass pocket watch made of light, behind the whole page. Each section is a state of the same watch:
// its hands read the real local time where it's five o'clock, coins stream in at :00, the back opens on the movement, the pot pays out across the floor
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
const rng = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function soft(col, a, p = 2.2){ const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), g = x.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  for (let i = 0; i <= 24; i++) { const t = i / 24; g.addColorStop(t, `rgba(${col},${(a * Math.pow(1 - t, p)).toFixed(4)})`); } x.fillStyle = g; x.fillRect(0, 0, N, N); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; }
function noiseTex(seed, k){ const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), r = rng(seed), d = x.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const v = 128 + (r() - .5) * k; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function pipTex(){ const N = 128, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), g = x.createRadialGradient(N / 2, N / 2 - 5, 0, N / 2, N / 2, N / 2);
  g.addColorStop(0, "#fffaf0"); g.addColorStop(.45, "#ffe2b0"); g.addColorStop(.8, "#ffab4a"); g.addColorStop(1, "#c85a08"); x.fillStyle = g; x.beginPath(); x.arc(N / 2, N / 2, N / 2, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function dialTex(){ const N = 1024, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), m = N / 2;
  let g = x.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, "#5a2606"); g.addColorStop(.7, "#2a1004"); g.addColorStop(1, "#140802"); x.fillStyle = g; x.fillRect(0, 0, N, N);
  const a5 = Math.PI * 5 / 6, px = m + Math.sin(a5) * m * .6, py = m - Math.cos(a5) * m * .6; g = x.createRadialGradient(px, py, 0, px, py, m * .7); g.addColorStop(0, "rgba(255,150,50,.5)"); g.addColorStop(1, "rgba(255,150,50,0)"); x.fillStyle = g; x.fillRect(0, 0, N, N);
  x.strokeStyle = "rgba(255,200,140,.55)"; x.lineWidth = 3; x.beginPath(); x.arc(m, m, m * .94, 0, 7); x.stroke(); x.beginPath(); x.arc(m, m, m * .84, 0, 7); x.lineWidth = 1.5; x.strokeStyle = "rgba(255,200,140,.25)"; x.stroke();
  for (let k = 0; k < 60; k++) { if (k % 5 === 0) continue; const a = k * Math.PI / 30; x.strokeStyle = "rgba(255,205,150,.5)"; x.lineWidth = 3; x.beginPath(); x.moveTo(m + Math.sin(a) * m * .86, m - Math.cos(a) * m * .86); x.lineTo(m + Math.sin(a) * m * .92, m - Math.cos(a) * m * .92); x.stroke(); }
  x.font = "500 34px JB, monospace"; x.textAlign = "center"; x.fillStyle = "rgba(255,200,140,.5)"; x.fillText("FIVE", m, m + m * .36);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// a gear: a disc, teeth around it, spokes
function gear(r, teeth, th, mat){ const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(r * .82, r * .12, 10, 64), mat); g.add(ring);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * .16, r * .16, th * 1.4, 24), mat); hub.rotation.x = Math.PI / 2; g.add(hub);
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, r * .07, th * .6), mat); s.rotation.z = k * Math.PI / 4; g.add(s); }
  const tg = new THREE.BoxGeometry(r * .16, r * .2, th); for (let k = 0; k < teeth; k++) { const a = k / teeth * Math.PI * 2, t = new THREE.Mesh(tg, mat); t.position.set(Math.sin(a) * r, Math.cos(a) * r, 0); t.rotation.z = -a; g.add(t); } return g; }

export class Watch {
  constructor(cv, o){ o = o || {}; this.cv = cv; this.low = !!o.low; this.t0 = performance.now(); this.last = this.t0; this.spin = null; this.target = "hero";
    const R = this.R = new THREE.WebGLRenderer({ canvas: cv, antialias: !this.low, alpha: false, preserveDrawingBuffer: !!o.keep }); R.setPixelRatio(Math.min(devicePixelRatio || 1, this.low ? 1.25 : 2)); R.setClearColor(0x070605, 1); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .95; R.outputColorSpace = THREE.SRGBColorSpace;
    const S = this.S = new THREE.Scene(); S.fog = new THREE.Fog(0x070605, 14, 34);
    { const E = new THREE.Scene(); E.background = new THREE.Color(0x020202); const pan = (col, i, pos, sz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...sz), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); E.add(m); };
      pan(0xfff0e0, 4, [-3, 5, 3], [3, .6]); pan(0xffb070, 2.5, [5, 2, 2], [.6, 4]); pan(0xffffff, 1.5, [0, 3, -6], [6, .4]); pan(0xffe0c0, 1.2, [-4, 1, 5], [.5, 3]); pan(0xffd0a0, 1.6, [0, 2, -5], [.6, 3]); pan(0x301808, 1, [0, -4, 0], [10, 10]);
      S.environment = new THREE.PMREMGenerator(R).fromScene(E, .02).texture; }
    this.cam = new THREE.PerspectiveCamera(26, 1, .1, 100);
    const key = this.key = new THREE.SpotLight(0xffe8d0, 22, 20, .45, .7, 2); key.position.set(-4, 6, 4); key.target.position.set(0, 1, 0); S.add(key, key.target);
    S.add(new THREE.HemisphereLight(0xffd0a0, 0x100804, .2)); const rim = new THREE.DirectionalLight(0xffb060, 1.4); rim.position.set(4, 2, -3); S.add(rim); const back = new THREE.DirectionalLight(0xffe0c0, 2.2); back.position.set(-1, 5, -6); S.add(back);
    this.build(); this.floor(); this.stream(); this.orbit();
    // every section is a state: camera, where it looks, how the watch turns, and what the scene is doing
    this.states = {
      hero:  { cam: [0, 2.1, 12.8], look: [0, .5, 0], ry: -.32, rx: -.08, orbit: 1, glow: 1, collect: 0, count: 0, five: 0, split: 0, pay: .5, back: 0, dim: 0 },
      now:   { cam: [-1, 3.6, 15], look: [-2.6, -.4, 0], ry: -.55, rx: -.1, orbit: .6, glow: .55, collect: 0, count: .3, five: 0, split: 0, pay: .3, back: 0, dim: .62 },
      spot:  { cam: [1, 1.8, 10.6], look: [-2.1, .95, 0], ry: -.42, rx: -.06, glow: 1, collect: 0, count: 0, five: 0, split: 0, pay: 0, back: 0, dim: 0, you: 1 },
      day:   { cam: [0, 1.8, 12.4], look: [-2.9, .9, 0], ry: .1, rx: -.04, glow: .9, collect: 0, count: 0, five: .4, split: 0, pay: 0, back: 0, dim: .15, day: 1 },
      h0:    { cam: [-1.2, 2.6, 11.6], look: [2.2, .8, 0], ry: -.2, rx: -.08, glow: 1, collect: 1, count: 0, five: 0, split: 0, pay: 0, back: 0, dim: 0 },
      h1:    { cam: [-.6, 4.4, 11], look: [2.1, .2, 0], ry: -.28, rx: -.12, glow: .8, collect: .2, count: 1, five: 0, split: 0, pay: 0, back: 0, dim: 0 },
      h2:    { cam: [-.4, 1.6, 8.6], look: [1.7, 1.15, 0], ry: -.05, rx: -.02, orbit: .7, glow: 1.3, collect: 0, count: .4, five: 1, split: 0, pay: 0, back: 0, dim: 0, snap: 1 },
      h3:    { cam: [-.6, 1.9, 9.4], look: [1.8, 1.1, 0], ry: Math.PI - .35, rx: -.04, glow: 1, collect: 0, count: .5, five: .5, split: 1, pay: 0, back: 1, dim: 0 },
      h4:    { cam: [-1, 2.9, 11.8], look: [2.1, .6, 0], ry: -.3, rx: -.08, glow: 1.1, collect: 0, count: .6, five: .3, split: .6, pay: 1, back: 0, dim: 0 },
      h5:    { cam: [-1.4, 2.4, 13.4], look: [2.3, .7, 0], ry: -.36, rx: -.08, glow: .9, collect: 0, count: .3, five: 0, split: 0, pay: .4, back: 0, dim: 0 },
      wide:  { cam: [3, 3.2, 16], look: [0, 1, 0], ry: -.7, rx: -.1, glow: .6, collect: 0, count: .2, five: 0, split: 0, pay: .2, back: 0, dim: .5 },
      close: { cam: [0, 2.1, 11.6], look: [0, .9, 0], ry: -.2, rx: -.06, orbit: 1, glow: 1.1, collect: 0, count: 0, five: .5, split: 0, pay: .7, back: 0, dim: 0 } };
    const h = this.states.hero; this.st = { cam: new THREE.Vector3(...h.cam).add(new THREE.Vector3(0, 2, 8)), look: new THREE.Vector3(...h.look), ry: h.ry - .8, rx: h.rx, glow: 0, collect: 0, count: 0, five: 0, split: 0, pay: 0, back: 0, dim: 0, you: 0, day: 0, orbit: 0 };
    this.C = new EffectComposer(R); this.C.addPass(new RenderPass(S, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .55, .5, .82); if (!this.low) this.C.addPass(this.bloom); this.C.addPass(new OutputPass());
    this.resize(); addEventListener("resize", () => this.resize()); }
  build(){ const g = this.W = new THREE.Group(), Rr = 1, T = .34, NZ = noiseTex(7, 40);
    const glass = this.glass = new THREE.MeshPhysicalMaterial({ color: 0xffa62a, roughness: .28, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, emissive: 0xff7a10, emissiveIntensity: .12, envMapIntensity: 1.3, roughnessMap: NZ, bumpMap: NZ, bumpScale: .3, side: THREE.DoubleSide });
    const gold = this.gold = new THREE.MeshStandardMaterial({ color: 0xffd9a0, metalness: 1, roughness: .22, envMapIntensity: 1.4 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(Rr, Rr, T, 128, 1, true), glass); band.rotation.x = Math.PI / 2; g.add(band);
    for (const z of [T / 2, -T / 2]) { const ri = new THREE.Mesh(new THREE.TorusGeometry(Rr, T * .22, 24, 160), gold); ri.position.z = z; g.add(ri); }
    const face = new THREE.Mesh(new THREE.CircleGeometry(Rr * .93, 128), new THREE.MeshBasicMaterial({ map: dialTex(), color: new THREE.Color(1.15, 1.05, 1) })); face.position.z = T / 2 + .004; g.add(face);
    const plate = new THREE.Mesh(new THREE.CircleGeometry(Rr * .95, 96), new THREE.MeshStandardMaterial({ color: 0x1a0d05, metalness: .6, roughness: .5 })); plate.position.z = T / 2 - .02; plate.rotation.y = Math.PI; g.add(plate);
    // the movement, seen through a glass back
    this.gears = []; const gm = new THREE.MeshStandardMaterial({ color: 0xffc98a, metalness: 1, roughness: .28, envMapIntensity: 1.5, emissive: 0x3a1600 }), mv = new THREE.Group(); mv.position.z = -.02;
    [[0, 0, .46, 24, 1], [.52, .34, .26, 14, -1.85], [-.46, .4, .22, 12, 2.2], [-.18, -.56, .3, 16, -1.6], [.5, -.4, .18, 10, 2.6]].forEach(([x, y, r, n, sp]) => { const q = gear(r, n, .05, gm); q.position.set(x, y, 0); q.userData.sp = sp; mv.add(q); this.gears.push(q); });
    const jewel = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .5, .3) })); jewel.position.z = .04; mv.add(jewel); g.add(mv);
    const backG = new THREE.Mesh(new THREE.CircleGeometry(Rr * .96, 96), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, transparent: true, opacity: .14, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false })); backG.position.z = -T / 2; backG.rotation.y = Math.PI; g.add(backG);
    const PT = pipTex(), rimG = new THREE.TorusGeometry(1, .14, 10, 48); this.pips = [];
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, five = k === 5, s = Rr * (five ? .085 : k % 3 === 0 ? .065 : .048), rr = Rr * .72;
      const p = new THREE.Mesh(new THREE.CircleGeometry(s, 40), new THREE.MeshBasicMaterial({ map: PT, color: five ? new THREE.Color(1.8, 1.5, 1.2) : new THREE.Color(1.15, 1.05, .95) })); p.position.set(Math.sin(a) * rr, Math.cos(a) * rr, T / 2 + .01); g.add(p); this.pips.push(p);
      const r2 = new THREE.Mesh(rimG, gold); r2.scale.setScalar(s * 1.05); r2.position.copy(p.position); g.add(r2); }
    // 24 hour marks around the case, one per :00 UTC; the day section lights them
    this.hours = []; const hg = new THREE.SphereGeometry(.028, 12, 10); for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, m = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: new THREE.Color(.6, .4, .25), transparent: true, opacity: 0 })); m.position.set(Math.sin(a) * Rr * 1.2, Math.cos(a) * Rr * 1.2, 0); g.add(m); this.hours.push(m); }
    const hand = (len, w, col, z) => { const piv = new THREE.Group(); piv.position.z = T / 2 + z; const m = new THREE.Mesh(new RoundedBoxGeometry(w, len, .03, 3, w * .45), new THREE.MeshBasicMaterial({ color: col })); m.position.y = len / 2 - Rr * .06; piv.add(m); g.add(piv); return piv; };
    this.hm = hand(Rr * .78, Rr * .045, new THREE.Color(1.6, 1.45, 1.25), .05); this.hh = hand(Rr * .52, Rr * .08, new THREE.Color(2.2, 1.2, .45), .035); this.hs = hand(Rr * .84, Rr * .014, new THREE.Color(2.2, 1.1, .4), .065);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(Rr * .07, Rr * .07, .06, 40), gold); cap.rotation.x = Math.PI / 2; cap.position.z = T / 2 + .08; g.add(cap);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(Rr * .07, Rr * .07, Rr * .14, 32), gold); stem.position.y = Rr * 1.16; g.add(stem);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(Rr * .13, Rr * .13, Rr * .14, 40), gold); crown.position.y = Rr * 1.28; g.add(crown);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(Rr * .2, Rr * .035, 16, 64), gold); bow.position.y = Rr * 1.55; g.add(bow);
    this.inner = new THREE.PointLight(0xff8a2a, 5, 4, 2); this.inner.position.set(0, 0, .8); g.add(this.inner);
    g.position.y = 1.2; this.S.add(g);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft("255,130,40", .3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.halo.position.set(0, 1.3, -1.6); this.halo.scale.setScalar(4.6); this.S.add(this.halo);
    this.you = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft("255,220,160", 1, 1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); this.you.scale.setScalar(.24); g.add(this.you); }
  // the floor: holders as gold coins, a lit cluster where it's five, arcs that pay them
  floor(){ const S = this.S, r = rng(21), N = this.low ? 160 : 340, G = new THREE.CylinderGeometry(.05, .05, .012, 20), M = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .55, roughness: .6, emissive: 0x2a1203 }), I = this.coins = new THREE.InstancedMesh(G, M, N), m = new THREE.Matrix4(), col = new THREE.Color();
    this.cl = [new THREE.Vector3(1.7, 0, .9), new THREE.Vector3(-1.9, 0, .6), new THREE.Vector3(.4, 0, 2.1)]; this.cinfo = [];
    for (let i = 0; i < N; i++) { const a = r() * 6.283, d = 1.3 + Math.pow(r(), .8) * 3.4, sz = .6 + r() * .9, p = new THREE.Vector3(Math.cos(a) * d, .02, Math.sin(a) * d * .75 - .3), near = p.distanceTo(this.cl[0]) < .6;
      m.compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .3, 0, (r() - .5) * .3)), new THREE.Vector3(sz, sz, sz)); I.setMatrixAt(i, m); this.cinfo.push({ near, h: .45 + r() * .2, ph: r() * 6 }); I.setColorAt(i, near ? col.setRGB(2, 1.5, .9) : col.setHSL(.09, .75, .45 + r() * .2)); } S.add(I);
    const add = (tex, pos, sc) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); q.position.set(...pos); q.scale.set(...sc); q.rotation.x = -Math.PI / 2; S.add(q); return q; };
    add(soft("255,130,40", .6), [0, .004, 0], [4.8, 4.8, 1]); this.pool = this.cl.map((c, i) => add(soft("255,180,90", .45), [c.x, .006, c.z], [1.4, 1.4, 1]));
    this.arcs = []; const am = () => new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.cl.forEach((c, i) => { for (let j = 0; j < 3; j++) { const a0 = new THREE.Vector3(.2 * (j - 1), .5, .4), end = c.clone().add(new THREE.Vector3((j - 1) * .25, .03, (j - 1) * .15)), mid = a0.clone().lerp(end, .5).add(new THREE.Vector3(0, .6 + j * .15, 0));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a0, mid, end), 60, .006, 5, false), am()); tube.userData = { i, j }; S.add(tube); this.arcs.push(tube); } });
    const st = soft("255,200,140", 1); this.sparks = []; for (let i = 0; i < (this.low ? 30 : 80); i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .3 + r() * .7 })); const a = r() * 6.28, d = 1.3 + r() * 5;
      s.position.set(Math.cos(a) * d, .2 + r() * 3.6, Math.sin(a) * d * .6 - .5); s.userData = { y: s.position.y, sp: .05 + r() * .12, ph: r() * 6, o: s.material.opacity }; s.scale.setScalar(.02 + r() * .045); S.add(s); this.sparks.push(s); } }
  // a ring of live clocks orbiting the watch: every city's local time, the ones at 17:xx lit
  orbit(){ const W = 8192, H = 128, c = this.ringC = document.createElement("canvas"); c.width = W; c.height = H; this.ringT = new THREE.CanvasTexture(c); this.ringT.colorSpace = THREE.SRGBColorSpace; this.ringT.wrapS = THREE.RepeatWrapping; this.ringT.anisotropy = 8;
    const r = 1.62, m = new THREE.MeshBasicMaterial({ map: this.ringT, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    this.ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .14, 180, 1, true), m); this.ring.position.set(0, 1.2, 0); this.ring.rotation.set(.3, 0, -.12); this.S.add(this.ring);
    this.ring2 = new THREE.Mesh(new THREE.TorusGeometry(r, .004, 6, 220), new THREE.MeshBasicMaterial({ color: 0xffa050, transparent: true, opacity: 0 })); this.ring2.rotation.set(Math.PI / 2 + .3, 0, -.12); this.ring2.position.set(0, 1.2 - .075, 0); this.S.add(this.ring2); }
  ringText(items){ const c = this.ringC, x = c.getContext("2d"), W = c.width, H = c.height; x.clearRect(0, 0, W, H); x.font = "500 52px JB, monospace"; x.textBaseline = "middle";
    let cx = 30; const gap = 60, run = () => items.forEach(it => { x.fillStyle = it.on ? "rgba(255,236,200,1)" : "rgba(255,186,110,.62)"; const s = it.t + " " + it.n.toUpperCase(); x.fillText(s, cx, H / 2); cx += x.measureText(s).width + gap; x.fillStyle = "rgba(255,170,90,.35)"; x.fillText("·", cx - gap * .65, H / 2); });
    run(); this.ringT.repeat.set(Math.max(1, Math.floor(W / Math.max(1, cx))) , 1); this.ringT.needsUpdate = true; }
  // fees coming in: small coins rising from the floor into the watch
  stream(){ const r = rng(33), N = this.low ? 40 : 90, G = new THREE.CylinderGeometry(.04, .04, .01, 16), M = new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.35, .6), transparent: true, opacity: 0 }); this.inflow = new THREE.InstancedMesh(G, M, N); this.flow = [];
    for (let i = 0; i < N; i++) { const a = r() * 6.283, d = 2.4 + r() * 2.6; this.flow.push({ p0: new THREE.Vector3(Math.cos(a) * d, .05, Math.sin(a) * d * .7 - .3), ph: r(), sp: .18 + r() * .2, sw: (r() - .5) * 1.4 }); } this.S.add(this.inflow); }
  resize(){ const w = innerWidth, h = innerHeight; this.R.setSize(w, h, false); this.C.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.bloom.resolution.set(w / 2, h / 2); this.w = w; this.h = h; }
  go(n){ if (this.states[n]) this.target = n; }
  set(h, m, s){ const min = m + s / 60, hr = (h % 12) + min / 60; this.hs.rotation.z = -s / 60 * Math.PI * 2; this.hm.rotation.z = -min / 60 * Math.PI * 2; this.hh.rotation.z = -hr / 12 * Math.PI * 2; }
  sweep(dur){ this.spin = { t0: performance.now(), dur: dur || 2600 }; }
  // hours: which of the 24 :00 UTC marks to light (now, yours)
  marks(now, mine){ this.hNow = now; this.hMine = mine; }
  spotAt(h){ this.youH = h; }
  frame(now, local, mx, my){ now = now || performance.now(); const t = (now - this.t0) / 1000, dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    const S = this.states[this.target] || this.states.hero, st = this.st, k = 1 - Math.pow(.04, dt), mob = this.w / this.h < .9;
    // mobile: everything centred, a little further back
    const camT = new THREE.Vector3(...S.cam), lookT = new THREE.Vector3(...S.look); if (mob) { lookT.x = 0; camT.x *= .3; camT.z *= 1.25; lookT.y += .2; }
    st.cam.lerp(camT, k); st.look.lerp(lookT, k);
    ["ry", "rx", "glow", "collect", "count", "five", "split", "pay", "back", "dim", "orbit"].forEach(n => { st[n] = lerp(st[n], S[n] || 0, k); }); st.you = lerp(st.you, S.you ? 1 : 0, k); st.day = lerp(st.day, S.day ? 1 : 0, k);
    this.cam.position.set(st.cam.x + Math.sin(t * .12) * .35 + (mx || 0) * .4, st.cam.y + (my || 0) * .2, st.cam.z); this.cam.lookAt(st.look);
    const W = this.W; W.rotation.y = st.ry + Math.sin(t * .25) * .05 + (mx || 0) * .08; W.rotation.x = st.rx + Math.sin(t * .2) * .02; W.position.y = 1.2 + Math.sin(t * .6) * .04;
    // the hands: snap to 17:00 for the run, your spot's clock in your section, otherwise the clock where it's five now
    if (local) { if (this.spin) { const q = clamp((now - this.spin.t0) / this.spin.dur, 0, 1), e = ease(q), tot = (local.h % 12) * 3600 + local.m * 60 + local.s, cur = tot * e; this.set(Math.floor(cur / 3600), Math.floor(cur / 60) % 60, cur % 60); if (q >= 1) this.spin = null; }
      else { const sn = S.snap ? 1 : 0; this.set(sn ? 17 : local.h, sn ? 0 : local.m, sn ? (t * 6) % 60 : local.s + (local.ms || 0) / 1000); } }
    this.key.position.set(-4 + (mx || 0) * 3, 6 - (my || 0) * 2, 4);
    this.gears.forEach(q => { q.rotation.z += q.userData.sp * dt * (.4 + st.back * 1.2); });
    const g = st.glow; this.inner.intensity = 5 * g; this.halo.material.opacity = .9 * g; this.glass.emissiveIntensity = .08 + .08 * g + .12 * st.five;
    this.pips[5].material.color.setRGB(1.8 + Math.sin(t * 2.4) * .4 + st.five * 1.6, 1.5 + Math.sin(t * 2.4) * .3 + st.five, 1.2 + st.five * .4); this.pips[5].scale.setScalar(1 + st.five * .5 + Math.sin(t * 3) * .05 * st.five);
    // 24 hour marks on the case
    this.hours.forEach((m, i) => { const on = i === this.hNow, my2 = i === this.hMine, o = st.day * (on || my2 ? 1 : .45) + st.five * .2; m.material.opacity = Math.min(1, o); m.material.color.setRGB(on ? 2.2 : my2 ? 2 : .7, on ? 1.4 : my2 ? 1.7 : .5, on ? .5 : my2 ? 1.1 : .3); m.scale.setScalar(on || my2 ? 1.6 + Math.sin(t * 3) * .2 : 1); });
    // your hour: a light on the case at your :00 UTC
    if (this.youH != null) { const a = this.youH / 24 * Math.PI * 2; this.you.position.set(Math.sin(a) * 1.2, Math.cos(a) * 1.2, .05); this.you.material.opacity = st.you * (.8 + .2 * Math.sin(t * 3)); } else this.you.material.opacity = 0;
    // coins on the floor: they breathe when counted, the five cluster splits and is paid
    { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color(); for (let i = 0; i < this.cinfo.length; i++) { const c = this.cinfo[i]; this.coins.getMatrixAt(i, m); m.decompose(p, q, sc);
        const lift = st.count * .06 * Math.max(0, Math.sin(t * 2 + c.ph)) + (c.near ? st.split * .12 * (.5 + .5 * Math.sin(t * 3 + c.ph)) : 0); p.y = .02 + lift; m.compose(p, q, sc); this.coins.setMatrixAt(i, m);
        if (c.near) this.coins.setColorAt(i, col.setRGB(2 + st.pay, 1.5 + st.pay * .6, .9)); } this.coins.instanceMatrix.needsUpdate = true; this.coins.instanceColor.needsUpdate = true; }
    this.pool.forEach((pq, i) => { pq.material.opacity = i === 0 ? .6 + .4 * st.pay + .3 * st.split : st.split * .6; });
    this.arcs.forEach(a => { const u = a.userData, f = (t * .55 + u.j * .33 + u.i * .21) % 1; a.material.opacity = (u.i === 0 ? st.pay : st.pay * st.split) * (.35 + .65 * Math.sin(f * Math.PI)); });
    // fees flowing in
    { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), tgt = new THREE.Vector3(0, W.position.y, 0); this.inflow.material.opacity = st.collect;
      for (let i = 0; i < this.flow.length; i++) { const f = this.flow[i], u = (f.ph + t * f.sp) % 1, e = u * u; p.copy(f.p0).lerp(tgt, e); p.y += Math.sin(u * Math.PI) * 1.2; p.x += Math.sin(u * Math.PI) * f.sw * (1 - u);
        q.setFromEuler(new THREE.Euler(t * 3 + i, t * 2, 0)); sc.setScalar(st.collect * (1 - u * .6)); m.compose(p, q, sc); this.inflow.setMatrixAt(i, m); } this.inflow.instanceMatrix.needsUpdate = true; }
    this.sparks.forEach(s => { const u = s.userData; s.position.y = u.y + Math.sin(t * u.sp * 6 + u.ph) * .12; s.material.opacity = u.o * (1 - st.dim * .6); });
    this.ring.rotation.y = t * .06; this.ring.material.opacity = st.orbit * .95; this.ring2.material.opacity = st.orbit * .4; this.ring.position.y = this.ring2.position.y + .075 + 0 * W.position.y;
    this.R.toneMappingExposure = .95 * (1 - st.dim * .35);
    this.C.render(); }
  snapshot(){ this.C.render(); return this.cv.toDataURL("image/png"); } }
