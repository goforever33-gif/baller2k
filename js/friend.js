'use strict';
// 好友（輕量版）：沒有伺服器，兩台裝置直接連。只有一般網頁版（有 PeerJS）才會出現。
// 好友碼＝自己公鑰的指紋，連上時要簽名證明是本人，別人搶走代號也冒充不了。
// 好友資料另外存（baller2k-friends-v1），不碰遊戲存檔。對方送來的東西一律當成不可信。
{
  const KEY = 'baller2k-friends-v1', PRE = 'baller2k-f1-', ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', LEN = 12;
  const MAXF = 30, MAXOUT = 10, MAXIN = 10, MAXC = 50, SILENT = 25000, AGAIN = 60000, WAIT = 45000;
  const now = () => performance.now(), rnd = n => { const a = crypto.getRandomValues(new Uint8Array(n)); return b64(a); };
  const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' }, utf = s => new TextEncoder().encode(s);
  const print = async raw => { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', raw)); let o = ''; for (let i = 0; i < LEN; i++) o += ABC[h[i] & 31]; return o; };
  const isCode = c => typeof c === 'string' && c.length === LEN && [...c].every(x => ABC.includes(x));
  // 貼整個邀請連結、小寫、有橫線或空格都讀得懂
  const parse = s => { s = String(s).slice(0, 400); const m = /[#&]f=([0-9A-Za-z-]+)/.exec(s); s = (m ? m[1] : s).normalize('NFKC').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return isCode(s) ? s : ''; };
  const pretty = c => c.replace(/(.{4})(?=.)/g, '$1-'), int = v => Math.max(0, Math.min(99999, v | 0));

  const F = G.friend = { state: 'off', code: '', list: [], out: [], inq: [], cb: {}, stat: () => 'i', name: () => '', inv: null, ask: null, parse, pretty };
  let key = null, pub = null, no = [], peer = null, cs = new Set(), on = new Map(), sid = '', tries = 0, back = 0, beat = 0, at = 0, dialed = 0, mine = 'i', starting = null, first = null;
  F.can = () => typeof Peer === 'function' && typeof RTCPeerConnection === 'function' && !!(window.crypto && crypto.subtle);
  const tell = () => F.cb.change && F.cb.change(), say = s => { if (F.state !== s) { F.state = s; tell(); } };

  // ---------- 存在這個瀏覽器 ----------
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const take = d => {
    const seen = new Set(), ok = c => isCode(c) && c !== F.code && !seen.has(c) && !!seen.add(c), arr = a => Array.isArray(a) ? a : [];
    F.list = arr(d.f).filter(f => f && ok(f.c)).slice(0, MAXF).map(f => ({ c: f.c, n: G.cleanName(f.n), w: int(f.w), l: int(f.l) }));
    F.out = arr(d.o).filter(ok).slice(0, MAXOUT); no = arr(d.x).filter(isCode).slice(-50);
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ k: key && key.jwk, f: F.list, o: F.out, x: no })); return true; } catch (e) { return false; } };
  const ident = async () => {
    const d = read(); let k = d.k, pr, pb;
    try { pr = await crypto.subtle.importKey('jwk', k, EC, false, ['sign']); pb = await crypto.subtle.importKey('jwk', { kty: k.kty, crv: k.crv, x: k.x, y: k.y }, EC, true, ['verify']); }
    catch (e) { const g = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']); pr = g.privateKey; pb = g.publicKey; k = await crypto.subtle.exportKey('jwk', pr); }
    const raw = await crypto.subtle.exportKey('raw', pb); key = { jwk: k, pr }; pub = b64(raw); F.code = await print(raw); take(d); save();
  };
  // 別的分頁改了名單就跟上，免得互相蓋掉
  addEventListener('storage', e => { if (e.key !== KEY || !key) return; const d = read(); if (d.k && d.k.x !== key.jwk.x) return; take(d); tell(); });

  // ---------- 名單 ----------
  const fr = c => F.list.find(f => f.c === c), rel = c => fr(c) ? 'f' : F.out.includes(c) ? 'o' : 'n';
  const live = c => { const p = on.get(c); return p && p.r === 'f' ? p : null; };
  F.at = c => { const p = live(c); return p ? p.st : ''; };
  F.online = () => F.list.filter(f => live(f.c)).length;
  const me = p => put(p, { t: 'me', r: rel(p.c), n: F.name(), s: mine });
  const put = (p, m) => { if (p && p.conn.open) try { p.conn.send(m); return true; } catch (e) { } return false; };
  const befriend = (c, n) => { F.out = F.out.filter(x => x !== c); F.inq = F.inq.filter(q => q.c !== c); no = no.filter(x => x !== c); if (!fr(c)) F.list.push({ c, n: n || '', w: 0, l: 0 }); save(); };
  F.add = async s => {
    await F.start(); const c = parse(s); if (!c) return { bad: '好友碼不對，要 12 個字，或直接貼邀請連結' }; if (c === F.code) return { bad: '這是你自己的好友碼' }; if (fr(c)) return { bad: '你們已經是好友了' };
    if (F.list.length >= MAXF) return { bad: `好友最多 ${MAXF} 個，先移除幾個` }; if (F.inq.some(q => q.c === c)) { F.accept(c); return { ok: 1 }; }
    if (!F.out.includes(c)) { if (F.out.length >= MAXOUT) return { bad: '還在等的邀請太多了，先取消幾個' }; F.out.push(c); no = no.filter(x => x !== c); save(); }
    const p = on.get(c); if (p) { first = null; me(p); } else dial(c); tell(); return { ok: 1 };
  };
  F.accept = c => { const q = F.inq.find(x => x.c === c); if (!q) return; if (F.list.length >= MAXF) return F.cb.toast && F.cb.toast(`好友最多 ${MAXF} 個，先移除幾個`); befriend(c, q.n); const p = on.get(c); if (p) { p.r = p.r === 'n' ? 'n' : 'f'; me(p); } tell(); };
  F.reject = c => { F.inq = F.inq.filter(q => q.c !== c); no = no.filter(x => x !== c).concat(c).slice(-50); save(); drop(on.get(c)); tell(); };
  F.remove = c => { F.list = F.list.filter(f => f.c !== c); F.out = F.out.filter(x => x !== c); save(); const p = on.get(c); if (p) { me(p); setTimeout(() => rel(c) === 'n' && !F.inq.some(q => q.c === c) && drop(p), 500); } tell(); };
  F.result = (c, win) => { const f = fr(c); if (!f) return null; win ? f.w++ : f.l++; save(); tell(); return f; };
  F.nick = c => { const f = fr(c) || F.inq.find(q => q.c === c); return f && f.n || `玩家 ${c.slice(0, 4)}`; };

  // ---------- 連線 ----------
  F.start = () => { if (!F.can()) { say('none'); return Promise.resolve(); } return starting = starting || (async () => { say('wait'); sid = rnd(6); await ident(); if (G.iceReady) await G.iceReady(); open(); beat = setInterval(tick, 1000); at = now(); })().catch(e => { console.warn('好友不能用', e); say('none'); }); };
  F.wake = () => { if (F.can() && (d => (d.f || []).length || (d.o || []).length)(read())) F.start(); }; // 沒有好友的人不用連
  const open = () => {
    clearTimeout(back); const p = peer = new Peer(PRE + F.code, { debug: 0, config: G.ICE || { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] } });
    p.on('open', () => { if (peer !== p) return; tries = 0; say('on'); dialAll(true); });
    p.on('connection', c => { if (peer !== p || cs.size >= MAXC) return c.on('open', () => c.close()); wire(c, false); });
    p.on('error', e => {
      if (peer !== p) return; const m = e.type === 'peer-unavailable' && /baller2k-f1-([0-9A-Z]{12})/.exec(e.message); if (m) { for (const x of [...cs]) if (x.dial && x.c === m[1] && !x.ok) drop(x); if (first === m[1]) { first = null; F.cb.toast && F.cb.toast('對方現在沒開遊戲。你們都開著時，邀請會自動送到', 4500); } return; }
      if (e.type === 'unavailable-id' && tries > 2) say('dup'); // 剛重新整理時，舊的代號要等幾秒才會放掉
    });
    p.on('disconnected', () => peer === p && later(p)); p.on('close', () => peer === p && later(p));
  };
  const later = p => { if (back) return; if (F.state === 'on') say('wait'); back = setTimeout(() => { back = 0; if (peer !== p) return; if (p.destroyed) { for (const x of [...cs]) drop(x); open(); } else if (p.disconnected) try { p.reconnect(); } catch (e) { } }, Math.min(1000 * 2 ** tries++, 30000)); };
  const dial = c => { if (!peer || !peer.open || peer.disconnected || on.has(c) || cs.size >= MAXC || [...cs].some(x => x.dial && x.c === c)) return; const conn = peer.connect(PRE + c, { reliable: true, serialization: 'json' }); if (conn) wire(conn, true); };
  const dialAll = () => { dialed = now(); [...F.list.map(f => f.c), ...F.out].filter(c => !on.has(c)).forEach((c, i) => setTimeout(() => rel(c) !== 'n' && dial(c), i * 250)); };

  const wire = (conn, dl) => {
    const c = String(conn.peer).startsWith(PRE) ? String(conn.peer).slice(PRE.length) : ''; if (!isCode(c) || c === F.code) return conn.on('open', () => conn.close());
    const p = { c, conn, dial: dl, ok: false, r: 'n', st: 'i', last: now(), t0: now(), n: rnd(18), sid: '', q: Promise.resolve(), k: 0 }; cs.add(p);
    const hi = () => put(p, { t: 'hi', k: pub, n: p.n, s: sid }); if (conn.open) hi(); else conn.on('open', hi);
    conn.on('data', m => { p.last = now(); if (!m || typeof m !== 'object' || m.t === 'hb') return; if (++p.k > 60) return drop(p); p.q = p.q.then(() => cs.has(p) && got(p, m)).catch(() => drop(p)); }); // 每 10 秒最多 60 則
    conn.on('close', () => drop(p)); conn.on('error', () => { if (!conn.open) drop(p); });
  };
  const drop = p => { if (!p || !cs.delete(p)) return; try { p.conn.close(); } catch (e) { } if (on.get(p.c) !== p) return; on.delete(p.c); if (rel(p.c) === 'f') for (const s of [3, 12]) setTimeout(() => rel(p.c) === 'f' && F.stat() !== 'p' && dial(p.c), s * 1000 + Math.random() * 1500); /* 可能只是閃斷，先快撥兩次 */ F.inq = F.inq.filter(q => q.c !== p.c); if (F.ask && F.ask.c === p.c) shut(); tell(); };
  const word = (n, to, from) => utf(`b2k-friend|${n}|${to}|${from}`);

  const got = async (p, m) => {
    if (m.t === 'hi') {
      if (p.key || typeof m.k !== 'string' || m.k.length > 100 || typeof m.n !== 'string' || m.n.length > 40) return; const raw = un64(m.k); if (await print(raw) !== p.c) return drop(p);
      p.key = await crypto.subtle.importKey('raw', raw, EC, false, ['verify']); p.sid = String(m.s).slice(0, 12); put(p, { t: 'pf', g: b64(await crypto.subtle.sign(SIG, key.pr, word(m.n, p.c, F.code))) }); return;
    }
    if (m.t === 'pf') {
      if (!p.key || p.ok || typeof m.g !== 'string' || m.g.length > 120 || !await crypto.subtle.verify(SIG, p.key, un64(m.g), word(p.n, F.code, p.c))) return drop(p);
      if (!cs.has(p)) return; p.ok = true; const o = on.get(p.c); // 兩邊同時撥通時只留一條：留代號小的那邊撥的；對方重開過遊戲就留新的
      if (o && o.sid === p.sid && o.dial === (F.code < p.c)) return drop(p); on.set(p.c, p); if (o) { p.r = o.r; p.st = o.st; drop(o); } if (first === p.c) first = null; me(p); return;
    }
    if (!p.ok) return;
    if (m.t === 'me') {
      const r = m.r === 'f' || m.r === 'o' ? m.r : 'n', n = G.cleanName(m.n), was = rel(p.c), old = p.r; p.st = m.s === 'p' || m.s === 'r' ? m.s : 'i';
      if (was === 'o' && r !== 'n') { if (F.list.length >= MAXF) return; befriend(p.c, n); p.r = 'f'; me(p); F.cb.toast && F.cb.toast(`${F.nick(p.c)} 和你成為好友了`); return tell(); }
      if (was === 'f') { if (r === 'n') { F.list = F.list.filter(f => f.c !== p.c); save(); drop(p); return tell(); } p.r = 'f'; const f = fr(p.c); if (n && f.n !== n) { f.n = n; save(); } if (r === 'o' && old !== 'f') me(p); return tell(); }
      p.r = r; if (was === 'o') return tell(); // 對方還沒回覆
      if (r === 'o' && !no.includes(p.c)) { const q = F.inq.find(x => x.c === p.c); if (q) q.n = n; else if (F.inq.length < MAXIN) { F.inq.push({ c: p.c, n }); F.cb.toast && F.cb.toast(`${F.nick(p.c)} 想加你好友`); } return tell(); }
      if (r === 'f') return me(p); // 對方以為是好友，告訴他不是
      F.inq = F.inq.filter(q => q.c !== p.c); tell(); if (r === 'n') setTimeout(() => rel(p.c) === 'n' && p.r === 'n' && drop(p), 1500); return;
    }
    if (rel(p.c) !== 'f' || p.r !== 'f') return; // 下面只收好友的
    if (m.t === 'inv' && typeof m.r === 'string' && /^\d{4}$/.test(m.r)) { if (F.ask && F.ask.c !== p.c || F.cb.busy && F.cb.busy()) { put(p, { t: 'ans', r: m.r, a: 'b' }); if (!F.ask && F.cb.toast) F.cb.toast(`${F.nick(p.c)} 找你對戰，打完再約他`); return; } F.ask = { c: p.c, r: m.r, l: m.l, t: now() }; F.cb.ask && F.cb.ask(); }
    else if (m.t === 'can') { if (F.ask && F.ask.c === p.c) shut(); }
    else if (m.t === 'ans' && F.inv && F.inv.c === p.c && F.inv.r === m.r && !F.inv.a) { F.inv.a = m.a === 'y' ? 'y' : m.a === 'b' ? 'b' : 'n'; F.cb.ans && F.cb.ans(F.inv); }
  };

  // ---------- 約戰 ----------
  const shut = () => { F.ask = null; F.cb.ask && F.cb.ask(); };
  F.invite = (c, r, l) => { const p = live(c); if (!p || !put(p, { t: 'inv', r, l })) return false; F.inv = { c, r, a: '', t: now() }; return true; };
  F.uninvite = () => { const v = F.inv; F.inv = null; if (v && !v.a) put(live(v.c), { t: 'can' }); };
  F.answer = yes => { const a = F.ask; if (!a) return null; put(live(a.c), { t: 'ans', r: a.r, a: yes ? 'y' : 'n' }); shut(); return a; };

  const tick = () => {
    const t = now(), slept = t - at > 6000; at = t; tick.n = (tick.n || 0) + 1; const s = F.stat(); if (s !== mine) { mine = s; for (const p of on.values()) me(p); }
    for (const p of [...cs]) { if (slept) p.last = t; if (tick.n % 10 === 0) p.k = 0; if (p.conn.open && tick.n % 5 === 0) put(p, { t: 'hb' }); if (t - p.last > SILENT || !p.ok && !slept && t - p.t0 > SILENT) { if (first === p.c) { first = null; F.cb.toast && F.cb.toast('找到對方了，但兩邊的網路連不起來，換個網路試試', 4500); } drop(p); } }
    if (F.ask && t - F.ask.t > WAIT) shut(); if (F.inv && !F.inv.a && t - F.inv.t > WAIT) { F.inv.a = 't'; F.cb.ans && F.cb.ans(F.inv); }
    if (mine !== 'p' && !document.hidden && t - dialed > AGAIN) dialAll(); // 比賽中不撥號，免得卡
  };
  F.first = c => { first = c; }; // 剛按下加好友，找不到人時要講一聲
  document.addEventListener('visibilitychange', () => { if (document.hidden || !peer) return; tries = 0; if (peer.destroyed || peer.disconnected) { clearTimeout(back); back = 0; later(peer); } else if (now() - dialed > 10000 && mine !== 'p') dialAll(); });
  addEventListener('pagehide', () => { const p = peer; peer = null; if (p) try { p.destroy(); } catch (e) { } });
  addEventListener('pageshow', e => { if (e.persisted && key) { for (const p of [...cs]) drop(p); back = 0; tries = 0; open(); } });

  // ---------- 畫面（對戰頁上半、邀請橫幅） ----------
  G.FriendUI = ({ LB, $, N, ui, A, toast, show, txt, touch, resize, go, pvpUI, enter, pvp, busy, stat, name, home }) => {
    if (!F.can()) return { link: () => false, badge: () => { }, open: () => { }, draw: () => { }, note: () => '', result: () => '' };
    show($('frB'), true); F.stat = stat; F.name = name; let foe = '', sure = '', sig = '', sending = false;
    const el = (t, s, c) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, btn = (s, f, c) => { const b = el('button', s, c); b.type = 'button'; b.onclick = f; return b; };
    const badge = () => { const b = $('bFr'), q = F.inq.length, n = F.online(); show(b, q > 0 || n > 0); txt(b, q ? `${q} 個邀請` : `${n} 人在線`); b.classList.toggle('q', q > 0); };
    const draw = () => {
      badge(); if (!pvp()) return; const st = F.state; txt($('frC'), F.code ? pretty(F.code) : '準備中'); $('frL').disabled = $('frA').disabled = !F.code;
      txt($('frN'), { none: '這個瀏覽器不能用好友', dup: '遊戲在別的分頁開著，關掉那個分頁，好友才會出現', off: '', wait: '正在連線' }[st] || (F.list.length ? '' : F.out.length || F.inq.length ? '' : '把邀請連結傳給朋友，兩個人都開著遊戲就會加上'));
      const list = F.list.map(f => [f, F.at(f.c)]).sort((a, b) => !!b[1] - !!a[1]), s = JSON.stringify([F.inq, F.out, list, sure, st, sending]); if (s === sig) return; sig = s; const L = $('frT'); L.textContent = '';
      for (const q of F.inq) { const r = el('div', null, 'q'), t = el('p'); t.append(el('b', F.nick(q.c)), el('small', '想加你好友')); r.append(t, btn('接受', () => { A.play('ok', .9); F.accept(q.c); }, 'go'), btn('不要', () => { ui(); F.reject(q.c); })); L.append(r); }
      for (const [f, at] of list) { const r = el('div', null, at ? 'on' : ''), t = el('p'), w = f.w + f.l ? `你 ${f.w} 勝 ${f.l} 敗` : '還沒交手'; t.append(el('b', F.nick(f.c)), el('small', `${at === 'p' ? '比賽中' : at === 'r' ? '在房間裡' : at ? '在線' : '不在線'}・${w}`)); r.append(t);
        if (sure === f.c) r.append(btn('確定移除', () => { ui(); sure = ''; F.remove(f.c); }, 'bad'), btn('留著', () => { ui(); sure = ''; draw(); }));
        else { const b = btn('約戰', () => fight(f.c), 'go'); b.disabled = at !== 'i' && at !== 'r' || sending; const x = btn('✕', () => { ui(); sure = f.c; draw(); }, 'rm'); x.setAttribute('aria-label', `移除 ${F.nick(f.c)}`); r.append(b, x); } L.append(r); }
      for (const c of F.out) { const r = el('div'), t = el('p'); t.append(el('b', pretty(c)), el('small', on.has(c) ? '送到了，等對方接受' : '等對方上線，會自動送出')); r.append(t, btn('取消', () => { ui(); F.remove(c); })); L.append(r); }
    };
    const fight = async c => { // 自動開房再把房號送過去，對方按接受就進來
      if (sending) return; sending = true; draw(); try { for (let i = 0; i < 2 && !N.rm; i++) await enter(N.newCode(), true); if (!N.rm) return; if (F.invite(c, N.code, LB.len())) foe = c; else { toast('對方剛剛離線了'); await N.leave(); } } finally { sending = false; pvpUI(); draw(); } };
    F.cb = {
      toast, busy: () => stat() === 'p' || !!(N.rm && N.opp) || busy(), change: () => { draw(); },
      ans: v => { const n = F.nick(v.c); if (v.a === 'y') return pvpUI(); toast({ n: `${n} 現在不想打`, b: `${n} 正在忙`, t: `${n} 沒有回應` }[v.a]); pvpUI(); },
      ask: () => { const a = F.ask; show($('frI'), !!a); if (a) { txt($('frIt'), `${F.nick(a.c)} 找你對戰${LB.name(a.l) ? '：' + LB.name(a.l) : ''}`); A.play('ach', .8); } }
    };
    $('frY').onclick = async () => { const a = F.answer(true); if (!a) return; A.play('ok', .9); if (N.rm) await N.leave(); go('pvp'); pvpUI(); await enter(a.r, false); if (N.rm) { foe = a.c; pvpUI(); } }; $('frX').onclick = () => { ui(); F.answer(false); };

    // 複製和輸入
    const url = () => location.origin + location.pathname + '#f=' + pretty(F.code), copy = async s => { try { await navigator.clipboard.writeText(s); return true; } catch (e) { const x = el('textarea', s); x.style.cssText = 'position:fixed;opacity:0'; document.body.append(x); x.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } x.remove(); return ok; } };
    $('frL').onclick = async () => { ui(); if (touch() && navigator.share) { try { await navigator.share({ title: 'BALLER2K', text: '加我好友，來打一場 BALLER2K', url: url() }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } toast(await copy(url()) ? '邀請連結複製好了，貼給朋友' : '不能自動複製，把好友碼唸給朋友吧'); };
    const dlg = (on, c = '') => { const d = $('frD'); if (d.hidden === !on) return; show(d, on); if (touch()) { G.typing = on; resize(); } const x = $('frX2'); if (on) { x.value = c && pretty(c); txt($('frH'), c ? '加這位玩家好友？' : '輸入好友碼'); txt($('frE'), `對方會看到你的隊名「${name() || '沒有取名'}」。`); if (!c || !touch()) x.focus({ preventScroll: true }); } else { x.blur(); scrollTo(0, 0); } };
    $('frA').onclick = () => { ui(); dlg(true); }; $('frNo').onclick = () => { ui(); dlg(false); }; $('frD').addEventListener('pointerdown', e => { if (e.target === $('frD')) dlg(false); }); $('frD').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); dlg(false); } });
    $('frF').addEventListener('submit', async e => { e.preventDefault(); const v = $('frX2').value; F.first(parse(v)); const r = await F.add(v); if (r.bad) { F.first(null); txt($('frE'), r.bad); return; } A.play('ok', .9); dlg(false); draw(); });

    const lv = N.leave; N.leave = () => { foe = ''; F.uninvite(); return lv(); }; // 離開房間就收回邀請
    F.wake();
    return {
      badge, draw: () => { sig = ''; draw(); }, open: () => { F.start(); sure = ''; sig = ''; draw(); },
      note: () => { const v = F.inv; return N.role === 'h' && v && v.r === N.code && !N.opp ? v.a === 'y' ? `${F.nick(v.c)} 接受了，正在進房` : v.a ? `${F.nick(v.c)} 沒有來。也可以把房號給別人` : `等 ${F.nick(v.c)} 接受` : ''; },
      // 只記好友約的那一場；別人用房號闖進來不算
      result: win => { if (!foe || N.role === 'h' && !(F.inv && F.inv.a === 'y')) return ''; const f = F.result(foe, win); return f ? `對 ${F.nick(f.c)} 累計 ${f.w} 勝 ${f.l} 敗` : ''; },
      link: () => { const c = parse(/[#&]f=/.test(location.hash) ? location.hash : ''); if (!c) return false; history.replaceState(null, '', location.pathname + location.search); const go1 = () => { go('pvp'); pvpUI(); F.start().then(() => { draw(); if (c === F.code) toast('這是你自己的邀請連結，傳給朋友用'); else if (fr(c)) toast('你們已經是好友了'); else dlg(true, c); }); }; go1(); return true; }
    };
  };
}
