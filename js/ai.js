'use strict';
// 電腦球員：跑位、切入、傳導、盯人、協防、封蓋、搶籃板。只透過 p.in 下指令，和真人用同一套動作。
{
  const K = G.K, hyp = Math.hypot, dist = G.dist, dHoop = G.dHoop;
  const SPOTS = [[0, 9.3], [-4.7, 7.7], [4.7, 7.7], [-6.4, 5], [6.4, 5], [-6.95, 2.1], [6.95, 2.1], [-3, 5.4], [3, 5.4], [-2.4, 2.5], [2.4, 2.5]];
  const go = (p, x, z, spr, slack = .15) => { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), i = p.in; if (d < slack) return d; const k = Math.min(1, d / .7) / d; i.x = dx * k; i.z = dz * k; i.spr = spr ? 1 : 0; return d; };

  // 專屬運球：離籃框多遠時電腦會用
  const SGD = { nspin: [0, 5.9], ghost: [4, 8.6], fpass: [3.4, 8.6], bhand: [3.4, 8.8], whirl: [2.6, 7.6], zigs: [3.2, 8.6], lstop: [3.2, 7.8], moonb: [3.2, 7.9] };
  const AI = G.AI = {
    // 只決定怎麼移動（真人放開搖桿時，也用這個幫忙站位）
    move(m, p, dt, assist) {
      const b = m.ball; if (b.mode === 'pass') { if (b.to === p) return m.G_recv(p); if (p.team === b.last) return AI.offBall(m, p, dt); return AI.defend(m, p, dt, assist); }
      if (b.mode === 'shot' || b.mode === 'loose') return AI.crash(m, p, dt, assist); if (b.mode === 'held' && b.owner) { if (b.owner === p) return; if (b.owner.team === p.team) return AI.offBall(m, p, dt); return AI.defend(m, p, dt, assist); }
    },
    play(m, p, dt) {
      const b = m.ball; if (b.owner === p && b.mode === 'held') return AI.handle(m, p, dt); AI.move(m, p, dt, false); const i = p.in, a = p.ai, L = m.lv[p.team];
      // 起跳：封阻投籃、搶籃板
      if (p.st === 'move' && a.jumpAt >= 0) { a.jumpAt -= dt; if (a.jumpAt < 0) { if (a.jumpFor === 'reb' || b.owner && b.owner.team !== p.team && dist(b.owner, p) < 2.5 || b.mode === 'shot' && b.t < .1 || b.mode === 'pass' && b.oop) i.jmp = 1; a.jumpAt = -1; } }
    },

    // 技能集滿後，等到適合的時機才放
    skill(m, p, dt) {
      if (m.r() > dt * 2.2 * m.lv[p.team].wis || !m.cleared || !m.canSkill(p)) return; const b = m.ball, own = b.owner === p && b.mode === 'held', h = b.owner, d = dHoop(p), foe = m.team(1 - p.team).reduce((n, q) => Math.min(n, dist(q, p)), 99); let ok = false;
      switch (p.c.sk.id) { case 'quake': ok = foe < 2; break; case 'calm': case 'lunar': ok = own && d > 5; break; case 'unite': case 'hawk': case 'flash': ok = own; break; case 'rebirth': ok = own && d > 4; break; case 'dozer': case 'erupt': case 'rage': case 'gift': ok = own && d < 7; break; case 'meteor': case 'dragon': ok = own && d < 9; break; case 'blink': ok = own && d > 3.4 && d < 8.5 && foe < 2.2; break; case 'stop': ok = own && d < 8.5; break; case 'echo': case 'nova': ok = own; break; case 'sky': ok = own && d > 2.8 && d < 8; break; case 'count': ok = !!h && h.team !== p.team && m.clock > 7 && m.clock < 10.5; break; case 'haul': ok = own && d < 6.5 || b.mode === 'shot' && b.rim || b.mode === 'loose'; break; case 'pull': ok = b.mode === 'shot' || b.mode === 'loose'; break; case 'aurora': ok = own && d < 4 || b.mode === 'shot' && b.rim || b.mode === 'loose' || !!h && h.team !== p.team && dHoop(h) < 5; break; case 'gale': ok = own && foe < 2.7; break; case 'glacier': ok = own ? d < 8 && foe < 2.6 : !!h && h.team !== p.team && h.y <= 0 && dHoop(h) < 7.5; break; case 'blade': case 'sticky': ok = !!h && dist(h, p) < 2.2; break; default: ok = !!h && dHoop(h) < 6; } if (ok) p.in.sk = 1;
    },

    // ---------- 沒球的進攻 ----------
    offBall(m, p, dt) {
      if (m.pk && m.pk.s === p.id) { if (!m.pk.ph) { const s = m.pickSpot(); go(p, s.x, s.z, true, .05); } return; } const a = p.ai, r = m.r, h = m.ball.owner || m.ball.to || p; a.n -= dt; const dh = dHoop(p), hd = dHoop(h);
      if (!m.cleared) { const s = p.x >= 0 ? 1 : -1; const other = m.team(p.team).find(q => q !== p && q !== h); const k = other && other.id < p.id ? 1 : -1; go(p, k * 5.2 * (Math.abs(p.x) > 1 && !other ? s : 1), 7, dh < 6); return; }
      if (a.cut > 0) { a.cut -= dt; if (go(p, a.tx, a.tz, true) < .5 || a.cut <= 0) { a.cut = 0; a.n = 0; } return; }
      const drive = hd < 5 && h !== p && (h.vx * -h.x + h.vz * (K.HZ - h.z)) / (hd || 1) > 2; if (drive && dh < 4.4 && dist(p, h) < 3 && a.n > .3) a.n = 0;
      if (a.n <= 0) {
        const md = AI.marker(m, p), lane = m.guardIn(p, .9), big = p.c.sht <= 4; if (dh > 3.5 && dh < 9 && !drive && (lane == null || md && dHoop(md) > dh - .4) && r() < .34 + (p.c.dnk > 6 ? .16 : 0) && m.clock > 1.5) { a.cut = 1.6; const s = p.x > h.x ? -1 : 1; a.tx = clamp(-s * .5, -.7, .7); a.tz = K.HZ + .9; a.n = .3; return; }
        let bs = -1e9; for (const s of SPOTS) { const q = { x: s[0], z: s[1] }, ds = dHoop(q); let v = -Math.abs(dist(q, h) - 5) * .35 - dist(q, p) * .12 + r() * 1.3; for (const o of m.team(p.team)) if (o !== p) { const e = o === h ? dist(q, h) : hyp(q.x - o.ai.tx, q.z - o.ai.tz); if (e < 3.6) v -= (3.6 - e) * 1.4; } let op = 3; for (const e of m.team(1 - p.team)) op = Math.min(op, dist(e, q)); v += op * .4; v += big ? (ds < 3.5 ? 1.4 : ds > 6 ? -1.2 : 0) : ds > 6.6 ? .5 + p.c.sht * .13 : -.2; if (drive && ds < 4) v -= 2; if (v > bs) { bs = v; a.tx = s[0]; a.tz = s[1]; } } a.n = r.r(1.3, 2.7); a.jig = r() * 6;
      }
      const w = Math.sin(m.t * 1.3 + (a.jig || 0)) * .55; go(p, clamp(a.tx + w, -7.1, 7.1), Math.max(a.tz + Math.cos(m.t * 1.1 + (a.jig || 0)) * .3, .5), dist(p, { x: a.tx, z: a.tz }) > 3.2, .1);
    },
    marker(m, p) { for (const q of m.team(1 - p.team)) if (m.mark[q.id] === p.id) return q; return null; },

    // ---------- 防守 ----------
    defend(m, p, dt, assist) {
      const L = m.lv[p.team], a = p.ai, man = m.p[m.mark[p.id]], b = m.ball, h = b.owner || b.to; if (!man || !h) return; if (!assist && p.c.sk.id === 'glacier' && b.owner === h && h.st === 'stumble' && h.f && h.f.ice) { /* 凍住持球的人了：衝過去把球拿走 */ go(p, h.x, h.z, true, .5); if (dist(p, h) < 1.4 && p.scd <= 0 && p.st === 'move') p.in.stl = 1; return; } { const o = p.fool; if (o) { const s = m.p[o.by]; if (m.t < o.t && b.owner === s && s.st !== 'fin') { if (o.lk) { /* 被假傳騙走：轉頭往接球的人那邊跨一步 */ go(p, lerp(p.x, o.x, .3), lerp(p.z, o.z, .3), false, .05); return; } /* 被殘影騙走：追著殘影跑 */ const g = m.ghostAt(o, s); go(p, g.x + o.hx * .5, g.z + o.hz * .5, true, .05); return; } p.fool = null; } } const k = 1 - Math.exp(-dt / L.react); const lag = man !== h && man.ai.call > m.t; // 隊友突然切入時，防守的人會慢半拍
      a.px += (man.x - a.px) * k; a.pz += (man.z - a.pz) * k; const sm = !assist && L.sm || 0, pv = .1 + .1 * sm, mx = a.px + man.vx * pv, mz = a.pz + man.vz * pv, dm = hyp(mx, mz - K.HZ) || 1, ux = -mx / dm, uz = (K.HZ - mz) / dm; let tx, tz, spr = false; const hd = dHoop(h), sh = h.st === 'shoot';
      if (man === h) { // 盯持球者：站在他和籃框之間
        let g = hd > 8.4 ? 1.9 : hd > 6 ? lerp(1.05, 1.5, clamp((8 - man.c.sht) / 6, 0, 1)) : 1; if (!m.cleared) g = 1.5; if (sh) g = .8; g *= 1 - .2 * sm; /* 越難貼得越緊 */ g = Math.min(g, dm * .7); tx = mx + ux * g; tz = mz + uz * g; const beat = dHoop(p) > hd + .1; if (beat) { tx = lerp(mx, 0, .5); tz = lerp(mz, K.HZ, .5); } spr = beat || dist(p, { x: tx, z: tz }) > 1.3 - .5 * sm;
        if (!assist && a.side) { /* 小幅左右晃動，避免每次都站同一條線 */ tx += -uz * Math.sin(m.t * 2 + p.id) * .12; tz += ux * Math.sin(m.t * 2 + p.id) * .12; }
      } else { // 盯沒球的人：離球越遠退得越深
        const far = clamp((dist(man, h) - 3) / 6, 0, 1), sag = lerp(.2, .46, far) * (1 - (K.three(man.x, man.z) ? .03 * sm * man.c.sht : 0)); tx = lerp(lag ? a.px : man.x, 0, lag ? 0 : sag); tz = lerp(lag ? a.pz : man.z, K.HZ + .6, lag ? 0 : sag); tx = lerp(tx, h.x, .12); tz = lerp(tz, h.z, .12); spr = dist(p, { x: tx, z: tz }) > 1.8 - .8 * sm;
        // 協防：主防守者被過了，最近籃框的人補上
        const pd = AI.marker(m, h), open = !pd || pd.st === 'stumble' || dHoop(pd) > hd + .15 || dist(pd, h) > 2.4; const tow = (h.vx * -h.x + h.vz * (K.HZ - h.z)) / (hd || 1); if (m.cleared && open && hd < 6.6 && (tow > 1.2 || hd < 3 || h.st === 'fin')) { if (!a.helping) { a.helping = m.r() < L.help ? 1 : 2; } const mates = m.team(p.team).filter(q => q !== p && q !== pd), sc = q => dHoop(q) + dist(q, h) * .3 - q.c.big * .15, near = mates.every(q => sc(q) >= sc(p) - .01); /* 位置差不多時，禁區能力高的人去補 */ if (a.helping === 1 && near) { const g = Math.min(1.1, hd * .5); tx = lerp(h.x, 0, g / (hd || 1)); tz = lerp(h.z, K.HZ, g / (hd || 1)); spr = true; } } else if (hd > 6.8) a.helping = false;
      }
      const pr = m.pkr, ks = m.pk && m.pk.s === man.id || pr && pr.s === man.id && pr.h === h.id && m.t < pr.t0 + L.react * 1.2; if (ks) { const q = Math.min(2, dHoop(man) * .4) / (dHoop(man) || 1); tx = lerp(man.x, 0, q); tz = lerp(man.z, K.HZ, q); spr = false; /* 先退一步顧籃下 */ } else if (pr && pr.s === man.id && pr.h === h.id && m.t < pr.t) { if (pr.show) { const q = Math.min(1.25, hd * .5) / (hd || 1); tx = lerp(h.x, 0, q); tz = lerp(h.z, K.HZ, q); } else { tx = man.x + (0 - man.x) * .22; tz = man.z + (K.HZ - man.z) * .22; } spr = true; }
      go(p, tx, tz, spr, .07); if (assist) return;
      // 看到投籃或上籃就封
      const d = dist(p, h); if (p.st === 'move' && (h.st === 'shoot' || h.st === 'fin') && a.seen !== h.f && d < (h.st === 'fin' ? 3.2 : 2.3) && h.team !== p.team) {
        a.seen = h.f; if (m.r() < L.jump * (h.st === 'fin' ? .85 : 1) * (pr && m.t < pr.t0 + 2.2 && (h.id === pr.s || h.id === pr.h) ? .55 : 1)) { /* 剛被擋拆打亂，來不及跳 */ const tm = h.st === 'shoot' ? K.IDEAL - .2 : h.f.Tr + h.f.Ta - .26; a.jumpAt = Math.max(.02, tm - h.t + Math.abs(m.r.gauss()) * L.react * .5); a.jumpFor = 'blk'; } }
      if (h.st === 'fake' && a.jumpAt >= 0 && m.r() > L.bite) a.jumpAt = -1; if ((h.st === 'shoot' || h.st === 'fin') && d < 2.6 && a.jumpAt < 0) { const g = .65; go(p, h.x - h.x / (hd || 1) * g, h.z + (K.HZ - h.z) / (hd || 1) * g, true, .1); }
      // 抄截：偶爾伸手，站得近又在正面比較敢
      a.dec -= dt; if (a.dec <= 0) { a.dec = .34; if (man === h && d < 1.3 && p.scd <= 0 && p.spam < .5 && h.st !== 'fin' && m.r() < .1 * L.stl * (.3 + p.c.stl * .15) * (m.t - h.got > 3 ? 1.6 : 1)) p.in.stl = 1; }
    },

    // ---------- 籃板、地板球 ----------
    crash(m, p, dt, assist) {
      const b = m.ball, a = p.ai, L = m.lv[p.team]; let x, z, T = 0; if (b.mode === 'shot' && !b.rim) { const s = p.x === 0 ? 1 : 0, an = Math.atan2(p.x + s, Math.max(.2, p.z - K.HZ)), R = p.c.big > 5 ? 1.5 : 2.3; x = Math.sin(an) * R; z = K.HZ + Math.abs(Math.cos(an)) * R; const back = m.team(p.team).every(q => q === p || q.c.big >= p.c.big); if (back && p.team === m.poss) { x = 0; z = 6.5; } go(p, x, z, dist(p, { x, z }) > 2.5); a.rebN = 0; return; }
      // 預測球落到手能碰到的高度時在哪裡
      const g = K.GR, hh = p.k.reach + .28; const D = b.vy * b.vy + 2 * g * (b.y - hh); T = b.y > hh || b.vy > 0 && D > 0 ? (b.vy + Math.sqrt(Math.max(0, D))) / g : 0; const lt = b.y > .5 ? Math.max(0, (b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * g * (b.y - .9)))) / g) : .2; const t2 = Math.min(1.2, Math.max(T, lt * .6)); x = clamp(b.x + b.vx * t2, -K.W - .3, K.W + .3); z = clamp(b.z + b.vz * t2, -.1, K.L + .3);
      const rank = m.team(p.team).filter(q => q !== p && hyp(q.x - x, q.z - z) < hyp(p.x - x, p.z - z)).length; if (rank === 2 && b.y < 1.5) { if (p.team === m.poss) return AI.offBall(m, p, dt); } go(p, x, z, true, .05);
      if (assist) return; if (p.st === 'move' && a.jumpAt < 0 && T > .16 && T < .75 && hyp(p.x - x, p.z - z) < 1.1 && p.jcd <= 0 && b.y > 1.8) { if (!a.rebN) { a.rebN = 1; if (m.r() < .55 + L.wis * .4) { a.jumpAt = Math.max(.01, T - .3 + (m.r() - .5) * L.react * .5); a.jumpFor = 'reb'; } } }
      if (b.y < 1.2) a.rebN = 0;
    },

    // ---------- 持球 ----------
    // 估計這一刻出手的期望得分
    ev(m, p, L) { const d = dHoop(p), c = m.contest(p), q = L.q; let e = 0; for (let k = 0; k < 4; k++) e += q[k] * m.pct(p, d, k, c); return e * (K.three(p.x, p.z) ? 3 : 2); },
    handle(m, p, dt) {
      const a = p.ai, L = m.lv[p.team], r = m.r, i = p.in; if (p.st === 'shoot') { i.sh = p.t < a.rel ? 1 : 0; return; } if (p.st !== 'move') { if (p.st === 'cross' && p.f.m === 'ember' && !p.f.two && p.t > .16 && !p.f.ai) { p.f.ai = 1; if (p.f.hit && r() < .8) { i.mv = 1; i.x = -p.x / (dHoop(p) || 1); i.z = (K.HZ - p.z) / (dHoop(p) || 1); } } /* 電光連切：前面還有人就接著切 */ if (p.st === 'cross' && p.f.m === 'zigs' && p.t > .1 && !p.f.ai) { p.f.ai = 1; if (m.zigOk(p) && r() < .75 && m.guardIn(p, 1.1)) i.mv = 1; } return; } const d = dHoop(p), hx = -p.x / (d || 1), hz = (K.HZ - p.z) / (d || 1); a.dec -= dt; a.pt = (a.pt || 0) + dt;
      if (!m.cleared) { // 先把球帶出三分線
        const an = Math.atan2(p.x, Math.max(.6, p.z - K.HZ)); const tx = clamp(Math.sin(an) * 7.7, -6.9, 6.9), tz = K.HZ + Math.cos(an) * 7.7; go(p, tx, Math.min(tz, 10), true); if (a.dec <= 0) { a.dec = L.think; const q = m.bestPass(p); if (q && K.three(q.x, q.z) && m.lane(p, q) > .95 && m.open(q) > 1.6 && r() < .5) { i.ps = 1; i.to = q.id; } } return; }
      const near = m.team(1 - p.team).reduce((u, v) => v.st !== 'stumble' && dist(v, p) < dist(u, p) || u.st === 'stumble' ? v : u), nd = near.st === 'stumble' ? 4 : dist(near, p), gu = m.guardIn(p, .95), clk = m.timed && m.time > 0 ? Math.min(m.clock, m.time) : m.clock, late = clk < 2.6;
      // 專屬運球：先做一般運球，抽到的話 1 秒內接第二下
      const sr = SGD[p.sig] || G.SigX.range(p.sig); if (a.sg) { if (!m.sigOk(p)) a.sg = 0; else if (nd < Math.min(2.2, (G.SG.R[p.sig] || 2.2) + .1) && d > sr[0] && d < sr[1]) { a.sg = 0; i.mv = 1; if (p.sig === 'nspin' || p.sig === 'lstop' || G.MV[p.sig].fin) { i.x = hx; i.z = hz; } return; } }
      if (a.go) { /* 專屬運球騙到人了：馬上投，或馬上切 */ const g = a.go; a.go = ''; if (m.t - p.sgT < 1.2) { if (g === 'drive') { a.plan = 'drive'; a.dec = .5; } else if (m.contest(p) < .3) return AI.fire(m, p); } }
      if (a.dec <= 0) {
        a.dec = L.think * r.r(.7, 1.3); const need = lerp(.55, 1.08, clamp((clk - 1.5) / 8, 0, 1)), ns = (1.1 - L.wis) * .55, fd = AI.fade(m, p), e = AI.ev(m, p, L) * (fd ? AI.fadeX : 1) + r.gauss() * ns * .5; const w = []; w.push(['shoot', e - need + (K.three(p.x, p.z) && m.open(p) > 1.5 && m.t - p.got < 1.6 ? .16 : 0) + (late ? .8 : 0)]);
        const clear = gu == null ? 1 : clamp((dist(gu, p) - 1) / 3, 0, .55), rim = gu == null && m.team(1 - p.team).every(q => dHoop(q) > 2.4); w.push(['drive', (clear * .85 + (rim ? .35 : 0) + (p.c.fin - 5) * .045 + (p.c.dnk > 6 ? .1 : 0) + (p.k.spd - .98) * .2 - (rim ? 0 : .06) + (1 - p.c.sht * .08) * .25) * (p.sta > .2 ? 1 : .5) - .32 + r.gauss() * ns * .5 - (d > 8.5 ? .1 : 0)]);
        for (const q of m.team(p.team)) { if (q === p || q.st === 'stumble') continue; const la = m.lane(p, q); if (la < .5 && r() < .5 + L.wis * .45) continue; const cut = q.ai.cut > 0 && dHoop(q) < 4.5 && m.guardIn(q, .7) == null; let v = AI.ev(m, q, L) + (cut ? .5 : 0); const op = m.open(q); v = v * clamp(la / 1.1, .3, 1) - need * .93 + (op > 2.6 ? .12 : 0) + r.gauss() * ns * .4 - (m.t - p.got < .7 ? .12 : 0) + (p.dmT > m.t ? .3 : 0); w.push(['pass', v, q.id]); }
        w.push(['probe', .02 + (late ? -.8 : 0)]); w.sort((x, y) => y[1] - x[1]); const c = w[0]; a.plan = c[0]; a.to = c[2]; if (a.plan === 'drive' && r() < .5) a.side = r() < .5 ? -1 : 1; if (a.plan === 'probe') { a.probe = (p.x > 3 ? -1 : p.x < -3 ? 1 : r() < .5 ? -1 : 1); }
        if (a.plan === 'shoot') return AI.fire(m, p, r() < .3 + L.wis * .6 ? fd : 0); if (a.plan === 'pass') { i.ps = 1; i.to = a.to; a.plan = ''; return; }
      }
      if (a.plan === 'drive') {
        const g = gu; if (g && dist(g, p) < 2.6) { // 前面有人：繞過去，貼近時晃一下
          const rx = g.x - p.x, rz = g.z - p.z, cr = rx * hz - rz * hx, s = Math.abs(cr) > .25 ? (cr > 0 ? -1 : 1) : a.side, an = dist(g, p) < 1.5 ? 1.15 : .7, ca = Math.cos(an), sa = Math.sin(an) * s; let vx = hx * ca + hz * sa, vz = hz * ca - hx * sa; if (Math.abs(p.x + vx) > 7) vx = -vx * .3; i.x = vx; i.z = vz; i.spr = 1; if (dist(g, p) < 1.55 && p.cd <= 0 && r() < dt * 2.6 * (.4 + L.wis) * (1 + (L.sm || 0))) i.mv = 1;
        } else { i.x = hx; i.z = hz; i.spr = 1; }
        if (g && p.c.post >= 6 && d > 1.6 && d < 4.8 && dist(g, p) < 1.25 && r() < dt * (p.c.post - 4.5) * .35 * (.4 + L.wis)) { const k = AI.fade(m, p); if (k) return AI.fire(m, p, k); } // 切到一半被擋住：背對他翻身出手
        const tow = p.vx * hx + p.vz * hz, rg = 2.3 + p.c.dnk * .13 + .7; if (d < (p.c.dnk >= 5 ? Math.min(4.4, rg) : 3) && tow > 2.4 && (gu == null || d < 2.3 || r() < dt * 4)) { i.shE = 1; i.sh = 1; AI.setRel(m, p); } else if (d < 1.7) { i.shE = 1; i.sh = 1; AI.setRel(m, p); }
      } else { // 觀察：橫向帶球，找角度
        const s = a.probe || 1, R = clamp(d, 6.9, 8.4), an = Math.atan2(p.x, p.z - K.HZ) + s * .5; const lim = clamp(an, -1.15, 1.15); go(p, Math.sin(lim) * R, K.HZ + Math.cos(lim) * R, false); if (Math.abs(an) > 1.15) a.probe = -s; if (nd < 1.3 && p.cd <= 0 && r() < dt * .9 * (1 + 1.5 * (L.sm || 0))) { i.mv = 1; const u = r(); if (u < .4) i.x = i.z = 0; else if (u < .6) { i.x = -hx; i.z = -hz; } }
      }
      if (i.mv && p.sig) a.sg = m.t - p.sgT > G.SG.cd && r() < .75 + .2 * (L.sm || 0) ? 1 : 0;
      if (late && clk < .9 && p.st === 'move') { const k = AI.fade(m, p); AI.fire(m, p, k !== 2 || clk > .7 ? k : 0); }
    },
    // 決定這球的出手時機（真人靠手感，電腦依難度抽籤）
    setRel(m, p) { const L = m.lv[p.team], r = m.r, u = r(), q = L.q, w = .05, s = r() < .5 ? -1 : 1; let e; if (u < q[0]) e = r() * w * .8; else if (u < q[0] + q[1]) e = w + .01 + r() * .05; else if (u < q[0] + q[1] + q[2]) e = w + .075 + r() * .055; else e = w + .15 + r() * .04; p.ai.rel = Math.max(.31, K.IDEAL + s * e); if (p.ai.rel > .76) p.ai.rel = K.IDEAL - e; },
    // 有人貼著時，要不要改用後仰（1）、翻身（2）或 Fadeaway（3）。fadeX 是比直接投好幾倍
    fade(m, p) {
      const c = m.contest(p), d = dHoop(p); AI.fadeX = 1; if (c < .22 || d < 1.4 || d > 7.4 || p.sta < .15) return 0; let b = 1 - .62 * c, k = 0; const base = b;
      for (const n of [1, 3, 2]) { if (n === 2 && (p.c.post < 5 || d > 5.4 || m.clock < 1.05) /* 翻身要比較久，進攻時間快到就不用 */ || n === 3 && (d < 2 || d > 6.6 || p.sta < .3)) continue; const v = m.fadeP(p, n, d) * (1 - .62 * c * m.fadeC(p, n) * (n === 3 ? .62 : n === 1 ? .95 : .82)) * (n === 3 ? .95 : 1); if (v > b * 1.02) { b = v; k = n; } } AI.fadeX = b / base; if (k === 1 && d > 2 && p.sta > .3 && m.r() < (p.c.fad - 3) * (d < 6.6 ? .1 : .05)) k = 3; /* 後仰越厲害的人，越常往後跳開投 */ return k;
    },
    fire(m, p, fd) { let x = 0, z = 0; if (fd === 2) { const s = Math.abs(p.x) > 4.5 ? (p.x > 0 ? 1 : -1) : m.r() < .5 ? -1 : 1, v = m.fadeV(p, [s, 0]); x = v[0]; z = v[1]; } else if (fd === 3) [x, z] = m.fadeV(p, [0, -1]); p.in = { x, z, spr: 0, sh: 1, shE: 1, fd: fd ? 1 : 0, ps: 0, mv: 0, to: -1 }; p.ai.plan = ''; AI.setRel(m, p); }
  };
}
