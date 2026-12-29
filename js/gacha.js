'use strict';
// 抽卡畫面：限定角色介紹、單抽和十連抽、翻卡動畫、兌換碼、代幣換券。機率和存檔在 util.js，星級和升級在 roster.js
G.stars = c => '★'.repeat(c.star);
G.GachaUI = x => {
  const { $, mem, A, ui, toast, face, show, txt } = x, K = G.GACHA, S = G.store, LIM = G.ROSTER.filter(G.live) /* 季節限定的過了日期就不在這裡 */, el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, pic = src => { const i = new Image(); i.alt = ''; i.src = src; return i; };
  let cards = [], tryId = '', last = 1, pool = LIM[0].id, chosen = '';
  const pct = v => +(v * 100).toFixed(2) + '%';
  const info = () => {
    const box = $('qInfo'); box.textContent = ''; const N = s => G.ROSTER.filter(c => c.star === s && !c.lim), hid = c => x.secret(c), me = G.char(pool);
    for (const [t, p, L] of [['限定五星', K.p5 * K.lim, [me]], ['五星', K.p5 * (1 - K.lim), N(5)], ['四星', K.p4, N(4)], ['三星', 1 - K.p5 - K.p4, N(3)]]) { const d = el('div'), k = L.filter(hid).length, nm = L.filter(c => !hid(c)).map(c => c.name); if (k) nm.push(`神秘角色 ${k} 隻`); d.append(el('b', '', `${t} ${pct(p)}`), el('span', '', `${L.length > 1 ? `每隻 ${pct(p / L.length)}：` : ''}${nm.join('、')}`)); box.append(d); }
    box.append(el('p', '', `現在看的是 ${me.name} 池，不會抽到別池的限定角色。十連抽至少一隻四星。`), el('p', '', `小保底：${K.pity} 抽內一定有五星，一半機會是 ${me.name}。大保底：${K.big} 抽內一定抽到 ${me.name}。抽到就重新算，每一池共用次數，換池不會歸零。`), el('p', '', `每抽滿 ${K.card} 抽，可以到商店換一張限定角色選擇卡，自己選一隻，以後新出的也能選。`), el('p', '', `抽到重複的可以升級，最多 ${G.MAXLV} 級。四星和五星 1 張升一級；三星升到 1 到 ${G.MAXLV} 級，分別要 ${G.UPC[3].join('、')} 張重複。三星一級加 ${G.UPN[3]} 點能力，四星和五星加 ${G.UPN[5]} 點，另外「技術」裡最強的一項每級再加 1 點。升到滿級時有補強：三星能力總和至少 ${G.FLOOR[3]}，集氣快 ${Math.round(G.FAST * 100 - 100)}%；四星能力總和至少 ${G.FLOOR[4]}。滿級後再抽到，三星、四星、五星各送 ${K.refund[3]}、${K.refund[4]}、${K.refund[5]} 代幣。`), el('p', '', '兩人對戰用原始能力，不算升級。'));
  };
  const view = () => {
    if (!view.w) { view.w = 1; if (!G.Film.can(x.stage())) setTimeout(G.Jaws.warm, 500); act.warm(); } /* 打開抽卡頁就先在空檔把動畫準備好 */ const t = S.tickets(), c = S.coins(), L = $('qLim'); txt($('qTk'), G.TEST ? '無限' : t); L.textContent = ''; L.classList.toggle('tri', LIM.length > 2); for (const b of $('qSoon').children) b.firstChild.style.backgroundImage = `url(art/${b.dataset.a}-p.webp)`; /* 打開抽卡頁才下載預告的圖 */
    for (const q of LIM) { const d = el('button', 'ql'), p = el('p'), n = el('b', '', q.name), g = G.up(q, S.lv(q)), sk = pic(G.skillImg(q.sk.id, 1)); sk.className = 'si'; const f = el('i'); f.append(pic(face(q.id)), sk); n.append(el('span', 'ps', q.ps)); p.append(n, el('em', 'st s5', G.stars(q)), el('span', '', `${q.pos}。${q.tn}`), el('span', 'k', `${q.sk.n}：${q.sk.d}`), el('small', '', S.have(q) ? `已經有了，等級 ${g.lv || 0}/${G.MAXLV}` : q.season ? '聖誕限定到 1/6' : '還沒抽到'), el('u', '', q.id === pool ? '正在抽這池' : '換抽這池')); d.type = 'button'; d.setAttribute('role', 'radio'); d.setAttribute('aria-checked', q.id === pool); d.setAttribute('aria-label', `${q.name} 池`); d.onclick = () => { if (pool === q.id) return; ui(); pool = q.id; view(); }; d.append(f, p); const w = el('div', 'qw'), i = el('button', 'dt', '數據招式'); i.type = 'button'; i.setAttribute('aria-label', `看 ${q.name} 的數據和招式`); i.onclick = () => { ui(); dex(q.id); }; w.append(d, i); L.append(w); }
    const cd = S.cards(); txt($('qPity'), `再 ${Math.min(K.pity - mem.pt, K.big - mem.pl)} 抽內必出五星，再 ${K.big - mem.pl} 抽內必中 ${G.char(pool).name}。${cd ? `選擇卡可以換 ${cd} 張，到商店領` : `選擇卡 ${mem.gp % K.card}/${K.card} 抽`}`);
    for (const [id, n] of [['q1', 1], ['q10', 10]]) { $(id).disabled = t < n; txt($(id).lastChild, t < n ? `還差 ${n - t} 張` : `${n} 張抽獎券`); }
    const left = G.SHOWN.filter(k => !mem.codes.includes(k)); show($('qGift'), !!left.length); if (left.length) txt($('qGift'), `開張禮：兌換碼 ${left[0]}，送 ${G.CODES[left[0]]} 張抽獎券`);
    txt($('qCn'), c); for (const [id, n] of [['qBuy', 1], ['qBuy10', 10]]) { $(id).disabled = c < K.price * n; txt($(id), `${K.price * n} 代幣換 ${n} 張`); } if (!$('qInfo').hidden) info(); badge();
  };
  const badge = () => { const t = S.tickets(), n = G.SHOWN.some(k => !mem.codes.includes(k)); show($('bTk'), t > 0 || n); txt($('bTk'), G.TEST ? '無限抽' : t > 0 ? `${t} 張` : '有好禮'); };

  // ---------- 限定角色的數據和招式 ----------
  let seen = ''; const dex = id => {
    seen = id; const c = G.char(id), m = G.up(c, G.MAXLV), T = $('dTabs'), B = $('dBody'); T.textContent = B.textContent = '';
    for (const q of LIM) { const b = el('button', '', q.name); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', q.id === id); b.onclick = () => { ui(); dex(q.id); }; T.append(b); }
    const l = el('div'), h = el('div', 'dh'), hp = el('p'), nm = el('b', '', c.name); nm.append(el('span', 'ps', c.ps)); hp.append(nm, el('em', 'st s5', G.stars(c)), el('span', '', `${G.PS[c.ps]}，${Math.round(c.h * 100)} 公分`)); h.append(pic(face(id)), hp);
    const k = el('div', 'skb'), kp = el('p'); kp.append(el('b', '', c.sk.n), el('span', '', `${{ o: '進攻', d: '防守', ball: '拿球', any: '隨時' }[c.sk.side]}時能放${c.sk.T ? `，持續 ${c.sk.T} 秒` : ''}`)); k.append(pic(G.skillImg(c.sk.id)), kp); const u = el('ul'); for (const t of c.sk.fx || [c.sk.d]) u.append(el('li', '', t)); l.append(h, k, u);
    const g = el('div'), d = el('dl', 'ds'); for (const [s, n] of [...G.STATS, ['sta', '體力'], ['', '技術'], ...G.SKILLS]) { if (!s) { const h = el('div', 'sh'); h.append(el('dt', '', n)); d.append(h); continue; } const w = el('div', G.SKILLS.some(x => x[0] === s) ? 'w' : ''), bar = el('dd'), a = el('i'), z = el('i', 'mx'); a.style.width = c[s] * 10 + '%'; z.style.width = m[s] * 10 + '%'; bar.append(z, a); const v = el('em', '', G.n100(c[s])); if (m[s] > c[s]) v.append(el('u', '', `→${G.n100(m[s])}`)); w.append(el('dt', '', n), bar, v); d.append(w); }
    g.append(el('p', 'note', `左邊是剛抽到的能力，箭頭是滿級（${G.MAXLV} 級）${m.fast ? `，滿級集氣快 ${Math.round(m.fast * 100 - 100)}%` : ''}`), d, el('p', 'good', `${c.tn}${c.tx ? `（${c.tx}）` : ''}`), el('p', 'bad', c.weak)); B.append(l, g); txt($('dTry'), `去訓練場試用 ${c.name}`); show($('dex'), true);
  };
  $('dNo').onclick = () => { ui(); show($('dex'), false); }; $('dTry').onclick = () => { show($('dex'), false); x.tryOut(seen); };

  // ---------- 下期預告 ----------
  let sn = null, snT = 0, snN = 0, snU = ''; const snPlay = () => { const q = sn, k = ++snN; clearTimeout(snT); const p = $('nImg'); p.src = `art/${q.id}-p.webp`; if (mem.set.calm || matchMedia('(prefers-reduced-motion:reduce)').matches) return $('soon').classList.add('end'); $('soon').classList.remove('end'); const f = () => { if (sn === q && k === snN) $('soon').classList.add('end'); };
    const ok = () => sn === q && k === snN, run = (u, bad) => { p.onload = () => { p.onload = p.onerror = null; if (!ok()) return; A.play('whoosh', .8); snT = setTimeout(() => { if (ok()) { A.play('ach', .9); f(); } }, q.at * 1000); }; p.onerror = () => { p.onload = p.onerror = null; if (ok()) bad(); }; p.src = u; }, still = () => { p.src = `art/${q.id}-p.webp`; f(); }, direct = () => { if (ok()) run(`art/${q.id}.webp?n=${k}`, still); };
    fetch(`art/${q.id}.webp`).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => { if (!ok()) return; if (snU) URL.revokeObjectURL(snU); run(snU = URL.createObjectURL(b), direct); /* 每次都是新網址，動畫才會從頭播 */ }).catch(direct); };
  const snOpen = q => { ui(); sn = q; $('soon').style.setProperty('--k', q.c); txt($('nName'), q.n); txt($('nPos'), `${G.PS[q.ps]}，${q.pos}`); txt($('nSk'), q.sk); txt($('nD'), q.d); $('nImg').alt = `${q.n} 的登場動畫`; show($('soon'), true); snPlay(); if (!x.touch()) $('nCl').focus({ preventScroll: true }); };
  const snShut = () => { sn = null; snN++; clearTimeout(snT); $('nImg').removeAttribute('src'); show($('soon'), false); };
  for (const q of G.SOON) { const b = el('button', 'sn'), i = el('i'), t = el('span'); b.type = 'button'; b.style.setProperty('--k', q.c); i.style.setProperty('--x', q.x + '%'); i.style.setProperty('--y', q.y + '%'); b.dataset.a = q.id; t.append(el('small', '', '下期預告'), el('b', '', q.n)); b.append(i, t, el('em', '', '看動畫')); b.setAttribute('aria-label', `下期預告 ${q.n}，看登場動畫`); b.onclick = () => snOpen(q); $('qSoon').append(b); }
  $('nCl').onclick = () => { ui(); snShut(); }; $('nAgain').onclick = () => { ui(); snPlay(); };

  // ---------- 翻卡 ----------
  const flip = (q, quiet) => { if (q.on) return; q.on = true; q.b.classList.remove('hid'); q.b.classList.add('on'); q.b.setAttribute('aria-label', q.say); const s = q.r.s; if (quiet) A.play('ui', .7); else if (s === 5) { A.play('three', .9); A.play('ach', .8); if (!mem.set.calm) { const p = $('pull'); p.classList.remove('hit'); void p.offsetWidth; p.classList.add('hit'); } } else if (s === 4) A.play('perfect', .8); else A.play('ui', .7); if (cards.every(k => k.on)) { done(); setTimeout(x.ice, 450); } };
  const act = G.PullShow({ stage: x.stage, touch: x.touch, $, A, hero: x.hero, live: x.live, reveal: (i, quiet) => { if (cards[i]) flip(cards[i], quiet); } });
  const all = () => { act.stop(); for (const q of cards) flip(q); };
  const done = () => { const R = cards.map(q => q.r), c = f => R.filter(f).length, L = [[c(r => r.s === 5), '五星'], [c(r => r.s === 4), '四星'], [c(r => r.fresh), '新角色'], [c(r => r.up), '升級']].filter(q => q[0]).map(q => `${q[1]} ${q[0]}`), m = R.reduce((a, r) => a + r.coin, 0); if (m) L.push(`代幣 +${m}`); if (S.cards()) L.push('可以到商店換限定選擇卡'); txt($('uSum'), L.join('，') || '抽到三星'); btns(true); };
  const pick = q => { tryId = q.r.c.id; for (const k of cards) k.b.classList.toggle('pick', k === q); txt($('uTry'), `馬上試用 ${q.r.c.name}`); }; // 點別張卡可以換一隻試
  const btns = on => { show($('uTry'), on); if (on) pick(cards.slice().sort((a, b) => b.r.s - a.r.s || !!b.r.fresh - !!a.r.fresh)[0]); show($('uAll'), !on); show($('uAgain'), on); show($('uOk'), on); const t = S.tickets(); $('uAgain').disabled = t < last; txt($('uAgain'), t < last ? `抽獎券剩 ${t} 張` : G.TEST ? `再抽 ${last} 次` : `再抽 ${last} 次（剩 ${t} 張）`); if (!x.touch()) $(!on ? 'uAll' : t < last ? 'uOk' : 'uAgain').focus({ preventScroll: true }); };
  const go = n => {
    if (act.on()) return; const R = G.pull(n, pool); if (!R) return view(); S.save(); last = n; ui(); const g = $('uGrid'); g.textContent = ''; g.className = n === 1 ? 'one' : ''; txt($('uSum'), ''); cards = [];
    for (const r of R) {
      const c = r.c, b = el('button', `cd s${r.s}${c.lim ? ' lim' : ''}`), i = el('span', 'in'), k = el('span', 'bk'), f = el('span', 'ft'), tag = r.fresh ? '新角色' : r.up ? `升到 ${r.lv} 級` : r.need ? `升級進度 ${r.n}/${r.need}` : `滿級，+${r.coin} 代幣`; k.append(el('b', '', 'B2K')); f.append(pic(face(c.id)), el('em', 'st', G.stars(c)), el('b', '', c.name), el('small', r.fresh ? 'new' : r.up ? 'up' : '', tag)); if (c.lim) f.append(el('u', '', '限定')); i.append(k, f); b.append(i); b.type = 'button'; b.setAttribute('aria-label', '還沒翻開的卡');
      const q = { r, b, tag, on: false, say: `${c.lim ? '限定' : ''}${'三四五'[r.s - 3]}星 ${c.name}，${tag}` }; cards.push(q); g.append(b); b.onclick = () => { if (!act.on() && cards.every(k => k.on)) { ui(); pick(q); } };
    }
    show($('pull'), true); btns(false); view(); if (mem.set.calm || matchMedia('(prefers-reduced-motion:reduce)').matches) return all(); for (const q of cards) { q.b.classList.add('hid'); if (q.r.s === 5 && !G.Star.has(q.r.c.id)) x.hero(q.r.c.id); /* 大圖先畫好，登場時才不會頓 */ } { const z = cards.find(q => q.r.s === 5 && G.Star.has(q.r.c.id)); if (z) x.live(z.r.c.id); } act.play(cards);
  };
  // ---------- 商店裡的限定角色選擇卡 ----------
  const shop = () => { const n = S.cards(), b = $('sSel'); b.disabled = !n; b.classList.toggle('go', !!n); txt(b, n ? `換限定角色選擇卡（可以換 ${n} 張）` : `限定角色選擇卡：再抽 ${K.card - mem.gp % K.card} 次可以換 1 張`); };
  const selUI = () => {
    const g = $('lGrid'); g.textContent = ''; for (const q of LIM) { const b = el('button', 'ql'), f = el('i'), p = el('p'), sk = pic(G.skillImg(q.sk.id, 1)), max = S.have(q) && S.lv(q) >= G.MAXLV; sk.className = 'si'; f.append(pic(face(q.id)), sk); p.append(el('b', '', q.name), el('em', 'st s5', G.stars(q)), el('span', 'k', q.tn), el('small', '', max ? '已經滿級' : S.have(q) ? `會升到 ${S.lv(q) + 1} 級` : '新角色')); b.append(f, p); b.type = 'button'; b.disabled = max; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', q.id === chosen); b.onclick = () => { ui(); chosen = q.id; selUI(); }; g.append(b); }
    $('lOk').disabled = !chosen; txt($('lOk'), chosen ? `用 1 張卡換 ${G.char(chosen).name}` : '先選一隻');
  };
  $('sSel').onclick = () => { if (!S.cards()) return; ui(); chosen = ''; selUI(); show($('sel'), true); };
  $('lNo').onclick = () => { ui(); show($('sel'), false); };
  $('lOk').onclick = () => { const r = G.cardPick(chosen); show($('sel'), false); if (!r) return; S.save(); A.play('three', .8); A.play('ach', 1); toast(r.fresh ? `拿到限定角色 ${r.c.name} 了！到「編隊」讓他上場` : `${r.c.name} 升到 ${r.lv} 級了！`); shop(); setTimeout(x.ice, 450); };

  const close = () => { if (!$('soon').hidden) { snShut(); return true; } if (!$('dex').hidden) { show($('dex'), false); return true; } if (!$('sel').hidden) { show($('sel'), false); return true; } if ($('pull').hidden) return false; if (cards.some(q => !q.on)) { all(); return true; } show($('pull'), false); cards = []; view(); if (!x.touch()) $('q10').focus({ preventScroll: true }); return true; };
  const redeem = s => { const r = G.redeem(s); if (r.bad) return '沒有這個兌換碼，檢查一下有沒有打錯。'; if (r.used) return '這個兌換碼已經用過了，每人只能用一次。'; S.save(); A.play('ach', 1); toast(`收到 ${[r.n && `${r.n} 張抽獎券`, r.c && `${r.c} 代幣`].filter(Boolean).join('和 ')}！`); view(); return ''; };
  $('q1').onclick = () => go(1); $('q10').onclick = () => go(10); $('uAll').onclick = e => { e.stopPropagation(); ui(); all(); }; $('pull').addEventListener('pointerdown', e => { if (!e.target.closest('#uBtn')) act.press(true); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => act.press(false)); $('pull').addEventListener('contextmenu', e => e.preventDefault()); $('pull').onclick = () => { if (act.on()) act.skip(); }; $('uAgain').onclick = e => { e.stopPropagation(); /* 不擋住的話，這一下會傳到底下變成「點一下跳過」 */ go(last); }; $('uOk').onclick = () => { ui(); close(); }; $('uTry').onclick = e => { e.stopPropagation(); show($('pull'), false); cards = []; x.tryOut(tryId); };
  $('qRate').onclick = () => { ui(); const o = $('qInfo').hidden; show($('qInfo'), o); $('qRate').setAttribute('aria-expanded', o); if (o) { info(); $('qInfo').scrollIntoView({ block: 'nearest' }); } };
  for (const [id, n] of [['qBuy', 1], ['qBuy10', 10]]) $(id).onclick = () => { if (S.coins() < K.price * n) return; mem.tb += n; S.save(); A.play('ok', .9); toast(`換到 ${n} 張抽獎券`); view(); };
  const leave = () => { act.free(); view.w = 0; }; // 離開抽卡頁
  return { busy: act.on, leave, view, badge, shop, close, redeem, LIM: LIM.map(c => c.id) };
};
