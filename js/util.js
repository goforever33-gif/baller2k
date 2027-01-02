'use strict';
// 共用工具：數學、亂數、存檔
var G = { q: { low: false } };
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));

G.rng = seed => {
  let a = seed >>> 0;
  const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (lo, hi) => lo + (hi - lo) * f();
  f.i = (lo, hi) => Math.floor(lo + (hi - lo + 1) * f());
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.gauss = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(TAU * f());
  return f;
};

// 週期曲線：keys = [[相位, 值], ...]，相位 0..1，平滑相接
G.cyc = keys => {
  const N = 64, tab = new Float32Array(N + 1), n = keys.length;
  for (let i = 0; i <= N; i++) {
    const p = i / N % 1; let k = 0;
    while (k < n - 1 && keys[k + 1][0] <= p) k++;
    const g = j => { const w = Math.floor(j / n), m = keys[((j % n) + n) % n]; return [m[0] + w, m[1]]; };
    const a = g(k - 1), b = g(k), c = g(k + 1), d = g(k + 2), t = (p - b[0]) / (c[0] - b[0]);
    const m1 = (c[1] - a[1]) / (c[0] - a[0]) * (c[0] - b[0]), m2 = (d[1] - b[1]) / (d[0] - b[0]) * (c[0] - b[0]);
    const t2 = t * t, t3 = t2 * t;
    tab[i] = (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m2;
  }
  return p => { p = (p % 1 + 1) % 1 * N; const i = p | 0; return lerp(tab[i], tab[i + 1], p - i); };
};

// 存檔：localStorage 可能不存在，失敗時只留在記憶體
// 編隊存的三隊：壞掉的當作還沒排
G.okSquad = d => { const ok = t => Array.isArray(t) && t.length === 3 && new Set(t).size === 3 && t.every(i => G.ROSTER.some(c => c.id === i)) ? t.slice() : null; return { i: d && [0, 1, 2].includes(d.i) ? d.i : 0, l: [0, 1, 2].map(i => ok(d && Array.isArray(d.l) && d.l[i])) }; };
// UID：每份存檔一組十位數，第一次打開時抽一組，之後不變。沒有伺服器可以對，所以用夠長的亂數，撞號的機會很小。只拿來認人，不能當密碼
G.uid = { ok: v => typeof v === 'string' && /^[1-9]\d{9}$/.test(v) ? v : '', show: v => v.replace(/^(\d{3})(\d{3})/, '$1 $2 '),
  make() { let s = ''; while (s.length < 10) { let n; try { n = crypto.getRandomValues(new Uint8Array(1))[0]; } catch (e) { n = Math.floor(Math.random() * 256); } if (n < 250 && (s || n % 10)) s += n % 10; } return s; } };
G.store = {
  key: 'neon-hoops-v1', mem: null,
  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(this.key)); } catch (e) { }
    this.mem = this.clean(d || { diff: 0, len: 11 }); /* 第一次玩：從簡單、11 分開始 */ this.last = this.sig(); if (!this.mem.uid) { this.mem.uid = G.uid.make(); this.put(); } return this.mem;
  },
  // 整理讀到的紀錄：舊版存檔、缺少的欄位都補得回來
  clean(d) {
    d = d && typeof d === 'object' ? JSON.parse(JSON.stringify(d)) : {};
    return { at: Number.isFinite(d.at) ? d.at : 0, uid: G.uid.ok(d.uid),
      set: Object.assign({ music: 65, sfx: 85, q: 'auto', calm: false, cine: true, left: false, up: false, fps: false, hints: true, place: 'auto', song: 'auto', btn: 'm', stk: 'm', sens: 'm', fix: false }, d.set, d.set && !['auto', 'high', 'mid', 'low'].includes(d.set.q) ? { q: 'auto' } : null),
      kit: G.okKit(d.kit), diff: clamp(d.diff ?? 1, 0, 4) | 0, len: G.okLen(d.len), taught: !!d.taught, name: d.name,
      rec: [0, 1, 2, 3, 4].map(i => Object.assign({ w: 0, l: 0, st: 0, best: 0 }, d.rec && d.rec[i])),
      team: Array.isArray(d.team) && d.team.length === 3 && new Set(d.team).size === 3 && d.team.every(i => G.ROSTER.some(c => c.id === i)) ? d.team : G.STARTERS.slice(), sq: G.okSquad(d.sq),
      // 代幣存「總共賺多少」和「買過什麼」，餘額用減的，兩台裝置合併才不會算錯。成就送的代幣直接看解開了哪些，不另外存，所以以前解開的也有、也不會重複送。以前打過的場次補一點代幣
      earn: Number.isFinite(d.earn) ? clamp(Math.floor(d.earn), 0, 1e7) : Math.min(600, 15 * (d.stat && d.stat.t && Number.isFinite(d.stat.t.games) ? Math.max(0, d.stat.t.games) : 0)),
      own: G.GOODS.filter(w => Array.isArray(d.own) && d.own.includes(w.id) || w.gift && Object.values(G.okGifts(d.xg)).some(i => G.GIFTS[i].k === 'b')).map(w => w.id), cel: G.okCel(d.cel, Array.isArray(d.own) ? d.own : []), ball: G.okBall(d.ball, Array.isArray(d.own) ? d.own : []), wear: (o => { const r = {}; if (d.wear && typeof d.wear === 'object') for (const c of G.ROSTER) if (Array.isArray(d.wear[c.id])) { const a = G.okWear(d.wear[c.id], o); if (a.some(Boolean)) r[c.id] = a; } return r; })(Array.isArray(d.own) ? d.own : []),
      pick: Array.isArray(d.pick) ? G.CARD.filter(i => d.pick.includes(i)) : [], // 用選擇卡解鎖的角色；空的就是卡還沒用
      epic: Array.isArray(d.epic) && Array.isArray(d.unl) && d.unl.includes(G.EPICBY) ? G.EPIC.filter(i => d.epic.includes(i)) : [], // 用史詩選擇卡解鎖的
      // 抽卡。got 是每個角色抽到幾次，gp 總共抽幾次，tb 用代幣換過幾張券，pt 連續幾抽沒有五星，pl 連續幾抽沒有限定，cu 換過幾張限定選擇卡。剩幾張券用算的，不另外存
      got: (o => { const r = {}; if (o && typeof o === 'object') for (const c of G.ROSTER) { const n = Math.floor(o[c.id]); if (n > 0) r[c.id] = Math.min(n, 9999); } return r; })(d.got), gp: clamp(Math.floor(d.gp) || 0, 0, 1e6), tb: clamp(Math.floor(d.tb) || 0, 0, 1e5), pt: clamp(Math.floor(d.pt) || 0, 0, G.GACHA.pity - 1), pl: clamp(Math.floor(d.pl) || 0, 0, G.GACHA.big - 1), cu: clamp(Math.floor(d.cu) || 0, 0, 1e5), codes: Array.isArray(d.codes) ? Object.keys(G.CODES).filter(k => d.codes.includes(k)) : [],
      xg: G.okGifts(d.xg), log: G.MAS.okLog(d.log), chr: G.MAS.okChr(d.chr), sep: G.MAS.okSep(d.sep, d.log), unl: Array.isArray(d.unl)
 ? d.unl.filter(i => G.ACHS.some(a => a.id === i)) : [], stat: (b => ({ t: Object.assign(b.t, d.stat && d.stat.t), b: Object.assign(b.b, d.stat && d.stat.b) }))(G.blankStats())
    };
  },
  // 進度＝會跟著帳號走的部分；音量、畫質這些設定留在各自的裝置
  coins(m = this.mem) { return Math.max(0, G.COIN0 + m.earn + G.ACHS.reduce((a, c) => a + (m.unl.includes(c.id) ? c.coin : 0), 0) - G.GOODS.reduce((a, w) => a + (m.own.includes(w.id) && (!w.of || m.own.includes(w.of)) ? w.p : 0), 0) - m.tb * G.GACHA.price + G.giftSum(m, 'c') + m.codes.reduce((a, k) => a + (G.CODEC[k] || 0), 0) + G.MAS.coins(m.chr)); },
  tickets(m = this.mem) { return G.TEST ? 9999 : Math.max(0, m.codes.reduce((a, k) => a + G.CODES[k], 0) + m.tb + G.giftSum(m, 't') - m.gp); },
  cards(m = this.mem) { return Math.max(0, Math.floor(m.gp / G.GACHA.card) - m.cu); }, // 可以換幾張限定選擇卡
  base(c, m = this.mem) { return !c.lim && (!c.ach || m.unl.includes(c.ach) || m.pick.includes(c.id) || m.epic.includes(c.id)); }, // 不靠抽卡就有的
  have(c) { return this.base(c) || this.mem.got[c.id] > 0; },
  prog(c) { let n = Math.max(0, (this.mem.got[c.id] || 0) + (this.base(c) ? 1 : 0) - 1), lv = 0; const U = G.UPC[c.star]; while (lv < G.MAXLV && n >= U[lv]) n -= U[lv++]; return { lv, n: lv < G.MAXLV ? n : 0, need: U[lv] || 0 }; }, // 存檔只記抽到幾張，等級每次現算；n/need 是下一級的進度
  lv(c) { return this.prog(c).lv; },
  lvls() { const r = {}; for (const c of G.ROSTER) { const n = this.lv(c); if (n) r[c.id] = n; } return r; },
  progress() {
 const m = this.mem; return { v: 1, at: m.at, uid: m.uid, diff: m.diff, len: m.len, taught: m.taught, name: m.name || '', rec: m.rec, team: m.team, sq: m.sq, kit: m.kit, earn: m.earn, own: m.own, wear: m.wear, cel: m.cel, ball: m.ball, pick: m.pick, epic: m.epic, got: m.got, gp: m.gp, tb: m.tb, pt: m.pt, pl: m.pl, cu: m.cu, codes: m.codes, xg: m.xg, unl: m.unl, stat: m.stat, log: m.log, chr: m.chr, sep: m.sep }; },

  sig(m = this.mem) { return JSON.stringify([m.uid, m.diff, m.len, m.taught, m.name || '', m.rec.map(r => [r.w, r.l, r.st, r.best]), m.team, m.sq, m.kit, m.earn, m.own.slice().sort(), Object.keys(m.wear).sort().map(k => [k, m.wear[k]]), m.unl.slice().sort(), m.pick, m.epic, m.cel, m.ball, Object.keys(m.got).sort().map(k => [k, m.got[k]]), m.gp, m.tb, m.pt, m.pl, m.cu, m.codes.slice().sort(), Object.keys(m.xg).sort().map(k => [k, m.xg[k]]),
 Object.keys(m.stat.t).sort().map(k => m.stat.t[k]), Object.keys(m.stat.b).sort().map(k => m.stat.b[k]), G.MAS.sig(m)]); },
  // 把另一份紀錄併進來：解鎖和統計只增不減，隊伍和隊名用比較新的那份
  absorb(d) {
    const m = this.mem, o = this.clean(d), up = (a, b) => { for (const k in b) if (Number.isFinite(b[k])) a[k] = Math.max(a[k] || 0, b[k]); }, newer = o.at > m.at; if (o.uid) m.uid = o.uid; /* 帳號裡已經有 UID 就用那一組，每台裝置才會一樣 */ m.unl = [...new Set([...m.unl, ...o.unl])]; m.pick = [...new Set([...m.pick, ...o.pick])]; m.epic = [...new Set([...m.epic, ...o.epic])]; if (o.gp > m.gp) { m.pt = o.pt; m.pl = o.pl; } m.cu = Math.max(m.cu, o.cu); up(m.got, o.got); m.gp = Math.max(m.gp, o.gp); m.tb = Math.max(m.tb, o.tb); m.codes = [...new Set([...m.codes, ...o.codes])]; for (const k in o.xg) m.xg[k] = Math.max(m.xg[k] ?? 0, o.xg[k]); m.taught = m.taught || o.taught; m.earn = Math.max(m.earn, o.earn); m.own = [...new Set([...m.own, ...o.own])]; up(
m.stat.t, o.stat.t); up(m.stat.b, o.stat.b); G.MAS.mix(m, o);
    m.rec.forEach((r, i) => { const q = o.rec[i], st = newer ? q.st : r.st; up(r, q); r.st = st; }); if (newer) { m.at = o.at; m.diff = o.diff; m.len = o.len; m.name = o.name; m.team = o.team; if (o.sq.l.some(Boolean)) m.sq = o.sq; m.kit = o.kit; m.wear = o.wear; m.cel = o.cel; m.ball = o.ball; }
 this.last = this.sig();
  },
  put() { try { localStorage.setItem(this.key, JSON.stringify(this.mem)); return true; } catch (e) { return false; } },
  save() { const s = this.sig(); if (s !== this.last) { this.last = s; this.mem.at = Date.now(); if (G.cloud) G.cloud.push(); } return this.put(); }
};

