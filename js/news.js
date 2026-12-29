'use strict';
// 公告：首頁的「公告」。要發新公告時改 LIST，再把 ID 改一個字，首頁就會再亮一次「新」、打開遊戲時自動跳出來一次
{
  const ID = '1229a';
  const SIGS = [ // 專屬運球：角色、做了會怎樣
    ['echo', '留下一個假的自己，人往另一邊走'],
    ['lane', '假裝傳球，騙對手轉頭'],
    ['sea', '從背後換手，接著傳球會更準'],
    ['storm', '正轉一圈再反轉一圈，把旁邊的人捲開'],
    ['bolt', '左右快切，最多連按三下'],
    ['moon', '往前騙一步，再像在月球上往後飄，落地就投'],
    ['nova', '貼著對手轉過去，近籃框會直接起跳'],
    ['ruika', '滑冰繞過冰柱，轉一圈，從另一邊切進去'],
    ['wave', '體前、胯下、背後連三下，會把人晃倒'],
    ['aim', '連續試探三次，後撤一步冷冷投進'],
    ['hill', '背對籃框跨一大步，把人卡在背後'],
    ['pud', '貼地轉一圈，從對手手下鑽過去'],
    ['box', '背身重撞兩下，翻身直接到籃下'],
    ['luke', '胯下接弧線飄移，球繞過頭頂就出手'],
    ['naes', '別開頭不看人，球一推一勾往反方向走'],
    ['kevin', '左肩撞、右肩撞，後退一步投'],
    ['lava', '重踩一步，直線跨向籃框'],
    ['lamp', '舉球轉一圈，光掃過的人睜不開眼，再跨步進攻'],
    ['frost', '滑一道弧、轉一圈，追的人全滑過頭'],
    ['magnet', '球甩出去吸回來，繞腰一圈走到籃下'],
    ['fury', '踏地兩下，低頭把擋路的人撞飛'],
    ['dagger', '自己找最寬的縫，一下衝過去'],
    ['fort', '左晃右晃再假投，最後後仰出手'],
    ['phoe', '急煞蹲低，轉身燃起火焰衝進去'],
    ['comet', '左一大步、右一大步，直接上籃'],
    ['ecl', '背後換手把球藏起來，從影子裡切出去'],
    ['phantom', '同一隻手先往內、再往外晃'],
    ['chrono', '倒帶退回去，再快轉從旁邊穿過'],
    ['draco', '貼地繞著對手游半圈，撲向籃框'],
    ['aegis', '球砸地板炸開神盾，震開四周再進攻'],
    ['noel', '球從頭上甩過去，騙對手先跳']];
  G.SIGTX = Object.fromEntries(SIGS);
  G.News = X => {
    const { $, mem, face, secret, unlocked, go, touch, learn, squad, ui, gacha, shop } = X, set = mem.set;
    const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
    const row = ([id, d], i) => {
      const c = G.char(id), hid = secret(c), m = G.SIG[id], r = el('li'), im = el('b', 'fc', hid ? '？' : null), t = el('div'), h = el('b', '', hid ? '秘密角色' : c.name); if (!hid) setTimeout(() => { im.style.backgroundImage = `url("${face(id)}")`; }, 40 + i * 40);
      if (!hid && !unlocked(c)) h.append(el('small', '', '還沒解鎖')); t.append(h, el('em', '', G.MV[m].n), el('span', '', d)); const k = el('img', 'ic'); k.alt = ''; k.src = G.skillImg(m); r.append(im, t, k); return r;
    };
    const draw = () => {
      const B = $('nwB'); B.textContent = ''; const key = touch() ? '運球鈕' : ' Q', one = touch() ? '按大招旁邊的小圖' : '按 V';
      const q = el('section'), qb = el('button', 'go sm', '去編隊'); qb.onclick = () => { ui(); squad(); }; q.append(el('h3', '', '新的編隊頁'), el('p', '', '編隊和角色分成兩頁了。可以存三隊，隨時換，也能一鍵排出最強的三個人。角色頁看得到每個人的臉、大招和專屬運球。'), qb);
      const a = el('section'), l = el('ul'), b = el('button', 'go sm', '去練專屬運球'); SIGS.forEach((s, i) => l.append(row(s, i))); b.onclick = () => { ui(); learn(); };
      a.append(el('h3', '', '專屬運球大改版'), el('p', '', `20 個角色換了全新動作，每招都更容易得分。帶球時${one}，或連按兩次${key}，就會用出他自己的招。用過要等五秒，才能再用。`), l, b);
      const s = el('section'), sb = el('button', 'go sm', '去抽卡'); sb.onclick = () => { ui(); gacha(); }; s.append(el('h3', '', '限定角色 RUIKA'), el('p', '', '大招「冰霜大地」會凍住身邊的對手，趁機靠近持球的人按抄截，就能把球拿走。帽T 也換成白配紫。有 RUIKA 就送寒冰籃球，她拿到球就會結冰。輸入兌換碼 NEWYEARRUIKA，可以拿 100 張抽獎券和 2027 代幣。'), sb); const z = el('section'), zb = el('button', 'go sm', '去商店'); zb.onclick = () => { ui(); shop(); }; const sale = G.onSale(G.ICESET[0]), sum = G.ICESET.reduce((n, w) => n + G.cost(w), 0); z.append(el('h3', '', 'RUIKA 冰霜套裝上架'), el('p', '', `冰冠、鏡框、冰翼、戰靴，四件穿齊腳下會出現雪花陣。整套 ${sum} 代幣${sale ? '，首週半價到 1 月 4 日' : ''}，每個角色都能穿。`), zb); B.append(z, s, a, q);
    };
    const badge = () => { const b = $('bNews'); let s = b.querySelector('small'); const on = !!mem.taught && set.news !== ID; if (on && !s) { s = el('small', '', '新'); b.append(s); } if (s) s.hidden = !on; };
    const open = () => { if (set.news !== ID) { set.news = ID; G.store.save(); } draw(); go('news'); $('news').firstElementChild.scrollTop = 0; };
    return { open, badge, draw, auto: () => { if (mem.taught && set.news !== ID) open(); } }; // 還沒玩過的人不要一打開就跳公告
  };
}
