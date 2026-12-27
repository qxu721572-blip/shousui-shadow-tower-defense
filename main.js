/* ============================================================
   main.js  输入、主循环、开场
   ============================================================ */
const Input = {
  init() {
    const c = $('c');
    c.addEventListener('pointerdown', e => {
      AU.start(); if (e.button === 2) { G.stopPlace(); G.select(null); return; } if (e.button) return; this.p = { x: e.clientX, y: e.clientY, t: performance.now(), mv: false, tw: G.placing ? null : this.towerAt(e.clientX, e.clientY) }; try { c.setPointerCapture(e.pointerId); } catch (_) { }
      if (G.placing) this.ghost(e); else if (!this.p.tw) { G.hold = true; this.aim(e); }
    });
    window.addEventListener('pointermove', e => {
      if (this.tray && Math.hypot(e.clientX - this.tray.x, e.clientY - this.tray.y) > 14) this.tray.mv = true; if (G.placing) { const r = $('tray').getBoundingClientRect(); if (e.target === c || (this.tray && this.tray.mv && e.clientY < r.top)) this.ghost(e); return; }
      if (this.p && !this.p.mv && Math.hypot(e.clientX - this.p.x, e.clientY - this.p.y) > 8) { this.p.mv = true; if (this.canLamp()) G.hold = true; } if (G.hold || (G.follow && e.target === c && e.pointerType === 'mouse')) this.aim(e);
    });
    window.addEventListener('pointerup', e => {
      if (this.tray) { const t = this.tray; this.tray = null; if (t.mv && G.placing) { const r = $('tray').getBoundingClientRect(); if (e.clientY < r.top) { this.ghost(e); if (!G.commitPlace(false) && e.pointerType !== 'mouse') G.stopPlace(); } else G.stopPlace(); } return; }
      const p = this.p, tr = this.tr || []; this.p = null; this.tr = []; const was = G.hold; G.hold = false; if (!p) return;
      if (was && p.mv && tr.length > 1 && performance.now() - tr[tr.length - 1][0] < 70) { const a = tr[0], b = tr[tr.length - 1], t = Math.max(.016, (b[0] - a[0]) / 1000), v = Math.hypot(b[1] - a[1], b[2] - a[2]) / t; if (v > W.vh * .85) { const A = W.pick(a[1], a[2], G.lampH), B = W.pick(b[1], b[2], G.lampH); G.startSway(B[0] - A[0], B[1] - A[1], Math.hypot(B[0] - A[0], B[1] - A[1]) / t * .13); return; } } if (G.placing) { this.ghost(e); G.commitPlace(e.shiftKey); return; } if (!p.mv && performance.now() - p.t < 400) G.select(p.tw && p.tw !== G.sel ? p.tw : null);
    });
    window.addEventListener('pointercancel', () => { this.p = this.tray = null; G.hold = false; }); c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); if (!this.canLamp()) return; G.lampH = clamp(G.lampH - Math.sign(e.deltaY) * .38, HMIN, HMAX); UI.tut('height'); }, { passive: false });
    window.addEventListener('keydown', e => {
      if (e.target.matches && e.target.matches('input') && e.code.startsWith('Arrow')) return; if (e.target.matches && e.target.matches('#sname, #scode')) { if (e.code === 'Escape') e.target.blur(); return; } const k = e.code; if (e.ctrlKey || e.metaKey) return; if (!$('shop').hidden) { if (k === 'Escape') Shop.close(); if (k === 'KeyZ') $('sundo').click(); return; } if (!$('codex').hidden) { if (k === 'Escape') UI.codex(false); return; } if (!['prep', 'wave', 'gift'].includes(G.state)) return;
      if (/^Arrow|^Space$/.test(k)) e.preventDefault(); G.keys[k] = true; if (k === 'KeyQ' || k === 'KeyE') UI.tut('height'); if (e.repeat) return; const n = /^(Digit|Numpad)([1-9])$/.exec(k); if (n) this.pickTower(TORDER[n[2] - 1]);
      if (k === 'Space') { if (document.activeElement) document.activeElement.blur(); G.castUlt(); } if (k === 'Enter' && G.state === 'prep' && !(document.activeElement && document.activeElement.matches('button'))) G.startWave(); if (k === 'KeyF') $('fol').click(); if (k === 'KeyC') $('boyb').click(); if (k === 'KeyX') $('spd').click(); if (k === 'KeyP') UI.pause(!G.paused); if (k === 'Escape') { if (G.placing) G.stopPlace(); else if (G.sel) G.select(null); else UI.pause(!G.paused); }
    });
    window.addEventListener('pointerup', () => setTimeout(() => { const a = document.activeElement; if (a && a.matches('button')) a.blur(); }, 0));   // 鼠标点过的按钮别占着空格和回车
    window.addEventListener('keyup', e => { G.keys[e.code] = false; }); window.addEventListener('blur', () => { G.keys = {}; G.hold = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'wave') UI.pause(true); });
  },
  canLamp() { return ['prep', 'wave', 'gift'].includes(G.state) && !G.paused; },
  aim(e) { if (!this.canLamp()) return; G.idle = 0; G.sway = null; const now = performance.now(); (this.tr = this.tr || []).push([now, e.clientX, e.clientY]); while (this.tr.length > 2 && now - this.tr[0][0] > 90) this.tr.shift(); const [x, z] = W.pick(e.clientX, e.clientY, G.lampH); G.tgt.x = clamp(x, -BOARD.x, BOARD.x); G.tgt.z = clamp(z, -BOARD.z, BOARD.z + .6); },
  ghost(e) { const [x, z] = W.pick(e.clientX, e.clientY, 0); G.moveGhost(x, z); },
  towerAt(px, py) { let b = null, bd = 1e9; for (const t of G.towers) { const a = W.toScreen(t.x, 0, t.z), c = W.toScreen(t.x, t.h * .8, t.z - t.h * .3), w = Math.max(24, Math.abs(W.toScreen(t.x + t.w * .42, 0, t.z)[0] - a[0])); if (px > a[0] - w && px < a[0] + w && py < a[1] + 12 && py > c[1] - 4) { const d = Math.abs(px - a[0]) + Math.abs(py - (a[1] + c[1]) / 2) * .5; if (d < bd) { bd = d; b = t; } } } return b; },
  pickTower(id) { if (!['prep', 'wave'].includes(G.state)) return; AU.start(); if (G.placing && G.placing.id === id && !G.placing.move) { G.stopPlace(); return; } G.startPlace(id); $('info').hidden = true; },
  fromTray(id, e) { this.pickTower(id); this.tray = G.placing ? { x: e.clientX, y: e.clientY, mv: false } : null; if (e.target.releasePointerCapture && e.target.hasPointerCapture && e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId); },
};

