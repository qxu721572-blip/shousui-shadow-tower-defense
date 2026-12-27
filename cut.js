/* ============================================================
   cut.js  亲手剪纸：折纸、下剪、展开，剪成什么形状就投什么影子
   Cut your own: fold the sheet, snip it, unfold it. The outline you
   cut is the exact outline the shadow (and the hit test) uses.

   折起来的坐标：对折时 x 从折边往外 0..100，y 从上往下 0..240；
   团花时尖角朝下，x 是左右 -50..50，y 是离尖角的距离 0..100。
   一剪记成 ['s', 留另一片?, x, y, x, y ...]，一个花口记成 ['p', 花样, x, y, 角度0-23, 大小]
   ============================================================ */
const Cut = {
  R: 2, W: 400, H: 480, MAXOPS: 60, pat: null, stat: null,
  DYES: [
    { n: both('朱砂', 'Cinnabar'), c: '#ff6a3c', d: both('影中的祟离开后仍灼烧三秒', 'Sui keep burning for 3 s') },
    { n: both('石青', 'Azurite'), c: '#5fa8ff', d: both('影中的祟慢两成八', 'Sui move 28% slower') },
    { n: both('藤黄', 'Gamboge'), c: '#ffcf4a', d: both('在影中散去的祟多掉三成半铜钱', 'Banished Sui drop 35% more coins') },
    { n: both('胭脂', 'Rouge'), c: '#ff7fb0', d: both('影中的祟多受一成六伤害', 'Sui take 16% more damage') },
    { n: both('石绿', 'Malachite'), c: '#5fe0a0', d: both('影中有祟时，灭灯蓄势更快', 'Sui in its shadow charge Lights Out') },
  ],
  PUNCH: ['dot', 'moon', 'leaf', 'saw', 'flower'],
  PRESETS: [
    { n: both('白纸', 'Blank'), m: 0, ops: [] },
    { n: both('蝴蝶', 'Butterfly'), m: 0, ops: [['s', 0, -4, 74, 6, 62, 9, 40, 26, 18, 58, 4, 88, 9, 97, 36, 90, 66, 72, 90, 50, 104, 74, 112, 91, 134, 88, 164, 70, 188, 46, 194, 28, 178, 17, 152, 12, 178, 11, 206, 13, 246], ['p', 1, 60, 40, 2, 20], ['p', 0, 66, 60, 0, 7], ['p', 2, 26, 88, 21, 34], ['p', 1, 60, 162, 10, 16], ['p', 0, 60, 138, 0, 6], ['p', 3, 34, 124, 4, 18]] },
    { n: both('葫芦', 'Gourd'), m: 0, ops: [['s', 0, -4, 6, 6, 8, 7, 24, 11, 36, 30, 42, 42, 62, 36, 84, 20, 99, 32, 108, 62, 126, 76, 162, 66, 202, 42, 224, 30, 232, 32, 246], ['p', 4, 0, 170, 18, 34], ['p', 1, 22, 64, 5, 13], ['p', 2, 40, 196, 20, 24], ['p', 3, 44, 134, 21, 15], ['p', 0, 0, 74, 0, 8]] },
    { n: both('灯笼', 'Lantern'), m: 0, ops: [['s', 0, -4, 8, 8, 8, 10, 28, 36, 32, 40, 44, 72, 62, 90, 106, 72, 150, 40, 168, 36, 182, 26, 186, 30, 246], ['s', 0, 13, 246, 14, 194, 17, 246], ['p', 2, 30, 104, 6, 62], ['p', 2, 54, 105, 6, 50], ['p', 4, 0, 104, 18, 19], ['p', 1, 74, 105, 6, 14], ['p', 1, 0, 150, 0, 12], ['p', 0, 0, 60, 0, 5]] },
    { n: both('雪花', 'Snowflake'), m: 1, ops: [['s', 0, -15, 110, -5, 90, 0, 74, 5, 90, 15, 110], ['s', 0, 32, 92, 11, 80, 26, 66], ['s', 0, -28, 64, -5, 55, -24, 44], ['s', 0, 19, 43, 3, 37, 15, 27], ['p', 0, -14, 80, 0, 5], ['p', 2, 5, 61, 5, 12], ['p', 1, -15, 90, 22, 5], ['p', 0, -2, 22, 0, 2]] },
  ],

  /* ---------- 把剪下的每一笔落到展开的纸上 ---------- */
  cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; },
  /* 对折有两面，团花有十二瓣：同一笔画到每一瓣上 */
  each(x, m, fn) {
    const R = this.R; for (let i = 0; i < (m ? 12 : 2); i++) {
      x.save(); if (m) { x.setTransform(R, 0, 0, R, 100 * R, 100 * R); x.rotate(i * Math.PI / 6); x.scale(i % 2 ? -1 : 1, -1); } else x.setTransform(i ? -R : R, 0, 0, R, 100 * R, 0);
      x.beginPath(); if (m) { x.moveTo(0, -1); x.lineTo(-33, 120); x.lineTo(33, 120); } else x.rect(-.6, -6, 120, 260); x.closePath(); x.clip(); fn(x); x.restore();
    }
  },
  sheet(m) { const [c, x] = this.cv(this.W, this.H), R = this.R; x.fillStyle = '#fff'; x.beginPath(); if (m) x.arc(100 * R, 100 * R, 98 * R, 0, TAU); else x.rect(3 * R, 2 * R, 194 * R, 236 * R); x.fill(); return [c, x]; },
  curve(x, p) { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length - 2; i += 2) x.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); x.lineTo(p[p.length - 2], p[p.length - 1]); },
  /* 五种花口，都是剪纸里的老花样：圆孔、月牙、柳叶、锯齿、梅花 */
  punch(x, t, px, py, rot, sz) {
    const k = paperKit(x), a = rot / 24 * TAU; x.save(); x.translate(px, py); x.rotate(a); x.lineCap = x.lineJoin = 'round';
    if (t === 0) k.dot(0, 0, sz); else if (t === 1) k.moon(0, sz * .35, sz, 0, .62); else if (t === 2) k.leaf(-sz / 2, 0, sz, sz * .30, 0); else if (t === 3) k.saw(0, sz, sz * .95, -2.3, -.84, 5, sz * .62, .8);
    else for (let i = 0; i < 5; i++) k.leaf(Math.cos(i / 5 * TAU) * sz * .22, Math.sin(i / 5 * TAU) * sz * .22, sz * .78, sz * .30, i / 5 * TAU); x.restore();
  },
  apply(c, x, m, op) {
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
    if (op[0] === 'p') this.each(x, m, q => this.punch(q, op[1], op[2], op[3], op[4], op[5]));
    else { const p = op.slice(2), n = p.length, shut = n > 5 && Math.hypot(p[0] - p[n - 2], p[1] - p[n - 1]) < 14; this.each(x, m, q => { this.curve(q, p); q.lineWidth = 2.2; if (shut) { q.closePath(); q.fill(); } q.stroke(); }); }
    x.globalCompositeOperation = 'source-over'; x.setTransform(1, 0, 0, 1, 0, 0); return this.keep(c, x, m, op[0] === 's' && op[1]);
  },
  /* 剪断了就会落下：只留一片。原来的纸边占得越多，越像是不要的边角 */
  keep(c, x, m, other) {
    const w = this.W, h = this.H, im = x.getImageData(0, 0, w, h), d = im.data, lb = this._lb || (this._lb = new Int32Array(w * h)), st = this._st || (this._st = new Int32Array(w * h)); lb.fill(0); const B = this.border(m), C = [];
    for (let i = 0; i < w * h; i++) { if (lb[i] || d[i * 4 + 3] < 128) continue; const id = C.length + 1; let n = 0, area = 0, bd = 0; st[n++] = i; lb[i] = id; while (n) { const q = st[--n], X = q % w; area++; bd += B.m[q]; if (X && !lb[q - 1] && d[q * 4 - 1] > 127) { lb[q - 1] = id; st[n++] = q - 1; } if (X < w - 1 && !lb[q + 1] && d[q * 4 + 7] > 127) { lb[q + 1] = id; st[n++] = q + 1; } if (q >= w && !lb[q - w] && d[(q - w) * 4 + 3] > 127) { lb[q - w] = id; st[n++] = q - w; } if (q < w * (h - 1) && !lb[q + w] && d[(q + w) * 4 + 3] > 127) { lb[q + w] = id; st[n++] = q + w; } } C.push([id, area * (1 - .7 * bd / B.n), area]); }
    C.sort((a, b) => b[1] - a[1]); if (!C.length) return 0; const big = C.filter(q => q[2] > 1500), k = (other && big.length > 1 ? big[1] : C[0])[0]; for (let i = 0; i < w * h; i++) if (lb[i] !== k) d[i * 4 + 3] = 0; x.putImageData(im, 0, 0); return big.length;
  },
  border(m) { const K = '_b' + m; if (this[K]) return this[K]; const [, x] = this.sheet(m), w = this.W, h = this.H, d = x.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h); let n = 0; for (let y = 1; y < h - 1; y++) for (let X = 1; X < w - 1; X++) { const i = y * w + X; if (d[i * 4 + 3] > 127 && (d[i * 4 - 1] < 128 || d[i * 4 + 7] < 128 || d[(i - w) * 4 + 3] < 128 || d[(i + w) * 4 + 3] < 128)) { o[i] = 1; n++; } } return this[K] = { m: o, n }; },
  raster(p) { const [c, x] = this.sheet(p.m); for (const o of p.ops) this.apply(c, x, p.m, o); return c; },

  /* ---------- 展开：量尺寸、算本事 ---------- */
  measure(c, m) {
    const w = this.W, h = this.H, R = this.R, [t, x] = this.cv(w, h); x.drawImage(c, 0, 0);
    if (m) { const d = x.getImageData(0, 0, w, h).data; let y = h - 1; while (y > 100 * R && d[(y * w + w / 2) * 4 + 3] < 128) y--; x.fillStyle = '#fff'; x.fillRect(w / 2 - 2.6 * R, y - 3 * R, 5.2 * R, 224 * R - y); x.beginPath(); x.ellipse(w / 2, 222 * R, 17 * R, 5 * R, 0, 0, TAU); x.fill(); }   // 团花底下接一根小竹签
    const im = x.getImageData(0, 0, w, h), d = im.data, out = new Uint8Array(w * h), st = this._st || (this._st = new Int32Array(w * h)); let n = 0; const on = i => d[i * 4 + 3] > 127;
    for (let i = 0; i < w; i++) for (const q of [i, (h - 1) * w + i]) if (!on(q) && !out[q]) { out[q] = 1; st[n++] = q; } for (let y = 0; y < h; y++) for (const q of [y * w, y * w + w - 1]) if (!on(q) && !out[q]) { out[q] = 1; st[n++] = q; }
    while (n) { const q = st[--n], X = q % w; for (const [ok, r] of [[X, q - 1], [X < w - 1, q + 1], [q >= w, q - w], [q < w * (h - 1), q + w]]) if (ok && !out[r] && !on(r)) { out[r] = 1; st[n++] = r; } }
    let x0 = w, x1 = 0, y0 = h, y1 = 0, body = 0, paper = 0, edge = 0; for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = y * w + X; if (out[i]) continue; body++; if (X < x0) x0 = X; if (X > x1) x1 = X; if (y < y0) y0 = y; if (y > y1) y1 = y; if (on(i)) { paper++; if (!X || !y || X === w - 1 || y === h - 1 || !on(i - 1) || !on(i + 1) || !on(i - w) || !on(i + w)) edge++; } }
    if (!body) return null; const bw = x1 - x0 + 1, bh = y1 - y0 + 1, [bc, bx] = this.cv(bw, bh), [hc, hx] = this.cv(bw, bh), bi = bx.createImageData(bw, bh), hi = hx.createImageData(bw, bh);
    for (let y = 0; y < bh; y++) for (let X = 0; X < bw; X++) { const i = (y + y0) * w + X + x0, o = (y * bw + X) * 4; if (!out[i]) { bi.data.fill(255, o, o + 4); if (!on(i)) hi.data.fill(255, o, o + 4); } } bx.putImageData(bi, 0, 0); hx.putImageData(hi, 0, 0);
    const A = body / (R * R * 1e4), hole = 1 - paper / body, lace = edge / (2 * Math.sqrt(Math.PI * body)), full = m ? Math.PI * .98 * .98 : 1.94 * 2.36;
    const dps = 14 * clamp(Math.sqrt(1.9 / A), .72, 1.55) * (1 - .35 * hole), sweep = 11 * clamp(Math.pow(1.9 / A, .35), .8, 1.35) * (1 + clamp((lace - 1.2) / 5, 0, 1) * 1.15 + hole * .6);
    return { bc, hc, w: bw / R, h: bh / R, dps: +dps.toFixed(1), sweep: +sweep.toFixed(1), hole, lace, cut: 1 - paper / (R * R * 1e4) / full, area: A };
  },
  /* 换上一张新花样：重画贴图，已经摆出去的也一起换 */
  bake(p, px = 4.4) { const s = this.measure(this.raster(p), p.m); if (!s) return null; return { s, art: this.art(s, this.DYES[p.dye].c, px) }; },
  art(s, col, px) { PAPERCUTS.mine = { w: s.w, h: s.h, body: k => k.ctx.drawImage(s.bc, -s.w / 2, -s.h, s.w, s.h), cut: k => k.ctx.drawImage(s.hc, -s.w / 2, -s.h, s.w, s.h) }; return buildPapercut('mine', col, px); },
  has() { return !!this.pat; },
  label() { return (this.pat && this.pat.name) || say('自剪', 'My Cut'); },
  load() { try { const s = localStorage.getItem('shousui.cut'); if (s) this.pat = this.decode(s); } catch (e) { this.pat = null; } },
  save(p) { this.pat = p; try { localStorage.setItem('shousui.cut', this.encode(p)); } catch (e) { } },
  sync() { const T = TOWERS.mine, s = this.stat, p = this.pat; if (!s || !p) return; T.dps = s.dps; T.sweep = s.sweep; T.dye = p.dye; T.col = this.DYES[p.dye].c; },

  /* ---------- 花样码：一串字，发给别人就能剪出同一张 ---------- */
  encode(p) {
    const b = [1, p.m | p.dye << 1], nm = [...new TextEncoder().encode(p.name || '')].slice(0, 36); b.push(nm.length, ...nm, p.ops.length); const X = v => clamp(Math.round(v) + 60, 0, 255), Y = v => clamp(Math.round(v) + 8, 0, 255);
    for (const o of p.ops) { if (o[0] === 'p') b.push(128 | o[1], X(o[2]), Y(o[3]), o[4] | 0, clamp(Math.round(o[5]), 1, 120)); else { const q = o.slice(2); b.push((o[1] ? 64 : 0) | q.length / 2, ...q.map((v, i) => i % 2 ? Y(v) : X(v))); } }
    return 'SS1.' + btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  decode(s) {
    s = String(s).trim(); const m = /SS1\.([\w-]{4,6000})/.exec(s); if (!m) throw new Error('code'); const b = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); let i = 0; const g = () => { if (i >= b.length) throw new Error('short'); return b[i++]; };
    if (g() !== 1) throw new Error('version'); const f = g(), p = { m: f & 1, dye: Math.min(this.DYES.length - 1, f >> 1), name: '', ops: [] }, n = Math.min(36, g()); p.name = this.clean(new TextDecoder().decode(b.slice(i, i + n))); i += n; const k = Math.min(this.MAXOPS, g());
    for (let j = 0; j < k; j++) { const h = g(); if (h & 128) p.ops.push(['p', Math.min(4, h & 7), g() - 60, g() - 8, g() % 24, clamp(g(), 1, 120)]); else { const q = ['s', h & 64 ? 1 : 0]; for (let c = 0; c < (h & 63); c++) q.push(g() - 60, g() - 8); if (q.length >= 6) p.ops.push(q); } } return p;
  },
  clean(s) { return String(s).replace(/[<>&"'`\\\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 12); },
  /* 手抖的点去掉，只留要紧的 */
  thin(p, e = .9) {
    const n = p.length / 2, K = new Uint8Array(n); K[0] = K[n - 1] = 1; const S = [[0, n - 1]]; while (S.length) { const [a, b] = S.pop(); let d = 0, k = -1; const ax = p[a * 2], ay = p[a * 2 + 1], vx = p[b * 2] - ax, vy = p[b * 2 + 1] - ay, L = Math.hypot(vx, vy) || 1e-6; for (let i = a + 1; i < b; i++) { const wx = p[i * 2] - ax, wy = p[i * 2 + 1] - ay, t = clamp((wx * vx + wy * vy) / L / L, 0, 1), q = Math.hypot(wx - vx * t, wy - vy * t); if (q > d) { d = q; k = i; } } if (d > e) { K[k] = 1; S.push([a, k], [k, b]); } }
    const o = []; for (let i = 0; i < n; i++) if (K[i]) o.push(Math.round(p[i * 2]), Math.round(p[i * 2 + 1])); return o.length / 2 > 60 ? this.thin(p, e * 1.5) : o;
  },
};
Cut.DYES.forEach(live); Cut.PRESETS.forEach(live);
TOWERS.mine = {
  get name() { return Cut.label(); }, cost: 85, col: '#ff6a3c', dps: 12, sweep: 14, dye: 0,
  get desc() { const d = Cut.DYES[this.dye]; return say(`您亲手剪的。剪成什么形状，就投什么影子。${d.n}：${d.d}。`, `Cut by your own hand. Its shadow is exactly the shape you cut. ${d.n}: ${d.d}.`); },
  up: [{ n: both('锦上添花', 'Gilded Lily'), d: both('颜色的效力翻倍', 'Its dye works twice as hard') }, { n: both('神来之笔', 'Master Stroke'), d: both('影子大三成，甩灯横扫伤害变为 2.4 倍', 'Shadow 30% larger, lantern sweep damage ×2.4') }],
};
live(TOWERS.mine.up); TORDER.push('mine');
