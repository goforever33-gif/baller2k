'use strict';
// 一般網頁用的連線房間（PeerJS / WebRTC）。介面和 claude.ai 的 room 一樣，net.js 不用知道差別。
// 房主的代號是「前綴＋房號」，客人用房號直接連過去；比賽資料走兩台裝置之間，不經過網站。
{
  const PRE = 'baller2k-v1-', KEYS = ['v', 'r', 'tm', 'nm', 'kt', 'wr', 'cl', 'bl', 'go', 's', 'e', 'i', 'fin', 'o', 'x'], FAST = new Set(['s', 'e', 'i']);
  // PeerJS 內建的中繼（turn.peerjs.com）2026-12-29 查已經不存在，所以自己列。要加中繼就在這裡加一筆 { urls:'turn:…', username, credential }
  const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
  // 中繼（TURN）：兩邊網路擋住直連時，改由中繼轉送。url 填「回傳 iceServers 清單的網址」，或直接把 { urls, username, credential } 放進 list。
  // 這是公開網頁，填在這裡的東西任何人都看得到：只能放可公開、能限制網域或流量的金鑰，不能放帳號總金鑰
  const RELAY = G.RELAY = { url: '', list: [] }; G.ICE = ICE; const STUN = ICE.iceServers.slice(); let got = 0, asking = null;
  G.relayOn = () => ICE.iceServers.length > STUN.length;
  G.iceReady = () => { if (got && Date.now() - got < 18e5) return Promise.resolve(); return asking = asking || (async () => { let L = RELAY.list.slice(); if (RELAY.url) { const c = new AbortController(), t = setTimeout(() => c.abort(), 4000); try { const r = await fetch(RELAY.url, { signal: c.signal }), d = r.ok ? await r.json() : []; L = L.concat(Array.isArray(d) ? d : d.iceServers || []); got = Date.now(); } catch (e) { console.warn('拿不到中繼，先直連', e && e.name); } clearTimeout(t); } else got = Date.now(); L = L.filter(s => s && s.urls && s.username && s.credential); if (L.length || !RELAY.url) ICE.iceServers = STUN.concat(L); })().finally(() => { asking = null; }); };
  const SILENT = 15000, MAXC = 4, err = (m, x) => Object.assign(new Error(m), x);
  const pick = d => { const o = {}; if (d && typeof d === 'object') for (const k of KEYS) if (Object.prototype.hasOwnProperty.call(d, k)) o[k] = d[k]; return o; };

  class Room {
    constructor(code) { this.code = code; this.mine = {}; this.cs = new Map(); this.dead = false; this.open = false; this.q = null; this.n = 0; this.tries = 0; this.back = null; }
    onPeers(cb, gone) { this.cb = cb; this.gone = gone; this.tell(); }
    tell() { if (this.dead || !this.cb) return; const L = [{ peer: this.id, sameTab: true, isMe: true, kind: 'viewer', presence: this.mine }]; for (const c of this.cs.values()) if (c.seen) L.push({ peer: c.id, sameTab: false, kind: 'viewer', presence: c.p }); this.cb({ peers: L }); }

    async presence(d) {
      if (this.dead) throw err('closed', { quit: true });
      this.mine = Object.assign({}, this.mine, d);
      if (!this.open) { if (!this.wait) this.wait = this.start(this.mine.r === 'h'); return this.wait; }
      // 畫面和操作只要最新的，走可以掉包的通道；其他（隊伍、開打、結算）走保證送到的通道
      const slow = {}, fast = {}; let a = 0, b = 0; for (const k in d) if (FAST.has(k) && d[k] !== null) { fast[k] = d[k]; a = 1; } else { slow[k] = d[k]; b = 1; }
      if (b) for (const c of this.cs.values()) this.slow(c, slow);
      if (a) { this.q = Object.assign(this.q || {}, fast); if (!this.tm) this.tm = setTimeout(() => { this.tm = 0; this.flush(); }, 8); }
    }
    slow(c, d) { if (c.conn.open) try { c.conn.send({ d }); } catch (e) { } }
    flush() {
      const q = this.q; this.q = null; if (!q || this.dead) return; const m = JSON.stringify({ n: ++this.n, d: q });
      for (const c of this.cs.values()) { if (this.host && this.mine.o !== c.id) continue; const f = c.f; if (f && f.readyState === 'open' && f.bufferedAmount < 32768) try { f.send(m); } catch (e) { } }
    }

    // 連線：閃斷、房主剛好切出去傳房號都很常見，所以失敗先自動重試，試完才告訴玩家原因
    start(host) {
      this.host = host;
      return new Promise((ok, no) => {
        let done = false, n = 0, why = null, wait = 0; const LEFT = { net: 4, none: 4, ice: 1, taken: 0 };
        const SAY = { net: '連不上配對伺服器，換個網路，或關掉 VPN、擋廣告再試', none: '找不到這間房。檢查房號，並請開房的人停在遊戲畫面', ice: '找到配對伺服器了，但兩邊的網路連不起來。兩人改連同一個 Wi-Fi 或熱點再試', taken: '這個房號有人用了，再按一次開房間' };
        const end = (e) => { if (done) return; done = true; clearTimeout(t); clearTimeout(wait); this.fail = null; if (e) { this.kill(); no(e); } else { this.open = true; ok(); } };
        const over = () => end(err(why ? why.k : 'timeout', { say: why ? `${SAY[why.k]}（${why.c}）` : '連不上，可能是網路擋住了，換個網路試試' }));
        const t = setTimeout(over, 25000); this.fail = end;
        const miss = (p, k, c) => { // 這一次沒連上
          if (done || this.peer !== p) return; why = { k, c }; this.peer = null; try { p.destroy(); } catch (e) { }
          if (k === 'taken' && n > 1) LEFT.taken = 3; // 重試時，自己上一次的代號可能還沒放掉
          if (LEFT[k]-- <= 0) return over(); wait = setTimeout(dial, k === 'net' ? 400 * 2 ** (n - 1) : 1500);
        };
        const dial = () => {
          if (done) return; n++; const p = this.peer = host ? new Peer(PRE + this.code, { debug: 0, config: ICE }) : new Peer({ debug: 0, config: ICE }); let sig = false; const slow = setTimeout(() => miss(p, sig ? 'ice' : 'net', 'slow'), 11000);
          p.on('open', id => {
            if (done ? this.peer !== p : this.dead) return; sig = true; this.id = id; this.tries = 0; if (host) { clearTimeout(slow); return end(); }
            if (!done && !this.cs.size) this.add(p.connect(PRE + this.code, { reliable: true, serialization: 'json' }), e => { if (this.peer !== p) return; clearTimeout(slow); e ? miss(p, 'ice', 'direct') : end(); });
          });
          if (host) p.on('connection', c => { if (this.dead || this.cs.size >= MAXC) return c.on('open', () => c.close()); this.add(c); });
          p.on('error', e => { if (done || this.peer !== p) return; clearTimeout(slow); miss(p, e.type === 'peer-unavailable' ? 'none' : e.type === 'unavailable-id' ? 'taken' : 'net', e.type); });
          p.on('disconnected', () => { if (this.peer === p) this.again(); }); // 只是和配對伺服器斷線，打到一半的比賽不受影響
        };
        dial();
        this.beat = setInterval(() => this.tick(), 2000); this.at = performance.now();
        this.see = () => { if (!document.hidden) { this.tries = 0; this.again(); } }; document.addEventListener('visibilitychange', this.see);
        this.bye = () => this.lost(); addEventListener('pagehide', this.bye);
      });
    }
    // 開房的人常常會切出去把房號傳給朋友，回來時要自動接回配對伺服器
    again() {
      if (!this.host || !this.open || this.dead) return; clearTimeout(this.back);
      this.back = setTimeout(() => { const p = this.peer; if (this.dead || !p || !p.disconnected) return; if (p.destroyed) return this.cs.size ? 0 : this.lost(); try { p.reconnect(); } catch (e) { } }, Math.min(500 * 2 ** this.tries++, 15000));
    }
    add(conn, end) {
      const c = { id: conn.peer, conn, p: {}, seen: false, last: performance.now(), n: 0, f: null };
      conn.on('open', () => {
        if (this.dead) return; const old = this.cs.get(c.id); if (old && old !== c) old.conn.close(); this.cs.set(c.id, c); c.last = performance.now();
        try { const f = c.f = conn.peerConnection.createDataChannel('fast', { negotiated: true, id: 1000, ordered: false, maxRetransmits: 0 }); f.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!m || typeof m.n !== 'number' || m.n <= c.n) return; c.n = m.n; this.got(c, m.d, true); }; } catch (e) { }
        this.slow(c, Object.assign({}, this.mine, { s: null, e: null, i: null })); if (end) end();
      });
      conn.on('data', m => { if (m && m.d) this.got(c, m.d); else c.last = performance.now(); });
      const bad = () => { if (end && this.cs.get(c.id) !== c) end(true); this.drop(c); };
      conn.on('close', bad); conn.on('error', () => { if (!conn.open) bad(); });
    }
    got(c, d, fast) {
      if (this.dead || this.cs.get(c.id) !== c) return; c.last = performance.now(); d = pick(d); if (fast) { if (!c.seen) return; for (const k in d) if (!FAST.has(k)) delete d[k]; } else c.seen = true;
      c.p = Object.assign({}, c.p, d); this.tell();
    }
    drop(c) { if (this.cs.get(c.id) !== c) return; this.cs.delete(c.id); try { c.conn.close(); } catch (e) { } if (this.dead) return; if (this.host) { if (this.peer.disconnected) { this.tries = 0; this.again(); } this.tell(); } else this.lost(); }
    tick() {
      const now = performance.now(), slept = now - this.at > 6000; this.at = now; // 自己剛從背景回來時，先不要怪對方沒聲音
      for (const c of [...this.cs.values()]) { if (slept) c.last = now; if (c.conn.open) try { c.conn.send({ hb: 1 }); } catch (e) { } if (now - c.last > SILENT) this.drop(c); }
    }
    lost() { if (this.dead) return; const g = this.gone, f = this.fail; if (f) return f(err('lost')); this.kill(); if (g) g(); }
    kill() { this.dead = true; clearInterval(this.beat); clearTimeout(this.back); clearTimeout(this.tm); document.removeEventListener('visibilitychange', this.see); removeEventListener('pagehide', this.bye); try { this.peer && this.peer.destroy(); } catch (e) { } this.cs.clear(); }
    async leave() { if (this.dead) return; if (this.fail) return this.fail(err('quit', { quit: true })); this.kill(); }
  }
  // 公用配對伺服器不能列出房間，所以沒有「附近房間」清單，只能輸入房號
  G.webRoom = () => typeof Peer === 'function' && typeof RTCPeerConnection === 'function' ? { join: async n => { await G.iceReady(); return new Room(n.replace(/\D/g, '')); }, presence: async () => { }, onPeers: () => { } } : null;
}
