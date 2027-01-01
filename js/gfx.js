'use strict';
// 畫面基礎：霧、材質、幾何合併器、程式畫的貼圖。沒有任何外部素材。
{
  // 共用 uniform：太陽方向的霧色、低處霧、風的時間
  const U = G.U = { uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uFogSun: { value: new THREE.Color() }, uLowY: { value: -9 }, uLowC: { value: new THREE.Color() }, uLowK: { value: .96 }, uFogD: { value: .004 }, uRim: { value: new THREE.Color(1, 1, 1) }, uMark: { value: 1 }, uAuP: { value: new THREE.Vector3() }, uAuC: { value: new THREE.Color(0, 0, 0) } }; /* uAu：極光籃球照到周圍的光 */ // uMark：動漫角色的記號，見 anime.js
  const FP = THREE.ShaderChunk;
  FP.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;varying float vFogY;\n#endif';
  FP.fog_vertex = '#ifdef USE_FOG\nvFogW=vec3(dot(viewMatrix[0].xyz,mvPosition.xyz),dot(viewMatrix[1].xyz,mvPosition.xyz),dot(viewMatrix[2].xyz,mvPosition.xyz));vFogY=vFogW.y+cameraPosition.y;\n#endif';
  FP.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogNear;uniform float fogFar;uniform vec3 uSunDir;uniform vec3 uFogSun;uniform vec3 uLowC;uniform float uLowY;uniform float uLowK;uniform float uFogD;uniform vec3 uAuP;uniform vec3 uAuC;varying vec3 vFogW;varying float vFogY;\n#endif';
  FP.fog_fragment = '#ifdef USE_FOG\n{vec3 au=uAuP-cameraPosition-vFogW;float ak=max(0.,1.-dot(au,au)*.42);gl_FragColor.rgb+=uAuC*(ak*ak)*(gl_FragColor.rgb*1.5+.05)*gl_FragColor.a;}\n{float fd=length(vFogW);float ff=1.-exp(-fd*uFogD);vec3 dv=vFogW/max(fd,.001);float sa=pow(max(dot(dv,uSunDir),0.),6.);vec3 fc=mix(fogColor,uFogSun,sa);float lo=smoothstep(uLowY,uLowY-34.,vFogY);fc=mix(fc,uLowC,lo*.75);ff=max(ff,lo*uLowK);gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,ff);}\n#endif';

  const hook = G.hook = (m, extra) => {
    m.onBeforeCompile = s => { for (const k in U) s.uniforms[k] = U[k]; if (extra) extra(s); };
    m.customProgramCacheKey = () => (extra ? extra.toString() : '') + 'g1';
    return m;
  };

  // 靜態幾何合併器：同材質同區塊併成一個 mesh
  const V = new THREE.Vector3(), N3 = new THREE.Matrix3(), Cc = new THREE.Color();
  const colCache = {};
  const colOf = c => { if (c && c.isColor) return c; return colCache[c] || (colCache[c] = new THREE.Color(c).convertSRGBToLinear()); };
  G.col = colOf;
  class Batch {
    constructor() { this.b = new Map(); this.chunk = 0; }
    get(mat) { const k = mat.uuid + '|' + this.chunk; let g = this.b.get(k); if (!g) this.b.set(k, g = { mat, chunk: this.chunk, p: [], n: [], u: [], c: [], i: [] }); return g; }
    quad(g, a, b, c, d, n, uv, col, ab, at) { // a b 底邊，d c 頂邊
      const k = g.p.length / 3; g.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) g.n.push(n[0], n[1], n[2]); g.u.push(...uv);
      for (const s of [ab, ab, at, at]) g.c.push(col.r * s, col.g * s, col.b * s, 1); g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    // 盒子：底部中心 (x,y,z)，寬 w（左右）高 h 深 d（前後），yaw。slope = 每公尺往前上升量
    box(mat, x, y, z, w, h, d, yaw, col, o = {}) {
      const g = this.get(mat), c = colOf(col || '#fff'), sn = Math.sin(yaw || 0), cs = Math.cos(yaw || 0), hw = w / 2, hd = d / 2, M = mat.userData.m, MY = mat.userData.my, ab = o.ao ?? .72, tp = o.top || mat, sl = (o.slope || 0) * hd;
      const P = (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs], NN = (lx, ly, lz) => [lx * cs + lz * sn, ly, -lx * sn + lz * cs];
      const a = o.flip ? -M : M, v0 = -h / MY, tw = o.tw ?? 1, W = hw * tw, D = hd * tw, uo = o.uo || 0;
      this.quad(g, P(-hw, 0, hd), P(hw, 0, hd), P(W, h + sl, D), P(-W, h + sl, D), NN(0, 0, 1), [uo, v0, uo + w / a, v0, uo + w / a, 0, uo, 0], c, ab, 1);
      this.quad(g, P(hw, 0, -hd), P(-hw, 0, -hd), P(-W, h - sl, -D), P(W, h - sl, -D), NN(0, 0, -1), [uo, v0, uo + w / a, v0, uo + w / a, 0, uo, 0], c, ab, 1);
      this.quad(g, P(hw, 0, hd), P(hw, 0, -hd), P(W, h - sl, -D), P(W, h + sl, D), NN(1, 0, 0), [uo, v0, uo + d / a, v0, uo + d / a, 0, uo, 0], c, ab, 1);
      this.quad(g, P(-hw, 0, -hd), P(-hw, 0, hd), P(-W, h + sl, D), P(-W, h - sl, -D), NN(-1, 0, 0), [uo, v0, uo + d / a, v0, uo + d / a, 0, uo, 0], c, ab, 1);
      if (!o.noTop) { const g2 = this.get(tp), m = tp.userData.m, tc = colOf(o.topCol || col || '#fff'), l = Math.hypot(1, o.slope || 0); this.quad(g2, P(-W, h + sl, D), P(W, h + sl, D), P(W, h - sl, -D), P(-W, h - sl, -D), NN(0, 1 / l, -(o.slope || 0) / l), [0, 0, w / m, 0, w / m, d / m, 0, d / m], tc, 1, 1); }
      if (o.bottom) this.quad(g, P(-hw, 0, -hd), P(hw, 0, -hd), P(hw, 0, hd), P(-hw, 0, hd), NN(0, -1, 0), [0, 0, w / a, 0, w / a, d / a, 0, d / a], c, ab, ab);
    }
    geo(mat, geo, m4, col, o = {}) {
      const g = this.get(mat), k = g.p.length / 3, p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv, c = colOf(col || '#fff'); N3.getNormalMatrix(m4); const us = o.us || 1, vs = o.vs || 1;
      for (let i = 0; i < p.count; i++) {
        V.fromBufferAttribute(p, i); const ly = V.y, a = o.wind ? o.wind(V) : 1, s = o.ao ? lerp(o.ao, 1, clamp((ly - o.y0) / (o.y1 - o.y0), 0, 1)) : 1; V.applyMatrix4(m4); g.p.push(V.x, V.y, V.z);
        V.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); g.n.push(V.x, V.y, V.z); if (u) g.u.push(u.getX(i) * us, u.getY(i) * vs); else g.u.push(0, 0); g.c.push(c.r * s, c.g * s, c.b * s, a);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) g.i.push(k + geo.index.getX(i)); else for (let i = 0; i < p.count; i++) g.i.push(k + i);
    }
    build(parent, cast = true) {
      const out = [];
      for (const g of this.b.values()) {
        const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); b.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 4)); b.setIndex(g.i); b.computeBoundingSphere();
        const m = new THREE.Mesh(b, g.mat), glow = g.mat.isMeshBasicMaterial; m.castShadow = cast && !glow; m.receiveShadow = !glow && !!this.recv; m.matrixAutoUpdate = false; parent.add(m); out.push(m);
      }
      this.b.clear(); return out;
    }
  }
  G.Batch = Batch;
  // ---------- 材質 ----------
  const mats = {};
  G.mat = (name, opt = {}) => {
    const lo = G.q.low || G.q.lite, key = name + JSON.stringify(opt) + !!G.q.low + !!lo; if (mats[key]) return mats[key]; const base = { vertexColors: true, side: opt.double ? THREE.DoubleSide : THREE.FrontSide }; let m;
    if (name === 'glow') { m = new THREE.MeshBasicMaterial(base); m.color.setScalar(opt.k || 1.6); }
    else m = lo ? new THREE.MeshLambertMaterial(base) : new THREE.MeshStandardMaterial(Object.assign(base, { roughness: opt.rough ?? .7, metalness: opt.metal ?? 0 }));
    if (G.q.lite && name !== 'glow') m.color.setScalar(1.32); m.userData.m = m.userData.my = 1; hook(m); return mats[key] = m;
  };
  G.disposeMats = () => { for (const k in mats) { mats[k].dispose(); delete mats[k]; } };
  G.cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
  G.FONT = (s, w = 900) => `${w} ${s}px "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif`;
  G.tex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = o.an ?? 8; if (o.rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const cyl = {}; G.geoCyl = (n = 10, top = 1) => cyl[n + '_' + top] || (cyl[n + '_' + top] = new THREE.CylinderGeometry(top, 1, 1, n));
  const E1 = new THREE.Euler(), Q1 = new THREE.Quaternion(), P1 = new THREE.Vector3(), S1 = new THREE.Vector3();
  G.mtx = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(P1.set(x, y, z), Q1.setFromEuler(E1.set(rx, ry, rz)), S1.set(sx, sy, sz));

  // ---------- 球場地面：畫線、塗鴉、霓虹色塊 ----------
  G.court = (o = {}) => {
    const S = 100, W = 20, H = 18, c = G.cv(W * S, H * S), x = c.getContext('2d'), X = v => (v + 10) * S, Y = v => (v + 3) * S, r = G.rng(8), K = G.K; // z 往下
    // 木棧板外圈
    for (let i = 0; i < H * 4; i++) { const v = r.r(.82, 1.08); const wd = o.wood || [70, 46, 74]; x.fillStyle = `rgb(${wd[0] * v | 0},${wd[1] * v | 0},${wd[2] * v | 0})`; x.fillRect(0, i * S / 4, W * S, S / 4 - 2); x.fillStyle = 'rgba(20,8,30,.75)'; x.fillRect(0, i * S / 4 + S / 4 - 2, W * S, 2); }
    x.save(); x.beginPath(); x.rect(X(-8.6), Y(-1.3), 17.2 * S, 14.4 * S); x.clip();
    let g = x.createLinearGradient(0, Y(-1), 0, Y(13)); const A3 = o.out || ['#0b8fa8', '#0c6fa0', '#20489a'], I3 = o.in || ['#5a2a9a', '#3c2288', '#2c1f78'], K2 = o.key || ['#ff3d86', '#ff7a4a'], plank = (x0, y0, w, h, c0) => { for (let i = 0; i * 22 < w; i++) for (let j = -1; j * 260 < h; j++) { const v = r.r(-.09, .09); x.fillStyle = v < 0 ? `rgba(50,20,0,${-v * 2})` : `rgba(255,240,200,${v * 2})`; const yy = y0 + j * 260 + (i * 97 % 260); x.fillRect(x0 + i * 22, yy, 21, 258); x.fillStyle = 'rgba(50,20,0,.22)'; x.fillRect(x0 + i * 22 + 21, yy, 1, 260); x.fillRect(x0 + i * 22, yy + 258, 22, 2); } }; g.addColorStop(0, A3[0]); g.addColorStop(.55, A3[1]); g.addColorStop(1, A3[2]); x.fillStyle = g; x.fillRect(0, 0, W * S, H * S);
    // 大夕陽圖案（中圈往外的光芒）
    x.save(); x.translate(X(0), Y(12.2)); for (let i = 0; i < 22; i++) { x.rotate(TAU / 22); x.fillStyle = o.ray || 'rgba(80,230,240,.10)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(1300, -95); x.lineTo(1300, 95); x.fill(); } x.restore();
    // 三分線內
    x.beginPath(); x.moveTo(X(-6.6), Y(0)); x.lineTo(X(-6.6), Y(2.99)); x.arc(X(0), Y(K.HZ), 6.75 * S, Math.PI - Math.acos(6.6 / 6.75) * 1, Math.acos(6.6 / 6.75), true); x.lineTo(X(6.6), Y(0)); x.closePath(); g = x.createRadialGradient(X(0), Y(K.HZ), 60, X(0), Y(K.HZ), 690); g.addColorStop(0, I3[0]); g.addColorStop(.6, I3[1]); g.addColorStop(1, I3[2]); x.fillStyle = g; x.fill();
    x.save(); x.clip(); x.fillStyle = 'rgba(255,90,170,.16)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(X(0), Y(K.HZ), (1.2 + i * .75) * S, 0, TAU); x.lineWidth = 12; x.strokeStyle = o.ring || 'rgba(255,110,190,.13)'; x.stroke(); } x.restore(); if (o.plank) plank(X(-8.6), Y(-1.3), 17.2 * S, 14.4 * S);
    // 禁區
    g = x.createLinearGradient(0, Y(0), 0, Y(5.8)); g.addColorStop(0, K2[0]); g.addColorStop(1, K2[1]); x.fillStyle = g; x.fillRect(X(-2.45), Y(0), 4.9 * S, 5.8 * S);
    x.save(); x.beginPath(); x.rect(X(-2.45), Y(0), 4.9 * S, 5.8 * S); x.clip(); x.fillStyle = o.half || 'rgba(255,236,150,.9)'; x.beginPath(); x.arc(X(0), Y(5.8), 155, Math.PI, 0); x.fill(); x.fillStyle = K2[1]; for (let i = 0; i < 6; i++) x.fillRect(X(-2), Y(4.45 + i * .23), 400, 4 + i * 2.4); x.restore();
    // 棕櫚葉塗鴉
    const frond = (px, pz, s, col, a0) => { x.save(); x.translate(X(px), Y(pz)); x.rotate(a0); x.fillStyle = col; for (let k = 0; k < 7; k++) { x.save(); x.rotate((k - 3) * .42); for (let j = 0; j < 12; j++) { const L = s * (1 - Math.abs(j - 5) / 9), y = -j * s * .16; for (const e of [-1, 1]) { x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(e * L * .3, y - 14, e * L * .5, y + 10); x.quadraticCurveTo(e * L * .25, y + 2, 0, y + 12); x.fill(); } } x.restore(); } x.restore(); };
    if (!o.noLeaf) frond(-7.7, 11.6, 150, 'rgba(255,90,170,.5)', .7), frond(7.7, 11.6, 150, 'rgba(255,190,90,.45)', -.7), frond(-8, .2, 90, 'rgba(120,255,230,.35)', 1.7), frond(8, .2, 90, 'rgba(120,255,230,.35)', -1.7);
    x.fillStyle = 'rgba(255,255,255,.94)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(X(0), Y(10.1)); x.transform(1, 0, -.12, 1, 0, 0); x.font = G.FONT(158); x.strokeStyle = o.logo || '#ff3d9a'; x.lineWidth = 22; x.lineJoin = 'round'; x.strokeText('BALLER2K', 0, 0); x.fillText('BALLER2K', 0, 0); x.restore();
    // 線
    x.strokeStyle = '#fff'; x.lineWidth = 6; const ln = (a, b, c2, d) => { x.beginPath(); x.moveTo(X(a), Y(b)); x.lineTo(X(c2), Y(d)); x.stroke(); }; x.strokeRect(X(-7.5), Y(0), 15 * S, 12 * S); x.strokeRect(X(-2.45), Y(0), 4.9 * S, 5.8 * S); x.beginPath(); x.arc(X(0), Y(5.8), 180, 0, Math.PI); x.stroke(); x.setLineDash([26, 22]); x.beginPath(); x.arc(X(0), Y(5.8), 180, Math.PI, 0); x.stroke(); x.setLineDash([]); x.beginPath(); x.arc(X(0), Y(K.HZ), 125, 0, Math.PI); x.stroke();
    x.lineWidth = 8; x.beginPath(); x.moveTo(X(-6.6), Y(0)); x.lineTo(X(-6.6), Y(2.99)); x.arc(X(0), Y(K.HZ), 675, Math.PI - Math.asin(1.415 / 6.75), Math.asin(1.415 / 6.75), true); x.lineTo(X(6.6), Y(0)); x.stroke(); x.beginPath(); x.arc(X(0), Y(12), 180, Math.PI, 0); x.stroke(); for (const s of [-1, 1]) for (const z of [1.75, 2.6, 3.45, 4.3]) ln(s * 2.45, z, s * 2.62, z); x.restore();
    // 磨損和細小顆粒
    for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${r() < .5 ? '255,255,255' : '10,6,30'},${r.r(.02, .07)})`; x.lineWidth = r.r(1, 4); const a = r() * TAU, px = r() * W * S, py = r() * H * S, L = r.r(20, 150); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * L * .5 + r.r(-20, 20), py + Math.sin(a) * L * .5, px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); } return c;
  };
  G.ballTex = () => { // 橘球：等距圓柱投影，深色溝線
    const c = G.cv(512, 256), x = c.getContext('2d'), id = x.createImageData(512, 256), d = id.data, r = G.rng(3); for (let j = 0; j < 256; j++) for (let i = 0; i < 512; i++) { const th = i / 512 * TAU, ph = (j / 256 - .5) * Math.PI, X = Math.cos(ph) * Math.sin(th), Y = Math.sin(ph), Z = Math.cos(ph) * Math.cos(th); const s = Math.min(Math.abs(Y), Math.abs(X), Math.abs(Math.abs(Z) - .62 - Y * Y * .22 + X * X * .1)); const k = smooth((s - .018) / .016), n = .9 + r() * .16; const p = (j * 512 + i) * 4; d[p] = lerp(26, 236 * n, k); d[p + 1] = lerp(16, 106 * n, k); d[p + 2] = lerp(18, 34 * n, k); d[p + 3] = 255; } x.putImageData(id, 0, 0); return c;
  };
  // 籃球貼圖：先給畫的球頂著，balls.js 載好再換上去。用到哪一顆才解哪一張
  G.ballArt = { T: {}, W: [], ready: false,
    on() { this.ready = true; for (const f of this.W.splice(0)) f(); },
    get(k) { if (this.T[k]) return this.T[k].t; const n = k === 'n', g = /G$/.test(k), c = n || g ? G.cv(4, 2) : this.c0 = this.c0 || G.ballTex(); if (n || g) { const x = c.getContext('2d'); x.fillStyle = n ? '#8080ff' : '#000'; x.fillRect(0, 0, 4, 2); } const t = G.tex(c), e = this.T[k] = { t, ok: false, f: [] }; if (n) t.encoding = THREE.LinearEncoding; t.wrapS = THREE.RepeatWrapping;
      const go = () => { const u = self.BALLART && self.BALLART[k]; if (!u) return; const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; e.ok = true; for (const f of e.f.splice(0)) f(); }; im.src = u; }; if (self.BALLART) go(); else this.W.push(go); return t; },
    when(ks, f) { let n = ks.length; const d = () => { if (--n === 0) f(); }; for (const k of ks) { this.get(k); const e = this.T[k]; if (e.ok) d(); else e.f.push(d); } } };
  // 所有球皮共用一個材質，換皮只換貼圖和數字，比賽中換也不會頓
  G.ballMatl = () => { const u = { uGl: { value: G.ballArt.get('0G') }, uGk: { value: 0 }, uSh: { value: 0 } }, lo = G.q.low, o = { map: G.ballArt.get('ball') }; const m = G.hook(lo ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial(Object.assign(o, { normalMap: G.ballArt.get('n'), roughness: .62 })), s => { Object.assign(s.uniforms, m.userData.u); s.fragmentShader = 'uniform sampler2D uGl;uniform float uGk,uSh;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{vec3 gl=texture2D(uGl,vUv).rgb;totalEmissiveRadiance+=gl*gl*uGk;}\n#ifdef STANDARD\nif(uSh>0.){vec3 e=reflect(-normalize(vViewPosition),normal);float k=smoothstep(-.15,.25,e.y)*.35+smoothstep(.45,.62,e.y)*.65*smoothstep(.98,.8,e.y);totalEmissiveRadiance+=diffuseColor.rgb*k*uSh;}\n#endif'); }); m.userData.u = u; return m; };
  G.dressBall = (m, id) => { const b = G.ball(id), u = m.userData.u, A = G.ballArt; m.map = A.get(b ? b.id : 'ball'); u.uGl.value = A.get(b && b.g ? b.id + 'G' : '0G'); u.uGk.value = b && b.g || 0; u.uSh.value = b && b.sh || 0; if (G.q.low && b && b.sh) { /* 低畫質沒有反光，改成自己亮一點 */ u.uGl.value = m.map; u.uGk.value = .55; } if (!G.q.low) { m.roughness = b && b.r || .62; m.metalness = b && b.m || 0; m.normalScale.setScalar(b && b.ns || .9); } };
  G.glassTex = () => { const c = G.cv(256, 128), x = c.getContext('2d'); x.fillStyle = 'rgba(168,216,255,.13)'; x.fillRect(0, 0, 256, 128); for (const [a, w, o] of [[70, 46, .13], [128, 12, .1], [214, 26, .08]]) { const g = x.createLinearGradient(a, 0, a + w, 24); g.addColorStop(0, 'rgba(235,245,255,0)'); g.addColorStop(.5, `rgba(235,245,255,${o})`); g.addColorStop(1, 'rgba(235,245,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(a + 50, 0); x.lineTo(a + w + 60, 0); x.lineTo(a + w - 40, 128); x.lineTo(a - 50, 128); x.fill(); } return c; };
  // 籃網：12 個掛點，一條條繩子斜斜交叉、打結。uv.y 從上到下是 1 到 0，晃動用
  G.netGeo = (R, H, sd) => { const P = [], N = [], Uv = [], C4 = [], I = [], n = 12, rad = [1, .93, .82, .71, .63, .585, .6], yy = [0, .2, .39, .56, .72, .87, 1], node = (r, j) => { const a = (j + r % 2 / 2) / n * TAU; return [Math.cos(a) * R * rad[r], -yy[r] * H, Math.sin(a) * R * rad[r]]; };
    const ring = (p, d, w, sh, sc) => { const l = Math.hypot(...d), t = d.map(v => v / l), o = Math.hypot(p[0], p[2]) || 1, q = [p[0] / o, 0, p[2] / o], dt = q[0] * t[0] + q[2] * t[2]; let e = [q[0] - t[0] * dt, -t[1] * dt, q[2] - t[2] * dt]; const el = Math.hypot(...e); e = e.map(v => v / el); const f = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], k = P.length / 3; for (let i = 0; i < sd; i++) { const a = i / sd * TAU, c = Math.cos(a), s = Math.sin(a), m = [0, 1, 2].map(i => e[i] * c + f[i] * s); P.push(p[0] + m[0] * w, p[1] + m[1] * w, p[2] + m[2] * w); N.push(...m); Uv.push(i / sd, 1 + p[1] / H); const g = sh * (.82 + .18 * c); C4.push(g, g, g); } return k; };
    const cord = (a, b) => { let k0 = -1; for (let s = 0; s <= 2; s++) { const t = s / 2, p = [0, 1, 2].map(i => lerp(a[i], b[i], t)), o = Math.hypot(p[0], p[2]), w = lerp(Math.hypot(a[0], a[2]), Math.hypot(b[0], b[2]), t) / o; p[0] *= w; p[2] *= w; p[1] -= Math.sin(t * Math.PI) * .004; const k = ring(p, [0, 1, 2].map(i => b[i] - a[i]), s === 1 ? .0042 : .0056, s === 1 ? 1 : .86); if (k0 >= 0) for (let i = 0; i < sd; i++) { const j = (i + 1) % sd; I.push(k0 + i, k + i, k0 + j, k0 + j, k + i, k + j); } k0 = k; } };
    for (let r = 0; r < 6; r++) for (let j = 0; j < n; j++) { const a = node(r, j), q = r % 2 ? 1 : 0; cord(a, node(r + 1, j + q)); cord(a, node(r + 1, j + q - 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C4, 3)); g.setIndex(I); return g; };
  G.netTex = () => { const c = G.cv(256, 128), x = c.getContext('2d'); x.clearRect(0, 0, 256, 128); x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineCap = 'round'; for (let i = -4; i < 14; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 85, 128); x.stroke(); x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 - 85, 128); x.stroke(); } x.lineWidth = 7; x.beginPath(); x.moveTo(0, 125); x.lineTo(256, 125); x.stroke(); return c; };
  G.adText = 'BALLER2K　　海灣街頭賽　　冰椰子現剖現喝　　日落飯店還有空房　　浪人衝浪店　　';
  G.adTex = () => { const c = G.cv(2048, 64), x = c.getContext('2d'); x.fillStyle = '#07051a'; x.fillRect(0, 0, 2048, 64); x.font = G.FONT(42); x.textBaseline = 'middle'; let px = 20; G.adText.split('　　').filter(Boolean).forEach((s, i) => { x.fillStyle = ['#ff4fa8', '#4fe8ff', '#ffd24a', '#ff8a4a', '#8affc0'][i % 5]; x.fillText(s, px, 34); px += 410; }); return c; };
}