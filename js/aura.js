'use strict';
// AURA：極光的共用畫法（大招 titan6.js、常駐特效、進場動畫都用同一套），下面接她的進場動畫 G.Love
{
  // aur(x,y,t)：一片極光幕，x 橫向、y 高度 0～1，下緣亮、光絲往上拉。auC(s)：薄荷→青→藍→紫→玫瑰
  // hrtC(p,t,g)：愛心的極光。愛心輪廓就是光幕的下緣，光絲從輪廓往上升；g 0～1 從尖端往兩邊畫出來。愛心尖在 (0,0)，頂端約 1.1
  G.auGL = `float aH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float aN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(aH(i),aH(i+vec2(1,0)),f.x),mix(aH(i+vec2(0,1)),aH(i+1.),f.x),f.y);}
vec3 auC(float s){vec3 c=mix(vec3(.30,1.25,.74),vec3(.04,.92,.98),smoothstep(0.,.26,s));c=mix(c,vec3(.13,.34,1.25),smoothstep(.2,.52,s));c=mix(c,vec3(.60,.18,1.15),smoothstep(.45,.8,s));return mix(c,vec3(1.1,.26,.78),smoothstep(.8,1.1,s));}
vec3 aur(float x,float y,float t){x+=.38*sin(x*1.3+t*.35)+.16*sin(x*3.7-t*.5);float b=aN(vec2(x*.8,t*.16+3.)),e=.05+.17*aN(vec2(x*.7+9.,t*.14)),h=y-e,r=aN(vec2(x*7.,t*.5))*.55+aN(vec2(x*21.-t*.6,t*.9))*.45,L=mix(5.2,1.9,r);float I=smoothstep(-.01,.03,h)*exp(-max(h,0.)*L)*(.18+1.35*r*r)*smoothstep(.2,.62,b);I+=exp(-abs(h-.01)*(h<.01?70.:26.))*.34*smoothstep(.3,.7,b);return auC(max(h,0.)*1.35+.16*(b-.4))*I*smoothstep(1.,.72,y);}
vec3 hrtC(vec2 p,float t,float g){float X=abs(p.x),k=.3535534,D=sqrt(max(k*k-(X-.25)*(X-.25),0.)),lo=X<.5?X:.75-D,up=.75+D,ed=smoothstep(.6036,.585,X);vec2 c=vec2(0.,.62);
float aL=atan(X,.62-lo)/3.14159,aU=atan(X,.62-up)/3.14159,mL=smoothstep(g+.03,g-.05,aL),mU=smoothstep(g+.03,g-.05,aU);
float w=p.x*1.+.03*sin(p.x*9.+t),r=aN(vec2(w*17.,t*.6))*.55+aN(vec2(w*47.,t*1.2+4.))*.45,hL=p.y-lo,hU=p.y-up;float iL=smoothstep(-.004,.012,hL)*exp(-max(hL,0.)*mix(9.,3.1,r))*(.16+1.15*r*r)*mL,iU=smoothstep(-.004,.012,hU)*exp(-max(hU,0.)*mix(6.4,1.5,r))*(.2+1.5*r*r)*mU;
vec3 o=(auC(hL*1.1)*iL+auC(hU*1.15+.03)*iU)*ed;
vec2 q=vec2(X,p.y);float d=X+p.y>1.?abs(length(q-vec2(.25,.75))-k):sqrt(min(dot(q-vec2(0.,1.),q-vec2(0.,1.)),dot(q-.5*max(X+p.y,0.),q-.5*max(X+p.y,0.))));float a=atan(X,.62-p.y)/3.14159,m=smoothstep(g+.01,g-.03,a),br=.75+.25*sin(a*22.-t*3.);
o+=(vec3(.75,1.25,1.1)*exp(-d*150.)*1.5+auC(.12+a*.55)*exp(-d*24.)*.42)*m*br+vec3(1.,1.3,1.25)*exp(-d*60.)*exp(-pow((a-g)*18.,2.))*step(g,1.02)*2.2;return o;}
`;
  // ---------- 零件：大招和進場動畫共用 ----------
  G.auMk = (GL, AB) => {
  const PI = Math.PI, random = Math.random, V3 = THREE.Vector3, u1 = v => ({ value: v }), rnd = (a, b) => a + random() * (b - a), nc = (m, ro = 0) => { m.frustumCulled = false; m.renderOrder = ro; return m; };
  const add = (un, vs, fs, o) => new THREE.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: Object.assign({ t: u1(0), k: u1(0) }, un), vertexShader: vs, fragmentShader: 'uniform float t,k;' + GL + fs.replace('#OUT', G.TAIL) }, AB, o));
  // 光幕：圍著她的一圈，角度從正後方量起；正面留空，免得擋住她
  const drape = (R, H, seg) => { const g = new THREE.CylinderGeometry(1, 1, 1, seg, 1, true); return nc(new THREE.Mesh(g, add({ g: u1(0), R: u1(R), H: u1(H), sx: u1(R > 20 ? 5.2 : 3.1), se: u1(R) }, `uniform float t,R,H;varying vec2 q;void main(){float a=atan(position.x,-position.z),y=position.y+.5,r=R*(1.+.07*sin(a*5.+t*.5)+.035*sin(a*11.-t*.8)+.05*y);q=vec2(a,y);gl_Position=projectionMatrix*modelViewMatrix*vec4(sin(a)*r,y*H,-cos(a)*r,1.);}`, `varying vec2 q;uniform float g,sx,se;void main(){float w=smoothstep(2.35,1.5,abs(q.x))*smoothstep(g*3.2,g*3.2-.7,abs(q.x));gl_FragColor=vec4(aur(q.x*sx+se,q.y/max(.05,mix(.35,1.,g)),t)*w*k,1.);#OUT}`)), R > 20 ? -3 : 0); };
  // 水面：真的把光幕和愛心反射進來，再加一圈圈漣漪
  const water = lo => nc(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), add({ o0: u1(new V3()), ro: u1(0), R: u1(0), g: u1(0), gh: u1(0), hs: u1(3.8), s: u1(1), fa: u1(1) }, 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', `varying vec3 w;uniform vec3 o0;uniform float ro,R,g,gh,hs,s,fa;void main(){float c=cos(ro),n=sin(ro);mat2 M=mat2(c,n,-n,c);vec2 l=M*(w.xz-o0.xz)/s;float r=length(l),ed=smoothstep(R,R-1.2,r);if(ed*k<.003)discard;
      float rp=sin(r*8.-t*6.5)*exp(-r*.32)*.05;vec2 N=l/max(r,.01)*rp+(vec2(aN(l*2.6+t*.5),aN(l*2.6-t*.45+7.))-.5)*.075;vec3 e=normalize(w-cameraPosition);vec2 d2=M*e.xz;vec3 d=normalize(vec3(d2.x,-e.y,d2.y)+vec3(N.x,0.,N.y)*1.6);float fr=.20+.8*pow(1.-clamp(d.y,0.,1.),3.);
      float A=dot(d.xz,d.xz),B=dot(l,d.xz),q=B*B-A*(r*r-72.);vec3 o=vec3(0.);if(q>0.){float z=(-B+sqrt(q))/A;vec2 h=l+d.xz*z;float a=atan(h.x,-h.y);o=aur(a*3.1+8.5,d.y*z/7.2/max(.05,mix(.35,1.,g)),t)*smoothstep(.0,1.6,d.y*z)*1.5*smoothstep(2.35,1.5,abs(a))*smoothstep(g*3.2,g*3.2-.7,abs(a));}
      ${lo ? '' : 'if(d.z<-.01){float z=(-2.4-l.y)/d.z;if(z>0.){vec2 h=vec2(l.x+d.x*z,d.y*z);o+=hrtC(vec2(h.x,h.y-.3)/hs,t,gh)*.9;}}'}
      o*=fr*1.3*fa;o+=auC(.1+r*.05)*(exp(-abs(r-R+.5)*3.2)*.8*step(.5,R)+pow(max(0.,sin(r*8.-t*6.5)),10.)*exp(-r*.55)*.30);gl_FragColor=vec4(o*k*ed*smoothstep(16.,9.,r),1.);#OUT}`)), 1);
  // 愛心：輪廓是光幕的下緣，七個星點先亮起再連起來
  const heart = () => nc(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), add({ g: u1(0), st: u1(0), pu: u1(0) }, 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `varying vec2 v;uniform float g,st,pu;float sr(vec2 p,vec2 c,float i){vec2 d=abs(vec2(abs(p.x),p.y)-c);float a=smoothstep(i*.11,i*.11+.18,st),w=.7+.3*sin(t*5.+i*2.);return (exp(-dot(d,d)*2600.)*2.6+exp(-d.x*150.-d.y*17.)*1.3+exp(-d.y*150.-d.x*17.)*1.3+exp(-length(d)*26.)*.35)*a*w;}void main(){vec2 p=vec2((v.x-.5)*2.,v.y*2.4-.25);vec3 o=hrtC(p,t,g);
      float s=sr(p,vec2(0.),0.)+sr(p,vec2(.27,.27),1.)+sr(p,vec2(.5,.5),2.)+sr(p,vec2(.6036,.75),3.)+sr(p,vec2(.5,1.),4.)+sr(p,vec2(.25,1.1036),5.)+sr(p,vec2(0.,1.),6.);o+=mix(vec3(.55,1.2,1.1),vec3(1.2),.4)*s*.75;
      vec2 q=(p-vec2(0.,.55))/(1.+pu*.95)+vec2(0.,.55);float X=abs(q.x);float d=X+q.y>1.?abs(length(vec2(X,q.y)-vec2(.25,.75))-.35355):abs(X-q.y)*.7071;o+=auC(.25+pu*.6)*exp(-d*(46.-26.*pu))*step(.001,pu)*(1.-pu)*(1.-pu)*1.5;
      gl_FragColor=vec4(o*k*smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x)*smoothstep(1.,.8,v.y),1.);#OUT}`)), 2);
  // 光帶：繞著她往上升，頭亮尾細
  const helix = (n, lo) => { const S = lo ? 44 : 80, p = [], ix = []; for (let b = 0; b < n; b++) for (let i = 0; i <= S; i++) { const z = p.length / 3; p.push(i / S, 0, b, i / S, 1, b); if (i < S) ix.push(z, z + 1, z + 2, z + 1, z + 3, z + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return nc(new THREE.Mesh(g, add({ g: u1(0), n: u1(n) }, `uniform float t,n;varying vec3 q;void main(){float u=position.x,b=position.z,a=b*6.28318/n+u*8.2+t*1.5,r=mix(.46,.78+.14*b,u)+.10*sin(u*13.+t*3.+b),w=.10+.42*sin(u*3.1416);q=vec3(u,position.y,b);vec3 p=vec3(sin(a)*r,.06+u*(2.75+.3*b)+(position.y-.25)*w,cos(a)*r);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, `varying vec3 q;uniform float g;void main(){float u=q.x,h=g-u;if(h<0.)discard;float r=aN(vec2(u*46.+q.z*9.,t*2.))*.6+aN(vec2(u*130.,t*3.))*.4,y=q.y;float I=smoothstep(0.,.10,h)*(smoothstep(0.,.10,y)*exp(-y*mix(4.6,1.6,r))*(.35+1.3*r*r)+exp(-abs(y-.08)*26.)*.8)*smoothstep(1.,.6,y)*exp(-h*2.1);vec3 c=auC(y*.75+u*.3+q.z*.06)*I+vec3(.5,1.2,1.05)*exp(-pow((h-.05)*26.,2.))*exp(-pow((y-.10)*11.,2.))*.7;gl_FragColor=vec4(c*k*smoothstep(0.,.05,u),1.);#OUT}`)), 3); };
  // 光塵：慢慢往上飄
  const dust = N => { const g = new THREE.BufferGeometry(), a = [], s = []; for (let i = 0; i < N; i++) { a.push(rnd(-9, 9), rnd(0, 7), rnd(-9, 6)); s.push(random(), random()); } g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 2)); return nc(new THREE.Points(g, add({ H: u1(700) }, 'attribute vec2 s;uniform float t,H;varying vec2 q;void main(){vec3 p=position+vec3(sin(t*.8+s.y*40.)*.4,0.,cos(t*.7+s.x*40.)*.4);p.y=mod(p.y+t*(.35+s.x*.9),7.);q=vec2(s.y,(.55+.45*sin(t*(3.+s.x*5.)+s.y*40.))*smoothstep(0.,.5,p.y)*smoothstep(7.,5.,p.y));vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((.018+.045*s.x*s.x)*H/max(.4,-m.z),1.5,16.);}', 'varying vec2 q;void main(){vec2 p=abs(gl_PointCoord-.5);float r=length(p),I=exp(-r*r*70.)+exp(-p.x*42.-p.y*9.)*.6+exp(-p.y*42.-p.x*9.)*.6;gl_FragColor=vec4(mix(auC(q.x),vec3(1.1),.35)*I*q.y*smoothstep(.5,.3,r)*k*1.4,1.);#OUT}')), 4); };
  const flare = () => nc(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add({}, 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 v;void main(){vec2 p=abs(v-.5)*2.;float r=length(p),I=exp(-r*r*40.)*1.4+exp(-r*5.)*.4+exp(-p.y*75.-p.x*3.2)*1.1+exp(-p.x*75.-p.y*4.6)*.8;gl_FragColor=vec4(mix(auC(.1+r*.8),vec3(1.1,1.2,1.2),exp(-r*5.))*I*k*smoothstep(1.,.6,r),1.);#OUT}')), 5);
  return { add, nc, drape, water, heart, helix, dust, flare };
  };
  G.auFx = G.auMk(G.auGL);
}

// AURA 登場：夜空的極光醒來、垂下來托住她，把她牽引到水面，她睜開眼，極光為她畫出一顆心
// 兩個鏡頭：0～6.20 一鏡到底（仰望夜空 → 環繞落地 → 推到眼睛）、6.20～ 正面全身定場。中間用她左手掃過的極光遮住
G.Love = (() => {
  const { sin, cos, min, max, PI, exp, pow, abs, floor, sqrt } = Math, TAU = PI * 2, D2 = PI / 180, cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, u) => a + (b - a) * u, sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, sg = (s, a, b) => sm((s - a) / (b - a)), bump = (s, c, k) => exp(-pow((s - c) * k, 2)), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // 時間表（秒）
  const PULL = 1, TOE = 3.15, SOLE = 3.30, LFT = 3.45, RESP = 4.15, EYE = 5.47, WIPE = 6.02, CUT = 6.20, HRT = 6.93, STAR = [7.10, 7.24, 7.38, 7.52, 7.70], NAME = [8.00, 8.20, 8.40], END = 8.87;
  // 冰藍、青、珠光紫的極光配色（大招用的配色不動）
  const GL = G.auGL.replace(/vec3 auC\(float s\)\{[^}]*\}/, 'vec3 auC(float s){vec3 c=mix(vec3(.10,.74,1.02),vec3(.27,.84,1.10),smoothstep(0.,.25,s));c=mix(c,vec3(.24,.42,1.08),smoothstep(.2,.52,s));c=mix(c,vec3(.44,.32,1.06),smoothstep(.45,.8,s));return mix(c,vec3(.66,.50,1.10),smoothstep(.8,1.1,s));}'), F = G.auMk(GL, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); // 不動透明度：那裡存著角色的調色記號

  // ---------- 曲線：cv 不會衝過頭（姿勢用），c2 連加速度都連續（鏡頭用） ----------
  const cv = (...a) => { const T = [], V = [], M = []; for (let i = 0; i < a.length; i += 2) { T.push(a[i]); V.push(a[i + 1]); } const n = T.length, d = []; for (let i = 0; i < n - 1; i++) d.push((V[i + 1] - V[i]) / (T[i + 1] - T[i])); for (let i = 0; i < n; i++) { if (!i || i === n - 1 || d[i - 1] * d[i] <= 0) { M.push(0); continue; } const p = T[i] - T[i - 1], q = T[i + 1] - T[i]; M.push(3 * (p + q) / ((2 * q + p) / d[i - 1] + (q + 2 * p) / d[i])); } return s => { if (s <= T[0]) return V[0]; if (s >= T[n - 1]) return V[n - 1]; let i = 0; while (s > T[i + 1]) i++; const h = T[i + 1] - T[i], u = (s - T[i]) / h, v = u * u, w = v * u; return (2 * w - 3 * v + 1) * V[i] + (w - 2 * v + u) * h * M[i] + (3 * v - 2 * w) * V[i + 1] + (w - v) * h * M[i + 1]; }; };
  const c2 = (T, V) => { const n = T.length, h = [], A = [], C = Array(n).fill(0), D = Array(n).fill(0), m = Array(n).fill(0); for (let i = 0; i < n - 1; i++) h.push(T[i + 1] - T[i]); const dl = (V[1] - V[0]) / h[0]; /* 兩端停住 */ C[0] = .5; D[0] = 3 / h[0] * dl; for (let i = 1; i < n; i++) { if (i === n - 1) { const e = (V[n - 1] - V[n - 2]) / h[n - 2], p = 2 - C[n - 2]; D[i] = (-3 / h[n - 2] * e * 1 * 2 / 2 * 1 - D[n - 2] * .5 * 2) / (p); D[i] = (6 / h[n - 2] * (0 - e) - D[n - 2]) / (2 - C[n - 2]); } else { const b = 6 * ((V[i + 1] - V[i]) / h[i] - (V[i] - V[i - 1]) / h[i - 1]), p = 2 * (h[i - 1] + h[i]) - h[i - 1] * C[i - 1]; C[i] = h[i] / p; D[i] = (b - h[i - 1] * D[i - 1]) / p; } } m[n - 1] = D[n - 1]; for (let i = n - 2; i >= 0; i--) m[i] = D[i] - C[i] * m[i + 1]; return s => { s = cl(s, T[0], T[n - 1]); let i = 0; while (i < n - 2 && s > T[i + 1]) i++; const H = h[i], a = (T[i + 1] - s) / H, b = 1 - a; return a * V[i] + b * V[i + 1] + ((a * a * a - a) * m[i] + (b * b * b - b) * m[i + 1]) * H * H / 6; }; };

  let st, S, cam, mcam, mir, sky, fl, he, rb, du, halo, ball, O, ocam, wp, LT, HM, B = null, key = '', keep = null, s = 0, rn = 0, acc = 0, dbg = 0, hh = .885;
  const px = V3(), eye = V3(), look = V3(), t1 = V3(), t2 = V3(), t3 = V3(), t4 = V3(), bl = V3(), bv = V3(), q1 = new THREE.Quaternion(), hL = V3(), hR = V3(), sw = { x: 0, y: 0, z: 0, w: 0, vx: 0, vy: 0, vz: 0, vw: 0, yaw: 0 };
  const U = { uS: { value: 0 }, uG: { value: 0 }, uB: { value: 0 }, uR: { value: Array.from({ length: 8 }, () => V3(0, 0, -9)) }, uP: { value: V3() }, tM: { value: null }, uM: { value: 0 }, mM: { value: new THREE.Matrix4() } };
  // 天空：深靛藍、星星、從正上方往兩邊展開的光幕。水面倒影也用同一段
  const SKY = `uniform float uS,uG,uB;vec3 skyc(vec3 d){float y=d.y,a=atan(d.x,-d.z);vec3 c=mix(vec3(.010,.026,.075),vec3(.003,.007,.028),smoothstep(0.,.5,y))+vec3(.02,.09,.15)*exp(-abs(y)*13.)*(.25+uB);vec2 g=vec2(a*46.*max(.12,sqrt(max(0.,1.-y*y))),y*70.),i=floor(g),f=fract(g)-.5;float h=aH(i);c+=vec3(.7,.9,1.1)*step(.972,h)*exp(-dot(f,f)*46.)*(.5+.5*sin(uS*(2.+h*5.)+h*90.))*smoothstep(.03,.2,y)*smoothstep(.97,.8,y)*.8;
vec2 p=d.xz/(.35+abs(y))*1.25;float n=aN(p*1.1+vec2(uS*.10,3.)),r=aN(vec2(p.x*7.+n*4.,p.y*.9-uS*.35))*.6+aN(vec2(p.x*19.+n*7.,p.y*1.6-uS*.6))*.4,bd=smoothstep(.42,.75,aN(vec2(p.x*1.3+n*1.6+9.,p.y*.35+uS*.05)));c+=auC(.15+.9*n)*r*r*bd*uB*.62*smoothstep(.12,.5,y)*smoothstep(uG*2.6,uG*2.6-1.2,length(p));
float w=smoothstep(uG*3.3,uG*3.3-.9,abs(a));if(y>0.&&uG>0.){float q=mix(.4,1.,uG);c+=(aur(a*2.6+3.,(y+.035)/(.62*q),uS)*.95+aur(a*3.7+20.,(y-.04)/(.8*q),uS*.8+9.)*.6)*w*uB;}return c;}`;
  const mat = (vs, fs, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U, o && o.u), vertexShader: vs, fragmentShader: GL + SKY + fs + G.TAIL + '}' }, o && o.m));

  // ---------- 極光光帶：三條，每條 14 個有重量、有阻尼的控制點。0 在天上，10 是托住她的地方，11～13 是繞過身體的尾端 ----------
  const NC = 14, RIB = `uniform vec3 uC[14];uniform float t,L,W,J;vec3 P(float x){float f=clamp(x,0.,1.)*10.9999,i=floor(f);f-=i;int a=int(i);vec3 A=uC[a],B=uC[a+1],C=uC[a+2],D=uC[a+3];float g=1.-f;return(A*g*g*g+B*(3.*f*f*f-6.*f*f+4.)+C*(-3.*f*f*f+3.*f*f+3.*f+1.)+D*f*f*f)/6.;}`;
  const SILK = `varying vec4 z;varying vec3 wp;varying float X;uniform float e,m;`;
  // z：沿長度、寬度、哪一股、離鏡頭多遠。b 0 主光帶，1～2 薄紗，3 以上細光絲
  const SILKF = `void main(){float u=z.x,v=z.y,b=z.z;if(m>.5&&b>.5)discard;vec3 N=normalize(cross(dFdx(wp),dFdy(wp))),Vw=normalize(cameraPosition-wp);float fc=abs(dot(N,Vw)),q=u*LEN;
    float w1=aN(vec2(v*1.3+b*9.+J*5.,q*.9-t*1.5)),y=v+(w1-.5)*.5,n1=aN(vec2(y*3.2+b*13.+J*3.,q*.42-t*1.25)),n2=aN(vec2(y*11.+b*31.,q*.7-t*1.9)),n3=aN(vec2(y*31.+b*7.,q*.9-t*2.6)),r=n1*.5+n2*.32+n3*.18,I;
    float ed=1.-v*v,sh=smoothstep(.38,.78,r);if(b<2.5){I=(.30+.35*w1+sh*sh*.85+.34*exp(-pow((y-.55)*6.,2.))*(.3+n2))*ed*ed*mix(1.75,.62,fc)*(b>.5?.34:1.);}else I=ed*(.20+1.1*n1*n1)*.8;
    float fr=exp(-abs(u-e+.05)*16.)*step(e,1.05);I*=smoothstep(e,e-.16,u)*(1.+1.1*fr)*FADE*smoothstep(.35,1.3,z.w)*(1.-X)*mix(1.,.46,smoothstep(.30,.72,u)*step(J,6.5));
    vec3 c=auC(clamp(-.10+.72*n1*n1*1.4+.07*b*step(b,2.5)-.10*sh+.22*(1.-fc),0.,1.));c=mix(c,vec3(.80,1.08,1.16),clamp(sh*sh*.42*(1.-.5*fc)+fr*.4,0.,.75));gl_FragColor=vec4(c*I*k,1.);#OUT}`;
  const strip = (N, rows) => { const p = [], I = []; for (const [b, W] of rows) for (let i = 0; i <= N; i++) { const n = p.length / 3; for (let v = 0; v < W; v++) { p.push(i / N, v / (W - 1) * 2 - 1, b); if (i < N && v < W - 1) I.push(n + v, n + v + 1, n + v + W, n + v + 1, n + v + W + 1, n + v + W); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); return g; };
  const ribs = lo => { const g = strip(lo ? 70 : 150, lo ? [[0, 5], [1, 4], [3, 2], [4, 2]] : [[0, 9], [1, 6], [2, 6], [3, 2], [4, 2], [5, 2], [6, 2]]); return [0, 1, 2].map(j => {
    const C = Array.from({ length: NC }, () => V3()), m = F.add({ uC: { value: C }, L: { value: 0 }, W: { value: 1 }, J: { value: j }, e: { value: 0 }, m: { value: 0 }, H: { value: V3() }, H2: { value: V3() } }, RIB + `uniform vec3 H,H2;` + SILK.replace('uniform float e,m;', '') + `void main(){float u=position.x,v=position.y,b=position.z,th=step(2.5,b),ve=step(.5,b)*(1.-th);vec3 c=P(u),T=normalize(P(min(1.,u+.015))-P(max(0.,u-.015))+vec3(0.,1e-5,0.)),V=normalize(cameraPosition-c),A=normalize(cross(T,V)+vec3(1e-4,0.,0.)),N=cross(A,T);
      float sl=1.-L*.55,f=(.75*sin(u*8.-t*.9+J*2.1+b*1.7)+.32*sin(u*19.-t*1.7+b))*sl+b*.4*ve,w=W*mix(1.45,.17,smoothstep(0.,.80,u))*mix(1.,.55,smoothstep(.86,1.,u))*(1.-.18*L)*(.86+.14*sin(u*11.-t*1.1+J));vec3 S=A*cos(f)+N*sin(f),R=cross(S,T);
      float far=1.-smoothstep(.55,.95,u)*.8;c+=(A*sin(u*7.-t*1.3+b*2.2+J)+N*sin(u*5.6-t*1.05+b*1.3))*(ve*.30+th*.42)*w*(.6+far)*(.6+.6*sl);
      vec3 p=c+mix(S*v*w*(1.+ve*.35),A*v*(.006+.010*far),th)+R*(sin(v*2.6+u*15.-t*1.8+b)*.10+sin(v*5.2-u*9.+t*1.3)*.05)*w*(1.-th);
      z=vec4(position,length(cameraPosition-p));wp=p;vec4 q=viewMatrix*vec4(p,1.),h=viewMatrix*vec4(H,1.),o=viewMatrix*vec4(H2,1.);X=max(smoothstep(.34,.16,length(h.xy/h.z-q.xy/q.z)*-h.z)*step(h.z-.12,q.z),smoothstep(.26,.13,length(o.xy/o.z-q.xy/q.z)*-o.z)*step(o.z-.1,q.z))*.94;X=max(X,1.-smoothstep(.08,.55,length(cross(T,V))));gl_Position=projectionMatrix*q;}`,
      'uniform float J;' + SILK + SILKF.replace('LEN', '13.').replace('FADE', 'smoothstep(0.,.10,u)*smoothstep(1.,.90,u)*mix(.55,1.,smoothstep(.1,.75,u))'), { extensions: { derivatives: true } });
    const o = F.nc(new THREE.Mesh(g, m), 3); o.userData = { C, V: C.map(() => V3()), G: C.map(() => V3()) }; return o; }); };
  // 愛心：兩股極光從中央往左右畫出上緣，沿著弧線往下，在她身後交會。一直在流動，中間是空的
  const heart = lo => { const g = strip(lo ? 70 : 130, lo ? [[0, 5], [1, 4], [3, 2]] : [[0, 9], [1, 6], [3, 2], [4, 2], [5, 2]]), g2 = g.clone(), p = g2.attributes.position; g2.setAttribute('side', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(-1), 1)); g.setAttribute('side', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(1), 1)); const m = F.add({ e: { value: 0 }, m: { value: 0 }, J: { value: 7 }, pu: { value: 0 }, hs: { value: 1 } }, 'attribute float side;uniform float t,pu,hs;' + SILK.replace('uniform float e,m;', '') + `vec3 Q(float x){float a=x*3.14159;return vec3(16.*pow(sin(a),3.),13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+17.,0.)/32.;}
      void main(){float u=position.x,v=position.y,b=position.z,th=step(2.5,b),ve=step(.5,b)*(1.-th);vec3 c=Q(u),T=normalize(Q(min(1.,u+.01))-Q(max(0.,u-.01))+vec3(1e-4,0.,0.)),A=vec3(-T.y,T.x,0.),N=vec3(0.,0.,1.);float ph=t*.9+side*.7,f=.62*sin(u*9.-ph*1.4+b*2.+side)+.3*sin(u*17.-ph*2.),w=(.055+.045*sin(u*3.14159))*(1.+.22*sin(u*12.-ph*1.7+side*2.))*(1.+ve*.9);
      c+=(A*sin(u*8.-ph*1.6+b*2.3)+N*cos(u*7.-ph*1.2+b)*1.4)*(.010+.030*ve+.034*th);vec3 S=A*cos(f)+N*sin(f);vec3 p=c+mix(S*v*w,A*v*.0045,th)+cross(S,T)*sin(v*2.6+u*16.-ph*2.4)*w*.16;p.x*=side;p=(p-vec3(0.,.55,0.))*(1.+pu*.22)+vec3(0.,.55,0.);z=vec4(position,2.);X=0.;vec4 q=modelMatrix*vec4(p,1.);wp=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
      'uniform float J,pu;' + SILK + SILKF.replace('LEN', '6.5').replace('FADE', '(1.-pu)'), { extensions: { derivatives: true } }), o = new THREE.Group(); o.add(F.nc(new THREE.Mesh(g, m), 2), F.nc(new THREE.Mesh(g2, m), 2)); const mp = m.clone(); mp.uniforms = Object.assign({}, m.uniforms, { pu: { value: 0 }, k: { value: 0 }, e: { value: 1.3 } }); const q = new THREE.Group(); q.add(F.nc(new THREE.Mesh(g, mp), 2), F.nc(new THREE.Mesh(g2, mp), 2)); o.userData = { m, mp, q }; return o; };

  const make = () => {
    S = new THREE.Scene(); S.fog = new THREE.Fog(0x03081a, 1, 1000); cam = new THREE.PerspectiveCamera(30, 1, .08, 200); mcam = new THREE.PerspectiveCamera(30, 1, .08, 200); const Lt = (c, k, x, y, z) => { const l = new THREE.DirectionalLight(G.lin(c), k); l.position.set(x, y, z); S.add(l, l.target); return l; }; LT = [Lt('#f2fbff', 1.75, -.5, 1.5, 4), Lt('#83eaff', 2.2, 3, 2, -3), Lt('#9b83ff', 1.4, -3, 1.2, -2)]; HM = new THREE.HemisphereLight(G.lin('#c8ecff'), G.lin('#3a2a8a'), .85); S.add(HM);
    const add = (g, m, ro) => { const q = F.nc(new THREE.Mesh(g, m), ro || 0); S.add(q); return q; }, lo = G.q.low;
    sky = add(new THREE.SphereGeometry(90, 32, 20), mat('varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec3 d;void main(){vec3 e=normalize(d);gl_FragColor=vec4(skyc(vec3(e.x,abs(e.y),e.z)),1.);', { m: { side: THREE.BackSide, depthWrite: false } }), -5);
    // 黑鏡水面：高畫質真的照出人和極光，低畫質只照天空；漣漪會把倒影推歪
    fl = add(new THREE.PlaneGeometry(90, 90).rotateX(-PI / 2), mat('uniform mat4 mM;varying vec3 w;varying vec4 q;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=mM*p;gl_Position=projectionMatrix*viewMatrix*p;}', `varying vec3 w;varying vec4 q;uniform vec3 uR[8],uP;uniform sampler2D tM;uniform float uM;
      void main(){vec3 e=normalize(w-cameraPosition);float D=length(w-cameraPosition);vec2 N=vec2(0.);vec3 gl=vec3(0.);for(int i=0;i<8;i++){float t=uS-uR[i].z;if(t<0.||t>2.6)continue;vec2 d=w.xz-uR[i].xy;float r=length(d),f=t*1.5,k=exp(-t*1.6),x=r-f,g=exp(-x*x*30.);N+=d/max(r,.02)*sin(x*24.)*g*k*.20;gl+=auC(.05+r*.25)*(exp(-x*x*240.)*.42+exp(-abs(x)*8.)*.10)*k*step(.02,r)*smoothstep(0.,.12,t);}
      float ds=smoothstep(26.,4.,D);N+=(vec2(aN(w.xz*3.+uS*.5),aN(w.xz*3.-uS*.45+7.))-.5)*.035*ds;vec3 d=normalize(vec3(e.x+N.x,-e.y,e.z+N.y));float fr=.30+.70*pow(1.-clamp(d.y,0.,1.),4.);vec3 c;
      if(uM>.5){vec2 u=q.xy/q.w+N*vec2(.22,.5);c=texture2D(tM,clamp(u,.002,.998)).rgb;}else c=skyc(d);
      c*=fr*vec3(.80,.95,1.);c+=gl;c*=1.-.6*exp(-dot(w.xz-uP.xz,w.xz-uP.xz)*11.)*uP.y;c=mix(c,skyc(normalize(vec3(e.x,.02,e.z))),smoothstep(30.,75.,D));gl_FragColor=vec4(c,1.);`), -4);
    rb = ribs(lo); rb.forEach(o => S.add(o)); he = heart(lo); S.add(he, he.userData.q); du = F.dust(lo ? 34 : 90); S.add(du);
    ball = add(new THREE.SphereGeometry(G.K.BR, 56, 40), G.opal.mat(st.R)); G.opal.own(ball, LT, HM, () => 3 + s * .6 + 1.3 * sg(s, 2.2, 3.4) * (s - 2.2 > 0 ? min(s - 2.2, 7) : 0) * .5); halo = F.flare(); S.add(halo);
    // 轉場：左手帶起的極光從畫面右邊掃到左邊，蓋滿的那一刻換鏡頭
    O = new THREE.Scene(); ocam = new THREE.Camera(); wp = F.nc(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { u: { value: 0 }, t: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform float u,t,a;${GL}void main(){float x=1.-v.x,c=.10*sin(v.y*2.3+1.+u*1.6)+.24*(v.y-.5)+.018*sin(v.y*7.-t*3.),ld=mix(-.75,1.55,smoothstep(0.,.5,u)),tr=mix(-.55,1.75,smoothstep(.5,1.,u)),y=x+c,A=smoothstep(ld,ld-.42,y)*smoothstep(tr-.42,tr,y);
      float q=y*2.2-u*3.6,n=aN(vec2(q*1.6,v.y*.8+3.)),f=aN(vec2(q*5.+n*2.,v.y*1.3-t))*.55+aN(vec2(q*17.+n*4.,v.y*2.2-t*1.4))*.45,sh=smoothstep(.35,.8,f);vec3 g=mix(vec3(.02,.09,.22),vec3(.08,.36,.56),n)+auC(.05+n*1.05)*sh*.28+vec3(.75,.95,1.)*sh*sh*.26;gl_FragColor=vec4(min(g,1.),A);}` }))); O.add(wp);
  };

  // ---------- 動作（左手邊是正的，角度是度）。每個部位的時間都錯開：胸腰先動，肩、手臂、手腕、手指依序跟上，腿最慢 ----------
  // 身體高度：3.15 以前是整個人的高度，之後變成骨盆的緩衝（往下沉再回來）
  const Y = cv(0, 5.02, .55, 4.98, 1.0, 4.74, 1.4, 3.98, 1.9, 2.52, 2.35, 1.30, 2.75, .52, 3.0, .16, TOE, 0, 3.27, -.060, 3.42, -.0755, 3.85, -.071, 4.4, -.0735, 6.1, -.0735, 6.5, -.070, 6.95, -.066, 8.87, -.067),
    PX = cv(0, -.42, .9, -.34, 1.7, .20, 2.4, .10, 2.95, 0, 3.4, 0, 3.95, -.042, 4.6, -.046, 6.1, -.046, 6.65, -.062, 9, -.062), PZ = cv(0, -.5, 1.2, -.42, 2.4, -.10, 3.0, 0, 9, 0), YAW = cv(0, -.62, 1, -.50, 2, -.10, 2.8, .04, 3.1, .04, 6.05, .04, 6.55, .36, 9, .36),
    TX = cv(0, .60, .8, .56, 1.15, .40, 1.55, .25, 2.05, .20, 2.6, .07, 3.0, .0, 9, 0), TZ = cv(0, .12, .9, .14, 1.35, -.16, 1.9, -.20, 2.45, -.05, 2.8, .035, 3.1, 0, 9, 0);
  const CH = {
    hy: () => 0,
    hx: cv(0, 4, 1, 6, 1.35, -6, 2.1, -5, 2.8, -2, 3.42, 7, 3.75, 1, 9, 1), hz: cv(0, -4, 1.4, 7, 2.2, -8, 2.9, 3, 3.3, 1, 3.9, -5.5, 4.6, -5, 6.1, -5, 6.55, -7, 6.85, -5.5, 9, -5.5), hr: cv(0, 6, 1.5, -6, 2.6, 5, 3.4, 2, 4.4, -3, 6.1, -3, 6.6, 8, 9, 7),
    sx: cv(0, 9, 1.0, 12, 1.32, -5, 2.0, -7, 2.8, -3, 3.46, 8, 3.85, 0, 4.4, -2, 9, -1), sz: cv(0, 3, 1.4, -6, 2.3, 8, 3.1, -2, 3.9, 5, 4.6, 5, 6.2, 5, 6.65, 6, 9, 5), sr: cv(0, -3, 1.6, 5, 2.7, -4, 3.6, 0, 4.7, 3, 6.15, 3, 6.7, -5, 9, -4),
    cx: cv(0, 8, 1.02, 13, 1.4, -11, 2.0, -13, 2.75, -9, 3.5, 6, 3.95, -3, 4.45, -7, 5.2, -4, 5.6, -7, 6.2, -5, 6.7, -9, 9, -7), cz: cv(0, 3, 1.5, -6, 2.4, 8, 3.2, -2, 4.0, 4, 4.7, 5, 6.2, 4, 6.7, 5, 9, 4), cr: cv(0, -4, 1.6, 7, 2.6, -7, 3.6, 3, 4.3, -5, 4.85, 5, 5.9, 4, 6.2, -8, 6.65, 8, 7.1, 3, 9, 3),
    nx: cv(0, 24, 1.05, 27, 1.55, 6, 2.05, 13, 2.8, 5, 3.52, 12, 4.0, 2, 4.6, 3, 5.0, 8, 5.2, 16, 5.27, 16, 5.52, 2, 5.68, -3, 6.1, -2, 6.5, -7, 6.95, 1, 9, 1), nz: cv(0, -7, 1.3, -8, 1.75, 6, 2.6, -3, 3.4, 2, 4.1, 0, 4.6, 5, 5.2, 5, 5.65, 5, 6.2, 4, 6.75, 6, 9, 5), nr: cv(0, -9, 1.3, -10, 1.9, 7, 2.8, 2, 3.7, 9, 4.2, -5, 4.7, -9, 5.15, -4, 5.6, 0, 6.2, -4, 6.5, -2, 6.95, -18, 9, -19),
    lt: cv(0, 34, 1.1, 40, 1.6, 10, 2.1, 22, 2.6, 30, 3.0, 22, 3.4, 9, 6.1, 9, 6.4, 26, 6.78, 56, 7.1, 52, 9, 52), lk: cv(0, 58, 1.15, 70, 1.7, 48, 2.2, 82, 2.65, 86, 3.05, 56, 3.4, 16, 6.1, 16, 6.38, 60, 6.8, 104, 7.15, 98, 9, 98), la: cv(0, 34, 1.4, 40, 2.6, 42, 3.2, 26, 3.5, 0, 6.1, 0, 6.5, 36, 9, 42), ltz: cv(0, 2, 1.6, 10, 2.1, -3, 2.6, -7, 3.05, 0, 3.4, 5, 6.1, 5, 6.7, -9, 9, -9),
    rt: cv(0, 6, 1.15, 14, 1.7, -10, 2.3, -4, 2.8, 2, 3.15, 6, 9, 6), rk: cv(0, 26, 1.2, 36, 1.75, 22, 2.35, 26, 2.8, 18, 3.15, 14, 9, 14), ra: cv(0, 40, 1.6, 48, 2.6, 50, 3.1, 48, 9, 48), rtz: cv(0, 2, 1.7, 6, 2.7, 3, 9, 3),
    lw: cv(0, 12, 1.35, 22, 1.8, -20, 2.4, -26, 2.9, -8, 3.6, 20, 3.95, 4, 4.35, 26, 4.72, -48, 5.0, -44, 5.95, -44, 6.12, 14, 6.4, 34, 6.68, -34, 7.0, -20, 9, -17), rw: cv(0, 10, 1.3, 18, 1.75, -6, 3.0, -6, 3.45, -14, 3.8, -6, 9, -6)
  };
  // 手的位置（跟著胸口走）：x、y、z 分開走，軌跡是弧線
  const HL = [cv(0, .25, 1.15, .22, 1.7, .46, 2.15, .54, 2.7, .60, 3.3, .47, 3.62, .50, 4.05, .30, 4.4, .43, 4.85, .40, 5.3, .37, 5.95, .36, 6.12, .22, 6.24, .16, 6.42, .34, 6.66, .38, 7.0, .55, 7.3, .58, 9, .57), cv(0, .87, 1.15, .86, 1.7, 1.22, 2.1, 1.62, 2.6, 1.34, 3.1, 1.12, 3.5, 1.02, 3.8, .98, 4.1, .96, 4.45, 1.16, 4.85, 1.40, 5.3, 1.37, 5.95, 1.35, 6.12, 1.46, 6.25, 1.36, 6.42, 1.48, 6.66, 1.86, 7.0, 1.60, 7.35, 1.50, 9, 1.51), cv(0, .10, 1.1, .16, 1.7, -.06, 2.3, -.02, 3.0, .10, 3.5, .20, 3.8, .26, 4.2, .20, 4.6, .33, 4.95, .30, 5.95, .28, 6.12, .44, 6.26, .42, 6.45, .30, 6.7, .08, 7.1, .05, 9, .06)];
  const HR = [cv(0, -.25, 1.1, -.24, 1.6, -.40, 2.2, -.40, 3.0, -.34, 3.5, -.32, 4.2, -.29, 4.8, -.26, 5.2, -.25, 6.15, -.30, 6.7, -.47, 9, -.46), cv(0, .87, 1.1, .90, 1.6, 1.04, 2.1, 1.10, 3.0, 1.08, 3.5, 1.05, 3.9, 1.10, 4.7, 1.15, 5.95, 1.15, 6.7, 1.38, 9, 1.37), cv(0, .06, 1.1, .12, 1.65, .24, 2.4, .27, 3.4, .31, 4.6, .32, 6.1, .31, 6.7, .20, 9, .20)];
  const PALM = cv(0, 0, 1.15, 0, 1.7, 1, 9, 1), FLP = cv(0, 0, 4.2, 0, 4.75, 1.4, 5.9, 1.4, 6.3, 0, 6.7, .3, 9, .3); // 右手掌心朝上；左手翻腕
  // 手不伸到全直：快到底時慢慢收住，手肘才不會突然彈一下
  const arm = (h, k, x, y, z, p) => { const sx = k === 'L' ? .17 : -.17, dx = x - sx, dy = y - 1.385, d = Math.hypot(dx, dy, z), q = d > .47 ? .47 + .065 * Math.tanh((d - .47) / .065) : d, r = q / d; h(k, sx + dx * r, 1.385 + dy * r, z * r, p); };
  const FILM = { id: 'aufilm', T: 1e6, f: (u, t, g, h) => {
    const br = sin((s - .4) * TAU / 3.3), id = sg(s, 6.9, 7.5), fly = 1 - sg(s, 2.8, 3.2), n1 = sin(s * 2.1), n2 = sin(s * 1.63 + 1);
    for (const k in CH) g(k, CH[k](s)); g('hy', (s < TOE ? 0 : Y(s)) / hh + .061);
    g('cx', CH.cx(s) - br * 1.5 + n1 * 1.2 * fly); g('sx', CH.sx(s) - br * .5); g('cz', CH.cz(s) + n2 * .9); g('nx', CH.nx(s) + br * .7); g('nz', CH.nz(s) + sin(s * 1.1) * .8); g('lt', CH.lt(s) + n2 * (2.5 * fly + 1.6 * id)); g('lk', CH.lk(s) + n1 * (3 * fly + 2.2 * id)); g('rk', CH.rk(s) + n2 * 3 * fly); g('lw', CH.lw(s) + sin(s * 1.9) * 3 * id);
    arm(h, 'L', HL[0](s) + n2 * .010, HL[1](s) + br * .008 + n1 * .012 * fly, HL[2](s) + n1 * .008, [.8, mix(-.75, -.45, sg(s, 6.4, 6.9)), -.55]); arm(h, 'R', HR[0](s), HR[1](s) + br * .008, HR[2](s) + n2 * .006, [-.72, -1, -.25]); } };
  // 手指：食指先、小指最後
  const FG = cv(0, .42, 1.3, .50, 1.9, .14, 2.8, .10, 3.55, .30, 3.95, .16, 4.2, .24, 4.6, .03, 6.05, .06, 6.3, .34, 6.72, .02, 7.2, .10, 9, .12);
  const finger = () => { const f = i => FG(s - i * .055) + i * .045 + sin(s * 1.7 - i * .5) * .018; G.ANIFI.value.set(f(0), f(1), f(2), f(3)); G.ANITH.value = .12 + .2 * FG(s - .04); G.ANIFR.value = mix(.55, .20, sg(s, 1.25, 1.85)) - .07 * sg(s, 4.1, 4.7) + sin(s * 1.4) * .015; };

  // 腳：右腳尖 3.15 碰水面、3.30 踩平，左腳 3.45 落下；踩住以後就釘在原地，膝蓋去配合
  const TOEO = .15, SOLEO = .094, ank = (o, x, z, yaw, f) => { const y = -SOLEO * cos(f) - TOEO * sin(f), d = SOLEO * -sin(f) + TOEO * cos(f); return o.set(x * hh - sin(yaw) * (d - TOEO) * hh, -y * hh, z * hh - cos(yaw) * (d - TOEO) * hh); };
  const feet = () => { const fy = .02 + YAW(s) - .04;
    const wR = sg(s, 2.45, 3.05); if (wR > 0) { const f = 54 * D2 * (1 - sg(s, TOE - .07, SOLE + .01)) + 9 * D2 * sg(s, 6.3, 6.9); ank(t1, -.080, .040, fy, f); if (s < TOE) t1.add(t2.set(px.x, px.y, px.z)); B.leg('R', t1, wR, fy); q1.setFromAxisAngle(t2.set(1, 0, 0), f * wR); B.bones.ftR.quaternion.multiply(q1); }
    const wL = sg(s, 2.98, 3.32) * (1 - sg(s, 6.08, 6.42)); if (wL > 0) { const e = sg(s, 3.02, LFT), f = 40 * D2 * (1 - sg(s, 3.36, LFT + .09)) + 24 * D2 * sg(s, 3.62, 4.05) * (1 - sg(s, 6.05, 6.2)) + 46 * D2 * sg(s, 6.1, 6.32); ank(t1, .092, -.085, .50, f); t1.y += (.17 * (1 - e) + (s < TOE ? px.y : 0)); t1.x += .03 * (1 - e); t1.z += .07 * (1 - e); B.leg('L', t1, wL, .50); q1.setFromAxisAngle(t2.set(1, 0, 0), f * wL); B.bones.ftL.quaternion.multiply(q1); } };

  // ---------- 開演、演、結束 ----------
  const need = (stage, id, cols, wear) => {
    st = stage; if (!S) make(); ball.material = G.opal.mat(st.R); const k = [id, cols.c1, cols.c2, cols.st || 0, wear || ''].join(); if (B && k === key) return; if (B) { S.remove(B.root); B.dispose(); } key = k; const c = G.char(id); /* 登場專用配色：夜藍褲子滾青邊，比賽裡還是隊服 */ B = new G.Baller(c, '#141a48', '#43dcc6', 0, wear); if (B.tk) B.tk.b.value = G.col('#43dcc6'); hh = B.h; B.mesh.castShadow = false; B.root.traverse(o => { o.castShadow = false; }); S.add(B.root);
    reset(); swap(); /* 每一種畫面先畫一次，影片中途才不會停下來編譯：轉場、愛心＋擴散、特寫 */ s = 7.2; settle(); wp.visible = true; shot(); for (const k of [1.5, 3.4, 4.3, 5.7]) { s = k; settle(); wp.visible = false; shot(); } /* 等顯示卡真的畫完，第一次播放才不會停住 */ { const gl = G.R.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); } back(); calm(); st.render();
  };
  const settle = () => { B.key = ''; B.cur.fill(0); if (B.cH) B.cH = {}; for (let i = 0; i < 14; i++) pose(.05); rb.forEach((o, j) => snapRib(o, j)); bv.set(0, 0, 0); };
  const reset = () => { s = 0; rn = 0; acc = 0; U.uR.value.forEach(r => r.set(0, 0, -9)); Object.assign(sw, { x: 0, y: 0, z: 0, w: 0, vx: 0, vy: 0, vz: 0, vw: 0, yaw: YAW(0) }); wp.visible = false; settle(); };
  const swap = () => { keep = [st.scene, st.cam, st.blur, st.flash]; st.scene = S; st.cam = cam; st.blur = st.flash = 0; };
  const back = () => { if (keep) { [st.scene, st.cam, st.blur, st.flash] = keep; keep = null; } };
  const calm = () => { G.ANIFI.value.set(0, 0, 0, 0); G.ANITH.value = 0; G.ANIFR.value = 0; G.ANIBR.value = G.ANISH.value = 0; G.ANIRIM.value.set(0, 0, 0, 0); G.ANIRF.value.set(0, 0, 0, 0); G.ANIEY.value.set(0, 0, 0, 0); };
  const start = () => { reset(); swap(); document.body.classList.add('r3'); };
  const end = () => { if (!keep) return; back(); calm(); if (G.audio) G.audio.hush(1, .5); document.body.classList.remove('r3'); st.render(); };
  const drop = (x, z) => { U.uR.value[rn++ % 8].set(x, z, s); };

  // 頭髮、衣襬：有彈性、慢半拍。往下掉時往上飄，落地時往下壓再彈回來
  const swing = dt => { const v = (Y(s + .02) - Y(s - .02)) / .04, f = cl(-v / 3.2), wy = (YAW(s + .02) - YAW(s - .02)) / .04, vx = (PX(s + .02) - PX(s - .02)) / .04, id = sg(s, 6.2, 6.8), T = { x: -vx * .10 + sin(s * 1.3) * .035 + sin(s * 2.9 + 1) * .012 - .06 * bump(s, 5.42, 7) * 1 + .10 * bump(s, 6.45, 5), y: .20 * f + .035 * (1 - sg(s, .6, 1.2)) + .03 * sin(s * 1.7) * (1 - sg(s, 3, 3.5)) - .05 * bump(s, 3.36, 6) + .045 * id + .02 * id * sin(s * 1.5), z: -.05 * f + sin(s * 1.6 + 2) * .02 - .05 * bump(s, 3.4, 5) + .05 * bump(s, 5.24, 8) - .07 * bump(s, 5.5, 8) - .035 * id, w: cl(-wy * .10 - .10 * bump(s, 6.45, 6), -.8, .8) }; for (let n = Math.ceil(dt / .012), h = dt / n; n--;) for (const [p, K, D] of [['x', 70, 7], ['y', 62, 8], ['z', 85, 7], ['w', 95, 7]]) { const q = 'v' + p; sw[q] += ((T[p] - sw[p]) * K - sw[q] * D) * h; sw[p] += sw[q] * h; } B.sway.value.set(sw.x, sw.y, sw.z, sw.w); };

  const pose = dt => {
    const yaw = YAW(s), y = s < TOE ? Y(s) * 1 : 0; px.set(PX(s), y, PZ(s)); swing(dt); B.root.visible = true; const m = B.vr && B.vr.mood;
    B.root.rotation.set(TX(s), 0, TZ(s)); B.update(dt, { x: px.x, y: 0, z: px.z, yaw, vx: 0, vz: 0, st: 'move', own: FILM, t: 0, f: null, hand: 1, has: false, live: true, ball: { x: px.x, y: 1, z: px.z + .3 } });
    // 傾斜是繞著重心轉，不是繞著腳底
    t1.set(0, .95 * hh, 0); t2.copy(t1).applyQuaternion(B.root.quaternion); B.root.position.y += y; B.root.position.add(t1).sub(t2);
    { const p = PALM(s), f = FLP(s), a = B.bones.haR.rotation, b = B.bones.haL.rotation; a.y -= 1.4 * p; a.z -= .9 * p * (1 - .55 * sg(s, 6.3, 6.8)); b.y += .9 * f; b.z += .18 * f + .25 * sg(s, 6.4, 6.8); }
    B.root.updateMatrixWorld(true); feet(); B.root.updateMatrixWorld(true); eye.set(0, .1, .1); B.bones.head.localToWorld(eye); finger();
    hL.set(.10, -.09, 0); hL.set(0, -.13, 0); B.bones.haL.localToWorld(hL); hR.set(0, -.085, 0); B.bones.haR.localToWorld(hR);
    // 臉：閉眼到 5.45，慢慢睜開，視線從下面抬到鏡頭
    if (m) { m[0] = s < 5.40 ? 1 : cl(EL(s)); if (s > 7) { const b = (s - 7.6) % 3.1; m[0] = b > 0 && b < .2 ? sin(b / .2 * PI) : 0; } m[1] = SMI(s); m[2] = 0; m[3] = 0; G.ANIBR.value = .006; } G.ANIEY.value.set(1, .10 + 1.0 * bump(s, 5.72, 7.5) + .25 * sg(s, 5.5, 5.9), s, GZ(s));
    // 球：先在身側低低發光，右手翻掌後飄到掌心上方，之後慢半拍跟著手
    { const f = sg(s, 1.12, 1.85), g = G.K.BR + mix(.095, .115, sin(s * 1.9) * .5 + .5); t2.set(-.46, .88 + .03 * sin(s * 1.7), .20).applyQuaternion(B.root.quaternion).multiplyScalar(hh).add(B.root.position); t3.copy(hR); t3.y += g; t2.lerp(t3, f); if (dt >= .05) { bl.copy(t2); } else { const K = mix(9, 26, f); t4.copy(t2).sub(bl); const a = 1 - exp(-K * dt); bl.addScaledVector(t4, a); /* 上下跟緊、左右慢半拍 */ bl.y = t2.y; if (y > .02 || s < TOE) bl.lerp(t2, .5); } ball.position.copy(bl); ball.rotation.set(.3, .5 * s + 1.6 * sg(s, 4.1, 5.4) + .4 * max(0, s - 4.1), .2); }
    halo.position.copy(ball.position); halo.scale.setScalar(.5); halo.material.uniforms.k.value = (.05 + .17 * sg(s, 1.1, 2) + .10 * bump(s, 4.6, 2.2)) * (dbg ? 0 : 1); halo.lookAt(cam.position);
    // 天空、愛心
    U.uS.value = s; U.uG.value = .30 + .30 * sg(s, 0, 1) + .40 * sg(s, 1.8, 4.6); U.uB.value = dbg ? .0 : .14 * sg(s, -.3, .5) + .16 * sg(s, .3, 1.2) + .14 * sg(s, 2, 3) + .12 * sg(s, 4.1, 4.9) - .16 * sg(s, 4.6, 5.2) + .14 * bump(s, 5.78, 4) + .22 * sg(s, 6.2, 6.9) - .06 * sg(s, 8, 8.8) + .02 * sin(s * 1.1);
    U.uP.value.set(px.x, cl(1 - y * 1.6), px.z); { const e = HG(s), hs = 2.04 * hh, u = he.userData; he.visible = !dbg && s > 6.3; he.position.set(0, .10, -1.05); he.scale.set(hs, hs, hs); u.m.uniforms.t.value = s; u.m.uniforms.e.value = e * 1.2; u.m.uniforms.k.value = (.84 + .16 * bump(s, 7.0, 6)) * (1 - .14 * sg(s, 7.7, 8.5)); const p = (s - 6.98) / .95; u.q.visible = he.visible && p > 0 && p < 1; u.q.position.copy(he.position); u.q.scale.copy(he.scale); u.mp.uniforms.pu.value = cl(p); u.mp.uniforms.k.value = .55; }
    { const u = du.material.uniforms; du.visible = !dbg; du.position.set(0, max(0, y - 1.6) * .9, px.z); u.t.value = s; u.H.value = st.H0; u.k.value = .14 + .10 * sg(s, 2.6, 3.2) + .30 * bump(s, 4.7, 1.8) + .36 * sg(s, 6.5, 7) - .28 * sg(s, 8, 8.8); }
    // 輪廓光：一開始只有剪影（w 是負的＝壓暗），光從上面傳下來才亮
    { const li = sg(s, .55, 1.6), k = .55 + .45 * sg(s, 1, 2) + .25 * bump(s, 4.8, 2.5) - .2 * sg(s, 4.9, 5.4) + .2 * sg(s, 6.2, 6.8); G.ANIRIM.value.set(.42 * k * 1.4, .86 * k * 1.4, 1.08 * k * 1.4, li < 1 ? -(1 - li) : 0); if (li >= 1) G.ANIRIM.value.w = .45 * k; G.ANIRF.value.set(0, 0, 0, li < 1 ? -(1 - li) : .10); }
    if (dt < .05) flow(dt); wipe();
  };
  const EL = cv(5.40, 1, 5.47, .93, 5.54, .62, 5.62, .20, 5.70, 0), GZ = cv(5.4, 1, 5.55, .9, 5.72, 0), SMI = cv(4.2, 0, 4.9, .08, 5.3, .08, 5.75, .10, 6.3, .12, 6.9, .24, 9, .24), HG = cv(6.36, 0, 6.55, .24, 6.8, .72, 6.95, 1, 9, 1);

  // ---------- 光帶的物理：算好每個控制點該去哪，再用有阻尼的彈簧追過去。靠近天空和靠近她的追得緊，中間慢半拍 ----------
  const SK = [[-6.2, 1.2], [2.6, -1.2], [6.6, 1.6]], tz = V3(), tf = V3(), tu = V3(), tw = V3(), te = V3();
  const load = () => sg(s, .75, 1.25) * (1 - .92 * sg(s, 3.14, 3.75));
  const goal = (o, j) => {
    const g = o.userData.G, L = load(), rel = sg(s, 3.2, 4.0), rs = sg(s, 4.05, 4.75), up = sg(s, 6.02, 6.5), B0 = B.bones; q1.setFromRotationMatrix(B.root.matrixWorld); tz.set(0, 0, 1).applyQuaternion(q1); tf.set(1, 0, 0).applyQuaternion(q1); tu.set(0, 1, 0).applyQuaternion(q1);
    const K = SK[j], ax = K[0] + .5 * sin(s * .5 + j * 2), sd = [-1, 1, 1][j]; (j === 0 ? B0.chest : j === 1 ? B0.hips : B0.shL).getWorldPosition(tw); if (j === 2) { B0.shR.getWorldPosition(te); tw.lerp(te, .5); }
    // 托住的地方：背、腰、腿後面
    const P = (i, x, y, z) => g[i].copy(tw).addScaledVector(tf, x * hh).addScaledVector(tu, y * hh).addScaledVector(tz, z * hh);
    if (j === 0) { P(9, .10, .42, -.30); P(10, .02, .04, -.21); P(11, -.22, -.06, -.13); P(12, -.31, -.12, .10); P(13, -.40, -.36, .22); }
    else if (j === 1) { P(9, -.06, .36, -.32); P(10, 0, .03, -.20); P(11, .24, .02, -.10); P(12, .27, -.02, .14); P(13, .20, -.22, .34); }
    else { P(9, .34, .24, -.30); P(10, .12, -.02, -.15); P(11, -.10, -.05, -.13); P(12, -.32, .02, -.10); P(13, -.62, -.16, -.02); }
    // 第三條先繞過她的左手腕，手像被牽著，再往下托住腿
    if (j === 2) { te.copy(hL); te.y += .10; te.z -= .03; g[9].lerp(te, sg(s, 1.15, 1.7)); }
    // 落地後鬆開：往下、往兩側，再捲回來
    if (rel > 0) for (let i = 8; i < NC; i++) { const q = (i - 8) / 5, c = sg(s, 3.55, 4.5), a = 2.2 * q * c + s * .5; te.set(px.x + sd * (.42 + .75 * q - .30 * q * c) + .10 * sin(s * 1.6 + i), (1.45 - 1.22 * q) + .55 * c * q * (.6 + .5 * sin(a)) + (j === 2 ? -.1 : .12), px.z - .42 - .18 * j + .42 * q * cos(a) * c); g[i].lerp(te, rel); }
    // 回應她：兩條繞到左手指尖，一條在球那邊
    if (rs > 0 && j < 2) { for (let i = 8; i < NC; i++) { const q = (i - 8) / 5, a = q * 4.2 - s * 1.5 + j * 2.6, r = (1 - q) * .42 + .05; te.copy(hL); te.x += cos(a) * r + (1 - q) * .28; te.y += (1 - q) * .55 + sin(a) * r * .35 + .03; te.z += sin(a) * r * .7 - (1 - q) * .45; g[i].lerp(te, rs * .96); } }
    // 往天空衝：從她左右兩側升上去，交給愛心
    if (up > 0) for (let i = 6; i < NC; i++) { const q = (i - 6) / 7, d = j === 1 ? -1 : 1; te.set(px.x + d * (.12 + (j === 2 ? 2.1 : 1.45) * pow(q, 1.25)), 3.1 - 2.75 * q + .25 * sin(q * PI), -1.35 - .15 * j); if (j === 0) te.lerp(hL, .85 * pow(q, 2) * (1 - sg(s, 7, 7.8))); g[i].lerp(te, up); }
    // 天空端到她：拉緊時幾乎是直的，鬆開時垂成 S 形
    const n = up > 0 ? 6 : 8, E = g[n + (n === 8 ? 1 : 0)], m = n + (n === 8 ? 1 : 0); for (let i = 0; i < m; i++) { const w = i / m, sl = (1 - .42 * L) * (1 + .5 * rel); te.set(ax, 14.5, K[1] - 3.2 * sg(s, 1.8, 3.4)); g[i].copy(te).lerp(E, pow(w, .92)); const b = sin(w * PI); g[i].x += b * sl * (1.5 * sin(w * 5.2 - s * .8 + j * 2.2) + .5 * sin(s * 1.1 + j)); g[i].z += b * sl * (1.0 * cos(w * 4.4 - s * .65 + j)) - b * .8; g[i].y += -b * sl * .9; }
  };
  const snapRib = (o, j) => { goal(o, j); o.userData.C.forEach((c, i) => { c.copy(o.userData.G[i]); o.userData.V[i].set(0, 0, 0); }); };
  const flow = dt => {
    const L = load(); acc = min(acc + dt, .1); let n = floor(acc * 120); acc -= n / 120; for (let j = 0; j < 3; j++) { const o = rb[j], { C, V, G: g } = o.userData; goal(o, j); for (let k = 0; k < n; k++) for (let i = 0; i < NC; i++) { const hold = i === 10 || i === 11 ? 1 : i > 11 || i === 9 ? .6 : 0, K = i < 9 ? mix(34, 120, L) * (.55 + .45 * abs(i / 9 * 2 - 1)) : mix(46, mix(260, 2600, hold), L), D = 2 * sqrt(K) * (i < 9 ? .52 : mix(.5, .85, L)); t1.copy(g[i]).sub(C[i]).multiplyScalar(K).addScaledVector(V[i], -D); V[i].addScaledVector(t1, 1 / 120); C[i].addScaledVector(V[i], 1 / 120); }
      const u = o.material.uniforms; o.visible = dbg !== 1; u.m.value = dbg === 2 ? 1 : 0; u.t.value = s + j * 3.1; u.L.value = L; u.W.value = [1, 1.12, .9][j]; u.e.value = 1.25 * sm((s + .25 - j * .12) / 1.15); u.H.value.copy(eye); u.H2.value.copy(ball.position); u.k.value = mix(.62, .80, sg(s, .8, 1.5)) * (1 - .38 * sg(s, 4.95, 5.35) * (1 - sg(s, 6.15, 6.2))) * (1 - .90 * sg(s, 6.32, 6.75)) * (dbg === 2 ? 1.15 : 1); } };
  const wipe = () => { const q = (s - WIPE) / ((CUT - WIPE) * 2); wp.visible = q > 0 && q < 1; wp.material.uniforms.u.value = cl(q); wp.material.uniforms.t.value = s; };

  // ---------- 鏡頭：每一欄各走各的平滑曲線（位置、焦距、看哪裡分開） ----------
  // 秒、環繞角（正面 0，她的左邊是正）、水平距離、鏡頭高、廣角、看的點離骨盆多高、仰俯補償（度）、左右補償（度）、傾斜
  const CAM = [[0, 34, 4.3, .30, 58, 0, 9, 0, -2.5], [.4, 33, 4.15, .30, 57, 0, -3, 0, -2.4], [.8, 31, 3.95, .31, 54, 0, -11, 0, -2], [1.25, 25, 3.75, .33, 49, .02, -6, 0, -1], [1.7, 13, 3.8, .38, 45, .03, -2, 0, 0], [2.1, 5, 3.42, .46, 42, .02, -.5, 0, .8], [2.55, 17, 3.18, .56, 40, .03, 0, 0, .6], [2.95, 24, 3.20, .62, 39, .03, 0, 0, 0], [3.3, 15, 3.28, .66, 38.5, .03, 0, 0, 0], [3.65, 10, 3.22, .74, 38, .03, 0, 0, 0], [4.1, 8, 2.6, .92, 36, .17, 0, 0, 0], [4.6, 5, 1.70, 1.16, 34, .35, 0, 0, 0], [5.05, 2.5, 1.06, 1.31, 31, .485, 0, 0, 0], [5.4, 1, .70, 1.37, 28, .565, 0, 0, 0], [5.68, .5, .62, 1.39, 26, .592, 0, 0, 0], [6.2, 0, .595, 1.395, 25.5, .594, 0, 0, 0]], CT = CAM.map(k => k[0]), CC = CAM[0].slice(1).map((_, i) => c2(CT, CAM.map(k => k[i + 1])));
  const lens = () => {
    const as = st.W0 / st.H0, p = cam.position, L = look, po = as < 1.15; let f, roll = 0;
    if (s < CUT) {
      const [az, d, y, fv, ty, pi, ya, ro] = CC.map(c => c(s)), lag = .07 * (1 - sg(s, 2.8, 3.3)), cy = max(0, Y(s - lag)) + (s > TOE ? Y(s) : 0) * 0 + .93 * hh, a = az * D2, hd = sg(s, 4.3, 5.3), SC = hh / .885; f = fv; t3.set(PX(s - lag), cy + ty * SC, PZ(s - lag)); if (hd > 0) { t4.set(HX(s), cy + ty * SC, HZ2(s)); t3.lerp(t4, hd); }
      p.set(t3.x + sin(a) * d * SC, y * mix(1, SC, sg(s, 2, 3)), t3.z + cos(a) * d * SC); L.copy(t3); if (pi) { t1.copy(L).sub(p); const h = Math.hypot(t1.x, t1.z), e = Math.atan2(t1.y, h) + pi * D2, r = t1.length(); L.set(p.x + t1.x / h * cos(e) * r, p.y + sin(e) * r, p.z + t1.z / h * cos(e) * r); } roll = ro * D2; if (po) f = 2 * Math.atan(Math.tan(f * PI / 360) * mix(1.28, 1.62, sg(s, 4.2, 5.2))) / D2; }
    else { const u = sg(s, CUT + .05, 7.25), q = 1 - pow(1 - cl((s - CUT) / 1.05), 2.2), w = sin((s - 7) * TAU / 9) * .05 * sg(s, 7, 8.5); p.set((mix(.10, 0, q) + w) * hh, (.80 + .02 * sin((s - 7) * .6) * u) * hh, mix(4.62, 5.02, q) * hh); L.set(w * .3, .545 * hh, 0); f = 32; if (po) { f = 2 * Math.atan(Math.tan(f * PI / 360) * 1.42) / D2; L.y = .70 * hh; } }
    cam.fov = f; cam.aspect = as; cam.updateProjectionMatrix(); cam.up.set(sin(roll), cos(roll), 0); cam.lookAt(L); cam.updateMatrixWorld(); fl.position.set(p.x, 0, p.z); sky.position.copy(p);
  };
  const HX = cv(0, 0, 4.4, 0, 5.3, -.004, 9, -.004), HZ2 = cv(0, 0, 4.4, .02, 5.3, .08, 9, .08);
  // 水面倒影：把鏡頭翻到水面下再拍一張小的。低畫質和沒有後製的裝置不拍；看不到水面的時候也不拍
  const BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const mirror = () => {
    const see = s > 1.7 && s < 5 || s >= CUT, on = !!st.rt && !G.q.low; U.uM.value = on && see ? 1 : 0; if (!on || !see) return; const R = st.R, w = max(64, st.rt.width >> 1), h = max(64, st.rt.height >> 1); if (!mir) mir = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); else if (mir.width !== w || mir.height !== h) mir.setSize(w, h);
    const p = cam.position; mcam.fov = cam.fov; mcam.aspect = cam.aspect; mcam.updateProjectionMatrix(); mcam.position.set(p.x, -p.y, p.z); mcam.up.set(cam.up.x, -cam.up.y, cam.up.z).multiplyScalar(-1); mcam.lookAt(look.x, -look.y, look.z); mcam.updateMatrixWorld(); mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert(); U.mM.value.copy(BIAS).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
    U.tM.value = null; fl.visible = false; const t = R.getRenderTarget(), sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(mir); R.clear(); R.render(S, mcam); R.setRenderTarget(t); R.shadowMap.autoUpdate = sh; fl.visible = true; U.tM.value = mir.texture;
  };
  const shot = () => { lens(); mirror(); st.time = s; st.render(); if (!wp.visible || dbg) return; const R = st.R, a = R.autoClear; R.autoClear = false; R.setRenderTarget(null); R.render(O, ocam); R.autoClear = a; };
  // 回傳這一格發生的事：1 夜空醒來、2 光帶拉緊、3 腳尖碰水、4 極光回應、5 睜眼、6 左手掃過、7 愛心完成
  const draw = dt => {
    const s0 = s, hit = v => s0 < v && s >= v; let e = 0; s += dt; if (s0 <= 0 && s > 0) e = 1; if (hit(PULL)) e = 2; if (hit(TOE)) { e = 3; drop(-.08 * hh, .16 * hh); } if (hit(LFT)) drop(.10 * hh, .05); if (hit(RESP)) e = 4; if (hit(EYE)) e = 5; if (hit(WIPE)) e = 6; if (hit(HRT)) { e = 7; drop(-.06, .05); } if (s > 7.6 && floor((s - 7.6) / 2.4) !== floor((s0 - 7.6) / 2.4)) drop(-.06, .05);
    pose(cl(dt, .001, .049)); if (s0 < CUT && s >= CUT) rb.forEach((o, j) => { goal(o, j); }); st.blur = 0; st.flash = 0; shot(); return e;
  };
  // 兩隻眼睛在畫面上的位置；size 是眼睛大小佔畫面高多少
  const spot = () => [-1, 1].map(e => { t1.set(e * .038, .093, .115); B.bones.head.localToWorld(t1); t1.project(cam); return [t1.x * .5 + .5, .5 - t1.y * .5]; });
  const size = () => { t1.copy(eye); t2.copy(eye); t2.y += .03; t1.project(cam); t2.project(cam); return abs(t2.y - t1.y) * .5; };
  // debug(1) 關掉所有特效看純動作、debug(2) 只留主光帶
  return { need, start, draw, end, spot, size, EYE, OUT: HRT, STAR, NAME, END, at: () => s, debug: n => { dbg = n; }, get B() { return B; } };
})();
