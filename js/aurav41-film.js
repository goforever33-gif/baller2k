'use strict';
// AURA V4.1 登場表演。以 V4 為底：空中姿態、收尾英雄姿態、呼吸、表情、頭髮都重做。15 秒後呼吸循環
// 一、意圖：每個部位有自己的時間軸，不同時起、不同時停
// 二、身體：重心壓在支撐腳上、慣性讓手臂和頭晚到又晃過頭、腳貼地
// 三、附屬：髮束、衣襬、褲管、領結用物理算
// 開場前全部以每秒 120 格算好存表，播放只查表，所以倒帶、慢放、逐格都一樣
(() => {
  const V4 = G.V4, V41 = G.V41 = G.V41 || {}, W = G.V3, { V, Q, eq, cl, sm, sg, mix, spline } = W, { SD, E, aa, X, Y, NODE, NX, D } = V4, { sin, cos, PI, exp, abs, max, min, hypot, atan2, sqrt, floor } = Math, UP = V(0, 1, 0);
  const T = V41.T = { gone: 7.2, hit: 8.2, hitL: 8.56, palm: 6.62, toss: 9.74, tip: 10.2, burst: 12.78, end: 15, loop0: 18, loop1: 26 };
  const HZ = 120, END = T.loop1, N = END * HZ;
  // 時間軸：每列 [秒, 值…]；曲線自然帶弧線，不在關鍵點停
  const trk = R => { const f = spline(R.map(r => r[0]), R.map(r => r.slice(1)), R.map(() => 1)); return f; };
  const qtr = (Tm, qs) => { const f = spline(Tm, qs.map(q => [q.x, q.y, q.z, q.w]), Tm.map(() => 1), true); return s => { const a = f(s); return Q().set(a[0], a[1], a[2], a[3]); }; };

  // ---------- 一、意圖 ----------
  // 骨盆位置：沿著一條弧線被帶下來，不是垂直。7.2～8.2 秒是自由下墜（每秒 2.75 公尺的加速度）
  const fall = t => { const u = t - T.gone; return 2.72 - .34 * u - .5 * 2.85 * u * u; };
  const PZ = trk([[2.6, -9.6], [3.2, -8.3], [3.7, -6.6], [4.3, -4.5], [4.8, -3.2], [5.25, -2.25], [5.7, -1.5], [6.15, -.95], [6.6, -.52], [7.0, -.22], [7.4, -.06], [8.2, .02], [8.5, .01], [9.1, -.01], [9.8, .02], [14, .02]]);
  const PYa = trk([[2.6, 12.4], [3.2, 10.9], [3.7, 9.1], [4.3, 6.75], [4.8, 5.15], [5.25, 4.12], [5.7, 3.55], [6.15, 3.12], [6.55, 2.86], [6.85, 2.77], [7.0, 2.755], [7.2, 2.72]]);
  // 骨盆角度 [前傾, 轉向, 側傾]
  // 軀幹相對骨盆 [彎, 轉, 側]：腰、胸、上胸分三段，往上越來越晚
  // 頭（世界方向）[低頭, 轉, 側]
  // 手臂：[秒, 上臂方向, 前臂方向, 手指方向, 掌心方向, 鎖骨上提, 前引]；以上胸為準，x 往外、y 上、z 前
  // 手指的樣子：拇指 [繞掌, 根, 中, 末]，食、中、無名、小指 [張開, 近, 中, 末]
  const FG = {
    軟: [.25, .1, .25, .15, .02, .30, .42, .25, 0, .42, .52, .3, -.03, .52, .60, .34, -.08, .56, .62, .36],
    垂: [.30, .15, .3, .2, .04, .34, .30, .18, 0, .48, .40, .22, -.03, .58, .46, .26, -.08, .62, .50, .28],
    開: [-.05, -.1, .05, .05, .13, .02, .10, .06, .03, .08, .12, .06, -.08, .10, .15, .08, -.20, .04, .18, .10],
    雅: [.45, .25, .2, .1, .08, .02, .14, .10, .0, .42, .30, .16, -.03, .30, .30, .18, -.14, .06, .22, .14], // 食指領先、中指往內收、小指微翹
    托: [-.10, -.15, .1, .1, .17, .10, .22, .16, .03, .12, .24, .16, -.10, .12, .24, .16, -.26, .10, .24, .16],
    指: [.50, .22, .42, .30, .02, .06, .14, .12, .02, .88, 1.22, .62, -.02, 1.08, 1.34, .72, -.07, .98, 1.16, .60],
    引: [.22, .08, .22, .14, .07, -.03, .12, .12, .02, .20, .26, .16, -.05, .34, .34, .20, -.17, .16, .28, .20], // 舞者的手：食指與小指舒展、中間兩指微收
    聚: [.55, .35, .3, .2, -.02, .62, .55, .3, -.02, .70, .62, .34, .02, .78, .68, .36, .06, .82, .70, .38]
  };
  const ftr = R => trk(R.map(([t, n]) => [t, ...FG[n]]));
  // 腿在空中：[大腿前抬, 外開, 外旋, 膝彎, 腳背繃, 腳趾繃]（度）
  // 踩地：腳掌關節的地面點、朝向、腳跟抬起角度
  const RFt = { x: -.075, z: .115, yaw: -7 }, rp = trk([[8.2, 42], [8.26, 27], [8.34, 9], [8.42, 1], [8.52, 0], [14, 0]]);
  // 左腳：落在後側 → 起身時收回來 → 收尾時往左前方點地
  const L0 = [.165, -.225, 24], L1 = [.190, .060, 34];
  const lift = (t, a, b, h) => t <= a || t >= b ? 0 : h * Math.pow(sin(PI * Math.pow((t - a) / (b - a), .8)), 1.3);
  const lfootOf = (L2, LP3) => t => { const a = sg(t, 9.12, 9.52), b = sg(t, 12.62, 12.94), m = i => mix(mix(L0[i], L1[i], a), L2[i], b); const pit = t < 9.6 ? trk1(t) : t < 12.5 ? LP2(t)[0] : LP3(t)[0]; return { x: m(0), z: m(1), yaw: m(2), y: lift(t, 9.10, 9.54, .055) + lift(t, 12.60, 12.96, .05), pit, mv: t > 9.09 && t < 9.55 || t > 12.59 && t < 12.97 }; };
  const LP1 = trk([[8.4, 50], [8.56, 47], [8.64, 42], [8.74, 38], [8.92, 34], [9.08, 40], [9.2, 50], [9.36, 22], [9.5, 3], [9.6, 0]]), trk1 = t => LP1(t)[0], LP2 = trk([[9.6, 0], [10.0, 5], [10.6, 16], [11.4, 22], [12.0, 25], [12.5, 24]]);
  // 臉：[上眼皮, 睜大, 笑眼, 眉抬, 眉柔, 眉專注, 微笑, 張口, 抿]。沉睡→甦醒→看到球→專注→落地用力→掌控→收心→自信從容
  const FCN = ['上眼皮', '睜大', '笑眼', '眉抬', '眉柔', '眉專注', '微笑', '張口', '抿'], FC0 = trk([
    [2.6, 1, 0, 0, 0, .3, 0, 0, 0, 0], [5.55, 1, 0, 0, 0, .3, 0, 0, 0, 0], [5.92, .93, 0, 0, .06, .2, 0, 0, .05, 0], [6.08, .70, 0, 0, .20, .1, 0, 0, .13, 0], [6.20, .84, 0, 0, .18, .1, 0, 0, .12, 0], [6.46, .34, 0, 0, .36, 0, 0, 0, .09, 0], [6.72, .06, .16, 0, .42, 0, 0, .04, .04, 0],
    [7.15, .10, .04, 0, .12, 0, .22, .02, 0, .1], [7.7, .16, 0, 0, 0, 0, .42, 0, 0, .28], [8.15, .24, 0, 0, 0, 0, .55, 0, 0, .35], [8.36, .56, 0, 0, 0, 0, .55, 0, .07, .1], [8.62, .52, 0, 0, 0, 0, .35, 0, .12, 0], [8.95, .40, 0, 0, .04, .1, .12, 0, .06, 0], [9.22, .10, 0, 0, .16, .1, .12, .04, 0, 0],
    [9.62, .02, .10, 0, .10, 0, .50, 0, 0, .22], [9.86, 0, .22, 0, .34, 0, .28, .03, .05, 0], [10.2, .06, .05, 0, .14, .1, .34, .12, 0, 0], [10.62, .06, 0, .06, .10, .35, .10, .36, 0, 0], [11.2, .08, 0, .10, .06, .45, 0, .46, 0, 0], [11.85, .05, .05, 0, .28, .3, 0, .30, .09, 0], [12.25, .40, 0, 0, .10, .4, 0, .22, .04, 0],
    [12.48, .95, 0, 0, 0, .5, 0, .24, 0, 0], [13.02, 1, 0, 0, 0, .5, 0, .26, 0, 0], [13.24, .62, 0, 0, .08, .4, 0, .28, .03, 0], [13.52, .10, .06, 0, .20, .3, 0, .30, .03, 0], [14.0, .02, .08, .03, .14, .35, .16, .42, 0, 0], [14.6, .03, .04, .08, .08, .4, .16, .60, 0, 0], [15, .03, .04, .07, .08, .4, .15, .56, 0, 0]]);
  // 眨眼配合事件：[時間, 長度]。落地前、換看球、換看鏡頭時眨，其餘時間間隔不規則
  const BLINK = [[7.06, .20], [9.12, .19], [10.50, .17], [11.36, .20], [14.72, .19], [17.35, .18], [17.62, .15], [20.6, .20], [22.05, .18], [25.2, .21]];
  // 視線：[看球, 看玩家, 看地]
  const HI0 = [
      [2.6,-65,12,10],
      [3.5,-66,-28,12],
      [4.2,-63,-50,10],
      [4.5,-55,-49,6],
      [4.8,-42,-40,1],
      [5.25,-21,-20,-7],
      [5.6,-11,6,-7],
      [5.9,-3,22,0],
      [6.2,2,27,7],
      [6.55,10,16,6],
      [6.9,7,2,0],
      [7.2,1,-7,-4],
      [7.6,4,-13,-9],
      [8,11,-8,-5],
      [8.2,13,-3,1],
      [8.3,21,2,5],
      [8.42,24,6,7],
      [8.56,25,8,6],
      [8.76,23,9,3],
      [9,12,4,-2],
      [9.3,3,-5,-6],
      [9.7,-2,-10,-10],
      [10.2,-3,-12,-12],
      [10.55,-1,-9,-5],
      [10.95,-3,-4,-9],
      [11.4,-4,7,-11],
      [11.9,-5,15,-12],
      [12.3,3,5,-4],
      [12.45,8,0,-1],
      [12.7,10,-2,0]];
  const TO0 = [
      [2.6,-9,12,-12],
      [3.6,-13,14,-15],
      [4.4,-13,12,-13],
      [5,-13,8,-6],
      [5.45,-15,0,1],
      [5.8,-20,-16,9],
      [6.12,-28,-27,12],
      [6.5,-33,-13,6],
      [6.9,-20,0,1],
      [7.3,-11,8,7],
      [7.8,-2,11,10],
      [8.15,4,7,1],
      [8.32,13,3,-4],
      [8.48,18,-2,-8],
      [8.66,19,-5,-7],
      [8.95,13,-5,0],
      [9.25,2,4,7],
      [9.62,-3,11,13],
      [9.8,-9,13,14],
      [10.2,-5,13,15],
      [10.6,-7,8,15],
      [11,-5,-1,12],
      [11.55,-11,-12,13],
      [11.95,-14,-15,14],
      [12.3,6,2,4],
      [12.48,16,6,0],
      [12.76,19,8,0]];
  const HE0 = [
      [2.6,-32,-24,20],
      [3.6,-31,-62,22],
      [4.4,-24,-68,19],
      [5,-14,-34,17],
      [5.6,4,0,17],
      [6,8,15,12],
      [6.35,-15,12,5],
      [6.72,-10,-22,-3],
      [7.05,0,-24,-3],
      [7.4,14,-10,3],
      [7.9,25,-3,3],
      [8.2,18,-4,0],
      [8.36,13,-3,-2],
      [8.52,16,-2,-6],
      [8.72,14,-4,-6],
      [8.98,10,-11,-4],
      [9.25,6,-24,2],
      [9.58,6,-33,7],
      [9.76,-3,-33,8],
      [9.98,-13,-31,7],
      [10.22,-5,-30,9],
      [10.55,-1,-28,10],
      [10.88,3,-9,7],
      [11.15,1,0,5],
      [11.6,-5,9,2],
      [11.98,-13,12,-2],
      [12.25,8,4,3],
      [12.48,22,4,7],
      [12.8,24,5,8]];
  const AR0 = [
      [2.6,.5,-.62,-.6,.56,-.7,-.1,.42,-.86,.05,-.8,-.1,.5,.02,0],
      [4.4,.54,-.6,-.56,.6,-.68,-.02,.46,-.84,.1,-.8,-.1,.5,.03,0],
      [5.25,.56,-.66,-.44,.62,-.64,.16,.46,-.84,.2,-.8,-.1,.5,.04,.02],
      [5.72,.6,-.74,-.24,.74,-.36,.5,.55,-.8,.1,-.8,-.3,.3,.1,0],
      [6.05,.84,-.38,-.34,.86,0,.46,.86,-.42,.2,-.2,-.8,.5,.2,-.1],
      [6.36,.82,-.42,-.1,.78,.25,.56,.78,.05,.6,.2,.5,.8,.16,-.06],
      [6.62,.76,-.58,.12,.66,.22,.72,.62,.02,.78,0,1,.05,.1,.02],
      [6.86,.7,-.7,.14,.68,.02,.74,.6,-.05,.8,0,1,0,.04,.03],
      [7.3,.8,-.55,.06,.74,.16,.66,.66,0,.75,0,1,0,.1,0],
      [7.8,.86,-.42,.02,.76,.26,.6,.7,0,.72,0,1,0,.16,-.02],
      [8.2,.85,-.45,.1,.72,.18,.66,.66,0,.76,0,1,0,.14,0],
      [8.42,.7,-.68,.16,.66,-.06,.74,.6,-.02,.8,0,1,0,.04,.05],
      [8.62,.56,-.8,.22,.58,-.12,.8,.5,0,.86,0,1,0,-.01,.08],
      [8.98,.46,-.85,.28,.46,.22,.86,.4,0,.92,0,1,0,.02,.08],
      [9.38,.4,-.8,.46,.3,.52,.8,.32,0,.95,0,1,0,.06,.1],
      [9.6,.37,-.87,.34,.28,.36,.89,.3,-.02,.95,0,1,0,.02,.08],
      [9.74,.4,-.74,.56,.22,.7,.68,.22,.3,.93,0,.95,-.3,.12,.12],
      [9.93,.43,-.7,.56,.18,.92,.34,.1,.98,.15,-.45,0,.9,.14,.1],
      [10.2,.43,-.75,.5,.18,.93,.3,.05,1,.05,-.45,0,.9,.1,.08],
      [10.36,.44,-.79,.42,.2,.94,.26,.05,1,.05,-.45,0,.9,.06,.07],
      [10.7,.5,-.72,.46,.2,.95,.22,.05,1,0,-.4,0,.9,.08,.06],
      [11.3,.6,-.62,.48,.22,.95,.18,.05,1,0,-.35,0,.94,.1,.04],
      [11.95,.7,-.52,.44,.22,.95,.16,.05,1,0,-.3,0,.95,.14,.02],
      [12.4,.62,-.68,.36,.27,.94,.2,.05,1,0,-.35,0,.94,.07,.05]];
  const AL0 = [
      [2.6,.40,-.88,.12,-.40,-.62,.66,-.72,-.52,.42,-.3,-.4,-.85,.02,.08],
      [4.5,.43,-.87,.12,-.36,-.60,.70,-.68,-.54,.46,-.3,-.4,-.85,.03,.08],
      [5.35,.54,-.80,.18,.04,-.62,.78,-.16,-.78,.60,-.4,-.6,-.7,.05,.09],
      [5.72,.74,-.6,.34,.42,-.2,.9,.36,-.56,.8,-.2,-.8,-.5,.14,.1],
      [5.98,.9,-.22,.3,.66,.16,.74,.62,-.2,.8,-.1,-.9,-.2,.24,.04],
      [6.28,.93,.2,.04,.78,.52,.36,.76,.22,.6,0,-.9,.3,.34,-.03],
      [6.62,.93,.22,-.26,.88,.42,.12,.92,.02,.36,0,-1,.1,.32,-.12],
      [7,.86,-.42,-.22,.86,-.22,.34,.9,-.12,.3,0,-1,.1,.1,-.08],
      [7.35,.82,-.5,-.16,.88,-.12,.38,.92,-.1,.34,0,-1,.1,.08,-.06],
      [7.7,.92,.08,-.18,.84,.38,.26,.88,.22,.3,.1,-.9,.3,.24,-.06],
      [7.95,.8,.5,-.1,.66,.74,.12,.68,.7,.1,.3,-.7,.5,.4,-.04],
      [8.2,.85,.4,-.1,.8,.58,.14,.64,.78,-.02,.4,-.6,.5,.38,-.04],
      [8.38,.92,-.06,-.26,.94,.2,.14,.78,.62,0,.3,-.8,.4,.2,-.08],
      [8.55,.8,-.46,-.42,.94,-.3,.12,.92,.26,.1,.1,-1,.1,.08,-.1],
      [8.78,.58,-.72,-.42,.74,-.64,.2,.84,-.42,.16,-.3,-.8,.1,0,-.06],
      [9.1,.38,-.9,-.18,.42,-.86,.28,.46,-.86,.14,-1,-.2,0,-.02,0],
      [9.55,.27,-.95,.02,.2,-.91,.38,.14,-.97,.18,-1,0,-.1,0,.02],
      [10.05,.27,-.95,0,.16,-.9,.42,.08,-.97,.2,-1,0,-.15,-.01,.02],
      [10.32,.36,-.92,.04,.26,-.86,.44,.18,-.94,.28,-1,0,-.15,.07,0],
      [10.62,.4,-.9,.1,.22,-.86,.46,.22,-.9,.38,-1,0,-.2,.08,.05],
      [10.9,.62,-.74,.3,.42,-.44,.8,.46,-.3,.84,-.4,-.8,-.1,.14,.13],
      [11.18,.70,-.55,.50,.42,.10,.88,.44,.10,.86,-.2,-.85,.4,.14,.14],
      [11.48,.80,-.44,.46,.62,.16,.76,.62,.10,.76,-.1,-.75,.6,.12,.09],
      [11.8,.84,-.42,.32,.78,.02,.62,.78,-.02,.60,0,-.5,.85,.10,.05],
      [12.02,.82,-.46,.32,.74,-.04,.66,.70,-.06,.68,-.1,-.5,.85,.10,.05],
      [12.2,.76,-.52,.42,.46,-.02,.88,.48,.10,.86,-.3,-.6,.7,.12,.07],
      [12.4,.56,-.76,.36,-.5,.2,.84,-.56,.3,.76,-.4,0,-.9,.06,.14],
      [12.76,.44,-.86,.3,-.7,.3,.64,-.8,.45,.2,0,0,-1,.02,.14]];
  const PX0 = [
      [2.6,3.5],
      [3.2,3.15],
      [3.7,2.45],
      [4.3,.95],
      [4.8,-.25],
      [5.25,-.86],
      [5.7,-.92],
      [6.15,-.62],
      [6.6,-.27],
      [7,-.09],
      [7.4,-.05],
      [8.2,-.05],
      [8.5,-.03],
      [9.1,-.045],
      [9.8,-.07],
      [10.6,-.06],
      [11.6,-.075],
      [12.5,-.04],
      [12.7,-.03]];
  const PY0 = [
      [8.2,.932],
      [8.225,.868],
      [8.26,.788],
      [8.31,.712],
      [8.37,.668],
      [8.44,.648],
      [8.52,.652],
      [8.64,.69],
      [8.82,.762],
      [9.05,.848],
      [9.3,.902],
      [9.6,.922],
      [9.72,.915],
      [9.86,.926],
      [10.2,.925],
      [10.3,.919],
      [10.6,.925],
      [11.4,.93],
      [12,.934],
      [12.4,.912],
      [12.7,.872],
      [12.92,.905]];
  const LP0 = [
      [12.5,24],
      [12.62,40],
      [12.8,46]];
  const GZ0 = [
      [5.9,1,0,0],
      [6.9,1,0,0],
      [7.15,.2,0,.8],
      [8.7,0,0,1],
      [9,.9,0,.1],
      [9.2,1,0,0],
      [10.44,1,0,0],
      [10.6,0,1,0],
      [12.3,0,1,0],
      [12.5,0,.3,.5]];
  const FR0 = [
      [2.6,'垂'],
      [5.6,'垂'],
      [6.1,'開'],
      [6.45,'托'],
      [9.68,'托'],
      [9.78,'開'],
      [9.96,'指'],
      [14,'指']];
  const FL0 = [
      [2.6,'垂'],
      [5.45,'垂'],
      [5.9,'軟'],
      [6.35,'開'],
      [7.3,'雅'],
      [8.1,'開'],
      [8.5,'軟'],
      [9.2,'垂'],
      [10.55,'垂'],
      [10.85,'軟'],
      [11.1,'開'],
      [11.45,'雅'],
      [12,'雅'],
      [12.22,'開'],
      [12.42,'軟'],
      [12.76,'軟']];
  const LR = trk([
      [2.6,-4,4,5,12,46,16],
      [4,-5,4,5,17,48,18],
      [4.9,9,4,3,15,55,20],
      [5.5,3,3,4,24,56,20],
      [5.95,12,3,4,34,54,20],
      [6.35,-10,3,5,24,60,24],
      [6.8,-10,2,5,15,60,24],
      [7.2,1,2,4,15,56,22],
      [7.7,26,2,3,34,44,12],
      [8.2,20,2,3,22,36,0],
      [14,0,2,3,10,0,0]]);
  const LL = trk([
      [2.6,40,8,4,76,42,14],
      [4,42,9,4,80,44,14],
      [4.9,33,8,4,58,48,16],
      [5.3,34,9,5,64,48,16],
      [5.6,34,10,6,70,50,16],
      [6,36,11,6,78,50,18],
      [6.42,20,9,9,66,58,22],
      [6.9,11,9,10,60,60,24],
      [7.35,20,8,9,58,56,22],
      [7.8,30,10,9,72,48,14],
      [8.05,16,10,10,58,44,10],
      [8.25,2,9,10,44,40,6],
      [14,0,6,8,20,10,0]]);

  // 收尾三案（從 12.8 秒分開）。都是：重心在右腳、左腳輕點、骨盆與肩線相反、左手先收到胸前再依肩→肘→腕→指展開、頭最後轉到鏡頭
  const HERO = {
    A: { name: '引光', L2: [.190, .345, 26], PX: [[13.2, -.080], [15, -.078]], PY: [[13.3, .914], [13.9, .905], [15, .907]], LP3: [[12.95, 36], [13.3, 27], [15, 26]],
      HI: [[13.0, 1, 12, -5], [13.35, -4, 23, -11], [13.85, -6, 29, -16], [14.4, -5, 27, -15], [15, -5, 27, -15]], TO: [[13.05, 6, -2, 5], [13.45, -8, -10, 14], [13.95, -13, -19, 26], [14.5, -10, -16, 23], [15, -10, -16, 23]], HE: [[13.1, 14, 14, 6], [13.55, 2, 20, 1], [14.0, -6, 9, -5], [14.4, -7, 3, -7], [15, -6, 3, -6]],
      AR: [[12.9, .55, -.78, .30, .30, .92, .25, .05, 1, 0, -.4, 0, .92, .02, .07], [13.5, .66, -.60, .46, .38, .87, .31, .05, 1, 0, -.3, 0, .95, .11, .05], [14.05, .64, -.66, .41, .40, .87, .29, .05, 1, 0, -.3, 0, .95, .06, .05], [15, .64, -.66, .41, .40, .87, .29, .05, 1, 0, -.3, 0, .95, .06, .05]],
      AL: [[13.08, .62, -.72, .36, -.30, .16, .94, -.52, .34, .78, -.4, .3, -.85, .10, .12], [13.4, .79, -.58, .26, .30, .02, .95, .05, .26, .96, -.6, .55, -.45, .15, .07], [13.75, .84, -.52, .16, .70, -.08, .71, .50, .12, .86, -.4, .82, .2, .14, .02], [14.15, .74, -.67, .10, .80, -.30, .52, .90, .02, .42, -.1, .88, .4, .07, -.01], [14.6, .70, -.70, .12, .77, -.28, .57, .86, .16, .46, -.12, .90, .38, .04, .0], [15, .70, -.70, .12, .77, -.28, .57, .86, .16, .46, -.12, .90, .38, .04, .0]] },
    B: { name: '捧光', L2: [.250, .190, 40], PX: [[13.2, -.078], [15, -.074]], PY: [[13.3, .916], [13.9, .908], [15, .910]], LP3: [[12.95, 38], [13.3, 32], [15, 31]],
      HI: [[13.0, 1, -8, -3], [13.35, -3, -18, -7], [13.85, -5, -25, -10], [14.4, -4, -23, -9], [15, -4, -23, -9]], TO: [[13.05, 6, 4, 4], [13.45, -6, 9, 10], [13.95, -10, 15, 16], [14.5, -7, 12, 14], [15, -7, 12, 14]], HE: [[13.1, 14, -8, 4], [13.55, 4, -14, 0], [14.0, -5, -4, 6], [14.4, -6, 1, 8], [15, -5, 1, 7]],
      AR: [[12.9, .55, -.78, .30, .30, .92, .25, .05, 1, 0, -.4, 0, .92, .02, .07], [13.5, .74, -.58, .34, .34, .90, .26, .05, 1, 0, -.3, 0, .95, .11, .03], [14.05, .72, -.63, .30, .36, .90, .25, .05, 1, 0, -.3, 0, .95, .07, .03], [15, .72, -.63, .30, .36, .90, .25, .05, 1, 0, -.3, 0, .95, .07, .03]],
      AL: [[13.08, .58, -.76, .36, -.32, .10, .94, -.55, .28, .78, -.4, .3, -.85, .08, .12], [13.45, .60, -.76, .28, .10, -.12, .98, -.20, .10, .97, -.4, .85, -.2, .08, .10], [13.95, .50, -.86, .10, .30, -.42, .86, .12, -.10, .98, -.2, .95, .0, .04, .06], [14.5, .48, -.87, .08, .26, -.40, .88, .10, .0, .99, -.2, .95, .0, .02, .05], [15, .48, -.87, .08, .26, -.40, .88, .10, .0, .99, -.2, .95, .0, .02, .05]] },
    C: { name: '展翼', L2: [.185, .330, 28], PX: [[13.2, -.080], [15, -.080]], PY: [[13.3, .915], [13.9, .906], [15, .908]], LP3: [[12.95, 36], [13.3, 30], [15, 30]],
      HI: [[13.0, 1, 14, -5], [13.35, -4, 25, -11], [13.85, -6, 31, -16], [14.4, -5, 28, -15], [15, -5, 28, -15]], TO: [[13.05, 6, -2, 5], [13.45, -9, -12, 14], [13.95, -14, -22, 25], [14.5, -11, -19, 22], [15, -11, -19, 22]], HE: [[13.1, 14, 14, 6], [13.55, 0, 20, 0], [14.0, -8, 7, -8], [14.4, -9, 0, -9], [15, -8, 0, -9]],
      AR: [[12.9, .55, -.78, .30, .30, .92, .25, .05, 1, 0, -.4, 0, .92, .02, .07], [13.5, .56, -.72, .42, .48, .78, .42, .05, 1, 0, -.3, 0, .95, .08, .07], [14.05, .53, -.77, .36, .52, .76, .40, .05, 1, 0, -.3, 0, .95, .03, .07], [15, .53, -.77, .36, .52, .76, .40, .05, 1, 0, -.3, 0, .95, .03, .07]],
      AL: [[13.08, .62, -.72, .36, -.30, .10, .95, -.55, .24, .80, -.3, -.1, -.95, .10, .12], [13.4, .80, -.58, .20, .34, -.02, .94, .16, .06, .98, -.6, -.45, -.5, .15, .06], [13.75, .80, -.60, -.06, .76, -.24, .60, .66, -.16, .73, -.35, -.92, .05, .13, .0], [14.15, .63, -.75, -.17, .72, -.60, .33, .78, -.44, .42, 0, -.85, .5, .07, -.05], [14.65, .58, -.79, -.18, .69, -.68, .24, .90, -.28, .32, .1, -.80, .58, .04, -.05], [15, .58, -.79, -.18, .69, -.68, .24, .90, -.28, .32, .1, -.80, .58, .04, -.05]] }
  };
  V41.HERO = HERO; V41.PICK = 'C';
  const variant = k => { const h = HERO[k], j = (a, b) => a.concat(b); return { L2: h.L2, HI: trk(j(HI0, h.HI)), TO: trk(j(TO0, h.TO)), HE: trk(j(HE0, h.HE)), AR: j(AR0, h.AR), AL: j(AL0, h.AL), PX: trk(j(PX0, h.PX)), PYb: trk(j(PY0, h.PY)), LP3: trk(j(LP0, h.LP3)), FR: FR0, FL: FL0.concat([[13.1, '軟'], [13.45, '雅'], [14.05, '引'], [14.6, '引'], [15, '引']]), GZ: trk(j(GZ0, [[12.95, 0, .1, .8], [13.35, .55, .2, .2], [13.62, 0, 1, 0], [15, 0, 1, 0]])), FC: FC0 }; };
  // 右手掌心保持朝上、指尖保持朝天（世界方向）的程度
  const WR = trk([[6.3, 0], [6.6, 1], [9.55, 1], [9.72, .85], [9.88, .85], [10.1, 1], [14, 1]]);
  // 上方氣流：極光托著時往上吹
  const WIND = trk([[2.6, .22, .80, .10, .10], [4.5, .28, .90, .05, .10], [5.5, .15, .95, .05, .16], [6.4, 0, .85, -.1, .30], [7.1, 0, .30, 0, .75], [7.5, 0, .1, 0, 1], [9.0, -.08, .02, -.14, 1], [10.0, -.20, .05, -.32, 1], [11.0, -.24, .05, -.34, 1], [11.6, -.05, .12, -.48, 1], [12.3, -.16, .05, -.28, 1], [12.9, .10, .12, -.36, 1], [13.6, 1.55, .34, -.50, 1], [14.6, 1.75, .26, -.40, 1], [26, 1.75, .26, -.40, 1]]);

  V41.film = (rig, BRw, opt = {}) => {
    const { HI, TO, HE, AR, AL, FL, FR, PX, PYb, L2, LP3, GZ, FC } = variant(opt.hero || V41.PICK || 'A');
    const py = t => t < 7.2 ? PYa(t)[0] : t < 8.2 ? fall(t) + (PYb(8.2)[0] - fall(8.2)) * (t - 7.2) : PYb(t)[0];
    const lfoot = lfootOf(L2, LP3);
    const BR = BRw / rig.h, g = 9.81 / rig.h, F = {}, comp = R => { const Tm = R.map(r => r[0]); return Tm; };
    // 手臂時間軸：方向 → 局部角度，再用四元數走弧線
    const arm = (K, R) => { const Tm = R.map(r => r[0]), S = R.map(r => rig.armDir(K, r.slice(1, 4), r.slice(4, 7), r.slice(7, 10), r.slice(10, 13))); return { ua: qtr(Tm, S.map(s => s.ua)), ha: qtr(Tm, S.map(s => s.ha)), sc: trk(S.map((s, i) => [Tm[i], s.el, s.tw])), cl: trk(R.map(r => [r[0], r[13], r[14]])) }; };
    const ARM = { L: arm('L', AL), R: arm('R', AR) }, FN = { L: ftr(FL), R: ftr(FR) }, LG = { L: LL, R: LR };
    const hold = t => t < T.end ? t : T.end, slow = (t, p, a = 0) => sin(2 * PI * (t / p) + a); // 週期都能整除 4 秒，循環才接得起來
    // 呼吸：吸→短停→吐→放鬆，每一口長短深淺都不同；落地前憋住、落地後長長吐出；18 秒後兩口一輪（8 秒）
    const BR_ = [[2.6, 1.15, .18, 1.75, .85], [5.86, .50, .30, .95, 1.35], [7.42, .32, .52, 1.25, .95], [9.72, .85, .20, 1.35, .75], [12.22, .62, .22, .55, .70], [13.32, .98, .28, 1.75, 1.15], [16.55, .90, .10, 1.25, .62], [18.9, 1.25, .22, 2.05, .95], [22.75, 1.05, .12, 1.65, .68], [26.9, 1.25, .22, 2.05, .95]];
    const breath = t => { let v = 0; for (const [s, i, h, o, d] of BR_) { const u = t - s; if (u <= 0 || u >= i + h + o) continue; v = Math.max(v, d * (u < i ? sm(u / i) : u < i + h ? 1 : Math.pow(1 - sm((u - i - h) / o), 1.25))); } return v; }; F.breath = breath;
    // 意圖 → 一組局部角度。先後順序：骨盆 0、腰 .02、胸 .05、上胸 .08、頸 .06、頭 .09；肩 0、肘 .03、腕 .07、手指 .09～.13
    const GL = F.glance = t => sg(t, 19.65, 20.05) * (1 - sg(t, 20.62, 21.0));
    const raw = t0 => {
      const hero0 = sg(t0, 13.4, 14.6), gl = GL(t0), t = hold(t0), p = {}, bO = opt.noBreath ? 0 : 1, b = breath(t0) * bO, live = sg(t0, 9.4, 10.2), n1 = slow(t0, 4, .6) * live, n2 = slow(t0, 8 / 3, 1.9) * live, n3 = slow(t0, 8, .2) * live, fl = sg(t0, 2.6, 3) * (1 - sg(t0, 5.0, 5.9)), fw = (T0, a, d) => sin(2 * PI * (t0 - d) / T0 + a) * fl, wk = sg(t0, 4.5, 5.3) * (1 - sg(t0, 6.3, 7.05)), hero = sg(t0, 13.2, 13.9);
      p.pos = V(PX(t)[0] + .008 * n3 + (.018 + .007 * hero0) * n1 * hero + .03 * fw(1.9, 0, 0), py(t) + (.0045 + .0025 * hero0) * b - .004 * n1 + .035 * fw(1.5, .8, 0), PZ(t)[0] + .005 * n1); const h = HI(t); p.hips = eq(h[0] + 4 * fw(1.7, .5, 0), h[1] + 1.6 * n3 + 3 * fw(2.1, 0, 0), h[2] + 1.4 * n3 + 2.6 * n1 * hero + 6 * fw(1.9, 1.2, 0));
      const seg = (d, w, bb, e) => { const o = TO(hold(t0 - d - e * wk)); return eq(o[0] * w[0] + bb - 3.5 * fw(1.7, .5, .12 + e), o[1] * w[1] - .6 * n3, o[2] * w[2] - .5 * n3 - .7 * n1 * hero - 2 * fw(1.9, 1.2, .15 + e)); }; p.spine = seg(.015, [.34, .22, .30], .4 * b, 0); p.chest = seg(.045, [.36, .36, .36], -1.4 * b, .08); p.uchest = seg(.075, [.30, .42, .34], -2.1 * b - (1.0 + .9 * hero0) * b * hero, .16);
      const he = HE(hold(t0 - .04 - .20 * wk)); p.headW = eq(he[0] - .7 * b + 1.1 * n1 + 5 * fw(1.7, .5, .42), he[1] + 1.8 * n3 - 5 * gl, he[2] + 1.1 * n2 + 1.5 * gl + 6 * fw(1.9, 1.2, .40));
      for (const K of SD) { const A = ARM[K], e = E[K], lg = K === 'L' ? .12 * wk : 0, c = A.cl(hold(t0 + .035 - lg)), s = A.sc(hold(t0 - .03 - lg)), tw = A.sc(hold(t0 - .055 - lg)); p['cl' + K] = [c[0] + (.028 + .014 * hero0) * b, c[1] - .012 * b]; p['ua' + K] = A.ua(hold(t0 - lg)).multiply(eq(6 * fw(1.7, K === 'L' ? 0 : .7, .3) + (K === 'L' ? 4 : 1.2) * hero * slow(t0, 4, -.5), 0, 4 * fw(1.9, 1, .35) + (K === 'L' ? 3.5 : 0) * hero * slow(t0, 4, .9))); p['el' + K] = s[0] + .012 * n2 + hero0 * (K === 'R' ? .022 * slow(t0, 8 / 3, .7) + .012 * slow(t0, 1.6, 0) : .05 * slow(t0, 4, -1.1)); p['tw' + K] = tw[1]; p['ha' + K] = A.ha(hold(t0 - lg - (K === 'L' ? .06 : .02)));
        const f = []; for (let j = 0; j < 5; j++) { const q = FN[K](hold(t0 - lg * 1.4 - (K === 'L' ? [.08, .12, .10, .08, .06][j] : [.02, .03, .02, .01, 0][j]))).slice(j * 4, j * 4 + 4); if (K === 'L') { const w = .035 * slow(t0, 4, j * .7) * live; q[1] += w; q[2] += w * .8; const w2 = hero0 * (.055 * slow(t0, 8 / 3, j * .85) + .03 * slow(t0, 8, j * 1.3)); q[1] += w2; q[2] += w2 * .7; } else if (j !== 1) { const w3 = hero0 * .06 * slow(t0, [2, 2, 1.6, 2, 8 / 3][j], j * 1.1); q[1] += w3; q[2] += w3 * .8; } f.push(q); } p['fg' + K] = f;
        const lw = wk * (K === 'R' ? .20 : .28), l = LG[K](hold(t0 - lw)), l2 = LG[K](hold(t0 - lw - .04)), l3 = LG[K](hold(t0 - lw - .08)); p['th' + K] = eq(-l[0] + 5 * fw(1.7, K === 'L' ? .2 : 1.0, .25), e * l[2], e * l[1]); p['kn' + K] = (l2[3] + 5 * fw(1.7, K === 'L' ? .4 : 1.4, .4)) * D; p['ft' + K] = eq(l3[4], 0, 0); p['to' + K] = -l3[5] * D; }
      return p; };
    const neckHead = (p) => { const C = p.hips.clone().multiply(p.spine).multiply(p.chest).multiply(p.uchest), rel = C.invert().multiply(p.headW); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w); const a = 2 * Math.acos(cl(rel.w)), lim = 62 * D; if (a > lim) rel.copy(Q().slerp(rel, lim / a)); p.neck = Q().slerp(rel, .44); p.head = p.neck.clone().invert().multiply(rel); };
    // 腳貼地：回傳承重、目標
    const foot = (K, t) => K === 'R' ? { w: sg(t, 7.72, 8.10), x: RFt.x, z: RFt.z, yaw: RFt.yaw, y: 0, pit: t < 8.2 ? 42 : rp(hold(t))[0], kd: RFt.yaw - 1, on: t >= T.hit } : { ...lfoot(hold(t)), w: sg(t, 8.12, 8.42), kd: mix(15, 24, sg(t, 12.6, 12.95)), on: t >= T.hitL };
    // 鞋底：直接看真正的鞋底頂點，穿地就抬、踩著卻浮著就放
    const LFT = { L: 0, R: 0 }, SOLE = { L: rig.sole('L'), R: rig.sole('R') }, ground = (p, t, again) => { for (let n = 0; n < 2; n++) { let bad = false; rig.push(); for (const K of SD) { const c = p['c' + K]; if (!c || c.w < .06) { LFT[K] = 0; continue; } const m = rig.soleY(SOLE[K]); if (m < 0 || c.on && !c.mv && c.w > .999) { if (abs(m) > 1e-4) { LFT[K] -= m; bad = true; } } } if (!bad) return p; p = again(); rig.fk(p); } return p; };
    const legs = (p, t) => { for (const K of SD) { const c = foot(K, t); if (c.w <= 0 || opt.noIK) { p['c' + K] = null; continue; } let y = c.y + (LFT[K] || 0), x = c.x, z = c.z; const t1 = K === 'R' ? T.hit : T.hitL; if (t < t1) { const q0 = py(t1), h = max(0, py(t) - q0), k = K === 'R' ? 1 : 0; y += K === 'R' ? h * h / (h + .03) : .075 * Math.pow(cl((t1 - t) / .28), 1.4); x += k * (PX(t)[0] - PX(t1)[0]); z += k * (PZ(t)[0] - PZ(t1)[0]) - (1 - k) * .05 * cl((t1 - t) / .28); }
        const f = rig.foot(K, x, y, z, c.yaw, c.pit); if (c.w > .5) { const hp = V().copy(rig.off['th' + K]).applyQuaternion(p.hips).add(p.pos), dx = f.a.x - hp.x, dz = f.a.z - hp.z, Lm = (rig.off['sh' + K].length() + rig.off['ft' + K].length()) * .990; p.need = max(p.need || 0, (hp.y - f.a.y - sqrt(max(.01, Lm * Lm - dx * dx - dz * dz))) * sg(c.w, .5, 1)); } const s = rig.legIK(K, p.pos, p.hips, f.a, V(sin(c.kd * D), 0, cos(c.kd * D))), th = p['th' + K].slerp(s.th, c.w); p['kn' + K] = mix(p['kn' + K], s.kn, c.w); const fq = p.hips.clone().multiply(th).multiply(aa(X, p['kn' + K])).invert().multiply(f.q); p['ft' + K].slerp(fq, c.w); p['to' + K] = mix(p['to' + K], f.to, c.w); p['c' + K] = c; } };
    // 重心：各段質量（頭 8%、軀幹 48%、手 11%、腿 33%）
    const com = () => { const P = rig.P, o = V(); let m = 0; const ad = (a, b, w) => { o.addScaledVector(P[a], w / 2).addScaledVector(P[b], w / 2); m += w; }; ad('hips', 'spine', .15); ad('spine', 'uchest', .15); ad('uchest', 'neck', .18); o.addScaledVector(V(0, .1, .01).applyQuaternion(rig.Qw.head).add(P.head), .08); m += .08; for (const K of SD) { ad('ua' + K, 'fa' + K, .028); ad('fa' + K, 'ha' + K, .018); ad('ha' + K, 'm1' + K, .008); ad('th' + K, 'sh' + K, .105); ad('sh' + K, 'ft' + K, .045); ad('ft' + K, 'to' + K, .015); } return o.multiplyScalar(1 / m); };

    // ---------- 二、先掃一遍：身體的加速度、重心要補多少 ----------
    const CNT = N + 1, SHX = new Float32Array(CNT), SHZ = new Float32Array(CNT), SHY = new Float32Array(CNT), UC = [], t_ = i => i / HZ, I0 = floor(2.6 * HZ);
    const sup = t => { const l = lfoot(hold(t)), a = sg(t, T.hitL, 8.84) * (1 - sg(t, 8.95, 9.1)), b = sg(t, 9.5, 9.9) * (1 - sg(t, 12.3, 12.6)), w = .42 * a + (.30 + .24 * sg(t, 10.15, 10.6) * (1 - sg(t, 10.8, 11.5))) * b + .06 * sg(t, 12.95, 13.3); return [mix(RFt.x + .004, l.x, w), mix(RFt.z - .055, l.z - .03, w)]; }; // 重量主要在右腳，左腳分一部分
    const gauss = (A, w) => { const r = floor(w * HZ * 2.5), k = [], o = new Float32Array(A.length); let s = 0; for (let j = -r; j <= r; j++) { const q = exp(-(j * j) / (2 * (w * HZ) ** 2)); k.push(q); s += q; } for (let i = 0; i < A.length; i++) { let v = 0; for (let j = -r; j <= r; j++) v += A[cl(i + j, 0, A.length - 1)] * k[j + r]; o[i] = v / s; } return o; };
    for (let pass = 0; pass < 3; pass++) { const dx = new Float32Array(CNT), dz = new Float32Array(CNT), dy = new Float32Array(CNT); for (let i = 0; i < CNT; i++) { const t = t_(i); if (t < 7.6) continue; if (t > T.end && i % 4 && i > 0) { dx[i] = dx[i - 1]; dz[i] = dz[i - 1]; dy[i] = dy[i - 1]; continue; } const p = raw(t); p.pos.x += SHX[i]; p.pos.z += SHZ[i]; p.pos.y -= SHY[i]; neckHead(p); legs(p, t); rig.fk(p); const c = com(), s = sup(t), w = sg(t, 7.8, 8.5); dx[i] = (s[0] - c.x) * w * .92; dz[i] = (s[1] - c.z) * w * .92; dy[i] = t > T.hit + .25 ? max(0, p.need || 0) : 0; } const gx = gauss(dx, .11), gz = gauss(dz, .11); for (let i = 0; i < CNT; i++) { SHX[i] += gx[i]; SHZ[i] += gz[i]; } { const r = floor(.10 * HZ), e = Float32Array.from(dy, (_, i) => { let m = 0; for (let j = max(0, i - r); j <= min(CNT - 1, i + r); j++) m = max(m, dy[j]); return m; }), gy = gauss(e, .05); for (let i = 0; i < CNT; i++) SHY[i] += gy[i] * 1.02; } }
    const ACC = []; { for (let i = 0; i < CNT; i++) { const p = raw(max(2.6, t_(i))); p.pos.x += SHX[i]; p.pos.z += SHZ[i]; p.pos.y -= SHY[i]; rig.P.hips.copy(p.pos); const u = p.hips.clone(); const c = V().copy(rig.off.spine).applyQuaternion(u).add(p.pos); u.multiply(p.spine); c.add(rig.off.chest.clone().applyQuaternion(u)); u.multiply(p.chest); c.add(rig.off.uchest.clone().applyQuaternion(u)); UC.push(c); } for (const ax of ['x', 'y', 'z']) { const q = gauss(Float32Array.from(UC, c => c[ax]), .012); UC.forEach((c, i) => c['s' + ax] = q[i]); } for (let i = 0; i < CNT; i++) { const a = UC[max(0, i - 1)], b = UC[i], c = UC[min(CNT - 1, i + 1)]; ACC.push({ a: V(c.sx - 2 * b.sx + a.sx, c.sy - 2 * b.sy + a.sy, c.sz - 2 * b.sz + a.sz).multiplyScalar(HZ * HZ).clampLength(0, 26), v: V(c.sx - a.sx, c.sy - a.sy, c.sz - a.sz).multiplyScalar(HZ / 2) }); } }

    // ---------- 三、主計算：慣性、球、頭髮、布料 ----------
    const NB = NODE.length, PO = new Float32Array(CNT * NB * 3), QO = new Float32Array(CNT * NB * 4), HO = new Float32Array(CNT * rig.hem.length), BP = new Float32Array(CNT * 7), TW = new Float32Array(CNT * 2), info = [];
    const sp = () => ({ x: V(), v: V() }), ST = { uaL: sp(), uaR: sp(), faL: sp(), faR: sp(), haL: sp(), haR: sp(), hd: sp(), thL: sp(), thR: sp(), shL: sp(), shR: sp() }, dt = 1 / HZ;
    const drive = (s, tq, w, z, lim) => { for (let k = 0; k < 2; k++) { s.v.addScaledVector(tq, dt / 2).addScaledVector(s.x, -w * w * dt / 2).multiplyScalar(1 / (1 + 2 * z * w * dt / 2)); s.x.addScaledVector(s.v, dt / 2); } const l = s.x.length(); return s.x.clone().multiplyScalar(l > 1e-6 ? lim * Math.tanh(l / lim) / l : 1); }, rot = r => W.ex(r);
    const inertia = (p, i, t) => { const { a, v } = ACC[i], air = 1 - sg(t, 8.2, 8.35), f = a.clone().negate().addScaledVector(v, -.55 * air); // 慣性力＋迎面的風
      const uc = p.hips.clone().multiply(p.spine).multiply(p.chest).multiply(p.uchest), ui = uc.clone().invert();
      for (const K of SD) { const hv = K === 'R' ? 1 - .55 * sg(t, 6.4, 6.7) : 1, uw = uc.clone().multiply(p['ua' + K]), u = V(0, -1, 0).applyQuaternion(uw), r = drive(ST['ua' + K], V().crossVectors(u, f).multiplyScalar(2.3 * hv), 12, .50, .34); p['ua' + K] = ui.clone().multiply(rot(r)).multiply(uw);
        const fw = uc.clone().multiply(p['ua' + K]).multiply(aa(X, -p['el' + K])), fd = V(0, -1, 0).applyQuaternion(fw), hx = V(1, 0, 0).applyQuaternion(fw), r2 = drive(ST['fa' + K], V().crossVectors(fd, f).multiplyScalar(2.6 * hv), 10.5, .42, .40); p['el' + K] = cl(p['el' + K] - r2.dot(hx), .06, 2.5);
        const hw = fw.clone().multiply(aa(Y, p['tw' + K])).multiply(p['ha' + K]), gd = V(0, -1, 0).applyQuaternion(hw), r3 = drive(ST['ha' + K], V().crossVectors(gd, f).multiplyScalar((K === 'R' ? .9 : 1.7)), 11, .40, .26); p['ha' + K] = p['ha' + K].clone().multiply(hw.clone().invert().multiply(rot(r3)).multiply(hw));
        // 手指也有一點慢半拍
        const hz = V(0, 0, 1).applyQuaternion(hw).dot(r3) * E[K]; if (K === 'L') p.fgL.forEach((q, j) => { if (j) { q[1] = cl(q[1] - hz * .5, -.15, 1.4); q[2] = max(0, q[2] - hz * .35); } });
        const lw = 1 - foot(K, t).w; if (lw > .01) { const tw = p.hips.clone().multiply(p['th' + K]), td = V(0, -1, 0).applyQuaternion(tw), q1 = drive(ST['th' + K], V().crossVectors(td, f).multiplyScalar(1.3), 10, .55, .25).multiplyScalar(lw); p['th' + K] = p.hips.clone().invert().multiply(rot(q1)).multiply(tw); const sw = p.hips.clone().multiply(p['th' + K]).multiply(aa(X, p['kn' + K])), sd = V(0, -1, 0).applyQuaternion(sw), q2 = drive(ST['sh' + K], V().crossVectors(sd, f).multiplyScalar(2.2), 9, .45, .4).multiplyScalar(lw); p['kn' + K] = max(.05, p['kn' + K] + q2.dot(V(1, 0, 0).applyQuaternion(sw))); } }
      const hd = V(0, 1, 0).applyQuaternion(p.headW), r = drive(ST.hd, V().crossVectors(hd, f).multiplyScalar(1.5), 13, .55, .22); p.headW = rot(r).multiply(p.headW); };
    // 右手的世界方向：托球時掌心朝天；轉球時食指朝天，並且輕輕調整平衡
    const level = (p, t) => { const w = WR(hold(t))[0]; if (w <= 0) return; const uc = p.hips.clone().multiply(p.spine).multiply(p.chest).multiply(p.uchest), fw = uc.clone().multiply(p.uaR).multiply(aa(X, -p.elR)), bl = sg(t, 9.66, 10.02), k = sg(t, 10.2, 10.6), wb = V(.045 * sin(t * PI * 2.5) * k + .02 * sin(t * PI * 4 + 1) * k, 1, .05 * cos(t * PI * 2.5) * k).normalize(); const one = up => { let G0, Nn; if (up) { const flk = -.30 * sg(t, 9.42, 9.62) + 1.0 * sg(t, 9.62, 9.78); const h = V(0, -1, 0).applyQuaternion(fw.clone().multiply(aa(Y, p.twR)).multiply(p.haR)); Nn = UP; G0 = h.addScaledVector(UP, -h.y).normalize(); const fd = V(0, -1, 0).applyQuaternion(fw); fd.y = 0; if (fd.lengthSq() > .01) G0.lerp(fd.normalize(), .5).normalize(); G0.applyAxisAngle(UP, flk); } else { G0 = wb; Nn = V(0, 0, 1).applyQuaternion(eq(0, HI(hold(t))[1] * .5 + 22, 0)); }
      return rig.wrist('R', fw, G0, Nn); }, s = bl < 1 ? one(true) : one(false); if (bl > 0 && bl < 1) { const s2 = one(false); s.ha.slerp(s2.ha, bl); s.tw = mix(s.tw, s2.tw, bl); } p.haR = p.haR.clone().slerp(s.ha, w); p.twR = mix(p.twR, s.tw, w); };

    // 球
    const pv = rig.verts(/^(ha|[timrl][123])R$/), pt = pv.map(() => V()), ball = { p: V(), q: Q(), w: V() };
    // 球貼著真正的手部皮膚：沿法線方向推到剛好碰到、不穿進去
    const seat = (c, n) => { if (opt.noSeat) return 0; rig.push(); rig.skin(pv, pt); let s = -9; for (const a of pt) { const d = a.clone().sub(c), h = d.dot(n), r2 = d.lengthSq() - h * h; if (r2 < BR * BR) s = max(s, h + sqrt(BR * BR - r2)); } return s; };
    const palmC = () => { const n = V(1, 0, 0).applyQuaternion(rig.Qw.haR); return rig.P.haR.clone().add(V(.020, -.078, .004).applyQuaternion(rig.Qw.haR)).addScaledVector(n, BR); };
    const held = () => { const n = V(1, 0, 0).applyQuaternion(rig.Qw.haR), c = palmC(); return c.addScaledVector(n, seat(c, n)); };
    const onTip = t => { const c = rig.tip('R', 1).add(V(0, BR, 0)); return c.addScaledVector(UP, seat(c, UP)); };
    // 開場的球：靜靜轉 → 往後一縮 → 貼地加速 → 衝上天 → 繞到她身邊
    const FLY = trk([[0, -5.0, 1.62, 25.0], [.7, -4.98, 1.65, 24.96], [1.2, -4.98, 1.60, 25.12], [1.38, -4.94, 1.52, 25.05], [1.62, -4.5, 1.40, 22.6], [1.90, -3.1, 1.55, 16.4], [2.18, -.6, 3.2, 7.4], [2.46, 1.9, 7.0, -1.6], [2.74, 3.0, 10.9, -6.6], [3.0, 2.9, 12.1, -7.6], [3.25, 2.5, 11.5, -7.4], [3.5, 2.05, 10.25, -7.0]]);
    const NEAR = trk([[3.2, -.45, .38, .75], [3.8, -.18, .32, .85], [4.3, -.12, .44, .78], [4.7, -.12, .82, .48], [5.0, -.28, 1.04, .12], [5.35, -.66, .84, -.06], [5.7, -.88, .70, .16], [6.05, -.88, .76, .40], [6.3, -.76, .82, .40], [6.6, -.6, .7, .4]]); // 相對骨盆
    const free = t => { const a = V(...FLY(t)); if (t < 3.0) return a; const s = max(2.6, t - .10), b = V(PX(s)[0], py(s), PZ(s)[0]).add(V(...NEAR(t))); return a.lerp(b, sg(t, 3.0, 3.5)); };
    const B0 = T.palm - .42, bz = (p0, v0, p1, v1, u, d) => { const v = u * u, w = v * u; return p0.clone().multiplyScalar(2 * w - 3 * v + 1).addScaledVector(v0, (w - 2 * v + u) * d).addScaledVector(p1, 3 * v - 2 * w).addScaledVector(v1, (w - v) * d); };

    // 布片：一片一個角度，重力、慣性、風往外掀，貼到身體就停
    const HV = new Float32Array(rig.hem.length), PRV = rig.hem.map(() => [V(), V()]);
    const cloth = (i, t) => { const w = V(...WIND(min(t, 26))); rig.hem.forEach((c, k) => { const q = rig.Qw[c.par], p = c.c.clone().sub(rig.r[c.par]).applyQuaternion(q).add(rig.P[c.par]), [a, b] = PRV[k], v = p.clone().sub(a).multiplyScalar(HZ), ac = i > I0 + 2 ? p.clone().sub(a).sub(a.clone().sub(b)).multiplyScalar(HZ * HZ).clampLength(0, 30) : V(); b.copy(i > I0 ? a : p); a.copy(p); const th = rig.th[k], o = c.o.clone().applyQuaternion(q), dn = V(0, -1, 0).applyQuaternion(q), tg = o.multiplyScalar(cos(th)).addScaledVector(dn, -sin(th)), fo = V(0, -g, 0).sub(ac).addScaledVector(w.clone().sub(v), 2.4), tie = c.n[0] === 't', T0 = fo.dot(tg) / (c.len * 1.6) - (tie ? 14 : 46) * th; HV[k] = (HV[k] + T0 * dt) / (1 + (tie ? 4 : 7.5) * dt); rig.th[k] = th + HV[k] * dt; if (rig.th[k] < c.lim[0]) { rig.th[k] = c.lim[0]; HV[k] *= -.15; } if (rig.th[k] > (tie ? .42 : c.lim[1])) { rig.th[k] = tie ? .42 : c.lim[1]; HV[k] = 0; } }); };

    let tossP, tossV, tipP, inP, inV; const store = i => { NODE.forEach((n, j) => { const p = rig.P[n], q = rig.Qw[n]; p.toArray(PO, (i * NB + j) * 3); q.toArray(QO, (i * NB + j) * 4); }); HO.set(rig.th, i * rig.hem.length); ball.p.toArray(BP, i * 7); ball.q.toArray(BP, i * 7 + 3); TW[i * 2] = rig.tw.L; TW[i * 2 + 1] = rig.tw.R; };
    const spin = (ax, a) => ball.q.premultiply(aa(ax, a)); const iT = floor(T.toss * HZ), iC = floor(T.tip * HZ), iP = floor(T.palm * HZ), iB = floor(B0 * HZ);
    // 收心：左手掌心貼在胸骨上（以上胸為準的位置），停住再放開
    const heart = (p, t) => { const w = sg(t, 12.22, 12.45) * (1 - sg(t, 12.84, 13.2)); if (w <= 0) return; const q = rig.Qw.uchest.clone(), lo = (x, y, z) => V(x, y, z).applyQuaternion(q), g = lo(.112, .005, .192 + .05 * (1 - w)).add(rig.P.uchest), s = rig.armIK('L', g, lo(.75, -.8, .15)); p.uaL = p.uaL.clone().slerp(s.ua, w); p.elL = mix(p.elL, s.el, w); const fw = q.clone().multiply(p.uaL).multiply(aa(X, -p.elL)), h = rig.wrist('L', fw, lo(-.86, .48, -.10).normalize(), lo(-.1, 0, -1)); p.haL = p.haL.clone().slerp(h.ha, w); p.twL = mix(p.twL, h.tw, w); rig.fk(p); };
    const solve = i => { const t = t_(i), p = raw(t); p.pos.x += SHX[i]; p.pos.z += SHZ[i]; p.pos.y -= SHY[i]; inertia(p, i, t); neckHead(p); const o = {}; for (const K of SD) for (const n of ['th', 'ft', 'kn', 'to']) o[n + K] = p[n + K].clone ? p[n + K].clone() : p[n + K]; LFT.L = LFT.R = 0; legs(p, t); level(p, t); rig.fk(p); if (t > 12.2 && t < 13.25) heart(p, t); if (t < 7.7) return p; return ground(p, t, () => { for (const n in o) p[n] = o[n].clone ? o[n].clone() : o[n]; legs(p, t); return p; }); };
    // 離手之後要落在哪根指尖：先把接球那一格的手算出來
    const save = () => JSON.stringify(Object.values(ST).map(s => [s.x.toArray(), s.v.toArray()])), load = z => JSON.parse(z).forEach(([x, v], i) => { const s = Object.values(ST)[i]; s.x.fromArray(x); s.v.fromArray(v); });
    { for (let i = I0; i <= iC; i++) { solve(i); if (i === iP - 1) inP = held(); if (i === iP) { const h = held(); inV = h.clone().sub(inP).multiplyScalar(HZ); inP = h; } if (i === iT) tossP = held(); if (i === iC) tipP = onTip(); } for (const s of Object.values(ST)) { s.x.set(0, 0, 0); s.v.set(0, 0, 0); } }
    const Tf = (iC - iT) / HZ; tossV = tipP.clone().sub(tossP).multiplyScalar(1 / Tf).add(V(0, .5 * g * Tf, 0)); const e0 = free(t_(iB)), e1 = free(t_(iB) + dt).sub(e0).multiplyScalar(HZ);
    ball.q.copy(eq(12, 30, 18)); const spinW = t => t < T.tip ? 0 : 2 * PI * (2.5 + .9 * exp(-(t - T.tip) / 1.6)); // 指尖轉速：每秒 3.4 圈慢慢降到 2.5 圈
    for (let i = 0; i < CNT; i++) { const t = t_(i); let p = null; if (i >= I0) { p = solve(i); cloth(i, t); }
      if (i < iB) { ball.p.copy(free(t)); const v = free(t + dt).sub(ball.p).multiplyScalar(HZ), s = v.length(), ax = s > .4 ? V(v.z, 0, -v.x).normalize() : UP; spin(UP, (.55 + 1.2 * sg(t, .9, 1.3)) * dt); if (s > .4) spin(ax.lengthSq() ? ax : UP, min(s * 1.1, 20) * dt); }
      else if (i < iP) { const d = T.palm - B0; ball.p.copy(bz(e0, e1, inP, inV.clone().add(V(0, -.55, 0)), (i - iB) / (iP - iB), d)); spin(UP, 1.6 * dt); }
      else if (i <= iT) { const o = ball.p.clone(); ball.p.copy(held()); spin(UP, (mix(1.6, .25, sg(t, T.palm, 7.2)) - 2.0 * sg(t, 9.44, 9.52) * (1 - sg(t, 9.55, 9.62)) + 2 * PI * 3.4 * sg(t, 9.62, 9.735)) * dt); }
      else if (i < iC) { const u = (i - iT) / HZ; ball.p.copy(tossP).addScaledVector(tossV, u); ball.p.y -= .5 * g * u * u; spin(UP, 2 * PI * 3.4 * dt); }
      else { ball.p.copy(onTip()); const ax = V(.05 * sin(t * 5), 1, .05 * cos(t * 5)).normalize(); spin(ax, spinW(t) * dt); }
      if (i >= I0) { info[i] = { L: p.cL, R: p.cR, knL: p.knL, knR: p.knR }; } store(i); }
    // ---------- 播放：查表 ----------
    const a = V(), b = V(), qa = Q(), qb = Q(), pq = (A, B, o, f, n, m) => { }; const wrap = t => t <= T.loop1 - .5 ? t : T.loop0 - .5 + (t - T.loop1 + .5) % 8;
    F.ball = { p: V(), q: Q() }; F.face = t0 => { const t = wrap(t0), f = FC(hold(t)), o = {}; FCN.forEach((n, i) => o[n] = max(0, f[i])); let bl = 0; for (const [k, d] of BLINK) { const u = (t - k) / d; if (u > 0 && u < 1) bl = max(bl, u < .32 ? sm(u / .32) : u < .45 ? 1 : 1 - sm((u - .45) / .55)); } o.眨 = bl; const br = breath(t); if (t > 13.4) { o.微笑 += .05 * slow(t, 8, 1) + .12 * sg(t, 20.6, 21.2) * (1 - sg(t, 22.4, 24)); o.笑眼 += .10 * sg(t, 20.6, 21.2) * (1 - sg(t, 22.4, 24)); o.眉抬 += .04 * br; o.上眼皮 += .04 * slow(t, 8 / 3, .4); } return o; }; F.gaze = t => { const g = GZ(hold(t)), k = GL(wrap(t)); return k > 0 ? [mix(g[0], .85, k), mix(g[1], .15, k), g[2]] : g; }; F.foot = foot; F.py = py; F.info = i => info[i]; F.T = T; F.end = 16; F.BR = BR; F.HZ = HZ;
    F.ballAt = t => { t = max(0, wrap(t)); const x = t * HZ, i = min(CNT - 2, floor(x)), u = x - i; return a.fromArray(BP, i * 7).clone().lerp(b.fromArray(BP, i * 7 + 7), u); };
    F.node = (n, t) => { t = max(2.6, wrap(t)); const x = t * HZ, i = min(CNT - 2, floor(x)), u = x - i, j = NX[n]; return V().fromArray(PO, (i * NB + j) * 3).lerp(b.fromArray(PO, ((i + 1) * NB + j) * 3), u); };
    F.put = t0 => { const t = max(0, wrap(t0)), x = t * HZ, i = min(CNT - 2, floor(x)), u = x - i; F.on = t >= 2.6; if (F.on) { NODE.forEach((n, j) => { const k = (i * NB + j) * 3, l = (i * NB + j) * 4; rig.P[n].fromArray(PO, k).lerp(b.fromArray(PO, k + NB * 3), u); rig.Qw[n].fromArray(QO, l).slerp(qb.fromArray(QO, l + NB * 4), u); }); const M = rig.hem.length; for (let j = 0; j < M; j++) rig.th[j] = mix(HO[i * M + j], HO[(i + 1) * M + j], u); rig.tw = { L: mix(TW[i * 2], TW[i * 2 + 2], u), R: mix(TW[i * 2 + 1], TW[i * 2 + 3], u) }; rig.push(); }
      F.ball.p.fromArray(BP, i * 7).lerp(b.fromArray(BP, i * 7 + 7), u); F.ball.q.fromArray(BP, i * 7 + 3).slerp(qb.fromArray(BP, i * 7 + 10), u); return F; };
    // 頭髮、測試片段要用的身體姿勢：直接讀存表
    { const pc = { P: {}, Q: {} }, NN = ['head', 'neck', 'uchest', 'chest', 'spine', 'uaL', 'uaR']; for (const n of NN) { pc.P[n] = V(); pc.Q[n] = Q(); } F.pose = t => { const i = cl(Math.round(t * HZ), I0, CNT - 1); for (const n of NN) { const j = NX[n]; pc.P[n].fromArray(PO, (i * NB + j) * 3); pc.Q[n].fromArray(QO, (i * NB + j) * 4); } return pc; };
      F.wind = t => { const w = WIND(t); return { x: w[0], y: w[1], z: w[2], g: w[3] }; };
      // 會攪動空氣的東西：兩隻手、轉動的球
      const e = [{ p: V(), v: V(), r: .20 }, { p: V(), v: V(), r: .17 }, { p: V(), v: V(), r: .20, s: 0 }]; F.stir = t => { const i = cl(Math.round(t * HZ), I0 + 1, CNT - 1); ['m2L', 'm2R'].forEach((n, k) => { const j = NX[n]; e[k].p.fromArray(PO, (i * NB + j) * 3); a.fromArray(PO, ((i - 1) * NB + j) * 3); e[k].v.copy(e[k].p).sub(a).multiplyScalar(HZ * .8).clampLength(0, 2.5); }); e[2].p.fromArray(BP, i * 7); e[2].s = .9 * sg(t, 9.8, 10.3); return e; }; F.range = [I0 / HZ, END]; F.wrap = wrap; }
    return F;
  };
})();
