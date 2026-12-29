'use strict';
// 編隊：存三隊，點一格再挑人換上去。角色的數據、技能和解鎖在「角色」頁，兩頁分開
{
  const TAB = ['第一隊', '第二隊', '第三隊'], ROLE = [['全部', null], ['後衛', ['PG', 'SG']], ['前鋒', ['SF', 'PF']], ['中鋒', ['C']]];
  // 隊伍的樣子：每一項看三個人的平均，防守和籃下看最會的那個
  const BAR = [['外線', a => avg(a, c => (c.sht * 2 + c.cs) / 3)], ['切入', a => avg(a, c => (c.spd + c.fin) / 2)], ['抄截', a => avg(a, c => c.stl)], ['籃下防守', a => Math.max(...a.map(c => c.big))]], avg = (a, f) => a.reduce((s, c) => s + f(c), 0) / a.length;
  const TIP = a => Math.max(...a.map(c => c.big)) < 7 ? '沒有人守籃下，換一個中鋒會比較穩。' : Math.max(...a.map(c => c.sht)) < 8 ? '沒有射手，換一個外線高的人。' : Math.max(...a.map(c => c.dnk)) < 6 ? '沒有人會灌籃，不能傳空接。' : Math.max(...a.map(c => c.hdl)) < 7 ? '沒有人很會運球，容易被抄。' : a.every(c => G.SIG[c.id]) ? '三個人都有專屬運球，很會晃人！' : '有射手、有人守籃下，這隊很平均。';

  G.Squad = X => {
    const { $, mem, face, tile, unlocked, go, ui, show, txt, recast, A, toast, see, name } = X; let bn = -1, at = 0, wait = '', role = 0;
    const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
    const lv = id => G.up(G.char(id), G.store.lv(G.char(id))), keep = () => { mem.sq.l[mem.sq.i] = mem.team.slice(); };
    // 存起來的隊伍裡，現在不能用的人換成免費角色
    const fix = t => { t = (t || mem.team).map(i => unlocked(G.char(i)) ? i : null); return t.map(i => { if (i) return i; const s = G.STARTERS.find(s => !t.includes(s)); t[t.indexOf(null)] = s; return s; }); };
    const done = snd => { keep(); G.store.save(); A.play(snd || 'ok', .9); recast(); draw(); };
    const tab = i => { if (i === mem.sq.i) return; keep(); mem.sq.i = i; const has = !!mem.sq.l[i]; mem.team = fix(mem.sq.l[i]); at = 0; if (!has) toast(`${TAB[i]}先照抄現在的三個人，再慢慢換`); done(); };
    // 備戰席：兩個人，被驅逐時自動頂上，比賽中按暫停也能換。沒挑就自動帶最強的
    const bench = () => { const L = (Array.isArray(mem.set.bench) ? mem.set.bench : []).filter((i, k, a) => a.indexOf(i) === k && G.ROSTER.some(c => c.id === i) && unlocked(G.char(i)) && !mem.team.includes(i)).slice(0, 2); for (const c of G.ROSTER.filter(c => unlocked(c) && !mem.team.includes(c.id) && !L.includes(c.id)).sort((a, b) => G.sum(lv(b.id)) - G.sum(lv(a.id)))) { if (L.length > 1) break; L.push(c.id); } return L; };
    const putB = id => { const B = bench(), k = B.indexOf(id), t = mem.team.indexOf(id), was = B[bn]; if (k === bn) return; if (t >= 0) { mem.team[t] = was; B[bn] = id; } else { if (k >= 0) B[k] = was; B[bn] = id; } mem.set.bench = B; done(); };
    const put = id => { if (bn >= 0) return putB(id); const kb = bench(), j = kb.indexOf(id); if (j >= 0) { kb[j] = mem.team[at]; mem.set.bench = kb; } const k = mem.team.indexOf(id); if (k === at) return; if (k >= 0) mem.team[k] = mem.team[at]; mem.team[at] = id; done(); };
    const auto = () => { // 從有的角色裡挑：一定有一個後衛、一個能守籃下的人，其他看總能力
      const L = G.ROSTER.filter(unlocked).map(c => lv(c.id)), v = c => G.sum(c) + G.SKILLS.reduce((s, [k]) => s + c[k], 0) * .4; let best = null, bv = -1; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) for (let k = j + 1; k < L.length; k++) { const t = [L[i], L[j], L[k]], g = t.some(c => c.ps === 'PG' || c.ps === 'SG'), b = Math.max(...t.map(c => c.big)); const s = t.reduce((a, c) => a + v(c), 0) + (g ? 0 : -20) + (b < 7 ? -20 : 0) + (Math.max(...t.map(c => c.sht)) < 8 ? -8 : 0); if (s > bv) { bv = s; best = t; } }
      const P = ['PG', 'SG', 'SF', 'PF', 'C'], ids = best.sort((a, b) => P.indexOf(a.ps) - P.indexOf(b.ps)).map(c => c.id); if (ids.every(i => mem.team.includes(i))) { toast('現在這三個人就是最強的了'); return; } mem.team = ids; at = 0; done(); toast('排好了！不喜歡可以再自己換');
    };
    const draw = () => {
      const T = $('qTabs'), B = $('qCards'), g = $('qGrid'), y = g.scrollTop; T.textContent = B.textContent = g.textContent = ''; txt($('nNow'), name());
      TAB.forEach((n, i) => { const b = el('button', '', n); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === mem.sq.i); b.onclick = () => { ui(); tab(i); }; T.append(b); });
      mem.team.forEach((id, i) => {
        const c = lv(id), b = tile(c, { big: true }), k = el('div', 'ic'), a = new Image(); a.src = G.skillImg(c.sk.id, 1); a.alt = `大招「${c.sk.n}」`; k.append(a); if (G.SIG[id]) { const s = new Image(); s.src = G.skillImg(G.SIG[id], 1); s.alt = `專屬運球「${G.MV[G.SIG[id]].n}」`; s.className = 'sg'; k.append(s); }
        b.append(k); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', !wait && bn < 0 && i === at); b.setAttribute('aria-label', `${i + 1} 號位 ${c.name}，${G.PS[c.ps]}`);
        b.onclick = () => { ui(); at = i; bn = -1; if (wait) { const id = wait, n = c.name; wait = ''; put(id); toast(`${G.char(id).name} 換下 ${n}`); } else draw(); }; B.append(b);
      });
      const Q = $('qBench'), BL = bench(); Q.textContent = ''; Q.append(el('small', '', '備戰席')); BL.forEach((id, i) => { const c = lv(id), b = el('button'), im = new Image(); im.src = face(id); im.alt = ''; b.append(im, el('b', '', c.name)); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', !wait && bn === i); b.setAttribute('aria-label', `備戰席 ${c.name}`); b.onclick = () => { if (wait) return; ui(); bn = i; draw(); }; Q.append(b); }); if (!BL.length) Q.append(el('span', '', '還沒有其他角色'));
      const a = mem.team.map(lv), S = $('qBars'); S.textContent = ''; for (const [n, f] of BAR) { const v = f(a), r = el('div'), d = el('dd'), i = el('i'); i.style.width = v * 10 + '%'; d.append(i); r.append(el('dt', '', n), d, el('em', '', G.n100(v))); r.className = v >= 7.5 ? 'hi' : v < 5 ? 'lo' : ''; S.append(r); }
      txt($('qTip'), TIP(a)); B.classList.toggle('wait', !!wait); show($('qAsk'), !!wait); if (wait) txt($('qAsk').firstElementChild, `${G.char(wait).name} 要換下誰？點上面一個人`); show($('qRole'), !wait); show($('qBot'), !wait); if (wait) { const c = lv(wait), b = tile(c); b.disabled = true; txt($('qHead'), `${c.name} 準備上場`); g.append(b); return; }
      txt($('qHead'), bn >= 0 && BL[bn] ? `備戰席換下 ${G.char(BL[bn]).name}，帶誰？` : `換下 ${G.char(mem.team[at]).name}，選誰上場？`); const R = $('qRole'); R.textContent = ''; ROLE.forEach(([n], i) => { const b = el('button', '', n); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === role); b.onclick = () => { ui(); role = i; g.scrollTop = 0; draw(); }; R.append(b); });
      for (const c0 of G.ROSTER) { if (!unlocked(c0) || role && !ROLE[role][1].includes(c0.ps)) continue; const c = lv(c0.id), k = mem.team.indexOf(c.id), b = tile(c, { in: k >= 0 || BL.includes(c.id) }); b.setAttribute('role', 'option'); b.setAttribute('aria-selected', bn >= 0 ? BL[bn] === c.id : k === at); b.setAttribute('aria-label', c.name + (k === at ? '，現在就在這一格' : k >= 0 ? '，已經在隊伍裡，點一下互換位置' : '')); b.onclick = () => put(c.id); g.append(b); } if (!g.children.length) g.append(el('p', 'note', '你還沒有這個位置的角色，去抽卡或解成就就會有。')); g.scrollTop = y;
    };
    $('qAuto').onclick = () => { ui(); auto(); }; $('qSee').onclick = () => { ui(); see(mem.team[at]); }; $('qNo').onclick = () => { ui(); wait = ''; draw(); }; 
    return { draw, bench, open(id) { bn = -1; wait = id && !mem.team.includes(id) ? id : ''; if (id && !wait) at = mem.team.indexOf(id); if (at > 2) at = 0; keep(); draw(); go('squad'); $('squad').firstElementChild.scrollTop = 0; } };
  };
}
