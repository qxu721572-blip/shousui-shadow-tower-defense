/* ============================================================
   world.js  场景：雪夜小院、灯、影子、祟的模型、粒子
   所有光照都是自己写的：一盏灯 + 月色 + 窗里的暖光
   ============================================================ */
const BOARD = { x: 14.2, z: 8.4 };           // 灯能走到的范围
const GROUND = { w: 44, h: 27.5 };

/* ---------- 共用的光照代码 ---------- */
const GLSL_LIGHT = /* glsl */`
  uniform vec3 uLamp; uniform float uLampI; uniform float uDawn; uniform float uUlt; uniform float uTime;
  uniform vec4 uLant[8]; uniform vec4 uBoom; uniform vec4 uPt[10]; uniform vec4 uPc[10]; uniform float uEmK; uniform vec3 uHome; uniform float uFog;
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=.5; } return s; }
  float lampAtt(vec3 p){ float d=length(p.xz-uLamp.xz); return uLampI/(1.+pow(d/7.6,2.5)); }
  vec3 fogged(vec3 c, vec3 p, float k){ if(uFog<=0.) return c; float d=length(p.xz-uLamp.xz); float f=smoothstep(4.2,8.6,d+(fbm(p.xz*.32+vec2(uTime*.11,0.))-.5)*3.4)*uFog*k; return mix(c,vec3(.030,.043,.088),f); }
  vec3 lightAt(vec3 p, vec3 N, float wrap){
    vec3 L=normalize(uLamp-p);
    float nl=clamp((dot(N,L)+wrap)/(1.+wrap),0.,1.);
    vec3 warm=mix(vec3(1.,.42,.11),vec3(1.,.59,.215),clamp(lampAtt(p)*.8,0.,1.));
    vec3 c=warm*nl*lampAtt(p)*1.18;
    // 夜色：天光偏蓝，月光从左后方来
    vec3 sky=mix(vec3(.020,.034,.098),vec3(.30,.27,.44),uDawn);
    vec3 moon=mix(vec3(.040,.072,.185),vec3(1.75,.86,.40),uDawn);
    c+=sky*(.62+.38*N.y)+moon*max(dot(N,normalize(mix(vec3(-.55,.62,-.5),vec3(.72,.40,-.40),uDawn))),0.)*.62;
    c*=mix(1.,.72,uUlt);
    // 屋里透出来的光
    vec3 h=uHome-p; float hd=dot(h,h); c+=vec3(1.,.50,.18)*max(dot(N,normalize(h))*.6+.4,0.)*.85/(1.+hd*.42);
    for(int i=0;i<8;i++){ if(uLant[i].w>0.){ vec3 l=vec3(uLant[i].x,.8,uLant[i].y)-p; float q=length(l); c+=vec3(.30,1.,.62)*max(dot(N,l/q)*.6+.4,0.)*uLant[i].w*.5*smoothstep(uLant[i].z*1.15,0.,q); } }
    // 石灯、马灯、烟花
    for(int i=0;i<10;i++){ if(uPt[i].w>0.){ vec3 l=uPt[i].xyz-p; float q=length(l); c+=uPc[i].rgb*max(dot(N,l/q)*.65+.35,0.)*uPt[i].w/(1.+pow(q/uPc[i].w,2.6)); } }
    if(uBoom.w>0.){ vec3 l=vec3(uBoom.x,.7,uBoom.y)-p; float q=dot(l,l); c+=vec3(1.,.45,.15)*uBoom.w*4./(1.+q*.6); }
    float lu=dot(c,vec3(.4,.5,.1)); c/=1.+max(0.,lu-.92)*.85*(1.-uDawn);          // 光叠得再多也不发白
    return c;
  }`;

