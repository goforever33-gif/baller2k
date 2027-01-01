'use strict';
// AURA S09.2 運鏡（aurav41-cam.js 不動）。每次移動只做一件事：承托 → 靠近看甦醒 → 拉開看全身 → 站定等落地 → 靠近看手和臉 → 一次拉到定格。位置（方位、仰角、距離）、看哪裡、視角、傾斜、構圖寬度各有自己的時間軸，再各自加不同的慣性
// A 追球 → B 天空遠景（同一鏡）（一鏡到底）→ C 側下方承托 → D 甦醒環繞 → E 落地全身 → F 手與臉 → G 定格
(() => {
  const V4 = G.V4, V41 = G.V41, { V, cl, sg, mix, spline } = G.V3, D = Math.PI / 180, trk = R => spline(R.map(r => r[0]), R.map(r => r.slice(1)), R.map(() => 1));
  V41.camera = (F, rig) => {
    const CUT = 4.02, HZ = 120, END = 15.6, N = END * HZ | 0;
    // ---- 第一鏡：追球。鏡頭自己有重量：起步慢半拍、被甩開後停在半空仰望 ----
    const AO = trk([[0, 24, 2, 1.02], [1.2, 6, -3, .86], [1.45, 0, 2, .95], [1.9, -10, 8, 1.12], [2.3, -14, 4, 1.40], [2.8, -16, 0, 2.2]]);
    // ---- 第二鏡：跟著角色。方位角 0＝正面，正＝她的左手邊；仰角負＝從下往上看 ----
    const AZ = trk([[4.02,-126],[4.5,-108],[4.95,-78],[5.35,-42],[5.72,-14],[6.05,3],[6.45,10],[6.9,7],[7.4,-3],[7.9,-12],[8.3,-16],[8.9,-15],[9.5,-6],[10.0,3],[10.6,8],[11.4,9],[12.4,8],[13.4,9],[15,10],[15.6,10.5]]);
    const EL = trk([[4.02,-13],[4.7,-9],[5.4,-4],[6.0,-4],[6.6,-5],[7.3,-4],[8.0,1],[8.7,1],[9.4,-2],[10.2,-4],[10.9,-4],[12,-4],[13.4,-6],[15,-7]]);
    const DI = trk([[4.02,4.3],[4.7,3.9],[5.3,3.1],[5.75,2.8],[6.1,2.95],[6.5,3.5],[7.0,4.2],[7.5,4.6],[8.2,4.5],[8.7,4.2],[9.2,3.4],[9.7,2.5],[10.2,2.05],[10.8,2.05],[11.4,2.55],[12.1,3.35],[12.9,3.95],[13.8,4.25],[15,4.2],[15.6,4.17]]);
    const FV = trk([[4.02,33],[5.0,31],[5.8,28],[6.6,30],[7.2,33],[8.2,33],[9.0,31],[9.8,27],[10.6,26],[11.4,27],[12.4,29],[13.6,30],[15,30]]);
    const RL = trk([[4.02,-7],[4.8,-4],[5.6,0],[6.4,1.2],[7.1,0],[8.0,0],[9.2,0],[10.2,1.2],[11.2,.6],[12.4,0],[15,0]]);
    // 構圖需要的半寬：直式手機不夠寬時往後退
    const WD = trk([[4.02,1.0],[4.8,.94],[5.35,.88],[5.8,.90],[6.15,.98],[6.6,1.04],[7.1,1.10],[8.2,1.06],[8.9,.90],[9.6,.52],[10.2,.44],[10.9,.46],[11.6,.62],[12.4,.84],[13.2,.92],[14,.92],[15,.90]]);
    // 看哪裡：跟著骨盆（晚一點），再加上自己的偏移；落地前先看向地面等她
    const TO = trk([[4.02,-.09,.10,.13],[4.6,-.09,.10,.13],[5.0,-.09,.18,.08],[5.35,-.18,.38,.04],[5.75,-.26,.50,0],[6.1,-.24,.44,0],[6.6,-.13,.22,0],[7.0,-.03,.05,0],[7.4,0,-.12,0]]);
    const TW = trk([[7.0,-.06,2.5,0],[7.4,-.05,2.0,0],[7.75,-.04,1.42,0],[8.0,-.03,1.02,.02],[8.2,-.03,.84,.02],[8.5,-.03,.76,.02],[8.95,-.05,.90,.02],[9.4,-.10,1.24,.05],[9.75,-.14,1.50,.08],[10.1,-.12,1.57,.08],[10.7,-.10,1.53,.07],[11.3,-.07,1.44,.05],[12.0,-.04,1.24,.02],[12.8,-.01,1.10,0],[13.6,0,1.03,0],[15.6,0,1.02,0]]);
    const target = t => { const s = Math.max(2.6, t - .07), h = F.node('hips', s), a = h.clone().add(V(...TO(t))), b = V(...TW(t)); return a.lerp(b, sg(t, 6.85, 7.5)); };
    const L = { p: [], l: [], az: [], el: [], d: [], f: [], r: [], w: [] }; const spr = (x, v, g, w, dt, gv = 0) => { const a = (g - x) * w * w + 2 * w * (gv - v); v += a * dt; return [x + v * dt, v]; };
    // 第一鏡：先算球的速度，鏡頭用彈簧追
    { const this_ = {}; let p = null, v = V(), l = null, lv = V(), pb = null, sb = null; const dt = 1 / HZ; for (let i = 0; i <= CUT * HZ; i++) { const t = i / HZ, b = F.ballAt(t).clone(), [a, e, d] = AO(Math.min(t, 2.8)), q = V(Math.sin(a * D) * Math.cos(e * D), Math.sin(e * D), Math.cos(a * D) * Math.cos(e * D)).multiplyScalar(d); let g = b.clone().add(q); g.y = Math.max(.28, g.y); const lag = sg(t, 2.32, 2.62); g.lerp(V(-4.5, 6.9, -8.6).add(V(.30 * (t - 2.6), .12 * (t - 2.6), -.45 * (t - 2.6))), lag); const see = b.clone(); if (t > 2.6) see.lerp(F.node('hips', Math.max(2.6, t)).lerp(F.node('head', Math.max(2.6, t)), .45), .78 * sg(t, 2.6, 3.15)); if (!p) { p = g.clone(); l = see.clone(); }
        const w = mix(9, 4.4, sg(t, 1.2, 1.5)) * mix(1, 1.0, lag); const gv = pb ? g.clone().sub(pb).multiplyScalar(HZ * .93 * (1 - lag)) : V(); const sv = sb ? see.clone().sub(sb).multiplyScalar(HZ * .93 * (1 - lag)) : V(); sb = see.clone(); pb = g.clone(); for (const k of ['x', 'y', 'z']) { [p[k], v[k]] = spr(p[k], v[k], g[k], w, dt, gv[k]); [l[k], lv[k]] = spr(l[k], lv[k], see[k], mix(14, 13, lag), dt, sv[k] + (lag > 0 && k !== 'q' ? lag * .85 * (see[k] - (this_[k] ?? see[k])) * HZ : 0)); } this_.x = see.x; this_.y = see.y; this_.z = see.z; L.p.push(p.clone()); L.l.push(l.clone()); L.f.push(mix(mix(27, 36, sg(t, 1.25, 1.9)), 26, sg(t, 2.6, 3.5))); L.r.push(cl(-v.x * .9, -7, 7) * sg(t, 1.3, 1.7) * (1 - sg(t, 2.6, 3.1))); L.w.push(0); } }
    // 空中：機身跟著她靠近，角色在畫面裡大一倍；繞行角度不變
    for (let i = Math.ceil(2.6 * HZ); i < L.p.length; i++) { const t = i / HZ, h = F.node('hips', t); L.p[i].sub(h).multiplyScalar(mix(1, .70, sg(t, 2.62, 3.35))).add(h); L.l[i].lerp(h.lerp(F.node('head', t), .12).add(V(-.05, .13, .08)), .85 * sg(t, 2.6, 3.1)); }
    // 第二鏡：各條曲線自己的慣性（看的點快、機身慢、視角更慢）
    { const n0 = Math.ceil(CUT * HZ), k0 = {}, dt = 1 / HZ; // 不剪接：直接從第一段鏡頭最後的位置、速度接下去
      { const e = n0 - 1, pol = j => { const q = L.p[j].clone().sub(L.l[j]), d = q.length(); return { a: Math.atan2(q.x, q.z) / D, e: Math.asin(q.y / d) / D, d, f: L.f[j], r: L.r[j], x: L.l[j].x, y: L.l[j].y, z: L.l[j].z }; }, A = pol(e), B = pol(e - 1); if (A.a > 60) { A.a -= 360; } if (B.a > 60) B.a -= 360; for (const n in A) k0[n] = [A[n], (A[n] - B[n]) * HZ]; }
      const st = (n, g, w, ff = 0) => { const s = k0[n] || (k0[n] = [g, ff]); const o = spr(s[0], s[1], g, w, dt, ff); k0[n] = o; return o[0]; }; for (let i = n0; i <= N; i++) { const t = i / HZ, tt = target(t), tv = target(t + .01).sub(tt).multiplyScalar(100 * .97 * (1 - sg(t, 5.4, 6.2))), bump = t > 8.2 ? .020 * Math.exp(-(t - 8.23) * 7) * Math.sin(Math.max(0, t - 8.23) * 26) : 0; L.l[i] = V(st('x', tt.x, mix(9, 14, sg(t, 4.1, 5.4)), tv.x), st('y', tt.y, mix(9, 13, sg(t, 4.1, 5.4)), tv.y) - bump * .6, st('z', tt.z, mix(9, 14, sg(t, 4.1, 5.4)), tv.z)); L.az[i] = st('a', AZ(t)[0], mix(3.4, 9, sg(t, 4.1, 5.6))) * D; L.el[i] = st('e', EL(t)[0], mix(3.4, 9, sg(t, 4.1, 5.6))) * D + bump * .25; L.d[i] = st('d', DI(t)[0], mix(3.0, 10, sg(t, 4.1, 5.8))); L.f[i] = st('f', FV(t)[0], mix(4, 11, sg(t, 4.1, 5.6))); L.r[i] = st('r', RL(t)[0], 7); L.w[i] = st('w', WD(t)[0], 9); } }
    const g = (A, x, i, u) => A[i].clone ? A[i].clone().lerp(A[i + 1], u) : mix(A[i], A[i + 1], u);
    return { CUT, END, at(t, as) { t = cl(t, 0, END - .02); const x = t * HZ; let i = Math.min(N - 1, x | 0), u = x - i; if (t < CUT && i + 1 >= CUT * HZ) { i = Math.floor(CUT * HZ) - 1; u = 1; } const o = { l: g(L.l, 0, i, u), f: g(L.f, 0, i, u), roll: g(L.r, 0, i, u) * D };
      if (t < CUT) { o.p = g(L.p, 0, i, u); if (as < 1) o.f = Math.min(64, o.f * mix(mix(1.28, 1.9, sg(t, 2.8, 3.6)), 1, as)); return o; }
      if (i < CUT * HZ) i = Math.ceil(CUT * HZ); const a = g(L.az, 0, i, u), e = g(L.el, 0, i, u), w = g(L.w, 0, i, u); let d = g(L.d, 0, i, u); o.l = g(L.l, 0, i, u); o.f = g(L.f, 0, i, u); o.roll = g(L.r, 0, i, u) * D; if (as < 1) o.f = Math.min(64, o.f * mix(1, mix(1.9, 1, as), 1 - sg(t, CUT, 5.5))); const hw = d * Math.tan(o.f * D / 2) * as; { const q = w / hw, k = 12; d *= mix(1, Math.log(Math.exp(k) + Math.exp(k * Math.min(q, 8))) / k, sg(t, CUT, 5.2)); } o.p = o.l.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)); { const u = (o.p.y - .16) / .35; o.p.y = .16 + .35 * (u > 8 ? u : Math.log1p(Math.exp(u)) / 1); } return o; } };
  };
})();
