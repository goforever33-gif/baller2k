'use strict';
// 棕櫚樹：程式畫的葉子貼圖和會隨風擺動的樹形
{
  const C = c => new THREE.Color(c).convertSRGBToLinear(), cv = G.cv;
  let palmTex = null; const palmG = {};
  function palmTexture() {
    if (palmTex) return palmTex; const c = cv(256, 256), x = c.getContext('2d'), r = G.rng(12); x.fillStyle = '#fff'; x.fillRect(0, 0, 60, 256);
    for (let y = 0; y < 256; y += 9) { x.fillStyle = `rgba(60,40,26,${.1 + r() * .16})`; x.fillRect(0, y, 60, 2.5); }
    const X = 162; x.lineCap = 'round'; for (let i = 0; i < 46; i++) { const y = 252 - i * 5.4, k = Math.sin(clamp(i / 45, .04, 1) * Math.PI * .92 + .16), L = 20 + 72 * k; for (const e of [-1, 1]) { const v = 205 + r() * 50 | 0; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 4.4; x.beginPath(); x.moveTo(X, y); x.quadraticCurveTo(X + e * L * .55, y - 13, X + e * L, y - 8 - r() * 7); x.stroke(); } }
    x.strokeStyle = '#f6f0c0'; x.lineWidth = 5; x.beginPath(); x.moveTo(X, 256); x.lineTo(X, 6); x.stroke();
    const t = palmTex = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function palmGeo(H, R, n, seed) {
    const key = [H, R, n].join(); if (palmG[key]) return palmG[key];
    const r = G.rng(seed), p = [], nn = [], u = [], c = [], w = [], I = [], add = (a, b, uv, col, wd) => { p.push(...a); nn.push(...b); u.push(...uv); c.push(...col); w.push(wd); return p.length / 3 - 1; };
    const bend = H * .09, tk = C('#b09470'), RN = 7, SD = 6; for (let i = 0; i <= RN; i++) for (let j = 0; j <= SD; j++) { const t = i / RN, a = j / SD * TAU, q = lerp(.055, .03, t) * Math.pow(H, .62) * (i ? 1 : 1.5), s = .55 + t * .45; add([bend * t * t + Math.cos(a) * q, H * t, Math.sin(a) * q], [Math.cos(a), .1, Math.sin(a)], [j / SD * .2 + .01, t * H * .22], [tk.r * s, tk.g * s, tk.b * s], t * .15); }
    for (let i = 0; i < RN; i++) for (let j = 0; j < SD; j++) { const a = i * (SD + 1) + j, b = a + SD + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const G1 = C('#6fae46'), G2 = C('#c4c860'), DR = C('#8f7448'), SG = n > 14 ? 5 : 4;
    for (let k = 0; k < n; k++) {
      const dry = k >= n - 2 && H > 8, a = k * 2.399 + r.r(-.2, .2), sa = Math.sin(a), ca = Math.cos(a); let e = dry ? -.9 : lerp(1.15, -.05, k / n) + r.r(-.1, .1), x = bend, y = H - .05, z = 0, len = R * r.r(.92, 1.12), prev = -1; const dr = dry ? .12 : r.r(.36, .46);
      for (let i = 0; i <= SG; i++) {
        const t = i / SG, wd = R * .25 * (i === 0 ? .25 : 1 - Math.pow(t, 3) * .75), ce = Math.cos(e), se = Math.sin(e), up = [-ca * se, ce, -sa * se], cl = dry ? DR : G1.clone().lerp(G2, t * .45), sh = .5 + .5 * t, col = [cl.r * sh, cl.g * sh, cl.b * sh], N = [up[0] * .5 + ca * .1, up[1] * .6 + .5, up[2] * .5 + sa * .1];
        const m = add([x, y, z], N, [.633, t], col, .2 + t); add([x - sa * wd - up[0] * wd * .4, y - wd * .42, z + ca * wd - up[2] * wd * .4], N, [.27, t], col, .25 + t * 1.2); add([x + sa * wd - up[0] * wd * .4, y - wd * .42, z - ca * wd - up[2] * wd * .4], N, [.995, t], col, .25 + t * 1.2);
        if (prev >= 0) I.push(prev, m, prev + 1, prev + 1, m, m + 1, prev, prev + 2, m, prev + 2, m + 2, m); prev = m; x += ca * ce * len / SG; y += se * len / SG; z += sa * ce * len / SG; e -= dr;
      }
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.setAttribute('wd', new THREE.Float32BufferAttribute(w, 1)); b.setIndex(I); return palmG[key] = b;
  }
  const palmHook = s => { s.vertexShader = 'uniform float uTime;attribute float wd;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17;transformed+=vec3(sin(uTime*1.3+ph)*.16+sin(uTime*3.1+ph*2.+position.x)*.05,sin(uTime*2.3+ph+position.z)*.07,cos(uTime*1.1+ph)*.12)*wd*wd;}'); };
  G.palm = { tex: palmTexture, geo: palmGeo, hook: palmHook };
}
