'use strict';
// 三個大場面：切入的光帶、灌籃的火焰弧線、釘板火鍋的籃板裂痕。只是畫面，不影響規則
{
  const { mat, Band } = G.FXK, K = G.K, hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), C = c => G.lin(c);
  // vUv.x：0 是尾巴，1 是頭
  const TRAIL = 'float y=abs(p.y);v=(pow(max(0.,1.-y),1.6)*.75+pow(max(0.,1.-y),9.)*.9)*vUv.x*smoothstep(1.,.9,vUv.x);';
  const FIRE = 'float n=fbm(vec2(vUv.x*7.-t*5.,p.y*1.6+3.)),w=mix(.12,1.,pow(vUv.x,.8));float d=abs(p.y)/w+(n-.5)*1.1;v=smoothstep(1.,.25,d)*smoothstep(0.,.3,vUv.x)*.95;col=mix(c*.9,vec3(1.5,.62,.07),smoothstep(.7,.05,d));';
  // 裂痕：從撞到的地方往外裂，每次長得不一樣
  const crackTex = () => { const c = document.createElement('canvas'); c.width = 512; c.height = 300; return c; };
  const drawCrack = (cv, cx, cy) => {
    const q = cv.getContext('2d'), W = cv.width, H = cv.height, R = Math.random; q.clearRect(0, 0, W, H); q.lineCap = 'round'; const N = 11, arms = [];
    for (let i = 0; i < N; i++) { let a = (i + R() * .6) / N * Math.PI * 2, x = cx, y = cy, L = 0; const end = 110 + R() * 170, P = [[x, y]]; while (L < end) { const s = 14 + R() * 20; a += (R() - .5) * .7; x += Math.cos(a) * s; y += Math.sin(a) * s; L += s; P.push([x, y]); if (R() < .3) { q.beginPath(); q.moveTo(x, y); const b = a + (R() < .5 ? -1 : 1) * (.5 + R() * .5), l = 18 + R() * 40; q.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); q.lineWidth = 2.6; q.strokeStyle = 'rgba(255,255,255,.75)'; q.stroke(); } } arms.push(P); }
    for (const P of arms) for (let i = 1; i < P.length; i++) { q.beginPath(); q.moveTo(...P[i - 1]); q.lineTo(...P[i]); q.lineWidth = Math.max(2.4, 9 - i * .9); q.strokeStyle = '#fff'; q.stroke(); }
    for (let r = 1; r < 4; r++) { q.beginPath(); for (let i = 0; i <= N; i++) { const P = arms[i % N], o = P[Math.min(r, P.length - 1)]; i && R() < .75 ? q.lineTo(...o) : q.moveTo(...o); } q.lineWidth = 3; q.strokeStyle = 'rgba(255,255,255,.8)'; q.stroke(); }
    const g = q.createRadialGradient(cx, cy, 0, cx, cy, 44); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, W, H);
  };
  G.Show = class {
    constructor(st) {
      this.st = st; const band = (c, body, n, w) => { const b = new Band(c, n, w); b.m.material.dispose(); b.m.material = mat(c, body); b.m.visible = false; st.scene.add(b.m); return b; };
      // 一人一條切入光帶（低畫質只留給拿球的人，短一點）
      this.tr = Array.from({ length: 6 }, () => ({ hi: band('#ffffff', TRAIL, 18, .3), lo: band('#ffffff', TRAIL, 18, .13), h: [], on: 0, k: 0 })); this.arc = band('#ff5a10', FIRE, 24, .27); this.ah = []; this.at = -1; this.ak = 0; this.t = 0;
      const cv = this.cv = crackTex(), tx = this.tx = new THREE.CanvasTexture(cv); this.ck = new THREE.Mesh(new THREE.PlaneGeometry(K.BW * 2, K.BY1 - K.BY0), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, opacity: 0 })); this.ck.position.set(0, (K.BY0 + K.BY1) / 2, K.BZ + .012); this.ck.renderOrder = 3; this.ck.visible = false; st.scene.add(this.ck); this.ct = 9;
    }
    clear() { for (const o of this.tr) { o.h.length = 0; o.on = o.k = 0; o.hi.m.visible = o.lo.m.visible = false; } this.ah.length = 0; this.at = -1; this.ak = 0; this.arc.m.visible = false; this.ct = 9; this.ck.visible = false; }
    dash(i, s, c) { const o = this.tr[i]; if (!o) return; o.on = Math.max(o.on, s); for (const b of [o.hi, o.lo]) b.m.material.uniforms.c.value.copy(C(c)).multiplyScalar(1.25); }
    crack(x, y) { drawCrack(this.cv, clamp((x / K.BW + 1) / 2, .12, .88) * this.cv.width, clamp((K.BY1 - y) / (K.BY1 - K.BY0), .15, .85) * this.cv.height); this.tx.needsUpdate = true; this.ct = 0; }
    // 火鍋蓋在籃框旁邊才算釘板
    static pin(e) { return hyp(e.x, e.z - K.HZ) < 1.35 && e.y > 2.35; }
    event(e, M, cols) {
      const p = e.p != null ? M.p[e.p] : null, c = p && cols[p.team].c2;
      if (e.k === 'drive') this.dash(e.p, .7, c); else if (e.k === 'cross' && p) this.dash(e.p, .5, c);
      else if (e.k === 'takeoff' && e.kind === 'dunk') { this.at = e.p; this.ah.length = 0; this.aT = 0; }
      else if (e.k === 'dunk') { this.aT = 1; if (p && p.skt > M.t || M.on && p && M.on(p, 'dragon')) this.crack(clamp(M.ball.x, -.3, .3), K.HY + .25); }
      else if (e.k === 'block') { this.at = -1; if (G.Show.pin(e)) this.crack(e.x, e.y); }
    }
    update(dt, M) {
      this.t += dt; const cam = this.st.cam, put = (b, h) => b.put(cam, u => { const f = u * (h.length - 1), i = Math.min(h.length - 2, Math.floor(f)), k = f - i, a = h[i], q = h[i + 1]; return [a[0] + (q[0] - a[0]) * k, a[1] + (q[1] - a[1]) * k, a[2] + (q[2] - a[2]) * k]; });
      for (let i = 0; i < 6; i++) {
        const o = this.tr[i], p = M.p[i]; o.on = Math.max(0, o.on - dt); const run = o.on > 0 && hyp(p.vx, p.vz) > 1.5 && !(G.q.low && M.ball.owner !== p); o.k += ((run ? 1 : 0) - o.k) * (1 - Math.exp(-dt * (run ? 14 : 5)));
        if (o.k < .02) { o.h.length = 0; o.hi.m.visible = o.lo.m.visible = false; continue; }
        const L = o.h[o.h.length - 1]; if (L && hyp(p.x - L[0], p.z - L[2]) > 1.6) o.h.length = 0; /* 瞬移：不要拉一條長線 */ o.h.push([p.x, p.y, p.z, this.t]); while (o.h.length > 2 && this.t - o.h[0][3] > (G.q.low ? .3 : .6)) o.h.shift(); const v = o.h.length > 2; o.hi.m.visible = o.lo.m.visible = v; if (!v) continue;
        put(o.hi, o.h.map(a => [a[0], a[1] + .95, a[2]])); put(o.lo, o.h.map(a => [a[0], a[1] + .14, a[2]])); for (const b of [o.hi, o.lo]) { b.m.material.uniforms.k.value = o.k * 1.1; b.m.material.uniforms.t.value = this.t; }
      }
      const q = this.at >= 0 ? M.p[this.at] : null, b = M.ball, live = q && this.aT === 0 && b.owner === q && q.st === 'fin'; if (q && this.aT === 0 && !live) this.at = -1; /* 沒灌成：火直接熄掉 */
      if (live) { this.ah.push([b.x, b.y, b.z, this.t]); while (this.ah.length > 40 || this.ah.length > 2 && this.t - this.ah[0][3] > .62) this.ah.shift(); this.ak = Math.min(1, this.ak + dt * 9); } else this.ak = Math.max(0, this.ak - dt * 2.2);
      const av = this.ak > .02 && this.ah.length > 2; this.arc.m.visible = av; if (av) { put(this.arc, this.ah); const u = this.arc.m.material.uniforms; u.k.value = this.ak; u.t.value = this.t; }
      if (this.ct < 2.6) { this.ct += dt; const u = this.ct; this.ck.visible = u < 2.6; this.ck.material.opacity = Math.min(1, u / .05) * clamp((2.6 - u) / 1.2, 0, 1) * .95; }
    }
  };
}
