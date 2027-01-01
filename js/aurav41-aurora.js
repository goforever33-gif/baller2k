'use strict';
// AURA V4.1 S08 極光材質試片：獨立預覽層。只往場景加東西，不改角色、鏡頭、時間軸；全部關掉就和裸模一樣
// 時間只讀播放器的 t。所有流動每 8 秒剛好一輪，所以暫停、倒拖、重播、循環都對得上
(() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, abs, min, max, floor, hypot, exp } = Math, TAU = PI * 2, LOOP = 8, SEED = 20808;
  const EVENTS = { seed: SEED, loop: LOOP, unit: '播放時間（秒），不是錄影秒數', 出場: 2.6, 舒展: 5.6, 接球: 6.62, 離帶: 7.2, 右腳觸地: 8.2, 左腳觸地: 8.56, 拋球: 9.74, 指尖轉球: 10.2, 收手: 12.22, 展手: 13.2, 定格: 15, 待機循環: [18, 26] };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // ---------- 纖維貼圖：R 細纖維、G 中尺度透光、B 大尺度疏密、A 稀疏的亮絲。四邊都接得起來 ----------
  const fibers = () => { const W = 1024, H = 512, r = rng(SEED), R = new Float32Array(W * H), A = new Float32Array(W * H), D = new Uint8Array(W * H * 4);
    const line = (B, amp, wd, wan) => { const v0 = r() * H, h = [1, 2, 3].map(k => [k, r() * TAU, wan * (r() - .5) / k]), e = [1, 2, 4, 7].map(k => [k, r() * TAU, r()]), th = .1 + r() * .9; for (let x = 0; x < W; x++) { const u = x / W * TAU; let v = v0, a = 0; for (const [k, p, m] of h) v += m * sin(k * u + p); for (const [k, p, m] of e) a += m * sin(k * u + p); a = max(0, min(1, (a + th) * .8)); if (a <= 0) continue; const w = wd * (.5 + .5 * a), y0 = floor(v - w * 2.5), y1 = floor(v + w * 2.5) + 1; for (let y = y0; y <= y1; y++) { const d = (y - v) / w; B[(((y % H) + H) % H) * W + x] += amp * a * exp(-d * d); } } };
    for (let i = 0; i < 300; i++) line(R, .25 + r() * .6, .7 + r() * 1.1, 26); for (let i = 0; i < 34; i++) line(A, .5 + r() * .6, .9 + r() * 1.3, 40);
    const grid = (nx, ny) => { const g = Float32Array.from({ length: nx * ny }, r); return (u, v) => { const x = u * nx, y = v * ny, i = floor(x), j = floor(y), f = x - i, h = y - j, a = f * f * (3 - 2 * f), b = h * h * (3 - 2 * h), q = (m, n) => g[(n % ny) * nx + m % nx]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
    const m1 = grid(6, 14), m2 = grid(12, 30), m3 = grid(26, 60), b1 = grid(3, 4), b2 = grid(7, 9), b3 = grid(15, 17);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W, v = y / H, k = y * W + x; D[k * 4] = 255 * min(1, R[k]); D[k * 4 + 1] = 255 * (m1(u, v) * .5 + m2(u, v) * .32 + m3(u, v) * .18); D[k * 4 + 2] = 255 * (b1(u, v) * .55 + b2(u, v) * .3 + b3(u, v) * .15); D[k * 4 + 3] = 255 * min(1, A[k]); }
    const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
  // ---------- 布面形狀：GLSL 一份；Ribbon.sort 有同一套算式，只用來排前後，改形狀要兩邊一起改 ----------
  // q = 弧長（公尺）；v = 橫向 -1～1；回傳 (橫向, 法線向) 位移，單位是半寬
  const SHAPE = `
vec2 cloth(float q,float v,float am){float T=uT*TAU/8.,a=.55*sin(q*.43+uP)+.9*sin(q*.21+1.3+uP),b=q*.62-T+uP;
float f1=3.5*v+a+.7*sin(b),f2=8.3*v-1.7*a+.8*sin(q*.37-T+2.),e=.35+.65*smoothstep(-1.1,.9,v*.6+sin(q*.33+uP));
return vec2(v+am*(.17*sin(2.*f1)+.045*sin(2.*f2))*(1.-.5*v*v),am*e*(.46*sin(f1)+.17*sin(f2)+.08*sin(15.*v+q*1.3-T*2.)));}
vec3 sway(float q){float T=uT*TAU/8.;return vec3(.09*sin(q*.31-T+uP),.06*sin(q*.27-T+1.9+uP),.09*sin(q*.23-T+4.1));}`;
  const ss = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const HEAD = 'precision highp float;\n#define TAU 6.28318530718\nuniform float uT,uP;\n';
  const VS = HEAD + `attribute vec3 aT,aN,aB;attribute vec4 aS;attribute float aF;uniform vec2 uRes;varying vec4 vS;varying vec3 vN,vP,vT;varying float vF,vK;` + SHAPE + `
void main(){float q=aS.x,v=aS.y,w=aS.z,am=aF;vec3 C=position+sway(q)*min(1.,w*1.6);vS=aS;vF=aS.w;vK=1.;vec3 p,n;
if(aS.w<.5){vec2 o=cloth(q,v,am),v1=cloth(q,v+.02,am),v0=cloth(q,v-.02,am),s1=cloth(q+.04,v,am),s0=cloth(q-.04,v,am);p=C+w*(aB*o.x+aN*o.y);
vec3 dv=w*(aB*(v1.x-v0.x)+aN*(v1.y-v0.y)),ds=aT*.08+w*(aB*(s1.x-s0.x)+aN*(s1.y-s0.y));n=normalize(cross(ds,dv));}
else{float T=uT*TAU/8.,k=aS.w,v2=sign(k-20.)*(.78+.20*fract(k*.37))+.10*sin(q*(.5+.2*fract(k*.71))-T+k)+.04*sin(q*1.7-T*2.+k*2.);vec2 o=cloth(q,clamp(v2,-1.,1.),am);o.x+=v2-clamp(v2,-1.,1.);o.y+=.05*sin(q*.8-T+k*1.7);p=C+w*(aB*o.x+aN*o.y);
vec3 e=normalize(cameraPosition-p),sd=normalize(cross(aT,e));float px=2.*distance(cameraPosition,p)/(projectionMatrix[1][1]*uRes.y),wd=.0016+.0022*fract(k*.53),wm=max(wd,px*.75);vK=wd/wm;p+=sd*v*wm;n=e;}
vP=p;vN=n;vT=aT;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const FS = HEAD + `uniform sampler2D uF;uniform float uVeil,uEdge,uFib,uGlow,uSoft,uL,uAmt;varying vec4 vS;varying vec3 vN,vP,vT;varying float vF,vK;
void main(){float q=vS.x,v=vS.y,w=vS.z,s=q/uL,t=uT/8.;vec3 E=cameraPosition-vP;float D=length(E);E/=D;vec3 N=normalize(vN);float nv=dot(N,E),av=abs(nv);
float end=smoothstep(.06,.40,s)*smoothstep(1.,.955,s),air=smoothstep(.35,1.1,D);
vec3 ICE=vec3(.52,.80,1.),BLU=vec3(.27,.55,1.),LIL=vec3(.76,.67,.99),VIO=vec3(.42,.36,.82),TEA=vec3(.36,.82,.86),PRL=vec3(.95,.965,1.);
if(vF>.5){float k=fract(vF*.619),g=texture2D(uF,vec2(q*.17-t+k,k)).b,a=uFib*vK*(1.-v*v)*smoothstep(.46,.70,g)*end*air*smoothstep(.2,.4,s)*.5;vec3 c=mix(ICE,mix(LIL,PRL,.5),k);a*=uAmt;gl_FragColor=vec4(c*a,a*(1.-.35*uGlow));if(a<.003)discard;return;}
// 布面座標：沿弧長慢慢流，兩層速度不同，再被大尺度扭過
float ww=max(w,1.7),nr=smoothstep(.66,.84,s);float wy=.035*sin(q*.7-TAU*t+uP)+.02*sin(q*1.9+v*3.-TAU*2.*t),vy=v*.5+wy;
vec4 A=texture2D(uF,vec2(q*.105-t,vy*.62*ww+.13+uP*.1),uSoft),B=texture2D(uF,vec2(q*.061-t+.4,vy*.29*ww+.61+uP*.1),uSoft);
float big=texture2D(uF,vec2(q*.048-t,v*.13+.27+uP*.17),uSoft).b,mid=mix(A.g,B.g,.45);
// 透光：正看薄、斜看厚。布疊在一起的地方自然變濃
float th=min(1./(av+.17),4.6),body=smoothstep(.30,.72,mid*.55+big*.55);
// 長條暗隙：沿著布的方向裂開，看得到後面
float slit=smoothstep(.42,.55,texture2D(uF,vec2(q*.040-t+.7,v*.21+.5+uP*.23)).b+.10*(mid-.5)+.10*smoothstep(.72,1.,abs(v)));
float hem=.93-.10*A.g-.05*sin(q*1.3+uP),fw=fwidth(v)+1e-4,ins=1.-smoothstep(hem-.10-fw,hem+fw,abs(v));
float dens=(.11+.60*body*body)*(.62+.76*A.g)*mix(.07,1.,slit),veil=1.-exp(-dens*th);veil*=ins;
// 纖維：近看拆得開；線細到一格以下就慢慢併成一片，不閃
float px=fwidth(vy)*.62*ww*512.,near=1.-smoothstep(.8,3.2,px),f=mix(.36,A.r,near),fb=mix(.25,B.r,1.-smoothstep(1.6,6.,px)),cl=.22+.78*smoothstep(.30,.66,mid);
float fib=(f*f*1.15*cl+fb*fb*.55)*mix(.25,1.,slit)*ins*(.35+.30*min(th,2.4)),spk=(A.a*near+B.a*.8)*smoothstep(.46,.72,big)*ins*mix(.2,1.,slit);
// 薄邊：布緣一條、布轉到側面時一條
float hw=max(.008/max(w,.3),fw*.9),brk=smoothstep(.44,.66,texture2D(uF,vec2(q*.083-t+.2,sign(v)*.21+.4+uP*.3)).b),line=exp(-pow((abs(v)-hem+.05)/hw,2.))*min(1.,.008/max(w,.3)/hw)*(.10+.90*brk),turn=smoothstep(.36,.12,av);
float edge=line*mix(.35,1.,slit)+turn*.34*ins*slit*(.4+.6*A.g);
// 顏色：正面冰藍、背面偏深；褶進去淡紫；青綠只在過渡
float fold=smoothstep(.72,.22,av),up=smoothstep(-.14,.14,nv);
vec3 c=mix(mix(BLU,VIO,.35+.4*big),mix(BLU,ICE,.12+.85*body*body),up);c=mix(c,mix(VIO,LIL,.35+.65*body),fold*.80);c=mix(c,TEA,.12*smoothstep(.25,.5,big)*smoothstep(.75,.5,big)*(1.-fold)*up);
vec3 Nl=N*sign(nv);float lam=.5+.5*dot(Nl,normalize(vec3(-.35,.85,.4)));c*=mix(.60,1.20,lam)*mix(vec3(1.),vec3(.58,.68,.86),nr);
float kv=uVeil*veil,kf=uFib*(fib*.80+spk*.60),ke=uEdge*edge;
float a=1.-(1.-kv)*(1.-min(kf,.85))*(1.-min(ke,.9));vec3 cf=mix(mix(BLU*1.08,ICE,smoothstep(.10,.55,kf)),LIL,fold*.8);cf=mix(cf,PRL,.10+.45*spk);vec3 o=c*kv;o=mix(o,cf,min(kf,.85));o=mix(o,mix(LIL,PRL,brk*.8+.2*spk),min(ke,.9));
// 局部加亮：只有亮絲和薄邊少遮一點背景，其餘照一般透明
float add=uGlow*clamp(kf*.35+ke*.5,0.,.6);
float m=end*air*uAmt*mix(.72,1.,smoothstep(0.,.05,av));a*=m;o*=m;if(a<.003)discard;gl_FragColor=vec4(o,a*(1.-add));}`;
  let tex = null;
  // ---------- 一條帶子：曲線、寬度、扭轉 ----------
  class Ribbon { constructor(o) { this.o = o; const CV = new THREE.CatmullRomCurve3(o.pts.map(p => V(...p)), false, 'centripetal'), K = 600, P = CV.getSpacedPoints(K), L = this.L = CV.getLength(), fr = []; let n = V(0, 1, 0); // 平行搬運：曲線變直也不翻面
      for (let i = 0; i <= K; i++) { const t = P[min(K, i + 1)].clone().sub(P[max(0, i - 1)]).normalize(); n = n.clone().addScaledVector(t, -n.dot(t)).normalize(); fr.push([t, n]); }
      const tb = (R, x) => { let i = 0; while (i < R.length - 2 && R[i + 1][0] < x) i++; const u = ss(R[i][0], R[i + 1][0], x); return R[i][1] * (1 - u) + R[i + 1][1] * u; };
      const S = [], NS = o.ns, NV = o.nv, at = s => { const x = s * K, i = min(K - 1, floor(x)), u = x - i, t = fr[i][0].clone().lerp(fr[i + 1][0], u).normalize(), n0 = fr[i][1].clone().lerp(fr[i + 1][1], u).normalize(), n1 = n0.applyAxisAngle(t, tb(o.tw, s) * PI / 180); return { c: P[i].clone().lerp(P[i + 1], u), t, n: n1, b: V().crossVectors(n1, t).normalize(), w: tb(o.wd, s) * .5, f: tb(o.fd, s) }; };
      const A = { position: [], aT: [], aN: [], aB: [], aS: [], aF: [] }, push = (f, s, v, k) => { f.c.toArray(A.position, A.position.length); f.t.toArray(A.aT, A.aT.length); f.n.toArray(A.aN, A.aN.length); f.b.toArray(A.aB, A.aB.length); A.aS.push(s * L, v, f.w, k); A.aF.push(f.f); };
      this.cells = []; const CS = o.cs || 5, CVN = o.cv || 4, F = []; const kn = o.dense, SS = i => { const x = i / NS; return !kn ? x : x < kn[0] ? x / kn[0] * kn[1] : kn[1] + (x - kn[0]) / (1 - kn[0]) * (1 - kn[1]); }; for (let i = 0; i <= NS; i++) F.push(at(SS(i))); for (let i = 0; i <= NS; i++) for (let j = 0; j <= NV; j++) push(F[i], SS(i), j / NV * 2 - 1, 0);
      for (let i = 0; i < NS; i += CS) for (let j = 0; j < NV; j += CVN) { const I = []; for (let a = i; a < min(NS, i + CS); a++) for (let b = j; b < min(NV, j + CVN); b++) { const p = a * (NV + 1) + b, q = p + NV + 1; I.push(p, q, p + 1, p + 1, q, q + 1); } const m = at(SS(min(NS, i + CS / 2))); this.cells.push({ I, f: m, q: SS(min(NS, i + CS / 2)) * L, v: min(1, (j + CVN / 2) / NV * 2 - 1), k: 0 }); }
      let base = (NS + 1) * (NV + 1); const r = rng(SEED + 5); for (let k = 0; k < o.th; k++) { const id = k % 2 ? 1 + k : 21 + k, s0 = r() * .45 + .08, s1 = min(.96, s0 + .2 + r() * .3), M = 240; for (let i = 0; i <= M; i++) { const s = s0 + (s1 - s0) * i / M, f = at(s); push(f, s, -1, id); push(f, s, 1, id); } for (let i = 0; i < M; i += 5) { const I = []; for (let a = i; a < i + 5; a++) { const p = base + a * 2; I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); } const s = s0 + (s1 - s0) * (i + 2.5) / M; this.cells.push({ I, f: at(s), q: s * L, v: id > 20 ? .9 : -.9, k: id }); } base += (M + 1) * 2; }
      const g = this.g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(A[k]), k === 'aS' ? 4 : k === 'aF' ? 1 : 3)); let n0 = 0; this.cells.forEach(c => n0 += c.I.length); g.setIndex(new THREE.BufferAttribute(new Uint16Array(n0), 1)); g.index.setUsage(THREE.DynamicDrawUsage); if (base > 65535) throw Error('頂點太多');
      this.U = { uT: { value: 0 }, uP: { value: o.ph }, uF: { value: tex }, uRes: { value: new THREE.Vector2(1, 1) }, uVeil: { value: 1 }, uEdge: { value: 1 }, uFib: { value: 1 }, uGlow: { value: 1 }, uSoft: { value: o.soft || 0 }, uL: { value: L }, uAmt: { value: o.amt ?? 1 } };
      this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, extensions: { derivatives: true } })); this.m.frustumCulled = false; this.m.renderOrder = o.order; this.m.matrixAutoUpdate = false; }
    // 由遠到近重排小塊，交疊的地方才不會突然變亮
    pack() { const C = this.cells, n = C.length, F32 = () => new Float32Array(n), Z = this.Z = { n, cx: F32(), cy: F32(), cz: F32(), bx: F32(), by: F32(), bz: F32(), nx: F32(), ny: F32(), nz: F32(), am: F32(), v: F32(), q: F32(), d: F32(), k: new Uint16Array(n), off: new Uint32Array(n), len: new Uint8Array(n), s1: F32(), c1: F32(), s2: F32(), c2: F32(), s3: F32(), c3: F32() }; let o = 0; const I = []; C.forEach((c, i) => { const f = c.f, w = f.w; Z.cx[i] = f.c.x; Z.cy[i] = f.c.y; Z.cz[i] = f.c.z; Z.bx[i] = f.b.x * w; Z.by[i] = f.b.y * w; Z.bz[i] = f.b.z * w; Z.nx[i] = f.n.x * w; Z.ny[i] = f.n.y * w; Z.nz[i] = f.n.z * w; Z.am[i] = f.f; Z.v[i] = c.v; Z.q[i] = c.q; Z.off[i] = o; Z.len[i] = c.I.length; o += c.I.length; for (const x of c.I) I.push(x); Z.s1[i] = sin(3.5 * c.v); Z.c1[i] = cos(3.5 * c.v); Z.s2[i] = sin(8.3 * c.v); Z.c2[i] = cos(8.3 * c.v); Z.s3[i] = sin(15 * c.v); Z.c3[i] = cos(15 * c.v); }); this.src = new Uint16Array(I); this.cnt = new Uint32Array(8193); this.cells = null; this.count = n; }
    // 同一段弧長的三角函數只算一次；鏡頭和時間沒變就不重排
    sort(cam, t) { if (!this.Z) this.pack(); const Z = this.Z, n = Z.n, P = this.o.ph, T = t * TAU / 8, e = cam.matrixWorld.elements, X = e[12], Y = e[13], W = e[14], key = t + ',' + X + ',' + Y + ',' + W; if (key === this.key) return; this.key = key; let q0 = -1, sb = 0, cb = 0, sg = 0, cg = 0, sh = 0, ch = 0, g3 = 0, lo = 1e9, hi = -1e9; const D = Z.d;
      for (let i = 0; i < n; i++) { const q = Z.q[i], v = Z.v[i], am = Z.am[i]; if (q !== q0) { q0 = q; const a = .55 * sin(q * .43 + P) + .9 * sin(q * .21 + 1.3 + P), b = a + .7 * sin(q * .62 - T + P), g = -1.7 * a + .8 * sin(q * .37 - T + 2), h = q * 1.3 - T * 2; sb = sin(b); cb = cos(b); sg = sin(g); cg = cos(g); sh = sin(h); ch = cos(h); g3 = sin(q * .33 + P); }
        const s1 = Z.s1[i] * cb + Z.c1[i] * sb, k1 = Z.c1[i] * cb - Z.s1[i] * sb, s2 = Z.s2[i] * cg + Z.c2[i] * sg, k2 = Z.c2[i] * cg - Z.s2[i] * sg; let z = (v * .6 + g3 + 1.1) * .5; z = z < 0 ? 0 : z > 1 ? 1 : z; const x = v + am * (.34 * s1 * k1 + .09 * s2 * k2) * (1 - .5 * v * v), y = am * (.35 + .65 * z * z * (3 - 2 * z)) * (.46 * s1 + .17 * s2 + .08 * (Z.s3[i] * ch + Z.c3[i] * sh)), ex = Z.cx[i] - X, ey = Z.cy[i] - Y, ez = Z.cz[i] - W, r = Math.sqrt(ex * ex + ey * ey + ez * ez) + 1e-6, d = r + ((Z.bx[i] * x + Z.nx[i] * y) * ex + (Z.by[i] * x + Z.ny[i] * y) * ey + (Z.bz[i] * x + Z.nz[i] * y) * ez) / r; const l = d > .1 ? 1 / d : 10; D[i] = l; if (l < lo) lo = l; if (l > hi) hi = l; }
      const N = 8192, c = this.cnt, m = (N - 1) / max(1e-6, hi - lo), I = this.g.index.array, S = this.src; c.fill(0); for (let i = 0; i < n; i++) c[(Z.k[i] = (D[i] - lo) * m | 0) + 1] += Z.len[i]; for (let i = 0; i < N; i++) c[i + 1] += c[i]; for (let i = 0; i < n; i++) { const L = Z.len[i], o = Z.off[i], b = Z.k[i]; let p = c[b]; c[b] += L; for (let j = 0; j < L; j++) I[p++] = S[o + j]; } this.g.index.needsUpdate = true; } }
  const DEF = {
    主帶: { ph: .7, order: 10, cs: 10, cv: 1, ns: 300, nv: 44, dense: [.20, .62], th: 14, pts: [[-40, 25, -38], [-25, 17.5, -31], [-12.5, 11.8, -21], [-3.6, 7.6, -12.6], [-.55, 5.75, -9.4], [.45, 4.1, -7.2], [.05, 2.55, -5.3], [-1.05, 1.6, -3.8], [-1.75, 1.0, -2.3], [-1.78, .58, -.9], [-1.35, .42, .15], [-.90, .50, .68], [-.66, .78, .84]],
      wd: [[0, 4.4], [.45, 3.3], [.68, 2.3], [.84, 1.45], [.93, .75], [1, .04]], tw: [[0, 70], [.45, 62], [.66, 112], [.74, 226], [.86, 262], [1, 340]], fd: [[0, .25], [.40, .42], [.62, .80], [.74, 1], [.8, 1.15], [.93, 1.0], [1, .2]] },
    後景: { ph: 3.1, order: 8, ns: 120, nv: 24, th: 0, soft: 1.2, amt: .45, pts: [[8, 14.5, -44], [2, 13.2, -35], [-5, 11.2, -30], [-12, 11.4, -29], [-19, 13.6, -33]], wd: [[0, 3.5], [.5, 4.4], [1, 3]], tw: [[0, 70], [.5, 110], [1, 60]], fd: [[0, .8], [1, .8]] },
    前景: { ph: 5.2, order: 12, ns: 90, nv: 20, th: 0, soft: 2.6, amt: .42, pts: [[1.9, -.25, 2.3], [1.25, .16, 2.15], [.95, .55, 1.75], [1.25, .95, 1.35], [1.75, 1.15, .9]], wd: [[0, .5], [.5, .34], [1, .05]], tw: [[0, 20], [.5, 80], [1, 160]], fd: [[0, .6], [1, .3]] }
  };
  const BG = { 灰底: null, 暗底: ['#0a0d1c', '#161b31', '#121629'], 亮底: ['#e9eef6', '#dfe5ee', '#d3dae5'] };
  const setup = A => { tex = fibers(); const O = A.S08 = { on: true, 薄紗: true, 亮邊: true, 細絲: true, 局部加亮: true, 後景: true, 前景: true, bg: '暗底', view: '', EVENTS, DEF, R: {}, ms: 0, n: 0 }; let force = null; const d0 = A.draw; A.draw = (s, ...r) => { force = s; try { d0(s, ...r); } finally { force = null; } };
    for (const k in DEF) { const r = O.R[k] = new Ribbon(DEF[k]); A.S.add(r.m); } const S = A.S, bg0 = S.background.clone(), fg0 = S.fog.color.clone(), fm = A.fl.material, fc0 = fm.color.clone(), mp = fm.map, hv = V(), rs = new THREE.Vector4();
    // 極光自己的檢查鏡頭（只在選了才用）
    const VW = O.VW = { 近景: [[-.55, 1.75, -.9], [-1.4, 1.15, -3.2], 42], 近景褶面: [[-1.9, 3.0, -4.0], [.3, 3.7, -7.4], 42], 斜側: [[-7.6, 2.0, .6], [0, 2.7, -5], 40], 俯看: [[3.5, 6.2, 5.5], [-.2, 2.2, -3], 40], 遠景: [[3.2, 1.3, 13], [0, 3.2, -4], 38] };
    S.onBeforeRender = (R, sc, cam) => { const v = VW[O.view]; if (v) { cam.position.set(...v[0]); cam.up.set(0, 1, 0); cam.fov = v[2] * max(1, min(1.6, .8 / cam.aspect)); cam.updateProjectionMatrix(); cam.lookAt(...v[1]); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); } const T0 = performance.now(), t = force ?? A.t; R.getCurrentViewport(rs); for (const k in O.R) { const r = O.R[k], U = r.U; if (!r.m.visible) continue; U.uT.value = ((t % LOOP) + LOOP) % LOOP; U.uRes.value.set(rs.z, rs.w); U.uVeil.value = +O.薄紗; U.uEdge.value = +O.亮邊; U.uFib.value = +O.細絲; U.uGlow.value = +O.局部加亮; r.sort(cam, U.uT.value); } O.ms += performance.now() - T0; O.n++; };
    O.apply = () => { for (const k in O.R) O.R[k].m.visible = O.on && (k === '主帶' || O[k]); const b = BG[O.bg]; S.background.copy(b ? new THREE.Color(b[0]) : bg0); S.fog.color.copy(b ? new THREE.Color(b[1]).convertSRGBToLinear() : fg0); fm.color.copy(b ? new THREE.Color(b[2]).convertSRGBToLinear().multiplyScalar(O.bg === '暗底' ? 1.6 : 2.6) : fc0); }; O.bare = x => { O.on = !x; O.bg = x ? '灰底' : '暗底'; O.apply(); }; O.apply();
    const pan = document.getElementById('pan'); if (!pan || document.getElementById('clip').options.length === 0) return; const box = document.createElement('div'); box.innerHTML = '<h2>S08 極光材質</h2>'; const ck = (n, k) => { const l = document.createElement('label'); l.className = 'ck'; l.innerHTML = '<input type="checkbox"' + (O[k] ? ' checked' : '') + '>' + n; l.firstChild.onchange = e => { O[k] = e.target.checked; O.apply(); }; box.append(l); }; ck('極光（全部）', 'on'); for (const k of ['薄紗', '亮邊', '細絲', '局部加亮', '後景', '前景']) ck(k === '後景' || k === '前景' ? k + '試片' : k, k);
    const sel = (n, L, f) => { const s = document.createElement('select'); s.setAttribute('aria-label', n); s.style.margin = '6px 0'; L.forEach(([a, b]) => s.add(new Option(a, b))); s.onchange = () => f(s.value); box.append(s); return s; }; sel('背景', [['暗底', '暗底'], ['灰底（裸模原本）', '灰底'], ['亮底', '亮底']], x => { O.bg = x; O.apply(); }); sel('極光鏡頭', [['鏡頭：照下方選的視角', ''], ...Object.keys(VW).map(k => ['鏡頭：極光' + k, k])], x => O.view = x); pan.prepend(box); };
  const wait = () => window.V4P ? setTimeout(() => { try { setup(window.V4P); } catch (e) { ER.push(e.stack); document.getElementById('er').textContent = ER.join('\n'); } }, 0) : setTimeout(wait, 30); wait();
})();
