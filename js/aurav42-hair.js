'use strict';
// AURA S09.2 髮絲：物理沿用 aurav41-hair.js（不動），只把瀏海、側瀏海的髮根中段加韌。
// 原因：落地急停時側瀏海整片往眼睛滑，太陽穴露出空洞；仰躺時瀏海往頭頂倒、整撮豎起來，所以也減輕重量；後髮、外層、碎髮維持原本的鬆軟
(() => {
  const V41 = G.V41, H = V41.Hair, K = { 側瀏海: [6, 3.6], 額前主瀏海: [3.4, 2.4], 額前細碎瀏海: [2.2, 1.7], 耳側碎髮: [2.6, 1.5] };
  V41.Hair = class extends H { constructor(rig) { super(rig); for (const s of this.S) { const k = K[s.layer]; if (!k) continue; for (let j = 0; j <= s.n; j++) { const u = j / s.n, m = 1 + (k[0] - 1) * (1 - .55 * u), i = s.o + j; this.KL[i] *= m; this.KG[i] *= m; this.DR[i] *= k[1]; if (s.layer !== '耳側碎髮') this.GR[i] *= .3; } } } };
})();
