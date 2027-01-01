'use strict';
// AURA 專屬的極光籃球：她一拿到球，極光就從手掌那側長滿整顆；換別人拿，光散掉，露出原本的球。
// 這個檔只管「誰拿球」；球的材質在 aurora.js 和 opal.js，光帶、籃網、地板的反應在 opalfx.js。做法跟 iceball.js 一樣
// 只是畫面：不影響命中率，不在商店賣，也不寫進存檔
{
  const ME = 'aura', GROW = .45, FADE = .2, P = G.View.prototype, { ballFx, event, setMatch } = P, SOFT = { dunk: 1, swish: 1, shot: 1, block: 1, score: 1 };
  const shell = v => { if (v.auS) return v.auS; const m = v.auS = new THREE.Mesh(new THREE.SphereGeometry(G.K.BR * 1.004, 48, 32), G.opal.mat(v.st.R)); G.opal.hook(m, v.st); m.visible = false; v.ball.add(m); return m; };
  // 籃網染色：只有 AURA 上場才加
  const net = m => { if (!m || m.userData.au) return; m.userData.au = 1; const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { f(s, r); G.opalNetHook(s); }; m.customProgramCacheKey = () => k + 'au'; m.needsUpdate = true; };
  P.setMatch = function (M, ...a) {
    const r = setMatch.call(this, M, ...a); this.auOn = false; this.auU = 0; if (this.auS) this.auS.visible = false; this.auIn = M.p.some(p => p.c.id === ME); if (G.opalFx.fx) G.opalFx.clear();
    if (this.auIn) try { const s = shell(this); s.material = G.opal.mat(this.st.R); G.opal.warm(s, this.st); if (this.ve && this.ve.net) net(this.ve.net.material); } catch (e) { console.warn('極光籃球做不出來，用原本的球', e); this.auIn = false; }
    return r;
  };
  P.event = function (e, me) {
    const on = this.auOn && this.auIn && this.M, S = this.st; if (this.auIn && G.opalFx.fx && this.M) G.opalFx.fx.event(e, this.M, on, this.calm);
    if (!(on && SOFT[e.k])) return event.call(this, e, me); S.puff = () => { }; try { return event.call(this, e, me); } finally { delete S.puff; } // 原本的隊色煙花會蓋掉光絲
  };
  P.ballFx = function (dt, x, y, z, mode, k) {
    const b = this.M && this.M.ball, was = this.auOn, home = this.home; if (home) this.auOn = !this.shop && !!this.ids && this.ids[this.ids.length >> 1] === ME; else if (!this.auIn) this.auOn = false; else if (b && b.mode === 'held' && b.owner) this.auOn = b.owner.c.id === ME; // 傳球、投籃時維持原樣，等下一個人拿到才變
    if (this.auOn && !was && !home) G.audio.once('chime', 2500, .3, 1.5); this.auU = home && this.auOn ? 1 : clamp((this.auU || 0) + dt / (this.auOn ? GROW : -FADE), 0, 1); const r = ballFx.call(this, dt, x, y, z, mode, k);
    if (this.auU > 0) { const s = shell(this); s.visible = true; s.castShadow = this.auU >= 1; const em = this.ball.material.emissive; if (em) G.opal.u.uWh.value.copy(em).multiplyScalar(this.ball.material.emissiveIntensity ?? 1); G.opal.u.uGr.value = this.auU >= 1 ? 1 : smooth(this.auU); if (this.auU >= 1) this.ball.material.visible = false; if (this.auOn) this.trail = 0; } else if (this.auS) this.auS.visible = false;
    if (!home && this.auIn && G.opalFx.fx && b) G.opalFx.fx.step(dt, this.M, b, this.auOn, this.ve, this.calm); else if (home && G.opalFx.fx) { G.opalFx.fx.rb.m.visible = false; G.U.uAuC.value.setRGB(0, 0, 0); }
    return r;
  };
}
// 有 AURA 就送極光籃球：第一次有她的時候跳一次。視窗跟寒冰籃球共用樣式
G.auroraGift = (R, A) => {
  const m = G.store.mem, c = G.char('aura'); if (m.set.auGot || c.id !== 'aura' || !G.store.have(c) || document.getElementById('iceG')) return false; m.set.auGot = 1; G.store.save();
  const el = (t, s, v) => { const e = document.createElement(t); if (s) e.className = s; if (v) e.textContent = v; return e; }, b = el('div', 'au'), p = el('div', 'bx'), i = new Image(), ok = el('button', 'go', '收下'); b.id = 'iceG'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', '恭喜獲得極光籃球'); i.alt = '極光籃球'; p.append(el('small', '', 'AURA 專屬'), i, el('h2', '', '恭喜獲得極光籃球!!'), el('p', '', 'AURA 一拿到球就會亮起極光，不用另外裝備。'), ok); b.append(p);
  const shut = () => { b.remove(); removeEventListener('keydown', key, true); A.play('ok', .8); }, key = e => { if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); shut(); } }; ok.onclick = e => { e.stopPropagation(); shut(); }; b.addEventListener('pointerdown', e => e.stopPropagation()); addEventListener('keydown', key, true); document.body.append(b); A.play('ach', .8, 1.1); A.play('chime', .7); if (matchMedia('(pointer:fine)').matches) ok.focus({ preventScroll: true });
  try { i.src = G.auroraImg(R, 320); } catch (e) { i.remove(); } return true;
};
G.auroraImg = (R, n) => { const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20), L = [['#fff0e0', 2, -2, 3, 4], ['#a070ff', 1.4, 4, 1, -1], ['#50ffd0', 1, -4, 1, -1]].map(([c, k, x, y, z]) => { const a = new THREE.DirectionalLight(G.lin(c), k); a.position.set(x, y, z); S.add(a, a.target); return a; }), H = new THREE.HemisphereLight(G.lin('#c8e0ff'), G.lin('#302080'), .8), o = new THREE.Mesh(new THREE.SphereGeometry(G.K.BR, 64, 44)); S.fog = new THREE.Fog(0, 1, 1000); G.opal.u.uGr.value = 1; G.opal.img(R, S, cam, o, L, H); S.add(H, o); cam.position.set(0, 0, .64); cam.lookAt(0, 0, 0); S.updateMatrixWorld(true); return G.shoot(R, S, cam, n, { dispose() { o.geometry.dispose(); } }); };
