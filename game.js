/* ============================================================
   game.js  玩法：灯、影子命中、叠影、祟的行为、波次与年礼
   ============================================================ */
const ART = {}, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const HMIN = 3.9, HMAX = 8.6, FOOT = .22, NSRC = 17;   // 光源槽位：0 手里的灯 1 月亮 2-4 石灯 5-7 烟花 8-11 马灯 12-13 荡灯时的残影 14-16 河灯

const lpx = () => W.lamp.p.x;
const cn = n => Lang.now === 'en' ? '' + n : n < 10 ? NUM[n - 1] : n < 20 ? '十' + (n % 10 ? NUM[n % 10 - 1] : '') : n < 100 ? NUM[(n / 10 | 0) - 1] + '十' + (n % 10 ? NUM[n % 10 - 1] : '') : '' + n;

const G = {
  state: 'title', diff: 'norm', paused: false, speed: 1, time: 0,
  life: 20, coin: 0, wave: 0, inWave: false, queue: [], towers: [], foes: [], gifts: {}, seen: {}, combos: {}, pack: 1,
  ult: 0, ultT: 0, flame: 1, lampH: 5.4, tgt: { x: -3, z: 1 }, hold: false, follow: false, keys: {}, stillT: 0, grab: null,
  map: 0, ev: '', swing: { n: 0, t: -9 }, src: [], boats: [null, null, null], boatT: 1, fires: [], fireQ: [], stop: 0, wind: null,
  auto: true, idle: 9, sway: null,
  sel: null, placing: null, ghost: null, open: [1, 0, 0], openT: [1, 0, 0], bombs: [], burns: [], uid: 1, dawnT: 0, endless: false,
  stats: { kills: 0, sweeps: 0, sweepDmg: 0, dmg: 0, blasts: 0, chain: 0, stones: 0, splash: 0 },

  /* ---------- 准备 ---------- */
  initArt() {
    for (const id of TORDER) if (id !== 'mine') ART[id] = this.dress(buildPapercut(id, TOWERS[id].col)); Cut.load(); this.makeMine();
  },
  dress(a) { const t = a.tex = new THREE.DataTexture(a.mask.data, a.mask.w, a.mask.h); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; a.ptex = new THREE.CanvasTexture(a.paint); a.ptex.anisotropy = 8; return a; },
  /* 换上玩家剪的那一张；已经立在院子里的也换成新花样 */
  makeMine() {
    if (!Cut.has()) return; const b = Cut.bake(Cut.pat); if (!b) { Cut.pat = null; return; } Cut.stat = b.s; Cut.sync(); const old = ART.mine; ART.mine = this.dress(b.art); if (old) { old.tex.dispose(); old.ptex.dispose(); }
    for (const t of this.towers) if (t.id === 'mine') { this.disposeTower(t); t.v = this.mkVisual('mine'); this.fit(t); t.rgb = null; t.glow = 1.2; }
  },
  loadMap(i) { this.map = i; if (W.map === i && this.lanes) return; W.setMap(i); this.initLanes(); },
  initLanes() {
    this.lanes = MAPS[this.map].lanes.map(p => {
      const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal'), n = 360, len = c.getLength(), P = [];
      for (let i = 0; i <= n; i++) { const a = c.getPointAt(i / n), b = c.getTangentAt(i / n); P.push([a.x, a.z, b.x, b.z]); }
      return { len, n, P };
    });
    W.drawLanes(this.lanes.map(l => l.P)); this.bakeOpen();
  },
  bakeOpen() { W.bake(this.open.map(v => .43 + .57 * v)); },
  at(lane, s) { const L = this.lanes[lane], f = clamp(s / L.len, 0, 1) * L.n, i = Math.min(L.n - 1, f | 0), u = f - i, a = L.P[i], b = L.P[i + 1]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), a[2], a[3]]; },

  reset(diff, map = this.map) {
    const d = DIFF[diff]; this.diff = diff; this.clear(); this.loadMap(map); for (const s of W.stones) s.lit = s.cd = s.dw = 0;
    Object.assign(this, { state: 'prep', life: d.life, maxLife: d.life, coin: Math.round(155 * d.coin), wave: 0, inWave: false, queue: [], gifts: {}, seen: {}, combos: {}, pack: 1, ult: 0, ultT: 0, flame: 1, open: [1, 0, 0], openT: [1, 0, 0], boats: [null, null, null], boatT: 1, dawnT: 0, endless: false, speed: 1, paused: false, lampH: 5.4, idle: 9, sway: null, ev: '', swing: { n: 0, t: -9 }, fires: [], fireQ: [], stop: 0, wind: null });
    this.stats = { kills: 0, sweeps: 0, sweepDmg: 0, dmg: 0, blasts: 0, chain: 0, stones: 0, splash: 0 }; this.tgt = { x: -3, z: 1 }; W.U.uDawn.value = 0; this.bakeOpen(); UI.refresh(true);
  },
  clear() { for (const t of this.towers) this.disposeTower(t); this.towers = []; this.foes = []; this.bombs = []; this.burns = []; W.parts.length = 0; this.select(null); this.stopPlace(); },
  serialize() { return { v: 1, map: this.map, ev: this.ev, diff: this.diff, life: this.life, coin: this.coin, wave: this.wave, gifts: this.gifts, seen: this.seen, combos: this.combos, pack: this.pack, ult: this.ult, endless: this.endless, stats: this.stats, towers: this.towers.map(t => [t.id, +t.x.toFixed(2), +t.z.toFixed(2), t.lv, t.br, t.spent]) }; },
  restore(s) {
    this.reset(s.diff, s.map || 0); s.stats = { chain: 0, stones: 0, splash: 0, ...s.stats }; s.towers = s.towers.filter(t => t[0] !== 'mine' || Cut.has()); Object.assign(this, { ev: s.ev || '', life: s.life, coin: s.coin, wave: s.wave, gifts: s.gifts, seen: s.seen, combos: s.combos, pack: s.pack, ult: s.ult, endless: s.endless, stats: s.stats });
    this.open = this.openT = this.lanesFor(this.wave); this.bakeOpen(); for (const [id, x0, z0, lv, br, sp] of s.towers) { let x = x0, z = z0; if (this.canPlace(x, z)) for (let k = 1; k < 160; k++) { const a = k * 2.4, q = .13 * Math.sqrt(k) * 1.6; if (!this.canPlace(x0 + Math.cos(a) * q, z0 + Math.sin(a) * q)) { x = x0 + Math.cos(a) * q; z = z0 + Math.sin(a) * q; break; } } const t = this.addTower(id, x, z); t.lv = lv; t.br = br; t.spent = sp; this.fit(t); } UI.refresh(true);
  },
  lanesFor(w) { return [1, w >= 3 ? 1 : 0, w >= 9 ? 1 : 0]; },

  /* ---------- 剪纸 ---------- */
  mkVisual(id) {
    const a = ART[id], T = TOWERS[id], g = new THREE.PlaneGeometry(a.w, a.h, 1, 10); g.translate(0, a.h / 2, 0);
    const o = new THREE.Group(), p = new THREE.Mesh(g, W.puppetMat(a, T.col)), geo = new Geo();
    geo.add(new THREE.SphereGeometry(.42, 12, 6, 0, TAU, 0, Math.PI / 2), '#dfe8fb', m4(0, -.02, 0, 0, 0, 0, 1.15, .28, .85)); geo.cyl(.2, .26, .09, '#5d2319', m4(0, .1, 0), 0, 8);
    const base = new THREE.Mesh(geo.done(), W._baseMat || (W._baseMat = W.solidMat(false))); o.add(p, base); p.position.y = .08;
    const mk = () => { const s = new THREE.Mesh(W.shadowGeo(), W.shadowMat(a, T.col)); s.frustumCulled = false; s.renderOrder = 3; W.scene.add(s); return s; };
    W.scene.add(o); return { o, p, sh: mk(), ex: [], mk, pips: [] };
  },
  addTower(id, x, z) {
    const t = { uid: this.uid++, id, def: TOWERS[id], x, z, lv: 0, br: -1, spent: TOWERS[id].cost, cd: 1.2, stun: 0, pulse: 0, glow: 1, v: this.mkVisual(id), L: Array.from({ length: NSRC }, () => ({})), cover: 0, yaw: 0, ox: Math.random() * 6 };
    this.towers.push(t); this.fit(t); return t;
  },
  fit(t) {                                                   // 等级决定大小
    const a = ART[t.id], tier = t.br >= 0 ? 3 : t.lv; let k = LV.size[tier] * (this.gifts.tall ? 1.12 : 1); if (t.id === 'carp' && t.br === 1) k *= 1.4; if (t.id === 'mine' && t.br === 1) k *= 1.3;
    t.k = k; t.w = a.w * k; t.h = a.h * k; t.v.p.scale.setScalar(k); t.v.p.material.uniforms.uGold.value = tier / 3;
    const n = tier; while (t.v.pips.length < n) { const m = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), G._pipM || (G._pipM = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(2.2,1.35,.35,1.); }' }))); t.v.o.add(m); t.v.pips.push(m); }
    t.v.pips.forEach((m, i) => m.position.set((i - (n - 1) / 2) * .19, .12, .42));
  },
  disposeTower(t) { W.scene.remove(t.v.o, t.v.sh); for (const m of t.v.ex) if (m) { W.scene.remove(m); m.material.dispose(); } t.v.p.geometry.dispose(); t.v.p.material.dispose(); t.v.sh.material.dispose(); },
  tier(t) { return t.br >= 0 ? 3 : t.lv; },
  upCost(t) { const n = this.tier(t) + 1; return n > 3 ? 0 : Math.round(t.def.cost * LV.cost[n] * (this.gifts.thrift ? .78 : 1)); },
  sellOf(t) { return Math.round(t.spent * .7); },
  canPlace(x, z, self) {
    if (Math.abs(x) > 13.4 || z < -7.5 || z > 8.1) return say('出了院子', 'Outside the yard');
    const M = MAPS[this.map], kp = M.keep(x, z); if (kp) return kp; for (const s of M.stones) if (Math.hypot(s[0] - x, s[1] - z) < .95) return say('这里立着石灯', 'A stone lantern stands here');
    for (const L of this.lanes) for (let i = 0; i <= L.n; i += 3) if (Math.hypot(L.P[i][0] - x, L.P[i][1] - z) < 1.28) return say('石径要留给祟走', 'Leave the stone path open for the Sui');
    for (const b of M.blocks) if (Math.hypot(b[0] - x, b[1] - z) < b[2]) return say('这里有东西挡着', 'Something is in the way');
    for (const t of this.towers) if (t !== self && Math.hypot(t.x - x, t.z - z) < 1.05) return say('离另一张剪纸太近', 'Too close to another paper-cut');
    return '';
  },
  startPlace(id, move) {
    if (id === 'mine' && !Cut.has()) { Shop.open(); return; }
    this.stopPlace(); this.select(null); if (!move && this.coin < TOWERS[id].cost) { UI.toast(say('铜钱不够', 'Not enough coins')); AU.no(); return; }
    if (!move && TOWERS[id].max && this.towers.filter(t => t.id === id).length >= TOWERS[id].max) { UI.toast(say(`满院最多${NUM[TOWERS[id].max - 1]}盏马灯`, `Up to ${TOWERS[id].max} Horse Lamps per yard`)); AU.no(); return; }
    this.placing = { id, move }; const v = this.mkVisual(id); this.ghost = { id, v, x: 0, z: 0, ok: false, on: false }; v.p.material.uniforms.uGhost.value = 1; v.sh.material.uniforms.uGhost.value = 1; v.o.visible = v.sh.visible = false;
    const k = (move ? move.k : this.gifts.tall ? 1.12 : 1); v.p.scale.setScalar(k); this.ghost.w = ART[id].w * k; this.ghost.h = ART[id].h * k; if (move) { move.v.o.visible = move.v.sh.visible = false; } UI.refresh();
  },
  stopPlace() { if (!this.placing) return; const m = this.placing.move; if (m) { m.v.o.visible = m.v.sh.visible = true; } const v = this.ghost.v; W.scene.remove(v.o, v.sh); v.p.material.dispose(); v.sh.material.dispose(); this.placing = this.ghost = null; UI.refresh(); },
  moveGhost(x, z) { const g = this.ghost; if (!g) return; g.x = x; g.z = z; g.on = true; g.why = this.canPlace(x, z, this.placing.move); g.ok = !g.why; g.v.o.visible = g.v.sh.visible = true; },
  commitPlace(keep) {
    const g = this.ghost, p = this.placing; if (!g || !g.on) return false; if (!g.ok) { UI.toast(g.why); AU.no(); return false; }
    if (p.move) { const t = p.move; t.x = g.x; t.z = g.z; t.glow = 1; this.stopPlace(); AU.place(); this.puff(t.x, t.z); return true; }
    const T = TOWERS[p.id]; if (this.coin < T.cost) { UI.toast(say('铜钱不够', 'Not enough coins')); return false; }
    this.coin -= T.cost; const t = this.addTower(p.id, g.x, g.z); AU.place(); this.puff(t.x, t.z); const id = p.id; this.stopPlace(); if (keep && this.coin >= T.cost && !(T.max && this.towers.filter(q => q.id === id).length >= T.max)) this.startPlace(id); UI.tut('placed'); UI.refresh(); return true;
  },
  upgrade(t, br) {
    const c = this.upCost(t); if (!c) return; if (this.coin < c) { UI.toast(say('铜钱不够', 'Not enough coins')); AU.no(); return; }
    this.coin -= c; t.spent += c; if (t.lv < 2) t.lv++; else t.br = br; this.fit(t); t.glow = 1.6; t.pulse = 1; AU.up(t.br >= 0);
    for (let i = 0; i < 26; i++) W.spark({ x: t.x, y: .3 + Math.random() * t.h, z: t.z, vx: (Math.random() - .5) * 3, vy: 1 + Math.random() * 2.4, vz: (Math.random() - .5) * 3, g: 2, s: .14, life: .9, c: [2.2, 1.3, .35] });
    if (t.br >= 0) { W.spark({ k: 2, x: t.x, y: .3, z: t.z, s: .5, s1: 7, life: .7, c: [1.6, .9, .2] }); UI.float(t.x, t.h + .6, t.z, say('点睛 · ', 'Awakened · ') + t.def.up[br].n, 'big'); } UI.refresh();
  },
  sell(t) { this.coin += this.sellOf(t); this.towers.splice(this.towers.indexOf(t), 1); this.disposeTower(t); this.select(null); AU.coin(); for (let i = 0; i < 18; i++) W.spark({ k: 1, x: t.x, y: .4 + Math.random() * 1.4, z: t.z, vx: (Math.random() - .5) * 4, vy: 2 * Math.random(), vz: (Math.random() - .5) * 4, g: 3, s: .14, life: 1.3, vf: 9, vr: 3, c: [.8, .10, .06] }); UI.refresh(); },
  select(t) { this.sel = t; UI.panel(t); },
  puff(x, z) { for (let i = 0; i < 16; i++) { const a = Math.random() * TAU; W.spark({ x: x + Math.cos(a) * .3, y: .1, z: z + Math.sin(a) * .3, vx: Math.cos(a) * 2.4, vy: 1 + Math.random(), vz: Math.sin(a) * 2.4, g: 5, s: .16, life: .6, k: 1, c: [.75, .80, .95], a: .8 }); } },

  /* ---------- 影子几何：和着色器用同一套算式 ---------- */
  project(t, L, o, str) {
    let dx = L.x - t.x, dz = L.z - t.z; const d = Math.max(.02, Math.hypot(dx, dz)); dx /= d; dz /= d;
    const h = t.h, ly = Math.max(L.y, h * 1.3, h + h * d / 8.6), len = h * d / (ly - h);
    let den = 1.3 * Math.sqrt(h / Math.max(len, .01)) * (1 - .55 * clamp((d - 9) / 10, 0, 1)); den = clamp(den, this.gifts.floor ? .6 : .35, 1.3) * str;
    o.on = true; o.lx = L.x; o.ly = ly; o.lz = L.z; o.nx = dx; o.nz = dz; o.d = d; o.den = den; o.len = len; return o;
  },
  hit(t, o, x, z) {
    const a = x - o.lx, b = z - o.lz, dn = a * o.nx + b * o.nz; if (dn > -o.d) return false;
    const k = -o.d / dn, py = o.ly * (1 - k), v = py / t.h; if (v >= 1) return false;
    const u = ((o.lx + a * k - t.x) * o.nz - (o.lz + b * k - t.z) * o.nx) / t.w + .5; if (u < 0 || u >= 1) return false;
    const m = ART[t.id].hit; return m.d[(v * m.h | 0) * m.w + (u * m.w | 0)] === 1;
  },
  covers(t, o, f) { if (!o.on) return false; const r = FOOT * f.r; return this.hit(t, o, f.x, f.z) || this.hit(t, o, f.x + r, f.z) || this.hit(t, o, f.x - r, f.z) || this.hit(t, o, f.x, f.z + r) || this.hit(t, o, f.x, f.z - r); },

  /* ---------- 波次 ---------- */
  waveDef(w) {
    if (w < WAVES.length) return WAVES[w];
    const r = mulberry(w * 77 + 5), out = [], k = w - 14, pool = ['imp', 'dash', 'brute', 'glow', 'para', 'tri', 'moth'];
    for (let i = 0; i < 5; i++) { const id = pool[r() * pool.length | 0]; const n = { imp: 16, dash: 12, brute: 6, glow: 5, para: 8, tri: 6, moth: 10 }[id]; out.push([id, Math.round(n * (1 + k * .06)), { imp: .7, dash: .5, brute: 1.8, glow: 2, para: 1.1, tri: 1.5, moth: .4 }[id], r() * 3 | 0, r() * 14]); }
    if (k % 5 === 0) out.push(['nian', 1, 1, r() * 2 | 0, 3]); return out;
  },
  startWave() {
    if (this.state !== 'prep' || this.inWave) return; this.select(null); this.stopPlace(); this.state = 'wave'; this.inWave = true; this.waveT = 0;
    this.queue = []; for (const [id, n, gap, lane, dly] of this.waveDef(this.wave)) for (let i = 0; i < n; i++) this.queue.push({ id, lane, t: dly + i * gap }); this.queue.sort((a, b) => a.t - b.t);
    this.fireQ = []; if (this.ev === 'fire') for (let t = 2.5; t < 90; t += 3.5) this.fireQ.push(t); if (this.gifts.fire) this.fireQ.push(5, 13, 21); this.fireQ.sort((a, b) => a - b);
    if (this.ev === 'gold') for (let i = 0; i < (this.wave > 7 ? 2 : 1); i++) { const op = this.lanesFor(this.wave).map((v, i) => v ? i : -1).filter(v => v >= 0); this.queue.push({ id: 'thief', lane: op[Math.random() * op.length | 0], t: 6 + i * 9 + Math.random() * 5 }); this.queue.sort((a, b) => a.t - b.t); }
    this.wind = this.ev === 'wind' ? { a: Math.random() * TAU, g: 3, x: 0, z: 0 } : null; for (const s of W.stones) s.cd = 0;
    if (this.gifts.rich) this.coin += 45; AU.watch(this.wave); UI.waveStart(); UI.refresh();
  },
  spawn(id, lane, s = 0, ox = null) {
    const d = FOES[id], m = this.inWave || this.state === 'wave' ? HP_SCALE(this.wave) * DIFF[this.diff].hp * MAPS[this.map].hp * (1 + (MAPS[this.map].hg || 0) * Math.min(14, this.wave)) : 1, bs = d.boss ? (id === 'mare' ? .62 : .50) : 1;
    const hp = Math.round(d.hp * (d.boss ? DIFF[this.diff].hp * (this.wave > 14 ? HP_SCALE(this.wave) / HP_SCALE(14) : 1) : m)); const p = this.at(lane, s);
    const f = { uid: this.uid++, id, d, lane, s, off: ox === null ? (d.boss ? 0 : (Math.random() - .5) * .95) : ox, hp, max: hp, x: p[0], z: p[1], y: 0, r: d.s, yaw: Math.atan2(p[2], p[3]), ph: Math.random() * 6, flash: 0, shade: 0, cov: new Map(), swp: new Map(), slow: 0, stun: 0, imm: 0, fear: 0, mark: 0, markV: 0, dot: 0, dotV: 0, dead: 0, carp: 0, carpV: 0, cd: 6, mouth: 0, st: 'walk', born: 0 };
    if (d.fly) { f.y = 2 + Math.random(); f.st = 'fly'; f.x += Math.random() * 2; f.z += (Math.random() - .5) * 3; }
    this.foes.push(f); if (!this.seen[id]) { this.seen[id] = 1; UI.meet(id); } if (d.boss) { UI.boss(f); AU.boss(); } return f;
  },
  endWave() {
    this.inWave = false; const w = this.wave; let gain = 38 + w * 6; for (const t of this.towers) if (t.id === 'carp') gain += Math.round([9, 14, 21, 26][this.tier(t)] * (t.br === 0 ? 2 : 1)); this.coin += gain; AU.clear();
    this.wave++; this.wind = null; this.ev = this.pickEvent(this.wave); this.foes = this.foes.filter(f => f.dead); if (w === 14 && !this.endless) { this.win(); return; }
    this.state = 'prep'; const o = this.lanesFor(this.wave); const fresh = o.some((v, i) => v && !this.openT[i]); this.openT = o; UI.toast(say(`守住了，得 ${gain} 文${fresh ? '。又有一道门开了' : ''}`, `Wave held! +${gain} coins${fresh ? '. Another gate has opened' : ''}`), 1);
    if (this.wave % 3 === 0) { this.state = 'gift'; UI.gifts(this.rollGifts()); } else this.save(); if (this.wave === 1 && !this.seen.stone) { this.seen.stone = 1; UI.meet('stone'); } UI.refresh();
  },
  pickEvent(w) { if (w === 14) return 'fire'; if (w < 2 || w === 8) return ''; if (Math.random() > (w < 4 ? .7 : .62)) return ''; const p = Object.keys(EVENTS).filter(k => k !== this.lastEv && !(k === 'fog' && w < 4)); return this.lastEv = p[Math.random() * p.length | 0]; },
  rollGifts() { const p = GIFTS.filter(g => (g.repeat || !this.gifts[g.id]) && !(g.id === 'heal' && this.life >= this.maxLife)), o = []; while (o.length < 3 && p.length) o.push(p.splice(Math.random() * p.length | 0, 1)[0]); return o; },
  takeGift(id) { this.gifts[id] = (this.gifts[id] || 0) + 1; if (id === 'heal') this.life = Math.min(this.maxLife + 4, this.life + 6); if (id === 'pack') this.pack++; if (id === 'tall') this.towers.forEach(t => this.fit(t)); this.state = 'prep'; AU.up(true); this.save(); UI.refresh(); },
  save() { try { localStorage.setItem('shousui.run', JSON.stringify(this.serialize())); } catch (e) { } },
  wipe() { try { localStorage.removeItem('shousui.run'); } catch (e) { } },
  win() { this.state = 'dawn'; this.dawnT = 0; this.ultT = 0; this.select(null); AU.dawn(); this.wipe(); try { const b = JSON.parse(localStorage.getItem('shousui.best') || '{}'), k = MAPS[this.map].id; (b[k] = b[k] || {})[this.diff] = Math.max(this.life, (b[k] && b[k][this.diff]) || 0); localStorage.setItem('shousui.best', JSON.stringify(b)); } catch (e) { } UI.dawn(); UI.refresh(); },
  lose() { this.state = 'lost'; this.inWave = false; this.queue = []; this.wipe(); AU.lose(); UI.lost(); UI.refresh(); },
  goEndless() { this.endless = true; this.state = 'prep'; this.dawnT = 0; W.U.uDawn.value = 0; UI.refresh(true); this.save(); },

  /* ---------- 伤害 ---------- */
  hurt(f, v, src, kind) {
    if (f.dead || v <= 0) return; const d = f.d; let m = f.mark > 0 ? 1 + f.markV : 1; if (kind === 'dot' && d.dot) m *= d.dot; if (kind === 'sweep' && d.swp) m *= d.swp; if (f.fear > 0 && f.fearHurt) m *= 1.5; if (f.gaze > 0) m *= 1.25;
    v *= m; f.hp -= v; this.stats.dmg += v; if (kind !== 'dot') f.flash = Math.max(f.flash, .85); if (d.bag) { f.bag = (f.bag || 0) + v / f.max; while (f.bag > .1) { f.bag -= .1; const c = 3 + (this.wave * .55 | 0); this.coin += c; if (this.time > (f.bt || 0)) { f.bt = this.time + .12; UI.float(f.x + Math.random() - .5, 1.4, f.z, '+' + c, 'coin more'); AU.coin(); } for (let i = 0; i < 3; i++) W.spark({ k: 1, x: f.x, y: 1.2, z: f.z, vx: (Math.random() - .5) * 4, vy: 2.5 + Math.random() * 2, vz: (Math.random() - .5) * 4, g: 9, s: .16, life: .9, vf: 12, c: [1.9, 1.2, .25] }); } } if (f.hp <= 0) this.kill(f); return v;
  },
  kill(f) {
    if (f.dead) return; f.dead = .001; f.hp = 0; this.stats.kills++; const d = f.d; let c = d.coin * DIFF[this.diff].coin * (this.ev === 'fog' && this.inWave ? 1.3 : 1) + (d.bag ? 14 + this.wave * 2 : 0); if (f.carp > 0) c += Math.max(1, d.coin * f.carpV); c = Math.round(c); this.coin += c; UI.coinPop(f, c, f.carp > 0);
    if (this.ultT <= 0) this.charge(d.boss ? 40 : d.id === 'imp' ? 3 : Math.max(2.4, d.coin * .62)); AU.pop(d.boss);
    const n = d.boss ? 70 : 12; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = (d.boss ? 5 : 2.4) * Math.random(); W.spark({ k: i % 3 ? 0 : 1, x: f.x, y: f.y + .3 + Math.random() * d.s * .8, z: f.z, vx: Math.cos(a) * q, vy: 1 + Math.random() * 2.6, vz: Math.sin(a) * q, g: 3, s: i % 3 ? .2 : .11, life: .5 + Math.random() * .7, vf: 8, vr: 4, c: i % 3 ? [.25, .9, 1.4] : [1.8, .9, .25] }); }
    if (d.split) for (let i = 0; i < d.split; i++) { const b = this.spawn('imp', f.lane, Math.max(0, f.s - .2 + i * .35), (i - 1) * .4); b.stun = .25; b.hp = b.max = Math.round(b.max * .8); }
    if (d.boss) { W.shake = .5; UI.boss(null); }
  },
  charge(v) { this.ult = Math.min(100, this.ult + v * (this.gifts.drum ? 1.5 : 1)); if (this.ult >= 100 && !this._rang) { this._rang = 1; AU.ready(); UI.tut('ult'); } },
  castUlt() {
    if (this.ult < 100 || this.ultT > 0 || !['wave', 'prep'].includes(this.state)) return; if (!this.foes.some(f => !f.dead)) { UI.toast(say('等祟进了院子再灭灯', 'Wait until Sui are in the yard')); return; }
    this.ult = 0; this._rang = 0; this.ultT = 4 + (this.gifts.night ? 1.6 : 0); this.sway = null; AU.blow(); UI.banner(say('灭灯', 'Lights Out'), say('灯一灭，满院都是影子', 'The lantern goes dark, and shadows fill the yard')); for (const f of this.foes) if (f.d.fly && !f.dead) this.dropMoth(f, 0);
    const p = W.lamp.p; for (let i = 0; i < 30; i++) { const a = Math.random() * TAU; W.spark({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * 3, vy: Math.random() * 3, vz: Math.sin(a) * 3, s: .3, life: 1.1, c: [.4, .4, .6], a: .5 }); }
  },
  dropMoth(f, dmg) { f.st = 'fall'; f.vy = 0; f.stun = 2.6; if (dmg) this.hurt(f, dmg, null, 'throw'); },
  blast(t, x, z, r, dmg, burn) {
    this.stats.blasts++; AU.bang(); W.shake = Math.max(W.shake, .16); W.U.uBoom.value.set(x, z, 0, 1.4); W.spark({ k: 2, x, y: .25, z, s: .4, s1: r * 2.5, life: .42, c: [2.2, 1.0, .25] });
    for (let i = 0; i < 24; i++) { const a = Math.random() * TAU, q = 2 + Math.random() * 5 * r; W.spark({ k: i % 2, x, y: .35, z, vx: Math.cos(a) * q, vy: 1 + Math.random() * 4, vz: Math.sin(a) * q, g: 7, s: i % 2 ? .13 : .24, life: .5 + Math.random() * .8, vf: 10, vr: 6, c: i % 2 ? [.95, .10, .05] : [2.4, 1.2, .3] }); }
    for (const f of this.foes) { if (f.dead || f.st === 'fly' || f.st === 'cling' || f.st === 'swim') continue; if (Math.hypot(f.x - x, f.z - z) < r + FOOT * f.r) { let v = dmg; if (f._peach) { v *= 1.7; this.combo('peachy', f); } if (f.id === 'nian') { v *= 1.5; if (f.imm <= 0) { f.stun = .9; f.imm = 4; f.cast = 0; UI.float(f.x, 3.4, f.z, say('怕爆竹！', 'Fears firecrackers!'), 'big'); } } const got = this.hurt(f, v, t, 'blast'); UI.float(f.x, f.d.h * f.r + .3, f.z, Math.round(got), 'hot'); this.kick(f, 2.4); } }
    if (burn) this.burns.push({ x, z, r, t: 3, dps: burn });
  },
  /* 冰面上，被扫中会往回滑 */
  kick(f, v) { if (!MAPS[this.map].kick || f.d.fly || f.dead) return; f.kn = (f.kn || 0) + 1; f.kv = Math.min(4.2, (f.kv || 0) + v * (f.d.boss ? .16 : 1) / (1 + f.kn * .3)); },
  /* 灯河：桥上被扫中的祟会掉进河里，漂一段再从来路爬上岸 */
  splash(f) {
    const M = MAPS[this.map]; if (!M.bridges || f.dead || f.d.boss || f.d.fly || f.d.bag || (f.wet || 0) > 0 || f.st !== 'walk') return; const on = M.bridges.some(b => { const x = f.x - b[0], z = f.z - b[1]; return Math.abs(x * b[2] + z * b[3]) < b[4] - .2 && Math.abs(x * b[3] - z * b[2]) < 1.3; }); if (!on) return;
    f.st = 'swim'; f.sw = 0; f.wet = 12; f.rs = River.near(f.x, f.z)[1]; f.cov.clear(); f.fear = f.stun = 0; this.stats.splash++; AU.splash(); UI.float(f.x, f.d.h * f.r + .5, f.z, say('扑通！', 'Splash!'), 'big'); UI.tut('splash');
    for (let i = 0; i < 22; i++) { const a = Math.random() * TAU, q = 1 + Math.random() * 2; W.spark({ x: f.x, y: .1, z: f.z, vx: Math.cos(a) * q, vy: 2.5 + Math.random() * 2.5, vz: Math.sin(a) * q, g: 9, s: .13, life: .7, c: [.55, .85, 1.2] }); } this.hurt(f, f.max * .1, null, 'fall');
  },
  swim(f, dt) {
    f.sw += dt; f.rs += dt * 1.15; const p = River.at(f.rs), e = Math.min(1, dt * 2.6); f.x += (p[0] - f.x) * e; f.z += (p[1] - f.z) * e; f.y = -Math.min(.42, f.sw * 1.1) + Math.sin(this.time * 6 + f.uid) * .04; f.ph += dt * 13; f.shade *= .9; f.layers = 0; if (Math.random() < dt * 9) W.spark({ x: f.x, y: .06, z: f.z, vx: Math.random() - .5, vy: 1.4, vz: Math.random() - .5, g: 6, s: .1, life: .4, c: [.55, .85, 1.2] });
    if (f.sw > 2.7) { f.st = 'walk'; f.y = 0; f.s = Math.max(0, f.s - 7.5); f.stun = .5; const q = this.at(f.lane, f.s); f.x = q[0] - q[3] * f.off; f.z = q[1] + q[2] * f.off; this.puff(f.x, f.z); }
  },
  /* 河灯：隔一阵放一盏，顺水漂下去，一路给岸上的剪纸投影 */
  stepBoats(dt) {
    const B = this.boats; if (!MAPS[this.map].river) { B[0] = B[1] = B[2] = null; return; } this.boatT -= dt; if (this.boatT <= 0) { const i = B.indexOf(null); if (i >= 0) { B[i] = { s: 0, k: 0 }; this.boatT = 8.6; } }
    for (let i = 0; i < 3; i++) { const b = B[i]; if (!b) continue; b.s += dt * 1.25; b.k = clamp(Math.min(b.s, River.len - b.s) / 2.5, 0, 1); const p = River.at(b.s); b.x = p[0]; b.z = p[1]; b.y = .95; if (b.s >= River.len) B[i] = null; }
  },
  /* 连扫收尾 */
  endSwing() {
    const n = this.swing.n; this.swing.n = 0; this.stats.chain = Math.max(this.stats.chain || 0, n); if (n < 5) return; const nm = CHAIN.filter(c => n >= c[0]).pop()[1], c = Math.round(n * .9); this.coin += c; this.charge(n * .6);
    const p = W.lamp.p; UI.float(p.x, p.y - 1.4, p.z, say(`${cn(n)}连 ${nm} +${c}`, `${n} hits · ${nm} +${c}`), 'combo'); if (n >= 14) AU.combo(); if (n >= 9) W.spark({ k: 2, x: p.x, y: .2, z: p.z, s: 1, s1: 9, life: .6, c: [1.6, .8, .2] });
  },
  /* 烟花 */
  launch() {
    const C = [[1, .42, .30], [1, .78, .28], [.45, .85, 1], [1, .5, .85], [.55, 1, .55]][Math.random() * 5 | 0]; this.fires.push({ x: (Math.random() * 2 - 1) * 10.5, z: -5.5 + Math.random() * 10.5, y: 7.6 + Math.random() * 1.2, t: -.75, c: C }); if (this.fires.length > 3) this.fires.shift(); AU.rise();
  },
  stepFires(dt) {
    if (this.inWave) while (this.fireQ.length && this.fireQ[0] <= this.waveT) { this.fireQ.shift(); this.launch(); }
    this.fires = this.fires.filter(f => {
      const o = f.t; f.t += dt; if (f.t < 0) { const u = 1 + f.t / .75; W.spark({ x: f.x + Math.sin(u * 30) * .06, y: f.y * u, z: f.z, s: .3, life: .35, c: [2.4, 1.6, .7] }); }
      else if (o < 0) { AU.burst(); const n = 74; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, b = Math.acos(Math.random() * 2 - 1), v = 5.4 + Math.random() * 1.6, w = i % 4 === 0; W.spark({ x: f.x, y: f.y, z: f.z, vx: Math.sin(b) * Math.cos(a) * v, vy: Math.cos(b) * v, vz: Math.sin(b) * Math.sin(a) * v, g: 1.7, drag: 1.9, s: w ? .2 : .32, life: 1.1 + Math.random() * .8, c: w ? [2.6, 2.3, 1.8] : f.c.map(q => q * 2.6) }); } W.spark({ x: f.x, y: f.y, z: f.z, s: 6, s1: 9, life: .3, c: f.c.map(q => q * 1.2) }); }
      return f.t < 2;
    });
  },
  /* 石灯 */
  stepStones(dt) {
    const p = W.lamp.p; for (const s of W.stones) {
      if (s.lit > 0) { s.lit -= dt; if (s.lit <= 0) s.cd = this.cdMax(); } else if (s.cd > 0) s.cd -= dt; else if (this.state !== 'title' && this.ultT <= 0 && Math.hypot(p.x - s.x, p.z - s.z) < 1.3) { s.dw += dt; if (s.dw > .14) { s.dw = 0; s.lit = this.litMax(); this.stats.stones++; if (!this.hold) this.idle = 9; AU.ignite(); UI.tut('stone'); for (let i = 0; i < 26; i++) { const a = Math.random() * TAU; W.spark({ x: s.x, y: 1.15, z: s.z, vx: Math.cos(a) * 2.4, vy: 1 + Math.random() * 3, vz: Math.sin(a) * 2.4, g: 3, s: .2, life: .7, c: [2.5, 1.3, .35] }); } W.spark({ k: 2, x: s.x, y: .15, z: s.z, s: .5, s1: 8, life: .6, c: [1.6, .75, .18] }); } } else s.dw = 0;
    }
  },
  litMax() { return 11 * (this.gifts.stone ? 1.8 : 1); }, cdMax() { return 11 * (this.gifts.stone ? .5 : 1); },
  /* 这一刻有哪些光能投影 */
  gather(fl) {
    const S = this.src; S.length = NSRC; S.fill(null); S[0] = { L: W.lamp.p, str: fl }; if (this.gifts.moon) S[1] = { moon: 1, str: .45 };
    W.stones.forEach((s, i) => { if (s.lit > 0 && i < 3) S[2 + i] = { L: { x: s.x, y: 1.1, z: s.z }, str: 1.15 * Math.min(1, s.lit), r: 9.5 }; });
    this.fires.forEach((f, i) => { if (f.t >= 0) S[5 + i] = { L: f, str: .85 * Math.pow(1 - f.t / 2, .7), r: 26 }; });
    this.boats.forEach((b, i) => { if (b && b.x !== undefined) S[14 + i] = { L: b, str: 1.0 * b.k, r: 7 }; });
    // 荡起来的灯拖着残影：片刻之前的灯位还在投影，像一把打开的扇子
    const H = this.trail || (this.trail = []); H.unshift([lpx(), W.lamp.p.y, W.lamp.p.z]); if (H.length > 40) H.length = 40; this.swK = clamp((this.swK || 0) + (this.sway ? .06 : -.04), 0, 1);
    if (this.swK > 0) for (const [i, n, a] of [[12, 15, .8], [13, 31, .6]]) if (H[n]) S[i] = { L: { x: H[n][0], y: H[n][1], z: H[n][2] }, str: fl * a * this.swK };
    let k = 0; for (const t of this.towers) if (t.id === 'horse' && t.stun <= 0 && k < 4 && !(this.placing && this.placing.move === t)) { const o = this.horseLight(t); S[8 + k++] = { L: { x: t.x, y: 1.6, z: t.z }, str: o.s, r: o.r, own: t }; } return S;
  },
  horseLight(t) { const q = this.tier(t); return { r: TOWERS.horse.light * (1 + q * .05) * (t.br === 0 ? 1.4 : 1), s: TOWERS.horse.ls * [1, 1.2, 1.4, 1.45][q] * (t.br === 0 ? 1.5 : 1) }; },
  combo(id, f) {
    if (this.combos[id] === undefined || this.combos[id] === 0) { this.combos[id] = 1; const c = COMBOS.find(c => c.id === id); UI.banner(c.name, say(`“${c.line}”　${c.src}`, `“${c.line}” <span class="zh">${c.zh}</span> · ${c.src}`), c.fx); AU.combo(); this.charge(8); }
    const k = '_c' + id; if ((this[k] || 0) < this.time) { this[k] = this.time + 7; const c = COMBOS.find(c => c.id === id); UI.float(f.x, f.d.h * f.r + .7, f.z, c.name, 'combo'); }
  },
  pushAll() {
    this.pack--; AU.gold(); UI.banner(say('压祟包', 'Red Envelope'), say('铜钱一闪，满院的祟都退了出去', 'A flash of gold, and every Sui is driven back')); const hm = MAPS[this.map].home; W.U.uBoom.value.set(hm[0], hm[1] + .5, 0, 4); W.shake = .3; W.spark({ k: 2, x: hm[0], y: .3, z: hm[1], s: 1, s1: 40, life: 1.1, c: [2, 1.3, .3] });
    for (const f of this.foes) if (!f.dead && !f.d.fly) { f.s = Math.max(0, f.s - (f.d.boss ? 5 : 11)); f.stun = Math.max(f.stun, 1.3); f.flash = 1; }
  },

  /* ---------- 每一步 ---------- */
  stepLamp(dt) {
    const L = W.lamp, p = L.p, v = L.v, k = this.keys; let sp = 17;
    const kx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), kz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
    if (this.hold || kx || kz) { this.idle = 0; this.sway = null; } else this.idle += dt;
    const boy = this.boyOn(); if (boy) { this.autoLamp(dt); sp = 9.5; this.boyWave(dt); }
    if (kx || kz) { const n = Math.hypot(kx, kz); this.tgt.x = p.x + kx / n * 2.2; this.tgt.z = p.z + kz / n * 2.2; }
    if (k.KeyQ) this.lampH += 4 * dt; if (k.KeyE) this.lampH -= 4 * dt; this.lampH = clamp(this.lampH, HMIN, HMAX);
    let dx = (this.tgt.x - p.x) * 7.5, dz = (this.tgt.z - p.z) * 7.5; const n = Math.hypot(dx, dz); if (n > sp) { dx *= sp / n; dz *= sp / n; }
    if (this.sway) {                                          // 荡灯：像挂在绳上的摆，慢慢收住
      const w = this.sway, O = 2.6; if (this.auto && this.inWave && this.ultT <= 0) { this.autoLamp(dt); const gx = clamp(w.gx, -11, 11) - w.x, gz = clamp(w.gz, -6.4, 6.4) - w.z, q = Math.hypot(gx, gz); if (q > .05) { const m = Math.min(q, 5 * dt); w.x += gx / q * m; w.z += gz / q * m; } } w.ph += dt * O; w.A *= Math.exp(-dt / 7.5); this.tgt.x = clamp(w.x + w.dx * w.A * Math.sin(w.ph), -BOARD.x, BOARD.x); this.tgt.z = clamp(w.z + w.dz * w.A * Math.sin(w.ph), -BOARD.z, BOARD.z);
      const c = w.A * O * Math.cos(w.ph); dx = w.dx * c + (this.tgt.x - p.x) * 7.5; dz = w.dz * c + (this.tgt.z - p.z) * 7.5; if (w.A < 1.2) { this.sway = null; this.idle = 1.6; this.tgt.x = p.x; this.tgt.z = p.z; }
    }
    if (this.grab && !this.grab.dead && this.grab.cast > 0) { const g = this.grab, ax = g.x - p.x, az = g.z - p.z, q = Math.hypot(ax, az) || 1; dx = dx * .55 + ax / q * 7.5; dz = dz * .55 + az / q * 7.5; }
    if (this.wind) { const w = this.wind; w.a += dt * .12; w.g -= dt; if (w.g < -.55) w.g = 3.2 + Math.random() * 3; const s = w.g < 0 ? 15 : 3 + Math.sin(this.time * 1.7) * 1.4; w.x += (Math.cos(w.a) * s - w.x) * Math.min(1, dt * 7); w.z += (Math.sin(w.a) * s * .7 - w.z) * Math.min(1, dt * 7); dx += w.x; dz += w.z; if (w.g < 0 && Math.random() < .5) W.spark({ k: 1, x: p.x - w.x * .5 + (Math.random() - .5) * 9, y: .5 + Math.random() * 3, z: p.z - w.z * .5 + (Math.random() - .5) * 7, vx: w.x * 1.1, vz: w.z * 1.1, s: .5, asp: .05, r: 0, life: .5, a: .45, c: [.7, .8, 1.1], drag: .2 }); }
    const e = 1 - Math.exp(-dt * 11), ax = (dx - v.x) * e, az = (dz - v.z) * e; v.x += ax; v.z += az; p.x = clamp(p.x + v.x * dt, -BOARD.x, BOARD.x); p.z = clamp(p.z + v.z * dt, -BOARD.z, BOARD.z + .6);
    p.y += (this.lampH - p.y) * (1 - Math.exp(-dt * 8)); const s = this.lampV = Math.hypot(v.x, v.z);
    // 摆动
    L.swv.x += (-L.sw.x * 46 - L.swv.x * 3.4 - ax / dt * .055) * dt; L.swv.y += (-L.sw.y * 46 - L.swv.y * 3.4 + az / dt * .055 * -1) * dt; L.sw.x = clamp(L.sw.x + L.swv.x * dt, -.9, .9); L.sw.y = clamp(L.sw.y + L.swv.y * dt, -.9, .9);
    // 灯焰
    this.stillT = s < 1.2 ? this.stillT + dt : 0; let moths = 0; for (const f of this.foes) if (f.st === 'cling' && !f.dead) moths++; this.moths = moths;
    if (s > 7) this.flame -= (s - 7) / 10 * .31 * (this.gifts.oil ? .5 : 1) * (this.sway ? .3 : 1) * dt; else if (s < 5) this.flame += (this.ev === 'snow' && this.inWave ? .12 : .24) * dt; this.flame -= moths * .055 * dt; this.flame = clamp(this.flame, .12, 1);
    this.shakeT = s > 8.5 ? (this.shakeT || 0) + dt : 0; if (this.shakeT > .16 && moths) { for (const f of this.foes) if (f.st === 'cling') { f.vx = v.x * .5 + (Math.random() - .5) * 4; f.vz = v.z * .5 + (Math.random() - .5) * 4; this.dropMoth(f, 11 * HP_SCALE(this.wave) * .8); } AU.whoosh(); UI.tut('shook'); }
  },
  /* 甩一下松手：以灯现在的位置为心荡起来 */
  startSway(dx, dz, A) { const n = Math.hypot(dx, dz) || 1, p = W.lamp.p; this.sway = { x: clamp(p.x, -11, 11), z: clamp(p.z, -6.4, 6.4), dx: dx / n, dz: dz / n, A: clamp(A, 2.4, 3.9), ph: 0, gx: p.x, gz: p.z }; this._au = null; AU.whoosh(); UI.tut('sway'); },
  /* 书童：开打后替主人挪灯。只管照着祟，不点石灯、不灭灯，那些留给主人 */
  boyOn() { return this.auto && this.inWave && !this.sway && this.idle > 2.6 && this.ultT <= 0; },
  lampVal(x, y, z, look) {
    const L = { x, y, z }, N = this.towers.length, O = this._vo || (this._vo = []); for (let i = 0; i < N; i++) { const o = O[i] || (O[i] = {}); this.project(this.towers[i], L, o, 1); } let v = 0; const q = { x: 0, z: 0, r: 1 };
    for (const f of this.foes) {
      if (f.dead || f.d.fly || f.st === 'swim') continue; const s = f.s + (f.stun > 0 ? 0 : f.d.v * look), a = this.at(f.lane, s); q.x = a[0] - a[3] * f.off; q.z = a[1] + a[2] * f.off; q.r = f.r; if (f.d.umb && Math.hypot(q.x - x, q.z - z) / y < 1.12) continue;
      let n = 0, d = 0; for (let i = 0; i < N; i++) { const t = this.towers[i]; if (t.stun <= 0 && this.covers(t, O[i], q)) { n++; d += (t.def.dps + 6) * LV.dmg[this.tier(t)] * O[i].den; } } if (n) v += d * (1 + .2 * (n - 1)) * (.4 + (f.s / this.lanes[f.lane].len) ** 2 * 1.6);
    } return v;
  },
  autoLamp(dt) {
    const a = this._au || (this._au = { i: 0, b: null, bv: 0, w: 0 }), sw = this.sway, p = sw ? { x: sw.gx, z: sw.gz } : W.lamp.p; if (this.moths >= 2 && !sw) { this.startSway(-p.x || 1, -p.z * .5, 3.9); return; }
    a.w -= dt; if (a.w > 0) return; if (!a.i) { a.b = null; a.bv = this.lampVal(p.x, this.lampH, p.z, .5) * 1.2; }
    const near = a.i < 6, x = clamp(near ? p.x + (Math.random() - .5) * 7 : (Math.random() * 2 - 1) * 13, -13.5, 13.5), z = clamp(near ? p.z + (Math.random() - .5) * 6 : (Math.random() * 2 - 1) * 8, -8, 8), y = HMIN + Math.random() * 4.2, d = Math.hypot(x - p.x, z - p.z), v = this.lampVal(x, y, z, .3 + d / 9) * (1 - d * .014);
    if (v > a.bv) { a.bv = v; a.b = [x, y, z]; } if (++a.i >= 14) { a.i = 0; a.w = sw ? .4 : 1.1; if (a.b) { this.lampH = a.b[1]; if (sw) { sw.gx = a.b[0]; sw.gz = a.b[2]; } else { this.tgt.x = a.b[0]; this.tgt.z = a.b[2]; a.c = [a.b[0], a.b[2]]; } } }
  },
  /* 书童到了位置就小幅来回晃灯：影子一进一出，扫中的祟持续吃横扫伤害；速度压在灯焰不掉的范围里 */
  boyWave(dt) {
    const a = this._au; if (!a || !a.c) return; const p = W.lamp.p, cx = a.c[0], cz = a.c[1]; if (Math.hypot(p.x - cx, p.z - cz) > 2.2) return;
    let fx = 0, fz = 0, n = 0; for (const f of this.foes) if (!f.dead && !f.d.fly && Math.hypot(f.x - cx, f.z - cz) < 9) { fx += f.x; fz += f.z; n++; } if (!n) return;
    let dx = fx / n - cx, dz = fz / n - cz; const q = Math.hypot(dx, dz) || 1; dx /= q; dz /= q; a.ph = (a.ph || 0) + dt * 3.3; const s = Math.sin(a.ph) * 1.75;
    this.tgt.x = clamp(cx - dz * s, -BOARD.x, BOARD.x); this.tgt.z = clamp(cz + dx * s, -BOARD.z, BOARD.z);
  },
  setAuto(v) { this.auto = v; this._au = null; try { localStorage.setItem('shousui.auto', v ? '1' : '0'); } catch (e) { } UI.refresh(); },
  step(dt) {
    this.time += dt; this.stepLamp(dt); this.stepFires(dt); this.stepStones(dt); this.stepBoats(dt); if (this.swing.n && this.time - this.swing.t > .55) this.endSwing(); const ult = this.ultT > 0; if (ult) { this.ultT -= dt; if (this.ultT <= 0) { this.flame = 1; AU.light(); W.lamp.I = 2.4; const p = W.lamp.p; for (let i = 0; i < 20; i++) { const a = Math.random() * TAU; W.spark({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * 4, vy: Math.random() * 4 - 1, vz: Math.sin(a) * 4, g: 5, s: .2, life: .8, c: [2.4, 1.2, .3] }); } } }
    const fl = .42 + .58 * Math.pow(this.flame, .8), I = this.state === 'dawn' ? .12 : ult ? .02 : (.5 + .5 * this.flame); W.lamp.I += (I - W.lamp.I) * (1 - Math.exp(-dt * (ult ? 9 : 5)));
    // 出祟
    if (this.inWave) { this.waveT += dt; while (this.queue.length && this.queue[0].t <= this.waveT) { const q = this.queue.shift(); this.spawn(q.id, q.lane); } }
    // 影子
    const lp = W.lamp.p, S = this.gather(fl); for (const t of this.towers) {
      for (let i = 0; i < NSRC; i++) { const s = S[i], o = t.L[i]; o.on = false; if (!s || s.own === t) continue; if (s.moon) { this.project(t, { x: t.x - 11, y: Math.max(9, t.h * 3), z: t.z - 10 }, o, s.str); continue; } let k = s.str; if (s.r) { const d = Math.hypot(s.L.x - t.x, s.L.z - t.z); if (d > s.r) continue; k *= 1 - clamp((d / s.r - .6) / .4, 0, 1) ** 2; } this.project(t, s.L, o, k); }
      t.stun = Math.max(0, t.stun - dt); t.cd -= dt; t.cover = 0; t.held = 0; t.best = null; t.list = t.list || []; t.list.length = 0; }
    const glows = this.foes.filter(f => f.d.lamp && !f.dead), stack = this.gifts.stack ? .35 : .2, still = (this.stillT > 1 ? 1.2 : 1) * (this.gifts.still && this.stillT > 1.2 ? 1.45 : 1), swG = (this.gifts.sweep ? 1.6 : 1) * (this.wind ? 1.4 : 1), chG = this.gifts.chain ? .14 : .08, v = this.lampV, gaz = this.towers.filter(t => t.id === 'horse' && t.br === 1 && t.stun <= 0).map(t => [t.x, t.z, this.horseLight(t).r]);
    for (const f of this.foes) {
      if (f.dead) { f.dead += dt; continue; } f.born += dt; f.flash = Math.max(0, f.flash - dt * 5); f.stun = Math.max(0, f.stun - dt); f.imm = Math.max(0, f.imm - dt); f.fear = Math.max(0, f.fear - dt); f.mark = Math.max(0, f.mark - dt); f.carp = Math.max(0, f.carp - dt); f.slow = (this.gifts.cold ? .12 : 0) + (this.ev === 'snow' && this.inWave ? .18 : 0); f._peach = false; f.kn = Math.max(0, (f.kn || 0) - dt * .4); f.gaze = 0; for (const g of gaz) if (Math.hypot(g[0] - f.x, g[1] - f.z) < g[2]) { f.gaze = 1; f.slow = Math.max(f.slow, .3); }
      if (f.dot > 0) { f.dot -= dt; this.hurt(f, f.dotV * dt, null, 'dot'); if (f.dead) continue; }
      if (f.wet > 0) f.wet -= dt; if (f.st === 'swim') { this.swim(f, dt); continue; }
      if (f.d.boss) this.bossStep(f, dt); if (f.d.fly && this.mothStep(f, dt)) continue;
      // 哪些影子盖着它
      const ld = Math.hypot(f.x - lp.x, f.z - lp.z), dry = f.d.umb && ld / lp.y < 1.12 && !ult; f.dry = dry; let wash = 0; for (const g of glows) if (Math.hypot(g.x - f.x, g.z - f.z) < g.d.lamp) { wash = .55; break; }
      const C = f._C || (f._C = []); C.length = 0; const has = {}; let layers = 0;
      for (const t of this.towers) {
        if (t.stun > 0) continue; let den = 0, si = 0; if (ult) den = .62; else { let sum = 0; for (let i = 0; i < NSRC; i++) { const o = t.L[i]; if (!o.on || (dry && !i) || !this.covers(t, o, f)) continue; sum += o.den; if (o.den > den) { den = o.den; si = i; } } den = Math.min(1.7, den + (sum - den) * .4); if (den && wash) den = Math.max(.08, den - wash); }
        if (!den) { if (f.cov.has(t.uid)) f.cov.delete(t.uid); continue; } C.push(t, den); t.cover++; t.list.push(f); if (!has[t.id]) { has[t.id] = 1; layers++; }
        if (!f.cov.has(t.uid)) {                            // 影子刚扫到它
          f.cov.set(t.uid, this.time); const o = t.L[0], rv = si >= 14, vs = rv ? 5.4 : v * clamp(Math.hypot(f.x - t.x, f.z - t.z) / o.d, .35, 1.5);
          if (!ult && vs > 4 && (f.swp.get(t.uid) || 0) < this.time) { f.swp.set(t.uid, this.time + .42); let q = t.def.sweep * LV.dmg[this.tier(t)] * clamp(vs / 9, .5, 1.5) * (.45 + .55 * Math.min(1.3, den)) * swG * (this.sway && !rv ? 1.8 : 1); const sw = this.swing; if (!rv) { if (this.time - sw.t > .55) sw.n = 0; sw.n++; sw.t = this.time; q *= 1 + Math.min(14, sw.n - 1) * chG; if (sw.n === 8 || sw.n === 14 || sw.n === 22) { this.stop = .09; W.shake = Math.max(W.shake, .1); } } if (t.id === 'mine' && t.br === 1) q *= 2.4; if ((t.id === 'bamboo' || t.id === 'guard') && t.br === 1) { q *= 2.6; if (t.id === 'guard' && !f.d.boss) f.stun = Math.max(f.stun, .5); } const got = this.hurt(f, q, t, 'sweep'); this.stats.sweeps++; this.stats.sweepDmg += got || 0; this.charge(.22); this.kick(f, 2.3); t.pulse = 1; UI.float(f.x, f.d.h * f.r + .2, f.z, Math.round(got || q), 'cut'); AU.cut(vs, rv ? 1 : sw.n); this.splash(f); for (let i = 0; i < 4; i++) W.spark({ x: f.x, y: .5, z: f.z, vx: v ? W.lamp.v.x * -.35 + (Math.random() - .5) * 3 : 0, vy: Math.random() * 2, vz: W.lamp.v.z * -.35 + (Math.random() - .5) * 3, s: .22, life: .3, c: t.rgb || (t.rgb = new THREE.Color(t.def.col).toArray().map(q => q * 1.8)) }); if (f.dead) break; }
          if (t.id === 'bamboo' && t.br === 0 && f.imm <= 0 && !f.d.boss) { f.stun = Math.max(f.stun, .9); f.imm = 3; }
        }
      }
      f.layers = layers; f.shade += ((layers ? 1 : 0) - f.shade) * Math.min(1, dt * 10); if (f.dead || f.st === 'swim') continue; f._peach = !!has.peach;
      const mul = (1 + stack * Math.max(0, layers - 1)) * still;
      for (let i = 0; i < C.length; i += 2) {
        const t = C[i], den = C[i + 1], D = t.def, tr = this.tier(t); let dps = D.dps * LV.dmg[tr];
        if (t.id === 'bamboo') f.slow = Math.max(f.slow, t.br === 0 ? .6 : D.slow + tr * .03);
        else if (t.id === 'tiger') { if (has.bamboo) { dps *= 1.6; this.combo('wind', f); } if (f.fear > 0 && has.rooster) { dps *= 2; this.combo('jichu', f); } if (t.br === 0 && !f.d.boss && f.hp < f.max * .2) { this.hurt(f, f.hp + 9, t, 'bite'); UI.float(f.x, 1.4, f.z, say('咬散', 'Mauled!'), 'hot'); break; } }
        else if (t.id === 'peach') { f.mark = 2.5; f.markV = t.br === 0 ? .55 : D.mark + tr * .03; if (t.br === 1) { f.dot = 4; f.dotV = 16 * LV.dmg[tr] * .6; } }
        else if (t.id === 'carp') { if (t.br === 1) dps *= 5; if (has.horse) { dps *= 4; this.combo('lantern', f); } let k = t.br === 0 ? 1 : .5; if (has.peach) { k *= 2; this.combo('spring', f); } f.carp = .7; f.carpV = k; }
        else if (t.id === 'mine') { const k = t.br === 0 ? 2 : 1, y = D.dye; if (y === 0) { f.dotV = Math.max(f.dot > 0 ? f.dotV : 0, 5 * LV.dmg[tr] * k); f.dot = 3; } else if (y === 1) f.slow = Math.max(f.slow, .28 * k); else if (y === 2) { if (f.carp <= 0) f.carpV = 0; f.carp = .7; f.carpV = Math.max(f.carpV, .35 * k); } else if (y === 3) { f.markV = Math.max(f.mark > 0 ? f.markV : 0, .16 * k); f.mark = Math.max(f.mark, 1.5); } else if (!ult) this.charge(.16 * k * dt); }
        else if (t.id === 'guard') { if (has.tiger) { dps *= 1.6; this.combo('gate', f); } if (f.imm <= 0 && t.held < (t.br === 0 ? 6 : D.hold)) { const k = has.rooster ? 1.5 : 1; if (has.rooster) this.combo('dawn', f); f.stun = Math.max(f.stun, (t.br === 0 ? 2.8 : D.holdT) * k * (f.d.boss ? .3 : 1)); f.imm = 5 + f.stun; t.held++; t.pulse = Math.max(t.pulse, .7); } }
        this.hurt(f, dps * den * mul * dt, t, 'dot'); if (f.dead) break;
      }
      if (f.dead) continue; if (this.gifts.under && !ult && ld < 2.3) this.hurt(f, (14 + this.wave * 5) * dt, null, 'dot');
      for (const b of this.burns) if (Math.hypot(b.x - f.x, b.z - f.z) < b.r) this.hurt(f, b.dps * dt, null, 'dot'); if (f.dead) continue;
      // 走路
      if (f.d.fly) continue; let sp = f.d.v * MAPS[this.map].v * (1 - Math.min(.8, f.slow * (f.d.boss ? .4 : 1))); if (f.id === 'nian' && f.hp < f.max * .5) sp *= 1.45; if (f.stun > 0 || f.cast > 0) sp = 0; else if (f.fear > 0) sp = -f.d.v * 1.15;
      if (f.kv > .02) { f.s -= f.kv * dt; f.kv *= Math.exp(-3.1 * dt); if (Math.random() < dt * 22) W.spark({ k: 1, x: f.x, y: .06, z: f.z, vx: Math.random() - .5, vy: .8, vz: Math.random() - .5, g: 4, s: .08, life: .4, c: [.8, 1, 1.3] }); } f.s = Math.max(0, f.s + sp * dt); f.ph += Math.abs(sp) * dt * 5.4 + dt * 1.2; const q = this.at(f.lane, f.s); f.x = q[0] - q[3] * f.off; f.z = q[1] + q[2] * f.off; const ty = Math.atan2(q[2], q[3]) + (f.fear > 0 ? Math.PI : 0); let dy = ty - f.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); f.yaw += dy * Math.min(1, dt * 7);
      if (f.s >= this.lanes[f.lane].len - .7) { if (!f.d.leak) { f.dead = .3; UI.toast(say('元宝祟溜走了', 'The Ingot Thief got away')); continue; } if (this.pack > 0) { this.pushAll(); UI.refresh(); break; } f.dead = .3; this.life -= f.d.leak; W.grade.uniforms.uHurt.value = 1; W.shake = .35; AU.leak(); UI.hurt(f.d.leak); if (f.d.boss) UI.boss(null); if (this.life <= 0) { this.life = 0; this.lose(); return; } }
    }
    this.towerSkills(dt, ult); this.burns = this.burns.filter(b => { b.t -= dt; if (Math.random() < dt * 26) { const a = Math.random() * TAU, q = Math.random() * b.r; W.spark({ x: b.x + Math.cos(a) * q, y: .1, z: b.z + Math.sin(a) * q, vy: 1.6, s: .2, life: .5, c: [2, .6, .12] }); } return b.t > 0; });
    this.bombs = this.bombs.filter(b => { b.t -= dt; if (b.f && !b.f.dead) { b.x = b.f.x; b.z = b.f.z; } if (b.t <= 0) { this.blast(b.tw, b.x, b.z, b.r, b.dmg, b.burn); return false; } if (Math.random() < .6) W.spark({ x: b.x, y: .4 + b.t, z: b.z, vx: Math.random() - .5, vy: 1.5, vz: Math.random() - .5, s: .16, life: .25, c: [2.6, 1.6, .5] }); return true; });
    this.foes = this.foes.filter(f => f.dead < .5);
    if (this.inWave && !this.queue.length && !this.foes.some(f => !f.dead) && !this.bombs.length) this.endWave();
  },
  towerSkills(dt, ult) {
    for (const t of this.towers) {
      if (t.stun > 0 || t.cd > 0) continue; const L = t.list.filter(f => !f.dead && f.st === 'walk'); if (!L.length) continue; const D = t.def, dm = LV.dmg[this.tier(t)];
      if (t.id === 'cracker') {
        const f = L.reduce((a, b) => (this.lanes[b.lane].len - b.s < this.lanes[a.lane].len - a.s ? b : a)); let cd = D.cd; if (f.cov.size && this.towers.some(o => o.id === 'bamboo' && o.list.includes(f))) { cd *= .6; this.combo('crack', f); }
        const o = { tw: t, f, x: f.x, z: f.z, r: D.r * (t.br === 1 ? 1.5 : 1), dmg: D.blast * dm * (.55 + .45 * (ult ? .8 : t.L[0].den)), burn: t.br === 1 ? 14 * dm : 0 }; this.bombs.push({ ...o, t: .34 }); if (t.br === 0) this.bombs.push({ ...o, t: .72 }); t.cd = cd; t.pulse = 1; AU.fuse();
      } else if (t.id === 'rooster') {
        const k = L.some(f => this.towers.some(o => o.id === 'guard' && o.list.includes(f))) ? 1.5 : 1; for (const f of L) { if (f.d.boss) f.stun = Math.max(f.stun, .5); else { f.fear = (t.br === 0 ? 2.7 : D.fear + this.tier(t) * .2) * k; f.fearHurt = t.br === 0; f.stun = 0; } if (k > 1) this.combo('dawn', f); }
        t.cd = t.br === 1 ? 4.5 : D.cd; if (t.br === 1 && !ult) this.charge(4); t.pulse = 1.2; AU.crow(); UI.float(t.x, t.h + .5, t.z, say('喔——', 'Cock-a-doodle-doo!'), 'big'); W.spark({ k: 2, x: t.x, y: t.h * .7, z: t.z, s: .4, s1: 5, life: .6, c: [1.6, 1.1, .3] });
      } else if (t.id === 'tiger' && t.br === 1) { for (const f of L) { const g = this.hurt(f, D.dps * dm * 2.4, t, 'roar'); if (!f.d.boss) f.stun = Math.max(f.stun, .7); if (g) UI.float(f.x, f.d.h * f.r + .3, f.z, Math.round(g), 'hot'); } t.cd = 5; t.pulse = 1.4; W.shake = Math.max(W.shake, .12); AU.roar(.5); }
      else t.cd = .3;
    }
  },
  mothStep(f, dt) {
    const p = W.lamp.p; f.ph += dt * 9;
    if (f.st === 'fly') { const dx = p.x - f.x, dy = p.y - f.y, dz = p.z - f.z, d = Math.hypot(dx, dy, dz) || 1, w = Math.sin(this.time * 4 + f.uid) * 1.1; if (this.ultT > 0) return true; const s = f.d.v * dt; f.x += (dx / d + -dz / d * w * .5) * s; f.z += (dz / d + dx / d * w * .5) * s; f.y += dy / d * s * .8 + Math.sin(this.time * 7 + f.uid) * dt * .5; f.yaw = Math.atan2(dx, dz); if (d < .75) { f.st = 'cling'; f.ca = Math.random() * TAU; f.cy = Math.random() * .6 - .3; AU.moth(); UI.tut('moth'); } return true; }
    if (f.st === 'cling') { f.ct = (f.ct || 0) + dt; if (f.ct > 13) { this.kill(f); return true; } f.ca += dt * .8; f.x = p.x + Math.cos(f.ca) * .55; f.z = p.z + Math.sin(f.ca) * .55; f.y = p.y + f.cy; f.yaw = Math.atan2(p.x - f.x, p.z - f.z); return true; }
    if (f.st === 'fall') { f.vy -= 14 * dt; f.y += f.vy * dt; f.x += (f.vx || 0) * dt; f.z += (f.vz || 0) * dt; f.ph += dt * 10; if (f.y <= .05) { f.y = .05; f.st = 'down'; } return true; }
    if (f.stun <= 0) { f.st = 'fly'; f.vy = 0; return true; } return false;
  },
  bossStep(f, dt) {
    f.cd -= dt; f.cast = Math.max(0, (f.cast || 0) - dt); f.mouth = f.cast > 0 ? 1 : 0;
    if (f.id === 'mare') {
      if (f.cd <= 0 && f.stun <= 0) { f.cast = 3; f.cd = 9.5; this.grab = f; AU.roar(.7); UI.float(f.x, 4, f.z, say('来拿你的灯', 'Your lantern is mine'), 'big'); for (let i = 0; i < 2; i++) this.spawn('imp', f.lane, Math.max(0, f.s + .6 - i * 1.2)); }
      if (f.cast > 0) { const p = W.lamp.p; for (let i = 0; i < 2; i++) { const u = Math.random(); W.spark({ x: lerp(f.x, p.x, u), y: lerp(2, p.y, u) + Math.sin(u * 6 + this.time * 8) * .3, z: lerp(f.z, p.z, u), s: .2, life: .3, c: [1.1, .3, 1.8] }); } }
    } else if (f.cd <= 0 && f.stun <= 0) {
      f.cast = 1.3; f.cd = f.hp < f.max * .5 ? 8 : 11; const p = W.lamp.p, dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz) || 1; W.lamp.v.x += dx / d * 26; W.lamp.v.z += dz / d * 26; this.tgt.x = clamp(p.x + dx / d * 5, -13, 13); this.tgt.z = clamp(p.z + dz / d * 5, -8, 8); this.flame = Math.max(.15, this.flame - .4); W.shake = .5; AU.roar(1); UI.float(f.x, 4.2, f.z, say('吼——！', 'ROAR!'), 'big'); W.spark({ k: 2, x: f.x, y: 1, z: f.z, s: 1, s1: 13, life: .8, c: [.5, 1.2, 1.6] });
      this.towers.map(t => [Math.hypot(t.x - f.x, t.z - f.z), t]).filter(q => q[0] < 5).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(q => { q[1].stun = 3; });
      for (let i = 0; i < 40; i++) W.spark({ k: 1, x: f.x, y: .5 + Math.random() * 2, z: f.z, vx: dx / d * 9 + (Math.random() - .5) * 8, vy: Math.random() * 2, vz: dz / d * 9 + (Math.random() - .5) * 8, g: 1, s: .1, life: 1, c: [.8, .9, 1.2], vf: 5 });
    }
  },

  /* ---------- 画面同步 ---------- */
  sync(dt) {
    const ult = this.ultT > 0, U = W.U; U.uUlt.value += ((ult ? 1 : 0) - U.uUlt.value) * Math.min(1, dt * 7);
    const fogT = this.ev === 'fog' && this.inWave ? 1 : 0; U.uFog.value += (fogT - U.uFog.value) * Math.min(1, dt * 1.1); const sn = W.snow.material.uniforms; sn.uHeavy.value += ((this.ev === 'snow' && (this.inWave || this.state === 'prep') ? 1 : 0) - sn.uHeavy.value) * Math.min(1, dt); sn.uWind.value += dt * (this.wind ? this.wind.x * .016 : .004);
    let pi = 0; const pt = (x, y, z, I, r, g, b, R) => { if (pi < 10) { U.uPt.value[pi].set(x, y, z, I); U.uPc.value[pi++].set(r, g, b, R); } }; for (const f of this.fires) if (f.t >= 0) pt(f.x, f.y, f.z, 1.0 * Math.pow(1 - f.t / 2, 1.3), ...f.c, 8);
    for (const s of W.stones) { s.k += ((s.lit > 0 ? 1 : 0) - s.k) * Math.min(1, dt * 7); s.fire.uK.value = s.k; s.ring.uK.value = s.k; s.ring.uF.value = s.lit > 0 ? s.lit / this.litMax() : s.cd > 0 ? 1 - s.cd / this.cdMax() : 1; s.ring.uA.value = this.state === 'dawn' || this.state === 'title' ? 0 : 1; if (s.k > .02) pt(s.x, 1.25, s.z, s.k * (.95 + .08 * Math.sin(this.time * 12 + s.x)), 1, .52, .17, 2.9); }
    for (const b of this.boats) if (b && b.x !== undefined) pt(b.x, .75, b.z, .85 * b.k * (.95 + .06 * Math.sin(this.time * 9 + b.s)), 1, .46, .24, 2.3); W.stepRiver(dt, this.boats, !!MAPS[this.map].river);
    for (const t of this.towers) if (t.id === 'horse' && t.stun <= 0) pt(t.x, 1.3, t.z + .3, .55, 1, .72, .3, 1.7); while (pi < 10) U.uPt.value[pi++].w = 0;
    const night = clamp((this.wave - 10) / 5, 0, 1) * .10; if (this.state === 'dawn') { this.dawnT += dt; U.uDawn.value = clamp(U.uDawn.value + dt / 6, 0, 1); W.lamp.I += (.12 - W.lamp.I) * Math.min(1, dt * .8); } else U.uDawn.value += (night - U.uDawn.value) * Math.min(1, dt);
    if (this.open.some((v, i) => Math.abs(v - this.openT[i]) > .02)) { this.open = this.open.map((v, i) => v + (this.openT[i] - v) * Math.min(1, dt * 2.2)); if (this.open.every((v, i) => Math.abs(v - this.openT[i]) <= .02)) this.open = [...this.openT]; this._bk = (this._bk || 0) - dt; if (this._bk <= 0 || this.open.every((v, i) => v === this.openT[i])) { this._bk = .07; this.bakeOpen(); } }
    W.boyStep(dt, this.auto && ['wave', 'prep'].includes(this.state), this.inWave && this.boyOn());
    const L = W.lamp; W.lampMesh.material.uniforms.uEmK.value = clamp(L.I / .42, .02, 1);          // 灭灯时灯纸也跟着暗下来
    W.ring.material.uniforms.uF.value = this.flame; W.ring.material.uniforms.uUnder.value = this.gifts.under ? 1 : 0; W.ring.material.uniforms.uA.value = this.state === 'dawn' ? 0 : ult ? .15 : 1; W.ring.scale.setScalar(this.gifts.under ? 1.77 : 1);
    const draw = (t, k, o, sh, ghost) => { const u = sh.material.uniforms; if (ult && !ghost) { const a = t.ox + this.time * 2.6 * (t.uid % 2 ? 1 : -1); u.uL.value.set(t.x + Math.cos(a) * 6, Math.max(t.h * 1.35, 4.4), t.z + Math.sin(a) * 6); u.uA.value += (1 - u.uA.value) * Math.min(1, dt * 6); } else { u.uL.value.set(o.lx, o.ly, o.lz); u.uA.value = clamp(L.I * 1.3, 0, 1); } u.uT.value.set(t.x, t.z); u.uS.value.set(t.w, t.h); u.uDen.value = o.den; u.uPulse.value = t.pulse || 0; u.uUlt.value = U.uUlt.value; };
    const pose = t => { const a = Math.atan2(L.p.x - t.x, L.p.z - t.z); t.v.o.position.set(t.x, 0, t.z); t.yaw = lerp(t.yaw || 0, .5 * Math.sin(2 * a), Math.min(1, dt * 10)); t.v.p.rotation.set(-.34, t.yaw, 0); };
    for (const t of this.towers) {
      pose(t); t.pulse = Math.max(0, (t.pulse || 0) - dt * 3); t.glow = Math.max(0, t.glow - dt * 2); const m = t.v.p.material.uniforms; m.uGlow.value = Math.max(t.glow, this.sel === t ? .55 : 0, t.pulse * .4); m.uOff.value += ((t.stun > 0 ? 1 : 0) - m.uOff.value) * Math.min(1, dt * 8);
      if (!t.L[0].on) this.project(t, L.p, t.L[0], 1); draw(t, 0, t.L[0], t.v.sh); if (this.placing && this.placing.move === t) t.v.sh.visible = false; else t.v.sh.visible = t.stun <= 0;
      for (let i = 1; i < NSRC; i++) {                       // 其余光源投出的影子
        const o = t.L[i], show = o.on && !ult && t.stun <= 0 && !(this.placing && this.placing.move === t) && this.state !== 'dawn'; let m = t.v.ex[i]; if (!show) { if (m) m.visible = false; continue; }
        if (!m) { m = t.v.ex[i] = t.v.mk(); m.renderOrder = 2; if (i === 1) m.material.uniforms.uAcc.value.set('#8fb4ff'); } const u = m.material.uniforms, s = this.src[i]; m.visible = true; u.uL.value.set(o.lx, o.ly, o.lz); u.uT.value.set(t.x, t.z); u.uS.value.set(t.w, t.h); u.uDen.value = Math.min(1, o.den); u.uPulse.value = t.pulse * .6; u.uA.value = i === 1 ? .62 : clamp((s ? s.str : .5) * 1.12, .2, .95) * clamp(o.den * 2.4, .3, 1);
      }
    }
    if (this.ghost && this.ghost.on) { const g = this.ghost; pose(g); this.project(g, L.p, g.o || (g.o = {}), 1); draw(g, 0, g.o, g.v.sh, true); g.v.sh.material.uniforms.uRed.value = g.ok ? 0 : 1; g.v.p.material.uniforms.uOff.value = g.ok ? 0 : 1; }
    let li = 0; for (const f of this.foes) if (f.d.lamp && li < 8) U.uLant.value[li++].set(f.x, f.z, f.d.lamp, f.dead ? 1 - f.dead * 2 : 1); while (li < 8) U.uLant.value[li++].w = 0;
    Foes.begin();
    for (const f of this.foes) {
      const T = f._t || (f._t = [0, 0, 0, 0]); let r = 0, g = 0, b = 0, a = 0; if (f.fear > 0) { r = 1; g = .85; b = .3; a = .9; } else if (f.mark > 0) { r = 1; g = .42; b = .62; a = .75; } else if (f.slow > .3) { r = .3; g = .9; b = .6; a = .7; } if (f.gaze > 0 && a < .6) { r = 1; g = .85; b = .45; a = .6; } T[0] = r; T[1] = g; T[2] = b; T[3] = a;
      const hop = f.d.fly ? 0 : Math.abs(Math.sin(f.ph)) * .07 * f.d.s * (f.stun > 0 ? .1 : 1), grow = Math.min(1, f.born * 3 + .2);
      Foes.put({ type: f.id, x: f.x + (f.stun > 0 && !f.d.fly ? Math.sin(this.time * 40) * .025 : 0), y: f.y + hop, z: f.z, yaw: f.yaw, lean: f.id === 'dash' ? .22 : 0, roll: f.st === 'down' ? 2.6 : Math.sin(f.ph) * .05, s: f.d.s * grow * (f.dead ? 1 + f.dead * .5 : 1), flash: f.flash, shade: f.shade, phase: f.ph, fade: f.dead ? Math.min(1, f.dead * 2.2) : 0, tint: T, mouth: f.mouth, hp: f.d.boss || (U.uFog.value > .5 && Math.hypot(f.x - L.p.x, f.z - L.p.z) > 7) ? 0 : f.hp, max: f.max, top: f.d.h * f.d.s + .14, mark: f.mark > 0 });
    }
    Foes.end();
  },
};
