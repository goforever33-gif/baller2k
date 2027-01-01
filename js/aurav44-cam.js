'use strict';
// AURA S10.2 運鏡：包在 S09.2 鏡頭外面，只在 11.2 秒後加水平環繞、少量俯仰和退後；另外讓頭在閉合時微抬。原檔不改
(() => { const V41 = G.V41, H = V41.HERO.C, cl = x => x < 0 ? 0 : x > 1 ? 1 : x, sq = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); }, D = Math.PI / 180;
  const i = H.HE.findIndex(k => k[0] === 13.2), j = H.HE.findIndex(k => k[0] === 13.75); if (i < 0 || j !== i + 1) throw Error('頭部時間軸對不上'); H.HE.splice(i + 1, 0, [13.42, -5, 10, -6]); H.HE[j + 1] = [13.75, -5, 9, -8];
  const ORB = V41.ORB = { on: true, az: t => 7.5 * sq(11.15, 12.45, t) - 11.5 * sq(12.45, 13.75, t), el: t => 4 * sq(11.2, 12.4, t) - 4 * sq(12.5, 13.7, t), k: (t, as) => 1 + (as < .9 ? .155 : .09) * sq(11.1, 12.7, t) };
  const c0 = V41.camera; V41.camera = (F, rig) => { const C = c0(F, rig), at = C.at.bind(C); return Object.assign({}, C, { at(t, as) { const o = at(t, as); if (!ORB.on || t <= 11.15) return o; const q = o.p.clone().sub(o.l), d = q.length() * ORB.k(t, as), a = Math.atan2(q.x, q.z) + ORB.az(t) * D, e = Math.asin(q.y / q.length()) + ORB.el(t) * D; o.p = o.l.clone().add(new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)); o.p.y = Math.max(.12, o.p.y); return o; } }); };
})();
