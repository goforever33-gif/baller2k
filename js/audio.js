'use strict';
// 音效與配樂都由程式合成。配樂分四層（鼓、低音、和弦、旋律），比賽越緊張層次越多。
{
  const A = G.audio = { ctx: null, buf: {}, mus: null };
  const SR = 32000, mtof = n => 440 * Math.pow(2, (n - 69) / 12);

  A.init = () => {
    if (A.ctx) { if (A.ctx.state !== 'running') A.ctx.resume().catch(() => { }); return; }
    const X = window.AudioContext || window.webkitAudioContext; if (!X) return; try { A.ctx = new X(); } catch (e) { return; } const c = A.ctx;
    A.master = c.createDynamicsCompressor(); A.master.threshold.value = -12; A.master.ratio.value = 5; A.master.connect(c.destination); A.mg = c.createGain(); A.mf = c.createBiquadFilter(); A.mf.type = 'lowpass'; A.mf.frequency.value = 18000; A.mg.connect(A.mf); A.mf.connect(A.master); A.sg = c.createGain(); A.sg.connect(A.master); A.setVol(); makeSfx();
  };
  const wish = {}, startLoops = () => { const c = A.ctx; A.loops = {}; for (const k of ['crowd', 'sea']) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = A.buf[k]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(A.sg); s.start(); A.loops[k] = { s, g }; } A.loop('sea', .16); for (const k in wish) A.loop(k, wish[k]); };
  A.setVol = () => { if (!A.ctx) return; const s = G.store.mem.set, m = A.muted ? 0 : 1; A.mg.gain.setTargetAtTime(Math.pow(s.music / 100, 1.6) * .8 * m, A.ctx.currentTime, .05); A.sg.gain.setTargetAtTime(Math.pow(s.sfx / 100, 1.6) * 1.1 * m, A.ctx.currentTime, .05); };
  A.hush = (v, tc = .1) => { if (!A.ctx) return; const s = G.store.mem.set; A.mg.gain.setTargetAtTime(Math.pow(s.music / 100, 1.6) * .8 * (A.muted ? 0 : 1) * v, A.ctx.currentTime, tc); }; // 登場動畫：配樂先安靜，亮相時再回來
  A.duck = on => { if (A.ctx) A.mf.frequency.setTargetAtTime(on ? 480 : 18000, A.ctx.currentTime, .12); };
  A.play = (k, v = 1, rate = 1, pan = 0) => { const c = A.ctx, b = A.buf[k]; if (!c || !b || c.state !== 'running') return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(A.sg); } else g.connect(A.sg); s.start(); };
  A.loop = (k, v, rate) => { const l = A.loops && A.loops[k]; if (!l) { wish[k] = v; return; } l.g.gain.setTargetAtTime(v, A.ctx.currentTime, .07); if (rate) l.s.playbackRate.setTargetAtTime(rate, A.ctx.currentTime, .1); };
  const last = {}; A.once = (k, gap, v, r, p) => { const t = performance.now(); if (t - (last[k] || 0) < gap) return; last[k] = t; A.play(k, v, r, p); };
  // 目前在拍子的哪裡：剛敲下去是 1，之後很快變小（場邊燈跟著閃）
  A.beat = () => { const m = A.mus, c = A.ctx; if (!m || !c || c.state !== 'running') return 0; const b = (c.currentTime - m.t0) * m.bpm / 60; return b < 0 ? 0 : Math.exp(-(b % 1) * 5); };

  function makeSfx() {
    const c = A.ctx, jobs = [], mk = (k, dur, f) => jobs.push([k, () => { const n = dur * SR | 0, b = c.createBuffer(1, n, SR), d = b.getChannelData(0); f(d, n); A.buf[k] = b; }]), rnd = () => Math.random() * 2 - 1, S = Math.sin;
    // 一階濾波雜訊
    const nz = (d, n, env, lo, hi, amp = 1) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / SR, x = rnd(), kl = 1 - Math.exp(-TAU * (typeof lo === 'function' ? lo(t) : lo) / SR), kh = 1 - Math.exp(-TAU * hi / SR); a += (x - a) * kl; b += (a - b) * kh; d[i] += (a - b) * env(t) * amp; } };
    const tone = (d, n, f, env, amp = 1, h = [1]) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += TAU * (typeof f === 'function' ? f(t) : f) / SR; let v = 0; for (let j = 0; j < h.length; j++) v += h[j] * S(p * (j + 1)); d[i] += v * env(t) * amp; } };
    const ex = k => t => Math.exp(-t * k), ad = (a, k) => t => Math.min(1, t / a) * Math.exp(-t * k);
    mk('bounce', .22, (d, n) => { tone(d, n, t => 78 + 90 * Math.exp(-t * 60), ex(24), 1.1); nz(d, n, ad(.0008, 90), 2600, 220, 1.1); tone(d, n, 410, ex(60), .16); });
    mk('swish', .5, (d, n) => { nz(d, n, t => S(Math.min(1, t / .16) * Math.PI) * 1.1 + (t > .1 ? Math.exp(-(t - .1) * 13) * .6 : 0), t => 6200 - t * 6000, 1300, 1.5); });
    mk('rim', .7, (d, n) => { for (const [f, a, k] of [[392, .3, 9], [618, .22, 12], [1012, .16, 16], [1690, .1, 24], [2510, .05, 30]]) tone(d, n, f, ex(k), a); nz(d, n, ad(.0006, 90), 4200, 400, 1); });
    mk('board', .35, (d, n) => { tone(d, n, t => 168 - t * 60, ex(20), .8, [1, .5, .2]); nz(d, n, ad(.0008, 60), 1900, 160, 1.4); });
    mk('dunk', 1.3, (d, n) => { tone(d, n, t => 130 * Math.exp(-t * 9) + 34, ex(6), 1.2); nz(d, n, ad(.001, 13), 2200, 60, 2.2); for (let k = 0; k < 6; k++) for (const [f, a] of [[372, .22], [588, .15], [960, .1]]) tone(d, n, f * (1 + k * .004), t => { const q = t - .04 - k * .085; return q > 0 ? Math.exp(-q * 17) * Math.pow(.7, k) : 0; }, a); });
    mk('block', .5, (d, n) => { nz(d, n, ad(.0006, 34), 3600, 240, 2.2); tone(d, n, t => 190 * Math.exp(-t * 14) + 55, ex(15), .9); });
    mk('slap', .16, (d, n) => { nz(d, n, ad(.0006, 60), 3400, 500, 1.7); tone(d, n, 220, ex(50), .3); });
    mk('catch', .14, (d, n) => { nz(d, n, ad(.001, 60), 1500, 200, 1.2); tone(d, n, 140, ex(48), .5); });
    mk('whoosh', .26, (d, n) => { nz(d, n, t => S(Math.min(1, t / .25) * Math.PI), t => 900 + t * 5200, 300, .9); });
    for (let v = 0; v < 3; v++) mk('sq' + v, .13, (d, n) => { const f0 = 1900 + v * 340; tone(d, n, t => f0 + S(t * 260) * 90 + t * (v === 1 ? -3500 : 4200), t => S(Math.min(1, t / .125) * Math.PI) * (.7 + .3 * S(t * 900)), .16, [1, .4, .3]); nz(d, n, t => S(Math.min(1, t / .12) * Math.PI) * .25, 6000, 1800, .6); });
    mk('step', .1, (d, n) => { nz(d, n, ad(.002, 60), 900, 120, 1); }); mk('land', .3, (d, n) => { tone(d, n, t => 100 * Math.exp(-t * 7) + 38, ex(17), .9); nz(d, n, ad(.002, 28), 1300, 90, 1.2); });
    mk('fallen', .5, (d, n) => { tone(d, n, t => 84 * Math.exp(-t * 5) + 30, ex(9), 1); nz(d, n, ad(.002, 15), 1500, 80, 1.6); });
    mk('whistle', .55, (d, n) => { const e = t => Math.min(1, t / .012) * Math.min(1, Math.max(0, (.52 - t) / .06)); tone(d, n, t => 2780 + S(t * TAU * 38) * 130, e, .22); tone(d, n, t => 2960 + S(t * TAU * 38) * 130, e, .14); nz(d, n, t => e(t) * .3, 6000, 2200, .6); });
    mk('buzzer', 1.1, (d, n) => { const e = t => Math.min(1, t / .01) * Math.min(1, Math.max(0, (1.08 - t) / .08)); tone(d, n, 178, e, .16, [1, .8, .7, .6, .5, .4, .3, .25]); tone(d, n, 224, e, .12, [1, .8, .7, .6, .5, .4]); });
    // 人聲：很多顆粒疊起來的歡呼，加上母音共鳴
    const voices = (k, dur, m, f, env, amp) => mk(k, dur, (d, n) => { for (let v = 0; v < m; v++) { const f0 = f(v), o = Math.random() * .25, vib = 4 + Math.random() * 3, det = Math.random() * 6; tone(d, n, t => f0(t) * (1 + S(t * vib * TAU + det) * .025), t => t < o ? 0 : env(t - o) * (.8 + .2 * S(t * 23 + v)), amp / m, [1, .75, .5, .55, .32, .12, .08]); } });
    voices('cheer', 2.8, 16, v => { const b = 230 + Math.random() * 260; return t => b * (1 + .22 * Math.exp(-t * 2)); }, t => Math.min(1, t / .12) * Math.exp(-t * 1.15), .95);
    voices('roar', 3.4, 20, v => { const b = 260 + Math.random() * 330; return t => b * (.82 + .3 * Math.min(1, t / .35)); }, t => Math.min(1, t / .2) * Math.exp(-Math.max(0, t - .5) * 1.1), 1.15);
    voices('ooh', 1.7, 12, v => { const b = 190 + Math.random() * 150; return t => b * (1.35 - Math.min(1, t / .9) * .42); }, t => Math.min(1, t / .1) * Math.exp(-t * 2), .8); voices('aww', 1.5, 10, v => { const b = 170 + Math.random() * 120; return t => b * (1.2 - Math.min(1, t) * .4); }, t => Math.min(1, t / .16) * Math.exp(-t * 2.2), .55);
    { const add = (k, amp, k2) => { const d = A.buf[k].getChannelData(0); nz(d, d.length, t => Math.min(1, t / .12) * Math.exp(-t * k2), 2400, 500, amp); };  jobs.push(['', () => add('cheer', 1.1, 1.1)], ['', () => add('ooh', .4, 2.4)], ['', () => add('roar', 1.5, .95)]); }
    mk('boom', 1.6, (d, n) => { tone(d, n, t => 90 * Math.exp(-t * 4) + 28, ex(4), .8); nz(d, n, ad(.003, 4), 700, 40, 1.4); nz(d, n, t => t > .2 ? Math.exp(-(t - .2) * 3.4) * (Math.random() < .06 ? 1.4 : .05) : 0, 6000, 1500, 1); });
    const chord = (k, notes, gap, dur, k2 = 3.4, a = .22) => mk(k, dur, (d, n) => { notes.forEach((m, i) => { const off = i * gap * SR | 0, f = mtof(m); let p = 0; for (let j = off; j < n; j++) { const t = (j - off) / SR; p += TAU * f / SR; d[j] += (S(p) + .4 * S(p * 2) + .16 * S(p * 3.01)) * Math.min(1, t / .004) * Math.exp(-t * k2) * a; } }); });
    // 得分：兩分是輕輕兩聲，三分是低音重擊加往上衝的亮音，灌籃是銅管重音
    chord('two', [74, 79], .075, .55, 8, .26);
    mk('three', 1.7, (d, n) => { tone(d, n, t => 120 * Math.exp(-t * 7) + 41, ex(4.2), .85); nz(d, n, t => t < .16 ? t / .16 : Math.exp(-(t - .16) * 7), t => 1500 + Math.min(t, .16) * 42000, 900, .55); [74, 78, 81, 86, 90, 93].forEach((m, i) => { const o = .05 + i * .055, f = mtof(m); tone(d, n, f, t => t < o ? 0 : Math.min(1, (t - o) / .004) * Math.exp(-(t - o) * (i === 5 ? 2.6 : 5)), .17, [1, .45, .2, .08]); }); tone(d, n, 1760, t => t > .38 ? Math.exp(-(t - .38) * 3) * (.5 + .5 * S(t * 70)) : 0, .05); });
    mk('jam', 1.1, (d, n) => { for (const m of [50, 57, 62, 66]) tone(d, n, mtof(m), t => { const q = t < .14 ? t : t - .17; return q < 0 ? 0 : Math.min(1, q / .012) * Math.exp(-q * (t < .14 ? 9 : 3.4)); }, .085, [1, .8, .65, .5, .36, .24, .14]); });
    // 抽卡開場：風聲、俯衝、變紫色、變金色
    mk('wind', 1.9, (d, n) => { nz(d, n, t => Math.min(1, t / .5) * Math.min(1, Math.max(0, (1.9 - t) / .5)), t => 500 + t * 1400, 160, 1.1); }); mk('dive', 1, (d, n) => { nz(d, n, t => t < .62 ? Math.pow(t / .62, 2) : Math.exp(-(t - .62) * 9), t => 500 + Math.min(t, .62) * 9000, 260, 1.5); });
    mk('riser', 1.1, (d, n) => { tone(d, n, t => 180 * Math.pow(6, t / 1), t => Math.pow(Math.min(1, t / .95), 2) * (t > .95 ? Math.exp(-(t - .95) * 40) : 1), .16, [1, .6, .4, .3]); nz(d, n, t => Math.pow(Math.min(1, t / .95), 2.4) * (t > .95 ? Math.exp(-(t - .95) * 40) : 1), t => 600 + t * 7000, 400, .7); });
    chord('vio', [66, 73, 78, 81, 85], .055, 1.6, 2.8, .17); chord('gold', [62, 69, 74, 78, 81, 86, 90, 93, 98], .06, 2.6, 1.9, .16);
    // 球皮進球聲：電流、火焰、一把金幣
    mk('zap', .5, (d, n) => { tone(d, n, t => 1500 * Math.exp(-t * 9) + 90 + 60 * S(t * 330), ex(8), .3, [1, .6, .45, .35, .25]); nz(d, n, t => Math.exp(-t * 9) * (S(t * 210) > .2 ? 1 : .15), 7000, 1800, .9); });
    mk('blaze', 1, (d, n) => { nz(d, n, t => Math.min(1, t / .07) * Math.exp(-t * 3.6) * (.8 + .2 * S(t * 47)), t => 900 + 1500 * Math.exp(-t * 5), 90, 2.4); tone(d, n, t => 95 * Math.exp(-t * 3) + 34, ad(.02, 5), .5); });
    mk('coins', 1.1, (d, n) => { for (let i = 0; i < 13; i++) { const o = .02 + i * .05 + Math.random() * .03, f = [2349, 2637, 3136, 3520, 3951][i * 3 % 5] * (1 + Math.random() * .01), a = .11 * (1 - i * .045); tone(d, n, f, t => t < o ? 0 : Math.exp(-(t - o) * 17), a, [1, .1, .38]); } });
    // RUIKA 登場和寒冰籃球：結冰的劈啪聲、彈手指、很低的一聲巨響、女聲合唱、皇冠的鈴聲
    mk('frz', 1.1, (d, n) => { for (let k = 0; k < 90; k++) { const o = (Math.pow(Math.random(), 1.7) * .95) * SR | 0, f = 1800 + Math.random() * 5200, a = (.12 + Math.random() * .42) * (1 - o / n), q = 160 + Math.random() * 380; for (let i = o; i < n && i < o + 900; i++) { const t = (i - o) / SR; d[i] += (S(t * TAU * f) * .6 + rnd() * .6) * Math.exp(-t * q) * a; } } nz(d, n, ad(.02, 5), 7000, 2600, .3); });
    mk('snap', .16, (d, n) => { nz(d, n, ad(.0005, 95), 5200, 900, 1.6); tone(d, n, 1250, ex(80), .4); });
    mk('deep', 2.4, (d, n) => { tone(d, n, t => 46 + 70 * Math.exp(-t * 11), t => Math.min(1, t / .004) * Math.exp(-t * 2.2), .8, [1, .45, .2]); nz(d, n, ad(.004, 3), 420, 30, 1.2); });
    mk('choir', 3.6, (d, n) => { const e = t => Math.min(1, t / .22) * Math.min(1, Math.max(0, (3.6 - t) / 2)); for (const m of [50, 57, 62, 69, 74, 77]) for (const w of [-.004, .005]) { const f = mtof(m) * (1 + w), r = 4.6 + m * .02; tone(d, n, t => f * (1 + S(t * TAU * r + m) * .005), e, .042, [1, .55, .5, .18, .08]); } });
    chord('chime', [86, 93, 98, 102], .06, 1.8, 3.2, .16);
    mk('drop', .6, (d, n) => { tone(d, n, t => 260 * Math.exp(-t * 3.4) + 90, ad(.005, 7), .4, [1, .3]); });
    chord('ui', [81], 0, .16, 26, .3); chord('ok', [74, 81], .05, .4, 9, .24); chord('tick', [76], 0, .12, 30, .5); chord('perfect', [86, 93, 98], .035, .5, 10, .2); chord('hot', [62, 69, 74, 81], .05, .9, 5, .2); chord('win', [62, 66, 69, 74, 78, 81, 86, 90], .09, 2.8, 2, .17); chord('lose', [65, 62, 58, 53], .16, 1.8, 3, .2); chord('ach', [69, 74, 76, 81, 88], .07, 1.8, 3, .2); chord('read', [58, 57], .09, .5, 9, .3);
    const loopN = (k, dur, lo, hi, amp, mod) => mk(k, dur, (d, n) => { const t = new Float32Array(n + 8000); nz(t, n + 8000, mod || (() => 1), lo, hi, amp); for (let i = 0; i < n; i++) { const w = Math.min(1, i / 8000); d[i] = t[i] * w + (i < 8000 ? t[i + n] * (1 - w) : 0); } });
    loopN('crowd', 4, 900, 220, 1.5, t => .75 + .25 * S(t * TAU / 4 * 3) * S(t * TAU / 4)); loopN('sea', 6, 520, 60, 1.6, t => .45 + .55 * Math.pow(.5 + .5 * S(t * TAU / 6), 2));
    // 第一次點擊只先做按鈕聲和哨音，其餘分批做，畫面才不會頓一下
    const now = ['ui', 'ok', 'whistle']; for (const j of jobs) if (now.includes(j[0])) { j[1](); j[1] = null; } const rest = jobs.filter(j => j[1]), pump = () => { const t0 = performance.now(); while (rest.length && performance.now() - t0 < 6) rest.shift()[1](); if (rest.length) setTimeout(pump, 12); else startLoops(); }; setTimeout(pump, 30);
  }

  // 每首曲子：和弦（根音、性質）、旋律與鼓型，同一套合成器
  const SONGS = {
    dusk: { bpm: 96, ch: [[45, 'm9'], [38, 'M9'], [43, 'M9'], [40, 'm7']], lead: ['7...4...2..4....', '6...4...2.......', '4...6...7..6....', '4...2...1.......'], sc: [0, 2, 3, 5, 7, 8, 10], root: 69, k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.xxx.x.x.x.', b: 'x..x....x.x...x.', lv: 'bell' },
    palm: { bpm: 104, ch: [[48, 'M9'], [45, 'm7'], [41, 'M9'], [43, 'add']], lead: ['4..4..2.4...7...', '5..5..4.2.......', '4..4..5.7..9..7.', '6...4...2...4...'], sc: [0, 2, 4, 5, 7, 9, 11], root: 72, k: 'x..x....x.xx....', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', b: 'x..x..x.x..x..x.', lv: 'pluck' },
    court: { bpm: 110, ch: [[42, 'm9'], [42, 'm7'], [38, 'M9'], [40, 'add']], lead: ['0..0..2.3...2...', '0..0..2.4...3...', '5..4..2.0...2...', '3.2.0...........'], sc: [0, 2, 3, 5, 7, 8, 10], root: 66, k: 'x..x...xx.x.....', s: '....x..x....x...', h: 'xxx.xxx.xxx.xxxx', b: 'x..x...xx.x...x.', lv: 'guitar' },
    neon: { bpm: 122, ch: [[40, 'm9'], [36, 'M9'], [43, 'add'], [38, 'sus']], lead: ['0.4.7.4.2.4.7.4.', '0.4.7.4.9.7.4.2.', '4.7.9.7.4.7.6.4.', '3.4.2.1.0.......'], sc: [0, 2, 3, 5, 7, 8, 10], root: 64, k: 'x...x...x..xx...', s: '....x.......x..x', h: '..x...x...x...xx', b: 'x.xxx.xxx.xxx.xx', lv: 'saw' },
    jazz: { bpm: 84, sw: .3, ch: [[43, 'm9'], [36, 'sus'], [41, 'M9'], [38, 'm7']], lead: ['..4.6.4.2..1....', '..3.5...4.......', '7..6..4.2...4...', '3..2..1.0.......'], sc: [0, 2, 3, 5, 7, 9, 10], root: 67, k: 'x......x..x.....', s: '....x.......x...', h: 'x..xx..xx..xx..x', b: 'x...x...x..xx...', lv: 'ep', soft: 1 },
    chip: { bpm: 132, ch: [[45, 'm7'], [41, 'add'], [48, 'add'], [43, 'add']], lead: ['0.2.4.7.4.2.0.4.', '5.4.2.0.2.4.5...', '4.4.7.4.9.7.4.2.', '6.6.4.2.1.2.4...'], sc: [0, 2, 3, 5, 7, 8, 10], root: 69, k: 'x...x...x...x...', s: '....x.......x.x.', h: '..x...x...x...x.', b: 'x.x.x.x.x.x.x.x.', lv: 'chip' },
    drum: { bpm: 100, ch: [[38, 'sus'], [38, 'm7'], [34, 'M9'], [36, 'add']], lead: ['0...........0.2.', '3.....2.........', '0...........0.2.', '4..3..2...0.....'], sc: [0, 2, 3, 5, 7, 8, 10], root: 62, k: 'x.xx..x.x.x...x.', s: '....x..x....x..x', h: 'xxxxxxxxxxxxxxxx', b: 'x.xx....x.x.....', lv: 'horn' }
  };
  A.SONGS = [['auto', '跟著對手換'], ['dusk', '日落'], ['palm', '海風'], ['court', '街頭'], ['neon', '霓虹'], ['jazz', '爵士夜'], ['chip', '電玩'], ['drum', '重鼓']];
  const QUAL = { M9: [0, 4, 7, 11, 14], m7: [0, 3, 7, 10, 12], m9: [0, 3, 7, 10, 14], sus: [0, 5, 7, 12, 14], add: [0, 4, 7, 12, 14] };

  A.renderSong = async (id) => {
    const s = SONGS[id], st = 60 / s.bpm / 4, bars = 8, dur = st * 16 * bars, tail = 2.2, O = window.OfflineAudioContext || window.webkitOfflineAudioContext, out = [];
    const layer = async (f, ch) => {
      const c = new O(ch, Math.ceil((dur + tail) * SR), SR), mix = c.createGain(); mix.connect(c.destination); f(c, mix); const r = await c.startRendering(), n = Math.round(dur * SR), b = A.ctx.createBuffer(ch, n, SR); // 尾音繞回開頭，讓循環無縫
      for (let k = 0; k < ch; k++) { const a = r.getChannelData(k), d = b.getChannelData(k); d.set(a.subarray(0, n)); for (let i = n; i < a.length; i++) d[i - n] += a[i]; } return b;
    };
    const noise = c => { const b = c.createBuffer(1, SR, SR), d = b.getChannelData(0), r = G.rng(5); for (let i = 0; i < SR; i++) d[i] = r() * 2 - 1; return b; };
    const rev = (c, dst, len = 1.8, wet = .3) => { const b = c.createBuffer(2, len * SR, SR), r = G.rng(9); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let z = 0; for (let i = 0; i < d.length; i++) { z += ((r() * 2 - 1) - z) * .5; d[i] = z * Math.pow(1 - i / d.length, 2.6); } } const v = c.createConvolver(), g = c.createGain(); v.buffer = b; g.gain.value = wet; v.connect(g); g.connect(dst); return v; };
    const osc = (c, type, f, t, d, a, dst, atk = .005, rel = .06, det = 0) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + atk); g.gain.setValueAtTime(a, Math.max(t + atk, t + d)); g.gain.exponentialRampToValueAtTime(.0001, t + d + rel); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + rel + .02); return [o, g]; };
    out[0] = layer((c, m) => { // 鼓
      const N = noise(c), hit = (t, a, k, type, f, q) => { const s2 = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter(); s2.buffer = N; s2.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q || .7; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.0001, t + k); s2.connect(l); l.connect(g); g.connect(m); s2.start(t, (t * 7.3) % .8); s2.stop(t + k + .01); };
      for (let b = 0; b < bars; b++) for (let i = 0; i < 16; i++) { const t = (b * 16 + i) * st + (i % 2 ? st * (s.sw || .08) : 0), fill = b % 4 === 3 && i > 11; if (s.k[i] === 'x') { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + .09); g.gain.setValueAtTime(.85, t); g.gain.exponentialRampToValueAtTime(.001, t + .26); o.connect(g); g.connect(m); o.start(t); o.stop(t + .28); hit(t, .16, .02, 'highpass', 2600); }
        if (s.s[i] === 'x' || fill && i % 2 === 0) { hit(t, .4, .17, 'bandpass', 1900, .6); hit(t, .22, .1, 'highpass', 5200); osc(c, 'triangle', 196, t, .02, .24, m, .001, .09); } if (s.h[i] === 'x') hit(t, i % 4 === 2 ? .15 : .085, i % 8 === 6 ? .13 : .04, 'highpass', 8200); if (i % 4 === 3 && b % 2) hit(t, .05, .05, 'bandpass', 5200, 3); }
    }, 1);
    out[1] = layer((c, m) => { // 低音
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 3; f.connect(m); for (let b = 0; b < bars; b++) { const [rt] = s.ch[b % 4]; for (let i = 0; i < 16; i++) if (s.b[i] === 'x') { const t = (b * 16 + i) * st, n = rt + (i === 14 ? 7 : i % 8 === 6 ? 12 : 0); const lo = n < 40 ? n : n - 12; osc(c, 'sawtooth', mtof(lo + 12), t, st * .8, .17, f, .004, .05); osc(c, 'sine', mtof(lo), t, st * .9, .36, m, .004, .06); } }
    }, 1);
    out[2] = layer((c, m) => { // 和弦墊
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .8; f.frequency.value = 1500; const g = c.createGain(); g.connect(m); f.connect(g); f.connect(rev(c, m, 2, .5)); const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 1 / (st * 64); lg.gain.value = 600; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      for (let b = 0; b < bars; b++) { const [rt, q] = s.ch[b % 4], t = b * 16 * st; QUAL[q].forEach((iv, k) => { let n = rt + 12 + iv; while (n > 74) n -= 12; for (const d of [-9, 8]) osc(c, 'sawtooth', mtof(n), t, st * 14.6, .032, f, .12, .35, d + k); }); for (let i = 0; i < 16; i++) { const k0 = g.gain, tt = t + i * st; if (i % 4 === 0) { k0.setValueAtTime(.45, tt); k0.linearRampToValueAtTime(1, tt + st * 2.6); } } }
    }, 2);
    out[3] = layer((c, m) => { // 旋律
      const dl = c.createDelay(1), fb = c.createGain(), dg = c.createGain(), bus = c.createGain(); dl.delayTime.value = st * 3; fb.gain.value = .36; dg.gain.value = .34; bus.connect(m); bus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dg); dg.connect(m); bus.connect(rev(c, m, 1.6, .28));
      const parse = l => { const r = []; for (let i = 0, k = 0; i < l.length && k < 16; i++, k++) { let ch = l[i]; if (ch === '1' && l[i + 1] === '1') { ch = '11'; i++; } if (ch !== '.' && ch !== 'x') r.push([k, +ch]); } return r; };
      for (let b = 0; b < bars; b++) { const v = b >= 4; for (const [k, dg2] of parse(s.lead[b % 4])) { const n = s.root + s.sc[dg2 % 7] + 12 * Math.floor(dg2 / 7), t = (b * 16 + k) * st, fr = mtof(n); if (s.lv === 'ep') { osc(c, 'sine', fr, t, .06, .2, bus, .004, .8); osc(c, 'sine', fr * 2, t, .02, .07, bus, .003, .4); osc(c, 'triangle', fr, t, .04, .08, bus, .004, .6, 7); } else if (s.lv === 'chip') { osc(c, 'square', fr, t, st * .7, .07, bus, .002, .03); osc(c, 'square', fr * 2, t + st * .5, st * .3, .025, bus, .002, .03); } else if (s.lv === 'horn') { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(2200, t + .07); f.frequency.exponentialRampToValueAtTime(700, t + .5); f.connect(bus); for (const d of [-8, 7]) { osc(c, 'sawtooth', fr, t, st * 1.6, .09, f, .02, .2, d); osc(c, 'sawtooth', fr / 2, t, st * 1.6, .07, f, .02, .2, d); } } else if (s.lv === 'pluck') { osc(c, 'triangle', fr, t, .02, .24, bus, .003, .5); osc(c, 'sine', fr * 2, t, .01, .09, bus, .002, .22); } else if (s.lv === 'guitar') { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + .4); f.connect(bus); osc(c, 'sawtooth', fr, t, .03, .15, f, .003, .55); osc(c, 'square', fr, t, .03, .05, f, .003, .4, 6); } else if (s.lv === 'saw') { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(v ? 3400 : 1900, t); f.frequency.exponentialRampToValueAtTime(420, t + .16); f.connect(bus); osc(c, 'sawtooth', fr, t, .05, .12, f, .002, .12, 5); osc(c, 'sawtooth', fr, t, .05, .1, f, .002, .12, -7); } else { osc(c, 'sine', fr, t, .02, .2, bus, .002, .9); osc(c, 'sine', fr * 2.756, t, .01, .05, bus, .001, .3); osc(c, 'triangle', fr / 2, t, .05, .1, bus, .004, .4); } if (v && k % 4 === 0) osc(c, 'triangle', fr * 1.5, t + st * 2, .02, .07, bus, .003, .3); } }
    }, 2);
    return Promise.all(out); // 四層同時做，換歌才不用等太久
  };
  const songs = {};
  A.song = async id => {
    if (!A.ctx) return; A.want = id; if (A.mus && A.mus.id === id) return; if (!songs[id]) { try { songs[id] = A.renderSong(id); await songs[id]; } catch (e) { console.warn('配樂產生失敗', e); return; } } const b = await songs[id]; if (A.want !== id || A.mus && A.mus.id === id) return; A.stopSong(); /* 新歌做好了才換，中間不會沒聲音 */
    const c = A.ctx, t = c.currentTime + .06; A.mus = { id, t0: t, bpm: SONGS[id].bpm, l: b.map((q, i) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = q; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(A.mg); s.start(t); return { s, g }; }) }; A.intensity(A.lvl ?? .4);
  };
  A.stopSong = () => { const m = A.mus; if (!m) return; const t = A.ctx.currentTime; m.l.forEach(q => { q.g.gain.setTargetAtTime(0, t, .15); q.s.stop(t + .9); }); A.mus = null; };
  // 0..1：鼓、低音、和弦、旋律各自的進場
  A.intensity = v => { A.lvl = v; if (!A.mus) return; const t = A.ctx.currentTime, g = [clamp((v - .15) * 1.8, 0, .85), clamp((v - .1) * 1.6, 0, .8), lerp(1.1, .85, v), clamp((v - .3) * 1.7, .1, .85)]; A.mus.l.forEach((q, i) => q.g.gain.setTargetAtTime(g[i], t, .35)); };
}