// 進度碼：把解鎖、統計、戰績、隊伍寫成一串字，不能存雲端的人也能自己保管。清單只能往後加，不能改順序，舊碼才讀得回來
{
  const U = 'steal three dunk block win3 hard board dish ice god knife gate air back boss triple clock legend'.split(' '), T = 'pts dnk blk stl reb tpm ast win winN winH winB winL games'.split(' '), B = 'pts top stl tstl tpm blk dnk oop back tri buz'.split(' '), C = 'wave aim hill sea pud box bolt moon lava lamp lane storm frost magnet echo fury dagger fort phoe comet ecl phantom chrono nova luke naes kevin draco aegis maple kite dune ruika aura noel'.split(' '), W = 'cap rcap beanie party bucket phones cowboy bunny chef tophat king halo shades round patch heart star goggle laser chain scarf gold pack cape wings black flame mint volt neon midas cshrug cflex cgog cbeast cbaby csmall cnight cice cchalk cbow bneon bfire bgold bxmas icrown ivisor iwings ice icrown_h ivisor_h iwings_h ice_h wband bangle idrill'.split(' ');
  const n36 = v => Math.max(0, Math.round(v) || 0).toString(36), sum = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 46649; return (h + 46656).toString(36).slice(1); };
  const D0 = Date.UTC(2026, 11, 1), dayN = k => Math.round((Date.UTC(Math.floor(k / 1e4), Math.floor(k / 100) % 100 - 1, k % 100) - D0) / 864e5), dayK = n => { const d = new Date(D0 + n * 864e5); return d.getUTCFullYear() * 1e4 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
  G.code = {
    make(m) { const s = ['B2K1', n36(U.reduce((a, id, i) => a + (m.unl.includes(id) ? 2 ** i : 0), 0)), T.map(k => n36(m.stat.t[k])).join('-'), B.map(k => n36(m.stat.b[k])).join('-'), m.rec.map(r => [r.w, r.l, r.st, r.best].map(n36).join('-')).join('_'), m.team.map(i => n36(C.indexOf(i))).join('-'), [...m.kit, m.diff, m.len].map(n36).join('-'), n36(m.earn), m.own.map(i => n36(W.indexOf(i) + 1)).join('-'), Object.keys(m.wear).map(c => [C.indexOf(c) + 1, ...m.wear[c].map(i => W.indexOf(i) + 1)].map(n36).join('-')).join('_'), m.pick.map(i => n36(C.indexOf(i) + 1)).join('-'), m.epic.map(i => n36(C.indexOf(i) + 1)).join('-'), n36(W.indexOf(m.cel) + 1), ...m.gp || m.tb || Object.keys(m.chr).length || m.codes.length || m.ball || Object.keys(m.xg).length ? [Object.keys(m.got).map(k => n36(C.indexOf(k) + 1) + '-' + n36(m.got[k])).join('_'), [m.gp, m.tb, m.pt, Object.keys(G.CODES).reduce((a, k, i) => a + (m.codes.includes(k) ? 2 ** i : 0), 0), m.pl, m.cu, W.indexOf(m.ball) + 1, ...Object.keys(m.xg).map(k => dayN(+k) * 16 + m.xg[k])].map(n36).join('-')] : [], ...Object.keys(m.chr).length ? [Object.keys(m.chr).map(k => [C.indexOf(k) + 1, ...m.chr[k]].map(n36).join('-')).join('_')] : []].join('.'); const e = Object.keys(m.sep).flatMap(k => Object.keys(m.sep[k]).map(c => [+k, C.indexOf(c) + 1, ...m.sep[k][c]].map(n36).join('-'))).join('_'); return (e ? `S${e}.${sum(e)}.` : '') + (m.uid ? `U${m.uid}-${sum(m.uid)}.` : '') + s + '.' + sum(s); }, // 最前面的 S 是分難度的數據，角色 0 是全隊。 UID 放在 B2K1 前面：舊版會跳過前面的字，一樣讀得懂
    // 讀不懂就傳回 null，絕不動到現有的進度
    read(x) {
      const y = String(x).toLowerCase().replace(/[^0-9a-z.\-_]/g, ''), g = /u(\d{10})-([0-9a-z]{3})\.b2k1/.exec(y), s = y.replace(/^.*?b2k1/, 'B2K1'), p = s.split('.'), e = /s([0-9a-z\-_]+)\.([0-9a-z]{3})\.(?:u\d{10}-[0-9a-z]{3}\.)?b2k1/.exec(y), sep = {}; if (e && sum(e[1]) === e[2]) for (const a of e[1].split('_').map(q => q.split('-').map(v => parseInt(v, 36) || 0))) { const c = a[1] ? C[a[1] - 1] : '_'; if (c) (sep[a[0]] = sep[a[0]] || {})[c] = a.slice(2); } const z = p.length - 1; if (z < 10 || z > 16 || z === 14 || p[0] !== 'B2K1' || sum(p.slice(0, z).join('.')) !== p[z]) return null; /* 舊碼少幾格（沒有選擇卡、慶祝動作），一樣讀得回來 */ const nums = q => q.split('-').map(v => parseInt(v, 36) || 0), u = parseInt(p[1], 36) || 0, t = nums(p[2]), b = nums(p[3]), k = nums(p[6]), q = z > 13 ? nums(p[14]) : [], o = (K, v) => Object.fromEntries(K.map((n, i) => [n, v[i] || 0]));
      return { at: 1, sep, uid: g && sum(g[1]) === g[2] ? g[1] : '', unl: U.filter((_, i) => Math.floor(u / 2 ** i) % 2), stat: { t: o(T, t), b: o(B, b) }, rec: p[4].split('_').map(r => { const [w, l, st, best] = nums(r); return { w, l, st, best }; }), team: nums(p[5]).map(i => C[i]), kit: [k[0], k[1]], diff: k[2], len: k[3], taught: true, earn: parseInt(p[7], 36) || 0, own: nums(p[8]).map(i => W[i - 1]).filter(Boolean), wear: Object.fromEntries(p[9].split('_').map(nums).filter(a => C[a[0] - 1]).map(a => [C[a[0] - 1], a.slice(1).map(i => W[i - 1] || '')])), pick: z > 10 ? nums(p[10]).map(i => C[i - 1]).filter(Boolean) : [], epic: z > 11 ? nums(p[11]).map(i => C[i - 1]).filter(Boolean) : [], cel: z > 12 ? W[(parseInt(p[12], 36) || 0) - 1] || '' : '', got: z > 13 ? Object.fromEntries(p[13].split('_').map(nums).filter(a => C[a[0] - 1]).map(a => [C[a[0] - 1], a[1]])) : {}, gp: q[0], tb: q[1], pt: q[2], pl: q[4], cu: q[5], ball: W[(q[6] || 0) - 1] || '', xg: Object.fromEntries(q.slice(7).map(v => [dayK(v >> 4), v & 15])), codes: Object.keys(G.CODES).filter((_, i) => Math.floor((q[3] || 0) / 2 ** i) % 2), chr: z > 15 ? Object.fromEntries(p[15].split('_').map(nums).filter(a => C[a[0] - 1]).map(a => [C[a[0] - 1], a.slice(1)])) : {} };
    }
  };
}

