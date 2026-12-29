'use strict';
// 教學：課程選單和每一課。以後加新招，在 LES 多加一課就好；nw: true 會標「新」，SEEN 改一個字，首頁的「教學」就會再亮一次「新」
// 每課：p 電腦上的說明、s 手機上的短說明、b 要發亮的按鈕、n 做幾次、c 要全部做到的小項目、d 防守、ev 比賽發生事情時怎麼算、tip 卡住時的提示
{
  const K = G.K, SEEN = '2612e', hyp = Math.hypot;
  G.Tutor = X => {
    const { $, txt, show, say, hint, A, mem } = X, set = mem.set, M = () => X.M();
    const key = () => X.touch() ? { mv: '推左邊搖桿移動', run: '推到最外圈衝刺', sh: '投籃鈕', fd: '投籃鈕往下滑', ps: '傳球鈕', cr: '運球鈕', sg: '運球上面那顆專屬鈕', oo: '配合鈕往上滑，', pk: '配合鈕', sk: '技能鈕', st: '抄截鈕', ju: '火鍋鈕', sw: '換人鈕' } : { mv: '用 W A S D 或方向鍵移動', run: '按住 Shift 衝刺', sh: '空白鍵', fd: ' Z ', ps: ' E ', cr: ' Q ', sg: ' V ', oo: ' R ', pk: ' X ', sk: ' C ', st: ' Q ', ju: '空白鍵', sw: ' E ' };
    const near = (p, r) => { let b = null, bd = r; for (const q of M().p) { if (q.team === p.team || q.st !== 'move') continue; const d = hyp(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = q; } } return b; };
    const w = new Proxy({}, { get: (_, k) => key()[k] });
    const noSig = () => { for (const q of M().p) q.mvT = -9; }; // 練一般運球和轉身的時候，不要跑出專屬運球
    const LES = [
      { id: 'mv', g: 0, h: '移動和衝刺', b: 'stick', c: ['移動', '衝刺'], p: () => `${w.mv}，${w.run}。你控制的是腳下有白圈的人。`, s: () => `${w.mv}，${w.run}。`, tip: () => `${w.run}，左邊的體力條用完會慢下來`,
        u(t, d, p) { const v = hyp(p.vx, p.vz); t.mv = (t.mv || 0) + v * d; if (t.mv > 5) t.ok(0); if (p.in.spr && v > 4) { t.rn = (t.rn || 0) + d; if (t.rn > .9) t.ok(1); } } },
      { id: 'shot', g: 0, h: '投籃', b: 'kSh', n: 2, w: 1.8, p: () => `按住${w.sh}，亮條升到綠色時放開，中間的黃線最準。投出兩次綠色。`, s: () => `按住${w.sh}，亮條到綠色就放開。`, tip: () => '不用急，看亮條碰到綠色再放開',
        ev(t, e) { if (e.k === 'shot' && e.u) { if (e.q < 2) t.v++; else t.miss(e.er > 0 ? '太晚放了，亮條一到綠色就放開' : '太早放了，再多按一下下'); } } },
      { id: 'pass', g: 0, h: '傳球', b: 'kPs', n: 2, p: () => `按${w.ps}傳給腳下有綠圈的隊友，接到球就換你控制他。傳兩次。`, s: () => `按${w.ps}，傳給綠圈的隊友。`, tip: () => '往隊友的方向推再傳，可以選要傳給誰', ev(t, e, p) { if (e.k === 'pass' && p.team === 0) t.v++; } },
      { id: 'cut', g: 0, h: '切入上籃', b: 'kSh', n: 1, w: 1.8, p: () => `往籃框衝，靠近時按${w.sh}，會自動上籃，會灌的就灌。`, s: () => `往籃框衝，靠近時按${w.sh}。`, tip: () => '要邊跑邊按，站著按會變成投籃',
        ev(t, e, p) { if ((e.k === 'layup' || e.k === 'dunk' || e.k === 'clank') && p.team === 0) t.v++; else if (e.k === 'shot' && e.u) t.miss(e.d < 1.5 ? '衝過頭了，早一點按' : '再靠近籃框一點，邊跑邊按'); } },
      { id: 'def', g: 0, h: '防守', b: 'kMv kPs kSh', d: true, w: 1.2, c: ['換人', '抄截', '火鍋', '守住一球'], p: () => `按${w.sw}換人，按${w.st}抄截，按${w.ju}跳起來蓋火鍋。最後要真的守住一球。`, s: () => `${w.sw}、${w.st}、${w.ju}都用一次，再守住一球。`, tip: () => '站在對手和籃框中間，他一起跳你就跳',
        ev(t, e, p) { if (e.k === 'switch' && e.team === 0) t.ok(0); if (!p || p.team !== 0) return; if (e.u && e.k === 'reach') t.ok(1); if (e.u && e.k === 'jump') t.ok(2); if (e.k === 'steal' || e.k === 'block' || e.k === 'reb') t.ok(3); } },
      { id: 'skill', g: 0, h: '放技能', b: 'kSk', n: 1, w: 2, p: () => `得分、助攻、抄截、籃板都會集氣，集滿按${w.sk}放招。這次先幫你集滿。`, s: () => `氣集滿了，按${w.sk}放招。`, tip: () => `按${w.sk}就會放招，每個角色都不一樣`,
        u(t) { if (t.v < 1) for (const q of M().p) if (q.team === 0) q.en = 1; }, ev(t, e, p) { if (e.k === 'skill' && p.team === 0) t.v++; } },

      { id: 'clutch', g: 1, h: '拉桿', b: 'kSh', n: 1, w: 2, p: () => `往籃框衝，連按兩次${w.sh}：在空中收球閃過火鍋，再從另一邊放。推左右選邊，灌籃 70 以上會變拉桿扣。`, s: () => `往籃框衝，連按兩次${w.sh}，閃過火鍋。`, tip: () => '要先衝起來，第一下起跳後，馬上再按第二下',
        ev(t, e, p) { if (e.k === 'takeoff' && e.u) t.bite(p, 0); if (e.k === 'clutch' && p.team === 0) { t.cl = (t.cl || 0) + 1; if (t.cl >= 3) t.v++; } if (e.k === 'score' && e.dc && p.team === 0) t.v++; else if ((e.k === 'layup' || e.k === 'dunk') && e.u && !t.cl) t.miss('起跳後，在空中再按一下'); } },

      { id: 'fade', g: 1, h: '後仰跳投', b: 'kFd', n: 1, w: 1.8, p: () => `不推方向，按住${w.fd}，綠色時放開：原地跳起來、上半身往後倒，比較不會被蓋。`, s: () => `不推方向，按住${w.fd}，綠色放開。`, tip: () => `先停下來，不要推方向，再按住${w.fd}`,
        ev(t, e) { if (e.k === 'shot' && e.u) { if (e.fd === 1) t.v++; else t.miss(e.fd ? '這次不要推方向' : `要按${w.fd}，不是${w.sh}`); } } },
      { id: 'away', g: 1, h: 'Fadeaway', b: 'kFd', n: 1, w: 1.8, p: () => `往離開籃框的方向（下）推著，按住${w.fd}，綠色時放開：整個人往後跳開，最難蓋。`, s: () => `往下推，按住${w.fd}，綠色放開。`, tip: () => `先推著下，再按住${w.fd}`,
        ev(t, e) { if (e.k === 'shot' && e.u) { if (e.fd === 3) t.v++; else t.miss(e.fd ? '要推離開籃框的方向（下）' : `要按${w.fd}，不是${w.sh}`); } } },
      { id: 'turn', g: 1, h: '翻身跳投', b: 'kFd', n: 1, w: 1.8, p: () => `往左或右推著，按住${w.fd}：先背對籃框、肩膀晃一下，再快速轉過來後仰投，綠色時放開。`, s: () => `往左右推，按住${w.fd}，綠色放開。`, tip: () => `先推著左或右，再按住${w.fd}`,
        ev(t, e) { if (e.k === 'shot' && e.u) { if (e.fd === 2) t.v++; else t.miss(e.fd ? '要推左或右' : `要按${w.fd}，不是${w.sh}`); } } },
      { id: 'sig', g: 1, nw: true, h: '專屬運球', b: 'kSg', n: 1, w: 2, p: () => `帶球時按${w.sg}，就會用出這個人自己的招。每個角色的招都不一樣。`, s: () => `帶球時按${w.sg}。`, tip: () => '用過要等五秒，才能再用',
        ev(t, e) { if (e.k === 'cross' && e.u && e.hit != null) t.v++; } },
      { id: 'dunk', g: 1, nw: true, h: '選灌籃', b: 'kSh', w: 2.4, get c() { return X.touch() ? ['往上滑：強力', '往下滑：花式'] : ['按 1：強力', '按 2：花式']; }, p: () => X.touch() ? `往籃框衝，按住${w.sh}馬上滑：往上是強力，往下是花式。左右滑是側邊，畫半圈是旋轉。這課選招時會變慢動作。` : `往籃框衝，按住${w.sh}馬上按數字鍵：1 強力、2 花式。3、4 是側邊，5 拉桿，6 旋轉。這課選招時會變慢動作。`, s: () => X.touch() ? `往籃框衝，按住${w.sh}馬上往上滑或往下滑。` : `往籃框衝，按住${w.sh}馬上按 1 或 2。`, tip: () => X.touch() ? '要先衝起來，按住投籃鈕不放，手指馬上滑' : '要先衝起來，按住空白鍵，馬上按 1 或 2',
        go(t) { const m = M(); m.start(0); const h = m.starter, q = m.p.filter(a => a.team === 0).reduce((a, b) => b.c.dnk > a.c.dnk ? b : a); if (q !== h) { for (const k of ['x', 'z']) [q[k], h[k]] = [h[k], q[k]]; m.starter = m.ball.owner = q; q.got = m.t; m.ctl[0] = q.id; } t.nd = G.input.p[0].ndg; t.dk = null; t.re = 0; },
        pos(t) { const m = M(); if (m.phase === 'dead' || m.phase === 'live' && m.poss === 1) { t.re += X.H; if (t.re > 1.6) this.go(t); } },
        u(t, d, p) { /* 有人貼身會變上籃，按下去只有 0.15 秒能選招：這一課對手站遠，選招時變慢動作 */ const m = M(); let i = 0; for (const q of m.p) if (q.team === 1) { q.x = [-6.2, 6.2, -6.2][i]; q.z = [4, 5, 8][i++]; q.vx = q.vz = 0; } t.slow = p.st === 'fin' && p.f && !p.f.lk; if (t.slow && p.f.kind === 'dunk' && p.f.Tr < .4) p.f.Tr = .4; /* 離籃框近時助跑太短，會來不及選 */ const g = G.input.p[0]; if (g.ndg !== t.nd) { t.nd = g.ndg; t.dk = { k: g.dgl, t: M().t }; } },
        ev(t, e, p) { if (e.k === 'takeoff' && p.team === 0 && p.id === M().ctl[0]) { const k = t.dk && M().t - t.dk.t < 2.2 ? t.dk.k : 0, w = X.touch() ? '滑' : '按數字鍵'; t.dk = null; if (!(e.style >= 10)) t.miss('這次沒灌成，衝快一點，在籃框前面按'); else if (p.dkI) t.miss(`太晚了，按住投籃後馬上${w}`); else if (k === 1 || k === 2) t.ok(k - 1); else t.miss(k ? '這招也可以！再試試強力和花式' : `按住投籃後，馬上${w}選招`); } else if (e.k === 'shot' && e.u) t.miss('要先衝向籃框，靠近一點再按'); } },
      { id: 'ft', g: 1, nw: true, h: '罰球', b: 'kSh', n: 2, w: 1.8, p: () => `投籃時被犯規，或對手犯規滿三次後又犯規，就會罰球。按住${w.sh}，綠色時放開，投出兩次綠色。`, s: () => `被犯規會罰球。按住${w.sh}，綠色放開，投兩次。`, tip: () => `按住${w.sh}，亮條到綠色就放開`,
        foul() { const m = M(); m.ft = { p: m.ctl[0], n: 2, i: 0, next: 0 }; m.dead('foul', 0, .4); },
        go() { M().start(0); this.foul(); },
        pos() { const m = M(); if (!m.ft && (m.phase === 'live' || m.phase === 'check')) this.foul(); },
        ev(t, e) { if (e.k === 'shot' && e.ft) { if (M().ft && M().ft.auto) t.miss('等太久會自動投，這次自己按住投籃'); else if (e.q < 2) t.v++; else t.miss(e.er > 0 ? '太晚放了，亮條一到綠色就放開' : '太早放了，再多按一下下'); } } },
      { id: 'sub', g: 1, nw: true, h: '備戰席換人', b: 'bPause', w: 1.8, c: ['按暫停', '選換誰', '換上場'], p: () => `按右上角的暫停，先點備戰席的人，再點要換下的人，然後按「繼續」。比賽時要等死球才會換，這次先幫你停球。`, s: () => '按暫停，點備戰席的人，再點要換下的人。', tip: () => '按右上角的暫停，就看得到備戰席',
        u(t) { const m = M(); if (!m.subs || !m.subs.length) { t.re = 0; return; } t.ok(1); if (m.phase === 'live' && (t.re = (t.re || 0) + X.H) > .8) { t.re = 0; m.dead('sub', 0, .5); } },
        ev(t, e, p) { if (e.k === 'pause') t.ok(0); if (e.k === 'sub' && p.team === 0) t.ok(2); } },

      { id: 'fake', g: 2, h: '假動作', b: 'kSh', w: 1.4, c: ['假動作', '晃起來再出手'], p: () => `輕點一下${w.sh}就放開，把對手騙得跳起來，再趁他在空中投籃或切入。`, s: () => `輕點一下${w.sh}騙他跳，再投或切。`, tip: () => '只要點一下，按太久會真的投出去',
        ev(t, e, p) { if (e.k === 'fake' && e.u) { t.ok(0); t.fk = M().t; t.bite(p, .1); } else if ((e.k === 'shot' || e.k === 'drive') && e.u) { if (t.fk && M().t - t.fk < 2.2) t.ok(1); else t.miss('先輕點一下，等對手跳起來再出手'); } } },
      { id: 'dribble', g: 2, h: '花式運球', b: 'kMv', c: ['跨下', '側併步', '後撤步', '變向'], p: () => `按${w.cr}時推不同方向：不推是跨下，往旁邊側併步，往後後撤步，往籃框變向。四種都做一次。`, s: () => `按${w.cr}時，推不同方向，四種都做一次。`, tip: () => '先推住方向，再按運球。中間要隔一秒左右', u: noSig,
        ev(t, e) { if (e.k === 'cross' && e.u) t.ok(['leg', 'side', 'back', 'cross'].indexOf(e.m)); } },
      { id: 'spin', g: 2, h: '轉身', b: 'kMv', n: 1, w: 1.2, p: () => `先不推方向按${w.cr}做跨下，馬上往籃框推，再按一次${w.cr}。`, s: () => `跨下後馬上推向籃框，再按一次${w.cr}。`, tip: () => '兩下要在一秒內，第二下要推向籃框', u: noSig,
        ev(t, e) { if (e.k === 'cross' && e.u) { if (e.m === 'spin') t.v++; else if (e.m !== 'leg') t.miss('第一下不要推方向，第二下才推向籃框'); } } },
      { id: 'cs', g: 2, h: '接球就投', b: 'kPs kSh', n: 1, w: 1.8, p: () => `傳球後，球還在飛就先按住${w.sh}，隊友一接到就投，綠色時放開。`, s: () => `傳球後馬上按住${w.sh}，綠色放開。`, tip: () => '球還沒到隊友手上，就要先按住投籃',
        ev(t, e) { if (e.k === 'shot' && e.u) { if (e.cs) t.v++; else t.miss('要在球還在飛的時候，就先按住投籃'); } } },
      { id: 'oop', g: 2, h: '空接', b: 'kOo', n: 1, w: 2, p: () => `按${w.oo}叫會灌籃的隊友衝籃框，他腳下變金色時再按一次，把球丟給他灌。`, s: () => `按${w.oo}叫人衝，腳下變金色再按一次。`, tip: () => '拿球的人自己不能接，換別人拿球再叫',
        ev(t, e, p) { if (!p || p.team !== 0) return; if (e.k === 'pass' && e.oop) { t.op = (t.op || 0) + 1; if (t.op >= 3) t.v++; } if (e.k === 'score' && e.how === 'oop') t.v++; } },
      { id: 'pick', g: 2, h: '擋拆', b: 'kPk', w: 2, c: ['隊友擋好', '切過去'], p: () => `按${w.pk}，隊友會來擋住防守你的人。等他站好，貼著他旁邊切過去。`, s: () => `按${w.pk}叫隊友擋，貼著他切過去。`, tip: () => '等隊友站好再走，要貼著他旁邊過去', ev(t, e) { if (e.k === 'set') t.ok(0); if (e.k === 'roll') { t.ok(0); t.ok(1); } } },
      { id: 'reb', g: 2, h: '搶籃板', b: 'kSh', d: true, w: 1.4, c: ['搶到籃板', '帶出三分線'], p: () => `對手會投不進。球閃白光時按${w.ju}起跳搶，搶到後要先帶出三分線，才能進攻。`, s: () => `球閃白光就按${w.ju}搶，再帶出三分線。`, tip: () => '站到籃框旁邊等，球閃白光就起跳',
        go(t) { const m = M(); m.start(1); t.up = false; const h = m.starter, me = m.p[m.ctl[0]]; Object.assign(h, { x: 2.4, z: 6 }); Object.assign(me, { x: -.4, z: 3.6 }); let i = 0; for (const q of m.p) if (q !== h && q !== me) { q.x = [-6.4, 6.4, -5, 5][i % 4]; q.z = [9, 9.6, 10.4, 10.8][i++ % 4]; } for (const q of m.p) { q.ai.px = q.x; q.ai.pz = q.z; } },
        pos(t) { const m = M(), b = m.ball; if (m.phase === 'live' && !t.up) { const h = m.starter; if (b.owner !== h) return; t.up = true; m.shot = { p: h.id, n: 2, pr: 0, q: 3, c: 0, how: 'jump', go: false, u: false }; m.set(h, 'jump'); h.vy = 2.4; h.f = { hit: false, v0: 2.4 }; b.x = h.x; b.y = 2.5; b.z = h.z - .3; m.launch(false, 3, 1.5); return; } if (m.phase === 'dead' || m.phase === 'live' && t.up && b.mode === 'held' && (m.poss === 1 || !t.done[0])) { t.re = (t.re || 0) + X.H; if (t.re > .8) { t.re = 0; this.go(t); } } },
        ev(t, e, p) { if (e.k === 'reb') { if (e.u && p.team === 0) t.ok(0); else t.miss('換你去搶：站到籃框旁邊，球閃白光就起跳'); } if (e.k === 'cleared' && e.team === 0 && t.done[0]) t.ok(1); } }
    ];
    const GR = ['基礎', '新招式', '進階'], INFO = [
      { h: '商店和新籃球', p: '打完比賽會拿到代幣，可以換衣服、慶祝動作和籃球。籃球有自己的特效，只換外觀，不加能力。', go: 'bShop', b: '去商店看看' },
      { h: '抽卡', p: '用抽獎券或代幣抽新球員，抽到重複的會升級。機率寫在抽卡畫面裡。', go: 'bGacha', b: '去抽卡看看' },
      { h: '每日禮物', p: '活動期間每天可以拆一盒禮物，按首頁上的「拆禮物」。', go: 'bGift', b: '去拆禮物', ok: () => !$('bGift').hidden }];
    const got = () => Array.isArray(set.les) ? set.les : (set.les = []), L = i => LES.find(l => l.id === i), learn = id => { if (!got().includes(id)) { set.les = got().concat(id); G.store.save(); } };
    const BASE = LES.filter(l => l.g === 0).map(l => l.id), ORD = LES.map(l => l.id);
    let last = null, info = -1;

    // ---------- 選單 ----------
    const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
    const menu = () => {
      const B = $('lsB'); B.textContent = ''; const all = el('button', 'go', got().some(i => BASE.includes(i)) ? '基礎從頭學' : '從基礎開始'); all.id = 'lsAll'; all.onclick = () => { A.play('ok', .9); run(BASE, false); }; B.append(all);
      const grp = (h, r) => { const s = el('section', 'lsg'); s.append(el('h3', '', h)); const g = el('div', 'lsr'); r.forEach(e => g.append(e)); s.append(g); B.append(s); return s; };
      const card = l => { const b = el('button', got().includes(l.id) ? 'ok' : ''); b.append(el('b', '', l.h)); if (got().includes(l.id)) b.append(el('small', '', '學會了')); else if (l.nw) b.append(el('small', 'nw', '新')); b.onclick = () => { A.play('ok', .9); run([l.id], false); }; return b; };
      [1, 0, 2].forEach(g => grp(GR[g], LES.filter(l => l.g === g).map(card)));
      const I = INFO.filter(q => !q.ok || q.ok()), sec = grp('其他新功能', I.map((q, i) => { const b = el('button', info === i ? 'on' : ''); b.append(el('b', '', q.h)); b.setAttribute('aria-expanded', info === i); b.onclick = () => { X.ui(); info = info === i ? -1 : i; menu(); const s = $('lsI'); if (s) s.scrollIntoView({ block: 'nearest' }); }; return b; }));
      if (I[info]) { const d = el('div'); d.id = 'lsI'; const b = el('button', 'go sm', I[info].b); b.onclick = () => $(I[info].go).click(); d.append(el('p', '', I[info].p), b); sec.append(d); }
    };
    const open = () => { info = -1; X.stop(); if (set.lesSeen !== SEEN) { set.lesSeen = SEEN; G.store.save(); } menu(); X.go('les'); $('les').firstElementChild.scrollTop = 0; };
    const badge = () => { const b = $('bTut'); let s = b.querySelector('small'); const on = mem.taught && set.lesSeen !== SEEN; if (on && !s) { s = el('small', '', '新'); b.append(s); } if (s) s.hidden = !on; };

    // ---------- 開始一課 ----------
    // 空接要有會灌籃的隊友，隊上沒有就先借 Ian
    const run = (ids, first) => { last = [ids, first]; const team = mem.team.slice(); if (!team.some(i => G.char(i).dnk >= (ids[0] === 'dunk' ? 7 : 6))) team[2] = 'hill'; if (ids[0] === 'sig') { /* 不會專屬運球的人，先借會的來練 */ const s = ['storm', 'echo', 'sea', 'moon'].filter(i => !team.includes(i)); team.forEach((i, k) => { if (!G.SIG[i]) team[k] = s.shift(); }); } const bench = X.bench().filter(i => !team.includes(i)); for (const c of G.STARTERS.concat('hill', 'sea')) if (bench.length < 2 && !team.includes(c) && !bench.includes(c)) bench.push(c); /* 還沒有替補的人，先借來練換人 */ X.start({ mode: 'tut', diff: 0, teams: [team, G.TEAMS[0].ids], bench: [bench, []] }); };
    const make = () => {
      const [ids, first] = last || [BASE, true];
      const t = {
        S: ids.map(L), i: -1, v: 0, done: {}, fin: '', idle: 0, first,
        ok(k) { if (k < 0 || this.done[k] || this.fin) return; this.done[k] = 1; this.v++; this.idle = 0; this.chips(); if (this.v < this.n) A.play('ok', .6); },
        miss(s) { if (this.fin || this.v >= this.n) return; this.bad = (this.bad || 0) + 1; this.idle = 0; hint(s, 3); },
        bite(p, dt) { const q = near(p, 3.4); if (q) this.jq = { q, t: dt }; }, // 讓最近的防守者跳起來，才看得出假動作和拉桿有什麼用
        chips() { const s = this.cur, e = $('tC'); show(e, !!s.c && !this.fin); show($('tBar').parentNode, !s.c && !this.fin); if (s.c) { e.textContent = ''; s.c.forEach((c, i) => e.append(el('span', this.done[i] ? 'on' : '', c))); } },
        load(i) {
          this.i = i; const s = this.cur = this.S[i]; this.slow = false; Object.assign(M(), { ft: null, subs: null, brawl: null }); Object.assign(this, { v: 0, n: s.c ? s.c.length : s.n, done: {}, wait: 0, idle: 0, fin: '', bad: 0, mv: 0, rn: 0, cl: 0, op: 0, fk: 0, re: 0, jq: null });
          txt($('tNo'), this.S.length > 1 ? `${GR[s.g]} ${i + 1}/${this.S.length}` : GR[s.g]); txt($('tH'), s.h); txt($('tP'), document.body.classList.contains('low') || document.body.classList.contains('por') ? s.s() : s.p()); txt($('tSkip'), first ? '跳過' : '選單'); show($('tNx'), false); $('tBar').style.width = '0'; this.chips(); document.body.dataset.tp = X.touch() ? s.b.replace('kFd', 'kSh').replace('kOo', 'kPk') : s.b.replace('kOo', 'kPk').replace('kFd', 'kSh');
          if (s.go) s.go(this); else if (!!s.d !== (M().poss === 1) || M().phase === 'dead' || this.i === 0) M().start(s.d ? 1 : 0);
        },
        pass() { // 學會一課
          learn(this.cur.id); const nx = this.S[this.i + 1]; if (nx) { A.play('ok', .9); this.load(this.i + 1); return; }
          document.body.dataset.tp = ''; A.play('ach', .9);
          if (this.S.length > 1) { mem.taught = true; G.store.save(); this.fin = 'base'; say('基礎學完了！', '', '#ff2f7a', 4); txt($('tNo'), '基礎'); txt($('tH'), '基礎學完了'); txt($('tP'), '去打比賽，或先學拉桿和進階招式。'); txt($('tNx'), '打比賽'); txt($('tSkip'), '學更多招'); }
          else { const k = ORD[ORD.indexOf(this.cur.id) + 1]; this.fin = k || 'end'; say('學會了！', this.cur.h, '#ff2f7a', 4); txt($('tH'), `${this.cur.h}：學會了`); txt($('tP'), k ? '可以繼續練，或學下一課。' : '全部學完了，去打一場試試看。'); txt($('tNx'), k ? `下一課：${L(k).h}` : '打比賽'); txt($('tSkip'), '選單'); }
          this.chips(); show($('tNx'), true);
        },
        next() { X.ui(); if (this.fin === 'base' || this.fin === 'end') { X.stop(); X.cpu(); } else if (this.fin) { const k = this.fin; if (k === 'sig' || k === 'dunk' || this.cur.id === 'sub') { run([k], false); return; } last = [[k], false]; this.S = [L(k)]; this.first = false; this.load(0); } },
        skip() { X.ui(); if (first && !this.fin) { mem.taught = true; G.store.save(); X.stop(); X.cpu(); } else open(); },
        ev(e, p) { if (this.i >= 0 && !this.fin && this.v < this.n && this.cur.ev) { const v = this.v; this.cur.ev(this, e, p); if (this.v !== v) this.idle = 0; } },
        step(d) {
          const m = M(), s = this.cur, p = m.p[m.ctl[0]]; m.clock = K.CLOCK; m.fouls[0] = m.fouls[1] = m.score[0] = m.score[1] = 0; m.habit[0] = 0; if (!s || !p) return;
          if (this.jq && (this.jq.t -= d) <= 0) { if (this.jq.q.st === 'move') m.jump(this.jq.q); this.jq = null; }
          if (!this.fin && s.u) s.u(this, d, p);
          if (s.pos) s.pos(this); else { const o = s.d ? 1 : 0; if (m.phase === 'live' && m.poss !== o && m.ball.mode === 'held') m.start(o); if (m.phase === 'dead') m.next = o; }
          if (this.fin) return; if (!s.c) $('tBar').style.width = Math.min(100, this.v / this.n * 100) + '%';
          if (this.v >= this.n) { this.wait += d; if (this.wait > (s.w || .8)) this.pass(); } else if (m.phase === 'live' && (this.idle += d) > 11) { this.idle = 0; hint(s.tip(), 4); }
        }
      };
      return t;
    };
    return { run, make, open, badge, first: () => run(BASE, true), again: () => run(...(last || [BASE, !mem.taught])), LES };
  };
}
