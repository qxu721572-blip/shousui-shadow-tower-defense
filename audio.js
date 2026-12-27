/* ============================================================
   audio.js  声音全部现场合成：拨弦（Karplus-Strong）、更鼓、风雪、爆竹
   ============================================================ */
const AU = {
  on: true, ctx: null, lim: {},
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(); this.out = c.createGain(); this.out.gain.value = this.on ? .8 : 0; const cp = c.createDynamicsCompressor(); this.out.connect(cp); cp.connect(c.destination);
    this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .34; this.rev.connect(rg); rg.connect(this.out);
    // 风
    const w = c.createBufferSource(); w.buffer = this.nb; w.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .7; const g = c.createGain(); g.gain.value = .022; w.connect(f); f.connect(g); g.connect(this.out); w.start();
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .09; lg.gain.value = 190; l.connect(lg); lg.connect(f.frequency); l.start(); this.wind = g;
    this.strings = {}; this.next = c.currentTime + .6; this.deg = 5; this.bar = 0;
  },
  mute(v) { this.on = !v; if (this.out) this.out.gain.setTargetAtTime(v ? 0 : .8, this.ctx.currentTime, .05); },
  ok(k, gap) { if (!this.ctx || !this.on || this.ctx.state !== 'running') return false; const t = this.ctx.currentTime; if ((this.lim[k] || 0) > t) return false; this.lim[k] = t + gap; return true; },
  /* 拨弦：每个音高算一次存起来 */
  string(m, damp = .996) {
    const k = m + '_' + damp; if (this.strings[k]) return this.strings[k]; const c = this.ctx, sr = c.sampleRate, f = 440 * 2 ** ((m - 69) / 12), n = Math.round(sr / f), len = sr * 2.4 | 0, b = c.createBuffer(1, len, sr), d = b.getChannelData(0), ring = new Float32Array(n); let p = 0;
    for (let i = 0; i < n; i++) { p = p * .45 + (Math.random() * 2 - 1) * .55; ring[i] = p * (i < n * .5 ? 1 : .7); } let j = 0, y = 0;
    for (let i = 0; i < len; i++) { const a = ring[j], q = ring[(j + 1) % n]; y = (a + q) * .5 * damp; ring[j] = y; d[i] = a * Math.min(1, i / 40) * (1 - i / len); j = (j + 1) % n; } return this.strings[k] = b;
  },
  pluck(m, v = .3, t = 0, damp) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.string(m, damp); const g = c.createGain(); g.gain.value = v; s.connect(g); g.connect(this.out); g.connect(this.rev); s.start(c.currentTime + t); },
  tone(f0, f1, dur, v, type = 'sine', t = 0, wet = false) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), T = c.currentTime + t; o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + dur); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .006); g.gain.exponentialRampToValueAtTime(.0005, T + dur); o.connect(g); g.connect(this.out); if (wet) g.connect(this.rev); o.start(T); o.stop(T + dur + .02); },
  noise(f0, f1, dur, v, q = 1, t = 0, type = 'bandpass', wet = false) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), T = c.currentTime + t; s.buffer = this.nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), T + dur); g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(.0005, T + dur); s.connect(f); f.connect(g); g.connect(this.out); if (wet) g.connect(this.rev); s.start(T, Math.random()); s.stop(T + dur + .02); },
  gong(f, v, t = 0) { for (const [r, a, d] of [[1, 1, 2.8], [1.52, .5, 2.1], [2.03, .4, 1.6], [2.74, .28, 1.1], [3.61, .16, .7]]) this.tone(f * r, f * r * .985, d, v * a, 'sine', t, true); this.noise(1800, 500, .18, v * .35, .8, t); },

  /* 背景：五声音阶的散板，战时加更鼓 */
  music(state) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return; const c = this.ctx, war = state === 'wave'; if (c.currentTime < this.next) return;
    const S = [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81], beat = war ? .36 : .62, r = Math.random;
    this.bar++; const step = [-2, -1, -1, 1, 1, 2, 3][r() * 7 | 0]; this.deg = Math.max(3, Math.min(12, this.deg + step)); if (this.bar % 8 === 0) this.deg = r() < .5 ? 5 : 8;
    const m = S[this.deg]; if (r() < (war ? .72 : .8)) { this.pluck(m, war ? .13 : .16); if (r() < .22) this.pluck(S[Math.min(13, this.deg + 1)], .08, .07); if (r() < .18) this.pluck(m, .07, beat * .5); }
    if (this.bar % 8 === 1) this.pluck(38, .2, 0, .998); if (this.bar % 8 === 5) this.pluck(45, .14, 0, .998);
    if (war) { if (this.bar % 4 === 1) this.tone(92, 46, .34, .26); if (this.bar % 4 === 3) { this.tone(120, 62, .2, .13); } if (this.bar % 8 === 7) this.tone(760, 700, .06, .06, 'triangle'); }
    this.next = c.currentTime + beat * (war ? 1 : [1, 1, 1, 1.5, 2, .5][r() * 6 | 0]);
  },

  watch(w) { if (!this.ok('w', .5)) return; const n = Math.min(5, 1 + (w / 3 | 0)); for (let i = 0; i < n; i++) { this.tone(980, 860, .09, .2, 'triangle', i * .24, true); this.tone(1960, 1700, .05, .07, 'square', i * .24); } this.gong(196, .2, n * .24 + .12); },
  place() { if (!this.ok('p', .05)) return; this.noise(3200, 900, .16, .2, .9); this.pluck(62, .2); }, up(b) { if (!this.ok('u', .05)) return; [62, 66, 69, 74].slice(0, b ? 4 : 3).forEach((m, i) => this.pluck(m + (b ? 12 : 0), .2, i * .07)); }, no() { if (this.ok('n', .1)) this.tone(170, 120, .14, .12, 'triangle'); },
  coin() { if (!this.ok('c', .05)) return; this.tone(1560, 1540, .22, .06, 'sine'); this.tone(2330, 2310, .3, .05, 'sine', .05); }, cut(v, n = 1) { if (!this.ok('k', .035)) return; this.noise(900 + v * 110, 5200, .11, .08, 1.6); const S = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93]; this.pluck(S[Math.min(S.length - 1, n - 1)], .10 + Math.min(.12, n * .01)); },
  ignite() { if (!this.ok('I', .1)) return; this.noise(700, 4200, .22, .2, .8); [69, 74, 81].forEach((m, i) => this.pluck(m, .17, i * .05)); }, rise() { if (this.ok('R', .2)) this.tone(520, 1500, .7, .035, 'sine'); }, burst() { if (!this.ok('F', .12)) return; this.noise(1100, 90, .7, .34, .5, 0, 'lowpass', true); this.tone(110, 42, .3, .22); for (let i = 0; i < 12; i++) this.noise(5200, 3000, .04, .05, 1.2, .25 + Math.random() * .8); }, whoosh() { if (this.ok('h', .2)) this.noise(500, 2600, .3, .22, .9); },
  pop(b) { if (!this.ok('o', .05)) return; this.tone(b ? 260 : 520 + Math.random() * 160, b ? 40 : 130, b ? .9 : .16, b ? .34 : .11, 'sine', 0, true); this.noise(2400, 700, .1, .05); if (b) this.gong(130, .3); },
  fuse() { if (this.ok('f', .1)) this.noise(6000, 7800, .3, .035, 3); }, bang() { if (!this.ok('b', .07)) return; this.noise(1500, 120, .34, .5, .5, 0, 'lowpass', true); this.tone(150, 38, .26, .4); for (let i = 0; i < 6; i++) this.noise(3600, 1500, .05, .16, .8, .05 + Math.random() * .34); },
  crow() { if (!this.ok('r', .5)) return; for (const [f, g, t, d] of [[620, 840, 0, .13], [820, 1080, .15, .15], [1120, 1240, .32, .16], [1240, 640, .48, .5]]) { this.tone(f, g, d, .055, 'sawtooth', t, true); this.tone(f * 1.5, g * 1.5, d, .02, 'triangle', t); } },
  roar(v) { if (!this.ok('a', .3)) return; this.noise(260, 90, 1.0 * v + .2, .55 * v + .1, .8, 0, 'lowpass', true); this.tone(120, 48, .9 * v + .2, .22 * v + .05, 'sawtooth', 0, true); this.tone(127, 52, .9 * v + .2, .16 * v, 'square'); }, boss() { if (!this.ok('B', 1)) return; this.gong(98, .34); this.gong(92, .3, .5); }, leak() { if (!this.ok('l', .1)) return; this.tone(330, 110, .5, .2, 'triangle', 0, true); this.gong(147, .12); },
  snip() { if (this.ok('sn', .09)) this.noise(5200, 7600, .035, .05, 2.4); }, snap() { if (!this.ok('sp', .05)) return; this.noise(6400, 2600, .06, .16, 1.6); this.noise(2200, 900, .16, .05, .8, .05); },
  splash() { if (!this.ok('sl', .08)) return; this.noise(900, 260, .32, .30, .7, 0, 'lowpass', true); for (let i = 0; i < 4; i++) this.tone(420 + Math.random() * 500, 900 + Math.random() * 600, .07, .035, 'sine', .06 + i * .06); },
  blow() { if (!this.ok('x', .5)) return; this.noise(1800, 160, .7, .5, .7, 0, 'lowpass'); this.gong(73, .42, .1); this.tone(55, 41, 3, .22, 'sine', .1); }, light() { if (!this.ok('y', .5)) return; this.noise(900, 5200, .3, .22, .8); [69, 74, 78, 81].forEach((m, i) => this.pluck(m, .18, i * .05)); }, ready() { if (this.ok('z', 1)) { this.pluck(74, .24); this.pluck(81, .2, .12); } }, moth() { if (this.ok('m', .15)) this.noise(700, 900, .14, .07, 6); },
  combo() { if (!this.ok('q', .3)) return;[57, 62, 66, 69, 74, 78].forEach((m, i) => this.pluck(m, .2, i * .045)); this.gong(294, .07); }, gold() { if (!this.ok('g', .3)) return; for (let i = 0; i < 9; i++) this.tone(1300 + i * 210, 1290 + i * 210, .5, .05, 'sine', i * .04, true); this.gong(392, .16); },
  clear() { if (!this.ok('v', .3)) return;[62, 69, 74, 78].forEach((m, i) => this.pluck(m, .2, i * .11)); }, lose() { if (!this.ok('L', 1)) return;[66, 62, 57, 50].forEach((m, i) => this.pluck(m, .26, i * .32, .998)); this.gong(82, .3, 1.2); }, dawn() { if (!this.ok('D', 1)) return; setTimeout(() => this.crow(), 500);[50, 57, 62, 66, 69, 74, 78, 81, 86].forEach((m, i) => this.pluck(m, .22, 1.4 + i * .16, .998)); this.gong(196, .2, 3); for (let i = 0; i < 26; i++) this.noise(3400, 1300, .06, .13, .8, 3.2 + Math.random() * 3); },
};
