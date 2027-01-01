'use strict';
// 大招登場：放招特寫時，按鈕圖上的那個東西（月亮、巨鯊、火山…）在球員身後出現。
// 圖在 art/ult/，和按鈕圖是同一個立體物件去背算出來的。只換畫面，不影響比賽
{
  const { sin, cos, min, max, PI, pow, exp, sqrt, tan } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, back = u => { u = cl(u) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; };
  // 位置（c 正後方、s 旁邊）、怎麼進場、進場後怎麼動、水和火的晃動、大小
  const E = {
    quake: ['s', 'rise', 'bob', 1], calm: ['s', 'rise', 'bob', .5], tower: ['s', 'rise', '', 0], unite: ['s', 'rise', 'rock', .4], sticky: ['s', 'zoom', 'bob', 0], dozer: ['s', 'slam', '', 0], sky: ['s', 'rise', 'bob', 0], count: ['s', 'zoom', '', .35], haul: ['s', 'spin', 'bob', .8], flash: ['s', 'slam', 'jit', 0],
    lunar: ['c', 'rise', '', 0, 1.12], erupt: ['s', 'rise', 'jit', .35], beam: ['s', 'rise', '', .4], hawk: ['s', 'dive', 'bob', 0], gale: ['s', 'rise', 'rock', 1], freeze: ['c', 'spin', 'turn', 0, 1.1], pull: ['s', 'zoom', 'jit', 0], echo: ['s', 'zoom', 'bell', 0], rage: ['s', 'slam', 'jit', .4], blade: ['s', 'spin', 'bob', 0], gate: ['s', 'slam', '', 0],
    rebirth: ['c', 'rise', 'bob', .7, 1.2], meteor: ['s', 'fall', 'jit', .4], eclipse: ['c', 'zoom', '', 0, 1.12], blink: ['c', 'spin', 'turn', .8, 1.12], stop: ['s', 'spin', 'rock', 0], nova: ['c', 'zoom', 'turn', .5, 1.25, .5], dragon: ['s', 'rise', 'bob', .3, 1.1], aegis: ['s', 'slam', 'bob', 0, 1.05], gift: ['s', 'zoom', 'bob', 0], glacier: ['s', 'rise', '', 0, 1.05], aurora: ['c', 'rise', 'bob', .5, 1.1]
  };
  const VS = 'varying vec2 v;varying float wy;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);wy=w.y;gl_Position=projectionMatrix*viewMatrix*w;}';
  const FS = `varying vec2 v;varying float wy;uniform sampler2D m;uniform float a,o,t,k,w,f,z;uniform vec3 c;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
void main(){vec2 u=v+w*.012*(vec2(n(v*7.+vec2(0,-t*2.6)),n(v*7.+vec2(9.,-t*2.1)))-.5);vec4 x=texture2D(m,u);float A=x.a;vec3 s=pow(x.rgb/max(A,.004),vec3(2.2))*z;
float q=.55*v.y+.45*n(v*9.),e=a*1.18-q,d=(1.-o)*1.18-(1.-q);float r=smoothstep(0.,.1,e)*smoothstep(0.,.1,d),g=(smoothstep(.16,.02,e)*step(.001,a)*step(a,.999)+smoothstep(.16,.02,d)*step(.001,o))*r;
float b=(v.x+v.y*.45)-(t-.42)*3.2;s+=vec3(1.)*exp(-b*b*70.)*.55;s=s*(1.+f*1.6)+c*(g*3.+f*.5);
A*=r*k*smoothstep(.02,.45,wy);gl_FragColor=vec4(s,1.);${G.TAIL}gl_FragColor.a=A;gl_FragColor.rgb*=A;}`;
  const BK = 'varying vec2 v;varying float wy;uniform float k;uniform vec3 c;void main(){float r=length(v-.5)*2.;gl_FragColor=vec4(c*.018,1.);' + G.TAIL + 'gl_FragColor.a=k*smoothstep(1.,.25,r)*smoothstep(0.,1.5,wy);}';
  const TX = {}; let geo;
  const url = id => new URL(`art/ult/${id}.webp`, document.baseURI).href;
  const load = (id, R, ok) => { let q = TX[id]; if (!q) { q = TX[id] = { t: new THREE.Texture(), ok: false, cb: [] }; q.t.premultiplyAlpha = true; q.t.anisotropy = 2; const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { if (TX[id] !== q) return; q.t.image = im; q.t.needsUpdate = true; q.ok = true; try { R.initTexture(q.t); } catch (e) { } q.cb.forEach(f => f(q)); q.cb = []; }; im.src = url(id); } if (ok) q.ok ? ok(q) : q.cb.push(ok); return q; };
  G.Emblem = class {
    constructor(st) { this.st = st; geo = geo || new THREE.PlaneGeometry(1, 1); const C = () => ({ value: new THREE.Color() });
      this.m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, toneMapped: false, uniforms: { m: { value: null }, a: { value: 0 }, o: { value: 0 }, t: { value: 0 }, k: { value: 0 }, w: { value: 0 }, f: { value: 0 }, z: { value: 1 }, c: C() }, vertexShader: VS, fragmentShader: FS }));
      this.b = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, c: C() }, vertexShader: VS, fragmentShader: BK })); this.b.renderOrder = -2; this.m.renderOrder = -1;
      for (const x of [this.m, this.b]) { x.frustumCulled = false; x.visible = false; st.scene.add(x); } this.p = null; this.warm = 0; }
    // 開賽時把上場的人的圖先載好，沒上場的放掉
    cast(M) { this.stop(); this.warm = 3; const ids = new Set(M.p.map(p => p.c.sk.id)); for (const id in TX) if (!ids.has(id)) { TX[id].t.dispose(); delete TX[id]; } for (const id of ids) load(id, this.st.R); }
    stop() { this.p = null; this.m.visible = this.b.visible = false; }
    fire(p) { const id = p.c.sk.id; if (!E[id]) return; if (this.big && this.p) return; const q = load(id, this.st.R); this.p = p; this.q = q; this.e = E[id]; this.t = 0; this.big = false; this.hit = false; this.m.material.uniforms.m.value = q.t; for (const x of [this.m, this.b]) x.material.uniforms.c.value.set(p.c.sk.c).convertSRGBToLinear(); }
    // ci：正在特寫的人（沒有特寫就小小的出現在頭後面）
    update(dt, ci, calm, shake) {
      const m = this.m, b = this.b, u = m.material.uniforms, p = this.p; if (!p) { if (this.warm > 0) { this.warm--; u.k.value = b.material.uniforms.k.value = 0; m.visible = b.visible = this.warm > 0; } return; }
      this.t += dt; const big = !!ci && ci.p === p; if (big) this.big = true; const t = this.t, T = this.big ? 1.35 : .95; if (!this.q.ok && t < .5) { this.w8 = (this.w8 || 0) + dt; if (this.w8 < .5) { this.t = 0; return; } } this.w8 = 0; /* 圖還在載：等半秒，載不到就算了 */ if (!this.q.ok || t > T || this.big && !big) { this.big = false; return this.stop(); }
      const cam = this.st.cam, [pl, mo, id, wob, sz = 1, br = 1] = this.e, dx = p.x - cam.position.x, dz = p.z - cam.position.z, d = sqrt(dx * dx + dz * dz) || 1, X = dx / d, Z = dz / d, a = cl(t / (this.big ? .42 : .3)), o = cl((t - T + .26) / .26), e = calm ? 1 : back(a), inn = calm ? 1 : sm(a);
      let s, y, px, pz, ox = 0, oy = 0, r = 0, k = 1; const por = cam.aspect < 1, h = G.vhc(p.c) / 1.88;
      if (this.big) { const deep = pl === 'c' ? 1.5 : 1.15, vh = 2 * tan(cam.fov * PI / 360) * (d + deep), side = pl === 's' && !por; s = min(vh * (side ? .84 : .92), vh * cam.aspect * (por ? 1.25 : .62)) * sz; px = p.x + X * deep - (side ? Z * 1.62 * h : 0); pz = p.z + Z * deep + (side ? X * 1.62 * h : 0); y = por ? 1.95 * h : pl === 'c' ? 1.42 * h : 1.28 * h; }
      else { s = 1.75 * sz; px = p.x + X * .5; pz = p.z + Z * .5; y = p.y + 2.45 * h; k = .92; }
      if (mo === 'rise') oy = -(1 - inn) * s * .55; else if (mo === 'fall') { ox = (1 - inn) * s * .8; oy = (1 - inn) * s * .8; } else if (mo === 'dive') { ox = -(1 - inn) * s * .5; oy = (1 - inn) * s * .5; } else if (mo === 'slam') s *= 1 + (1 - inn) * 1.1; else if (mo === 'zoom') s *= max(.05, e); else if (mo === 'spin') { r = (1 - inn) * -3.4; s *= .4 + .6 * e; }
      if (!calm) { if (id === 'bob') oy += sin(t * 3.4) * s * .012; else if (id === 'rock') r += sin(t * 3.2) * .06; else if (id === 'bell') r += sin(t * 9) * .2 * exp(-t * .9); else if (id === 'turn') r += t * .35; else if (id === 'jit') { ox += sin(t * 71) * s * .003; oy += sin(t * 83) * s * .003; } s *= 1 + t * .035 + o * .12; }
      if (!this.hit && a >= .8) { this.hit = true; if (this.big && !calm && (mo === 'slam' || mo === 'fall')) shake(.7); }
      m.visible = true; m.position.set(px - Z * ox, y + oy, pz + X * ox); m.scale.set(s, s, 1); m.rotation.set(0, Math.atan2(-X, -Z), 0); m.rotateZ(r);
      u.z.value = (G.q.post ? 1.6 : 1) * br; u.a.value = calm ? 1 : a; u.o.value = calm ? 0 : o; u.t.value = t; u.w.value = calm ? 0 : wob; u.k.value = calm ? k * sm(t * 4) * (1 - o) : k; u.f.value = calm ? 0 : exp(-pow((t - .38) * 9, 2)) * .35;
      b.visible = this.big; if (this.big) { b.position.set(p.x + X * 2.6, 1.4, p.z + Z * 2.6); b.rotation.copy(m.rotation); b.rotation.z = 0; b.rotation.set(0, Math.atan2(-X, -Z), 0); b.scale.set(17, 11, 1); b.material.uniforms.k.value = .86 * sm(t * 5) * (1 - o); }
    }
    dispose() { for (const x of [this.m, this.b]) { this.st.scene.remove(x); x.material.dispose(); } }
  };
  // 特寫鏡頭要往旁邊讓多少，球員站左邊、大招的東西在右邊
  G.Emblem.side = p => { const e = E[p.c.sk.id]; return e && e[0] === 's' ? .82 : 0; };
  G.Emblem.tex = (id, st, f) => load(id, st.R, q => f(q.t));
}
