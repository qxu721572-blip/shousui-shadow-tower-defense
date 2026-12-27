/* ============================================================
   river.js  灯河渡口：河面、石桥、漂过的河灯
   Lantern River: the water, the bridges and the drifting lanterns
   ============================================================ */
const River = {
  pts: null, len: 0,
  /* 把 MAPS[2].river 的控制点展开成等距折线 */
  build(p) {
    const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal'), n = 160; this.len = c.getLength(); this.pts = [];
    for (let i = 0; i <= n; i++) { const a = c.getPointAt(i / n), b = c.getTangentAt(i / n); this.pts.push([a.x, a.z, b.x, b.z]); } return this;
  },
  at(s) { const n = this.pts.length - 1, f = clamp(s / this.len, 0, 1) * n, i = Math.min(n - 1, f | 0), u = f - i, a = this.pts[i], b = this.pts[i + 1]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), a[2], a[3]]; },
  /* 离河心多远，以及最近处在河的哪一段 */
  near(x, z) { let d = 1e9, k = 0; this.pts.forEach((p, i) => { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < d) { d = q; k = i; } }); return [Math.sqrt(d), k / (this.pts.length - 1) * this.len]; },
};

Object.assign(W, {
  buildRiver(M) {
    const w = M.rw, P = [], V = [], I = [], R = River.build(M.river), n = R.pts.length;
    R.pts.forEach((p, i) => { for (const s of [-1, 1]) { P.push(p[0] - p[3] * s * w * 1.35, 0, p[1] + p[2] * s * w * 1.35); V.push(i / (n - 1) * R.len, s * 1.35); } if (i < n - 1) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I);
    const br = M.bridges.map(b => new THREE.Vector4(...b.slice(0, 4)));
    const m = this.water = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { ...this.U, uBr: { value: br }, uBs: { value: new THREE.Vector2(M.bridges[0][4], M.bridges[0][5]) } },
      vertexShader: 'varying vec3 vP; varying vec2 vU; void main(){ vU=uv; vP=vec3(position.x,.008,position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
      fragmentShader: GLSL_LIGHT + /* glsl */`
        varying vec3 vP; varying vec2 vU; uniform vec4 uBr[${br.length}]; uniform vec2 uBs;
        float wave(vec2 q){ return noise(q*vec2(1.5,3.4)+vec2(-uTime*.75,0.))*.6+noise(q*vec2(3.1,6.6)+vec2(-uTime*1.25,3.))*.4; }
        void main(){
          float e=abs(vU.y)+(noise(vP.xz*1.5)-.5)*.30+(noise(vP.xz*5.)-.5)*.10;                  // 岸线弯弯曲曲
          float a=smoothstep(1.06,1.0,e); if(a<=0.) discard;
          float deck=0., ao=1.;                                                                    // 桥面不画水，桥边压暗
          for(int i=0;i<${br.length};i++){ vec2 d=vP.xz-uBr[i].xy; float l=abs(dot(d,uBr[i].zw)), s=abs(dot(d,vec2(-uBr[i].w,uBr[i].z))); if(l<uBs.x){ deck=max(deck,smoothstep(uBs.y+.03,uBs.y-.03,s)); ao*=mix(1.,.30,smoothstep(uBs.y+1.05,uBs.y,s)); } }
          a*=1.-deck; if(a<=0.) discard;
          vec2 q=vU; float h0=wave(q),hx=wave(q+vec2(.06,0.))-h0,hy=wave(q+vec2(0.,.06))-h0; vec3 N=normalize(vec3(-hx*1.15,1.,-hy*1.15)),V=normalize(cameraPosition-vP),R=reflect(-V,N);
          float ice=smoothstep(.76,.95,e+(noise(vP.xz*2.3+7.)-.5)*.26);                              // 岸边一圈薄冰
          vec3 c=mix(vec3(.006,.020,.044),vec3(.014,.044,.072),h0)*(1.+1.5*lampAtt(vP));
          c+=vec3(.030,.055,.110)*pow(1.-max(dot(N,V),0.),2.)*(1.+uDawn*7.);
          vec3 H=normalize(V+normalize(uLamp-vP)); c+=vec3(1.,.60,.26)*pow(max(dot(N,H),0.),110.)*lampAtt(vP)*1.5;
          for(int i=0;i<10;i++){ if(uPt[i].w>0.){ vec3 l=uPt[i].xyz-vP; float d2=dot(l,l); vec3 h=normalize(V+l/sqrt(d2)); c+=uPc[i].rgb*uPt[i].w*(pow(max(dot(N,h),0.),46.)*1.5/(1.+d2*.13)+.20/(1.+d2*1.5)); } }
          vec3 hh=normalize(V+normalize(uHome-vP)); c+=vec3(1.,.52,.2)*pow(max(dot(N,hh),0.),60.)*.8/(1.+.03*dot(uHome-vP,uHome-vP));
          c=mix(c,vec3(.52,.66,.80)*lightAt(vP,vec3(0.,1.,0.),.2)*.95,ice*.88)*ao;
          c+=uDawn*vec3(.22,.12,.07)*(1.-ice);
          c=fogged(c,vP,.9); float far=smoothstep(11.5,19.,length(vP.xz*vec2(.80,1.28))); c=mix(c,vec3(.0035,.007,.022)+uDawn*mix(vec3(.62,.30,.20),vec3(.95,.52,.26),smoothstep(-4.,16.,vP.x-vP.z*.5)),far);
          gl_FragColor=vec4(c,a);
        }`,
    })); m.renderOrder = 1; m.frustumCulled = false; this.scene.add(m);
    // 三盏大河灯投影，十二盏小的只管好看
    this.floatG = new THREE.Group(); this.scene.add(this.floatG); const geo = this.lotusGeo(), hq = new THREE.PlaneGeometry(1, 1);
    this.lotus = Array.from({ length: 15 }, (_, i) => {
      const big = i < 3, o = new THREE.Group(), body = new THREE.Mesh(geo, this._dm), u = { uK: { value: 0 }, uTime: this.U.uTime }; o.add(body);
      const halo = new THREE.Mesh(hq, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `varying vec2 v; void main(){ v=uv*2.-1.; vec4 m=modelViewMatrix*vec4(0.,.34,0.,1.); m.xy+=v*${big ? '1.9' : '.62'}; gl_Position=projectionMatrix*m; }`, fragmentShader: 'varying vec2 v; uniform float uK,uTime; void main(){ float d=length(v); float a=pow(max(0.,1.-d),2.6)*.5+exp(-d*d*60.)*1.; gl_FragColor=vec4(vec3(1.,.52,.26)*a*uK*(.92+.08*sin(uTime*9.)),1.); }' })); halo.renderOrder = 48; o.add(halo);
      this.floatG.add(o); return { o, u, big, s: i < 3 ? -1 : (i - 3) / 12 * R.len, off: big ? 0 : (i % 2 ? 1 : -1) * (.25 + (i * 37 % 10) / 10 * .45), v: .62 + (i * 53 % 10) * .03, sc: big ? 1.15 : .5 + (i * 29 % 10) * .015 };
    });
  },
  lotusGeo() {
    const g = new Geo(7); g.cyl(.36, .30, .07, '#3f8f63', m4(0, .05, 0), .10, 10);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) { const a = (i + k * .5) / 8 * TAU, r = .30 - k * .10, t = .62 - k * .34; g.add(new THREE.ConeGeometry(.135, .42 - k * .05, 5), k ? '#ff9db4' : '#ff6f92', m4(Math.sin(a) * r, .22 + k * .07, Math.cos(a) * r, Math.cos(a) * t, 0, -Math.sin(a) * t, 1, 1, .55).multiply(m4(0, 0, 0, 0, 0, 0)), .30 + k * .16); }
    g.cyl(.07, .08, .16, '#fff0c8', m4(0, .24, 0), .9); g.add(new THREE.ConeGeometry(.055, .2, 7), '#ffd27a', m4(0, .42, 0), 1); return g.done();
  },
  /* 河灯顺水走；G.boats 是会投影的那几盏 */
  stepRiver(dt, boats, on) {
    if (!this.water) return; this.water.visible = this.floatG.visible = on; if (!on) return; const w = MAPS[2].rw, t = this.t;
    this.lotus.forEach((q, i) => {
      let s = q.s, k = 1; if (q.big) { const b = boats[i]; if (!b) { q.o.visible = false; q.u.uK.value = 0; return; } s = b.s; k = b.k; } else { q.s += q.v * dt; if (q.s > River.len) q.s = 0; s = q.s; k = clamp(Math.min(s, River.len - s) / 2, 0, 1); }
      const p = River.at(s); q.o.visible = true; q.o.position.set(p[0] - p[3] * q.off * w, Math.sin(t * 1.7 + i * 2) * .025, p[1] + p[2] * q.off * w); q.o.rotation.set(Math.sin(t * 1.3 + i) * .06, t * .15 + i, Math.cos(t * 1.1 + i) * .06); q.o.scale.setScalar(q.sc * (.3 + .7 * k)); q.u.uK.value = k * (q.big ? 1 : .8);
    });
  },
  /* 渡口的摆设：河边人家、两座石桥、垂柳、渡船、彩灯 */
  riverDecor(g, { roof, lantern, wall, gate, SNOW, WOOD, RED, STONE, BRICK }) {
    const r = mulberry(63), M = MAPS[2];
    gate(-14.6, 5.2, Math.PI / 2); gate(-14.6, -4.4, Math.PI / 2); gate(14.6, 5.4, -Math.PI / 2);
    wall(-14.6, -8.9, -14.6, -5.7); wall(-14.6, -3.1, -14.6, 3.9); wall(14.6, -8.9, 14.6, 4.0);
    // 河边人家
    const hx = 9.2, hz = -7.5; g.box(6.4, .3, 3.2, STONE, m4(hx, .15, hz)); g.box(1.9, .18, .6, STONE, m4(hx, .09, hz + 1.8)); g.box(6.5, .05, .4, SNOW, m4(hx, .32, hz + 1.44)); g.box(5.9, 2.0, 2.3, '#6d3a2c', m4(hx, 1.3, hz - .15));
    for (const x of [-2.85, -1.0, 1.0, 2.85]) { g.cyl(.12, .13, 2.1, RED, m4(hx + x, 1.32, hz + 1.25)); g.box(.3, .14, .3, STONE, m4(hx + x, .36, hz + 1.25)); }
    for (const x of [-1.95, 1.95]) { g.box(1.45, 1.05, .06, '#ffb65c', m4(hx + x, 1.5, hz + 1.03), .62); for (let i = -2; i <= 2; i++) g.box(.05, 1.05, .05, WOOD, m4(hx + x + i * .31, 1.5, hz + 1.08)); for (let i = -1; i <= 1; i++) g.box(1.45, .045, .05, WOOD, m4(hx + x, 1.5 + i * .3, hz + 1.08)); g.add(new THREE.CircleGeometry(.27, 16), RED, m4(hx + x, 1.5, hz + 1.12)); }
    g.box(1.15, 1.6, .06, '#ff9f45', m4(hx, 1.1, hz + 1.04), .8); for (const s of [-1, 1]) { g.box(.17, 1.35, .04, '#d3301f', m4(hx + s * .82, 1.2, hz + 1.10)); lantern(hx + s * 1.45, 1.98, hz + 1.55, 1.05); } g.box(6.0, .2, .18, '#8c2a20', m4(hx, 2.3, hz + 1.25)); g.box(1.3, .26, .05, '#d3301f', m4(hx, 2.1, hz + 1.10));
    g.add(new THREE.SphereGeometry(.17, 10, 8), '#5a2414', m4(hx - 2.2, 1.16, hz + 1.072, 0, 0, 0, 1.15, 1, .1)); g.add(new THREE.SphereGeometry(.34, 12, 8), '#5a2414', m4(hx - 1.78, 1.03, hz + 1.072, 0, 0, 0, 1.3, .5, .06)); roof(hx, 2.34, hz, 7.0, 3.8, 1.3);
    // 石桥：桥面借地上的石径，这里只立栏杆、桥墩和桥头灯
    for (const [x, z, dx, dz, hl, hw] of M.bridges) for (const s of [-1, 1]) {
      const px = -dz * s * (hw + .06), pz = dx * s * (hw + .06), an = Math.atan2(-dz, dx); g.box(hl * 2, .16, .16, STONE, m4(x + px, .42, z + pz, 0, an, 0)); g.box(hl * 2 - .1, .05, .19, SNOW, m4(x + px, .52, z + pz, 0, an, 0)); g.box(hl * 2, .20, .12, BRICK, m4(x + px, .10, z + pz, 0, an, 0));
      for (let i = -3; i <= 3; i++) { const t = i / 3 * (hl - .08), e = Math.abs(i) === 3, h = e ? .82 : .62; g.box(.2, h, .2, STONE, m4(x + px + dx * t, h / 2, z + pz + dz * t, 0, an, 0)); g.add(new THREE.SphereGeometry(e ? .13 : .1, 8, 6), e ? STONE : SNOW, m4(x + px + dx * t, h + .05, z + pz + dz * t)); if (e) { g.cyl(.025, .03, .9, WOOD, m4(x + px + dx * t, 1.25, z + pz + dz * t)); lantern(x + px + dx * t, 1.62, z + pz + dz * t, .62); } }
    }
    // 垂柳
    const limb = (a, b, w0, w1, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); g.add(new THREE.CylinderGeometry(w1, w0, L, 5), c, new THREE.Matrix4().compose(A.clone().lerp(B, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); };
    const willow = (x, z, s) => {                              // 主干分几股，枝条一律垂下来，挂着霜
      const top = 1.75 * s; limb([x, 0, z], [x + .12 * s, top, z], .19 * s, .11 * s, '#33262c');
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + r() * .5, l = (.42 + r() * .42) * s, b = [x + .12 * s + Math.cos(a) * l, top + (.55 + r() * .4) * s, z + Math.sin(a) * l]; limb([x + .12 * s, top - .08, z], b, .07 * s, .035 * s, '#3b2d33');
        for (let k = 0; k < 15; k++) { const u = .25 + r() * .75, q = a + (r() - .5) * .9, px = lerp(x + .12 * s, b[0], u) + Math.cos(q) * r() * .16 * s, pz = lerp(z, b[2], u) + Math.sin(q) * r() * .16 * s, py = lerp(top, b[1], Math.min(1, u)) + .06, h = (.75 + r() * .95) * s, o = .20 * s, c = r() < .55 ? '#c4d3ee' : '#8fa5b8'; limb([px, py, pz], [px + Math.cos(q) * o, py - h * .45, pz + Math.sin(q) * o], .013, .016, c); limb([px + Math.cos(q) * o, py - h * .45, pz + Math.sin(q) * o], [px + Math.cos(q) * o * 1.15, py - h, pz + Math.sin(q) * o * 1.15], .016, .007, c); } }
    };
    willow(-7.0, -8.0, 1.0); willow(-12.6, 1.0, .85); willow(3.9, 8.6, .8); willow(12.9, -2.8, .8); willow(1.4, -8.3, .85);
    // 渡船、木码头
    const wood = '#4b3428', T = (x, y, z, a, sx = 1, sy = 1, sz = 1) => m4(x, y, z, 0, a, 0, sx, sy, sz); const bx = 6.6, bz = 5.0; g.add(new THREE.SphereGeometry(1, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), '#2d2430', T(bx, .34, bz, -.72, 1.25, .4, .42)); g.add(new THREE.CylinderGeometry(1, 1, .05, 14), '#5a4030', T(bx, .34, bz, -.72, 1.2, 1, .38)); g.box(.7, .06, .5, SNOW, T(bx - .2, .4, bz - .2, -.72)); lantern(bx + .72, .92, bz + .62, .7); g.cyl(.025, .03, .9, WOOD, m4(bx + .72, .75, bz + .62));
    for (let i = 0; i < 5; i++) g.box(.34, .07, 1.5, i % 2 ? '#5b4030' : wood, T(7.5 + i * .30, .10, 4.0 - i * .26, .84));
    // 檐下牵到柳树的彩灯
    const string = (x0, y0, z0, x1, y1, z1, n) => { let q = null; for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), y = lerp(y0, y1, t) - Math.sin(t * Math.PI) * .7; if (q) { const a = new THREE.Vector3(...q), b = new THREE.Vector3(x, y, z), d = b.clone().sub(a), L = d.length(); g.add(new THREE.CylinderGeometry(.012, .012, L, 4), '#2a2030', new THREE.Matrix4().compose(a.clone().lerp(b, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); } if (i && i < n) lantern(x, y - .2, z, .52); q = [x, y, z]; } };
    string(-6.9, 2.5, -7.9, 1.4, 2.4, -8.2, 9); string(1.4, 2.4, -8.2, 6.2, 2.5, -6.2, 5);
    // 芦苇、河石
    for (let i = 0; i < 260; i++) { const s = r() * River.len, p = River.at(s), sd = r() < .5 ? -1 : 1, o = M.rw * (1.02 + r() * .22), x = p[0] - p[3] * sd * o, z = p[1] + p[2] * sd * o; if (Math.abs(x) > 15 || Math.abs(z) > 9.4 || M.bridges.some(b => Math.hypot(b[0] - x, b[1] - z) < 2.3) || M.lanes.some(l => l.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.1))) continue; if (r() < .22) { const q = .1 + r() * .14; g.add(new THREE.IcosahedronGeometry(q, 0), '#56607c', m4(x, q * .4, z, r() * 3, r() * 3, 0)); continue; } const h = .35 + r() * .5, t = (r() - .5) * .35; g.cyl(.010, .016, h, '#7a6a48', m4(x + t * h * .5, h / 2, z, 0, 0, -t), 0, 4); if (r() < .6) g.add(new THREE.SphereGeometry(.05, 6, 5), r() < .5 ? '#cbb98e' : SNOW, m4(x + t * h + .02, h + .05, z, 0, 0, -t - .35, .75, 2.4, .75)); }
    // 桥头石狮子换成两个雪堆，远处几座小山
    for (const [x, z, s] of [[-11.8, 8.0, .8], [12.6, 8.4, .8], [-3.4, 8.8, .6]]) g.add(new THREE.SphereGeometry(s, 12, 8), SNOW, m4(x, .05, z, 0, 0, 0, 1.3, .55, 1));
    for (let i = 0; i < 10; i++) { const x = -17 + (i + r() * .7) * 3.4, q = 1.3 * (.65 + r() * .7), w = 2 + r() * 1.5; g.add(new THREE.ConeGeometry(w, q, 7), '#26356a', m4(x, q / 2 - .1, -11.6, 0, r() * 3, 0, 1, 1, .6)); g.add(new THREE.ConeGeometry(w * .42, q * .42, 7), SNOW, m4(x, q * .79 - .08, -11.55, 0, r() * 3, 0, 1, 1, .6)); }
  },
});
