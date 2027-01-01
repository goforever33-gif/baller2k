'use strict';
// 大招大演出（極光）：AURA 芙蕾雅的誓約（aurora）
// 閉眼把手按在心口 → 睜眼、展開一隻手 → 蹲低收身 → 羽翼甩開、用力下拍，人被帶離地面 → 第二拍再升高 → 滑翔落下，手放回心口、微笑，羽翼化成光塵
// 羽毛是 Blender 做的一根飛羽（freya-art.js 的 feather1），整對翅膀在 shader 裡展開。舞台用一個 Group 放在球員腳下：本地 x 是畫面右邊、z 朝鏡頭
{
  const { sin, cos, min, max, PI, exp, pow, atan2, random } = Math, TAU = PI * 2, { u1, SND, say, SR, cl, sm, sg, mix, rnd } = G.Titan.kit;
  const indoor = () => !!(G.VENUES.find(v => v.th === G.TH) || {}).indoor, OPEN = 1.12, END = 3.85, BEATS = [1.56, 2.24]; // 展翼、結束、兩次下拍最用力的時刻

  // ---------- 人物表演：t 是特寫開始後幾秒 ----------
  const CV = G.WingRig.curve, one = K => { const c = CV(K.map(([t, v]) => [t, [v]])); return t => c(t)[0]; };
  // 每個通道各自的關鍵時刻：骨盆先動、胸口跟上、頭最後；手臂比翅膀慢一點，像被翅膀的力量帶著
  const CH = {
    nx: [[.45, 17], [.95, -4], [1.20, 20], [1.42, -13], [1.64, 8], [1.94, -7], [2.18, -10], [2.38, 4], [2.75, -4], [3.12, 6], [3.34, 2], [3.62, -3]],
    nz: [[.45, 5], [.95, -4], [1.2, 0], [2.4, 0], [3.1, -8]],
    cx: [[.45, 6], [.95, 1], [1.16, 21], [1.38, -17], [1.62, 7], [1.90, -9], [2.12, -14], [2.34, 3], [2.72, -7], [3.10, 7], [3.42, 0]],
    sx: [[.45, 3], [.95, 2], [1.13, 14], [1.34, -9], [1.58, 7], [1.86, -4], [2.08, -8], [2.30, 3], [2.68, -4], [3.06, 6], [3.38, 1]],
    hx: [[.95, 0], [1.10, 9], [1.32, -5], [1.54, 9], [1.84, 1], [2.04, -4], [2.26, 6], [2.64, 0], [3.03, 7], [3.35, 0]],
    cz: [[.45, 2], [.95, -3], [1.3, 0], [2.3, 0], [2.7, 3], [3.2, 2]], hz: [[.45, -3], [.95, 3], [1.3, 0], [1.75, -3], [2.4, -3], [3.05, -4]], cr: [[.45, 0], [.95, 9], [1.3, 0], [1.75, 5], [2.5, 3], [3.15, -6]],
    hy: [[.45, -.035], [.95, -.025], [1.15, -.125], [1.34, .004], [1.5, -.01], [2.9, -.01], [3.04, -.085], [3.34, -.02]],
    // 離地後左膝前收、右腳往後拖，腳背拉長；落地前伸腳去找地面
    lt: [[.95, 10], [1.15, 33], [1.34, 3], [1.60, 30], [1.92, 58], [2.30, 46], [2.62, 52], [2.88, 10], [3.05, 25], [3.36, 6]], lk: [[.95, 14], [1.15, 58], [1.34, 5], [1.60, 48], [1.92, 104], [2.30, 86], [2.62, 92], [2.88, 16], [3.05, 44], [3.36, 9]],
    rt: [[.95, 1], [1.15, 28], [1.34, -3], [1.60, -14], [1.92, -10], [2.30, -18], [2.62, -10], [2.88, 5], [3.05, 21], [3.36, 2]], rk: [[.95, 9], [1.15, 56], [1.34, 5], [1.60, 9], [1.92, 24], [2.30, 14], [2.62, 22], [2.88, 10], [3.05, 42], [3.36, 14]],
    la: [[1.0, 0], [1.30, 0], [1.46, 34], [1.8, 46], [2.75, 42], [2.96, 12], [3.08, 0]], ra: [[1.0, 0], [1.30, 0], [1.46, 38], [1.8, 40], [2.75, 38], [2.93, 16], [3.05, 0]]
  }, CF = {}; for (const k in CH) CF[k] = one(CH[k]);
  // 兩隻手（相對胸口的位置、手肘朝哪邊）：按心 → 展手 → 收回胸前 → 往上甩開 → 被下拍帶著壓低 → 再揚起 → 落地收回心口
  const HL = CV([[.52, [-.015, 1.335, .135, .9, -.75, .1]], [.95, [.66, 1.30, .26, .3, -1, -.2]], [1.16, [.10, 1.22, .20, .9, -.8, -.1]], [1.44, [.62, 1.90, .02, .5, -.9, -.4]], [1.76, [.84, 1.37, .15, .2, -.9, -.5]], [1.99, [.36, 1.50, .20, .7, -1, -.5]], [2.20, [.70, 1.78, .02, .3, -1, -.4]], [2.46, [.84, 1.36, .16, .2, -1, -.4]], [2.68, [.40, 1.50, .22, .6, -1, -.4]], [2.95, [.74, 1.22, .20, .3, -1, -.3]], [3.20, [.47, 1.13, .20, .8, -.7, -.4]]]);
  const HR = CV([[.52, [.035, 1.385, .165, -.9, -.75, .1]], [.95, [.03, 1.37, .150, -.9, -.75, .1]], [1.18, [-.05, 1.26, .20, -.9, -.8, -.1]], [1.47, [-.66, 1.86, .02, -.5, -.9, -.4]], [1.79, [-.83, 1.34, .17, -.2, -.9, -.5]], [2.02, [-.38, 1.46, .20, -.7, -1, -.5]], [2.24, [-.72, 1.74, .02, -.3, -1, -.4]], [2.50, [-.82, 1.34, .17, -.2, -1, -.4]], [2.70, [-.36, 1.46, .24, -.6, -1, -.4]], [2.92, [-.46, 1.32, .26, -.6, -1, -.2]], [3.20, [.03, 1.35, .142, -.9, -.75, .1]]]);
  const LIFT = one([[1.43, 0], [1.74, .52], [1.95, .47], [2.14, .42], [2.40, .72], [2.55, .63], [2.80, .31], [3.05, 0]]);
  const near = (t, w) => BEATS.reduce((a, b) => a + exp(-pow((t - b) * w, 2)), 0);
  G.oathPose = {
    lid: t => 1 - sg(t, .50, .68) + .9 * exp(-pow((t - 1.17) * 16, 2)), // 收身時眨一下，甩開時睜大
    lift: LIFT, plant: t => t > .3 && t < 1.37 || t > 3.04 && t < 3.5, gust: t => 1.3 * near(t - .06, 7) + 2.6 * exp(-pow((t - 1.33) * 9, 2)),
    // 頭髮：下拍往上衝時被壓下去，上抬和落下時飄起來
    hair: t => { const v = (LIFT(t - .05) - LIFT(t - .09)) / .04, e = sg(t, 1.0, 1.3) * (1 - sg(t, 3.3, 3.65)); return [.05 * sin(t * 5.1) * e, (cl(-v * .16, -.10, .26) + .05 + .02 * sin(t * 7)) * e, (-.10 * near(t - .08, 6) - .03) * e, .10 * sin(t * 3.7 + 1) * e]; },
    // 球浮在身前，展翼時升到頭頂當成一顆星：[畫面右, 高, 朝鏡頭, 多聽話]
    ball: t => { const up = sg(t, 1.05, 1.55), dn = sg(t, 2.6, 3.2); return [mix(mix(.52, 0, up), .42, dn) + .62 * sin(PI * dn), mix(mix(1.02 + .03 * sin(t * 4), 2.66, up), 1.02, dn) + LIFT(t - .07), mix(mix(.30, .05, up), .3, dn) + .40 * sin(PI * dn), sg(t, 0, .25)]; },
    clip: ct => ({ id: 'oath', T: 99, f: (u, T, g, h) => {
      const br = sin(ct * 2.6), air = sg(ct, 1.4, 1.7) * (1 - sg(ct, 2.8, 3.0)); for (const k in CF) g(k, CF[k](ct + .035)); // 身體會慢一點點跟上，先補回來
      g('cx', CF.cx(ct + .035) + br * .8 - 2.6 * sin(PI * cl((ct - 3.28) / .5))); g('lk', CF.lk(ct + .035) + 3 * sin(ct * 4.3) * air); g('rk', CF.rk(ct + .035) + 3 * sin(ct * 3.9 + 1) * air); g('ltz', 5 + 9 * air); g('rtz', 6 - 3 * air);
      const l = HL(ct + .04), r = HR(ct + .04); h('L', l[0], l[1], l[2], l.slice(3)); h('R', r[0], r[1], r[2], r.slice(3));
    } })
  };

  // ---------- 聲音：北歐撥弦（kantele）、女聲和音、展翼的風 ----------
  const pluck = (d, n, z, f, g, r) => { for (let i = 0, j = z * SR | 0; j < n; i++, j++) { const t = i / SR; if (t > 5 / r) break; const e = exp(-t * r) * min(1, t * 900); d[j] += (sin(TAU * f * t) + .5 * sin(TAU * f * 2.003 * t) * exp(-t * r) + .28 * sin(TAU * f * 3.01 * t) * exp(-t * r * 2) + .14 * sin(TAU * f * 5.03 * t) * exp(-t * r * 4)) * e * g; } };
  SND.auroA = [4.2, (d, n) => {
    [[.05, 293.7], [.05, 146.8], [.24, 440], [.40, 587.3], [.62, 659.3], [.62, 220], [.80, 880], [.94, 987.8], [1.06, 1174.7]].forEach(([z, f]) => pluck(d, n, z, f, .17, 1.9)); // D–A–E：空曠的民謠和聲
    for (const [z, f] of [[1.24, 146.8], [1.24, 220], [1.24, 440], [1.26, 587.3], [1.28, 739.99], [1.32, 880], [1.52, 1174.7], [1.72, 1480], [1.94, 1760]]) pluck(d, n, z, f, .15, 1.3);
    for (const [f, g] of [[293.7, .075], [440, .075], [587.3, .06], [740, .05], [880, .035]]) for (let i = 0; i < n; i++) { const t = i / SR, e = pow(cl(t / 1.3), 2) * (t < 1.3 ? .55 : 1) * exp(-max(0, t - 2.6) * 2.1), v = f * (1 + .0035 * sin(TAU * 5.1 * t + f)); d[i] += (sin(TAU * v * t) + .5 * sin(TAU * v * 2 * t + 1) + .22 * sin(TAU * v * 3 * t)) * e * g; }
    let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / SR, e = 1.05 * exp(-pow((t - 1.30) * 9, 2)) + .95 * exp(-pow((t - 1.57) * 8, 2)) + .28 * exp(-pow((t - 1.92) * 9, 2)) + .75 * exp(-pow((t - 2.25) * 8, 2)) + .14 * exp(-pow((t - 3.3) * 3, 2)), x = random() * 2 - 1; a += (x - a) * (.03 + .16 * e); b += (a - b) * .02; d[i] += (a - b) * e * 1.5; }
    const q = .19 * SR | 0; for (let i = q; i < n; i++) d[i] += d[i - q] * .34;
  }];

  const { drape, water, dust, flare, add } = G.auFx; // 零件在 aura.js，進場動畫也用

  // ---------- 羽毛 ----------
  const quill = () => { const d = G.goods.model && G.goods.model('feather1'); if (d) return d; const P = [], N = [], I = []; for (let i = 0; i < 9; i++) for (const e of [-1, 0, 1]) { const v = i / 8, w = .085 * pow(min(1, v * 4 + .1), .6) * (1 - pow(max(0, (v - .6) / .4), 2.2)); P.push(e * w, v, -Math.abs(e) * .01); N.push(e * .3, 0, 1); if (i < 8 && e < 1) { const a = P.length / 3 - 1; I.push(a, a + 1, a + 4, a, a + 4, a + 3); } } return { n: P.length / 3, P, N, I }; };
  // 把同一根羽毛複製成一批；L 是每根的兩組參數
  const flock = L => { const q = quill(), n = q.n, P = new Float32Array(n * 3 * L.length), N = new Float32Array(n * 3 * L.length), A = new Float32Array(n * 4 * L.length), B = new Float32Array(n * 4 * L.length), I = []; L.forEach(([a, b], k) => { P.set(q.P, k * n * 3); N.set(q.N, k * n * 3); for (let i = 0; i < n; i++) { A.set(a, (k * n + i) * 4); B.set(b, (k * n + i) * 4); } for (const i of q.I) I.push(i + k * n); }); const g = new THREE.BufferGeometry(); for (const [m, a, s] of [['position', P, 3], ['normal', N, 3], ['a', A, 4], ['b', B, 4]]) g.setAttribute(m, new THREE.BufferAttribute(a, s)); g.setIndex(I); return g; };
  const PAINT = `varying vec3 vN,vV;varying vec4 vq;varying float vs;uniform float ds,glo;
void main(){float v=vq.x,x=vq.y,tn=vq.z;float ns=aN(vec2(x*9.+vq.w*7.,v*7.+vq.w*31.));float dq=ds*2.5-1.25+min(vs,2.4)*.52-.12;if(ds>.001&&ns<dq)discard;
vec3 pe=vec3(1.,.97,.95),mi=vec3(.56,1.02,.90),bl=vec3(.34,.68,1.08),vi=vec3(.55,.36,1.08);float c=clamp(tn,0.,1.);vec3 o=mix(pe,mi,smoothstep(.30,.52,c));o=mix(o,bl,smoothstep(.52,.76,c));o=mix(o,vi,smoothstep(.76,.98,c));
o*=mix(vec3(.90,.84,.88),vec3(1.),smoothstep(.25,1.35,vs));float bw=(v-abs(x)*.22)*150.,barb=1.-.13*(.5+.5*sin(bw))*smoothstep(1.6,.4,fwidth(bw));vec3 n=normalize(vN),V=normalize(vV);if(dot(n,V)<0.)n=-n;float d=.74+.46*clamp(dot(n,normalize(vec3(-.35,.75,.6))),0.,1.),f=pow(1.-clamp(dot(n,V),0.,1.),2.5);
o*=barb*d*mix(.50,1.,smoothstep(.02,.42,v))*mix(.66,1.06,smoothstep(-.95,.15,x));o+=auC(fract(c*.6+t*.12+vq.w*.2))*(.16*f+.13*pow(max(0.,sin(v*5.-t*2.6+vq.w*5.)),8.));
o=mix(o,vec3(1.25,.92,.55),smoothstep(.055,.02,abs(x))*(1.-v*.75));o*=1.+glo;o+=vec3(.55,1.15,1.)*smoothstep(.10,.0,ns-dq)*step(.001,ds)*1.5;gl_FragColor=vec4(o*k,1.);#OUT}`;
  const solid = { transparent: false, depthWrite: true, blending: THREE.NormalBlending };
  const WA = new THREE.Vector3(), WB = new THREE.Vector3();
  // 一對翅膀：骨架在 wingrig.js，這裡只上色
  const wings = lo => { const R = G.WingRig(), m = new THREE.Mesh(flock(G.WingRig.lay(lo)), add(Object.assign({ ds: u1(0), glo: u1(0) }, { wP: R.wP, wX: R.wX, wC: R.wC, wX2: R.wX2, wC2: R.wC2, wF: R.wF, wS: R.wS }), G.WingRig.VS, PAINT, Object.assign({ extensions: { derivatives: true } }, solid))); m.userData.rig = R; m.frustumCulled = false; return m; };
  // 慢慢飄下來的羽毛
  const fall = N => { const L = []; for (let i = 0; i < N; i++) { const a = random() * TAU, r = rnd(.7, 3.4); L.push([[cos(a) * r, random(), sin(a) * r - .4, rnd(.13, .30)], [random(), rnd(1.1, 1.6), rnd(.6, 1.4), random()]]); } const m = new THREE.Mesh(flock(L), add({ g: u1(0), ds: u1(0), glo: u1(0) }, `attribute vec4 a,b;uniform float t,g;varying vec3 vN,vV;varying vec4 vq;varying float vs;void main(){vs=9.;float T=t*b.z,h=mod(a.y*4.2-t*.42*b.z,4.2),q=T*1.5+b.x*6.28,e=sin(q)*.9,yw=b.x*6.28+T*.7;vec3 p=vec3(position.x*b.y,position.y-.5,position.z)*a.w*step(b.w,g);float c=cos(e+1.35),s=sin(e+1.35);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);vec3 n=vec3(normal.x,normal.y*c-normal.z*s,normal.y*s+normal.z*c);c=cos(yw);s=sin(yw);p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);p+=vec3(a.x+.30*sin(q),h,a.z);vN=normalize(normalMatrix*n);vec4 m=modelViewMatrix*vec4(p,1.);vV=-m.xyz;vq=vec4(position.y,position.x/.085,position.y*.75+.12*b.w,b.w);gl_Position=projectionMatrix*m;}`, PAINT, Object.assign({ extensions: { derivatives: true } }, solid))); m.frustumCulled = false; return m; };

  // ---------- 誓約的盧恩環：紅是線、綠是字、藍是中間的星 ----------
  // 只用愛、喜悅、禮物、流水、火光、新生這幾個字
  const RU = [[[0, -1, 0, 1], [0, .15, .62, .62], [0, .55, .62, 1]], [[-.6, -1, .6, 1], [.6, -1, -.6, 1]], [[0, -1, 0, 1], [0, 1, .6, .6], [.6, .6, 0, .15]], [[0, -1, 0, 1], [0, 1, .55, .45]], [[.4, .9, -.3, 0], [-.3, 0, .4, -.9]], [[0, -1, 0, 1], [0, 1, .55, .55], [.55, .55, 0, .08], [0, .08, .55, -.45], [.55, -.45, 0, -1]], [[-.6, -1, .6, 1], [.6, -1, -.6, 1]], [[0, -1, 0, 1], [0, 1, .6, .6], [.6, .6, 0, .15]]];
  let TEX = null; const rtex = () => { if (TEX) return TEX; const S = 1024, c = G.cv(S, S), x = c.getContext('2d'), o = S / 2; x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    const ring = (r, w, s) => { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); x.arc(o, o, r * o, 0, TAU); x.stroke(); }, R = '#f00'; ring(.975, 4, R); ring(.885, 3, R); ring(.655, 5, R); ring(.625, 2, R);
    for (const h of [0, PI]) { x.strokeStyle = R; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 720; i++) { const a = i / 720 * TAU, r = (.930 + .030 * sin(a * 24 + h)) * o; x[i ? 'lineTo' : 'moveTo'](o + sin(a) * r, o - cos(a) * r); } x.stroke(); }
    RU.forEach((ru, i) => { x.save(); x.translate(o, o); x.rotate((i + .5) / 8 * TAU); x.translate(0, -.77 * o); x.strokeStyle = '#0f0'; x.lineWidth = 11; for (const [a, b, d, e] of ru) { x.beginPath(); x.moveTo(a * 34, -b * 38); x.lineTo(d * 34, -e * 38); x.stroke(); } x.restore(); x.save(); x.translate(o, o); x.rotate(i / 8 * TAU); x.fillStyle = R; x.beginPath(); x.moveTo(0, -.81 * o); x.lineTo(9, -.77 * o); x.lineTo(0, -.73 * o); x.lineTo(-9, -.77 * o); x.fill(); x.restore(); });
    x.strokeStyle = '#00f'; for (const [n, r, w] of [[0, .60, 4], [PI / 4, .60, 4]]) { x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 4; i++) { const a = n + i / 4 * TAU; x[i ? 'lineTo' : 'moveTo'](o + sin(a) * r * o, o - cos(a) * r * o); } x.stroke(); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? .20 : .56; x.lineWidth = 3; x.beginPath(); x.moveTo(o, o); x.lineTo(o + sin(a) * r * o, o - cos(a) * r * o); x.stroke(); } ring(.30, 4, '#00f');
    TEX = new THREE.CanvasTexture(c); TEX.anisotropy = 4; return TEX; };
  const sigil = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add({ m: { value: rtex() }, g: u1(0), s: u1(1), sp: u1(0) }, 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `varying vec2 v;uniform sampler2D m;uniform float g,s,sp;
void main(){vec2 p=(v-.5)*2.;float r=length(p);if(r>1.)discard;float a=fract(atan(p.x,p.y)/6.28318+1.),ca=cos(sp),sa=sin(sp);vec2 q=mat2(ca,-sa,sa,ca)*p;vec3 T=texture2D(m,q*.5+.5).rgb,B=texture2D(m,q*.5+.5,3.5).rgb;
float w=smoothstep(g*1.15,g*1.15-.12,a),hd=exp(-pow((a-g*1.15)*22.,2.))*step(g,.99),lit=smoothstep(0.,.10,g*1.15-(floor(a*8.)+.5)/8.);
vec3 go=vec3(1.30,.90,.48),o=go*(T.r*1.15+B.r*.55)*w+vec3(1.4,1.3,1.)*T.r*hd*2.;o+=mix(vec3(.75,1.35,1.2),auC(fract(a*2.+t*.1)),.35)*(T.g*1.7+B.g*1.5)*lit*(.85+.15*sin(t*4.+a*50.));o+=auC(r*.9)*(T.b*.9+B.b*.6)*s*smoothstep(.55,1.,g);
o+=auC(.2+.6*a)*exp(-pow((r-.77)*9.,2.))*.16*w;gl_FragColor=vec4(o*k,1.);#OUT}`)); m.frustumCulled = false; m.renderOrder = 2; return m; };

  G.oathFx = { wings, sigil }; // 技能圖示也用（tools/nricon.js）
  G.Titan.add('aurora', { snd: ['auroA'], len: END, stay: .16, tone: [[.54, .56, .68], '#dff4ff', 3.0],
    mk() {
      const lo = G.q.low, A = new THREE.Group(), B = new THREE.Group(), d1 = drape(8.5, 7.2, lo ? 48 : 110), sky = drape(44, 30, lo ? 40 : 90), wa = water(lo), du = dust(lo ? 80 : 260), fr = flare(), wi = wings(lo), fa = fall(lo ? 20 : 56), si = sigil(), ha = sigil(); si.rotation.x = -PI / 2; si.position.y = .05; A.add(d1, du, fa, si); B.add(wi, ha, fr);
      const L = [A, B, sky, wa]; return { L, A, B, d1, sky, wa, du, fr, wi, fa, si, ha, kill: () => L.forEach(m => m.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); })) };
    },
    // 先看她閉眼許願，睜眼時微微後退，展翼時拉到低角度，最後慢慢靠近
    cam(t, por, s) { const a = sg(t, .50, .95), b = sg(t, 1.0, 1.5), c = sg(t, 1.6, 3.3), z = sg(t, 2.45, 3.45), up = .55 * LIFT(t - .10), q = this.pt(mix(mix(1.55, 1.85, a), por ? 6.7 : 4.15, b) - (por ? 2.7 : 1.32) * z, s * mix(mix(.55, .22, a), (por ? .8 : 1.9) * (-1 + 1.55 * c), b)), l = this.pt(mix(0, -.4, b), 0); return { a: q, l, y: mix(mix(1.60, 1.50, a), .78, b) + z * .62 + up * .4, ly: mix(mix(1.46, 1.44, a), por ? 1.62 : 1.60, b) + up - .10 * z, fov: mix(por ? 46 : 36, por ? 64 : 52, b) - 2.5 * near(t - .05, 8) }; },
    show(t, dt, x, sh, calm) {
      const st = this.st, F = this.F, p = this.p, big = this.big1, on = this.on, c = st.cam.position, T = st.time, po = G.q.post ? 1 : .8, U = m => m.material.uniforms, w = U(x.wa), por = st.cam.aspect < 1; if (on && big) { F.x = p.x; F.z = p.z; } /* 跑動中發動：舞台和鏡頭跟著她 */ w.t.value = T;
      { const k = on && big ? sg(t, .3, 1.3) * (1 - sg(t, 3.3, 3.65)) : 0; G.ANIRIM.value.set(1.15 * k, 1.75 * k, 1.75 * k, min(1, k)); G.ANIRF.value.set(1.9, 1.62, 1.5, k * .72); } /* 金色和極光的輪廓光 */
      if (!on) { x.A.visible = x.B.visible = x.sky.visible = false; x.wa.visible = true; x.wa.position.set(p.x, .03, p.z); x.wa.scale.set(5, 1, 5); w.o0.value.set(p.x, 0, p.z); w.s.value = 1; w.ro.value = 0; w.R.value = 2.1; w.g.value = 0; w.gh.value = 0; w.k.value = this.g * .7; if (random() < dt * 11) st.puff(1, p.x + rnd(-.7, .7), rnd(.1, 1.7), p.z + rnd(-.5, .5), { c: ['#7dffd8', '#ffe0a8', '#b48aff'][random() * 3 | 0], s: .15, up: .8, r: .1, l: 1, sz: .12, a: 1, gr: 0 }); return; }
      const end = sg(t, 3.34, 3.82), s = big ? 1 : .5, ry = big ? atan2(F.f[0], F.f[1]) : 0, bl = (1 - end) * po, open = cl((t - OPEN) / .4), beat = min(1, near(t, 6)) * (calm ? .15 : 1), lift = LIFT(t) * s;
      x.A.visible = x.B.visible = true; for (const g of [x.A, x.B]) { g.position.set(F.x, 0, F.z); g.scale.setScalar(s); } x.A.rotation.y = ry; x.B.rotation.y = big ? ry : atan2(c.x - F.x, c.z - F.z);
      let u = U(x.d1); u.t.value = T * 1.3; u.g.value = sg(t, .95, 1.9); u.k.value = bl * .85 * sg(t, 1.1, 1.5) * (1 + .4 * beat); x.d1.visible = t > 1.1;
      u = U(x.du); u.t.value = T; u.H.value = st.H || 700; u.k.value = sg(t, .2, .9) * bl * .8;
      x.sky.visible = big && !indoor() && t > .8; if (x.sky.visible) { x.sky.position.set(F.x, 3, F.z); x.sky.rotation.y = ry; u = U(x.sky); u.t.value = T; u.g.value = sg(t, .9, 2); u.k.value = bl * .7; }
      x.wa.visible = true; x.wa.position.set(F.x, .03, F.z); x.wa.scale.set(32 * s, 1, 32 * s); w.o0.value.set(F.x, 0, F.z); w.s.value = s; w.ro.value = ry; w.R.value = .2 + 14 * pow(sg(t, .3, 1.8), 1.6); w.fa.value = big ? 1 : .25; w.g.value = sg(t, .9, 1.9); w.gh.value = 0; w.k.value = bl * .9;
      // 羽翼
      const h = F.h || 1; x.wi.visible = t > OPEN - .04; x.wi.scale.setScalar(h * (por ? .66 : .98) * mix(.55, 1, sm(sg(t, 1.05, 1.34)))); x.wi.position.set(0, lift + CF.hy(t) * .8, -.02 + .0022 * CF.cx(t)); { /* 翅膀根部每一格都接在兩邊肩膀中間、往上 6 公分、貼著背。不這樣做的話，剛展開時會從腳邊長出來，之後也對不準肩胛 */ const q = G.bodies && G.bodies[p.id], o = q && q.bones; if (o && o.uaL && o.uaR) { const m = o.uaL.getWorldPosition(WA).add(o.uaR.getWorldPosition(WB)).multiplyScalar(.5), k = x.wi.scale.x; x.B.updateMatrixWorld(true); x.B.worldToLocal(m); x.wi.position.set(m.x, m.y + .06 * h / s - 1.37 * k, m.z - .13 * h / s + .17 * k); } } u = U(x.wi); u.t.value = T; u.ds.value = t < 1.5 ? .52 * (1 - sg(t, OPEN - .05, 1.30)) : cl((t - 3.12) / .62); u.glo.value = .22 + .30 * beat; u.k.value = .92 * po; x.wi.userData.rig.set(t, por ? 24 : 0);
      x.fa.visible = t > OPEN; u = U(x.fa); u.t.value = T; u.g.value = .45 * open + .56 * sg(t, 3.0, 3.3); u.ds.value = sg(t, 3.58, 3.74); u.glo.value = .6; u.k.value = .9 * po;
      // 腳下的盟誓環、身後的光環
      x.si.scale.setScalar(2.5); u = U(x.si); u.t.value = T; u.g.value = sg(t, .45, 1.3); u.sp.value = t * .16; u.k.value = bl * (.95 + .8 * beat);
      x.ha.visible = t > 1.1; x.ha.position.set(0, 2.02 * h + lift * .6, -.95); x.ha.scale.setScalar(1.16 * (.86 + .14 * sm(sg(t, 1.1, 1.7))) * (por ? .92 : 1)); u = U(x.ha); u.t.value = T; u.s.value = .42; u.g.value = sg(t, 1.18, 2.05); u.sp.value = -t * .12; u.k.value = bl * (1.05 + .7 * beat);
      x.fr.visible = t > 1.1; x.fr.position.set(0, 1.62 * h + lift, -.6); x.fr.scale.setScalar(3.6); U(x.fr).k.value = (beat * .85 + .10 * sg(t, 1.4, 1.7)) * bl;
      this.once('a', .02, () => { say('auroA', 1.3, 1); });
      this.once('b', .56, () => { st.ring(F.x, .06, F.z, '#ffdca0', big ? 3 : 1.6, .8); st.puff(this.n(16), F.x + F.f[0] * .25, 1.3 * s, F.z + F.f[1] * .25, { c: '#ffe6bd', s: .7, up: .5, r: .08, l: .8, sz: .06, a: 1, gr: 0 }); });
      this.once('c', 1.30, () => { sh(.35); if (!calm) st.flash = .08; st.puff(this.n(26), F.x - F.f[0] * .4, 1.9 * s, F.z - F.f[1] * .4, { c: '#d8fff4', s: 3.2, up: 2.2, r: .7 * s, h: .8 * s, l: 1.3, sz: .10, a: 1, g: .5, gr: 0 }); });
      // 每次下拍：氣流打到地面往外推，一圈塵和光
      BEATS.forEach((b, i) => this.once('w' + i, b, () => { const k = i ? .7 : 1; say('boom', .30 * k, 1.35 + .15 * i); sh(.85 * k); if (!calm) st.blur = .12 * k; st.ring(F.x, .06, F.z, '#ffe0a8', (big ? 9 : 2.6) * k, .8); if (big) st.ring(F.x, .07, F.z, '#7dffe0', 13 * k, 1.0); for (let j = 0, n = big ? 14 : 6; j < n; j++) { const q = j / n * TAU, r = .55 * s; st.puff(this.n(3), F.x + sin(q) * r, .10, F.z + cos(q) * r, { c: j % 3 ? '#cfeee8' : '#ffe6bd', vx: sin(q) * 5 * k * s, vz: cos(q) * 5 * k * s, s: .8, up: .5, r: .12, l: .8, sz: .13, a: 1, gr: 0 }); } }));
      this.once('land', 3.03, () => { st.ring(F.x, .06, F.z, '#dffcf4', big ? 2.2 : 1, .6); say('drop', .25, 1.3); });
      this.once('d', 3.18, () => { for (const e of [-1, 1]) st.puff(this.n(34), F.x + F.r[0] * e * 1.0 * s - F.f[0] * .4, 1.9 * s, F.z + F.r[1] * e * 1.0 * s - F.f[1] * .4, { c: e > 0 ? '#ffe6bd' : '#a8fff0', s: 1.3, up: 1.5, r: .8 * s, h: .9 * s, l: 1.2, sz: .12, a: 1, g: -.4, gr: 0 }); });
    } });
}
