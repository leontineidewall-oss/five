// five · sound, written in code. No files: a watch tick is a short filtered click, the hour is five struck bells, the bed is a warm low chord, a payout is a glass chime.
export class Score {
  constructor(){ this.on = (() => { try { return localStorage.getItem("five:snd") !== "off"; } catch (e) { return true; } })(); this.ctx = null; this.bedOn = null; }
  wake(){ if (this.ctx || !this.on) return !!this.ctx; try { const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C(); } catch (e) { return false; }
    const c = this.ctx; this.out = c.createGain(); this.out.gain.value = .9; const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination); this.verb = this.reverb(3.6); return true; }
  toggle(){ this.on = !this.on; try { localStorage.setItem("five:snd", this.on ? "on" : "off"); } catch (e) {} if (!this.on && this.ctx) { this.ctx.close(); this.ctx = null; this.bedOn = null; } return this.on; }
  get t(){ return this.ctx ? this.ctx.currentTime : 0; }
  reverb(sec){ const c = this.ctx, n = c.sampleRate * sec, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    const v = c.createConvolver(); v.buffer = b; const wet = c.createGain(); wet.gain.value = .34; v.connect(wet); wet.connect(this.out); const o = c.createGain(); o.connect(v); o.connect(this.out); return o; }
  env(g, t, a, peak, d){ g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  tone(f, t, peak, d, type, a, dest){ const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type || "sine"; o.frequency.value = f; this.env(g, t, a || .003, peak, d); o.connect(g); g.connect(dest || this.verb); o.start(t); o.stop(t + d + .1); return o; }
  // a watch tick: a tiny click through a band-pass
  click(t, k){ const c = this.ctx, n = c.sampleRate * .02, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 8);
    const s = c.createBufferSource(); s.buffer = b; const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3200 + Math.random() * 600; bp.Q.value = 6; const g = c.createGain(); g.gain.value = .5 * (k || 1); s.connect(bp); bp.connect(g); g.connect(this.verb); s.start(t); }
  // a struck bell: a few inharmonic partials, long decay
  bell(f, t, k){ [[1, 1], [2.01, .5], [2.74, .32], [4.07, .18], [.5, .4]].forEach(([m, a]) => this.tone(f * m, t, .05 * a * (k || 1), 3.4 / Math.sqrt(m), "sine", .004)); }
  cue(name, at){ if (!this.ctx) return; const t = Math.max(this.t, at == null ? this.t : at);
    if (name === "ticks") { for (let i = 0; i < 8; i++) this.click(t + i * .5, i % 2 ? .6 : 1); }
    if (name === "five") { for (let i = 0; i < 5; i++) this.bell(392, t + i * 1.05, 1 - i * .06); }
    if (name === "pay") { [1568, 2093, 2637].forEach((f, i) => this.tone(f, t + i * .06, .04, 1.6)); this.tone(1046.5, t, .05, 2.2); }
    if (name === "tick") this.click(t, .8);
    if (name === "pin") { this.tone(1318.5, t, .05, 1.2); this.tone(1975.5, t + .08, .03, 1); } }
  // the bed: a warm low chord that breathes, and a watch ticking far away
  bed(at, rise){ if (!this.ctx || this.bedOn) return; const c = this.ctx, t = at || this.t, g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + (rise || 6));
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.connect(g); g.connect(this.verb);
    const os = [98, 146.83, 196, 246.94, 293.66].map((f, i) => { const o = c.createOscillator(); o.type = i % 2 ? "triangle" : "sine"; o.frequency.value = f; o.detune.value = (i - 2) * 4; const og = c.createGain(); og.gain.value = .5 / (i + 1);
      const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .05 + i * .013; lg.gain.value = .25 / (i + 1); l.connect(lg); lg.connect(og.gain); l.start(t); o.connect(og); og.connect(lp); o.start(t); return o; });
    this.bedOn = { os };
    const tk = () => { if (!this.ctx || !this.bedOn) return; this.click(this.t + .01, .12); setTimeout(tk, 1000); }; setTimeout(tk, 2000); } }
