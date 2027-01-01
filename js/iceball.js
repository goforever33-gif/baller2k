'use strict';
// RUIKA 專屬的寒冰籃球：她一拿到球，冰就從手掌那側爬滿整顆；換別人拿，冰碎掉，露出原本的球。
// 這個檔只管「誰拿球、什麼事件」；球的材質在 frostmat.js，寒霧碎冰拖尾在 frostfx.js。三個檔一起拿掉，遊戲照常。
// 只是畫面：不影響命中率，不在商店賣，也不寫進存檔。要給別的角色，加進 OWN 就好
{
  const OWN = G.OWNBALL = { ruika: 'bice' }, ICE = G.ICEBALL = { id: 'bice', n: '寒冰籃球', own: 'ruika', c: '#8fdcff', c2: '#ffffff', snd: 'frz' };
  const GROW = .5, MELT = .16; // 結冰、碎掉各花幾秒

  // ---------- 接到畫面：看誰拿球 ----------
  const ULT = (M, p) => !!(p.c.sk && M.on(p, p.c.sk.id)); // 開著大招時的灌籃＝最高規格
  const P = G.View.prototype, { ballFx, cast, setMatch } = P;
  P.cast = function (list) { this.ids = list.map(o => o.id); return cast.call(this, list); };
  // 換成冰的回饋：原本一大團隊色煙花會把冰蓋掉，寒冰球在場時不噴，光圈照舊（綠色光圈是「時機完美」的提示）
  const SOFT = { dunk: 1, swish: 1, shot: 1, block: 1, score: 1 }, ev = P.event;
  P.event = function (e, me) {
    const on = this.iceOn && this.M, S = this.st, k = on && SOFT[e.k]; if (k) { S.puff = () => { }; try { ev.call(this, e, me); } finally { delete S.puff; } } else ev.call(this, e, me);
    if (!on) return; const b = this.M.ball, F = this.bf, p = this.M.p[e.p];
    if (e.k === 'rim' || e.k === 'board') F.impact(e.k, clamp(e.v || 0, 0, 1), b); else if (e.k === 'shot') { F.shot(e.q === 0 ? 2 : e.q === 1 ? 1 : 0, b.x, b.y, b.z); this.pfS = e.q === 0; this.trail = 0; } else if (e.k === 'pass') F.pass(b.x, b.y, b.z); else if (e.k === 'swish') F.swish(e.clean, this.pfS); else if (e.k === 'block') F.block(b);
    else if (e.k === 'dunk') { const ult = p && ULT(this.M, p), k = ult ? 'ult' : e.oop || G.DNK.fx(e.style) ? 'skill' : 'dunk'; F.dunk(k, b); if (!this.calm && k === 'dunk') this.shk = Math.min(this.shk, 1); }
  };
  P.setMatch = function (...a) { this.iceOn = false; this.iceU = 0; return setMatch.apply(this, a); };
  P.ballFx = function (dt, x, y, z, mode, k) {
    const b = this.M && this.M.ball, was = this.iceOn; // 傳球、投籃、球在地上時維持原樣，等下一個人拿到才變
    if (this.home) this.iceOn = !this.shop && !!this.ids && OWN[this.ids[this.ids.length >> 1]] === 'bice'; else if (b && b.mode === 'held' && b.owner) this.iceOn = OWN[b.owner.c.id] === 'bice';
    const s = this.iceOn ? ICE : this.auOn ? null : G.ball(this.skin); if (this.bs !== s) { this.bs = s; this.bf.set(s); }
    if (this.iceOn && !was && !this.home) G.audio.once('frz', 2500, .22, 1.35); if (was && !this.iceOn && this.iceU > .4 && !this.home) { this.bf.crack(x, y, z); this.iceU = Math.min(this.iceU, .5); }
    this.iceU = this.home && this.iceOn ? 1 : clamp((this.iceU || 0) + dt / (this.iceOn ? GROW : -MELT), 0, 1);
    // 冰是蓋在球外面的一層殼；整顆結滿以後原本的球就不用畫。換回別的球皮時殼整個收掉
    const F = this.bf, h = F.shell, show = this.iceU > 0 && G.FROST.on.ball > 0; if (h.parent !== this.ball) this.ball.add(h); h.visible = show; h.castShadow = this.iceU >= 1; this.ball.material.visible = !show || this.iceU < 1; F.U.uF.value = this.iceU; F.par = this.ball; F.home = !!this.home; F.owner = b && b.mode === 'held' ? b.owner : null;
    return ballFx.call(this, dt, x, y, z, mode, k);
  };
}
// 有 RUIKA 就送寒冰籃球：第一次有她的時候跳一次「恭喜獲得寒冰籃球!!」。球跟著 RUIKA 走，不用記在存檔裡
G.iceGift = (R, A) => {
  const m = G.store.mem, c = G.char('ruika'); if (m.set.iceGot || !G.store.have(c) || document.getElementById('iceG')) return false; m.set.iceGot = 1; G.store.save();
  const el = (t, s, v) => { const e = document.createElement(t); if (s) e.className = s; if (v) e.textContent = v; return e; }, b = el('div'), p = el('div', 'bx'), i = new Image(), ok = el('button', 'go', '收下'); b.id = 'iceG'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', '恭喜獲得寒冰籃球'); i.alt = '寒冰籃球'; p.append(el('small', '', 'RUIKA 專屬'), i, el('h2', '', '恭喜獲得寒冰籃球!!'), el('p', '', 'RUIKA 一拿到球就會結冰，不用另外裝備。'), ok); b.append(p);
  const shut = () => { b.remove(); removeEventListener('keydown', key, true); A.play('ok', .8); }, key = e => { if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); shut(); } }; ok.onclick = e => { e.stopPropagation(); shut(); }; b.addEventListener('pointerdown', e => e.stopPropagation()); addEventListener('keydown', key, true); document.body.append(b); A.play('frz', .9, 1.1); A.play('chime', .7); if (matchMedia('(pointer:fine)').matches) ok.focus({ preventScroll: true });
  G.ballArt.when(['n', 'ball'], () => { const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20), L = (c, k, x, y, z) => { const a = new THREE.DirectionalLight(G.lin(c), k); a.position.set(x, y, z); S.add(a); }, mt = G.frostCool(G.frostMat()), o = new THREE.Mesh(new THREE.SphereGeometry(G.K.BR, 64, 44), mt); S.fog = new THREE.Fog(0, 1, 1000); L('#f0f8ff', 2, -2, 3, 4); L('#4aa0ff', 1.4, 4, 1, -1); S.add(new THREE.HemisphereLight(G.lin('#c8e4ff'), G.lin('#24408a'), .8)); o.rotation.set(.5, -.55, .25); S.add(o); cam.position.set(0, 0, .64); cam.lookAt(0, 0, 0); i.src = G.shoot(R, S, cam, 320, { dispose() { mt.dispose(); o.geometry.dispose(); } }); });
  return true;
};