const Main = {
  last: 0, acc: 0, slow: 0,
  async boot() {
    try { await Promise.all([document.fonts.load('30px SSTitle', '福'), document.fonts.load('30px SSLatin', 'Shou Sui'), document.fonts.load('16px SSText', '守岁')]); } catch (e) { }
    if (!document.createElement('canvas').getContext('webgl2')) { $('load').innerHTML = say('<p>这台设备的浏览器没有开启 WebGL2，画不出影子。换一个新版 Chrome 或 Edge 再试。</p>', '<p>This browser does not have WebGL2 turned on, so it cannot draw the shadows. Please try a recent Chrome or Edge.</p>'); return; }
    W.init($('c')); Foes.init(); G.initArt(); G.loadMap(0); try { G.auto = localStorage.getItem('shousui.auto') !== '0'; } catch (e) { } Lang.apply(); UI.init(); UI.label(); UI.portraits(); Input.init(); this.resize(); window.addEventListener('resize', () => { this.resize(); if (Shop.on) Shop.size(); }); this.title();
    const hot = window.claude && window.claude.hot; if (hot) { hot.snapshot(() => (['prep', 'gift', 'wave'].includes(G.state) ? { run: this.lastSave || G.serialize() } : {})); const d = hot.data; if (d && d.run) { this.hide(); G.restore(d.run); } }
    $('load').remove(); if (!window.TEST) requestAnimationFrame(t => { this.last = t; this.loop(t); });
  },
  resize() { const w = innerWidth, h = innerHeight; const d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.9e6 / (w * h))) * W.quality; const T = $('tray').offsetHeight || 120; W.padB = 1 - 2 * Math.min(.26, T * .72 / h); W.resize(w, h, d); },
  hide() { for (const i of ['title', 'end', 'gift', 'pause']) $(i).hidden = true; },
  begin(d) { AU.start(); this.hide(); G.reset(d, UI.mapi); if (UI.mapi === 0) UI.startTut(); else { UI.tstep = 99; UI.showTut(); if (MAPS[UI.mapi].river) UI.meet('river'); if (!G.seen.stone) { G.seen.stone = 1; UI.meet('stone'); } } },
  resume() { AU.start(); try { const s = JSON.parse(localStorage.getItem('shousui.run')); this.hide(); UI.mapi = s.map || 0; G.restore(s); } catch (e) { this.begin('norm'); } },
  title() {
    const mi = UI.mapi || 0, M = MAPS[mi]; this.hide(); G.clear(); G.loadMap(mi); G.state = 'title'; G.ev = ''; G.wind = null; G.fires = []; for (const s of W.stones) { s.lit = 0; s.cd = 0; } G.gifts = {}; G.flame = 1; G.inWave = false; G.ultT = 0; G.lampH = 5.2; G.open = [1, 1, 1]; G.openT = [1, 1, 1]; G.wave = 0; G.bakeOpen(); W.U.uDawn.value = 0; UI.boss(null); $('title').hidden = false;
    for (const [id, x, z, l] of Cut.has() ? [['mine', M.demo[0][1], M.demo[0][2], 2], ...M.demo.slice(1)] : M.demo) { const t = G.addTower(id, x, z); t.lv = l; G.fit(t); }
    let s = null; try { s = JSON.parse(localStorage.getItem('shousui.run')); } catch (e) { } $('cont').hidden = !(s && s.v === 1 && s.wave > 0); this.contLabel(); UI.maps(); UI.refresh();
  },
  contLabel() { let s = null; try { s = JSON.parse(localStorage.getItem('shousui.run')); } catch (e) { } if (s && MAPS[s.map || 0]) $('cont').textContent = say(`接着守（${MAPS[s.map || 0].n} ${s.endless ? '长明' : GENG[Math.min(4, s.wave / 3 | 0)]}）`, `Continue (${MAPS[s.map || 0].n}, ${s.endless ? 'Everlasting' : GENG[Math.min(4, s.wave / 3 | 0)]})`); },
  loop(t) { requestAnimationFrame(q => this.loop(q)); const dt = Math.min(.05, (t - this.last) / 1000); this.last = t; this.frame(dt); this.watch(dt); },
  /* 太慢就自动降画质 */
  watch(dt) { this.ft = (this.ft || .016) * .97 + dt * .03; this.fn = (this.fn || 0) + 1; if (this.fn > 150 && this.ft > .029 && W.quality > .55) { W.quality *= .8; this.fn = 0; if (W.quality < .7) W.bloom.enabled = false; this.resize(); } },
  frame(dt) {
    const s = G.state;
    if (s === 'title') { const a = W.t * .42, o = MAPS[G.map].orbit; G.tgt.x = o[0] + Math.cos(a) * o[2]; G.tgt.z = o[1] + Math.sin(a) * o[3]; G.lampH = 5.2 + Math.sin(a * .7) * .8; }
    if (!G.paused) { let n = s === 'wave' ? G.speed : 1; if (G.stop > 0) { G.stop -= dt; n *= .12; } this.acc += dt * n; let k = 0; while (this.acc >= 1 / 60 && k++ < 10) { this.acc -= 1 / 60; G.step(1 / 60); } if (k >= 10) this.acc = 0; }
    G.sync(G.paused ? 0 : dt); W.frame(G.paused ? 0 : dt); UI.tick(); AU.music(G.paused ? 'x' : s); W.render();
  },
};
$('again').onclick = () => Main.title(); $('endless').onclick = () => { $('end').hidden = true; G.goEndless(); };
document.fonts.ready.then(() => Main.boot());
