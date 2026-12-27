/* ============================================================
   ui.js  界面
   ============================================================ */
const $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const COIN = '<svg class="ic" viewBox="0 0 24 24"><path fill="#e8b75a" fill-rule="evenodd" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Zm-3.4 7h6.8v7H8.600z"/><path fill="none" stroke="#8a5a1c" stroke-width="1.1" d="M12 3.600a8.400 8.400 0 1 0 0 16.800 8.400 8.400 0 0 0 0-16.800Z"/></svg>';
const NUM = '一二三四五六七八九十';

const UI = {
  faces: {}, floats: 0,
  init() {
    // 窗格里的七张剪纸
    TORDER.forEach((id, i) => {
      const T = TOWERS[id], b = el('button', 'pane'), a = ART[id]; b.dataset.id = id; b.setAttribute('aria-label', `${T.name}, ${T.cost} coins`);
      const c = el('canvas'); c.width = 168; c.height = 168; const k = Math.min(160 / a.paint.width, 160 / a.paint.height); c.getContext('2d').drawImage(a.paint, (168 - a.paint.width * k) / 2, 166 - a.paint.height * k, a.paint.width * k, a.paint.height * k);
      b.append(c, el('span', 'pn', T.name), el('span', 'pc', T.cost + '')); b.append(el('kbd', '', i + 1)); $('panes').append(b);
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') this.info(id); }); b.addEventListener('pointerleave', () => this.info(null)); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) this.info(id); }); b.addEventListener('blur', () => this.info(null));
      b.addEventListener('pointerdown', e => { if (e.button) return; b._pd = 1; Input.fromTray(id, e); }); b.addEventListener('click', () => { if (b._pd) { b._pd = 0; return; } Input.pickTower(id); });
    });
    for (let i = 0; i < 5; i++) { const g = el('span', 'gg', `<b>${GENG[i]}</b><i></i><i></i><i></i>`); $('geng').append(g); }
    $('go').onclick = () => G.startWave(); $('ult').onclick = () => G.castUlt(); $('spd').onclick = () => { G.speed = G.speed === 1 ? 2 : G.speed === 2 ? 3 : 1; this.refresh(); };
    $('pau').onclick = () => this.pause(!G.paused); $('snd').onclick = () => { AU.mute(AU.on); this.refresh(); }; $('bk').onclick = () => this.codex(true); $('boyb').onclick = () => { G.setAuto(!G.auto); this.toast(G.auto ? 'The Page Boy holds the lantern. Press and hold to take over' : 'The Page Boy is resting. The lantern is yours'); }; $('fol').onclick = () => { G.follow = !G.follow; this.refresh(); this.toast(G.follow ? 'The lantern follows your cursor' : 'Press and drag to move the lantern'); };
    const h = $('hs'); h.min = HMIN; h.max = HMAX; h.step = .05; h.addEventListener('input', () => { G.lampH = +h.value; this.tut('height'); });
    for (const k in DIFF) { const b = el('button', 'df' + (k === 'norm' ? ' on' : ''), `<b>${DIFF[k].n}</b><small>${DIFF[k].d}</small>`); b.onclick = () => { this.diff = k; document.querySelectorAll('.df').forEach(q => q.classList.toggle('on', q === b)); }; $('dfs').append(b); } let old = 0; try { old = localStorage.getItem('shousui.tut'); } catch (e) { } this.diff = 'norm'; if (!old) $('dfs').firstChild.click();
    $('start').onclick = () => Main.begin(this.diff); $('cont').onclick = () => Main.resume(); $('how').onclick = () => this.codex(true, 'how'); $('cx').onclick = () => this.codex(false); $('codex').addEventListener('click', e => { if (e.target.id === 'codex') this.codex(false); });
    document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => this.codex(true, b.dataset.t)); $('resume').onclick = () => this.pause(false); $('quit').onclick = () => { this.pause(false); Main.title(); };
    $('tskip').onclick = () => { this.tstep = 99; this.showTut(); try { localStorage.setItem('shousui.tut', '1'); } catch (e) { } };
  },
  mapi: 0,
  /* 开场选图，盖着通关的印 */
  maps() {
    let b = {}; try { b = JSON.parse(localStorage.getItem('shousui.best') || '{}'); } catch (e) { } $('maps').innerHTML = MAPS.map((m, i) => `<button class="mp${i === this.mapi ? ' on' : ''}" data-i="${i}" aria-pressed="${i === this.mapi}"><b>${m.n}</b><small>${m.d}</small><span class="se">${Object.keys(DIFF).map(k => b[m.id] && b[m.id][k] ? `<i title="Cleared on ${DIFF[k].n}">${DIFF[k].n[0]}</i>` : '').join('')}</span></button>`).join('');
    document.querySelectorAll('.mp').forEach(q => q.onclick = () => { if (+q.dataset.i === this.mapi) return; this.mapi = +q.dataset.i; Main.title(); });
  },
  /* 给每种祟拍一张小像 */
  portraits() {
    const N = 144, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 50), r = W.r, U = W.U, keep = U.uLamp.value.clone(), I = U.uLampI.value, buf = new Uint8Array(N * N * 4), cc = new THREE.Color(); r.getClearColor(cc);
    U.uLamp.value.set(1.8, 2.4, 3.6); U.uLampI.value = .62; r.setClearColor(0, 0); r.setRenderTarget(rt);
    for (const k in FOES) {
      const b = Foes.b[k], g = b.m.geometry, m = new THREE.InstancedMesh(g, b.m.material, 1); m.frustumCulled = false; const top = FOES[k].h, H = k === 'moth' ? 1.5 : k === 'glow' ? 1.75 : k === 'nian' ? 2.7 : k === 'para' ? 2.0 : k === 'mare' ? 2.2 : Math.max(1.25, top * 1.08), cy = k === 'moth' ? .28 : k === 'glow' ? .66 : H * .47;
      m.setMatrixAt(0, new THREE.Matrix4().makeRotationY(k === 'nian' ? .5 : .28)); b.st.setXYZW(0, 0, 0, 1.1, 0); b.ti.setXYZW(0, 0, 0, 0, 0); b.st.needsUpdate = b.ti.needsUpdate = true; sc.add(m); const d = H * 2.75; cam.position.set(0, cy + d * .2, d); cam.lookAt(0, cy, 0); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, buf); sc.remove(m);
      const c = el('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const s = ((N - 1 - y) * N + i) * 4, o = (y * N + i) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = 255 * Math.pow(Math.min(1, buf[s + q] / 255 * 1.25), 1 / 2.2); im.data[o + 3] = buf[s + 3]; } x.putImageData(im, 0, 0); this.faces[k] = c.toDataURL();
    }
    { const m = new THREE.Mesh(W.stoneGeo(), W._dm), q = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .4, 6), W._pipM2 || (W._pipM2 = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.,.55,.16,1.); }' }))); q.position.y = 1.13; sc.add(m, q); cam.position.set(0, 1.9, 5.6); cam.lookAt(0, .92, 0); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, buf); const c = el('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const s = ((N - 1 - y) * N + i) * 4, o = (y * N + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = 255 * Math.pow(Math.min(1, buf[s + k] / 255 * 1.25), 1 / 2.2); im.data[o + 3] = buf[s + 3]; } x.putImageData(im, 0, 0); this.faces.stone = c.toDataURL(); }
    { if (!W.boy) W.buildBoy(); const m = new THREE.Mesh(W.boy.geometry, W._dm); m.rotation.y = .3; sc.clear(); sc.add(m); cam.position.set(0, 1.15, 3.5); cam.lookAt(0, .6, 0); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, buf); const c = el('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const s = ((N - 1 - y) * N + i) * 4, o = (y * N + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = 255 * Math.pow(Math.min(1, buf[s + k] / 255 * .72), 1 / 2.2); im.data[o + 3] = buf[s + 3]; } x.putImageData(im, 0, 0); this.faces.boy = c.toDataURL(); }
    r.setRenderTarget(null); r.setClearColor(cc, 1); U.uLamp.value.copy(keep); U.uLampI.value = I; rt.dispose();
  },
  face(k) { return `<img alt="" src="${this.faces[k]}">`; },

  refresh(full) {
    const s = G.state, play = ['prep', 'wave', 'gift'].includes(s); document.body.dataset.s = s; $('life').textContent = Math.max(0, G.life); $('coin').textContent = G.coin; $('packn').textContent = G.pack; $('pack').hidden = !G.pack;
    if (full) this.shownCoin = G.coin; document.querySelectorAll('.pane').forEach(b => { const T = TOWERS[b.dataset.id]; b.classList.toggle('off', G.coin < T.cost); b.classList.toggle('sel', !!G.placing && !G.placing.move && G.placing.id === b.dataset.id); });
    const w = G.wave; document.querySelectorAll('.gg').forEach((g, i) => { g.classList.toggle('now', !G.endless && (w / 3 | 0) === i && play); g.classList.toggle('past', G.endless || (w / 3 | 0) > i); g.querySelectorAll('i').forEach((d, j) => { const n = i * 3 + j; d.className = G.endless || n < w ? 'd' : n === w && G.inWave ? 'l' : ''; }); }); $('endl').hidden = !G.endless; $('endl').textContent = `Everlasting · Wave ${w + 1}`;
    const E = EVENTS[G.ev], v = $('ev'); v.hidden = !E || !(s === 'prep' || s === 'wave'); if (E) v.innerHTML = `<b>${E.n}</b>${s === 'prep' ? `<span>${E.d}</span>` : ''}`; $('go').hidden = s !== 'prep'; $('spd').textContent = G.speed + '×'; $('snd').classList.toggle('mut', !AU.on); $('fol').classList.toggle('on', G.follow); $('boyb').classList.toggle('on', G.auto); $('boyb').setAttribute('aria-pressed', G.auto); $('pau').setAttribute('aria-pressed', G.paused); this.gates(); if (G.sel) this.panel(G.sel);
  },
  /* 每帧更新的小东西 */
  tick() {
    if ($('coin').textContent !== '' + G.coin) { $('coin').textContent = G.coin; document.querySelectorAll('.pane').forEach(b => b.classList.toggle('off', G.coin < TOWERS[b.dataset.id].cost)); if (G.sel) this.panel(G.sel, true); }
    const u = $('ult'); u.style.setProperty('--g', G.ultT > 0 ? 0 : G.ult / 100); u.classList.toggle('rdy', G.ult >= 100); const h = $('hs'); if (document.activeElement !== h || !h.matches(':active')) h.value = G.lampH;
    if (G.sel && !$('panel').hidden) { const t = G.sel, p = W.toScreen(t.x, t.h * .82 + .1, t.z - .3); const b = $('panel'), w = b.offsetWidth, hh = b.offsetHeight; const lim = $('tray').getBoundingClientRect().top - 8; let y = p[1] - hh - 8, x = p[0] - w / 2; if (y < 64) { const q = W.toScreen(t.x + t.w * .55, 0, t.z)[0] - p[0] + 14; x = p[0] + q + w < W.vw - 70 ? p[0] + q : p[0] - q - w; y = clamp(p[1] - 20, 64, Math.max(64, lim - hh)); } b.style.transform = `translate(${clamp(x, 8, W.vw - w - 8)}px,${y}px)`; }
    { const n = G.swing.n, c = $('chain'); if (n >= 3 && G.state === 'wave') { const p = W.toScreen(W.lamp.p.x, W.lamp.p.y + .9, W.lamp.p.z); c.hidden = false; if (c._n !== n) { c._n = n; c.textContent = n + ' hits'; c.style.fontSize = Math.min(54, 24 + n * 1.5) + 'px'; } c.style.transform = `translate(${p[0]}px,${p[1]}px) translate(-50%,-100%)`; } else { c.hidden = true; c._n = 0; } }
    if (this.bf) { $('bb').style.width = Math.max(0, this.bf.hp / this.bf.max * 100) + '%'; }
    if (G.state === 'prep') for (const e of $('gates').children) { const [x, y] = W.toScreen(+e.dataset.x, 2.6, +e.dataset.z); const w = e.offsetWidth; e.style.transform = `translate(${clamp(x - w / 2, 8, W.vw - w - 8)}px,${Math.max(60, y - 30)}px)`; }
    this.tutTick();
  },
  gates() {
    const g = $('gates'); g.innerHTML = ''; if (G.state !== 'prep') return; const by = [{}, {}, {}]; for (const [id, n, , l] of G.waveDef(G.wave)) by[l][id] = (by[l][id] || 0) + n;
    by.forEach((o, l) => { if (!Object.keys(o).length) return; const e = el('div', 'gate', Object.entries(o).map(([k, n]) => `<span>${this.face(k)}<b>${n}</b></span>`).join('')); [e.dataset.x, e.dataset.z] = MAPS[G.map].gates[l]; e.setAttribute('aria-label', Object.entries(o).map(([k, n]) => FOES[k].name + ' ×' + n).join(', ')); g.append(e); });
  },
  info(id) {
    const b = $('info'); if (!id || G.placing) { b.hidden = true; return; } const T = TOWERS[id], cs = COMBOS.filter(c => c.a === id || c.b === id).map(c => { const o = TOWERS[c.a === id ? c.b : c.a].name; return G.combos[c.id] ? `With <b>${o}</b>: “${c.name}”, ${c.fx}` : `With <b>${o}</b>: a hidden combo`; }).join('<br>');
    b.innerHTML = `<h4>${T.name}<em>${COIN}${T.cost}</em></h4><p>${T.desc}</p><p class="cb">${cs}</p>`; b.hidden = false;
  },
  panel(t, soft) {
    const b = $('panel'); if (!t) { b.hidden = true; return; } const tr = G.tier(t), T = t.def, c = G.upCost(t), dm = LV.dmg[tr], can = G.coin >= c; const key = [t.uid, tr, can, G.state, c].join(); if (soft && key === this._pk) return; this._pk = key;
    const st = T.light ? `Light range ${G.horseLight(t).r.toFixed(1)}` : T.blast ? `Blast ${Math.round(T.blast * dm)}` : `${Math.round(T.dps * dm * (t.id === 'carp' && t.br === 1 ? 5 : 1))} per sec`; let up = '';
    if (t.br >= 0) up = `<p class="mx">Awakened: ${T.up[t.br].d}</p>`; else if (t.lv < 2) up = `<button class="act up" ${can ? '' : 'aria-disabled="true"'} data-a="up"><b>Upgrade to Tier ${tr + 2}</b><span>${COIN}${c}</span></button>`;
    else up = `<div class="eye">${T.up.map((u, i) => `<button class="act br" ${can ? '' : 'aria-disabled="true"'} data-a="br${i}"><b>${u.n}</b><small>${u.d}</small><span>${COIN}${c}</span></button>`).join('')}</div>`;
    b.innerHTML = `<h4>${t.br >= 0 ? T.up[t.br].n : T.name}<em>${t.br >= 0 ? 'Awakened' : 'Tier ' + (tr + 1)}</em></h4><p class="st">${st}, sweep ${Math.round(T.sweep * dm)}</p>${up}<div class="rw">${G.state === 'prep' ? '<button class="act" data-a="mv">Move</button>' : ''}<button class="act" data-a="sell">Sell<span>${COIN}${G.sellOf(t)}</span></button></div>`; b.hidden = false;
    b.querySelectorAll('[data-a]').forEach(q => q.onclick = () => { const a = q.dataset.a; if (a === 'up') G.upgrade(t); else if (a[0] === 'b') G.upgrade(t, +a[2]); else if (a === 'sell') G.sell(t); else G.startPlace(t.id, t); });
  },

  float(x, y, z, s, c) { if (this.floats > 46 && c !== 'big' && c !== 'combo') return; const p = W.toScreen(x, y, z), e = el('span', 'fl ' + c); e.textContent = s; e.style.left = p[0] + (Math.random() - .5) * 16 + 'px'; e.style.top = p[1] + 'px'; this.floats++; e.onanimationend = () => { e.remove(); this.floats--; }; $('floats').append(e); },
  coinPop(f, n, more) { if (n) this.float(f.x, f.d.h * f.r * .6 + f.y, f.z, '+' + n, more ? 'coin more' : 'coin'); if (Math.random() < .5) AU.coin(); },
  toast(s, good) { const t = $('toast'); t.textContent = s; t.className = ''; void t.offsetWidth; t.className = good ? 'show good' : 'show'; },
  banner(a, b, c) { const e = $('banner'); e.innerHTML = `<b>${a}</b><p>${b}</p>${c ? `<p class="fx">${c}</p>` : ''}`; e.className = ''; void e.offsetWidth; e.className = 'show'; },
  waveStart() { const w = G.wave; if (G.auto && !G.seen.boy) { G.seen.boy = 1; this.meet('boy'); } this.banner(G.endless ? 'Everlasting' : GENG[w / 3 | 0], G.endless ? `Wave ${w + 1}` : ['The shadows stir', 'Footsteps gather', 'The horde arrives'][w % 3]); $('gates').innerHTML = ''; this.tut('go'); },
  meet(id) { this.mq = this.mq || []; this.mq.push(id); if (!this.mt) this.nextMeet(); },
  nextMeet() { const id = this.mq.shift(), e = $('meet'); if (!id) { e.className = ''; this.mt = 0; return; } const F = id === 'boy' ? { name: 'Page Boy', desc: 'During waves he carries the lantern for you and swings it to sweep shadows over the Sui. Press and hold to take over; he takes it back 3 s after you let go. Stone lanterns and Lights Out are left to you.' } : id === 'stone' ? { name: 'Stone Lantern', desc: 'Move your lantern over a stone lantern to light it. It sits low, so nearby paper-cuts cast very long shadows that reach under umbrellas.' } : FOES[id]; e.innerHTML = `${this.face(id)}<div><b>${F.name}</b><p>${F.desc}</p></div>`; e.className = 'show'; this.mt = setTimeout(() => { e.className = ''; this.mt = setTimeout(() => this.nextMeet(), 350); }, 6200); },
  boss(f) { this.bf = f; $('boss').hidden = !f; if (f) $('bn').textContent = f.d.name; },
  hurt(n) { const e = $('lifeb'); e.classList.remove('bad'); void e.offsetWidth; e.classList.add('bad'); $('life').textContent = Math.max(0, G.life); },
  pause(v) { if (!['prep', 'wave', 'gift'].includes(G.state)) return; G.paused = v; $('pause').hidden = !v; this.refresh(); },

  gifts(L) { const g = $('gcards'); g.innerHTML = ''; $('gt').textContent = `${GENG[Math.min(4, (G.wave / 3 | 0) - 1)] || 'Everlasting'} survived`; L.forEach(q => { const b = el('button', 'gc' + (q.rare ? ' rare' : ''), `<span class="fu">福</span><b>${q.n}</b><p>${q.d}</p>`); b.onclick = () => { $('gift').hidden = true; G.takeGift(q.id); }; g.append(b); }); $('gift').hidden = false; },
  statsHtml() { const s = G.stats, c = COMBOS.filter(c => G.combos[c.id]).length; return [['Sui banished', s.kills], ['Best sweep', (s.chain || 0) + ' hits'], ['Stones lit', (s.stones || 0) + '×'], ['Combos found', `${c} / ${COMBOS.length}`]].map(a => `<div><dt>${a[0]}</dt><dd>${a[1]}</dd></div>`).join(''); },
  dawn() { this.banner('Dawn', 'A safe night'); setTimeout(() => { if (G.state !== 'dawn') return; $('endk').textContent = 'Safe Till Dawn'; $('ends').textContent = `${MAPS[G.map].n}, ${DIFF[G.diff].n}. All five Watches held, with ${G.life} Sleep left.`; $('end').className = 'ov win'; $('est').innerHTML = this.statsHtml(); $('endless').hidden = false; $('end').hidden = false; }, 6500); },
  lost() { const w = G.wave; setTimeout(() => { if (G.state !== 'lost') return; $('endk').textContent = 'The Child Woke Up'; $('ends').textContent = `You reached ${G.endless ? `Everlasting wave ${w + 1}` : `${GENG[w / 3 | 0]}, wave ${w % 3 + 1}`}. ${this.advice()}`; $('end').className = 'ov lose'; $('est').innerHTML = this.statsHtml(); $('endless').hidden = true; $('end').hidden = false; }, 1300); },
  advice() { const s = G.stats, c = Object.keys(G.combos).length; if (!s.stones) return 'Remember to light the stone lanterns. Each one gives nearby paper-cuts an extra long shadow.'; if (s.sweeps < 20) return 'Next time, fling the lantern and let go. It keeps swinging, and its sweeping shadows hit hard.'; if (!c) return 'Try overlapping two kinds of shadow. Some pairs make combos.'; if (G.towers.every(t => t.lv < 2)) return 'Upgrading one or two paper-cuts to Tier 3 and Awakening them beats filling the yard.'; return 'Where two stone paths meet is worth a few extra paper-cuts.'; },

  codex(on, tab) {
    $('codex').hidden = !on; if (G.state !== 'title') G.paused = on || !$('pause').hidden; if (!on) return; tab = tab || this.ctab || 'cut'; this.ctab = tab; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); const o = $('cbody');
    if (tab === 'cut') o.innerHTML = TORDER.map(id => { const T = TOWERS[id]; return `<article><canvas data-art="${id}" width="150" height="150"></canvas><div><h4>${T.name}<em>${COIN}${T.cost}</em></h4><p>${T.desc}</p><ul>${T.up.map(u => `<li><b>${u.n}</b>${u.d}</li>`).join('')}</ul></div></article>`; }).join('');
    if (tab === 'combo') o.innerHTML = '<p class="lead">When two kinds of shadow cover the same Sui, they form a combo. The more shadow layers, the more damage. Each combo is named after a line of classical Chinese poetry.</p>' + COMBOS.map(c => { const k = G.combos[c.id]; return `<article class="cm${k ? '' : ' un'}"><canvas data-art="${c.a}" width="100" height="100"></canvas><canvas data-art="${c.b}" width="100" height="100"></canvas><div><h4>${k ? c.name : 'Not found yet'}</h4><p>${TOWERS[c.a].name} + ${TOWERS[c.b].name}</p>${k ? `<p>“${c.line}” <span class="zh">${c.zh}</span>, ${c.src}</p><p class="fx">${c.fx}</p>` : ''}</div></article>`; }).join('');
    if (tab === 'foe') o.innerHTML = Object.keys(FOES).map(k => { const F = FOES[k], s = G.seen[k]; return `<article class="${s ? '' : 'un'}">${this.face(k)}<div><h4>${s ? F.name : 'Not seen yet'}</h4><p>${s ? F.desc : 'It has not entered the yard yet.'}</p></div></article>`; }).join('');
    if (tab === 'how') o.innerHTML = `<div class="how"><h4>The Lantern</h4><p>Press and drag on the scene and the lantern follows; tap and it walks there by itself. Use the mouse wheel or the slider on the right to raise or lower it.</p><p>Low lantern: long, faint shadows. High lantern: short, dark shadows. Darker shadows hurt more.</p><p>Hold the lantern still for a second and shadows firm up, dealing 20% more steady damage.</p><h4>Page Boy</h4><p>During waves he carries the lantern for you and swings it to sweep shadows over the Sui. Press and hold to take over; he takes it back 3 s after you let go. Rest him with the button at the bottom left.</p><h4>Swinging</h4><p>A shadow that sweeps fast across a Sui hits it again. Fling the lantern hard and let go: it swings back and forth by itself without using flame. Swinging while you keep holding weakens the flame, shown by the ring on the ground.</p><p>The more Sui one swing hits, the more it hurts, and chains of 5 or more pay out coins.</p><h4>Stone Lanterns</h4><p>Move your lantern over a stone lantern to light it. It burns a few seconds, then needs to cool. Stone lanterns sit low, so their shadows are long: the answer to umbrellas.</p><h4>Night Events</h4><p>Some waves bring: ${Object.values(EVENTS).map(e => `<b>${e.n}</b>: ${e.d}`).join('. ')}.</p><h4>Lights Out</h4><p>Banishing Sui builds charge. When it is full, blow out the lantern: for a few seconds the whole yard is shadow, and the flame comes back full.</p><h4>Setup</h4><p>Moving paper-cuts between waves is free. At Tier 3 you can Awaken a paper-cut, choosing one of two paths.</p><h4>Keyboard</h4><p><kbd>1</kbd>–<kbd>8</kbd> pick a paper-cut, <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move the lantern, <kbd>Q</kbd><kbd>E</kbd> raise / lower, <kbd>Space</kbd> Lights Out, <kbd>Enter</kbd> start the wave, <kbd>C</kbd> Page Boy, <kbd>F</kbd> follow cursor, <kbd>X</kbd> speed, <kbd>P</kbd> pause, <kbd>Esc</kbd> cancel.</p></div>`;
    o.scrollTop = 0; o.querySelectorAll('canvas[data-art]').forEach(c => { const a = ART[c.dataset.art].paint, k = Math.min(c.width / a.width, c.height / a.height) * .96; c.getContext('2d').drawImage(a, (c.width - a.width * k) / 2, c.height - a.height * k, a.width * k, a.height * k); });
  },

  /* ---------- 第一夜的引导 ---------- */
  tstep: 99,
  startTut() { let d = 0; try { d = localStorage.getItem('shousui.tut'); } catch (e) { } this.tstep = d ? 99 : 0; this.showTut(); },
  tut(ev) {
    if (this.tstep === 0 && ev === 'placed') { this.tstep = 1; this.showTut(); } else if (this.tstep === 2 && ev === 'height') { clearTimeout(this._h); this._h = setTimeout(() => { if (this.tstep === 2) { this.tstep = 3; this.showTut(); } }, 1500); }
    else if (this.tstep < 5 && ev === 'go') { this.tstep = 4; this.showTut(); setTimeout(() => { if (this.tstep === 4) { this.tstep = 99; this.showTut(); try { localStorage.setItem('shousui.tut', '1'); } catch (e) { } } }, 15000); }
    if (ev === 'sway' && !this._s && this.tstep > 50) { this._s = 1; this.toast('The lantern is swinging. Tap the scene to stop it'); } if (ev === 'ult' && !this._u) { this._u = 1; this.toast('Charge full: Lights Out is ready (Space)', 1); } if (ev === 'moth' && !this._m) { this._m = 1; this.toast('Moths are eating the flame. Swing fast to shake them off'); }
  },
  showTut() {
    const t = $('tut'), S = ['Click <b>Bamboo</b> in the window, then click the glowing snow in the yard. Paper-cuts never hurt the Sui. Only their shadows do.', 'Press and drag to carry the lantern to <b>the far side of the bamboo</b>, so its shadow falls across the stone path.', 'Scroll the mouse wheel or drag the slider on the right to try the lantern <b>height</b>. Low: long, faint shadows. High: short, dark ones.', 'You still have coins for another paper-cut. When you are ready, press <b>Start Watch</b>. The Sui come in through the left gate.', 'Sui that step into shadow get hurt. The <b>Page Boy</b> carries the lantern; press and hold to take over anytime. <b>Fling it and let go</b> and it keeps swinging.'][this.tstep];
    t.hidden = !S; if (S) $('tt').innerHTML = S; document.body.dataset.t = this.tstep; this.mk = this.tstep === 0 ? [-5.7, -1.7] : this.tstep === 1 ? null : null;
  },
  tutTick() {
    const m = $('mark'); if (this.tstep === 0 && this.mk && ['prep'].includes(G.state)) { const p = W.toScreen(this.mk[0], 0, this.mk[1]); m.hidden = false; m.style.transform = `translate(${p[0]}px,${p[1]}px)`; } else m.hidden = true;
    if (this.tstep === 1 && G.towers.length) { const t = G.towers[0]; let n = 0; if (t.L[0].on) for (const L of [G.lanes[0]]) for (let i = 0; i < L.n; i += 3) if (G.hit(t, t.L[0], L.P[i][0], L.P[i][1])) n++; if (n >= 2) { this._ok = (this._ok || 0) + 1; if (this._ok > 45) { this.tstep = 2; this.showTut(); } } else this._ok = 0; }
  },
};
