'use strict';
// 對戰房間：選模式（11 分／21 分／三分鐘）和禁用角色（雙方各禁一位，同時選、一起公開）。
// 房主說了算：房主送 x:{len,bn,ph,n,bs}，客人回 x:{n,b,ok}。n 是這一輪的代號，舊訊息對不上就不理。
// 對方是舊版（沒有 x）時跳過禁用，照舊直接開打。
G.LobbyUI = ({ $, N, mem, ui, A, show, txt, seg, segSet, tile, unlocked, secret, teamWear, pvp, launch, redraw }) => {
  const LEN = [11, 21, 3], NAME = { 11: '先到 11 分', 21: '先到 21 分', 3: '打三分鐘' }, SEC = 25, now = () => performance.now();
  let ph = 0, n = '', b, bs = ['', ''], ok = false, t0 = 0, rt = null, at = '', sig = '', slot = -1;
  const S = mem.set, len = () => LEN.includes(S.plen) ? S.plen : mem.len, ban = () => S.pban !== false, host = () => N.role === 'h';
  const known = i => typeof i === 'string' && G.ROSTER.some(c => c.id === i), idOr = i => known(i) ? i : '';
  const ox = () => { const x = N.opp && N.opp.presence.x; return x && typeof x === 'object' ? x : null; }, oTeam = () => N.opp && N.okTeam(N.opp.presence.tm);
  const team = () => rt || mem.team.slice(), out = i => !!i && bs.includes(i), bad = t => t.some(out);
  const send = (o = {}) => { if (N.rm) N.send(Object.assign({ x: host() ? { v: 1, len: len(), bn: ban() ? 1 : 0, ph, n, bs: ph === 2 ? bs : null } : { v: 1, n, b: b === undefined ? null : b, ok: ok ? n : '' } }, o)); };
  const reset = () => { ph = 0; n = ''; b = undefined; bs = ['', '']; ok = false; rt = null; at = ''; slot = -1; sig = ''; };
  // 可以換上的人；真的不夠就借初始和一般角色
  const pool = t => { const f = c => !out(c.id) && !t.includes(c.id), L = G.ROSTER.filter(c => unlocked(c) && f(c)); return L.length ? L : G.ROSTER.filter(c => !c.lim && !secret(c) && f(c)); };
  const fill = t => { t = t.slice(); for (let i = 0; i < 3; i++) if (out(t[i])) { const L = pool(t).sort((x, y) => y.star - x.star); if (L[0]) t[i] = L[0].id; } return t; };
  const lock = () => { if (bad(team())) rt = fill(team()); ok = true; const t = team(); send({ tm: t, wr: teamWear(t) }); };
  const fix = () => { ph = 2; t0 = now(); at = ''; ok = false; rt = mem.team.slice(); slot = rt.findIndex(out); if (slot < 0) lock(); else send(); A.play('ok', .9); };
  const choose = i => { if (ph !== 1 || b !== undefined) return; b = i; at = ''; send(); };
  const step = () => {
    if (!N.rm) { if (ph || rt) reset(); return; } if (!pvp()) return; const o = ox(), t = (now() - t0) / 1000;
    if (!N.opp) { if (ph) { reset(); send({ tm: mem.team.slice(), wr: teamWear(mem.team) }); redraw(); } return; }
    if (ph === 1 && b === undefined && t > SEC) choose(''); if (ph === 2 && !ok && t > SEC) lock();
    if (host()) {
      if (ph === 1 && b !== undefined) { const g = o && o.n === n && typeof o.b === 'string' ? idOr(o.b) : t > SEC + 5 ? '' : null; if (g !== null) { bs = [b, g]; fix(); } }
      else if (ph === 2 && ok) { let g = oTeam(); const ready = o && o.n === n && o.ok === n && g && !bad(g); if (ready || t > SEC + 5) { if (!g) return; if (bad(g)) { g = g.slice(); for (let i = 0; i < 3; i++) if (out(g[i])) g[i] = G.ROSTER.find(c => !c.lim && !out(c.id) && !g.includes(c.id)).id; } const m = team(); launch(m, g, len()); } }
    } else if (o && typeof o.n === 'string' && o.n.length < 12) {
      if (o.ph === 1 && o.n !== n) { reset(); n = o.n; ph = 1; t0 = now(); send(); A.play('ach', .8); redraw(); }
      else if (o.ph === 2 && o.n === n && ph === 1 && Array.isArray(o.bs)) { bs = [idOr(o.bs[0]), idOr(o.bs[1])]; fix(); redraw(); }
      else if (!o.ph && ph) { reset(); send({ tm: mem.team.slice(), wr: teamWear(mem.team) }); redraw(); }
    }
    if (ph) draw();
  };
  setInterval(step, 250);

  const nm = i => i ? G.char(i).name : '沒有禁人';
  const draw = () => {
    if (!N.rm) return; const h = host(), o = ox(), L = h ? len() : o && LEN.includes(o.len) ? o.len : 0, B = h ? ban() : !!(o && o.bn), old = N.opp && !o;
    segSet('lbLen', LEN.indexOf(len())); segSet('lbBan', ban() ? 0 : 1); show($('lbS'), h && !ph); show($('lbG'), !h && !ph && !!L); txt($('lbG'), L ? `${NAME[L]}${B ? '，開打前雙方各禁一位角色' : ''}（由開房的人選）` : ''); show($('lbO'), h && !!old && ban() && !ph);
    show($('lbB'), ph > 0); for (const i of ['rCode', 'rNote', 'rTeams']) show($(i), !ph); if (ph) show($('rGo'), false); if (!ph) { sig = ''; return; }
    const left = Math.max(0, Math.ceil(SEC - (now() - t0) / 1000)), foe = oTeam() || [], me = team(), fin = ph === 1 ? b !== undefined : ok;
    txt($('lbH'), ph === 1 ? '禁一位角色，這場誰都不能用' : fin ? '隊伍好了' : `${nm(me[slot] || '')} 被禁了，換誰上？`); txt($('lbT'), fin ? '' : left); txt($('lbN'), ph === 1 ? fin ? `你禁了 ${nm(b)}，等對方選` : '標「對手」的是對方現在的隊伍' : `禁用：${[...new Set(bs)].map(nm).join('、')}${fin ? '。等對方準備好就開打' : ''}`);
    show($('lbY'), !fin); show($('lbX'), !fin && ph === 1); $('lbY').disabled = !at; txt($('lbY'), at ? `${ph === 1 ? '禁' : '換上'} ${nm(at)}` : ph === 1 ? '選一位' : '選一位上場');
    const g = [ph, fin, at, slot, me, foe, bs].join(); if (g === sig) return; sig = g; const E = $('lbL'), y = E.scrollTop; E.textContent = ''; show(E, !fin); if (fin) return;
    const cs = ph === 1 ? G.ROSTER.filter(c => foe.includes(c.id) || me.includes(c.id) || !secret(c) && (!c.lim || G.live(c) || unlocked(c))).sort((p, q) => foe.includes(q.id) - foe.includes(p.id) || q.star - p.star) : pool(me).sort((p, q) => q.star - p.star);
    for (const c of cs) { const f = ph === 1 && foe.includes(c.id), m = ph === 1 && me.includes(c.id), e = tile(c, { cls: f ? 'foe' : m ? 'mine' : '' }); e.type = 'button'; e.setAttribute('aria-pressed', at === c.id); e.setAttribute('aria-label', c.name + (f ? '，對手的隊伍' : m ? '，你的隊伍' : '')); e.onclick = () => { ui(); at = at === c.id ? '' : c.id; draw(); }; E.append(e); } E.scrollTop = y;
  };
  $('lbY').onclick = () => { if (!at) return; A.play('ok', .9); if (ph === 1) choose(at); else { rt[slot] = at; at = ''; slot = rt.findIndex(out); if (slot < 0) lock(); } draw(); };
  $('lbX').onclick = () => { ui(); choose(''); draw(); };
  const setLen = i => { S.plen = LEN[i]; G.store.save(); segSet('pLen', i); segSet('lbLen', i); if (host()) send(); }; seg('pLen', setLen); seg('lbLen', setLen); seg('lbBan', i => { S.pban = i === 0; G.store.save(); send(); draw(); });
  return {
    draw, len, name: l => LEN.includes(l) ? NAME[l] : '', hello: () => { reset(); send(); }, main: () => segSet('pLen', LEN.indexOf(len())),
    go: () => { const t = oTeam(); if (!t || ph) return; if (!ban() || !ox()) return launch(mem.team.slice(), t, len()); reset(); ph = 1; n = Math.random().toString(36).slice(2, 9); t0 = now(); send(); redraw(); },
    done: () => { reset(); send({ tm: mem.team.slice(), wr: teamWear(mem.team) }); }
  };
};
