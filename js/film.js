'use strict';
// 抽卡 3D 動畫的大檔（海、大白鯊、流星）：打開抽卡頁才載入，開遊戲時不用等。省電畫質和舊手機演彈珠台，完全不載。
G.Film = (() => {
  const FILES = ['sea', 'white3d', 'white', 'meteor3d']; let job = null, ready = false;
  const can = st => !!(st && st.rt && st.R.capabilities.isWebGL2 && G.q.post);
  const one = f => new Promise((ok, no) => { const s = document.createElement('script'); s.async = false; s.src = 'js/' + f + '.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(f)); }; document.head.append(s); });
  // 稱號的明體字：只下載用到的那幾個字
  const font = () => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@900&display=swap&text=' + encodeURIComponent([...new Set(G.ROSTER.map(c => c.ttl).join(''))].sort().join('')); document.head.append(l); };
  // 回傳 true 才能演 3D；載不到就下次進來再試
  const load = st => { if (!font.on) { font.on = 1; font(); } if (!can(st)) return Promise.resolve(false); return job || (job = Promise.all(FILES.map(one)).then(() => ready = true, e => { console.warn('抽卡動畫載不到，改演彈珠台', e); job = null; return false; })); };
  // 把一個場景佔的顯示卡記憶體還回去。東西本身還在，下次畫的時候 three 會自己再傳
  const tex = v => { if (Array.isArray(v)) v.forEach(tex); else if (v && v.isTexture) v.dispose(); };
  const mat = m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); if (m.uniforms) for (const k in m.uniforms) tex(m.uniforms[k].value); m.dispose(); };
  const drop = (scene, more = []) => { scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(mat); }); more.forEach(mat); };
  return { can, load, drop, on: st => ready && can(st) };
})();