// 抽卡：每隻限定角色一個池，保底次數共用。pity 是小保底（必出五星，一半是限定），big 是大保底（必中該池限定），card 是抽幾次可以換一張限定選擇卡。
// price 是代幣換券的價錢，refund 是滿級後又抽到時送的代幣。兌換碼只能往後加，不能改順序。以後出新的限定角色，在 roster.js 加上 lim: 1 就會多一池、選擇卡也換得到
G.GACHA = { p5: .025, p4: .2, lim: .5, pity: 40, big: 70, card: 200, price: 30, refund: { 3: 5, 4: 15, 5: 60 } }; // 打一場 21 分，簡單約 25 代幣、普通 50、困難 65、傳說 90。餘額是用 price 乘換過的張數扣的，上線後改 price 會動到大家的餘額
G.CODES = { BALLER100: 100, XMAS2026: 20, HAPPY2027: 20, SHARK: 10, AEGIS: 10, NEWYEARRUIKA: 100, BALLER3000: 0, AURAFARMING: 50 }; G.CODEC = { NEWYEARRUIKA: 2027, BALLER3000: 3000, AURAFARMING: 999 }; /* 除了券還送代幣的碼 */ G.SHOWN = ['BALLER100']; // SHOWN 是抽卡頁會直接秀出來的碼，其他的由使用者自己公布
// 聖誕倒數禮物。存檔的 xg 是「哪一天拆到第幾種」，券和代幣用加的算，兩台裝置合併才不會重複送。GIFTS 只能往後加，不能改順序。w 是多常出現
G.GIFTS = [{ k: 't', n: 1, w: 26 }, { k: 't', n: 2, w: 24 }, { k: 't', n: 3, w: 14 }, { k: 'c', n: 40, w: 18 }, { k: 'c', n: 80, w: 12 }, { k: 't', n: 10, w: 6 }, { k: 'b', w: 0 }]; G.GIFTBALL = 4; // 最晚第幾盒一定有籃球
G.today = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
G.okGifts = o => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o)) { const v = o[k]; if (/^20\d\d(12(0[1-9]|[12]\d|3[01])|010[1-6])$/.test(k) && Number.isInteger(v) && G.GIFTS[v]) r[k] = v; } return r; };
G.giftSum = (m, t) => Object.values(m.xg).reduce((a, i) => a + (G.GIFTS[i].k === t ? G.GIFTS[i].n : 0), 0);
G.giftDays = () => { const d = new Date(), y = d.getFullYear() - (d.getMonth() < 6 ? 1 : 0), r = []; for (let i = 1; i < 32; i++) r.push(y * 1e4 + 1200 + i); for (let i = 1; i < 7; i++) r.push((y + 1) * 1e4 + 100 + i); return r; }; // 這一季的每一天
G.giftReady = () => G.xmas() && G.store.mem.xg[G.today()] == null;
G.gift = (rnd = Math.random) => { if (!G.giftReady()) return null; const m = G.store.mem, n = G.giftDays().filter(k => m.xg[k] != null).length, B = G.GIFTS.findIndex(g => g.k === 'b'); let i = B; if (m.own.includes('bxmas') || n < G.GIFTBALL - 1 && rnd() >= .25) { let r = rnd() * G.GIFTS.reduce((a, g) => a + g.w, 0); i = G.GIFTS.findIndex(g => (r -= g.w) < 0); if (i < 0) i = 0; } m.xg[G.today()] = i; if (i === B) m.own.push('bxmas'); return i; };
G.pull = (n, pool, rnd = Math.random) => { const star = G.char(pool); if (!G.live(star)) return null;
  const S = G.store, m = S.mem, K = G.GACHA, out = []; if (S.tickets() < n) return null; let hi = false; const pick = a => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))];
  for (let i = 0; i < n; i++) {
    const x = rnd(), big = m.pl >= K.big - 1; let s = big || m.pt >= K.pity - 1 || x < K.p5 ? 5 : x < K.p5 + K.p4 ? 4 : 3; if (n === 10 && i === 9 && !hi && s === 3) s = 4; if (s > 3) hi = true; m.pt = s === 5 ? 0 : m.pt + 1; m.gp++;
    const L = s === 5 && (big || rnd() < K.lim), c = L ? star : pick(G.ROSTER.filter(q => q.star === s && !q.lim)); m.pl = L ? 0 : m.pl + 1; const had = S.have(c), a = S.lv(c); m.got[c.id] = (m.got[c.id] || 0) + 1; const g = S.prog(c), lv = g.lv, coin = had && a >= G.MAXLV ? K.refund[s] : 0; m.earn += coin; out.push({ c, s, fresh: !had, lv, up: lv > a, coin, n: g.n, need: g.need });
  }
  return out;
};
G.cardPick = id => { const S = G.store, c = G.char(id); if (!G.live(c) && !(c.off && S.have(c)) || !S.cards() || S.have(c) && S.lv(c) >= G.MAXLV) return null; const fresh = !S.have(c); S.mem.got[id] = (S.mem.got[id] || 0) + 1; S.mem.cu++; return { c, fresh, lv: S.lv(c) }; };
G.redeem = t => { const m = G.store.mem, k = String(t).normalize('NFKC').toUpperCase().replace(/[^0-9A-Z]/g, ''); if (!Object.prototype.hasOwnProperty.call(G.CODES, k)) return { bad: 1 }; if (m.codes.includes(k)) return { used: 1 }; m.codes.push(k); return { n: G.CODES[k], c: G.CODEC[k] || 0 }; };

