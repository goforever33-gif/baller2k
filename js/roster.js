'use strict';
// 角色、對手隊伍、成就。能力都是滿分 100，要微調直接改下面的數字（載入後會除以 10 給比賽程式用，畫面用 G.n100 換回來）：spd 速度、sht 外線、fin 籃下、dnk 灌籃、stl 抄截、big 火鍋與籃板、sta 體力、cs 接球就投
{
  G.STATS = [['spd', '速度'], ['sht', '外線'], ['cs', '接投'], ['fin', '籃下'], ['dnk', '灌籃'], ['stl', '抄截'], ['big', '禁區']];
  // 專長：低位背打、幫隊友製造機會、兩種難投的跳投、運球、很遠的三分。50、60 分左右算普通
  G.SKILLS = [['post', '低位技巧'], ['tac', '戰術配合'], ['fad', '後仰跳投'], ['hdl', '運球'], ['far', '超遠三分']];
  // look：膚色、髮型、髮色、配件
  // sk：技能。e 是比賽中顯示的一句話，side 是什麼時候能用（ball 拿著球、o 進攻、d 防守、any 都可以），T 是持續幾秒，0 表示當下就發動完
  G.ROSTER = [
    { id: 'wave', name: 'Ripple', no: 7, pos: '控球', h: 1.84, spd: 95, sht: 81, cs: 87, fin: 90, dnk: 24, stl: 93, big: 34, sta: 93, trait: 'cross', tn: '很會晃人，上籃會閃開封阻', weak: '個子小，禁區會被欺負', sk: { id: 'quake', n: '一步生漣', e: '晃倒身邊的人', d: '把身邊的防守者全部晃倒，體力補滿，下一球更準', side: 'ball', T: 0, c: '#1fe0d0' }, look: { skin: 1, hair: 'pony', hc: '#1fc4b8', band: 1 } },
    { id: 'aim', name: 'Alex', no: 30, pos: '射手', h: 1.87, spd: 68, sht: 93, cs: 96, fin: 50, dnk: 30, stl: 45, big: 30, sta: 62, trait: 'spot', tn: '接球就投最準，站定出手綠色也比較寬', weak: '防守弱，切入容易失手', sk: { id: 'calm', n: '心如止水', e: '投籃更準', d: '綠色區變寬很多，被干擾也不太怕', side: 'o', T: 7, c: '#7dffb8' }, look: { skin: 0, hair: 'curl', hc: '#3a2a24', band: 0, glass: 1 } },
    { id: 'hill', name: 'Ian', no: 55, pos: '中鋒', h: 2.08, spd: 38, sht: 24, cs: 24, fin: 75, dnk: 80, stl: 28, big: 95, sta: 50, trait: 'wall', tn: '蓋火鍋的範圍比較大', weak: '跑得慢，遠投幾乎沒準頭', sk: { id: 'tower', n: '雲上城牆', e: '更容易蓋火鍋', d: '火鍋範圍和成功率大增', side: 'd', T: 8, c: '#8ad8ff' }, look: { skin: 3, hair: 'flat', hc: '#17120f', band: 0, beard: 1 } },
    { id: 'sea', name: 'Harbor', no: 11, pos: '前鋒', h: 1.95, spd: 73, sht: 78, cs: 80, fin: 73, dnk: 64, stl: 63, big: 60, sta: 73, trait: 'team', tn: '接到傳球馬上投，會更準', weak: '樣樣可以，沒有一項頂尖', sk: { id: 'unite', n: '萬帆同心', e: '全隊投籃更準', d: '全隊投籃都更準，體力補滿', side: 'o', T: 9, c: '#ffd24a' }, look: { skin: 2, hair: 'fade', hc: '#221a18', band: 1 } },
    { id: 'pud', name: 'Tofu', no: 3, pos: '鎖人', h: 1.86, spd: 93, sht: 68, cs: 73, fin: 71, dnk: 38, stl: 97, big: 44, sta: 85, trait: 'thief', tn: '抄截失手也不太會犯規', weak: '進攻火力普通', sk: { id: 'sticky', n: '如影隨形', e: '超會抄球', d: '抄截大增，不會犯規', side: 'd', T: 7, c: '#e9e2d2' }, look: { skin: 1, hair: 'bun', hc: '#e9e2d2', band: 0 } },
    { id: 'box', name: 'Crate', no: 88, pos: '內線', h: 2.01, spd: 44, sht: 33, cs: 34, fin: 85, dnk: 70, stl: 30, big: 70, sta: 60, trait: 'bull', tn: '不怕碰撞，頂著人也能切進去', weak: '外線不行，腳步慢', sk: { id: 'dozer', n: '山河開道', e: '撞倒擋路的人', d: '撞倒擋路的人，上籃不怕干擾', side: 'o', T: 7, c: '#ffb43a' }, look: { skin: 2, hair: 'bald', hc: '#1a1414', band: 1, beard: 1 } },
    { id: 'luke', name: 'Luke', no: 8, pos: '中投手', h: 1.92, spd: 76, sht: 73, cs: 78, fin: 82, dnk: 58, stl: 60, big: 46, sta: 71, trait: 'mid', tn: '三分線裡面的跳投特別準，綠色也比較寬', weak: '三分只有普通準，搶籃板比較吃虧', sk: { id: 'sky', n: '九霄飛虹', e: '跳投蓋不到', d: '球拋得超高，跳投完全蓋不到，被貼身也不太受影響', side: 'o', T: 7, c: '#5ad0ff' }, look: { skin: 0, hair: 'part', hc: '#8a5a2c', band: 0 } },
    { id: 'naes', name: 'Naes', no: 18, pos: '攔截手', h: 1.9, spd: 84, sht: 64, cs: 64, fin: 64, dnk: 40, stl: 84, big: 38, sta: 74, trait: 'read', tn: '會看穿傳球，攔截傳球的範圍特別大', weak: '籃下守不住，也搶不到籃板', sk: { id: 'count', n: '殘燭四刻', e: '對手只剩 4 秒進攻', d: '防守時用，對手的進攻時間馬上只剩 4 秒', side: 'd', T: 0, c: '#ff5a5a' }, look: { skin: 1, hair: 'split', hc: '#17141f', hc2: '#f2f0ff', band: 0 } },
    { id: 'kevin', name: 'Kevin', no: 44, pos: '擋人王', h: 2.05, spd: 58, sht: 58, cs: 70, fin: 83, dnk: 74, stl: 38, big: 78, sta: 61, trait: 'pick', tn: '幫隊友擋人特別扎實，擋完切進去也更會得分', weak: '腳步慢，很難抄到球', sk: { id: 'haul', m: ['dozer', 'pull'], n: '四海歸淵', e: '撞開對手，球都飛過來', d: '撞倒擋路的人，籃板球和地上的球也會飛向他', side: 'any', T: 6, c: '#7ae05a' }, look: { skin: 2, hair: 'corn', hc: '#1c1412', band: 1, beard: 1 } },
    { id: 'bolt', name: 'Zip', no: 0, pos: '快攻', h: 1.85, spd: 100, sht: 60, cs: 48, fin: 91, dnk: 78, stl: 88, big: 24, sta: 77, trait: 'slip', tn: '全場最快，起跳後會閃身，很難被蓋', weak: '籃板和火鍋都搶不過人', sk: { id: 'flash', n: '驚雷一瞬', e: '跑超快', d: '速度大增，衝刺不耗體力', side: 'any', T: 5, c: '#ffe04a' }, ach: 'steal', look: { skin: 3, hair: 'mohawk', hc: '#ffe04a', band: 0 } },
    { id: 'moon', name: 'Luna', no: 24, pos: '神射手', h: 1.9, spd: 65, sht: 98, cs: 95, fin: 58, dnk: 33, stl: 50, big: 40, sta: 63, trait: 'deep', tn: '離三分線很遠也投得準', weak: '禁區得分和對抗偏弱', sk: { id: 'lunar', n: '月照千里', e: '超遠也投得準', d: '再遠都準，干擾減半', side: 'o', T: 7, c: '#cfd6ff' }, ach: 'three', look: { skin: 0, hair: 'long', hc: '#cfd6ff', band: 1 } },
    { id: 'lava', name: 'Lava', no: 33, pos: '灌籃手', h: 1.99, spd: 80, sht: 30, cs: 30, fin: 94, dnk: 96, stl: 48, big: 74, sta: 66, trait: 'fly', tn: '起跳距離遠，有人擋也敢灌', weak: '遠投不準', sk: { id: 'erupt', n: '熔岩天降', e: '有人擋也灌得進', d: '起跳更遠，有人擋也灌得進', side: 'o', T: 7, c: '#ff5a2a' }, ach: 'dunk', look: { skin: 3, hair: 'dread', hc: '#c8321e', band: 0 } },
    { id: 'lamp', name: 'Beacon', no: 99, pos: '守護神', h: 2.16, spd: 30, sht: 35, cs: 38, fin: 76, dnk: 82, stl: 20, big: 99, sta: 53, trait: 'wall', tn: '全場最高，蓋火鍋範圍大', weak: '轉身和回防都慢', sk: { id: 'beam', n: '孤燈照海', e: '干擾對手投籃', d: '靠近他的對手投籃都受干擾', side: 'd', T: 8, c: '#fff4b0' }, ach: 'block', look: { skin: 1, hair: 'short', hc: '#f4f4ff', band: 1 } },
    { id: 'lane', name: 'Alley', no: 5, pos: '指揮官', h: 1.9, spd: 87, sht: 90, cs: 93, fin: 80, dnk: 44, stl: 86, big: 50, sta: 92, trait: 'eye', tn: '傳球又快又難抄，隊友接球更準', weak: '灌籃和火鍋不行', sk: { id: 'hawk', n: '鷹瞰長空', e: '傳球抄不到', d: '傳球抄不到，接球的隊友更準', side: 'o', T: 8, c: '#8affc4' }, ach: 'win3', look: { skin: 2, hair: 'cap', hc: '#6a6f78', band: 0, beard: 1 } },
    { id: 'storm', name: 'Typhoon', no: 1, pos: '全能', h: 1.98, spd: 81, sht: 70, cs: 68, fin: 87, dnk: 90, stl: 73, big: 67, sta: 24, trait: 'hot', tn: '連進兩球手感就發燙', weak: '體力差，衝刺兩下就沒力', sk: { id: 'gale', n: '風捲殘雲', e: '吹倒身邊的人', d: '把身邊對手捲起來摔倒，手感馬上發燙', side: 'any', T: 0, c: '#4ae0ff' }, ach: 'hard', look: { skin: 2, hair: 'spike', hc: '#4ae0ff', band: 1 } },
    { id: 'frost', name: 'Frost', no: 32, pos: '冰封手', h: 2.0, spd: 63, sht: 54, cs: 60, fin: 77, dnk: 72, stl: 80, big: 80, sta: 64, trait: 'chill', tn: '被他貼住的持球者會變慢', weak: '自己拿球單打不強', sk: { id: 'freeze', n: '萬籟冰封', e: '對手全部變慢', d: '對手全隊都變慢，衝不起來', side: 'd', T: 4.5, c: '#9ae8ff' }, ach: 'ice', look: { skin: 0, hair: 'short', hc: '#bfeaff', band: 1, beard: 1 } },
    { id: 'magnet', name: 'Magnet', no: 14, pos: '籃板王', h: 2.06, spd: 60, sht: 40, cs: 44, fin: 86, dnk: 85, stl: 43, big: 96, sta: 70, trait: 'board', tn: '搶籃板的範圍比別人大一圈', weak: '外線不準，抄截也不行', sk: { id: 'pull', n: '萬有歸心', e: '沒人拿的球都飛過來', d: '籃板球和地上的球會自己飛向他', side: 'any', T: 9, c: '#ff5a7a' }, ach: 'board', look: { skin: 3, hair: 'flat', hc: '#c81e3c', band: 1 } },
    { id: 'echo', name: 'Echo', no: 21, pos: '節拍師', h: 1.89, spd: 88, sht: 86, cs: 88, fin: 70, dnk: 35, stl: 76, big: 42, sta: 90, trait: 'amp', tn: '他助攻時，隊友也會跟著集氣', weak: '個子小，籃下守不住', sk: { id: 'echo', n: '空谷迴響', e: '隊友的氣一起補', d: '兩個隊友的氣都加六成，全隊短時間投得更準', side: 'o', T: 0, c: '#ff9af0' }, ach: 'dish', look: { skin: 1, hair: 'curl', hc: '#ff7ae0', band: 1 } },
    // 隱藏成就的獎勵
    { id: 'fury', name: 'Boyce', no: 20, pos: '破壞王', h: 1.98, spd: 75, sht: 50, cs: 58, fin: 92, dnk: 92, stl: 58, big: 63, sta: 65, trait: 'force', tn: '被貼身也照樣得分，在籃下特別有用', weak: '外線普通，傳出去才有空檔', sk: { id: 'rage', m: ['dozer', 'erupt'], n: '赤焰崩山', e: '誰擋都撞開再灌', d: '撞倒擋路的人，有人擋也灌得進', side: 'o', T: 5, c: '#ff4a3a' }, ach: 'god', look: { skin: 3, hair: 'mohawk', hc: '#ff3b2a', band: 0, beard: 1 } },
    { id: 'dagger', name: 'Dagger', no: 4, pos: '快手', h: 1.88, spd: 94, sht: 87, cs: 90, fin: 81, dnk: 48, stl: 99, big: 48, sta: 78, trait: 'hands', tn: '手特別長，站遠一點也抄得到', weak: '個子不高，籃下守不住', sk: { id: 'blade', m: ['sticky', 'flash'], n: '一刃驚鴻', e: '跑超快又超會抄球', d: '速度和抄截大增，不會犯規', side: 'd', T: 6, c: '#c58aff' }, ach: 'knife', look: { skin: 1, hair: 'short', hc: '#2a2a3a', band: 1, mask: '#23233a' } },
    { id: 'fort', name: 'Diego', no: 50, pos: '門神', h: 2.11, spd: 50, sht: 38, cs: 40, fin: 78, dnk: 83, stl: 40, big: 97, sta: 80, trait: 'wall', tn: '火鍋範圍大，體力又好，能守整場', weak: '外線沒有威脅', sk: { id: 'gate', m: ['tower', 'beam'], n: '千關不開', e: '籃下關門，誰都別想進', d: '火鍋大增，靠近他的對手投籃都受干擾', side: 'd', T: 7, c: '#ffc23a' }, ach: 'gate', look: { skin: 2, hair: 'afro', hc: '#2a1a14', band: 1 } },
    { id: 'phoe', name: 'Phoenix', no: 13, pos: '逆轉王', h: 1.96, spd: 83, sht: 95, cs: 100, fin: 91, dnk: 76, stl: 72, big: 58, sta: 67, trait: 'clutch', tn: '比分落後時，怎麼投都更準', weak: '領先時就沒那麼可怕', sk: { id: 'rebirth', m: ['calm', 'lunar'], n: '涅槃長歌', e: '怎麼投都準', d: '再遠都準，綠色區變寬，全隊體力補滿', side: 'o', T: 6, c: '#ff9a2a' }, ach: 'back', look: { skin: 0, hair: 'long', hc: '#ff7a1a', band: 0 } },
    { id: 'comet', name: 'Comet', no: 77, pos: '飛人', h: 1.98, spd: 92, sht: 48, cs: 50, fin: 93, dnk: 99, stl: 68, big: 65, sta: 58, trait: 'fly', tn: '空接第一選擇，起跳距離遠又快', weak: '遠投不準，體力普通', sk: { id: 'meteor', m: ['flash', 'erupt'], n: '星墜長空', e: '超快衝刺，超遠起飛', d: '速度大增，很遠就能起跳灌籃', side: 'o', T: 5, c: '#7ae8ff' }, ach: 'air', look: { skin: 2, hair: 'dread', hc: '#7ae8ff', band: 1 } },
    { id: 'ecl', name: 'Eclipse', no: 66, pos: '魔王', h: 2.03, spd: 70, sht: 83, cs: 81, fin: 88, dnk: 86, stl: 82, big: 88, sta: 34, trait: 'dark', tn: '被他貼住的人，投籃特別不準', weak: '體力差，要省著衝', sk: { id: 'eclipse', m: ['beam', 'tower'], n: '長日將盡', e: '對手沒力又投不準', d: '吸走對手的體力和一半的氣，還會干擾投籃', side: 'd', T: 6, c: '#b06aff' }, ach: 'boss', look: { skin: 0, hair: 'crown', hc: '#15121f', band: 0 } },
    { id: 'phantom', name: 'Phantom', no: 9, pos: '幻影', h: 1.92, spd: 96, sht: 75, cs: 75, fin: 96, dnk: 88, stl: 100, big: 64, sta: 68, trait: 'sneak', tn: '抄到球後會突然加速，追不到', weak: '體力不多，籃板搶不過高個子', sk: { id: 'blink', n: '一念千里', e: '一瞬間穿過防守', d: '瞬間移動三公尺，推哪邊就往哪邊，不推就往籃框。之後 2 秒投籃更準', side: 'ball', T: 0, c: '#8a7aff' }, ach: 'triple', look: { skin: 1, hair: 'spike', hc: '#e8e4ff', band: 0, mask: '#17122e' } },
    { id: 'chrono', name: 'Chrono', no: 12, pos: '時間王', h: 1.97, spd: 78, sht: 92, cs: 92, fin: 72, dnk: 50, stl: 70, big: 61, sta: 75, trait: 'buzzer', tn: '進攻時間剩不到四秒時，投籃特別準', weak: '灌籃普通，切入不夠快', sk: { id: 'stop', n: '剎那永恆', e: '對手全部定住', d: '對手全隊定住快兩秒，不能跳也不能抄', side: 'o', T: 1.8, c: '#ffd87a' }, ach: 'clock', look: { skin: 2, hair: 'fade', hc: '#d8c08a', band: 1, glass: 1 } },
    { id: 'nova', name: 'Nova', no: 10, pos: '傳說', h: 2.04, spd: 72, sht: 85, cs: 85, fin: 93, dnk: 93, stl: 65, big: 84, sta: 55, trait: 'star', tn: '集氣比所有人都快', weak: '抄截普通，體力也不多', sk: { id: 'nova', n: '萬星齊燃', e: '全隊手感發燙', d: '全隊手感馬上發燙，體力補滿', side: 'o', T: 0, c: '#fff0a0' }, ach: 'legend', look: { skin: 2, hair: 'crown', hc: '#fff0c0', band: 0 } }
  ];
  // 限定五星：只能抽卡拿到，沒有成就可以解鎖
  G.ROSTER.push(
    { id: 'draco', name: 'Shark', no: 6, pos: '鯊王', h: 2.0, spd: 85, sht: 88, cs: 82, fin: 95, dnk: 97, stl: 75, big: 68, sta: 83, trait: 'force', tn: '內外都能打，被貼身也照樣得分', weak: '防守不錯，但沒有守人的專長', sk: { id: 'dragon', m: ['erupt', 'lunar', 'dozer'], n: '滄海王臨', e: '怎麼打都進', d: '撞倒擋路的人，再遠都投得準，有人擋也灌得進', side: 'o', T: 7, c: '#2a86ff', fx: ['發動時體力補滿', '起跳灌籃的距離多 1 公尺', '灌籃不怕干擾，命中率最高 97%', '被蓋火鍋的機率只剩四分之一', '撞倒擋路的人，再遠都投得準，受到的干擾剩不到兩成'] }, tx: '平常受到的干擾少四成，投三分時少一成半', lim: 1, look: { skin: 1, hair: 'fade', hc: '#123a86', band: 1, dorsal: '#5f86ae' } },
    { id: 'aegis', off: 1 /* 2027-01 下架：抽不到、選擇卡也換不到，已經有的照用 */, name: 'Aegis', no: 98, pos: '神盾', h: 2.09, spd: 90, sht: 82, cs: 86, fin: 94, dnk: 95, stl: 96, big: 100, sta: 88, trait: 'dark', tn: '被他貼住的人，投籃特別不準', weak: '自己拿球遠投只有普通準', sk: { id: 'aegis', m: ['tower', 'beam', 'sticky'], n: '天穹聖域', e: '誰都別想得分', d: '火鍋和抄截大增，靠近他的對手投籃都受干擾', side: 'd', T: 7, c: '#5ad8ff', fx: ['蓋火鍋成功率變 1.5 倍，範圍多 30 公分', '3.4 公尺內的對手投籃，至少受到六成干擾', '抄截距離多 24 公分，而且不會犯規', '跑步快 8%'] }, tx: '平常貼身防守的干擾就強 25%', lim: 1, look: { skin: 2, hair: 'long', hc: '#e8f4ff', band: 1, horn: '#5ad8ff', fin: 1 } },
    // 聖誕限定：只有 12 月 1 日到 1 月 6 日抽得到，抽到的一直可以用。日期在下面的 G.xmas
    { id: 'noel', name: '聖誕 Boyce', no: 25, pos: '送禮王', h: 1.98, spd: 91, sht: 80, cs: 83, fin: 100, dnk: 100, stl: 78, big: 90, sta: 95, trait: 'force', tn: '被貼身也照樣得分，籃下特別強', weak: '抄截普通，防守端沒有招', sk: { id: 'gift', m: ['dozer', 'erupt'], n: '雪夜贈禮', e: '撞開再灌，全隊補滿體力', d: '撞倒擋路的人，有人擋也灌得進，全隊體力補滿', side: 'o', T: 6, c: '#ff3b4e', fx: ['發動時全隊體力補滿，自己手感發燙', '撞倒擋路的人', '有人擋也灌得進'] }, tx: '平常受到的干擾少四成，投三分時少一成半', lim: 1, season: 1, look: { skin: 3, hair: 'fade', hc: '#ff3b2a', band: 1, beard: 1, santa: 1 } },
    // 限定角色：模型在 luna3d.js（動漫風，見 anime.js），登場動畫在 ruika.js，寒冰籃球在 iceball.js
    { id: 'ruika', name: 'RUIKA', no: 19, pos: '冰霜女王', h: 1.9, spd: 100, sht: 100, cs: 100, fin: 100, dnk: 30, stl: 100, big: 60, sta: 100, fast: 1.25, trait: 'eye', tn: '集氣特別快，傳球難抄，隊友接球更準', weak: '禁區對抗普通，也不太會灌籃', sk: { id: 'glacier', n: '千里霜華', e: '凍住附近的對手', d: '凍住附近的對手 1.2 秒，趁機靠近持球的人，按抄截就能把球拿走', side: 'any', T: 1.2, c: '#8fdcff' }, lim: 1, look: { skin: 0, hair: 'long', hc: '#cdd2ff', band: 1, ani: 'luna', vh: 1.947, leg: 1, sk: '#ffeee4', top: '#eef1fb', ac: '#7b55d9', eye: ['#33268a', '#7f74ff', '#d6ccff'], brow: '#8a90c0' } },
    // 限定角色：模型在 aura3d.js，登場動畫在 aura.js，極光籃球在 aurora.js。hg 是頭髮的漸層（頭頂、中間、髮尾）
    { id: 'aura', name: 'AURA', no: 2, pos: '極光', h: 1.98, spd: 80, sht: 90, cs: 90, fin: 100, dnk: 80, stl: 70, big: 90, sta: 90, trait: 'board', tn: '搶籃板的範圍比別人大一圈', weak: '抄截普通，傳球也沒有加成', sk: { id: 'aurora', m: ['pull', 'tower'], n: '芙蕾雅的誓約', e: '全隊祝福，搶板火鍋再續', d: '全隊投籃更準、比較不怕干擾；籃板會飛向她，搶到板或蓋到火鍋就再續祝福', side: 'any', T: 7, c: '#5ff0d0', fx: ['籃板球和地上的球會自己飛向她', '蓋火鍋成功率變 1.5 倍，範圍多 30 公分', '搶到籃板或蓋到火鍋，祝福再續 6 秒', '發動時全隊得到 4 秒祝福：投籃命中多一成二，受到的干擾少四成五'] }, tx: '大約多 16 公分', lim: 1, look: { skin: 0, hair: 'long', hc: '#5fe0d0', band: 1, ani: 'aura', vh: 2.044, shw: .014, sk: '#feeae2', top: '#1a2050', ac: '#5ff0d0', lit: 1.16, tl: ['襯衫', '夜空'], hg: ['#a8ffe6', '#35c9d6', '#8a5cf0'], eye: ['#1c4f9a', '#4aa0f0', '#c8e8ff'], brow: '#2f8f9a' } }
  );
  // 下期預告：只在抽卡頁看得到圖和登場動畫，抽不到，也不算在角色裡。圖放在 art/，at 是「亮相」在第幾秒
  G.SOON = [
  ];
  {
    const V = { wave: [28, 88, 58, 94, 66], aim: [20, 65, 68, 50, 84], hill: [83, 51, 30, 24, 10], sea: [63, 83, 61, 63, 55], pud: [33, 73, 48, 78, 45], box: [90, 53, 40, 30, 12], luke: [60, 63, 90, 60, 48], naes: [30, 70, 56, 75, 43], kevin: [70, 90, 54, 33, 38], bolt: [24, 54, 38, 95, 40],
      moon: [31, 64, 88, 54, 100], lava: [68, 40, 33, 65, 16], lamp: [87, 50, 43, 14, 14], lane: [37, 98, 67, 93, 78], storm: [66, 57, 70, 83, 50], frost: [78, 62, 52, 44, 34], magnet: [86, 61, 35, 38, 20], echo: [34, 95, 64, 91, 70], fury: [80, 48, 60, 70, 30], dagger: [35, 66, 65, 88, 68],
      fort: [85, 60, 45, 35, 18], phoe: [62, 68, 95, 80, 88], comet: [54, 64, 50, 85, 28], ecl: [93, 55, 80, 68, 62], phantom: [38, 58, 74, 98, 53], chrono: [65, 85, 85, 73, 80], nova: [82, 78, 83, 72, 64], draco: [81, 67, 93, 90, 96], aegis: [88, 80, 63, 58, 60], noel: [95, 75, 78, 76, 58], ruika: [40, 100, 70, 90, 90], aura: [80, 70, 70, 60, 60] };
    for (const c of G.ROSTER) for (const [k] of [...G.STATS, ['sta']]) c[k] /= 10; G.n100 = v => Math.round(v * 10);
    const n = v => Math.max(10, Math.min(100, Math.round(v * 10))); /* 沒列在表上的新角色，先用原本的能力算 */ for (const c of G.ROSTER) { const v = V[c.id] || [n(c.big * .6 + c.fin * .4), n((c.cs + c.spd) / 2), n(c.sht * .8), n(c.spd * .7 + c.stl * .2), n(c.sht * 1.3 - 4)]; G.SKILLS.forEach(([k], i) => c[k] = v[i] / 10); }
  }
  G.xmas = () => { const d = new Date(), m = d.getMonth(); return m === 11 || m === 0 && d.getDate() <= 6; };
  G.live = c => !!c.lim && !c.off && (!c.season || G.xmas()); // 現在抽得到的限定角色
  // 星級：隱藏成就的九隻和限定角色是五星，一般成就的是四星，一開始就有的是三星
  { const S = { 5: 'fury dagger fort phoe comet ecl phantom chrono nova draco aegis noel ruika aura', 4: 'bolt moon lava lamp lane storm frost magnet echo' }; for (const c of G.ROSTER) c.star = S[5].split(' ').includes(c.id) ? 5 : S[4].split(' ').includes(c.id) ? 4 : 3; }
  // 稱號：抽到登場時只秀這個
  { const N = { fury: '狂暴戰神', dagger: '暗夜刺客', fort: '鋼鐵門神', phoe: '烈焰不死鳥', comet: '星際飛人', ecl: '暗黑魔王', phantom: '鬼魅暗影', chrono: '時空主宰', nova: '傳說新星', draco: '深海鯊王', aegis: '絕對神盾', ruika: '冰霜女王', aura: '極光女神', bolt: '雷霆閃電', moon: '月光狙擊手', lava: '熔岩暴君', lamp: '不滅燈塔', lane: '鷹眼軍師', storm: '暴風之子', frost: '極地冰魂', magnet: '磁力霸主', echo: '節奏大師', wave: '漣漪舞者', aim: '冷血射手', hill: '移動高牆', sea: '海港隊長', pud: '貼身獵人', box: '重裝戰車', luke: '高空砲手', naes: '讀心獵手', kevin: '鐵血護衛' }; for (const c of G.ROSTER) c.ttl = N[c.id] || c.pos; }
  // 籃球位置，看身高和打法分的
  G.PS = { PG: '控球後衛', SG: '得分後衛', SF: '小前鋒', PF: '大前鋒', C: '中鋒' };
  { const P = { PG: 'wave pud bolt lane echo dagger ruika', SG: 'aim luke naes moon phoe phantom', SF: 'sea lava storm fury comet chrono draco noel', PF: 'box kevin frost ecl nova aura', C: 'hill lamp magnet fort aegis' }; for (const c of G.ROSTER) c.ps = Object.keys(P).find(k => P[k].split(' ').includes(c.id)); }
  // 升級：抽到重複的就升一級，最多五級。三星一級加 20 點，四星五星加 10 點；先加強項，單項最高 100
  G.MAXLV = 5; G.UPN = { 3: 2, 4: 1, 5: 1 }; G.UPC = { 3: [1, 2, 3, 4, 5], 4: [1, 1, 1, 1, 1], 5: [1, 1, 1, 1, 1] }; // UPN 是升一級加幾點能力，UPC 是升到 1、2、3、4、5 級各要幾張重複（三星太常出現，所以越後面要越多張）
  // 滿級補強：能力總和不到 FLOOR 就補到那個數字；三星滿級集氣再快 FAST 倍
  G.FLOOR = { 3: 65, 4: 65, 5: 0 }; /* 電腦對打試出來的：三星滿級對一般五星 1 級約五成 */ G.FAST = 1.2; G.sum = c => [...G.STATS, ['sta']].reduce((a, [k]) => a + c[k], 0);
  { const memo = {}; G.up = (c, lv) => { lv = Math.max(0, Math.min(G.MAXLV, lv | 0)); if (!lv) return c; const key = c.id + lv; if (memo[key]) return memo[key]; const add = {}, o = Object.assign({}, c, { lv, add }); const top = lv === G.MAXLV; if (top && c.star === 3) o.fast = G.FAST; for (let n = Math.max(lv * G.UPN[c.star], top ? G.FLOOR[c.star] - G.sum(c) : 0); n > .01;) { let b = '', bv = -99; for (const [k] of [...G.STATS, ['sta']]) { const a = add[k] || 0, v = c[k] - 2 * a; if (c[k] + a < 9.99 && v > bv) { b = k; bv = v; } } if (!b) break; const d = Math.min(1, n, 10 - c[b] - (add[b] || 0)); /* 加到 100 就換下一項，多的不浪費 */ add[b] = (add[b] || 0) + d; n -= d; } for (let n = lv; n > 0; n--) { /* 專長每級也加 1，從最強的開始 */ const s = G.SKILLS.filter(([k]) => c[k] + (add[k] || 0) < 9.99).sort((x, y) => c[y[0]] - 2 * (add[y[0]] || 0) - c[x[0]] + 2 * (add[x[0]] || 0))[0]; if (!s) break; add[s[0]] = Math.min(10 - c[s[0]], (add[s[0]] || 0) + 1); } for (const k in add) o[k] = c[k] + add[k]; return memo[key] = o; }; }
  G.char = id => G.ROSTER.find(c => c.id === id) || G.ROSTER[0];
  G.STARTERS = ['wave', 'aim', 'hill'];

  // 每種難度各有一隊對手
  G.TEAMS = [
    { name: '椰子隊', c1: '#1fa85a', c2: '#ffe45a', ids: ['lane', 'pud', 'box'], bench: ['aim', 'kevin', 'hill'] },
    { name: '夜航隊', c1: '#2358e8', c2: '#5ff0ff', ids: ['pud', 'sea', 'box'], bench: ['luke', 'moon', 'naes'] },
    { name: '霓虹隊', c1: '#8a1fd8', c2: '#ff5ad0', ids: ['bolt', 'moon', 'lamp'], bench: ['echo', 'magnet', 'frost'] },
    { name: '日蝕隊', c1: '#2b2442', c2: '#ffb02a', ids: ['dagger', 'phoe', 'ecl'], bench: ['storm', 'fury', 'comet'] },
    { name: '銀河隊', c1: '#0c4a7a', c2: '#fff0a0', ids: ['phantom', 'chrono', 'nova'], bench: ['ecl', 'phoe', 'dagger'] }
  ];
  G.HOME = { name: '落日隊', c1: '#ff4a2a', c2: '#ffd23a' };
  // 隊服：八種花紋、八種配色，自由搭。kit = [花紋, 配色]
  G.KITS = ['經典', '細條紋', '橫條', '斜切', '閃電', '漸層', '碎片', '雙色拼接'];
  G.PALS = [['落日', '#ff4a2a', '#ffd23a'], ['海風', '#0f9fb4', '#f4fbff'], ['檸檬', '#ffc21a', '#2a1a5a'], ['櫻花', '#f0508f', '#fff0f6'], ['寶藍', '#2358e8', '#ffb02a'], ['葡萄', '#7a2fe0', '#a8ff5a'], ['雪白', '#eef1fa', '#ff3d6e'], ['暗夜', '#1c1a30', '#ff3d9a']];
  G.TEAMS.forEach((t, i) => { t.st = [2, 4, 6, 5, 6][i]; });
  G.okLen = n => n === 11 || n === 3 ? n : 21; G.rule = n => n === 3 ? '打三分鐘，分數高的贏' : `先到 ${n} 分的贏`; // 3 = 三分鐘計時賽
  G.okKit = k => Array.isArray(k) && k.length === 2 && Number.isInteger(k[0]) && k[0] >= 0 && k[0] < G.KITS.length && Number.isInteger(k[1]) && k[1] >= 0 && k[1] < G.PALS.length ? [k[0], k[1]] : [0, 0];
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); G.bright = c => { const [r, g, b] = rgb(c); return r * .3 + g * .59 + b * .11 > 165; };
  // ui 是記分板和字幕用的底色，上面要放白字，所以太亮的隊服改用第二色
  const col = t => Object.assign({}, t, { st: t.st || 0, ui: G.bright(t.c1) && !G.bright(t.c2) ? t.c2 : t.c1 });
  G.kitCol = k => { const [s, c] = G.okKit(k), p = G.PALS[c]; return col({ name: G.HOME.name, c1: p[1], c2: p[2], st: s }); };
  // 兩隊顏色太像時，後面那隊換一套：先試備用色，再不行就穿白的
  const near = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(...x.map((v, i) => v - y[i])) < 125; };
  G.pairCols = (a, b, alt) => { a = col(a); for (const t of [b, alt && Object.assign({}, b, { c1: alt.c1, c2: alt.c2 }), Object.assign({}, b, { c1: '#eef1fa', c2: b.c1 }), Object.assign({}, b, { c1: '#2358e8', c2: '#5ff0ff' })]) if (t && !near(a.c1, t.c1)) { const q = col(t); if (near(a.ui, q.ui)) q.ui = [q.c1, q.c2, '#59607e', '#3a3358', '#c22a4a'].find(c => !G.bright(c) && !near(a.ui, c)) || q.ui; return [a, q]; } return [a, col(b)]; };
  G.DIFFS = ['簡單', '普通', '困難', '魔王', '傳說'];

  // 高階選擇卡：每個人一張，這六個裡面選一個直接解鎖
  G.CARD = ['bolt', 'moon', 'lava', 'lamp', 'lane', 'storm'];
  // 成就：how 傳回 [目前, 目標]。coin 是解開時送的代幣。s 是終身統計，b 是單場最佳
  G.ACHS = [
    { id: 'steal', coin: 60, name: '順手牽羊', d: '單場抄截 2 次', get: 'bolt', how: s => [s.b.stl, 2] },
    { id: 'three', coin: 80, name: '外海長射', d: '單場投進 4 顆三分', get: 'moon', how: s => [s.b.tpm, 4] },
    { id: 'dunk', coin: 80, name: '籃框警報', d: '累計灌籃 8 次', get: 'lava', how: s => [s.t.dnk, 8] },
    { id: 'block', coin: 80, name: '此路不通', d: '累計蓋火鍋 10 次', get: 'lamp', how: s => [s.t.blk, 10] },
    { id: 'win3', coin: 80, name: '地頭蛇', d: '在普通以上贏 3 場', get: 'lane', how: s => [s.t.winN, 3] },
    { id: 'hard', coin: 120, name: '霓虹之王', d: '在困難贏 1 場', get: 'storm', how: s => [s.t.winH, 1] },
    { id: 'board', coin: 80, name: '籃板怪獸', d: '累計搶籃板 30 個', get: 'magnet', how: s => [s.t.reb, 30] },
    { id: 'dish', coin: 80, name: '好球給你', d: '累計助攻 20 次', get: 'echo', how: s => [s.t.ast, 20] },
    { id: 'ice', coin: 200, name: '冷血殺手', d: '在困難以上贏 3 場', get: 'frost', how: s => [s.t.winH, 3] },
    // 隱藏成就：達成前只看得到名字。live 是比賽中就能跳出來的
    { id: 'god', hid: 1, coin: 200, name: '佛擋殺佛', d: '單場用同一個角色拿 20 分', get: 'fury', how: s => [s.b.top, 20], live: m => m.top >= 20 },
    { id: 'knife', hid: 1, coin: 120, name: '飛刀快手', d: '單場全隊加起來抄截 4 次', get: 'dagger', how: s => [Math.max(s.b.tstl, s.b.stl), 4], live: m => m.tstl >= 4 },
    { id: 'gate', hid: 1, coin: 150, name: '一夫當關', d: '單場蓋火鍋 5 次', get: 'fort', how: s => [s.b.blk, 5], live: m => m.blk >= 5 },
    { id: 'air', hid: 1, coin: 200, name: '天外飛仙', d: '單場空接灌進 3 次', get: 'comet', how: s => [s.b.oop, 3], live: m => m.oop >= 3 },
    { id: 'back', hid: 1, coin: 150, name: '絕地大反攻', d: '普通以上，落後 6 分還逆轉贏球', get: 'phoe', how: s => [s.b.back, 6] },
    { id: 'boss', hid: 1, coin: 300, name: '日蝕終結者', d: '在魔王難度贏 1 場', get: 'ecl', how: s => [s.t.winB, 1] },
    { id: 'triple', hid: 1, coin: 200, name: '無所不在', d: '單場自己拿到 10 分、4 籃板、3 助攻', get: 'phantom', how: s => [s.b.tri, 1], live: m => m.tri >= 1 },
    { id: 'clock', hid: 1, coin: 200, name: '最後一秒', d: '單場在進攻時間剩 4 秒內出手，投進 2 球', get: 'chrono', how: s => [s.b.buz, 2], live: m => m.buz >= 2 },
    { id: 'legend', hid: 1, coin: 500, name: '超越傳說', d: '在傳說難度贏 1 場', get: 'nova', how: s => [s.t.winL, 1] }
  ];
  // 史詩選擇卡：解開「冷血殺手」送一張，隱藏成就的角色裡選一個直接解鎖
  G.EPIC = G.ACHS.filter(a => a.hid).map(a => a.get); G.EPICBY = 'ice';
  G.blankStats = () => ({ t: { pts: 0, dnk: 0, blk: 0, stl: 0, reb: 0, tpm: 0, ast: 0, win: 0, winN: 0, winH: 0, winB: 0, winL: 0, games: 0 }, b: { pts: 0, top: 0, stl: 0, tstl: 0, tpm: 0, blk: 0, dnk: 0, oop: 0, back: 0, tri: 0, buz: 0 } });
}
