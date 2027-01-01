'use strict';
// RUIKA 冰霜套裝：冰冠、霜花鏡框、冰晶之翼、冰刃戰靴。每一片冰都是有切面的立體晶柱，用 goods.js 的寶石、金屬、發光材質。只改外觀
// 座標是站姿的公尺：頭中心 y 1.655、臉在 +z；腳的中心 x .098。商品和價格在 wear.js
{
  const { sin: S, cos: C, PI, hypot: H } = Math, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = a => { const l = H(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  // 顏色：0 冰白 1 淺冰 2 冰藍 3 深冰 4 銀 5 發光 6 紫晶
  const PAL = [['#f2fbff', 15, .95], ['#bfeaff', 15, .95], ['#6cc4ff', 15, .95], ['#2f6fe0', 15, .9], ['#dfe9f8', 14, 1.05], ['#8fe4ff', 17, 1.5], ['#9a86ff', 15, .95]];
  const mk = (f, pal = PAL) => { const P = [], N = [], Q = [], A = [], I = [];
    const tri = (a, b, c, s, o, k) => { let n = nrm(crs(sub(b, a), sub(c, a))); const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]; if (dot(n, sub(m, o)) < 0) { [b, c] = [c, b]; n = [-n[0], -n[1], -n[2]]; } for (const [p, u] of [[a, k[0]], [b, k[1]], [c, k[2]]]) { I.push(P.length / 3); P.push(...p); N.push(...n); Q.push(s); A.push(u); } };
    const T = {
      // 晶柱：p 根部、d 方向、L 長、r 粗、s 顏色；f 壓扁的方向和倍率，n 幾面，g 最粗的位置
      cry(p, d, L, r, s, { n = 6, f, fk = .4, g = .3, tip = .72, tw = 0, k0 = .62 } = {}) {
        d = nrm(d); const v = nrm(f ? sub(f, d.map(x => x * dot(f, d))) : crs(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), u = crs(d, v), R = [[0, .5, k0], [g, 1, .85], [tip, .72, 1]], ring = R.map(([h, q]) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2 + tw + h * .5, x = C(a) * r * q, y = S(a) * r * q * (f ? fk : 1); return add(add(add(p, d, h * L), u, x), v, y); })), end = add(p, d, L);
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (let q = 0; q < 2; q++) { const o = add(p, d, L * (R[q][0] + R[q + 1][0]) / 2), a = ring[q][i], b = ring[q][j], c = ring[q + 1][i], e = ring[q + 1][j]; tri(a, b, c, s, o, [R[q][2], R[q][2], R[q + 1][2]]); tri(b, e, c, s, o, [R[q][2], R[q + 1][2], R[q + 1][2]]); } tri(ring[2][i], ring[2][j], end, s, add(p, d, L * .8), [1, 1, 1.1]); tri(ring[0][i], ring[0][j], p, s, add(p, d, L * .3), [k0, k0, k0]); } },
      bar(a, b, r, s, n = 5) { const d = nrm(sub(b, a)), v = nrm(crs(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), u = crs(d, v), q = p => Array.from({ length: n }, (_, i) => add(add(p, u, C(i / n * PI * 2) * r), v, S(i / n * PI * 2) * r)), x = q(a), y = q(b), o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(x[i], x[j], y[i], s, o, [1, 1, 1]); tri(x[j], y[j], y[i], s, o, [1, 1, 1]); } },
      band(A, B, s, o) { const n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], B[i], s, o, [1, 1, 1]); tri(A[j], B[j], B[i], s, o, [1, 1, 1]); } },
      line(L, r, s, close, n) { for (let i = 0; i < L.length - (close ? 0 : 1); i++) T.bar(L[i], L[(i + 1) % L.length], r, s, n); },
      gem(p, r, s, z = [0, 0, 1], k = .7) { z = nrm(z); T.cry(add(p, z, -r * k * .5), z, r * k * 1.5, r, s, { g: .3, tip: .62, k0: .8 }); },
      // 六角雪花：x、y 是雪花平面的兩個方向
      flake(p, x, y, R, r, s, c) { x = nrm(x); y = nrm(y); const at = (a, l) => add(add(p, x, S(a) * l), y, C(a) * l), z = crs(x, y); for (let i = 0; i < 6; i++) { const a = i * PI / 3; T.cry(at(a, R * .12), sub(at(a, 1), p), R * .88, r, s, { n: 4, g: .5, k0: .9 }); for (const [l, m] of [[.42, .34], [.66, .22]]) for (const e of [-1, 1]) T.cry(at(a, R * l), sub(at(a + e * PI / 3, 1), p), R * m, r * .75, s, { n: 4, g: .3, k0: .9 }); } T.gem(p, R * .2, c, z); }
    }; f(T); return { n: P.length / 3, pal, P: new Float32Array(P), N: new Float32Array(N), S: new Uint8Array(Q), A: new Float32Array(A), I: new Uint16Array(I) }; };
  const HY = 1.655, X = G.goods.gen = {
    // 冰冠：前高後低的一圈，正中一朵雪花，七大十二小的冰柱往外開
    icrown: () => mk(T => { const at = (a, y, k = 1) => [S(a) * .128 * k, HY + .088 + y - .03 * (1 - C(a)) / 2, C(a) * .136 * k - .004], B = Array.from({ length: 36 }, (_, i) => i / 36 * PI * 2);
      T.line(B.map(a => at(a, 0)), .0055, 4, 1, 6); T.line(B.map(a => at(a, .022, 1.02)), .0035, 4, 1, 5); B.forEach((a, i) => { if (i % 2) T.gem(at(a, .011, 1.02), .0062, i % 4 === 1 ? 2 : 0, [S(a), 0, C(a)]); });
      for (let i = -4; i <= 4; i++) { const a = i * .36, m = Math.abs(i), L = [.155, .112, .128, .082, .06][m], o = [S(a) * .34, 1, C(a) * .2]; T.cry(at(a, .018, 1.01), o, L, .0165 - m * .0014, m % 2 ? 1 : 0, { f: [S(a), 0, C(a)], fk: .62 }); T.cry(at(a, .012, 1.05), add(o, [S(a), 0, C(a)], .35), L * .42, .009, 2, {}); if (i < 4) { const b = a + .18, q = [S(b) * .4, 1, C(b) * .26]; T.cry(at(b, .014, 1.01), q, [.074, .066, .05, .04, .05][m], .0095, m % 2 ? 6 : 2, {}); } }
      for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * .3; T.cry(at(a, .014, 1), [S(a) * .3, 1, C(a) * .3], .03, .008, 1, {}); }
      T.flake(at(0, .03, 1.13), [1, 0, 0], [0, 1, .1], .038, .0048, 0, 5); T.cry([0, HY + .082, .146], [0, -1, .12], .034, .0085, 5, { n: 6 }); }),
    // 霜花鏡框：不遮眼睛的銀框，眼尾一串冰晶往上挑，右邊鬢角一朵雪花
    ivisor: () => mk(T => { for (const k of [-1, 1]) { const F = [[.012, .012], [.026, .03], [.052, .035], [.078, .034], [.074, .006], [.056, -.018], [.034, -.022], [.016, -.01]].map(([x, y]) => [k * x, HY + .004 + y, .143 - x * x * 3.2]); T.line(F, .0026, 4, 1, 5); T.line(F.slice(1, 4).map(p => add(p, [0, .0035, .001])), .0018, 5, 0, 4);
        T.line([[k * .078, HY + .036, .124], [k * .11, HY + .026, .075], [k * .117, HY + .016, 0], [k * .113, HY - .006, -.03]], .0032, 4, 0, 5); for (const [i, L, r, s] of [[0, .05, .0068, 0], [1, .036, .0056, 2], [2, .026, .0048, 1]]) T.cry([k * (.08 + i * .003), HY + .036 - i * .013, .121 - i * .003], [k * 1, .95 - i * .5, -.35], L, r, s, {}); T.gem([k * .055, HY - .017, .135], .0052, 2); }
      T.line([[-.012, HY + .016, .143], [0, HY + .021, .147], [.012, HY + .016, .143]], .0026, 4, 0, 5); T.gem([0, HY + .023, .148], .0055, 5); T.flake([.124, HY + .034, .052], [-.35, 0, 1], [0, 1, 0], .03, .0036, 0, 5); T.line([[.126, HY + .004, .052], [.127, HY - .03, .05]], .0016, 4, 0, 4); T.cry([.127, HY - .028, .05], [0, -1, 0], .034, .006, 1, {}); }),
    // 冰晶之翼：三層冰刃羽，外層最長；翅骨是銀的，背心一朵大雪花
    iwings: () => mk(T => { const Z = -.215; for (const k of [-1, 1]) { const bone = [[.045, 1.3], [.13, 1.42], [.25, 1.53], [.37, 1.565]].map(([x, y], i) => [k * x, y, Z - i * .012]), on = u => { const q = u * 3, i = Math.min(2, q | 0), f = q - i, a = bone[i], b = bone[i + 1]; return add(a, sub(b, a), f); }; T.line(bone, .011, 4, 0, 6); T.line(bone.map(p => add(p, [0, .006, .013])), .0045, 5, 0, 5);
        for (const [n, l0, l1, r, z, cs, a0, a1] of [[9, .34, .74, .034, 0, [1, 0], .12, 1.22], [8, .22, .46, .028, .017, [2, 1], .1, 1.12], [6, .13, .25, .021, .032, [3, 6], .08, 1.0]]) for (let i = 0; i < n; i++) { const u = i / (n - 1), a = lerp(a0, a1, u * u * .55 + u * .45), L = lerp(l0, l1, S(u * PI * .62) / S(PI * .62)) * (i === n - 1 ? .86 : 1); T.cry(add(on(.06 + u * .94), [0, 0, z]), [k * S(a), -C(a) + u * .1, -.13], L, r * (.8 + .3 * u), cs[i % 2], { f: [0, 0, 1], fk: .22, g: .42, tip: .8, k0: .5 }); }
        for (const [u, L] of [[.36, .07], [.66, .1], [1, .17]]) { const p = on(u); T.cry(p, [k * (.35 + u * .5), 1, 0], L, .014, 0, {}); T.cry(p, [k * (1 + u * .3), .5, .1], L * .6, .009, 2, {}); } for (const u of [.33, .67]) T.gem(add(on(u), [0, 0, .008]), .017, 5); }
      T.flake([0, 1.31, -.2], [1, 0, 0], [0, 1, 0], .088, .0085, 0, 5); T.flake([0, 1.31, -.214], [C(.52), S(.52), 0], [-S(.52), C(.52), 0], .062, .006, 2, 6); T.cry([0, 1.23, -.205], [0, -1, -.1], .11, .014, 1, {}); }),
    // 冰刃戰靴的零件：護脛三片冰甲、鞋跟冰翼、外側大雪花、鞋頭冰甲、鞋底一道冰刃光
    shoe_ice: () => mk(T => { const x = .098; for (const [a, L, r, s] of [[0, .2, .03, 0], [.62, .15, .023, 1], [-.62, .15, .023, 1], [1.2, .105, .018, 2], [-1.2, .105, .018, 2]]) T.cry([x + S(a) * .05, .152, -.012 + C(a) * .058], [S(a) * .2, 1, C(a) * .16], L, r, s, { f: [S(a), 0, C(a)], fk: .32, g: .36, tip: .74 });
      T.gem([x, .2, .064], .013, 5, [0, .1, 1]); T.line(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * PI * 2; return [x + S(a) * .06, .16, -.014 + C(a) * .066]; }), .0052, 4, 1, 5);
      for (const [y, L, r, a, s] of [[.07, .12, .017, .3, 3], [.105, .17, .021, .66, 0], [.145, .13, .016, 1.05, 1]]) for (const e of [-1, 1]) T.cry([x + e * .034, y, -.058], [e * .4, S(a), -C(a)], L, r, s, { f: [1, 0, 0], fk: .4 });
      T.flake([x + .064, .085, .016], [0, 0, 1], [0, 1, 0], .043, .0056, 0, 5); for (const [z, y, L, q] of [[.178, .034, .06, 0], [.15, .06, .055, 1], [.118, .08, .05, 0]]) for (const e of [-1, 0, 1]) T.cry([x + e * .026, y - Math.abs(e) * .01, z], [e * .22, .62, -1], L * (e ? .85 : 1.15), .0165, e ? 2 : q, { f: [0, 1, .5], fk: .42 });
      T.line(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2; return [x + S(a) * .06 * (C(a) > .5 ? .9 : 1), .013, .046 + C(a) * .138]; }), .0058, 5, 1, 5); T.cry([x, .012, -.075], [0, .3, -1], .07, .012, 5, { f: [1, 0, 0], fk: .5 }); })
  };
  // ---------- 手部：以手腕中心為原點、手腕半徑 .03 來做，+x 是手背外側。戴上時照每個人的手腕撐大（G.wearHand） ----------
  const ring = (r, y, n = 28) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2; return [C(a) * r, typeof y === 'function' ? y(a) : y, S(a) * r]; });
  const tennis = (T, y, r, n, g, pave) => { T.line(ring(r, y + g * .8, 30), .0014, 4, 1, 4); T.line(ring(r, y - g * .8, 30), .0014, 4, 1, 4); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; T.gem([C(a) * (r + .0012), y, S(a) * (r + .0012)], g, pave[i % pave.length], [C(a), 0, S(a)], .95); } };
  Object.assign(X, {
    // 冰鑽手鍊：兩排大小冰鑽、正面一朵雪花主鑽、三串冰錐吊墜，細鍊牽到手背
    idrill: () => mk(T => { const Y = .925; tennis(T, Y, .0345, 16, .0068, [0, 5, 1]); tennis(T, Y + .0165, .0338, 20, .0042, [1, 0]); for (let i = 0; i < 9; i++) { const a = (i - 4) * .3; T.cry([C(a) * .0345, Y + .021, S(a) * .0345], [C(a) * .3, 1, S(a) * .3], .024 - Math.abs(i - 4) * .0035, .0046, i % 2 ? 2 : 0, { f: [C(a), 0, S(a)], fk: .55 }); }
      T.flake([.0425, Y + .004, 0], [0, 0, 1], [0, 1, 0], .03, .0038, 0, 5); T.flake([.0405, Y + .004, 0], [0, C(.52), S(.52)], [0, -S(.52), C(.52)], .021, .003, 2, 5); T.gem([.046, Y + .004, 0], .0085, 5, [1, 0, 0], 1);
      for (const [a, L, s] of [[-.75, .03, 1], [.75, .03, 1], [1.5, .022, 2], [-1.5, .022, 2]]) { const x = C(a) * .037, z = S(a) * .037; T.bar([x, Y - .007, z], [x * 1.04, Y - .017, z * 1.04], .0011, 4, 4); T.cry([x * 1.04, Y - .015, z * 1.04], [C(a) * .12, -1, S(a) * .12], L, .0056, s, {}); } }),
    // 牽到手背的細鍊和一顆水滴鑽，跟著手掌動
    idrill_h: () => mk(T => { for (const e of [-1, 1]) T.line([[.036, .915, e * .014], [.034, .89, e * .009], [.031, .868, e * .002]], .0011, 4, 0, 4); T.gem([.033, .862, 0], .0074, 5, [1, 0, 0], .8); T.cry([.032, .857, 0], [0, -1, 0], .016, .0042, 0, { f: [1, 0, 0], fk: .6 }); }),
    // 另一手的單排鍊
    idrill_r: () => mk(T => { tennis(T, .925, .0342, 18, .0054, [0, 1, 5]); T.gem([.0385, .925, 0], .0095, 2, [1, 0, 0], .9); }),
    bangle: () => mk(T => { for (const [y, r] of [[.934, .0355], [.92, .0365]]) T.line(ring(r, a => y + S(a) * .003, 26), .0036, 0, 1, 7); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; T.gem([C(a) * .0385, .927, S(a) * .0385], .0036, 1, [C(a), 0, S(a)]); } }, [['#ffb62e', 14, 1.1], ['#fff3c8', 15, 1]]),
    wband: () => mk(T => { const st = (y0, y1, r, s) => { const A = ring(r, y0, 22), B = ring(r, y1, 22), o = [0, (y0 + y1) / 2, 0]; T.band(A, B, s, o); }; st(.9, .908, .0345, 0); T.band(ring(.031, .898, 22), ring(.0345, .9, 22), 0, [0, .93, 0]); st(.908, .944, .0362, 0); T.band(ring(.0345, .908, 22), ring(.0362, .9081, 22), 0, [0, .93, 0]); st(.92, .932, .0368, 1); st(.944, .954, .0345, 0); T.band(ring(.0362, .9439, 22), ring(.0345, .944, 22), 0, [0, .92, 0]); T.band(ring(.0345, .954, 22), ring(.031, .957, 22), 0, [0, .92, 0]); }, [['@1', 20, 1], ['@2', 20, 1]])
  });
  // F：[手腕中心 x, z, 半徑倍率 x, z, 高低]。左手戴主件；冰鑽手鍊右手是單排，其他兩手一樣
  G.wearHand = (t, id, o, F) => { for (const k of [1, -1]) { const s = k > 0 ? 'L' : 'R', w = t.W('fa' + s), put = (n, ww) => G.goods.put(t, n, { c1: o.c1, c2: o.c2, fit: id === 'frune' ? [F[0], F[1], F[2] * .62, F[3] * .62, F[4]] : F, flip: k < 0, w: () => ww }); put(id === 'idrill' && k < 0 ? 'idrill_r' : id, w); if (id === 'idrill' && k > 0) put('idrill_h', t.W('ha' + s)); } };
  G.goods.SH.ice = () => ({ u: ['#e6f4ff', 19, 1], a: ['#7fc4f4', 12], s: ['#d8f2ff', 13, 1], o: ['#8fe4ff', 17, 1.1], l: ['#ffffff', 11, .95], t: ['#3a5fc0', 11], ex: 'shoe_ice' });
}
