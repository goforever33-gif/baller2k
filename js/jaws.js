'use strict';
// Shark 登場的大白鯊。全部用程式畫：正面張嘴一張，側面分成身體、尾鰭、下巴（只畫一次），登場時再像皮影戲一樣動
// 座標：畫面高度當 1000，原點在角色胸口，x 往右、y 往下
G.Jaws = (() => {
  const { sin, cos, min, max, sqrt, abs, floor, PI } = Math, TAU = PI * 2, cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, u) => a + (b - a) * u, back = u => { u = cl(u) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; }, out = u => 1 - Math.pow(1 - cl(u), 3), fr = v => v - floor(v);
  const nrm = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, KEY = nrm([-.25, -.85, .55]), FIRE = nrm([-.6, .6, .4]), HALF = nrm([KEY[0], KEY[1], KEY[2] + 1]);
  // 一點的光影：主光從水面照下來，下面是海水的藍光
  const O = [0, 0, 0], lit = (x, y, z, r, g, b, gl) => { const l = sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l; const k = max(0, x * KEY[0] + y * KEY[1] + z * KEY[2]), f = max(0, x * FIRE[0] + y * FIRE[1] + z * FIRE[2]), s = Math.pow(max(0, x * HALF[0] + y * HALF[1] + z * HALF[2]), 22) * gl, a = .26 + k * .95; O[0] = r * (a + f * .06) + s * 190; O[1] = g * (a + f * .24) + s * 230; O[2] = b * (a + f * .5) + s * 255; };
  const K = cl(min(innerWidth, innerHeight) * min(devicePixelRatio || 1, 1.5) * 1.2 / 1000, .6, 1); // 畫多細：小螢幕畫小張一點，快很多
  const layer = (x, y, w, h) => { const c = G.cv(Math.ceil(w * K), Math.ceil(h * K)), q = c.getContext('2d', { willReadFrequently: true }); q.scale(K, K); q.translate(-x, -y); return { c, q, x, y, w: c.width, h: c.height }; };
  const lay = (g, L) => g.drawImage(L.c, L.x, L.y, L.w / K, L.h / K);

  // 中心線：點 [x, y, 半徑]，平滑後每隔一小段取樣
  const spine = (P, st = .62 / K) => { const S = []; let s = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)], n = max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / st)); for (let k = 0; k < n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u3); S.push({ x: f(0), y: f(1), r: max(.6, f(2)), i: i + u }); } } for (let i = 0; i < S.length; i++) { const a = S[max(0, i - 1)], b = S[min(S.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; S[i].tx = (b.x - a.x) / l; S[i].ty = (b.y - a.y) / l; if (i) s += Math.hypot(S[i].x - a.x, S[i].y - a.y); S[i].s = s; } return S; };
  // 沿著中心線長出圓管。skin：body 有鱗片和腹甲，limb 只有鱗片，horn 是角和爪
  const tube = (L, S, skin, from = 0, to = 1e9) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of S) if (p.i >= from && p.i < to) { x0 = min(x0, p.x - p.r); y0 = min(y0, p.y - p.r); x1 = max(x1, p.x + p.r); y1 = max(y1, p.y + p.r); }
    x0 = max(0, floor((x0 - L.x) * K)); y0 = max(0, floor((y0 - L.y) * K)); const bw = min(L.w, Math.ceil((x1 - L.x) * K) + 1) - x0, bh = min(L.h, Math.ceil((y1 - L.y) * K) + 1) - y0; if (bw < 1 || bh < 1) return; const im = L.q.getImageData(x0, y0, bw, bh), D = im.data; let ls = 0, sa = 0, sp = 0; /* 鱗片和腹甲一格一格累加，粗細變化時才不會拉長 */ for (const p of S) {
      const sc = skin === 'body' ? max(5, p.r * .15) : max(4, p.r * .24), pl = max(7, p.r * .34); sa += (p.s - ls) / sc; sp += (p.s - ls) / pl; ls = p.s; if (p.i < from || p.i >= to) continue; const nx = p.ty, ny = -p.tx, dc = .75 / p.r / K;
      for (let c = -1; c <= 1; c += dc) {
        const X = floor((p.x + nx * c * p.r - L.x) * K) - x0, Y = floor((p.y + ny * c * p.r - L.y) * K) - y0; if (X < 0 || Y < 0 || X >= bw || Y >= bh) continue; const z = sqrt(max(0, 1 - c * c)), ph = Math.asin(cl(c, -1, 1)); let r, g, b, bt = 0, bn = 0, gl = .25, k = 1;
        if (skin === 'horn') { const f = fr(p.s / max(3, p.r * .55)); bt = (f - .5) * .5; const u = cl(p.r / S[0].r); r = mix(70, 205, u); g = mix(48, 176, u); b = mix(36, 134, u); gl = .35; k = f < .16 ? .72 : 1; }
        else if (skin === 'shark') { const e = .3 + .1 * sin(p.s * .031) + .05 * sin(p.s * .11 + 2) + .03 * sin(p.s * .31), u = cl((ph - e) / .16), v = .93 + .05 * sin(p.s * .7 + ph * 31) * sin(p.s * .23 - ph * 17) + .06 * sin(p.s * .013 + ph * 3), w = .5 + .5 * sin(p.s * .055 + sin(ph * 6 + p.s * .02) * 2.2), q = cl(-ph / 1.1) * w * w * w; r = (mix(62, 214, u) + q * 46) * v; g = (mix(88, 226, u) + q * 66) * v; b = (mix(116, 234, u) + q * 74) * v; gl = .3 * (1 - u) + .08; }
        else if (skin === 'body' && ph > .12) { const m = (ph - .85) / .8, f = fr(sp + m * m * .5), e = cl((ph - .12) / .1); bt = (f - .45) * .9; bn = e < 1 ? -.7 : 0; const w = .9 + .1 * sin(p.s * .05 + ph * 5); r = 214 * w; g = 164 * w; b = 118 * w; gl = .12; k = (f < .13 ? .45 : 1) * (.55 + .45 * e); }
        else { const B = ph * p.r / sc, o = floor(B), fa = fr(sa + (o & 1) * .5) - .5, fb = B - o - .5, d = fa * fa + fb * fb; bt = fa * .95; bn = fb * .8; const v = .8 + .16 * sin(o * 12.9 + floor(sa + (o & 1) * .5) * 78.2) + .14 * sin(p.s * .017 + ph * 2.3) + .1 * sin(p.s * .043 - ph * 4); const u = cl(-ph / 1.2); r = mix(176, 64, u) * v; g = mix(46, 16, u) * v; b = mix(26, 14, u) * v; gl = .34; k = d > .2 ? .55 : 1; }
        lit(nx * c + p.tx * bt + nx * bn * z, ny * c + p.ty * bt + ny * bn * z, z + .12, r, g, b, gl); k *= .45 + .55 * min(1, z * 1.9); const q = (Y * bw + X) * 4; D[q] = O[0] * k; D[q + 1] = O[1] * k; D[q + 2] = O[2] * k; D[q + 3] = 255;
      }
    } L.q.putImageData(im, x0, y0);
  };
  const blur = (A, w, h, r) => { const B = new Float32Array(A.length), n = 2 * r + 1; for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += A[y * w + x + r]; if (x - r - 1 >= 0) s -= A[y * w + x - r - 1]; if (x >= 0) B[y * w + x] = s / n; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += B[(y + r) * w + x]; if (y - r - 1 >= 0) s -= B[(y - r - 1) * w + x]; if (y >= 0) A[y * w + x] = s / n; } } };
  const path = (q, P) => { q.beginPath(); P.forEach((p, i) => i ? p.length > 2 ? q.quadraticCurveTo(...p) : q.lineTo(...p) : q.moveTo(...p)); q.closePath(); };
  // 把一塊輪廓吹成立體的，再打光。sc 是鱗片大小，0 就是光滑
  const puff = (L, P, col, R, sc = 0, gl = .35) => {
    R = max(2, Math.round(R * K)); sc *= K; const fn = typeof col === 'function'; // col 可以是函式：每一點自己決定顏色
    const xs = P.flatMap(p => p.filter((_, i) => i % 2 === 0)), ys = P.flatMap(p => p.filter((_, i) => i % 2)), T = layer(min(...xs) - 4, min(...ys) - 4, max(...xs) - min(...xs) + 8, max(...ys) - min(...ys) + 8); path(T.q, P); T.q.fillStyle = '#fff'; T.q.fill(); const w = T.w, h = T.h, im = T.q.getImageData(0, 0, w, h), D = im.data, A = new Float32Array(w * h); for (let i = 0; i < A.length; i++) A[i] = D[i * 4 + 3] / 255; blur(A, w, h, R); blur(A, w, h, R); blur(A, w, h, max(1, R >> 1));
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!D[i * 4 + 3]) continue; let nx = (A[i - 1] - A[i + 1]) * R * 2.1, ny = (A[i - w] - A[i + w]) * R * 2.1, k = 1, v = 1; if (sc) { const o = floor(y / sc / .8), fx = fr(x / sc + (o & 1) * .5) - .5, fy = y / sc / .8 - o - .5; nx += fx * .5; ny += fy * .75; if (fx * fx + fy * fy > .2) k = .62; v = .85 + .2 * sin(o * 12.9 + floor(x / sc + (o & 1) * .5) * 78.2); } const C = fn ? col(T.x + x / K, T.y + y / K) : col; lit(nx, ny, .75, C[0] * v, C[1] * v, C[2] * v, gl); k *= .5 + .5 * cl((A[i] - .35) * 3.2); D[i * 4] = O[0] * k; D[i * 4 + 1] = O[1] * k; D[i * 4 + 2] = O[2] * k; }
    T.q.putImageData(im, 0, 0); lay(L.q, T);
  };

  const noise = (x, y) => sin(x * .071 + sin(y * .053) * 2) * sin(y * .067 + sin(x * .041) * 2), SKIN = [60, 86, 114], BELLY = [212, 225, 234], tone = (u, x, y) => { const v = .94 + .06 * noise(x * 2.3, y * 2.1); return [0, 1, 2].map(i => mix(SKIN[i], BELLY[i], u) * v); };
  const walk = P => { const R = [P[0].slice()]; for (let i = 1; i < P.length; i++) { const a = R[R.length - 1], p = P[i], e = p.slice(-2), c = p.length > 2 ? p : [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2]; for (let k = 1; k <= 24; k++) { const u = k / 24, w = 1 - u; R.push([w * w * a[0] + 2 * w * u * c[0] + u * u * e[0], w * w * a[1] + 2 * w * u * c[1] + u * u * e[1]]); } } return R; };
  const grow = (P, k, cx, cy) => P.map(p => p.map((v, i) => i % 2 ? cy + (v - cy) * k : cx + (v - cx) * k));
  const tooth = (q, x, y, dx, dy, l, w) => { const nx = -dy, ny = dx, tx = x + dx * l, ty = y + dy * l, k = q.createLinearGradient(x, y, tx, ty); k.addColorStop(0, '#a8a4a8'); k.addColorStop(.3, '#e8ecec'); k.addColorStop(1, '#ffffff'); q.beginPath(); q.moveTo(x + nx * w, y + ny * w); q.quadraticCurveTo(x + nx * w * .45 + dx * l * .5, y + ny * w * .45 + dy * l * .5, tx, ty); q.quadraticCurveTo(x - nx * w * .45 + dx * l * .5, y - ny * w * .45 + dy * l * .5, x - nx * w, y - ny * w); q.closePath(); q.fillStyle = k; q.fill(); q.strokeStyle = 'rgba(24,30,44,.55)'; q.lineWidth = 1.4; q.stroke(); q.beginPath(); q.moveTo(x - nx * w * .2, y - ny * w * .2); q.lineTo(tx, ty); q.lineTo(x - nx * w * .9, y - ny * w * .9); q.fillStyle = 'rgba(60,80,104,.28)'; q.fill(); };
  const eye = (q, x, y, r, a = 0) => { q.fillStyle = 'rgba(20,32,48,.55)'; q.beginPath(); q.ellipse(x, y, r * 1.35, r * 1.25, a, 0, TAU); q.fill(); q.fillStyle = '#05070c'; q.beginPath(); q.ellipse(x, y, r, r * 1.05, a, 0, TAU); q.fill(); q.fillStyle = 'rgba(200,235,255,.9)'; q.beginPath(); q.arc(x - r * .3, y - r * .4, r * .22, 0, TAU); q.fill(); };
  const line = (q, P, c, w) => { q.strokeStyle = c; q.lineWidth = w; q.lineCap = 'round'; q.beginPath(); P.forEach((p, i) => i ? p.length > 2 ? q.quadraticCurveTo(...p) : q.lineTo(...p) : q.moveTo(...p)); q.stroke(); };

  // ---------- 正面：張大嘴衝過來。喉嚨在原點 ----------
  const MOUTH = [[-138, -120], [-110, -192, 0, -198], [115, -192, 142, -118], [198, 40, 170, 170], [130, 284, 8, 292], [-126, 286, -167, 165], [-197, 40, -138, -120]];
  const maw = () => {
    const L = layer(-560, -480, 1330, 1040), q = L.q, fin = (x, y) => tone(cl(.55 - (y - 260) / 360), x, y);
    puff(L, [[596, 108], [660, 30, 730, -110], [738, 50, 694, 112], [706, 190, 748, 300], [650, 214, 596, 128]], (x, y) => tone(.28, x, y), 9, 0, .2); tube(L, spine([[640, 116, 18], [540, 112, 38], [400, 92, 88], [240, 62, 150], [90, 50, 196]]), 'shark');
    puff(L, [[250, -76], [300, -150, 372, -178], [356, -110, 380, -40], [300, -30, 250, -76]], SKIN, 8, 0, .2);
    puff(L, [[-120, 236], [-300, 310, -500, 520], [-330, 456, -40, 334]], fin, 10, 0, .15); puff(L, [[140, 226], [350, 310, 540, 520], [370, 456, 60, 334]], fin, 10, 0, .15);
    puff(L, [[-6, -462], [92, -446, 138, -332], [186, -232, 208, -90], [246, 60, 220, 196], [184, 338, 16, 350], [-152, 344, -206, 200], [-240, 60, -208, -90], [-182, -240, -142, -337], [-98, -446, -6, -462]], (x, y) => { const s = 10 * sin(x * .06) + 9 * noise(x, y) * 2, top = cl((-352 - y + s) / 46), side = cl((abs(x) - 172 - (y + 300) * .05 + s * .6) / 26) * cl((190 - y) / 150), sp = 0; return tone(1 - max(top, side, sp), x, y); }, 34, 0, .22);
    for (const [k, a] of [[1.2, .2], [1.13, .26]]) line(q, walk(grow(MOUTH, k, 0, 40)).filter(p => p[1] < 120), `rgba(48,72,98,${a})`, 3); for (const s of [-1, 1]) { line(q, [[s * 92, -262], [s * 130, -230, s * 152, -170]], 'rgba(48,72,98,.3)', 3); line(q, [[s * 50, -372], [s * 66, -366, s * 72, -346]], 'rgba(14,22,36,.7)', 6); eye(q, s * 156, -248, 15, s * .3); }
    puff(L, grow(MOUTH, 1.09, 0, 46), (x, y) => { const v = .9 + .1 * sin(x * .3 + y * .24); return [190 * v, 150 * v, 162 * v]; }, 12, 0, .4);
    path(q, MOUTH); q.save(); q.clip(); const k = q.createRadialGradient(0, -30, 20, 0, 40, 262); k.addColorStop(0, '#01040a'); k.addColorStop(.5, '#0a1522'); k.addColorStop(.82, '#3c2a38'); k.addColorStop(1, '#7a525e'); q.fillStyle = k; q.fillRect(-300, -300, 600, 700); for (let i = 0; i < 6; i++) line(q, [[-120 + i * 9, -128 + i * 13], [0, -196 + i * 26, 120 - i * 9, -128 + i * 13]], `rgba(190,150,164,${.2 - i * .028})`, 5);
    puff(L, [[-128, 150], [-60, 62, 4, 62], [80, 62, 134, 146], [130, 262, 6, 280], [-122, 264, -128, 150]], (x, y) => { const v = cl((y - 40) / 170) * .85 + .15, w = .92 + .08 * noise(x * 6, y * 6); return [128 * v * w, 120 * v * w, 138 * v * w]; }, 22, 8, .2); q.restore();
    const M = walk(MOUTH), row = (inset, k, up) => { let d = 1e9, last = null; for (const p of M) { if (up ? p[1] > -30 : p[1] < 96) { last = null; d = 1e9; continue; } if (last) d += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; const c = 1 - abs(p[0]) / 190, l = (up ? 26 + 32 * c : 28 + 28 * c) * k, gap = l * .62; if (d < gap) continue; d = 0; let dx = -p[0] * (up ? .3 : .35), dy = up ? 150 : -170; const n = Math.hypot(dx, dy); dx /= n; dy /= n; tooth(q, p[0] * (1 - inset), p[1] - (p[1] - 40) * inset, dx, dy, l, l * .33); } };
    row(.14, .7, false); row(.1, .62, true); row(-.01, 1, true); row(-.01, 1, false); return L;
  };
  // ---------- 側面：繞在人後面，頭朝左 ----------
  const SP = [[505, 200, 18], [528, 90, 36], [478, -50, 72], [345, -150, 104], [160, -196, 124], [-40, -200, 124], [-210, -172, 108], [-335, -128, 84], [-425, -92, 50], [-482, -68, 15]], HINGE = [-306, -62], TAIL = [505, 192];
  const at = (S, i, c, d = 0) => { const p = S.reduce((a, b) => abs(b.i - i) < abs(a.i - i) ? b : a); return [p.x + p.ty * c * p.r + p.tx * d, p.y - p.tx * c * p.r + p.ty * d]; };
  const body = () => {
    const L = layer(-520, -500, 1130, 740), q = L.q, S = spine(SP); puff(L, [[232, -262], [176, -330, 222, -478], [110, -440, 14, -292], [110, -250, 232, -262]], (x, y) => tone(cl((y + 300) / 200) * .1, x, y), 12, 0, .25); puff(L, [[500, -120], [540, -150, 585, -142], [548, -104, 548, -60], [510, -70, 500, -120]], SKIN, 7, 0, .2);
    puff(L, [[-60, -112], [30, -20, 190, 40], [120, -60, 60, -110]], (x, y) => tone(.12, x, y).map(v => v * .7), 9, 0, .1); tube(L, S, 'shark');
    for (let j = 0; j < 5; j++) { const i = 5.72 + j * .17, P = [-.3, 0, .3, .62].map((c, k) => at(S, i, c, [0, -9, -10, 2][k])); line(q, [P[0], [...P[1], ...P[2]], P[3]], 'rgba(18,30,46,.8)', 5); line(q, [P[0], [...P[1], ...P[2]], P[3]].map(p => p.map((v, n) => n % 2 ? v : v + 5)), 'rgba(226,240,250,.35)', 2.5); }
    path(q, [[-446, -54], [-390, -78, -304, -82], [-284, -50, -330, -20], [-370, 8, -420, 22], [-404, -10, -446, -54]]); const k = q.createLinearGradient(-440, 0, -300, -60); k.addColorStop(0, '#7a4a56'); k.addColorStop(1, '#14080e'); q.fillStyle = k; q.fill(); line(q, [[-448, -54], [-392, -80, -304, -84]], 'rgba(196,150,162,.95)', 6);
    for (let j = 0; j < 9; j++) { const u = j / 8; tooth(q, mix(-440, -322, u), mix(-55, -80, Math.sqrt(u)), .1, 1, 25 - 12 * u, 7.5 - 3 * u); }
    eye(q, ...at(S, 7.62, -.12), 11); line(q, [at(S, 8.55, -.1), at(S, 8.45, .18)], 'rgba(14,22,36,.8)', 5); line(q, [[-300, -92], [-280, -74, -284, -50]], 'rgba(40,62,88,.5)', 4);
    puff(L, [[-176, -118], [-262, -10, -318, 170], [-190, 104, -58, -78], [-110, -130, -176, -118]], (x, y) => tone(cl(.3 - (y + 60) / 500), x, y), 12, 0, .25); return L;
  };
  const jaw = () => { const L = layer(-460, -110, 220, 180), q = L.q; for (let j = 0; j < 8; j++) { const u = j / 7; tooth(q, mix(-414, -330, u), mix(12, -46, u), -.12, -1, 23 - 10 * u, 7 - 2.6 * u); } puff(L, [[-304, -84], [-340, -34, -420, 4], [-440, 20, -418, 36], [-330, 34, -236, -50], [-244, -92, -304, -84]], (x, y) => tone(cl(.45 + (y + 70) / 110), x, y), 12, 0, .12); line(q, [[-318, -58], [-352, -26, -408, -1]], 'rgba(196,150,162,.9)', 4); return L; };
  const fluke = () => { const L = layer(300, 130, 420, 240); puff(L, [[484, 168], [470, 250, 322, 336], [430, 312, 506, 268], [580, 316, 704, 348], [566, 250, 528, 168], [505, 150, 484, 168]], (x, y) => tone(.1 + .12 * noise(x, y), x, y), 10, 0, .25); return L; };
  const P = {}, MK = { maw, body, jaw, fluke }, make = k => { const L = MK[k](), c = G.cv(L.w, L.h); c.getContext('2d').drawImage(L.c, 0, 0); L.c = c; L.q = null; return P[k] = L; }, /* 畫的時候要一直讀點，圖會留在一般記憶體；畫好轉存一份給顯示卡，每格才不用重傳 */ need = () => { for (const k in MK) P[k] || make(k); return P; };
  // 先在空檔一塊一塊畫好，抽到時才不會頓
  const warm = () => { const k = Object.keys(MK).find(k => !P[k]); if (k) { make(k); setTimeout(warm, 60); } };

  // ---------- 動作 ----------
  // 衝過來：u 從 0 到 1，最後整個畫面都在牠嘴裡
  const rush = (g, u, t) => { need(); const s = .13 * Math.pow(56, u * u * .85 + u * .15), e = 1 - out(u * 1.15); g.save(); g.imageSmoothingQuality = 'high'; g.globalAlpha = cl(u * 5); g.translate(e * 330 + sin(t * 9) * 9 * (1 - u), e * 170); g.rotate(sin(t * 5) * .06 * (1 - u)); g.scale(s, s); g.translate(0, 20 - 60 * u); lay(g, P.maw); g.restore(); };
  const wave = (x, t) => sin(x * .0062 - t * 4.2) * mix(3, 20, cl((x + 420) / 900));
  const behind = (g, v, t) => {
    need(); const e = 1 - out(v / .95); g.save(); g.imageSmoothingQuality = 'high'; g.translate(e * 1150, e * 260 + sin(t * 1.3) * 6); g.rotate(e * .35); const put = (L, x, y, a) => { g.save(); g.translate(x, y + wave(x, t)); g.rotate(a); g.translate(-x, -y); lay(g, L); g.restore(); }; put(P.fluke, ...TAIL, sin(t * 4.2 - 3.6) * .2);
    const L = P.body, n = 48, w = Math.ceil(L.w / n); for (let i = 0; i < n; i++) { const x = i * w, k = min(w + 1, L.w - x), X = L.x + x / K; if (k > 0) g.drawImage(L.c, x, 0, k, L.h, X, L.y + wave(X, t), k / K, L.h / K); } put(P.jaw, ...HINGE, .1 + sin(t * 3.4) * .11); g.restore();
  };
  return { warm, need, rush, behind, P };
})();
