'use strict';
// 犯規、罰球、惡意犯規、場上衝突、驅逐、換人。只在正式比賽開啟（教學、訓練場不動）；衝突和驅逐只在打電腦時出現
{
  const K = G.K, hyp = Math.hypot, dHoop = p => hyp(p.x, p.z - K.HZ), LINE = K.HZ + 4.2;
  const C = { fin: .24, jump: .09, hard: .16, fight: .5, BR: 2.3, LV: 1.8, gap: 40, ej: 1, ej2: .55 }; // 機率都集中在這裡：封人沒封到球時吹犯規、犯規升級成惡意、惡意後起衝突、被驅逐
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
      else if (f.st === 'fly') { if (b.mode === 'net' || b.mode === 'done') { f.st = 'next'; f.t = 0; f.i++; const e0 = h.en; h.s.ftm++; M.addScore(h, 1, 'ft', hu, false); h.en = e0; M.shot = null; } else if (b.mode === 'loose' || f.t > 3) { f.st = 'next'; f.t = 0; f.i++; M.shot = null; } }
      else if (f.t > .75) { const T = M.target; if (f.i >= f.n || M.score[h.team] >= T) { M.ft = null; M.poss = f.next; if (M.finish()) return; M.next = f.next; M.deadSpots = M.spots(f.next); M.pt = M.hold; b.fly = null; if (b.mode === 'net') b.mode = 'done'; } else { f.st = 'back'; f.t = 0; f.x = b.x; f.y = b.y; f.z = b.z; b.mode = 'fly'; b.owner = null; } }
      if (f.st === 'back') { const u = Math.min(1, f.t / .5); b.x = lerp(f.x, h.x, u); b.z = lerp(f.z, h.z - .3, u); b.y = lerp(f.y, 1.2, u) + Math.sin(u * Math.PI) * 1.1; if (u >= 1) G.RF.begin(M); }
    },
    release(M, p, tr) { const f = M.ft, b = M.ball, hu = M.human[p.team] && !f.auto, a = Math.abs(tr - K.IDEAL), w = M.shotWin(p) * 1.25, q = a <= w ? 0 : a <= w + .065 ? 1 : a <= w + .14 ? 2 : 3, gold = hu && a <= K.GOLD, pr = hu ? gold ? .99 : [.96, .6 + .03 * p.c.sht, .4, .12][q] : clamp(.5 + .042 * p.c.sht, .5, .93), go = M.r() < pr; p.s.fta++; p.f.q = q; f.st = 'fly'; f.t = 0; M.shot = { p: p.id, n: 1, pr, q, c: 0, how: 'ft', go, u: hu }; const h = M.hand(p); b.x = h[0]; b.y = Math.max(b.y, h[1]); b.z = h[2]; M.launch(go, hu ? q : go ? 0 : 2, 1.15); M.e('shot', { p: p.id, q, er: tr - K.IDEAL, c: 0, n: 1, d: dHoop(p), gold, fd: 0, ft: 1 }); },

    // ---------- 衝突 ----------
    // 有起承轉合的一小段：站起來 → 走近、頂胸口 → 推一把 → 走回來一拳打中 → 對方踉蹌後回一拳，被蹲下閃過 → 隊友從後面進來隔開 → 趕出場
    // 每個人現在在演什麼放在 p.bw：k 動作、t 演了多久、q 對著誰、a 面向、v 想走的速度、acc 加速多快。動作畫在下面的 pose
    act(p, k, q) { const o = p.bw; if (o && o.k === k && o.q === q) return o; return p.bw = { k, t: 0, q, a: o ? o.a : p.yaw, v: [0, 0], acc: 12 }; },
    fight(M, dt) {
      const g = M.brawl; g.t += dt; const A = M.p[g.a], B = M.p[g.b], RF = G.RF;
      if (g.out) return RF.leave(M, g, dt); if (B.st === 'stumble' && B.t > 1.3) M.set(B, 'move');
      if (!g.L) {
        const o = t => M.team(t.team).filter(p => p !== t).sort((x, y) => hyp(x.x - t.x, x.z - t.z) - hyp(y.x - t.x, y.z - t.z)); g.L = [A, B, ...o(A), ...o(B)]; g.s = B.x >= A.x ? 1 : -1; g.T = null; g.cx = clamp((A.x + B.x) / 2, -4.2, 4.2); g.cz = clamp((A.z + B.z) / 2, 3.2, 8); g.u = [0, 0]; // s：B 站在 A 的哪一邊，兩個人左右對站，鏡頭才看得清楚
        M.deadSpots = {}; for (const p of M.p) M.deadSpots[p.id] = [p.x, p.z]; M.e('brawl', { p: A.id, q: B.id });
      }
      const [, , a1, a2, b1, b2] = g.L, c = g.s; if (g.T == null && B.st === 'move') g.T = g.t; const T = g.T == null ? -1 : g.t - g.T;
      for (const p of g.L) if (p.bw) p.bw.t += dt;
      const go = (p, x, z, v, acc) => { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), k = d < .03 ? 0 : Math.min(v, d * 4.2) / d, w = p.bw; w.v = [dx * k, dz * k]; w.acc = acc || 11; return d; }, see = (p, q) => { p.bw.a = Math.atan2(q.x - p.x, q.z - p.z); };
      // 推人：手碰到的那一刻（.2 秒）對方才開始退
      const shove = (p, q, i, v) => { const t = p.bw && p.bw.k === 'shove' ? p.bw.t : 0; RF.act(p, 'shove', q); see(p, q); go(p, q.x - Math.sign(q.x - p.x) * .5, q.z, t < .3 ? 1.7 : .5, 16); if (t >= .2 && !(g.hit > i)) { g.hit = i + 1; RF.act(q, 'hit', p); q.bw.t = 0; q.bw.d = [Math.sin(p.bw.a) * v, Math.cos(p.bw.a) * v]; q.vx += q.bw.d[0] * .5; q.vz += q.bw.d[1] * .5; M.e('shove', { p: p.id, q: q.id, x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }); } };
      // 揮拳：.26 秒打到臉。miss 是對方蹲下閃過
      const punch = (p, q, miss) => { const t = p.bw && p.bw.k === 'punch' ? p.bw.t : 0; RF.act(p, 'punch', q); p.bw.miss = miss; if (t < .3) see(p, q); go(p, q.x - Math.sign(q.x - p.x) * (miss ? .92 : .8), q.z, t < .27 ? 2.2 : .3, 18); if (miss) { if (t >= .06 && q.bw.k !== 'duck') { RF.act(q, 'duck', p); q.bw.t = 0; M.e('punch', { p: p.id, q: q.id, miss: 1 }); } } else if (t >= .26 && !(g.hit > 1)) { g.hit = 2; RF.act(q, 'slug', p); q.bw.t = 0; const s = Math.sin(p.bw.a), o = Math.cos(p.bw.a); q.bw.d = [s * 3.1 + o * .5, o * 3.1 - s * .5]; q.vx += q.bw.d[0] * .4; q.vz += q.bw.d[1] * .4; M.e('punch', { p: p.id, q: q.id, x: q.x - s * .12, y: 1.5 * G.vh(q.c.h) / 1.79, z: q.z - o * .12 }); } };
      const hit = p => { const w = p.bw, k = Math.exp(-w.t * 3.4); w.v = [w.d[0] * k, w.d[1] * k]; w.acc = 34; see(p, w.q); return w.t > (w.k === 'slug' ? .95 : .72); }, guard = (p, q, x, z, v) => { RF.act(p, 'guard', q); go(p, x, z, v); see(p, q); }, face = (p, q, x, z, v) => { RF.act(p, 'face', q); go(p, x, z, v); see(p, q); }, busy = p => p.bw && (p.bw.k === 'hit' && p.bw.t <= .72 || p.bw.k === 'slug' && p.bw.t <= .95 || p.bw.k === 'shove' && p.bw.t < .62 || p.bw.k === 'punch' && p.bw.t < .66 || p.bw.k === 'duck' && p.bw.t < .7);
      const E = g.E == null ? -1 : g.t - g.E, pull = E > .25, back = pull ? clamp((E - .45) * .4, 0, .5) : 0; // E：拳都揮完以後過了多久。 // 隔開以後兩邊慢慢往外退
      if (T < 0) { face(A, B, g.cx - c * .55, g.cz, 1); if (B.st !== 'move') B.bw = null; }
      else {
        if (T > 1.15 && !g.k) { g.k = 1; } if (g.k === 1) { shove(B, A, 0, 2.7); if (B.bw.t > .6) g.k = 2; } else if (g.k === 2 && T > 2.15) g.k = 3; if (g.k === 3) { if (busy(A)) ; else if (Math.abs(A.x - B.x) > 1.14 || Math.abs(A.x - B.x) < .8) guard(A, B, B.x - c * 1, B.z, 2.6); else g.k = 4; } if (g.k === 4) { punch(A, B, 0); if (A.bw.t > .66) g.k = 5; } if (g.k === 5) { if (busy(B)) ; else if (Math.abs(A.x - B.x) > 1.2) guard(B, A, A.x + c * 1.05, A.z, 3); else g.k = 6; } if (g.k === 6) { punch(B, A, 1); if (B.bw.t > .6) { g.k = 7; g.E = g.t; } }
        for (const [p, q, sd] of [[A, B, -c], [B, A, c]]) {
          if (p.bw && (p.bw.k === 'hit' || p.bw.k === 'slug')) { if (!hit(p)) continue; } if (p.bw && p.bw.k === 'duck' && p.bw.t < .7) { go(p, p.x + sd * .5, p.z, p.bw.t > .3 ? 1.3 : .3, 10); see(p, q); continue; } if (busy(p) || p === A && g.k === 3 || p === B && g.k === 5) continue;
          if (pull) { RF.act(p, 'held', q); if (p.bw.x == null) { p.bw.x = p.x; p.bw.z = p.z; } go(p, g.cx + sd * (1.05 + back), lerp(p.bw.z, g.cz, .5), .8, 6); see(p, q); }
          else if (!g.k) face(p, q, g.cx + sd * .3, g.cz, 1.9); else if (g.k < 3) face(p, q, p === B ? p.x : g.cx + sd * 1.05, g.cz, .8); else guard(p, q, E >= 0 ? p.x + sd * .5 : p.x, g.cz, E >= 0 ? 1.3 : .6);
        }
      }
      // 隊友：先靠過來站在後面勸，第二拳揮完馬上插進中間，雙手抵住自己人的胸口
      for (const [p, w, sd, near] of [[a1, A, -c, 1], [b1, B, c, 1], [a2, A, -c, 0], [b2, B, c, 0]]) {
        if (T < .25) { RF.act(p, 'calm', w); go(p, p.x, p.z, 1); see(p, w); continue; }
        if (near && (g.k >= 7 || g.k === 6 && B.bw.t > .42)) { RF.act(p, 'hold', w); const d = go(p, w.x - sd * (.6 + .05 * (p.c.big + w.c.big) / 5), w.z - .02, 4.6, 24); p.bw.on = d < .3 && E < C.BR - .55; /* 散場前先把手放下 */ see(p, w); if (hyp(w.x - p.x, w.z - p.z) < .56) p.bw.v[0] -= sd * .4; }
        else { RF.act(p, 'calm', w); const o = p.x - g.cx, front = p.z > g.cz - 1 && o * sd < 1.2; /* 要換邊的人從後面繞，不擋鏡頭 */ if (front) go(p, g.cx + (o < 0 ? -1 : 1) * Math.max(1.5, Math.abs(o)), g.cz - 1.7, 3.6, 12); else go(p, g.cx + sd * (near ? 1.35 : 2.35), g.cz - (near ? 1.5 : .9), 3.6, 12); see(p, w); }
      }
      if (E < C.BR && T < 12) return true;
      g.out = []; const L = []; if (g.seed < C.ej) L.push(A); if (g.seed * 7.3 % 1 < C.ej2) L.push(B); for (const p of L) if (M.bench[p.team].length) { g.out.push({ p: p.id, id: M.bench[p.team].shift(), ej: 1 }); M.e('eject', { p: p.id }); } g.T1 = g.t + (g.out.length ? C.LV : .5); return RF.leave(M, g);
    },
    // 衝突的動作。o 是 baller.js 給的工具：g 設角度、a 加角度、run 走路的腿、squat 蹲。hand＝手要碰到對方胸口的程度
    pose(s, b, o) {
      const { g, a, run, squat, t, v } = o, S = Math.sin, sat = x => clamp(x, 0, 1), up = (x, y, u) => smooth(sat((u - x) / (y - x))), q = b.q, dh = q ? (G.vh(q.c.h) - G.vh(o.c.h)) : 0, look = clamp(-dh * 55, -26, 26), n = o.h * 9, w1 = S(t * 2.3 + n), w2 = S(t * 1.35 + n * 2); let hand = 0, one = 0, fist = 0, bl = .16; run(true);
      if (b.k === 'face') { /* 挺胸、肩膀打開、手垂在身體兩側微微往外，重心左右換 */ squat(.1); g('ltz', 8); g('rtz', 8); a('hz', 1.6 * w2); a('cz', -1.4 * w2); a('sx', -6 + w1); g('cx', -7 + 1.5 * w1); g('nx', 9 + look + 2 * w1); g('nz', 3 * w2); const e = o.lead * w2 > .35 ? sat((o.lead * w2 - .35) * 2.4) : 0; for (const k of ['l', 'r']) { a(k + 'ax', -7); g(k + 'az', 21 + 2 * w1); g(k + 'f', 30); } g('rax', lerp(-7, 44, e)); g('rf', lerp(30, 66 + 12 * S(t * 7), e)); g('raz', lerp(21, 27, e)); g('rw', -26 * e); }
      else if (b.k === 'shove') { const w = up(0, .13, b.t) * (1 - up(.13, .22, b.t)), e = up(.12, .23, b.t) * (1 - up(.33, .6, b.t)), L = o.lead > 0 ? 'l' : 'r', K = L === 'l' ? 'r' : 'l'; squat(.12 + .16 * w + .12 * e); a('sx', -5 * w + 13 * e); g('cx', -6 * w + 9 * e); a('hx', 5 * e); g('nx', 4 + look * .7 - 12 * e); a(L + 't', 22 * e); a(L + 'k', 8 * e); a(K + 't', -16 * e); a(K + 'a', 14 * e); g('ltz', 7); g('rtz', 7); for (const k of ['l', 'r']) { g(k + 'ax', 24 + 14 * w + 62 * e); g(k + 'az', 20 - 12 * e); g(k + 'f', 62 + 58 * w - 48 * e); g(k + 'w', -20 - 34 * e); } hand = up(.12, .2, b.t) * (1 - up(.27, .36, b.t)); bl = .08; }
      else if (b.k === 'hit') { /* 胸口先被推開、頭和手慢半拍往前甩，再壓低穩住 */ const h = up(0, .07, b.t) * (1 - up(.12, .42, b.t)), r = up(.12, .3, b.t) * (1 - up(.45, .85, b.t)); squat(.08 + .3 * r); a('hx', -7 * h + 5 * r); a('sx', -11 * h + 7 * r); g('cx', -12 * h + 4 * r); g('nx', 17 * h + look * .5 - 4 * r); a('cr', 7 * o.lead * h); g('ltz', 8 + 5 * r); g('rtz', 8 + 5 * r); g('lax', 6 + 40 * h + 22 * r); g('rax', 2 + 34 * h + 14 * r); g('laz', 20 + 14 * h + 28 * r); g('raz', 20 + 18 * h + 32 * r); g('lf', 34 + 14 * h); g('rf', 34 + 20 * h); bl = .06; }
      else if (b.k === 'guard') { /* 握拳護臉，腳下輕輕彈 */ const j = S(t * 7 + n); squat(.2 + .03 * j); a('lt', 9); a('rt', -7); g('ltz', 9); g('rtz', 9); g('cr', -14); g('cx', 5); g('nx', 5 + look * .7); g('nr', 12); g('lax', 58 + 3 * j); g('laz', 13); g('lf', 104); g('rax', 40 - 3 * j); g('raz', 17); g('rf', 124); fist = 1; bl = .16; }
      else if (b.k === 'punch') { /* 肩膀先往後轉 → 腰帶著手臂甩出去 → 甩過頭再收回來 */ const w = up(0, .15, b.t) * (1 - up(.16, .25, b.t)), e = up(.16, .27, b.t) * (1 - up(.4, .66, b.t)), f = up(.27, .4, b.t) * (1 - up(.44, .66, b.t)); squat(.2 + .08 * w + .08 * e); a('lt', 9 + 16 * e); a('rt', -7 - 14 * e); a('ra', 18 * e); g('ltz', 9); g('rtz', 9); a('hr', -12 * w + 20 * e + 6 * f); g('sr', -9 * w + 11 * e + 4 * f); g('cr', -26 * w + 28 * e + 10 * f); a('hx', 7 * e); g('cx', 5 + 6 * e + 4 * f); a('cz', 5 * e); g('nx', 4 + look * .6); g('nr', 34 * w - 40 * e - 10 * f); g('lax', 58 - 10 * e); g('laz', 13); g('lf', 104 + 10 * e); g('rax', 40 - 14 * w + 46 * e); g('raz', 17 + 34 * w + 26 * e); g('rf', 124 - 26 * w - 86 * e); one = up(.17, .24, b.t) * (1 - up(.38, .48, b.t)); fist = 1; bl = .05; }
      else if (b.k === 'slug') { /* 頭先被打歪，肩膀和腰慢一拍跟著轉，然後腿軟、壓低穩住、手摸臉 */ const h = up(0, .06, b.t) * (1 - up(.16, .5, b.t)), k = up(.04, .16, b.t) * (1 - up(.3, .7, b.t)), r = up(.14, .36, b.t) * (1 - up(.62, 1, b.t)), m = up(.3, .5, b.t) * (1 - up(.74, 1, b.t)); squat(.1 + .42 * r); g('nr', -46 * h - 8 * r); g('nz', 15 * h); g('nx', -14 * h + 16 * r); g('cr', -26 * k); g('sr', -10 * k); a('hr', -14 * k); g('cx', -10 * k + 9 * r); a('sx', -7 * k + 9 * r); a('cz', 7 * k); g('ltz', 10 + 6 * r); g('rtz', 10 + 4 * r); g('lax', lerp(8 + 30 * k, 74, m)); g('laz', lerp(24 + 26 * k, 14, m)); g('lf', lerp(38, 128, m)); g('rax', 4 + 26 * k + 10 * r); g('raz', 22 + 34 * k + 20 * r); g('rf', 30 + 16 * r); bl = .05; }
      else if (b.k === 'duck') { /* 蹲下讓拳頭從頭上過去，眼睛還是看著對方 */ const d = up(.02, .2, b.t) * (1 - up(.36, .66, b.t)), j = up(.2, .45, b.t) * (1 - up(.45, .7, b.t)); squat(.2 + .6 * d); a('hx', 14 * d); a('sx', 12 * d); g('cx', 5 + 8 * d); g('cz', 13 * d - 12 * j); g('nx', 5 - 26 * d + look * .5); g('ltz', 9 + 8 * d); g('rtz', 9 + 8 * d); g('lax', 58 + 12 * d); g('laz', 13); g('lf', 104 + 14 * d); g('rax', 40 + 24 * d); g('raz', 17); g('rf', 124); fist = 1; bl = .06; }
      else if (b.k === 'hold') { squat(.2); a('hx', 2); a('sx', 2); g('nx', -4 + look * .6); g('ltz', 9); g('rtz', 9); g('nr', 10 * w2); const e = b.on || b.t < .6 ? 1 : 0; for (const k of ['l', 'r']) { g(k + 'ax', lerp(2, 66, e)); g(k + 'az', 13); g(k + 'f', lerp(28, 42, e)); g(k + 'w', -42 * e); } hand = b.on ? up(0, .2, b.t) : 0; bl = .14; }
      else if (b.k === 'held') { /* 被擋住還想往前：上身越過隊友，一手指著對方 */ const p = sat(.5 + 1.4 * S(t * 1.9 + n)) * (1 - up(1.1, 1.6, b.t)), j = S(t * 8.5), z = up(1, 1.6, b.t), k = o.lead > 0 ? 'r' : 'l', m = k === 'r' ? 'l' : 'r'; squat(.12); a('hx', 5 * (1 - z)); a('sx', 5 * (1 - z) + 1.5 * w1); g('nx', 6 - 6 * z + look * .4 + 2 * j * p); g('ltz', 9); g('rtz', 9); g(k + 'ax', lerp(4, 98 + 5 * j, p)); g(k + 'az', lerp(26, 16, p)); g(k + 'f', lerp(34, 14 - 5 * j, p)); g(m + 'ax', 6); g(m + 'az', 28 + 3 * w1); g(m + 'f', 36); }
      else if (b.k === 'off') { a('sx', 8); g('nx', 20 + 3 * w2); g('nr', 26 * sat(S(t * 1.7 + n) * 3 - 1.6)); bl = .3; }
      else if (b.k === 'watch') { squat(.12); g('ltz', 8); g('rtz', 8); a('hz', 1.4 * w2); a('sx', 1 + w1 * .6); for (const k of ['l', 'r']) { a(k + 'ax', 2); g(k + 'az', 13); g(k + 'f', 26); } bl = .35; }
      else { /* calm：手掌朝下，慢慢往下壓，叫大家冷靜 */ const e = v > 1.6 ? .35 : 1, y = S(t * 4.2 + n); squat(.12); g('ltz', 8); g('rtz', 8); a('nx', 2 + look * .3); for (const k of ['l', 'r']) { a(k + 'ax', (40 + 7 * y) * e); g(k + 'az', 12 + 16 * e); g(k + 'f', 40); g(k + 'w', -30 * e); } bl = .2; }
      return { hand, one, fist, bl };
    },
    // 下場的人走到場邊，換上來的人從同一個地方跑進來
    leave(M, g, dt = 0) { if (!g.go) { g.go = 1; M.deadSpots = {}; for (const p of M.p) { M.deadSpots[p.id] = [p.x, p.z]; } for (const o of g.out) { const p = M.p[o.p]; M.deadSpots[o.p] = [(p.x < 0 ? -1 : 1) * (K.W + .45), clamp(p.z, 4, 9)]; } if (g.L) g.sp = Math.max(...g.out.map(o => hyp(M.deadSpots[o.p][0] - M.p[o.p].x, M.deadSpots[o.p][1] - M.p[o.p].z)), 0) / 2; }
      if (g.L) { /* 起衝突散場：被趕出場的人低頭走出去，其他人放下手看著他 */ const ej = g.out[0] && M.p[g.out[0].p]; for (const p of g.L) { if (p.bw) p.bw.t += dt; if (g.out.some(o => o.p === p.id)) { const s = M.deadSpots[p.id], dx = s[0] - p.x, dz = s[1] - p.z, d = hyp(dx, dz), v = Math.min(clamp(g.sp, 1.6, 4.6), d * 3); G.RF.act(p, 'off', null); p.bw.v = d > .05 ? [dx / d * v, dz / d * v] : [0, 0]; p.bw.acc = 8; if (d > .3) p.bw.a = Math.atan2(dx, dz); } else { G.RF.act(p, 'watch', null); if (ej) p.bw.a = Math.atan2(ej.x - p.x, ej.z - p.z); p.bw.v = [0, 0]; } } }
      if (g.t < g.T1) return true; for (const p of M.p) p.bw = null; for (const o of g.out) G.RF.swap(M, o); M.brawl = null; M.deadSpots = null; return false; },
    swap(M, o) { const p = M.p[o.p], was = p.c.id, n = M.mk(o.id, p.team, p.i); M.gone.push({ c: p.c, s: p.s, team: p.team, ej: o.ej }); if (!o.ej) M.bench[p.team].push(was); const back = M.gone.findIndex(g => !g.ej && g.c.id === o.id && g.team === p.team); if (back >= 0) n.s = M.gone.splice(back, 1)[0].s; for (const k of ['c', 'k', 'sig', 's']) p[k] = n[k]; p.mvT = -9; p.sgT = -99; p.sgN = p.zn = 0; p.en = 0; p.skt = -1; p.hot = p.tired = false; p.streak = 0; p.sta = 1; p.spam = 0; M.e('sub', { p: p.id, ej: o.ej ? 1 : 0 }); },
    // 玩家自己換人：下一次死球生效
    ask(M, pid, id) { M.subs = (M.subs || []).filter(s => s.p !== pid && s.id !== id); if (id) M.subs.push({ p: pid, id }); },
    doSubs(M) { const L = (M.subs || []).filter(s => M.bench[M.p[s.p].team].includes(s.id)); M.subs = null; if (!L.length || M.ft && L.some(s => s.p === M.ft.p)) { if (L.length) M.subs = L; return false; } for (const s of L) { const B = M.bench[M.p[s.p].team]; B.splice(B.indexOf(s.id), 1); } M.brawl = { t: 99, T1: 99 + 1.4, out: L }; return true; }
  };
}
