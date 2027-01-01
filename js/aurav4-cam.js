'use strict';
// AURA V4 運鏡（S06）。位置（方位、仰角、距離）、看哪裡、視角、傾斜、構圖寬度各有自己的時間軸，再各自加不同的慣性
// A 追球 → B 天空遠景（同一鏡）｜剪｜C 側下方承托 → D 甦醒環繞 → E 落地全身 → F 手與臉 → G 定格
(() => {
  const V4 = G.V4, { V, cl, sg, mix, spline } = G.V3, D = Math.PI / 180, trk = R => spline(R.map(r => r[0]), R.map(r => r.slice(1)), R.map(() => 1));
  V4.camera = (F, rig) => {
    const CUT = 4.02, HZ = 120, END = 14.6, N = END * HZ | 0;
    // ---- 第一鏡：追球。鏡頭自己有重量：起步慢半拍、被甩開後停在半空仰望 ----
    const AO = trk([[0, 24, 2, 1.02], [1.2, 6, -3, .86], [1.45, 0, 2, .95], [1.9, -10, 8, 1.35], [2.3, -14, 4, 1.9], [2.8, -16, 0, 2.6]]);
    // ---- 第二鏡：跟著角色。方位角 0＝正面，正＝她的左手邊；仰角負＝從下往上看 ----
    const AZ = trk([[4.02, -8], [4.7, 10], [5.2, 24], [5.7, 21], [6.2, 5], [6.7, -13], [7.2, -23], [8.2, -25], [8.7, -21], [9.1, -9], [9.5, 7], [9.9, 15], [10.4, 17], [10.9, 12], [11.5, 4], [12.0, -4], [12.7, -8], [13.2, 2], [14, 5]]);
    const EL = trk([[4.02, -40], [4.7, -36], [5.4, -27], [6.1, -16], [6.7, -10], [7.3, -4], [8.0, 1], [8.7, -1], [9.4, -4], [10.2, -4], [10.7, 0], [11.6, -5], [12.5, -8], [13.0, -7], [14, -5]]);
    const DI = trk([[4.02, 4.1], [4.9, 3.75], [5.6, 4.0], [6.3, 4.4], [6.9, 4.35], [7.6, 4.6], [8.2, 4.1], [8.6, 3.5], [8.95, 3.25], [9.4, 2.7], [9.75, 2.4], [10.35, 2.12], [10.8, 2.2], [11.4, 3.1], [11.95, 3.75], [12.25, 3.2], [12.5, 2.45], [12.72, 2.35], [12.84, 3.2], [12.96, 4.2], [13.12, 4.6], [13.6, 4.45], [14.5, 4.3]]);
    const FV = trk([[4.02, 38], [5.0, 33], [6.0, 31], [7.0, 33], [8.2, 33], [9.0, 30], [9.8, 27], [10.6, 27], [11.6, 30], [12.5, 28], [12.74, 27.5], [12.98, 33], [13.6, 31], [14, 31]]);
    const RL = trk([[4.02, -5], [4.8, -3], [5.6, 2.5], [6.4, 1.5], [7.1, -1.2], [8.0, 0], [9.2, 0], [10.2, 1.2], [11.0, 0], [11.9, -1.5], [12.7, 0], [14, 0]]);
    // 構圖需要的半寬：直式手機不夠寬時往後退
    const WD = trk([[4.02, 1.56], [5.0, 1.52], [5.6, 1.2], [6.1, 1.12], [6.6, 1.02], [8.2, .95], [8.9, .8], [9.6, .47], [10.4, .47], [11.2, .72], [12.0, .85], [12.5, .62], [12.74, .64], [13.0, .95], [13.3, .98], [14, .95]]);
    // 看哪裡：跟著骨盆（晚一點），再加上自己的偏移；落地前先看向地面等她
    const TO = trk([[4.02, -.16, .02, .05], [4.8, -.20, -.02, .06], [5.3, -.12, -.08, .04], [5.8, -.06, -.16, 0], [6.3, -.06, 0, 0], [6.9, -.04, .02, 0], [7.4, 0, -.12, 0]]);
    const TW = trk([[7.0, -.06, 2.5, 0], [7.4, -.05, 2.0, 0], [7.75, -.04, 1.42, 0], [8.0, -.02, .98, .02], [8.2, -.02, .78, .02], [8.5, -.01, .70, .02], [8.95, -.03, .84, .02], [9.4, -.10, 1.20, .05], [9.72, -.14, 1.48, .08], [9.95, -.10, 1.60, .08], [10.35, -.07, 1.50, .07], [10.8, -.06, 1.48, .04], [11.4, -.02, 1.24, .02], [12.0, 0, 1.14, 0], [12.5, 0, 1.24, 0], [12.72, 0, 1.26, 0], [12.88, 0, 1.36, 0], [13.1, .0, 1.12, 0], [13.6, .0, 1.06, 0], [14.5, .0, 1.07, 0]]);
    const target = t => { const s = Math.max(2.6, t - .07), h = F.node('hips', s), a = h.clone().add(V(...TO(t))), b = V(...TW(t)); return a.lerp(b, sg(t, 6.85, 7.5)); };
    const L = { p: [], l: [], az: [], el: [], d: [], f: [], r: [], w: [] }; const spr = (x, v, g, w, dt, gv = 0) => { const a = (g - x) * w * w + 2 * w * (gv - v); v += a * dt; return [x + v * dt, v]; };
    // 第一鏡：先算球的速度，鏡頭用彈簧追
    { let p = null, v = V(), l = null, lv = V(), pb = null, sb = null; const dt = 1 / HZ; for (let i = 0; i <= CUT * HZ; i++) { const t = i / HZ, b = F.ballAt(t).clone(), [a, e, d] = AO(Math.min(t, 2.8)), q = V(Math.sin(a * D) * Math.cos(e * D), Math.sin(e * D), Math.cos(a * D) * Math.cos(e * D)).multiplyScalar(d); let g = b.clone().add(q); g.y = Math.max(.28, g.y); const lag = sg(t, 2.32, 2.62); g.lerp(V(.9, 5.0, -.6).add(V(.12 * (t - 2.6), .10 * (t - 2.6), -.6 * (t - 2.6))), lag); const see = b.clone(); if (t > 2.6) see.lerp(F.node('chest', Math.max(2.6, t)), .55 * sg(t, 2.8, 3.3)); if (!p) { p = g.clone(); l = see.clone(); }
        const w = mix(9, 4.4, sg(t, 1.2, 1.5)) * mix(1, .8, lag); const gv = pb ? g.clone().sub(pb).multiplyScalar(HZ * .93 * (1 - lag)) : V(); const sv = sb ? see.clone().sub(sb).multiplyScalar(HZ * .93 * (1 - lag)) : V(); sb = see.clone(); pb = g.clone(); for (const k of ['x', 'y', 'z']) { [p[k], v[k]] = spr(p[k], v[k], g[k], w, dt, gv[k]); [l[k], lv[k]] = spr(l[k], lv[k], see[k], mix(14, 10, lag), dt, sv[k]); } L.p.push(p.clone()); L.l.push(l.clone()); L.f.push(mix(mix(27, 42, sg(t, 1.25, 1.9)), 26, sg(t, 2.6, 3.5))); L.r.push(cl(-v.x * .9, -7, 7) * sg(t, 1.3, 1.7) * (1 - sg(t, 2.6, 3.1))); L.w.push(0); } }
    // 第二鏡：各條曲線自己的慣性（看的點快、機身慢、視角更慢）
    { const n0 = Math.ceil(CUT * HZ), k0 = {}, dt = 1 / HZ; const st = (n, g, w) => { const s = k0[n] || (k0[n] = [g, 0]); const o = spr(s[0], s[1], g, w, dt); k0[n] = o; return o[0]; }; for (let i = n0; i <= N; i++) { const t = i / HZ, tt = target(t), bump = t > 8.2 ? .020 * Math.exp(-(t - 8.23) * 7) * Math.sin(Math.max(0, t - 8.23) * 26) : 0; L.l[i] = V(st('x', tt.x, 14), st('y', tt.y, 13) - bump * .6, st('z', tt.z, 14)); L.az[i] = st('a', AZ(t)[0], 9) * D; L.el[i] = st('e', EL(t)[0], 9) * D + bump * .25; L.d[i] = st('d', DI(t)[0], 10); L.f[i] = st('f', FV(t)[0], 11); L.r[i] = st('r', RL(t)[0], 7); L.w[i] = st('w', WD(t)[0], 9); } }
    const g = (A, x, i, u) => A[i].clone ? A[i].clone().lerp(A[i + 1], u) : mix(A[i], A[i + 1], u);
    return { CUT, END, at(t, as) { t = cl(t, 0, END - .02); const x = t * HZ; let i = Math.min(N - 1, x | 0), u = x - i; if (t < CUT && i + 1 >= CUT * HZ) { i = Math.floor(CUT * HZ) - 1; u = 1; } const o = { l: g(L.l, 0, i, u), f: g(L.f, 0, i, u), roll: g(L.r, 0, i, u) * D };
      if (t < CUT) { o.p = g(L.p, 0, i, u); if (as < 1) o.f = Math.min(64, o.f * mix(mix(1.28, 1.9, sg(t, 2.8, 3.6)), 1, as)); return o; }
      if (i < CUT * HZ) i = Math.ceil(CUT * HZ); const a = g(L.az, 0, i, u), e = g(L.el, 0, i, u), w = g(L.w, 0, i, u); let d = g(L.d, 0, i, u); o.l = g(L.l, 0, i, u); o.f = g(L.f, 0, i, u); o.roll = g(L.r, 0, i, u) * D; const hw = d * Math.tan(o.f * D / 2) * as; if (hw < w) d *= w / hw; o.p = o.l.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)); { const u = (o.p.y - .16) / .35; o.p.y = .16 + .35 * (u > 8 ? u : Math.log1p(Math.exp(u)) / 1); } return o; } };
  };
})();
