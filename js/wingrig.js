'use strict';
// 女武神羽翼的骨架：肩、肘、腕、翼尖四個節點，純粹由時間算出來（倒帶、慢動作都一樣）。titan6.js 用
// 拍動的道理：下拍時手腕打直、羽毛全開、翼面往下壓；上抬時手肘和手腕先收、羽毛半合，再甩開
{
  const { sin, cos, min, max, PI, abs, exp } = Math, D = PI / 180, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  // 單調三次曲線：經過每個關鍵點，不會衝過頭
  const curve = K => { const n = K.length, T = K.map(k => k[0]), m = K[0][1].length, S = []; for (let c = 0; c < m; c++) { const y = K.map(k => k[1][c]), d = [], s = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (T[i + 1] - T[i])); for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = T[i] - T[i - 1], b = T[i + 1] - T[i], w1 = 2 * b + a, w2 = b + 2 * a; s[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); } S.push([y, s]); }
    return t => { if (t <= T[0]) return S.map(q => q[0][0]); if (t >= T[n - 1]) return S.map(q => q[0][n - 1]); let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], u = (t - T[i]) / h, a = u * u, b = a * u; return S.map(([y, s]) => (2 * b - 3 * a + 1) * y[i] + (b - 2 * a + u) * h * s[i] + (3 * a - 2 * b) * y[i + 1] + (b - a) * h * s[i + 1]); }; };
  // 每個姿勢：上臂抬、上臂前後、前臂抬、前臂前後、手掌抬、手掌前後、翼面往下壓、手掌再多壓、羽毛張開、肩胛抬
  const P = {
    fold: [-34, -50, 66, -34, -82, -30, 0, 0, 0, -.02],
    coil: [-12, -52, 74, -30, -58, -30, 0, 0, .12, -.03],
    up: [50, -34, 70, -24, 80, -14, -6, -4, 1, .06],
    down: [-10, 0, -4, 20, -20, 30, 34, 14, 1, -.03],
    rec: [30, -30, 58, -14, -4, -4, 4, -6, .50, .03],
    up2: [44, -30, 62, -20, 66, -10, -4, -4, .97, .05],
    down2: [2, -6, 8, 12, -4, 18, 24, 10, 1, -.01],
    rec2: [30, -26, 50, -12, 14, -2, 4, -4, .72, .03],
    glide: [27, -20, 39, -10, 38, 2, 4, 2, 1, .02],
    brake: [6, 0, 14, 14, 10, 22, 20, 8, 1, 0], // 落地前煞車的小拍
    settle: [24, -18, 38, -6, 30, 6, 4, 2, .94, .02],
    close: [12, -10, 28, 12, 6, 34, 8, 4, .90, 0]
  };
  const KEY = curve([[1.02, P.fold], [1.15, P.coil], [1.27, [24, -44, 74, -28, 34, -22, -3, -2, .60, .02]], [1.38, P.up], [1.45, P.up], [1.69, P.down], [1.92, P.rec], [2.12, P.up2], [2.35, P.down2], [2.54, P.rec2], [2.72, P.glide], [2.92, P.brake], [3.14, P.settle], [3.44, P.close], [3.7, P.close]]);
  const L = [.40, .52, .40], V = () => new THREE.Vector3(), v = V(), w = V(), X = [V(), V(), V()], C = [V(), V(), V()];
  const dir = (o, e, s) => o.set(cos(e * D) * cos(s * D), sin(e * D), cos(e * D) * sin(s * D));
  // 某一刻三根骨頭的方向 X 和羽毛往哪邊垂 C
  const bones = (t, up) => { const k = KEY(t); for (let i = 0; i < 3; i++) { dir(X[i], k[i * 2] + up * (.5 + .25 * i), k[i * 2 + 1]); C[i].set(0, -1, 0).addScaledVector(X[i], X[i].y); if (C[i].lengthSq() < .02) C[i].set(.3, -.1, 0).addScaledVector(X[i], -.3 * X[i].x); C[i].normalize(); C[i].applyAxisAngle(X[i], (k[6] + (i === 2 ? k[7] : 0) + 6 * i) * D); } return k; };
  // 節點的方向＝前後兩根骨頭的平均，翼面才會是連續的
  const at = (A, i, o) => (i === 0 ? o.copy(A[0]) : i === 3 ? o.copy(A[2]) : o.copy(A[i - 1]).add(A[i])).normalize();
  const LAG = [0, .012, .030, .050], TIP = [.035, .050, .078, .105];
  G.WingRig = () => { const N = n => Array.from({ length: n }, V), U = { wP: { value: N(8) }, wX: { value: N(8) }, wC: { value: N(8) }, wX2: { value: N(8) }, wC2: { value: N(8) }, wF: { value: new Float32Array(8) }, wS: { value: 0 } };
    U.set = (t, up = 0) => { for (let e = 0; e < 2; e++) { const tt = t - e * .014; /* 左右差一點點，才不像鏡子 */ const k = bones(tt, up), p = v.set(.095, 1.37 + k[9], -.17); U.wP.value[e * 4].copy(p); for (let i = 0; i < 3; i++) U.wP.value[e * 4 + i + 1].copy(p.addScaledVector(X[i], L[i]));
      for (let i = 0; i < 4; i++) { const j = e * 4 + i; const f = bones(tt - LAG[i], up)[8]; U.wF.value[j] = f; at(X, i, U.wX.value[j]); at(C, i, U.wC.value[j]); bones(tt - LAG[i] - TIP[i], up); at(X, i, U.wX2.value[j]); at(C, i, U.wC2.value[j]); } }
      const a = KEY(t), b = KEY(t - .03); U.wS.value = cl((abs(a[2] - b[2]) + abs(a[4] - b[4])) / 26); return U; };
    return U; };
  // 頂點程式：a＝左右、在骨架哪裡（0 肩～3 翼尖）、張開角度、長；b＝第幾層、寬、合起來的角度、亂數
  G.WingRig.VS = `attribute vec4 a,b;uniform float t,ds,wS;uniform vec3 wP[8],wX[8],wC[8],wX2[8],wC2[8];uniform float wF[8];varying vec3 vN,vV;varying vec4 vq;varying float vs;
void main(){int o=a.x>0.?0:4;float u=clamp(a.y,0.,2.999),fu=floor(u),k=u-fu;int i=o+int(fu),j=i+1;
vec3 R=mix(wP[i],wP[j],k),X=normalize(mix(wX[i],wX[j],k)),C=normalize(mix(wC[i],wC[j],k)),X2=normalize(mix(wX2[i],wX2[j],k)),C2=normalize(mix(wC2[i],wC2[j],k));float f=mix(wF[i],wF[j],k);
float an=mix(b.z,a.z,f),y=position.y,len=a.w*mix(.62,1.,f),wd=b.y*mix(.62,1.,f);
an+=.030*sin(t*31.+b.w*40.+u*5.)*wS*y*y; /* 拍得快時羽尖會抖 */
vec3 d0=C*cos(an)+X*sin(an),d1=C2*cos(an)+X2*sin(an),bn=(d1-d0)*(b.x<.5?1.35:.8);
vec3 dd=normalize(d0+bn*y),N=normalize(cross(X,C)),B=normalize(cross(dd,N));N=normalize(cross(B,dd));
vec3 p=R+(d0*y+bn*y*y*.62)*len+B*position.x*wd+N*(position.z*len*.9+b.x*.026+.004*b.w+position.x*.12-.05*y*y*len);
vec3 n=B*normal.x+dd*normal.y+N*normal.z;p.x*=a.x;n.x*=a.x;
vs=.16+u*.40+y*len*.62;vN=normalize(normalMatrix*n);vec4 m=modelViewMatrix*vec4(p,1.);vV=-m.xyz;
vq=vec4(y,position.x/.085,y*(b.x<.5?.80:b.x<1.5?.50:b.x<2.5?.30:.14)+u*.06-.03+.05*b.w,b.w);gl_Position=projectionMatrix*m;}`;
  // 羽毛排法：初級飛羽長在手掌、次級飛羽長在前臂、三層覆羽蓋住根部，前緣一排小羽
  G.WingRig.lay = lo => { const M = [], mix = (a, b, k) => a + (b - a) * k, H = lo ? .62 : 1;
    for (const e of [-1, 1]) for (const [ly, n, u0, u1, a0, a1, l0, l1, wd, c0, c1] of [
      [0, 12, 2.02, 2.98, 12, 84, 1.06, 1.42, 1.22, 58, 88], [0, 13, .55, 2.0, -16, 10, .74, 1.04, 1.36, -58, -40], [0, 5, .05, .5, -30, -18, .52, .72, 1.4, -40, -55],
      [1, 20, .10, 2.96, -20, 78, .46, .74, 1.2, -52, 80], [2, 22, .06, 2.96, -18, 74, .28, .44, 1.1, -48, 78], [3, 22, .04, 2.98, -12, 70, .15, .24, 1.05, -40, 76], [4, 18, .10, 2.95, 40, 84, .10, .15, 1.0, 30, 84]]) { const m = Math.max(4, Math.round(n * H)); for (let i = 0; i < m; i++) { const q = i / (m - 1), r = Math.random(), k = ly ? Math.pow(q, 1.9) : ly === 0 && u0 > 2 ? Math.pow(q, 1.08) : q; M.push([[e, mix(u0, u1, q), (mix(a0, a1, k) + (r - .5) * 3) * D, mix(l0, l1, u0 > 2 ? sin(q * PI * .62) / 1 : q) * (1 + (r - .5) * .05)], [ly, wd / Math.sqrt(H) * (u0 > 2 ? mix(1.05, .86, q) : 1), mix(c0, c1, k) * D, r]]); } }
    return M; };
  G.WingRig.curve = curve; G.WingRig.KEY = KEY;
}
