'use strict';
// AURA 絲綢髮質重製（只換登場這一份頭髮；髮型、長度、配色與物理節點沿用 aurav41／42-hair.js，那兩個檔不動）
// 結構：主髮束（原髮片）→ 中型髮束 → 細髮絲 → 游離碎髮。中型與細絲借主髮束的骨節，另加自己的延遲與微動，所以不增加物理計算
(() => {
  const W = G.V3, { V, cl, sm } = W, { sin, cos, PI, abs, max, min, hypot, floor, atan2, round } = Math, V41 = G.V41, B0 = V41.Hair, hash = V41.hash, mix = (a, b, k) => a + (b - a) * k, st = (a, b, v) => sm(cl((v - a) / (b - a), 0, 1));
  const H2 = V41.H2 = { on: true, 結構: true, 微動: 1, 延遲: 1, 高光: 1, 虹彩: 1, 暗部: 1, 阻尼: 2.5, 上限: 2.6 };
  // 每一層要長出幾條：[中型, 細絲, 往外散多少, 中型半寬]
  const KIDS = { 後腦主髮束: [6, 2, .010, .0068], 外層輕盈髮束: [5, 2, .011, .0060], 後腦內層: [2, 0, .010, .0070], 馬尾: [5, 2, .010, .0058], 額前主瀏海: [3, 0, .0036, .0027], 額前細碎瀏海: [2, 0, .0028, .0022], 側瀏海: [3, 1, .0046, .0030], 耳側碎髮: [2, 2, .0070, .0020] };
  // 太陽穴的頭皮：原本的細紋是橫的，改成從頭頂往下順，並壓到髮根的深色
  const sc0 = V41.scalp; V41.scalp = B => { const r = sc0(B); B.root.traverse(o => { if (!o.isMesh || !Array.isArray(o.material) || !o.material[0].map) return; o.material.forEach(m => { const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = s => { f.call(m, s); const a = 'float a=atan(d.x,-d.y+.06)*22.+d.z*30.,'; if (s.fragmentShader.includes(a)) s.fragmentShader = s.fragmentShader.replace(a, 'float a=atan(vFp.x,vFp.z+.012)*34.+vFp.y*5.,').replace('*(.55+.62*n)', '*(.56+.42*n)'); }; m.customProgramCacheKey = () => k.call(m) + 'h2'; m.needsUpdate = true; }); }); return r; };

  V41.Hair = class extends B0 {
    // 游離碎髮：原本最寬 7 公釐、扁平半透明，近看像膠帶；收成真正的髮絲粗細
    extra() { super.extra(); for (const s of this.S) if (s.fine) s.w = .00045 + min(.00075, s.w * .28); // 最長的游離絲減半
      let n = 0; for (const s of this.S) if (s.fine && /外層|獨立/.test(s.layer) && s.L > .45 && n++ % 2) s.w = 0; }
    // 耳後兩片內層髮原本穿過耳朵：耳朵高度那一段往後讓開
    ear() { const P = this.mesh.geometry.attributes.position, HD = this.HD; this.讓耳 = []; for (const s of this.S) if (!s.fine && !/瀏海|馬尾|耳側/.test(s.layer)) { let q = null; for (let u = .1; u < 1; u += .02) { const p = s.at(u); if (p.y - HD.y < .075) { q = p; break; } } if (!q || abs(q.x) > .134 || q.z - HD.z < -.012 || q.z - HD.z > .04) continue; this.讓耳.push(s.id); for (const v of s.vi) { const y = P.getY(v) - HD.y; P.setZ(v, P.getZ(v) - .050 * st(-.16, .0, y) * (1 - st(.11, .22, y))); } } }
    build() { super.build(); this.ear(); this.kids(); this.shade(); const m = this.mesh, U = this.U, p0 = m.onBeforeRender; m.onBeforeRender = (r, s, cam, ...z) => { U.uE.value.setFromMatrixPosition(cam.matrixWorld); { const rt = r.getRenderTarget(); U.uPx.value = 2 / cam.projectionMatrix.elements[5] / (rt ? rt.height : r.domElement.height); } U.uM.value.set(H2.高光, H2.虹彩, H2.暗部, H2.微動); p0.call(m, r, s, cam, ...z); }; }
    // ---------- 中型髮束與細絲：貼著主髮束的表面長，越往尾端越散開 ----------
    kids() { const g = this.mesh.geometry, L = this.S, HD = this.HD, at = g.attributes, n0 = at.position.count, P = Array.from(at.position.array), N = Array.from(at.normal.array), UV = Array.from(at.uv.array), A = Array.from(at.aA.array), T = Array.from(at.aT.array), SI = Array.from(at.skinIndex.array), SW = Array.from(at.skinWeight.array), I = Array.from(g.index.array), K = [], O = [], own = [];
      for (const s of L) { const w = s.fine ? s.w : s.wide; s.vn = s.fine ? 0 : 1; s.sw = w; }
      { let i = 0; const lock = new Int32Array(n0); for (const s of L) if (!s.fine) for (const v of s.vi) lock[v] = s.id; let q = n0 - L.filter(s => s.fine).length * 34; for (const s of L) if (s.fine) for (let k = 0; k < 34; k++) lock[q++] = s.id; for (; i < n0; i++) { const s = L[lock[i]]; K.push(s.fine ? .55 + .5 * s.r2 : 0, s.fine ? .8 + .5 * s.r3 : 0, s.r * 40 + s.id * 7.3, s.fine ? 2 : 0); O.push(1, 1, s.layer === '後腦內層' ? 1.5 : s.sw * 900); own.push(s.id); } }
      const p = V(), nr = V(), e = V(), o = V(), q0 = V(), cnt = { 主髮束: L.filter(s => !s.fine).length, 中型髮束: 0, 細髮絲: 0, 游離碎髮: L.filter(s => s.fine).length }; let i = n0; this.run = [];
      if (H2.結構) for (const s of L) { const kd = !s.fine && KIDS[s.layer]; if (!kd) continue; const vs = s.vi.map(v => ({ u: A[v * 4], a: A[v * 4 + 1], p: V(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]) }));
        // 主髮束表面上的一點：只取朝外的那一面
        const surf = (u, a, out) => { const c = s.at(u); let w = 0; const r = V(); for (const v of vs) { const du = (v.u - u) * 9, da = (v.a - a) * 1.9, d = q0.copy(v.p).sub(c).dot(out), k = Math.exp(-du * du - da * da + cl(d * 260, -3, 3)); w += k; r.addScaledVector(q0.copy(v.p).sub(s.at(v.u)), k); } return w > 1e-6 ? r.multiplyScalar(1 / w).add(c) : c; };
        const tot = kd[0] + kd[1], NT = 2; for (let k = 0; k < tot; k++) { const fine = k >= kd[0], r = j => hash(s.id * 31.7 + k * 11.3 + j * 5.9 + 3), KN = s.L > .4 ? (fine ? 16 : 20) : 13, nA = fine ? 2 : 3;
          const stray = r(16) < (fine ? .30 : .05), a0 = cl((fine ? r(1) * 2 - 1 : (k + .5 + (r(1) - .5) * .85) / kd[0] * 2 - 1), -.95, .95) * .9, tg0 = floor(cl(a0 * .5 + .5, 0, .999) * NT), u0 = fine ? mix(.0, .45, r(2)) : mix(0, .34, r(2) * r(2)), TL = hash(s.id * 7.7 + tg0 * 5) , len = (/瀏海/.test(s.layer) ? .985 : 1.0) * (stray ? mix(.86, 1.04, r(3)) : mix(.90, 1.0, TL) - .07 * r(3) * r(3)), wd = (fine ? mix(.00042, .0008, r(4)) : kd[3] * mix(.55, 1.45, r(4))), tg = (floor(cl(a0 * .5 + .5, 0, .999) * NT) + .5) / NT * 2 - 1, dr = (tg * .55 + (hash(s.id * 3.3 + tg * 9) - .5) * .9 + (stray ? (r(5) - .5) * 1.8 : (r(5) - .5) * .12)) * kd[2], lf = (fine ? .0045 : .0012 + .0042 * ((k * .618 + s.r) % 1)) * mix(.85, 1.15, r(6)), hc = j => stray ? r(j) : cl(hash(s.id * 5.1 + tg * 13 + j) + (r(j) - .5) * .10, 0, 1), cu = kd[2] * mix(.55, 1.5, hc(7)) * (hc(8) < .5 ? -1 : 1), f1 = mix(1.4, 3.0, hc(9)), ph = hc(10) * 6.28, sd = r(11) * 97 + 3, C = [];
          for (let q = 0; q <= KN; q++) { const x = q / KN, u = u0 + (len - u0) * x, uc = min(1, u), c = s.at(uc), T0 = s.at(min(1, uc + .05)).sub(s.at(max(0, uc - .05))).normalize(); o.copy(c).sub(HD); o.y = o.y > .05 ? o.y - .05 : 0; o.normalize(); o.addScaledVector(T0, -o.dot(T0)).normalize(); e.crossVectors(T0, o).normalize(); const pt = surf(uc, mix(a0, stray ? a0 : tg * .72 + (a0 - tg) * .10, st(.25, 1, uc)), o); if (u > 1) pt.addScaledVector(T0, (u - 1) * s.L); const v = u * u; pt.addScaledVector(o, lf * st(0, .22, x) * (1 + 1.2 * v)).addScaledVector(e, dr * u ** 1.9 + cu * v * sin(ph + u * f1 * 2.4)).addScaledVector(o, cu * .55 * v * sin(ph * 1.7 + u * f1 * 1.9)); C.push({ p: pt, o: o.clone(), e: e.clone(), u: uc, x }); }
          
          const tw = (r(12) - .5) * .35; for (let q = 0; q <= KN; q++) { const c = C[q], T0 = C[min(KN, q + 1)].p.clone().sub(C[max(0, q - 1)].p).normalize(), w = wd * st(-.03, .30, c.x) * (1 - c.x ** (fine ? 2 : 2.2)) + .00006; e.copy(c.e).applyAxisAngle(T0, tw * c.x); nr.crossVectors(e, T0).normalize(); const fp = nr.dot(c.o) < 0 ? -1 : 1; nr.multiplyScalar(fp);
            for (let z = 0; z < nA; z++) { const ac = nA === 2 ? z * 2 - 1 : z - 1; p.copy(c.p).addScaledVector(e, ac * w).addScaledVector(nr, nA === 3 && !ac ? w * .55 : 0); P.push(p.x, p.y, p.z); const nn = nr.clone().addScaledVector(e, ac * .75).normalize(); N.push(nn.x, nn.y, nn.z); UV.push(.55, c.u); A.push(c.x, ac * fp, s.r, min(.98, s.depth + .10) + (fine ? 2 : 0)); T.push(T0.x, T0.y, T0.z);
              const xx = c.u * s.n, cc = min(s.n - 1, floor(xx)), f = xx - cc, ww = [.5 * (1 - f) * (1 - f), .5 + f * (1 - f), .5 * f * f]; for (let j = 0; j < 3; j++) { SI.push(xx < .5 && j === 0 ? 0 : s.o - s.id + cl(cc - 1 + j, 0, s.n - 1) + 1); SW.push(ww[j]); } SI.push(0); SW.push(0);
              K.push(fine ? mix(.6, 1.25, r(14)) : mix(.12, .62, r(14)), fine ? mix(.7, 1.3, r(15)) : mix(.25, .7, r(15)), sd, fine ? 2 : 1); O.push(1, 1, wd * 900); own.push(s.id);
              if (q < KN && z < nA - 1) I.push(i, i + 1, i + nA, i + 1, i + nA + 1, i + nA); i++; } }
          cnt[fine ? '細髮絲' : '中型髮束']++; this.run.push([i - (KN + 1) * nA, KN + 1, nA]); } }
      const F = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); F('position', P, 3); F('normal', N, 3); F('uv', UV, 2); F('aA', A, 4); F('aT', T, 3); F('aK', K, 4); F('aO', O, 3); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(SI), 4)); F('skinWeight', SW, 4); g.setIndex(I); this.own = own; this.tris = I.length / 3; this.層數 = cnt; }
    // ---------- 髮束間的遮蔽：從每個點往外、往光源各探三段，碰到別束就變暗（只在載入時算一次） ----------
    shade() { const g = this.mesh.geometry, P = g.attributes.position.array, O = g.attributes.aO.array, own = this.own, n = own.length, S = .008, gd = new Map(), key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, fl = v => floor(v / S); for (let i = 0; i < n; i++) { const k = key(fl(P[i * 3]), fl(P[i * 3 + 1]), fl(P[i * 3 + 2])); let c = gd.get(k); if (!c) gd.set(k, c = new Set()); c.add(own[i]); }
      const L = this.U.uL.value, HD = this.HD, o = V(), hit = (x, y, z, id) => { const c = gd.get(key(fl(x), fl(y), fl(z))); if (!c) return 0; return min(2, c.size - (c.has(id) ? 1 : 0)) / 2; }; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; o.set(x - HD.x, max(0, y - HD.y - .05), z - HD.z).normalize(); let a = 0, b = 0; for (const [d, w] of [[.008, .42], [.016, .34], [.028, .24]]) { a += w * hit(x + o.x * d, y + o.y * d, z + o.z * d, own[i]); b += w * hit(x + L.x * d, y + L.y * d, z + L.z * d, own[i]); } O[i * 3] = 1 - a; O[i * 3 + 1] = 1 - b; }
      const A = g.attributes.aA.array, C = O.slice(); for (const s of this.S) if (!s.fine) for (const v of s.vi) { let w = 0, a = 0, b = 0; for (const q of s.vi) { const k = Math.exp(-(((A[q * 4] - A[v * 4]) * 7) ** 2) - ((A[q * 4 + 1] - A[v * 4 + 1]) * 1.6) ** 2); w += k; a += C[q * 3] * k; b += C[q * 3 + 1] * k; } O[v * 3] = a / w; O[v * 3 + 1] = b / w; }
      for (const [o0, m, w] of this.run) for (let c = 0; c < 2; c++) { const q = []; for (let j = 0; j < m; j++) { let a = 0; for (let z = 0; z < w; z++) a += O[(o0 + j * w + z) * 3 + c]; q.push(a / w); } for (let r = 0; r < 5; r++) for (let j = 0, p = q[0]; j < m; j++) { const x = q[j]; q[j] = (p + 2 * x + q[min(m - 1, j + 1)]) / 4; p = x; } for (let j = 0; j < m; j++) for (let z = 0; z < w; z++) O[(o0 + j * w + z) * 3 + c] = q[j]; } g.attributes.aO.needsUpdate = true; }
    // 物理沿用舊檔，只補兩件：束內阻尼加到 3 倍（原本不足，髮鏈會自激亂甩、細髮在肩膀邊來回彈）；循環最後 2 秒接回起點（原本每 8 秒全頭跳一下）
    nodes() { super.nodes(); for (const s of this.S) if (/臉頰|耳側/.test(s.layer)) for (let j = 0; j <= s.n; j++) { const k = s.o + j; this.DR[k] *= 1.35; }
      for (let k = 0; k < this.N; k++) this.DR[k] *= /瀏海/.test(this.S[this.SI[k]].layer) ? 1.5 : 3; for (let k = 0; k < this.N; k++) this.BM[k] *= this.S[this.SI[k]].L > .4 ? .62 : .8; }
    // 原本的髮鏈會自己越甩越大（頭不動也每秒 9 公尺）：加相對頭部的空氣阻尼，太快時柔和收住；輕的束阻尼小、收得慢
    step(p, wd, em, t, h) { const { X, VV, QQ, DX, LEN, PAR, SI, PIN, FREE, S, N } = this, X0 = this.X0 || (this.X0 = new Float32Array(N * 3)); X0.set(X); super.step(p, wd, em, t, h); const a = VV[0], b = VV[1], c = VV[2], cap = H2.上限;
      for (let k = 0; k < N; k++) { if (PIN[k]) continue; const i = k * 3, pa = PAR[k], j = pa * 3, s = S[SI[k]], q = Math.exp(-h * H2.阻尼 * (s.fine ? .75 : 1) * mix(.8, 1.25, s.r2) * FREE[k]); let x = ((X[i] - X0[i]) / h - a) * q, y = ((X[i + 1] - X0[i + 1]) / h - b) * q, z = ((X[i + 2] - X0[i + 2]) / h - c) * q; const v = hypot(x, y, z), lim = cap * mix(.35, 1, this.AR[k]); if (v > lim * .5) { const g = lim * (.5 + .5 * Math.tanh((v - lim * .5) / (lim * .5))) / v; x *= g; y *= g; z *= g; }
        let dx = X0[i] + (a + x) * h - X[j], dy = X0[i + 1] + (b + y) * h - X[j + 1], dz = X0[i + 2] + (c + z) * h - X[j + 2]; const l = 1 / (hypot(dx, dy, dz) || 1e-6); dx *= l; dy *= l; dz *= l; X[i] = X[j] + dx * LEN[k]; X[i + 1] = X[j + 1] + dy * LEN[k]; X[i + 2] = X[j + 2] + dz * LEN[k]; VV[i] = (X[i] - X0[i]) / h; VV[i + 1] = (X[i + 1] - X0[i + 1]) / h; VV[i + 2] = (X[i + 2] - X0[i + 2]) / h;
        const qx = QQ[pa * 4], qy = QQ[pa * 4 + 1], qz = QQ[pa * 4 + 2], qw = QQ[pa * 4 + 3], ex = DX[i], ey = DX[i + 1], ez = DX[i + 2], tx = 2 * (qy * ez - qz * ey), ty = 2 * (qz * ex - qx * ez), tz = 2 * (qx * ey - qy * ex), L = 1 / LEN[k]; this.turn(k, pa, (ex + qw * tx + qy * tz - qz * ty) * L, (ey + qw * ty + qz * tx - qx * tz) * L, (ez + qw * tz + qx * ty - qy * tx) * L, dx, dy, dz); } }
    bake(c, hz = 60) { this.clip = c; const b = super.bake(c, hz), D = b.D, w = this.N * 3; { const Y = new Float32Array(33); for (let i = 0; i < b.n; i++) for (const s of this.S) if (s.L > .4 && s.layer !== '馬尾') for (let r = 0; r < 4; r++) { const o = i * w + s.o * 3, m = r % 2 ? -.52 : .5; for (let c = 0; c < 3; c++) { for (let j = 0; j <= s.n; j++) Y[j] = D[o + j * 3 + c]; for (let j = 2; j < s.n; j++) D[o + j * 3 + c] = Y[j] + m * st(.35, .8, this.FREE[s.o + j]) * ((Y[j - 1] + Y[j + 1]) / 2 - Y[j]); } } } // 沿髮束磨掉折角
      for (const s of this.S) if (/臉頰|耳側/.test(s.layer)) for (let j = 1; j <= s.n; j++) { const f = st(0, .3, this.FREE[s.o + j]); for (let c = 0; c < 3; c++) for (let r = 0, k = (s.o + j) * 3 + c; r < 14; r++) { let p = D[k]; for (let i = 1; i < b.n - 1; i++) { const q = D[i * w + k]; D[i * w + k] = q + f * ((p + D[(i + 1) * w + k]) / 4 - q / 2); p = q; } } } // 臉頰細髮滑過肩膀時不彈跳
      if (c.t1 !== 26) return b; const i = t => round((t - b.t0) * hz), a = i(17.5), e = i(25.5), n = 2 * hz; for (let k = 0; k < w; k++) { const d = D[a * w + k] - D[e * w + k], dv = ((D[(a + 1) * w + k] - D[a * w + k]) - (D[e * w + k] - D[(e - 1) * w + k])) * n; for (let q = 0; q <= n; q++) D[(e - n + q) * w + k] += d * sm(q / n) + dv * (q / n) ** 2 * (q / n - 1); for (let q = 1; e + q < b.n; q++) D[(e + q) * w + k] = D[(a + q) * w + k]; } return b; }
    // ---------- 查表：順便把「剛才在哪裡」放進骨節矩陣空著的第四列，給輕的髮絲做延遲 ----------
    show(b, t) { super.show(b, t); const U = this.U; U.uT.value = ((t % 8) + 8) % 8; const { seg, bones } = this, on = b && !this.still && H2.延遲 > 0; if (!on) return; const w = this.N * 3, D = b.D, g = q => { const x = cl((q - b.t0) * b.hz, 0, b.n - 1), i = min(b.n - 2, floor(x)); return [i * w, x - i]; }, [o1, f1] = g(t), [o0, f0] = g(t - .075), k = H2.延遲 / 2e4; for (let i = 0; i < seg.length; i++) { const j = seg[i] * 3, E = bones[i + 1].matrixWorld.elements; let x = (D[o0 + j] * (1 - f0) + D[o0 + w + j] * f0 - D[o1 + j] * (1 - f1) - D[o1 + w + j] * f1) * k, y = (D[o0 + j + 1] * (1 - f0) + D[o0 + w + j + 1] * f0 - D[o1 + j + 1] * (1 - f1) - D[o1 + w + j + 1] * f1) * k, z = (D[o0 + j + 2] * (1 - f0) + D[o0 + w + j + 2] * f0 - D[o1 + j + 2] * (1 - f1) - D[o1 + w + j + 2] * f1) * k; const l = hypot(x, y, z), c = l > 1e-6 ? .035 * Math.tanh(l / .035) / l : 1; E[3] = x * c; E[7] = y * c; E[11] = z * c; } }
    material(map) { const m = new THREE.MeshBasicMaterial({ map, skinning: true, side: THREE.DoubleSide, toneMapped: false }); m.alphaToCoverage = true; const C = c => ({ value: G.col(c) }), U = this.U = { uC0: C('#57d9cb'), uC1: C('#2bb9cb'), uC2: C('#6b86e4'), uC3: C('#c3a4f7'), uL: { value: V(-.35, .8, .5).normalize() }, uHd: { value: V() }, uE: { value: V() }, uT: { value: 0 }, uPx: { value: .001 }, uM: { value: new THREE.Vector4(1, 1, 1, 1) } };
      return G.hook(m, s => { Object.assign(s.uniforms, U); s.vertexShader = `attribute vec4 aA,aK;attribute vec3 aT,aO;uniform float uT,uPx;uniform vec4 uM;varying float vC;varying vec4 vA;varying vec3 vT,vNw,vPw,vHr,vO;varying vec2 vK;
float hv(float n){return fract(sin(n*91.7)*4375.5);}float nv(float s,float f){float x=uT*.125*f,i=floor(x),u=x-i;u=u*u*u*(u*(u*6.-15.)+10.);return mix(hv(s+i),hv(s+mod(i+1.,f)),u)*2.-1.;}
` + s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
{vA=aA;vHr=position;vO=aO;vK=aK.zw;mat4 sk=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW;mat3 mm=mat3(modelMatrix)*mat3(sk);vT=mm*aT;vNw=mm*normal;
if(aK.x>0.){float q=smoothstep(.12,1.,aA.x);vec3 lag=vec3(sk[0][3],sk[1][3],sk[2][3]);transformed+=lag*(aK.x*q);
float a=nv(aK.z,5.)*.65+nv(aK.z+31.,11.)*.35,b=nv(aK.z+57.,7.)*.65+nv(aK.z+83.,13.)*.35;vec3 e=normalize(mat3(sk)*cross(aT,normal));transformed+=(e*a+normalize(mat3(sk)*normal)*b*.6)*(aK.y*q*q*.0042*uM.w);}
vC=1.;if(aK.w>.5){float w0=aO.z*.00111,w=w0*(1.-pow(min(aA.x,.999),2.2)),nd=-(modelViewMatrix*vec4(transformed,1.)).z*uPx*.62/length(modelMatrix[0].xyz);if(w0<1e-6)transformed=vec3(0.);else if(w<nd){vec3 e=normalize(mat3(sk)*cross(aT,normal));transformed+=e*aA.y*(nd-w);vC=clamp(w/nd,0.,1.);}}
vPw=(modelMatrix*vec4(transformed,1.)).xyz;}`);
        s.fragmentShader = `uniform vec3 uC0,uC1,uC2,uC3,uL,uHd,uE;uniform vec4 uM;varying float vC;varying vec4 vA;varying vec3 vT,vNw,vPw,vHr,vO;varying vec2 vK;
float h1(float n){return fract(sin(n*91.7)*4375.5);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
` + s.fragmentShader.replace('#include <map_fragment>', `
float fine=step(1.5,vA.w),dep=vA.w-2.*fine,a=vA.x,u=vA.y,r=vA.z,card=step(vK.y,.5);
// 髮絲座標：以實際寬度換算，每條細紋約 1 公釐；看不清楚時自動淡掉，不會閃
float sx=u*vO.z+vK.x*3.1,fs=fwidth(sx),lo=1.-smoothstep(.45,1.3,fs),lm=1.-smoothstep(1.2,3.6,fs);
float nA=n1(sx*.22+a*.9+vK.x),nB=n1(sx*.60+a*1.4+9.),nC=n1(sx*1.5+a*1.1+21.);
float ln=.5+(nA-.5)*.55+(nB-.5)*.34*lm+(nC-.5)*.26*lo,ln2=.5+(nB-.5)*.8*lm+(nC-.5)*.8*lo;
// 髮尾：主髮束先裂成幾小撮，每撮再散成細絲，各有各的長短，越尾越細
float cov=1.;if(card>.5){float cs=floor(clamp(vO.z*.12,1.,4.)+.5),uw=clamp(u*.5+.5+(1.-abs(u))*(n1(r*57.+a*2.2)-.5)*.6,0.,.999),ce=uw*cs,ci=floor(ce),cd=abs(ce-ci-.5)*2.,t0=.60+.22*h1(ci*3.+r*31.),e0=.90+.095*h1(ci*7.+r*19.),op=pow(clamp((a-t0)/(e0-t0),0.,1.),1.25),fw=min(fwidth(cd)+.02,.22);
cov=mix(1.-smoothstep(1.-op-fw,1.-op+fw,cd),1.,step(op,.001));
}
else cov=vC;
if(cov<.05)discard;
// 原本的極光漸層
float g=clamp((1.72-vHr.y)/.62+(r-.5)*.15+(ln-.5)*.10,0.,1.);
vec3 c=g<.34?mix(uC0,uC1,smoothstep(0.,.34,g)):g<.70?mix(uC1,uC2,smoothstep(.34,.70,g)):mix(uC2,uC3,smoothstep(.70,1.,g)),cb=c;
c*=mix(vec3(.93,.985,1.03),vec3(1.07,1.02,.98),h1(r*77.))*mix(.90,1.09,h1(r*13.+3.));
// 法線：整顆頭的圓弧＋每一束自己的圓弧，髮束才有厚度
vec3 T=normalize(vT),Vw=normalize(uE-vPw),Ns=normalize(vPw-uHd),N0=normalize(vNw);N0*=sign(dot(N0,Ns)+.0001);vec3 Bt=cross(N0,T);
vec3 N=normalize(Ns*.95+N0*.75+Bt*(n1(sx*.22+a*.9+vK.x+.35)-nA)*1.1*lm);N=normalize(N-T*dot(N,T)*.75);
float nl=dot(N,uL),V1=dot(N,Vw),ao=vO.x,sd=vO.y;
// 明暗：受光面、髮束遮蔽、別束落下來的影子
float lit=smoothstep(-.35,.60,nl+(ln-.5)*.22)*mix(.45,1.,sd),dk=uM.z;
c*=mix(vec3(1.),mix(mix(vec3(.46,.55,.72),vec3(.90,.82,.95),smoothstep(.35,.75,g)),vec3(1.10,1.08,1.05),lit),dk);
c*=mix(vec3(1.),mix(vec3(.40,.46,.60),vec3(1.),smoothstep(.0,.85,ao+(ln-.5)*.15))*mix(.68,1.05,smoothstep(0.,.7,dep)),dk);
c*=mix(vec3(1.),mix(vec3(.46,.57,.68),vec3(1.),smoothstep(.0,.36,a+(ln-.5)*.10)),dk*(1.-fine*.6));c*=1.-(1.-card)*(1.-fine)*.20*smoothstep(.35,1.,abs(u));
c*=.91+.18*ln;c*=1.-card*.16*smoothstep(.55,1.,abs(u));
// 沿髮流的兩道高光：第一道柔和珍珠白，第二道偏髮色、往髮尾移、被細絲切碎
vec3 Hv=normalize(uL+Vw*1.1);float j1=(ln-.5)*.17+(r-.5)*.12,j2=(ln2-.5)*.34+(r-.5)*.20;
float d1=dot(normalize(T+N*(j1+.13)),Hv),d2=dot(normalize(T+N*(j2+.20)),Hv),s1=1.-d1*d1,s2=1.-d2*d2,face=smoothstep(-.05,.55,nl)*smoothstep(-.1,.45,V1),oc=mix(.45,1.,sd)*mix(.5,1.,ao)*(.45+.55*dep);
float d3=dot(normalize(T+N*(j1*1.2+(ln2-.5)*.55+(r-.5)*.34+.16)),Vw),fv=smoothstep(.15,.85,V1),hv3=pow(max(1.-d3*d3,0.),44.)*fv*oc*(.4+.9*ln2);
float hi=smoothstep(.02,.22,a)*pow(max(s1,0.),52.)*face*oc*(.45+.95*ln2),hb=pow(max(s2,0.),150.)*face*oc*smoothstep(.30,.95,ln2),sheen=pow(max(s1,0.),9.)*face*oc;
// 珍珠虹彩：只改高光的色相，不加亮度
vec3 ir=.5+.5*cos(6.2832*(vec3(0.,.33,.62)+d1*2.1+V1*.55+r*.22));vec3 pr=mix(vec3(.86,1.,.985),mix(vec3(.80,.97,1.),vec3(1.,.90,1.),ir.x),.75*uM.y);
c=mix(c,cb*.98,.34*smoothstep(.45,.9,g)*ao);c+=cb*sheen*.20*uM.x;c=mix(c,mix(cb*1.55+.03,pr,.34),clamp(hi*.86*uM.x,0.,.8));c=mix(c,mix(cb*1.38+.03,pr,.18),clamp(hv3*.40*uM.x,0.,.6));c+=mix(cb,pr,.45)*hb*.30*uM.x;
// 透光：光從髮絲後面穿過來，越薄越明顯
float thin=max(smoothstep(.55,1.,a),fine*.7),bk=pow(clamp(dot(-Vw,uL)*.5+.5,0.,1.),2.),rim=pow(1.-clamp(abs(V1),0.,1.),3.);
c+=mix(cb,vec3(dot(cb,vec3(.33))),-.25)*(thin*(.05+.34*bk)+rim*(.07+.22*bk))*mix(.5,1.,ao);
c*=1.-fine*.12*smoothstep(.5,1.,a);
diffuseColor.rgb=c;`).replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.a=cov;'); }); }
  };
})();
