// five · the world: a dot-matrix Earth lit by the real sun, a line of light where the sun's clock reads 17:00, a beam over every city whose clock reads 17:xx
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const rng = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, D2R = Math.PI / 180;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, eout = t => 1 - Math.pow(1 - t, 3);
const wrap = d => ((d + 540) % 360) - 180;
// lon 0 faces +z, east is +x, north is +y
export const vec = (lat, lon, r = 1) => new THREE.Vector3(Math.cos(lat * D2R) * Math.sin(lon * D2R) * r, Math.sin(lat * D2R) * r, Math.cos(lat * D2R) * Math.cos(lon * D2R) * r);
function soft(col, a, p = 2.2){ const N = 128, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), g = x.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  for (let i = 0; i <= 20; i++) { const t = i / 20; g.addColorStop(t, `rgba(${col},${(a * Math.pow(1 - t, p)).toFixed(4)})`); } x.fillStyle = g; x.fillRect(0, 0, N, N); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; }
function ringTex(){ const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"); x.strokeStyle = "rgba(255,206,140,1)"; x.lineWidth = 6; x.beginPath(); x.arc(N / 2, N / 2, N / 2 - 8, 0, 7); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export class World {
  constructor(cv, o){ o = o || {}; const low = this.low = !!o.low; this.cv = cv;
    const R = this.R = new THREE.WebGLRenderer({ canvas: cv, antialias: !low, alpha: false, preserveDrawingBuffer: !!o.keep, powerPreference: "high-performance" });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1.25 : 2)); R.setClearColor(0x070605, 1); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    const S = this.S = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(34, 1, .05, 200);
    this.tilt = new THREE.Group(); this.spin = new THREE.Group(); this.tilt.add(this.spin); S.add(this.tilt);
    { const r = rng(3), P = [], C = []; for (let i = 0; i < (low ? 700 : 1600); i++) { const v = new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(40 + r() * 40); P.push(v.x, v.y, v.z); const b = .35 + r() * .65, w = r() < .12; C.push(b, b * (w ? .8 : .92), b * (w ? .55 : .86)); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
      S.add(this.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: .09, vertexColors: true, transparent: true, opacity: .6, depthWrite: false }))); }
    // uSun lives in the globe's own frame, so day and night stay put while the camera turns
    this.U = { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uFive: { value: new THREE.Vector3(1, 0, 0) }, uFC: { value: new THREE.Vector3(0, 0, 1) }, uBand: { value: 1 } };
    this.ocean = new THREE.Mesh(new THREE.SphereGeometry(1, low ? 64 : 128, low ? 48 : 96), new THREE.ShaderMaterial({ uniforms: this.U,
      vertexShader: `varying vec3 vN; varying vec3 vL; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position,1.); vL = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uSun; uniform vec3 uFive; uniform vec3 uFC; uniform float uBand; varying vec3 vN; varying vec3 vL; varying vec3 vV; void main(){ float l = dot(vL, uSun); float day = smoothstep(-.12, .2, l); float f = pow(1. - max(dot(vN, vV), 0.), 3.);
        vec3 c = mix(vec3(.006,.005,.005), vec3(.016,.011,.008), day); float dusk = exp(-pow(l / .14, 2.)); c += vec3(.30,.12,.03) * dusk * .07;
        float b = abs(dot(vL, uFive)); c += vec3(1.,.55,.16) * exp(-pow(b / .03, 2.)) * .16 * uBand * step(0., dot(vL, uFC));
        c += vec3(1.,.62,.25) * f * .11 * (.25 + .75 * day); gl_FragColor = vec4(c, 1.); }` }));
    this.spin.add(this.ocean);
    this.air = new THREE.Mesh(new THREE.SphereGeometry(1.16, 64, 48), new THREE.ShaderMaterial({ uniforms: { uS: { value: new THREE.Vector3(0, 0, 1) } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.); vN = normalize(mat3(modelMatrix) * normal); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uS; varying vec3 vN; varying vec3 vP; void main(){ vec3 v = normalize(cameraPosition - vP); float f = pow(clamp(dot(-vN, v) / .5, 0., 1.), 3.4) * .38; float l = clamp(dot(-vN, uS) * .5 + .6, .22, 1.);
        gl_FragColor = vec4(vec3(1.,.62,.26) * f * l, f * l); }` }));
    this.tilt.add(this.air);
    this.st = { dist: 11.88, shift: 0, lat: 18, beams: 0, pins: 0, band: 1, you: 0, split: 0, off: -28 };
    this.states = {
      intro: { dist: 13.2, shift: 0, lat: 22, off: -110, beams: 0, pins: 0, band: 0, you: 0, split: 0 },
      hero: { dist: 4.29, shift: .22, lat: 22, off: -14, beams: .9, pins: .8, band: 1, you: 0, split: 0 },
      now: { dist: 4.6, shift: -.2, lat: 18, off: -4, beams: 1, pins: 1, band: 1, you: 0, split: 0 },
      spot: { dist: 3.6, shift: .21, lat: 0, off: 0, beams: .2, pins: .4, band: .6, you: 1, split: 0, focus: true },
      day: { dist: 7.4, shift: .24, lat: 14, off: 0, beams: .4, pins: .7, band: 1, you: 0, split: 0, turn: 1 },
      h0: { dist: 3.96, shift: -.2, lat: 20, off: -20, beams: 0, pins: .3, band: .35, you: 0, split: 0 },
      h1: { dist: 3.83, shift: -.2, lat: 20, off: -14, beams: 0, pins: 1, band: .45, you: 0, split: 0 },
      h2: { dist: 3.63, shift: -.2, lat: 20, off: -4, beams: 0, pins: 1, band: 1.4, you: 0, split: 0 },
      h3: { dist: 3.63, shift: -.2, lat: 20, off: -4, beams: .45, pins: 1, band: 1.2, you: 0, split: 1 },
      h4: { dist: 3.76, shift: -.2, lat: 20, off: -4, beams: 1, pins: 1, band: 1.1, you: 0, split: 1 },
      h5: { dist: 4.09, shift: -.2, lat: 20, off: -10, beams: .6, pins: .8, band: 1, you: 0, split: 1 },
      wide: { dist: 6.07, shift: 0, lat: 18, off: -20, beams: .4, pins: .6, band: .8, you: 0, split: 0 },
      close: { dist: 3.83, shift: 0, lat: 22, off: -12, beams: .9, pins: .8, band: 1, you: 0, split: 0 } };
    this.target = "hero"; this.drag = 0; this.dragV = 0; this.tags = []; this.focus = null; this.cities = []; this.introT = null; this.last = performance.now(); this.t0 = this.last; this.lonView = 0; this.five = 0; this.sunLL = { lat: 0, lon: 0 };
    this.C = new EffectComposer(R); this.C.addPass(new RenderPass(S, this.cam)); if (!low) { this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .6, .5, .78); this.C.addPass(this.bloom); } this.C.addPass(new OutputPass());
    this.buildBand(); this.resize(); addEventListener("resize", () => this.resize()); }
  // land dots, lit by the sun: warm by day, a few lights by night
  setEarth(E){ const N = this.low ? 22000 : 52000, ga = Math.PI * (3 - Math.sqrt(5)), P = [], A = [], r = rng(5);
    for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, lat = Math.asin(y) / D2R, lon = ((ga * i / D2R) % 360 + 540) % 360 - 180; if (!E.cell(lat, lon)) continue; const v = vec(lat, lon, 1.002); P.push(v.x, v.y, v.z); A.push(r() < .14 ? r() : 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aCity", new THREE.Float32BufferAttribute(A, 1));
    this.dots = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: Object.assign({ uSize: { value: this.low ? 2.6 : 2.4 }, uPR: { value: this.R.getPixelRatio() } }, this.U), transparent: true, depthWrite: false,
      vertexShader: `attribute float aCity; uniform float uSize, uPR, uTime, uBand; uniform vec3 uSun, uFive, uFC; varying float vA; varying vec3 vC; void main(){ vec4 w = modelMatrix * vec4(position,1.); vec3 n = normalize(w.xyz); vec3 v = normalize(cameraPosition - w.xyz); vec3 p = normalize(position);
        float face = dot(n, v); float l = dot(p, uSun); float day = smoothstep(-.1, .25, l); float b = exp(-pow(dot(p, uFive) / .05, 2.)) * uBand * step(0., dot(p, uFC));
        vec3 night = vec3(.24,.2,.22); vec3 lit = vec3(.86,.74,.6); vec3 c = mix(night, lit, day); c = mix(c, vec3(1.25,.78,.34), clamp(b, 0., 1.));
        float city = aCity * (1. - day) * step(.001, aCity); c += vec3(1.,.6,.25) * city * 1.4;
        vA = smoothstep(.0, .25, face) * (.34 + .5 * day + .5 * b + city * .8); vC = c; vec4 mv = viewMatrix * w; gl_PointSize = uSize * uPR * (1. + b * .6 + city * .3) * (3.2 / -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); if (d > .5) discard; float a = smoothstep(.5, .2, d); gl_FragColor = vec4(vC, a * vA); }` }));
    this.spin.add(this.dots); }
  // the five o'clock line: a meridian of light, pole to pole
  buildBand(){ const G = this.bandG = new THREE.Group(); this.spin.add(G); const P = []; for (let lat = -88; lat <= 88; lat += 1) { const v = vec(lat, 0, 1.006); P.push(v.x, v.y, v.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    this.bandLine = new THREE.Line(g, new THREE.ShaderMaterial({ uniforms: { uOp: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying float vF; void main(){ vec4 w = modelMatrix * vec4(position,1.); vF = smoothstep(.0, .35, dot(normalize(w.xyz), normalize(cameraPosition - w.xyz))) * (1. - pow(abs(position.y), 6.)); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uOp; varying float vF; void main(){ gl_FragColor = vec4(vec3(1.4,.95,.5) * vF * uOp, 1.); }` })); G.add(this.bandLine);
    // sparks riding up the line
    const r = rng(11), N = this.low ? 60 : 140; this.sparks = []; const st = soft("255,210,150", 1, 1.6);
    for (let i = 0; i < N; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.userData = { ph: r(), sp: .02 + r() * .05, dl: (r() - .5) * 3.2, h: r() * .05, sz: .012 + r() * .02 }; G.add(s); this.sparks.push(s); } }
  // the cities: a soft point for each, a beam and a label where it's 17:xx
  setCities(list){ this.cities = list; if (this.pinG) this.spin.remove(this.pinG); const G = this.pinG = new THREE.Group(); this.spin.add(G);
    const dotT = soft("255,226,180", 1, 1.4), mk = five => { const g = new THREE.BufferGeometry(), P = []; list.forEach(c => { if (!!c.five !== five) return; const v = vec(c.lat, c.lon, 1.008); P.push(v.x, v.y, v.z); });
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: dotT, size: five ? .2 : .1, color: five ? 0xffd9a0 : 0xa8957c, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })); G.add(p); return p; };
    this.pinPts = mk(false); this.pinFive = mk(true);
    const bm = this.beamM = new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); const bgeo = new THREE.CylinderGeometry(.0028, .007, 1, 6, 1, true); bgeo.translate(0, .5, 0);
    this.beams = []; list.forEach((c, i) => { if (!c.five) return; const b = new THREE.Mesh(bgeo, bm), p = vec(c.lat, c.lon, 1.004); b.position.copy(p); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize()); b.userData.h = .22 + (i * 37 % 10) / 10 * .2; b.scale.set(1, .0001, 1); G.add(b); this.beams.push(b); });
    const rT = ringTex(); this.rings = this.beams.map((b, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.position.copy(b.position); m.lookAt(b.position.clone().multiplyScalar(2)); m.userData.ph = i * .37; G.add(m); return m; }); }
  // the sun and the five o'clock longitude, from real time
  setTime(sunLL, fiveLon){ this.sunLL = sunLL; this.five = fiveLon; this.U.uSun.value.copy(vec(sunLL.lat, sunLL.lon)); this.U.uFive.value.copy(vec(0, fiveLon + 90)); this.U.uFC.value.copy(vec(0, fiveLon)); this.bandG.rotation.y = fiveLon * D2R; }
  setYou(s){ if (!this.you) { const G = this.you = new THREE.Group(); this.spin.add(G); const bgeo = new THREE.CylinderGeometry(.003, .008, 1, 8, 1, true); bgeo.translate(0, .5, 0);
      G.userData.beam = new THREE.Mesh(bgeo, new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      G.userData.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft("255,200,130", 1, 1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      G.userData.core = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft("255,255,255", 1, .8), transparent: true, depthWrite: false, opacity: 0 }));
      const rT = ringTex(); G.userData.rings = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.userData.ph = i / 3; G.add(m); return m; });
      G.add(G.userData.beam, G.userData.glow, G.userData.core); }
    const G = this.you, p = vec(s.lat, s.lon, 1.004); G.userData.beam.position.copy(p); G.userData.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize());
    G.userData.glow.position.copy(vec(s.lat, s.lon, 1.012)); G.userData.core.position.copy(vec(s.lat, s.lon, 1.012)); G.userData.rings.forEach(m => { m.position.copy(p); m.lookAt(p.clone().multiplyScalar(2)); });
    this.focus = { lat: s.lat, lon: s.lon }; this.youT = 0; }
  resize(){ const w = innerWidth, h = innerHeight; this.R.setSize(w, h, false); this.C.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h; if (this.bloom) this.bloom.resolution.set(w / 2, h / 2); }
  go(n){ if (this.states[n]) this.target = n; }
  intro(t){ this.introT = t; }
  frame(now){ now = now || performance.now(); const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; const time = (now - this.t0) / 1000; this.U.uTime.value = time;
    let S = this.states[this.target]; if (S.focus && !this.focus) S = this.states.hero; let k = 1 - Math.pow(.03, dt);
    if (this.introT != null) { const t = this.introT, a = this.states.intro, b = this.states.hero, m = ease(clamp((t - .1) / .9, 0, 1)); S = Object.assign({}, b, { dist: lerp(a.dist, b.dist, m), off: lerp(a.off, b.off, m), shift: lerp(0, b.shift, ease(clamp((t - .7) / .3, 0, 1))), lat: lerp(a.lat, b.lat, m), band: clamp((t - .3) / .2, 0, 1), beams: t > .72 ? b.beams : 0, pins: t > .6 ? b.pins : 0 }); k = 1; }
    const st = this.st, mob = this.w <= 820;
    ["dist", "shift", "beams", "pins", "band", "you", "split", "off"].forEach(n => { st[n] = lerp(st[n], n === "shift" && mob ? 0 : S[n], k); });
    // the view follows the five o'clock line; a spot pulls it away; the day section turns the whole globe
    let want = this.five + st.off + Math.sin(time * .07) * 4; if (S.turn) want = this.five + time * 8;
    if (S.focus && this.focus) { want = this.focus.lon; st.lat = lerp(st.lat, this.focus.lat * .85, k); } else st.lat = lerp(st.lat, S.lat, k);
    this.lonView += wrap(want - this.lonView) * (this.introT != null ? 1 : k);
    if (!this.dragging) { this.drag += this.dragV * dt; this.dragV *= Math.pow(.04, dt); this.drag *= Math.pow(.5, dt * .25); }
    this.spin.rotation.y = -(this.lonView - this.drag) * D2R; this.tilt.rotation.x = st.lat * D2R;
    this.tilt.updateMatrixWorld(); const sw = this.U.uSun.value.clone().applyMatrix4(new THREE.Matrix4().extractRotation(this.spin.matrixWorld)); this.air.material.uniforms.uS.value.copy(sw);
    const dist = st.dist * (mob ? 1.35 : 1); this.cam.position.set(0, 0, dist); this.cam.lookAt(0, 0, 0); this.cam.setViewOffset(this.w, this.h, -st.shift * this.w, mob ? -this.h * .08 : 0, this.w, this.h);
    this.stars.rotation.y = time * .004; this.U.uBand.value = st.band; this.bandLine.material.uniforms.uOp.value = Math.min(1.2, st.band);
    this.sparks.forEach(s => { const u = s.userData, f = (u.ph + time * u.sp) % 1, lat = lerp(-70, 75, f), p = vec(lat, u.dl, 1.008 + u.h + f * .03); s.position.copy(p); s.scale.setScalar(u.sz); s.material.opacity = Math.sin(f * Math.PI) * .9 * Math.min(1, st.band); });
    if (this.pinPts) { this.pinPts.material.opacity = st.pins * .7 * (1 - .5 * st.split); this.pinFive.material.opacity = st.pins * (1 + .5 * st.split) * (.8 + .2 * Math.sin(time * 3)); const bk = st.beams; this.beamM.opacity = .85 * bk;
      const cp = this.cam.position, wp = new THREE.Vector3(); this.beams.forEach((b, i) => { const pulse = .78 + .22 * Math.sin(time * 2.2 + i); b.getWorldPosition(wp); const face = wp.clone().normalize().dot(cp.clone().sub(wp).normalize()); b.visible = face > .3; b.scale.set(1, Math.max(.0001, b.userData.h * bk * pulse * clamp((face - .3) / .3, 0, 1)), 1); });
      this.rings.forEach(m => { const f = (time * .5 + m.userData.ph) % 1; m.scale.setScalar(.01 + f * .08); m.material.opacity = (1 - f) * .7 * bk; }); }
    if (this.you) { const G = this.you, u = G.userData; this.youT = Math.min(1, (this.youT || 0) + dt * .8); const y = st.you * eout(this.youT);
      u.beam.material.opacity = .9 * y; u.beam.scale.set(1, .0001 + .42 * y, 1); u.glow.material.opacity = .9 * y; u.glow.scale.setScalar(.12 + .02 * Math.sin(time * 3)); u.core.material.opacity = y; u.core.scale.setScalar(.018);
      u.rings.forEach(m => { const f = (time * .45 + m.userData.ph) % 1; m.scale.setScalar(.01 + f * .16); m.material.opacity = (1 - f) * .8 * y; }); }
    this.placeTags(); this.C.render(); }
  setTags(list){ const box = document.getElementById("tags"); if (!box) return; box.innerHTML = ""; this.tags = list.map(t => { const el = document.createElement("div"); el.className = "tag" + (t.you ? " you" : ""); el.innerHTML = t.html; box.appendChild(el); return Object.assign({ el, v: vec(t.lat, t.lon, 1.01) }, t); }); }
  updTag(i, html){ const t = this.tags[i]; if (t) t.el.innerHTML = html; }
  placeTags(){ if (!this.tags.length) return; this.S.updateMatrixWorld(); const cp = this.cam.position, show = this.tagsOn !== false && this.introT == null;
    for (const t of this.tags) { const w = t.v.clone().applyMatrix4(this.spin.matrixWorld), face = w.clone().normalize().dot(cp.clone().sub(w).normalize()), p = w.clone().project(this.cam);
      const on = show && face > .3 && (!t.you || this.st.you > .5) && (t.you || !this.st.you || this.st.you < .5);
      t.el.style.opacity = on ? Math.min(1, (face - .3) / .25) : 0; t.el.style.transform = `translate(${((p.x + 1) / 2 * this.w).toFixed(1)}px,${((1 - p.y) / 2 * this.h).toFixed(1)}px)`; } }
  snapshot(){ this.C.render(); return this.cv.toDataURL("image/png"); } }
