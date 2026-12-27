/* ============================================================
   shop.js  剪刀台：在折好的红纸上下剪，右边即时看展开的样子和影子
   The scissors table: snip the folded sheet, watch it unfold
   ============================================================ */
const Shop = {
  p: null, tool: 's', undo: [], scraps: [], cv: null, st: null, art: null, path: null, t: 0, on: false,
  ICON: { s: 'M4 5l12.500 11M4 17L16.500 6', },
  init() {
    const T = [['s', both('剪刀', 'Scissors')], ['0', both('圆孔', 'Dot')], ['1', both('月牙', 'Crescent')], ['2', both('柳叶', 'Willow leaf')], ['3', both('锯齿', 'Sawtooth')], ['4', both('梅花', 'Plum blossom')]]; this.tools = T.map(t => live({ k: t[0], n: t[1] }));
    this.tools.forEach(t => { const b = el('button', 'tl'); b.dataset.k = t.k; const c = el('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#ffe3c0'; x.translate(32, 32); if (t.k === 's') this.scissors(x, 0, 0, -Math.PI / 4, 1.25, '#ffe3c0'); else Cut.punch(x, +t.k, 0, t.k === '1' ? 4 : t.k === '3' ? -2 : 0, 0, [13, 20, 42, 17, 22][+t.k]); b.append(c, el('span')); b.onclick = () => { this.tool = t.k; this.refresh(); }; $('tools').append(b); });
    Cut.DYES.forEach((d, i) => { const b = el('button', 'dy'); b.style.setProperty('--c', d.c); b.onclick = () => { this.p.dye = i; this.remake(); }; $('dyes').append(b); });
    Cut.PRESETS.forEach((q, i) => { const b = el('button', 'ps'); b.onclick = () => { this.push(); this.p.ops = JSON.parse(JSON.stringify(q.ops)); if (i || !this.p.ops.length && this.p.m === undefined) this.p.m = q.m; this.rebuild(); }; $('pres').append(b); });
    for (const m of [0, 1]) { const b = el('button', 'md'); b.onclick = () => { if (this.p.m === m) return; this.push(); this.p.m = m; this.p.ops = []; this.rebuild(); }; $('modes').append(b); }
    $('sundo').onclick = () => { const u = this.undo.pop(); if (!u) return; Object.assign(this.p, JSON.parse(u)); this.rebuild(); }; $('sflip').onclick = () => { const o = this.p.ops[this.p.ops.length - 1]; if (!o || o[0] !== 's') return; this.push(); o[1] = o[1] ? 0 : 1; this.rebuild(); };
    $('shx').onclick = () => this.close(); $('suse').onclick = () => this.use(); $('sname').addEventListener('input', e => { this.p.name = Cut.clean(e.target.value); });
    $('scopy').onclick = async () => { const s = Cut.encode(this.p); let ok = false; try { await navigator.clipboard.writeText(s); ok = true; } catch (e) { } $('scode').value = s; if (!ok) { $('scode').focus(); $('scode').select(); try { ok = document.execCommand('copy'); } catch (e) { } } this.say(ok ? say('花样码已复制，发给朋友就能剪出同一张', 'Pattern code copied. Send it to a friend to share this cut') : say('请从框里自己复制花样码', 'Please copy the code from the box')); };
    $('sload').onclick = () => { const v = $('scode').value; if (!v.trim()) { this.say(say('先把花样码贴进框里', 'Paste a pattern code into the box first')); return; } try { const p = Cut.decode(v); this.push(); this.p = p; $('sname').value = p.name; this.rebuild(); this.say(say('照着花样剪好了', 'Cut from the pattern')); } catch (e) { this.say(say('这串花样码认不出来', 'That pattern code is not valid')); } };
    const f = $('fold'); f.addEventListener('pointerdown', e => { if (e.button) return; AU.start(); try { f.setPointerCapture(e.pointerId); } catch (_) { } const q = this.pt(e); this.path = [...q]; this.dn = 1; }); f.addEventListener('pointermove', e => { this.hover = this.pt(e); if (!this.dn) return; const q = this.hover, n = this.path.length; if (this.tool !== 's') { this.path[2] = q[0]; this.path[3] = q[1]; return; } if (Math.hypot(q[0] - this.path[n - 2], q[1] - this.path[n - 1]) > 1.2 && n < 1600) { this.path.push(...q); AU.snip(); } });
    const up = () => { if (!this.dn) return; this.dn = 0; this.commit(); }; f.addEventListener('pointerup', up); f.addEventListener('pointercancel', () => { this.dn = 0; this.path = null; }); f.addEventListener('pointerleave', () => { this.hover = null; });
    this.label();
  },
  label() {
    document.querySelectorAll('#tools .tl').forEach((b, i) => { b.lastChild.textContent = this.tools[i].n; b.title = this.tools[i].n; }); document.querySelectorAll('#dyes .dy').forEach((b, i) => { const d = Cut.DYES[i]; b.title = `${d.n}: ${d.d}`; b.innerHTML = `<i></i><span>${d.n}</span>`; });
    document.querySelectorAll('#pres .ps').forEach((b, i) => { b.textContent = Cut.PRESETS[i].n; }); const M = [say('对折', 'Fold in half'), say('团花（折六瓣）', 'Round (six petals)')]; document.querySelectorAll('#modes .md').forEach((b, i) => { b.textContent = M[i]; }); $('sname').placeholder = say('给它取个名字', 'Name your cut'); $('scode').placeholder = say('花样码', 'Pattern code'); if (this.p) this.refresh();
  },
  open() {
    if (!this._ok) { this._ok = 1; this.init(); } this.on = true; $('shop').hidden = false; if (G.state !== 'title') G.paused = true; this.undo = []; this.scraps = []; this.path = null; this.p = JSON.parse(JSON.stringify(Cut.pat || { m: 0, dye: 0, name: '', ops: [] })); $('sname').value = this.p.name; $('scode').value = ''; this.size(); this.rebuild(); this.say(this.p.ops.length ? '' : say('从纸边剪进去，再剪出来，边角就会落下。画个圈能剪出镂空。', 'Snip in from an edge and back out, and the scrap falls away. Draw a loop to cut a hole.')); if (!this.raf) { this.last = performance.now(); this.loop(); }
  },
  close() { this.on = false; $('shop').hidden = true; if (G.state !== 'title') G.paused = !$('pause').hidden; UI.refresh(); },
  use() {
    if (!this.st || this.st.cut < .06) { this.say(say('纸还没怎么剪呢，再下几剪', 'Hardly cut yet. A few more snips')); AU.no(); return; } this.p.name = Cut.clean($('sname').value); Cut.save(this.p); G.makeMine(); AU.up(true); this.close(); UI.minePane(); if (G.state === 'title') Main.title(); else { UI.toast(say('剪好了，在窗格最后一格', 'Done! It waits in the last window pane'), 1); }
  },
  push() { this.undo.push(JSON.stringify({ m: this.p.m, ops: this.p.ops })); if (this.undo.length > 80) this.undo.shift(); },
  rebuild() { this.cv = Cut.raster(this.p); this.remake(); },
  remake() { const b = Cut.bake(this.p, 2.6); if (b) { this.st = b.s; this.art = b.art; } else { this.st = null; this.art = null; } this.refresh(); },
  say(s) { $('smsg').textContent = s; },
  refresh() {
    document.querySelectorAll('#tools .tl').forEach(b => b.classList.toggle('on', b.dataset.k === this.tool)); document.querySelectorAll('#dyes .dy').forEach((b, i) => b.classList.toggle('on', i === this.p.dye)); document.querySelectorAll('#modes .md').forEach((b, i) => b.classList.toggle('on', i === this.p.m)); $('sundo').disabled = !this.undo.length; const o = this.p.ops[this.p.ops.length - 1]; $('sflip').disabled = !(o && o[0] === 's' && this.parts > 1);
    const s = this.st, bar = (n, v, m) => `<div class="sb"><span>${n}</span><i><b style="width:${clamp(v / m, .03, 1) * 100}%"></b></i><em>${Math.round(v * 10) / 10}</em></div>`; $('sstat').innerHTML = s ? bar(say('每秒伤害', 'Damage / s'), s.dps, 24) + bar(say('横扫伤害', 'Sweep'), s.sweep, 36) + bar(say('影长', 'Height'), s.h / 100, 2.4) + `<p>${Cut.DYES[this.p.dye].n}${say('：', ': ')}${Cut.DYES[this.p.dye].d}</p>` : '';
  },
  /* ---------- 折起来的纸 ---------- */
  size() { for (const id of ['fold', 'pv']) { const c = $(id), r = c.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); c.width = Math.max(50, r.width * d | 0); c.height = Math.max(50, r.height * d | 0); } },
  view() { const c = $('fold'), m = this.p.m, k = m ? Math.min(c.height / 116, c.width / 74) : Math.min(c.height / 262, c.width / 122); return m ? { k, ox: c.width / 2, oy: (c.height + 104 * k) / 2, m } : { k, ox: (c.width - 100 * k) / 2, oy: (c.height - 240 * k) / 2, m }; },
  pt(e) { const c = $('fold'), r = c.getBoundingClientRect(), v = this.view(), x = (e.clientX - r.left) / r.width * c.width, y = (e.clientY - r.top) / r.height * c.height; return v.m ? [clamp((x - v.ox) / v.k, -58, 58), clamp((v.oy - y) / v.k, -6, 114)] : [clamp((x - v.ox) / v.k, -8, 112), clamp((y - v.oy) / v.k, -6, 246)]; },
  commit() {
    const t = this.tool; let p = this.path; this.path = null; if (!p) return; if (this.p.ops.length >= Cut.MAXOPS) { this.say(say('这张纸剪得够密了', 'This sheet has all the cuts it can hold')); return; }
    let op; if (t === 's') { if (p.length < 6) return; p = Cut.thin(p); if (p.length < 4) return; op = ['s', 0, ...p]; } else { const dx = (p[2] === undefined ? p[0] : p[2]) - p[0], dy = (p[3] === undefined ? p[1] : p[3]) - p[1], L = Math.hypot(dx, dy), d = [7, 12, 26, 14, 16][+t] * (this.p.m ? .62 : 1), drag = L > 4; op = ['p', +t, Math.round(p[0]), Math.round(p[1]), drag ? ((Math.round(Math.atan2(dy, dx) / TAU * 24) % 24) + 24) % 24 : [0, 0, 6, 0, 18][+t], Math.round(drag ? clamp(L, 3, 60) * (+t === 2 ? 2 : 1) : d)]; }
    this.push(); const old = this.cv, [n, x] = Cut.cv(Cut.W, Cut.H); x.drawImage(old, 0, 0); this.p.ops.push(op); this.parts = Cut.apply(n, x, this.p.m, op); const [s, y] = Cut.cv(Cut.W, Cut.H); y.drawImage(old, 0, 0); y.globalCompositeOperation = 'destination-out'; y.drawImage(n, 0, 0); this.scraps.push({ c: this.tint(this.folded(s), '#c92c1c'), t: 0, r: (Math.random() - .5) * .5, x: (Math.random() - .5) * 60 }); this.cv = n; AU.snap(); this.remake();
    if (this.parts > 1 && t === 's') this.say(say('剪断了，落下的是边角。想留的是另一片，就点「换留另一片」。', 'Cut through. If you wanted the other piece, press “Keep the other piece”.')); else this.say('');
  },
  /* 从展开的底稿里取出折起来的那一层 */
  folded(src) { const f = $('fold'), v = this.view(), [c, x] = Cut.cv(f.width, f.height), R = Cut.R; x.imageSmoothingQuality = 'high'; x.beginPath(); if (v.m) { const a = Math.PI / 12, L = 108 * v.k; x.moveTo(v.ox, v.oy); x.lineTo(v.ox - Math.sin(a) * L, v.oy - Math.cos(a) * L); x.lineTo(v.ox + Math.sin(a) * L, v.oy - Math.cos(a) * L); x.closePath(); x.clip(); x.drawImage(src, v.ox - 100 * v.k, v.oy - 100 * v.k, Cut.W / R * v.k, Cut.H / R * v.k); } else { x.rect(v.ox, 0, f.width, f.height); x.clip(); x.drawImage(src, v.ox - 100 * v.k, v.oy, Cut.W / R * v.k, Cut.H / R * v.k); } return c; },
  tint(c, col) { const [t, x] = Cut.cv(c.width, c.height); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; if (typeof col === 'string') x.fillStyle = col; else { const g = x.createLinearGradient(0, 0, c.width * .4, c.height); col.forEach((q, i) => g.addColorStop(i / (col.length - 1), q)); x.fillStyle = g; } x.fillRect(0, 0, c.width, c.height); return t; },
  scissors(x, X, Y, a, k, col) { x.save(); x.translate(X, Y); x.rotate(a); x.scale(k, k); x.strokeStyle = x.fillStyle = col; x.lineCap = 'round'; const o = .16 + .12 * Math.abs(Math.sin(this.t * 9)) * (this.dn ? 1 : .4); for (const s of [-1, 1]) { x.save(); x.rotate(s * o); x.beginPath(); x.moveTo(-3, 0); x.lineTo(19, -s * 1.6); x.lineTo(20, s * .6); x.lineTo(-3, s * 2.6); x.closePath(); x.fill(); x.lineWidth = 2.4; x.beginPath(); x.ellipse(-12, s * 4.5, 7, 4.6, -s * .5, 0, TAU); x.stroke(); x.restore(); } x.restore(); },
  loop() { if (!this.on) { this.raf = 0; return; } this.raf = requestAnimationFrame(() => this.loop()); const n = performance.now(), dt = Math.min(.05, (n - this.last) / 1000); this.last = n; this.t += dt; this.draw(dt); },
  draw(dt) {
    const f = $('fold'), x = f.getContext('2d'), v = this.view(), W = f.width, H = f.height; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); if (!this.cv) return;
    if (this._src !== this.cv || this._w !== W) { this._src = this.cv; this._w = W; const c = this.folded(this.cv); this._red = this.tint(c, ['#e23c28', '#c4241a', '#a01a16']); this._dk = this.tint(c, '#5d0f0c'); }
    // 折了几层，边上看得出来
    for (let i = v.m ? 3 : 2; i > 0; i--) x.drawImage(this._dk, i * v.k * (v.m ? .22 : .5), i * v.k * (v.m ? .3 : .6)); x.drawImage(this._red, 0, 0);
    x.save(); x.setLineDash([v.k * 3, v.k * 2.2]); x.lineWidth = Math.max(1.4, v.k * .5); x.strokeStyle = '#ffd99acc'; x.beginPath(); if (v.m) { for (const s of [-1, 1]) { x.moveTo(v.ox, v.oy); x.lineTo(v.ox + s * Math.sin(Math.PI / 12) * 99 * v.k, v.oy - Math.cos(Math.PI / 12) * 99 * v.k); } } else { x.moveTo(v.ox, v.oy); x.lineTo(v.ox, v.oy + 240 * v.k); } x.stroke(); x.restore();
    this.scraps = this.scraps.filter(s => { s.t += dt; const q = s.t / .75; if (q >= 1) return false; x.save(); x.globalAlpha = 1 - q * q; x.translate(W / 2 + s.x * q, H / 2 + q * q * H * .42); x.rotate(s.r * q); x.drawImage(s.c, -W / 2, -H / 2); x.restore(); return true; });
    const P = (a, b) => v.m ? [v.ox + a * v.k, v.oy - b * v.k] : [v.ox + a * v.k, v.oy + b * v.k], p = this.path;
    if (p && this.tool === 's') { x.strokeStyle = '#fff6da'; x.lineWidth = Math.max(2, v.k * .8); x.lineJoin = x.lineCap = 'round'; x.beginPath(); for (let i = 0; i < p.length; i += 2) { const q = P(p[i], p[i + 1]); i ? x.lineTo(...q) : x.moveTo(...q); } x.stroke(); }
    const h = this.dn && p ? [p[p.length - 2], p[p.length - 1]] : this.hover; if (h) {
      const q = P(...h); if (this.tool === 's') { const n = p ? p.length : 0; let a = -.6; if (n > 8) a = Math.atan2(P(p[n - 2], p[n - 1])[1] - P(p[n - 8], p[n - 7])[1], P(p[n - 2], p[n - 1])[0] - P(p[n - 8], p[n - 7])[0]); this.sa = this.sa === undefined ? a : this.sa + Math.atan2(Math.sin(a - this.sa), Math.cos(a - this.sa)) * .25; this.scissors(x, q[0] - Math.cos(this.sa) * 19, q[1] - Math.sin(this.sa) * 19, this.sa, Math.max(1.1, H / 460), '#f2f5ff'); }
      else { const t = +this.tool, d = [7, 12, 26, 14, 16][t] * (v.m ? .62 : 1); let o = h, rot = [0, 0, 6, 0, 18][t], sz = d; if (this.dn && p && p[2] !== undefined) { const L = Math.hypot(p[2] - p[0], p[3] - p[1]); o = p; if (L > 4) { rot = Math.atan2(p[3] - p[1], p[2] - p[0]) / TAU * 24; sz = clamp(L, 3, 60) * (t === 2 ? 2 : 1); } } else if (this.dn && p) o = p; x.save(); x.fillStyle = x.strokeStyle = '#fff6dacc'; if (v.m) x.setTransform(v.k, 0, 0, -v.k, v.ox, v.oy); else x.setTransform(v.k, 0, 0, v.k, v.ox, v.oy); Cut.punch(x, t, o[0], o[1], rot, sz); x.restore(); }
    }
    this.preview();
  },
  /* 影子：纸是黑的，镂空处透出一点染色 */
  shade() { const s = this.st, [c, x] = Cut.cv(this.art.paint.width, this.art.paint.height), p = 26, sx = (c.width - 2 * p) / s.bc.width, sy = (c.height - p) / s.bc.height; x.setTransform(sx, 0, 0, sy, p, p); x.drawImage(this.tint(s.bc, '#0a0820'), 0, 0); x.globalCompositeOperation = 'source-atop'; x.drawImage(this.tint(s.hc, Cut.DYES[this.p.dye].c), 0, 0); return c; },
  /* 展开的样子：立在雪地上，灯在它身后慢慢晃 */
  preview() {
    const c = $('pv'), x = c.getContext('2d'), W = c.width, H = c.height, a = this.art; const sw = Math.sin(this.t * .9), low = .5 + .5 * Math.sin(this.t * .43), gy = H * .60; let g = x.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, '#0a1130'); g.addColorStop(1, '#1b2658'); x.fillStyle = g; x.fillRect(0, 0, W, gy); const lx = W * (.5 - sw * .30), ly = H * (.09 + .06 * low); g = x.createRadialGradient(W * .5 - sw * W * .1, gy + H * .12, 4, W / 2, gy + H * .12, W * .62); g.addColorStop(0, '#ffd9a0'); g.addColorStop(.45, '#c58f78'); g.addColorStop(1, '#39407a'); x.fillStyle = g; x.fillRect(0, gy, W, H - gy); g = x.createRadialGradient(lx, ly, 0, lx, ly, H * .3); g.addColorStop(0, '#fff0c8'); g.addColorStop(.12, '#ffb45acc'); g.addColorStop(1, '#ff9a3a00'); x.fillStyle = g; x.fillRect(0, 0, W, H); if (!a) return;
    const ph = a.paint.height, pw = a.paint.width, k = Math.min(H * .56 / 2.5 / (ph / a.h), W * .66 / pw), w = pw * k, h = ph * k, by = gy + H * .015, s = this._sh && this._sa === a ? this._sh : (this._sa = a, this._sh = this.shade()); x.save(); x.translate(W / 2, by); x.transform(1, 0, sw * .75, -(.42 + .40 * low), 0, 0); x.globalAlpha = .82 - .3 * low; x.drawImage(s, -w / 2, -h, w, h); x.restore(); x.drawImage(a.paint, W / 2 - w / 2, by - h, w, h);
  },
};
