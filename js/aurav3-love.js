'use strict';
// AURA 登場 V3.1（無特效，等使用者驗收）接進抽卡：動作、籃球、運鏡來自 aurav3-film.js，介面和 aura.js 的 G.Love 一樣
// 場景只有素色背景、柔光、腳下陰影。舊版留在 G.LoveOld，3D 出錯時照舊退回靜態圖
{
  const W = G.V3, { V, cl } = W, { max, min, exp, atan2, sin, cos } = Math;
  G.LoveOld = G.Love;
  const HERO = 6.93, STAR = [7.10, 7.24, 7.38, 7.52, 7.70], NAME = [8.00, 8.20, 8.40], END = 8.87;
  const be = { value: 0 }, bt = { value: 0 };
  let S, cam, key, bkl, water, ball, cs, nrE = 0, B, rig, film, look, hair, fx, st, keep = null, id0 = '', s = 0;
  const col = c => new THREE.Color(c).convertSRGBToLinear();
  const make = () => {
    S = new THREE.Scene(); S.background = col('#050d1e'); S.fog = new THREE.Fog(col('#071329'), 7, 17); cam = new THREE.PerspectiveCamera(30, 1, .05, 200);
    key = new THREE.DirectionalLight(0xfff4e6, 1.25); bkl = new THREE.DirectionalLight(0x55f0ea, 1.1); S.add(bkl, bkl.target); /* 倒影和腳下陰影取代投影 */ S.add(new THREE.HemisphereLight(0x9fc0ff, 0x1c2c55, .62), key, key.target);
    const c = G.cv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.5, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const T = new THREE.CanvasTexture(c);
    cs = ['L', 'R'].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: T, transparent: true, depthWrite: false, opacity: 0 })); m.position.y = .004; S.add(m); return m; });
    const b = G.cv(512, 256), y = b.getContext('2d'); y.fillStyle = '#c96a2b'; y.fillRect(0, 0, 512, 256); y.strokeStyle = '#2a1a12'; y.lineWidth = 6; y.beginPath(); y.moveTo(0, 128); y.lineTo(512, 128); for (const u of [0, 256, 512]) { y.moveTo(u, 0); y.lineTo(u, 256); } y.stroke(); for (const u of [128, 384]) { y.beginPath(); y.ellipse(u, 128, 62, 100, 0, 0, 7); y.stroke(); } const t = new THREE.CanvasTexture(b); t.encoding = THREE.sRGBEncoding;
    ball = new THREE.Mesh(new THREE.SphereGeometry(G.K.BR, 48, 32), new THREE.MeshPhongMaterial({ map: t, shininess: 9, specular: 0x1a2026 })); ball.material.onBeforeCompile = s => { s.uniforms.uBe = be; s.uniforms.uBt = bt; s.fragmentShader = 'uniform float uBe,uBt;\n' + s.fragmentShader.replace('#include <encodings_fragment>', '{float sm=1.-smoothstep(.02,.16,diffuseColor.r),fw=.55+.45*sin(vUv.x*31.-uBt*4.+vUv.y*9.);gl_FragColor.rgb+=mix(vec3(.10,.95,.85),vec3(.35,.40,1.),fw)*sm*uBe*(.45+.55*fw);}\n{vec3 E=normalize(vViewPosition);float f=pow(1.-clamp(dot(normal,E),0.,1.),2.6);gl_FragColor.rgb+=vec3(.05,.50,.56)*f*(.30+.70*smoothstep(-.3,.7,normal.x));}\n#include <encodings_fragment>'); }; S.add(ball);
  };
  const aspect = () => max(.2, st.W0 / st.H0);
  // 純函數：只看秒數，卡頓或倒帶都一樣
  const pose = t => {
    const p = film.at(t), as = aspect(); rig.apply(p); const m = B.vr && W.face(B), palm = K => B.bones['ha' + K].localToWorld(V((K === 'L' ? -1 : 1) * .02, -.085, .005)), x = film.extra(t, { rig, B, p, palm, wp: n => B.bones[n].getWorldPosition(V()) }), k = film.cam(t, as);
    if (m) { m[0] = x.blink || 0; m[1] = x.open || 0; m[2] = 0; m[3] = 0; m[4] = x.smile || 0; m[5] = x.brow || 0; m[6] = 0; if (x.gaze !== undefined) { B.root.updateMatrixWorld(true); const e = W.look(B, x.ball.clone().lerp(k.p, x.gaze)), q = u => 1.25 * Math.tanh(u / 1.25); m[3] = q(e[0] / 20); m[6] = q(e[1] / 20); } }
    G.ANIFI.value.set(...(x.fingL || [.22, .26, .30, .34])); G.ANITH.value = x.thumbL ?? .15; G.ANIFR.value = x.fingR ?? .25; { const sw = q => film.extra(max(0, q), { rig, B, p, palm, wp: n => B.bones[n].getWorldPosition(V()) }).sway || [0, 0, 0, 0]; B.sway.value.set(...(x.sway || [0, 0, 0, 0])); if (look) { look.uS1.value.set(...sw(t - .07)); look.uS2.value.set(...sw(t - .15)); if (hair) hair.put(look, t, G.V3OFF && G.V3OFF.hair ? 0 : 1); } } /* 髮尾看的是稍早的擺動，倒帶重播都一樣 */
    ball.position.copy(x.ball); if (x.ballQ) ball.quaternion.copy(x.ballQ);
    ['L', 'R'].forEach((K, i) => { const f = B.bones['ft' + K], a = f.localToWorld(V(0, -W.SOLE, W.TOE)), b = f.localToWorld(V(0, -W.SOLE, -W.HEEL)), h = max(0, min(a.y, b.y)), o = cs[i], g = 1 + h * 3; o.position.x = (a.x + b.x) / 2; o.position.z = (a.z + b.z) / 2; o.rotation.y = atan2(a.x - b.x, a.z - b.z); o.scale.set(.16 * g, 1, .34 * g); o.material.opacity = .80 * exp(-h * 9); });
    B.bones.hips.getWorldPosition(key.target.position); key.position.copy(key.target.position).add(V(-1.6, 4.2, 2.6));
    cam.position.copy(k.p); cam.up.set(sin(k.roll || 0), cos(k.roll || 0), 0); cam.fov = k.f; cam.aspect = as; cam.updateProjectionMatrix(); cam.lookAt(k.l); if (fx) { if (G.V3OFF && G.V3OFF.cam) G.V3OFF.cam(cam, B); fx.put(t, st.H0 || 700); light(t); }
  };
  // S11 燈光：主光從左前上方、背後青光；近景時臉部補光多一點。方向換算到鏡頭座標
  const vd = (u, x, y, z) => u.value.set(x, y, z).transformDirection(cam.matrixWorldInverse), sg = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const light = t => { if (!look) return; cam.updateMatrixWorld(); const L = look, nr = sg(4.4, 5.4, t) * (1 - sg(6.2, 6.9, t)), d = 1 - sg(2.6, 3.6, t), off = G.V3OFF && G.V3OFF.light; L.lOn.value = off ? 0 : 1; vd(L.lD, -.55, .70, .62); vd(L.lRd, .55, .45, -.75); L.lC.value.set(.98 + .02 * nr, .97, .98); L.lA.value.set(.50 + .12 * nr, .57 + .10 * nr, .80 + .05 * nr); L.lR.value.set(.10, .62, .66).multiplyScalar(.85 + .35 * d); L.lB.value.set(.03, .16, .30); L.lM.value = t; { const a = sg(5.42, 5.62, t) * (1 - sg(5.75, 6.25, t)), h7 = sg(6.95, 7.2, t); L.lT.value = 1 + .9 * a; nrE = a; be.value = off ? 0 : .10 + 1.15 * a + .55 * h7 + .5 * Math.exp(-Math.pow((t - 7.3) * 6, 2)); bt.value = t; } L.lAu.value = .55 + .45 * d + .5 * nrE; bkl.position.copy(key.target.position).add(V(1.6, 1.8, -2.4)); bkl.target.position.copy(key.target.position); water.m.material.uniforms.t.value = t; };
  const shot = () => { if (water) water.draw(cam, st, [...cs, ...fx.L.ground, ...fx.L.dust]); st.time = s; st.blur = st.flash = 0; st.render(); };
  const swap = () => { keep = [st.scene, st.cam, st.blur, st.flash]; st.scene = S; st.cam = cam; st.blur = st.flash = 0; }, back = () => { if (keep) { [st.scene, st.cam, st.blur, st.flash] = keep; keep = null; } };
  const calm = () => { G.ANIFI.value.set(0, 0, 0, 0); G.ANITH.value = 0; G.ANIFR.value = 0; G.ANIBR.value = G.ANISH.value = 0; G.ANIRIM.value.set(0, 0, 0, 0); G.ANIRF.value.set(0, 0, 0, 0); G.ANIEY.value.set(0, 0, 0, 0); };
  G.Love = {
    HERO, STAR, NAME, END, OUT: HERO, spot: () => [], size: () => 0, at: () => s, get B() { return B; },
    need(stage, id) { // 登場專用服裝，和驗收頁同一套；身上買的配件先不穿，動作才和驗收的一樣
      st = stage; if (!S) make(); if (!B || id0 !== id) { if (B) { S.remove(B.root); B.dispose(); } id0 = id; B = new G.Baller(G.char(id), '#141a48', '#43dcc6', 0); if (B.tk) B.tk.b.value = G.col('#43dcc6'); B.root.traverse(o => { if (o.isMesh) { o.castShadow = !/aniLine/.test(o.material.type); o.frustumCulled = false; } }); S.add(B.root); B.update(.001, { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, st: 'show', t: 0, f: null, hand: 1, has: false, live: true, ball: { x: 0, y: 1, z: .3 } }); look = G.V3Look(B); rig = new W.Rig(B); film = W.film(rig, { BR: G.K.BR, sc: B.root.scale, h: B.h }); hair = G.V3Hair(B, t => rig.apply(film.at(t)), film.end); if (fx) for (const k in fx.L) for (const m of fx.L[k]) { S.remove(m); m.geometry.dispose(); m.material.dispose(); } fx = G.V3Fx(S, hair, G.q.low); { const c = film.cam(7.7, aspect()), dz = c.p.z + 1.15, vw = Math.tan(c.f * Math.PI / 360) * dz * aspect(); fx.fit.w = Math.min(1.22, vw * .84); } if (!water) water = G.V3Water(S, G.q.low); hair.hits.slice(0, 6).forEach((h, i) => water.ev.value[i].set(...h)); }
      calm(); swap(); for (const t of [0, 3.2, 7]) { pose(t); shot(); } back(); calm(); st.render();
    },
    start() { s = 0; calm(); swap(); document.body.classList.add('r3'); },
    draw(dt) { const a = s; s += dt; pose(min(s, film.end)); shot(); return a <= 0 && s > 0 ? 1 : a < HERO && s >= HERO ? 7 : 0; },
    end() { if (!keep) return; back(); calm(); if (G.audio) G.audio.hush(1, .5); document.body.classList.remove('r3'); st.render(); },
    debug() {}
  };
}
