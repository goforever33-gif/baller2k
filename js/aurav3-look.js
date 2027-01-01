'use strict';
// 登場專用的外觀（S08 材質、S09 頭髮、S11 燈光）：只改登場那一個 AURA 的材質，比賽裡的角色和其他人都不受影響
// 每個材質原本的著色照舊，最後在輸出前多一層：主光、暗部顏色、輪廓光、髮絲亮帶、布料和皮膚
{
  const V3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), V4 = () => ({ value: new THREE.Vector4() });
  const HEAD = 'uniform vec3 lD,lC,lA,lR,lRd,lB;uniform float lOn,lT,lM,lAu;float aw(vec3 p){float y=p.y*3.1+p.x*1.3;return .5+.5*sin(y-lM*2.3+1.4*sin(y*.6+lM*.8));}\n';
  const END = '#include <encodings_fragment>';
  // 有立體方向的材質：N 是朝向、V 是看向鏡頭
  const lit = (kind) => `{vec3 N=normalize(normal),V=normalize(vViewPosition);float nl=dot(N,lD),s=smoothstep(${kind === 'face' ? '-.75,.35' : '-.30,.42'},nl),nv=clamp(dot(N,V),0.,1.);vec3 c0=gl_FragColor.rgb,c=c0;
${kind === 'hair' ? `float lm=dot(c0,vec3(.3,.59,.11));c*=mix(.62,1.,smoothstep(.10,.55,lm));c=mix(c,c*c*1.25,.35); /* 壓住頭頂過亮，髮束之間拉開 */
float st=fract(sin(floor(vHr2.x*9.+vHr2.y*0.)*91.7)*437.5),bd=N.y-.30-.10*(st-.5)+.05*sin(vHr2.x*70.);float sp=exp(-bd*bd*46.)*smoothstep(.15,.6,lm)*(.45+.75*st);c+=sp*mix(vec3(.55,1.,.92),lC,.4)*.30*s;c*=mix(.74,1.,smoothstep(-.16,.02,vHr2.z));` : ''}
${kind === 'skin' || kind === 'face' ? `{float pk=smoothstep(.10,.32,c0.r-c0.g)*step(c0.g,c0.b*1.25);c=mix(c,dot(c0,vec3(.3,.59,.11))*vec3(1.17,.955,1.00),pk*.72);} /* 皮膚暗部不要那麼粉 */c+=vec3(.30,.085,.06)*s*(1.-s)*.55*c0;c=mix(c,c*vec3(1.,.90,.89),.55*pow(1.-nv,1.6));` : ''}
${kind === 'face' ? `vec2 ck=vec2(abs(vFp.x)-.046,vFp.y-.062);c=mix(c,c*vec3(1.05,.80,.80),.55*exp(-dot(ck,ck)*2600.)*step(0.,vFp.z));c*=mix(vec3(.80,.74,.84),vec3(1.),smoothstep(-.012,.030,vFp.y));c*=mix(vec3(.84,.78,.86),vec3(1.),smoothstep(.148,.108,vFp.y)); /* 臉頰、下巴、瀏海底下 */` : ''}
c*=mix(lA,lC,s);float fr=pow(1.-nv,${kind === 'face' ? '4.' : '2.6'}),rm=fr*smoothstep(-.15,.55,dot(N,lRd));c+=vec3(.10,.62,.60)*lAu*aw(vViewPosition)*fr*${kind === 'face' ? '.10' : kind === 'hair' ? '.55' : '.40'}*smoothstep(-.5,.4,N.y+abs(N.x)*.6); /* 極光掠過：只在邊緣和朝上的面回應 */c+=lR*rm*${kind === 'face' ? '.35' : kind === 'hair' ? '.9' : '.75'};c+=lB*fr*smoothstep(-.1,.6,-N.y)*.6;gl_FragColor.rgb=mix(c0,max(c,0.),lOn);}\n`;
  const flat = '{gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*(lA*.35+lC*.65),lOn);}\n';
  const eyes = `{vec3 c=gl_FragColor.rgb;if(vUv.x>.53&&vUv.y<.42){vec2 e=(vUv-vec2(vUv.x<.75?.626:.874,.254))/vec2(.059,.132);float r=length(e),q=smoothstep(1.02,.92,r);
c*=mix(1.,mix(.55,1.35,smoothstep(-.75,.75,e.y)),q);c+=vec3(.10,.85,.80)*q*smoothstep(-.1,.9,e.y)*exp(-pow((r-.62)*4.,2.))*.55;c*=1.-.55*smoothstep(.80,.95,r)*q; /* 虹膜：上深下亮、外圈收邊 */
vec2 h=(e-vec2(-.30,-.42))/vec2(.24,.20),k=(e-vec2(.32,.46))/vec2(.13,.11);c+=vec3(1.,1.02,1.05)*(smoothstep(1.,.75,length(h))*.95+smoothstep(1.,.6,length(k))*.5)*lT;c+=vec3(.05,.55,.55)*q*lAu*smoothstep(-.2,.8,e.y)*(.25+.45*sin(lM*1.7+e.x*3.)*.5);}gl_FragColor.rgb=mix(gl_FragColor.rgb,c*mix(vec3(1.),lA*.3+lC*.7,.6),lOn);}\n`;
  // 球衣星點：原本是方塊，改成圓的、有大有小
  const DOT = 'vec3(.8,.95,1.)*step(.985,fract(sin(dot(floor(p.xy*150.),vec2(12.9,78.2)))*43758.5))*(1.-u)', DOT2 = 'v3st(p.xy)*(1.-u)', DOTF = 'vec3 v3st(vec2 p){vec3 o=vec3(0.);for(int i=0;i<2;i++){float z=i==0?62.:118.;vec2 g=floor(p*z),f=fract(p*z)-.5;float h=fract(sin(dot(g,vec2(12.9,78.2)+float(i)*3.))*43758.5),k=fract(h*77.);vec2 c=(vec2(fract(h*13.),fract(h*31.))-.5)*.5;float d=length(f-c),r=i==0?.10+.09*k:.13;o+=step(i==0?.965:.955,h)*(smoothstep(r,r*.35,d)*(i==0?1.:.55)+(i==0?exp(-d*9.)*.18:0.))*mix(vec3(.75,.95,1.),vec3(1.,.92,.8),k);}return o;}\n';
  const rep = (s, a, b) => s.split(a).length === 2 ? s.replace(a, () => b) : s;
  G.V3Look = B => {
    const U = { lD: V3(-.4, .6, .7), lC: V3(1, 1, 1), lA: V3(1, 1, 1), lR: V3(), lRd: V3(.8, .3, -.4), lB: V3(), lOn: { value: 1 }, lT: { value: 1 }, lM: { value: 0 }, lAu: { value: 0 }, uS1: V4(), uS2: V4(), uD1: V3(), uD2: V3(), uDc: V3() };
    B.root.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !o.material.visible) return; const m = o.material, old = m.onBeforeCompile, key = m.customProgramCacheKey, toon = m.isMeshToonMaterial, kind = toon ? m.skinning && m.map ? 'hair' : !m.skinning ? 'face' : 'skin' : m.transparent ? 'eye' : 'flat';
      const n = m.clone(); n.extensions = m.extensions; n.customProgramCacheKey = () => key.call(m) + 'v3' + kind; o.material = n;
      n.onBeforeCompile = (s, r) => { old.call(m, s, r); Object.assign(s.uniforms, U); let v = s.vertexShader, f = s.fragmentShader;
        // S09：每一束頭髮有自己的延遲，髮尾比髮根慢；衣襬也慢一點
        if (toon && m.skinning && v.includes('uniform vec4 uSw;')) { v = v.replace('uniform vec4 uSw;', '@@').split('uSw').join('gSw').replace('@@', 'uniform vec4 uSw,uS1,uS2;uniform vec3 uD1,uD2,uDc;uniform float lT;vec4 gSw;'); v = v.replace('void main() {', 'void main() {\n' + (kind === 'hair' ? 'float hA=atan(position.x,position.z-.02),hH=.5+.30*sin(hA*7.+1.3)+.20*sin(hA*16.+4.),hD=clamp((1.62-position.y)/.60,0.,1.);gSw=mix(uSw,mix(uS1,uS2,hH),hD*(.55+.45*hH));gSw.xyz*=1.+hD*(.75+(hH-.5)*.7);gSw.xyz+=mix(uD1,uD2,hH)*(.45+.55*hD);gSw.x+=.012*sin(hH*40.+position.y*7.)*hD*length(gSw.xyz)*6.;' : 'gSw=mix(uSw,uS1,.6);gSw.xyz+=uDc;')); }
        if (kind === 'hair') { v = 'varying vec3 vHr2;\n' + v.replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec2 hO=position.xz+vec2(0.,.03);transformed.xz+=hO/max(length(hO),.03)*(max(gSw.y,0.)*(.45+.55*hH)+min(gSw.y,0.)*.25)*hD*hD*(1.-smoothstep(.0,.06,position.z)*.75);} /* 髮尾被風抬起時往外散 */\nvHr2=vec3(atan(position.x,position.z-.02),position.y,position.z);'); f = 'varying vec3 vHr2;\n' + f; }
        if (f.includes('floor(p.xy*150.)')) f = DOTF + rep(f, DOT, DOT2);
        f = HEAD + f.replace(END, (toon ? lit(kind) : kind === 'eye' ? eyes : flat) + END); if (kind === 'flat' && m.skinning && v.includes('uniform vec4 uSw;')) v = v.replace('uniform vec4 uSw;', '@@').split('uSw').join('gSw').replace('@@', 'uniform vec4 uSw,uS1;uniform vec3 uDc;vec4 gSw;').replace('void main() {', 'void main() {\ngSw=mix(uSw,uS1,.6);gSw.xyz+=uDc;'); /* 描線要跟布一起動 */
        if (kind === 'flat' && v.includes('uniform float uBk;')) { v = 'varying vec3 vLP;\n' + v.replace('#include <project_vertex>', 'vLP=position*uBk;\n#include <project_vertex>'); f = 'varying vec3 vLP;\n' + f.replace('void main() {', 'void main() {\nif(vLP.y>1.415&&length(vLP.xz+vec2(0.,.01))<.062)discard; /* 脖子上斷掉的描線 */'); } s.vertexShader = v; s.fragmentShader = f; };
      n.needsUpdate = true; });
    return U;
  };
  // S09：髮尾和衣襬是掛在身上的重物，受慣性、彈力、空氣阻力。先把整段算成表，播放只查表，所以卡頓、倒帶、重播都一樣
  // w 彈力、z 阻尼、a 空氣拉多少（往下掉時空氣把髮尾往上帶）、m 最遠偏多少
  const KD = [{ b: 'chest', o: [0, -.30, -.12], w: 8.6, z: .40, a: .105, m: .20 }, { b: 'chest', o: [0, -.34, -.10], w: 6.4, z: .48, a: .150, m: .26 }, { b: 'hips', o: [0, -.05, 0], w: 13, z: .42, a: .045, m: .09 }];
  G.V3Hair = (B, pose, end) => {
    const HZ = 60, SUB = 4, n = Math.ceil(end * HZ) + 1, PB = ['hips', 'chest', 'haL', 'faL', 'haR', 'thR', 'head'], PT = {}, up = [1, 1], hits = [], FT = new Float32Array(n * 3), T = KD.map(() => new Float32Array(n * 3)), S = KD.map(() => ({ q: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3() })), r = new THREE.Vector3(), d = new THREE.Vector3(), a = new THREE.Vector3(), Q = new THREE.Quaternion(), rv = new THREE.Vector3(), c = new THREE.Vector3(), dt = 1 / HZ / SUB;
    for (let i = 0; i < n; i++) { pose(i / HZ); B.root.updateMatrixWorld(true); ['L', 'R'].forEach((K, j) => { const f = B.bones['ft' + K], y = Math.min(f.localToWorld(r.set(0, -.094, .15)).y, f.localToWorld(rv.set(0, -.094, -.055)).y), x = (r.x + rv.x) / 2, z = (r.z + rv.z) / 2; if (y > .045) up[j] = 1; else if (y < .022 && up[j]) { up[j] = 0; hits.push([x, z, i / HZ, i / HZ < 3.6 ? 1 : .55]); } }); PB.forEach(b => B.bones[b].getWorldPosition(r).toArray(PT[b] || (PT[b] = new Float32Array(n * 3)), i * 3)); B.bones.haL.localToWorld(r.set(-.01, -.165, .01)).toArray(PT.tipL || (PT.tipL = new Float32Array(n * 3)), i * 3); r.set(0, 0, 1).applyQuaternion(B.bones.hips.getWorldQuaternion(Q)); r.y = 0; r.normalize().toArray(FT, i * 3);
      KD.forEach((k, j) => { const s = S[j], b = B.bones[k.b]; b.localToWorld(r.set(...k.o)); if (!i) { s.q.copy(r); s.r.copy(r); }
        rv.copy(r).sub(s.r).multiplyScalar(HZ); for (let u = 1; u <= SUB; u++) { c.lerpVectors(s.r, r, u / SUB); a.copy(c).sub(s.q).multiplyScalar(k.w * k.w).addScaledVector(rv, 2 * k.z * k.w * (1 - k.a * k.w / (2 * k.z))).addScaledVector(s.v, -2 * k.z * k.w); s.v.addScaledVector(a, dt); s.q.addScaledVector(s.v, dt); } s.r.copy(r);
        d.copy(s.q).sub(r); const l = d.length(); if (l > 1e-5) d.multiplyScalar(k.m * Math.tanh(l / k.m) / l); b.getWorldQuaternion(Q); d.applyQuaternion(Q.invert()); if (j < 2) d.z = Math.min(d.z, .03); /* 不往身體裡鑽 */ d.toArray(T[j], i * 3); }); }
    const at = (A, t, o) => { const x = Math.max(0, Math.min(n - 1.001, t * HZ)), i = x | 0, f = x - i; o.set(A[i * 3] + (A[i * 3 + 3] - A[i * 3]) * f, A[i * 3 + 1] + (A[i * 3 + 4] - A[i * 3 + 1]) * f, A[i * 3 + 2] + (A[i * 3 + 5] - A[i * 3 + 2]) * f); return o; };
    return { T, hits, pos: (b, t, o) => at(PT[b], t, o), fwd: (t, o) => at(FT, t, o), put(U, t, on = 1) { at(T[0], t, U.uD1.value); at(T[1], t, U.uD2.value); at(T[2], t, U.uDc.value); for (const k of ['uD1', 'uD2', 'uDc']) U[k].value.multiplyScalar(on); } };
  };
}
