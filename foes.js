/* ============================================================
   foes.js  九种祟的模型（全部代码捏的），每种一个实例批次
   肢体编号：1/2 左右手脚  3/4 翅膀  5 下颌  6 飘动的尾巴
   ============================================================ */
const FOE_GEO = {
  /* 通用身子：水滴形，下摆破碎 */
  _body(g, o) {
    const { top = '#1c2150', bot = '#58cfe6', r = .4, h = 1, seg = 16, y0 = 0, em = .0, ragged = .1, sq = 1 } = o;
    const pr = [[0, 1], [.34, .985], [.66, .90], [.90, .72], [.98, .5], [.92, .28], [1.04, .08], [.9, 0]].reverse();
    const geo = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(p[0] * r, p[1] * h)), seg), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h, a = Math.atan2(p.getX(i), p.getZ(i)); if (y < .2) p.setY(i, p.getY(i) + (Math.sin(a * 5) * .5 + .5) * ragged * h * (1 - y * 4)); p.setZ(i, p.getZ(i) * sq); }
    g.add(geo, bot, m4(0, y0, 0), em, 0, [0, 0, 0], true, [top, y0 + h * .04, y0 + h * .62]);
  },
  _face(g, y, z, s = 1, o = {}) {
    const e = o.eye || '#dffcff', gap = o.gap || .15;
    for (const k of [-1, 1]) { g.add(new THREE.SphereGeometry(.108 * s, 10, 8), e, m4(k * gap * s, y, z, 0, 0, k * (o.tilt || 0), o.wide || 1, o.tall || 1.2, .5), .55); g.add(new THREE.SphereGeometry(  .046 * s, 8, 6), '#0a0c1e', m4(k * gap * s * .92, y - .01, z + .054 * s, 0, 0, 0, 1, 1.3, .5)); }
    if (o.mouth !== 0) g.add(new THREE.SphereGeometry(.062 * s, 8, 6), '#0a0c1e', m4(0, y - .17 * s, z + .012, 0, 0, 0, o.mouth || 1, .62, .4));
  },
  _hands(g, x, y, z, s = 1, c = '#f4f7ff') {
    for (const k of [-1, 1]) {
      const pv = [k * x * .72, y + .16 * s, 0], l = k < 0 ? 1 : 2;
      g.add(new THREE.SphereGeometry(.105 * s, 9, 7), c, m4(k * x, y, z, 0, 0, 0, .85, 1, .6), .16, l, pv);
      for (let i = -1; i <= 1; i++) g.add(new THREE.SphereGeometry(.042 * s, 6, 5), c, m4(k * x + i * .062 * s, y - .115 * s, z + .015, 0, 0, i * .25, .8, 1.7, .8), .16, l, pv);
    }
  },
  _wisp(g, y, c, s = 1) { for (let i = 0; i < 4; i++) g.add(new THREE.SphereGeometry((.115 - i * .022) * s, 8, 6), c, m4(0, y + i * .1 * s, -i * .045 * s), .22, 6, [0, y - .05, 0]); },

  imp() { const g = new Geo(), F = FOE_GEO; F._body(g, { r: .37, h: .92, top: '#232a66' }); F._face(g, .62, .315); F._hands(g, .47, .42, .14); F._wisp(g, .92, '#4fb6e0'); return g; },
  dash() {
    const g = new Geo(), F = FOE_GEO; F._body(g, { r: .28, h: 1.02, top: '#0f3f46', bot: '#5cf0c0', ragged: .2 }); F._face(g, .74, .235, .92, { tilt: .5, tall: .8, eye: '#eafff2' }); F._hands(g, .37, .5, -.12, .85);
    g.add(new THREE.TorusGeometry(.225, .06, 6, 12), '#ff5a7a', m4(0, .55, 0, Math.PI / 2, 0, 0)); for (let i = 0; i < 7; i++) g.box(.15 - i * .012, .05, .16, '#ff5a7a', m4(.08, .55 - i * .012, -.3 - i * .14), .1); const n = g.L.length; for (let i = n - 7 * 36; i < n; i++) { g.L[i] = 6; g.V[i * 3 + 1] = .55; g.V[i * 3 + 2] = -.2; }
    F._wisp(g, 1.0, '#52e3b4', .8); return g;
  },
  brute() {
    const g = new Geo(), F = FOE_GEO; F._body(g, { r: .56, h: 1.12, top: '#3b2a5c', bot: '#8d7be0', ragged: .07 }); F._face(g, .76, .47, 1.05, { tall: .75, tilt: -.35, gap: .19, mouth: 2.1 }); F._hands(g, .69, .46, .16, 1.7);
    for (const k of [-1, 1]) g.add(new THREE.ConeGeometry(.1, .4, 6), '#e9dcc0', m4(k * .3, 1.16, 0, 0, 0, -k * .45), .05); g.add(new THREE.SphereGeometry(.36, 12, 8), '#b9aef2', m4(0, .36, .28, 0, 0, 0, 1, .8, .82));
    for (let i = -1; i <= 1; i += 2) g.box(.2, .04, .03, '#3b2a5c', m4(i * .05, .40 + i * .06, .585, -.15, 0, .5 * i)); for (const k of [-1, 1]) g.add(new THREE.ConeGeometry(.035, .11, 5), '#ffffff', m4(k * .08, .57, .51, Math.PI, 0, 0)); return g;
  },
  glow() {
    const g = new Geo(), F = FOE_GEO; F._body(g, { r: .36, h: 1.0, top: '#16382f', bot: '#6cf2a4' }); F._face(g, .66, .305, .95, { eye: '#eaffdf' }); F._hands(g, .45, .5, .2);
    g.add(new THREE.ConeGeometry(.5, .3, 9), '#39442c', m4(0, 1.02, 0)); g.add(new THREE.ConeGeometry(.52, .05, 9), '#6a7a4a', m4(0, .87, 0));
    g.cyl(.018, .018, .9, '#4a3324', m4(.45, .78, .5, 1.15, 0, 0)); g.add(new THREE.SphereGeometry(.2, 12, 9), '#4dff9a', m4(.45, .66, .92, 0, 0, 0, 1, 1.15, 1), 1.0, 6, [.45, .95, .9]); g.cyl(.09, .09, .05, '#2b3a2a', m4(.45, .9, .92), 0); return g;
  },
  para() {
    const g = new Geo(), F = FOE_GEO; F._body(g, { r: .35, h: .92, top: '#46204f', bot: '#f08ad0' }); F._face(g, .62, .295, .95, { eye: '#fff0fb', tall: 1.35 }); F._hands(g, .44, .44, .15);
    g.cyl(.02, .02, 1.5, '#54362a', m4(.3, .95, .12)); const n = 12;
    for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, R = .86, P = [0, .42, 0, Math.sin(a) * R, 0, Math.cos(a) * R, Math.sin(b) * R, 0, Math.cos(b) * R], c = new THREE.Color(i % 2 ? '#ffd9ee' : '#d8559c'); g.raw(P, [c.r, c.g, c.b, .1, c.r, c.g, c.b, .1, c.r, c.g, c.b, .1], m4(.3, 1.42, .12)); }
    g.add(new THREE.TorusGeometry(.5, .028, 4, 24), '#fff3da', m4(.3, 1.60, .12, Math.PI / 2, 0, 0)); g.add(new THREE.SphereGeometry(.05, 6, 5), '#54362a', m4(.3, 1.87, .12)); return g;
  },
  moth() {
    const g = new Geo(); g.add(new THREE.SphereGeometry(.12, 9, 7), '#e9dfc8', m4(0, .2, 0, 0, 0, 0, .8, .8, 1.9)); g.add(new THREE.SphereGeometry(.1, 9, 7), '#8a7f9c', m4(0, .22, .24)); for (const k of [-1, 1]) { g.add(new THREE.SphereGeometry(.04, 6, 5), '#ffef9a', m4(k * .06, .25, .31), .7); g.cyl(.008, .008, .26, '#cfc4e4', m4(k * .08, .34, .37, .8, 0, -k * .5)); }
    const wing = (k, P, c, em) => { const q = []; for (let i = 1; i < P.length - 1; i++) for (const j of [0, i, i + 1]) q.push(k * P[j][0], .22, P[j][1]); const cc = new THREE.Color(c), C = []; for (let i = 0; i < q.length / 3; i++) C.push(cc.r, cc.g, cc.b, em); const n = g.L.length; g.raw(q, C, m4()); for (let i = n; i < g.L.length; i++) { g.L[i] = k > 0 ? 3 : 4; g.V[i * 3 + 1] = .22; } };
    for (const k of [-1, 1]) { wing(k, [[.05, .12], [.34, .42], [.66, .40], [.70, .16], [.42, -.04], [.05, -.02]], '#cbbbe8', .12); wing(k, [[.05, 0], [.40, -.05], [.50, -.28], [.30, -.46], [.05, -.16]], '#9a86c8', .12); const n = g.L.length; g.add(new THREE.CircleGeometry(.085, 10), '#ffd27a', m4(k * .47, .232, .22, -Math.PI / 2, 0, 0), .5, k > 0 ? 3 : 4, [0, .22, 0]); }
    return g;
  },
  tri() {
    const g = new Geo(), F = FOE_GEO; const cs = [['#5a1f2c', '#ff8f7a'], ['#5a3a18', '#ffcf6a'], ['#1f3f5a', '#6ad4ff']];
    for (let i = 0; i < 3; i++) { const y = i * .5, r = .37 - i * .035; g.add(new THREE.SphereGeometry(r, 14, 10), cs[i][1], m4(0, y + .34, 0, 0, 0, 0, 1, .86, 1), 0, 0, [0, 0, 0], true, [cs[i][0], y + .1, y + .62]); F._face(g, y + .38, r * .86, .82, { mouth: i === 1 ? 1.8 : 1 }); }
    F._hands(g, .47, .34, .1, .9); F._wisp(g, 1.62, '#6ad4ff', .8); return g;
  },
  thief() {
    const g = new Geo(), F = FOE_GEO; F._body(g, { r: .36, h: .95, top: '#5a3410', bot: '#ffc64a' }); F._face(g, .64, .305, 1, { tilt: -.3 }); F._hands(g, .44, .62, .1); g.add(new THREE.TorusGeometry(.33, .07, 6, 14), '#c23a2c', m4(0, .84, 0, Math.PI / 2, 0, 0)); g.box(.1, .3, .04, '#c23a2c', m4(.2, .72, .28, .2, 0, .3));
    g.add(new THREE.SphereGeometry(.42, 12, 9), '#c9302a', m4(0, .82, -.42, 0, 0, 0, 1, 1.05, .9)); g.cyl(.12, .2, .2, '#c9302a', m4(0, 1.32, -.42)); g.add(new THREE.TorusGeometry(.13, .035, 5, 12), '#ffd76a', m4(0, 1.26, -.42, Math.PI / 2, 0, 0), .3);
    for (const [x, y, z, r] of [[-.16, 1.5, -.4, .3], [.15, 1.46, -.5, -.4], [.02, 1.6, -.38, .1]]) { g.add(new THREE.SphereGeometry(.17, 10, 6), '#ffd24a', m4(x, y, z, 0, 0, r, 1.35, .55, .8), .45); g.add(new THREE.SphereGeometry(.1, 8, 6), '#ffe48a', m4(x, y + .07, z, 0, 0, r), .45); } return g;
  },
  mare() {
    const g = new Geo(), F = FOE_GEO, r = mulberry(8); F._body(g, { r: .62, h: 1.35, top: '#170f33', bot: '#7a48d8', ragged: .16 });
    for (let i = 0; i < 13; i++) { const a = r() * TAU, y = .75 + r() * .55, q = .42 - (y - .75) * .28; g.add(new THREE.IcosahedronGeometry(.17 + r() * .13, 1), r() < .4 ? '#3c2574' : '#1c1240', m4(Math.sin(a) * q, y, Math.cos(a) * q * .8 - .1), .03); }
    for (const [x, y, s] of [[-.2, 1.02, 1.5], [.22, 1.0, 1.7], [0, 1.28, 1.05], [-.33, .74, .85], [.36, .72, .8], [.02, .78, .95]]) { g.add(new THREE.SphereGeometry(.088 * s, 10, 8), '#ffe9a8', m4(x, y, .50 + (1 - Math.abs(x)) * .1, 0, 0, 0, 1, 1.05, .5), .6); g.add(new THREE.SphereGeometry(.04 * s, 8, 6), '#c01838', m4(x, y, .555 + (1 - Math.abs(x)) * .1, 0, 0, 0, .55, 1.6, .5), .4); }
    F._hands(g, .92, .62, .3, 2.5, '#d9c9ff'); for (const k of [-1, 1]) g.add(new THREE.ConeGeometry(.09, .55, 5), '#1c1240', m4(k * .34, 1.55, -.05, 0, 0, -k * .5)); return g;
  },
  nian() {
    const g = new Geo(), B = '#1c5a78', B2 = '#0f2f4c', GOLD = '#ffb43a', r = mulberry(4);
    g.add(new THREE.SphereGeometry(.5, 16, 12), B, m4(0, .74, -.28, 0, 0, 0, 1, .92, 1.5), 0, 0, [0, 0, 0], true, ['#2f8fa8', .5, 1.2]);
    for (let i = 0; i < 26; i++) { const a = r() * TAU, z = -.9 + r() * 1.1; g.add(new THREE.ConeGeometry(.07, .16, 5), '#58d0d0', m4(Math.sin(a) * .47, .78 + Math.abs(Math.cos(a)) * .40, z, -.9, 0, -a * .2), .05); }
    for (const [x, z, l] of [[-.33, .16, 1], [.33, .16, 2], [-.33, -.72, 2], [.33, -.72, 1]]) { const pv = [x, .66, z]; g.cyl(.17, .13, .58, B, m4(x, .4, z), 0, 8); const n = g.L.length - 96; for (let i = g.L.length - 1; i >= 0 && i >= g.L.length - 200; i--) { if (Math.abs(g.P[i * 3] - x) < .2 && Math.abs(g.P[i * 3 + 2] - z) < .2 && g.P[i * 3 + 1] < .72 && g.L[i] === 0 && i >= n) { g.L[i] = l; g.V[i * 3] = pv[0]; g.V[i * 3 + 1] = pv[1]; g.V[i * 3 + 2] = pv[2]; } } g.add(new THREE.SphereGeometry(.18, 9, 7), B2, m4(x, .1, z + .05, 0, 0, 0, 1, .62, 1.25), 0, l, pv); for (let i = -1; i <= 1; i++) g.add(new THREE.ConeGeometry(.034, .12, 5), '#fff3d8', m4(x + i * .09, .06, z + .27, 1.5, 0, 0), .1, l, pv); }
    // 头
    g.add(new THREE.SphereGeometry(.46, 16, 12), B, m4(0, 1.12, .52, 0, 0, 0, 1.12, .92, .95), 0, 0, [0, 0, 0], true, ['#37a0b4', .9, 1.5]); g.add(new THREE.SphereGeometry(.27, 12, 9), '#e8f4ee', m4(0, 1.02, .88, 0, 0, 0, 1.35, .62, .7)); g.add(new THREE.SphereGeometry(.105, 9, 7), '#d8301f', m4(0, 1.16, 1.06, 0, 0, 0, 1.4, .8, .8), .1);
    g.add(new THREE.SphereGeometry(.27, 12, 9), '#d8301f', m4(0, .84, .80, 0, 0, 0, 1.3, .42, .85), .1, 5, [0, .92, .5]); for (const k of [-1, 1]) { g.add(new THREE.ConeGeometry(.05, .2, 6), '#ffffff', m4(k * .2, .90, 1.02, Math.PI, 0, 0), .2); g.add(new THREE.ConeGeometry(.045, .17, 6), '#ffffff', m4(k * .15, .93, .98), .2, 5, [0, .92, .5]); }
    for (const k of [-1, 1]) { g.add(new THREE.SphereGeometry(.13, 10, 8), '#ffe14a', m4(k * .24, 1.30, .86, 0, 0, 0, 1, 1, .6), .85); g.add(new THREE.SphereGeometry(.055, 8, 6), '#3a0808', m4(k * .235, 1.29, .935, 0, 0, 0, .6, 1.5, .5)); for (let i = 0; i < 3; i++) g.add(new THREE.ConeGeometry(.055, .24, 5), GOLD, m4(k * (.16 + i * .1), 1.44 + i * .0, .84 - i * .05, .5, 0, -k * (1.0 + i * .25)), .35); }
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 15; i++) { const a = -2.3 + i / 14 * 4.6, R = .50 + ring * .08; g.add(new THREE.ConeGeometry(.115, .46 - ring * .06, 5), i % 2 ? GOLD : '#ff6a2a', m4(Math.sin(a) * R * 1.12, 1.12 + Math.cos(a) * R * .95, .36 - ring * .2, 0, 0, -a), .32); }
    g.add(new THREE.ConeGeometry(.11, .72, 7), '#ffe9b8', m4(0, 1.78, .62, .25, 0, 0), .18); for (let i = 0; i < 4; i++) g.add(new THREE.TorusGeometry(.10 - i * .018, .016, 4, 10), '#d89a3a', m4(0, 1.56 + i * .14, .56 + i * .035, Math.PI / 2 + .25, 0, 0));
    for (let i = 0; i < 7; i++) g.add(new THREE.ConeGeometry(.16 - i * .012, .4, 6), i % 2 ? GOLD : '#ff6a2a', m4(Math.sin(i) * .07, .95 + i * .13, -1.08 - i * .07, -.6 + i * .1, 0, Math.sin(i * 2) * .3), .32, 6, [0, .85, -1]);
    return g;
  },
};

const TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.34, 0, 0));   // 微微后仰，俯视时也看得清脸

const Foes = {
  CAP: 110,
  init() {
    this.b = {}; const mat = W.solidMat(true);
    for (const k in FOE_GEO) {
      if (k[0] === '_') continue; const g = FOE_GEO[k]().done(), cap = FOES[k].boss ? 3 : this.CAP;
      const st = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage), ti = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iState', st); g.setAttribute('iTint', ti);
      const m = new THREE.InstancedMesh(g, mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; W.scene.add(m); this.b[k] = { m, st, ti, n: 0, cap };
    }
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3();
  },
  begin() { for (const k in this.b) this.b[k].n = 0; this.bn = 0; this.hn = 0; },
  /* f: {type,x,y,z,yaw,lean,s,flash,shade,phase,fade,tint:[r,g,b,a],mouth,hp,max} */
  put(f) {
    const b = this.b[f.type]; if (!b || b.n >= b.cap) return; const i = b.n++;
    const sq = 1 + Math.sin(f.phase * 2) * .035;
    this._q.setFromEuler(this._e.set(f.lean || 0, f.yaw, f.roll || 0, 'YXZ')).premultiply(TILT);
    this._m.compose(this._p.set(f.x, f.y, f.z), this._q, this._s.set(f.s / Math.sqrt(sq), f.s * sq, f.s / Math.sqrt(sq))); b.m.setMatrixAt(i, this._m);
    b.st.setXYZW(i, f.flash, f.shade, f.phase, f.fade); b.ti.setXYZW(i, f.tint[0], f.tint[1], f.tint[2], f.mouth ? 2 : f.tint[3]);
    // 脚下的影子，朝灯的反方向拉长
    if (this.bn < 160 && f.fade < .4) {
      const L = W.lamp.p, H = f.s * .95, gy = f.y; let dx = f.x - L.x, dz = f.z - L.z; const d = Math.hypot(dx, dz) || 1, len = Math.min(5, H * d / Math.max(.8, L.y - H)) * W.lamp.I, w = f.s * .92; dx /= d; dz /= d;
      this._m.compose(this._p.set(f.x + dx * (len * .42 + gy * .5), .008, f.z + dz * (len * .42 + gy * .5)), this._q.setFromEuler(this._e.set(0, Math.atan2(dx, dz), 0)), this._s.set(w, 1, w + len)); W.blobs.setMatrixAt(this.bn++, this._m);
    }
    if (f.max && f.hp < f.max && f.hp > 0 && this.hn < 160) { const j = this.hn++; W.barA.setXYZW(j, f.x, f.y + f.top, f.z, Math.min(2.6, .55 + f.s * .5) * (f.boss ? 1.6 : 1)); W.barB.setXYZW(j, f.hp / f.max, 1, f.mark ? 1 : 0, 0); }
  },
  end() {
    for (const k in this.b) { const b = this.b[k]; b.m.count = b.n; b.m.instanceMatrix.needsUpdate = b.st.needsUpdate = b.ti.needsUpdate = true; }
    W.blobs.count = this.bn; W.blobs.instanceMatrix.needsUpdate = true; W.bars.geometry.instanceCount = this.hn; W.barA.needsUpdate = W.barB.needsUpdate = true;
  },
};
