'use strict';
// 兩台裝置對戰。開房間的那台負責計算整場比賽，另一台送出操作、收畫面資料。
// 對方送來的東西一律當成不可信：只收數字和已知代號，超出範圍就丟掉。
{
  const N = G.net = { state: 'wait', room: null, rm: null, role: null, code: '', opp: null, mine: null, cb: {} };
  const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
  const okTeam = a => Array.isArray(a) && a.length === 3 && new Set(a).size === 3 && a.every(i => typeof i === 'string' && G.ROSTER.some(c => c.id === i)) ? a.slice() : null;
  N.okTeam = okTeam;

  N.init = async () => {
    let r = null; try { r = G.webRoom(); } catch (e) { } N.room = r; N.state = r ? 'yes' : 'no'; if (r) { r.onPeers(c => lobby(c.peers), () => { N.state = 'no'; N.cb.state && N.cb.state(); }); } N.cb.state && N.cb.state();
  };
  const lobby = ps => { const seen = {}, out = []; for (const p of ps) { const o = p.presence && p.presence.open; if (p.sameTab || typeof o !== 'string' || !/^\d{4}$/.test(o) || seen[o]) continue; seen[o] = 1; out.push({ code: o, me: !!p.isMe }); } N.list = out; N.cb.list && N.cb.list(out); };

  // 進房間。host=true 是開房的人
  N.enter = async (code, host, team, name, kit, wear, cel, ball) => {

    if (!N.room) throw new Error('no room'); await N.leave(); const rm = await N.room.join('hoops-' + code); N.rm = rm; N.role = host ? 'h' : 'g'; N.code = code; N.opp = null; N.me = null; N.lastSeen = performance.now(); N.sent = {};
    await rm.presence({ v: 1, r: N.role, tm: team, nm: name || null, kt: kit || null, wr: wear || null, cl: cel || '', bl: ball || '', go: null
, s: null, e: null, i: null, fin: null }); if (host) N.room.presence({ open: code }).catch(() => { });
    rm.onPeers(c => { if (N.rm === rm) peers(c.peers); }, () => { if (N.rm === rm) N.cb.gone && N.cb.gone('room'); });
  };
  const peers = ps => {
    const want = N.role === 'h' ? 'g' : 'h', c = ps.filter(p => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.r === want && p.presence.v === 1); const mine = ps.find(p => p.sameTab); if (mine) N.me = mine.peer;
    let o = N.opp && c.find(p => p.peer === N.opp.peer) || c[0] || null; const had = N.opp; if (N.role === 'g' && o && typeof o.presence.o === 'string' && N.me && o.presence.o !== N.me) { N.full = true; } else N.full = false;
    N.opp = o; if (o && (!had || had.presence !== o.presence)) N.lastSeen = performance.now(); if (N.role === 'h' && (o ? o.peer : null) !== N.sent.o) { N.sent.o = o ? o.peer : null; N.rm.presence({ o: N.sent.o }).catch(() => { }); N.room.presence({ open: o ? null : N.code }).catch(() => { }); }
    N.cb.room && N.cb.room(!!o !== !!had); if (o && N.cb.data) N.cb.data(o.presence);
  };
  N.send = d => { if (N.rm) N.rm.presence(d).catch(() => { }); };
  N.leave = async () => { const r = N.rm; N.rm = null; N.role = null; N.opp = null; if (N.room) N.room.presence({ open: null }).catch(() => { }); if (r) try { await r.leave(); } catch (e) { } };
  N.newCode = () => String(1000 + Math.floor(Math.random() * 9000));

  // ---------- 房主：把比賽打包、把對方操作還原 ----------
  const r2 = v => typeof v === 'number' ? Math.round(v * 100) / 100 : v, SKIP = { switch: 1, gather: 1, reach: 1, land: 1 };
  class Host {
    constructor(M, key) { this.M = M; this.key = key; this.log = []; this.g = null; this.sh = 0; this.dur = 0; this.rel = false; this.x = this.z = this.spr = 0; this.q = { ps: 0, mv: 0, oo: 0, pk: 0, sk: 0, sg: 0 }; this.next = 0; }
    note(ev) { for (const e of ev) { if (SKIP[e.k]) continue; const o = {}; for (const k in e) if (e[k] !== undefined && e[k] !== null) o[k] = r2(e[k]); this.log.push(o); } while (this.log.length && this.log[0].tt < this.M.t - 1.1 || this.log.length > 26) this.log.shift(); }
    flush(now) { if (now < this.next) return; this.next = now + 32; const s = this.M.snap(); s.k = this.key; N.send({ s, e: this.log }); }
    input(a) { if (!Array.isArray(a) || a[8] !== this.key) return; const n = a.map(v => num(v, -1e6, 1e9)); if (!this.g) this.g = [0, 0, 0, n[3], n[4], n[5], n[6], 0, 0, n[9] || 0, n[10] || 0, n[11] || 0, 0, n[13] || 0, n[14] || 0]; const g = this.g; this.x = clamp(n[0], -1, 1); this.z = clamp(n[1], -1, 1); this.spr = n[2] ? 1 : 0; if (n[3] > g[3]) this.q.ps = 1; if (n[4] > g[4]) this.q.mv = 1; if (n[9] > g[9]) this.q.oo = 1; if (n[10] > g[10]) this.q.sk = 1; if (n[11] > g[11]) this.q.pk = 1; if (n[13] > (g[13] || 0)) this.q.sg = 1; if (n[14] && n[14] !== (g[14] || 0)) this.dg = (n[14] | 0) % 10; if (n[5] > g[5]) { if (this.sh) this.re = true; /* 上一下還沒讀完又按了：中間補一次放開，連按兩次才算得到 */ this.sh = 1; this.fd = n[12] ? 1 : 0; this.dur = 0; this.fresh = true; this.rel = false; } if (n[6] >= n[5] && this.sh) { this.rel = true; this.dur = clamp(n[7], .01, 3); } this.g = n; }
    read() { const o = { x: this.x, z: this.z, spr: this.spr, sh: this.sh, fd: this.fd || 0, ps: this.q.ps, mv: this.q.mv, oo: this.q.oo, pk: this.q.pk, sk: this.q.sk, sg: this.q.sg, dg: this.dg || 0, dur: this.sh ? 0 : this.dur, to: -1 }; this.q.ps = this.q.mv = this.q.oo = this.q.pk = this.q.sk = this.q.sg = this.dg = 0; if (this.re && this.sh && !this.fresh0) { this.fresh0 = true; o.sh = 0; return o; } this.re = this.fresh0 = false; if (this.sh && this.rel && !this.fresh) { this.sh = 0; o.sh = 0; o.dur = this.dur; } this.fresh = false; return o; }
  }
  N.Host = Host;

  // ---------- 客人：依照收到的快照平滑重現 ----------
  const ST = G.Match.ST, BM = G.Match.BM, MVK = Object.keys(G.MV), PH = ['check', 'live', 'dead', 'over'], KEYS = new Set(['check', 'dead', 'over', 'sudden', 'score', 'time', 'tick', 'nag', 'call', 'nocall', 'scall', 'nopick', 'set', 'screen', 'roll', 'show', 'jump', 'fake', 'shot', 'layup', 'drive', 'clutch', 'takeoff', 'dunk', 'clank', 'swish', 'rim', 'board', 'bounce', 'hot', 'cool', 'assist', 'read', 'pass', 'steal', 'deflect', 'cross', 'dime', 'beat', 'blow', 'thud', 'nowind', 'ankle', 'foul', 'reb', 'turn', 'grab', 'cleared', 'block', 'out', 'bump', 'skill', 'ready', 'noskill', 'flare', 'thaw', 'oath', 'contact', 'sfoul', 'ft']);
  const NEEDP = new Set(['contact', 'score', 'shot', 'clutch', 'takeoff', 'dunk', 'layup', 'hot', 'block', 'steal', 'pass', 'ankle', 'foul', 'grab', 'jump', 'cross', 'dime', 'clank', 'beat', 'blow', 'thud', 'nowind', 'deflect', 'nag', 'call', 'nocall', 'scall', 'nopick', 'set', 'screen', 'roll', 'show', 'reb', 'assist', 'skill', 'ready', 'noskill', 'oath']);
  class Mirror {
    constructor(M, key) { this.M = M; this.key = key; this.buf = []; this.off = null; this.last = 0; this.evq = []; this.at = performance.now(); this.late = []; this.lag = .09; this.rt = null; this.nw = 0; this.sm = []; this.lead = [0, 0]; }
    push(s, ev, now) {
      if (!s || s.k !== this.key || !Array.isArray(s.p) || s.p.length !== 6 || !Array.isArray(s.b)) return; const tt = num(s.tt, 0, 1e7) / 100, L = this.buf[this.buf.length - 1]; if (L && tt <= L.tt) return; const o = now / 1000 - tt; this.off = this.off == null ? o : o < this.off ? o : this.off + (o - this.off) * .004; this.at = now; /* 最近的封包比最快的那個晚多少：抖得越兇，緩衝留越多 */ this.late.push(o - this.off); if (this.late.length > 90) this.late.shift();
      const p = s.p.map(a => { a = Array.isArray(a) ? a : []; const f = Array.isArray(a[10]) ? { Tr: num(a[10][0], 1, 500, 20) / 100, Ta: num(a[10][1], 1, 500, 40) / 100, kind: a[10][2] ? 'dunk' : 'lay', style: num(a[10][3], 0, 34) | 0, far: !!(a[10][4] & 1), sg: a[10][4] & 2 ? 1 : 0, tk: (a[10][4] >> 2 & 3) ? (a[10][4] >> 2 & 3) - 1 : null, made: !!(a[10][4] & 16), hg: G.Match.HG[num(a[10][5], 0, 4) | 0] || '' } : ST[a[6]] === 'cross' ? { m: MVK[num(a[10] % 100, 0, MVK.length - 1) | 0], fin: a[10] >= 100, thru: a[10] >= 100, two: a[10] >= 100 } : ST[a[6]] === 'jump' && a[10] <= -10 ? { sg0: num(-10 - a[10], 0, 300) / 100 } : a[10] === -5 ? { miss: 1 } : a[10] === -1 ? { ice: true } : a[10] === -3 ? { big: true, wind: true } : a[10] === 1 ? { big: true } : a[10] >= 2 ? { hoff: num(a[10] % 1000 - 2, 0, 300) / 100, cs: !!((a[10] / 1000 | 0) & 1), fd: (a[10] / 2000 | 0) & 3, s: a[10] >= 8000 ? -1 : 1, v0: 0 } : null; return { x: num(a[0], -1500, 1500) / 100, y: num(a[1], 0, 400) / 100, z: num(a[2], -800, 2000) / 100, yaw: num(a[3], -1e6, 1e6) / 100, vx: num(a[4], -1500, 1500) / 100, vz: num(a[5], -1500, 1500) / 100, st: ST[num(a[6], 0, ST.length - 1) | 0], t: num(a[7], -100, 1e7) / 100, sta: num(a[8], 0, 100) / 100, fl: num(a[9], 0, 7) | 0, f, en: num(a[12], 0, 100) / 100, sk: num(a[13], 0, 2000) / 100 }; });
      const b = s.b, two = (a, lo, hi) => [num(a && a[0], lo, hi), num(a && a[1], lo, hi)]; this.buf.push({ tt, p, b: { x: num(b[0], -2000, 2000) / 100, y: num(b[1], 0, 1500) / 100, z: num(b[2], -1500, 2500) / 100, mode: BM[num(b[3], 0, BM.length - 1) | 0], own: num(b[4], -1, 5, -1) | 0 }, s: two(s.s, 0, 99), f: two(s.f, 0, 99), c: num(s.c, 0, 999) / 10, tm: num(s.tm, 0, 99999) / 10, ph: PH.includes(s.ph) ? s.ph : 'live', po: s.po ? 1 : 0, cl: !!s.cl, ct: [num(s.ct && s.ct[0], -1, 2, 0) | 0, num(s.ct && s.ct[1], -1, 5, 3) | 0], sd: !!s.sd, ov: num(s.ov, -1, 1, -1) | 0 }); if (this.buf.length > 40) this.buf.shift();
      if (Array.isArray(ev)) for (const e of ev) { if (!e || !KEYS.has(e.k)) continue; const id = num(e.id, 0, 1e9); if (id <= this.last) continue; this.last = id; const q = { k: e.k, id }; for (const k in e) { const v = e[k]; if (k === 'k' || k === 'id') continue; if (typeof v === 'number' && isFinite(v)) q[k] = clamp(v, -1e4, 1e7); else if (typeof v === 'boolean') q[k] = v; else if (typeof v === 'string' && v.length < 10) q[k] = v; } if (NEEDP.has(e.k) || q.p != null) if (!(Number.isInteger(q.p) && q.p >= 0 && q.p < 6)) continue; for (const k of ['q2', 'post']) if (q[k] != null && !(Number.isInteger(q[k]) && q[k] < 6)) delete q[k]; this.evq.push(q); }
    }
    step(now) {
      const B = this.buf, M = this.M; if (!B.length) return false; const el = this.nw ? clamp((now - this.nw) / 1000, 0, .1) : 0; this.nw = now; if (this.late.length > 8) { const q = this.late.slice().sort((a, b) => a - b), w = clamp(q[q.length * .96 | 0] + .04, .07, .3); this.lag += (w - this.lag) * (w > this.lag ? .08 : .006); }
      { const g = now / 1000 - this.off - this.lag, d = this.rt == null ? 9 : g - this.rt - el; this.rt = Math.abs(d) > .6 ? g : this.rt + el * clamp(1 + d * 2.5, .8, 1.25); } const rt = this.rt = Math.max(this.rt, B[0].tt); let i = B.length - 1; while (i > 0 && B[i].tt > rt) i--; const a = B[i], b = B[i + 1] || a, u = b === a ? 0 : clamp((rt - a.tt) / (b.tt - a.tt), 0, 1), dt = clamp(rt - a.tt, 0, .15), ex = b === a ? Math.min(dt, .13) : 0; if (i > 2) B.splice(0, i - 2);
      M.t = a.tt + dt; for (let k = 0; k < 6; k++) { const p = M.p[k], x = a.p[k], y = b.p[k], far = Math.hypot(x.x - y.x, x.z - y.z) > 2.5; p.x = far ? x.x : lerp(x.x, y.x, u); p.y = far ? x.y : lerp(x.y, y.y, u); p.z = far ? x.z : lerp(x.z, y.z, u); p.yaw = x.yaw + angDiff(x.yaw, y.yaw) * u; p.vx = lerp(x.vx, y.vx, u); p.vz = lerp(x.vz, y.vz, u); if (ex && a.ph === 'live') { p.x += x.vx * ex; p.z += x.vz * ex; } /* 封包晚到：先照原本的速度走一點 */
        const S = this.sm[k]; if (S) { const X = S.x + p.vx * el, Z = S.z + p.vz * el, dx = p.x - X, dz = p.z - Z, e = Math.hypot(dx, dz) > 2.5 ? 1 : 1 - Math.exp(-16 * el), tx = p.x, tz = p.z; p.x = S.x = X + dx * e; p.z = S.z = Z + dz * e; S.ox = p.x - tx; S.oz = p.z - tz; } else this.sm[k] = { x: p.x, z: p.z, ox: 0, oz: 0 }; p.st = x.st; p.t = x.t + dt; p.f = x.f; p.sta = x.sta; p.hot = !!(x.fl & 1); p.hand = x.fl & 2 ? 1 : -1; p.tired = !!(x.fl & 4); p.en = x.en; p.skt = x.sk > 0 ? M.t + x.sk : -1; }
      const q = M.ball, c = a.b, d = b.b, far = Math.hypot(c.x - d.x, c.z - d.z) > 2.5, oy = q.y; q.x = far ? c.x : lerp(c.x, d.x, u); q.y = far ? c.y : lerp(c.y, d.y, u); q.z = far ? c.z : lerp(c.z, d.z, u); if (b !== a) { const h = b.tt - a.tt; q.vx = (d.x - c.x) / h; q.vy = (d.y - c.y) / h; q.vz = (d.z - c.z) / h; } if (ex && c.own < 0 && a.ph === 'live') { q.x += (q.vx || 0) * ex; q.z += (q.vz || 0) * ex; }
      { // 自己控制的人：推搖桿馬上先動一點，等房主的結果到了再慢慢對齊
        const L = this.lead, me = a.ct[1], p = M.p[me], I = G.input, y = p && a.p[me]; let vx = 0, vz = 0; const ok = p && a.ph === 'live' && (y.st === 'move'); if (ok && this.inp) { const n = this.inp, m = Math.hypot(n.x, n.z), sp = (n.spr && !p.tired ? 5.6 : 4) * Math.min(1, m); if (m > .12) { vx = n.x / m * sp; vz = n.z / m * sp; } L[0] += (vx - p.vx) * el; L[1] += (vz - p.vz) * el; } const k = Math.exp(-el * (ok ? 4.5 : 12)); L[0] *= k; L[1] *= k; const h = Math.hypot(L[0], L[1]); if (h > .7) { L[0] *= .7 / h; L[1] *= .7 / h; } if (this.ml !== me) { this.ml = me; L[0] = L[1] = 0; } if (p) { p.x = clamp(p.x + L[0], -8.5, 8.5); p.z = clamp(p.z + L[1], -1, 13); }
        if (c.own >= 0 && c.own < 6 && c.mode === 'held') { const S = this.sm[c.own], own = c.own === me; q.x += (S ? S.ox : 0) + (own ? L[0] : 0); q.z += (S ? S.oz : 0) + (own ? L[1] : 0); } }
      q.mode = c.mode; const ow = c.own >= 0 ? M.p[c.own] : null; if (ow && ow !== q.owner) ow.got = M.t; q.owner = ow; q.to = null; q.rim = c.mode === 'loose' || c.mode === 'shot' && !!this.rm;

      if (a.ph === 'dead' && M.phase !== 'dead') M.dt0 = M.t; M.pt = M.phase === 'over' ? 1 : M.t - (M.dt0 || 0); M.hold = 1.15; M.phase = a.ph; M.score = a.s; M.fouls = a.f; M.clock = a.c; M.time = a.tm; M.poss = a.po; M.cleared = a.cl; M.ctl = a.ct; M.sudden = a.sd; M.over = a.ov >= 0 ? { win: a.ov } : null; M.ev.length = 0; while (this.evq.length && num(this.evq[0].tt, 0, 1e7) <= M.t + .02) { const e = this.evq.shift(); M.ev.push(e); if (e.k === 'rim' || e.k === 'board') this.rm = true; else if (e.k === 'shot' || e.k === 'layup') this.rm = false; } if (c.mode !== 'shot') this.rm = false; return true;

    }
  }
  N.Mirror = Mirror;
}
