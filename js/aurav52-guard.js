'use strict';
// S16 版（多一條：極光球或背號檔壞了→照演，用原本的球和字）。S15：任何演出檔案讀不到、壞掉或卡太久，都要能走到已確定的結果頁，不會停在黑畫面。正常時什麼都不做，只是看著
// 要放在最前面（three.js 之前）。分三種：聲音壞了→照演、收掉聲音鈕；演出壞了→直接出結果；連結果頁都做不出來→簡單的文字頁
(() => {
  const $ = i => document.getElementById(i), SND = /aurav49-|\/audio\.js/, OPT = /aurav5[02]-|\/aurora\.js/, OURS = /\/js\/[\w-]+\.js|three(\.min)?\.js/, O = window.GUARD51 = { 錯誤: [], 處理: '' };
  let real = null, dead = false, t0 = 0, last = 0;
  const base = { S08: { apply() { } }, S09: { R: { 副帶: { solve() { } } } }, S10: {}, S11: {}, draw() { }, R: { setPixelRatio() { }, setSize() { }, getContext: () => null, domElement: $('cv') } }, no = {}; for (const k in base) Object.defineProperty(no, k, { get: () => base[k], set() { } }); // 鎖住：別層特效寫不進來
  const ready = () => window.S12 && document.body.classList.contains('rdy');
  // 最後一層：不靠任何遊戲程式，只用頁面上原本就有的字和按鈕
  const plain = () => { if (ready()) return; O.處理 = '文字頁'; const L = $('load'), e = $('end'); if (L) L.hidden = true, L.style.display = 'none'; $('sk').hidden = $('snd').hidden = $('go').hidden = true; e.querySelector('b').textContent = '動畫載入失敗'; $('eT').textContent = '抽卡結果不受影響。'; const b = $('re'); b.textContent = '重新載入'; b.style.visibility = 'visible'; b.onclick = () => location.reload(); e.hidden = false; };
  const quiet = () => { const b = $('snd'); if (b) b.style.display = 'none'; O.處理 = O.處理 || '沒有聲音，照演'; };
  const fatal = why => { if (dead) return; dead = true; O.處理 = '直接出結果'; O.原因 = why; $('cv').style.visibility = 'hidden'; if (real) { try { real.stop = 1; } catch (e) { } } const a = performance.now(), go = () => { if (ready()) return S12.skip(); if (performance.now() - a > 6000) return plain(); setTimeout(go, 50); }; go(); };
  const judge = (src, msg) => { O.錯誤.push(msg); if (OPT.test(src)) return; if (SND.test(src)) return quiet(); if (OURS.test(src)) fatal(msg); };
  // 原本的做法是把紅字印在玩家畫面上、整頁停住；改成記下來再決定怎麼走
  window.ER.push = m => { const s = String(m), f = (s.match(/[\w.-]+\/js\/[\w-]+\.js/) || s.match(/\/[\w-]+\.js/) || [''])[0]; judge(f && !f.includes('/js/') ? '/js' + f : f, s.slice(0, 200)); return 0; }; window.ER.join = () => '';
  addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'SCRIPT') judge(t.src, '讀不到 ' + t.src.split('/').pop()); else if (e.filename) judge(e.filename, e.message); }, true);
  addEventListener('unhandledrejection', e => { const s = String(e.reason && e.reason.stack || ''); const f = (s.match(/\/js\/[\w-]+\.js/) || [''])[0]; if (f) judge(f, s.slice(0, 200)); });
  // 每一層特效都會把畫圖函式再包一次；每次都加保險，畫到一半出錯就轉去結果頁
  const safe = f => (...a) => { if (dead) return; try { return f(...a); } catch (e) { O.錯誤.push(String(e.stack).slice(0, 200)); fatal('畫面出錯：' + e.message); } };
  Object.defineProperty(window, 'V4P', { configurable: true, get: () => dead ? no : real, set(v) { real = v; if (!v || v === no) return; const d = Object.getOwnPropertyDescriptor(v, 'draw'); if (!d || !d.writable) return; let cur = safe(v.draw); Object.defineProperty(v, 'draw', { configurable: true, enumerable: true, get: () => cur, set(f) { cur = safe(f); } }); } });
  $('re').addEventListener('click', () => setTimeout(() => { if (dead && ready()) S12.skip(); }, 0)); // 畫面已經壞了，再看一次也直接出結果
  // 只算看得到畫面的時間；30 秒還沒準備好就不再等
  const id = setInterval(() => { if (ready() || dead) return clearInterval(id); const n = performance.now(); if (!document.hidden && last) t0 += Math.min(1000, n - last); last = n; if (t0 > 30000) fatal('載入太久'); }, 500);
})();
