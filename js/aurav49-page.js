'use strict';
// S13-R1 預覽頁：聲音開關（S13 的 aurav48-page.js 不動）。瀏覽器要先有人按一下才准播，所以進來是靜音，畫面照演；按「開聲音」從當下接上，不補播前面的聲音
(async () => {
  const A = G.audio, S = G.AuraSound, b = document.getElementById('snd'), wait = ms => new Promise(r => setTimeout(r, ms)), qs = new URLSearchParams(location.search);
  b.textContent = '聲音準備中'; b.disabled = true; b.style.top = b.style.left = '14px';
  while (!G.store.mem) { if (ER.length) return; await wait(20); } A.loop('sea', 0); A.init(); if (!A.ctx) { b.hidden = true; return; } // 先把聲音引擎準備好（還不會出聲）；這一頁不要海浪聲
  await S.bake(A.ctx.sampleRate); while (!window.S12) { if (ER.length) return; await wait(20); }
  const put = () => { const k = S12.o.skip, c = getComputedStyle(document.getElementById('safe')); b.style.top = k[1] + 'px'; b.style.left = innerWidth - k[0] - k[2] + (parseFloat(c.paddingLeft) || 0) - (parseFloat(c.paddingRight) || 0) + 'px'; }; put(); addEventListener('resize', () => requestAnimationFrame(put));
  let on = false; const show = () => { b.textContent = on ? '關聲音' : '開聲音'; b.setAttribute('aria-pressed', on); };
  const set = v => { on = v; S.on = v; if (!v) S.stop('關聲音'); if (v) A.ctx.resume().catch(() => { }); A.muted = !v; A.setVol(); show(); }; A.muted = true; S.on = false; A.setVol(); show(); b.disabled = false; b.onclick = () => { set(!on); b.blur(); };
  // 離開結果後按「再看一次」也是合法操作，聲音若已開就照常
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on && A.ctx.state !== 'running') A.ctx.resume().catch(() => { }); });
  if (qs.has('tools')) { const r = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 100, value: G.store.mem.set.sfx, title: '音效音量', oninput() { G.store.mem.set.sfx = +r.value; A.setVol(); } }); document.getElementById('tools').append('音效', r); document.getElementById('tools').style.top = '76px'; }
  window.S13 = { set, get on() { return on; }, put };
})().catch(e => { ER.push(e.stack); document.getElementById('er').textContent = ER.join('\n'); });
