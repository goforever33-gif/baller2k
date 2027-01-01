'use strict';
// AURA S12 五星揭曉、資訊層級與跳過。疊在已定稿的演出上面，不改任何舊檔。
// 只讀抽卡系統已經抽好的一筆結果 r（{ c, s, fresh, lv, up, coin, n, need }，就是 G.pull 給的格式），不抽、不寫存檔。
// 畫面完全由播放時間決定；每筆結果不管怎麼看完（播完、跳過、減少動態），都只從 finish() 這一個出口通知一次
(() => {
  const { min, max, sin, cos, PI, floor, exp, round } = Math, cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, out = x => 1 - Math.pow(1 - cl(x), 3);
  // 愛心 13.4 秒閉合、鏡頭 13.75 秒停穩，留白後才亮星。前四顆隔 90 毫秒，末顆前多空一拍
  const T = { 底座: 13.80, 星: [14.00, 14.09, 14.18, 14.27, 14.50], 齊亮: 14.72, 稱號: 14.92, 名字: 15.12, 結果: 15.34, 按鈕: 15.60, 停: 15.95 };
  const SANS = '"Noto Sans TC","Microsoft JhengHei",sans-serif', NUM = '"Barlow Semi Condensed","Arial Narrow",sans-serif', SERIF = '"Noto Serif TC","Songti TC","Noto Sans TC",serif';
  // 顯示文字：和 gacha.js 的卡片標籤、pull.js 的升級列同一套算法，數字全部來自結果
  const words = r => { const c = r.c, tag = r.fresh ? '新角色' : r.up ? `升到 ${r.lv} 級` : r.need ? `升級進度 ${r.n}/${r.need}` : `滿級，+${r.coin} 代幣`; let st = []; if (!r.fresh && r.up) { const a = G.up(c, r.lv - 1), b = G.up(c, r.lv); st = [...G.STATS, ['sta', '體力']].filter(([k]) => b[k] > a[k] + .04).map(([k, n]) => `${n} ${G.n100(a[k])}→${G.n100(b[k])}`).slice(0, 4); } return { star: r.s, ttl: c.ttl, name: c.name, lim: c.lim ? '限定角色' : '', fresh: r.fresh, tag, lv: !r.fresh && r.up ? `LV ${r.lv - 1} → ${r.lv}` : '', st }; };
  // 金星：和其他五星角色的名牌同一種切面星星
  const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const star = lit => { const c = cv(160), q = c.getContext('2d'), p = i => { const a = i * PI / 5 - PI / 2, r = i % 2 ? 32 : 74; return [80 + cos(a) * r, 84 + sin(a) * r]; }, path = () => { q.beginPath(); for (let i = 0; i < 10; i++) q.lineTo(...p(i)); q.closePath(); }; q.lineJoin = 'round'; path(); if (!lit) { q.fillStyle = 'rgba(150,180,235,.10)'; q.fill(); q.strokeStyle = 'rgba(190,212,255,.50)'; q.lineWidth = 4; q.stroke(); return c; } q.strokeStyle = '#4a1c02'; q.lineWidth = 9; q.stroke(); for (let i = 0; i < 10; i++) { const a = p(i), b = p((i + 1) % 10), m = (i + .5) * PI / 5 - PI / 2, l = (i % 2 ? .16 : 0) + .5 + .5 * cos(m + PI * .72); q.beginPath(); q.moveTo(80, 84); q.lineTo(...a); q.lineTo(...b); q.closePath(); q.fillStyle = `rgb(${mix(205, 255, l)},${mix(98, 244, l)},${mix(6, 178, l * l)})`; q.fill(); q.strokeStyle = q.fillStyle; q.lineWidth = 1; q.stroke(); } path(); q.strokeStyle = '#fff3c4'; q.lineWidth = 3; q.stroke(); return c; };
  const white = s => { const c = cv(160), q = c.getContext('2d'); q.drawImage(s, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fffbe8'; q.fillRect(0, 0, 160, 160); return c; };
  const halo = () => { const c = cv(256), q = c.getContext('2d'), g = q.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 12; i++) { const u = i / 12; g.addColorStop(u, `rgba(255,${round(mix(236, 176, u))},${round(mix(180, 70, u))},${(Math.pow(1 - u, 2.6) * .95).toFixed(4)})`); } q.fillStyle = g; q.fillRect(0, 0, 256, 256); return c; };
  const SP = {}; const art = () => SP.on || Object.assign(SP, { on: star(1), off: star(0) }, { h: halo() }) && (SP.wh = white(SP.on), SP.on);

  // ---------- 版面 ----------
  // 腳底在畫面多高（量自定稿鏡頭，只看寬高比）。四種排法：腳下直排、腳下左右兩欄（矮的直式、直式平板）、愛心右欄（橫式）、右下角（接近方形的平板）
  const FOOT = [[.45, .721], [.4625, .727], [.5625, .779], [.625, .811], [.711, .853], [.75, .869], [.9, .928], [1, .937]], foot = a => { let i = 1; while (i < FOOT.length - 1 && a > FOOT[i][0]) i++; const [p, q] = [FOOT[i - 1], FOOT[i]]; return mix(p[1], q[1], cl((a - p[0]) / (q[0] - p[0]))) + .006; };
  const layout = (w, h, safe, d) => {
    const pad = max(16, min(w, h) * .04), low = h < 500, two = d.st.length > 1 ? 1 : 0, o = { w, h, two }, R = w - safe.r - pad, B = h - max(14, safe.b + 4), rows = (two ? 162 : 142), hx = low ? .41 : .42, side = R - (w / 2 + h * hx), top0 = foot(w / h) * h + 8;
    let top, k, bw, bh, m = w / h < .85 ? '腳下' : low || side >= 190 ? '右欄' : '右下'; if (m === '腳下' && (B - 48 - 14 - top0) / rows < .74) m = '兩欄'; o.mode = m; o.por = m === '腳下' || m === '兩欄';
    if (m === '腳下') { bh = 48; bw = min(190, w - 2 * pad - 40); k = max(.72, min(w / 375, 1.5, (B - bh - 14 - top0) / rows)); top = top0; o.cx = w / 2; o.L = safe.l + pad; o.W = w - safe.l - safe.r - pad * 2; o.btn = [w / 2 - bw / 2, B - bh, bw, bh]; }
    else if (m === '兩欄') { const l = safe.l + pad, a = R - l; k = max(.72, min(a / 420, (B - top0) / 120, 1.4)); bh = 48; bw = min(200, max(150, 180 * k)); const gap = min(a - 212 * k - bw, 40 * k), all = 212 * k + gap + bw, x0 = l + (a - all) / 2; top = top0; o.cx = x0 + 106 * k; o.cr = x0 + 212 * k + gap + bw / 2; o.L = l; o.W = bw + 8; o.btn = [o.cr - bw / 2, B - bh, bw, bh]; }
    else { const c = m === '右下', L = c ? min(w / 2 + h * .30, R - 190) : w / 2 + h * hx; k = max(.72, min((R - L) / 210, h / 390 * 1.05, c ? 1.15 : 1.9)); bh = 48; bw = min(R - L, max(150, 180 * min(k, 1.15))); const tot = rows * k + 14 * min(k, 1.2) + bh; top = c ? B - tot - h * .02 : min((h - tot) / 2 + h * .10, B - tot); o.cx = (L + R) / 2; o.L = L; o.W = R - L; o.btn = [o.cx - bw / 2, top + tot - bh, bw, bh]; }
    o.k = k; o.top = top; let y = top; o.S = 34 * k; o.gap = 42 * k; o.ys = y + o.S / 2; y += 41 * k; o.ft = 45 * k; o.yt = y + 25 * k; y += 54 * k; o.fn = 21 * k; o.yn = y + 11 * k; y += 27 * k; o.fr = max(14, 16 * k); o.fs = max(12, 14 * k);
    if (m === '兩欄') { o.yr = o.btn[1] - (two ? 42 : 24) * max(1, k * .9); o.yst = o.btn[1] - 20 * max(1, k * .9); } else { o.yr = y + 10 * k; o.yst = y + 30 * k; } if (o.cr === undefined) o.cr = o.cx;
    o.skip = [w - safe.r - max(14, pad * .8) - 84, safe.t + max(14, pad * .8), 84, 48]; return o;
  };
  const spaced = (x, s, X, y, sp) => { let a = X; for (const c of s) { x.fillText(c, a, y); a += x.measureText(c).width + sp; } }, wide = (x, s, sp) => [...s].reduce((a, c) => a + x.measureText(c).width + sp, -sp);
  // 把一格畫到 2D 畫布。t＝播放時間；done＝直接給結果（跳過、減少動態）
  const paint = (x, o, d, t, done, serif = SERIF) => {
    const on = a => done ? 1 : t >= a ? 1 : 0, k = o.k; art(); x.save(); x.textBaseline = 'middle';
    { const a = done ? 1 : ss(T.底座, T.稱號, t); if (a > 0 && o.mode === '右下') { const Y = (o.top + o.btn[1] + o.btn[3]) / 2, r = (o.btn[1] + o.btn[3] - o.top) * .95, g = x.createRadialGradient(o.cx, Y, 0, o.cx, Y, r); g.addColorStop(0, `rgba(6,9,26,${.62 * a})`); g.addColorStop(.5, `rgba(6,9,26,${.5 * a})`); g.addColorStop(1, 'rgba(6,9,26,0)'); x.fillStyle = g; x.fillRect(o.cx - r, Y - r, r * 2, r * 2); } else if (a > 0) { const g = o.por ? x.createLinearGradient(0, o.top - 50 * k, 0, o.h) : x.createLinearGradient(o.L - 70 * k, 0, o.cx, 0); g.addColorStop(0, 'rgba(6,9,26,0)'); g.addColorStop(o.por ? .42 : 1, `rgba(6,9,26,${.58 * a})`); if (o.por) g.addColorStop(1, `rgba(6,9,26,${.74 * a})`); x.fillStyle = g; if (o.por) x.fillRect(0, o.top - 50 * k, o.w, o.h); else x.fillRect(o.L - 70 * k, 0, o.w, o.h); } }
    const X = i => o.cx + (i - (d.star - 1) / 2) * o.gap, img = (c, X, Y, s, a) => { if (a <= .003) return; x.globalAlpha = min(1, a); x.drawImage(c, X - s / 2, Y - s / 2 * 1.05, s, s); x.globalAlpha = 1; };
    const all = done ? 0 : t < T.齊亮 ? 0 : t < T.齊亮 + .06 ? ss(T.齊亮, T.齊亮 + .06, t) : 1 - ss(T.齊亮 + .06, T.齊亮 + .26, t), rest = done ? 1 : ss(T.齊亮, T.齊亮 + .2, t);
    const glow = X => { if (all > 0) { x.globalCompositeOperation = 'lighter'; img(SP.on, X, o.ys, o.S * (1 + .1 * all), .7 * all); x.globalCompositeOperation = 'source-over'; } };
    if (rest + all > 0) { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < d.star; i++) img(SP.h, X(i), o.ys, o.S * mix(2.3, 3.4, all), .34 * rest + .6 * all); x.globalCompositeOperation = 'source-over'; }
    const sk = done ? 0 : ss(T.底座, T.底座 + .16, t); for (let i = 0; i < d.star; i++) { const at = T.星[i], u = t - at, last = i === d.star - 1; if (!done && u < .12) img(SP.off, X(i), o.ys, o.S, sk * (1 - cl(u / .12))); if (!done && u < 0) continue; if (done || u > .6) { img(SP.on, X(i), o.ys, o.S * (1 + .1 * all), 1); glow(X(i)); continue; }
      const P = last ? .26 : .13, z = u < .09 ? mix(.55, 1 + P, out(u / .09)) : mix(1 + P, 1, ss(.09, last ? .22 : .28, u)) * (1 + .1 * all); img(SP.on, X(i), o.ys, o.S * z, cl(u / .05)); img(SP.wh, X(i), o.ys, o.S * z, (1 - ss(.04, .20, u)) * .95); glow(X(i));
      x.globalCompositeOperation = 'lighter'; const H = last ? 6 : 2.5, e = last ? cl(u / .05) * exp(-u * 4.8) : cl(u / .04) * exp(-u * 12); img(SP.h, X(i), o.ys, o.S * H * mix(.7, 1, out(u / .25)), e * (last ? .95 : .6) * (1 - ss(.45, .6, u))); x.globalCompositeOperation = 'source-over'; }
    // 末星落定後，一道光沿星星的基線往兩側散開，帶出稱號
    { const u = (t - T.齊亮) / .45; if (!done && u > 0 && u < 1) { const W = o.gap * 2.9 * out(u), y = o.ys + o.S * .72, g = x.createLinearGradient(o.cx - W, 0, o.cx + W, 0); g.addColorStop(0, 'rgba(255,220,140,0)'); g.addColorStop(.5, `rgba(255,240,205,${.85 * (1 - u)})`); g.addColorStop(1, 'rgba(255,220,140,0)'); x.fillStyle = g; x.fillRect(o.cx - W, y, W * 2, max(1, 1.3 * k)); } }
    // 稱號
    if (on(T.稱號)) { x.font = `900 ${o.ft}px ${serif}`; const sp = o.ft * .10, W = wide(x, d.ttl, sp); let a = o.cx - W / 2; [...d.ttl].forEach((c, i) => { const u = done ? 1 : out((t - T.稱號 - i * .045) / .13), g = x.createLinearGradient(0, o.yt - o.ft * .5, 0, o.yt + o.ft * .5); g.addColorStop(.05, '#ffffff'); g.addColorStop(.55, '#d3fbf1'); g.addColorStop(1, '#8fc4ff'); x.globalAlpha = u; x.shadowColor = 'rgba(70,205,215,.55)'; x.shadowBlur = o.ft * .30 * (x.R || 1); x.fillStyle = g; x.fillText(c, a, o.yt + (1 - u) * 7 * k); a += x.measureText(c).width + sp; }); x.globalAlpha = 1; x.shadowBlur = 0; }
    // AURA 和標籤排一列
    if (on(T.名字)) { const u = done ? 1 : out((t - T.名字) / .28); x.globalAlpha = u; x.font = `italic 900 ${o.fn}px ${NUM}`; const sp = o.fn * .22, W = wide(x, d.name, sp), C = []; if (d.lim) C.push([d.lim, 'rgba(95,240,208,.16)', '#b8fff0']); const f = max(12, 12.5 * k), px = 7 * k, H = f * 1.6; x.font = `700 ${f}px ${SANS}`; const cw = C.map(c => x.measureText(c[0]).width + px * 2), G0 = 11 * k, g1 = 6 * k, all = W + (C.length ? G0 : 0) + cw.reduce((a, b) => a + b + g1, 0) - (C.length ? g1 : 0); let a = o.cx - all / 2; x.font = `italic 900 ${o.fn}px ${NUM}`; x.fillStyle = '#e9f6ff'; spaced(x, d.name, a, o.yn, sp); a += W + G0; x.font = `700 ${f}px ${SANS}`; C.forEach((c, i) => { x.fillStyle = c[1]; x.fillRect(a, o.yn - H / 2, cw[i], H); x.fillStyle = c[2]; x.fillText(c[0], a + px, o.yn + f * .04); a += cw[i] + g1; }); x.globalAlpha = 1; }
    // 真實結果：新數值用金色；一行放不下就縮字，不會跳行
    if (on(T.結果)) { const u = done ? 1 : out((t - T.結果) / .2), G1 = '#ffd66b', num = q => { const i = q.indexOf('→'); return i < 0 ? [[q, '#ffffff']] : [[q.slice(0, i + 1), '#ffffff'], [q.slice(i + 1), G1]]; }, line = (sg, y, f) => { const F = z => { x.font = `700 ${z}px ${SANS}`; return sg.reduce((a, q) => a + x.measureText(q[0]).width, 0); }; let W = F(f); if (W > o.W) W = F(f = max(11, f * o.W / W)); let a = o.cr - W / 2; for (const [q, c] of sg) { x.fillStyle = c; x.fillText(q, a, y); a += x.measureText(q).width; } }; x.globalAlpha = u; const head = d.lv ? num(d.lv.replace(' → ', '→')) : [[d.tag, d.fresh ? G1 : '#ffffff']], st = d.st.flatMap((q, i) => [...(i ? [['　', G1]] : []), ...num(q)]); if (o.two) { line(head, o.yr, o.fr); line(st, o.yst, o.fs); } else line(st.length ? [...head, ['　', G1], ...st] : head, o.yr, o.fr); x.globalAlpha = 1; }
    x.restore();
  };

  // ---------- 一場揭曉 ----------
  // hook：shown(結果, 方式) 每筆只叫一次；claim(結果) 玩家按「繼續」時叫一次，正式整合時接原本的 reveal()
  const told = new Set(), took = new Set();
  const Show = (id, r, hook = {}) => { const d = words(r), s = { id, r, d, t: 0, state: '演出', by: '', done: false, log: [] };
    const finish = by => { if (s.state !== '演出') return false; s.state = '結果'; s.by = by; if (!told.has(id)) { told.add(id); hook.shown && hook.shown({ id, r, by }); } return true; };
    s.tick = dt => { s.t += dt; if (s.state === '演出' && s.t >= T.按鈕) finish('播完'); return s.t; };
    s.skip = (by = '跳過') => { if (s.state !== '演出') return false; s.done = true; s.t = T.停; return finish(by); };
    s.claim = () => { if (s.state !== '結果') return false; s.state = '返回'; if (!took.has(id)) { took.add(id); hook.claim && hook.claim({ id, r }); } return true; }; return s; };
  G.AuraReveal = { T, words, layout, paint, Show, FONT: { SANS, NUM, SERIF }, forget: () => { told.clear(); took.clear(); } };
})();
