'use strict';
// 技能圖：事先算好的圖檔放在 art/sk。每個技能兩張：大張給角色頁，_h 給比賽按鈕（靠得更近、字小也看得懂）。隊服花紋的小圖也在這裡畫。
{
  const KP = [
    (a, b) => `<path d="M12 22h7v28h-7zM41 22h7v28h-7zM10 56h5v20h-5zM45 56h5v20h-5z" fill="${b}"/>`, (a, b) => [14, 20, 26, 32, 38, 44].map(x => `<path d="M${x} 0V80" stroke="${b}" stroke-width="1.800"/>`).join(''),
    (a, b) => `<path d="M0 32H60V45H0zM0 67H60V73H0z" fill="${b}"/><path d="M0 36.500H60V40.500H0z" fill="${a}"/>`, (a, b) => `<path d="M0 46L60 24V52H0zM0 74L60 58V80H0z" fill="#000" opacity=".5"/><path d="M0 46L60 24M0 74L60 58" stroke="${b}" stroke-width="4"/>`,
    (a, b) => `<path d="M8 46l6-10 6 10 6-10 6 10 6-10 6 10 6-10 6 10v8H8z" fill="#000" opacity=".5"/><path d="M8 46l6-10 6 10 6-10 6 10 6-10 6 10 6-10 6 10M8 73l6-7 6 7 6-7 6 7 6-7 6 7 6-7" fill="none" stroke="${b}" stroke-width="4"/>`,
    (a, b) => `<defs><linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="${a}"/><stop offset=".66" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs><path d="M0 0H60V80H0z" fill="url(#v)"/>`,
    (a, b) => `<path d="M10 30l10 8-10 8zM30 26l10 8-14 6zM40 44l10 8V38zM12 60l12 4-8 8zM40 60l10 8-12 6z" fill="#000" opacity=".42"/><path d="M20 38l10 10-14 4zM38 36l10-6v10zM26 62l8 10-10 4z" fill="${b}"/>`, (a, b) => `<path d="M0 0H30V53H0zM30 53H60V80H30z" fill="${b}"/>`
  ]; G.kitImg = (s, a, b) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80" width="120" height="160"><clipPath id="k"><path d="M18 3h5q7 11 14 0h5q0 13 8 18V51H10V21q8-5 8-18zM10 54H50V76H32L30 63 28 76H10z"/></clipPath><g clip-path="url(#k)"><path d="M0 0H60V80H0z" fill="${a}"/>${KP[s](a, b)}<path d="M18 3h5q7 11 14 0h5" fill="none" stroke="${b}" stroke-width="5"/></g></svg>`);
  // 一個技能只有一個編號，所有畫面都從這裡拿圖；路徑寫成完整網址，CSS 變數裡才不會找錯地方
  const U = {}, keep = [], OLD = { fpass: 'selfp', whirl: 'cyclon', moonb: 'moonfl', lstop: 'side' }; /* 早期版本的招式，用現在的圖 */ G.skillImg = (id, hud) => { const k = (OLD[id] || id) + (hud ? '_h' : ''); return U[k] || (U[k] = new URL(`art/sk/${k}.webp`, document.baseURI).href); };
  G.skillPre = ids => { for (const id of ids) { const u = G.skillImg(id, 1); if (keep.some(i => i.src === u)) continue; const im = new Image(); im.src = u; im.decode().catch(() => {}); keep.push(im); } }; // 先載好，換按鈕圖時不會閃一下
  // 觸發時那道光往動作的方向掃（角度）
  G.skillDir = id => ({ aurvl: 20, moonfl: 290, orbit: 80, rewind: 270, charge: 180, stomp: 0, dropst: 180, sack: 60, arc: 45, perch: 0, post: 300, jab: 90, bulwk: 0, gap: 20, ember: 40, swerve: 100, zigs: 200, lunar: 0, erupt: 0, meteor: 215, dragon: 0, tower: 0, sky: 45, rage: 180, quake: 180 })[id] ?? 110;
}
