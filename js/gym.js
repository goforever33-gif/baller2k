'use strict';
// 訓練場：自己決定誰上場、幾個人、對手怎麼打、技能怎麼用。不計勝敗、不影響成就，沒解鎖的角色也能試，只有隱藏角色要先解鎖。
{
  const K = G.K, SIDE = { 1: [-8.7, 5.2], 2: [-8.7, 6.7], 3: [8.7, 3.7], 4: [8.7, 5.2], 5: [8.7, 6.7] }; // 不上場的人站在場邊看
  // 設定：part o 進攻 d 防守；size 1 自己練 2 一對一 3 三對三；act 對手 0 站著 1 輕鬆守 2 認真打；sk 技能 0 無限放 1 要集氣 2 關掉
  G.gymCfg = (d, team) => {
    d = d && typeof d === 'object' ? d : {}; const pick = (v, L, z) => L.includes(v) ? v : z, ok = t => Array.isArray(t) && t.length === 3 && new Set(t).size === 3 && t.every(i => G.ROSTER.some(c => c.id === i)), c = { mine: ok(d.mine) ? d.mine.slice() : team.slice(), foes: ok(d.foes) ? d.foes.slice() : G.TEAMS[1].ids.slice(), part: pick(d.part, ['o', 'd'], 'o'), size: pick(d.size, [1, 2, 3], 3), act: pick(d.act, [0, 1, 2], 0), sk: pick(d.sk, [0, 1, 2], 0), sta: d.sta !== false, slow: !!d.slow };
    if (c.part === 'd' && c.size === 1) c.size = 2; return c;
  };

  class Gym {
    constructor(M, c) { this.M = M; this.c = c; this.held = 0; this.lost = 0; M.first = t => t === 0 ? 0 : c.size === 2 ? 3 : G.Match.prototype.first.call(M, t); this.apply(); }
    apply() { const o = this.M.o, c = this.c, d = c.part === 'd'; o.gym = true; o.free = c.sk === 0; o.still = !d && c.act === 0; o.soft = !d && c.act === 1; o.solo = c.size < 3; o.out = c.size === 3 ? [] : c.size === 2 ? [1, 2, 4, 5] : [1, 2, 3, 4, 5]; for (const p of this.M.p) { p.en = 0; p.skt = -1; p.hot = false; p.streak = 0; } this.clear(); this.reset(); }
    clear() { this.held = this.lost = 0; for (const p of this.M.p) for (const k in p.s) p.s[k] = 0; }
    // 直接換掉場上的角色，數值一起換
    swap(p, id) { const n = this.M.mk(id, p.team, p.i); p.c = n.c; p.k = n.k; p.sig = n.sig; p.mvT = -9; p.sgT = -99; p.sgN = p.zn = 0; p.en = 0; p.skt = -1; p.hot = false; p.streak = 0; }
    sync() { const c = this.c; this.M.p.forEach(p => { const id = (p.team ? c.foes : c.mine)[p.i]; if (p.c.id !== id) this.swap(p, id); }); }
    // 讓 a 去守 h：和原本守 h 的人換位子
    pair(a, h) { const M = this.M, b = M.team(a.team).find(q => M.mark[q.id] === h.id); if (!b || b === a) return; for (const k of ['x', 'z']) { const v = a[k]; a[k] = b[k]; b[k] = v; } const m = M.mark[a.id]; M.mark[a.id] = M.mark[b.id]; M.mark[b.id] = m; for (const q of [a, b]) { q.ai.px = q.x; q.ai.pz = q.z; } }
    reset() {
      const M = this.M, c = this.c, d = c.part === 'd', b = M.ball; this.back = 0; this.wait = 0; this.loose = 0; for (const p of M.p) { M.set(p, 'move'); Object.assign(p, { y: 0, vx: 0, vz: 0, vy: 0, f: null, hoff: 0, cd: 0, scd: 0, jcd: 0, spam: 0 }); p.ai.jumpAt = -1; } M.pre = [null, null]; M.callT = [-9, -9]; M.pk = M.pkr = null; M.pkT = [-9, -9]; b.oop = b.rim = false; b.vx = b.vy = b.vz = 0; M.start(d ? 1 : 0);
      if (d && c.size === 2) { const h = M.p[3], q = M.p[0]; M.starter = b.owner = h; h.got = M.t; h.dph = 0; Object.assign(h, { x: 0, z: 9.5 }); Object.assign(q, { x: 0, z: 7.8 }); for (const v of [h, q]) { v.ai.px = v.x; v.ai.pz = v.z; } M.ctl[0] = 0; } else if (d) { this.pair(M.p[0], M.starter); M.ctl[0] = 0; } else if (c.size === 2) this.pair(M.p[3], M.p[0]); this.pin(); }
    pin() { const M = this.M; for (const i of M.o.out) { const p = M.p[i], s = SIDE[i]; p.x = s[0]; p.z = s[1]; p.vx = p.vz = 0; } if (M.o.solo) { M.mark = [3, 4, 5, 0, 1, 2]; M.markT = 1; } }
    // 送進比賽前先處理輸入：沒有隊友在場就不能傳球；慢動作時改看畫面裡蓄力多久
    input(a) { if (!a) return a; const s = this.M.o.solo; this.noPass = s && (a.ps || a.oo || a.pk) && this.c.part === 'o'; return s || this.c.slow ? Object.assign({}, a, s ? { ps: 0, oo: 0, pk: 0 } : null, this.c.slow ? { dur: 0 } : null) : a; }
    give() { const M = this.M, b = M.ball, p = M.p[0]; Object.assign(b, { mode: 'held', owner: p, fly: null, re: true, last: 0, oop: false, rim: false, t: 0 }); p.got = M.t; p.dph = 0; p.assist = 0; M.shot = M.lastPass = null; M.passN = 0; M.poss = 0; M.ctl[0] = 0; M.phase = 'live'; for (const q of M.p) { q.ai.n = 0; q.ai.cut = 0; } this.back = 0; this.loose = 0; M.e('grab', { p: 0 }); }
    step(dt) {
      const M = this.M, c = this.c, b = M.ball, d = c.part === 'd'; M.time = 1e6; M.score[0] = M.score[1] = M.fouls[0] = M.fouls[1] = M.habit[0] = M.habit[1] = 0; this.pin();
      for (const p of M.p) { if (c.sk === 2) p.en = 0; else if (c.sk === 0 && p.team === 0 && !M.o.out.includes(p.id)) p.en = 1; if (c.sta && p.team === 0) { p.sta = 1; p.tired = false; } }
      if (d) { // 防守：進球、守住都重新站位
        if (this.wait > 0) { this.wait -= dt; if (M.phase === 'dead') M.hold = 1e9; if (this.wait <= 0) this.reset(); return null; }
        if (M.phase === 'dead') { M.hold = 1e9; this.wait = 1; if (M.why === 'clock') { this.held++; return 'hold'; } } else if (M.phase === 'live' && M.poss === 0 && b.mode === 'held') { this.wait = 1; this.held++; return 'hold'; } return null;
      }
      M.clock = K.CLOCK; M.cleared = true; const p = M.p[0];
      if (!this.back) { // 進攻：球離開我方就自動送回手上，人留在原地
        this.loose = b.mode === 'loose' && M.o.solo ? this.loose + dt : 0; if (M.phase === 'dead') { M.phase = 'live'; M.poss = 0; this.back = .7; if (b.mode !== 'net') { if (b.mode === 'held' && b.owner === p) return this.give(), null; b.mode = 'done'; b.owner = null; } } else if (M.phase === 'live' && M.poss === 1 && b.mode === 'held') { M.poss = 0; b.mode = 'done'; b.owner = null; this.back = .3; } else if (this.loose > 1.1) { b.mode = 'done'; this.back = .01; } if (!this.back) return null; M.ctl[0] = 0;
      }
      M.phase = 'live'; M.poss = 0; if (b.mode !== 'fly') { this.back -= dt; if (this.back <= 0) { this.back = .01; if (p.st === 'move') { b.fly = { t: 0, x: b.x, y: b.y, z: b.z }; b.mode = 'fly'; } } return null; }
      const f = b.fly; f.t += dt; const u = Math.min(1, f.t / .4); b.x = lerp(f.x, p.x, u); b.z = lerp(f.z, p.z - .3, u); b.y = lerp(f.y, 1.2, u) + Math.sin(u * Math.PI) * 1.1; if (u >= 1 && p.st === 'move') this.give(); return null;
    }
    ev(e) { if (e.k === 'score' && this.c.part === 'd' && this.M.p[e.p].team === 1) this.lost++; }
    get tally() { if (this.c.part === 'd') return [`${this.held}/${this.held + this.lost}`, '守住']; let m = 0, a = 0; for (const p of this.M.team(0)) { m += p.s.fgm; a += p.s.fga; } return [`${m}/${a}`, a ? `投進 ${Math.round(m / a * 100)}%` : '投進']; }
  }
  G.Gym = Gym;

  // 看設定和角色給一句提醒
  G.gymTip = (c, ch, slot, lockTxt) => {
    const k = ch.sk, mine = slot < 3; if (mine && lockTxt) return `${ch.name} 還沒解鎖，訓練場可以先試。${lockTxt}就能帶上場比賽。`; if (!mine || c.sk === 2) return c.part === 'd' ? '防守練習時，對手會認真進攻。守住或被進球都會自動重來。' : '進攻練習時，球會自動回到你手上。';
    if (k.side === 'd' && c.part === 'o') return `${k.n}是防守技能，「練習」改成防守才看得出效果。`; if (k.side === 'o' && c.part === 'd') return `${k.n}是進攻技能，「練習」改成進攻才看得出效果。`; if (k.id === 'quake' && c.part === 'd') return `${k.n}要拿著球才能放，「練習」要改成進攻。`; if (['quake', 'gale', 'dozer', 'erupt', 'glacier'].includes(k.id) && c.size === 1) return `${k.n}要有對手在旁邊才看得出效果，「人數」改成一對一。`; if (['unite', 'hawk'].includes(k.id) && c.size < 3) return `${k.n}是幫隊友的，「人數」改成三對三最清楚。`; if (['calm', 'lunar'].includes(k.id)) return `放完${k.n}再投，看時機條的綠色區變寬多少。`.replace('看時機條的綠色區變寬多少', k.id === 'calm' ? '看時機條的綠色區變寬多少' : '站很遠也試試看'); return c.part === 'd' ? '守住或被進球都會自動重來。' : '進攻練習時，球會自動回到你手上。';
  };
}
