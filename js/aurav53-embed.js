'use strict';
// S17：新的五星演出，給遊戲用的版本（aura-show.html 專用）。平常只準備好不畫；遊戲叫 EMB.play(結果, 選項) 才開始
// 這裡的存檔是隔離的假存檔：不抽卡、不寫入。結果由遊戲給，按「繼續」只通知遊戲一次。預覽頁的 aurav47-page.js 不動
(async () => {
  const $ = i => document.getElementById(i), R7 = G.AuraReveal, { T } = R7, wait = ms => new Promise(r => setTimeout(r, ms)), E = window.EMB = { ready: false };
  Object.defineProperty(G, 'audio', { configurable: true, get: () => { try { return parent !== window && parent.G && parent.G.audio || null; } catch (e) { return null; } } }); // 聲音走遊戲原本的引擎和音量
  while (!(window.V4P && V4P.S11)) await wait(20); await wait(30); const A = V4P; A.stop = 1; Object.assign(A.S08, { on: true, bg: '暗底', view: '', 局部加亮: true }); A.S08.apply();
  const ui = $('ui'), x = ui.getContext('2d'), sk = $('sk'), sa = $('sa'), go = $('go'), veil = $('veil'), live = $('live'); let s = null, W = 0, H = 0, D = 1, o = null, key = '', armed = 0, serif = R7.FONT.SERIF, raf = 0, last = 0, n0 = 0, O = {};
  const safe = () => O.safe || { t: 0, r: 0, b: 0, l: 0 };
  const fit = () => { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, O.dpr || 2); if (w === W && h === H && d === D && o && o.s === s) return; if (w !== W || h !== H || d !== D) { W = w; H = h; D = d; A.R.setPixelRatio(d); A.R.setSize(w, h, false); $('cv').style.height = h + 'px'; ui.width = w * d; ui.height = h * d; x.R = d; } o = R7.layout(w, h, safe(), s.d); o.s = s; key = ''; const put = (e, [a, b, c, f]) => Object.assign(e.style, { left: a + 'px', top: b + 'px', width: c + 'px', height: f + 'px' }); put(sk, o.skip); put(go, o.btn); const [a, b, c, f] = o.skip; put(sa, [a - 112, b, 102, f]); };
  const draw = () => { if (!innerWidth || !innerHeight) return; fit(); A.draw(s.t, 'film', W, H); const busy = s.t >= T.底座 && s.t < T.停 && !s.done, k = busy ? s.t : s.t < T.底座 && !s.done ? 'a' : 'z'; if (k !== key) { key = k; x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H); if (k !== 'a') R7.paint(x, o, s.d, s.t, k === 'z', serif); } if (s.state !== '演出' && !go.classList.contains('on')) face(); };
  const face = () => { const d = s.d; sk.hidden = sa.hidden = true; go.hidden = false; go.classList.add('on'); armed = performance.now() + 350; live.textContent = `${'零一二三四五'[d.star]}星 ${d.ttl} ${d.name}，${d.lim ? d.lim + '，' : ''}${d.tag}${d.st.length ? '，' + d.st.join('，') : ''}`; if (!O.touch) go.focus({ preventScroll: true }); };
  const start = (r, hook) => { s = R7.Show('遊戲-' + ++n0, r, hook); key = ''; go.hidden = true; go.classList.remove('on'); sk.hidden = false; sa.hidden = !O.all; live.textContent = ''; veil.className = ''; return s; };
  const skip = () => { if (!s || !s.skip()) return false; veil.className = ''; void veil.offsetWidth; veil.className = 'cut'; draw(); return true; };
  const claim = () => { if (!E.playing || performance.now() < armed) return false; return s.claim(); };
  sk.onclick = skip; go.onclick = claim; sa.onclick = () => { if (E.playing && O.all) { E.stop(); O.all(); } }; /* 一次抽很多張才有「全部跳過」，按了交回遊戲原本的那顆 */
  addEventListener('keydown', e => { if (e.repeat) return; if (e.key === 'Escape') skip(); else if ((e.key === 'Enter' || e.key === ' ') && s && s.state === '結果' && e.target.tagName !== 'BUTTON') { e.preventDefault(); claim(); } });
  const me = { c: G.char('aura'), s: 5, fresh: true, lv: 0, up: false, coin: 0, n: 0, need: 0 }, d0 = R7.words(me); const F = document.fonts ? await Promise.race([Promise.all([document.fonts.load('900 40px "Noto Serif TC"', d0.ttl), document.fonts.load('italic 900 20px "Barlow Semi Condensed"', d0.name), document.fonts.load('700 16px "Noto Sans TC"', '新角色限定升級到滿代幣速度外線接投籃下灌抄截禁區體力跳過繼續')]).then(q => q.every(a => a.length)).catch(() => false), wait(4000).then(() => false)]) : false; if (!F) serif = '"Microsoft JhengHei","PingFang TC",sans-serif';
  start(me); for (const t of [0, 3.4, 8.3, 10.4, 13.4, T.停]) { s.t = t; draw(); await wait(0); } start(me);
  window.S12 = { get s() { return s; }, T, skip, claim, draw, get o() { return o; } };
  const loop = n => { raf = requestAnimationFrame(loop); const dt = last ? Math.min(.05, (n - last) / 1000) : 0; last = n; s.tick(dt); draw(); }; document.addEventListener('visibilitychange', () => { last = 0; });
  const S = G.AuraSound; E.bake = () => { const a = G.audio; if (S && a && a.ctx) S.bake(a.ctx.sampleRate).catch(() => { }); }; E.bake();
  E.stop = () => { cancelAnimationFrame(raf); raf = 0; E.playing = false; if (S) S.stop('關掉'); };
  // r＝G.pull 給的那一筆；done＝玩家按「繼續」，只會叫一次
  E.play = (r, opt) => { E.stop(); O = opt || {}; o = null; E.bake(); start(r, { claim: () => { E.playing = false; O.done && O.done(); } }); E.playing = true; last = 0; draw(); if (GUARD51.處理 === '直接出結果') skip(); raf = requestAnimationFrame(loop); };
  document.body.classList.add('rdy'); const L = $('load'); if (L) L.remove(); E.ready = true;
})().catch(e => ER.push(e.stack));
