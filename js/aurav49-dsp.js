'use strict';
// AURA S13-R1 音色。逐個取樣點合成，全部原創、固定種子、沒有外來素材、沒有旋律走向。
// 四種材質：絲綢（很多條各自起伏的細頻帶）、玻璃（成對微微錯開的共鳴，會自己閃動）、皮革、鞋底。整個函式丟到背景執行緒算，不卡畫面
window.AURA_DSP = function (sr, D) {
  const { PI, sin, cos, exp, pow, min, max, abs, sqrt, tan, floor } = Math, TAU = PI * 2, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const tab = (K, c) => t => { const n = K.length; if (t <= K[0][0]) return K[0][c]; if (t >= K[n - 1][0]) return K[n - 1][c]; let i = 1; while (K[i][0] < t) i++; const a = K[i - 1], b = K[i]; return mix(a[c], b[c], sm(a[0], b[0], t)); };
  // 不規則起伏：每秒 hz 個隨機點平滑相連，0～1，不會週期重複
  const wander = (hz, seed) => { const r = rng(seed), P = []; return t => { const x = t * hz, i = floor(x), f = x - i; while (P.length < i + 2) P.push(r()); return mix(P[i], P[i + 1], f * f * (3 - 2 * f)); }; };
  const buf = sec => [new Float32Array(sec * sr | 0), new Float32Array(sec * sr | 0)], CR = 32;
  // 帶通：中心頻率可以邊走邊變
  const band = (r, q) => { let a = 0, b = 0, g = 0, k = 1 / q, d = 1; return { f(hz) { g = tan(PI * min(.45, hz / sr)); d = 1 / (1 + g * (g + k)); }, run() { const x = r() * 2 - 1, v1 = (a + g * (x - b)) * d, v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return v1 * k; } }; };
  const put = (o, i, v, pan) => { const n = o[0].length; if (i < 0 || i >= n) return; const p = (cl(pan, -1, 1) + 1) * PI / 4; o[0][i] += v * cos(p); o[1][i] += v * sin(p); };
  // 一束細頻帶：amp(t,j,chan)、hz(t,j)、pan(t,j) 都是時間的函式
  const bundle = (o, t0, dur, seed, N, q, hz, amp, pan) => { const n = dur * sr | 0, i0 = t0 * sr | 0; for (let j = 0; j < N; j++) { const b = band(rng(seed + j * 131), typeof q === 'function' ? q(j) : q); let a0 = 0, p0 = 0, p1 = 0, a1 = 0; for (let i = 0; i < n; i++) { if (i % CR === 0) { const t = i / sr; b.f(hz(t, j)); a0 = a1; p0 = p1; a1 = amp(t, j); p1 = pan(t, j); if (!i) { a0 = a1; p0 = p1; } } const k = (i % CR) / CR, v = b.run() * mix(a0, a1, k); if (v) put(o, i0 + i, v, mix(p0, p1, k)); } } };
  // 玻璃共鳴：每個模態是兩個差 0.5～2.5 Hz 的音，分在左右，會自然閃動；att 起音、dec 衰減秒數
  const mode = (o, t0, f, a, dec, att, pan, w, r) => { const n = min(o[0].length - (t0 * sr | 0), dec * 6.9 * sr | 0), i0 = t0 * sr | 0, sp = .5 + r() * 2, p1 = r() * TAU, p2 = r() * TAU; if (f > sr * .45) return; for (const [df, ph, pp, aa] of w ? [[-sp / 2, p1, pan - w, .66], [sp / 2, p2, pan + w, .34]] : [[0, p1, pan, 1]]) { const c = 2 * cos(TAU * (f + df) / sr); let y1 = sin(ph - TAU * (f + df) / sr), y2 = sin(ph - 2 * TAU * (f + df) / sr); const kd = exp(-1 / (dec * sr)), ka = exp(-1 / (att * sr)); let e = 1, u = 1; const P = (cl(pp, -1, 1) + 1) * PI / 4, L = cos(P), R = sin(P); for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; e *= kd; u *= ka; const v = y * e * (1 - u) * a * aa; o[0][i0 + i] += v * L; o[1][i0 + i] += v * R; } } };
  // 被敲的晶體：不成整數倍的模態＋極短的接觸聲＋幾片晚一點點的碎面反光
  const RAT = [1, 1.492, 2.083, 2.757, 3.318, 4.241, 5.127, 6.382, 7.71];
  const crystal = (o, t0, { f, amp, dec, bright, att = .0006, pan = 0, w = .25, seed, tink = .3, shards = 3, tilt }) => { const r = rng(seed); RAT.forEach((q, i) => { const b = tilt ? tilt[i] : exp(-i * (1.05 - bright)); mode(o, t0, f * q * (1 + (r() - .5) * .012), amp * b, dec * pow(q, -.75) * (.8 + r() * .4), att, pan + (r() - .5) * w * .5, w, r); }); for (let s = 0; s < shards; s++) mode(o, t0 + .006 + r() * .05, f * (3.1 + r() * 4.2), amp * .16 * (.5 + bright), .05 + r() * .12, .0008, pan + (r() - .5) * 2 * w, .1, r); { const ww = Array.from({ length: 8 }, (_, j) => wander(70 + j * 17, seed + 60 + j)), L = .05 + .13 * bright; bundle(o, t0, L * 5, seed + 90, 8, 5, (t, j) => 3300 + j * (420 + 420 * bright), (t, j) => amp * (.30 + .55 * bright) * min(1, t / .0008) * exp(-t / L) * pow(ww[j](t), 2), (t, j) => pan + ((j * 3 % 8) / 3.5 - 1) * w * (1 + bright)); } if (tink) { const b1 = band(r, 1.1); b1.f(5200 + bright * 2600); for (let i = 0; i < .012 * sr; i++) put(o, (t0 * sr | 0) + i, b1.run() * amp * tink * exp(-i / sr / .0014) * min(1, i / sr / .0003), pan); } };
  // 短促雜訊接觸
  const tap = (o, t0, seed, hz, q, a, att, dec, pan = 0) => { const b = band(rng(seed), q); b.f(hz); for (let i = 0, n = (att + dec * 7) * sr; i < n; i++) { const t = i / sr; put(o, (t0 * sr | 0) + i, b.run() * a * (1 - exp(-t / att)) * exp(-t / dec), pan); } };
  // 很稀的空間：八條延遲線互相餵，只拿來收尾
  const space = (o, wet, rt = 1.1, hp = 500) => { const LN = [1123, 1327, 1559, 1747, 1949, 2203, 2423, 2671].map(x => x * sr / 48000 | 0), Z = LN.map(l => new Float32Array(l)), ix = LN.map(() => 0), lp = LN.map(() => 0), G = LN.map(l => pow(10, -3 * l / sr / rt)), n = o[0].length, kh = 1 - exp(-TAU * hp / sr); let hl = 0, hr = 0; for (let i = 0; i < n; i++) { const xl = o[0][i], xr = o[1][i]; hl += (xl - hl) * kh; hr += (xr - hr) * kh; const a = xl - hl, b = xr - hr, v = []; let s = 0; for (let j = 0; j < 8; j++) { v[j] = Z[j][ix[j]]; s += v[j]; } s *= .25; let L = 0, R = 0; for (let j = 0; j < 8; j++) { const y = v[j] - s; lp[j] += (y - lp[j]) * .55; Z[j][ix[j]] = lp[j] * G[j] + (j & 1 ? b : a) * .5; if (++ix[j] >= LN[j]) ix[j] = 0; if (j & 1) R += v[j] * (j & 2 ? 1 : -1); else L += v[j] * (j & 2 ? 1 : -1); } o[0][i] += L * wet; o[1][i] += R * wet; } return o; };
  const level = (o, pk, fade = .03) => { let m = 0; for (const c of o) for (const v of c) m = max(m, abs(v)); const g = pk / (m || 1), n = o[0].length, k = fade * sr | 0; for (const c of o) { for (let i = 0; i < n; i++) c[i] *= g; for (let i = 0; i < k; i++) c[n - 1 - i] *= i / k; } return o; };
  const OUT = {}, GL = [587, 883, 1181, 1767, 2371, 3562, 4750];

  // ---------- 1 極光降臨（演出 2.60～8.25 秒） ----------
  { const t0 = 2.6, dur = 5.7, o = buf(dur), sp = tab(D.極光, 1), cu = tab(D.極光, 2), wi = tab(D.極光, 3), pa = tab(D.極光, 4);
    // 整體：跟光帶速度走，甦醒前退到很小，落地前收乾淨
    const wv = Array.from({ length: 4 }, (_, j) => wander(1.15 + j * .33, 1300 + j)), lap = (t, j) => .22 + 1.25 * pow(wv[j & 3](t), 1.7), env = t => { const T = t + t0; return pow(cl(sp(T)), 1.5) * sm(2.62, 3.5, T) * mix(1, .42, sm(4.3, 5.3, T)) * (1 - sm(7.55, 8.02, T)); };
    const gust = Array.from({ length: 10 }, (_, j) => wander(1.3 + j * .37, 1000 + j)), rus = Array.from({ length: 14 }, (_, j) => wander(17 + j * 3.1, 1100 + j)), slow = Array.from({ length: 14 }, (_, j) => wander(2.2 + j * .21, 1200 + j));
    // 底層：薄氣流。五條寬頻帶左右各一，各吹各的，沒有固定的「呼—」
    bundle(o, 0, dur, 11, 10, .9, (t, j) => [620, 940, 1450, 2250, 3400][j >> 1] * (1 + .25 * sp(t + t0) * (gust[j](t) - .3)), (t, j) => env(t) * lap(t, j >> 1) * pow(gust[j](t), 2) * [.022, .042, .052, .042, .024][j >> 1], (t, j) => pa(t + t0) * .35 + (j & 1 ? 1 : -1) * (.25 + .6 * wi(t + t0)));
    // 中層：絲綢。十四條細頻帶，亮度跟速度、褶皺的顫動跟彎曲
    bundle(o, 0, dur, 21, 14, 11, (t, j) => (2100 + j * 430) * (.78 + .34 * sp(t + t0)) * (1 + .10 * (slow[j](t) - .5)), (t, j) => { const c = cl(cu(t + t0) * 1.4), s = sp(t + t0), x = slow[j](t); return env(t) * lap(t, j) * x * x * x * 1.5 * mix(1, 2.4 * pow(rus[j](t), 2), .6 + .4 * c) * .30 * exp(-j * mix(.24, .09, s)); }, (t, j) => pa(t + t0) * .5 + ((j * 5 % 14) / 6.5 - 1) * (.2 + .7 * wi(t + t0)));
    // 高層：冰晶泛音。氣流吹過玻璃才微微響，偶爾一點碎光；起音都很慢，不會叮叮叫
    bundle(o, 0, dur, 31, 10, j => 260 + j * 30, (t, j) => GL[2 + (j >> 1)] * (1 + (j & 1 ? .0011 : -.0011)), (t, j) => env(t) * pow(gust[9 - j](t * .6), 2) * [3.0, 4.8, 5.4, 4.4, 2.8][j >> 1] * (.5 + .5 * wi(t + t0)), (t, j) => (j & 1 ? .8 : -.8) * wi(t + t0));
    { const r = rng(77); for (let t = .7; t < 4.9; t += .07 + r() * .26) { const a = env(t) * (r() * r()); if (a > .02) mode(o, t, GL[3 + floor(r() * 4)] * (1 + r() * .35), a * .12, .18 + r() * .35, .012, (r() * 2 - 1) * wi(t + t0), .2, r); } }
    OUT.降臨 = level(space(o, .10, 1.2, 700), .24); }

  // ---------- 2 離帶、球遠去、球進手、離指 ----------
  { const o = buf(1.3), w = Array.from({ length: 12 }, (_, j) => wander(24 + j * 5, 2000 + j)); bundle(o, 0, 1.1, 41, 12, 7, (t, j) => (1900 + j * 360) * (1.12 - .42 * sm(0, .7, t)), (t, j) => { const a = cl(t / .006) * exp(-t * 11) + .34 * sm(.03, .16, t) * exp(-max(0, t - .16) * (5 + j * .5)); return a * pow(w[j](t), 2) * exp(-j * .09); }, (t, j) => .1 + ((j * 5 % 12) / 5.5 - 1) * sm(0, .5, t) * .8); const r = rng(43); for (let i = 0; i < 9; i++) mode(o, .05 + r() * .4, 3200 + r() * 3600, .05 * r(), .08 + r() * .2, .006, r() * 2 - 1, .2, r); OUT.離帶 = level(space(o, .10, .9, 900), .20); }
  // 球穿過空氣：薄、帶球皮轉動的起伏，越遠越暗；不是一掃而過
  { const o = buf(1.5), w = Array.from({ length: 10 }, (_, j) => wander(6 + j * 1.3, 2100 + j)); bundle(o, 0, 1.35, 51, 10, 1.7, (t, j) => [700, 980, 1380, 1900, 2700][j >> 1] * mix(1.35, .55, sm(.1, 1.05, t)), (t, j) => sm(0, .14, t) * exp(-max(0, t - .12) * (2.6 + (j >> 1) * .9)) * mix(.5, 1, w[j](t)) * (.72 + .28 * sin(TAU * 3.2 * t + j)) * [.7, 1, 1, .8, .45][j >> 1], (t, j) => (j & 1 ? .5 : -.5) * (1 - .7 * sm(.1, .9, t))); tap(o, 0, 53, 2100, 1.2, .5, .0006, .006); OUT.球遠去 = level(space(o, .09, .9), .20); }
  const leather = (o, t0, a, s, pan = 0) => { tap(o, t0, s, 2350, 1.1, a, .0005, .0052, pan); tap(o, t0 + .0015, s + 1, 1050, 1.0, a * .8, .001, .010, pan); tap(o, t0 + .001, s + 2, 330, 1.2, a * .55, .002, .016, pan); const r = rng(s + 3); for (let i = 0; i < 5; i++) tap(o, t0 + .006 + r() * .026, s + 10 + i, 2600 + r() * 2600, 2.4, a * .22 * r(), .0006, .003, pan); };
  { const o = buf(.35); leather(o, 0, .8, 61); tap(o, .002, 66, 190, 1.1, .8, .004, .030); OUT.掌接 = level(o, .17); }
  { const o = buf(.25), w = wander(60, 2200); bundle(o, 0, .16, 71, 3, 2.2, (t, j) => 1700 + j * 900 + t * 5000, t => sm(0, .05, t) * (1 - sm(.06, .15, t)) * w(t), () => 0); OUT.離指 = level(o, .045); }

  // ---------- 3 落地：前掌先碰、鞋底再貼平 ----------
  const sole = (o, t0, a, s, pan) => { tap(o, t0, s, 2700, 1.0, a * .34, .0004, .0022, pan); tap(o, t0 + .0008, s + 1, 980, .8, a * .95, .0012, .0105, pan); tap(o, t0 + .002, s + 2, 430, .9, a * 1.05, .003, .024, pan); tap(o, t0 + .003, s + 3, 185, 1.0, a * 1.25, .005, .040, pan); };
  const foot = (o, a, s, pan, tail) => { sole(o, 0, a * .72, s, pan); sole(o, .0165, a, s + 10, pan + .04); const r = rng(s + 20), w = Array.from({ length: 6 }, (_, j) => wander(30 + j * 7, s + 30 + j)); bundle(o, .02, .14, s + 40, 4, 3, (t, j) => 1900 + j * 520 - t * 2500, (t, j) => a * .10 * sm(0, .03, t) * (1 - sm(.05, .14, t)) * w[j](t), () => pan); // 鞋底微微扭一下
    bundle(o, .03, .75, s + 50, 6, 1.6, (t, j) => [620, 1050, 1750][j >> 1] * (1 - .25 * t), (t, j) => a * tail * sm(0, .07, t) * exp(-t * 6.5) * (.5 + .5 * w[j](t * .2)), (t, j) => (j & 1 ? 1 : -1) * sm(0, .35, t) * .95); for (let i = 0; i < 5; i++) mode(o, .06 + r() * .22, GL[3 + floor(r() * 3)], a * tail * .10 * r(), .15 + r() * .25, .02, (r() * 2 - 1) * .8, .2, r); };
  { const o = buf(1.3); foot(o, 1, 200, -.04, .075); OUT.落腳 = level(space(o, .07, 1.0, 600), .44); }
  { const o = buf(1.0); foot(o, .8, 300, .1, .05); OUT.補點 = level(space(o, .05, .8, 600), .19); }

  // ---------- 4 指尖：皮革輕點，接著旋轉 ----------
  { const o = buf(.3); leather(o, 0, 1, 81); OUT.指尖 = level(o, .22); }
  { const t0 = 10.2, dur = 6.8, o = buf(dur), n = dur * sr | 0, rps = tab(D.轉速, 1), r = rng(91), B = [band(rng(92), 1.5), band(rng(93), 1.8), band(rng(94), 1.2)], lv = tab([[10.2, 0], [10.42, 1], [10.9, .72], [11.35, .5], [11.60, .05], [11.76, .05], [12.1, .42], [13.0, .30], [13.5, .20], [14.0, .14], [14.9, .20], [15.8, .22], [17, 0]], 1), w1 = wander(1.7, 95), w2 = wander(9, 96), w3 = wander(.9, 97);
    // 真的照轉速累加角度：一圈有八道不等距的紋，每道每圈輕重都不同；之間是很細的擦動
    const SEAM = [.03, .17, .245, .41, .52, .66, .79, .915], amp = []; let ph = 0, last = -1, e = 0, tgt = 0; for (let i = 0; i < n; i++) { const t = i / sr; if (i % CR === 0) { const T = t + t0; ph += rps(T) * CR / sr; const k = floor(ph) * 8 + SEAM.filter(s => ph % 1 >= s).length; if (k !== last) { last = k; tgt = .25 + .75 * r() * r(); } e += (tgt - e) * .05; tgt *= .988; const v = rps(T) / 3; amp[0] = lv(T) * (.55 + .45 * w1(t)) * (.55 + .6 * e) * (.8 + .2 * w2(t)); B[0].f(2300 * v * (1 + .12 * w3(t))); B[1].f(3900 * v * (1 + .10 * w1(t))); B[2].f(820 * v); } const a = amp[0], x = B[0].run() * .6 + B[1].run() * .34 * (.5 + e) + B[2].run() * .30; put(o, i, x * a, -.24 + .05 * sin(ph * TAU)); }
    OUT.轉球 = level(o, .034, .3); }

  // ---------- 5 極光愛心（演出 10.60～17.2 秒） ----------
  { const t0 = 10.6, dur = 6.7, o = buf(dur), Lt = tab(D.愛心光量, 1);
    const g1 = Array.from({ length: 10 }, (_, j) => wander(1.6 + j * .4, 3000 + j)), ru = Array.from({ length: 16 }, (_, j) => wander(14 + j * 2.7, 3100 + j)), sl = Array.from({ length: 16 }, (_, j) => wander(1.9 + j * .17, 3200 + j));
    // 收束 10.60～11.60：聲場越縮越小、越細，最後停住。留白 11.60～11.76
    const inn = t => { const T = t + t0; return sm(10.6, 10.9, T) * (1 - .55 * sm(10.95, 11.5, T)) * (1 - sm(11.53, 11.61, T)); }, W0 = t => 1 - .97 * sm(10.75, 11.45, t + t0);
    bundle(o, 0, 1.05, 101, 10, 2.4, (t, j) => mix([800, 1250, 2000, 3100, 4600][j >> 1], 2300, .6 * sm(10.8, 11.5, t + t0)), (t, j) => inn(t) * pow(g1[j](t), 1.6) * .10, (t, j) => (j & 1 ? .95 : -.95) * W0(t)); bundle(o, 0, 1.05, 111, 6, 300, (t, j) => GL[3 + (j >> 1)] * (1 + (j & 1 ? .0012 : -.0012)), (t, j) => inn(t) * [1.5, 1.7, 1.3][j >> 1] * g1[j](t), (t, j) => (j & 1 ? .8 : -.8) * W0(t));
    // 展開 11.76 起：兩股從正中間往左右走，音色一層一層亮起來，跟愛心的光量走
    const q = t => pow(cl(max(3.6, Lt(t + t0)) / 26), .8) * sm(11.745, 11.80, t + t0), body = t => { const T = t + t0; return q(t) * mix(1, .13, sm(13.50, 13.96, T)) * mix(1, .30, sm(14.30, 14.44, T)) * (1 + 1.6 * sm(15.0, 15.7, T)) * (1 - sm(15.2, 17.1, T)); }, W = t => sm(11.78, 13.25, t + t0), s0 = 1.13, d2 = dur - s0;
    bundle(o, s0, d2, 121, 10, 1.5, (t, j) => [760, 1180, 1850, 2800, 4300][j >> 1] * (.8 + .35 * q(t + s0)), (t, j) => body(t + s0) * pow(g1[j](t + s0), 1.8) * [.032, .055, .066, .055, .032][j >> 1], (t, j) => (j & 1 ? 1 : -1) * W(t + s0) * .92);
    bundle(o, s0, d2, 131, 16, 11, (t, j) => (2300 + (j >> 1) * 720) * (.85 + .25 * q(t + s0)) * (1 + .08 * (sl[j](t + s0) - .5)), (t, j) => body(t + s0) * pow(sl[j](t + s0), 2) * (.45 + 1.1 * pow(ru[j](t + s0), 2)) * .24 * exp(-(j >> 1) * .17), (t, j) => (j & 1 ? 1 : -1) * W(t + s0) * (.5 + .06 * (j >> 1)));
    // 玻璃：左股與右股各有自己的共鳴，低的先醒，高的後到
    bundle(o, s0, d2, 141, 14, j => 240 + j * 26, (t, j) => GL[j >> 1] * (1 + (j & 1 ? .0010 : -.0010)), (t, j) => { const T = t + s0 + t0, k = j >> 1; return body(t + s0) * mix(.12, 1, sm(11.76 + k * .10, 12.25 + k * .12, T)) * [.45, .95, 1.7, 2.5, 2.9, 2.5, 1.8][k] * (.45 + .75 * g1[j % 10](t * .7 + 1)); }, (t, j) => ((j >> 1) & 1 ? 1 : -1) * W(t + s0) * .7 + (j & 1 ? .15 : -.15));
    // 閉合 13.12→13.36：整片玻璃慢慢盛開，不是敲一下；之後細碎的光往兩側散
    { const r = rng(151); GL.forEach((f, i) => mode(o, 13.10 - t0, f * (1 + (r() - .5) * .006), [.018, .034, .055, .065, .062, .045, .028][i], .26 * pow(f / 587, -.2), .105, (i & 1 ? .45 : -.45), .35, r)); for (let i = 0; i < 34; i++) { const t = 12.5 + pow(r(), .8) * 1.5, k = cl((t - 12.4) / 1.3); mode(o, t - t0, 3000 + r() * 4600, .034 * r() * (1 - .7 * sm(13.6, 14, t)), .12 + r() * .35, .010, (r() < .5 ? -1 : 1) * k * (.4 + .6 * r()), .15, r); } }
    // 末星前收一口氣；空間尾韻很少
    OUT.愛心 = level(space(o, .09, 1.0, 700), .30, .2); }

  // ---------- 6 五星 ----------
  // 前四顆：同一塊晶體的不同切面。主共鳴換位置、越來越亮、留得越來越久，疊起來是期待，不是音階
  const TL = [[.60, .30, .85, .34, .24, .12, .05, 0, 0], [.34, .80, .36, .75, .32, .26, .15, .05, 0], [.46, .26, .78, .38, .72, .42, .32, .16, .07], [.36, .52, .44, .68, .52, .64, .48, .34, .20]];
  [[1310, .20, .20, -.34, .30], [1190, .40, .27, -.17, .36], [1395, .62, .35, .02, .42], [1260, .85, .48, .18, .50]].forEach(([f, br, dec, pan, tk], i) => { const o = buf(1.5); crystal(o, 0, { f, amp: 1, dec, bright: br, pan, w: .14 + i * .06, seed: 400 + i * 7, tink: tk, shards: 4 + i * 3, tilt: TL[i], att: [.0016, .0012, .0009, .0007][i] }); OUT['星' + (i + 1)] = level(space(o, .07 + i * .012, .9 + i * .12), [.17, .19, .21, .24][i]); });
  // 末星：清楚的晶體瞬態 → 四顆的共鳴一起回來 → 低處穩穩托住 → 光澤往外散 → 自然消失
  { const o = buf(3.4), r = rng(500);
    for (let i = 0; i < 7; i++) mode(o, 0, 3400 + i * 870 + r() * 300, .40 * exp(-i * .16), .028 + r() * .05, .0003, (r() - .5) * .7, .2, r); tap(o, 0, 501, 6200, 1.0, .9, .0002, .0022);
    [[883, .10, .80], [1181, .20, .85], [1767, .32, .78], [2371, .36, .66], [2960, .24, .52], [3562, .30, .50], [4750, .22, .38], [6210, .15, .28], [7930, .09, .20]].forEach(([f, a, d], i) => mode(o, 0, f * (1 + (r() - .5) * .004), a * .62, d, i < 1 ? .008 : .0007, (i & 1 ? .32 : -.32), .4, r));
    for (const [f, a, d] of [[147, .30, .30], [196, .17, .24], [311, .10, .16]]) mode(o, .002, f, a * .62, d, .014, 0, .05, r);
    // 14.72 五星齊亮：0.22 秒後第二層緩緩打開，左右展到最寬
    [[1767, .10], [2371, .17], [3562, .19], [4750, .15], [6210, .10]].forEach(([f, a], i) => mode(o, .15, f * 1.0022, a * .6, .60 - i * .06, .045, (i & 1 ? .85 : -.85), .12, r));
    for (let i = 0; i < 46; i++) { const u = pow(r(), 1.5), t = .03 + u * 1.25; mode(o, t, 3900 + r() * 5600, .15 * (1 - u * .75) * (.3 + .7 * r()), .07 + r() * .30, .003 + u * .01, (r() < .5 ? -1 : 1) * cl(.15 + u * 1.5) * (.5 + .5 * r()), .1, r); }
    const w = Array.from({ length: 8 }, (_, j) => wander(20 + j * 4, 510 + j)); bundle(o, .03, 1.3, 520, 8, 3.5, (t, j) => 4200 + (j >> 1) * 1050, (t, j) => .26 * sm(0, .2, t) * exp(-t * 3.4) * (.4 + .6 * w[j](t)), (t, j) => (j & 1 ? 1 : -1) * sm(0, .5, t));
    { const ww = Array.from({ length: 10 }, (_, j) => wander(80 + j * 15, 530 + j)); bundle(o, 0, .5, 540, 10, 5, (t, j) => 3500 + j * 720, (t, j) => .55 * min(1, t / .0005) * exp(-t / .075) * pow(ww[j](t), 2), (t, j) => ((j * 3 % 10) / 4.5 - 1) * (.3 + 3 * t)); } OUT.末星 = level(space(o, .11, 1.4), .44, .25); }
  return OUT;
};
