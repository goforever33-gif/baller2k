'use strict';
// 個人頁：總覽、對戰紀錄、各角色命中率和熟練度。
// 存檔兩個欄位：log 是最近 30 場，chr 是每個角色的累計（順序見 F，只能往後加）。熟練度用累計現算，不另外存，送的代幣也是
{
  const clamp = G.clamp || ((v, a, b) => Math.max(a, Math.min(b, v))), F = ['g', 'w', 'pts', 'fgm', 'fga', 'tpm', 'tpa', 'reb', 'ast', 'stl', 'blk', 'ftm', 'fta', 'ftg'], KEEP = 30, CPU = 11; // ftg：有記罰球的場數。以前的比賽沒記，平均不能把那些場算進去
  const int = (v, m = 1e6) => clamp(Math.floor(Number(v)) || 0, 0, m), known = id => G.ROSTER.some(c => c.id === id);
  // 每一級要累積多少，和到那級送的代幣。打得越多、數據越好漲越快；只送代幣和稱號，不加能力，才不會影響勝負
  const UP = [0, 50, 130, 250, 420, 650, 950, 1350, 1850, 2500], TI = ['新手', '新手', '上手', '上手', '熟練', '熟練', '高手', '高手', '大師', '傳奇'], TOP = UP.length, PAY = l => l === TOP ? 100 : 20;
  const exp = r => r ? r[0] * 10 + r[1] * 5 + r[2] + r[7] + r[8] * 2 + r[9] * 3 + r[10] * 3 : 0, lvOf = x => { let l = 1; while (l < TOP && x >= UP[l]) l++; return l; };
  const P = G.MAS = {
    F, TOP, exp, title: l => TI[l - 1], pay: l => { let n = 0; for (let i = 2; i <= l; i++) n += PAY(i); return n; },
    of: r => { const x = exp(r), lv = lvOf(x), a = UP[lv - 1], b = UP[lv]; return { x, lv, n: lv < TOP ? x - a : 1, need: lv < TOP ? b - a : 1 }; },
    coins: chr => Object.values(chr).reduce((n, r) => n + P.pay(lvOf(exp(r))), 0),
    okRow: a => { const r = F.map((_, i) => int(a[i])); r[1] = Math.min(r[1], r[0]); r[3] = Math.min(r[3], r[4]); r[5] = Math.min(r[5], r[6]); r[11] = Math.min(r[11], r[12]); r[13] = Math.min(r[13], r[0]); return r; },
    okChr: o => { const r = {}; if (o && typeof o === 'object') for (const c of G.ROSTER) if (Array.isArray(o[c.id])) { const a = P.okRow(o[c.id]); if (a[0]) r[c.id] = a; } return r; },
    okLog: L => (Array.isArray(L) ? L : []).filter(m => m && Number.isFinite(m.t) && Array.isArray(m.s)).map(m => ({ t: m.t, k: m.k === 'n' ? 'n' : 'c', f: m.f ? 1 : 0, d: int(m.d, 4), l: G.okLen(m.l), w: m.w ? 1 : 0, s: [int(m.s[0], 999), int(m.s[1], 999)], n: G.cleanName(m.n), p: (Array.isArray(m.p) ? m.p : []).filter(q => Array.isArray(q) && known(q[0])).slice(0, 5).map(q => [q[0], ...Array.from({ length: CPU }, (_, i) => int(q[i + 1], 999))]) })).sort((a, b) => b.t - a.t).slice(0, KEEP),
    // 兩台裝置合併：比賽按時間去重複；角色累計整列取打得多的那份，命中率才不會兜不起來
    mix: (m, o) => { const t = new Set(m.log.map(q => q.t)); m.log = P.okLog([...m.log, ...o.log.filter(q => !t.has(q.t))]); for (const id in o.chr) if (exp(o.chr[id]) > exp(m.chr[id])) m.chr[id] = o.chr[id].slice(); },
    sig: m => [m.log.map(q => q.t), Object.keys(m.chr).sort().map(k => [k, m.chr[k]])],
    // 打完一場：rows 是 [角色, 得分, 進球, 出手, 三分進, 三分出手, 籃板, 助攻, 抄截, 火鍋, 罰進, 罰球]。回傳每個人漲了多少
    add: (m, g, rows) => {
      let t = Date.now(); if (m.log[0] && t <= m.log[0].t) t = m.log[0].t + 1; m.log = P.okLog([Object.assign({ t, p: rows }, g), ...m.log]);
      return rows.map(q => { const a = m.chr[q[0]], r = a ? a.slice() : F.map(() => 0), x = P.of(a); r[0]++; if (g.w) r[1]++; if (g.f) r[13]++; for (let i = 0; i < CPU; i++) r[i + 2] += q[i + 1]; m.chr[q[0]] = P.okRow(r); const y = P.of(m.chr[q[0]]); return { id: q[0], add: y.x - x.x, lv: y.lv, up: y.lv > x.lv, coin: P.pay(y.lv) - P.pay(x.lv), n: y.n, need: y.need }; });
    }
  };

  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '還沒投', avg = (a, g) => g ? (a / g).toFixed(1).replace(/\.0$/, '') : '0';
  G.Prof = X => {
    const { $, mem, head, name, go, ui } = X, el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
    const pic = id => { const im = new Image(); im.className = 'hd'; head(im, id); return im; }, sum = i => Object.values(mem.chr).reduce((n, r) => n + r[i], 0), bar = m => { const b = el('i', 'mb'), u = el('u'); u.style.width = clamp(m.n / m.need * 100, 0, 100) + '%'; b.append(u); return b; };
    const tag = m => { const e = el('em', 'ml' + (m.lv >= TOP ? ' top' : m.lv >= 7 ? ' hi' : ''), `熟練 ${m.lv}・${P.title(m.lv)}`); return e; };
    // 場均的格子：投籃類寫「進/投」加命中率，其他寫一個數字。r 的順序同 F，g 場數，fg 有記罰球的場數
    const cells = (r, g, fg) => {
      const A = el('dl', 'sh'), B = el('dl', 'av'), add = (w, k, v, s) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); if (s) d.append(el('small', '', s)); w.append(d); };
      for (const [k, a, b, n] of [['投籃', r[3], r[4], g], ['三分', r[5], r[6], g], ['罰球', r[11], r[12], fg]]) add(A, k, n ? `${avg(a, n)}/${avg(b, n)}` : '－', b ? `命中率 ${pct(a, b)}` : n ? '還沒投' : '還沒紀錄');
      for (const [k, i] of [['得分', 2], ['籃板', 7], ['助攻', 8], ['抄截', 9], ['火鍋', 10]]) add(B, k, avg(r[i], g)); return [B, A];
    };
    // 全隊每場平均：用對戰紀錄算，換人的場次也準。換裝置只剩角色累計時，用三個人一場去推
    const team = () => { const L = mem.log.filter(m => m.p.length), r = F.map(() => 0); if (L.length) { for (const m of L) for (const q of m.p) for (let i = 0; i < CPU; i++) r[i + 2] += q[i + 1]; return [r, L.length, L.filter(m => m.f).length, `最近 ${L.length} 場`]; } const n = Math.round(sum(0) / 3); return n ? [F.map((_, i) => sum(i)), n, sum(13) / 3, `${n} 場`] : null; };
    const empty = s => { const d = el('div', 'nil'); d.append(el('p', '', s)); const b = el('button', 'go sm', '去打一場'); b.onclick = () => { ui(); go('home'); }; d.append(b); return d; };
    const by = () => Object.keys(mem.chr).sort((a, b) => exp(mem.chr[b]) - exp(mem.chr[a]));
    const over = () => {
      const out = [], R = mem.rec, w = R.reduce((n, r) => n + r.w, 0), l = R.reduce((n, r) => n + r.l, 0), top = by()[0], h = el('section', 'who'), t = el('div'); h.append(pic(top || mem.team[0]), t); t.append(el('b', '', name()), el('span', '', top ? `最熟練 ${G.char(top).name}` : '打一場就會開始記錄')); if (top) t.append(tag(P.of(mem.chr[top]))); out.push(h);
      const id = el('button', 'uid'), ut = el('b', '', G.uid.show(mem.uid)), um = el('small', '', '點一下複製'); id.type = 'button'; id.append(el('span', '', 'UID'), ut, um); id.onclick = async () => { ui(); let ok = false; try { await navigator.clipboard.writeText(mem.uid); ok = true; } catch (e) { const x = el('textarea'); x.value = mem.uid; x.style.cssText = 'position:fixed;opacity:0'; document.body.append(x); x.select(); x.setSelectionRange(0, 99); try { ok = document.execCommand('copy'); } catch (e) { } x.remove(); id.focus({ preventScroll: true }); } um.textContent = ok ? '複製好了' : '這裡不能複製，請用抄的'; }; t.append(id);
      const g = el('dl', 'big'); for (const [k, v] of [['勝率', w + l ? pct(w, w + l) : '－'], ['勝敗', `${w} 勝 ${l} 敗`], ['單場最高分', mem.stat.b.top], ['最長連勝', Math.max(...R.map(r => r.best))]]) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); g.append(d); } out.push(g);
      const q = team(); if (q) { const a = el('section', 'pga'), hh = el('h3', '', '全隊每場平均'); hh.append(el('small', '', q[3])); a.append(hh, ...cells(q[0], q[1], q[2])); out.push(a); }
      const s = el('section', 'dif'); s.append(el('h3', '', '各難度勝敗')); R.forEach((r, i) => { const d = el('div'), n = r.w + r.l, b = el('i', 'mb'), u = el('u'); u.style.width = (n ? r.w / n * 100 : 0) + '%'; b.append(u); d.append(el('span', '', G.DIFFS[i]), b, el('b', '', n ? `${r.w} 勝 ${r.l} 敗` : '還沒打')); s.append(d); }); out.push(s); return out;
    };
    const when = t => { const d = new Date(t), n = new Date(), z = v => String(v).padStart(2, '0'); return (d.toDateString() === n.toDateString() ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`) + ` ${z(d.getHours())}:${z(d.getMinutes())}`; };
    const games = () => {
      if (!mem.log.length) return [empty('還沒有對戰紀錄。打完一場，比分和每個人的數據就會出現在這裡。')];
      return mem.log.map(m => {
        const d = el('details', m.w ? 'w' : 'l'), s = el('summary'), t = el('div'), f = el('span', 'fs3'); t.append(el('b', '', m.k === 'n' ? `對 ${m.n || '對手'}` : `${G.DIFFS[m.d]}・${G.TEAMS[m.d].name}`), el('small', '', `${when(m.t)}・${m.k === 'n' ? '兩人對戰' : m.l === 3 ? '三分鐘' : m.l + ' 分'}`)); for (const q of m.p.slice(0, 3)) f.append(pic(q[0])); s.append(el('em', '', m.w ? '贏' : '輸'), el('strong', '', `${m.s[0]}:${m.s[1]}`), t, f); d.append(s);
        if (m.p.length) { const T = el('table'), tr = (a, h) => { const r = el('tr'); for (const v of a) r.append(el(h ? 'th' : 'td', '', v)); T.append(r); }; tr(['', '得分', '投籃', '三分', '罰球', '籃板', '助攻', '抄截', '火鍋'], 1); for (const q of m.p) tr([G.char(q[0]).name, q[1], `${q[2]}/${q[3]}`, `${q[4]}/${q[5]}`, m.f ? `${q[10]}/${q[11]}` : '－', q[6], q[7], q[8], q[9]]); d.append(T); } return d;
      });
    };
    const chars = () => {
      const L = by(), out = [el('p', 'note', '數據都是每場平均。打比賽就會漲熟練度，隊友也算；升級送 20 代幣，練滿送 100。')]; if (!L.length) return [empty('還沒有角色數據。打完一場，就會看到每個人的場均、命中率和熟練度。')];
      for (const id of L) { const r = mem.chr[id], m = P.of(r), c = el('section', 'ch'), t = el('div', 'hd1'), a = el('div'); a.append(el('b', '', G.char(id).name), tag(m), bar(m), el('small', '', `${r[0]} 場・勝率 ${pct(r[1], r[0])}・${m.lv >= TOP ? '練滿了' : `再 ${m.need - m.n} 點升級`}`)); t.append(pic(id), a); c.append(t);
        c.append(...cells(r, r[0], r[13])); out.push(c); }
      return out;
    };
    const TAB = [['總覽', over, 'o'], ['對戰紀錄', games, 'g'], ['角色數據', chars, 'c']]; let at = 0;
    const draw = () => { const T = $('pfT'), B = $('pfB'); if (!T.children.length) TAB.forEach(([n], i) => { const b = el('button', '', n); b.setAttribute('role', 'radio'); b.onclick = () => { ui(); at = i; draw(); }; T.append(b); }); [...T.children].forEach((b, i) => b.setAttribute('aria-checked', i === at)); B.className = TAB[at][2]; B.replaceChildren(...TAB[at][1]()); B.scrollTop = 0; };
    $('bProf').onclick = () => { ui(); at = 0; draw(); go('prof'); };
    // 結算畫面：上場的人各漲了多少
    const gain = L => { const w = $('eMas'); w.textContent = ''; for (const q of L) { const d = el('span'); d.append(pic(q.id), el('b', '', `熟練 ${q.lv}`), el('small', q.up ? 'up' : '', q.up ? `升級！+${q.coin} 代幣` : `+${q.add}`), bar(q)); w.append(d); } };
    return { draw, gain, badge: () => { const im = $('bProf').firstElementChild; head(im, by()[0] || mem.team[0], 1); } };
  };
}
