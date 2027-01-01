'use strict';
// S17：AURA 的 2 號在遊戲裡也用極光漸層。只認「2 號」（全名單只有 AURA 用），其他號碼完全走原本的畫法。放在 gfx.js 之後；畫法和 aurav52-num.js 的 glow 一樣
(() => {
  const NO = String(G.char('aura').no), D2 = new Path2D('M2 46C2 15 20 0 50 0C82 0 98 18 98 46C98 72 84 88 60 110L2 170H100'), S = 256, W = 37, ky = 148 / (170 + W), kx = ky * .92; if (NO !== '2' || G.ROSTER.some(c => c.id !== 'aura' && c.no === 2)) return;
  const pen = (x, w, st) => { x.save(); x.translate(S / 2, 140); x.translate(-50 * kx, -85 * ky); x.scale(kx, ky); x.lineJoin = x.lineCap = 'round'; x.lineWidth = w; x.strokeStyle = st; x.stroke(D2); x.restore(); };
  const c0 = G.cv; G.cv = (w, h, ...r) => { const c = c0(w, h, ...r); if (w !== 128 || h !== 128) return c; const x = c.getContext('2d'), st = x.strokeText, ft = x.fillText; let mine = false;
    x.strokeText = function (n, ...a) { if (String(n) !== NO || !x.font.includes('104px')) return st.call(x, n, ...a); mine = true; const line = x.strokeStyle; c.width = c.height = S; pen(x, W + 22, line); };
    x.fillText = function (n, ...a) { if (!mine) return ft.call(x, n, ...a); mine = false; const g = x.createLinearGradient(108, 66, 140, 214); g.addColorStop(0, '#b4fff0'); g.addColorStop(.48, '#8fd8ff'); g.addColorStop(.92, '#d9b0ff'); pen(x, W, g); }; return c; };
})();
