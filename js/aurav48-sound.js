'use strict';
// AURA S13 原創音效與動作同步。疊在 S12 上面，不改任何舊檔；全部由程式合成，沒有旋律、沒有外來素材。
// 時間只有一個來源：演出時間 s.t。短音提前排進音訊時鐘並持續校正；長音（氣流、轉球摩擦）的大小由演出時間的曲線決定。
// 聲音走 G.audio 的音效音量（A.sg），音量設 0 或靜音就沒聲音。每場演出一條獨立的總線，關掉它就全部安靜
(() => {
  const { min, max, sin, cos, PI, exp, pow, abs, round } = Math, TAU2 = PI * 2, clp = (x, a, b) => x < a ? a : x > b ? b : x;
  // ---------- 事件（演出秒數，取自畫面實測與各關事件表） ----------
  // at＝聽得到起音的時刻；前奏 pre 秒會提前開始。g 音量、pan 左右（跟畫面位置）
  const ST = G.AuraReveal.T.星, EV = [
    { id: '球遠去', at: 1.40, b: '球遠去', g: .50, pan: 0 },
    { id: '球進手', at: 6.60, b: '掌接', g: .34, pan: -.22 },
    { id: '離帶', at: 7.20, b: '離帶', g: .42, pan: .10 },
    { id: '右腳落地', at: 8.20, b: '落腳', g: .62, pan: -.04 },
    { id: '左腳補點', at: 8.542, b: '補點', g: .36, pan: .10 },
    { id: '球離指', at: 9.74, b: '離指', g: .20, pan: -.25 },
    { id: '指尖接球', at: 10.20, b: '指尖', g: .36, pan: -.25 },
    { id: '心形閉合', at: 13.12, b: '心形', g: .46, pan: 0 },
    ...[0, 1, 2, 3].map(i => ({ id: '星' + (i + 1), at: ST[i], b: '短星', g: .30, pan: -.30 + i * .15, r: [1, 1.012, .991, 1.006][i] })),
    { id: '末星', at: ST[4], b: '末星', g: .36, pan: .26 }
  ];
  // 長音：[秒, 大小, 低通 Hz, 高通 Hz, 寬度 0～1]
  const AIR = [[0, 0, 900, 200, .2], [2.68, 0, 700, 220, .2], [3.3, .15, 1700, 400, .55], [3.9, .24, 2800, 380, .95], [4.35, .15, 2200, 400, 1], [4.75, .045, 900, 240, .8], [5.5, .030, 800, 260, .7], [6.1, .065, 1200, 260, .8], [6.9, .050, 1000, 260, .7], [7.2, .085, 1700, 300, .6], [7.75, .060, 1400, 300, .4], [8.05, .008, 900, 300, .3], [8.2, .004, 900, 300, .3], [8.5, 0, 800, 300, .3],
    [10.6, 0, 1400, 320, 1], [10.85, .045, 1600, 320, .8], [11.2, .060, 1100, 420, .15], [11.33, 0, 900, 500, 0], [11.50, 0, 900, 420, 0], [11.72, .070, 1300, 300, .35], [12.4, .100, 1700, 240, .8], [13.0, .075, 1500, 220, 1], [13.3, .105, 2200, 220, 1], [13.9, .035, 1300, 240, 1], [14.45, .014, 1000, 260, 1], [15.6, .012, 900, 260, 1], [16.9, 0, 700, 260, 1]];
  const SPIN = [[10.20, 0], [10.36, .085], [10.9, .060], [11.25, .034], [11.34, 0], [11.52, 0], [11.9, .030], [13.0, .020], [13.5, .012], [14.4, .012], [15.6, .020], [16.9, 0]];
  const cur = (K, t) => { const n = K.length; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 1; while (K[i][0] < t) i++; const a = K[i - 1], b = K[i]; let u = (t - a[0]) / (b[0] - a[0]); u = u * u * (3 - 2 * u); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * u); };

  // ---------- 合成（固定種子，每次都一樣） ----------
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const noise = (c, sec, seed, ch = 1) => { const n = c.sampleRate * sec | 0, b = c.createBuffer(ch, n, c.sampleRate); for (let k = 0; k < ch; k++) { const r = rng(seed + k * 977), d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; } return b; };
  const BUF = {}, PRE = {}; let ready = null;
  const bake = async (sr) => {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const mk = async (name, dur, pre, wet, f) => { const c = new OC(2, dur * sr | 0, sr), dry = c.createGain(), send = c.createGain(), cv = c.createConvolver(), hp = c.createBiquadFilter(), ir = noise(c, 1.5, 501, 2); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] *= t < .012 ? 0 : exp(-t * 4.6) * .5; } } cv.normalize = true; cv.buffer = ir; hp.type = 'highpass'; hp.frequency.value = 420; dry.connect(c.destination); dry.connect(send); send.gain.value = wet; send.connect(hp); hp.connect(cv); cv.connect(c.destination);
      const o = { c, out: dry,
        // 雜訊：篩選器 type，頻率點 fr、音量點 env 都是 [[秒, 值]…]
        nz(seed, type, fr, q, env, ch = 1, t0 = 0) { const L = env[env.length - 1][0] + .02, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise(c, L, seed, ch); b.type = type; b.Q.value = q; ramp(b.frequency, fr, t0, 1); ramp(g.gain, env, t0); s.connect(b); b.connect(g); g.connect(dry); s.start(t0); },
        sn(f0, env, t0 = 0) { const s = c.createOscillator(), g = c.createGain(); ramp(s.frequency, typeof f0 === 'number' ? [[0, f0]] : f0, t0, 1); ramp(g.gain, env, t0); s.connect(g); g.connect(dry); s.start(t0); s.stop(t0 + env[env.length - 1][0] + .01); } };
      f(o); const b = await c.startRendering(); { const n = b.length, k = .03 * sr | 0; for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < k; i++) d[n - 1 - i] *= i / k; } } BUF[name] = b; PRE[name] = pre; };
    const ramp = (p, K, t0, ex) => { p.setValueAtTime(K[0][1], t0); for (let i = 1; i < K.length; i++) ex && K[i][1] > 0 ? p.exponentialRampToValueAtTime(K[i][1], t0 + K[i][0]) : p.linearRampToValueAtTime(K[i][1], t0 + K[i][0]); };
    // 衰減包絡：a 秒起音、之後每秒衰減 k
    const dec = (amp, a, k, L) => { const o = [[0, 0], [a, amp]]; for (let i = 1; i <= 10; i++) { const t = L * i / 10; o.push([a + t, i === 10 ? 0 : amp * exp(-k * t)]); } return o; };
    const star = (o, t0, amp, k) => { [[2130, 1, 1], [3140, .62, 1.3], [4430, .40, 1.7], [5890, .22, 2.3], [7610, .10, 3]].forEach(([f, a, q]) => o.sn(f, dec(amp * a, .0012, k * q, min(.9, 5 / (k * q))), t0)); o.nz(61, 'highpass', [[0, 5200]], .5, dec(amp * .9, .0006, 260, .02), 1, t0); };
    await Promise.all([
      mk('球遠去', 2.1, 0, .22, o => { o.nz(11, 'bandpass', [[0, 900], [.16, 2700], [.5, 1500], [1.15, 380]], .8, [[0, 0], [.02, .22], [.15, 1], [.34, .62], [.7, .20], [1.0, .06], [1.2, 0]], 2); o.nz(12, 'highpass', [[0, 4200]], .5, [[0, 0], [.10, .16], [.30, .05], [.5, 0]], 2); }),
      mk('掌接', .5, 0, .08, o => { o.nz(21, 'lowpass', [[0, 1500], [.06, 500]], .6, dec(1.1, .002, 45, .12)); o.sn([[0, 190], [.08, 120]], dec(.5, .002, 42, .12)); }),
      mk('離帶', 1.5, 0, .20, o => { const r = rng(31); for (let i = 0; i < 46; i++) { const t = pow(r(), 1.9) * .30, a = (.25 + .75 * r()) * (1 - t * 2.4); o.nz(310 + i, 'bandpass', [[0, 3000 + r() * 5200]], 2.2, dec(a * .8, .001, 160 + r() * 220, .03), 1, t + (i ? .004 : 0)); } o.nz(32, 'bandpass', [[0, 2600], [.25, 1700], [.8, 800]], .7, [[0, 0], [.01, .16], [.14, .34], [.40, .13], [.85, 0]], 2); }),
      mk('落腳', 1.6, 0, 2.0, o => { o.sn([[0, 190], [.05, 118], [.12, 96]], dec(.44, .0025, 34, .15)); o.sn([[0, 430], [.04, 310]], dec(.30, .0015, 46, .1)); o.nz(41, 'bandpass', [[0, 1500], [.05, 800]], .7, dec(1.25, .0012, 62, .08)); o.nz(42, 'lowpass', [[0, 2600], [.12, 500]], .5, dec(.30, .004, 20, .22)); }),
      mk('補點', 1.3, 0, 1.3, o => { o.sn([[0, 180], [.05, 105]], dec(.55, .002, 34, .14)); o.nz(43, 'bandpass', [[0, 1900], [.05, 1000]], .8, dec(1.1, .0012, 74, .07)); }),
      mk('離指', .3, 0, .06, o => { o.nz(51, 'bandpass', [[0, 1400], [.1, 2600]], .9, dec(1, .012, 34, .14)); }),
      mk('指尖', .7, 0, .14, o => { o.sn([[0, 640], [.03, 500]], dec(.5, .0012, 62, .08)); o.nz(52, 'bandpass', [[0, 2400]], .7, dec(1.2, .0008, 120, .04)); o.nz(53, 'bandpass', [[0, 3600], [.3, 2400]], 1, [[0, 0], [.02, .12], [.3, 0]]); }),
      // 心形：氣流往外舒展，很淡的不成調微光墊在裡面
      mk('心形', 3.3, 0, .34, o => { o.nz(71, 'bandpass', [[0, 620], [.27, 2200], [.9, 1250], [2.6, 520]], .6, [[0, 0], [.10, .14], [.27, .85], [.5, .50], [1.0, .20], [1.8, .07], [2.7, 0]], 2); [[1371, .060], [1927, .050], [2593, .036], [3461, .022]].forEach(([f, a], i) => o.sn([[0, f * .985], [.3, f], [2.6, f * .996]], [[0, 0], [.20, a * .3], [.32, a], [.9, a * .5], [1.7 + i * .1, a * .14], [2.6, 0]])); }),
      mk('短星', .7, 0, .16, o => star(o, 0, .42, 24)),
      // 末星：同一種星，多一層清楚的瞬態和身體，0.22 秒後帶一口氣配合五星齊亮
      mk('末星', 2.6, 0, .30, o => { star(o, 0, .46, 6.5); o.nz(81, 'bandpass', [[0, 4200]], .6, dec(1.0, .0006, 150, .035)); o.sn([[0, 330], [.06, 235]], dec(.50, .0015, 24, .2)); o.nz(82, 'bandpass', [[0, 1500], [.22, 4200], [.9, 1600]], .7, [[0, 0], [.12, .05], [.24, .24], [.5, .09], [1.1, 0]], 2); })
    ]);
    // 可無縫接起來的長雜訊：頭尾各 0.5 秒交疊
    const loop = (name, sec, f) => { const c = new OC(2, 1, sr), n = sec * sr | 0, k = .5 * sr | 0, b = c.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const r = rng(900 + ch * 31 + name.length), x = new Float32Array(n + k); f(x, r, ch); const d = b.getChannelData(ch); for (let i = 0; i < n; i++) { const w = i < k ? i / k : 1; d[i] = x[i] * Math.sqrt(w) + (i < k ? x[i + n] * Math.sqrt(1 - w) : 0); } } BUF[name] = b; };
    loop('氣', 5, (x, r) => { let a = 0, p = 0; for (let i = 0; i < x.length; i++) { const w = r() * 2 - 1; a += (w - a) * .22; p += (a - p) * .004; x[i] = (a - p) * 2.0 * (1 + .18 * sin(i / sr * TAU2 * .4)); } });
    // 轉球：皮革細紋擦過指尖。球每秒約 2.7 圈，一圈四道紋
    loop('轉', 4, (x, r) => { let a = 0, p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr, w = r() * 2 - 1; a += (w - a) * .42; p += (a - p) * .16; x[i] = (a - p) * 2.4 * (.62 + .38 * pow(.5 + .5 * sin(t * TAU2 * 10.75), 3)) * (.85 + .15 * sin(t * TAU2 * 2.75)); } });
  };
  // ---------- 播放引擎 ----------
  const AH = .28, LATE = .03, FADE = .05; // 提前排程的秒數、遲到多少就放棄、收掉的淡出
  const S = { on: true, comp: true, EV, AIR, SPIN, BUF, PRE, AH, log: [], gen: null, run: 0, id: '', stats: { 排程: 0, 取消: 0, 重排: 0, 略過: 0 } };
  let t0 = null, lastW = 0, rates = [], rate = 1, off = [], offM = 0, seen = new Set(), pend = new Map(), cur0 = null, dog = 0, mute = false; // mute：跳過後這一場不再出聲，重播才恢復
  const A = () => G.audio, live = () => { const a = A(); return a && a.ctx && a.ctx.state === 'running' && S.on && BUF.末星 && !document.hidden; };
  // 音訊時鐘一次跳一小段，取最近的最大差值才是真正的現在
  const clock = w => { const o = A().ctx.currentTime - performance.now() / 1000; if (off.length && o < offM - .06) off = []; off.push(o); if (off.length > 240) off.shift(); offM = max(...off); return w + offM; };
  const MIX = .006, lead = () => { const c = A().ctx; return MIX + (S.comp ? clp((c.outputLatency || c.baseLatency || 0) - .012, 0, .25) : 0); }; // 混音器的壓縮器固定慢 6 毫秒；喇叭延遲再扣掉畫面自己晚一格上螢幕的時間
  const open = () => { const a = A(), c = a.ctx, g = c.createGain(); g.gain.value = 1; g.connect(a.sg); const G0 = { g, src: new Set(), c };
    const bed = (b, mono) => { const s = c.createBufferSource(); s.buffer = BUF[b]; s.loop = true; const v = c.createGain(); v.gain.value = 0; v.connect(g); G0.src.add(s); return { s, v }; };
    { const { s, v } = bed('氣'), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), m = c.createGain(), w = c.createGain(); hp.type = 'highpass'; lp.type = 'lowpass'; m.channelCount = 1; m.channelCountMode = 'explicit'; s.connect(hp); hp.connect(lp); lp.connect(m); lp.connect(w); m.connect(v); w.connect(v); s.start(); G0.air = { v: v.gain, hp: hp.frequency, lp: lp.frequency, m: m.gain, w: w.gain }; }
    { const { s, v } = bed('轉'), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = -.25; v.disconnect(); v.connect(p); p.connect(g); s.connect(v); s.start(0, 1); G0.spin = { v: v.gain }; }
    return S.gen = G0; };
  // 全部收掉：沒開始的取消、正在響的 0.05 秒淡出
  const stop = (why = '') => { const G0 = S.gen; for (const [, p] of pend) { try { p.s.stop(); p.s.disconnect(); } catch (e) { } S.stats.取消++; } pend.clear(); if (!G0) return; S.gen = null; const c = G0.c, n = c.currentTime; G0.g.gain.cancelScheduledValues(n); G0.g.gain.setValueAtTime(G0.g.gain.value, n); G0.g.gain.linearRampToValueAtTime(0, n + FADE); for (const s of G0.src) { try { s.stop(n + FADE + .01); } catch (e) { } } setTimeout(() => G0.g.disconnect(), 200); S.log.push({ 收掉: why, 音訊秒: n, 演出秒: t0 }); if (S.log.length > 400) S.log.splice(0, 200); };
  const beds = (G0, t, now) => { const [g, lp, hp, w] = cur(AIR, t), sp = cur(SPIN, t)[0], set = (p, v, tc = .018) => { p.cancelScheduledValues(now); p.setTargetAtTime(v, now, tc); }, a = G0.air; set(a.v, g); set(a.lp, lp); set(a.hp, hp); set(a.m, 1 - w); set(a.w, w); set(G0.spin.v, sp); for (const p of [a.v, G0.spin.v]) p.setTargetAtTime(0, now + .2, .03); }; // 最後一句：畫面卡住超過 0.2 秒，長音自己收
  const fire = (e, when) => { const G0 = S.gen, c = G0.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = BUF[e.b]; s.playbackRate.value = e.r || 1; g.gain.value = e.g; s.connect(g); if (c.createStereoPanner && e.pan) { const p = c.createStereoPanner(); p.pan.value = e.pan; g.connect(p); p.connect(G0.g); } else g.connect(G0.g); s.start(max(when, c.currentTime)); G0.src.add(s); s.onended = () => G0.src.delete(s); return s; };
  // 每格一次：t＝這格的演出時間、w＝牆上時鐘（秒）、df＝演出走了幾秒
  const sync = (t, w, df) => {
    const dw = w - lastW; if (lastW && dw > .001 && dw < .2) { rates.push(df / dw); if (rates.length > 9) rates.shift(); rate = rates.slice().sort((a, b) => a - b)[rates.length >> 1]; if (abs(rate - 1) < .03) rate = 1; } lastW = w;
    if (t0 !== null) { const j = t - t0 - df; if (j < -.02) { stop('倒拖'); for (const e of EV) if (e.at > t) seen.delete(e.id); rates = []; } else if (j > .08) { stop('快轉'); for (const e of EV) if (e.at <= t && !seen.has(e.id)) { seen.add(e.id); S.stats.略過++; } rates = []; } } t0 = t;
    if (mute) return;
    if (!live() || rate < .02) { if (S.gen) stop('沒有聲音環境'); for (const e of EV) if (e.at <= t) seen.add(e.id); return; }
    if (t > 18.5) { if (S.gen) stop('自然結束'); return; }
    const now = clock(w), G0 = S.gen || open(), L = lead(); beds(G0, t + L * rate, G0.c.currentTime);
    for (const e of EV) { if (seen.has(e.id)) continue; const d = (e.at - t) / rate, when = now + d - L, p = pend.get(e.id);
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
  Object.assign(S, { stop, cur, bake: sr => ready || (ready = bake(sr)), sync, get rate() { return rate; }, get seen() { return seen; }, get pend() { return pend; }, lead });
  G.AuraSound = S;
})();
