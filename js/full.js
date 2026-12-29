'use strict';
// 全螢幕：首頁右上角、比賽畫面（暫停鍵旁邊）、暫停選單和首頁選單都有按鈕，全部走這裡。
// iPhone 的瀏覽器不讓網頁自己開全螢幕，按了就改成教玩家「加入主畫面」。
{
  const D = document, root = D.documentElement;
  const now = () => D.fullscreenElement || D.webkitFullscreenElement || null;
  const can = () => !!((D.fullscreenEnabled || D.webkitFullscreenEnabled) && (root.requestFullscreen || root.webkitRequestFullscreen));
  G.Full = X => {
    const { $, mem, ui, playing, pause, touch } = X, btns = [...D.querySelectorAll('[data-full]')], dlg = $('fDlg'); let from = null; const playPaused = () => !$('pause').hidden;
    const app = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
    const paint = () => { const on = !!now(), s = on ? '離開全螢幕' : '全螢幕'; for (const b of btns) { b.hidden = app && !can(); b.classList.toggle('on', on); if (b.classList.contains('fs')) { b.setAttribute('aria-label', s); b.title = s; } else (b.querySelector('b') || b).textContent = s; } };
    const close = () => { dlg.hidden = true; if (playPaused()) $('paGo').focus({ preventScroll: true }); else if (from && from.offsetParent) from.focus({ preventScroll: true }); from = null; };
    const help = b => {
      if (playing()) pause(); from = b; const ph = touch(), ios = /iPhone|iPod/.test(navigator.userAgent), li = ios
        ? ['用 Safari 打開這個遊戲的連結，先登入你的帳號，進度才會在', '點「分享」，往下找「加入主畫面」', '以後從主畫面的圖示進來玩，就沒有網址列了']
        : ph ? ['用手機的瀏覽器打開這個遊戲的連結', '點瀏覽器的選單，選「加到主畫面」', '以後從主畫面的圖示進來玩'] : ['用瀏覽器單獨打開這個遊戲，不要放在聊天旁邊', 'Windows 按 F11，Mac 按 control＋command＋F', '再按一次就會離開'];
      $('fTx').textContent = ios ? 'iPhone 不讓網頁自己開全螢幕，可以改用這個方法：' : '這裡不能直接開全螢幕，可以改用這個方法：'; const ol = $('fLi'); ol.textContent = ''; for (const t of li) ol.append(Object.assign(D.createElement('li'), { textContent: t })); dlg.hidden = false; $('fOk').focus({ preventScroll: true });
    };
    const flip = async b => {
      ui(); if (!now() && !can()) return help(b);
      try {
        if (now()) await (D.exitFullscreen || D.webkitExitFullscreen).call(D);
        else { await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen()); if (touch() && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); }
      } catch (e) { help(b); }
    };
    for (const b of btns) b.addEventListener('click', () => { b.blur(); flip(b); }); // 先放掉焦點，不然比賽中按空白鍵會又按到它
    $('fOk').addEventListener('click', () => { ui(); close(); }); dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
    addEventListener('keydown', e => { if (dlg.hidden) return; if (e.code === 'Escape') { e.preventDefault(); close(); } if (e.code !== 'Tab') e.stopImmediatePropagation(); else { e.preventDefault(); $('fOk').focus(); } }, true);
    for (const t of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(t, paint); paint();
  };
}
