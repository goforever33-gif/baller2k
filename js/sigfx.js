'use strict';
// 24 招專屬運球（sigs.js）的畫面：腳下的光、煞車灰、球的光跡；RUIKA 的冰宮殿（地紋、階梯、冰柱、尖拱）。只看比賽資料，不改它
{
  const D = G.SigX.D, P = G.View.prototype, K = G.K, { sin, cos, PI } = Math, V3 = THREE.Vector3;
  // 頭上的字和音效：[騙到時的字, 音效, 音高, 補一聲, 音高]
  const T = { ripple: ['被浪捲走', 'whoosh', .8, 'sq2', 1.35], selfp: ['看錯邊', 'catch', 1.3, 'whoosh', 1.2], jab: ['被嚇退', 'sq0', 1.25, 'sq1', 1.4], dropst: ['站不穩', 'whoosh', .5, 'step', .6], tofu: ['鑽過', 'whoosh', 1.4], pivot: ['翻過去', 'land', .6, 'whoosh', .7], arc: ['甩遠', 'sq2', 1], read: ['猜錯', 'tick', .9, 'sq1', 1.1], bump: ['頂開', 'slap', .7, 'sq0', 1], stomp: ['抬頭看球', 'slap', .6, 'blaze', .9], perch: ['摸不到', 'catch', .8, 'whoosh', .6], glide: ['滑過頭', 'whoosh', 1.3], yoyo: ['撲空', 'catch', 1.2, 'whoosh', 1.2], charge: ['撞開', 'whoosh', .6, 'step', .7], gap: ['穿過', 'whoosh', 1.7], post: ['關在門外', 'step', 1.2, 'slap', .8], ember: ['燒過去', 'sq0', .9, 'blaze', 1.3], swerve: ['晃到', 'whoosh', .9, 'step', .8], hide: ['找不到球', 'whoosh', .6], inout: ['晃到', 'sq1', 1.3], rewind: ['追過頭', 'whoosh', .75, 'tick', .7], orbit: ['繞過', 'whoosh', .85], bulwk: ['彈開', 'catch', 1.3, 'chime', .8], sack: ['被騙跳', 'whoosh', .7, 'catch', .9], moonfl: ['摸不到', 'whoosh', .6, 'catch', 1.2], cyclon: ['捲開了', 'whoosh', .6, 'boom', 1.4], icehal: ['滑過頭', 'frz', 1.3, 'whoosh', 1.4] };
  // 光怎麼出現：腳下一圈(r)、煞車灰(d)、往外噴(b)、球的光跡(t)、身邊一直冒(a)
  const Y = { ripple: 'dt', selfp: 't', jab: 'd', dropst: 'd', tofu: 't', pivot: 'r', arc: 'dt', read: 'r', bump: 'b', stomp: 'dt', perch: 't', glide: 'da', yoyo: 't', charge: 'ba', gap: 'a', post: 'd', ember: 'da', swerve: 'ta', hide: 'r', inout: 't', rewind: 'a', orbit: 'da', bulwk: 't', sack: 't', moonfl: 'at', cyclon: 'at', icehal: 'a' };

  // ---------- 冰宮殿 ----------
  const FS = `varying vec2 v;uniform float t,k;float L(float d,float w){return smoothstep(w,w*.25,abs(d));}
void main(){float r=length(v);if(r>1.)discard;float a=atan(v.y,v.x),g=1.-exp(-t*7.),f=0.;
f+=L(r-.95,.022)+L(r-.88,.012)+L(r-.5,.014)+L(r-.17,.014);
float s=6.28318/12.,q=mod(a+s*.5,s)-s*.5;vec2 p=r*vec2(cos(q),sin(q));
float o=length(p-vec2(.62,.17*sign(p.y)*-1.))-.29;f+=L(o,.013)*step(.5,r)*step(r,.88);f+=L(p.y,.008)*step(.17,r)*step(r,.5);
float u=6.28318/6.,z=mod(a+u*.5,u)-u*.5;vec2 e=r*vec2(cos(z),abs(sin(z)));for(int i=1;i<4;i++){float c=float(i)*.12+.06;f+=L(e.y-(e.x-c)*.9,.011)*step(c,e.x)*step(e.x,c+.1);}
f*=step(r,g);float m=smoothstep(1.,.2,r)*.24*step(r,g);gl_FragColor=vec4(mix(vec3(.25,.62,1.),vec3(1.1,1.25,1.4),min(1.,f)),min(1.,f*.85+m)*k);${G.TAIL || ''}}`;
  class Palace {
    constructor(st) {
      this.st = st; this.t = 9; const g = this.g = new THREE.Group(); g.visible = false; const ice = o => new THREE.MeshPhongMaterial(Object.assign({ color: G.lin('#9fdcff'), emissive: G.lin('#1b5a96'), specular: 0xffffff, shininess: 90, transparent: true, opacity: .62, flatShading: true, depthWrite: false }, o)); this.m = ice();
      this.fl = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FS })); this.fl.scale.setScalar(2.1); this.fl.position.y = .022; this.fl.renderOrder = 1; g.add(this.fl);
      // 柱子：底座、柱身（六角）、柱頭，上面一顆尖晶
      const col = (h, r) => { const c = new THREE.Group(), add = (geo, y) => { const m = new THREE.Mesh(geo, this.m); m.position.y = y; c.add(m); }; add(new THREE.CylinderGeometry(r * 1.7, r * 2, .1, 6), .05); add(new THREE.CylinderGeometry(r * 1.35, r * 1.6, .1, 6), .15); add(new THREE.CylinderGeometry(r * .86, r, h - .4, 6), h / 2); add(new THREE.CylinderGeometry(r * 1.6, r * .9, .16, 6), h - .12); add(new THREE.ConeGeometry(r * .9, .42, 6), h + .17); return c; };
      this.c = [col(1.5, .1), col(2.5, .15), col(2.5, .15)]; this.c.forEach(c => g.add(c)); // 0 是繞過去的那根，1、2 在後面撐著拱門
      const A = new THREE.Shape(), W = .98, H = 1.05; A.moveTo(-W, 0); A.quadraticCurveTo(-W, H * .75, 0, H * 1.35); A.quadraticCurveTo(W, H * .75, W, 0); A.lineTo(W - .16, 0); A.quadraticCurveTo(W - .16, H * .62, 0, H * 1.1); A.quadraticCurveTo(-W + .16, H * .62, -W + .16, 0); A.closePath();
      this.ar = new THREE.Mesh(new THREE.ExtrudeGeometry(A, { depth: .13, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -.065), this.m); g.add(this.ar);
      this.cr = new THREE.Group(); for (let i = -2; i <= 2; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.055, .5 - Math.abs(i) * .11, 5), this.m); m.position.set(i * .13, .2 - Math.abs(i) * .1, 0); m.rotation.z = -i * .16; this.cr.add(m); } g.add(this.cr); // 拱頂的冰冠
      this.sp = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.3 - i * .34, .07, .34), this.m); m.userData.i = i; this.sp.push(m); g.add(m); } // 拱門前三階冰階
      st.scene.add(g);
    }
    // x,z 是繞彎的中心；朝籃框 hx,hz；往 sd 那側滑。拱門立在離籃框遠的那邊，不擋住投籃
    go(x, z, hx, hz, sd) { this.t = 0; const g = this.g; g.visible = true; g.position.set(x, 0, z); g.rotation.y = Math.atan2(hx, hz); this.bk = 0; this.fl.rotation.y = Math.random(); this.c[0].position.set(0, 0, 0); this.c[1].position.set(-.98, 0, -1.75); this.c[2].position.set(.98, 0, -1.75); this.sp.forEach((m, i) => m.position.set(0, .035 + i * .07, -1.1 - i * .3)); }
    step(dt, calm) {
      if (!this.g.visible) return; const t = this.t += dt, E = .95, up = (d, s = .16) => { const u = clamp((t - d) / s, 0, 1), k = 1 - u; return 1 - k * k * k; }, end = clamp((t - E) / .3, 0, 1), low = G.q.low || calm;
      this.fl.material.uniforms.t.value = t; this.fl.material.uniforms.k.value = 1 - clamp((t - .8) / .55, 0, 1); this.m.opacity = .62 * (1 - end);
      [[0, .06], [1, .14], [2, .2]].forEach(([i, d]) => { const c = this.c[i], u = up(d); c.visible = u > .01 && end < 1 && !(low && i); c.scale.set(1, Math.max(.01, u), 1); }); const a = up(.3, .18); this.ar.visible = this.cr.visible = a > .01 && end < 1 && !low; this.ar.position.set(0, 2.4 - .5 * (1 - a), -1.75); this.ar.scale.set(1, Math.max(.01, a), 1); this.cr.position.set(0, 2.4 + 1.42 * a, -1.75); this.cr.scale.setScalar(Math.max(.01, up(.42, .14)));
      this.sp.forEach((m, i) => { const u = up(.04 + i * .06, .12); m.visible = u > .01 && end < 1 && !low; m.scale.set(1, Math.max(.01, u), 1); });
      if (t > E && !this.bk) { this.bk = 1; const r = this.g.rotation.y, C = this.g.position; for (const c of this.c) if (c.visible) { const x = C.x + c.position.x * cos(r) + c.position.z * sin(r), z = C.z - c.position.x * sin(r) + c.position.z * cos(r); for (const y of [.4, 1.2, 2]) this.st.puff(low ? 2 : 6, x, y, z, { c: '#dff5ff', s: 1.5, up: 1.1, l: .6, sz: .11, a: .9, g: 6, gr: 0 }); } } if (end >= 1 && t > 1.6) this.g.visible = false;
    }
    hide() { this.g.visible = false; this.t = 9; }
  }
  // ---------- 每招自己的大場面 ----------
  // [動作做到第幾秒, 種類, 花紋, 顏色, 半徑, 高, 幾秒, 跟著人, 往外擴]。種類：f 地上、t 圍住身體的光柱、b 燈塔光束、k 踏地的震波
  const { mat, FLOOR, tube, S: SH } = G.FXK, CUE = {
    perch: [[.02, 'f', 'pool', '#ffd86a', 1.5, 0, .9, 2], [.02, 't', 'cone2', '#ffd060', 1.15, 2.3, .86, 2]],
    pivot: [[.08, 'k', 0, '#ffb060'], [.26, 'k', 0, '#ffb060'], [.08, 'f', 'crack', '#ff8a2a', 1.3, 0, .34, 0, .4], [.26, 'f', 'crack', '#ff8a2a', 1.9, 0, .4, 0, .4], [.4, 't', 'twist', '#e08a40', .62, 1.9, .4, 1]],
    bulwk: [[.1, 'f', 'steel', '#ffd24a', 1.3, 0, .5, 1, .3], [.2, 't', 'hexw', '#ffd24a', 1.15, 2.1, .42, 1, .4], [.3, 'f', 'aim', '#ffe08a', 2.7, 0, .45, 0, .7]],
    post: [[.12, 'k', 0, '#ff7a5a'], [.13, 'f', 'rose', '#ff4a4a', 1.2, 0, .42, 0, .4], [.45, 'k', 0, '#ff7a5a'], [.45, 'f', 'rose', '#ff6a3a', 1.6, 0, .5, 0, .4], [.66, 't', 'gate', '#ffb08a', 1.1, 2.3, .5, 0]],
    ripple: [[0, 'f', 'ebb', '#5ad8ff', 2.4, 0, .34, 1], [.27, 't', 'water', '#5ad8ff', 1, 1.5, .42, 1, .4], [.3, 'f', 'ripple', '#8af0ff', 2.7, 0, .6, 0, .6]],
    dropst: [[.31, 'k', 0, '#d8b080'], [.31, 'f', 'crack', '#c89050', 2.7, 0, .8, 0, .6], [.31, 't', 'rock', '#c8a070', 2, .8, .4, 0, .7], [.5, 'k', 0, '#d8b080']],
    stomp: [[.15, 'k', 0, '#ff5a1e'], [.15, 'f', 'lava', '#ff4a1a', 1.7, 0, .9, 0, .6], [.16, 't', 'gey', '#ff6a1a', .42, 3.6, .6, 0, .3], [.5, 't', 'flame', '#ff7a2a', .7, 2.2, .3, 1]],
    selfp: [[.1, 'f', 'aim', '#8affc4', .8, 0, .34, 0, .4], [.12, 'f', 'pool', '#5affb0', .8, 0, .5, 2], [.52, 'f', 'aim', '#8affc4', 1.3, 0, .4, 1, .6]],
    read: [[.06, 'f', 'aim', '#b48aff', 1.5, 0, .5, 1], [.38, 't', 'twist', '#a070ff', .6, 1.9, .34, 1]],
    hide: [[.04, 'f', 'moonl', '#7a3aff', 1.6, 0, .75, 1], [.12, 't', 'twist', '#6a2aff', .74, 2.1, .5, 1]],
    ember: [[.02, 'f', 'lava', '#ff6a1a', 1.3, 0, .6, 0, .4], [.2, 't', 'flame', '#ff8a2a', .72, 2.5, .55, 1, .3], [.48, 'f', 'flameR', '#ff9a2a', 1.8, 0, .4, 0, .7]],
    charge: [[.08, 'k', 0, '#ff5a3a'], [.27, 'k', 0, '#ff5a3a'], [.08, 'f', 'lava', '#ff3a1a', 1.3, 0, .7, 0, .5], [.27, 'f', 'lava', '#ff3a1a', 1.8, 0, .8, 0, .5], [.36, 't', 'flame', '#ff3a1a', .7, 1.5, .36, 1]],
    yoyo: [[.02, 'f', 'swirl', '#ff4a7a', 1.7, 0, .7, 1], [.3, 'f', 'volt', '#ff7a9a', 1.3, 0, .4, 1], [.32, 't', 'volt2', '#ff5a8a', .66, 1.2, .34, 1]],
    orbit: [[.02, 'f', 'ripple', '#2ab0ff', 1.6, 0, .6, 1], [.06, 't', 'water', '#2a90ff', .85, 1.3, .55, 1], [.56, 't', 'water', '#5ad0ff', 1.3, 2, .4, 0, .5]],
    rewind: [[0, 'f', 'clock', '#5affd0', 1.9, 0, .74, 0, .2], [.32, 't', 'twist', '#5affd0', .6, 1.9, .32, 1]],
    glide: [[.02, 'f', 'ice', '#a8ecff', 2, 0, .9, 0], [.24, 't', 'twist', '#c8f4ff', .72, 2, .46, 1], [.5, 'f', 'ice', '#dff8ff', 1.5, 0, .6, 0]],
    arc: [[.34, 'f', 'aim', '#ffb45a', 1.3, 0, .5, 1], [.4, 't', 'ray2', '#ffc87a', .5, 3.4, .34, 1]],
    bump: [[.1, 'k', 0, '#a8d0f0'], [.42, 'k', 0, '#a8d0f0'], [.1, 'f', 'steel', '#5aa0e8', 1.3, 0, .34, 0, .5], [.42, 'f', 'steel', '#6ab4ff', 1.9, 0, .4, 0, .5]],
    jab: [[.08, 'f', 'aim', '#ff8a6a', .9, 0, .3, 0, .4], [.32, 'f', 'aim', '#ff6a5a', 1.3, 0, .34, 0, .4], [.56, 'f', 'aim', '#ff4a3a', 1.7, 0, .5, 1, .4]],
    moonfl: [[.16, 'f', 'moonl', '#8f9fff', 2.2, 0, .7, 0, .3], [.2, 't', 'twist', '#aab8ff', .8, 2.3, .5, 1], [.64, 'f', 'moonl', '#c0ccff', 1.5, 0, .5, 0, .5]],
    cyclon: [[.04, 'f', 'swirl', '#4ad8f0', 1.7, 0, .36, 1], [.05, 't', 'twist', '#5ae0f4', .85, 2.2, .34, 1], [.4, 'f', 'swirl', '#8af4ff', 2.1, 0, .36, 1], [.4, 't', 'twist', '#9af0ff', 1.05, 2.5, .34, 1, .3]],
    tofu: [[.04, 'f', 'goo', '#6a5c40', 1.1, 0, .55, 1], [.12, 'f', 'swirl', '#b89a60', 1.5, 0, .44, 1]]
  };
  const XS = { pool: 'v=smoothstep(1.,.15,r)*.55+ln(r-.86,.03)*.9;v*=step(r,1.);', cone2: 'v=.10+.55*pow(vUv.y,2.)+.4*ln(vUv.y-.02,.03);', ebb: 'float q=r+t*2.6;v=pow(.5+.5*sin(q*20.),6.)*smoothstep(1.,.5,r)*smoothstep(.05,.3,r)*(.6+.6*vn(p*6.));', rose: 'float q=.32+.5*abs(cos(a*2.5)),w=.18+.3*abs(sin(a*2.5));v=ln(r-q,.03)*1.3+ln(r-w,.022)+smoothstep(q,q-.5,r)*.22;', gate: 'float q=abs(fract(vUv.x*16.)-.5);v=smoothstep(.16,.05,q)*.95+ln(vUv.y-.12,.03)+ln(vUv.y-.5,.022)+ln(vUv.y-.9,.03);float d=max(0.,1.-t*9.);v*=step(d,vUv.y);', hexw: 'vec2 h=vUv*vec2(15.,5.);h.y+=.5*step(1.,mod(h.x,2.));vec2 q=abs(fract(h)-.5);float e=max(q.x*.9+q.y*.5,q.y);v=smoothstep(.38,.48,e)*.6+.03+.2*vn(floor(h)*3.+floor(t*9.))*step(.6,vn(floor(h)*7.));', rock: 'float n=vn(vec2(floor(vUv.x*22.)*3.7,1.));v=step(vUv.y,n*.9)*(.5+.5*vn(vUv*vec2(60.,9.)))*.8;', gey: 'float n=vn(vec2(vUv.x*9.,vUv.y*3.5-t*9.))*.6+vn(vec2(vUv.x*22.,vUv.y*8.-t*14.))*.4;v=smoothstep(.34+vUv.y*.3,.85,n)*.75*smoothstep(t*7.,t*7.-.3,vUv.y);col=mix(vec3(1.25,.42,.04),vec3(1.05,.08,.01),vUv.y+.3*n);', crack: 'float s=floor((a+3.1416)*1.4324),h=fract(sin(s*12.7)*43.7),q=(fract((a+3.1416)*1.4324)-.5)/1.4324*r;q+=(vn(p*7.)-.5)*.16;float L=.55+h*.42;v=ln(q,.012+.02*(1.-r))*step(r,L)*1.5+ln(q,.07)*step(r,L)*.35;float w=(vn(p*5.+4.)-.5)*.14;v+=ln(r-.46+w,.012)*step(.45,vn(p*3.))*.9;v+=smoothstep(.34,0.,r)*.35;v*=smoothstep(1.,.8,r);', steel: 'float h=max(abs(p.x)*.866+abs(p.y)*.5,abs(p.y));v=ln(h-.8,.02)*1.4+ln(h-.68,.01)*.8+smoothstep(.3,.8,h)*step(h,.8)*.22;v+=ln(abs(p.x)*.5+p.y-.1,.03)*step(h,.5)+ln(abs(p.x)*.5+p.y+.14,.03)*step(h,.5);v*=step(h,.9);', clock: 'v=ln(r-.95,.03)*1.4+ln(r-.7,.012)*.6;float q=abs(fract(a*1.90986+.5)-.5)/1.90986*r;v+=ln(q,.02)*step(.78,r)*step(r,.92);float w=a+t*13.;v+=ln(abs(sin(w*.5))*r,.03)*step(0.,cos(w*.5))*step(r,.66)*1.4;w=a+t*4.;v+=ln(abs(sin(w*.5))*r,.045)*step(0.,cos(w*.5))*step(r,.42)*1.2;v+=smoothstep(1.,.2,r)*.16;v*=step(r,1.);', flameR: 'float n=vn(vec2(cos(a),sin(a))*3.+t*3.);v=ln(r-.62-n*.3,.16)*1.3;col=mix(vec3(1.7,.62,.06),vec3(1.5,.12,.01),r);v*=smoothstep(1.,.85,r);', volt2: 'float n=vn(vec2(vUv.x*14.,floor(t*20.)));v=ln(vUv.y-.25-n*.5,.05)*1.8+ln(vUv.y-.35-n*.35,.03);v*=.9;', ray2: 'v=pow(1.-vUv.y,1.4)*(.25+.6*pow(vn(vec2(vUv.x*18.,vUv.y*3.-t*5.)),2.));', beam: 'float w=abs(p.x);v=(pow(1.-w,1.6)*.55+pow(1.-w,9.)*.5)*(1.-vUv.y*.8)*smoothstep(0.,.05,vUv.y);col=mix(vec3(1.3,1.2,.95),c,vUv.y);' };
  const BEAM = () => { const g = new THREE.PlaneGeometry(2, 1, 1, 6).translate(0, .5, 0).rotateX(Math.PI / 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getZ(i); a.setX(i, a.getX(i) * (.035 + u * .3)); a.setY(i, -u * .36); } return g; };
  P.sigWarm = function () { // 開場就把這六個人要用的先做好，第一次出招才不會卡
    const S = this.st.scene; for (const e of this.cu || []) { S.remove(e.o); e.o.traverse(m => { if (m.geometry) { m.geometry.dispose(); m.material.dispose(); } }); } this.cu = []; if (!this.M) return;
    this.M.p.forEach(p => (CUE[p.sig] || []).forEach((c, n) => { if (c[1] === 'k') return; const m = mat(c[3], c[1] === 'b' ? XS.beam : (XS[c[2]] || SH[c[2]]) + (c[1] === 't' ? 'v*=smoothstep(.02,.6,abs(dot(normalize(vN),normalize(vV))))' + (c[2] === 'cone2' ? ';' : '*smoothstep(1.,.55,vUv.y);') : '')); let o; if (c[1] === 'b') { o = new THREE.Group(); for (const r of [0, Math.PI]) for (const z of [0, Math.PI / 2]) { const q = new THREE.Mesh(BEAM(), m), h = new THREE.Group(); q.rotation.z = 0; h.rotation.y = r; h.add(q); if (z) { q.geometry.dispose(); q.geometry = BEAM(); const A = q.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i); A.setXYZ(i, 0, y + x, A.getZ(i)); } } o.add(h); } } else o = new THREE.Mesh(c[1] === 'f' ? FLOOR() : tube(c[2] === 'cone2' ? .09 : 1, 1, 1, 28), m); o.traverse(q => { q.frustumCulled = false; q.renderOrder = 2; }); o.visible = false; S.add(o); this.cu.push({ i: p.id, n, c, m, o, t: 99 }); }));
  };
  // 光束轉到正對鏡頭時調暗，才不會整個畫面白掉
  const CAMV = new THREE.Vector3(), facing = (v, y) => { v.st.cam.getWorldDirection(CAMV); const l = Math.hypot(CAMV.x, CAMV.z) || 1; return Math.abs((CAMV.x * Math.sin(y) + CAMV.z * Math.cos(y)) / l); };
  // b 是這個人的模型，q 記住上一格做到第幾秒
  P.sigCue = function (q, p, dt) {
    const w = p.st === 'cross' && p.f ? p.f.m : '', L = w && CUE[w]; if (L) { const a = q.cT == null || q.cM !== w || p.t < q.cT ? -1 : q.cT; L.forEach((c, n) => { if (a < c[0] && p.t >= c[0]) { if (c[1] === 'k') { const S = this.st, low = G.q.low; S.ring(p.x, .05, p.z, c[3], 2.2, .4); S.puff(low ? 6 : 16, p.x, .06, p.z, { c: '#f0dcc8', s: 2.6, up: .9, l: .5, sz: .3, a: .55 }); S.puff(low ? 4 : 10, p.x, .1, p.z, { c: c[3], s: 2.2, up: 2.6, l: .5, sz: .12, a: 1, g: 6, gr: 0 }); if (!this.calm) this.shk = Math.max(this.shk || 0, .35); G.audio.play('land', .55, .6, p.x / 12); return; } const e = (this.cu || []).find(e => e.i === p.id && e.n === n); if (e) { e.t = 0; e.x = p.x; e.z = p.z; } } }); q.cT = p.t; q.cM = w; } else q.cT = null;
    const B = this.b[p.id]; for (const e of this.cu || []) if (e.i === p.id) { const c = e.c; if (e.t >= c[6]) { e.o.visible = false; continue; } const u = e.t / c[6], g = c[8] ? 1 - c[8] + c[8] * (1 - (1 - u) ** 3) : 1; e.o.visible = B ? B.root.visible : true; e.m.uniforms.t.value = e.t; e.m.uniforms.k.value = Math.min(1, u * 7) * Math.min(1, (1 - u) * 3) * (c[1] === 't' ? .8 : c[1] === 'b' ? .5 * (1 - .75 * Math.max(0, facing(this, e.o.rotation.y))) : 1); const bl = this.M.ball, fb = c[7] === 2 && bl.mode === 'held' && bl.owner === p, x = fb ? bl.x : c[7] ? p.x : e.x, z = fb ? bl.z : c[7] ? p.z : e.z; /* 2＝跟著球 */ if (c[1] === 'b') { e.o.position.set(x, p.c.h * 1.3, z); e.o.rotation.y = e.t * 11.5 * (p.f && p.f.sd || 1); e.o.scale.setScalar(c[4]); } else if (c[1] === 'f') { e.o.position.set(x, .03 + e.n * .004, z); e.o.scale.setScalar(c[4] * g); } else { e.o.position.set(x, .03, z); e.o.scale.set(c[4] * g, fb && bl.y > .6 ? bl.y : c[5], c[4] * g); } e.t += dt; }
  };
  const { sigFx, sigStep, setMatch, event, showTeam } = P;
  P.sigFx = function (e, p, pan, few) {
    const w = e.m; if (!D[w]) return sigFx.call(this, e, p, pan, few); const A = G.audio, S = this.st, c = D[w].c, q = e.q1 >= 0 ? this.M.p[e.q1] : null, k = T[w], y = Y[w]; this.b[e.p].sgA = 0; A.play(k[1], .6, k[2], pan); if (k[3]) setTimeout(() => A.play(k[3], .45, k[4], pan), 130);
    if (y[0] === 'r' || y[1] === 'r') S.ring(p.x, .05, p.z, c, 1.4, .36); if (y === 'rrt') for (const d of [130, 260]) setTimeout(() => S.ring(p.x, .05, p.z, c, 1.5 + d / 200, .36), d); // 漣漪：三圈，一圈比一圈大
    if (y.includes('d')) S.puff(few(9), p.x, .05, p.z, { c: w === 'glide' ? '#e0f6ff' : '#f0e4d8', s: 1.3, up: .7, l: .45, sz: .28, a: .5 }); if (y.includes('b')) S.puff(few(14), p.x, .35, p.z, { c, s: 2, up: .9, vx: e.hx * 2.6, vz: e.hz * 2.6, l: .36, sz: .2, a: .85, gr: 0 });
    if (w === 'icehal') { const h = this.pal = this.pal || new Palace(S); h.go(e.x + e.hz * e.sd * 1.15 - e.hx * .15, e.z - e.hx * e.sd * 1.15 - e.hz * .15, e.hx, e.hz, e.sd); }
    if (q) this.sgL = { i: e.q1, w: k[0], c, t: .9 };
  };
  P.sigStep = function (q, p, dt, b) {
    sigStep.call(this, q, p, dt, b); this.sigCue(q, p, dt); if (p.id === 0 && this.pal) this.pal.step(dt, this.calm); const w = p.st === 'cross' && p.f ? p.f.m : ''; if (!D[w]) { q.sxA = 0; return; } const S = this.st, L = G.q.low, y = Y[w], c = D[w].c, own = b.mode === 'held' && b.owner === p, n = Math.min(6, q.sxA = (q.sxA || 0) + dt * (L ? 26 : 60)) | 0; q.sxA -= n;
    for (let i = 0; i < n; i++) { if (y.includes('t') && own) S.puff(1, b.x, b.y, b.z, { c: i % 3 ? c : '#ffffff', s: .06, up: .1, l: .32, sz: .2, a: .85, r: .03, gr: -.4 });
      if (y.includes('a')) { const ice = w === 'icehal' || w === 'glide'; if (ice) S.puff(1, p.x, .04, p.z, { c: i % 2 ? '#ffffff' : c, s: .5, up: .9, l: .5, sz: .09, a: 1, r: .12, g: 3, gr: 0 }); else S.puff(1, p.x, .2 + Math.random() * 1.2, p.z, { c: i % 3 ? c : '#ffffff', s: .15, up: .2, l: .28, sz: .19, a: .7, r: .16, gr: -.4 }); } }
  };
  P.setMatch = function (...a) { if (this.pal) this.pal.hide(); const r = setMatch.apply(this, a); this.sigWarm(); return r; };
  P.showTeam = function (...a) { for (const e of this.cu || []) { e.t = 99; e.o.visible = false; } return showTeam.apply(this, a); };
  P.event = function (e, me) { event.call(this, e, me); if (e.k === 'flare') { const S = this.st; S.ring(e.x, .05, e.z, '#ff9a2a', 2, .4); S.puff(G.q.low ? 8 : 18, e.x, .4, e.z, { c: '#ffb040', s: 2, up: 1.6, l: .4, sz: .24, a: .9, gr: -.3 }); G.audio.play('blaze', .4, 1.4, e.x / 12); } if ((e.k === 'dead' || e.k === 'over') && this.pal) this.pal.hide(); };
}
