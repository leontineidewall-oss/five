// five · the watch: a glass pocket watch made of light. Its hands read the real local time where it's five o'clock right now, so it never leaves 17:xx
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
const rng = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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

export class Watch {
  constructor(cv, o){ o = o || {}; this.cv = cv; this.low = !!o.low; this.t0 = performance.now(); this.spin = null;
    const R = this.R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, this.low ? 1.25 : 2)); R.setClearColor(0x000000, 0); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .95; R.outputColorSpace = THREE.SRGBColorSpace;
    const S = this.S = new THREE.Scene();
    { const E = new THREE.Scene(); E.background = new THREE.Color(0x020202); const pan = (col, i, pos, sz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...sz), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); E.add(m); };
      pan(0xfff0e0, 4, [-3, 5, 3], [3, .6]); pan(0xffb070, 2.5, [5, 2, 2], [.6, 4]); pan(0xffffff, 1.5, [0, 3, -6], [6, .4]); pan(0xffe0c0, 1.2, [-4, 1, 5], [.5, 3]); pan(0x301808, 1, [0, -4, 0], [10, 10]);
      S.environment = new THREE.PMREMGenerator(R).fromScene(E, .02).texture; }
    this.cam = new THREE.PerspectiveCamera(26, 1, .1, 100);
    const key = new THREE.SpotLight(0xffe8d0, 22, 20, .45, .7, 2); key.position.set(-4, 6, 4); key.target.position.set(0, 1, 0); S.add(key, key.target);
    S.add(new THREE.HemisphereLight(0xffd0a0, 0x100804, .2)); const rim = new THREE.DirectionalLight(0xffb060, 1.4); rim.position.set(4, 2, -3); S.add(rim); const back = new THREE.DirectionalLight(0xffe0c0, 2.2); back.position.set(-1, 5, -6); S.add(back);
    this.build(); this.floor();
    this.C = new EffectComposer(R); this.C.addPass(new RenderPass(S, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .55, .5, .82); this.C.addPass(this.bloom); this.C.addPass(new OutputPass());
    this.resize(); addEventListener("resize", () => this.resize()); }
  build(){ const g = this.W = new THREE.Group(), Rr = 1, T = .34, NZ = noiseTex(7, 40);
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xffa62a, roughness: .28, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, emissive: 0xff7a10, emissiveIntensity: .12, envMapIntensity: 1.3, roughnessMap: NZ, bumpMap: NZ, bumpScale: .3 });
    const gold = this.gold = new THREE.MeshStandardMaterial({ color: 0xffd9a0, metalness: 1, roughness: .22, envMapIntensity: 1.4 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(Rr, Rr, T, 128, 1), glass); body.rotation.x = Math.PI / 2; g.add(body);
    for (const z of [T / 2, -T / 2]) { const ri = new THREE.Mesh(new THREE.TorusGeometry(Rr, T * .22, 24, 160), gold); ri.position.z = z; g.add(ri); }
    const face = new THREE.Mesh(new THREE.CircleGeometry(Rr * .93, 128), new THREE.MeshBasicMaterial({ map: dialTex(), color: new THREE.Color(1.15, 1.05, 1) })); face.position.z = T / 2 + .004; g.add(face);
    const PT = pipTex(), rimG = new THREE.TorusGeometry(1, .14, 10, 48); this.pips = [];
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, five = k === 5, s = Rr * (five ? .085 : k % 3 === 0 ? .065 : .048), rr = Rr * .72;
      const p = new THREE.Mesh(new THREE.CircleGeometry(s, 40), new THREE.MeshBasicMaterial({ map: PT, color: five ? new THREE.Color(1.8, 1.5, 1.2) : new THREE.Color(1.15, 1.05, .95) })); p.position.set(Math.sin(a) * rr, Math.cos(a) * rr, T / 2 + .01); g.add(p); this.pips.push(p);
      const r2 = new THREE.Mesh(rimG, gold); r2.scale.setScalar(s * 1.05); r2.position.copy(p.position); g.add(r2); }
    const hand = (len, w, col, z) => { const piv = new THREE.Group(); piv.position.z = T / 2 + z; const m = new THREE.Mesh(new RoundedBoxGeometry(w, len, .03, 3, w * .45), new THREE.MeshBasicMaterial({ color: col })); m.position.y = len / 2 - Rr * .06; piv.add(m); g.add(piv); return piv; };
    this.hm = hand(Rr * .78, Rr * .045, new THREE.Color(1.6, 1.45, 1.25), .05); this.hh = hand(Rr * .52, Rr * .08, new THREE.Color(2.2, 1.2, .45), .035); this.hs = hand(Rr * .84, Rr * .014, new THREE.Color(2.2, 1.1, .4), .065);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(Rr * .07, Rr * .07, .06, 40), gold); cap.rotation.x = Math.PI / 2; cap.position.z = T / 2 + .08; g.add(cap);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(Rr * .07, Rr * .07, Rr * .14, 32), gold); stem.position.y = Rr * 1.16; g.add(stem);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(Rr * .13, Rr * .13, Rr * .14, 40), gold); crown.position.y = Rr * 1.28; g.add(crown);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(Rr * .2, Rr * .035, 16, 64), gold); bow.position.y = Rr * 1.55; g.add(bow);
    const inner = new THREE.PointLight(0xff8a2a, 5, 4, 2); inner.position.set(0, 0, .8); g.add(inner);
    g.position.y = 1.2; this.S.add(g);
    const halo = this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft("255,130,40", .3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(0, 1.3, -1.6); halo.scale.setScalar(4.6); this.S.add(halo); }
  // the floor: a warm pool and gold coins, one lit cluster
  floor(){ const S = this.S, r = rng(21), N = this.low ? 140 : 300, G = new THREE.CylinderGeometry(.05, .05, .012, 20), M = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .55, roughness: .6, emissive: 0x2a1203 }), I = new THREE.InstancedMesh(G, M, N), m = new THREE.Matrix4(), col = new THREE.Color(), win = new THREE.Vector3(1.6, 0, .9);
    for (let i = 0; i < N; i++) { const a = r() * 6.283, d = 1.3 + Math.pow(r(), .8) * 3, sz = .6 + r() * .9, p = new THREE.Vector3(Math.cos(a) * d, .02, Math.sin(a) * d * .75 - .3);
      m.compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .3, 0, (r() - .5) * .3)), new THREE.Vector3(sz, sz, sz)); I.setMatrixAt(i, m); I.setColorAt(i, p.distanceTo(win) < .55 ? col.setRGB(2, 1.5, .9) : col.setHSL(.09, .75, .45 + r() * .2)); } S.add(I);
    const add = (tex, pos, sc) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); q.position.set(...pos); q.scale.set(...sc); q.rotation.x = -Math.PI / 2; S.add(q); };
    add(soft("255,130,40", .6), [0, .004, 0], [4.8, 4.8, 1]); add(soft("255,180,90", .4), [win.x, .006, win.z], [1.3, 1.3, 1]);
    const a0 = new THREE.Vector3(.35, .35, .4), mid = a0.clone().lerp(win, .5).add(new THREE.Vector3(0, .45, 0));
    S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a0, mid, win.clone().setY(.03)), 60, .007, 5, false), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })));
    const st = soft("255,200,140", 1); this.sparks = []; for (let i = 0; i < (this.low ? 30 : 70); i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .3 + r() * .7 })); const a = r() * 6.28, d = 1.3 + r() * 4;
      s.position.set(Math.cos(a) * d, .2 + r() * 3.4, Math.sin(a) * d * .6 - .5); s.userData = { y: s.position.y, sp: .05 + r() * .12, ph: r() * 6 }; s.scale.setScalar(.02 + r() * .045); S.add(s); this.sparks.push(s); } }
  resize(){ const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight; this.R.setSize(w, h, false); this.C.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.bloom.resolution.set(w / 2, h / 2); this.w = w; this.h = h; }
  // set the hands to a local time: h 0-23, m, s (fractional)
  set(h, m, s){ const sec = s, min = m + sec / 60, hr = (h % 12) + min / 60; this.hs.rotation.z = -sec / 60 * Math.PI * 2; this.hm.rotation.z = -min / 60 * Math.PI * 2; this.hh.rotation.z = -hr / 12 * Math.PI * 2; }
  // intro: hands sweep from 12:00 to the real 17:xx, then settle
  sweep(dur){ this.spin = { t0: performance.now(), dur: dur || 2600 }; }
  frame(now, local, mx, my){ now = now || performance.now(); const t = (now - this.t0) / 1000;
    if (local) { if (this.spin) { const k = clamp((now - this.spin.t0) / this.spin.dur, 0, 1), e = ease(k), tot = (local.h % 12) * 3600 + local.m * 60 + local.s, cur = tot * e; this.set(Math.floor(cur / 3600), Math.floor(cur / 60) % 60, cur % 60); if (k >= 1) this.spin = null; }
      else this.set(local.h, local.m, local.s + (local.ms || 0) / 1000); }
    const w = this.w / this.h, mob = w < .9; this.cam.position.set(Math.sin(t * .12) * .5 + (mx || 0) * .6, 2.1 + (my || 0) * .3, mob ? 15.5 : 12.8); this.cam.lookAt(0, mob ? .35 : .5, 0);
    this.W.rotation.y = -.32 + Math.sin(t * .25) * .06 + (mx || 0) * .12; this.W.rotation.x = -.08 + Math.sin(t * .2) * .02; this.W.position.y = 1.2 + Math.sin(t * .6) * .04;
    this.pips[5].material.color.setRGB(1.8 + Math.sin(t * 2.4) * .4, 1.5 + Math.sin(t * 2.4) * .3, 1.2);
    this.sparks.forEach(s => { const u = s.userData; s.position.y = u.y + Math.sin(t * u.sp * 6 + u.ph) * .12; });
    this.C.render(); } }
