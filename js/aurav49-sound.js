'use strict';
// AURA S13-R1 音效引擎。音色在 aurav49-dsp.js；這裡只管資料、排程、校正、清理。S13 的檔案（aurav48-*）不動。
// 時間只有一個來源：演出時間 s.t。短音提前排進音訊時鐘；長音是照演出時間對位的整段聲音，沒有循環、沒有接縫，偏掉就淡接回正確位置。
// 聲音走 G.audio 的音效音量（A.sg）。每場演出一條獨立的總線，關掉它就全部安靜
(() => {
  const { min, max, abs } = Math, clp = (x, a, b) => x < a ? a : x > b ? b : x;
  // ---------- 從畫面量來的資料（只讀；畫面改了要重量） ----------
  const DATA = {
    // [秒, 光帶速度, 彎曲, 展開寬度, 畫面左右]
    極光: [[2.73,.48,0,0,-1],[2.87,.51,.44,.65,-.49],[3,.69,.41,.99,-.33],[3.13,.78,.46,.77,-.07],[3.4,.84,.48,.84,-.09],[3.67,.91,.55,.8,-.17],[3.93,.97,.67,.81,-.28],[4.07,.99,.67,.84,-.27],[4.2,.97,.61,.83,-.15],[4.33,.89,.52,.78,-.07],[4.6,.79,.49,.69,0],[4.87,.65,.41,.74,-.23],[5.13,.48,.38,.46,-.23],[5.4,.36,.35,.62,-.25],[5.67,.32,.35,.72,-.09],[5.93,.29,.36,.62,.29],[6.2,.27,.35,.73,.53],[6.47,.25,.36,.81,.59],[6.73,.16,.35,.8,.48],[7,.21,.39,.74,.35],[7.27,.35,.46,.64,.24],[7.53,.32,.39,.8,.04],[7.8,.3,.4,.96,-.29],[8.07,.15,.37,.9,-.47],[8.33,.06,.35,.78,-.52]],
    // [秒, 每秒幾圈]
    轉速: [[10.2,3.35],[10.4,3.25],[10.8,3.08],[11.2,2.95],[11.6,2.85],[12,2.78],[12.6,2.69],[13.2,2.63],[14,2.58],[15,2.54],[16,2.52],[17.4,2.51]],
    // [秒, 愛心在畫面上的光量]
    愛心光量: [[10.6,0],[10.8,7],[11,4.2],[11.2,.9],[11.7,.5],[11.8,1.6],[11.9,4.2],[12.1,5.8],[12.4,7.4],[12.6,12.9],[12.8,16.4],[13.1,18.4],[13.3,26],[13.5,24.6],[13.8,18],[14.2,17],[15,18.4],[17.4,18.5]] };
  // at＝聽得到起音的演出秒數；len 有值＝長音，可以從中間接進來
  const ST = G.AuraReveal.T.星, EV = [
    { id: '球遠去', at: 1.40, b: '球遠去' }, { id: '極光降臨', at: 2.60, b: '降臨', len: 5.7 }, { id: '球進手', at: 6.60, b: '掌接', pan: -.22 }, { id: '離帶', at: 7.20, b: '離帶' },
    { id: '右腳落地', at: 8.20, b: '落腳' }, { id: '左腳補點', at: 8.542, b: '補點' }, { id: '球離指', at: 9.74, b: '離指', pan: -.25 }, { id: '指尖接球', at: 10.20, b: '指尖', pan: -.25 },
    { id: '指尖轉球', at: 10.20, b: '轉球', len: 6.8 }, { id: '極光愛心', at: 10.60, b: '愛心', len: 6.7 }, ...ST.map((at, i) => ({ id: i < 4 ? '星' + (i + 1) : '末星', at, b: i < 4 ? '星' + (i + 1) : '末星' }))
  ];
  // ---------- 合成：丟到背景執行緒，沒有背景執行緒才在這裡算 ----------
  const BUF = {}; let ready = null;
  const bake = async sr => { const run = () => window.AURA_DSP(sr, DATA); let o; try { o = await new Promise((ok, no) => { const u = URL.createObjectURL(new Blob(['const window=self;window.AURA_DSP=' + window.AURA_DSP + ';onmessage=e=>{const o=AURA_DSP(...e.data);postMessage(o,Object.values(o).flat().map(x=>x.buffer))}'], { type: 'text/javascript' })), w = new Worker(u); w.onmessage = e => { ok(e.data); w.terminate(); URL.revokeObjectURL(u); }; w.onerror = e => { no(e); w.terminate(); }; w.postMessage([sr, DATA]); }); } catch (e) { o = run(); } for (const k in o) { const b = A().ctx.createBuffer(2, o[k][0].length, sr); b.copyToChannel(o[k][0], 0); b.copyToChannel(o[k][1], 1); BUF[k] = b; } };
  // ---------- 播放引擎 ----------
  const AH = .28, LATE = .03, FADE = .05; // 提前排程的秒數、遲到多少就放棄、收掉的淡出
  const S = { on: true, comp: true, EV, DATA, BUF, AH, log: [], gen: null, run: 0, id: '', stats: { 排程: 0, 取消: 0, 重排: 0, 略過: 0, 對位: 0 } };
  let t0 = null, lastW = 0, rates = [], rate = 1, off = [], offM = 0, seen = new Set(), pend = new Map(), cur0 = null, dog = 0, mute = false; // mute：跳過後這一場不再出聲，重播才恢復
  const A = () => G.audio, live = () => { const a = A(); return a && a.ctx && a.ctx.state === 'running' && S.on && BUF.末星 && !document.hidden; };
  // 音訊時鐘一次跳一小段，取最近的最大差值才是真正的現在
  const clock = w => { const o = A().ctx.currentTime - performance.now() / 1000; if (off.length && o < offM - .06) off = []; off.push(o); if (off.length > 240) off.shift(); offM = max(...off); return w + offM; };
  const MIX = .006, lead = () => { const c = A().ctx; return MIX + (S.comp ? clp((c.outputLatency || c.baseLatency || 0) - .012, 0, .25) : 0); }; // 混音器的壓縮器固定慢 6 毫秒；喇叭延遲再扣掉畫面自己晚一格上螢幕的時間
  // g 總線、L 長音專用（每格續命；畫面卡住超過 0.2 秒會自己收）
  const open = () => { const a = A(), c = a.ctx, g = c.createGain(), l = c.createGain(); g.connect(a.sg); l.gain.value = 1; l.connect(g); return S.gen = { g, L: l, src: new Set(), c, long: new Map() }; };
  // 全部收掉：沒開始的取消、正在響的 0.05 秒淡出
  const stop = (why = '') => { const G0 = S.gen; for (const [, p] of pend) { try { p.s.stop(); p.s.disconnect(); } catch (e) { } S.stats.取消++; } pend.clear(); if (!G0) return; S.gen = null; const c = G0.c, n = c.currentTime; G0.g.gain.cancelScheduledValues(n); G0.g.gain.setValueAtTime(G0.g.gain.value, n); G0.g.gain.linearRampToValueAtTime(0, n + FADE); for (const s of G0.src) { try { s.stop(n + FADE + .01); } catch (e) { } } setTimeout(() => G0.g.disconnect(), 200); S.log.push({ 收掉: why, 音訊秒: n, 演出秒: t0 }); if (S.log.length > 400) S.log.splice(0, 200); };
  // 長音：該在第幾秒就從第幾秒播；倍速改變或偏差超過 20 毫秒，用 30 毫秒淡接到正確位置
  const LONG = EV.filter(e => e.len), drop = (G0, p) => { const n = G0.c.currentTime; try { p.g.gain.cancelScheduledValues(n); p.g.gain.setValueAtTime(p.g.gain.value, n); p.g.gain.linearRampToValueAtTime(0, n + .03); p.s.stop(n + .04); } catch (e) { } };
  const longs = (G0, t, now, L) => { const c = G0.c, n = c.currentTime, d = G0.L.gain; d.cancelScheduledValues(n); d.setTargetAtTime(1, n, .004); d.setTargetAtTime(0, n + .2, .03);
    for (const e of LONG) { const x = t - e.at + L * rate, p = G0.long.get(e.id); if (x < -AH * rate || x > e.len) { if (p) { drop(G0, p); G0.long.delete(e.id); } continue; }
      if (p) { const err = p.x + (now - p.w) * p.r - x; if (abs(err) < .02 * max(1, rate) && abs(p.r - rate) < .03) continue; drop(G0, p); G0.long.delete(e.id); S.stats.對位++; }
      const s = c.createBufferSource(), g = c.createGain(), w = max(n + .005, now + max(0, -x) / rate), off = max(0, x + (w - now) * rate); s.buffer = BUF[e.b]; s.playbackRate.value = clp(rate, .1, 4); s.connect(g); g.connect(G0.L); if (off > .01) { g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(1, w + .03); } s.start(w, off); G0.src.add(s); s.onended = () => G0.src.delete(s); G0.long.set(e.id, { s, g, x: off, w, r: rate }); } };
  const fire = (e, when) => { const G0 = S.gen, c = G0.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = BUF[e.b];  s.connect(g); if (c.createStereoPanner && e.pan) { const p = c.createStereoPanner(); p.pan.value = e.pan; g.connect(p); p.connect(G0.g); } else g.connect(G0.g); s.start(max(when, c.currentTime)); G0.src.add(s); s.onended = () => G0.src.delete(s); return s; };
  // 每格一次：t＝這格的演出時間、w＝牆上時鐘（秒）、df＝演出走了幾秒
  const sync = (t, w, df) => {
    const dw = w - lastW; if (lastW && dw > .001 && dw < .2) { rates.push(df / dw); if (rates.length > 9) rates.shift(); rate = rates.slice().sort((a, b) => a - b)[rates.length >> 1]; if (abs(rate - 1) < .03) rate = 1; } lastW = w;
    if (t0 !== null) { const j = t - t0 - df; if (j < -.02) { stop('倒拖'); for (const e of EV) if (e.at > t) seen.delete(e.id); rates = []; } else if (j > .08) { stop('快轉'); for (const e of EV) if (!e.len && e.at <= t && !seen.has(e.id)) { seen.add(e.id); S.stats.略過++; } rates = []; } } t0 = t;
    if (mute) return;
    if (!live() || rate < .02) { if (S.gen) stop('沒有聲音環境'); for (const e of EV) if (e.at <= t) seen.add(e.id); return; }
    if (t > 18.5) { if (S.gen) stop('自然結束'); return; }
    const now = clock(w), G0 = S.gen || open(), L = lead(); longs(G0, t, now, L);
    for (const e of EV) { if (e.len || seen.has(e.id)) continue; const d = (e.at - t) / rate, when = now + d - L, p = pend.get(e.id);
      if (p) { if (p.when - G0.c.currentTime > .012 && abs(when - p.when) > .003) { try { p.s.stop(); p.s.disconnect(); } catch (x) { } G0.src.delete(p.s); p.s = fire(e, when); p.when = when; S.stats.重排++; } if (e.at <= t) { seen.add(e.id); pend.delete(e.id); S.log.push({ 場: S.id, 事件: e.id, 目標: e.at, 排定音訊秒: p.when, 這格演出秒: t, 換算偏差毫秒: +((p.when - when) * 1000).toFixed(2), 倍速: +rate.toFixed(3) }); } continue; }
      if (d < -LATE) { seen.add(e.id); S.stats.略過++; continue; } if (d - L < AH) { pend.set(e.id, { s: fire(e, when), when }); S.stats.排程++; } }
  };
  // 接到 S12 的單場物件：新的一場＝新的演出 ID；跳過、領取、暫停、切頁都會收掉
  const Show0 = G.AuraReveal.Show; G.AuraReveal.Show = (id, r, hook) => { const s = Show0(id, r, hook), tk = s.tick, sk = s.skip, cm = s.claim; stop('換場'); S.id = id + '#' + ++S.run; seen = new Set(); t0 = 0; rates = []; lastW = 0; cur0 = s;
    s.tick = dt => { const a = tk(dt); if (cur0 === s && s.state !== '返回') { dog = performance.now(); const f = document.timeline && document.timeline.currentTime; sync(s.t, (f && abs(f - dog) < 60 ? f : dog) / 1000, dt); } return a; };
    s.skip = by => { const a = sk(by); if (a && cur0 === s) { stop('跳過'); for (const e of EV) seen.add(e.id); t0 = s.t; mute = true; } return a; };
    s.claim = () => { const a = cm(); if (a) stop('離開結果'); return a; }; mute = false; return s; };
  setInterval(() => { if (S.gen && performance.now() - dog > 110) stop('暫停'); }, 40);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop('切到背景'); else { off = []; rates = []; lastW = 0; } }); addEventListener('pagehide', () => stop('離開頁面'));
  Object.assign(S, { stop, bake: sr => ready || (ready = bake(sr)), sync, get rate() { return rate; }, get seen() { return seen; }, get pend() { return pend; }, lead });
  G.AuraSound = S;
})();
