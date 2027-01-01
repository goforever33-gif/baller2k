'use strict';
// 商店模型和材質。模型在 Blender 做好（建模程式放在「BALLER2K 商店升級試玩版」的 tools/），壓縮後放在 goods-art.js；那個檔最後才載，載好前先用 wear.js 裡程式畫的舊版頂著。
{
  // ---------- 讀模型 ----------
  const W = G.goods = { D: {}, ready: false, cb: [], when(f) { if (this.ready) f(); else this.cb.push(f); }, on() { if (this.ready || !self.GOODSART || !G.FREYA) return; /* 兩個模型檔都到了才算好 */ this.ready = true; for (const k in G.portraits) delete G.portraits[k]; for (const f of this.cb.splice(0)) f(); } };
  const raw = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };
  const art = id => self.GOODSART && self.GOODSART[id] || G.FREYA && G.FREYA[id];
  const get = id => { if (W.D[id]) return W.D[id]; if (W.gen && W.gen[id]) return W.D[id] = W.gen[id](); /* 程式做的模型 */ const d = art(id); if (!d) return null; const q = raw(d.p, Uint16Array), o = raw(d.q, Int8Array), c = raw(d.c, Uint8Array), n = d.n, P = new Float32Array(n * 3), N = new Float32Array(n * 3), S = new Uint8Array(n), A = new Float32Array(n);
    for (let i = 0; i < n * 3; i++) P[i] = d.lo[i % 3] + (d.hi[i % 3] - d.lo[i % 3]) * q[i] / 65535;
    for (let i = 0; i < n; i++) { let x = o[i * 2] / 127, y = o[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (t < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; S[i] = c[i * 2]; A[i] = c[i * 2 + 1] / 255; }
    return W.D[id] = { n, P, N, S, A, I: raw(d.i, Uint16Array), pal: d.pal }; };
  // 比賽鏡頭很遠，用不到那麼多面：把靠很近、材質和方向一樣的點併成一點。e 是一格多大（公尺）
  const thin = (d, e) => { d.L = d.L || {}; if (d.L[e]) return d.L[e]; const at = new Map(), to = new Uint32Array(d.n), P = [], N = [], S = [], A = [], C = [], I = [];
    for (let i = 0; i < d.n; i++) { const j = i * 3, x = d.N[j], y = d.N[j + 1], z = d.N[j + 2], ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), f = ax > ay && ax > az ? x > 0 ? 0 : 1 : ay > az ? y > 0 ? 2 : 3 : z > 0 ? 4 : 5, k = Math.round(d.P[j] / e) + ',' + Math.round(d.P[j + 1] / e) + ',' + Math.round(d.P[j + 2] / e) + ',' + d.S[i] + ',' + f; let q = at.get(k); if (q === undefined) { q = C.length; at.set(k, q); P.push(0, 0, 0); N.push(0, 0, 0); S.push(d.S[i]); A.push(0); C.push(0); } for (let c = 0; c < 3; c++) { P[q * 3 + c] += d.P[j + c]; N[q * 3 + c] += d.N[j + c]; } A[q] += d.A[i]; C[q]++; to[i] = q; }
    for (let q = 0; q < C.length; q++) { const l = Math.hypot(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]) || 1; for (let c = 0; c < 3; c++) { P[q * 3 + c] /= C[q]; N[q * 3 + c] /= l; } A[q] /= C[q]; }
    for (let i = 0; i < d.I.length; i += 3) { const a = to[d.I[i]], b = to[d.I[i + 1]], c = to[d.I[i + 2]]; if (a !== b && b !== c && c !== a) I.push(a, b, c); } return d.L[e] = { n: C.length, P, N, S, A, I, pal: d.pal }; };
  W.model = get; W.lod = 0; W.has = id => !!(W.gen && W.gen[id]) || W.ready && !!art(id);

  // 頭髮越蓬，耳機和兔耳朵要撐越高
  const FIT = { phones: h => { const k = (h + .012) / .17; return y => y > 1.667 ? 1.667 + (y - 1.667) * k : y; }, bunny: h => { const y1 = 1.807, d = h - .158; return y => y > y1 ? y + d : y > 1.665 ? 1.665 + (y - 1.665) * (1 + d / (y1 - 1.665)) : y; }, halo: h => y => y + h - .158, icrown: h => y => y + Math.max(0, h - .158), fcrown: h => y => y + Math.max(0, h - .158) };
  // 放進正在做的球員模型裡。o：{c1, c2, hair, flip, map}
  W.put = (t, id, o) => {
    let d = get(id); if (!d) return false; if (W.lod) d = thin(d, W.lod); const w = o.w || G.sway.w(id, t) || (id === 'pack' ? (c => () => c)(t.W('chest')) : () => t.w), fit = FIT[id] && FIT[id](o.hair || .158), sx = o.flip ? -1 : 1, H = o.fit, mx = H ? x => H[0] + x * H[2] : x => x, mz = H ? z => H[1] + z * H[3] : z => z, L = d.pal.map(([c, m, k]) => { const q = o.map && o.map[c]; if (q) { c = q[0]; if (q[1]) m = q[1]; if (q[2]) k = q[2]; } else c = c === '@1' ? o.c1 : c === '@2' ? o.c2 : c; const e = G.col(c); return [e.r * k, e.g * k, e.b * k, m]; });
    const at = t.P.length / 3; for (let i = 0; i < d.n; i++) { const p = L[d.S[i]], a = p[3] === 17 ? 1 : d.A[i], y = d.P[i * 3 + 1]; t.raw(sx * mx(d.P[i * 3]), H ? y + H[4] : fit ? fit(y) : y, mz(d.P[i * 3 + 2]), p[0] * a, p[1] * a, p[2] * a, w(y, d.P[i * 3], d.P[i * 3 + 2]), p[3], sx * d.N[i * 3], d.N[i * 3 + 1], d.N[i * 3 + 2]); }
    for (let i = 0; i < d.I.length; i += 3) t.I.push(at + d.I[i], at + d.I[i + (o.flip ? 2 : 1)], at + d.I[i + (o.flip ? 1 : 2)]); return true;
  };

  // ---------- 球鞋 ----------
  // u 鞋身、a 配色、s 鞋底、l 鞋帶、t 內裡：[顏色, 材質, 亮度]；ex 是這一雙自己的零件
  const SH = W.SH = {
    '': (a, b) => ({ u: ['#f3f1fb', 19, .92], a: [a, 12], s: ['#f6f4ff', 13, .92], o: [b, 13], l: ['#f6f4ff', 11, .95], t: [b, 11], ex: 'shoe_std' }),
    black: () => ({ u: ['#24203a', 19], a: ['#17131f', 12], s: ['#0f0c18', 13], o: ['#3a3450', 13], l: ['#8a6cff', 11], t: ['#2c2547', 11], ex: 'shoe_black' }),
    flame: () => ({ u: ['#e8281e', 19], a: ['#b01410', 12], s: ['#fff3e0', 13, .95], o: ['#ff8a1e', 13], l: ['#ffc83a', 11], t: ['#7a0c10', 11], ex: 'shoe_flame' }),
    mint: () => ({ u: ['#8af0cc', 19], a: ['#f6fffb', 12, .92], s: ['#ff7ab8', 13], o: ['#ffffff', 13, .9], l: ['#ffffff', 11, .92], t: ['#ff9cca', 11], ex: 'shoe_mint' }),
    volt: () => ({ u: ['#d8ff2a', 19, 1.15], a: ['#1f1b2c', 12], s: ['#1a1726', 13], o: ['#d8ff2a', 13, 1.15], l: ['#1a1726', 11], t: ['#2a2538', 11], ex: 'shoe_volt' }),
    neon: () => ({ u: ['#2a1a5a', 19], a: ['#46309a', 12], s: ['#1a1040', 13], o: ['#00c8ff', 17, 1.1], l: ['#ff2ac4', 17, .95], t: ['#3a2478', 11], ex: 'shoe_neon' }),
    midas: () => ({ u: ['#ffa814', 14, 1.05], a: ['#ffc43c', 14, 1.1], s: ['#fff0c4', 13, .92], o: ['#ffa814', 14, 1.05], l: ['#fffaf0', 11, .95], t: ['#8a1430', 11], ex: 'shoe_midas' }),
    santa: () => ({ u: ['#c8142a', 19], a: ['#8c0a1c', 12], s: ['#1c1420', 13], o: ['#3a2a30', 13], l: ['#f4f0ff', 11, .92], t: ['#f4f0ff', 20, .92], ex: 'shoe_santa' })
  };
  W.shoe = (t, k, id, c1, c2, w) => { if (!W.has('shoe')) return false; const f = SH[id] || SH[''], q = f(c1, c2), map = {}; for (const x in q) if (x !== 'ex') map['@' + x] = q[x]; const o = { c1, c2, map, w, flip: k < 0 }; W.put(t, 'shoe', o); if (q.ex) W.put(t, q.ex, o); return true; };

  // ---------- 材質 ----------
  // 四種布料的高低起伏，算成一張會重複的圖：r 帆布、g 針織、b 皮革、a 鞋面網布
  let det = null; W.detail = () => {
    if (det) return det; const N = 128, d = new Uint8Array(N * N * 4), r = G.rng(6), cel = []; for (let i = 0; i < 196; i++) cel.push([(i % 14 + r()) / 14, ((i / 14 | 0) + r()) / 14]); const S = Math.sin, wrap = v => { v = Math.abs(v); return v > .5 ? 1 - v : v; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = (y * N + x) * 4; { const n = 16, a = u * n, b = v * n, k = (Math.floor(a) + Math.floor(b)) & 1, fa = Math.abs(S(a * Math.PI)), fb = Math.abs(S(b * Math.PI)); d[i] = 255 * (k ? .35 + .65 * Math.sqrt(fa) * (.6 + .4 * fb) : .35 + .65 * Math.sqrt(fb) * (.6 + .4 * fa)); }
      { const n = 8, a = u * n % 1, s = a < .5 ? a * 2 : 2 - a * 2, b = (v * n * 1 + s * .55) % 1, e = Math.min(1, Math.min(s, 1 - s) * 5 + .15), h = Math.pow(Math.max(0, S(b * Math.PI)), .6); d[i + 1] = 255 * clamp(e * (.25 + .75 * h), 0, 1); }
      { let a = 9, b = 9; for (const [p, q] of cel) { const dx = wrap(u - p), dy = wrap(v - q), l = dx * dx + dy * dy; if (l < a) { b = a; a = l; } else if (l < b) b = l; } d[i + 2] = 255 * clamp((Math.sqrt(b) - Math.sqrt(a)) * 26 + .15, 0, 1); }
      { const n = 8, b = v * n * 2, k = Math.floor(b) & 1, a = (u * n + k * .5) % 1 - .5, c = b % 1 - .5, l = Math.hypot(a * 1.1, c * .62); d[i + 3] = 255 * clamp((l - .16) * 6, 0, 1); }
    }
    det = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); det.wrapS = det.wrapT = THREE.RepeatWrapping; det.magFilter = THREE.LinearFilter; det.minFilter = THREE.LinearMipmapLinearFilter; det.generateMipmaps = true; det.anisotropy = 4; det.needsUpdate = true; return det;
  };
  // 10 帆布 11 針織 12 皮革 13 亮面塑膠 14 金屬 15 寶石 16 鏡片 17 發光 18 緞面羽毛 19 網布 20 絨毛（跟 tools 裡的編號一樣）
  // 變數不能叫 r0 r1 v0 m0 這類名字：three 的環境反光已經把它們定義成數字，中高畫質會編譯失敗
  const HEAD = `uniform sampler2D uDt;varying vec3 vRn;float gM=0.,gH=1.;
float tri(vec3 p,float k){vec3 n=abs(vRn);n=n*n*n;n/=n.x+n.y+n.z+1e-4;vec4 t=texture2D(uDt,p.zy*k)*n.x+texture2D(uDt,p.xz*k)*n.y+texture2D(uDt,p.xy*k)*n.z;return gM<10.5?t.r:gM<11.5?t.g:gM<12.5?t.b:t.a;}
vec3 bmp(vec3 n,vec3 sx,vec3 sy,vec2 h){vec3 ba=cross(sy,n),bb=cross(n,sx);float dt=dot(sx,ba);dt*=float(gl_FrontFacing)*2.-1.;vec3 g=sign(dt)*(h.x*ba+h.y*bb);return normalize(abs(dt)*n-g);}
vec3 stu(vec3 e){float a=smoothstep(-.7,.15,e.y)*.3+smoothstep(.28,.5,e.y)*(1.-smoothstep(.8,1.,e.y)*.55)*.95+smoothstep(.62,.78,abs(e.x+.12))*(1.-smoothstep(.1,.5,abs(e.y)))*.4;return vec3(a)+vec3(.16,.04,.2)*smoothstep(-.1,-.7,e.y);}
`;
  const COL = `{gM=vCl>9.5?floor(vCl+.5):0.;if(gM>9.5){float s=gM<10.5?18.:gM<11.5?14.:gM<12.5?20.:gM>18.5&&gM<19.5?26.:0.;if(s>0.){gH=tri(vRest,s);diffuseColor.rgb*=mix(gM>18.5?.5:gM>11.5?.78:.66,1.08,gH);}}}`;
  const ROU = `if(gM>9.5){roughnessFactor=gM<11.5?.92:gM<12.5?.5:gM<13.5?.24:gM<14.5?.26:gM<16.5?.12:gM<17.5?1.:gM<18.5?.42:.95;}`;
  const NOR = `{vec3 qx=dFdx(-vViewPosition),qy=dFdy(-vViewPosition);vec2 hd=vec2(dFdx(gH),dFdy(gH));if(gM>9.5&&(gM<12.5||gM>18.5&&gM<19.5))normal=bmp(normal,qx,qy,hd*(gM<10.5?.001:gM<11.5?.0026:gM<12.5?.0006:.0008));}`;
  const emi = std => `if(gM>9.5){vec3 b=diffuseColor.rgb;${std ? 'vec3 V=normalize(vViewPosition),n=normal,e=reflect(-V,n);' : 'vec3 V=-normalize(vFogW),n=normalize(vVn),e=reflect(-V,n);'}float f=pow(1.-clamp(dot(n,V),0.,1.),3.);
if(gM>16.5&&gM<17.5){totalEmissiveRadiance+=mix(b,b*b*.55+b*.25,f*.8);diffuseColor.rgb*=.08;}
else if(gM>13.5&&gM<14.5){vec3 s=stu(e);totalEmissiveRadiance+=${std ? 'b*(s*.95+.14)+mix(b,vec3(1.),.2)*pow(s.x,5.)*.2' : 'b*(s*1.3+.16)+mix(b,vec3(1.),.22)*pow(s.x,5.)*.45'};diffuseColor.rgb*=.5;}
else if(gM>14.5&&gM<15.5){vec3 s=stu(e);float w=pow(abs(sin(dot(e,vec3(9.,13.,7.)))),5.);totalEmissiveRadiance+=b*(.28+s.x*.9+w*.7)+vec3(pow(s.x,4.)*.5+w*.12);diffuseColor.rgb*=.5;}
else if(gM>15.5&&gM<16.5){vec3 s=stu(e);float g=smoothstep(.02,.05,abs(fract(vRest.x*7.+vRest.y*5.)-.5)-.38);totalEmissiveRadiance+=b*(.25+.75*smoothstep(-.5,.7,n.y+e.y*.5))+vec3(.55,.62,.8)*(pow(s.x,2.5)*.4+f*.5+g*.0);}
else if(gM>12.5&&gM<13.5){totalEmissiveRadiance+=vec3(pow(stu(e).x,4.)*.16+f*.1);}
else if(gM>17.5&&gM<18.5){totalEmissiveRadiance+=b*(f*.55+pow(stu(e).x,2.)*.14);}
else if(gM>19.5||gM<11.5){totalEmissiveRadiance+=b*f*(gM>19.5?.5:.18);}}`;
  // 接到球員的材質上。shader 裡要有 vRest（站姿位置）和 vCl（材質編號）
  W.glsl = s => { s.uniforms.uDt = { value: W.detail() }; const std = /#define STANDARD|roughnessmap_fragment/.test(s.fragmentShader); s.vertexShader = 'varying vec3 vRn;' + (std ? '\n' : 'varying vec3 vVn;\n') + s.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n' + (std ? '' : 'vVn=transformedNormal;')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvRn=normal;'); s.fragmentShader = s.fragmentShader.replace('void main() {', (std ? '' : 'varying vec3 vVn;') + HEAD + 'void main() {').replace('#include <color_fragment>', '#include <color_fragment>\n' + COL).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + ROU).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NOR).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emi(std)); };
  // 商品小圖用的材質
  W.mat = () => { const m = G.hook(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide }), s => { s.vertexShader = 'attribute float cl;varying vec3 vRest;varying float vCl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;vCl=cl;'); s.fragmentShader = 'varying vec3 vRest;varying float vCl;\n' + s.fragmentShader; W.glsl(s); }); m.extensions = { derivatives: true }; return m; };
}
