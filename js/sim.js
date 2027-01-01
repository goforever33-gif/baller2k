'use strict';
// 比賽核心：規則、球員動作、球的物理。完全不碰畫面，所以能快速模擬很多場，也能給線上對戰的房主用。
// 座標：籃框在 z=1.575，x 往右、z 往中線。底線 z=0，中線 z=12。單位公尺、秒。
{
  const K = G.K = { W: 7.5, L: 12, HZ: 1.575, HY: 3.05, RR: .2286, BR: .12, ARC: 6.75, CX: 6.6, BZ: 1.2, BW: .9, BY0: 2.9, BY1: 3.95, GR: 9.81, CLOCK: 12, TAP: .13, IDEAL: .55, GOLD: .01, LATE: .8, PRE: .2 }; // PRE：球還在飛就按住，先蓄到這裡等球到手
  const hyp = Math.hypot, dist = (a, b) => hyp(a.x - b.x, a.z - b.z), dHoop = p => hyp(p.x, p.z - K.HZ);
  K.three = (x, z) => Math.abs(x) >= K.CX && z < 2.99 || hyp(x, z - K.HZ) > K.ARC;
  const DK = G.DK = [['單手灌籃'], ['雙手灌籃'], ['轉一圈灌籃'], , , , , ['戰斧劈扣', .6, .2], ['大風車灌籃', .74, .32], ['胯下換手灌籃', .84, .42]]; // 舊款式名字（線上對戰的舊版本用）；新的在 dunk.js
  // 空接：UP 起跳到抓到球、TOP 起跳到最高點、HOLD 抓到球到砸進框、PK 比砸框時多跳多高。style 3 單手摘球、4 雙手爆扣，兩種的時間一樣，線上對戰的客人只靠 style 和這幾個數字重現動作
  const OO = K.OO = { UP: .42, TOP: .36, HOLD: .26, PK: .22 };
  // 拉桿：DNK 灌籃到這個數字就一定拉桿扣；TP 起跳到最高點、WL/WD 上籃／灌籃在空中多久、PK 比平常多跳多高；A 前段先把球舉給人看、B 之後從另一邊伸出去。style 5 拉桿扣、6 拉桿上籃
  const DC = K.DC = { DNK: 7, TP: .42, WL: .66, WD: .68, PK: .22, A: .18, B: .56 };
  const SW = K.SW = { T: .055, F: .2 }; // 火鍋：手貼著球多久、拍完手往下揮多久
  const JG = 10.6, jumpV = h => Math.sqrt(2 * JG * h);

  // 五種難度：對手的反應、投籃時機分布（完美／不錯／普通／失手）、協防、起跳、抄截、判斷
  const LV = G.LV = [
    { win: .062, opp: { spd: .95, react: .30, q: [.10, .45, .28, .17], help: .66, jump: .60, bite: .4, stl: .58, blk: .73, think: .45, wis: .6, sm: .4 } },
    { win: .050, opp: { spd: 1.0, react: .18, q: [.24, .47, .19, .10], help: .92, jump: .82, bite: .23, stl: .9, blk: .93, think: .31, wis: .88, sm: .7 } },
    { win: .044, opp: { spd: 1.01, react: .13, q: [.36, .43, .14, .07], help: .96, jump: .87, bite: .16, stl: 1, blk: .97, think: .27, wis: .96, sm: .9 } },
    { win: .040, opp: { spd: 1.03, react: .10, q: [.48, .39, .10, .03], help: .98, jump: .92, bite: .11, stl: 1.1, blk: 1.02, think: .23, wis: 1, sm: 1.1 } },
    { win: .038, opp: { spd: 1.07, react: .07, q: [.64, .31, .04, .01], help: 1, jump: .96, bite: .05, stl: 1.22, blk: 1.12, think: .18, wis: 1.04, sm: 1.3 } }
  ];
  const MATE = { spd: 1, react: .24, q: [.14, .5, .25, .11], help: .8, jump: .7, bite: .3, stl: .6, blk: .85, think: .36, wis: .8 };

  const HG = ['', 'one', 'drop', 'swing', 'pull'], OATH = G.OATH = { T: 6, T0: 4, b: 1.12, c: .55 };
  const blankIn = () => ({ dg: 0, x: 0, z: 0, spr: 0, sh: 0, fd: 0, ps: 0, mv: 0, oo: 0, pk: 0, sk: 0, sg: 0, to: -1 });
  const GAIN = { score: .22, assist: .18, steal: .28, block: .28, reb: .14 }, CHARGE = [.65, .95, 1.12, 1.27, 1.42]; // 技能集氣：做到這些事加多少；電腦對手依難度集得慢一點

  // 花式運球：v 速度、T 多長、go 多快能接投籃、ch 晃倒機率、risk 被抄的風險、flip 換手、face 面向籃框、step 拉開距離的步法
  const MV = G.MV = {
    cross: { n: '變向', v: 6.3, T: .3, go: .3, cd: 1.15, sta: .12, spam: 1, ch: .16, risk: .12, flip: 1 },
    leg: { n: '跨下', v: 0, T: .34, go: .3, cd: .42, sta: .05, spam: .4, ch: .05, risk: 0, flip: 1, face: 1 },
    side: { n: '側併步', v: 6.4, T: .36, go: .26, cd: 1.15, sta: .12, spam: 1, ch: .1, risk: .06, face: 1, step: 1 },
    back: { n: '後撤步', v: 6.2, T: .38, go: .28, cd: 1.15, sta: .12, spam: 1, ch: .1, risk: 0, face: 1, step: 1 },
    spin: { n: '轉身', v: 5.8, T: .42, go: .4, cd: 1.15, sta: .14, spam: 1, ch: .2, risk: .02, flip: 1 },
    // 專屬運球：1 秒內連按兩次，第二下變成這個人自己的招。連線靠順序編號，新的一律加在最後面
    ghost: { n: '浮光殘影', v: 5.8, T: .4, go: .3, cd: 1.15, sta: .2, spam: 1, ch: 0, risk: 0, flip: 1, face: 1, step: 1, c: '#ff9af0' },
    nspin: { n: '星河迴旋', v: 6.3, T: .38, go: .38, cd: 1.15, sta: .22, spam: 1, ch: 0, risk: .02, flip: 1, c: '#ffe08a' },
    fpass: { n: '假傳真切', v: 1.5, T: .36, go: .3, cd: 1.15, sta: .14, spam: 1, ch: 0, risk: 0, face: 1, c: '#8affc4' },
    bhand: { n: '暗潮渡舟', v: 5.6, T: .32, go: .32, cd: 1.15, sta: .14, spam: 1, ch: 0, risk: 0, flip: 1, c: '#ffd24a' },
    whirl: { n: '旋風轉身', v: 2.6, T: .44, go: .4, cd: 1.15, sta: .1, spam: 1, ch: 0, risk: 0, flip: 1, step: 1, c: '#1cb4ff' },
    zigs: { n: '三折電光', v: 6.8, T: .22, go: .22, cd: .5, sta: .09, spam: .5, ch: 0, risk: 0, flip: 1, c: '#ffe04a' },
    lstop: { n: '落葉急停', v: 5.6, T: .36, go: .24, cd: 1.15, sta: .16, spam: 1, ch: 0, risk: 0, face: 1, step: 1, c: '#ff8a3a' },
    moonb: { n: '月步後撤', v: 6, T: .62, go: .5, cd: 1.15, sta: .2, spam: 1, ch: 0, risk: 0, face: 1, step: 1, c: '#7f8cff' }
  };
  const SIG = G.SIG = { echo: 'ghost', nova: 'nspin', lane: 'fpass', sea: 'bhand', storm: 'whirl', bolt: 'zigs', moon: 'moonb' }, SG = G.SG = /* 量過：第一次用每次多賺約 0.13 分 */ { cd: 5, ghost: .55, nova: .7, fool: .55, seal: .75, blk: .6, fin: 4.6,
    hit: { fpass: .47, bhand: .36, whirl: .7, zigs: .66, lstop: .55, moonb: .58 }, // 騙過、甩開貼身的人的機率
    ank: { whirl: .12, zigs: .26, lstop: .1 }, // 騙過之後再把人晃倒的機率
    risk: { ghost: 0, nspin: .02, fpass: .03, bhand: .02, whirl: .02, zigs: .02, lstop: .02, moonb: 0 }, // 做動作時多出來的被抄機率
    R: { ghost: 2.4, nspin: 1.8, fpass: 2.6, bhand: 1.8, whirl: 1.8, zigs: 2, lstop: 2.3, moonb: 2.4 }, // 多近的人會被影響
    rush: { fpass: .7, bhand: .3, whirl: .4, zigs: .9 }, // 做完後快一點的時間
    late: { fpass: .4, bhand: .6, whirl: .62, zigs: 1.1, lstop: .9, moonb: .86 }, // 被騙到的人慢多久（從動作開始算）
    look: .85, push: 4.4, slide: 5.2, dime: .17, dimeT: 2.6, pop: { zigs: .4, lstop: .05 }, popT: { zigs: 2.2, lstop: 1.3 } }; // look 轉頭多久；pop 騙到人之後 1.3 秒內自己出手，沒進的機率少幾成；push、slide 被甩開、滑過頭的速度；dime 下一傳的隊友沒進的機率少幾成；dimeT 幾秒內要傳 // cd 隔幾秒才能再用；ghost、nova 騙過人的機率；fool、seal 追錯邊、被卡住多久
  const GALE = G.GALE = { R: 2.8, last: .5, v: 2.8, T: 1.35 }; // 暴風：幾公尺內、風颳幾秒、吹走的速度、幾秒後站起來
  GALE.k = GALE.T / 1.6; GALE.lift = .25 * GALE.k; GALE.land = .75 * GALE.k; // 動作照 1.6 秒做的，跟著縮放；幾秒後離地、落地
  G.windA = t => smooth(clamp((t - GALE.lift) / (GALE.land - GALE.lift), 0, 1)) * TAU; // 被風捲起來轉一圈
  // 翻身跳投的肩膀假動作：出手倒數 SHK 秒時往反方向晃，轉身一開始就收回來（0～1）
  G.SHK = .24; G.shk = t => smooth((t + .27) / .13) * (1 - smooth((t + .03) / .09));
  G.spinA = (t, hand) => -hand * smooth(clamp(t / .4, 0, 1)) * TAU;
  class Match {
    // o: {diff, target, time, seed, teams:[[角色 id x3],[...]], human:[true,false]}
    constructor(o) {
      this.o = o; this.r = G.rng(o.seed || 1); this.diff = o.diff ?? 1; this.target = o.target || 21; this.time = o.time ?? 240; this.timed = !!o.timed; if (this.timed) this.target = 999; this.score = [0, 0]; this.fouls = [0, 0]; this.ev = []; this.t = 0; this.eid = 0; this.log = [];
      this.human = o.human || [true, false]; const L = LV[this.diff], pvp = this.human[0] && this.human[1];
      this.lv = [this.human[0] ? MATE : L.opp, this.human[1] ? MATE : L.opp]; this.win = pvp ? LV[1].win : L.win;
      this.p = []; for (let t = 0; t < 2; t++) o.teams[t].forEach((id, i) => this.p.push(this.mk(id, t, i)));
      this.ball = { x: 0, y: 1, z: 9, vx: 0, vy: 0, vz: 0, mode: 'held', owner: null, t: 0, spin: 0, last: 0 }; this.ctl = [this.human[0] ? 0 : -1, this.human[1] ? 3 : -1];
      this.pin = [blankIn(), blankIn()]; this.poss = 0; this.clock = K.CLOCK; this.cleared = true; this.mark = [0, 1, 2, 0, 1, 2]; this.markT = 0; this.sudden = false; this.over = null; this.lastPass = null; this.shot = null; this.shotN = 0; this.habit = [0, 0]; this.habitK = ['', '']; this.passN = 0; this.pre = [null, null]; this.callT = [-9, -9]; this.pk = this.pkr = null; this.pkT = [-9, -9]; this.run = [null, null]; this.bench = [0, 1].map(t => (o.bench && o.bench[t] || []).filter(i => !o.teams[t].includes(i))); this.gone = []; this.ft = this.sf = this.brawl = this.subs = null;
      this.start(0);
    }
    tune(c) { return c; } // 算三分命中率時用來換人
    mk(id, team, i) {
      const c = this.tune(G.up(G.char(id), team === 0 && this.o.lvl ? this.o.lvl[id] : 0)); // lvl：抽卡升的等級，只有打電腦時才帶進來
      return { c, id: team * 3 + i, team, i, x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, yaw: 0, st: 'move', t: 0, sta: 1, tired: false, hand: 1, dph: 0, cd: 0, scd: 0, jcd: 0, sig: SIG[c.id] || '', mvT: -9, sgT: -99, sgN: 0, fool: null, streak: 0, hot: false, spam: 0, got: -9, still: 0, en: 0, skt: -1,
        k: { spd: .87 + .026 * c.spd, sht: .64 + .06 * c.sht, fin: .78 + .036 * c.fin, stl: .45 + .11 * c.stl, big: .55 + .09 * c.big, dnk: c.dnk, sta: .55 + .09 * c.sta, reach: 1.29 * c.h },
        s: { pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, reb: 0, ast: 0, stl: 0, blk: 0, dnk: 0, per: 0, ank: 0, bkd: 0, ftm: 0, fta: 0 },
        ai: { n: 0, tx: 0, tz: 0, cut: 0, px: 0, pz: 0, dec: 0, plan: '', jumpAt: -1, seen: null, side: 1, helping: false, rel: 0, dt: 0 }, in: blankIn(), prev: blankIn() };
    }
    e(k, d) { const q = d.p != null ? this.p[d.p] : null; if (q && GAIN[k]) this.gain(q, GAIN[k]); if (k === 'assist' && q.c.trait === 'amp') for (const m of this.team(q.team)) if (m !== q) this.gain(m, .12); if (k === 'steal' && q.c.trait === 'sneak') q.rush = this.t + 2.5; this.ev.push(Object.assign({ k, id: ++this.eid, tt: this.t, u: !!q && this.ctl[q.team] === q.id }, d)); }
    team(t) { return [this.p[t * 3], this.p[t * 3 + 1], this.p[t * 3 + 2]]; }
    isCtl(p) { return this.ctl[p.team] === p.id; }

    // ---------- 技能 ----------
    on(p, id) { const k = p.c.sk; return p.skt > this.t && (k.id === id || !!k.m && k.m.includes(id)); } // m：新角色的招同時有哪幾種效果
    teamOn(t, id) { return this.p.find(q => q.team === t && this.on(q, id)) || null; }
    gain(p, v) { if (this.over || p.en >= 1 || p.skt > this.t) return; p.en = Math.min(1, p.en + v * (this.human[p.team] ? 1 : CHARGE[this.diff]) * (p.c.trait === 'star' ? 1.35 : 1) * (p.c.fast || 1)); if (p.en >= 1) this.e('ready', { p: p.id }); }
    // 暴風：風颳著的時候，碰到的對手都會被捲起來摔在地上，每人一次。跳在空中的人等他落地；拿球的人抱著球一起倒
    ice(p, T) { this.team(1 - p.team).filter(q => q.y <= 0 && !['fin', 'hang', 'fall', 'jump'].includes(q.st)).sort((a, b) => dist(a, p) - dist(b, p)).forEach((q, i) => { if (i > 1 && dist(q, p) > 5) return; this.set(q, 'stumble'); q.T = T; q.f = { x: 0, z: 0, ice: true }; q.vx = q.vz = 0; q.ai.jumpAt = -1; }); }
    gust(p) {
      const g = p.gust, live = this.phase === 'live'; if (live) for (const q of this.p) { if (q.team === p.team || g.hit.includes(q.id) || q.y > 0 || q.st === 'stumble') continue; const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1; if (d > GALE.R) continue; g.hit.push(q.id); g.n++; this.set(q, 'stumble'); q.T = GALE.T; q.f = { x: dx / d * GALE.v, z: dz / d * GALE.v, a: Math.atan2(-dx, -dz), big: true, wind: true, by: p.id, n: g.n }; q.ai.jumpAt = -1; this.e('blow', { p: p.id, q: q.id }); }
      if (!live || this.t >= g.t) { if (live && !g.n) this.e('nowind', { p: p.id }); p.gust = null; }
    }
    canSkill(p) { const s = p.c.sk.side, own = this.ball.owner === p && this.ball.mode === 'held'; if (s === 'ball') return own && p.st === 'move'; return s === 'any' || !!this.o.calm || !!this.o.free || (s === 'o') === (this.poss === p.team); }
    skill(p) {
      if (p.en < 1 || p.st === 'stumble') return; const k = p.c.sk; if (!this.canSkill(p)) { if (this.t - (p.nsT || -9) > 1.2) { p.nsT = this.t; this.e('noskill', { p: p.id }); } return; }
      if (k.id === 'count' && this.poss !== p.team && this.clock <= 4.5) { if (this.t - (p.nsT || -9) > 1.2) { p.nsT = this.t; this.e('noskill', { p: p.id, w: 1 }); } return; } /* 本來就快沒時間了，不要浪費 */
      p.en = 0; p.skt = this.t + k.T; this.e('skill', { p: p.id }); const knock = (R, T, big) => { for (const q of this.p) { if (q.team === p.team || q.y > 0 || q.st === 'stumble' || q === this.ball.owner) continue; const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1; if (d > R) continue; this.set(q, 'stumble'); q.T = T; q.f = { x: dx / d * 2.6, z: dz / d * 2.6, big }; q.ai.jumpAt = -1; if (big) p.s.ank++; } };
      if (k.id === 'quake') { knock(3.2, 1.6, true); p.sta = 1; p.tired = false; p.boost = this.t + 2.5; p.bk = 1.25; } else if (k.id === 'glacier') this.ice(p, k.T); else if (k.id === 'gale') { p.gust = { t: this.t + GALE.last, hit: [], n: 0 }; this.gust(p); p.sta = 1; p.tired = false; if (!p.hot) { p.hot = true; this.e('hot', { p: p.id }); } } else if (k.id === 'unite' || k.id === 'rebirth') for (const q of this.team(p.team)) { q.sta = 1; q.tired = false; } else if (k.id === 'eclipse') for (const q of this.team(1 - p.team)) { q.sta = Math.min(q.sta, .15); if (q.skt <= this.t) q.en *= .5; }
      else if (k.id === 'echo') for (const q of this.team(p.team)) { if (q !== p) this.gain(q, .6); q.boost = this.t + 5; q.bk = 1.15; }
      else if (k.id === 'aurora') this.oath(p, OATH.T0);
      else if (k.id === 'nova') for (const q of this.team(p.team)) { q.sta = 1; q.tired = false; if (!q.hot) { q.hot = true; this.e('hot', { p: q.id }); } }
      else if (k.id === 'blink') this.blink(p); else if (k.id === 'gift') { for (const q of this.team(p.team)) { q.sta = 1; q.tired = false; } if (!p.hot) { p.hot = true; this.e('hot', { p: p.id }); } } else if (k.id === 'dragon') { p.sta = 1; p.tired = false; }
      else if (k.id === 'count') { if (this.poss !== p.team) this.clock = Math.min(this.clock, 4); }
    }
    // AURA 的誓約：發動時先祝福 4 秒，之後她搶到籃板或蓋到火鍋，全隊得到祝福，投籃更準、比較不怕干擾
    oath(p, T = OATH.T) { for (const q of this.team(p.team)) { q.oath = Math.max(q.oath || 0, this.t + T); } /* 自己計時，不動別的加成 */ this.e('oath', { p: p.id, s: T < OATH.T ? 1 : 0 }); }
    blink(p) { // 瞬移：推哪邊就往哪邊，不推就往籃框；不會跑出界，也不會直接站到籃框底下
      const d0 = dHoop(p) || 1, m = hyp(p.in.x, p.in.z); let ux = -p.x / d0, uz = (K.HZ - p.z) / d0, L = Math.max(0, Math.min(3, d0 - 1.5)); if (m > .3) { ux = p.in.x / m; uz = p.in.z / m; L = 3; } const x0 = p.x, z0 = p.z; p.x = clamp(p.x + ux * L, -K.W + .3, K.W - .3); p.z = clamp(p.z + uz * L, .4, K.L - .3); p.vx = ux * 4; p.vz = uz * 4; p.boost = this.t + 2; p.bk = 1.35; p.bl = [x0, z0]; this.ball.re = false; this.ball.o = null; for (const q of this.team(1 - p.team)) { q.ai.px = x0; q.ai.pz = z0; } // 防守的人會先愣一下
    }

    // ---------- 開球、死球 ----------
    spots(t) {
      const o = this.team(t).slice(), d = this.team(1 - t), out = {}; const big = o.reduce((a, b) => b.c.big > a.c.big ? b : a), h = this.ctl[t] >= 0 ? this.p[this.first(t)] : o.reduce((a, b) => b.c.spd > a.c.spd ? b : a); const rest = o.filter(p => p !== h), lo = rest.includes(big) ? big : rest[1], wg = rest.find(p => p !== lo);
      out[h.id] = [0, 9.5]; out[wg.id] = [-5.6, 6.2]; out[lo.id] = lo.c.sht >= 6 ? [5.6, 6.2] : [4.1, 3.6]; this.starter = h;
      const os = [h, wg, lo], ds = d.slice(); this.assign(1 - t, os, out, ds); for (const q of ds) { const m = this.p[this.mark[q.id]], a = out[m.id], L = hyp(a[0], a[1] - K.HZ), g = m === h ? 1.7 : 1.5; out[q.id] = [a[0] * (1 - g / L), K.HZ + (a[1] - K.HZ) * (1 - g / L)]; } return out;
    }
    first(t) { const o = this.team(t); return o.reduce((a, b) => b.c.spd + b.c.sht * .6 > a.c.spd + a.c.sht * .6 ? b : a).id; }
    assign(dt, off, pos, def) { // 三對三配對，總距離加上身高差最小
      const P = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]; let best = 1e9, bp = P[0]; for (const q of P) { let c = 0; for (let i = 0; i < 3; i++) { const d = def[i], o = off[q[i]], a = pos ? null : dist(d, o); c += (a ?? 0) * (a > 3 ? 1.3 : 1) + Math.abs(d.c.h - o.c.h) * (pos ? 3 : 1.4) - this.suit(d.c, o.c) * (pos ? .03 : .012) - (!pos && this.mark[d.id] === o.id ? 1.5 : 0); } if (c < best) { best = c; bp = q; } } for (let i = 0; i < 3; i++) this.mark[def[i].id] = off[bp[i]].id;
    }
    start(t) { this.poss = t; const s = this.spots(t); for (const p of this.p) { p.x = s[p.id][0]; p.z = s[p.id][1]; p.vx = p.vz = 0; p.yaw = p.team === t ? Math.PI : 0; } this.check(); }
    check() { // 洗球就位，準備開打
      this.phase = 'check'; this.pk = this.pkr = null; this.pt = .7; this.clock = K.CLOCK; this.cleared = true; const h = this.starter, b = this.ball; b.mode = 'held'; b.owner = h; b.fly = null; h.dph = 0; h.got = this.t; this.shot = null; this.lastPass = null; this.passN = 0; if (this.human[h.team]) this.ctl[h.team] = h.id; const d = 1 - h.team; if (this.human[d]) this.ctl[d] = this.p.find(q => q.team === d && this.mark[q.id] === h.id).id;
      for (const p of this.p) { p.ai.n = 0; p.ai.cut = 0; p.ai.dec = this.r.r(.2, .6); p.ai.px = p.x; p.ai.pz = p.z; p.ai.helping = false; p.sta = Math.min(1, p.sta + .3); p.tired = false; } this.e('check', { team: h.team });
    }
    dead(why, next, hold = 1.1) { if (this.phase === 'dead' || this.over) return; if (this.sf) { const t = G.RF.dead(this, why); if (t != null) { if (why !== 'score') { why = 'foul'; hold = Math.max(hold, 1); } next = this.ft.next; } } this.phase = 'dead'; this.why = why; this.next = next; this.hold = hold; this.pt = 0; this.deadSpots = null; this.e('dead', { why, next }); }
    deadStep(dt) {
      this.pt += dt; if (this.pt < this.hold) return; if (this.ft && this.ft.on) return G.RF.step(this, dt); if (this.brawl) { if (G.RF.fight(this, dt)) return; this.pt = this.hold; } if (!this.deadSpots) { const T = this.target; if (this.ft && Math.max(this.score[0], this.score[1]) >= T) this.ft = null; if (!this.ft && this.finish()) return; if (this.subs && G.RF.doSubs(this)) return; this.poss = this.ft ? this.p[this.ft.p].team : this.next; this.deadSpots = this.ft ? G.RF.spots(this) : this.spots(this.next); }
      const b = this.ball, h = this.starter, el = this.pt - this.hold; if (!b.fly && el > .35 && dist(h, { x: this.deadSpots[h.id][0], z: this.deadSpots[h.id][1] }) < 3) { b.fly = { t: 0, T: .55, x: b.x, y: b.y, z: b.z }; b.mode = 'fly'; b.owner = null; }
      if (b.mode === 'fly') { const f = b.fly; f.t += dt; const u = Math.min(1, f.t / f.T); b.x = lerp(f.x, h.x, u); b.z = lerp(f.z, h.z - .3, u); b.y = lerp(f.y, 1.2, u) + Math.sin(u * Math.PI) * 1.3; if (u >= 1) { b.mode = 'held'; b.owner = h; h.dph = 0; } }
      let far = 0; for (const p of this.p) { const s = this.deadSpots[p.id]; far = Math.max(far, hyp(p.x - s[0], p.z - s[1])); } if (b.owner === h && b.mode === 'held' && (far < .5 || el > 3.4)) { if (this.ft) G.RF.begin(this); else this.check(); }
    }
    finish() {
      const [a, b] = this.score, w = a > b ? 0 : 1; if (a >= this.target || b >= this.target || (this.time <= 0 && a !== b)) { this.over = { win: w }; this.phase = 'over'; this.pt = 0; this.e('over', { win: w }); return true; } if (this.time <= 0 && !this.sudden) { this.sudden = true; this.e('sudden', {}); } return false;
    }
    addScore(p, n, how, u, dc) { this.score[p.team] += n; p.s.pts += n; this.e('score', { p: p.id, n, how, style: this.shot && this.shot.style || 0, sg: this.shot && this.shot.sg || 0, u: !!u, dc: !!dc, x: this.ball.x, y: this.ball.y, z: this.ball.z }); }

    // ---------- 每一步 ----------
    // ins: [隊0輸入, 隊1輸入]，沒有真人的隊給 null
    step(dt, ins) {
      this.t += dt; if (this.phase === 'over') { this.pt += dt; if (!this.endAt) { /* 贏的隊到中間站成一排慶祝，輸的隊讓到後面 */ const W = this.team(this.over.win).slice().sort((a, b) => a.x - b.x), L = this.team(1 - this.over.win).slice().sort((a, b) => a.x - b.x), cx = clamp((W[0].x + W[1].x + W[2].x) / 3, -2.5, 2.5), cz = clamp((W[0].z + W[1].z + W[2].z) / 3, 5.6, 7); this.endAt = []; W.forEach((p, i) => { this.endAt[p.id] = [cx + (i - 1) * 1.45, cz + (i === 1 ? .35 : 0)]; }); L.forEach((p, i) => { this.endAt[p.id] = [cx + [-3.6, .7, 3.6][i], cz - 3]; }); } for (const p of this.p) { const i = p.in = blankIn(), s = this.endAt[p.id], dx = s[0] - p.x, dz = s[1] - p.z, d = hyp(dx, dz); if (d > .15 && this.pt < 3) { const k = Math.min(1, d / .9) / d; i.x = dx * k; i.z = dz * k; i.spr = d > 1.5 && p.team === this.over.win ? 1 : 0; } this.act(p, dt, false); } this.bodies(); this.ballStep(dt); return; }
      const live = this.phase === 'live'; if (this.phase === 'check') { this.pt -= dt; if (this.pt <= 0) this.phase = 'live'; }
      if (live && this.timed && this.time <= 0 && !this.sudden) { /* 計時賽：時間到就停，已經出手的球等它落下 */ const b = this.ball, h = b.owner; if (b.mode !== 'shot' && b.mode !== 'net' && !(h && (h.st === 'shoot' || h.st === 'fin')) && !(b.mode === 'pass' && b.oop)) this.dead('time', 1 - this.poss, .8); }
    if (live) { if (this.time > 0) { this.time -= dt; if (this.time <= 0) { this.time = 0; this.e('time', {}); } } const b = this.ball; if (b.mode === 'held' || b.mode === 'pass') { const c0 = this.clock; this.clock -= dt; if (this.clock < 3 && Math.ceil(this.clock) !== Math.ceil(c0) && this.clock > 0) this.e('tick', { n: Math.ceil(this.clock) }); if (this.clock <= 0 && !(b.owner && (b.owner.st === 'shoot' && b.owner.y > 0 || b.owner.st === 'fin' && b.owner.t > b.owner.f.Tr))) { this.dead('clock', 1 - this.poss); } } this.markT -= dt; if (this.markT <= 0) { this.markT = .45; this.assign(1 - this.poss, this.team(this.poss), null, this.team(1 - this.poss)); } }
      for (const p of this.p) { if (live) this.gain(p, dt / 50); else if (p.skt > this.t - dt) p.skt += dt; } // 死球時技能的時間暫停
      for (let t = 0; t < 2; t++) if (this.human[t]) this.humanIn(t, ins && ins[t] || blankIn());
      if (this.phase === 'live') this.think(dt); else for (const p of this.p) this.idleIn(p); if (this.pk) this.pickStep();
      G.RF.tick(this); G.SigX.tick(this); for (const p of this.p) if (p.gust) this.gust(p);
      for (const p of this.p) this.act(p, dt, this.phase === 'live'); this.bodies(); this.ballStep(dt); if (this.phase === 'dead') this.deadStep(dt); for (const p of this.p) p.prev = p.in;
    }
    idleIn(p) { const i = p.in = blankIn(); if (this.phase === 'dead' && this.deadSpots) { const s = this.deadSpots[p.id], dx = s[0] - p.x, dz = s[1] - p.z, d = hyp(dx, dz); if (d > .2) { const k = Math.min(1, d / 1.2) / d; i.x = dx * k; i.z = dz * k; i.spr = d > 1.6 ? 1 : 0; } } else if (this.phase === 'dead' && this.pt > .5) { const s = p.team === this.next ? 8 : 5; if (p.z < s - 1 && p.st === 'move') { i.z = .35; } } if (this.ft) G.RF.input(this, p); }
    // 真人輸入轉成球員指令；換人在這裡處理
    humanIn(t, h) {
      const last = this.pin[t], p = this.p[this.ctl[t]], b = this.ball; const edge = k => h[k] && !last[k]; const off = b.owner && b.owner.team === t || b.mode === 'pass' && this.poss === t;
      if (this.phase === 'live' && edge('ps') && !off) { const c = this.team(t).filter(q => q !== p).sort((a, c2) => dist(a, b) - dist(c2, b)); this.ctl[t] = c[0].id; this.e('switch', { team: t, p: c[0].id }); this.swT = this.t; }
      // 接球就投：球還在飛就先記住按下的時間，球一到手馬上接著投
      this.hin = this.hin || []; const fly = b.mode === 'pass' && b.to === p && !b.oop; if (edge('sh')) { p.hoff = 0; this.pre[t] = fly ? { p: p.id, t: this.t, rel: false, fd: h.fd } : null; } const pr = this.pre[t]; if (pr) { if (!h.sh) pr.rel = true; if (!(fly && pr.p === p.id) && !(b.owner && b.owner.id === pr.p && this.t - b.owner.got < .4)) this.pre[t] = null; }
      if (h.dg && b.owner && b.owner.team === t) { p.dkI = { k: h.dg, t: this.t }; if (h.dg === 2 && b.owner === p && p.st === 'shoot' && p.f && !p.f.up && !p.f.fd && p.t < .2) { /* 跳投還沒離地：往下滑改成後仰、翻身或 Fadeaway */ const el = Math.max(0, p.t); this.startShot(p, null, h); p.hoff = (p.f.pre || 0) + el; p.dkI = null; } if (h.dg === 5 && b.owner === p && p.st === 'fin' && p.f && p.f.style >= 10) p.f.dq = true; } // 滑投籃鍵：想怎麼灌
      this.hin[t] = { h, sh: h.sh, shE: edge('sh'), psE: edge('ps') && off, mvE: edge('mv'), ooE: edge('oo') && off, pkE: edge('pk') && off, skE: edge('sk'), sgE: edge('sg') && off }; this.pin[t] = Object.assign({}, h);
    }
    think(dt) {
      const b = this.ball, off = this.poss; for (const p of this.p) {
        p.in = blankIn(); const own = b.owner === p; if (this.isCtl(p)) {
          const q = this.hin[p.team], h = q.h, m = hyp(h.x, h.z), i = p.in; if (b.mode === 'pass' && b.to === p) { this.G_recv(p); }
          else if (m > .12) { const k = Math.min(1, m) / m; i.x = h.x * k; i.z = h.z * k; i.spr = h.spr; } else if (!own && (b.mode === 'loose' || b.mode === 'shot' || p.team !== off)) { G.AI.move(this, p, dt, true); }
          else if (!own) G.AI.move(this, p, dt, true);
          if (own) { i.sh = h.sh; i.shE = q.shE; i.fd = h.fd; i.ps = q.psE; i.mv = q.mvE; i.oo = q.ooE; i.pk = q.pkE; i.sg = q.sgE; const pr = this.pre[p.team]; if (pr && pr.p === p.id && p.st === 'move') { i.shE = true; i.pr = pr; i.fd = pr.fd; this.pre[p.team] = null; } i.held = h.dur > 0 ? Math.max(.01, h.dur - (p.hoff || 0)) : 0; } else if (b.mode === 'pass' && b.to === p) { i.sh = h.sh; } /* 等球時按投籃是「接球就投」，不是起跳 */ else { i.jmp = q.shE && !h.fd; i.stl = q.mvE && (p.team !== off || b.mode === 'loose'); i.sh = h.sh; } i.sk = q.skE;
        } else if (this.o.gym && (this.o.out.includes(p.id) || this.o.still && p.team === 1 || b.mode === 'fly' || b.mode === 'net' || b.mode === 'done')) { /* 訓練場：場邊的人、站著的對手、等球送回來時都不動 */ }
        else { G.AI.play(this, p, dt); const soft = this.o.calm || this.o.soft; if (p.en >= 1 && !this.human[p.team] && !soft) G.AI.skill(this, p, dt); if (soft && p.team === 1) { p.in.jmp = p.in.stl = 0; } if (this.o.solo) p.in.ps = p.in.oo = 0; }
      }
    }
    G_recv(p) { const b = this.ball, i = p.in; const dx = b.cx - p.x, dz = b.cz - p.z, d = hyp(dx, dz); if (d > .12) { const k = Math.min(1, d / .5) / d; i.x = dx * k; i.z = dz * k; i.spr = d > .8 ? 1 : 0; } }

    // ---------- 球員動作 ----------
    set(p, st) { p.st = st; p.t = 0; }
    canAct(p) { return p.st === 'move'; }
    maxV(p, spr) { const own = this.ball.owner === p, L = this.lv[p.team]; const fl = this.on(p, 'flash'); let v = (spr && (fl || !p.tired && p.sta > 0) ? 6.5 : 4.55) * p.k.spd * L.spd * (own ? .94 : 1) * (fl ? 1.22 : this.on(p, 'sticky') ? 1.08 : 1); if (p.rush > this.t) v *= 1.16; if (own && this.p.some(q => q.team !== p.team && q.c.trait === 'chill' && q.st !== 'stumble' && dist(q, p) < 1.7)) v *= .92; if (this.teamOn(1 - p.team, 'freeze')) v *= .68; if (this.teamOn(1 - p.team, 'stop')) v *= .06; if (p.scr > this.t) v *= .3; /* 撞上擋人的，要繞一下 */ if (this.phase === 'dead') v = Math.max(v, spr ? 6.6 : 3.4); return v; }
    act(p, dt, live) {
      const i = p.in, b = this.ball, own = b.owner === p && b.mode === 'held'; p.t += dt; p.cd -= dt; p.scd -= dt; p.jcd -= dt; p.spam = Math.max(0, p.spam - dt * .4);
      if (live && i.sk) this.skill(p); let tx = 0, tz = 0, acc = own ? 17 : 19; const m = hyp(i.x, i.z);
      switch (p.st) {
        case 'move': {
          const spr = i.spr && m > .3; if (spr && !p.tired && !this.on(p, 'flash')) { p.sta -= dt * .24 / p.k.sta; if (p.sta <= 0) { p.sta = 0; p.tired = true; } } else { p.sta = Math.min(1, p.sta + dt * (m > .3 ? .13 : .24) * (.6 + p.k.sta * .4)); if (p.sta > .3) p.tired = false; }
          const v = this.maxV(p, spr); tx = i.x * v; tz = i.z * v; if (live) this.moveActs(p, i, own); break;
        }
        case 'shoot': this.shootStep(p, dt, i, own); acc = p.y > 0 ? 2 : 13; if (p.y > 0) { tx = p.vx; tz = p.vz; } else if (p.st === 'shoot' && p.f.fd) [tx, tz] = this.fadeV(p, p.f.fd === 1 ? [0, -.2] : p.f.fd === 3 ? [0, -1.4] : p.t < 0 ? [-p.f.s * 1.1 * G.shk(p.t), .5] : [p.f.s * 1.5, -.4]); break;
        case 'fake': acc = 16; if (live && own && i.shE && this.fakeGo(p)) break; if (p.t > .36) this.set(p, 'move'); break;
        case 'pass': { const v = this.maxV(p, 0) * .6; tx = i.x * v; tz = i.z * v; if (p.t > .3) this.set(p, 'move'); break; }
        case 'cross': { const D = MV[p.f.m], k = p.f.m === 'lstop' ? 1 - smooth(clamp((p.t - .06) / .16, 0, 1)) : D.step && !p.f.thru ? 1 - smooth(clamp((p.t - D.go) / (D.T - D.go + .01), 0, 1)) * .75 : 1; tx = p.f.x * k; tz = p.f.z * k; acc = 60; if (G.SigX.is(p.f.m)) { [tx, tz] = G.SigX.vel(this, p); acc = 70; if (p.st !== 'cross') break; } if (p.f.cx != null) { /* 轉身：先往旁邊滾開，再切向籃框 */ const q = smooth(clamp(p.t / D.T, 0, 1)); tx = lerp(p.f.cx, p.f.x, q); tz = lerp(p.f.cz, p.f.z, q); } this.crossStep(p, i, own); break; }
        case 'fin': this.finStep(p, dt); p.vx = p.vz = 0; return;
        case 'hang': p.vx = p.vz = 0; if (p.t > (p.f && p.f.oop ? .7 : p.f && p.f.hg ? G.DNK.hangT(p.f) : .42)) { this.set(p, 'fall'); p.vy = 0; if (p.f && p.f.vx != null) G.DNK.drop(p, p.f.hg === 'drop' ? .55 : .3); } return;
        case 'fall': p.vy -= JG * dt; p.y += p.vy * dt; tx = p.vx; tz = p.vz; acc = 1; if (p.y <= 0) { p.y = 0; p.vy = 0; this.set(p, 'land'); this.e('land', { p: p.id }); } break;
        case 'land': acc = 14; if (p.t > (p.ld || .2)) { p.ld = 0; this.set(p, 'move'); } break;
        case 'jump': p.y += p.vy * dt - JG * dt * dt / 2; p.vy -= JG * dt; tx = p.vx; tz = p.vz; acc = 1; if (p.y <= 0 && p.t > .1) { p.y = 0; p.vy = 0; p.jcd = .25; p.ld = p.f.hit ? .2 : .2 + .02 * p.c.big; /* 撲空要付代價，大個子站穩比較慢 */ this.set(p, 'land'); } break;
        case 'steal': { const k = p.t < .16 ? .9 : .25, v = this.maxV(p, 0) * k; tx = i.x * v; tz = i.z * v; if (!p.f.done && p.t > .09) { p.f.done = true; this.trySteal(p); } if (p.t > .5) this.set(p, 'move'); break; }
        case 'shove': if (p.t > .4) this.set(p, 'move'); break;
        case 'screen': acc = 40; if (!this.pk || this.pk.s !== p.id) this.set(p, 'move'); break;
        case 'stumble': if (p.y > 0 && !(p.f && p.f.wind)) p.y = Math.max(0, p.y - dt * 4.2); if (p.f && p.f.wind) { this.blown(p, dt); tx = p.f.tx; tz = p.f.tz; acc = 40; if (p.t > p.T) this.set(p, 'move'); break; } acc = p.f && p.f.ice ? 90 : 9; tx = p.f ? p.f.x * Math.exp(-p.t * 5) : 0; tz = p.f ? p.f.z * Math.exp(-p.t * 5) : 0; if (p.t > p.T) this.set(p, 'move'); break;
      }
      if (p.shv) { /* 被甩開、滑過頭：這一小段自己煞不住 */ const u = p.shv.t - this.t; if (u <= 0 || p.st !== 'move' && p.st !== 'steal') p.shv = null; else { const k = Math.min(1, u / .16); tx = p.shv.x * k; tz = p.shv.z * k; acc = 60; } }
      if (this.brawl && p.bw && p.st === 'move') { [tx, tz] = p.bw.v; acc = p.bw.acc; } // 起衝突時照劇本走，見 rough.js
      const dx = tx - p.vx, dz = tz - p.vz, d = hyp(dx, dz), a = acc * dt; if (d > a) { p.vx += dx / d * a; p.vz += dz / d * a; } else { p.vx = tx; p.vz = tz; }
      p.x += p.vx * dt; p.z += p.vz * dt; const own2 = b.owner === p, W = own2 && this.phase !== 'dead' ? K.W - .2 : K.W + .5, z0 = own2 && this.phase !== 'dead' ? .2 : -.15, z1 = own2 && this.phase !== 'dead' ? K.L - .2 : K.L + .5; if (p.x < -W || p.x > W) { p.x = clamp(p.x, -W, W); p.vx = 0; } if (p.z < z0 || p.z > z1) { p.z = clamp(p.z, z0, z1); p.vz = 0; }
      // 面向
      let f = null; const sp = hyp(p.vx, p.vz); if (p.st === 'shoot' || p.st === 'fake') f = Math.atan2(-p.x, K.HZ - p.z); else if (p.st === 'cross' && p.f.m === 'fpass' && p.t < .22) f = p.f.a; else if (p.fool && p.fool.lk && this.t < p.fool.t && b.owner === this.p[p.fool.by]) f = Math.atan2(p.fool.x - p.x, p.fool.z - p.z); else if (p.st === 'cross' && MV[p.f.m].face && !p.f.thru) f = Math.atan2(-p.x, K.HZ - p.z) + (G.SigX.is(p.f.m) ? G.SigX.yaw(p) : 0); else if (p.st === 'pass' && p.f) f = p.f.a; else if (p.st === 'shove' && p.f) f = p.f.a; else if (this.brawl && p.bw) f = p.bw.a; else if (p.st === 'screen' && this.pk) { const g = this.p[this.pk.g]; f = Math.atan2(g.x - p.x, g.z - p.z); } else if (this.phase === 'dead') f = sp > .6 ? Math.atan2(p.vx, p.vz) : Math.atan2(b.x - p.x, b.z - p.z); else if (own) f = sp > .8 ? Math.atan2(p.vx, p.vz) : Math.atan2(-p.x, K.HZ - p.z); else { const bd = dist(p, b); if (p.team !== this.poss && b.owner) f = sp > 5.2 && bd > 3 ? Math.atan2(p.vx, p.vz) : Math.atan2(b.x - p.x, b.z - p.z); else f = sp > 2.2 && !(b.mode === 'pass' && b.to === p) ? Math.atan2(p.vx, p.vz) : Math.atan2(b.x - p.x, b.z - p.z); }
      if (b.mode === 'pass' && b.to === p && !b.oop && p.st === 'move') { const w = this.pre[p.team] ? 1.35 : .8; f += clamp(angDiff(f, Math.atan2(-p.x, K.HZ - p.z)), -w, w); } // 接球前先把身體轉向籃框
      if (p.st === 'shoot' && p.f.fd === 2 && p.f.y1 != null && p.t < .3) { /* 翻身：先轉到背對籃框，肩膀往反方向晃一下，再快速轉回來面對籃框 */ const F = p.f; if (p.t < 0) p.yaw = lerp(F.y0, F.y1, smooth((p.t + F.pre) / (F.pre - G.SHK * .6))) + F.s * .2 * G.shk(p.t); else p.yaw = F.y1 + (F.y2 - F.y1) * smooth(p.t / .28); } else if (f != null && p.st !== 'stumble' && bdOk(p, b)) { if (this.phase === 'dead' && !(this.ft && this.ft.on)) { /* 死球時轉身要有起步和收尾，不會一格就轉掉三十度 */ p.yr = damp(p.yr || 0, clamp(angDiff(p.yaw, f) * 8, -7.5, 7.5), 16, dt); p.yaw += p.yr * dt; } else { p.yr = 0; p.yaw = dampAng(p.yaw, f, p.st === 'shoot' && p.f.cs ? 20 : 13, dt); } }
    }
    // 被暴風吹走：先被風推著滑，再離地轉一圈，摔下來後滑一小段
    blown(p, dt) { const f = p.f, t = p.t, k = t < GALE.lift ? .35 : t < GALE.land ? 1 : Math.exp(-(t - GALE.land) * 7); f.tx = f.x * k; f.tz = f.z * k; p.yaw = dampAng(p.yaw, f.a, 14, dt); if (!f.ld && t >= GALE.land) { f.ld = true; this.e('thud', { p: p.id, q: f.by, n: f.n }); } }
    moveActs(p, i, own) {
      const b = this.ball; if (own) {
        if (i.shE) { if (!this.cleared && K.three(p.x, p.z)) { this.cleared = true; this.e('cleared', { team: this.poss }); } if (!this.cleared) { if (this.t - (this.nagT || -9) > 1.2) { this.nagT = this.t; this.e('nag', { p: p.id }); } } else if (i.fd) this.startShot(p, i.pr, i); else if (!this.tryFin(p, i)) this.startShot(p, i.pr); }
        else if (i.oo) { const q = this.oopOf(p); if (q) this.pass(p, q.id); else this.callOop(p, i); }
        else if (i.pk) this.callPick(p, i);
        else if (i.ps && this.t - p.got > .12) this.pass(p, i.to);
        else if (i.sg && p.sig) { if (this.sigOk(p, 1) || this.zigOk(p)) { p.mvT = this.t; this.sigMove(p, i); } } /* 大招旁邊的小圖：不用先運一下 */
        else if (i.mv) { const sg = !(this.isCtl(p) && this.human[p.team]) && (this.sigOk(p) || this.zigOk(p)); /* 真人的專屬運球有自己的鍵，連按運球不會跑出來 */ p.mvT = this.t; if (sg) this.sigMove(p, i); else if (p.cd <= 0 && p.sta > .1) this.cross(p, i); }
      } else {
        if (this.teamOn(1 - p.team, 'stop')) return; if (i.jmp && p.jcd <= 0) this.jump(p); else if (i.stl && p.scd <= 0) { this.set(p, 'steal'); p.f = { done: false }; p.scd = .62; this.e('reach', { p: p.id }); }
      }
    }
    jump(p, h) { const run = hyp(p.vx, p.vz), rx = p.vx, rz = p.vz; this.set(p, 'jump'); p.vy = jumpV(h || (.5 + .02 * p.c.dnk + .008 * p.c.big)); p.vx *= .55; p.vz *= .55; p.f = { hit: false, v0: p.vy }; const o = this.p.find(q => q.team !== p.team && q.st === 'fin' && !q.f.done && dist(p, q) < 2.6); if (o) { /* 封上籃時，身體往對方要去的地方飄 */ const dx = lerp(o.x, o.f.ex, .55) - p.x, dz = lerp(o.z, o.f.ez, .55) - p.z, d = hyp(dx, dz) || 1, chase = rx * (o.x - p.x) + rz * (o.z - p.z) > 0 && (o.x - p.x) * Math.sin(o.f.a) + (o.z - p.z) * Math.cos(o.f.a) > 0, v = Math.min(chase ? Math.max(2.6, run * .82) : 2.6, d / .3); /* 從後面追上來起跳會帶著衝力 */ p.vx = dx / d * v; p.vz = dz / d * v; } this.e('jump', { p: p.id }); }

    // ---------- 投籃 ----------
    // 後仰鍵：不推＝後仰跳投（1，原地跳、上半身往後倒），往旁邊或往籃框推＝翻身跳投（2），往離開籃框的方向推＝Fadeaway（3，整個人往後跳開）。回傳 [哪一招, 往哪邊]
    fadeOf(p, x, z) { const m = hyp(x, z), hx = -p.x, hz = K.HZ - p.z, l = hyp(hx, hz) || 1; if (m < .3) return [1, 0]; const u = (x * hx + z * hz) / (m * l), v = (x * hz - z * hx) / (m * l); if (u < -.5) return [3, 0]; if (Math.abs(v) > .25) return [2, v > 0 ? 1 : -1]; let s = 0, bd = 3; for (const q of this.p) { const d = dist(p, q); if (q.team !== p.team && d < bd) { bd = d; s = (q.x - p.x) * hz - (q.z - p.z) * hx; } } return [2, s > 0 ? -1 : s < 0 ? 1 : p.x * hz > 0 ? -1 : 1]; }
    fadeN(p, k) { return k === 2 ? p.c.post * .6 + p.c.fad * .4 : k === 3 ? p.c.fad * .7 + p.c.sht * .3 : p.c.fad; } // 這一招看哪個數字
    fadeP(p, k, d) { return ([0, .78, .74, .72][k] + [0, .022, .027, .026][k] * this.fadeN(p, k)) * (k === 2 ? 1 - clamp((d - 5.6) * .13, 0, .4) : 1); } // 難投：命中乘這個數字
    fadeC(p, k) { return k === 2 ? .74 - .02 * p.c.post : k === 3 ? .8 - .02 * p.c.fad : .88 - .016 * p.c.fad; } // 躲人：干擾乘這個數字
    fadeV(p, [s, u]) { const hx = -p.x, hz = K.HZ - p.z, l = hyp(hx, hz) || 1; return [(hx * u + hz * s) / l, (hz * u - hx * s) / l]; } // 往旁邊 s、往籃框 u 換成場上的方向
    startShot(p, pr, fi) {
      const stp = this.t - (p.lmT ?? -9) < .6 && MV[p.lm].step; /* 側併步、後撤步後出手算站穩 */ this.set(p, 'shoot'); this.ball.re = true; const f = p.f = { v0: stp ? 0 : hyp(p.vx, p.vz), rel: false, up: false, q: null, d: dHoop(p), cs: !!pr || !!p.assist && this.t - p.got < .6, pr: !!pr, tow: (p.vx * -p.x + p.vz * (K.HZ - p.z)) / (dHoop(p) || 1) }; if (fi) { const [k, s] = this.fadeOf(p, fi.x, fi.z); f.fd = k; f.s = s; f.v0 = 0; f.cs = false; p.sta = Math.max(0, p.sta - [0, .05, .08, .09][k]); if (k === 2) { const y = Math.atan2(-p.x, K.HZ - p.z); let a = -s * angDiff(p.yaw, y); /* 往反方向轉還要多少 */ if (a < Math.PI * .5) a += TAU; f.y0 = p.yaw; f.y2 = p.yaw - s * a; f.y1 = f.y2 + s * Math.PI * .92; f.pre = clamp(.1 + (a - Math.PI) * .07 + .012 * (10 - p.c.post), .12, .4) + G.SHK; /* 最後 .24 秒用來晃肩膀 */ } } const p0 = f.pre || 0; p.t = -p0; if (p0) p.hoff = p0; if (pr) { const el = this.t - pr.t; p.t = Math.min(K.PRE, el) - p0; p.hoff = el - p.t; if (pr.rel) f.want = K.IDEAL - this.shotWin(p) - .1; } for (const q of this.p) if (q.team !== p.team) q.ai.seen = null; this.e('gather', { p: p.id, fd: f.fd || 0 });
    }
    shotWin(p, fly) { const f = p.st === 'shoot' ? p.f : null, cs = fly || f && f.cs; let w = this.win; if (this.lv[p.team] !== MATE && !this.human[p.team]) w = .05; w *= .8 + .04 * p.c.sht; if (p.c.trait === 'spot' && (cs || f && f.v0 < 1.2 && !f.fd)) w *= 1.35; if (p.c.trait === 'mid' && !K.three(p.x, p.z)) w *= 1.25; if (cs) w *= .8 + .04 * p.c.cs; if (f && f.fd) w *= .82 + .025 * this.fadeN(p, f.fd); if (p.hot) w *= 1.25; const cm = this.on(p, 'calm'); if (cm) w *= 1.7; const d = f && f.d != null ? f.d : dHoop(p); if (d > 7.6 && p.c.trait !== 'deep') w *= .8 + .04 * Math.max(0, p.c.far - 5); return Math.min(w, cm ? .15 : .11); }
    shootStep(p, dt, i, own) {
      const f = p.f; if (this.ft && this.ft.on && this.ft.p === p.id) { /* 罰球不跳，出手後手停在上面一下再放下 */ p.vx = p.vz = 0; if (p.t >= .24) f.up = true; if (f.rel) { f.ht = 1; if (this.ft.st === 'back') this.set(p, 'move'); return; } } /* 手放下來後就站著看球，球傳回來再準備接 */
      else if (f.ht) { this.set(p, 'move'); return; }
      else if (!f.up && p.t >= .24) { f.up = true; p.vy = jumpV(.44 + .012 * p.c.dnk); p.vx *= .3; p.vz *= .3; if (f.fd) { f.tp = K.three(p.x, p.z); /* 踩著哪條線起跳就算幾分 */ [p.vx, p.vz] = this.fadeV(p, f.fd === 1 ? [0, -.3] : f.fd === 3 ? [0, -1.9 - .05 * p.c.fad] : [f.s * 1.3, -1.1 - .03 * p.c.fad]); } }
      if ((p.y > 0 || f.up) && !(this.ft && this.ft.on && this.ft.p === p.id)) { p.y += p.vy * dt - JG * dt * dt / 2; p.vy -= JG * dt; if (p.y <= 0 && p.t > .4) { p.y = 0; p.vy = 0; if (!f.rel) this.release(p, K.LATE); this.set(p, 'land'); return; } }
      if (f.rel || !own) return; if (!i.sh && f.want == null && f.fd && f.pr && p.t < .2) f.want = K.IDEAL - this.shotWin(p) - .1; if (!i.sh && f.want == null) { if (p.t < K.TAP && !f.up && !f.pr) { this.set(p, 'fake'); this.e('fake', { p: p.id }); return; } f.want = i.held > 0 ? clamp(i.held, p.t - .15, p.t + .15) : p.t; } if (f.want != null && p.t >= .3) this.release(p, f.want); else if (p.t >= K.LATE - .02) this.release(p, K.LATE);
    }
    // 干擾能力看防守者的數字：外線看抄截，籃下看禁區，中間混著算
    guard(q, d) { return (q.c.trait === 'dark' ? 1.25 : 1) * lerp(.72 + .054 * q.c.stl, .76 + .048 * q.c.big, clamp((4.6 - d) / 2.4, 0, 1)); }
    // 誰適合守誰：抄截高的守會投會跑的，禁區高的守會切會灌的
    suit(d, o) { return d.stl * (o.sht + o.spd) / 2 + d.big * Math.max(o.fin, o.dnk); }
    contest(p) { let c = 0; const dh = dHoop(p); for (const q of this.p) { if (q.team === p.team || q.st === 'stumble') continue; const d = dist(p, q); if (d > 2) continue; const hx = -p.x, hz = K.HZ - p.z, hl = hyp(hx, hz) || 1, ahead = ((q.x - p.x) * hx + (q.z - p.z) * hz) / hl / (d || 1), up = q.y > .12 ? 1 : .62; c = Math.max(c, clamp((1.95 - d) / 1.15, 0, 1) * up * (ahead > -.2 ? 1 : .6) * (.8 + (q.c.h - p.c.h) * .35) * this.guard(q, dh) * (q.scr > this.t ? .4 : 1)); } const bm = this.teamOn(1 - p.team, 'beam'); if (bm && dist(bm, p) < 3.4) c = Math.max(c + .25, .6); if (this.on(p, 'dozer') || p.st !== 'fin' && this.on(p, 'sky')) c *= .3; if (p.oath > this.t) c *= OATH.c; if (p.st === 'shoot' && p.f.fd) c *= this.fadeC(p, p.f.fd); return clamp(p.c.trait === 'force' ? c * (K.three(p.x, p.z) ? .85 : .6) : c, 0, 1); }
    behind(p) { return p.c.trait === 'clutch' && this.score[p.team] < this.score[1 - p.team]; }
    pct(p, d, q, c) { const v = this.pct0(p, d, q, c), m = p.dm; return m && m.t > this.t ? Math.min(.96, v + (1 - v) * m.k) : v; } // dm：接到 Harbor 背後換手後的傳球
    pct0(p, d, q, c) { // 命中率：距離、時機、干擾、角色能力、技能
      const lu = this.on(p, 'lunar'); if (lu || this.on(p, 'calm')) c *= .5;
      let b = d < 1.7 ? .74 : d < 4.6 ? lerp(.62, .47, (d - 1.7) / 2.9) : d < 7.3 ? lerp(.47, .42, (d - 4.6) / 2.7) : Math.max(.05, .42 - (d - 7.3) * (lu ? .01 : p.c.trait === 'deep' ? .05 : p.c.far > 5 ? .13 - .015 * (p.c.far - 5) : .13 + .005 * (5 - p.c.far))); const inside = clamp((4.2 - d) / 2.5, 0, 1); b *= lerp(p.k.sht, p.k.fin, inside); if (p.hot) b *= 1.1; if (this.behind(p)) b *= 1.15; if (p.c.trait === 'buzzer' && this.clock < 4) b *= 1.18; if (p.c.sk.id === 'calm' && this.on(p, 'calm')) b *= 1.12;
      if (p.c.trait === 'mid' && d > 2.4 && !K.three(p.x, p.z)) b *= 1.18; if (p.c.trait === 'team' && this.t - p.got < 1.1 && p.assist) b *= 1.08; b *= Math.max(p.boost > this.t ? p.bk || 1.1 : 1, p.oath > this.t ? OATH.b : 1); /* 誓約和其他加成取大的，不相乘 */ if (this.teamOn(p.team, 'unite')) b *= 1.15; b = Math.min(b, .95); const bk = Math.min(1, this.lift(p.x, 2.6, this.offBd(p, p.z), .7 + d * .13)); /* 要拋過籃板的角度比較難 */
      if (q === 0) { b = (b + (1 - b) * .7) * (1 - .4 * bk); return b * (1 - .5 * c); } return b * (1 - .4 * bk) * [0, .92, .55, .2][q] * (1 - .68 * c);
    }
    release(p, tr) {
      if (this.phase !== 'live') { p.f.rel = true; if (this.ft && this.ft.on && this.ft.p === p.id) G.RF.release(this, p, tr); return; }
      const f = p.f, b = this.ball; f.rel = true; const w = this.shotWin(p), er = tr - K.IDEAL, a = Math.abs(er); let q = a <= w ? 0 : a <= w + .065 ? 1 : a <= w + .14 ? 2 : 3; const c = this.contest(p), d = dHoop(p), three = f.fd && f.tp != null ? f.tp : K.three(p.x, p.z); let pr = this.pct(p, d, q, c); if (f.cs) pr = Math.min(.96, pr * (.85 + .03 * p.c.cs)); else if (f.v0 > 3.4) pr *= .86; if (f.fd) pr *= this.fadeP(p, f.fd, d); pr = Math.min(.96, pr * this.tacK(p)) * this.read(p, three ? '3' : f.fd ? 'k' + f.fd : 'j'); const gold = a <= K.GOLD && this.human[p.team] && this.isCtl(p); if (gold) { q = 0; pr = .98; } /* 剛好放在黃色區：不管距離和干擾，98% 會進 */ f.q = q; const go = this.r() < pr;
      p.s.fga++; if (three) p.s.tpa++; if (q === 0) p.s.per++; this.shot = { p: p.id, n: three ? 3 : 2, pr, q, c, how: 'jump', fd: f.fd || 0, go, u: this.isCtl(p), sky: this.on(p, 'sky') }; this.shotN++; const h = this.hand(p); b.x = h[0]; b.y = Math.max(b.y, h[1]); b.z = this.offBd(p, h[2]); const arc = .7 + d * .13 + (this.shot.sky ? 1.3 : 0); this.launch(go, q, arc + this.lift(b.x, b.y, b.z, arc)); this.e('shot', { p: p.id, q, er, c, n: this.shot.n, d, cs: f.cs, gold, fd: f.fd || 0 });
    }
    tacK(p) { return p.assist && this.t - p.got < 1.6 ? p.tk || 1 : 1; } // 傳球的人「戰術配合」高，接到球馬上出手會更準
    // 一直用同一招又不傳球，對手會看穿：命中變低、更容易被蓋
    read(p, kind) { const t = p.team, o = this.habit[t]; if (!this.passN) this.habit[t] = Math.min(1, o + (kind === this.habitK[t] ? .34 : .14)); else this.habit[t] = Math.max(0, o - .5); this.habitK[t] = kind; const h = this.habit[t]; if (h >= .5 && h > o) this.e('read', { team: t }); return h < .5 ? 1 : 1 - .55 * h; }
    // 從籃板後面或底線出手時，球要拋多高才不會撞到籃板。0 = 照平常的弧度就過得去
  lift(x, y, z, arc) {
    const g = K.GR, e = K.BR + .035; if (z >= K.BZ + .025 + e) return 0; for (let k = 0; k < 40; k++) { const top = Math.max(y, K.HY) + arc + k * .15, v = Math.sqrt(2 * g * (top - y)), t = v / g + Math.sqrt(2 * (top - K.HY) / g); let ok = true; for (let i = 1; i < 90 && ok; i++) { const u = t * i / 90, by = y + v * u - g * u * u / 2; if (by > K.BY0 - e && by < K.BY1 + e && Math.abs(x * (1 - i / 90)) < K.BW + e && Math.abs(z + (K.HZ - z) * i / 90 - K.BZ) < .025 + e) ok = false; } if (ok) return k * .15; } return 6;
  }
  offBd(p, z) { return Math.abs(p.x) > K.BW + .3 ? z : p.z < K.BZ ? Math.min(z, K.BZ - .36) : Math.max(z, K.BZ + .2); } // 站在籃板底下時，球拿在籃板外側才拋得上去
  launch(go, q, arc) { // 依照進或不進決定落點，之後交給物理
      const b = this.ball, r = this.r; let ox = 0, oz = 0; if (go) { const a = r() * TAU, m = r() * .03; ox = Math.cos(a) * m; oz = Math.sin(a) * m; } else { const dx = -b.x, dz = K.HZ - b.z, l = hyp(dx, dz) || 1, ux = dx / l, uz = dz / l, m = r.r(.2, .3) + (q >= 3 ? r.r(0, .22) : 0), k = r(), s = r() < .5 ? 1 : -1; const [al, ac] = k < .38 ? [m, r.r(-.1, .1)] : k < .74 ? [-m, r.r(-.1, .1)] : [r.r(-.1, .1), s * m]; ox = ux * al - uz * ac; oz = uz * al + ux * ac; }
      const T = [ox, K.HY, K.HZ + oz], top = Math.max(b.y, T[1]) + arc, g = K.GR; b.vy = Math.sqrt(2 * g * (top - b.y)); const t = b.vy / g + Math.sqrt(2 * (top - T[1]) / g); b.vx = (T[0] - b.x) / t; b.vz = (T[2] - b.z) / t; b.mode = 'shot'; b.last = b.owner ? b.owner.team : b.last; b.owner = null; b.t = 0; b.T = t; b.touch = 0; b.rim = false; b.still = 0; b.low = 0;
    }
    hand(p) { // 舉球時手的位置
      const s = Math.sin(p.yaw), c = Math.cos(p.yaw), r = p.st === 'shoot' && p.f.fd ? .04 : .2; return [p.x + s * r, 1.18 * p.c.h + p.y, p.z + c * r];
    }

    // ---------- 上籃與灌籃 ----------
    tryFin(p, i) {
      const d = dHoop(p); if (d < .7 || d > 4.7) return false; const hx = -p.x / d, hz = (K.HZ - p.z) / d, tow = p.vx * hx + p.vz * hz, st = i.x * hx + i.z * hz; const big = p.c.dnk >= 7 && d < 1.9; if (!(tow > 1.7 || st > .45 && (d < 2.4 || tow > .9) || big && this.guardIn(p, .9) == null)) return false;
      const er = this.on(p, 'erupt'), reach = 2.3 + (er ? 1 : 0) + p.c.dnk * .13 + (p.c.trait === 'fly' ? .5 : 0) + tow * .12; let kind = 'lay'; const near = this.guardIn(p, .72); if (p.c.dnk >= 5 && d < reach + .7 && (tow > 2.6 || big || er) && (near == null || er || p.c.trait === 'fly' || p.c.dnk >= 8 && this.r() < .45)) kind = 'dunk'; if (kind === 'lay' && d > 3.9) return false; this.startFin(p, kind, tow); return true;
    }
    // 灌籃款式不再隨機：起跳前看位置、防守、玩家想怎麼灌、個人習慣來選（dunk.js）
    guardIn(p, w) { // 往籃框的路上有沒有人
      const d = dHoop(p) || 1, hx = -p.x / d, hz = (K.HZ - p.z) / d; let best = null, bd = 9; for (const q of this.p) { if (q.team === p.team || q.st === 'stumble') continue; const rx = q.x - p.x, rz = q.z - p.z, al = rx * hx + rz * hz, ac = Math.abs(rx * hz - rz * hx); if (al > .1 && al < d + .3 && ac < w && al < bd) { bd = al; best = q; } } return best;
    }
    startFin(p, kind, v, T0) {
      const d = dHoop(p), a = Math.atan2(p.x, Math.max(p.z - K.HZ, -.1 * d)), off = kind === 'lay' ? .72 : .5; let ex = Math.sin(a) * off, ez = K.HZ + Math.cos(a) * off; if (ez < K.HZ - .08) ez = K.HZ - .08; if (kind === 'lay' && Math.abs(ex) < .3) ex = (p.hand || 1) * .3; const L = hyp(ex - p.x, ez - p.z), sp = clamp(v || 0, 4.6, 6.6) * (kind === 'lay' ? 1 : 1.02), toff = Math.min(L, kind === 'lay' ? 1.35 : T0 ? Math.min(1.5 + p.c.dnk * .09, Math.max(L * .55, L - 4.6 * (T0 - OO.UP))) : 1.5 + p.c.dnk * .09), air = kind === 'lay' ? .4 : T0 ? OO.UP + OO.HOLD : .46; let Tr = Math.max(.12, (L - toff) / sp); if (T0) Tr = Math.max(.05, T0 - OO.UP); const top = kind === 'lay' ? .5 + p.c.dnk * .02 : Math.max(.38, 3.33 - 1.36 * p.c.h);
      this.set(p, 'fin'); if (this.ball.owner === p) this.ball.re = true; p.f = { kind, x0: p.x, z0: p.z, ex, ez, kr: L ? (L - toff) / L : 0, Tr, Ta: air, top, a: Math.atan2(ex - p.x, ez - p.z), done: false, style: T0 ? this.r.i(3, 4) : kind === 'dunk' ? 10 : 0, c0: 0, oop: !!T0, v0: sp, t0: 0, pk: 0 }; if (L < .3) p.f.a = Math.atan2(-p.x, K.HZ - p.z); this.e('drive', { p: p.id, kind });
      for (const q of this.p) if (q.team !== p.team) q.ai.seen = null;
    }
    finStep(p, dt) {
      if (p.f.style >= 10 && !p.f.dc) return G.DNK.step(this, p, dt); const f = p.f, t = p.t, b = this.ball, own = b.owner === p; let u; if (own && !f.oop && !f.done && !f.dc && this.phase === 'live') { /* 衝籃框時再按一次投籃：拉桿。助跑時按的先記著，一離地就做 */ if (p.in.shE && t < f.Tr + f.Ta * .62) f.dq = true; if (f.dq && t >= f.Tr) this.clutch(p); }
      if (f.dc && t >= f.Tr) return this.clutchStep(p, dt, own); if (t < f.Tr) { u = f.kr * (t / f.Tr); p.y = 0; } else { if (!f.up && f.style >= 7 && own) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = b.x - p.x, z = b.z - p.z; f.k0 = [x * c - z * s, b.y - p.y, x * s + z * c]; } const q = (t - f.Tr) / f.Ta, fx = f.style >= 7; u = lerp(f.kr, 1, fx ? 1 - Math.pow(1 - Math.min(1, q), 1.4) : Math.min(1, q)); if (fx) p.y = q < .52 ? (f.top + f.pk) * (1 - Math.pow(q / .52 - 1, 2)) : f.top + f.pk * (1 - Math.pow(Math.min(1, (q - .52) / .48), 2)); else if (f.oop) p.y = this.oopY(f, t - f.Tr); else { const h = 1 - Math.pow((t - f.Tr) / (f.Ta * .92) - 1, 2); p.y = Math.max(0, f.top * h); } if (!f.up) { f.up = true; this.e('takeoff', { p: p.id, kind: f.kind, style: f.style }); } }
      p.x = lerp(f.x0, f.ex, u); p.z = lerp(f.z0, f.ez, u); p.yaw = dampAng(p.yaw, f.a, 14, dt); if (!f.done && this.phase === 'live' && (own ? t > f.Tr + f.Ta * .15 : f.oop && b.mode === 'pass' && b.to === p && b.t > b.T - .2) && this.finBlock(p, own)) return; if (!f.done && (own || f.oop) && t >= f.Tr + (f.oop && !own ? OO.UP + .1 : f.Ta * (f.kind === 'lay' ? .86 : 1))) { f.done = true; if (own && this.phase === 'live') this.finEnd(p); else { p.vy = 0; this.set(p, 'fall'); return; } }
      if (f.done || !own && !f.oop) { if (p.st !== 'fin') return; if (p.y <= 0.001 && t > f.Tr + f.Ta) { p.y = 0; this.set(p, 'land'); } else if (!own && !f.done) { this.set(p, 'fall'); } }
    }
    // ---------- 拉桿 ----------
    // 第一下太遠變成假投：還在往籃框衝就接著切進去拉桿
    fakeGo(p) { const d = dHoop(p), v = p.f && p.f.tow || 0; if (v < 1.7 || d < .7 || d > 5) return false; this.startFin(p, p.c.dnk >= DC.DNK ? 'dunk' : 'lay', v); p.f.dq = true; return true; }
    // 在空中改變主意：球先收下來，閃過封阻，再從另一邊放。灌籃高的人直接扣
    clutch(p) {
      const f = p.f, t = p.t, dunk = f.kind !== 'lay' || p.c.dnk >= DC.DNK, vx = (f.ex - f.x0) * (1 - f.kr) / f.Ta, vz = (f.ez - f.z0) * (1 - f.kr) / f.Ta, near = this.guardIn(p, 1.2), W = dunk ? DC.WD : DC.WL; let ex, ez;
      if (dunk) { const d = dHoop(p), a = Math.atan2(p.x, Math.max(p.z - K.HZ, -.1 * d)); ex = Math.sin(a) * .5; ez = Math.max(K.HZ - .08, K.HZ + Math.cos(a) * .5); f.top = Math.max(.38, 3.33 - 1.36 * p.c.h); }
      else { /* 推左右決定從哪邊放；沒推就到籃框的另一邊 */ const s = Math.abs(p.in.x) > .35 ? Math.sign(p.in.x) : Math.abs(p.x) > .25 ? -Math.sign(p.x) : near && Math.abs(near.x - p.x) > .05 ? -Math.sign(near.x - p.x) : p.hand; ex = s * .62; ez = K.HZ + .1; f.top = .5 + p.c.dnk * .02; }
      f.pk = Math.max(f.top + DC.PK, p.y); const w0 = DC.TP * (1 - Math.sqrt(Math.max(0, 1 - p.y / f.pk))), T = W - w0, D = hyp(ex - p.x, ez - p.z), m = Math.min(1, 2.2 * D / (hyp(vx, vz) * T || 1)); f.dc = true; f.kind = dunk ? 'dunk' : 'lay'; f.style = dunk ? 5 : 6; f.x0 = p.x; f.z0 = p.z; f.ex = ex; f.ez = ez; f.mx = vx * T * m; f.mz = vz * T * m; f.t1 = t; f.T = T; f.tw = t - w0; f.Ta = t - f.Tr + T; f.h0 = p.hand > 0 ? -1 : 1; f.low = p.z < 1.35 && Math.abs(p.x) < 1.4;
      if (dunk) { f.a = f.a2 = Math.atan2(ex - p.x, ez - p.z); if (D < .3) f.a = f.a2 = Math.atan2(-p.x, K.HZ - p.z); f.h1 = p.hand; } else { /* 放球時轉向籃板或球場，用靠籃框那隻手 */ if (D > .3) f.a = Math.atan2(ex - p.x, ez - p.z); f.a2 = f.a + angDiff(f.a, Math.abs(angDiff(f.a, Math.PI)) < 1.65 ? Math.PI : 0) * .8; f.h1 = -ex * Math.cos(f.a2) < 0 ? 1 : -1; }
      p.sta = Math.max(0, p.sta - .08); this.ball.re = true; this.e('clutch', { p: p.id, dunk });
    }
    clutchStep(p, dt, own) {
      const f = p.f, t = p.t, lay = f.kind === 'lay', s = clamp((t - f.t1) / f.T, 0, 1), u = (t - f.Tr) / f.Ta, w = t - f.tw, q = s * s * (3 - 2 * s) + .3 * s * s * (s - 1), j = s * (1 - s) * (1 - s); if (!f.up) { f.up = true; this.e('takeoff', { p: p.id, kind: f.kind }); }
      p.x = f.x0 + (f.ex - f.x0) * q + f.mx * j; p.z = f.z0 + (f.ez - f.z0) * q + f.mz * j; p.y = Math.max(0, lay || w < DC.TP ? f.pk * (1 - Math.pow(w / DC.TP - 1, 2)) : f.pk - DC.PK * Math.pow(Math.min(1, (w - DC.TP) / (DC.WD - DC.TP)), 2)); p.yaw = dampAng(p.yaw, u < .42 ? f.a : f.a2, 13, dt); if (u > .46 && own) p.hand = f.h1;
      if (!f.done && !own) { this.set(p, 'fall'); return; } if (!f.done && this.phase === 'live') { if (u > DC.B + .04 && this.finBlock(p, own)) return; if (u >= (lay ? .86 : 1)) { f.done = true; this.finEnd(p); } }
      if (p.st === 'fin' && p.y <= .001 && u > 1) { p.y = 0; this.set(p, 'land'); }
    }
    // 拉桿時球在手上的位置 [右, 高, 前]：舉起來 → 收到腰邊、換到另一側 → 伸出去放（或扣）
    clutchHand(p, u) {
      const f = p.f, h = p.c.h, a = f.h0, z = f.h1 > 0 ? -1 : 1, A = [.16 * a, (f.low ? .95 : 1.2) * h, .36], B = [.3 * a, .64 * h, .3], C = [.22 * z, .68 * h, .36], c = Math.cos(p.yaw), s = Math.sin(p.yaw), wx = -Math.sign(f.ex) * .21, wz = -.04, E = f.kind === 'lay' ? [wx * c - wz * s, 1.25 * h, wx * s + wz * c] : [.06 * z, 1.36 * h, .32], M = (x, y, k) => [0, 1, 2].map(i => lerp(x[i], y[i], k)); if (f.kind !== 'lay') { B[0] = .16 * a; C[0] = .1 * z; }
      if (u < DC.A) return M([.2 * a, .8 * h, .32], A, smooth(u / DC.A)); if (u < .38) return M(A, B, smooth((u - DC.A) / (.38 - DC.A))); if (u < DC.B) return M(B, C, smooth((u - .38) / (DC.B - .38))); return M(C, E, smooth(clamp((u - DC.B) / ((f.kind === 'lay' ? .84 : .98) - DC.B), 0, 1)));
    }
    // 空接的高度：先衝到最高點等球，抓到以後邊落下邊砸框
    oopY(f, t) { return Math.max(0, t < OO.TOP ? (f.top + OO.PK) * (1 - Math.pow(t / OO.TOP - 1, 2)) : f.top + OO.PK * (1 - Math.pow(Math.min(1, (t - OO.TOP) / (OO.UP + OO.HOLD - OO.TOP)), 2))); }
    // 空接時球在手上的位置 [右, 高, 前]：k=0 舉到最高抓到球 → 拉到腦後 → k=1 砸到框上
    oopHand(p, k) { const h = p.c.h, s = p.hand > 0 ? -1 : 1, A = [.14 * s, 1.36 * h, .28], B = [.2 * s, 1.13 * h, -.48], C = [.06 * s, 1.36 * h, .32]; if (p.f && p.f.style === 4) { /* 雙手：球在正中間，從頭頂往後拉 */ A[0] = B[0] = C[0] = 0; A[1] = 1.33 * h; B[1] = 1.14 * h; B[2] = -.36; } const u = k < .5 ? smooth(k / .5) : Math.pow((k - .5) / .5, 1.6), a = k < .5 ? A : B, b = k < .5 ? B : C; return [0, 1, 2].map(i => lerp(a[i], b[i], u)); }
    // 火鍋能力高的人在最高點停得比較久，手搆得到球的時間比較長
  air(q) { if (q.st !== 'jump' || !q.f.v0) return q.y; const tp = q.f.v0 / JG, w = .009 * q.c.big, t = q.t < tp ? Math.min(tp, q.t + w) : Math.max(tp, q.t - w); return Math.max(q.y, q.f.v0 * t - JG * t * t / 2); }
  blkP(q) { return (this.on(q, 'tower') ? 1.5 : 1) * (.42 + .033 * q.c.big) * this.lv[q.team].blk * (1 + this.habit[1 - q.team] * .5); }
    // 上籃、灌籃、空接在空中就能被蓋：防守者要跳起來，手碰得到球。每次起跳只有一次機會
    finBlock(p, own) {
      const b = this.ball, f = p.f, dunk = f.kind !== 'lay', x = own ? b.x : p.x, z = own ? b.z : p.z, y = own ? b.y : 1.33 * p.c.h + p.y; for (const q of this.p) {
        if (q.team === p.team || q.st !== 'jump' || q.f.hit) continue; const wall = q.c.trait === 'wall', d = hyp(q.x + Math.sin(q.yaw) * .25 - x, q.z + Math.cos(q.yaw) * .25 - z), R = .84 + (wall ? .16 : 0) + (this.on(q, 'tower') ? .3 : 0) + q.c.big * .012; if (own && p.t < f.Tr + f.Ta * ((G.DNK.fx(f.style) ? .76 : .42) - .024 * q.c.big) || d > R || y > q.k.reach + this.air(q) + (own ? .24 : .36)) continue; q.f.hit = true;
        q.f.miss = 1; if (this.r() < clamp(this.blkP(q) * (f.oop ? .64 : G.DNK.fx(f.style) ? .55 /* 款式是隨機的：滯空久的也要跟其他款一樣好進 */ : .92) * (dunk ? .95 - (p.c.dnk - 6) * .03 : 1) * (p.c.trait === 'fly' ? .75 : p.c.trait === 'slip' ? .5 : p.c.trait === 'cross' ? .55 : 1) * (1.14 - .035 * p.c.spd) /* 腳步快的比較難蓋 */ * (f.dc ? dunk ? .42 : .55 : 1) * (this.on(p, 'erupt') ? .25 : this.on(p, 'dozer') ? .6 : 1) * (1 - d / R * .3) * (f.nv ? SG.blk : 1), 0, .9)) { q.f.miss = 0; f.done = true; p.s.fga++; b.owner = null; b.last = p.team; b.x = x; b.y = y; b.z = z; this.shot = { p: p.id, n: 2, pr: 0, q: 1, c: 1, how: f.oop ? 'oop' : f.kind, go: false }; this.shotN++; this.swat(q); this.set(p, 'fall'); return true; } G.RF.contact(this, q, p); if (this.phase !== 'live') return true;
      } return false;
    }
    finEnd(p) {
      const f = p.f, b = this.ball, c = this.contest(p) * (f.nv ? SG.blk : 1) * (G.DNK.fx(f.style) ? .8 : 1), dunk = f.kind !== 'lay'; let pr = dunk ? .97 * (1 - (p.c.trait === 'fly' ? .22 : .42) * c) : .86 * p.k.fin * (1 - (p.c.trait === 'bull' ? .42 : .62 - (p.c.post - 6) * .012) * c); if (f.dc) pr = dunk ? .97 * (.89 + .01 * p.c.dnk) * (1 - (p.c.trait === 'fly' ? .08 : .16) * c) : .86 * p.k.fin * (.8 + .016 * p.c.fin) * (1 - .34 * c); /* 拉桿：沒人守時比直接上難一點，有人封時划算 */ if (this.on(p, 'erupt') && dunk) pr = .97; /* 空接原本要乘 .93，現在人在空中多停 HOLD 秒、干擾變多，這個代價已經算在 c 裡 */ if (this.behind(p)) pr *= 1.08; if (p.dm && p.dm.t > this.t) pr += (1 - pr) * p.dm.k; pr = Math.min(.97, pr * this.tacK(p)) * this.read(p, 'f'); const go = this.r() < pr; p.s.fga++; b.last = p.team; this.shot = { p: p.id, n: 2, pr, q: 1, c, how: f.oop ? 'oop' : f.kind, go, u: this.isCtl(p), style: dunk ? f.style : 0, sg: f.sg || 0, dc: !!f.dc }; this.shotN++;
      if (dunk) { let post = null; for (const q of this.p) if (q.team !== p.team && dist(p, q) < 1.35) post = q; if (go) { b.owner = null; b.mode = 'net'; b.y = clamp(b.y, K.HY - .02, K.HY + .16); b.vx = b.vz = 0; b.vy = -6.5; b.t = 0; f.made = true; this.set(p, 'hang'); p.s.dnk++; { /* 隔扣：擋在路上、跳起來封或站在籃下的人被扣倒在地 */ post = null; let bd = 1.3; for (const q of this.p) { if (q.team === p.team || q.st === 'stumble') continue; const d = Math.min(dist(p, q), dHoop(q) + .15); if (d < bd) { bd = d; post = q; } } if (post) { const q = post, a = dist(p, q) > .15 ? Math.atan2(q.x - p.x, q.z - p.z) : f.a; this.set(q, 'stumble'); q.T = 1.35; q.f = { x: Math.sin(a) * 3, z: Math.cos(a) * 3, a: a + Math.PI, big: true }; q.yaw = a + Math.PI; q.ai.jumpAt = -1; } } this.e('dunk', { p: p.id, post: post ? post.id : -1, oop: f.oop, style: f.style, sg: f.sg, dc: !!f.dc }); this.made(); } else { b.owner = null; b.mode = 'loose'; b.x = Math.sin(f.a) * .1; b.z = K.HZ + .1; b.y = K.HY + .3; const a = this.r.r(-1.2, 1.2); b.vx = Math.sin(a) * 3.4; b.vz = Math.cos(a) * 3.2; b.vy = 3.4; b.t = 0; b.touch = 0; b.rim = true; b.still = b.low = 0; this.set(p, 'fall'); p.vy = -.5; this.e('clank', { p: p.id }); this.miss(); } }
      else if (f.dc) { b.y = Math.max(2.7, b.y); b.z = this.offBd(p, b.z); this.launch(go, 1, .3); this.e('layup', { p: p.id, c, dc: true }); }
      else { const h = this.hand(p); b.x = h[0]; b.z = h[2]; b.y = Math.max(2.5, h[1]); this.launch(go, 1, .32); this.e('layup', { p: p.id, c }); }
    }
    made() {
      const s = this.shot; if (!s || this.phase !== 'live') return; this.shotP = s.p; const p = this.p[s.p]; p.s.fgm++; if (s.n === 3) p.s.tpm++; p.streak++; const need = p.c.trait === 'hot' ? 2 : 3; if (p.streak >= need && !p.hot) { p.hot = true; this.e('hot', { p: p.id }); } const L = this.lastPass; if (L && L.to === p.id && this.t - L.t < 4) { this.p[L.from].s.ast++; this.e('assist', { p: L.from, u: this.human[p.team] }); /* 傳完球就換控接球的人，所以真人隊的助攻都算真人的 */ } this.addScore(p, s.n, s.how, s.u, s.dc); { /* 同一個人連進三球，中間隊友沒進球 */ const R = this.run[p.team], n = R && R.p === p.id ? R.n + 1 : 1; this.run[p.team] = { p: p.id, n }; if (n % 3 === 0 && !this.o.gym && !this.o.calm) this.e('show', { p: p.id, n }); } this.shot = null; this.lastPass = null; this.dead('score', 1 - p.team, s.how === 'dunk' || s.how === 'oop' ? 1.7 : 1.15);
    }
    miss() { const s = this.shot; if (s && !s.m) { s.m = true; const p = this.p[s.p], R = this.run[p.team]; if (R && R.p === p.id) this.run[p.team] = null; p.streak = 0; if (p.hot) { p.hot = false; this.e('cool', { p: p.id }); } } }

    // ---------- 傳球 ----------
    bestPass(p, dx = 0, dz = 0) { // 依照搖桿方向或空檔挑隊友
      let best = null, bs = -1e9; const m = hyp(dx, dz); for (const q of this.team(p.team)) { if (q === p || q.st === 'stumble') continue; const rx = q.x - p.x, rz = q.z - p.z, d = hyp(rx, rz) || 1; let s = this.open(q) * .8 + this.lane(p, q) * 1.2 - d * .05 + (q.ai.cut > 0 && dHoop(q) < 4 ? 1.2 : 0) + (this.oopOk(q) ? 2.2 : 0); if (m > .3) s += (rx * dx + rz * dz) / d / m * 4; if (s > bs) { bs = s; best = q; } } return best;
    }
    // 空接：會灌籃（灌籃 6 以上）的隊友正往籃框衝，前面又沒人擋
    oopOk(q) { const d = dHoop(q); return this.cleared && q.c.dnk >= 6 && q.st === 'move' && d < 5 && d > 1.5 && (q.vx * -q.x + q.vz * (K.HZ - q.z)) / d > 2.2 && this.guardIn(q, .6) == null; }
    oopOf(p) { let best = null; for (const q of this.team(p.team)) if (q !== p && this.oopOk(q) && (!best || q.c.dnk > best.c.dnk)) best = q; return best; }
    callOop(p, i) { // 叫會灌籃的隊友往籃框衝
      if (this.t < this.callT[p.team] || !this.cleared) return; let best = null, bs = -9; const m = hyp(i.x, i.z); let any = false; for (const q of this.team(p.team)) { if (q === p || q.c.dnk < 6) continue; any = true; if (q.st !== 'move') continue; const d = dist(p, q) || 1; let s = q.c.dnk * .15 - (this.guardIn(q, .6) ? 1 : 0) - Math.abs(dHoop(q) - 4.5) * .2; if (m > .3) s += ((q.x - p.x) * i.x + (q.z - p.z) * i.z) / d / m * 2; if (s > bs) { bs = s; best = q; } }
      if (!any) { this.callT[p.team] = this.t + 1.5; this.e('nocall', { p: p.id }); return; } if (!best) return; this.callT[p.team] = this.t + 1.6; const a = best.ai; a.cut = 2; a.call = this.t + 1.4; a.n = .3; a.tx = clamp(best.x, -.4, .4); a.tz = K.HZ + .8; this.e('call', { p: best.id });
    }
    // ---------- 擋拆 ----------
    // 叫隊友上來，站住擋住防守自己的人，擋完往籃下切（外線準、不會灌的人改成拉到三分線外）。推左右決定擋哪一邊
    callPick(p, i) {
      const t = p.team; if (this.pk || this.t < this.pkT[t]) return; const no = w => { this.pkT[t] = this.t + 1; this.e('nopick', { p: p.id, w }); }, here = q => !(this.o.gym && this.o.out.includes(q.id)); if (!this.cleared) return no(0); const g = this.team(1 - t).find(q => this.mark[q.id] === p.id && here(q)); if (!g || dist(g, p) > 5) return no(1);
      let s = null, bs = -1e9; for (const q of this.team(t)) { if (q === p || q.st !== 'move' || !here(q)) continue; const v = (q.c.trait === 'pick' ? .8 : 0) + q.c.big * .12 + Math.max(q.c.dnk, q.c.fin) * .05 - dist(q, g) * .14; if (v > bs) { bs = v; s = q; } } if (!s) return no(1);
      const d = dHoop(p) || 1, rx = (K.HZ - p.z) / d, rz = p.x / d, w = i.x * rx + i.z * rz; let sd = Math.abs(w) > .3 ? Math.sign(w) : Math.sign((s.x - g.x) * rx + (s.z - g.z) * rz) || 1; if (Math.abs(w) <= .3 && Math.abs(p.x + sd * rx * 2.4) > 6.8) sd = -sd; s.ai.cut = 0; this.pk = { s: s.id, h: p.id, g: g.id, d: sd, t: this.t, ph: 0, at: 0, hit: 0, by: {} }; this.e('scall', { p: s.id, h: p.id });
    }
    pickSpot() { const k = this.pk, h = this.p[k.h], g = this.p[k.g], d = dHoop(h) || 1, hx = -h.x / d, hz = (K.HZ - h.z) / d; return { x: clamp(g.x + k.d * hz * .92 - hx * .12, -K.W + .3, K.W - .3), z: g.z - k.d * hx * .92 - hz * .12 }; }
    pickStep() {
      const k = this.pk, b = this.ball, s = this.p[k.s], h = this.p[k.h], live = this.phase === 'live'; if (!live || b.owner !== h || h.st === 'shoot' || h.st === 'fin' || s.st === 'stumble') return this.endPick(live && k.ph === 1 && s.st === 'screen' && b.to !== s);
      if (!k.ph) { const g = this.team(1 - h.team).find(q => this.mark[q.id] === h.id); if (g) k.g = g.id; const d = dist(s, this.pickSpot()), el = this.t - k.t; if (s.st === 'move' && (d < .3 || d < .8 && el > 1.7)) { k.ph = 1; k.at = this.t; this.set(s, 'screen'); this.e('set', { p: s.id }); } else if (el > 2.8) this.endPick(false); return; }
      const d = dHoop(h) || 1, side = ((h.x - s.x) * (K.HZ - h.z) + (h.z - s.z) * h.x) / d * k.d, el = this.t - k.at; if (side > .05 && !k.by[k.g]) { const g = this.p[k.g]; if (dist(g, s) < 1.3 && dist(h, s) < 1.7) this.hitScr(s, g); } if (el > .3 && (side > .35 || d < dHoop(s) - .35) || k.hit && this.t - k.hit > .4 || el > 2.2) this.endPick(true);
    }
    // 撞上擋人的：慢下來一會兒，禁區能力高的擋得久，聰明的對手繞得快
    hitScr(s, q) { const k = this.pk; if (k.by[q.id]) return; k.by[q.id] = 1; q.scr = this.t + (.4 + .05 * s.c.big + (s.c.trait === 'pick' ? .3 : 0)) * (1.25 - .35 * this.lv[q.team].wis) * (.88 + .02 * s.c.tac); if (q.id === k.g) { k.hit = this.t; this.e('screen', { p: s.id, q: q.id }); } }
    endPick(roll) {
      const k = this.pk, s = this.p[k.s], a = s.ai; this.pk = null; this.pkT[s.team] = this.t + 1.3; s.ai.call = 0; if (s.st === 'screen') this.set(s, 'move'); if (!roll) return; const pop = s.c.sht >= 7 && s.c.dnk < 6; a.call = this.t + .9; if (pop) { const an = Math.atan2(s.x, Math.max(.8, s.z - K.HZ)); a.cut = 0; a.tx = clamp(Math.sin(an) * 7.3, -6.9, 6.9); a.tz = K.HZ + Math.cos(an) * 7.3; a.n = 2; } else { a.cut = 1.9; a.n = .3; a.tx = clamp(-k.d * .5, -.6, .6); a.tz = K.HZ + .9; } /* 防守擋人那位的要二選一：出來攔持球的人，或跟著切入的人 */ const w = this.lv[1 - s.team].wis; this.pkr = { s: s.id, h: k.h, t0: this.t, t: this.t + 1.2 - .4 * w, show: this.r() < (pop ? .25 : k.hit ? .65 : .4) }; this.e('roll', { p: s.id, pop });
    }
    open(q) { let d = 4; for (const e of this.p) if (e.team !== q.team && e.st !== 'stumble') d = Math.min(d, dist(e, q)); return d; }
    lane(a, b2) { const dx = b2.x - a.x, dz = b2.z - a.z, L = hyp(dx, dz) || 1; let m = 2; for (const e of this.p) { if (e.team === a.team) continue; const u = ((e.x - a.x) * dx + (e.z - a.z) * dz) / L; if (u < .5 || u > L + .2) continue; m = Math.min(m, Math.abs((e.x - a.x) * dz - (e.z - a.z) * dx) / L); } return m; }
    pass(p, to) {
      const b = this.ball, q = to >= 0 && this.p[to] && this.p[to].team === p.team && to !== p.id ? this.p[to] : this.bestPass(p, p.in.x, p.in.z); if (!q || q.st === 'stumble') return; const d = dist(p, q), dq = dHoop(q), tow = (q.vx * -q.x + q.vz * (K.HZ - q.z)) / (dq || 1);
      const oop = this.oopOk(q); const eye = p.c.trait === 'eye' ? 1.18 : 1, roll = !!this.pkr && this.pkr.s === q.id && this.t < this.pkr.t0 + 1.8, lob = !oop && d > (roll ? 2 : 4) && this.lane(p, q) < .75; /* 傳給擋完切入的人：從攔的人頭上過，比較難抄 */ const T = oop ? clamp(dq / 5.6 + .44, .9, 1.2) : Math.max(.2, d / ((lob ? 9 : 13) * eye)); let cx = q.x + q.vx * T * .75, cz = q.z + q.vz * T * .75, cy = 1.35; if (oop) { this.startFin(q, 'dunk', tow, T); /* 接球點：他那時人在空中的位置，加上往上伸直的那隻手 */ const f = q.f, u = lerp(f.kr, 1, OO.UP / f.Ta), o = this.oopHand(q, 0), sa = Math.sin(f.a), ca = Math.cos(f.a); cx = lerp(f.x0, f.ex, u) + ca * o[0] + sa * o[2]; cz = lerp(f.z0, f.ez, u) - sa * o[0] + ca * o[2]; cy = o[1] + this.oopY(f, OO.UP); } cx = clamp(cx, -K.W + .3, K.W - .3); cz = clamp(cz, .3, K.L - .3);
      const h = [p.x + Math.sin(p.yaw) * .2, 1.35 + p.y, p.z + Math.cos(p.yaw) * .2]; this.set(p, 'pass'); p.f = { a: Math.atan2(cx - p.x, cz - p.z) }; Object.assign(b, { x: h[0], y: h[1], z: h[2], mode: 'pass', owner: null, from: p, to: q, t: 0, T, cx, cz, cy, oop, safe: this.on(p, 'hawk') || p.fkT > this.t, dm: p.dmT > this.t ? p.dmK : 0, last: p.team, vx: (cx - h[0]) / T, vz: (cz - h[2]) / T, vy: (cy - h[1]) / T + K.GR * T / 2, tried: {}, still: 0, low: 0 }); p.dmT = p.fkT = 0; this.lastPass = null; b.passT = this.t; b.roll = roll; this.passN++; if (this.human[p.team]) this.ctl[p.team] = q.id; this.e('pass', { p: p.id, to: q.id, oop, lob });
    }
    passStep(dt) {
      const b = this.ball, q = b.to; for (const e of this.p) { if (b.safe || e.team === b.last || b.tried[e.id] || e.st === 'stumble' || e.st === 'fin') continue; const d = dist(e, b), rc = .5 + e.k.stl * .16 + (e.c.trait === 'hands' ? .2 : e.c.trait === 'read' ? .25 : 0); if (d > rc || b.t < .05 || b.y > 1.25 * e.c.h + e.y + .15) continue; b.tried[e.id] = 1; const near = dist(e, b.from) < 1.1; const ch = (near ? .12 : .36) * e.k.stl * (this.lv[e.team].wis * .5 + .55) * (e.st === 'jump' || e.st === 'steal' ? 1.5 : 1) * (b.from.c.trait === 'eye' ? .5 : 1) * (1.15 - .025 * b.from.c.tac) * (b.oop && e.st !== 'jump' ? .45 : 1) * (b.roll && !b.oop ? .5 : 1) * (e.c.trait === 'read' ? 1.3 : 1); if (this.r() < ch) { if (this.r() < .62) { e.s.stl++; this.e('steal', { p: e.id, how: 'pass' }); this.grab(e); } else { b.mode = 'loose'; b.t = 0; b.last = e.team; b.vx = b.vx * -.15 + this.r.r(-2, 2); b.vz = b.vz * -.15 + this.r.r(-1, 2.5); b.vy = 1.6; b.touch = 0; this.e('deflect', { p: e.id }); } return; } }
      if (b.t >= b.T) { if (b.oop) { if (q.st === 'fin' && dist(q, b) < 1.1) { /* 先抓到球，過 HOLD 秒才由 finStep 砸進去 */ b.mode = 'held'; b.owner = q; b.re = true; b.t = 0; q.got = this.t; this.lastPass = { from: b.from.id, to: q.id, t: this.t }; q.t = q.f.Tr + OO.UP; return; } }
        else if (dist(q, b) < 1.15 && q.st !== 'stumble') { this.lastPass = { from: b.from.id, to: q.id, t: this.t }; q.assist = 1; q.tk = 1 + (b.from.c.tac - 6) * .01; if (b.dm) { q.dm = { t: this.t + 2.2, k: b.dm, c: '#ffd24a' }; this.e('dime', { p: q.id }); } if (b.from.c.trait === 'eye') { q.boost = this.t + (b.safe ? 2.2 : 1.6); q.bk = b.safe ? 1.22 : 1.1; } if (b.roll && dHoop(q) < 5) { q.bk = Math.max(q.c.trait === 'pick' ? 1.2 : 1.12, q.boost > this.t ? q.bk || 1 : 1); q.boost = Math.max(q.boost || 0, this.t + 1.3); } this.grab(q, true); return; } b.mode = 'loose'; b.t = 0; b.touch = 0; }
    }

    // ---------- 晃人、抄截 ----------
    // 花式運球：同一顆鍵，看推的方向決定哪一招。不推＝跨下、往籃框＝變向、往旁邊＝側併步、往後＝後撤步，跨下或變向後馬上往籃框再按一次＝轉身
    moveOf(p, x, z) { const m = hyp(x, z); if (m < .3) return 'leg'; const hx = -p.x, hz = K.HZ - p.z, u = (x * hx + z * hz) / (m * (hyp(hx, hz) || 1)); return u < -.45 ? 'back' : u < .38 ? 'side' : this.t - (p.lmT ?? -9) < 1 && (p.lm === 'leg' || p.lm === 'cross') ? 'spin' : 'cross'; }
    cross(p, i) {
      const w = this.moveOf(p, i.x, i.z), D = MV[w], tr = p.c.trait === 'cross', combo = this.t - (p.lmT ?? -9) < 1 && p.lm !== w; let x = i.x, z = i.z; const m = hyp(x, z), v = D.v * p.k.spd; if (m < .3) { x = z = 0; } else { x /= m; z /= m; }
      this.set(p, 'cross'); p.f = w === 'leg' ? { m: w, x: p.vx * .45, z: p.vz * .45 } : { m: w, x: x * v, z: z * v }; if (D.flip) p.hand = -p.hand; p.cd = D.cd * (tr ? .66 : 1) * (1.12 - .02 * p.c.hdl); p.sta = Math.max(0, p.sta - D.sta); p.spam += D.spam; p.lm = w; p.lmT = this.t; this.ball.re = true; this.e('cross', { p: p.id, m: w });
      for (const q of this.p) { if (q.team === p.team || q.y > 0 || q.st === 'stumble') continue; const rx = q.x - p.x, rz = q.z - p.z, d = hyp(rx, rz); if (d > 1.9) continue; const opp = -(q.vx * x + q.vz * z) / 4; let ch = D.ch + clamp(opp, -.1, 1) * .3 + (q.st === 'steal' ? .4 : 0) + (tr ? .1 : 0) + (combo ? .08 : 0) + (p.k.spd - q.k.spd) * .8 + (p.c.hdl - 6) * .015; if (p.spam > 1.6) ch *= .3; ch *= 1.25 - this.lv[q.team].wis * .4; if (this.r() < ch) { const big = this.r() < .28; this.set(q, 'stumble'); q.T = big ? 1.25 : .62; q.f = { x: q.vx * .6 - x * 1.5, z: q.vz * .6 - z * 1.5, big }; if (big) p.s.ank++; this.e(big ? 'ankle' : 'beat', { p: p.id, q: q.id }); } }
    }
    // 做動作時先按投籃也算數，動作一到位馬上出手
    crossStep(p, i, own) {
      const f = p.f, D = MV[f.m], XT = G.SigX.is(f.m) ? G.SigX.T(f) : 0; if (own && (i.mv || i.sg) && p.sig && this.phase === 'live' && G.SigX.second(this, p, i)) return; if (own && (i.sg || i.mv && !(this.isCtl(p) && this.human[p.team])) && p.sig) { if (f.m !== p.sig && this.sigOk(p, i.sg) || this.zigOk(p)) f.sg = true; p.mvT = this.t; } if (own && i.ps && SG.hit[f.m]) { f.ps = true; f.to = i.to; } if (f.sg && own && p.t > .16 && this.phase === 'live') { this.sigMove(p, i); return; } if (own && i.shE) { if (f.bt != null) f.db = true; f.bt = this.t; f.bd = i.fd; f.rl = false; } if (f.bt != null && !i.sh) f.rl = true; if (p.t < (XT || (f.bt != null ? D.go : D.T))) return; const bt = f.bt, rl = f.rl, db = f.db; if (own && D.step && !f.thru && !f.two) { p.vx *= .25; p.vz *= .25; } this.set(p, 'move'); if (f.m === p.sig) p.ai.dec = 0; if ((f.m === 'nspin' || D.fin && (f.bt != null || !this.isCtl(p))) && own && this.phase === 'live') { p.f = f; if (f.fin && this.sigFin(p)) { if (db && p.st === 'fin') p.f.dq = true; return; } p.rush = Math.max(p.rush || 0, this.t + .6); } if (f.ok && SG.rush[f.m] && (f.hit || !G.SigX.is(f.m))) p.rush = Math.max(p.rush || 0, this.t + SG.rush[f.m]); if (f.ps && own && this.phase === 'live') { this.pass(p, f.to); return; } if (!own || bt == null || this.phase !== 'live') return;
      this.moveActs(p, Object.assign({}, i, { shE: 1, fd: f.bd, oo: 0, ps: 0, mv: 0, sg: 0, pr: null }), own); if (p.st === 'fin' && db) p.f.dq = true; if (p.st === 'shoot') { p.f.pr = true; p.hoff = this.t - bt - p.t; if (rl) p.f.want = K.IDEAL - this.shotWin(p) - .1; }
    }
    // ---------- 專屬運球 ----------
    sigOk(p, now) { return !!p.sig && (now || this.t - p.mvT < 1) && this.t - p.sgT > SG.cd && p.sta > .12; }
    zigOk(p) { return p.sig === 'zigs' && p.zn > 0 && p.zn < 3 && this.t - p.sgT < .8 && p.sta > .08; } // 電光連切：第一下之後還能馬上再切兩下
    sigMove(p, i) {
      const zg = this.zigOk(p), w = p.sig, D = MV[w], d = dHoop(p) || 1, hx = -p.x / d, hz = (K.HZ - p.z) / d, m = hyp(i.x, i.z), fw = m < .3 ? 0 : (i.x * hx + i.z * hz) / m, la = m < .3 ? 0 : (i.x * hz - i.z * hx) / m, f = { m: w }; let near = null; for (const q of this.p) if (q.team !== p.team && q.y <= 0 && q.st !== 'stumble' && dist(q, p) < 2.6 && (!near || dist(q, p) < dist(near, p))) near = q;
      let sd = Math.abs(la) > .3 ? Math.sign(la) : near ? ((near.x - p.x) * hz - (near.z - p.z) * hx > 0 ? -1 : 1) : -p.hand; if (zg && Math.abs(la) <= .6) sd = -p.zs; const XD = G.SigX.is(w); if (XD) sd = G.SigX.side(this, p, w, near, { hx, hz, sd }); if (Math.abs(la) <= .3 && Math.abs(p.x + hz * sd * 2.2) > K.W - .4 && !(XD && !D.flip)) sd = -sd; const XO = { hx, hz, m, fw, la, sd, d, near, i }; const v = D.v * p.k.spd, dir = (a, k) => { const b = Math.sqrt(1 - a * a) * sd; return [(hx * a + hz * b) * k, (hz * a - hx * b) * k]; };
      XO.dir = dir; if (XD) { G.SigX.start(this, p, i, f, XO); sd = f.sd; } else if (w === 'ghost') { const a = clamp(fw, -.65, .72); [f.x, f.z] = dir(a, v); f.thru = a > .45; } else if (w !== 'nspin') this.sigDir(p, i, f, { hx, hz, m, fw, la, sd, v, dir, d }); else { const back = fw < -.4, k = v * clamp(d / 3, .5, 1); [f.cx, f.cz] = dir(back ? 0 : .3, k); [f.x, f.z] = dir(back ? .1 : .97, k); f.fin = this.cleared && !back && hyp(p.x + (f.cx + f.x) / 2 * D.T, p.z + (f.cz + f.z) / 2 * D.T - K.HZ) < SG.fin; }
      // 常用會被看穿：隔越短再用，騙過人的機率越低
      const n = p.sgN = zg ? p.zv : Math.max(0, p.sgN - (this.t - p.sgT) / 16), see = clamp(1 - .55 * n, .15, 1); f.ok = n < .5; let hit = 0, q1 = -1; p.sgN = n + 1; p.sgT = this.t; if (w === 'zigs') { p.zn = zg ? p.zn + 1 : 1; p.zv = n; p.zs = sd; } if (w === 'bhand') { p.dmT = this.t + SG.dimeT; p.dmK = f.ok ? SG.dime : 0; } this.set(p, 'cross'); p.f = f; if (D.flip || !XD) p.hand = -sd; p.cd = D.cd; p.sta = Math.max(0, p.sta - D.sta); p.spam += D.spam; p.lm = w; p.lmT = this.t; this.ball.re = true;
      for (const q of this.p) { if (q.team === p.team || q.y > 0 || q.st === 'stumble') continue; const e = dist(q, p); if (e > SG.R[w]) continue; if (this.r() >= ((w === 'ghost' ? SG.ghost : w === 'nspin' ? SG.nova : SG.hit[w]) - .12 * Math.max(0, e - 1.2) + (p.k.spd - q.k.spd) * .6) * (XD ? G.SigX.cond(this, p, q, f, XO) : 1) * see * (1.25 - this.lv[q.team].wis * .4)) continue; hit++; if (q1 < 0) q1 = q.id; if (SG.hit[w]) { p.ai.go = w === 'lstop' || w === 'moonb' || w === 'whirl' && K.three(p.x, p.z) ? 'shoot' : ''; if (SG.pop[w] && f.ok) p.dm = { t: this.t + D.T + SG.popT[w], k: SG.pop[w], c: D.c }; if (XD) G.SigX.hit(this, p, q, f, XO); else this.sigHit(p, q, w, f, hx, hz, sd); } else if (w === 'ghost' && !(this.human[q.team] && this.isCtl(q))) q.fool = { t: this.t + SG.fool, by: p.id, x: p.x, z: p.z, hx, hz }; else { q.scr = Math.max(q.scr || 0, this.t + (w === 'ghost' ? .4 : SG.seal)); if (w === 'ghost') { q.vx -= hz * sd * 2.2; q.vz += hx * sd * 2.2; } else { q.vx *= .3; q.vz *= .3; } } }
      if (w === 'ghost' && hit && f.ok) p.dm = { t: this.t + D.T + SG.popT.ghost, k: SG.pop.ghost, c: D.c };
      if (XD) G.SigX.after(this, p, f, hit, near, XO);
      if (!hit && w === 'moonb' && near) near.rush = Math.max(near.rush || 0, this.t + .7); /* 沒騙到：會跟出來 */
      if (!hit && n > .4 && near) { near.rush = Math.max(near.rush || 0, this.t + .8); near.ai.px = p.x + f.x * D.T; near.ai.pz = p.z + f.z * D.T; } /* 看穿了：馬上跟到位，還會快一點 */
      this.e('cross', { p: p.id, m: w, x: p.x, z: p.z, hx, hz, sd, hit, q1, seen: !hit && n > .4 && !!near, n: p.zn, to: f.q, ux: f.ux, uz: f.uz });
    }
    // 六人的招：往哪裡走
    sigDir(p, i, f, o) {
      const { hx, hz, m, fw, la, sd, v, dir } = o, w = f.m;
      if (w === 'fpass') { /* 對著隊友做傳球動作 */ const q = this.bestPass(p, i.x, i.z); f.q = q ? q.id : -1; f.a = q ? Math.atan2(q.x - p.x, q.z - p.z) : Math.atan2(hx, hz) - sd * .9; f.x = p.vx * .3; f.z = p.vz * .3; }
      else if (w === 'bhand') [f.x, f.z] = dir(m < .3 ? .3 : clamp(fw, -.35, .85), v);
      else if (w === 'zigs') [f.x, f.z] = dir(m < .3 ? .6 : clamp(fw, -.35, .85), v);
      else if (w === 'whirl') [f.x, f.z] = m < .3 ? dir(.1, v * .6) : [i.x / m * v, i.z / m * v];
      else if (w === 'lstop') { /* 沿著正在跑的方向急停 */ const s = hyp(p.vx, p.vz); [f.ux, f.uz] = s > 1.4 ? [p.vx / s, p.vz / s] : m > .3 ? [i.x / m, i.z / m] : [hx, hz]; const k = Math.max(3.4, Math.min(v, s * 1.05)); f.x = f.ux * k; f.z = f.uz * k; }
      else { /* 月步後撤：先算退到三分線外要幾步，再飄兩倍遠（2.5 到 4.5 公尺），不會飄出場 */ const a = clamp(la, -1, 1) * .5, bx = -hx * Math.cos(a) + hz * Math.sin(a), bz = -hz * Math.cos(a) - hx * Math.sin(a); let L = 0; for (let k = .9; k <= 2.7 && !L; k += .1) if (K.three(p.x + bx * (k - .14), p.z + bz * (k - .14))) L = k; L = 2 * Math.max(L || 2.2, 1.3); while (L > 1.3 && (Math.abs(p.x + bx * L) > K.W - .3 || p.z + bz * L > K.L - .3 || p.z + bz * L < .4)) L -= .1; f.x = bx * L / .567; f.z = bz * L / .567; }
    }
    // 六人的招：被騙到的人會怎樣
    sigHit(p, q, w, f, hx, hz, sd) {
      const me = this.human[q.team] && this.isCtl(q), late = () => { q.scr = Math.max(q.scr || 0, this.t + SG.late[w]); }, shv = (x, z, s) => { q.shv = { t: this.t + s, x, z }; };
      if (SG.ank[w] && this.r() < SG.ank[w]) { const x = q.x - p.x, z = q.z - p.z, l = hyp(x, z) || 1; this.set(q, 'stumble'); q.T = .62; q.f = { x: x / l * 2.4, z: z / l * 2.4, big: false }; this.e('beat', { p: p.id, q: q.id }); return; }
      if (w === 'fpass') { p.fkT = this.t + 1.3; if (me) late(); else { const o = f.q >= 0 ? this.p[f.q] : null; q.fool = { t: this.t + SG.look, by: p.id, lk: 1, x: o ? o.x : p.x + Math.sin(f.a) * 4, z: o ? o.z : p.z + Math.cos(f.a) * 4 }; } }
      else if (w === 'whirl') { const x = q.x - p.x, z = q.z - p.z, l = hyp(x, z) || 1; const k = -sd, tx = x / l * .55 + z / l * .84 * k, tz = z / l * .55 - x / l * .84 * k; /* 往旁邊甩，讓出切入的路 */ shv(tx * SG.push, tz * SG.push, .36); late(); }
      else if (w === 'lstop') { shv(f.ux * SG.slide, f.uz * SG.slide, .42); late(); }
      else if (w === 'moonb') { shv(hx * 2.4, hz * 2.4, .2); late(); }
      else { q.vx -= hz * sd * 2; q.vz += hx * sd * 2; late(); }
    }
    // 殘影的位置：本人的位置照著「起點到籃框」那條線左右對調
    ghostAt(o, s) { const rx = s.x - o.x, rz = s.z - o.z, k = 2 * (rx * o.hx + rz * o.hz); return { x: o.x + k * o.hx - rx, z: o.z + k * o.hz - rz }; }
    sigFin(p) { const d = dHoop(p); if (d < .5 || d > SG.fin + .5) return false; const tow = (p.vx * -p.x + p.vz * (K.HZ - p.z)) / d, dk = p.c.dnk >= 5 && d < 3 + p.c.dnk * .13 + tow * .12 && (this.guardIn(p, .6) == null || this.r() < .55); if (!dk && d > SG.fin) return false; const ok = p.f.ok; this.startFin(p, dk ? 'dunk' : 'lay', tow); p.f.nv = ok; p.f.nosp = true; /* 剛轉完身，空中不再轉一圈 */ return true; }
    trySteal(p) {
      const b = this.ball, h = b.owner; if (b.mode !== 'held' || !h || h.team === p.team || this.phase !== 'live') return; const d = hyp(p.x - b.x, p.z - b.z), dp = dist(p, h); p.spam += 1; const ice = p.c.sk.id === 'glacier' && h.st === 'stumble' && !!h.f && h.f.ice; /* 冰霜大地：被凍住的人護不了球，RUIKA 走到旁邊伸手就抄得走，不算犯規 */ const stk = this.on(p, 'sticky'); const far = Math.max(stk ? .24 : 0, p.c.trait === 'hands' ? .3 : 0, ice ? .45 : 0); if (d > 1.12 + far && dp > 1.2 + far) return; const thief = p.c.trait === 'thief'; if (h.st === 'fin' && h.y > .15 || h.st === 'shoot' && h.y > .1) { if (dp < .9 && !stk && this.r() < (thief ? .15 : .4)) this.foul(p, 1); return; }
      let ch = .17 * p.k.stl + (d < .75 ? .09 : 0) + (h.st === 'cross' ? SG.risk[h.f.m] ?? MV[h.f.m].risk : 0) + (hyp(h.vx, h.vz) < .7 && this.t - h.got > 2.2 ? .12 : 0) + (h.st === 'shoot' || h.st === 'fake' ? .06 : 0) - (h.k.spd - .95) * .3 - (h.c.hdl - 7) * .01; const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw), back = (p.x - h.x) * fx + (p.z - h.z) * fz < -.2; if (back) ch *= .55; if (p.spam > 1.8) ch *= .45; if (stk) ch = Math.min(.65, ch * 2.2); if (ice) ch = 1;
      if (this.r() < ch) { p.s.stl++; this.e('steal', { p: p.id, q: h.id, how: 'rip' }); if (ice || this.r() < .55) this.grab(p); else { b.mode = 'loose'; b.owner = null; b.last = h.team; b.t = 0; b.touch = 0; b.still = b.low = 0; const a = Math.atan2(p.x - h.x, p.z - h.z) + this.r.r(-.8, .8); b.vx = Math.sin(a) * 3; b.vz = Math.cos(a) * 3; b.vy = 1.4; } if (h.y > .001) { h.vy = Math.min(0, h.vy); this.set(h, 'fall'); } else if (!(h.st === 'stumble' && h.f && (h.f.wind || h.f.ice))) { this.set(h, 'stumble'); h.T = .4; h.f = null; } return; }
      if (!stk && this.r() < (.07 + (p.spam > 1.8 ? .26 : 0) + (back ? .12 : 0)) * (thief ? .4 : 1)) this.foul(p);
    }
    foul(p, shoot) { G.RF.foul(this, p, shoot); } // 罰球、惡意犯規、衝突都在 rough.js

    // ---------- 搶到球 ----------
    grab(p, passed) {
      const b = this.ball, turn = p.team !== this.poss, s = this.shot; if (b.mode === 'shot' || b.mode === 'loose') { if (s && !s.gone) { this.miss(); p.s.reb++; this.e('reb', { p: p.id, off: !turn }); if (this.on(p, 'aurora')) this.oath(p); } } this.shot = null; b.mode = 'held'; b.owner = p; b.re = true; b.last = p.team; b.t = 0; p.got = this.t; p.dph = .0; if (!passed) p.assist = 0; p.hand = Math.sin(p.yaw) * (b.z - p.z) - Math.cos(p.yaw) * (b.x - p.x) > 0 ? 1 : -1;
      if (turn) { this.poss = p.team; this.clock = K.CLOCK; this.cleared = K.three(p.x, p.z); this.lastPass = null; this.passN = 0; for (const q of this.p) { q.ai.n = 0; q.ai.cut = 0; q.ai.helping = false; } this.markT = 0; this.e('turn', { team: p.team }); } else if (!passed) this.clock = K.CLOCK; if (this.human[p.team]) this.ctl[p.team] = p.id; const d = 1 - p.team; if (turn && this.human[d]) { const c = this.team(d).slice().sort((x, y) => dist(x, p) - dist(y, p)); this.ctl[d] = c[0].id; } p.ai.dec = .25; if (!passed) this.e('grab', { p: p.id }); if (p.st === 'steal') this.set(p, 'move');
    }

    // ---------- 身體碰撞 ----------
    bodies() {
      const P = this.p, own = this.ball.owner; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const a = P[i], c = P[j], sc = a.team !== c.team && (a.st === 'screen' ? a : c.st === 'screen' ? c : null), R = a.team === c.team ? a.st === 'screen' || c.st === 'screen' ? .5 : .62 : sc ? .86 : .7; if (a.y > .5 || c.y > .5) continue; let dx = c.x - a.x, dz = c.z - a.z, d = hyp(dx, dz); if (d >= R) continue; if (d < .01) { dx = .01; dz = .01; d = .014; } const nx = dx / d, nz = dz / d, ov = R - d; let wa = .5; if (a.team !== c.team) { const mass = q => q === sc ? 14 : (q === own ? (this.on(q, 'dozer') ? 4 : (q.c.trait === 'bull' ? 1.7 : .8) + (dHoop(q) < 4.5 ? (q.c.post - 5) * .06 : 0)) : 1.1) + q.c.h * .5; wa = mass(c) / (mass(a) + mass(c)); } if (sc && this.pk) { const q = sc === a ? c : a, sg = sc === a ? -1 : 1; if ((q.vx * nx + q.vz * nz) * sg > .8 && q !== own) this.hitScr(sc, q); } if (a.st === 'fin') wa = .12; if (c.st === 'fin') wa = .88; a.x -= nx * ov * wa; a.z -= nz * ov * wa; c.x += nx * ov * (1 - wa); c.z += nz * ov * (1 - wa); const va = a.vx * nx + a.vz * nz, vc = c.vx * nx + c.vz * nz, rel = va - vc; if (rel > 0) { a.vx -= nx * rel * wa; a.vz -= nz * rel * wa; c.vx += nx * rel * (1 - wa); c.vz += nz * rel * (1 - wa); if (rel > 2 && a.team !== c.team && own && this.phase === 'live' && this.on(own, 'dozer') && (a === own || c === own)) { const v = a === own ? c : a, s = a === own ? 1 : -1; if (v.y <= 0 && v.st !== 'stumble') { this.set(v, 'stumble'); v.T = .9; v.f = { x: nx * s * 2.4, z: nz * s * 2.4, big: true }; this.e('bump', { p: v.id, x: v.x, z: v.z }); } } if (rel > 3.6 && a.team !== c.team && (a === own || c === own) && this.t - (this.bumpT || 0) > .5) { this.bumpT = this.t; this.e('bump', { p: a.id, x: (a.x + c.x) / 2, z: (a.z + c.z) / 2 }); } } }
    }

    // ---------- 球 ----------
    ballStep(dt) {
      const b = this.ball; if (b.sw) { if (b.mode === 'loose' && !b.owner) return this.swatStep(dt); b.sw = null; } b.t += dt; if (b.mode === 'held') { this.heldBall(dt); if (this.phase === 'live' && b.owner && !this.cleared && K.three(b.owner.x, b.owner.z)) { this.cleared = true; this.e('cleared', { team: this.poss }); } return; } if (b.mode === 'fly') return;
      if (b.mode === 'pass') { b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt - K.GR * dt * dt / 2; b.vy -= K.GR * dt; if (b.y < K.BR) { b.y = K.BR; b.vy = Math.abs(b.vy) * .6; } if (this.phase === 'live') this.passStep(dt); else b.mode = 'loose'; return; }
      const n = b.y > 2.4 ? 4 : 1, h = dt / n; for (let k = 0; k < n; k++) this.fly(h); if (this.phase === 'live' && (b.mode === 'shot' || b.mode === 'loose')) { if (b.mode === 'shot' && b.t < .28) this.blocks(); if (b.mode === 'loose' && b.y < 2.95) this.pull(dt); if (b.mode === 'loose' || b.vy < 0 || b.rim) this.scramble(dt); this.bounds(dt); }
    }
    heldBall(dt) {
      const b = this.ball, p = b.owner, px = b.x, py = b.y, pz = b.z, mv = p.st === 'cross' ? p.f.m : '', yw = p.yaw + (mv === 'spin' ? G.spinA(p.t, p.hand) : mv === 'nspin' || mv === 'whirl' ? G.spinA(p.t, -p.hand) : p.st === 'stumble' && p.f && p.f.wind ? G.windA(p.t) : 0), s = Math.sin(yw), c = Math.cos(yw), at = (r, y, f) => { b.x = p.x + c * -r * -1 * 1 + s * f; b.y = y + p.y; b.z = p.z - s * r + c * f; }; const h = p.c.h, wait = this.phase !== 'live'; let y; if (p.st === 'stumble' && p.f && p.f.wind) { /* 被風吹倒時把球抱在胸前 */ const t = p.t, u = clamp((t - GALE.lift) / (GALE.land - GALE.lift), 0, 1), k = smooth(clamp((t / GALE.k - 1.15) / .4, 0, 1)); at(0, lerp(lerp(.66 * h, .36, u * u) + Math.sin(Math.PI * u) * .55, .55 * h, k), lerp(.3, .12, Math.sin(Math.PI * clamp(t / GALE.k / 1.5, 0, 1)))); p.dph = 0; } else if (p.st === 'stumble' && p.f && p.f.ice) { /* 凍住時球停在手上 */ at(-.3 * p.hand, .5 * h, .28); b.y = lerp(py, b.y, .2); p.dph = 0; } else if (p.st === 'shoot') { const k = smooth(p.t / .34); if (p.f && p.f.fd) at(lerp(-.12, -.1, k), lerp(.52 * h, 1.18 * h, k), lerp(.34, .04, k)); else { /* 從腰往上帶，經過胸口到額頭前，再一路推到最高點 */ const u = smooth(p.t / .32), e = smooth((p.t - .3) / .24); at(-.1, (lerp(.52, 1.0, u) + .18 * e) * h, lerp(.36, .22, u) - .02 * e); } if (p.f && p.f.fd === 2 && p.t < .34) { /* 翻身：球先跟著肩膀晃過去，轉的時候壓低掃過身體前面，再舉起來 */ const w = G.shk(p.t), u = Math.sin(Math.PI * clamp(p.t / .26, 0, 1)), r = p.f.s * (.24 * w - .16 * u); b.x += c * r; b.z -= s * r; b.y -= h * (.05 * w + .09 * u); } b.z = lerp(b.z, this.offBd(p, b.z), k); }
      else if (p.st === 'fake') { const k = Math.sin(Math.min(1, p.t / .36) * Math.PI); at(-.1, lerp(.55 * h, .95 * h, k), .32); } else if (p.st === 'fin' && p.f.oop) { const o = this.oopHand(p, clamp((p.t - p.f.Tr - OO.UP) / OO.HOLD, 0, 1)); at(...o); } else if (p.st === 'fin' && p.f.dc) at(...this.clutchHand(p, (p.t - p.f.Tr) / p.f.Ta)); else if (p.st === 'fin' && p.f.style >= 10 && p.t >= p.f.Tr && p.f.k0) { G.DNK.ball(p, clamp((p.t - p.f.Tr) / p.f.Ta, 0, 1), b); b.o = null; } else if (p.st === 'fin' && p.f.style >= 10 && p.t >= p.f.Tr * .3) { const q = smooth(clamp((p.t - p.f.Tr * .3) / (p.f.Tr * .55 + .02), 0, 1)), C = G.DNK.CARRY[G.DNK.sig(p.c).ca], sd = p.hand > 0 ? -1 : 1; at(lerp(-.2, C[0] * sd, q), lerp(.5, C[1], q) * h, lerp(.3, C[2], q)); } else if (p.st === 'fin') { const f = p.f, k = clamp((p.t - f.Tr * .3) / (f.Tr * .7 + f.Ta * .75), 0, 1), q = smooth(k); if (p.t < f.Tr * .3) this.drib(p, dt, at); else at(lerp(-.2, -.12, q), lerp(.55, f.kind === 'lay' ? 1.24 : 1.36, q) * h, lerp(.3, .3, q)); }
      else if (mv === 'leg') { /* 從前腳和後腳中間穿過去，在身體正下方彈一下 */ const u = clamp(p.t / .32, 0, 1), k = smooth(u); if (u >= .5 && !p.f.bn) { p.f.bn = true; this.e('bounce', { x: p.x, z: p.z, v: .9 }); } at(-.36 * lerp(-p.hand, p.hand, k), K.BR + (.44 * h - K.BR) * Math.pow(Math.abs(Math.cos(Math.PI * u)), .8), lerp(.24, .16, k) - Math.sin(Math.PI * k) * .16); p.dph = 0; }
      else if (G.SigX.is(mv)) G.SigX.ball(this, p, at);
      else if (mv === 'spin') { at(-.3 * p.hand, .5 * h, .26); p.dph = 0; }
      else if (mv === 'nspin') { /* 要起跳：雙手把球收在胸前轉；不起跳：單手帶著球轉，中間彈一下 */ const k = clamp(p.t / .36, 0, 1); p.dph = 0; if (p.f.fin) at(-.05 * p.hand, lerp(.52, .68, smooth(k)) * h, .3); else { if (k >= .5 && !p.f.bn) { p.f.bn = true; this.e('bounce', { x: p.x, z: p.z, v: .8 }); } at(-.32 * p.hand, K.BR + (.46 * h - K.BR) * Math.pow(Math.abs(Math.cos(Math.PI * k)), .8), .24); } }
      else if (mv === 'fpass') { /* 雙手推出去，再拉回來放到身體旁邊 */ const o = smooth(clamp(p.t / .09, 0, 1)), u = Math.sin(Math.PI * clamp((p.t - .06) / .2, 0, 1)), k = smooth(clamp((p.t - .24) / .12, 0, 1)); p.dph = 0; at(-.36 * p.hand * Math.max(1 - o, k), lerp(lerp(.5, .72, o), .5, k) * h, .28 + .3 * u); }
      else if (mv === 'bhand') { /* 從背後繞過去，在身體正後方彈一下 */ const u = clamp(p.t / .3, 0, 1), k = smooth(u); if (u >= .5 && !p.f.bn) { p.f.bn = true; this.e('bounce', { x: p.x, z: p.z, v: .9 }); } p.dph = 0; at(-.42 * lerp(-p.hand, p.hand, k), K.BR + (.46 * h - K.BR) * Math.pow(Math.abs(Math.cos(Math.PI * u)), .8), .24 - Math.sin(Math.PI * k) * .58); }
      else if (mv === 'whirl') { /* 單手把球壓低，跟著身體掃一圈 */ const u = clamp(p.t / .4, 0, 1); if (u >= .5 && !p.f.bn) { p.f.bn = true; this.e('bounce', { x: p.x, z: p.z, v: .9 }); } p.dph = 0; at(-.36 * p.hand, K.BR + (.4 * h - K.BR) * Math.pow(Math.abs(Math.cos(Math.PI * u)), .8), .26); }
      else if (mv === 'zigs') { /* 貼著地板左右換手 */ const u = clamp(p.t / .2, 0, 1); if (u >= .5 && !p.f.bn) { p.f.bn = true; this.e('bounce', { x: p.x, z: p.z, v: .8 }); } p.dph = 0; at(-.46 * lerp(-p.hand, p.hand, smooth(u)), K.BR + (.34 * h - K.BR) * Math.pow(Math.abs(Math.cos(Math.PI * u)), .8), .32); }
      else if (mv === 'lstop' || mv === 'moonb') { /* 用力拍一下，彈起來雙手收球 */ const u = clamp(p.t / .16, 0, 1), k = smooth(clamp((p.t - .15) / .15, 0, 1)); if (u >= .5 && !p.f.bn) { p.f.bn = true; this.e('bounce', { x: p.x, z: p.z, v: .9 }); } p.dph = 0; at(-.36 * p.hand * (1 - k), lerp(K.BR + (.48 * h - K.BR) * Math.pow(Math.abs(Math.cos(Math.PI * u)), .8), .6 * h, k), .31); }
      else if (mv === 'ghost' && p.t <= .22) { /* 低手從身前換到另一邊 */ const k = clamp(p.t / .22, 0, 1); if (k >= .5 && !p.f.bn) { p.f.bn = true; this.e('bounce', { x: p.x, z: p.z, v: .9 }); } at(-.4 * lerp(-p.hand, p.hand, smooth(k)), K.BR + (.4 * h - K.BR) * Math.pow(Math.abs(Math.cos(Math.PI * k)), .8), .3); p.dph = 0; }
      else if (mv === 'ghost' && !p.f.thru) { const k = smooth((p.t - .22) / .14); at(-.4 * p.hand * (1 - k), lerp(.4, .6, k) * h, .31); p.dph = 0; }
      else if (mv !== 'ghost' && MV[mv] && MV[mv].step && p.t > .16) { const k = smooth((p.t - .16) / .16); at(-.36 * p.hand * (1 - k), lerp(.45, .6, k) * h, .32); p.dph = 0; }
      else if (wait || this.t - p.got < .16) at(0, .62 * h, .34); else this.drib(p, dt, at);
      // 換動作時球從原本的位置滑過去，不要瞬間跳過去
      const hk = wait || p.st === 'move' && this.t - p.got < .16 ? 'c' : p.st === 'shoot' || p.st === 'fake' || p.st === 'fin' || p.st === 'cross' ? p.st : 'd'; if (hk !== b.hk) { b.hk = hk; b.re = true; } if (b.re) { b.re = false; b.o = [px - b.x, py - b.y, pz - b.z]; const l = hyp(b.o[0], b.o[1], b.o[2]); if (l > 1.3) b.o = b.o.map(v => v * 1.3 / l); b.ot = 0; } if (b.o) { b.ot += dt; const k = Math.exp(-b.ot * 17); if (k < .02) b.o = null; else { b.x += b.o[0] * k; b.y += b.o[1] * k; b.z += b.o[2] * k; } } if (p.st === 'fin' && p.f.dc && p.f.kind === 'lay' && b.y > 2.4) { /* 從籃框底下鑽過去時，球不能穿過籃網和籃框 */ const dx = b.x, dz = b.z - K.HZ, l = hyp(dx, dz), e = .37 - l; if (e > 0) { const k = e * smooth((b.y - 2.4) / .25), sx = l > .12 && Math.sign(dx) === Math.sign(p.f.ex) ? dx / l : Math.sign(p.f.ex), sz = sx === dx / l ? dz / l : 0; b.x += sx * (sz ? k : Math.abs(dx - sx * .37) * smooth((b.y - 2.4) / .25)); b.z += sz * k; } } b.spin += dt * (hyp(p.vx, p.vz) * 1.5 + 2);
    }
    drib(p, dt, at) { const v = hyp(p.vx, p.vz), o = p.dph, low = p.st === 'cross' && MV[p.f.m].flip; p.dph += dt * (low ? 3.3 : 1.55 + v * .13); if ((o % 1) < .5 && (p.dph % 1) >= .5) this.e('bounce', { x: p.x, z: p.z, v: low ? .8 : .55 }); const hh = (low ? .38 : .5) * p.c.h, y = K.BR + (hh - K.BR) * Math.pow(Math.abs(Math.cos(Math.PI * p.dph)), .8); let sd = p.hand; if (low) sd = lerp(-p.hand, p.hand, smooth(p.t / .28)); at(-.36 * sd, y, .24 + v * .045); }
    fly(h) {
      const b = this.ball, y0 = b.y; b.x += b.vx * h; b.z += b.vz * h; b.y += b.vy * h - K.GR * h * h / 2; b.vy -= K.GR * h; b.spin += h * 9; const e = K.BR;
      if (b.mode === 'net') { b.x *= 1 - 9 * h; b.z += (K.HZ - b.z) * 9 * h; if (b.y > 2.55) b.vy = Math.max(b.vy, -3.4); if (b.y < 2.4) { b.mode = 'done'; b.vx = this.r.r(-.6, .6); b.vz = this.r.r(.1, .9); } return; }
      // 籃板
      if (b.y > K.BY0 - e && b.y < K.BY1 + e && Math.abs(b.x) < K.BW + e && Math.abs(b.z - K.BZ) < .05 + e) { const cx = clamp(b.x, -K.BW, K.BW), cy = clamp(b.y, K.BY0, K.BY1), cz = clamp(b.z, K.BZ - .025, K.BZ + .025); this.hit(cx, cy, cz, .64, 'board'); }
      // 籃框
      const dx = b.x, dz = b.z - K.HZ, d = hyp(dx, dz); if (Math.abs(b.y - K.HY) < e + .02 && d > .02 && d < K.RR + e + .03 && !(b.mode === 'shot' && b.vy > 0 && !b.rim)) { const qx = dx / d * K.RR, qz = K.HZ + dz / d * K.RR; if (hyp(b.x - qx, b.y - K.HY, b.z - qz) < e + .009) this.hit(qx, K.HY, qz, .5, 'rim', .009); }
      if (y0 >= K.HY && b.y < K.HY && b.vy < 0 && hyp(b.x, b.z - K.HZ) < K.RR - .02 && this.shot) { b.mode = 'net'; b.vx *= .2; b.vz *= .2; b.vy = Math.max(b.vy, -4); this.e('swish', { clean: !b.rim, q: this.shot.q }); this.made(); if (b.mode === 'net') return; }
      // 場邊矮牆，死球後球不會滾走
      if (Math.abs(b.x) > 9.6) { b.x = clamp(b.x, -9.6, 9.6); b.vx *= -.5; } if (b.z < -2.3) { b.z = -2.3; b.vz *= -.5; } if (b.z > 14.4) { b.z = 14.4; b.vz *= -.5; }
      if (b.y < e) { b.y = e; if (b.vy < -.7) this.e('bounce', { x: b.x, z: b.z, v: Math.min(1, -b.vy / 6) }); b.vy = Math.abs(b.vy) < .7 ? 0 : -b.vy * .72; b.vx *= .86; b.vz *= .86; b.floor = true; if (b.mode === 'shot') { b.mode = 'loose'; this.miss(); } if (this.phase === 'live') { if (this.out(b)) this.goOut(); } }
    }
    hit(cx, cy, cz, res, k, rad = 0) { const b = this.ball; let nx = b.x - cx, ny = b.y - cy, nz = b.z - cz, d = hyp(nx, ny, nz); if (d >= K.BR + rad || d < 1e-5) return; nx /= d; ny /= d; nz /= d; b.x = cx + nx * (K.BR + rad); b.y = cy + ny * (K.BR + rad); b.z = cz + nz * (K.BR + rad); const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn < 0) { const j = -(1 + res) * vn; b.vx += nx * j; b.vy += ny * j; b.vz += nz * j; b.vx *= .97; b.vz *= .97; if (-vn > .5) this.e(k, { v: Math.min(1, -vn / 6) }); } if (k === 'rim' || k === 'board') b.rim = true; }
    out(b) { return Math.abs(b.x) > K.W + K.BR || b.z < -K.BR || b.z > K.L + K.BR; }
    goOut() { const b = this.ball; this.miss(); this.e('out', { x: b.x, z: b.z, last: b.last }); this.shot = null; this.dead('out', 1 - b.last, .8); }
    bounds(dt) { // 保險：球不會卡住、飛走或消失
      const b = this.ball; if (this.phase !== 'live') return; if (Math.abs(b.x) > K.W + 2.4 || b.z < -1.6 || b.z > K.L + 2.4) return this.goOut(); const v = hyp(b.vx, b.vy, b.vz); if (b.y > 2.3 && v < .7) { b.still += dt; if (b.still > .5) { b.vx += this.r.r(-1.2, 1.2); b.vz += .9; b.vy += 1; b.still = 0; } } else b.still = 0; b.low += dt; if (b.low > 7) { const q = this.p.slice().sort((x, y) => dist(x, b) - dist(y, b))[0]; if (q.st !== 'fin') this.grab(q); }
    }
    blocks() { // 火鍋：起跳的防守者手碰得到剛出手的球
      const b = this.ball, s = this.shot; if (!s || s.sky) return; for (const q of this.p) { if (q.team === b.last || q.st !== 'jump' || q.f.hit || b.t > .12 + .015 * q.c.big) continue; const wall = q.c.trait === 'wall', d = hyp(q.x + Math.sin(q.yaw) * .25 - b.x, q.z + Math.cos(q.yaw) * .25 - b.z), R = .72 + (wall ? .2 : 0) + (this.on(q, 'tower') ? .3 : 0) + q.c.big * .012, top = q.k.reach + this.air(q) + (this.on(q, 'tower') ? .22 : .06); if (d > R || b.y > top) continue; q.f.hit = true; q.f.miss = 1; const inside = s.how === 'lay' ? 1.1 : .58; /* 跳投比上籃難蓋 */ if (this.r() < clamp(this.blkP(q) * inside * [1, .82, .78, .66][s.fd || 0] * (s.how === 'lay' ? (this.p[s.p].c.trait === 'slip' || this.p[s.p].c.trait === 'cross' ? .5 : 1) * (1.14 - .035 * this.p[s.p].c.spd) : this.p[s.p].c.trait === 'slip' ? .55 : 1.14 - .035 * this.p[s.p].c.spd) * (1 - d / R * .35), 0, .92)) { q.f.miss = 0; this.swat(q); return; } G.RF.contact(this, q, this.p[s.p]); if (this.phase !== 'live') return; }
      }
    swat(q) { const b = this.ball, sh = this.p[this.shot.p]; q.s.blk++; sh.s.bkd++; if (this.on(q, 'aurora')) this.oath(q); const a = Math.atan2(q.x, q.z - K.HZ + .6) + this.r.r(-.9, .9), v = this.r.r(2.6, 5); b.mode = 'loose'; b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; b.vy = this.r.r(.4, 2.4); b.last = q.team; b.t = 0; b.rim = true; this.miss(); if (this.shot) this.shot.gone = true; q.f.sw = this.t; q.f.sp = q.t; b.sw = { q, t: 0, T: SW.T, x: b.x, y: b.y, z: b.z, v: [b.vx, b.vy, b.vz], sh: sh.id }; b.vx = b.vy = b.vz = 0; }
    // 蓋到的那一下：球往手掌靠、停一瞬間，再跟著手一起被拍出去；聲音和特效也在這一刻
    swatStep(dt) { const b = this.ball, w = b.sw, q = w.q; w.t += dt; b.t = 0; const s = Math.sin(q.yaw), c = Math.cos(q.yaw), hx = q.x + s * .34 - c * .1, hz = q.z + c * .34 + s * .1, hy = Math.min(q.y + q.k.reach + .02, Math.max(w.y, q.y + 1.12 * q.c.h)), k = smooth(clamp(w.t / w.T, 0, 1)); let dx = hx - w.x, dy = hy - w.y, dz = hz - w.z; const l = hyp(dx, dy, dz) || 1, m = Math.min(1, .42 / l); b.x = w.x + dx * m * k; b.y = w.y + dy * m * k; b.z = w.z + dz * m * k; if (w.t < w.T) return; b.sw = null; b.vx = w.v[0]; b.vy = w.v[1]; b.vz = w.v[2]; this.e('block', { p: q.id, q: w.sh, x: b.x, y: b.y, z: b.z }); }
    pull(dt) { // 磁力吸球：沒人拿的球會彎向他
      const b = this.ball, q = this.p.find(p => this.on(p, 'pull') && p.st !== 'stumble'); if (!q) return; const dx = q.x - b.x, dz = q.z - b.z, d = hyp(dx, dz) || 1, v = Math.min(8, 3 + d * 2), k = 1 - Math.exp(-dt * 7); b.vx += (dx / d * v - b.vx) * k; b.vz += (dz / d * v - b.vz) * k;
    }
    rebT(p, w = 0) { // 籃板球：p 過 w 秒後起跳，能不能在比站著更高的地方摸到球（只給畫面提示用，不影響比賽）
      const b = this.ball; if (this.phase !== 'live' || !b.rim || b.mode !== 'loose' && b.mode !== 'shot' || !p || p.st !== 'move' || p.y > 0 || p.jcd > w || this.teamOn(1 - p.team, 'stop')) return false;
      const v0 = jumpV(.5 + .02 * p.c.dnk + .008 * p.c.big), x0 = p.x + p.vx * w, z0 = p.z + p.vz * w, R = .68 + p.c.big * .012 + (p.c.trait === 'board' ? .16 : 0) + (this.on(p, 'pull') ? .2 : 0); let oy = b.y;
      for (let t = .02; t < w + 2 * v0 / JG; t += .02) {
        const x = b.x + b.vx * t, z = b.z + b.vz * t, y = b.y + b.vy * t - K.GR * t * t / 2, vy = b.vy - K.GR * t, dh = hyp(x, z - K.HZ), j = t - w; if (y < K.BR || oy >= K.HY && y < K.HY && dh < .36) return false; oy = y; /* 還會碰到籃框或掉進去，先不提示 */
        const up = j > 0 ? v0 * j - JG * j * j / 2 : 0, d = hyp(x - x0 - (j > 0 ? p.vx * .55 * j : 0), z - z0 - (j > 0 ? p.vz * .55 * j : 0)); if (d > R || y > 2.75 && vy > .5 || y > K.HY - .1 && dh < .5) continue;
        if (y <= 1.12 * p.c.h) return false; /* 站著就拿得到 */ if (j > 0 && y <= p.k.reach + up) return true;
      }
      return false;
    }
    scramble() { // 搶籃板與地板球
      const b = this.ball; if (b.t < .1) return; let best = null, bs = 1e9; for (const p of this.p) { if (this.o.gym && this.o.out.includes(p.id) || p.st === 'stumble' || p.st === 'fin' || p.st === 'hang' || p.st === 'shoot' || p.st === 'fall' && p.y > .3) continue; const top = (p.st === 'jump' ? p.k.reach : 1.12 * p.c.h) + p.y, d = dist(p, b), bd = (p.c.trait === 'board' ? .16 : 0) + (this.on(p, 'pull') ? .2 : 0), R = .58 + p.c.big * .012 + (p.st === 'jump' ? .1 : 0) + bd; if (d > R || b.y > top || b.y > 2.75 && b.vy > .5) continue; if (this.shot && b.y > K.HY - .1 && hyp(b.x, b.z - K.HZ) < .5) continue; const s = d - bd - p.k.big * .17 - (p.st === 'jump' ? .25 : 0) + this.r() * .3; if (s < bs) { bs = s; best = p; } } if (best) { if (best.team === b.last && this.shot && hyp(best.x, best.z - K.HZ) < 2.4) best.rebT = this.t; this.grab(best); }
    }

    // ---------- 線上對戰用的快照 ----------
    snap() {
      const q = v => Math.round(v * 100), b = this.ball, ST = Match.ST; return { p: this.p.map(p => [q(p.x), q(p.y), q(p.z), q(p.yaw), q(p.vx), q(p.vz), ST.indexOf(p.st), q(p.t), q(p.sta), (p.hot ? 1 : 0) + (p.hand > 0 ? 2 : 0) + (p.tired ? 4 : 0), p.f && p.f.kind ? [q(p.f.Tr), q(p.f.Ta), p.f.kind === 'lay' ? 0 : 1, p.f.style, (p.f.far ? 1 : 0) + (p.f.sg ? 2 : 0) + (p.f.tk == null ? 0 : (p.f.tk + 1) * 4) + (p.f.made ? 16 : 0), Math.max(0, HG.indexOf(p.f.hg))] : p.st === 'shoot' ? 2 + Math.min(900, Math.max(0, q(p.hoff || 0))) + (p.f.cs ? 1000 : 0) + (p.f.fd || 0) * 2000 + (p.f.s < 0 ? 8000 : 0) : p.st === 'cross' ? Object.keys(MV).indexOf(p.f.m) + (p.f.fin || p.f.thru || p.f.two ? 100 : 0) : p.st === 'jump' && p.f ? p.f.sw != null ? -10 - q(Math.min(3, this.t - p.f.sw)) : p.f.miss ? -5 : 0 : p.f && p.f.ice ? -1 : p.f && p.f.wind ? -3 : p.f && p.f.big ? 1 : 0, q(p.dph % 1), q(p.en), q(Math.max(0, p.skt - this.t))]), b: [q(b.x), q(b.y), q(b.z), Math.max(0, Match.BM.indexOf(b.mode)), b.owner ? b.owner.id : -1, q(b.spin % TAU)], s: this.score, f: this.fouls, c: Math.round(this.clock * 10), tm: Math.round(this.time * 10), ph: this.phase, po: this.poss, cl: this.cleared ? 1 : 0, ct: this.ctl, sd: this.sudden ? 1 : 0, ov: this.over ? this.over.win : -1, tt: q(this.t) };
    }
  }
  const bdOk = (p, b) => !(Math.abs(b.x - p.x) < .02 && Math.abs(b.z - p.z) < .02);
  // 三分命中率（綜合）：空檔、站定、五個點平均，直接用比賽的公式。每個人的手感一樣（放開的時間誤差 SG3 秒），綠條越寬的人越常放在綠條裡，差一點、失手的也一起算
  // avg 是電腦隊友的手感
  { const SG3 = .066, memo = new Map(), erf = x => { const t = 1 / (1 + .3275911 * x); return 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); }, IN = w => erf(w / SG3 / Math.SQRT2); let m = null;
    const each = (c, fn) => { m = m || new Match({ diff: 1, teams: [['wave', 'aim', 'hill'], ['sea', 'pud', 'box']], human: [true, false] }); m.tune = () => c; const p = m.mk(c.id, 0, 0); let v = 0; for (const [x, z] of [[-6.95, 2.1], [-5.05, 6.65], [0, 8.75], [5.05, 6.65], [6.95, 2.1]]) { p.x = x; p.z = z; const d = dHoop(p); p.st = 'shoot'; p.f = { v0: 0, d, cs: false, fd: 0 }; v += fn(p, d, m.shotWin(p), q => Math.min(.96, m.pct0(p, d, q, 0))) / 5; } return v; };
    const get = (c, t, fn) => { const k = t + c.id + (c.lv || 0); if (!memo.has(k)) memo.set(k, each(c, fn)); return memo.get(k); };
    G.green3 = c => get(c, 'g', (p, d, w) => IN(w)); // 放在綠條裡的機會
    G.hit3 = (c, avg) => avg ? get(c, 'a', (p, d, w, f) => MATE.q.reduce((s, k, q) => s + k * f(q), 0)) : get(c, 'h', (p, d, w, f) => { const g = IN(K.GOLD), a = IN(w), b = IN(w + .065), e = IN(w + .14); return g * .98 + (a - g) * f(0) + (b - a) * f(1) + (e - b) * f(2) + (1 - e) * f(3); }); }
  Match.HG = HG; Match.ST = ['move', 'shoot', 'fake', 'pass', 'cross', 'fin', 'hang', 'fall', 'land', 'jump', 'steal', 'stumble', 'screen', 'shove']; Match.BM = ['held', 'pass', 'shot', 'loose', 'net', 'done', 'fly'];
  Match.blankIn = blankIn; Match.MATE = MATE; G.Match = Match; G.dist = dist; G.dHoop = dHoop;
}
