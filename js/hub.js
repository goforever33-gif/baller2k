'use strict';
// 首頁分類：「球隊、玩法、更多」三個大按鍵，點進去才看到細項。按鍵本身的功能在 main.js，這裡只管開關和徽章。
// 要加新按鍵：放進 index.html 對應的 .hgrp，就會自動算進徽章
(() => {
  const D = document, $ = i => D.getElementById(i), home = $('home'), box = home.querySelector('.box'), tiles = [...D.querySelectorAll('#hub [data-hub]')], grp = k => $('hg-' + k); let now = '';
  const open = (k, focus) => { const was = now; now = k; box.classList.toggle('in', !!k); for (const t of tiles) { grp(t.dataset.hub).hidden = t.dataset.hub !== k; t.setAttribute('aria-expanded', t.dataset.hub === k); } if (focus) { const f = k ? grp(k).querySelector('.hgrid button') : tiles.find(t => t.dataset.hub === was); if (f) f.focus({ preventScroll: true }); } };
  // 細項有徽章（新、選擇卡、邀請）時，外面的大按鍵也要看得到
  const sync = () => { for (const t of tiles) { const s = [...grp(t.dataset.hub).querySelectorAll('.hgrid small')].find(s => !s.hidden && s.textContent), b = t.querySelector('small'), v = s ? s.textContent : ''; if (b.textContent !== v) b.textContent = v; if (b.hidden !== !v) b.hidden = !v; } };
  const ui = () => G.audio && G.audio.play && G.audio.play('ui');
  for (const t of tiles) { t.addEventListener('click', e => { ui(); open(t.dataset.hub, e.detail === 0); }); new MutationObserver(sync).observe(grp(t.dataset.hub), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] }); }
  for (const b of D.querySelectorAll('.hgrp .hbk')) b.addEventListener('click', e => { ui(); open('', e.detail === 0); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && now && !home.hidden) { e.preventDefault(); e.stopPropagation(); ui(); open('', true); } }, true);
  new MutationObserver(() => { if (home.hidden && now) open(''); }).observe(home, { attributes: true, attributeFilter: ['hidden'] }); // 離開首頁就收起來，回來時「開始比賽」一定在眼前
  sync(); G.Hub = { open, get now() { return now; } };
})();
