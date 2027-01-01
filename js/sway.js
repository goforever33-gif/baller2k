'use strict';
// 會動的時裝：翅膀、披風、圍巾、項鍊、兔耳朵各有幾根自己的骨頭，用彈簧跟著身體甩；霓虹閃電的鞋底會拉出光帶。只管好看，不影響比賽判定。
{
  const S = Math.sin, C = Math.cos, D = Math.PI / 180, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // b 是身上那件用的骨頭（掛在胸口），e 是頭上那件用的（掛在頭上）。y 是站姿時的高度
  const BONES = ['b0', 'b1', 'b2', 'b3', 'e0', 'e1'];
  const EAR = 1.807, RIG = {
    // 每邊翅膀兩節：根部和外側，外側會慢半拍
    wings: { b: [[.045, 1.3, -.2], [.23, 1.42, -.24, 'b0'], [-.045, 1.3, -.2], [-.23, 1.42, -.24, 'b2']], w: t => { const c = t.W('chest'), q = {}; for (const [k, a, b] of [[1, 'b0', 'b1'], [-1, 'b2', 'b3']]) { q[k] = []; for (let i = 0; i <= 12; i++) q[k].push([t.W(a, i / 12, 'chest'), t.W(b, i / 12, a)]); } return (y, x) => { const d = Math.hypot(x, (y - 1.3) * .8), k = x < 0 ? -1 : 1; return Math.abs(x) < .03 ? c : d < .16 ? q[k][Math.round(sm(.03, .11, d) * 12)][0] : q[k][Math.round(sm(.16, .38, d) * 12)][1]; }; } },
    // 披風三節
    cape: { b: [[0, 1.43, -.1], [0, 1.2, -.16, 'b0'], [0, .96, -.21, 'b1']], w: t => { const c = t.W('chest'), m = [['b0', 'chest'], ['b1', 'b0'], ['b2', 'b1']].map(([a, b]) => { const r = []; for (let i = 0; i <= 12; i++) r.push(t.W(a, i / 12, b)); return r; }), at = (r, a, b, y) => r[Math.round(clamp((a - y) / (a - b), 0, 1) * 12)]; return (y, x, z) => z > -.05 || y > 1.44 ? c : y > 1.3 ? at(m[0], 1.44, 1.35, y) : y > 1.08 ? at(m[1], 1.3, 1.1, y) : at(m[2], 1.06, .86, y); } },
    scarf: { b: [[.02, 1.4, .13], [.03, 1.27, .155, 'b0']], w: t => { const c = t.W('chest'), a = t.W('chest', .6, 'neck'), m = [], n = []; for (let i = 0; i <= 10; i++) { m.push(t.W('b0', i / 10, 'chest')); n.push(t.W('b1', i / 10, 'b0')); } return (y, x, z) => z > .1 && y < 1.41 ? y > 1.33 ? m[Math.round(sm(1.41, 1.35, y) * 10)] : n[Math.round(sm(1.33, 1.21, y) * 10)] : y > 1.43 ? a : c; } },
    bunny: { e: d => [[.085, EAR + d, -.02], [-.085, EAR + d, -.02]], w: t => { const m = ['e0', 'e1'].map(k => { const r = []; for (let i = 0; i <= 8; i++) r.push(t.W(k, i / 8, 'head')); return r; }); return (y, x) => m[x < 0 ? 1 : 0][Math.round(sm(1.8, 1.86, y) * 8)]; } }
  };
  for (const [k, lo] of [['chain', 1.33], ['gold', 1.27]]) RIG[k] = { b: [[0, 1.455, .02]], w: t => { const m = []; for (let i = 0; i <= 12; i++) m.push(t.W('b0', i / 12, 'chest')); return y => m[Math.round(sm(1.44, lo, y) * 12)]; } };

  RIG.iwings = RIG.wings; RIG.fcloak = RIG.cape; // 冰晶之翼、獵鷹羽衣用同一套骨頭
  const Y = G.sway = {
    N: BONES, w: (id, t) => RIG[id] && RIG[id].w(t), cam: null, scene: null, calm: false,
    // 商店試穿時示範給人看：站一下、動一下。slot 是現在看的那一格
    show(b, slot) { const m = b.mv; if (!m || Y.calm) return null; const what = slot === 0 ? m.ear : slot === 2 ? m.id : slot === 3 ? m.neon : ''; if (!what) return null; const c = m.age % 6.6, k = sm(1, 1.5, c) * (1 - sm(4.6, 5.1, c)); /* y 轉到哪個角度最好看，far 鏡頭要退多少 */ return what === 'wings' ? { demo: c > 1.5 && c < 3.4 ? 1 : 0, go: 0, k: sm(.9, 1.5, c) * (1 - sm(4, 4.8, c)), y: 2.8, far: sm(.9, 1.5, c) * (1 - sm(4, 4.8, c)) * .8 } : { demo: 0, go: 5.8 * k, k, y: slot === 3 ? -1.15 : what === 'cape' ? -2.1 : -.6, far: slot === 3 ? k : 0 }; },
    // 這位球員穿了會動的東西嗎？有就在骨架後面多接六根
    rig(wear, rest, d) { const o = {}; let any = false; for (const id of wear || []) { const r = RIG[id]; if (!r) continue; const L = r.e ? r.e(d) : r.b; L.forEach((v, i) => { o[(r.e ? 'e' : 'b') + i] = v; any = true; }); } if (!any) return null; return BONES.map(n => { const v = o[n], up = n[0] === 'e' ? 'head' : v && v[3] || 'chest', u = v && v[3] ? o[v[3]] : rest[up], k = up === 'head' ? 1 / 1.13 : 1; return [n, up, v ? (v[0] - u[0]) * k : 0, v ? (v[1] - u[1]) * k : 0, v ? (v[2] - u[2]) * k : 0]; }); },
    make: (b, wear) => { b.gw = wear || []; const id = ({ iwings: 'wings', fcloak: 'cape' })[(wear || [])[2]] || (wear || [])[2], m = { id: RIG[id] && RIG[id].b ? id : '', ear: (wear || [])[0] === 'bunny', neon: ['neon', 'ice', 'freya'].includes((wear || [])[3]), cold: (wear || [])[3] === 'ice', frey: (wear || [])[3] === 'freya', a: {}, t: Math.random() * 9, age: 0, n: 0, open: 0 }; return b.mv = m.id || m.ear || m.neon ? m : null; },
    step(b, dt, s) {
      const m = b.mv; if (!m || !(dt > 0)) return; const R = b.root, P = R.position, yaw = R.rotation.y, c = b.cur, k = Y.K, A = m.a; m.age += dt; dt = Math.min(dt, .1); m.t += dt;
      // 速度自己從位置量，這樣上籃、灌籃、被撞開都算得到。瞬間移動就重來
      const q = m.p; let vx = 0, vy = 0, vz = 0, w = 0; if (q) { vx = (P.x - q[0]) / dt; vy = (P.y - q[1]) / dt; vz = (P.z - q[2]) / dt; w = (yaw - q[3]) % (Math.PI * 2); if (w > Math.PI) w -= Math.PI * 2; if (w < -Math.PI) w += Math.PI * 2; w /= dt; } if (Math.hypot(vx, vz) > 16 || Math.abs(vy) > 14) { vx = vy = vz = w = 0; if (m.tr) m.tr.n = 0; } m.p = [P.x, P.y, P.z, yaw];
      const sn = S(yaw), cs = C(yaw), f0 = vx * sn + vz * cs + (s.wind || 0), l0 = vx * cs - vz * sn, e = m.n++ ? 1 - Math.exp(-dt * 14) : 1, pf = m.f || 0; m.f = lerp(pf, f0, e); m.l = lerp(m.l || 0, l0, e); m.u = lerp(m.u || 0, clamp(vy, -7, 7), e); m.w = lerp(m.w || 0, clamp(w, -14, 14), e); const F = m.f, U = m.u, L = m.l, Q = m.w, T = m.t, acc = m.n > 1 ? clamp((F - pf) / dt, -30, 30) : 0, B = b.bones, v = Math.hypot(F, L), run = clamp(v / 6.5, 0, 1), one = m.n === 1;
      // 彈簧：n 名字、to 目標、w0 多快、z 多快停下來
      const sp = (n, to, w0, z, lo = -9, hi = 9) => { let o = A[n]; if (!o || one) { A[n] = [clamp(to, lo, hi), 0]; return A[n][0]; } for (let i = 0, N = Math.ceil(dt * 90), h = dt / N; i < N; i++) { o[1] += ((to - o[0]) * w0 * w0 - o[1] * 2 * z * w0) * h; o[0] += o[1] * h; } if (o[0] < lo) { o[0] = lo; if (o[1] < 0) o[1] = 0; } else if (o[0] > hi) { o[0] = hi; if (o[1] > 0) o[1] = 0; } return o[0]; };
      const hx = c[k.hx] * D, Pc = hx + (c[k.sx] + c[k.cx]) * D, Rc = (c[k.hz] + c[k.sz] + c[k.cz]) * D;
      if (m.id === 'cape') {
        // 往後飄的角度：越快越高，下墜時往上掀，轉圈時甩開。身體和大腿往後時會把它頂出去，才不會穿過去
        const leg = hx * .65 - Math.min(c[k.lt], c[k.rt]) * D, G0 = F > 0 ? .98 * (1 - Math.exp(-Math.pow(F / 5, 1.6))) : 0, up = clamp(-U * .17, -.25, 1.1), tw = Math.min(.8, Math.abs(Q) * .1), t0 = G0 + up + tw, fl = .018 + .02 * Math.min(8, Math.abs(F) + Math.abs(U) * .6), sd = clamp(-L * .075, -.5, .5);
        const a = sp('a', t0 * .72 + S(T * (6 + F * .7)) * fl * .3, 13, .55, Pc - .04, 1.7), d = sp('b', t0 + S(T * (6 + F * .7) - 1.3) * fl * .8, 11, .42, Math.max(lerp(Pc, hx, .6) - .06, a - .5), 2.1), g = sp('c', t0 * 1.06 + S(T * (6 + F * .7) - 2.7) * fl * 1.7, 9, .34, Math.max(hx - .1, leg - .16, d - .6), 2.4), r = sp('r', sd + S(T * 1.3) * .015, 8, .4, -.7, .7), r2 = sp('q', sd * .7 + S(T * (4 + F * .5)) * fl * .5, 6.5, .3, -.6, .6), y = sp('y', clamp(-Q * .05, -.45, .45), 8, .5);
        B.b0.rotation.set(a - Pc, y, r * .7 - Rc); B.b1.rotation.set(d - a, y * .4, r2 * .5); B.b2.rotation.set(g - d, 0, r2 * .5);
      } else if (m.id === 'wings') {
        // 站著輕輕呼吸，跑步時往後收，起跳灌籃時張到最大再拍一下
        const f = s.f, dunk = s.st === 'hang' || s.st === 'fin' && f && f.kind !== 'lay' && s.t > f.Tr - .06, air = P.y > .16, go = dunk || s.demo > 0, was = m.go; m.go = go; if (go) m.gt = was ? m.gt + dt : 0; if (go && !was && P.y >= 0) m.burst = true;
        const joy = !go && (s.cheer || s.cel) && !s.sad, beat = go ? S(Math.min(m.gt * 13, 40)) * Math.exp(-m.gt * 1.1) : joy ? S(T * 9) : 0, home = s.st === 'show' || s.cel, calm = Y.calm ? .4 : 1;
        const to = go ? -.16 - beat * .5 * calm : joy ? .16 + beat * .42 * calm : air ? .12 : home ? .2 + S(T * 1.5) * .09 : s.sad ? 1.15 : .3 + run * .62 + S(b.ph * Math.PI * 4) * .1 * run, a = sp('a', to, go || joy ? 24 : 11, go ? .62 : .5, -.6, 1.35), lag = clamp(-(A.a[1] || 0) * .055, -.6, .6), tip = sp('t', lag + (go ? .06 : .1 + run * .12), 17, .45, -.8, .8), dn = sp('d', go ? .56 : joy ? .1 : s.sad ? .42 : run * .16, 12, .5), z = sp('z', go ? 1.42 : 1, 13, .55, .8, 1.6), lean = sp('l', clamp(L * .03, -.2, .2), 9, .5);
        for (const [i, j, e] of [['b0', 'b1', 1], ['b2', 'b3', -1]]) { B[i].rotation.set(0, e * a, -e * dn + lean); B[i].scale.setScalar(z); B[j].rotation.set(0, e * tip, -e * dn * .35); } m.open = clamp((z - 1) / .42, 0, 1);
      } else if (m.id) {
        // 圍巾尾巴和項鍊掛在胸前：只能往前盪，不能穿進身體
        const sc = m.id === 'scarf', step = Math.abs(S(b.ph * Math.PI * 2)) * run, hang = -Math.max(0, Pc) * .85, to = hang - clamp(-U * .13, 0, .9) - clamp(-acc * .02, 0, .5) - step * (sc ? .42 : .24) - Math.min(.7, Math.abs(Q) * .07), mx = sc ? -1.35 : -.62;
        const a = sp('a', to, sc ? 11 : 15, .32, mx, .02), r = sp('r', clamp(-L * .07, -.5, .5) - Rc + S(T * (sc ? 1.6 : 2)) * .02 + S(b.ph * Math.PI * 2) * run * (sc ? .32 : .15) + clamp(Q * .05, -.4, .4), sc ? 9 : 12, .28, -.7, .7); B.b0.rotation.set(a, 0, r * (sc ? .8 : .6));
        if (sc) { const d = sp('b', to * .55 + S(T * (5 + run * 6)) * .1 * run, 8, .25, -.9, .12), g = sp('q', r * .6, 7, .25, -.5, .5); B.b1.rotation.set(d, 0, g); }
      }
      if (m.ear) {
        // 兔耳朵：跑步往後倒，落地會彈，偶爾抖一下
        const tw = (T + (b.ch.no || 0)) % 3.7, tk = tw < .34 ? S(tw * 37) * .2 * (1 - tw / .34) : 0, to = -clamp(F * .115, -.2, .72) - clamp(U * .1, -.45, .5) + Math.abs(S(b.ph * Math.PI * 2)) * run * .22, x = sp('e', to, 17, .2, -.95, .6), z = sp('f', clamp(-L * .05, -.3, .3) + clamp(-U * .05, -.15, .3), 15, .2, -.5, .5);
        B.e0.rotation.set(x + tk * .3, 0, z * .6 - Math.max(0, -U) * .03); B.e1.rotation.set(x * 1.25 - tk, 0, z * .6 + Math.max(0, -U) * .05 + tk * .4);
      }
      if (m.neon) trail(b, m, dt, s, v, sn, cs);
    },
    drop(b) { const t = b.mv && b.mv.tr; if (!t) return; if (t.o.parent) t.o.parent.remove(t.o); t.o.geometry.dispose(); t.o.material.dispose(); b.mv.tr = null; }
  };

  // ---------- 霓虹光帶 ----------
  // 記住腳跟剛剛走過的路，連成一條永遠面向鏡頭的帶子，越舊越細越淡
  const V = new THREE.Vector3(), COL = [G.lin ? G.lin('#12c8ff') : new THREE.Color('#12c8ff'), G.lin ? G.lin('#ff2ac4') : new THREE.Color('#ff2ac4')], HEEL = [new THREE.Vector3(.004, -.055, -.07), new THREE.Vector3(-.004, -.055, -.07)], LIFE = .42, FRE = ['#7dffe0', '#a98aff'].map(c => G.lin ? G.lin(c) : new THREE.Color(c)), ICE = ['#7fe0ff', '#dff6ff'].map(c => G.lin ? G.lin(c) : new THREE.Color(c)); // 冰刃戰靴的冰痕
  const trail = (b, m, dt, s, v, sn, cs) => {
    const par = b.root.parent; if (!Y.cam || par !== Y.scene) return; let t = m.tr; const N = G.q.low ? 32 : 56;
    if (!t) { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4 * 4), 4)); for (let f = 0; f < 2; f++) for (let i = 0; i < N - 1; i++) { const a = (f * N + i) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); o.frustumCulled = false; o.renderOrder = 3; t = m.tr = { o, L: [[], []], n: 0 }; }
    if (t.o.parent !== par) par.add(t.o); t.o.visible = b.root.visible; if (!t.n++) t.L = [[], []]; const wind = (s.wind || 0) * dt, P = t.o.geometry.attributes.position, K = t.o.geometry.attributes.color, cam = Y.cam.position, pw = m.pw = lerp(m.pw || 0, clamp((v - 1.7) / 2.8, 0, 1) || (b.root.position.y > .2 ? .8 : 0), 1 - Math.exp(-dt * 9)), wide = s.wind || s.st === 'show' ? .034 : .062;
    ['ftL', 'ftR'].forEach((n, f) => {
      const h = t.L[f], bo = b.bones[n]; bo.updateWorldMatrix(true, false); V.copy(HEEL[f]).applyMatrix4(bo.matrixWorld); for (const p of h) { p[3] += dt; p[0] -= sn * wind; p[2] -= cs * wind; } while (h.length && (h[h.length - 1][3] > LIFE || h.length > N / 2 - 1)) h.pop(); const z = h[0], z1 = h[1]; if (z && z1 && Math.hypot(z[0] - z1[0], z[1] - z1[1], z[2] - z1[2]) < (G.q.low ? .07 : .04)) { z[0] = V.x; z[1] = V.y; z[2] = V.z; z[3] = 0; z[4] = pw; } else h.unshift([V.x, V.y, V.z, 0, pw]);
      // 兩點中間補一個彎過去的點，手機掉格時也不會折一角一角的
      const H = []; for (let i = 0; i < h.length; i++) { const b1 = h[i], b2 = h[i + 1]; H.push(b1); if (!b2) break; const a0 = h[i - 1] || b1, a3 = h[i + 2] || b2; H.push(b1.map((x, k) => k < 3 ? (x + b2[k]) * .5625 - (a0[k] + a3[k]) * .0625 : (x + b2[k]) / 2)); }
      const E = H.length - 1; for (let i = 0; i < N; i++) { const q = H[Math.min(i, E)], a = H[Math.max(0, Math.min(i, E) - 1)], c = H[Math.min(i + 1, E)], j = (f * N + i) * 2, tx = a[0] - c[0], ty = a[1] - c[1], tz = a[2] - c[2], ex = cam.x - q[0], ey = cam.y - q[1], ez = cam.z - q[2]; let nx = ty * ez - tz * ey, ny = tz * ex - tx * ez, nz = tx * ey - ty * ex; const l = Math.hypot(nx, ny, nz) || 1, u = i <= E ? 1 - q[3] / LIFE : 0, r = wide * (.3 + .7 * u) * .5 / l; nx *= r; ny *= r; nz *= r; P.setXYZ(j, q[0] + nx, Math.max(.012, q[1] + ny), q[2] + nz); P.setXYZ(j + 1, q[0] - nx, Math.max(.012, q[1] - ny), q[2] - nz); const e = G.q.low ? 1.1 : 1.7, al = Math.min(1, u * 1.5) * u * q[4] * .95, k = (m.frey ? FRE : m.cold ? ICE : COL)[f]; K.setXYZW(j, k.r * e, k.g * e, k.b * e, al); K.setXYZW(j + 1, k.r * e, k.g * e, k.b * e, al); }
    }); P.needsUpdate = K.needsUpdate = true;
  };
}
