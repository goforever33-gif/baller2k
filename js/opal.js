'use strict';
// 極光籃球放進比賽：只換球的材質，不碰物理。燈光讀球場的，所以白天黑夜看起來不一樣
{
  const V = () => new THREE.Vector3(), Cc = () => new THREE.Color(), A = V(), B = V(); let q = null, warm = '';
  const u = { uLd: { value: [V(), V(), V()] }, uLc: { value: [Cc(), Cc(), Cc()] }, uHs: { value: Cc() }, uHg: { value: Cc() }, uWh: { value: new THREE.Color(0, 0, 0) }, uHd: { value: new THREE.Vector3(0, -1, 0) }, uVl: { value: V() }, uRp: { value: new THREE.Vector2(9, 0) }, uHk: { value: 0 }, uGa: { value: 0 }, uGr: { value: 1 }, uGd: { value: new THREE.Vector3(-.7, .5, .3).normalize() }, uExp: { value: 1.7 } };
  const ball = R => q || (q = new AURORA.Ball(R, 'opal', 'high', null, { size: 512, u })), mat = R => { const b = ball(R), m = b.mats[G.q.low ? 'lite' : G.q.lite ? 'high' : 'ultra']; m.emissive = u.uWh.value; /* 閃白用 */ return m; };
  const cam = (m, c) => { const i = AURORA.Ball.M.copy(m.matrixWorld).invert(); q.u.uCam.value.setFromMatrixPosition(c.matrixWorld).applyMatrix4(i); q.u.uInv.value.setFromMatrix4(i); };
  const light = (L, H) => { L.forEach((l, i) => { u.uLd.value[i].copy(A.setFromMatrixPosition(l.matrixWorld)).sub(B.setFromMatrixPosition(l.target.matrixWorld)).normalize(); u.uLc.value[i].copy(l.color).multiplyScalar(l.intensity); }); u.uHs.value.copy(H.color).multiplyScalar(H.intensity); u.uHg.value.copy(H.groundColor).multiplyScalar(H.intensity); };
  G.opal = {
    mat, u, ball,
    // 畫球之前才更新，和畫面同一格
    hook(o, st) { o.onBeforeRender = (r, s, c, g, m) => { if (!q || m.uniforms !== q.u) return; q.u.uT.value = G.U.uTime.value; q.u.uGlow.value = 1.9; /* 夕陽下也看得到光 */ u.uExp.value = 1.7; cam(o, c); light([st.key, st.sunL, st.fill], st.hemi); m.uniformsNeedUpdate = true; }; },
    // 開賽前先編譯好，比賽中第一次換到這顆球才不會頓
    warm(o, st) { const R = st.R, k = [G.q.low, G.q.lite, !!st.rt].join(); if (warm === k) return; warm = k; G.opalFx.on(st); const m = o.material, v = o.visible, t = R.getRenderTarget(); o.material = mat(R); o.visible = true; R.setRenderTarget(st.rt || null); R.compile(st.scene, st.cam); R.setRenderTarget(t); o.material = m; o.visible = v; },
    // 登場動畫：用那個場景自己的燈
    own(o, L, H, T) { o.onBeforeRender = (r, s, c, g, m) => { q.u.uT.value = T(); q.u.uGlow.value = 1.7; u.uExp.value = 1.5; u.uGr.value = 1; u.uWh.value.setRGB(0, 0, 0); cam(o, c); light(L, H); m.uniformsNeedUpdate = true; }; },
    // 商店的小圖
    img(R, S, c, o, L, H) { o.material = mat(R); o.rotation.set(.1, 1.1, 0); o.onBeforeRender = (r, s, cm, g, m) => { q.u.uT.value = 6; q.u.uGlow.value = 1.35; u.uExp.value = .8; cam(o, cm); light(L, H); m.uniformsNeedUpdate = true; }; }
  };
}