const W = {
  t: 0, U: null, towers: [], shake: 0, quality: 1,
  lamp: { p: new THREE.Vector3(-3, 5.2, 1), v: new THREE.Vector3(), sw: new THREE.Vector2(), swv: new THREE.Vector2(), I: 1 },

  init(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.setClearColor(new THREE.Color(.0035, .007, .022), 1); r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;           // 最后一道后期自己转 sRGB
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(30, 1.6, 1, 120);
    this.U = {
      uTime: { value: 0 }, uLamp: { value: new THREE.Vector3() }, uLampI: { value: 1 }, uDawn: { value: 0 }, uUlt: { value: 0 },
      uLant: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uBoom: { value: new THREE.Vector4() }, uPt: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) }, uEmK: { value: 1 }, uPc: { value: Array.from({ length: 10 }, () => new THREE.Vector4(1, 1, 1, 1)) }, uHome: { value: new THREE.Vector3(9.2, 1.2, -5.4) }, uFog: { value: 0 },
    };
    this.buildGround(); this.decors = [this.buildDecor(0), null, null]; this.buildLamp(); this.buildSnow(); this.buildParticles(); this.buildBlobs(); this.buildBars();
    this.buildPost();
  },

  /* ---------- 后期：泛光 + 调色 ---------- */
  buildPost() {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.comp = new THREE.EffectComposer(this.r, rt);
    this.comp.addPass(new THREE.RenderPass(this.scene, this.cam));
    this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), .42, .62, 1.15); this.comp.addPass(this.bloom);
    this.grade = new THREE.ShaderPass(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, uTime: this.U.uTime, uUlt: this.U.uUlt, uDawn: this.U.uDawn, uHurt: { value: 0 }, uFade: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: /* glsl */`
        varying vec2 v; uniform sampler2D tDiffuse; uniform float uTime,uUlt,uDawn,uHurt,uFade;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
        void main(){
          vec3 c=texture2D(tDiffuse,v).rgb;
          c=aces(c*.98);
          float l=dot(c,vec3(.3,.59,.11));
          c=mix(vec3(l),c,1.26);
          c=mix(c,c*vec3(.90,.98,1.14)+vec3(.0,.004,.022),(1.-smoothstep(0.,.45,l))*.7*(1.-uDawn));
          vec2 q=v-.5; float vig=1.-dot(q*vec2(1.,1.12),q*vec2(1.,1.12))*mix(1.15,.35,uDawn); c*=vig;
          c=mix(c,vec3(.55,.03,.02),uHurt*smoothstep(.22,.75,length(q)));
          c=pow(max(c,0.),vec3(1./2.2));
          c+=(h(v*vec2(1920.,1080.)+fract(uTime))-.5)*.018;
          c=mix(c,vec3(.02,.03,.07),uFade);
          gl_FragColor=vec4(c,1.);
        }`,
    }));
    this.comp.addPass(this.grade);
  },
  resize(w, h, dpr) {
    this.vw = w; this.vh = h; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false);
    this.comp.setPixelRatio(dpr); this.comp.setSize(w, h);
    this.bloom.setSize(w * dpr * .5, h * dpr * .5);
    // 让整个院子刚好装进画面
    const asp = w / h; this.cam.aspect = asp;
    const dir = this.camDir = new THREE.Vector3(0, .755, .656).normalize(), tgt = this.camTgt = new THREE.Vector3(0, 0, asp < 1.35 ? 0 : .15);
    let lo = 14, hi = 110; const pts = [[-14.6, 0, 9.0], [14.6, 0, 9.0], [-14.6, 1.2, -8.2], [14.6, 1.2, -8.2], this.map === 1 ? [0, 3.4, -9.6] : [9, 4.2, -8.6]].map(p => new THREE.Vector3(...p)), v = new THREE.Vector3();
    const padB = this.padB || .84, padT = .97;
    for (let i = 0; i < 26; i++) {
      const d = (lo + hi) / 2; this.cam.position.copy(tgt).addScaledVector(dir, d); this.cam.lookAt(tgt); this.cam.updateMatrixWorld(); this.cam.updateProjectionMatrix();
      const ok = pts.every(p => { v.copy(p).project(this.cam); return Math.abs(v.x) < 1.0 && v.y > -padB && v.y < padT; });
      ok ? hi = d : lo = d;
    }
    this.camD = hi; this.placeCam();
  },
  placeCam() {
    const s = this.shake; const l = this.lamp.p;
    this.cam.position.copy(this.camTgt).addScaledVector(this.camDir, this.camD);
    this.cam.position.x += l.x * .035 + (s ? (Math.random() - .5) * s : 0); this.cam.position.y += s ? (Math.random() - .5) * s : 0;
    this.cam.lookAt(this.camTgt.x + l.x * .012, this.camTgt.y, this.camTgt.z); this.cam.updateMatrixWorld();
  },
  toScreen(x, y, z) { const v = W._v || (W._v = new THREE.Vector3()); v.set(x, y, z).project(this.cam); return [(v.x * .5 + .5) * this.vw, (-v.y * .5 + .5) * this.vh]; },
  pick(px, py, y = 0) {                                       // 屏幕点落在高度 y 平面上的位置
    const v = new THREE.Vector3(px / this.vw * 2 - 1, -(py / this.vh * 2 - 1), .5).unproject(this.cam).sub(this.cam.position);
    const t = (y - this.cam.position.y) / v.y; return [this.cam.position.x + v.x * t, this.cam.position.z + v.z * t];
  },

  /* ---------- 雪地与冰裂纹石径（先烘焙一张高度图，再实时打光） ---------- */
  buildGround() {
    const c = this.maskC = document.createElement('canvas'); c.width = 1024; c.height = 640;
    this.maskT = new THREE.CanvasTexture(c); this.maskT.colorSpace = THREE.NoColorSpace; this.maskT.flipY = false;
    this.bakeRT = new THREE.WebGLRenderTarget(2048, 1280, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.bakeM = new THREE.ShaderMaterial({
      uniforms: { tMask: { value: this.maskT }, uOpen: { value: new THREE.Vector3(1, 0, 0) }, uSize: { value: new THREE.Vector2(GROUND.w, GROUND.h) }, uMat: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: /* glsl */`
        varying vec2 v; uniform sampler2D tMask; uniform vec3 uOpen; uniform vec2 uSize; uniform float uMat;
        vec2 h2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
        float hash(vec2 p){ return h2(p).x; }
        float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=.5; } return s; }
        void main(){
          vec2 p=(v-.5)*uSize;
          vec2 w=vec2(noise(p*1.6),noise(p*1.6+9.))-.5;
          vec4 m4=texture2D(tMask,v+w*.010); float m=clamp(max(max(m4.r*uOpen.x,m4.g*uOpen.y),m4.b*uOpen.z),0.,1.);
          float path=smoothstep(.42,.62,m), bank=smoothstep(.12,.42,m)*(1.-path);
          // 冰裂纹
          vec2 q=p*mix(1.35,.62,uMat)+w*mix(.25,.75,uMat),i=floor(q),f=fract(q),mr; float md=8.; vec2 id;
          for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h2(i+g),r=g+o-f; float d=dot(r,r); if(d<md){md=d;mr=r;id=i+g;} }
          float edge=8.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=vec2(x,y),o=h2(i+g),r=g+o-f; if(dot(mr-r,mr-r)>.0001) edge=min(edge,dot(.5*(mr+r),normalize(r-mr))); }
          float crack=smoothstep(.02,.085,edge), tone=hash(id+3.);
          float snow=fbm(p*.42)*.62+fbm(p*1.7+4.)*.16+noise(p*9.)*.012;
          float dust=smoothstep(.50,.72,fbm(p*1.3+31.))*.85+(1.-crack)*.75;     // 石上残雪
          float stone=crack*.05+tone*.05+noise(p*7.)*.012;
          float h=mix(snow+.18+bank*.20,stone+dust*.03,path);
          float pm=path*(1.-clamp(dust,0.,1.)*.82);
          if(uMat>.5){                                       // 扫开雪的冰面：平、亮、有裂纹
            float fine=smoothstep(.0,.05,abs(noise(p*2.1+w*2.)-.5)), drift=smoothstep(.60,.82,fbm(p*.9+31.));
            crack=smoothstep(.0,.045,edge)*mix(1.,fine,.35); h=mix(snow*.8+.14+bank*.17,drift*.035+noise(p*3.)*.004,path); pm=path*(1.-drift*.8); tone=fbm(p*.7+w);
          }
          gl_FragColor=vec4(h,pm,tone,crack);
        }`,
    });
    this.bakeS = new THREE.Scene(); this.bakeC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.bakeS.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bakeM));
    const g = new THREE.PlaneGeometry(90, 70, 1, 1); g.rotateX(-Math.PI / 2);
    this.ground = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...this.U, tH: { value: this.bakeRT.texture }, uSize: { value: new THREE.Vector2(GROUND.w, GROUND.h) }, uMat: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
      fragmentShader: GLSL_LIGHT + /* glsl */`
        varying vec3 vP; uniform sampler2D tH; uniform vec2 uSize; uniform float uMat;
        void main(){
          vec2 uv=vec2(vP.x,vP.z)/uSize+.5, e=1.6/vec2(2048.,1280.);
          vec4 s=texture2D(tH,uv);
          float hx=texture2D(tH,uv+vec2(e.x,0.)).r-texture2D(tH,uv-vec2(e.x,0.)).r, hz=texture2D(tH,uv+vec2(0.,e.y)).r-texture2D(tH,uv-vec2(0.,e.y)).r;
          vec3 N=normalize(vec3(-hx*13.,1.,-hz*13.));
          float path=s.g;
          vec3 snow=vec3(.80,.86,.98)*(.86+.2*s.r);
          vec3 stone=mix(vec3(.150,.165,.215),vec3(.275,.275,.315),s.b)*(.55+.45*s.a);
          if(uMat>.5) stone=mix(vec3(.045,.125,.190),vec3(.085,.235,.300),s.b)+vec3(.30,.40,.46)*(1.-s.a)*.75;
          vec3 alb=mix(snow,stone,path);
          vec3 c=alb*lightAt(vP,N,.12);
          // 湿石板反光
          vec3 V=normalize(cameraPosition-vP),L=normalize(uLamp-vP),H=normalize(V+L);
          c+=vec3(1.,.62,.28)*pow(max(dot(N,H),0.),36.)*path*lampAtt(vP)*.55*(1.-uMat*.4);
          if(uMat>.5){ float g=pow(max(dot(N,H),0.),190.); c+=vec3(1.,.72,.38)*g*path*lampAtt(vP)*5.; vec3 R=reflect(-V,N); c+=path*(1.-uDawn*.5)*vec3(.05,.10,.17)*pow(1.-max(dot(N,V),0.),2.); vec3 hh=normalize(V+normalize(uHome+vec3(0.,.6,0.)-vP)); c+=vec3(1.,.55,.2)*pow(max(dot(N,hh),0.),60.)*path*.5/(1.+.03*dot(uHome-vP,uHome-vP)); }
          // 雪粒闪光，随灯位变化
          vec2 cell=floor(vP.xz*30.); float k=hash(cell);
          float tw=pow(.5+.5*sin(k*90.+uLamp.x*2.1+uLamp.z*1.7+k*uTime*.6),18.);
          vec2 sq=fract(vP.xz*30.)-.5; c+=vec3(1.,.86,.66)*step(.975,k)*smoothstep(.42,.1,length(sq))*tw*(1.-path)*lampAtt(vP)*1.9;
          c=fogged(c,vP,.9);
          float far=smoothstep(11.5,19.,length(vP.xz*vec2(.80,1.28))); c=mix(c,vec3(.0035,.007,.022)+uDawn*mix(vec3(.62,.30,.20),vec3(.95,.52,.26),smoothstep(-4.,16.,vP.x-vP.z*.5)),far);
          gl_FragColor=vec4(c,1.);
        }`,
    }));
    this.scene.add(this.ground);
  },
  drawLanes(lanes) {
    const c = this.maskC, x = c.getContext('2d'), k = c.width / GROUND.w; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    lanes.forEach((pts, i) => {
      x.strokeStyle = ['#200000', '#002000', '#000020'][i];
      for (let j = 0; j < 8; j++) { x.lineWidth = (1.15 + j * .17) * k; x.beginPath(); pts.forEach((p, n) => { const X = (p[0] + GROUND.w / 2) * k, Y = (p[1] + GROUND.h / 2) * k; n ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); }
    });
    x.globalCompositeOperation = 'source-over'; this.maskT.needsUpdate = true;
  },
  bake(open) { this.bakeM.uniforms.uOpen.value.set(...open); const r = this.r, o = r.getRenderTarget(); r.setRenderTarget(this.bakeRT); r.render(this.bakeS, this.bakeC); r.setRenderTarget(o); },

  /* ---------- 实体着色器：摆设与祟共用 ---------- */
  solidMat(inst) {
    return new THREE.ShaderMaterial({
      uniforms: this.U, defines: inst ? { INST: 1 } : {}, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        attribute vec4 aCol; varying vec4 vC; varying vec3 vP,vN,vO;
        #ifdef INST
        attribute vec4 iState; attribute vec4 iTint; attribute float aLimb; attribute vec3 aPiv; varying vec4 vS,vT;
        mat3 rx(float a){ float s=sin(a),c=cos(a); return mat3(1.,0.,0.,0.,c,s,0.,-s,c); }
        mat3 rz(float a){ float s=sin(a),c=cos(a); return mat3(c,s,0.,-s,c,0.,0.,0.,1.); }
        #endif
        void main(){
          vec3 p=position,n=normal; vC=aCol;
          #ifdef INST
            float ph=iState.z; mat3 R=mat3(1.);
            if(aLimb>.5&&aLimb<1.5) R=rx(sin(ph)*.75); else if(aLimb>1.5&&aLimb<2.5) R=rx(-sin(ph)*.75);
            else if(aLimb>2.5&&aLimb<3.5) R=rz(sin(ph*3.)*.95); else if(aLimb>3.5&&aLimb<4.5) R=rz(-sin(ph*3.)*.95);
            else if(aLimb>4.5&&aLimb<5.5) R=rx(max(0.,iTint.w>1.5?1.:.12+.12*sin(ph))*.55);
            p=R*(p-aPiv)+aPiv; n=R*n;
            if(aLimb>5.5){ float k=clamp(length(p-aPiv)*1.4,0.,1.6); p.x+=sin(ph*1.3+k*2.4)*.13*k; p.y+=cos(ph*1.1+k*2.)*.05*k; }
            vS=iState; vT=iTint; vO=position;
            vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vN=normalize(mat3(instanceMatrix)*n);
          #else
            vec4 w=modelMatrix*vec4(p,1.); vN=normalize(mat3(modelMatrix)*n); vO=position;
          #endif
          vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader: GLSL_LIGHT + /* glsl */`
        varying vec4 vC; varying vec3 vP,vN,vO;
        #ifdef INST
        varying vec4 vS,vT;
        #endif
        void main(){
          vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
          vec3 V=normalize(cameraPosition-vP); vec3 col=vC.rgb; float em=vC.a;
          #ifdef INST
            float dz=noise(vO.xy*7.+vO.z*5.)*.8+noise(vO.xy*19.)*.2; if(dz<vS.w) discard;
            col=mix(col,vT.rgb,min(vT.a,1.)*.55);
          #endif
          vec3 c=col*mix(lightAt(vP,N,.35),vec3(1.),0.);
          #ifdef INST
            c*=mix(1.,.36,vS.y);
            float fr=pow(1.-max(dot(N,V),0.),2.6); vec3 rc=mix(vec3(.26,.62,1.),vC.rgb*1.9+.06,.62); c+=mix(rc,vT.rgb,min(vT.a,1.)*.6)*fr*mix(.62,1.05,vS.y); c+=vC.rgb*.16;
          #else
            float fr=pow(1.-max(dot(N,V),0.),3.); c+=vec3(.05,.09,.2)*fr*(1.-uDawn);
          #endif
          c+=vC.rgb*em*2.6*(1.-uDawn*.55)*uEmK;
          #ifdef INST
            c=mix(c,vec3(2.3,1.7,1.1),vS.x);
            if(vS.w>0.) c+=vec3(2.6,.8,.2)*smoothstep(vS.w+.12,vS.w,dz)*step(.001,vS.w);
          #endif
          #ifdef INST
            c=fogged(c,vP,.94);
          #else
            c=fogged(c,vP,.72);
          #endif
          gl_FragColor=vec4(c,1.);
        }`,
    });
  },

  /* ---------- 摆设 ---------- */
  buildDecor(kind = 0) {
    const g = new Geo(7), SNOW = '#dfe8fb', TILE = '#2b3146', WOOD = '#4a2a22', RED = '#b22a1e', WALL = '#8f97ad', BRICK = '#5b6276', STONE = '#737c94';
    const rnd = mulberry(11);
    const roof = (x, y, z, w, d, h, rot = 0) => {              // 起翘的小瓦顶，积着雪
      const nx = Math.max(10, Math.round(w * 5)), nz = 12, P = [], C = [];
      const at = (i, j) => { const u = i / nx * 2 - 1, t = j / nz * 2 - 1; return [u * w / 2 * (1 + .03 * Math.abs(t)), h * Math.pow(1 - Math.abs(t), 1.32) + Math.pow(Math.abs(u), 5) * .22 * h * (.4 + Math.abs(t)), t * d / 2]; };
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), e = at(i, j + 1), t = Math.abs((j + .5) / nz * 2 - 1);
        const ridge = i % 2 ? .035 : 0; for (const q of [a, b, c, e]) q[1] += ridge;
        const snow = rnd() < (t > .82 ? .12 : t > .6 ? .75 : .97); const s = snow ? .05 + rnd() * .03 : 0; for (const q of [a, b, c, e]) q[1] += s;
        P.push(...a, ...e, ...c, ...a, ...c, ...b); const col = new THREE.Color(snow ? SNOW : (i % 2 ? '#39415c' : TILE)); for (let k = 0; k < 6; k++) C.push(col.r, col.g, col.b, 0);
      }
      g.raw(P, C, m4(x, y, z, 0, rot, 0));
      g.box(w * 1.0, .12, .16, SNOW, m4(x, y + h + .06, z, 0, rot, 0));
      g.box(w * .98, .09, d * .96, '#1e2233', m4(x, y - .03, z, 0, rot, 0));
    };
    const lantern = (x, y, z, s = 1) => { g.add(new THREE.SphereGeometry(.2 * s, 12, 8), '#ff5a2a', m4(x, y, z, 0, 0, 0, 1, .82, 1), .75); g.cyl(.09 * s, .09 * s, .05 * s, '#e8b75a', m4(x, y + .17 * s, z)); g.cyl(.09 * s, .09 * s, .05 * s, '#e8b75a', m4(x, y - .17 * s, z)); g.cyl(.018, .05, .26 * s, '#d8452c', m4(x, y - .32 * s, z)); };
    const wall = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      g.box(L, 1.0, .32, WALL, m4(x, .5, z, 0, a, 0)); g.box(L, .28, .38, BRICK, m4(x, .14, z, 0, a, 0)); roof(x, 1.0, z, L + .1, .8, .34, a);
    };
    const gate = (x, z, rot) => {
      const c = Math.cos(rot), s = Math.sin(rot), T = (lx, ly, lz) => m4(x + c * lx + s * lz, ly, z - s * lx + c * lz, 0, rot, 0);
      for (const k of [-1, 1]) { g.cyl(.13, .15, 2.1, RED, T(k * 1.05, 1.05, 0)); g.box(.42, .3, .42, STONE, T(k * 1.05, .15, 0)); const q = T(k * .78, 1.52, .22); const e = q.elements; lantern(e[12], e[13], e[14], .92); }
      g.box(2.5, .2, .24, '#7c241c', T(0, 2.0, 0)); g.box(2.2, .14, .18, '#caa152', T(0, 1.8, 0)); g.box(.8, .32, .06, '#1c2747', T(0, 1.98, .15));
      roof(x, 2.12, z, 3.0, 1.3, .62, rot);
    };
    if (kind === 1) { this.lakeDecor(g, { roof, lantern, SNOW, TILE, WOOD, RED, STONE, rnd }); const d = new THREE.Mesh(g.done(), this._dm || (this._dm = this.solidMat(false))); this.scene.add(d); return d; }
    if (kind === 2) { this.riverDecor(g, { roof, lantern, wall, gate, SNOW, WOOD, RED, STONE, BRICK }); const d = new THREE.Mesh(g.done(), this._dm); this.scene.add(d); return d; }
    // 院墙与三道门
    wall(-14.6, -8.9, 4.2, -8.9); wall(-14.6, -8.9, -14.6, -5.9); wall(-14.6, -3.3, -14.6, 2.3); wall(-14.6, 4.9, -14.6, 8.6);
    wall(14.6, -8.9, 14.6, 3.6); wall(14.6, 6.3, 14.6, 8.6);
    gate(-14.6, 3.6, Math.PI / 2); gate(-14.6, -4.6, Math.PI / 2); gate(14.6, 5.0, -Math.PI / 2);
    // 正房
    const hx = 9.2, hz = -7.9;
    g.box(9.0, .34, 4.0, STONE, m4(hx, .17, hz)); g.box(2.4, .2, .7, STONE, m4(hx, .1, hz + 2.25)); g.box(9.1, .05, .5, SNOW, m4(hx, .36, hz + 1.78));
    g.box(8.4, 2.3, 2.8, '#6d3a2c', m4(hx, 1.45, hz - .2));
    for (const x of [-4.1, -1.5, 1.5, 4.1]) { g.cyl(.14, .15, 2.4, RED, m4(hx + x, 1.5, hz + 1.55)); g.box(.36, .16, .36, STONE, m4(hx + x, .4, hz + 1.55)); }
    for (const x of [-2.8, 2.8]) {                             // 花格窗，透着光
      g.box(2.1, 1.25, .06, '#ffb65c', m4(hx + x, 1.72, hz + 1.22), .62); g.box(2.3, .5, .12, '#5a2c22', m4(hx + x, .7, hz + 1.22));
      for (let i = -3; i <= 3; i++) g.box(.05, 1.25, .05, WOOD, m4(hx + x + i * .32, 1.72, hz + 1.28)); for (let i = -2; i <= 2; i++) g.box(2.1, .045, .05, WOOD, m4(hx + x, 1.72 + i * .27, hz + 1.28));
      g.box(.62, .62, .02, RED, m4(hx + x, 1.72, hz + 1.33, 0, 0, Math.PI / 4));
    }
    g.box(1.35, 1.8, .06, '#ff9f45', m4(hx, 1.24, hz + 1.24), .8);
    for (const s of [-1, 1]) { g.box(.2, 1.5, .04, '#d3301f', m4(hx + s * .98, 1.35, hz + 1.30)); g.box(.1, 1.8, .1, WOOD, m4(hx + s * .72, 1.24, hz + 1.28)); lantern(hx + s * 2.1, 2.28, hz + 1.9, 1.15); }
    g.box(1.7, .3, .05, '#d3301f', m4(hx, 2.42, hz + 1.30)); g.box(8.8, .22, .2, '#8c2a20', m4(hx, 2.62, hz + 1.55));
    // 窗下熟睡的孩子（剪影）
    g.add(new THREE.SphereGeometry(.2, 10, 8), '#5a2414', m4(hx - 3.1, 1.32, hz + 1.262, 0, 0, 0, 1.15, 1, .1)); g.add(new THREE.SphereGeometry(.42, 12, 8), '#5a2414', m4(hx - 2.55, 1.16, hz + 1.262, 0, 0, 0, 1.35, .55, .06));
    roof(hx, 2.66, hz, 9.9, 4.7, 1.55);
    // 梅树、松树
    const tree = (x, z, s, seed, col, n) => {
      const r = mulberry(seed);
      const grow = (p, d, len, w, lv) => {
        const q = p.clone().addScaledVector(d, len), m = new THREE.Matrix4(), qn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
        m.compose(p.clone().lerp(q, .5), qn, new THREE.Vector3(1, 1, 1)); g.add(new THREE.CylinderGeometry(w * .68, w, len * 1.04, 5), '#33262c', m);
        if (d.y < .85 && lv > 0) { const s2 = m.clone(); s2.elements[13] += w * .75; g.add(new THREE.BoxGeometry(w * 1.5, len * .92, w * .8), SNOW, s2); }
        if (lv >= 4) { for (let i = 0; i < n; i++) { const b = q.clone().add(new THREE.Vector3((r() - .5) * .7, (r() - .5) * .5, (r() - .5) * .7).multiplyScalar(s)); g.add(new THREE.IcosahedronGeometry((.075 + r() * .06) * s, 0), r() < .3 ? '#ffd3d3' : col, m4(b.x, b.y, b.z, r() * 3, r() * 3, 0), .12); } return; }
        const k = lv < 1 ? 3 : 2; for (let i = 0; i < k; i++) { const a = r() * TAU, sp = .5 + r() * .42; const nd = d.clone().add(new THREE.Vector3(Math.cos(a) * sp, .1 + r() * .25, Math.sin(a) * sp)).normalize(); grow(q, nd, len * (.7 + r() * .16), w * .68, lv + 1); }
      };
      grow(new THREE.Vector3(x, 0, z), new THREE.Vector3((r() - .5) * .35, 1, .12).normalize(), 1.05 * s, .2 * s, 0);
    };
    tree(-6.3, -7.6, 1.0, 5, '#ff5d72', 3); tree(13.1, -3.4, .82, 9, '#ff5d72', 3); tree(-13.2, .1, .72, 21, '#ff5d72', 3);
    const pine = (x, z, s) => { g.cyl(.09 * s, .13 * s, .7 * s, '#33262c', m4(x, .35 * s, z)); for (let i = 0; i < 4; i++) { g.add(new THREE.ConeGeometry((.95 - i * .2) * s, .8 * s, 8), '#1d4a45', m4(x, (.75 + i * .5) * s, z, 0, i, 0)); g.add(new THREE.ConeGeometry((.82 - i * .19) * s, .5 * s, 8), SNOW, m4(x, (.93 + i * .5) * s, z, 0, i + .4, 0)); } };
    pine(2.3, -7.7, 1.0); pine(-11.9, -7.6, 1.15); pine(-12.9, 7.6, .9); pine(13.0, 7.9, .85);
    // 井、假山、水缸、石灯、雪人
    g.add(new THREE.CylinderGeometry(.62, .7, .55, 8), STONE, m4(-11.2, .27, -.7)); g.add(new THREE.CylinderGeometry(.44, .44, .57, 8), '#0b1020', m4(-11.2, .28, -.7)); g.add(new THREE.TorusGeometry(.58, .09, 5, 8), SNOW, m4(-11.2, .56, -.7, Math.PI / 2, 0, 0));
    for (const s of [-1, 1]) g.cyl(.05, .06, 1.5, WOOD, m4(-11.2 + s * .62, .75, -.7)); g.cyl(.07, .07, 1.4, WOOD, m4(-11.2, 1.45, -.7, 0, 0, Math.PI / 2)); 
    for (const [x, z, s, h] of [[7.0, .7, .55, 1.0], [7.6, 1.0, .42, .75], [6.5, 1.15, .4, .55], [7.2, 1.4, .3, .4]]) { g.add(new THREE.IcosahedronGeometry(s, 1), '#56607c', m4(x, h * .45, z, x, z, 0, .9, h / s * .75, .8)); g.add(new THREE.IcosahedronGeometry(s * .62, 1), SNOW, m4(x, h * .98, z, 0, x, 0, 1, .4, .9)); }
    for (const [x, z] of [[4.35, -6.6], [13.5, -5.6]]) { g.add(new THREE.LatheGeometry([[.0, 0], [.3, 0], [.46, .3], [.44, .62], [.5, .7]].map(p => new THREE.Vector2(...p)), 12), '#3d4f78', m4(x, 0, z)); g.add(new THREE.CircleGeometry(.44, 12), SNOW, m4(x, .64, z, -Math.PI / 2, 0, 0)); }
    const slamp = (x, z) => { g.box(.5, .16, .5, STONE, m4(x, .08, z)); g.cyl(.1, .13, .6, STONE, m4(x, .45, z)); g.box(.46, .08, .46, STONE, m4(x, .78, z)); g.box(.28, .28, .28, '#ffb257', m4(x, .96, z), .8); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(.05, .3, .05, STONE, m4(x + a * .16, .96, z + b * .16)); g.add(new THREE.ConeGeometry(.42, .26, 4), STONE, m4(x, 1.23, z, 0, Math.PI / 4, 0)); g.add(new THREE.ConeGeometry(.36, .2, 4), SNOW, m4(x, 1.31, z, 0, Math.PI / 4, 0)); };
    g.add(new THREE.SphereGeometry(.52, 14, 10), SNOW, m4(-9.2, .42, 7.7)); g.add(new THREE.SphereGeometry(.34, 12, 9), SNOW, m4(-9.2, 1.08, 7.7)); g.add(new THREE.ConeGeometry(.055, .3, 6), '#ff8a3a', m4(-9.15, 1.08, 8.1, Math.PI / 2, 0, 0), .15);
    for (const s of [-1, 1]) { g.add(new THREE.SphereGeometry(.045, 6, 5), '#10131f', m4(-9.2 + s * .12, 1.18, 8.0)); g.cyl(.02, .03, .6, WOOD, m4(-9.2 + s * .65, .62, 7.75, 0, 0, s * -1.0)); } g.add(new THREE.TorusGeometry(.33, .075, 6, 14), RED, m4(-9.2, .84, 7.72, Math.PI / 2 + .1, 0, 0)); g.box(.12, .38, .06, RED, m4(-9.0, .66, 8.05, .2, 0, -.2)); g.cyl(.2, .22, .22, '#1c2747', m4(-9.2, 1.46, 7.7)); g.cyl(.34, .34, .04, '#1c2747', m4(-9.2, 1.36, 7.7));
    const d = new THREE.Mesh(g.done(), this._dm || (this._dm = this.solidMat(false))); this.scene.add(d); return d;
  },
  /* 湖心亭：冻住的湖，亭子在正中 */
  lakeDecor(g, { lantern, SNOW, WOOD, RED, STONE }) {
    const r = mulberry(27), hex = (x, y, z, R, H, seg = 48) => {                    // 六角攒尖顶，角上起翘
      const P = [], C = [], rr = a => { const m = ((a % (TAU / 6)) + TAU / 6) % (TAU / 6) - TAU / 12; return Math.cos(TAU / 12) / Math.cos(m); }, NR = 9;
      const at = (i, j) => { const a = i / seg * TAU, t = j / NR, k = Math.pow(Math.abs(Math.cos(a * 3 + 0)), 10), q = R * t * rr(a + TAU / 12); return [Math.sin(a) * q * (1 + .05 * k * t), H * Math.pow(1 - t, 1.7) + k * .2 * t * t * t, Math.cos(a) * q * (1 + .05 * k * t)]; };
      for (let j = 0; j < NR; j++) for (let i = 0; i < seg; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1), sn = j < NR - 2 || (j === NR - 2 && r() < .55), rib = i % 8 === 4 || i % 8 === 3, cc = new THREE.Color(sn ? (rib && j > 1 ? '#c3cfec' : SNOW) : i % 2 ? '#434c6c' : '#2b3146'); P.push(...a, ...d, ...c, ...a, ...c, ...b); for (let k = 0; k < 6; k++) C.push(cc.r, cc.g, cc.b, 0); }
      g.raw(P, C, m4(x, y, z)); g.cyl(.07, .13, .3, '#e8b75a', m4(x, y + H + .12, z)); g.add(new THREE.SphereGeometry(.13, 8, 6), '#e8b75a', m4(x, y + H + .34, z));
    };
    // 台基、六柱、美人靠
    g.add(new THREE.CylinderGeometry(1.75, 1.85, .34, 6), STONE, m4(0, .17, -.6)); g.add(new THREE.CylinderGeometry(1.6, 1.6, .05, 6), '#8b5a3c', m4(0, .37, -.6)); g.box(1.1, .2, .5, STONE, m4(0, .1, 1.05)); g.box(1.3, .1, .4, STONE, m4(0, .05, 1.32));
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, x = Math.sin(a) * 1.42, z = -.6 + Math.cos(a) * 1.42, b = (i + 1.5) / 6 * TAU, x2 = Math.sin(b) * 1.42, z2 = -.6 + Math.cos(b) * 1.42; g.cyl(.085, .095, 1.75, RED, m4(x, 1.24, z)); const mx = (x + x2) / 2, mz = (z + z2) / 2, an = Math.atan2(x2 - x, z2 - z) + Math.PI / 2; g.box(1.4, .13, .1, '#7c241c', m4(mx, 2.02, mz, 0, an, 0)); if (Math.abs(mx) > .3 || mz < 0) { g.box(1.3, .06, .16, '#7c241c', m4(mx, .74, mz, 0, an, 0)); for (let k = -3; k <= 3; k++) g.cyl(.018, .018, .34, '#7c241c', m4(mx + (x2 - x) * k * .13, .56, mz + (z2 - z) * k * .13), 0, 5); } }
    hex(0, 2.08, -.6, 2.25, 1.15); for (const s of [-1, 1]) lantern(s * 1.02, 1.78, .38, .85); g.box(.86, .3, .05, '#1c2747', m4(0, 1.86, .72)); g.box(.78, .22, .06, '#e8b75a', m4(0, 1.86, .725), .15);
    // 亭里的孩子、棉被、红泥小火炉
    g.box(1.35, .16, .72, '#6d3a2c', m4(-.12, .5, -.85)); g.add(new THREE.SphereGeometry(.42, 12, 8), '#c23a2c', m4(.05, .64, -.85, 0, 0, 0, 1.25, .5, .78), .06); g.add(new THREE.SphereGeometry(.15, 10, 8), '#f0c8a0', m4(-.56, .72, -.82), .1); g.add(new THREE.SphereGeometry(.158, 10, 8), '#1a1420', m4(-.6, .76, -.86)); g.box(.3, .1, .5, '#e9ecf8', m4(-.62, .61, -.85));
    g.cyl(.17, .13, .24, '#b5452a', m4(.82, .5, -.1), .1); g.cyl(.12, .12, .05, '#ff8a2a', m4(.82, .63, -.1), 1); g.cyl(.07, .1, .16, '#2a2430', m4(.82, .74, -.1));
    g.box(1.5, 1.2, .04, '#ffb65c', m4(0, 1.2, -1.78), .38);
    // 乌篷船
    const boat = (x, z, a, s) => { const T = (lx, ly, lz, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const c = Math.cos(a), q = Math.sin(a); return m4(x + (c * lx + q * lz) * s, ly * s, z + (-q * lx + c * lz) * s, rx, a, rz, sx * s, sy * s, sz * s); }; g.add(new THREE.SphereGeometry(1, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), '#2d2430', T(0, .42, 0, 0, 0, 1.75, .5, .52)); g.add(new THREE.CylinderGeometry(1, 1, .05, 14), '#5a4030', T(0, .42, 0, 0, 0, 1.68, 1, .48)); g.add(new THREE.CylinderGeometry(.5, .5, 1.35, 12, 1, true, -Math.PI / 2, Math.PI), '#1f1c28', T(-.1, .42, 0, Math.PI / 2, 0, 1, 1, 1).multiply(m4(0, 0, 0, 0, 0, Math.PI / 2))); g.box(1.3, .5, .9, '#1f1c28', T(-.1, .62, 0)); g.box(1.36, .09, .96, SNOW, T(-.1, .9, 0)); g.box(.5, .06, .5, SNOW, T(1.05, .46, 0)); g.cyl(.03, .03, 2.6, WOOD, T(.7, .75, .35, 0, 1.15)); lantern(x + Math.cos(a) * 1.15 * s, 1.0 * s, z - Math.sin(a) * 1.15 * s, .7 * s); };
    boat(-11.4, -.6, .5, 1); boat(10.4, -7.7, -.25, .95);
    // 独钓寒江雪
    const fx = -10.6, fz = 7.6; g.cyl(.34, .34, .02, '#081322', m4(fx + .85, .02, fz - .1), 0, 12); g.add(new THREE.TorusGeometry(.36, .06, 5, 14), SNOW, m4(fx + .85, .04, fz - .1, Math.PI / 2, 0, 0)); g.box(.4, .26, .34, WOOD, m4(fx, .13, fz)); g.add(new THREE.ConeGeometry(.36, .8, 9), '#6a5a34', m4(fx, .62, fz)); g.add(new THREE.SphereGeometry(.15, 9, 7), '#e6b98c', m4(fx + .06, 1.02, fz)); g.add(new THREE.ConeGeometry(.44, .24, 10), '#a98d4e', m4(fx + .02, 1.17, fz)); g.add(new THREE.ConeGeometry(.3, .14, 10), SNOW, m4(fx + .02, 1.27, fz)); g.cyl(.012, .02, 1.5, WOOD, m4(fx + .55, .86, fz - .03, 0, 0, -1.05)); g.cyl(.005, .005, 1.1, '#cfd6e8', m4(fx + 1.1, .62, fz - .06));
    // 芦苇
    for (let i = 0; i < 230; i++) { const side = r(), x = side < .30 ? -14.9 + r() * 1.5 : side < .60 ? 13.5 + r() * 1.5 : -14 + r() * 28, z = side < .60 ? -8.5 + r() * 17 : -9.4 + r() * .9; if (MAPS[1].lanes.some(L => L.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.5)) || (x < -13 && Math.abs(z - 2.6) < 1.7) || (x > 13 && (Math.abs(z + 4.4) < 1.6 || Math.abs(z - 3) < 1.6))) continue; const h = .7 + r() * .9, t = (r() - .5) * .35; g.cyl(.012, .02, h, '#7a6a48', m4(x + t * h * .5, h / 2, z, 0, 0, -t), 0, 4); g.add(new THREE.SphereGeometry(.07, 6, 5), r() < .5 ? '#cbb98e' : SNOW, m4(x + t * h + .03, h + .08, z, 0, 0, -t - .35, .75, 2.7, .75)); }
    // 远山，一层淡一层
    for (const [z, n, h, c, sn] of [[-13.2, 9, 2.1, '#1c2752', 1], [-11.2, 11, 1.25, '#26356a', 1]]) for (let i = 0; i < n; i++) { const x = -17 + (i + r() * .7) * 34 / n, q = h * (.65 + r() * .6), w = 2.0 + r() * 1.5; g.add(new THREE.ConeGeometry(w, q, 7), c, m4(x, q / 2 - .1, z, 0, r() * 3, 0, 1, 1, .6)); g.add(new THREE.ConeGeometry(w * .42, q * .42, 7), SNOW, m4(x, q * .79 - .08, z + .05, 0, r() * 3, 0, 1, 1, .6)); }
    // 岸边玉树
    const tree = (x, z, s) => { const go = (p, d, l, w, lv) => { const q = p.clone().addScaledVector(d, l), m = new THREE.Matrix4().compose(p.clone().lerp(q, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), new THREE.Vector3(1, 1, 1)); g.add(new THREE.CylinderGeometry(w * .66, w, l * 1.04, 5), lv > 1 ? '#aebbdc' : '#33262c', m); if (lv >= 4) { g.add(new THREE.IcosahedronGeometry(.1 * s, 0), SNOW, m4(q.x, q.y, q.z)); return; } for (let i = 0; i < (lv < 2 ? 3 : 2); i++) { const a = r() * TAU, sp = .5 + r() * .45; go(q, d.clone().add(new THREE.Vector3(Math.cos(a) * sp, .12 + r() * .2, Math.sin(a) * sp)).normalize(), l * (.68 + r() * .16), w * .66, lv + 1); } }; go(new THREE.Vector3(x, 0, z), new THREE.Vector3(.1, 1, .1).normalize(), .95 * s, .17 * s, 0); };
    tree(-12.6, -7.4, 1); tree(13.4, -1.2, .85); tree(6.4, -8.6, .8); tree(13.6, 8.0, .8);
  },

  /* ---------- 石灯：灯移到上方就能点着 ---------- */
  stoneGeo() {
    if (this._stg) return this._stg; const g = new Geo(7), S = '#7f89a4', N = '#dfe8fb'; g.add(new THREE.CylinderGeometry(.42, .5, .2, 6), S, m4(0, .1, 0)); g.cyl(.13, .19, .62, S, m4(0, .5, 0), 0, 6); g.add(new THREE.CylinderGeometry(.4, .26, .14, 6), S, m4(0, .86, 0));
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; g.box(.07, .42, .07, S, m4(Math.sin(a) * .29, 1.13, Math.cos(a) * .29, 0, a, 0)); } g.add(new THREE.ConeGeometry(.6, .34, 6), S, m4(0, 1.5, 0)); g.add(new THREE.ConeGeometry(.5, .27, 6), N, m4(0, 1.6, 0)); g.add(new THREE.SphereGeometry(.08, 8, 6), S, m4(0, 1.78, 0)); return this._stg = g.done();
  },
  makeStone(x, z) {
    const o = new THREE.Group(); o.position.set(x, 0, z); o.add(new THREE.Mesh(this.stoneGeo(), this._dm));
    const fire = new THREE.Mesh(this._stf || (this._stf = new THREE.CylinderGeometry(.24, .24, .4, 6)), new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uTime: this.U.uTime }, vertexShader: 'varying float y; void main(){ y=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform float uK,uTime; void main(){ gl_FragColor=vec4(mix(vec3(.035,.04,.07),vec3(3.2,1.5,.42)*(.9+.1*sin(uTime*13.)),uK),1.); }' })); fire.position.y = 1.13;
    const q = this._stq || (this._stq = new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2)), ring = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uF: { value: 1 }, uK: { value: 0 }, uTime: this.U.uTime, uA: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uF,uK,uTime,uA; void main(){ float d=length(v),a=atan(v.x,v.y)/6.28318+.5; float dash=mix(step(.5,fract(a*18.+uTime*.12)),1.,uK); float r=smoothstep(.035,.012,abs(d-.72)); float on=step(a,uF); float rdy=step(.999,uF)*(1.-uK); vec3 c=mix(mix(vec3(.30,.38,.62),vec3(1.,.55,.14),rdy),vec3(1.,.42,.08),uK); float k=r*dash*(on*(.55+rdy*.35*(.6+.4*sin(uTime*3.4)))+.10); gl_FragColor=vec4(c*1.2,k*uA); }` })); ring.position.y = .022; ring.renderOrder = 4;
    const halo = new THREE.Mesh(this._sth || (this._sth = new THREE.PlaneGeometry(1, 1)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uK: fire.material.uniforms.uK, uTime: this.U.uTime }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; vec4 m=modelViewMatrix*vec4(0.,1.15,0.,1.); m.xy+=v*2.1; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec2 v; uniform float uK,uTime; void main(){ float d=length(v); float a=pow(max(0.,1.-d),2.6)*.55+exp(-d*d*70.)*1.1; gl_FragColor=vec4(vec3(1.,.55,.18)*a*uK*(.93+.07*sin(uTime*11.)),1.); }' })); halo.renderOrder = 49;
    o.add(fire, ring, halo); this.scene.add(o); return { x, z, o, fire: fire.material.uniforms, ring: ring.material.uniforms, lit: 0, cd: 0, dw: 0, k: 0 };
  },
  /* 书童：扎两个小髻，擎着竹竿跟在灯底下跑 */
  buildBoy() {
    const g = new Geo(8), B = '#2f6fa8', S = '#f3cfa6', H = '#17131f', R = '#d8301f';
    g.add(new THREE.CylinderGeometry(.15, .27, .5, 9), B, m4(0, .42, 0), .05); g.cyl(.275, .275, .05, '#e9eefb', m4(0, .19, 0), .05); g.cyl(.165, .165, .07, '#e9eefb', m4(0, .64, 0), .05); g.box(.09, .3, .03, '#e9eefb', m4(.03, .5, .19, -.2, 0, -.3), .05);
    for (const k of [-1, 1]) { g.cyl(.06, .07, .16, '#2a2438', m4(k * .1, .09, 0)); g.add(new THREE.SphereGeometry(.085, 8, 6), '#3a2c28', m4(k * .1, .04, .05, 0, 0, 0, 1, .7, 1.4)); }
    g.add(new THREE.SphereGeometry(.23, 14, 10), S, m4(0, .86, 0), .12); g.add(new THREE.SphereGeometry(.242, 14, 10, 0, TAU, 0, 1.45), H, m4(0, .875, -.03, -.35, 0, 0)); for (const k of [-1, 1]) { g.add(new THREE.SphereGeometry(.09, 9, 7), H, m4(k * .19, 1.06, -.02)); g.add(new THREE.TorusGeometry(.06, .026, 5, 10), R, m4(k * .165, 1.0, -.01, 1.2, 0, k * .6), .2); g.add(new THREE.SphereGeometry(.03, 7, 6), '#120d18', m4(k * .085, .85, .212)); g.add(new THREE.SphereGeometry(.036, 7, 6), '#f08a78', m4(k * .15, .79, .172, 0, 0, 0, 1, .6, .5), .1); }
    g.box(.07, .018, .02, '#a03a30', m4(0, .765, .222)); for (const k of [-1, 1]) { g.cyl(.05, .07, .3, B, m4(k * .17, .66, .12, .95, 0, k * -.35), .05); g.add(new THREE.SphereGeometry(.055, 7, 6), S, m4(k * .07, .74, .26), .12); }
    this.boy = new THREE.Mesh(g.done(), this._dm); this.boy.scale.setScalar(.01); this.scene.add(this.boy); this._bk = 0; this._bp = 0;
  },
  boyStep(dt, on, busy) {
    if (!this.boy) this.buildBoy(); const b = this.boy, L = this.lamp, s = Math.hypot(L.v.x, L.v.z); this._bk += ((on ? 1 : 0) - this._bk) * Math.min(1, dt * 6); b.visible = this._bk > .03; if (!b.visible) return;
    this._bp += dt * (2 + Math.min(16, s * 2.2)); const hop = Math.abs(Math.sin(this._bp)) * Math.min(.2, s * .03), tx = L.p.x, tz = L.p.z + .42; b.position.set(tx, hop, tz); let y = s > 1 ? Math.atan2(L.v.x, L.v.z) * .75 : 0, d = y - b.rotation.y; b.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 8); b.rotation.x = -.26; b.rotation.z = Math.sin(this._bp) * .06 * Math.min(1, s); b.scale.setScalar(1.36 * this._bk);
  },
  setMap(i) {
    const M = MAPS[i]; this.map = i; if (M.river && !this.water) this.buildRiver(M); if (!this.decors[i]) this.decors[i] = this.buildDecor(i); this.decors.forEach((d, j) => { if (d) d.visible = i === j; }); this.bakeM.uniforms.uMat.value = this.ground.material.uniforms.uMat.value = M.mat; this.U.uHome.value.set(...M.light);
    if (this.stones) this.stones.forEach(s => { this.scene.remove(s.o); }); this.stones = M.stones.map(q => this.makeStone(...q)); if (this.vw) this.resize(this.vw, this.vh, this.r.getPixelRatio());
  },


  /* ---------- 灯 ---------- */
  buildLamp() {
    const g = new Geo(6), FR = '#5d2319', GOLD = '#e8b75a';
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = a + TAU / 12; g.box(.34, .62, .015, '#ffb04a', m4(Math.sin(b) * .3, 0, Math.cos(b) * .3, 0, b, 0), 1.0); g.box(.05, .74, .05, FR, m4(Math.sin(a) * .355, 0, Math.cos(a) * .355, 0, a, 0)); g.box(.36, .05, .04, FR, m4(Math.sin(b) * .31, .33, Math.cos(b) * .31, 0, b, 0)); g.box(.36, .05, .04, FR, m4(Math.sin(b) * .31, -.33, Math.cos(b) * .31, 0, b, 0)); g.add(new THREE.ConeGeometry(.045, .3, 4), GOLD, m4(Math.sin(a) * .47, .44, Math.cos(a) * .47, Math.cos(a) * 1.1, 0, -Math.sin(a) * 1.1)); }
    g.add(new THREE.ConeGeometry(.46, .24, 6), FR, m4(0, .47, 0, 0, Math.PI / 6, 0)); g.add(new THREE.SphereGeometry(.07, 8, 6), GOLD, m4(0, .63, 0)); g.cyl(.26, .3, .06, FR, m4(0, -.38, 0)); g.cyl(.05, .05, .08, GOLD, m4(0, -.45, 0)); g.cyl(.035, .1, .5, '#d8301f', m4(0, -.73, 0)); g.cyl(.006, .006, 14, '#3a2a30', m4(0, 7.65, 0));
    this.lampG = new THREE.Group(); this.lampMesh = new THREE.Mesh(g.done(), this.solidMat(false)); this.lampMesh.material.uniforms = { ...this.U, uEmK: { value: 1 } }; this.lampMesh.scale.setScalar(1.3); this.lampG.add(this.lampMesh);
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { ...this.U, uF: { value: 1 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); m.xy+=v*3.3; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec2 v; uniform float uLampI,uTime,uDawn; void main(){ float d=length(v); float a=pow(max(0.,1.-d),3.)*.20+exp(-d*d*60.)*.7; float r=atan(v.y,v.x); a+=pow(max(0.,1.-d),4.)*.05*sin(r*9.+uTime*.5); gl_FragColor=vec4(vec3(1.,.56,.20)*a*uLampI*(1.-uDawn*.6),a); }',
    })); this.halo.renderOrder = 50; this.lampG.add(this.halo); this.scene.add(this.lampG);
    // 灯下的圆环：标出灯的正下方，弧长就是灯焰
    const q = new THREE.PlaneGeometry(2.6, 2.6); q.rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(q, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uF: { value: 1 }, uA: { value: 1 }, uTime: this.U.uTime, uUnder: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float uF,uA,uUnder; void main(){ float d=length(v),a=atan(v.x,v.y)/6.28318+.5;
        float r=smoothstep(.05,.02,abs(d-.36)); vec3 c=mix(vec3(.55,.05,.30),vec3(.92,.20,.04),smoothstep(.25,.6,uF));
        float on=step(a,uF); float k=r*(on*.95+.12)+smoothstep(.05,.02,d)*.8+uUnder*smoothstep(1.,.2,d)*.22; gl_FragColor=vec4(c*1.3,k*uA); }`,
    })); this.ring.renderOrder = 6; this.scene.add(this.ring);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([-.012, 0, 0, .012, 0, 0, .012, 1, 0, -.012, 0, 0, .012, 1, 0, -.012, 1, 0], 3));
    this.plumb = new THREE.Mesh(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float y; void main(){ y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; void main(){ gl_FragColor=vec4(1.,.72,.34,.34*step(.5,fract(y*9.))); }' })); this.plumb.renderOrder = 6; this.scene.add(this.plumb);
  },

  /* ---------- 雪 ---------- */
  buildSnow() {
    const n = 2000, p = new Float32Array(n * 3), g = new THREE.BufferGeometry(), r = mulberry(3); for (let i = 0; i < n; i++) { p[i * 3] = r(); p[i * 3 + 1] = r(); p[i * 3 + 2] = r(); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...this.U, uPx: { value: 1 }, uWind: { value: 0 }, uHeavy: { value: 0 } },
      vertexShader: `uniform float uTime,uPx,uLampI,uDawn,uWind,uHeavy; uniform vec3 uLamp; varying vec4 vC; void main(){ vec3 s=position;
        vec3 p=vec3((fract(s.x+uTime*.012*(.5+s.z)+uWind*(.55+.45*s.z))-.5)*36.,fract(s.y-uTime*(.028+.03*s.x))*13.,(fract(s.z+uTime*.006)-.5)*24.);
        p.x+=sin(uTime*.7+s.z*40.)*.35; float d=length(p-uLamp); float w=uLampI/(1.+d*d*.10);
        vC=vec4(mix(vec3(.42,.52,.80)*.55,vec3(1.,.72,.40)*2.1,clamp(w,0.,1.)),mix(.50,.95,clamp(w*1.4,0.,1.))); vC.rgb=mix(vC.rgb,vec3(1.,.9,.85),uDawn*.6);
        vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*(1.4+s.x*2.1)*(1.+uHeavy*.9)*34./-m.z*step(position.y,.45+uHeavy*.55); }`,
      fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(.5,.15,d)); }',
    })); this.snow.frustumCulled = false; this.snow.renderOrder = 40; this.scene.add(this.snow);
  },

  /* ---------- 影子：把剪纸沿灯光方向投到地面 ---------- */
  shadowGeo() { if (!this._sg) { this._sg = new THREE.PlaneGeometry(1, 1, 1, 10); this._sg.translate(.5, .5, 0); } return this._sg; },
  shadowMat(art, accent) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uL: { value: new THREE.Vector3(0, 5, 0) }, uT: { value: new THREE.Vector2() }, uS: { value: new THREE.Vector2(art.w, art.h) }, uMap: { value: art.tex }, uAcc: { value: new THREE.Color(accent) }, uDen: { value: 1 }, uPulse: { value: 0 }, uA: { value: 1 }, uGhost: { value: 0 }, uRed: { value: 0 }, uSeed: { value: Math.random() * 10 }, uTime: this.U.uTime, uLant: this.U.uLant, uUlt: this.U.uUlt, uDawn: this.U.uDawn, uY: { value: .012 } },
      vertexShader: /* glsl */`
        uniform vec3 uL; uniform vec2 uT,uS; uniform float uY; varying vec3 vG;
        void main(){ vec2 n=normalize(uL.xz-uT), r=vec2(n.y,-n.x); float u=position.x*1.24-.12, v=position.y*1.10;
          vec3 P=vec3(uT.x+r.x*(u-.5)*uS.x, min(v*uS.y,uL.y*.93), uT.y+r.y*(u-.5)*uS.x);
          float k=uL.y/(uL.y-P.y); vec3 G=uL+(P-uL)*k; G.y=uY; vG=G; gl_Position=projectionMatrix*viewMatrix*vec4(G,1.); }`,
      fragmentShader: /* glsl */`
        varying vec3 vG; uniform vec3 uL,uAcc; uniform vec2 uT,uS; uniform sampler2D uMap; uniform float uDen,uPulse,uA,uTime,uSeed,uGhost,uRed,uUlt,uDawn; uniform vec4 uLant[8];
        float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){
          vec2 n=normalize(uL.xz-uT), r=vec2(n.y,-n.x); vec3 d=vec3(vG.x,0.,vG.z)-uL;
          float t=dot(uT-uL.xz,n)/dot(d.xz,n); vec3 P=uL+d*t; if(t<=0.||t>1.001) discard;
          vec2 uv=vec2(dot(P.xz-uT,r)/uS.x+.5,P.y/uS.y); float len=length(vG.xz-uT);
          uv.x+=sin(uv.y*9.+uTime*1.7+uSeed)*.007*uv.y; 
          vec2 g=clamp(uv,0.,1.); float soft=clamp(len*.11-.2,0.,1.6);
          vec4 m=texture2D(uMap,g,soft); float inb=step(-.001,uv.y)*smoothstep(1.03,1.,uv.y);
          float sd=(m.b-.5)*2.; sd-=length(uv-g)*4.;
          float body=smoothstep(-.05-.05*soft,.07+.05*soft,sd)*inb;
          float paper=m.g, hole=clamp(m.r-m.g,0.,1.);
          float ink=.86+.14*n2(vG.xz*3.+uTime*.12);
          float er=1.; for(int i=0;i<8;i++) if(uLant[i].w>0.) er=min(er,mix(1.,smoothstep(uLant[i].z*.45,uLant[i].z,length(vG.xz-uLant[i].xy)),uLant[i].w));
          float den=clamp(uDen,0.,1.35), a=body*(paper*.985+hole*.34)*(.60+.36*min(den,1.05))*ink*mix(.16,1.,er);
          float rim=smoothstep(.34,.0,abs(sd-.02))*inb;
          vec3 acc=mix(uAcc,vec3(1.,.12,.06),uRed);
          vec3 glow=acc*(hole*body*(.16+.26*den)+rim*(.05+.09*den)+rim*uPulse*1.5+body*uPulse*.22)*mix(.25,1.,er);
          vec3 base=(vec3(.010,.010,.040)+acc*acc*.022)*a;
          if(uUlt>0.){ glow+=acc*(rim*1.0+hole*body*.9)*uUlt; }
          a*=1.-uDawn; 
          a=mix(a,a*.72,uGhost); glow*=mix(1.,1.5,uGhost);
          gl_FragColor=vec4((base+glow)*uA*(1.-uDawn),a*uA);
        }`,
    });
  },
  puppetMat(art, accent) {
    return new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, uniforms: { ...this.U, uMap: { value: art.ptex }, uGlow: { value: 0 }, uOff: { value: 0 }, uGold: { value: 0 }, uAcc: { value: new THREE.Color(accent) }, uSeed: { value: Math.random() * 9 }, uGhost: { value: 0 } },
      vertexShader: 'varying vec2 v; varying vec3 vP,vN; uniform float uTime,uSeed; void main(){ v=uv; vec3 p=position; p.z+=sin(uTime*1.3+uSeed+uv.y*2.)*.045*uv.y*uv.y; p.x+=sin(uTime*.9+uSeed)*.02*uv.y; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*vec3(0.,0.,1.)); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: GLSL_LIGHT + /* glsl */`
        varying vec2 v; varying vec3 vP,vN; uniform sampler2D uMap; uniform float uGlow,uOff,uGold,uGhost,uSeed; uniform vec3 uAcc;
        void main(){ vec4 t=texture2D(uMap,v); if(t.a<.35) discard; vec3 col=pow(t.rgb/max(t.a,.01),vec3(2.2));
          float gold=smoothstep(.25,.6,col.g);
          vec3 N=normalize(vN); vec3 Vv=normalize(cameraPosition-vP); vec3 toL=normalize(uLamp-vP);
          float back=step(0.,-dot(N,Vv)*dot(N,toL));                              // 灯在纸后：透光
          float nl=abs(dot(N,toL)); float att=lampAtt(vP);
          vec3 amb=mix(vec3(.17,.18,.34),vec3(.92,.66,.56),uDawn);
          vec3 c=col*(amb+vec3(1.,.66,.36)*att*(.5+.7*nl)*mix(.95,1.35,back));
          c+=col*gold*(.25+uGold*(.55+.45*sin(v.y*14.-uTime*2.2+uSeed)));
          c+=col*uUlt*(.8+.5*sin(uTime*5.+uSeed));
          vec3 g=vec3(dot(c,vec3(.33))); c=mix(c,g*vec3(.5,.6,.9),uOff*.85);
          c+=mix(vec3(1.,.75,.4),uAcc,.4)*uGlow*(.35+gold*.9);
          gl_FragColor=vec4(c,mix(1.,.62,uGhost)); }`,
    });
  },

  /* ---------- 粒子：碎纸、火星、墨点 ---------- */
  buildParticles() {
    const N = this.PN = 1100, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position);
    this.pA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); this.pB = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); this.pC = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('a', this.pA); g.setAttribute('b', this.pB); g.setAttribute('c', this.pC); g.instanceCount = 0;
    this.parts = []; const m = this.pMesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 a,b,c; varying vec4 vC; varying vec2 v; varying float vK; void main(){ v=position.xy*2.; vC=b; vK=c.z; float s=sin(c.x),k=cos(c.x); vec2 q=mat2(k,s,-s,k)*(position.xy*vec2(1.,c.w)); q.y*=mix(1.,abs(cos(c.y)),step(.5,c.z)*step(c.z,1.5)); vec4 m; if(c.z>1.5){ m=viewMatrix*vec4(a.xyz+vec3(position.x,0.,position.y)*a.w,1.); } else { m=viewMatrix*vec4(a.xyz,1.); m.xy+=q*a.w; } gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec4 vC; varying vec2 v; varying float vK; void main(){ float d=length(v),s=vK<.5?pow(max(0.,1.-d),1.8):vK<1.5?1.:smoothstep(1.,.82,d)*smoothstep(.62,.8,d); float a=vC.a*s; gl_FragColor=vec4(vC.rgb*a,vK<.5?a*.0:a); }',
    })); m.frustumCulled = false; m.renderOrder = 45; this.scene.add(m);
  },
  /* k: 0 发光点  1 纸片  2 扩散圆环 */
  spark(o) { if (this.parts.length < this.PN) this.parts.push({ x: 0, y: .4, z: 0, vx: 0, vy: 0, vz: 0, g: 0, s: .12, s1: null, r: Math.random() * 6, vr: 0, f: Math.random() * 6, vf: 0, k: 0, t: 0, life: .6, c: [1, .7, .3], a: 1, asp: 1, drag: 1.5, ...o }); },
  stepParticles(dt) {
    const P = this.parts; let n = 0; const A = this.pA.array, B = this.pB.array, C = this.pC.array;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.t += dt; if (p.t >= p.life) continue; const u = p.t / p.life, e = Math.exp(-p.drag * dt);
      p.vx *= e; p.vz *= e; p.vy = p.vy * e - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .03 && p.g) { p.y = .03; p.vy *= -.2; p.vx *= .6; p.vz *= .6; p.vf *= .5; }
      p.r += p.vr * dt; p.f += p.vf * dt; P[n] = p; const j = n * 4;
      A[j] = p.x; A[j + 1] = p.y; A[j + 2] = p.z; A[j + 3] = p.s1 === null ? p.s : p.s + (p.s1 - p.s) * (1 - (1 - u) ** 3);
      B[j] = p.c[0]; B[j + 1] = p.c[1]; B[j + 2] = p.c[2]; B[j + 3] = p.a * (u > .6 ? (1 - u) / .4 : 1); C[j] = p.r; C[j + 1] = p.f; C[j + 2] = p.k; C[j + 3] = p.asp; n++;
    }
    P.length = n; this.pMesh.geometry.instanceCount = n; this.pA.needsUpdate = this.pB.needsUpdate = this.pC.needsUpdate = true;
  },

  /* ---------- 祟脚下的小影子、血条 ---------- */
  buildBlobs() {
    const N = 160, g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    this.blobs = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float d=length(v); gl_FragColor=vec4(.01,.015,.05,.55*smoothstep(1.,.35,d)); }' }), N);
    this.blobs.frustumCulled = false; this.blobs.renderOrder = 5; this.blobs.count = 0; this.scene.add(this.blobs);
  },
  buildBars() {
    const N = 160, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position);
    this.barA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); this.barB = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', this.barA); g.setAttribute('b', this.barB); g.instanceCount = 0;
    this.bars = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'attribute vec4 a,b; varying vec4 vB; varying vec2 v; void main(){ v=position.xy+.5; vB=b; vec4 m=viewMatrix*vec4(a.xyz,1.); m.xy+=position.xy*vec2(a.w,.13); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec4 vB; varying vec2 v; void main(){ vec2 q=abs(v-.5); float bd=step(.36,q.y); vec3 c=v.x<vB.x?mix(vec3(.12,.72,1.),vec3(1.,.62,.72),vB.z):vec3(.03,.04,.10); if(bd>.5) c=vec3(.02,.02,.06); gl_FragColor=vec4(c,(bd>.5?.55:.92)*vB.y); }',
    })); this.bars.frustumCulled = false; this.bars.renderOrder = 48; this.scene.add(this.bars);
  },

  frame(dt) {
    const U = this.U; this.t += dt; U.uTime.value = this.t;
    const L = this.lamp; const fl = .94 + .06 * Math.sin(this.t * 11.3) * Math.sin(this.t * 7.1) + .03 * Math.sin(this.t * 23);
    U.uLamp.value.copy(L.p); U.uLampI.value = L.I * fl;
    this.lampG.position.copy(L.p); this.lampMesh.rotation.set(L.sw.y, 0, -L.sw.x); this.ring.position.set(L.p.x, .02, L.p.z); this.plumb.position.set(L.p.x, 0, L.p.z); this.plumb.scale.y = Math.max(.1, L.p.y - 1);
    this.snow.material.uniforms.uPx.value = this.vh / 900 * this.r.getPixelRatio();
    U.uBoom.value.w = Math.max(0, U.uBoom.value.w - dt * 4.5); this.shake = Math.max(0, this.shake - dt * 1.6);
    const h = this.grade.uniforms.uHurt; h.value = Math.max(0, h.value - dt * 1.3);
    this.stepParticles(dt); this.placeCam();
  },
  render() { this.comp.render(); },
};

/* ---------- 小工具 ---------- */
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function m4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); }

/* 把一堆基本体拼成一个网格：顶点色 + 自发光 + 肢体编号 */
class Geo {
  constructor() { this.P = []; this.N = []; this.C = []; this.L = []; this.V = []; }
  add(geo, color, m, em = 0, limb = 0, piv = [0, 0, 0], smooth = false, grad = null) {
    let g = geo.index ? geo.toNonIndexed() : geo; if (!smooth) g.computeVertexNormals(); if (m) g.applyMatrix4(m);
    const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(color), c2 = grad && new THREE.Color(grad[0]), t = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(n.getX(i), n.getY(i), n.getZ(i));
      if (grad) t.copy(c).lerp(c2, Math.max(0, Math.min(1, (p.getY(i) - grad[1]) / (grad[2] - grad[1])))); else t.copy(c);
      this.C.push(t.r, t.g, t.b, em); this.L.push(limb); this.V.push(...piv);
    } return this;
  }
  box(w, h, d, c, m, em) { return this.add(new THREE.BoxGeometry(w, h, d), c, m, em); }
  cyl(a, b, h, c, m, em, n = 8) { return this.add(new THREE.CylinderGeometry(a, b, h, n), c, m, em); }
  raw(P, C, m) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.applyMatrix4(m);
    this.P.push(...g.attributes.position.array); this.N.push(...g.attributes.normal.array); this.C.push(...C); for (let i = 0; i < P.length / 3; i++) { this.L.push(0); this.V.push(0, 0, 0); }
  }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.C, 4)); g.setAttribute('aLimb', new THREE.Float32BufferAttribute(this.L, 1)); g.setAttribute('aPiv', new THREE.Float32BufferAttribute(this.V, 3)); return g; }
}
