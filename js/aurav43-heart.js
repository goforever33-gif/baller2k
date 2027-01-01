// AURA S10：指尖牽引與極光之心。只加極光，不改角色、球、鏡頭、時間。S08／S09／S09.2 的檔案不改。
// 收（餘帶流向空手指尖）→ 靜（眨眼閉合的 0.19 秒）→ 引（指尖拉出右弧，左弧晚一點）→ 合（頭頂交會一次）
// 全部只由播放時間 t 決定：拖曳、跳播、重播都不累積
(() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, min, max, floor } = Math, TAU = PI * 2;
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, sq = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); }, mix = (a, b, k) => a + (b - a) * k;
  const EVENTS = { 收束開始: 10.7, 聚點成形: 11.45, 靜止開始: 11.5, 靜止結束: 11.69, 第一弧引出: 11.9, 另一弧呼應: 12.25, 離手: 13.0, 半心: 13.1, 閉合: 13.9, 穩定: 14.5 };
  // 流動相位：收的時候倒流，靜的時候停，之後照常。30 秒內連續
  const RATE = t => t < 10.6 ? 1 : t < 11.5 ? mix(1, -1.5, ss(10.6, 10.95, t)) * (1 - ss(11.3, 11.5, t)) : ss(11.69, 12.1, t), LOST = []; { let s = 0; for (let i = 0; i <= 240; i++) { const t = 10.6 + i * .01; LOST.push(s); s += (RATE(t + .005) - 1) * .01; } }
  const phase = t => { const x = max(0, min(239.99, (t - 10.6) / .01)), i = floor(x); return (((t + mix(LOST[i], LOST[i + 1], x - i)) % 8) + 8) % 8; };
  // 心形：先在定格鏡頭看到的平面上畫（公尺；x 右為正），再各給前後距離。右＝空手側
  const CAM = V(1.2, .54, 6.66), LOOK = V(0, 1.02, 0);
  const HR = [[-.385, .33, .14], [-.12, .55, .34], [.25, .82, .48], [.60, 1.13, .34], [.80, 1.44, .08], [.83, 1.76, -.02], [.70, 2.07, .10], [.45, 2.20, .34], [.19, 2.18, .52], [.05, 2.06, .52], [-.01, 1.95, .44]];
  const HL = [[-.385, .33, .14], [-.53, .60, .30], [-.69, .92, .50], [-.815, 1.24, .66], [-.86, 1.56, .72], [-.80, 1.88, .60], [-.64, 2.12, .40], [-.40, 2.21, .30], [-.18, 2.17, .30], [-.07, 2.05, .38], [-.01, 1.95, .44]];
  const fwd = LOOK.clone().sub(CAM).normalize(), rgt = V().crossVectors(fwd, V(0, 1, 0)).normalize(), upv = V().crossVectors(rgt, fwd), D0 = LOOK.distanceTo(CAM);
  const place = ([x, y, d]) => { const p = LOOK.clone().addScaledVector(rgt, x).addScaledVector(upv, y - 1.02); return CAM.clone().add(p.sub(CAM).multiplyScalar(1 + d / D0)); };
  const curve = R => { const c = new THREE.CatmullRomCurve3(R.map(place), false, 'centripetal'); c.arcLengthDivisions = 400; c.getLength(); return c; };
  const CR = curve(HR), CL = curve(HL), LR = CR.getLength(), LL = CL.getLength(), UH = .37; // UH＝右弧上離手最近的位置
  // 左弧的路：從手這一點沿右下走到尖端，再往左上。V0 是尖端的位置
  const LLT = UH * LR + LL, V0 = UH * LR / LLT, pathR = (u, o) => CR.getPointAt(cl(u), o), pathL = (v, o) => v < V0 ? CR.getPointAt(cl(UH * (1 - v / V0)), o) : CL.getPointAt(cl((v - V0) / (1 - V0)), o);
  const tab = R => x => { let i = 0; while (i < R.length - 2 && R[i + 1][0] < x) i++; return mix(R[i][1], R[i + 1][1], ss(R[i][0], R[i + 1][0], x)); };
  // 寬度（公尺，全寬）、面向角（0＝正對鏡頭，90＝側面）：沿途翻一次面
  const WR = tab([[0, .03], [.08, .15], [.30, .20], [.46, .22], [.72, .36], [.88, .22], [1, .03]]), WL = tab([[0, .03], [.10, .13], [.30, .22], [.48, .15], [.66, .16], [.82, .32], [.91, .22], [1, .03]]);
  const AR = tab([[0, 20], [.35, 38], [.55, -8], [.74, -62], [1, -150]]), AL = tab([[0, -25], [.30, -40], [.52, -66], [.72, 0], [.86, 50], [1, 120]]);
  const N = 18;
  const setup = A => {
    const O = A.S08, S9 = A.S09, Dyn = S9.R.副帶.constructor, h = A.h;
    // 空手指尖（世界座標，60 格取樣，只讀骨架）
    const T0 = 10.4, HZ = 60, M = Math.round(4.2 * HZ), TIP = new Float32Array((M + 1) * 3), q = V(); for (let i = 0; i <= M; i++) { A.F.put(T0 + i / HZ); const a = A.rig.P.i3L, b = A.rig.P.i2L; q.copy(a).addScaledVector(V().subVectors(a, b).normalize(), .022).multiplyScalar(h).toArray(TIP, i * 3); }
    const tip = (t, o = V()) => { const x = max(0, min(M - .001, (t - T0) * HZ)), i = floor(x), f = x - i; return o.set(mix(TIP[i * 3], TIP[i * 3 + 3], f), mix(TIP[i * 3 + 1], TIP[i * 3 + 4], f), mix(TIP[i * 3 + 2], TIP[i * 3 + 5], f)); };
    // ---- 收：主餘帶的下半段從身後繞到空手，再退回天上 ----
    const GO = [null, null, null, null, [-.6, 5.6, -8.8], [-.05, 4.1, -6.4], [.08, 3.05, -4.6], [.20, 2.62, -3.1], [.32, 1.98, -2.0], [.38, 1.66, -1.2], [.43, 1.38, -.6], [.46, 1.18, -.12], null].map(p => p && V(...p));
    const main0 = S9.R.主帶.o.shape, nar = (a, t) => mix(1, mix(1, .24, ss(.62, .93, a)), ss(10.9, 11.4, t));
    S9.R.主帶.o.shape = t => { const X = main0(min(t, 10.7)); if (!S.on || t <= 10.7) return X; const F = tip(t);
      X.P = X.P.map((p, i) => { if (i < 4) return p; const c = .035 * (12 - i), kz = sq(10.7 + c * .5, 11.12 + c * .5, t), kx = sq(10.74 + c * .3, 11.52 + c * .2, t), g = i === 12 ? F : i === 11 ? F.clone().add(V(.035, .24, -.20)) : i === 10 ? F.clone().add(V(.02, .54, -.62)) : i === 9 ? F.clone().add(V(-.02, .88, -1.25)) : i === 8 ? F.clone().add(V(-.06, 1.22, -2.1)) : GO[i], o = p.clone(), back = i > 8 ? -1.15 * sin(PI * cl((t - 10.72 - c * .4) / .72)) : 0; o.x = mix(p.x, g.x, kx); o.y = mix(p.y, g.y, kx); o.z = mix(p.z, g.z, kz) + back; return o; });
      const w0 = X.wd; X.wd = a => max(w0(a) * nar(a, t), .075 * ss(11.2, 11.5, t) * (1 - ss(.985, 1, a))); X.amt *= mix(1, .42, ss(11.44, 11.6, t)) * mix(1, 1.9, ss(11.66, 11.8, t)) * (1 - ss(12.08, 12.16, t)) * mix(1, 1.35, ss(10.9, 11.2, t) * (1 - ss(11.3, 11.5, t))); return X; };
    // 收束時餘帶末端不淡掉，一路亮到指尖；放開後恢復
    { const R = S9.R.主帶, f = R.solve; R.solve = function (t) { f.call(this, t); const k = S.on ? ss(10.95, 11.3, t) : 0, fr = 1 - .5 * Math.pow(1 - cl((t - 11.62) / .5), 2.6), cut = S.on && t > 11.62; if (k > 0) for (let m = 0; m < 224; m++) { const o = (672 + m) * 4 + 1, a = this.F[o]; if (a > .62) this.F[o] = mix(a, .62 + (a - .62) * .35, k); if (cut) this.F[o] *= ss(fr - .5 * (1 - fr) - .004, fr, a); } }; }
    // ---- 兩條弧 ----
    const p = V(), F = V(), T = V();
    const half = (path, L, Wt, At, win, side) => t => { const [a, b] = win(t), k = 1 - sq(13.0, 13.75, t), P = [], NN = [], w = [], s = [], lo = [], f = [], ang = [], len = max(1e-3, (b - a) * L), calm = ss(13.9, 14.6, t), run = 1 - ss(13.3, 13.8, t); tip(t, F); const v0 = side < 0 ? V0 : 0;
      for (let i = 0; i <= N; i++) { const x = i / N, u = mix(a, b, x); path(u, p); const d = (u - a) * L, g = 1 - ss(0, min(.85, .25 + len * .8), d); p.lerp(F, k * g); const uu = side < 0 ? cl((u - v0) / (1 - v0)) : u, rim = sin(PI * cl(uu)), y = rim * calm * .011 * sin(TAU * (t / 8 + uu * .8) + side); p.y += y; p.addScaledVector(fwd, rim * calm * .03 * sin(TAU * (t / 8 + uu * .6) + side * 1.7)); P.push(p.clone());
        ang.push(At(uu)); // 兩端收尖；還連著手時，靠手那端細
        const head = ss(0, mix(.22, 1.1, run), (b - u) * L + .02), tail = ss(0, mix(.30, .50, k), d + .02), wm = side < 0 && u < v0 ? mix(.12, .10, uu) : Wt(uu); w.push(max(.012, wm * head * tail * mix(1, ss(.25, 2.3, len), run))); s.push(.44 + .18 * x + .37 * run * ss(.72, 1, x)); f.push(.35 + .35 * sin(PI * uu)); lo.push(1 - .95 * (1 - ss(0, .42, (b - u) * L))); }
      for (let i = 0; i <= N; i++) { T.subVectors(P[min(N, i + 1)], P[max(0, i - 1)]).normalize(); const e = CAM.clone().sub(P[i]).normalize(); NN.push(e.addScaledVector(T, -e.dot(T)).normalize().applyAxisAngle(T, ang[i] * PI / 180)); }
      const pk = ss(13.62, 13.9, t) * (1 - ss(13.95, 14.5, t));
      return { P, N: NN, W: P.map(() => 0), E: 0, tw: () => 0, wd: () => .1, fd: () => .5, w, f, cup: P.map(() => .10), s, loose: lo, con: .4 * run + 1.2 * pk, amt: ss(.02, .22, len) }; };
    const UR = t => mix(UH, .54, sq(12.05, 12.8, t)), winR = t => [mix(UR(t), 0, sq(13.0, 13.75, t)), mix(UH + .012, 1, sq(11.9, 13.45, t))], winL = t => [mix(0, V0, sq(13.3, 13.95, t)), mix(.012, 1, sq(12.25, 13.95, t))];
    const S = A.S10 = { on: true, 除錯線: false, 聚點: true, EVENTS, tip, phase, CR, CL, winR, winL, R: {}, ms: 0, n: 0 };
    S.R.右弧 = new Dyn(O.R.後景, { order: 13, mid: 11, shape: half(pathR, LR, WR, AR, winR, 1) }); S.R.左弧 = new Dyn(O.R.後景, { order: 12, mid: 11, shape: half(pathL, LLT, WL, AL, winL, -1) });
    { let i = 0; for (const k in S.R) { const U = S.R[k].U, m = S9.R.主帶.U; for (const n of ['uT', 'uRes', 'uVeil', 'uEdge', 'uFib', 'uGlow']) U[n] = m[n]; U.uP = { value: [1.4, 4.3][i++] }; U.uSoft = { value: 0 }; A.S.add(S.R[k].m); } }
    for (const k in S.R) { const m = S.R[k].m.material, f = m.fragmentShader; m.fragmentShader = f.replace(/float big=(texture2D\([^;]*\)\.b),/, 'float big=.48+.32*$1,').replace('float hem=', 'slit=mix(.42,1.,slit);float hem=').replace('gl_FragColor=vec4(o,a*(1.-add))', 'gl_FragColor=vec4(o*mix(vec3(.72,1.08,1.42),vec3(1.22,.92,1.62),.5+.5*sin(q*1.25+uP*1.6+v*.8)),a*(1.-add))'); if (!m.fragmentShader.includes(".48+.32*") || !m.fragmentShader.includes('mix(.42,1.,slit)') || !m.fragmentShader.includes('o*mix(vec3(.72')) throw Error('著色器對不上'); }
    // 排序用同一個流動相位
    for (const r of [S9.R.主帶, ...Object.values(S.R)]) { const f = r.sort; r.sort = function (cam, uT, t) { if (S.on) uT = this.U.uT.value = phase(t); return f.call(this, cam, uT, t); }; }
    // ---- 聚點：指尖上一小點光（可關）----
    const G = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { a: { value: 0 }, r: { value: .1 } }, vertexShader: 'uniform float r;varying vec2 v;void main(){v=position.xy*2.;vec4 p=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*r*2.;p.z+=.03;gl_Position=projectionMatrix*p;}', fragmentShader: 'precision highp float;uniform float a;varying vec2 v;void main(){float d=length(v),c=exp(-d*d*46.),g=exp(-d*d*7.)*smoothstep(1.,.5,d);vec3 o=vec3(.93,.97,1.)*c+mix(vec3(.45,.60,1.),vec3(.70,.62,1.),d)*g*.42;gl_FragColor=vec4(o*a,(c*.7+g*.12)*a);}', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); G.frustumCulled = false; G.renderOrder = 14; A.S.add(G);
    const NOTCH = CR.getPointAt(1).lerp(CL.getPointAt(1), .5), spark = t => (.28 * ss(11.05, 11.35, t) + .82 * ss(11.46, 11.56, t) * (1 - ss(11.7, 11.9, t)) + .55 * ss(12.0, 12.25, t) * (1 - ss(12.5, 12.95, t))) * (1 - ss(13.0, 13.35, t));
    // ---- 除錯：指尖、兩條曲線、端點 ----
    const LG = new THREE.Group(); A.S.add(LG); const obj = (C, Mt, c, n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const l = new C(g, Mt === 1 ? new THREE.PointsMaterial({ color: c, size: 9, sizeAttenuation: false, depthTest: false }) : new THREE.LineBasicMaterial({ color: c, depthTest: false })); l.frustumCulled = false; l.renderOrder = 99; LG.add(l); return l; }; const DB = { 右弧: [obj(THREE.Line, 0, 0xffff00, 421), obj(THREE.Points, 1, 0xff4040, 2)], 左弧: [obj(THREE.Line, 0, 0x40ff80, 421), obj(THREE.Points, 1, 0xff9030, 2)] }, dh = obj(THREE.Points, 1, 0xffffff, 1);
    let last = null; S.solve = t => { if (t !== last) { last = t; for (const k in S.R) S.R[k].solve(t); } };
    const s0 = S9.solve; let lm = null, ln = null; S9.solve = t => { s0(t); if (!S.on || t <= 10.7) { if (lm !== null) { S9.R.主帶.solve(min(t, 10.7)); lm = null; } return; } const c = min(t, 12.2); if (c !== lm) { lm = c; S9.R.主帶.solve(c); } };
    let force = null; const d0 = A.draw; A.draw = (s, ...r) => { force = s; try { d0(s, ...r); } finally { force = null; } };
    const b0 = A.S.onBeforeRender; A.S.onBeforeRender = (R, sc, cam) => { b0(R, sc, cam); const t = force ?? A.t, on = O.on && S9.on && S.on, q0 = performance.now(); O.R.後景.U.uAmt.value = .45 * (on ? mix(1, mix(.35, .55, ss(11.7, 13, t)), ss(11.25, 11.5, t)) : 1); if (on) { const k = 1 - ss(10.6, 11.1, t); O.R.前景.U.uAmt.value *= k; if (k <= 0) O.R.前景.m.visible = false; }
      const act = on && t > 11.9; if (act) S.solve(t); for (const k in S.R) { const r = S.R[k]; r.m.visible = act && r.U.uAmt.value > .002; if (r.m.visible) r.sort(cam, 0, t); } const g2 = ss(13.72, 13.92, t) * (1 - ss(13.96, 14.4, t)), g = on && S.聚點 ? (t < 13.5 ? spark(t) : 1.15 * g2) : 0; G.visible = g > .002; if (G.visible) { if (t < 13.5) tip(t, G.position); else G.position.copy(NOTCH); G.updateMatrixWorld(); G.material.uniforms.a.value = g; G.material.uniforms.r.value = mix(.11, .085, ss(11.45, 11.55, t)); }
      LG.visible = on && S.除錯線; if (LG.visible) { for (const k in DB) { const r = S.R[k], [l, e] = DB[k]; l.visible = e.visible = act; if (!act) continue; l.geometry.attributes.position.array.set(r.fp); l.geometry.attributes.position.needsUpdate = true; r.P[0].toArray(e.geometry.attributes.position.array, 0); r.P[N].toArray(e.geometry.attributes.position.array, 3); e.geometry.attributes.position.needsUpdate = true; } tip(t).toArray(dh.geometry.attributes.position.array, 0); dh.geometry.attributes.position.needsUpdate = true; }
      S.ms += performance.now() - q0; S.n++; };
    const a0 = O.apply; O.apply = () => { a0(); last = null; lm = -1; S9.R.主帶.key = null; if (!O.on || !S9.on || !S.on) for (const k in S.R) S.R[k].m.visible = false; }; O.apply();
    const pan = document.getElementById('pan'); if (!pan || document.getElementById('clip').options.length === 0) return; const box = document.createElement('div'); box.innerHTML = '<h2>S10 極光之心</h2>'; for (const [n, k] of [['極光之心（關＝S09.2）', 'on'], ['指尖聚點', '聚點'], ['除錯線：指尖與兩弧端點', '除錯線']]) { const l = document.createElement('label'); l.className = 'ck'; l.innerHTML = '<input type="checkbox"' + (S[k] ? ' checked' : '') + '>' + n; l.firstChild.onchange = e => { S[k] = e.target.checked; O.apply(); }; box.append(l); } pan.prepend(box); };
  const wait = () => window.V4P && window.V4P.S09 ? setTimeout(() => { try { setup(window.V4P); } catch (e) { ER.push(e.stack); document.getElementById('er').textContent = ER.join('\n'); } }, 0) : setTimeout(wait, 30); wait();
})();
