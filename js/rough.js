'use strict';
// 犯規、罰球、惡意犯規、場上衝突、驅逐、換人。只在正式比賽開啟（教學、訓練場不動）；衝突和驅逐只在打電腦時出現
{
  const K = G.K, hyp = Math.hypot, dHoop = p => hyp(p.x, p.z - K.HZ), LINE = K.HZ + 4.2;
  const C = { fin: .24, jump: .09, hard: .16, fight: .5, BR: 5.2, LV: 2, gap: 40, ej: .85, ej2: .55 }; // 機率都集中在這裡：封人沒封到球時吹犯規、犯規升級成惡意、惡意後起衝突、被驅逐
  const on = M => !M.o.gym && !M.o.calm;
  G.RF = {
    C, on,
    // 防守者撲到了人、沒拍到球
    contact(M, q, h) {
      if (!on(M) || M.sf || M.phase !== 'live' || M.r() > (h.st === 'fin' ? C.fin : C.jump)) return; const s = M.shot, sp = hyp(q.vx, q.vz), hard = h.st === 'fin' && M.r() < C.hard * (sp > 2.4 ? 1.8 : 1) * (q.spam > 1.5 ? 1.6 : 1);
      M.sf = { by: q.id, on: h.id, t: M.t, n: s && s.p === h.id && s.n === 3 && h.st !== 'fin' ? 3 : 2, hard }; M.e('sfoul', { p: q.id, q: h.id, hard: hard ? 1 : 0 });
      if (hard) { M.e('contact', { p: q.id, q: h.id, a: Math.atan2(h.x - q.x, h.z - q.z), v: 1 }); M.dead('foul', h.team, 1.1); const a = Math.atan2(h.x - q.x, h.z - q.z), b = M.ball; if (b.owner === h) { b.owner = null; b.mode = 'loose'; b.vx = Math.sin(a) * 2; b.vz = Math.cos(a) * 2; b.vy = 1.5; b.t = 0; b.last = h.team; } M.set(h, 'stumble'); h.T = 1.7; h.vy = 0; h.f = { x: Math.sin(a) * 2.6, z: Math.cos(a) * 2.6, a: a + Math.PI, big: true }; }
    },
    // 一般犯規（抄截打手）；shoot＝對方正在出手
    foul(M, p, shoot) {
      const h = M.ball.owner; if (!on(M) || !h) { M.fouls[p.team]++; M.e('foul', { p: p.id, n: M.fouls[p.team], pen: 0, team: p.team }); return M.dead('foul', 1 - p.team, 1); }
      if (shoot) { if (!M.sf) { const hard = h.st === 'fin' && M.r() < C.hard; M.sf = { by: p.id, on: h.id, t: M.t, n: h.st === 'shoot' && K.three(h.x, h.z) ? 3 : 2, hard }; M.e('sfoul', { p: p.id, q: h.id, hard: hard ? 1 : 0 }); if (hard) M.dead('foul', h.team, 1.1); } return; }
      const n = ++M.fouls[p.team], ft = n > 3 ? 2 : 0; if (ft) M.ft = { p: h.id, n: 2, i: 0, next: p.team }; M.e('foul', { p: p.id, q: h.id, n, ft, team: p.team }); M.dead('foul', h.team, 1);
    },
    // 球出手後等結果：進了加罰一球，沒進罰兩球或三球
    tick(M) { const s = M.sf; if (!s || M.phase !== 'live') return; const b = M.ball, h = M.p[s.on], o = b.owner; if (b.sw) return; if (b.mode === 'loose' || o && o !== h || o === h && M.t - s.t > .15 && h.st !== 'shoot' && h.st !== 'fin' || M.t - s.t > 4) M.dead('foul', h.team, .9); },
    dead(M, why) { // 死球的那一刻把犯規算清楚；回傳接下來誰發球
      const s = M.sf; if (!s) return null; M.sf = null; const h = M.p[s.on], q = M.p[s.by], and = why === 'score' && M.shotP === h.id, n = ++M.fouls[q.team], ft = and ? 1 : s.n; if (why === 'score' && !and) return null; if (!and && M.shotF === h.id) h.s.fga = Math.max(0, h.s.fga - 1);
      M.ft = { p: h.id, n: ft, i: 0, next: s.hard ? h.team : q.team }; M.e('foul', { p: q.id, q: h.id, n, ft, and: and ? 1 : 0, hard: s.hard ? 1 : 0, team: q.team });
      if (s.hard && M.o.fight && M.t - (M.fgT ?? -99) > C.gap && M.r() < C.fight) { M.fgT = M.t; M.brawl = { t: 0, a: q.id, b: h.id, next: .5, k: 0, seed: M.r() }; } return h.team;
    },
    spots(M) { const f = M.ft, h = M.p[f.p], o = M.team(h.team).filter(p => p !== h), d = M.team(1 - h.team), out = {}; out[h.id] = [0, LINE]; out[d[0].id] = [-2.75, 2.7]; out[d[1].id] = [2.75, 2.7]; out[o[0].id] = [-2.75, 3.8]; out[o[1].id] = [2.75, 3.8]; out[d[2].id] = [-3.9, 7.6]; M.starter = h; return out; },
    begin(M) { const f = M.ft, h = M.p[f.p], b = M.ball; f.on = 1; f.st = 'aim'; f.t = 0; b.fly = null; b.mode = 'held'; b.owner = h; h.dph = 0; h.x = clamp(h.x, -.12, .12); h.z = clamp(h.z, LINE - .1, LINE + .15); M.shot = null; if (M.human[h.team]) M.ctl[h.team] = h.id; if (!f.i) M.e('ft', { p: h.id, n: f.n }); },
    input(M, p) { const f = M.ft; if (!f || !f.on || p.id !== f.p) return; const hu = M.isCtl(p) && M.human[p.team], q = M.hin && M.hin[p.team], i = p.in; if (p.st === 'shoot') { if (hu && !f.auto) { i.sh = q && q.sh ? 1 : 0; i.held = q && q.h.dur > 0 ? Math.max(.01, q.h.dur) : 0; } else { i.sh = 1; if (p.f.want == null && p.t > .3) p.f.want = K.IDEAL + (M.r() - .5) * .16; } } },
    step(M, dt) {
      const f = M.ft, h = M.p[f.p], b = M.ball; f.t += dt; const hu = M.human[h.team], q = M.hin && M.hin[h.team];
      if (f.st === 'aim') { h.yaw = dampAng(h.yaw, Math.atan2(-h.x, K.HZ - h.z), 10, dt); if (h.st === 'move' && f.t > .35 && (hu ? q && q.shE || f.t > 7 : f.t > 1)) { f.auto = hu && f.t > 7; f.st = 'up'; M.set(h, 'shoot'); h.hoff = 0; b.re = true; h.f = { v0: 0, rel: false, up: false, q: null, d: dHoop(h), cs: false, pr: false, tow: 0 }; } }
      else if (f.st === 'up') { if (h.st === 'fake') { f.st = 'aim'; f.t = 0; } else if (h.st !== 'shoot' && b.owner === h) { f.st = 'aim'; f.t = 0; } }
      else if (f.st === 'fly') { if (b.mode === 'net' || b.mode === 'done') { f.st = 'next'; f.t = 0; f.i++; const e0 = h.en; M.addScore(h, 1, 'ft', hu, false); h.en = e0; M.shot = null; } else if (b.mode === 'loose' || f.t > 3) { f.st = 'next'; f.t = 0; f.i++; M.shot = null; } }
      else if (f.t > .75) { const T = M.target; if (f.i >= f.n || M.score[h.team] >= T) { M.ft = null; M.poss = f.next; if (M.finish()) return; M.next = f.next; M.deadSpots = M.spots(f.next); M.pt = M.hold; b.fly = null; if (b.mode === 'net') b.mode = 'done'; } else { f.st = 'back'; f.t = 0; f.x = b.x; f.y = b.y; f.z = b.z; b.mode = 'fly'; b.owner = null; } }
      if (f.st === 'back') { const u = Math.min(1, f.t / .5); b.x = lerp(f.x, h.x, u); b.z = lerp(f.z, h.z - .3, u); b.y = lerp(f.y, 1.2, u) + Math.sin(u * Math.PI) * 1.1; if (u >= 1) G.RF.begin(M); }
    },
    release(M, p, tr) { const f = M.ft, b = M.ball, hu = M.human[p.team] && !f.auto, a = Math.abs(tr - K.IDEAL), w = M.shotWin(p) * 1.25, q = a <= w ? 0 : a <= w + .065 ? 1 : a <= w + .14 ? 2 : 3, gold = hu && a <= K.GOLD, pr = hu ? gold ? .99 : [.96, .6 + .03 * p.c.sht, .4, .12][q] : clamp(.5 + .042 * p.c.sht, .5, .93), go = M.r() < pr; p.f.q = q; f.st = 'fly'; f.t = 0; M.shot = { p: p.id, n: 1, pr, q, c: 0, how: 'ft', go, u: hu }; const h = M.hand(p); b.x = h[0]; b.y = Math.max(b.y, h[1]); b.z = h[2]; M.launch(go, hu ? q : go ? 0 : 2, 1.15); M.e('shot', { p: p.id, q, er: tr - K.IDEAL, c: 0, n: 1, d: dHoop(p), gold, fd: 0, ft: 1 }); },

    // ---------- 衝突 ----------
    fight(M, dt) {
      const g = M.brawl; g.t += dt; const A = M.p[g.a], B = M.p[g.b];
      if (g.t < C.BR && !g.out) {
        if (!M.deadSpots) { const cx = clamp((A.x + B.x) / 2, -4, 4), cz = clamp((A.z + B.z) / 2, 3.4, 8), ta = M.team(A.team).filter(p => p !== A), tb = M.team(B.team).filter(p => p !== B); g.pr = [[A, B], [ta[0], tb[0]], [ta[1], tb[1]]]; M.deadSpots = {}; g.pr.forEach((q, i) => { const o = [0, -1.7, 1.7][i], z = cz + [0, .9, .7][i]; M.deadSpots[q[0].id] = [cx + o - .36, z]; M.deadSpots[q[1].id] = [cx + o + .36, z]; }); M.e('brawl', { p: A.id, q: B.id }); }
        for (const q of g.pr) if (hyp(q[0].x - q[1].x, q[0].z - q[1].z) < 1.5) for (const [a, b] of [q, [q[1], q[0]]]) if (a.st === 'move') a.fc = Math.atan2(b.x - a.x, b.z - a.z);
        if (g.t > g.next) { const i = [0, 1, 0, 2][g.k % 4], s = (g.k >> 1) + i & 1, a = g.pr[i][s ? 0 : 1], b = g.pr[i][s ? 1 : 0]; g.k++; g.next = g.t + .42; if (a.st === 'move' && b.st === 'move' && hyp(a.x - b.x, a.z - b.z) < 1.35) { const w = Math.atan2(b.x - a.x, b.z - a.z); M.set(a, 'shove'); a.f = { a: w }; M.set(b, 'stumble'); b.T = i ? .5 : .62; b.f = { x: Math.sin(w) * (i ? 2.2 : 3.4), z: Math.cos(w) * (i ? 2.2 : 3.4), a: w + Math.PI }; M.e('shove', { p: a.id, q: b.id, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); } }
        return true;
      }
      if (!g.out) { g.out = []; const L = []; if (g.seed < C.ej) L.push(A); if (g.seed * 7.3 % 1 < C.ej2) L.push(B); for (const p of L) if (M.bench[p.team].length) { g.out.push({ p: p.id, id: M.bench[p.team].shift(), ej: 1 }); M.e('eject', { p: p.id }); } g.T1 = g.t + (g.out.length ? C.LV : .3); }
      return G.RF.leave(M, g);
    },
    // 下場的人走到場邊，換上來的人從同一個地方跑進來
    leave(M, g) { if (!g.go) { g.go = 1; M.deadSpots = {}; for (const p of M.p) { p.fc = null; M.deadSpots[p.id] = [p.x, p.z]; } for (const o of g.out) { const p = M.p[o.p]; M.deadSpots[o.p] = [(p.x < 0 ? -1 : 1) * (K.W + .45), clamp(p.z, 4, 9)]; } } if (g.t < g.T1) return true; for (const o of g.out) G.RF.swap(M, o); M.brawl = null; M.deadSpots = null; return false; },
    swap(M, o) { const p = M.p[o.p], was = p.c.id, n = M.mk(o.id, p.team, p.i); M.gone.push({ c: p.c, s: p.s, team: p.team, ej: o.ej }); if (!o.ej) M.bench[p.team].push(was); const back = M.gone.findIndex(g => !g.ej && g.c.id === o.id && g.team === p.team); if (back >= 0) n.s = M.gone.splice(back, 1)[0].s; for (const k of ['c', 'k', 'sig', 's']) p[k] = n[k]; p.mvT = -9; p.sgT = -99; p.sgN = p.zn = 0; p.en = 0; p.skt = -1; p.hot = p.tired = false; p.streak = 0; p.sta = 1; p.spam = 0; M.e('sub', { p: p.id, ej: o.ej ? 1 : 0 }); },
    // 玩家自己換人：下一次死球生效
    ask(M, pid, id) { M.subs = (M.subs || []).filter(s => s.p !== pid && s.id !== id); if (id) M.subs.push({ p: pid, id }); },
    doSubs(M) { const L = (M.subs || []).filter(s => M.bench[M.p[s.p].team].includes(s.id)); M.subs = null; if (!L.length || M.ft && L.some(s => s.p === M.ft.p)) { if (L.length) M.subs = L; return false; } for (const s of L) { const B = M.bench[M.p[s.p].team]; B.splice(B.indexOf(s.id), 1); } M.brawl = { t: 99, T1: 99 + 1.4, out: L }; return true; }
  };
}
