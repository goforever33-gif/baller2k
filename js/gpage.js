'use strict';
// 抽卡頁的海報：每個限定角色一整頁，換人時整頁上下滑。人物是事先畫好的去背圖 art/poster/<id>.webp（tools/rt-poster.js 產生），背景主體用大招徽章 art/ult/<技能>.webp
// 新角色沒有海報圖時，用 heroImg 現場畫一張頂著。只有飄的東西在動，人物不亂動
G.GPage = ({ $, calm, hero }) => {
  const T = { // 底色由暗到亮、粒子種類、人物的大小和位置（高度是框的幾倍；x、y 是框的百分比）
    aura: { c: ['#0a0f3a', '#0f5f74', '#5a37b8'], fx: 'aurora', h: 1.5, x: 67, y: -15 }, ruika: { c: ['#101a52', '#3f7fd6', '#c4ecff'], fx: 'ice', h: 1.34, x: 64, y: -14 },
    noel: { c: ['#3d0613', '#b81c2c', '#ff9d4d'], fx: 'snow', h: 1.42, x: 68, y: -18 }, draco: { c: ['#020f2c', '#0b55ad', '#35d3e6'], fx: 'bubble', h: 1.36, x: 68, y: -20 } };
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, img = (c, u) => { const i = new Image(); i.className = c; i.alt = ''; i.decoding = 'async'; if (u) i.src = u; return i; }, box = $('gpage');
  let cur = null, id = '', raf = 0, last = 0;
  const P = (q, i) => { const t = T[q.id] || { c: ['#120a34', q.sk.c, '#ffffff'], fx: 'snow', h: 1.3, x: 67, y: -14 }, n = el('div', 'gpg'), bg = el('div', 'gbg'), em = img('gem', `art/ult/${q.sk.id}.webp`), big = el('b', 'gnm', q.name.replace(/^聖誕 /, '')), h = img('ghero', `art/poster/${q.id}.webp`), cv = el('canvas', 'gfx');
    em.onerror = () => em.remove(); h.onerror = () => { h.onerror = null; try { h.src = hero(q.id).toDataURL(); } catch (e) { h.remove(); } }; ['--a', '--b', '--c'].forEach((k, j) => n.style.setProperty(k, t.c[j])); n.style.setProperty('--hh', t.h * 100 + '%'); n.style.setProperty('--hx', t.x + '%'); n.style.setProperty('--hy', t.y + '%'); bg.append(el('i', 'gs1'), el('i', 'gs2'), em, big); const hw = el('div', 'ghw'); hw.append(h); n.append(bg, hw, cv, i); n.cv = cv; n.fx = t.fx; n.p = []; return n; };
  // ---------- 飄的東西 ----------
  const R = Math.random, draw = now => {
    raf = requestAnimationFrame(draw); if (!cur || now - last < 30) return; const dt = Math.min(.06, (now - last) / 1000), n = cur, c = n.cv, w = c.clientWidth, h = c.clientHeight; last = now; if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d'), L = n.p, N = Math.min(46, w * h / 9000) | 0; x.clearRect(0, 0, w, h);
    while (L.length < N) L.push({ x: R() * w, y: R() * h, r: .4 + R() * R() * 1.5, s: R() * 7, v: .5 + R() });
    for (const p of L) { const up = n.fx === 'bubble' || n.fx === 'aurora'; p.y += (up ? -1 : 1) * p.v * p.r * (n.fx === 'ice' ? 15 : 24) * dt; p.x += Math.sin(now / 1400 + p.s) * 9 * dt; if (p.y < -12 || p.y > h + 12) { p.y = up ? h + 10 : -10; p.x = R() * w; } const a = .35 + .45 * Math.abs(Math.sin(now / 1100 + p.s));
      if (n.fx === 'bubble') { x.strokeStyle = `rgba(190,245,255,${a})`; x.lineWidth = 1.3; x.beginPath(); x.arc(p.x, p.y, p.r * 4, 0, 7); x.stroke(); }
      else if (n.fx === 'ice') { const k = p.r * 6; x.fillStyle = `rgba(226,246,255,${a * .8})`; x.save(); x.translate(p.x, p.y); x.rotate(p.s + now / 5000 * p.v); x.beginPath(); x.moveTo(0, -k); x.lineTo(k * .42, 0); x.lineTo(0, k); x.lineTo(-k * .42, 0); x.fill(); x.restore(); }
      else { x.fillStyle = n.fx === 'aurora' ? `rgba(${p.s > 3.5 ? '120,255,220' : '190,150,255'},${a})` : `rgba(255,255,255,${a + .1})`; x.beginPath(); x.arc(p.x, p.y, p.r * (n.fx === 'snow' ? 2.6 : 1.9), 0, 7); x.fill(); } }
  };
  return {
    // dir 是 1 往下一位、-1 往上一位、0 不滑（剛進來、只更新資料）
    show(q, info, dir) {
      if (cur && id === q.id) { cur.lastChild.replaceWith(info); return; } const old = cur, n = cur = P(q, info); id = q.id; const s = $('gacha').style; n.style.zIndex = 2; ['--a', '--b', '--c'].forEach(k => s.setProperty(k, n.style.getPropertyValue(k))); box.append(n);
      if (!old) { } else if (!dir || calm() || !n.animate) old.remove(); else { const o = { duration: 460, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'both' }; for (const k of box.querySelectorAll('.gpg')) if (k !== old && k !== n) k.remove(); old.inert = true; old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${-dir * 112}%)`, opacity: 0 }], o).finished.then(() => old.remove(), () => old.remove()); n.animate([{ transform: `translateY(${dir * 112}%)`, opacity: .2 }, { transform: 'none', opacity: 1 }], o); n.querySelector('.ghero').animate([{ transform: 'translate(-44%,0) scale(1.05)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1 }], { duration: 620, delay: 130, easing: o.easing, fill: 'backwards' }); }
      if (!raf && !calm()) { last = performance.now(); raf = requestAnimationFrame(draw); }
    },
    stop() { cancelAnimationFrame(raf); raf = 0; }, clear() { this.stop(); box.textContent = ''; cur = null; id = ''; }
  };
};
