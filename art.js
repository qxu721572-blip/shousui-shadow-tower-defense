/* ============================================================
   art.js  剪纸：全部用 canvas 现画，不用任何外部图片
   坐标：100 单位 = 场景里的 1 个单位，原点在底边正中，向上为负
   ============================================================ */
const TAU = Math.PI * 2;

/* 一张剪纸 = 实心轮廓(body) + 镂空(cut)。cut 里可以用 ink() 把某处补回来 */
function paperKit(ctx) {
  const k = {
    ctx,
    mode(op) { ctx.globalCompositeOperation = op; },
    leaf(x, y, len, wid, ang, bend = 0) {           // 柳叶形
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * .42, -wid + bend, len, bend * .6);
      ctx.quadraticCurveTo(len * .42, wid + bend, 0, 0);
      ctx.fill(); ctx.restore();
    },
    moon(x, y, r, ang, thick = .55) {               // 月牙纹
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(-r, 0);
      ctx.quadraticCurveTo(0, -r * 1.25, r, 0);
      ctx.quadraticCurveTo(0, -r * 1.25 * (1 - thick), -r, 0);
      ctx.fill(); ctx.restore();
    },
    saw(cx, cy, r, a0, a1, n, len, base = .72) {    // 锯齿纹，沿圆弧排开
      for (let i = 0; i < n; i++) {
        const a = a0 + (a1 - a0) * (i + .5) / n, da = (a1 - a0) / n * base / 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - da) * r, cy + Math.sin(a - da) * r);
        ctx.lineTo(cx + Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len));
        ctx.lineTo(cx + Math.cos(a + da) * r, cy + Math.sin(a + da) * r);
        ctx.fill();
      }
    },
    dot(x, y, r, ry) { ctx.beginPath(); ctx.ellipse(x, y, r, ry || r, 0, 0, TAU); ctx.fill(); },
    ell(x, y, rx, ry, a = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, TAU); ctx.fill(); },
    poly(p) { ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); },
    path(s, stroke) { const p = new Path2D(s); stroke ? (ctx.lineWidth = stroke, ctx.stroke(p)) : ctx.fill(p); },
    line(x0, y0, x1, y1, w) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); },
    flower(x, y, r, n = 5, a0 = -Math.PI / 2, fat = .56) {
      for (let i = 0; i < n; i++) {
        const a = a0 + i / n * TAU;
        k.ell(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .52, r * fat * .82, a);
      }
      k.dot(x, y, r * .4);
    },
    flowerCut(x, y, r, n = 5, a0 = -Math.PI / 2) {  // 花心与花瓣上的刻痕
      for (let i = 0; i < n; i++) {
        const a = a0 + i / n * TAU;
        k.leaf(x + Math.cos(a) * r * .34, y + Math.sin(a) * r * .34, r * .5, r * .11, a);
        const b = a + Math.PI / n;
        k.line(x + Math.cos(b) * r * .42, y + Math.sin(b) * r * .42, x + Math.cos(b) * r * .72, y + Math.sin(b) * r * .72, r * .07);
      }
      k.dot(x, y, r * .15);
    },
    spiral(x, y, r, turns, w, dir = 1, a0 = 0) {    // 旋纹
      ctx.lineWidth = w; ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, a = a0 + dir * t * turns * TAU, q = r * (1 - t * .86);
        ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      ctx.stroke();
    },
    taper(pts, w0, w1) {                            // 由粗到细的枝条
      const L = pts.length - 1, out = [], back = [];
      const at = t => {
        const f = t * L, i = Math.min(L - 1, f | 0), u = f - i;
        const p = j => pts[Math.max(0, Math.min(L, j))];
        const c = d => .5 * ((2 * p(i)[d]) + (p(i + 1)[d] - p(i - 1)[d]) * u + (2 * p(i - 1)[d] - 5 * p(i)[d] + 4 * p(i + 1)[d] - p(i + 2)[d]) * u * u + (3 * p(i)[d] - p(i - 1)[d] - 3 * p(i + 1)[d] + p(i + 2)[d]) * u * u * u);
        return [c(0), c(1)];
      };
      const N = 36;
      for (let i = 0; i <= N; i++) {
        const t = i / N, a = at(Math.max(0, t - .01)), b = at(Math.min(1, t + .01)), c = at(t);
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (typeof w1 === 'function' ? w1(t) : w0 + (w1 - w0) * t) / 2;
        const nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w;
        out.push([c[0] + nx, c[1] + ny]); back.unshift([c[0] - nx, c[1] - ny]);
      }
      k.poly(out.concat(back));
      return at;
    },
    mirror(fn) { fn(1); ctx.save(); ctx.scale(-1, 1); fn(-1); ctx.restore(); },
    ink(fn) { ctx.globalCompositeOperation = 'source-over'; fn(); ctx.globalCompositeOperation = 'destination-out'; },
    text(s, x, y, size, font) { ctx.font = `${size}px ${font || '"SSTitle","Ma Shan Zheng","KaiTi",serif'}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); },
  };
  return k;
}

const PAPERCUTS = {
  /* ---------- 竹 ---------- */
  bamboo: {
    w: 130, h: 250,
    body(k) {
      const stalk = (x, lean, h, w) => {
        const n = Math.round(h / 38);
        for (let i = 0; i < n; i++) {
          const y0 = -i * h / n, y1 = -(i + 1) * h / n + 2.6, x0 = x + lean * (i / n) ** 1.4, x1 = x + lean * ((i + 1) / n) ** 1.4, s = w * (1 - .35 * i / n) / 2;
          k.poly([[x0 - s, y0], [x0 - s * .82, (y0 + y1) / 2], [x1 - s, y1], [x1 + s, y1], [x0 + s * .82, (y0 + y1) / 2], [x0 + s, y0]]);
          k.ctx.fillRect(x1 - s * 1.35, y1 - 2.4, s * 2.7, 4.6);
        }
      };
      stalk(-8, -10, 236, 13); stalk(16, 14, 205, 11); stalk(-26, -16, 120, 8);
      const spray = (x, y, a, s) => { for (const [d, l] of [[-.62, 40], [-.2, 50], [.22, 46], [.62, 34]]) k.leaf(x, y, l * s, 5.6 * s, a + d); };
      spray(-16, -226, 2.5, .95); spray(-13, -205, .75, 1); spray(24, -192, .55, .9); spray(26, -168, 2.35, .85);
      spray(-20, -150, 2.7, .92); spray(18, -126, .7, .95); spray(-36, -112, 2.55, .72); spray(-14, -96, .95, .7); spray(-30, -70, 2.75, .6);
      k.line(-16, -226, -12, -205, 3); k.line(18, -126, 12, -112, 3); k.line(26, -168, 22, -150, 3);
      k.path('M-52 0 C-44 -16 -30 -12 -24 -18 C-14 -28 2 -20 8 -24 C22 -32 34 -18 42 -16 C52 -14 54 -6 56 0 Z');
    },
    cut(k) {
      const vein = (x, y, a, s) => { for (const [d, l] of [[-.62, 40], [-.2, 50], [.22, 46], [.62, 34]]) k.leaf(x + Math.cos(a + d) * l * .2 * s, y + Math.sin(a + d) * l * .2 * s, l * .55 * s, 1.5 * s, a + d); };
      vein(-16, -226, 2.5, .95); vein(-13, -205, .75, 1); vein(24, -192, .55, .9); vein(26, -168, 2.35, .85); vein(-20, -150, 2.7, .92); vein(18, -126, .7, .95); vein(-36, -112, 2.55, .72);
      for (let i = 0; i < 6; i++) k.leaf(-10.5 - i * 1.6, -8 - i * 39, -24, 1.3, Math.PI / 2 + .04);
      for (let i = 0; i < 5; i++) k.leaf(15 + i * 2.2, -30 - i * 38, -20, 1.1, Math.PI / 2 - .05);
      k.moon(-30, -8, 9, 0); k.moon(2, -10, 12, 0); k.moon(34, -7, 9, 0);
    },
  },
  /* ---------- 布老虎 ---------- */
  tiger: {
    w: 220, h: 158,
    body(k) {
      const c = k.ctx;
      k.path('M-20 -112 C10 -124 52 -120 74 -104 C96 -88 98 -58 88 -36 L88 -6 Q88 0 82 0 L60 0 Q54 0 54 -6 L52 -30 C40 -24 16 -22 2 -28 L2 -6 Q2 0 -4 0 L-24 0 Q-30 0 -30 -6 L-30 -34 L-46 -34 L-46 -6 Q-46 0 -52 0 L-72 0 Q-78 0 -78 -6 L-74 -60 Z');
      k.taper([[78, -92], [100, -96], [103, -122], [88, -142], [74, -134]], 17, 12); k.dot(73, -133, 9);
      k.ell(-48, -88, 52, 45);
      k.dot(-88, -130, 17); k.dot(-10, -132, 17);
      k.saw(-48, -88, 48, .25, 2.9, 11, 13, 1.02);
      k.saw(20, -80, 40, -2.3, -.5, 9, 9, 1);
    },
    cut(k) {
      k.dot(-89, -131, 9.5); k.dot(-9, -133, 9.5);
      k.ink(() => { k.dot(-88, -128, 5); k.dot(-10, -130, 5); });
      // 王
      k.leaf(-64, -121, 32, 3.4, 0); k.leaf(-60, -112, 24, 3, 0); k.leaf(-65, -102.5, 34, 3.4, 0); k.ctx.fillRect(-50, -122, 4.4, 20);
      // 眼
      k.mode('destination-out');
      for (const s of [-1, 1]) {
        k.ell(-48 + s * 24, -88, 13.5, 11.5, s * .18);
        k.ink(() => k.dot(-48 + s * 21.5, -87, 6.6));
        k.dot(-48 + s * 20, -89.5, 2.2);
        k.moon(-48 + s * 25, -101, 13, s * .32, .5);
        for (let i = 0; i < 3; i++) k.leaf(-48 + s * 24, -70 + i * 6, 24 - i * 3, 1.7, s > 0 ? -.12 + i * .2 : Math.PI + .12 - i * .2);
      }
      k.poly([[-55, -78], [-41, -78], [-48, -70]]);
      k.path('M-48 -68 C-50 -58 -64 -57 -66 -66', 3); k.path('M-48 -68 C-46 -58 -32 -57 -30 -66', 3);
      k.moon(-48, -52, 9, Math.PI, .62);
      // 身上的花纹
      k.flowerCut(56, -78, 23, 6);
      k.saw(56, -78, 25, 0, TAU, 16, 7, .55);
      for (let i = 0; i < 4; i++) k.moon(14 + i * 1.5, -100 + i * 17, 12, -1.35, .5);
      k.moon(30, -108, 9, .1, .5); k.moon(88, -62, 10, 1.4, .5);
      for (const x of [-62, -14, 71]) { k.moon(x, -13, 11, 0, .5); for (let i = -1; i <= 1; i++) k.leaf(x + i * 7, -8, 7, 1.5, Math.PI / 2); }
      k.moon(98, -98, 6, .7); k.moon(103, -116, 6, 0); k.moon(95, -134, 6, -.8);
      k.spiral(74, -133, 6, 1.2, 2);
    },
  },
  /* ---------- 桃枝瓶 ---------- */
  peach: {
    w: 176, h: 208,
    body(k) {
      k.path('M-20 0 L20 0 C22 -8 40 -18 40 -40 C40 -60 14 -62 13 -74 L22 -82 L-22 -82 L-13 -74 C-14 -62 -40 -60 -40 -40 C-40 -18 -22 -8 -20 0 Z');
      k.taper([[2, -74], [-10, -104], [10, -132], [-4, -164], [14, -194]], 11, 3);
      k.taper([[-6, -100], [-34, -116], [-46, -142], [-70, -150]], 8, 2.5);
      k.taper([[9, -128], [38, -134], [52, -158], [74, -166]], 7.5, 2.5);
      k.taper([[-8, -106], [28, -106], [50, -112], [66, -104]], 6, 2);
      k.taper([[-42, -138], [-38, -160], [-46, -176]], 4.5, 2);
      for (const [x, y, r] of [[-68, -150, 18], [-28, -118, 19], [16, -190, 17], [-6, -158, 18], [44, -146, 20], [72, -170, 15], [62, -106, 17], [-46, -178, 14], [14, -120, 13]]) k.flower(x, y, r);
      for (const [x, y] of [[30, -178], [-24, -186], [80, -140], [-82, -126], [28, -96]]) { k.dot(x, y, 5.4); }
      k.line(30, -178, 18, -180, 2.4); k.line(-24, -186, -6, -166, 2.4); k.line(80, -140, 52, -148, 2.4); k.line(-82, -126, -58, -140, 2.4);
      for (const [x, y, a, l] of [[-52, -122, 2.7, 22], [30, -152, -1.9, 22], [-14, -138, -2.7, 22], [48, -126, .5, 22], [-20, -92, 2.9, 24], [24, -98, .2, 24]]) k.leaf(x, y, l, 5, a);
    },
    cut(k) {
      for (const [x, y, r] of [[-68, -150, 18], [-28, -118, 19], [16, -190, 17], [-6, -158, 18], [44, -146, 20], [72, -170, 15], [62, -106, 17], [-46, -178, 14], [14, -120, 13]]) k.flowerCut(x, y, r);
      k.flowerCut(0, -38, 17, 8); k.saw(0, -38, 19, 0, TAU, 14, 5, .55);
      k.ctx.fillRect(-15, -78, 30, 2.6); k.ctx.fillRect(-9, -70, 18, 2.4);
      for (const s of [-1, 1]) { k.moon(s * 30, -40, 10, s * 1.57, .5); k.moon(s * 14, -7, 7, 0, .5); k.moon(s * 20, -56, 6, s * .9, .5); }
      k.moon(0, -6, 6, 0, .5);
    },
  },
  /* ---------- 爆竹 ---------- */
  cracker: {
    w: 112, h: 226,
    body(k) {
      k.ctx.fillRect(-2.6, -186, 5.2, 186);
      k.ctx.save(); k.ctx.translate(0, -190); k.ctx.rotate(Math.PI / 4); k.ctx.fillRect(-20, -20, 40, 40); k.ctx.restore();
      k.dot(0, -222, 4); k.dot(-31, -190, 4); k.dot(31, -190, 4);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
        const y = -152 + i * 20.5;
        k.ctx.save(); k.ctx.translate(s * 5, y); k.ctx.rotate(s * .72); k.ctx.fillRect(s > 0 ? 0 : -36, -7.2, 36, 14.4);
        k.line(s * 36, 0, s * 43, -3, 2.2); k.dot(s * 44, -3.5, 2.6); k.ctx.restore();
      }
      k.path('M-15 -44 L15 -44 L15 -14 L-15 -14 Z');
      for (let i = -3; i <= 3; i++) k.leaf(i * 4.4, -16, 18, 2.8, Math.PI / 2 - i * .12);
      k.path('M-40 0 C-34 -11 -22 -8 -14 -11 C-4 -15 6 -14 14 -11 C24 -8 34 -11 40 0 Z');
    },
    cut(k) {
      k.text('福', 0, -188, 30);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
        const y = -152 + i * 20.5;
        k.ctx.save(); k.ctx.translate(s * 5, y); k.ctx.rotate(s * .72);
        k.ctx.fillRect(s > 0 ? 5 : -7.4, -5, 2.4, 10); k.ctx.fillRect(s > 0 ? 29 : -31.4, -5, 2.4, 10);
        k.leaf(s > 0 ? 10 : -26, 0, 16, 2.6, 0); k.ctx.restore();
      }
      k.moon(0, -35, 9, 0, .5); k.moon(0, -26, 9, 0, .5); k.moon(0, -17, 9, 0, .5);
    },
  },
  /* ---------- 雄鸡 ---------- */
  rooster: {
    w: 220, h: 196,
    body(k) {
      const F = [[24, -84, 74, -188, 16], [28, -80, 98, -164, 16], [32, -76, 104, -132, 15], [32, -72, 100, -100, 14], [30, -68, 88, -72, 12]];
      for (const [x0, y0, x1, y1, w] of F) k.taper([[x0, y0], [x0 + (x1 - x0) * .35, y0 + (y1 - y0) * .78], [x1 - 6, y1 + 2], [x1 + 2, y1 + 24], [x1 - 8, y1 + 38]], w, t => w * Math.sin(Math.PI * (0.18 + t * .8)));
      k.path('M-52 -166 C-36 -170 -30 -152 -30 -138 C-26 -118 8 -108 40 -92 C50 -84 44 -58 26 -46 C6 -34 -24 -34 -44 -52 C-62 -68 -66 -92 -62 -112 C-60 -126 -66 -134 -66 -148 C-66 -158 -60 -164 -52 -166 Z');
      k.poly([[-62, -156], [-88, -148], [-63, -142]]); k.poly([[-62, -146], [-80, -140], [-60, -136]]);
      for (const [x, y, r] of [[-62, -172, 7], [-53, -179, 8.5], [-42, -178, 8.5], [-33, -169, 7.5]]) k.dot(x, y, r);
      k.path('M-66 -170 L-30 -166 L-34 -156 L-62 -160 Z');
      k.ell(-66, -126, 6, 11, .15); k.ell(-57, -124, 5, 9, 0);
      k.saw(-46, -116, 20, .3, 2.4, 7, 12, 1);
      k.line(-18, -42, -22, -14, 6); k.line(6, -42, 6, -14, 6);
      for (const [x, y] of [[-22, -14], [6, -14]]) { k.line(x, y, x - 15, y + 3, 4); k.line(x, y, x + 11, y + 3, 4); k.line(x, y - 6, x + 9, y - 10, 3.4); }
      k.path('M-62 0 C-56 -14 -44 -9 -36 -13 C-20 -21 0 -14 12 -14 C26 -14 40 -12 48 0 Z');
    },
    cut(k) {
      k.dot(-52, -152, 5.4); k.ink(() => k.dot(-52.6, -152, 2.5));
      k.saw(-48, -136, 12, .5, 2.5, 5, 10, .5); k.saw(-46, -124, 20, .45, 2.45, 7, 11, .5); k.saw(-42, -112, 30, .5, 2.3, 8, 11, .5);
      // 翅
      k.path('M-22 -92 C-2 -98 22 -90 34 -78 C22 -58 -2 -52 -18 -62 C-28 -70 -30 -84 -22 -92 Z');
      k.ink(() => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r > 1); i++) k.moon(-14 + i * 12 + r * 4, -80 + r * 9 + i * 1.5, 7.2, .15, .75); k.flower(-14, -85, 6); });
      for (let i = 0; i < 4; i++) k.moon(-44 + i * 13, -48 + Math.abs(i - 1.6) * -3, 7, Math.PI + .1, .5);
      const F = [[24, -84, 74, -188, 4], [28, -80, 98, -164, 4], [32, -76, 104, -132, 3.8], [32, -72, 100, -100, 3.4], [30, -68, 88, -72, 3]];
      for (const [x0, y0, x1, y1, w] of F) k.taper([[x0 + (x1 - x0) * .2, y0 + (y1 - y0) * .5], [x0 + (x1 - x0) * .42, y0 + (y1 - y0) * .82], [x1 - 7, y1 + 3], [x1 + 1, y1 + 24]], w, t => w * Math.sin(Math.PI * t) + .6);
      k.moon(-34, -5, 9, 0); k.moon(-8, -6, 11, 0); k.moon(22, -5, 9, 0);
    },
  },
  /* ---------- 鲤鱼 ---------- */
  carp: {
    w: 184, h: 190,
    mid: [[-60, -128], [-34, -158], [6, -164], [42, -140], [54, -102], [40, -66]],
    prof: t => 10 + 48 * Math.sin(Math.PI * Math.min(1, t * .92 + .1)) ** .8 * (1 - t * .42),
    body(k) {
      const o = PAPERCUTS.carp;
      k.taper(o.mid, 0, o.prof);
      k.dot(-58, -127, 11); k.line(-66, -124, -84, -112, 2.6); k.line(-64, -120, -74, -102, 2.6); k.dot(-84, -112, 2.6); k.dot(-74, -102, 2.6);
      // 尾、背鳍、腹鳍
      k.path('M44 -74 C30 -62 6 -66 -10 -50 C4 -46 14 -40 22 -44 C24 -30 40 -18 60 -20 C54 -34 60 -52 54 -70 Z');
      k.path('M-26 -180 C-8 -204 30 -192 52 -166 C66 -152 72 -132 72 -118 C64 -128 56 -140 40 -156 C20 -174 -6 -180 -26 -180 Z');
      k.path('M-22 -132 C-36 -116 -34 -98 -20 -90 C-18 -106 -8 -116 0 -130 Z'); k.path('M22 -108 C10 -100 6 -88 12 -78 C22 -82 34 -90 36 -98 Z');
      // 浪花与莲
      k.path('M-86 0 C-90 -22 -72 -38 -56 -32 C-54 -46 -32 -50 -24 -36 C-14 -46 6 -44 10 -30 C22 -40 44 -36 46 -22 C62 -32 84 -20 84 0 Z');
      k.taper([[-70, -30], [-80, -52], [-64, -62], [-56, -50]], 8, 4); k.taper([[66, -22], [82, -42], [70, -54], [60, -44]], 8, 4);
    },
    cut(k) {
      k.dot(-50, -136, 7); k.ink(() => k.dot(-51, -136, 3.6));
      k.moon(-33, -141, 17, 1.95, .35);
      const S = [[-14, -156], [0, -159], [14, -157], [28, -150], [39, -139], [46, -126], [50, -112], [50, -98], [46, -85]];
      for (const [i, [x, y]] of S.entries()) {
        const a = Math.atan2((S[i + 1] || [x - 6, y + 13])[1] - y, (S[i + 1] || [x - 6, y + 13])[0] - x);
        for (let r = -1; r <= 1; r++) { const d = 13 - i * .7, nx = -Math.sin(a) * r * d, ny = Math.cos(a) * r * d; k.moon(x + nx + (r ? 6 * Math.cos(a) : 0), y + ny + (r ? 6 * Math.sin(a) : 0), 6.6 - i * .28, a + Math.PI / 2, .62); }
      }
      for (let i = 0; i < 6; i++) { const t = i / 5; k.leaf(-4 + t * 62, -184 + t * t * 38 + t * 8, 15, 1.7, 1.9 - t * .9); }
      for (let i = 0; i < 4; i++) { k.leaf(36 - i * 7, -62 + i * 3, 20, 1.7, 2.75 - i * .1); k.leaf(46 + i * 1.5, -58, 28 - i * 3, 1.7, 1.95 - i * .22); }
      for (let i = 0; i < 3; i++) k.leaf(-12 - i * 5, -124, 24, 1.6, 1.9 + i * .1);
      for (const [x, y, r] of [[-60, -10, 17], [-24, -14, 19], [14, -10, 17], [52, -8, 17]]) { k.moon(x, y, r, 0, .28); k.moon(x, y + 5, r * .62, 0, .4); }
    },
  },
  /* ---------- 走马灯 ---------- */
  horse: {
    w: 156, h: 222,
    body(k) {
      const c = k.ctx;
      k.path('M-40 0 C-36 -12 -22 -10 -14 -16 L-6 -34 L6 -34 L14 -16 C22 -10 36 -12 40 0 Z');
      c.fillRect(-46, -46, 92, 13); c.fillRect(-54, -150, 108, 106); c.fillRect(-60, -156, 120, 10); c.fillRect(-60, -52, 120, 9);
      k.path('M-74 -152 C-58 -158 -34 -166 -22 -186 L22 -186 C34 -166 58 -158 74 -152 C62 -150 -62 -150 -74 -152 Z');
      k.path('M-20 -184 C-18 -196 -8 -200 -6 -206 L6 -206 C8 -200 18 -196 20 -184 Z'); k.dot(0, -211, 7);
      k.mirror(() => { k.line(70, -153, 70, -128, 2.6); k.dot(70, -126, 5.5); for (let i = -1; i <= 1; i++) k.leaf(70 + i * 2.4, -124, 30, 2.4, Math.PI / 2 - i * .1); });
    },
    cut(k) {
      const c = k.ctx; c.fillRect(-45, -140, 90, 84);
      k.ink(() => {                                         // 窗里一匹跑马
        k.ell(-2, -99, 23, 11.5, -.06); k.ell(15, -101, 12, 11); k.ell(-19, -99, 12, 12);
        k.taper([[16, -104], [26, -118], [33, -126]], 17, 9); k.taper([[30, -127], [38, -121], [42, -115]], 10, 6); k.poly([[29, -131], [31, -138], [35, -130]]);
        k.taper([[20, -94], [31, -87], [40, -90]], 7, 3); k.taper([[14, -92], [24, -80], [19, -70]], 7, 3); k.taper([[-22, -92], [-33, -84], [-42, -76]], 8, 3); k.taper([[-14, -90], [-16, -78], [-28, -69]], 8, 3);
        k.taper([[-29, -104], [-40, -109], [-45, -98]], 8, 2); for (let i = 0; i < 5; i++) k.leaf(27 - i * 4.4, -127 + i * 4.6, 13, 2.8, 3.5 + i * .06);
      });
      k.dot(35, -124, 1.4); k.moon(-2, -97, 8, .1, .5);
      k.mirror(() => { for (let i = 0; i < 5; i++) { c.fillRect(-1, 0, 0, 0); k.dot(10 + i * 10, -48, 2.4); k.dot(10 + i * 10, -151, 2.2); } k.moon(30, -164, 11, .42, .5); k.moon(12, -172, 9, .1, .5); k.moon(18, -6, 8, 0, .5); k.moon(9, -193, 5, .6, .5); c.fillRect(48, -138, 2.6, 80); });
    },
  },
  /* ---------- 门神 ---------- */
  guard: {
    w: 206, h: 276,
    body(k) {
      const c = k.ctx;
      k.mirror(() => {
        // 靠旗
        k.line(6, -178, 52, -262, 3); k.path('M52 -264 L34 -226 L84 -240 Z');
        k.line(8, -172, 80, -226, 3); k.path('M82 -230 L58 -204 L98 -198 Z');
        // 靴与战裙
        k.path('M8 0 L40 0 C42 -8 36 -14 28 -16 L28 -34 L10 -34 Z');
        k.path('M0 -112 L32 -112 C44 -84 56 -52 66 -26 C56 -20 48 -30 40 -22 C32 -16 26 -28 16 -20 C10 -16 4 -20 0 -16 Z');
        // 身
        k.path('M0 -178 L34 -178 C40 -156 38 -132 32 -108 L0 -108 Z');
        k.ell(43, -166, 23, 19, .35); k.saw(43, -166, 17, -.6, 1.7, 6, 12, 1);
        // 袖与手
        k.path('M40 -158 C62 -150 74 -134 76 -118 C66 -108 50 -112 40 -122 C36 -134 34 -146 40 -158 Z'); k.dot(76, -116, 9);
        // 飘带
        k.taper([[34, -110], [58, -98], [66, -76], [88, -70], [94, -50]], 8, 3);
        // 盔翅
        k.path('M22 -216 C36 -224 46 -238 44 -250 C34 -244 24 -236 18 -226 Z');
      });
      // 兵器：左锏右戟
      k.ctx.fillRect(73, -262, 5.4, 256); k.path('M75.7 -276 L84 -256 L75.7 -246 L67.4 -256 Z'); k.path('M78 -248 C92 -250 98 -238 96 -226 C92 -234 86 -236 78 -234 Z');
      k.ctx.fillRect(-79, -238, 7, 230); k.ctx.fillRect(-86, -124, 21, 6); k.dot(-75.5, -238, 6); for (let i = 0; i < 5; i++) k.ctx.fillRect(-82, -224 + i * 20, 13, 4);
      // 头、须、盔
      k.ell(0, -205, 24, 27); k.path('M-27 -212 C-26 -238 -14 -246 0 -248 C14 -246 26 -238 27 -212 Z');
      k.dot(0, -252, 7); k.path('M-4 -254 C-10 -266 -4 -274 0 -276 C4 -274 10 -266 4 -254 Z');
      k.path('M-24 -200 C-32 -176 -22 -156 -14 -148 L-9 -158 L-4 -142 L0 -152 L4 -142 L9 -158 L14 -148 C22 -156 32 -176 24 -200 Z');
    },
    cut(k) {
      k.mirror(s => {
        k.path('M52 -254 L42 -232 L70 -240 Z'); k.path('M80 -223 L66 -208 L88 -203 Z');
        k.ell(11, -208, 7.6, 4.6, -.22); k.ink(() => k.dot(10, -208, 2.7));
        k.leaf(4, -216, 19, 3, -.42); k.moon(16, -197, 5, .5, .5);
        k.leaf(3, -192, 17, 2.4, .5);
        for (let i = 0; i < 4; i++) k.leaf(4 + i * 5, -184 + i * 1.5, 22 - i * 3, 1.4, 1.6 - i * .12);
        k.saw(0, -228, 13, -.5, .5, 1, 5, .5); k.moon(18, -228, 6, -.9, .5);
        k.spiral(44, -166, 11, 1.3, 3, 1, .4); k.saw(43, -166, 13, -1.8, 1.4, 7, 5, .5);
        for (let r = 0; r < 4; r++) for (let i = 0; i < 2 + (r > 1); i++) k.moon(9 + i * 12 + (r % 2) * 5, -98 + r * 15, 6, 0, .6);
        k.moon(10, -30, 7, Math.PI, .5); k.moon(28, -34, 7, Math.PI, .5); k.moon(48, -36, 7, Math.PI - .2, .5);
        k.ctx.fillRect(0, -116, 30, 2.6); k.ctx.fillRect(0, -106, 30, 2.6);
        k.moon(55, -136, 9, .7, .5); k.moon(62, -122, 8, .7, .5);
        k.leaf(14, -8, 18, 2, 0);
      });
      k.flowerCut(0, -132, 15, 8); k.saw(0, -132, 16, 0, TAU, 12, 5, .5);
      k.dot(0, -204, 0.1); k.leaf(0, -206, 9, 1.6, Math.PI / 2); k.moon(0, -236, 8, 0, .5); k.dot(0, -224, 3.6); k.dot(0, -111, 5);
    },
  },
};

/* 生成一套贴图：
   paint  正面彩稿（朱红剪纸，镂空处透出彩色薄纸，外沿一圈金线）
   mask   影子用：R=实心轮廓 G=有纸的部分 B=到边缘的距离
   hit    命中判定用的低清实心轮廓 */
function buildPapercut(id, accent, px = 5.2) {
  const def = PAPERCUTS[id], pad = 10;
  const W = Math.round((def.w + pad * 2) * px), H = Math.round((def.h + pad) * px);
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(px, 0, 0, px, W / 2, H); x.lineCap = x.lineJoin = 'round'; return [c, x]; };
  const [cb, xb] = mk(), [cr, xr] = mk();
  xb.fillStyle = xb.strokeStyle = xr.fillStyle = xr.strokeStyle = '#fff';
  def.body(paperKit(xb)); def.body(paperKit(xr));
  xr.globalCompositeOperation = 'destination-out'; def.cut(paperKit(xr)); xr.globalCompositeOperation = 'source-over';

  // 彩稿
  const [cp, xp] = mk(); xp.setTransform(1, 0, 0, 1, 0, 0);
  const tint = (src, fill) => { const [t, x] = mk(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = fill; x.fillRect(0, 0, W, H); return t; };
  const gold = tint(cb, '#f3cf86');
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; xp.drawImage(gold, Math.cos(a) * px * 1.5, Math.sin(a) * px * 1.5); }
  let g = xp.createLinearGradient(0, 0, 0, H); g.addColorStop(0, accent); g.addColorStop(1, '#ffdf9a');
  xp.drawImage(tint(cb, g), 0, 0);
  g = xp.createLinearGradient(0, 0, W * .3, H); g.addColorStop(0, '#e03a26'); g.addColorStop(.6, '#c4241a'); g.addColorStop(1, '#8f1517');
  xp.drawImage(tint(cr, g), 0, 0);

  // 掩膜（含距离场）
  const mw = 256, mh = Math.round(256 * H / W), t = document.createElement('canvas'); t.width = mw; t.height = mh;
  const tx = t.getContext('2d', { willReadFrequently: true }); tx.drawImage(cb, 0, 0, mw, mh);
  const A = tx.getImageData(0, 0, mw, mh).data; tx.clearRect(0, 0, mw, mh); tx.drawImage(cr, 0, 0, mw, mh);
  const B = tx.getImageData(0, 0, mw, mh).data;
  const inside = new Float32Array(mw * mh), outside = new Float32Array(mw * mh);
  for (let i = 0; i < mw * mh; i++) { const on = A[i * 4 + 3] > 127; inside[i] = on ? 1e9 : 0; outside[i] = on ? 0 : 1e9; }
  edt(inside, mw, mh); edt(outside, mw, mh);
  const data = new Uint8Array(mw * mh * 4), R = 22;
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    const i = y * mw + x, o = ((mh - 1 - y) * mw + x) * 4, sd = Math.sqrt(inside[i]) - Math.sqrt(outside[i]);
    data[o] = A[i * 4 + 3]; data[o + 1] = B[i * 4 + 3]; data[o + 2] = Math.max(0, Math.min(255, 128 + sd / R * 127)); data[o + 3] = 255;
  }
  const hw = 48, hh = Math.round(48 * H / W), hit = new Uint8Array(hw * hh);
  for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) hit[y * hw + x] = data[(Math.floor((y + .5) / hh * mh) * mw + Math.floor((x + .5) / hw * mw)) * 4 + 2] > 104 ? 1 : 0;
  return { id, paint: cp, mask: { data, w: mw, h: mh }, hit: { d: hit, w: hw, h: hh }, w: (def.w + pad * 2) / 100, h: (def.h + pad) / 100 };
}
/* Felzenszwalb 精确距离变换 */
function edt(g, w, h) {
  const n = Math.max(w, h), f = new Float32Array(n), d = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  const run = (len, get, set) => {
    for (let q = 0; q < len; q++) f[q] = get(q);
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < len; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
    for (let q = 0; q < len; q++) set(q, d[q]);
  };
  for (let x = 0; x < w; x++) run(h, q => g[q * w + x], (q, a) => { g[q * w + x] = a; });
  for (let y = 0; y < h; y++) run(w, q => g[y * w + q], (q, a) => { g[y * w + q] = a; });
}