G.slim = (w, h) => w > 0 && w <= 500 && h > w * 1.2; // 手機那種窄長的畫面。放在 Claude 網頁的框裡時，裝置判斷可能全部失靈，只有這個一定準
G.isTouch = () => /[?&]touch\b/.test(location.search) || matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window && !matchMedia('(pointer:fine)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || !!(navigator.userAgentData && navigator.userAgentData.mobile) || Math.min(screen.width, screen.height) <= 600 || G.slim(innerWidth, innerHeight); // 手機一定要認得出來，不然直拿時不會轉橫

// 畫面大小與方向。手機直放時一律把整個遊戲轉成橫的（打字時也是），這樣就算鎖定螢幕旋轉也能橫著玩
G.scr = { w: 1, h: 1, rot: false };
G.fit = document.documentElement.appendChild(Object.assign(document.createElement('div'), { id: 'fit' })); // 量真正能畫的範圍；iPhone 上 innerHeight 有時會少算
// 隊名：只留看得見的字，中文最多六個、英文最多十二個。對方傳來的隊名也用同一套整理
G.NAMEW = 12; G.nameW = s => [...s].reduce((n, c) => n + (c.codePointAt(0) < 0x2e80 ? 1 : 2), 0);
G.cleanName = s => { if (typeof s !== 'string') return ''; let o = '', n = 0; for (const c of s.slice(0, 80).normalize('NFC').replace(/[\p{C}\p{M}]/gu, '').replace(/\s+/g, ' ').trim()) { n += G.nameW(c); if (n > G.NAMEW) break; o += c; } return o.trim(); };
// 搖桿設定：k 是大小倍率，r 是推到底要滑幾像素（靈敏＝滑短一點就到底），fix 是固定在原位
G.stk = () => { const s = G.store.mem.set, k = { s: .8, l: 1.25 }[s.stk] || 1; return { k, r: 44 * k * ({ s: 1.35, l: .7 }[s.sens] || 1), fix: !!s.fix }; };
G.layout = touch => { let W = G.fit.offsetWidth || innerWidth, H = G.fit.offsetHeight || innerHeight; const s = G.scr, b = document.body; if (G.typing && s.rot && W === s.h) H = s.w; /* 鍵盤跳出來會把畫面壓扁，不能因為這樣就轉回去 */ s.rot = (touch || G.slim(W, H)) && H > W; s.w = s.rot ? H : W; s.h = s.rot ? W : H; b.style.setProperty('--w', s.w + 'px'); b.style.setProperty('--h', s.h + 'px'); b.style.setProperty('--vw', s.w / 100 + 'px'); b.classList.toggle('rot', s.rot); b.classList.toggle('typing', !!G.typing); b.classList.toggle('por', s.w / s.h <= .8); b.classList.toggle('low', s.h <= 520 && s.w >= s.h); G.btnK = +(clamp(Math.min(s.w, s.h) / 390, .82, 1.15) * ({ s: .84, l: 1.25 }[G.store.mem.set.btn] || 1)).toFixed(3); b.style.setProperty('--bs', G.btnK); b.style.setProperty('--bf', (12 / Math.min(1, G.btnK)).toFixed(1) + 'px'); b.style.setProperty('--ss', G.stk().k); b.classList.toggle('stfix', G.stk().fix); b.style.setProperty('--sy', Math.max(G.stk().r * 1.25, 60 * G.stk().k * G.btnK) + 10 + 'px'); /* 固定時要離底邊夠遠，往下才推得到衝刺 */ /* 手機按鍵的倍率；縮小時字不跟著縮 */ b.classList.toggle('tiny', s.h < 356 && s.w >= s.h); b.classList.toggle('short', s.h < 310 && s.w >= s.h); b.style.setProperty('--hz', Math.max(.7, Math.min(1, s.h / 272)).toFixed(3)); /* 手機橫拿又有瀏覽器列時只剩兩百多高，首頁要縮小才不會被切 */ };
G.pt = e => G.scr.rot ? [e.clientY, G.scr.h - e.clientX] : [e.clientX, e.clientY]; // 手指位置換成遊戲畫面的座標
// 手機不准整頁放大：左手搖桿加右手按鍵會被瀏覽器當成雙指縮放，放大後遊戲裡沒有地方能縮回來。iPhone 會忽略 viewport 的禁止縮放，所以手勢也要擋；萬一還是被放大，手指全部離開後自動縮回
G.noZoom = () => {
  const o = { passive: false, capture: true }, stop = e => { if (e.cancelable) e.preventDefault(); }, vv = window.visualViewport, m = document.querySelector('meta[name=viewport]'), base = m.content; let n = 0, busy = false, tries = 0;
  for (const k of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(k, stop, o);
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) stop(e); }, o);
  document.addEventListener('touchstart', e => { n = e.touches.length; tries = 0; if (e.target.closest && e.target.closest('#stick,#btns button')) stop(e); }, o); // 比賽按鍵只聽 pointer，擋掉不影響操作，還能防連點放大
  const frame = f => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(f, 60))); // 一定要等畫面真的更新過，太卡時只等時間會沒作用
  const view = c => { m.content = c; const d = G.fit.style; d.right = '1px'; void G.fit.offsetWidth; d.right = ''; void G.fit.offsetWidth; }; // 瀏覽器要重新排版才會套用新倍率，所以順手動一下量尺寸用的空框
  const big = () => vv && vv.scale > 1.01, fix = () => { if (busy || n || G.typing || !big() || tries >= 8) return; busy = true; tries++; view(base.replace('maximum-scale=1', 'maximum-scale=1.001')); frame(() => { view(base); scrollTo(0, 0); frame(() => { busy = false; fix(); }); }); }; // 換一次 viewport 內容，瀏覽器才會重新套用倍率
  for (const k of ['touchend', 'touchcancel']) document.addEventListener(k, e => { n = e.touches.length; if (!n) fix(); }, o);
  if (vv) vv.addEventListener('resize', fix); fix();
};
G.noZoom();
