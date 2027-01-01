'use strict';
// AURA V3：無特效登場。姿勢是時間的純函數（倒帶、慢放、逐格結果都一樣）
// 座標：模型空間（公尺，還沒乘身高縮放），+Z 是她的正面、+X 是她的左手邊，地面 y=0
(() => {
  const { sin, cos, min, max, abs, PI, hypot, acos, atan2, floor } = Math, D = PI / 180, cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, u) => a + (b - a) * u, sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, sg = (s, a, b) => sm((s - a) / (b - a));
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1), Y = V(0, 1), Z = V(0, 0, 1), eq = (x, y, z, o = 'YXZ') => Q().setFromEuler(new THREE.Euler(x * D, y * D, z * D, o)), inv = q => q.clone().invert();
  const basis = (x, y, z) => Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));

  // ---------- 曲線：不等距的 C1 樣條；e 是到達這個關鍵時的速度比例（0＝停住） ----------
  const spline = (T, P, E, quat) => {
    const n = T.length, d = P[0].length; if (quat) for (let i = 1; i < n; i++) { let k = 0; for (let j = 0; j < 4; j++) k += P[i][j] * P[i - 1][j]; if (k < 0) P[i] = P[i].map(x => -x); }
    const M = P.map((p, i) => p.map((_, j) => { if (!i || i === n - 1) return 0; const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], a = (P[i][j] - P[i - 1][j]) / h0, b = (P[i + 1][j] - P[i][j]) / h1; let m = (a * h1 + b * h0) / (h0 + h1); if (!quat && a * b <= 0) m *= .25; const L = 3 * min(abs(a), abs(b)); if (!quat && a * b > 0) m = cl(m, -L, L); return m * E[i]; }));
    return s => { if (s <= T[0]) return P[0]; if (s >= T[n - 1]) return P[n - 1]; let i = 0; while (s > T[i + 1]) i++; const h = T[i + 1] - T[i], u = (s - T[i]) / h, v = u * u, w = v * u, r = Array(d); for (let j = 0; j < d; j++) r[j] = (2 * w - 3 * v + 1) * P[i][j] + (w - 2 * v + u) * h * M[i][j] + (3 * v - 2 * w) * P[i + 1][j] + (w - v) * h * M[i + 1][j]; if (quat) { const l = hypot(...r); for (let j = 0; j < 4; j++) r[j] /= l; } return r; };
  };

  const log = q => { const v = V(q.x, q.y, q.z), l = v.length(); return l < 1e-7 ? v.multiplyScalar(2) : v.multiplyScalar(2 * atan2(l, q.w) / l); }, ex = r => { const a = r.length(); return a < 1e-9 ? Q() : Q().setFromAxisAngle(r.clone().multiplyScalar(1 / a), a); }, jinv = (r, w) => { const a = r.length(), c = V().crossVectors(r, w), k = a < 1e-3 ? 1 / 12 : 1 / (a * a) - (1 + cos(a)) / (2 * a * sin(a)); return w.clone().addScaledVector(c, .5).addScaledVector(V().crossVectors(r, c), k); };
  // ---------- 骨架 ----------
  // 有的骨頭：hips spine chest neck head ua fa ha th sh ft。沒有的：鎖骨（用上臂根部位移補）、腳趾（用腳尖樞軸補）、手指（用著色器彎曲補）
  const SOLE = .094, TOE = .15, HEEL = .055;
  class Rig {
    constructor(B) { this.B = B; const b = B.bones; this.r = {}; for (const k in b) this.r[k] = b[k].position.clone(); this.AU = this.r.faL.length(); this.AF = this.r.haL.length(); this.LT = this.r.shL.length(); this.LS = this.r.ftL.length(); B.root.position.set(0, 0, 0); B.root.quaternion.identity(); }
    // 肩胛：手臂抬過水平，肩膀跟著往上、往內；往前伸就往前帶
    clav(K, dir, c) { const e = K === 'L' ? 1 : -1, up = sm((dir.y + .55) / 1.45), o = V(-e * .012 * up, .034 * up, .022 * cl(dir.z) - .012 * cl(-dir.z)); if (c) { o.x -= e * .25 * max(0, c.x); o.y += c.x; o.z += c.y; } return o; } // c：肩胛自己主動的動作（x 上提、y 前引，公尺）
    trunk(p) { const r = this.r, o = {}; o.hp = p.pos.clone(); o.hq = p.hips.clone(); o.sq = o.hq.clone().multiply(p.spine); o.sp = r.spine.clone().applyQuaternion(o.hq).add(o.hp); o.cq = o.sq.clone().multiply(p.chest); o.cp = r.chest.clone().applyQuaternion(o.sq).add(o.sp); return o; }
    // 手臂：手要到哪（模型空間）、手肘朝哪邊 → 上臂、前臂的局部旋轉
    armIK(K, tr, tgt, pole, c) {
      let cv = c ? V(0, c.x, c.y) : V(), ua, f; for (let it = 0; it < 4; it++) {
        const sh = this.r['ua' + K].clone().add(cv).applyQuaternion(tr.cq).add(tr.cp), v = tgt.clone().sub(sh); let d = v.length(); const m = this.AU + this.AF, lim = m * .93; if (d > lim) { d = lim + m * .055 * Math.tanh((d - lim) / (m * .055)); } const dir = v.normalize(), pl = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), ca = cl((this.AU ** 2 + d * d - this.AF ** 2) / (2 * this.AU * d), -1, 1), sa = Math.sqrt(1 - ca * ca), u = dir.clone().multiplyScalar(ca).addScaledVector(pl, sa), w = dir.clone().multiplyScalar(d).addScaledVector(u, -this.AU).normalize(), y = u.clone().negate(), z = w.clone().addScaledVector(u, -w.dot(u)); if (z.lengthSq() < 1e-6) z.copy(pl).negate(); z.normalize(); const x = V().crossVectors(y, z); ua = inv(tr.cq).multiply(basis(x, y, z)); f = acos(cl(u.dot(w), -1, 1)); cv = this.clav(K, V(0, -1, 0).applyQuaternion(ua), c);
      } return { ua, f };
    }
    legIK(K, hp, hq, ank, kd) { // ank 腳踝、kd 膝蓋朝向
      const j = this.r['th' + K].clone().applyQuaternion(hq).add(hp); let t = ank.clone(), th, k; for (let it = 0; it < 4; it++) { const v = t.clone().sub(j); let d = v.length(); const m = this.LT + this.LS; d = min(d, m * .9985); const dir = v.normalize(), pl = kd.clone().addScaledVector(dir, -kd.dot(dir)).normalize(), ca = cl((this.LT ** 2 + d * d - this.LS ** 2) / (2 * this.LT * d), -1, 1), sa = Math.sqrt(1 - ca * ca), u = dir.clone().multiplyScalar(ca).addScaledVector(pl, sa), w = dir.clone().multiplyScalar(d).addScaledVector(u, -this.LT).normalize(), y = u.clone().negate(), x = V().crossVectors(y, pl).normalize(), z = V().crossVectors(x, y); th = inv(hq).multiply(basis(x, y, z)); k = acos(cl(u.dot(w), -1, 1)); const g = this.ankle(K, hp, hq, th, k); t.add(ank).sub(g); if (g.distanceToSquared(ank) < 1e-9) break; } return { th, k };
    }
    ankle(K, hp, hq, th, k) { const a = hq.clone().multiply(th), s = a.clone().multiply(Q().setFromAxisAngle(X, k)), p = this.r['th' + K].clone().applyQuaternion(hq).add(hp); return p.add(this.r['sh' + K].clone().applyQuaternion(a)).add(this.r['ft' + K].clone().applyQuaternion(s)); }
    // 腳：站的位置（腳掌中心的地面點）、朝向、腳跟離地角度（正＝踮腳、負＝勾腳尖）、離地高度 → 腳踝與腳的方向
    foot(x, y, z, yaw, pit) { const q = eq(pit, yaw, 0), pv = pit >= 0 ? V(0, -SOLE, TOE) : V(0, -SOLE, -HEEL), o = V(0, 0, pit >= 0 ? TOE : -HEEL).applyQuaternion(eq(0, yaw, 0)).add(V(x, y, z)); return { a: o.sub(pv.applyQuaternion(q)), q }; }
    // 不動到骨頭，直接算手掌中心和掌心方向（球要用「稍早一點的手」時用）
    palm(K, p) { const t = this.trunk(p), e = K === 'L' ? 1 : -1, r = this.r, a = t.cq.clone().multiply(p['ua' + K]), f = a.clone().multiply(p['fa' + K]), h = f.clone().multiply(p['ha' + K]), P = r['ua' + K].clone().add(this.clav(K, V(0, -1, 0).applyQuaternion(p['ua' + K]), p['cl' + K])).applyQuaternion(t.cq).add(t.cp).add(r['fa' + K].clone().applyQuaternion(a)).add(r['ha' + K].clone().applyQuaternion(f)); return { w: P.clone(), p: P.add(V(-e * .022, -.085, .005).applyQuaternion(h)), n: V(-e, 0, 0).applyQuaternion(h) }; }
    apply(p) { // 寫入順序：骨盆 → 脊椎 → 胸 → 頸 → 頭 → 肩胛 → 上臂 → 前臂 → 手 → 腿 → 腳
      const b = this.B.bones; b.hips.position.copy(p.pos); b.hips.quaternion.copy(p.hips); for (const k of ['spine', 'chest', 'neck', 'head']) b[k].quaternion.copy(p[k]);
      for (const K of ['L', 'R']) { b['ua' + K].position.copy(this.r['ua' + K]).add(this.clav(K, V(0, -1, 0).applyQuaternion(p['ua' + K]), p['cl' + K])); b['ua' + K].quaternion.copy(p['ua' + K]); b['fa' + K].quaternion.copy(p['fa' + K]); b['ha' + K].quaternion.copy(p['ha' + K]); b['th' + K].quaternion.copy(p['th' + K]); b['sh' + K].quaternion.copy(p['sh' + K]); b['ft' + K].quaternion.copy(p['ft' + K]); }
      this.B.root.updateMatrixWorld(true);
    }
  }

  // ---------- 關鍵姿勢 → 局部旋轉。手、腳用「身體座標」寫：原點在骨盆正下方，隨 face 轉 ----------
  // {t, pos:[x,骨盆高,z], face, hips:[前傾,轉,側傾], sp, ch, hd:[低頭,轉,側]（相對 face）, L/R:{h:[手腕],p:[手肘朝向],f:[手指朝向],n:[掌心朝向]}, l/r:{a:[腳踝],k:[膝朝向],q:[低,轉,側]}, e}
  const REST = .93, LAG = { pos: 0, hips: 0, spine: .025, chest: .055, neck: .06, head: .09, uaL: .06, faL: .10, haL: .15, uaR: .05, faR: .085, haR: .13, thL: .01, shL: .035, ftL: .06, thR: 0, shR: .025, ftR: .05 };
  const solve = (rig, k) => {
    const fq = eq(0, k.face || 0, 0), H = k.hips || [0, 0, 0], p = { pos: V(...k.pos), hips: fq.clone().multiply(eq(...H)), spine: eq(...(k.sp || [0, 0, 0])), chest: eq(...(k.ch || [0, 0, 0])) }, tr = rig.trunk(p), W = a => V(a[0], a[1] - REST, a[2]).applyQuaternion(fq).add(p.pos), Dr = a => V(...a).applyQuaternion(fq).normalize();
    { const want = fq.clone().multiply(eq(...(k.hd || [0, 0, 0]))), rel = inv(tr.cq).multiply(want), h = Q().slerp(rel, .42); p.neck = h; p.head = inv(h).multiply(rel); }
    for (const K of ['L', 'R']) { const a = k[K], e = K === 'L' ? 1 : -1, s = rig.armIK(K, tr, W(a.h), Dr(a.p || [e * .5, -.6, -.6])); p['ua' + K] = s.ua; const fa = Q().setFromAxisAngle(X, -s.f), fw = tr.cq.clone().multiply(s.ua).multiply(fa); /* 手：手指沿 -Y，掌心 L 朝 -X、R 朝 +X */ const y = a.f ? Dr(a.f).negate() : Y.clone().applyQuaternion(fw), n = Dr(a.n || [-e, 0, 0]), x = n.clone().addScaledVector(y, -n.dot(y)).normalize().multiplyScalar(-e), z = V().crossVectors(x, y), hw = basis(x, y, z), rel = inv(fw).multiply(hw); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w); const tw = cl(2 * atan2(rel.y, rel.w), -2.4, 2.4), half = Q().setFromAxisAngle(Y, tw * .64); /* 前臂分走一半以上的翻轉，手腕不擰成麻花 */ p['fa' + K] = fa.multiply(half); p['ha' + K] = inv(half).multiply(rel); }
    for (const [K, g] of [['L', k.l], ['R', k.r]]) { const an = g.w ? V(...g.w) : W(g.a), s = rig.legIK(K, p.pos, p.hips, an, Dr(g.k || [K === 'L' ? .08 : -.08, 0, 1])); p['th' + K] = s.th; p['sh' + K] = Q().setFromAxisAngle(X, s.k); p['ft' + K] = inv(p.hips.clone().multiply(s.th).multiply(p['sh' + K])).multiply(fq.clone().multiply(eq(...(g.q || [0, 0, 0])))); }
    return p;
  };
  const JN = ['hips', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'];
  // steps：踩地。{K,t0 接觸,t1 離地,x,z,yaw,pit(s) 腳跟角度,in 進入秒數,out 離開秒數}
  const Clip = (rig, keys, steps, lag = LAG) => {
    const P = keys.map(k => solve(rig, k)), T = keys.map(k => k.t), E = keys.map(k => k.e == null ? 1 : k.e), C = { pos: spline(T, P.map(p => p.pos.toArray()), E) };
    // 旋轉用「相對前一個關鍵的旋轉向量」插值：大角度也等速，不會在中間突然甩一下。角速度在關鍵點連續
    const far = []; for (const j of JN) { const q = P.map(p => p[j].clone()); for (let i = 1; i < q.length; i++) if (q[i].dot(q[i - 1]) < 0) q[i].set(-q[i].x, -q[i].y, -q[i].z, -q[i].w); const n = q.length, R = [], w = []; for (let i = 0; i < n - 1; i++) { R.push(log(inv(q[i]).multiply(q[i + 1]))); const a = R[i].length() / D; if (a > 115) far.push([j, T[i], T[i + 1], Math.round(a)]); } for (let i = 0; i < n; i++) { if (!i || i === n - 1) { w.push(V()); continue; } const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], a = R[i - 1].clone().multiplyScalar(1 / h0), b = R[i].clone().multiplyScalar(1 / h1), m = a.clone().multiplyScalar(h1).addScaledVector(b, h0).multiplyScalar(E[i] / (h0 + h1)), L = 2.5 * min(a.length(), b.length()); if (m.length() > L) m.setLength(L || 1e-9); w.push(m); }
      C[j] = s => { if (s <= T[0]) return q[0].clone(); if (s >= T[n - 1]) return q[n - 1].clone(); let i = 0; while (s > T[i + 1]) i++; const h = T[i + 1] - T[i], u = (s - T[i]) / h, v = u * u, k = v * u, r = V().addScaledVector(w[i], (k - 2 * v + u) * h).addScaledVector(R[i], 3 * v - 2 * k).addScaledVector(jinv(R[i], w[i + 1]), (k - v) * h); return q[i].clone().multiply(ex(r)); }; }
    // 身體重心的路線再抹平一次：速度沒有折角；接地前後縮小範圍，力道才不會糊掉
    const root = s => { const w = mix(.10, .025, sg(s, 2.7, 3.1)) + .05 * sg(s, 3.9, 4.4), o = V(); let k = 0; for (let i = -4; i <= 4; i++) { const e = Math.exp(-i * i / 6); o.addScaledVector(V(...C.pos(max(0, s + i * w / 4))), e); k += e; } return o.multiplyScalar(1 / k); };
    const foot = (K, s) => { let o = null; for (const c of steps) if (c.K === K) { const w = sg(s, c.t0 - c.in, c.t0) * (1 - sg(s, c.t1, c.t1 + c.out)); if (w > 0) { const f = c.at ? c.at(s) : {}; if (c.fall && s < c.t0) { const a = root(s), b = root(c.t0); f.x = c.x + a.x - b.x; { const h = max(0, a.y - b.y); f.y = h * h / (h + .035); } /* 腳先往下探，碰地那一刻已經很慢 */ f.z = c.z + a.z - b.z; } o = { w, x: f.x ?? c.x, y: f.y || 0, z: f.z ?? c.z, yaw: f.yaw ?? c.yaw, pit: f.pit ?? (c.pit ? c.pit(s) : 0), kd: c.kdf ? c.kdf(s) : c.kd, on: s >= c.t0 && s <= c.t1, mv: !!(c.mv && s >= c.mv[0] && s <= c.mv[1]) }; } } return o; };
    return { T, far, foot, end: T[T.length - 1], at(s, full = true) { const L = typeof lag === 'function' ? lag(s) : lag, p = { pos: root(s) }; for (const j of JN) p[j] = C[j](s - (L[j] || 0)); if (Clip.life) Clip.life(s, p);
      if (full) for (const K of ['L', 'R']) { const c = foot(K, s); p['c' + K] = c; if (!c) continue; const F = rig.foot(c.x, c.y, c.z, c.yaw, c.pit), k = rig.legIK(K, p.pos, p.hips, F.a, V(sin((c.kd ?? c.yaw) * D), 0, cos((c.kd ?? c.yaw) * D))), th = p['th' + K].slerp(k.th, c.w), sh = p['sh' + K].slerp(Q().setFromAxisAngle(X, k.k), c.w); p['ft' + K].slerp(inv(p.hips.clone().multiply(th).multiply(sh)).multiply(F.q), c.w); } return p; } };
  };
  // 臉：在她自己的臉上多加三個控制（閉口微笑、抬眉、眼珠上下）。用複製的模型，別的角色不受影響
  const face = B => { const f = B.vr.face, m = B.vr.mood; if (m.length > 4) return m; const g = f.geometry.clone(), P = g.attributes.position.array, n = P.length / 3, I = g.index.array, gl = g.morphAttributes.position[3].array, st = (a, b, v) => sm(cl((v - a) / (b - a), 0, 1));
    const pa = Array.from({ length: n }, (_, i) => i), fd = a => { while (pa[a] !== a) a = pa[a] = pa[pa[a]]; return a; }, ky = new Map(), lo = new Float32Array(n).fill(9); for (let i = 0; i < n; i++) { const k = P[i * 3].toFixed(5) + P[i * 3 + 1].toFixed(5) + P[i * 3 + 2].toFixed(5); if (ky.has(k)) pa[fd(i)] = fd(ky.get(k)); else ky.set(k, i); } for (let i = 0; i < I.length; i += 3) { pa[fd(I[i])] = fd(I[i + 1]); pa[fd(I[i + 1])] = fd(I[i + 2]); } for (let i = 0; i < n; i++) { const r = fd(i); lo[r] = Math.min(lo[r], P[i * 3 + 1]); }
    const S = new Float32Array(P.length), E = new Float32Array(P.length), U = new Float32Array(P.length); for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], ax = Math.abs(x); if (z > .05 && y < .066) { const w = (1 - st(.011, .024, Math.abs(y - .0375))) * st(.004, .022, ax) * (1 - st(.028, .046, ax)); S[i * 3 + 1] = .0034 * w; S[i * 3] = Math.sign(x) * .0012 * w; } if (lo[fd(i)] > .1165 && z > .055) E[i * 3 + 1] = .0034 - .0012 * st(.02, .07, ax); if (gl[i * 3]) U[i * 3 + 1] = .0026; }
    for (const a of [S, E, U]) g.morphAttributes.position.push(new THREE.BufferAttribute(a, 3)); m.push(0, 0, 0); B.bones.head.children.forEach(o => { if (o.morphTargetInfluences === m) o.geometry = g; }); return m; };
  // 眼睛要看的點 → 眼珠往左右、上下轉多少（度，以頭為準）
  const look = (B, t) => { const v = B.bones.head.worldToLocal(t.clone()).sub(V(0, .095, .07)); return [Math.atan2(v.x, v.z) / D, Math.atan2(v.y, Math.hypot(v.x, v.z)) / D]; };
  G.V3 = { spline, log, ex, basis, X, Y, REST, face, look, V, Q, eq, inv, D, cl, mix, sm, sg, spline, Rig, Clip, solve, JN, LAG, REST, SOLE, TOE, HEEL };
})();
