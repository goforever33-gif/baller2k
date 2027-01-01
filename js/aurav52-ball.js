'use strict';
// S16：整段演出改用 AURA 在比賽裡的同一顆極光籃球（js/aurora.js，原檔不動）。只換外觀：位置、轉動、影子、接觸點都還是原本那顆球在管
// 放在 aurora.js 之後。?ball=old 可以換回橘球對照
(async () => {
  const qs = new URLSearchParams(location.search), wait = ms => new Promise(r => setTimeout(r, ms)), V = () => new THREE.Vector3(), C = () => new THREE.Color(); if (qs.get('ball') === 'old') return;
  while (!(window.V4P && V4P.ball)) { if (window.GUARD51 && GUARD51.原因) return; await wait(8); } const A = V4P, h3 = A.ball; if (!h3) return;
  const NL = 12, LP = { value: Array.from({ length: NL }, V) }, LC = { value: Array.from({ length: NL }, V) };
  const u = { uLd: { value: [V(), V().set(4, 1, -1).normalize(), V().set(-4, 1, -1).normalize()] }, uLc: { value: [C(), C(), C()] }, uHs: { value: C() }, uHg: { value: C() }, uWh: { value: new THREE.Color(0, 0, 0) }, uHd: { value: new THREE.Vector3(0, -1, 0) }, uVl: { value: V() }, uRp: { value: new THREE.Vector2(9, 0) }, uHk: { value: 0 }, uGa: { value: 0 }, uGr: { value: 1 }, uGd: { value: new THREE.Vector3(0, 1, 0) }, uExp: { value: 1.5 }, aLP: LP, aLC: LC };
  const B = new AURORA.Ball(A.R, 'opal', 'ultra', null, { size: 512, u }), m = B.mats.ultra, rep = (k, a, b) => { if (!m[k].includes(a)) throw Error('極光球接不上反射光'); m[k] = m[k].replace(a, b); };
  // 這一幕是深夜藍底：遠看時香檳金會變成棕色，像回到橘球，所以改成淡紫粉；皮革底色壓成夜空藍（只改這一顆，比賽那顆不動）
  B.u.uC.value = ["#080E1C", "#4DF5DC", "#62C4FF", "#7F95FF", "#BE8CFF", "#E3B8F4", "#F4FBFF"].map(AURORA.lin); B.u.uBase.value = AURORA.lin("#0c1230");
  // 愛心和光帶照在球上的光，跟原本橘球吃的是同一組
  rep('vertexShader', 'varying vec3 vP;', 'varying vec3 vP,vA10;'); rep('vertexShader', 'vP=position;', 'vP=position;vA10=(modelViewMatrix*vec4(position,1.)).xyz;');
  rep('fragmentShader', 'varying vec3 vP;', `varying vec3 vP,vA10;uniform vec3 aLP[${NL}],aLC[${NL}];`);
  rep('fragmentShader', '#include <tonemapping_fragment>', `{vec3 An=normalize((viewMatrix*vec4(N,0.)).xyz),Av=normalize(-vA10),As=vec3(0.);float Ar=pow(1.-clamp(dot(An,Av),0.,1.),2.2);for(int i=0;i<${NL};i++){vec3 d=aLP[i]-vA10;float r2=dot(d,d);d*=inversesqrt(r2+1e-5);float nl=clamp(dot(An,d)*.75+.25,0.,1.),sp=pow(clamp(dot(reflect(-Av,An),d),0.,1.),14.);As+=aLC[i]*(.012*nl+.13*Ar*nl+.42*sp)/(.12+r2);}gl_FragColor.rgb+=As;}\n#include <tonemapping_fragment>`);
  const s = new THREE.Mesh(new THREE.SphereGeometry(G.K.BR, 64, 44), m), old = h3.material, hemi = A.S.children.find(o => o.isHemisphereLight), key = A.S.children.find(o => o.isDirectionalLight), I = AURORA.Ball.M, p = V(), q = V(); s.castShadow = true; h3.add(s);
  let now = 0, got = false; const S = A.S16 = { on: true, mesh: s, mat: m, 亮度: 1.5, 光: 1.7, 邊光: .5, 環境: .42, mats: B.mats };
  // 橘球的材質有接愛心反光的資料，借它的位置和顏色來用
  const grab = () => { const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.phong.vertexShader, fragmentShader: THREE.ShaderLib.phong.fragmentShader }; try { old.onBeforeCompile(sh, A.R); } catch (e) { } if (sh.uniforms.aLP) { LP.value = sh.uniforms.aLP.value; LC.value = sh.uniforms.aLC.value; } got = true; };
  s.onBeforeRender = (r, sc, c) => { if (!got && A.S11) grab(); const U = B.u; U.uT.value = now; U.uGlow.value = S.光; u.uExp.value = S.亮度; I.copy(s.matrixWorld).invert(); U.uCam.value.setFromMatrixPosition(c.matrixWorld).applyMatrix4(I); U.uInv.value.setFromMatrix4(I); u.uLd.value[0].copy(p.setFromMatrixPosition(key.matrixWorld)).sub(q.setFromMatrixPosition(key.target.matrixWorld)).normalize(); u.uLc.value[0].copy(key.color).multiplyScalar(key.intensity * S.環境); u.uLc.value[1].setRGB(.35, .16, 1).multiplyScalar(S.邊光 * 2.2); u.uLc.value[2].setRGB(.08, 1, .62).multiplyScalar(S.邊光 * 1.5); u.uHs.value.copy(hemi.color).multiplyScalar(hemi.intensity * S.環境); u.uHg.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity * S.環境); m.uniformsNeedUpdate = true; };
  const show = () => { s.visible = S.on; old.visible = !S.on; }; S.show = show; show();
  // 球面的極光用演出時間算，同一秒永遠是同一個樣子；循環時繼續往前走，不會跳
  const d0 = A.draw; A.draw = (t, ...r) => { now = t; d0(t, ...r); };
})().catch(e => { ER.push(e.stack); });
