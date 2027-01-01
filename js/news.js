'use strict';
// 公告：首頁的「公告」。要發新公告時改 PAGES。只寫玩家用得到的：有什麼新東西、怎麼用、去哪裡；不寫沒變的數值、測試結果、做法。再把 ID 改一個字，首頁就會再亮一次「新」、打開遊戲時自動跳出來一次
{
  const ID = '0101c';
  const SIGS = [ // 專屬運球：角色、做了會怎樣
    ['echo', '留下一個假的自己，人往另一邊走'],
    ['lane', '假裝傳球，騙對手轉頭'],
    ['sea', '從背後換手，接著傳球會更準'],
    ['storm', '正轉一圈再反轉一圈，把旁邊的人捲開'],
    ['bolt', '左右快切，最多連按三下'],
    ['moon', '往前騙一步，再像在月球上往後飄，落地就投'],
    ['nova', '貼著對手轉過去，近籃框會直接起跳'],
    ['aura', '球往上畫出一道極光，對手抬頭時她已經壓低衝過去'],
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
    const { $, mem, face, secret, unlocked, go, touch, learn, lessons, squad, ui, gacha, shop, prof } = X, set = mem.set;
    const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
    const row = ([id, d], i) => {
      const c = G.char(id), hid = secret(c), m = G.SIG[id], r = el('li'), im = el('b', 'fc', hid ? '？' : null), t = el('div'), h = el('b', '', hid ? '秘密角色' : c.name); if (!hid) setTimeout(() => { im.style.backgroundImage = `url("${face(id)}")`; }, 40 + i * 40);
      if (!hid && !unlocked(c)) h.append(el('small', '', '還沒解鎖')); t.append(h, el('em', '', G.MV[m].n), el('span', '', d)); const k = el('img', 'ic'); k.alt = ''; k.src = G.skillImg(m, 1); r.append(im, t, k); return r;
    };
    // 一張卡：標題、說明、（圖）、（按鈕）
    const card = (h, p, btn, act, pic) => { const c = el('section'); c.append(el('h3', '', h), el('p', '', p)); if (pic) c.append(pic); if (btn) { const b = el('button', 'go sm', btn); b.onclick = act; c.append(b); } return c; };
    const to = f => () => { ui(); f(); };
    const icons = () => { const w = el('div', 'skw'); for (const id of ['lunar', 'charge', 'dragon', 'eclipse', 'rebirth', 'meteor']) { const i = new Image(); i.src = G.skillImg(id, 1); i.alt = ''; w.append(i); } return w; };
    const PAGES = [
      ['最新', () => [
        card('兌換碼 AURAFARMING', '到抽卡頁按「兌換碼」，可以拿 50 張抽獎券和 999 代幣。', '去抽卡', to(gacha)),
        card('AURA 登場', '新的限定角色，有自己的五星演出、大招和專屬運球「極光垂幕」。點上面的「AURA」看介紹。', '去抽卡', to(gacha)),
        card('新的抽卡頁', '左邊選角色，一個人一頁，看得到他本人。', '去抽卡', to(gacha)),
        card('首頁變清爽了', '按鍵收成「球隊、玩法、更多」三類，點進去就找得到。Aegis 已經下架，抽到的人可以繼續用。'),
        ...(touch() ? [card('搖桿可以自己調了', '到設定頁選大小、靈敏度，也能固定在同一個位置。搖桿偶爾卡住的問題也修好了。', '去設定', () => $('bSet').click())] : []),
        card('你有自己的 UID 了', `你的 UID 是 ${G.uid.show(mem.uid)}。在首頁角落和個人頁都看得到。要換手機，先到成就頁複製進度碼，到新手機一打開就輸入，UID 會一起搬過去。`, '去個人頁', to(prof)),
        card('新的個人頁', '看你的對戰紀錄、每個角色的命中率。角色打越多場，熟練度越高，升級就送代幣。', '去個人頁', to(prof)),
        card('又有 8 招大招會動了', 'RUIKA 的巨大冰花、Frost 的雪花、Lava 的火山、Crate 的開山、Ripple 的水滴、Alex 的蓮花、Kevin 的漩渦、Harbor 的帆船。一共 20 招了。'),
        card('技能換上新圖和新名字', '月亮、猛牛、巨鯊，一看就認得。名字也換了，像「蠻牛揚塵」「月照千里」。', '去角色頁', () => $('bTeam').click(), icons()),
        card('投籃和罰球動作更新', '投籃改成單手出手，更像真的球員。'),
        card('新的編隊頁', '可以存三隊，隨時換。也能一鍵排出最強的三個人。', '去編隊', to(squad)),
        card('新的手部裝備', '商店多了護腕、手環和冰鑽手鍊。', '去商店', to(shop))]],
      ['AURA', () => [
        card('限定角色 AURA', '大招「芙蕾雅的誓約」讓全隊投得更準。搶到籃板或蓋到火鍋，祝福會再延長。', '去抽卡', to(gacha)),
        card('專屬運球「極光垂幕」', '球往上畫出一道極光，對手抬頭看時，她壓低從旁邊衝過去。', '去練專屬運球', to(learn)),
        card('兌換碼 AURAFARMING', '到抽卡頁按「兌換碼」，可以拿 50 張抽獎券和 999 代幣。'),
        card('極光籃球', '有 AURA 就送。她拿到球，球就會變成極光。'),
        card('芙蕾雅套裝', '商店有新的極光套裝，每個角色都能穿。', '去商店', to(shop))]],
      ['RUIKA', () => { const sum = G.ICESET.reduce((n, w) => n + G.cost(w), 0); return [
        card('限定角色 RUIKA', '大招「千里霜華」會凍住身邊的對手。趁機靠近持球的人按抄截，就能把球拿走。', '去抽卡', to(gacha)),
        card('兌換碼 NEWYEARRUIKA', '到抽卡頁按「兌換碼」，可以拿 100 張抽獎券和 2027 代幣。'),
        card('冰霜套裝', `冰冠、鏡框、冰翼、戰靴，四件穿齊，腳下會出現雪花陣。整套 ${sum} 代幣${G.onSale(G.ICESET[0]) ? '，首週半價到 1 月 4 日' : ''}，每個角色都能穿。`, '去商店', to(shop)),
        card('寒冰籃球', '有 RUIKA 就送。她拿到球，球就會結冰。')]; }],
      ['操作', () => [
        card('專屬運球', `帶球時${touch() ? '按運球上面那顆鈕' : '按 V'}。用過要等五秒。`, '去練專屬運球', to(learn)),
        card('選灌籃', `衝籃框時${touch() ? '按住投籃鈕再滑' : '按住空白鍵，再按數字鍵 1 到 6'}，自己選怎麼灌。`),
        card('罰球', `按住${touch() ? '投籃鈕' : '空白鍵'}，亮條到綠色時放開。`),
        card('備戰席換人', '先在編隊頁排好，比賽中按暫停就能換。'),
        card('想練習看看', '這些在教學裡都有一堂課。', '去教學', to(lessons))]],
      ['專屬運球', () => { const a = card('每個人都有自己的招', `帶球時${touch() ? '按運球上面那顆鈕' : '按 V '}就會用出來。`, '去練習', to(learn)), l = el('ul'); a.className = 'all'; SIGS.forEach((s, i) => l.append(row(s, i))); a.append(l); return [a]; }]];
    let at = 0;
    const draw = () => {
      const T = $('nwT'), B = $('nwB'); T.textContent = ''; B.textContent = '';
      PAGES.forEach(([n], i) => { const b = el('button', '', n); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === at); b.onclick = () => { if (i === at) return; ui(); at = i; draw(); T.children[i].focus({ preventScroll: true }); }; T.append(b); });
      B.append(...PAGES[at][1]()); B.scrollTop = 0;
    };
    const badge = () => { const b = $('bNews'); let s = b.querySelector('small'); const on = !!mem.taught && set.news !== ID; if (on && !s) { s = el('small', '', '新'); b.append(s); } if (s) s.hidden = !on; };
    const open = () => { if (set.news !== ID) { set.news = ID; G.store.save(); } at = 0; draw(); go('news'); $('nwB').scrollTop = 0; };
    return { open, badge, draw, auto: () => { if (mem.taught && set.news !== ID) open(); } }; // 還沒玩過的人不要一打開就跳公告
  };
}
