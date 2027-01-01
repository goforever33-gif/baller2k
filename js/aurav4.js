'use strict';
// AURA V4 登場專用骨架（S01）。把 G.Baller 做出來的 AURA 換上完整骨架：
//   上胸、鎖骨、上臂與前臂各三段扭轉、30 根手指骨、腳趾、髮束、衣襬；關節多一根「半角骨」補體積
// 只動傳進來的那一個角色物件，比賽裡的模型和其他角色都不受影響
// 座標：模型空間（還沒乘身高），+Z 是她的正面、+X 是她的左手邊，地面 y=0；e：左手邊 +1、右手邊 -1
(() => {
  const { sin, cos, min, max, abs, PI, hypot, acos, atan2, sqrt } = Math, D = PI / 180, W3 = G.V3, { V, Q, eq, basis, cl, sm, mix } = W3;
  const X = V(1), Y = V(0, 1), Z = V(0, 0, 1), aa = (ax, a) => Q().setFromAxisAngle(ax, a), M4 = () => new THREE.Matrix4(), SD = ['L', 'R'], E = { L: 1, R: -1 }, F5 = ['t', 'i', 'm', 'r', 'l'];
  const u8 = z => Uint8Array.from(atob(z), c => c.charCodeAt(0));
  // 節點：真的會被動作驅動的骨頭。每格存世界位置＋方向
  const NODE = ['hips', 'spine', 'chest', 'uchest', 'neck', 'head']; for (const k of SD) { NODE.push('cl' + k, 'ua' + k, 'fa' + k, 'ha' + k); for (const f of F5) for (const i of [1, 2, 3]) NODE.push(f + i + k); NODE.push('th' + k, 'sh' + k, 'ft' + k, 'to' + k); }
  const NX = {}; NODE.forEach((n, i) => NX[n] = i);

  class Rig4 {
    constructor(B) {
      this.B = B; const R = G.V4RIG, b = B.bones, r = this.r = {}, fw = this.fw = B.w / B.h, sc = V(fw, 1, fw); this.h = B.h; B.root.position.set(0, 0, 0); B.root.quaternion.identity(); B.root.scale.setScalar(1); B.root.updateMatrixWorld(true);
      const raw = {}; for (const n in b) raw[n] = b[n].getWorldPosition(V());
      const sl = B.shirt.sl, BN = ['hips', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'], AT = {}, AM = {}, HK = b.head.scale.x, S = B.mesh.skeleton;
      const place = n => M4().compose(raw[n], Q(), V(1, 1, 1).multiplyScalar(n === 'head' ? HK : 1)); BN.forEach((n, i) => { AT[n] = place(n).multiply(sl.boneInverses[i]); AM[n] = place(n).multiply(S.boneInverses[i]); }); // 綁定空間 → 休息姿勢
      this.HK = HK; AT.uchest = AT.chest; const J = R.jt, at = (n, a) => V(...J[n].p).applyMatrix4(AT[a]); raw.uchest = at('uchest', 'chest'); raw.uchest.x = 0; raw.uchest.z *= .5;
      for (const k of SD) { const e = E[k], q = v => { v.x *= e; return v; }, ha = AT.haL; AT['cl' + k] = AT.chest; raw['cl' + k] = q(at('clL', 'chest')); for (const f of F5) for (const i of [1, 2, 3]) { const n = f + i; raw[n + k] = q(at(n + 'L', 'haL')); AT[n + k] = AT['ha' + k]; } raw['to' + k] = V(raw['ft' + k].x, .024, .088); AM['to' + k] = AM['ft' + k]; }
      for (const n in raw) r[n] = raw[n].clone().multiply(sc);
      // 手指休息姿勢已經先微彎：記下每節已彎的角度
      this.fa0 = {}; const dir = n => V(...J[n + 'L'].d).transformDirection(AT.haL); for (const f of F5) for (const i of [1, 2, 3]) { const d = dir(f + i); this.fa0[f + i] = f === 't' ? 0 : atan2(-d.x, -d.y); } this.thd = dir('t1'); this.thd2 = dir('t2');
      const F = M4().makeScale(fw, 1, fw), bones = [], invT = [], invM = [], ix = {}, add = (n, t, m) => { ix[n] = bones.length; bones.push({ matrixWorld: M4() }); invT.push(t || M4()); invM.push(m || t || M4()); };
      const inv = (n, A, q) => { const m = M4().makeTranslation(-r[n].x, -r[n].y, -r[n].z).multiply(F).multiply(A); return q ? M4().makeRotationFromQuaternion(q.clone().invert()).multiply(m) : m; };
      const P = this.par = { spine: 'hips', chest: 'spine', uchest: 'chest', neck: 'uchest', head: 'neck' }; for (const n of ['hips', 'spine', 'chest', 'uchest', 'neck', 'head']) add(n, inv(n, AT[n]), AM[n] && inv(n, AM[n]));
      this.ax = {}; for (const k of SD) { const e = E[k]; Object.assign(P, { ['cl' + k]: 'uchest', ['ua' + k]: 'cl' + k, ['fa' + k]: 'ua' + k, ['ha' + k]: 'fa' + k, ['th' + k]: 'hips', ['sh' + k]: 'th' + k, ['ft' + k]: 'sh' + k, ['to' + k]: 'ft' + k });
        add('cl' + k, inv('cl' + k, AT.chest)); for (const s of [0, 1, 2]) add('ua' + s + k, inv('ua' + k, AT['ua' + k]), inv('ua' + k, AM['ua' + k])); for (const s of [0, 1, 2]) add('fa' + s + k, inv('fa' + k, AT['fa' + k]), inv('fa' + k, AM['fa' + k])); add('ha' + k, inv('ha' + k, AT['ha' + k]), inv('ha' + k, AM['ha' + k]));
        const ax = this.ax[k] = { f: V(0, 0, -e), s: V(e, 0, 0), t: V(e * this.thd.x, this.thd.y, this.thd.z).cross(V(-e * .75, 0, -.65)).normalize() };
        for (const f of F5) for (const i of [1, 2, 3]) { const n = f + i + k; P[n] = i > 1 ? f + (i - 1) + k : 'ha' + k; add(n, inv(n, AT[n], f === 't' ? null : aa(ax.f, this.fa0[f + i]))); }
        for (const n of ['th', 'sh', 'ft', 'to']) add(n + k, inv(n + k, AT[n === 'to' ? 'ft' + k : n + k]), inv(n + k, AM[n + k]));
        // 半角骨：肩、肘、腕、髖、膝。方向取兩邊的一半，轉大角度時不會塌
        const av = (a, c) => { const m = M4(); for (let i = 0; i < 16; i++) m.elements[i] = (a.elements[i] + c.elements[i]) / 2; return m; }, jT = V(e * J.uaL.p[0], J.uaL.p[1], J.uaL.p[2]), K = 1.087;
        add('hS' + k, M4().makeScale(K, K * fw, K * fw).multiply(M4().makeTranslation(-jT.x, -jT.y, -jT.z))); const j2 = (n, a, c, A) => av(inv(n, A[a]), inv(n, A[c])); add('hE' + k, j2('fa' + k, 'ua' + k, 'fa' + k, AT), j2('fa' + k, 'ua' + k, 'fa' + k, AM)); add('hW' + k, j2('ha' + k, 'fa' + k, 'ha' + k, AT), j2('ha' + k, 'fa' + k, 'ha' + k, AM)); add('hH' + k, j2('th' + k, 'hips', 'th' + k, AT), j2('th' + k, 'hips', 'th' + k, AM)); add('hK' + k, j2('sh' + k, 'th' + k, 'sh' + k, AT), j2('sh' + k, 'th' + k, 'sh' + k, AM)); }
      // 衣襬八片、褲管每腳四片、領結一條：各自繞一條鉸鏈擺動
      this.hem = []; const ring = (n, p, y, rx, rz, cx, cz, cnt, len, A, lim) => { for (let i = 0; i < cnt; i++) { const a = i / cnt * 2 * PI, o = V(sin(a), 0, cos(a)), c = V(cx + sin(a) * rx, y, cz + cos(a) * rz), t = M4().makeTranslation(-c.x, -c.y, -c.z).multiply(F).multiply(A); add(n + i, t, t); this.hem.push({ n: n + i, ix: ix[n + i], par: p, c, o, ax: V(0, -1, 0).cross(o).normalize(), len, lim }); } };
      ring('sk', 'hips', 1.035, .115, .085, 0, .005, 8, .16, AT.hips, [-.02, .75]); for (const k of SD) ring('sp' + k, 'th' + k, .80, .085, .085, r['th' + k].x, 0, 4, .20, AM['th' + k], [-.03, 1.1]); ring('tie', 'uchest', 1.345, 0, .085, 0, 0, 1, .12, AT.chest, [-.05, 1.2]);
      this.sb = { ix, bones, invT, invM };
      const O = [], off = this.off = {}; for (const n in P) { const p = P[n]; off[n] = r[n].clone().sub(r[p]); if (/^[imrl][23]/.test(n)) off[n].applyQuaternion(aa(this.ax[n[2]].f, this.fa0[p.slice(0, 2)]).invert()); } this.AU = off.faL.length(); this.AF = off.haL.length(); this.LT = off.shL.length(); this.LS = off.ftL.length();
      this.skinBody(R); this.skinMain(); this.skinHair(R); B.root.scale.setScalar(B.h); this.wear(sc);
      this.P = {}; this.Qw = {}; for (const n of NODE) { this.P[n] = r[n].clone(); this.Qw[n] = Q(); } this.th = new Float32Array(this.hem.length); this.hq = this.chain.map(() => Q()); this.hp = this.chain.map(() => V()); this.rest();
    }
    // 權重：來源骨頭 → 這套骨架。沿著手臂分扭轉、關節兩側各讓一半給半角骨，最後取最重的四根
    expand(w, p) { // w：{名字:權重}，p：休息姿勢的位置（未乘寬度）
      const o = {}, put = (n, k) => { if (k > 1e-4) o[n] = (o[n] || 0) + k; }, seg = (k, a, n, t) => { t = cl(t) * 2; const i = min(1, t | 0), u = t - i; put(a + i + n, k * (1 - u)); put(a + (i + 1) + n, k * u); };
      for (const n in w) { const k = n.slice(-1), a = n.slice(0, -1); if (a === 'ua') seg(w[n], a, k, (this.r[n].y - p.y) / this.AU); else if (a === 'fa') seg(w[n], a, k, (this.r[n].y - p.y) / this.AF); else if (a === 'ft') { const t = sm((p.z - .070) / .036); put(n, w[n] * (1 - t)); put('to' + k, w[n] * t); } else put(n, w[n]); }
      const g = (L) => L.reduce((s, n) => s + (o[n] || 0), 0), half = (A, C, h, kk = 1) => { const a = g(A), c = g(C), m = min(a, c) * kk; if (m < .01) return; for (const n of A) if (o[n]) o[n] *= 1 - m / a; for (const n of C) if (o[n]) o[n] *= 1 - m / c; o[h] = (o[h] || 0) + 2 * m; };
      for (const k of SD) { half(['cl' + k, 'uchest', 'chest', 'neck'], ['ua0' + k, 'ua1' + k, 'ua2' + k], 'hS' + k); half(['ua0' + k, 'ua1' + k, 'ua2' + k], ['fa0' + k, 'fa1' + k], 'hE' + k); half(['fa1' + k, 'fa2' + k], ['ha' + k], 'hW' + k, .8); half(['hips', 'spine'], ['th' + k], 'hH' + k, .8); half(['th' + k], ['sh' + k], 'hK' + k); }
      return o;
    }
    pack(list) { const n = list.length, I = new Uint16Array(n * 4), S = new Float32Array(n * 4), ix = this.sb.ix; list.forEach((o, i) => { const e = Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 4), t = e.reduce((s, a) => s + a[1], 0) || 1; e.forEach(([m, k], c) => { if (!(m in ix)) throw Error('V4 沒有骨頭 ' + m); I[i * 4 + c] = ix[m]; S[i * 4 + c] = k / t; }); }); return [new THREE.BufferAttribute(I, 4), new THREE.BufferAttribute(S, 4)]; }
    swap(mesh, geo, inv) { mesh.geometry = geo; mesh.bind(new THREE.Skeleton(this.sb.bones, inv), M4()); mesh.frustumCulled = false; }
    skinBody(R) { const B = this.B, g0 = B.shirt.mesh.geometry, g = g0.clone(), P = g.attributes.position, L = g.attributes.cl, si = u8(R.si), sw = u8(R.sw), k = G.PARTS.aura.vr.body.k, out = [], a = V(); const A = M4().copy(this.sb.invT[this.sb.ix.hips]);
      const inv = {}; for (const e of SD) for (const n of ['ua', 'fa']) inv[n + e] = this.sb.invT[this.sb.ix[n + '0' + e]];
      for (let i = 0; i < P.count; i++) { const w = {}; for (let c = 0; c < 4; c++) if (sw[i * 4 + c]) { const n = R.bn[si[i * 4 + c]]; w[n] = (w[n] || 0) + sw[i * 4 + c] / 255; }
        a.fromBufferAttribute(P, i); const top = L.getX(i) > 0, y = a.y * k, q = V(a.x * k, y, a.z * k); // 手臂上的點用 T 字姿勢換算成手放下的高度
        const kk = a.x > 0 ? 'L' : 'R', pr = V(0, 0, 0); for (const n of ['ua', 'fa']) if (w[n + kk]) { pr.copy(a).applyMatrix4(inv[n + kk]); pr.y += this.r[n + kk].y; break; } if (w['fa' + kk] > (w['ua' + kk] || 0)) { pr.copy(a).applyMatrix4(inv['fa' + kk]); pr.y += this.r['fa' + kk].y; }
        const o = this.expand(w, pr); if (top && y < 1.05 && (w.hips || 0) + (w.spine || 0) + (w.thL || 0) + (w.thR || 0) > .3) this.panel(o, 'sk', 8, atan2(q.x, q.z), sm((1.035 - y) / .13) * .92); // 下襬
        if (top && y < 1.34 && y > 1.1 && abs(q.x) < .05 && g.attributes.uv && this.isTie(i, g0)) { const t = sm((1.335 - y) / .05); for (const n in o) o[n] *= 1 - t; o.tie0 = t; } out.push(o); }
      const [I, S] = this.pack(out); g.setAttribute('skinIndex', I); g.setAttribute('skinWeight', S); this.gBody = g; this.swap(B.shirt.mesh, g, this.sb.invT); this.swap(B.shirt.line, g, this.sb.invT); }
    // 領結的貼圖座標全部指到同一點
    isTie(i, g) { if (!this.tie) { const u = g.attributes.uv, c = {}; for (let j = 0; j < u.count; j++) if (g.attributes.cl.getX(j) > 0) { const k = u.getX(j).toFixed(4) + u.getY(j).toFixed(4); (c[k] = c[k] || []).push(j); } this.tie = new Set(Object.values(c).sort((a, b) => b.length - a.length)[0]); } return this.tie.has(i); }
    panel(o, n, cnt, a, k) { if (k <= 0) return; const t = ((a / (2 * PI) + 1) % 1) * cnt, i = t | 0, u = t - i; for (const m in o) o[m] *= 1 - k; o[n + i % cnt] = (o[n + i % cnt] || 0) + k * (1 - u); o[n + (i + 1) % cnt] = (o[n + (i + 1) % cnt] || 0) + k * u; }
    skinMain() { const B = this.B, g = B.mesh.geometry.clone(), P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, C = g.attributes.cl, N0 = ['hips', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'], out = [], p = V(), gI = ['getX', 'getY', 'getZ', 'getW'];
      for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const w = {}; for (const f of gI) { const k = SW[f](i); if (k > 0) { const n = N0[SI[f](i)] || 'head'; w[n] = (w[n] || 0) + k; } } const o = this.expand(w, p); if (C && C.getX(i) > .5 && p.y < .86 && p.y > .3 && !w.shL && !w.shR) { const k = p.x > 0 ? 'L' : 'R', c = this.r['th' + k].x / this.fw; if (hypot(p.x - c, p.z) > .02) this.panel(o, 'sp' + k, 4, atan2(p.x - c, p.z), sm((.80 - p.y) / .16) * .88); } out.push(o); }
      const [I, S] = this.pack(out); g.setAttribute('skinIndex', I); g.setAttribute('skinWeight', S); this.gMain = g; this.swap(B.mesh, g, this.sb.invM); this.swap(B.line, g, this.sb.invM); }
    skinHair(R) { const B = this.B, m = B.vr.hair, g = m.geometry.clone(), P = g.attributes.position, SW = g.attributes.skinWeight, H = R.hair, si = u8(H.si), sw = u8(H.sw), HD = this.r.head, HR = B.bones.head.getWorldPosition(V()), f = this.fw, a = V(), hb = [{ matrixWorld: M4() }], inv = [M4().makeTranslation(-HD.x, -HD.y, -HD.z)];
      const bh = M4().compose(HR, Q(), V(this.HK, this.HK, this.HK)).multiply(this.hairInv || (this.hairInv = this.oldHead)); // 舊權重在休息姿勢的樣子＝新的綁定姿勢
      for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i); const k = SW.getX(i), b = a.clone().applyMatrix4(bh); a.multiplyScalar(1 - k).addScaledVector(b, k); P.setXYZ(i, a.x * f, a.y, a.z * f); }
      // 髮束：每束一串點。髮根黏在頭上，後面每一段自己擺
      this.chain = []; H.ch.forEach((c, ci) => { for (let i = 0; i < c.length - 1; i++) { const p = V(...c[i]).multiply(V(f, 1, f)), q = V(...c[i + 1]).multiply(V(f, 1, f)); hb.push({ matrixWorld: M4() }); inv.push(M4().makeTranslation(-p.x, -p.y, -p.z)); this.chain.push({ ci, i, up: i ? this.chain.length - 1 : -1, p, o: p.clone().sub(i ? V(...c[i - 1]).multiply(V(f, 1, f)) : HD), d: q.clone().sub(p), l: q.distanceTo(p), last: i === c.length - 2, n: c.length - 1 }); } });
      const I = new Uint16Array(si), S = new Float32Array(sw.length); for (let i = 0; i < sw.length; i += 4) { const t = sw[i] + sw[i + 1] + sw[i + 2] + sw[i + 3] || 1; for (let c = 0; c < 4; c++) S[i + c] = sw[i + c] / t; } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(S, 4)); this.hb = hb; m.geometry = g; m.bind(new THREE.Skeleton(hb, inv), M4()); m.frustumCulled = false; }
    get oldHead() { const p = this.r.head.clone(); return M4().makeTranslation(-0, -1.515, -.01); } // 頭髮綁定時頭骨在 (0,1.515,.01)、沒有放大
    // 臉直接掛在角色底下，每格由骨架給位置
    wear(sc) { const B = this.B, H = B.bones.head; B.piv.add(H); this.face = H; H.matrixAutoUpdate = false; this.fs = V(this.HK * sc.x, this.HK, this.HK * sc.z); }

    // ---------- 正向：局部角度 → 世界 ----------
    // p：{pos, hips,spine,chest,uchest,neck,head（局部四元數）, clK:[上提, 前引], uaK, elK, twK, haK, fgK:手指, thK, knK, ftK, toK}
    fk(p) { const O = this.off, P = this.P, W = this.Qw, a = V(), set = (n, m, q) => { P[n].copy(O[n]).applyQuaternion(W[m]).add(P[m]); if (q) W[n].copy(W[m]).multiply(q); else W[n].copy(W[m]); };
      P.hips.copy(p.pos); W.hips.copy(p.hips); set('spine', 'hips', p.spine); set('chest', 'spine', p.chest); set('uchest', 'chest', p.uchest); set('neck', 'uchest', p.neck); set('head', 'neck', p.head);
      for (const k of SD) { this.arm(p, k); this.fingers(p, k); this.leg(p, k); } return P; }
    clq(k, c) { return aa(Z, E[k] * c[0]).multiply(aa(Y, -E[k] * c[1])); } // 鎖骨：上提、前引（弧度）
    arm(p, k) { const O = this.off, P = this.P, W = this.Qw, set = (n, m, q) => { P[n].copy(O[n]).applyQuaternion(W[m]).add(P[m]); W[n].copy(W[m]).multiply(q); }; set('cl' + k, 'uchest', this.clq(k, p['cl' + k])); P['ua' + k].copy(O['ua' + k]).applyQuaternion(W['cl' + k]).add(P['cl' + k]); W['ua' + k].copy(W.uchest).multiply(p['ua' + k]); /* 上臂方向以上胸為準，鎖骨只移動肩點 */ set('fa' + k, 'ua' + k, aa(X, -p['el' + k])); P['ha' + k].copy(O['ha' + k]).applyQuaternion(W['fa' + k]).add(P['fa' + k]); W['ha' + k].copy(W['fa' + k]).multiply(aa(Y, p['tw' + k])).multiply(p['ha' + k]); (this.tw = this.tw || {})[k] = p['tw' + k]; }
    // 手指：每指 [張開, 近節, 中節, 末節]，拇指 [往掌心繞, 根, 中, 末]。角度是弧度，0＝伸直
    fingers(p, k) { const O = this.off, P = this.P, W = this.Qw, A = this.ax[k], f = p['fg' + k], h = 'ha' + k; F5.forEach((c, j) => { const s = f[j]; let up = h; for (const i of [1, 2, 3]) { const n = c + i + k; P[n].copy(O[n]).applyQuaternion(W[up]).add(P[up]); W[n].copy(W[up]); if (i === 1) W[n].multiply(j ? aa(A.s, s[0]) : aa(Y, -E[k] * s[0])); W[n].multiply(aa(j ? A.f : A.t, s[i])); up = n; } }); }
    tip(k, j, back = 0) { const c = F5[j], n = c + 3 + k, l = [.030, .024, .026, .024, .021][j] - back; return j ? V(0, -l, 0).applyQuaternion(this.Qw[n]).add(this.P[n]) : V(E[k] * this.thd2.x, this.thd2.y, this.thd2.z).multiplyScalar(l).applyQuaternion(this.Qw[n]).add(this.P[n]); }
    leg(p, k) { const O = this.off, P = this.P, W = this.Qw, set = (n, m, q) => { P[n].copy(O[n]).applyQuaternion(W[m]).add(P[m]); W[n].copy(W[m]).multiply(q); }; set('th' + k, 'hips', p['th' + k]); set('sh' + k, 'th' + k, aa(X, p['kn' + k])); set('ft' + k, 'sh' + k, p['ft' + k]); set('to' + k, 'ft' + k, aa(X, -p['to' + k])); }
    rest() { const p = this.neutral(); this.fk(p); this.push(); }
    neutral() { const p = { pos: this.r.hips.clone() }; for (const n of ['hips', 'spine', 'chest', 'uchest', 'neck', 'head']) p[n] = Q(); for (const k of SD) { p['cl' + k] = [0, 0]; for (const n of ['ua', 'ha', 'th', 'ft']) p[n + k] = Q(); for (const n of ['el', 'tw', 'kn', 'to']) p[n + k] = 0; p['fg' + k] = [[0, 0, 0, 0], ...[1, 2, 3, 4].map(() => [0, .17, .4, .25])]; } return p; }

    // ---------- 逆向 ----------
    // 手臂：上臂方向 u、前臂方向 f、手指方向 g、掌心方向 n（都以上胸為準，x 是往外側）→ 局部角度
    armDir(k, u, f, g, n) { const e = E[k], v = a => V(a[0] * e, a[1], a[2]).normalize(), U = v(u), Fv = v(f), y = U.clone().negate(), z = Fv.clone().addScaledVector(U, -Fv.dot(U)); if (z.lengthSq() < 4e-4) z.set(0, 0, 1).addScaledVector(U, -U.z); z.normalize(); const ua = basis(V().crossVectors(y, z), y, z), el = acos(cl(U.dot(Fv), -1, 1)), fw = ua.clone().multiply(aa(X, -el)); return { ua, el, ...this.wrist(k, fw, v(g), v(n)) }; }
    wrist(k, fw, G0, N) { const e = E[k], y = G0.clone().negate(), nn = N.clone().addScaledVector(G0, -N.dot(G0)).normalize(), x = nn.multiplyScalar(-e), hw = basis(x, y, V().crossVectors(x, y)), rel = fw.clone().invert().multiply(hw); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w); const tw = 2 * atan2(rel.y, rel.w); return { tw: cl(tw, -2.2, 2.2), ha: aa(Y, tw).invert().multiply(rel) }; }
    // 手臂 IK：手腕到世界位置 t，手肘朝 pole（世界方向）。回傳以上胸為準的 ua、el
    armIK(k, t, pole) { const P = this.P['ua' + k], v = t.clone().sub(P), m = this.AU + this.AF, d = min(v.length(), m * .995), dir = v.normalize(), pl = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), ca = cl((this.AU ** 2 + d * d - this.AF ** 2) / (2 * this.AU * d), -1, 1), u = dir.clone().multiplyScalar(ca).addScaledVector(pl, sqrt(1 - ca * ca)), w = dir.clone().multiplyScalar(d).addScaledVector(u, -this.AU).normalize(), y = u.clone().negate(), z = w.clone().addScaledVector(u, -w.dot(u)); if (z.lengthSq() < 1e-8) z.copy(pl).negate(); z.normalize(); return { ua: this.Qw.uchest.clone().invert().multiply(basis(V().crossVectors(y, z), y, z)), el: acos(cl(u.dot(w), -1, 1)) }; }
    legIK(k, hp, hq, ank, kd) { const j = this.off['th' + k].clone().applyQuaternion(hq).add(hp), OS = this.off['sh' + k], OF = this.off['ft' + k]; let t = ank.clone(), th, kn; for (let it = 0; it < 5; it++) { const v = t.clone().sub(j), m = this.LT + this.LS, d = min(v.length(), m * .9985), dir = v.normalize(), pl = kd.clone().addScaledVector(dir, -kd.dot(dir)).normalize(), ca = cl((this.LT ** 2 + d * d - this.LS ** 2) / (2 * this.LT * d), -1, 1), u = dir.clone().multiplyScalar(ca).addScaledVector(pl, sqrt(1 - ca * ca)), w = dir.clone().multiplyScalar(d).addScaledVector(u, -this.LT).normalize(), y = u.clone().negate(), x = V().crossVectors(y, pl).normalize(); th = hq.clone().invert().multiply(basis(x, y, V().crossVectors(x, y))); kn = acos(cl(u.dot(w), -1, 1)); const a = hq.clone().multiply(th), s = a.clone().multiply(aa(X, kn)), g = OS.clone().applyQuaternion(a).add(j).add(OF.clone().applyQuaternion(s)); t.add(ank).sub(g); if (g.distanceToSquared(ank) < 1e-9) break; } return { th, kn }; }
    // 腳：腳掌關節貼地的位置 (x,y,z)、朝向 yaw、腳跟抬起角度 pit（正＝踮腳，腳趾仍平貼；負＝勾腳尖、腳跟著地）→ 腳踝位置、腳的方向、腳趾彎角
    foot(k, x, y, z, yaw, pit, roll = 0) { const q = eq(pit, yaw, roll), a = this.r['ft' + k], tj = V(0, .024 - a.y, .088 * this.fw), hl = V(0, -a.y, -.055 * this.fw), yq = eq(0, yaw, 0); if (pit >= 0) return { a: V(x, y + .024, z).sub(tj.applyQuaternion(q)), q, to: pit * D }; const c = V(x, y, z).add(V(0, 0, -(.088 + .055) * this.fw).applyQuaternion(yq)); return { a: c.sub(hl.applyQuaternion(q)), q, to: 0 }; }

    // ---------- 寫進畫面 ----------
    push() { const S = this.sb, ix = S.ix, P = this.P, W = this.Qw, mw = this.B.mesh.matrixWorld, m = M4(), one = V(1, 1, 1), put = (n, p, q) => S.bones[ix[n]].matrixWorld.compose(p, q, one).premultiply(mw); this.B.root.updateMatrixWorld(true);
      for (const n of ['hips', 'spine', 'chest', 'uchest', 'neck', 'head']) put(n, P[n], W[n]);
      for (const k of SD) { const e = E[k], cq = W['cl' + k], ua = W['ua' + k], fa = W['fa' + k], ha = W['ha' + k], r90 = aa(Z, -e * PI / 2); put('cl' + k, P['cl' + k], cq);
        // 上臂三段：靠肩的一段只有方向、沒有自轉
        const T = V(e, 0, 0).applyQuaternion(cq), u = V(0, -1, 0).applyQuaternion(ua), tq = Q().setFromUnitVectors(T, u).multiply(cq), sw = tq.clone().multiply(r90.clone().invert()); put('ua0' + k, P['ua' + k], sw); put('ua1' + k, P['ua' + k], sw.clone().slerp(ua, .5)); put('ua2' + k, P['ua' + k], ua); put('hS' + k, P['ua' + k], cq.clone().slerp(tq, .5));
        const tw = this.tw[k]; [0, .5, 1].forEach((s, i) => put('fa' + i + k, P['fa' + k], fa.clone().multiply(aa(Y, tw * s)))); put('hE' + k, P['fa' + k], ua.clone().slerp(fa, .5)); put('ha' + k, P['ha' + k], ha); put('hW' + k, P['ha' + k], fa.clone().multiply(aa(Y, tw)).slerp(ha, .5)); for (const f of F5) for (const i of [1, 2, 3]) put(f + i + k, P[f + i + k], W[f + i + k]);
        for (const n of ['th', 'sh', 'ft', 'to']) put(n + k, P[n + k], W[n + k]); put('hH' + k, P['th' + k], W.hips.clone().slerp(W['th' + k], .5)); put('hK' + k, P['sh' + k], W['th' + k].clone().slerp(W['sh' + k], .5)); }
      this.hem.forEach((h, i) => { const q = W[h.par], p = h.c.clone().sub(this.r[h.par]).applyQuaternion(q).add(P[h.par]); S.bones[h.ix].matrixWorld.compose(p, q.clone().multiply(aa(h.ax, this.th[i])), one).premultiply(mw); });
      this.hb[0].matrixWorld.compose(P.head, W.head, one).premultiply(mw); this.chain.forEach((c, i) => this.hb[i + 1].matrixWorld.compose(this.hp[i], this.hq[i], one).premultiply(mw));
      this.face.matrix.compose(P.head, W.head, this.fs); this.face.matrixWorldNeedsUpdate = true; this.face.updateMatrixWorld(true); }
    hairRest() { this.chain.forEach((c, i) => { const q = this.Qw.head; this.hq[i].copy(q); this.hp[i].copy(c.p).sub(this.r.head).applyQuaternion(q).add(this.P.head); }); }

    // 量測用：把某些骨頭影響的皮膚點算到模型空間（和顯示卡算的一樣）
    verts(re) { const g = this.gBody, I = g.attributes.skinIndex, S = g.attributes.skinWeight, L = g.attributes.cl, nm = Object.keys(this.sb.ix), o = []; for (let i = 0; i < I.count; i++) { if (L.getX(i) > 0) continue; let k = 0; for (const f of ['getX', 'getY', 'getZ', 'getW']) if (re.test(nm[I[f](i)])) k += S[f](i); if (k > .5) o.push(i); } return o; }
    // 鞋底頂點（休息姿勢最低的那一層）與目前最低高度
    sole(k) { const g = this.B.mesh.geometry, A = g.attributes, nm = Object.keys(this.sb.ix), o = []; for (let i = 0; i < A.position.count; i++) { let w = 0; for (let c = 0; c < 4; c++) if (/^(ft|to)/.test(nm[A.skinIndex.array[i * 4 + c]]) && nm[A.skinIndex.array[i * 4 + c]].endsWith(k)) w += A.skinWeight.array[i * 4 + c]; if (w > .5) o.push(i); } let lo = 1e9; const ys = o.map(i => A.position.getY(i)); for (const y of ys) lo = min(lo, y); return o.filter((i, n) => ys[n] < lo + .03); }
    soleY(list) { const m = this.B.mesh, A = m.geometry.attributes, I = A.skinIndex.array, S = A.skinWeight.array, iv = M4().copy(m.matrixWorld).invert(), M = {}, a = V(); let y = 1e9; for (const i of list) { let s = 0; a.fromBufferAttribute(A.position, i); for (let c = 0; c < 4; c++) { const w = S[i * 4 + c]; if (!w) continue; const j = I[i * 4 + c], e = (M[j] || (M[j] = M4().multiplyMatrices(iv, m.skeleton.bones[j].matrixWorld).multiply(m.skeleton.boneInverses[j]))).elements; s += w * (e[1] * a.x + e[5] * a.y + e[9] * a.z + e[13]); } y = min(y, s); } return y; }
    skin(list, out) { const g = this.gBody, A = g.attributes, I = A.skinIndex.array, S = A.skinWeight.array, iv = M4().copy(this.B.mesh.matrixWorld).invert(), M = {}, a = V(), b = V(); return list.map((i, n) => { const o = out && out[n] || V(); o.set(0, 0, 0); a.fromBufferAttribute(A.position, i); for (let c = 0; c < 4; c++) { const w = S[i * 4 + c]; if (!w) continue; const j = I[i * 4 + c], m = M[j] || (M[j] = M4().multiplyMatrices(iv, this.sb.bones[j].matrixWorld).multiply(this.sb.invT[j])); o.addScaledVector(b.copy(a).applyMatrix4(m), w); } return o; }); }
  }
  G.V4 = { Rig4, NODE, NX, SD, E, F5, aa, X, Y, Z, D };
})();
