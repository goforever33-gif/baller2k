'use strict';
// 流星抽卡的真 3D 開場。借用遊戲的畫面（抽卡時球場本來就停著），演完還回去。
// 雲是一格一格算出來的立體雲（先用小張算，再放大），會被流星照亮；星星、球、籃框、尾巴用原本的解析度畫，才會銳利。
// 分鏡：往上飛出雲洞，球穿過籃框 → 流星貼著雲海飛，一階一階變色 → 十顆散開砸進雲裡 → 最後一顆衝到鏡頭前。
// 不支援的手機（沒有 WebGL2 或畫質是省電）照舊演彈珠台（pin.js）。結果早就抽好了，這裡只負責演。
G.Meteor3D = (() => {
  const { sin, cos, min, max, PI, abs, pow, exp } = Math, TAU = PI * 2, cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, u) => a + (b - a) * u, sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, sg = (s, a, b) => sm((s - a) / (b - a)), out = (u, k = 3) => 1 - pow(1 - cl(u), k), rnd = (a, b) => a + Math.random() * (b - a);
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), COL = { 3: V3(.1, .46, 1), 4: V3(.52, .12, 1), 5: V3(1, .47, .07) }, N = 10;
  let st = null, S, cam, S2, cam2, crt, R, ready = false, bad = false, keep = null, t = 0, T = 0, shk = 0, cw = 1, ch = 1, cq = 1, slow = 0, lag = 0, M = {};

  // ---------- 共用的數值 ----------
  const u = v => ({ value: v }), U = {
    uN: u(null), uT: u(0), uP: u(V3()), uX: u(V3()), uY: u(V3()), uZ: u(V3()), uOff: u(V3()), uL: u(V3()), uLC: u(V3()), uMoon: u(V3(-.74, .4, -.5).normalize()), uAmb: u(V3(.045, .085, .3)), uTop: u(V3(.42, .56, 1.05)), uHor: u(V3(.1, .2, .62)),
    uQ: u(Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, 0))), uQC: u(Array.from({ length: N }, () => V3())), uRing: u(new THREE.Vector4(0, 0, 0, -1)), uRC: u(V3()), uC: u(null), uCs: u(new THREE.Vector2(1, 1)), uCp: u(new THREE.Vector2(1, 1)), uStar: u(2.3), uGap: u(0), uLift: u(0)
  };
  const HEAD = 'precision highp float;precision highp sampler3D;uniform sampler3D uN;uniform float uT;\n#define TX(p) texture(uN,p)\n';
  const RAY = 'varying vec2 vUv;varying vec3 vR;uniform vec3 uX,uY,uZ;void main(){vUv=uv;vR=uX*position.x+uY*position.y+uZ;gl_Position=vec4(position.xy,0.,1.);}';

  // ---------- 雲的雜訊：先在顯示卡畫成一張格子圖，再搬進立體貼圖 ----------
  const noise = () => {
    const rt = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), sc = new THREE.Scene(), m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float wo(vec3 p,float f){p*=f;vec3 i=floor(p),q=fract(p);float d=1.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),r=g+h3(mod(i+g,f))-q;d=min(d,dot(r,r));}return 1.-sqrt(d);}
float gr(vec3 p,float f){p*=f;vec3 i=floor(p),q=fract(p),w=q*q*q*(q*(q*6.-15.)+10.);
#define G3(o) dot(h3(mod(i+o,f))*2.-1.,q-o)
return mix(mix(mix(G3(vec3(0,0,0)),G3(vec3(1,0,0)),w.x),mix(G3(vec3(0,1,0)),G3(vec3(1,1,0)),w.x),w.y),mix(mix(G3(vec3(0,0,1)),G3(vec3(1,0,1)),w.x),mix(G3(vec3(0,1,1)),G3(vec3(1,1,1)),w.x),w.y),w.z);}
void main(){vec2 f=floor(gl_FragCoord.xy),s=floor(f/64.);vec3 p=(vec3(f-s*64.,s.x+s.y*8.)+.5)/64.;
float pe=gr(p,4.)+gr(p,8.)*.5+gr(p,16.)*.25,w1=wo(p,4.)*.6+wo(p,8.)*.28+wo(p,16.)*.12,w2=wo(p,8.)*.6+wo(p,16.)*.4;
gl_FragColor=vec4(clamp(w1*.75+pe*.42+.06,0.,1.),w2,clamp(.5+pe*.62,0.,1.),clamp(.5+gr(p,16.)*.9+gr(p,32.)*.4,0.,1.));}` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q); const a = R.getRenderTarget(), px = new Uint8Array(512 * 512 * 4), d = new Uint8Array(64 * 64 * 64 * 4); R.setRenderTarget(rt); R.render(sc, new THREE.Camera()); R.readRenderTargetPixels(rt, 0, 0, 512, 512, px); R.setRenderTarget(a);
    for (let z = 0; z < 64; z++) { const X = z % 8 * 64, Y = (z >> 3) * 64; for (let y = 0; y < 64; y++) { const o = ((Y + y) * 512 + X) * 4; d.set(px.subarray(o, o + 256), (z * 64 + y) * 256); } }
    rt.dispose(); m.dispose(); const x = new THREE.DataTexture3D(d, 64, 64, 64); x.format = THREE.RGBAFormat; x.type = THREE.UnsignedByteType; x.minFilter = x.magFilter = THREE.LinearFilter; x.wrapS = x.wrapT = x.wrapR = THREE.RepeatWrapping; x.unpackAlignment = 1; x.needsUpdate = true; return x;
  };

  // ---------- 立體雲 ----------
  const SEA = `float map(vec3 p,float lod){vec3 q=p+uOff;float lo=TX(q*vec3(.0085,.004,.0085)+.17).b,H=mix(-3.2,4.6,smoothstep(.5,.74,lo));H+=uLift-uGap*3.5*exp(-dot(p.xz*vec2(.13,.05),p.xz*vec2(.13,.05)));float n=TX(q*.052).r*1.25+TX(q*.0173+.4).b*.8-.78;float sl=mix(.22,.14,smoothstep(.5,.74,lo));float d=n-(p.y-H)*sl;if(lod>.5&&d>0.)d-=(1.-TX(q*.17+vec3(0.,-uT*.02,0.)).g)*.72*(1.-clamp(d,0.,1.));vec3 z=p-uP;d-=exp(-dot(z,z)*.03)*1.6;return clamp(d*1.6,0.,1.);}`;
  const cloudFS = tube => `${HEAD}varying vec2 vUv;varying vec3 vR;uniform vec3 uP,uOff,uL,uLC,uMoon,uAmb,uTop,uHor,uRC;uniform vec4 uQ[${N}],uRing;uniform vec3 uQC[${N}];uniform float uGap,uLift;
${tube ? `float map(vec3 p,float lod){vec3 q=p+vec3(0.,uT*.3,0.);float a=length(p.xz+(TX(q*.02).ba-.5)*3.),R=2.7+smoothstep(-4.,-26.,p.y)*3.+smoothstep(-1.,5.,p.y)*7.;float n=TX(q*.062).r*1.5+TX(q*.021+.3).b*.7-1.02;float d=n+(a-R)*.34;if(lod>.5&&d>0.)d-=(1.-TX(q*.19).g)*.66*(1.-clamp(d,0.,1.));return clamp(d*1.5,0.,1.);}`
    : SEA}
void main(){vec3 rd=normalize(vR),ro=uP;float t0=${tube ? '.6' : '.4'},t1=${tube ? '46.' : '150.'};
${tube ? '' : 'float top=9.5,bot=-7.;if(ro.y>top){if(rd.y>-.001){gl_FragColor=vec4(0.,0.,0.,1.);return;}t0=(top-ro.y)/rd.y;}else if(rd.y>.001)t1=min(t1,(top-ro.y)/rd.y);if(rd.y<-.001)t1=min(t1,(bot-ro.y)/rd.y);'}
float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),tt=t0,T=1.,wt=0.,ws=0.;vec3 c=vec3(0.);tt+=j*max(.16,t0*.03);
for(int i=0;i<STEPS;i++){if(T<.02||tt>t1)break;vec3 p=ro+rd*tt;float d=map(p,1.),dt=max(${tube ? '.2,.028*tt' : '.2,.034*tt'})*(d>.01?1.:1.9);
if(d>.01){float dm=clamp((d-map(p+uMoon*1.5,0.))*1.25+.12,0.,1.);vec3 v=uL-p;float r2=dot(v,v),r=sqrt(r2),dl=clamp((d-map(p+v/r*min(1.5,r),0.))*1.3+.3,0.,1.);
float hy=${tube ? 'smoothstep(-26.,4.,p.y)' : 'smoothstep(-6.,5.,p.y)'};vec3 e=uAmb*(.35+hy*1.15)+uTop*dm*(.25+.75*hy);e+=uLC*.36*dl*(1./(1.+r2*.045)+.13/(1.+r*.12));
if(uRing.w>0.){float q=length(p-uRing.xyz)-uRing.w;e+=uRC*.3*exp(-q*q*.16)*(.3+dl);}
float a=1.-exp(-d*dt*${tube ? '1.5' : '1.35'});c+=T*a*e;ws+=T*a*tt;wt+=T*a;T*=1.-a;}tt+=dt;}
if(wt>.001){float td=ws/wt;vec3 p=ro+rd*td,e0=vec3(0.);for(int i=0;i<${N};i++){if(uQ[i].w<=0.)continue;vec3 v=uQ[i].xyz-p;e0+=uQC[i]*uQ[i].w/(1.+dot(v,v)*.07);}
float lm=dot(c,vec3(.4,.4,.2));c+=e0*((1.-T)*.06+lm*lm*5.);
${tube ? '' : 'float f=1.-exp(-td*td*.0005);vec3 h=uHor*(.5+.5*pow(max(dot(rd,uMoon),0.),3.))+uLC*.011*pow(max(dot(rd,normalize(uL-ro)),0.),9.);c=mix(c,h*(1.-T),f);'}}
gl_FragColor=vec4(c,T);}`;

  // ---------- 夜空：銀河、星星、月亮，再把雲放大疊上來 ----------
  const skyFS = `${HEAD}varying vec2 vUv;varying vec3 vR;uniform vec3 uP,uL,uLC,uMoon,uHor;uniform sampler2D uC;uniform vec2 uCs,uCp;uniform float uStar;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 stars(vec3 d,float k,float th){vec3 p=d*k,i=floor(p);float h=h1(i);if(h<th)return vec3(0.);vec3 o=vec3(h1(i+7.),h1(i+13.),h1(i+29.))*.5+.25;float r=length(p-i-o),b=fract(h*913.7);float px=fwidth(p.x)+fwidth(p.y);float s=max(.05+.05*b,px*.55);return mix(vec3(.65,.8,1.),vec3(1.,.86,.7),step(.72,b))*smoothstep(s,0.,r)*(.35+2.6*b*b*b)*(.7+.3*sin(uT*(2.+b*5.)+b*40.));}
void main(){vec3 d=normalize(vR);float y=d.y;vec3 c=mix(uHor*.62,vec3(.014,.024,.115),smoothstep(-.06,.24,y));c=mix(c,vec3(.003,.005,.032),smoothstep(.2,.8,y));
vec3 ax=normalize(vec3(.55,.42,.5));float b=dot(d,ax),g=exp(-b*b*11.);float n=TX(d*.42+.1).b*.6+TX(d*1.1+.5).b*.4,dk=TX(d*.8+.7).r;c+=(vec3(.12,.17,.5)*g*n*2.1+vec3(.6,.26,.6)*pow(g,3.)*pow(n,3.)*4.)*smoothstep(.25,.8,1.-dk*g*.8)*smoothstep(-.02,.3,y);
float hi=smoothstep(-.02,.22,y)*uStar;c+=(stars(d,42.,.94)+stars(d.zxy,95.,.93-.1*g)*.6)*hi;
float m=dot(d,uMoon);c+=vec3(.45,.6,1.)*(pow(max(m,0.),900.)*.8+pow(max(m,0.),60.)*.18+pow(max(m,0.),8.)*.09);c=mix(c,vec3(1.9,2.1,2.5)*(.72+.5*TX(d*3.1).b),smoothstep(.99905,.99925,m));
c+=uLC*.01*pow(max(dot(d,normalize(uL-uP)),0.),16.);
vec2 q=vUv*uCs;vec4 k=texture2D(uC,q)*.36;k+=(texture2D(uC,min(q+uCp,uCs-uCp*.5))+texture2D(uC,q-uCp)+texture2D(uC,q+uCp*vec2(1.,-1.))+texture2D(uC,q+uCp*vec2(-1.,1.)))*.16;gl_FragColor=vec4(c*k.a+k.rgb,1.);}`;

  // ---------- 籃球：顆粒、球縫發光、前面燒起來、裂縫 ----------
  const VSO = 'varying vec3 vO,vW,vN;void main(){vO=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
  const ballFS = `${HEAD}varying vec3 vO,vW,vN;uniform vec3 uK,uD,uMoon,uK2;uniform float uH,uE,uCr;
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float crk(vec3 p){vec3 i=floor(p),f=fract(p);float a=8.,b=8.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),r=g+h3(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
void main(){vec3 o=normalize(vO),n=normalize(vN),e=normalize(cameraPosition-vW);float s=min(min(abs(o.x),abs(o.y)),abs(abs(o.x)-.46-.42*o.y*o.y)*.86);float w=fwidth(s)*1.2,ln=1.-smoothstep(.02,.026+w,s);
float px=length(fwidth(o)),pb=smoothstep(.03,.008,px);vec3 a=abs(o);vec2 uv=(a.z>a.x&&a.z>a.y?o.xy/a.z:a.x>a.y?o.yz/a.x:o.xz/a.y)*26.;vec2 g=fract(vec2(uv.x+floor(uv.y)*.5,uv.y))-.5;float bump=smoothstep(.46,.1,length(g))*pb;n=normalize(n+(vec3(g.x,g.y,0.)*.55*pb*(1.-ln)));
vec3 al=mix(vec3(.3,.062,.008),vec3(.66,.2,.026),bump*.75+.2);float l=max(dot(n,uMoon),0.),k=max(dot(n,normalize(vec3(.3,.5,.8))),0.),f=pow(1.-max(dot(n,e),0.),3.);
vec3 c=al*(vec3(.5,.6,.9)*l+vec3(1.,.9,.8)*(.22+k*1.05))+vec3(.22)*pow(max(dot(n,normalize(normalize(vec3(.2,.6,.8))+e)),0.),40.)*(.3+bump);c=mix(c,vec3(.012),ln*(1.-uE));
c+=(uK*2.6+.12)*ln*uE;c+=uK*f*(.35+uH*.9);float fr=max(dot(normalize(vN),uD),0.),fl=TX(vW*.33-uD*uT*1.4).b;c+=(uK*1.5+.12)*pow(fr,2.6)*uH*(.2+1.6*fl*fl);
if(uCr>0.){float d=crk(o*2.1+3.),q=uCr*1.25-length(vO-normalize(cameraPosition-vW))*.55,z=smoothstep(.12*uCr,.0,d)*smoothstep(0.,.18,q)*smoothstep(.02,.3,dot(normalize(vN),e));c*=1.-.72*min(1.,uCr*1.6);c+=uK2*z*9.+z*2.;c+=uK2*uCr*uCr*.35;}gl_FragColor=vec4(c,1.);}`;
  const shellFS = `${HEAD}varying vec3 vO,vW,vN;uniform vec3 uK,uD;uniform float uH;void main(){vec3 n=normalize(vN),e=normalize(cameraPosition-vW);float f=max(dot(n,e),0.),n1=TX(vW*.21-uD*uT*1.9).b,a=smoothstep(0.,.55,f)*(1.-smoothstep(.3,.78,f))*smoothstep(.2,.8,n1+.35*dot(n,uD));gl_FragColor=vec4((uK*.7+.02)*a*uH,1.);}`;

  // ---------- 尾巴：永遠面向鏡頭的一條光，裡面有往後流的細絲 ----------
  const tailVS = 'varying vec2 vU;varying float vF;uniform vec3 uH0,uD;uniform float uLn,uWd;void main(){float x=position.x;vec3 c=uH0-uD*uLn*x,e=normalize(cameraPosition-c),s=normalize(cross(uD,e)+vec3(1e-5));float w=uWd*(.32+1.5*pow(x,.62));vU=vec2(x,position.y);vF=smoothstep(.2,2.5,distance(cameraPosition,c));gl_Position=projectionMatrix*viewMatrix*vec4(c+s*position.y*w+uD*uWd*.42*(1.-abs(position.y))*step(x,.001),1.);}';
  const tailFS = `${HEAD}varying vec2 vU;varying float vF;uniform vec3 uK,uK1;uniform float uA,uSd,uLn;void main(){float x=vU.x,v=vU.y,l=uLn*.03;float a=TX(vec3(x*l-uT*1.5,v*.42+uSd,uSd*.37)).b,b=TX(vec3(x*l*.6-uT*2.3,v*1.5,uSd+.4)).a,s=pow(clamp(a*.65+b*.55,0.,1.2),3.)*2.2;
float w=v+(a-.5)*.35*x,body=exp(-w*w*mix(26.,4.2,sqrt(x)))*(1.-smoothstep(.72,1.,abs(v))),core=exp(-w*w*mix(420.,60.,x)),z=pow(1.-x,1.3);vec3 c=mix(uK1,uK,smoothstep(.0,.5,body))*body*(.12+s)*z*1.5;c+=(uK+.35)*core*pow(1.-x,3.4)*1.5;c+=uK*exp(-w*w*160.)*z*z*(.3+s)*1.1;gl_FragColor=vec4(c*uA*vF,1.);}`;

  // ---------- 圓形的光 ----------
  const glowVS = 'varying vec2 vU;uniform vec3 uH0;uniform float uSz;void main(){vU=position.xy;vec4 p=viewMatrix*vec4(uH0,1.);p.xy+=position.xy*uSz;p.z+=min(uSz*.4,-p.z*.4);gl_Position=projectionMatrix*p;}';
  const glowFS = 'precision highp float;varying vec2 vU;uniform vec3 uK;uniform float uA;void main(){float r=length(vU);float a=exp(-r*r*9.)*.22+exp(-r*20.)*1.5;gl_FragColor=vec4(uK*a*uA*smoothstep(1.,.6,r),1.);}';

  // ---------- 碎晶、火星、速度線：位置都在著色器裡算，不用每格更新 ----------
  const RN = 'attribute vec4 aR,aS;uniform vec3 uH0,uD,uE1,uE2;uniform float uT,uA,uSp;';
  const gemVS = `${RN}varying vec3 vN,vW;varying float vA;mat3 ro(vec3 a,float t){float c=cos(t),s=sin(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.x*a.z-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.x*a.z+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
void main(){float q=fract(uT*(.35+.4*aR.w)+aR.x),r=(.7+2.6*aR.z)*(.5+q*1.4),a=aR.y*6.2832+q*1.5;vec3 c=uH0-uD*(q*uSp*(.6+aS.x)-1.5)+(uE1*cos(a)+uE2*sin(a))*r;mat3 m=ro(normalize(aS.xyz-.5),uT*(2.+5.*aS.w)+aR.x*20.);float s=(.05+.16*aS.y*aS.y)*sin(q*3.1416)*uA;vec3 p=m*(position*vec3(.55,1.5,.55));vN=m*normal;vec4 w=vec4(c+p*s,1.);vW=w.xyz;vA=sin(q*3.1416);gl_Position=projectionMatrix*viewMatrix*w;}`;
  const gemFS = 'precision highp float;varying vec3 vN,vW;varying float vA;uniform vec3 uK;void main(){vec3 n=normalize(vN),e=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(n,e)),2.),s=pow(abs(dot(n,normalize(vec3(.3,.7,.5)))),10.);gl_FragColor=vec4(uK*(.25+1.3*f)+vec3(.6,.8,1.)*(.08+s*2.),1.);}';
  const sprVS = `${RN}uniform float uPx;varying float vA;void main(){float q=fract(uT*(.5+aR.w)+aR.x),r=(.15+1.5*aR.z*aR.z)*(.4+q*2.);float a=aR.y*6.2832;vec3 c=uH0-uD*q*uSp*(.4+aS.x)+(uE1*cos(a)+uE2*sin(a))*r+vec3(0.,-1.2*q*q,0.);vA=(1.-q)*(.4+.6*sin(uT*30.*aS.y+aR.x*50.))*uA;vec4 p=viewMatrix*vec4(c,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(uPx*(.018+.05*aS.z*aS.z*aS.z)/max(.4,-p.z),1.,40.);}`;
  const sprFS = 'precision highp float;varying float vA;uniform vec3 uK;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4((uK*2.+.7)*exp(-r*r*5.)*max(vA,0.)*2.*step(r,1.),1.);}';
  const lineVS = `${RN}varying vec2 vU;varying float vA;void main(){float q=fract(uT*(1.1+1.2*aR.w)+aR.x);float a=aR.y*6.2832,r=2.2+9.*aR.z;vec3 c=uH0+uD*mix(26.,-30.,q)+(uE1*cos(a)+uE2*sin(a))*r;vec3 p=c+uD*position.x*(2.+5.*aS.x);vec3 e=normalize(cameraPosition-p),s=normalize(cross(uD,e));p+=s*position.y*(.012+.03*aS.y);vU=position.xy;vA=sin(q*3.1416)*uA*(.2+.8*aS.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const lineFS = 'precision highp float;varying vec2 vU;varying float vA;uniform vec3 uK;void main(){gl_FragColor=vec4((uK*.8+.35)*(1.-abs(vU.y))*(1.-vU.x*vU.x)*vA,1.);}';

  // ---------- 籃框和籃網 ----------
  const rimFS = `${HEAD}varying vec3 vO,vW,vN;uniform float uA;void main(){vec3 n=normalize(vN),e=normalize(cameraPosition-vW);float f=pow(1.-max(dot(n,e),0.),2.);gl_FragColor=vec4((vec3(2.6,.5,.06)*(.7+.9*f)+vec3(1.6,1.,.5)*pow(max(dot(n,normalize(vec3(.3,-.8,.3)+e)),0.),18.))*uA,1.);}`;
  const netVS = 'varying vec2 vU;varying float vD;uniform float uSw,uBy;void main(){vU=uv;float k=1.-uv.y;float r=mix(1.,.52,pow(k,.7));float y=-k*1.9;float b=exp(-pow((y-uBy)*2.2,2.));r=mix(r,max(r,.8),b);float a=uv.x*6.2832;y+=uSw*k*k*1.7;r+=uSw*k*.55*sin(k*3.+a*3.);vec4 w=modelMatrix*vec4(cos(a)*r,y,sin(a)*r,1.);vD=k;gl_Position=projectionMatrix*viewMatrix*w;}';
  const netFS = 'precision highp float;varying vec2 vU;varying float vD;uniform float uA;void main(){vec2 p=vec2(vU.x*12.,vD*4.2);float a=abs(fract(p.x+p.y*.5)-.5),b=abs(fract(p.x-p.y*.5)-.5),d=.5-max(a,b),w=fwidth(p.x)*.8;float l=1.-smoothstep(.035,.05+w,d);if(l<.05)discard;gl_FragColor=vec4(mix(vec3(1.5,1.1,.9),vec3(.7,.85,1.3),vD)*l*uA,l*uA);}';

  // ---------- 最後調色：光暈、橫向鏡頭光、光柱、彩虹圈、震波 ----------
  const outFS = `precision highp float;varying vec2 vUv;uniform sampler2D t,b;uniform vec2 px,ks,ct,uLs;uniform float bl,bs,vg,tm,fl,uGod,uAna,uAb,uAs,uHaR,uHaA,uShR,uShA,uSat;uniform vec3 tint,uFc;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+tm)*43758.5453);}
vec3 S(vec2 q){return clamp(texture2D(t,clamp(q*ks,vec2(0.),ks-px)).rgb,0.,40.);}
vec3 tone(vec3 x){vec3 a=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);float m=max(x.r,max(x.g,x.b))+1e-4,k=clamp((m*(2.51*m+.03))/(m*(2.43*m+.59)+.14),0.,1.);return mix(a,x/m*k,.38);}
void main(){vec2 q=vUv;vec2 as=vec2(uAs,1.);if(uShA>0.){vec2 v=(q-uLs)*as;float r=length(v),w=(r-uShR)*9.;q-=v/max(r,.001)/as*exp(-w*w)*uShA*.05;}
vec2 d=q-ct;float r=length(d);vec3 c;if(bl>.002){c=vec3(0.);float j=h(vUv);for(int i=0;i<8;i++)c+=S(q-d*bl*(.25+r)*(float(i)+j)/8.);c/=8.;}else if(uAb>.001)c=vec3(S(q-d*uAb).r,S(q).g,S(q+d*uAb).b);else c=S(q);
vec3 bm=texture2D(b,q).rgb;c+=bm*bs;
if(uAna>.001){vec3 a=vec3(0.);float j=h(vUv+.7);for(int i=0;i<14;i++){float f=float(i)+j,o=f*f*.0021,w=1./(1.+f*.4);a+=(max(texture2D(b,q+vec2(o,0.)).rgb-3.,0.)+max(texture2D(b,q-vec2(o,0.)).rgb-3.,0.))*w;}c+=a*uAna*vec3(.75,.9,1.25)*.011;}
if(uGod>.001){vec3 a=vec3(0.);vec2 s=(uLs-q)*.075;float j=h(vUv+.1),w=1.;vec2 p=q+s*j;for(int i=0;i<12;i++){a+=max(texture2D(b,p).rgb-1.4,0.)*w;w*=.9;p+=s;}c+=a*uGod*.008;}
if(uHaA>.001){float z=(length((vUv-uLs)*as)-uHaR)/.03;if(abs(z)<1.){float g=z*.5+.5;vec2 v=(vUv-uLs)*as;float k=smoothstep(.1,.9,abs(normalize(v+1e-5).x*.8+normalize(v+1e-5).y*.6));c+=clamp(vec3(1.5-abs(g*4.-3.),1.5-abs(g*4.-2.),1.5-abs(g*4.-1.)),0.,1.)*(1.-z*z)*uHaA*k;}}
c*=tint*.8;c=tone(c);c=pow(c,vec3(.4545));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uSat);c=clamp(mix(c,c*c*(3.-2.*c),.62),0.,1.);c*=1.-vg*smoothstep(.35,.95,length(vUv-.5));c+=(h(vUv+.3)-.5)*.02;c=mix(c,uFc,clamp(fl,0.,1.));gl_FragColor=vec4(c,1.);}`;

  // ---------- 蓋東西 ----------
  const add2 = o => Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, o), sh = (vs, fs, un, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U, un), vertexShader: vs, fragmentShader: fs, extensions: { derivatives: true } }, o));
  const mesh = (g, m, ro = 0, s = S) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = ro; s.add(q); return q; };
  let sphere, tailG, quadG;
  // 一顆流星：球、火焰外殼、尾巴、光
  const Meteor = big => {
    const un = { uK: u(V3()), uK1: u(V3()), uK2: u(COL[5].clone()), uD: u(V3(1, 0, 0)), uH: u(1), uE: u(1), uCr: u(0), uH0: u(V3()), uLn: u(10), uWd: u(1), uA: u(1), uSd: u(Math.random()), uSz: u(3) }, sep = k => Object.assign({}, un, { uA: u(1), [k]: un[k] });
    const o = { un, ball: mesh(sphere, sh(VSO, ballFS, un), 1), shell: big && mesh(sphere, sh(VSO, shellFS, un, add2()), 3), tail: mesh(tailG, sh(tailVS, tailFS, un, add2({ side: THREE.DoubleSide })), 2), glow: null, spin: 0 };
    o.gu = sep('uH0'); o.glow = mesh(quadG, sh(glowVS, glowFS, o.gu, add2({ depthTest: false })), 0);
    o.show = v => { o.ball.visible = o.tail.visible = o.glow.visible = v; if (o.shell) o.shell.visible = v; };
    // p 位置、d 方向、r 球的半徑、c 顏色、k 亮度、len 尾巴長度
    o.set = (p, d, r, c, k = 1, len = 24, rot = T * 9) => { o.show(k > .003); un.uH0.value.copy(p); un.uD.value.copy(d); un.uK.value.copy(c); un.uK1.value.set(c.x * .35 + c.z * .12, c.y * .35, c.z * .45 + c.x * .22); un.uLn.value = r * len; un.uWd.value = r * 1.7 * M.wide; un.uA.value = k; o.gu.uA.value = k * .42; o.gu.uSz.value = r * 7; o.gu.uK = un.uK; o.glow.material.uniforms.uK = un.uK; o.ball.position.copy(p); o.ball.scale.setScalar(r); o.ball.rotation.set(rot * .35, .4, -rot); if (o.shell) { o.shell.position.copy(p); o.shell.scale.setScalar(r * 1.13); } }; o.show(false); return o;
  };
  const inst = (g, n) => { const q = new THREE.InstancedBufferGeometry(); q.index = g.index; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.instanceCount = n; const a = new Float32Array(n * 4), b = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) { a[i] = Math.random(); b[i] = Math.random(); } q.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); q.setAttribute('aS', new THREE.InstancedBufferAttribute(b, 4)); return q; };
  const make = () => {
    S = new THREE.Scene(); S2 = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 1, .05, 600); cam2 = new THREE.Camera(); sphere = new THREE.SphereGeometry(1, 56, 40); quadG = new THREE.PlaneGeometry(2, 2); tailG = new THREE.PlaneGeometry(1, 2, 40, 2).translate(.5, 0, 0); U.uN.value = noise();
    const lite = !!G.q.lite, cm = f => { const m = sh(RAY, cloudFS(f), {}, { depthTest: false, depthWrite: false }); m.defines = { STEPS: f ? lite ? 40 : 60 : lite ? 46 : 72 }; return m; }; M.sea = cm(0); M.tube = cm(1); M.cq = mesh(quadG, M.sea, 0, S2); crt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); U.uC.value = crt.texture;
    M.sky = mesh(quadG, sh(RAY, skyFS, {}, { depthTest: false, depthWrite: false }), -9); M.main = Meteor(1); M.all = Array.from({ length: N }, () => Meteor(0));
    M.pu = { uH0: M.main.un.uH0, uD: M.main.un.uD, uK: M.main.un.uK, uE1: u(V3()), uE2: u(V3()), uA: u(0), uSp: u(16), uPx: u(800) }; const P = o => Object.assign({}, M.pu, o);
    M.gemU = P({ uA: u(0) }); M.gem = mesh(inst(new THREE.OctahedronGeometry(1, 0), lite ? 34 : 60), sh(gemVS, gemFS, M.gemU), 1); M.lineU = P({ uA: u(0) }); M.line = mesh(inst(new THREE.PlaneGeometry(2, 2), lite ? 40 : 70), sh(lineVS, lineFS, M.lineU, add2({ side: THREE.DoubleSide })), 2);
    { const n = lite ? 160 : 320, g = new THREE.BufferGeometry(), f = () => { const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); return new THREE.BufferAttribute(a, 4); }; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aR', f()); g.setAttribute('aS', f()); M.sprU = P({ uA: u(0) }); M.spr = new THREE.Points(g, sh(sprVS, sprFS, M.sprU, add2())); M.spr.frustumCulled = false; M.spr.renderOrder = 3; S.add(M.spr); }
    M.rimU = { uA: u(1) }; M.rim = mesh(new THREE.TorusGeometry(1, .05, 16, 90).rotateX(PI / 2), sh(VSO, rimFS, M.rimU), 1); M.netU = { uA: u(1), uSw: u(0), uBy: u(9) }; M.net = mesh(new THREE.PlaneGeometry(1, 1, 72, 24), sh(netVS, netFS, M.netU, { transparent: true, side: THREE.DoubleSide, depthWrite: false }), 2);
    M.out = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: outFS, uniforms: { t: u(null), b: u(null), px: u(new THREE.Vector2()), ks: st.ks, ct: u(new THREE.Vector2(.5, .5)), uLs: u(new THREE.Vector2(.5, .5)), bl: u(0), bs: u(.55), vg: u(.42), tm: u(0), fl: u(0), uGod: u(0), uAna: u(0), uAb: u(0), uAs: u(1), uHaR: u(0), uHaA: u(0), uShR: u(0), uShA: u(0), uSat: u(1.2), tint: u(V3(1, 1, 1)), uFc: u(V3(1, 1, 1)) } });
  };

  // ---------- 借畫面、還畫面 ----------
  const can = s => { if (bad || !s || !s.rt || !s.mOut || !s.R.capabilities.isWebGL2 || !G.q.post) return false; return true; };
  const need = s => { if (!can(s)) return false; if (ready) return true; try { st = s; R = s.R; make(); ready = true; } catch (e) { console.warn('3D 流星不能用，改演彈珠台', e); bad = true; return false; } return true; };
  const swap = () => { if (keep) return; keep = [st.scene, st.cam, st.blur, st.flash, st.mOut, st.mBright.uniforms.th.value, st.k]; st.scene = S; st.cam = cam; st.blur = st.flash = 0; st.mOut = M.out; st.mBright.uniforms.th.value = .95; document.body.classList.add('m3'); };
  const end = draw => { if (!keep) return; [st.scene, st.cam, st.blur, st.flash, st.mOut, st.mBright.uniforms.th.value, st.k] = keep; keep = null; document.body.classList.remove('m3'); if (draw) st.render(); };
  // 手機跟不上就把雲算小張一點，畫面不會停
  const pace = dt => { if (dt > (cq > .5 ? .026 : st.k > .6 ? .042 : .06)) slow++; /* 省電模式固定每秒 30 張，不算跑不動 */ else if (slow > 0) slow -= .5; if (slow > 9) { slow = 0; if (cq > .5) cq = max(.5, cq - .17); else if (st.k > .6) st.k = max(.56, st.k - .13); else if (++lag > 3) bad = true; } };

  // ---------- 每一格 ----------
  const look = V3(), w1 = V3(), w2 = V3(), up = V3(), o = {}; let roll = 0, fov = 40;
  const lens = () => { // o：這一格的調色
    const as = st.W0 / st.H0, f = as < 1 ? min(78, 2 * Math.atan(Math.tan(fov * PI / 360) * mix(1.5, 1, cl((as - .4) / .6))) * 180 / PI) : fov; cam.fov = f; cam.aspect = as; if (shk > .001) { cam.position.x += rnd(-.12, .12) * shk; cam.position.y += rnd(-.12, .12) * shk; } w1.copy(look).sub(cam.position).normalize(); up.set(0, 1, 0); if (abs(w1.y) > .95) up.set(0, 0, 1); w2.crossVectors(w1, up).normalize(); up.crossVectors(w2, w1).normalize().multiplyScalar(cos(roll)).addScaledVector(w2, sin(roll)); cam.up.copy(up); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const e = cam.matrixWorld.elements, h = Math.tan(f * PI / 360); U.uX.value.set(e[0], e[1], e[2]).multiplyScalar(h * as); U.uY.value.set(e[4], e[5], e[6]).multiplyScalar(h); U.uZ.value.set(-e[8], -e[9], -e[10]); U.uP.value.copy(cam.position); M.pu.uPx.value = st.H / h; M.sprU.uPx.value = st.H / h;
    const d = M.main.un.uD.value; M.pu.uE1.value.crossVectors(d, abs(d.y) > .9 ? w1.set(1, 0, 0) : w1.set(0, 1, 0)).normalize(); M.pu.uE2.value.crossVectors(M.pu.uE1.value, d);
    const q = M.out.uniforms; w1.copy(U.uL.value).project(cam); q.uLs.value.set(cl(w1.x * .5 + .5, -.6, 1.6), cl(w1.y * .5 + .5, -.6, 1.6)); q.uAs.value = as; q.uGod.value = w1.z < 1 ? o.god || 0 : 0; q.uAna.value = o.ana || 0; q.uAb.value = o.ab || 0; q.uHaR.value = o.haR || 0; q.uHaA.value = o.haA || 0; q.uShR.value = o.shR || 0; q.uShA.value = o.shA || 0; q.tint.value.setScalar(o.dim || 1); q.bs.value = (o.bs || .5) * .22; st.blur = o.bl || 0; st.flash = o.fl || 0; q.uFc.value.copy(o.fc || white);
  };
  const white = V3(1, 1, 1), pale = (v, c, a) => v.set(pow(c.x, .45), pow(c.y, .45), pow(c.z, .45)).lerp(white, a), shoot = tube => {
    lens(); const z = (G.q.lite ? 560 : 860) / max(st.W0, st.H0), W = Math.ceil(st.W0 * min(.6, z)), H = Math.ceil(st.H0 * min(.6, z)); if (crt.width !== W || crt.height !== H) crt.setSize(W, H); cw = Math.ceil(W * cq); ch = Math.ceil(H * cq); crt.viewport.set(0, 0, cw, ch); crt.scissor.set(0, 0, cw, ch); crt.scissorTest = cq < 1; U.uCs.value.set(cw / W, ch / H); U.uCp.value.set(.75 / W, .75 / H);
    U.uT.value = T; if (tube < 2) { M.cq.material = tube ? M.tube : M.sea; R.setRenderTarget(crt); R.render(S2, cam2); } st.time = T; st.render();
  };
  const hide = () => { M.main.show(false); for (const m of M.all) m.show(false); M.rim.visible = M.net.visible = false; M.gemU.uA.value = M.sprU.uA.value = M.lineU.uA.value = 0; for (const q of U.uQ.value) q.w = 0; U.uRing.value.w = -1; U.uMoon.value.set(-.74, .4, -.5).normalize(); M.wide = 1; U.uLC.value.set(0, 0, 0); U.uGap.value = U.uLift.value = 0; M.sky.visible = true; if (M.fish) M.fish.root.visible = M.oc.root.visible = false; for (const k in o) delete o[k]; };
  const vis = () => { M.gem.visible = M.gemU.uA.value > .01; M.spr.visible = M.sprU.uA.value > .01; M.line.visible = M.lineU.uA.value > .01; };
  // 顏色對應的天色：金色時地平線變暖，藍色紫色保持冷
  const mood = (c, k) => { U.uHor.value.set(.1, .2, .62).lerp(w1.set(.045 + c.x * .17, .05 + c.y * .13, .25 + c.z * .22), k); U.uTop.value.set(.42, .56, 1.05).lerp(w1.set(.42 + c.x * .16, .46 + c.y * .1, .92 + c.z * .1), k); U.uAmb.value.set(.045, .085, .3).lerp(w1.set(.05 + c.x * .03, .06, .26 + c.z * .06), k); };

  // 流星開場。k：pull.js 的工具
  const Show = k => {
    const { A } = k, T1 = 1.62, T2 = 1.62, STEP = .42; let B = [], top = 3, see = 3, fake = false, one = true, TC = 0, T3 = 0, TF = 0, FD = 1, END = 0, done = {}, rain = [], jaw = false, cc = COL[3].clone(), stages = [], HOLD = .85;
    const D = V3(.93, -.2, -.3).normalize(), cue = (id, at, f) => { if (t >= at && !done[id]) { done[id] = 1; f(); } }, p = V3(), q = V3(), c2 = V3();
    // 一：往上飛出雲洞。球從星空掉下來，穿過籃框，衝到鏡頭前
    const tube = () => {
      const v = t / T1, e = sm(v * 1.02), y = mix(-25, -7.2, e); cam.position.set(sin(t * 1.4) * .35, y, cos(t * 1.1) * .3); look.set(0, 12, 0); roll = t * .34; fov = mix(58, 46, e); const drop = cl((t - .34) / .66), hit = 1, by = t < hit ? mix(46, 0, pow(drop, 1.35)) : mix(0, y + .62, pow((t - hit) / (T1 - hit), 1.75)), r = .8;
      p.set(0, by, 0); q.set(0, -1, 0); const lit = sg(t, .2, .8); M.main.set(p, q, r, COL[3], lit, 26, t * 6); M.main.un.uH.value = .18; M.rim.visible = M.net.visible = true; for (const m of [M.rim, M.net]) m.scale.setScalar(1.75); M.rimU.uA.value = sg(t, .04, .34) * (1 + 2.6 * exp(-pow((t - hit) * 7, 2))); M.netU.uA.value = sg(t, .1, .4) * .95; M.netU.uBy.value = by / 1.75; M.netU.uSw.value = t > hit ? exp(-(t - hit) * 5.5) * sin((t - hit) * 17) * 1 : 0;
      const g = exp(-pow((t - hit) * 5, 2)); U.uL.value.set(0, by > 2 ? min(by, 14) : by, 0); U.uLC.value.set(1, .36, .06).multiplyScalar(M.rimU.uA.value * 1.1 * (1 - lit * .6)).addScaledVector(COL[3], lit * (2 + 4 * g)); M.sprU.uA.value = lit; M.gemU.uA.value = lit * .8; M.pu.uSp.value = 14; mood(COL[3], 0); U.uTop.value.multiplyScalar(.72); const w = cl((t - T1 + .13) / .13); o.god = .8 * lit; o.ana = .8 * lit + g; o.bs = .5 + .4 * g; o.bl = .22 * w; o.ab = .012 * g; o.fl = w * w; o.fc = c2.set(.82, .93, 1); if (t > hit) { o.shR = (t - hit) * 1.7; o.shA = max(0, 1 - (t - hit) * 2.4); } vis(); shoot(1);
    };
    // 二：貼著雲海飛。顏色一階一階往上跳，跳到這次最高的星級
    const night = () => {
      const v = t - T2, L = T3 - T2, a = out(v / .7, 4); U.uOff.value.addScaledVector(D, k.dt * mix(46, 17, sm(v / .8))); let n = 0, since = 9; stages.forEach((s, i) => { if (t >= s.at) { n = i + 1; since = t - s.at; } }); const now = n ? COL[stages[n - 1].s] : COL[3], was = n > 1 ? COL[stages[n - 2].s] : COL[3]; cc.copy(was).lerp(now, cl(since / .1)); const pulse = n ? exp(-since * 5) : 0, w = n ? stages[n - 1].s - 3 + 1 : 0, r = .55 + .07 * w, end = cl((t - T3 + .34) / .34);
      p.set(0, 7.4, 0).addScaledVector(D, -34 * (1 - a) + 1.6 * end * end).addScaledVector(up.set(0, 1, 0), sin(v * 2.1) * .12); const jig = pulse * .1; p.x += rnd(-jig, jig); p.y += rnd(-jig, jig); const kk = .95 + .35 * w * .5 + pulse * 1.6 + end * 2; M.main.set(p, D, r * (1 + pulse * .2), cc, kk, 30 + 9 * w, T * 11); M.main.un.uH.value = w > 2 ? .8 : .3; mood(cc, n ? sm(since / .35) * (w > 1 ? .9 : .4) : 0);
      const u1 = v / L, yaw = mix(-.95, .42, sm(u1 * .9 + .05)), dist = mix(8.6, 5.4, sm(u1)) * (1 - .1 * pulse) - end * 1.2; q.set(sin(yaw) * .75, mix(.42, .13, sm(u1)), cos(yaw)).multiplyScalar(dist); cam.position.set(0, 7.4, 0).add(q); const por = st.W0 < st.H0; look.set(por ? -.2 : -.9, por ? 7.5 : 7.15, 0).lerp(p, .35 * a); roll = mix(.2, -.09, sm(u1)); fov = 44 - 5 * sm(u1) + pulse * 5;
      U.uL.value.copy(p); U.uLC.value.copy(cc).multiplyScalar((5.5 + 2.4 * w) * a + pulse * 9 + end * 20); if (n) { U.uRing.value.set(p.x, p.y, p.z, since * 40); U.uRC.value.copy(cc).multiplyScalar(6 * exp(-since * 2)); o.shR = since * 1.5; o.shA = max(0, 1 - since * 2) * (.6 + .3 * w); o.haR = mix(.1, .62, out(since / .8)); o.haA = (w > 1 ? .55 : .2) * cl(since * 9) * (1 - sm(since / .85)); }
      M.sprU.uA.value = 1; M.gemU.uA.value = a; M.lineU.uA.value = .55 + .5 * (1 - a) + pulse; M.pu.uSp.value = 15; o.god = .75 + .35 * w + pulse * 1.4; o.ana = .75 + .5 * w + pulse * 2 + end * 3; o.bs = .48 + pulse * .3; o.ab = .004 + pulse * .02 + end * .02; o.bl = .3 * exp(-v * 6) + .1 * pulse + end * .3; o.fl = max(.9 * exp(-v * 9), pulse * .16, pow(end, 3)); o.fc = pale(c2, cc, .55); vis(); shoot(0);
    };
    // 三：十顆散開，一顆一顆砸進雲海，砸到的地方整片亮起來
    const shower = () => {
      const v = t - T3, L = TF - T3, e = v / L; U.uOff.value.addScaledVector(q.set(0, 0, -1), k.dt * 5); cam.position.set(mix(-1.6, 1, sm(e)), mix(12.6, 10.6, sm(e)), 15 - 2.4 * e); const por = st.W0 < st.H0; look.set(0, mix(8.2, 5.6, sm(e)), -16); roll = mix(-.07, .05, sm(e)); fov = por ? 54 : 47; mood(COL[see], .75 * (1 - sm(v / 1.1)) + .1); let amb = 0; U.uLift.value = 1.6;
      rain.forEach((m, i) => { const M1 = M.all[i], c = COL[min(m.s, see)], g = U.uQ.value[i]; if (m.top) { const z = cl(v / 1.15); p.set(mix(0, 3, z), mix(9, 21, z * z), mix(4, -120, pow(z, 1.5))); q.set(3, 12 * z + .5, -90).normalize(); M1.set(p, q, .62, c, 1.2 * (1 - sg(v, .95, 1.15)), 26); U.uL.value.copy(p); amb = 1 - sg(v, .3, 1.1); return; }
        const z = v / m.T; if (z < 1) { const x = pow(z, .92); p.set(m.x0, m.y0, 5).lerp(q.set(m.x, 1.2, m.z), x); p.y += sin(x * PI) * m.arc; const x2 = x + .02; q.set(m.x0, m.y0, 5).lerp(w1.set(m.x, 1.2, m.z), x2); q.y += sin(min(1, x2) * PI) * m.arc; q.sub(p).normalize(); M1.set(p, q, .62 * m.r, c, 1, 26, T * 10 + i); M1.un.uH.value = c === COL[5] ? .6 : .12; M1.un.uE.value = .34; g.set(p.x, p.y, p.z, .9 * z); } else { const y = v - m.T, f = exp(-y * 2.6); g.set(m.x, 2.4, m.z, f * 13); M1.show(false); if (f > .03) { M1.glow.visible = true; M1.un.uK.value.copy(c); M1.gu.uH0.value.set(m.x, 3, m.z); M1.gu.uSz.value = 7 + 13 * out(y / .5); M1.gu.uA.value = f * 2.2; } }
        U.uQC.value[i].copy(c); });
      U.uLC.value.copy(COL[see]).multiplyScalar(5 * amb + 26 * exp(-v * 4)); if (v < 1.4) { U.uRing.value.set(0, 6, 3, v * 60); U.uRC.value.copy(COL[see]).multiplyScalar(5 * exp(-v * 2)); } o.god = .5; o.ana = 1.3; o.bs = .5; o.ab = .004 + .03 * exp(-v * 5); o.bl = .35 * exp(-v * 5); o.fl = exp(-v * 6.5); o.fc = pale(c2, COL[see], .55); M.lineU.uA.value = 0; vis(); shoot(0);
    };
    // 四：最後一顆從天上直直衝到鏡頭前。五星假裝成低星時，會停住、裂開、變金色
    const fall = () => {
      let v = t - TF; const v0 = FD * .74, hold = fake ? cl((v - v0) / HOLD) : 1; if (fake) v = v < v0 ? v : v < v0 + HOLD ? v0 + (v - v0) * .06 : v0 + HOLD * .06 + (v - v0 - HOLD) * .55; const e = v / FD, gold = !fake || hold >= 1, c = gold ? COL[top] : COL[see], lvl = gold ? top : see, x = pow(cl(e), 1.55), since = t - TF - v0 - HOLD, pop = fake && gold ? exp(-since * 7) : 0; U.uOff.value.addScaledVector(q.set(0, 0, -1), k.dt * 4); mood(c, .85); U.uGap.value = 1.1; U.uLift.value = 5.5; U.uMoon.value.set(.85, .42, .3).normalize();
      cam.position.set(0, 6, 12); p.set(mix(-31, .5, x), mix(29, 6.5, x), mix(-19, 6.2, x)); q.set(31.5, -22.7, 25.2).normalize(); w1.set(0, 5.4, -10); look.copy(w1).lerp(p, mix(st.W0 < st.H0 ? .5 : .16, .94, x)); roll = mix(-.12, .03, x); fov = mix(56, 40, x); const w = fake && !gold ? hold : 0, zm = fake ? w > 0 ? out(w * 2.6, 4) : gold && since >= 0 ? 1 - out(since / .22) : 0 : 0; look.lerp(p, zm); fov = mix(fov, 11 - 2.5 * w, zm); roll += .16 * zm * w; if (w > 0) { p.x += rnd(-1, 1) * .035 * w * w; p.y += rnd(-1, 1) * .035 * w * w; o.dim = 1 - .35 * sm(w * 3); }
      const r = .95; M.wide = 1.5; M.main.set(p, q, r * (1 + .25 * pop), c, 1.7 + pop * 2 + (lvl === 5 ? .4 : 0), 44, w ? T * 2 + 3 : T * 8); M.main.un.uCr.value = w ? .12 + .88 * sm(w) : 0; M.main.un.uK2.value.copy(COL[5]); if (w) M.main.un.uH.value = 1 - .85 * sm(w * 3); else M.main.un.uH.value = .55;
      U.uL.value.copy(p); U.uLC.value.copy(c).multiplyScalar(9 + 16 * x + pop * 60); if (w) U.uLC.value.addScaledVector(COL[5], w * w * 14); if (pop > .01) { U.uRing.value.set(p.x, p.y, p.z, since * 60); U.uRC.value.copy(COL[5]).multiplyScalar(10 * exp(-since * 3)); o.shR = since * 2; o.shA = pop * 1.5; o.haR = out(since / .4) * .7; o.haA = pop * .8; }
      M.sprU.uA.value = 1; M.gemU.uA.value = 1; M.lineU.uA.value = w ? 0 : .5; M.pu.uSp.value = w ? 5 : 18; const z = cl((e - .84) / .14); o.god = 1 + w * .8 + pop * 1.4; o.ana = 1.1 + (lvl - 3) * .5 + pop * 3; o.bs = .5 + .2 * w + z * .8; o.ab = .006 + .02 * w + .03 * pop + .02 * z; o.bl = .04 * x + .4 * z; o.fl = max(pow(z, 2), pop * .5, .9 * exp(-(t - TF) * 9)); o.fc = pale(c2, c, .55); vis(); shoot(0);
    };
    // ---------- 抽到 Shark：流星飛到海上，衝進巨浪；浪裡有大白鯊的影子，牠撞破浪牆一口吞掉 ----------
    const C1 = 1.35, C2 = 2.95, BITE = .4, C3 = 4.35, C4 = 5.0; let hc = COL[5];
    const fishUp = () => { if (M.fish) return; M.oc = G.Sea.make({}); M.fish = G.White.make({ wet: 1 }); S.add(M.oc.root, M.fish.root); };
    const chase = () => {
      const oc = M.oc, W = oc.U, F = M.fish, f = F.U, R0 = F.root, por = st.W0 < st.H0; M.sky.visible = false; oc.root.visible = R0.visible = true; R0.scale.setScalar(1); f.uAm.value = 1; f.uTn.value = f.uBd.value = f.uGut.value = f.uBlk.value = 0; f.uTm.value = W.uT.value = t + 3; W.uPx.value = M.pu.uPx.value; W.uFin.value.w = W.uHit.value.w = 0; oc.burst(-1); W.uAmt.value = 1; f.uFd.value = .003; f.uFog.value.set(.02, .08, .12); f.uAmb2.value.set(.05, .11, .17); f.uR1.value.copy(W.uSun.value).setY(.35).normalize(); f.uR1C.value.set(2.4, 1.5, .8); f.uK1.value.set(.5, .75, .45).normalize(); f.uK1C.value.set(.55, .72, .95);
      const light = (v, a, b) => { W.uPL.value.copy(v); W.uPLC.value.copy(hc).multiplyScalar(a); f.uPL.value.copy(v); f.uPLC.value.copy(hc).multiplyScalar(b); U.uL.value.copy(v); };
      if (t < C1) { // 背鰭跟上來
        const e = t / C1, w = sg(t, 1.0, C1), fx = mix(-17, -3.2, 1 - pow(1 - e, 1.6)), fz = sin(t * 3.1) * 1.0 * (1 - e * .5); oc.wave(false); W.uChop.value = .55; W.uGo.value.x += k.dt * 15; p.set(3.2 + sin(t * 2) * .2, 1.95 + sin(t * 3) * .1, 0); q.set(1, 0, 0); M.main.set(p, q, .46, hc, 1, 17, T * 10); M.main.un.uH.value = .4; light(p, 2.6, 2);
        R0.position.set(fx, -1.18 - 2.2 * w * w, fz); R0.rotation.set(0, -cos(t * 3.1) * .16, 0); f.uSw.value = -t * 8; f.uAm.value = 1.4; W.uFin.value.set(fx + 1.3, 0, fz, 1 - w); cam.position.set(mix(8.4, 6.6, e), mix(.85, 1.1, e), mix(3.8, 2.6, e)); look.set(por ? .5 : -1.2, 1.35, por ? .3 : -.1); roll = mix(.08, -.03, e); fov = 40 - 4 * e; o.ana = .8; o.fl = .9 * exp(-t * 8); M.lineU.uA.value = .25; M.pu.uSp.value = 14;
      } else if (t < C2) { // 浪管裡：浪牆透光，影子越來越近
        const v = t - C1, e = v / (C2 - C1), z = mix(3.4, 1.4, sm(e)); oc.wave(true); W.uWa.value = 1; W.uChop.value = .6; W.uWz.value = mix(-1, 3.2, e); W.uGo.value.y += k.dt * 13; p.set(1.7 + sin(t * 2.6) * .25, 2.0 + sin(t * 3.4) * .16, z); q.set(-.05, 0, 1).normalize(); M.main.set(p, q, .42, hc, 1, 14, T * 10); M.main.un.uH.value = .4; light(p, 3.6, .25);
        const g = sm(e * 1.05); R0.position.set(mix(-6.6, -4.45, g), mix(2.5, 3.3, g), mix(-13, -2.6, g)); R0.rotation.set(0, -PI / 2, .04); f.uSw.value = -t * 8; f.uAm.value = 1.3; f.uFd.value = mix(.085, .040, g); f.uFog.value.set(.0, .055, .085); f.uR1C.value.multiplyScalar(.25); f.uK1C.value.multiplyScalar(.35); f.uOp.value = .28 * sg(e, .7, 1);
        cam.position.set(mix(5.6, 4.6, e), mix(2.5, 2.1, e), z + (por ? 13 : mix(10.5, 7.4, sm(e)))); look.set(por ? -1.2 : -.9, mix(3.3, 2.9, e), z - 4); roll = mix(-.07, .05, e); fov = mix(50, 44, e); o.ana = .7; o.fl = .5 * exp(-v * 11); o.bl = .04 + .12 * exp(-v * 6); M.pu.uSp.value = 14; shk = max(shk, .12 + e * e * .5);
      } else if (t < C3) { // 撞破浪牆，咬住，慢動作
        const v0 = t - C2, v = v0 < BITE ? v0 : BITE + (v0 - BITE) * .30, hit = v0 - BITE, eat = hit >= 0, ry = -.06, rz = mix(.44, .20, sg(v, 0, .8)), kk = v < BITE ? 1 - pow(1 - v / BITE, 1.7) : 1, g = max(0, v - BITE); oc.wave(true); W.uWa.value = 1; W.uWz.value = 3.4 + v * .8; W.uChop.value = .6; W.uGo.value.y += k.dt * (eat ? 4 : 13);
        q.set(cos(ry) * cos(rz), sin(rz), -sin(ry) * cos(rz)); w1.set(2.3, 3.7, 1.5); const mo = 3.6; R0.position.copy(w1).addScaledVector(q, -mo - 6.4 * (1 - kk) + g * 7); R0.position.y += .35 - g * g * 9; R0.rotation.set(0, ry, rz - g * .75); f.uSw.value = -v * 13; f.uAm.value = 1.15; f.uBd.value = mix(.02, -.06, sg(v, .2, .8)); f.uOp.value = eat ? .98 * (1 - sg(hit, 0, .085)) + .06 * exp(-hit * 6) : mix(.4, .98, sg(v0, 0, .25));
        if (!eat) { p.set(2.3, mix(2.3, 3.7, sg(v0, 0, BITE)), mix(.2, 1.5, v0 / BITE)); M.main.set(p, c2.set(.05, .35, .9).normalize(), .46, hc, 1.2, 12, T * 9); } else p.copy(R0.position).addScaledVector(q, 3.4);
        const boom = eat ? exp(-hit * 4.5) : 0, leak = eat ? .3 + .7 * exp(-hit * 1.8) : 1; if (eat) hc = COL[5]; light(p, eat ? 1.2 * leak + 6 * boom : 3, eat ? 1.0 * leak + 3.5 * boom : 1.8); f.uGut.value = eat ? 2.2 * leak : 0; W.uHit.value.set(-3.0, 3.0, .4 + v, min(1, v0 * 7) * (1 + v * .7)); W.uBp.value.set(-2.5, 3.0, .3); W.uBd.value.copy(q).setY(q.y + .25); oc.burst(v * 1.25);
        const e = v0 / (C3 - C2); cam.position.set(por ? 12 : mix(9.6, 8.4, out(e)), mix(1.5, 2.3, e), por ? 13 : mix(9.6, 7.9, out(e))); look.set(mix(-.6, .5, sg(v0, 0, .5)), mix(3.0, 3.35, sg(v0, 0, .5)), por ? .8 : .5); roll = mix(-.12, .05, e); fov = 43 - 6 * boom; shk = max(shk, v0 < .3 ? .7 : 0); o.god = .15 + boom * .5; o.ana = .5 + boom * 1.8; o.bs = .35 + .2 * boom; o.ab = .003 + .025 * boom; o.bl = v0 < .16 ? .16 : .35 * exp(-max(hit, 0) * 9) * (eat ? 1 : 0); o.fl = eat ? .55 * exp(-hit * 26) : .35 * exp(-v0 * 18); o.fc = eat ? pale(c2, COL[5], .6) : c2.set(.85, .97, 1); if (eat) { o.shR = hit * 1.8; o.shA = boom * 1.6; }
      } else { // 轉頭衝向鏡頭，喉嚨裡還亮著金光
        const v = cl((t - C3) / (C4 - C3)), z = pow(v, 1.35); oc.wave(true); W.uWa.value = 1; W.uWz.value = -4.5; W.uChop.value = .5; W.uGo.value.x -= k.dt * 14; cam.position.set(14, 2.3, 1); look.set(4, 2.3 + .25 * (1 - v), mix(-.2, .8, v)); roll = mix(.2, -.05, v); fov = mix(40, 60, z); R0.position.set(mix(-3.6, 10.9, z), mix(.7, 2.55, z), mix(-1.6, 1, z)); R0.rotation.set(0, (1 - z) * -.28, mix(.16, .02, z)); f.uSw.value = -t * 14; f.uAm.value = 1.5; f.uOp.value = mix(.2, 1.08, sg(v, .1, .7)); f.uGut.value = .9; f.uBlk.value = sg(v, .9, 1);
        p.copy(R0.position); p.x += 2.6; hc = COL[5]; light(p, 2.2, 1.2); U.uL.value.set(-20, 5, -8); f.uK1.value.set(.8, .55, .25).normalize(); f.uK1C.value.set(1, 1.15, 1.35); W.uFin.value.set(R0.position.x + 3, 0, R0.position.z, 1.3); W.uBp.value.set(R0.position.x + 1.6, .1, R0.position.z); W.uBd.value.set(-.35, 1, .05); oc.burst(.16 + .30 * v); W.uAmt.value = .5; o.ana = .5; o.bs = .35; o.bl = .02 + .08 * z; o.ab = .004 + .02 * z; o.fl = max(sg(v, .88, .99), .6 * exp(-(t - C3) * 14)); o.fc = v > .5 ? c2.set(.002, .006, .016) : c2.set(1, .95, .85); shk = max(shk, z * .6);
      }
      vis(); shoot(2);
    };
    return {
      load: () => { }, warm: () => { if (!need(k.stage())) return; const q0 = cq; swap(); try { reset([{ s: 5 }, { s: 4 }]); k.dt = 0; for (const [a, f] of [[.9, tube], [T2 + .8, night], [T3 + .5, shower], [TF + .3, fall]]) { t = a; hide(); f(); } } catch (e) { bad = true; console.warn('3D 流星不能用', e); } end(true); cq = q0; slow = 0; },
      start: b => { reset(b); swap(); },
      // 鯊魚追流星：先 hunt 再每格 chase，回傳 true 就是演完了
      hunt: () => { fishUp(); swap(); hc = COL[fake && one ? see : 5]; t = 0; shk = 0; done = {}; U.uOff.value.set(rnd(0, 400), 0, rnd(0, 400)); },
      chase: dt => {
        t += dt; T += dt; k.dt = dt; pace(dt); shk = max(0, shk - dt * 3.6); hide(); cue('sea', 0, () => { A.play('wind', .8, .7); A.play('dive', .5, .6); }); for (const [i, x] of [.12, .5, .82, 1.06, 1.24].entries()) cue('b' + i, x, () => A.play('boom', .45 + i * .07, .55 + i * .03)); cue('tube', C1, () => { A.play('wind', 1, .55); A.play('dive', .8, .5); }); for (const [i, x] of [.35, .75, 1.08, 1.34].entries()) cue('h' + i, C1 + x, () => A.play('boom', .5 + i * .1, .5)); cue('up', C2 - .75, () => A.play('riser', .8, 1.4)); cue('jump', C2, () => { A.play('boom', 1, .7); A.play('whoosh', 1, .5); A.play('dive', 1, .7); shk = 1.8; }); cue('bite', C2 + BITE, () => { A.play('dunk', 1, .7); A.play('board', 1, .8); A.play('gold', .8, .9); shk = 2.4; }); cue('turn', C3, () => { A.play('whoosh', 1, .45); A.play('riser', .8, 1.6); }); cue('gulp', C4 - .08, () => A.play('boom', 1, .5));
        chase(); return t >= C4;
      },
      draw: dt => {
        t += dt; T += dt; k.dt = dt; pace(dt); shk = max(0, shk - dt * 3.6); hide(); cue('hum', 0, () => A.play('wind', .6)); cue('glint', .24, () => A.play('perfect', .28, .75)); cue('net', .98, () => { A.play('swish', 1, .75); A.play('boom', .35, 1.6); shk = .5; }); cue('dive', T1 - .5, () => A.play('dive', .9, 1.1)); cue('pass', T1, () => { A.play('boom', .5, 1.4); shk = 1.2; });
        stages.forEach((s, i) => cue('c' + i, s.at, () => { A.play(s.s === 5 ? 'gold' : s.s === 4 ? 'vio' : 'perfect', s.s === 5 ? 1 : .75, s.s === 3 ? .7 : 1); A.play('boom', .35 + .22 * i, 1.5 - i * .22); if (s.s === 5) A.play('jam', .6); shk = .5 + i * .45; })); if (stages.length > 1) cue('rise', TC - .1, () => A.play('riser', .5)); cue('bang', T3 - .1, () => { A.play('boom', see === 5 ? 1 : .75, 1); A.play('whoosh', .8, .7); shk = 1.5; });
        if (!one) rain.forEach((m, i) => { if (m.top) return; cue('w' + i, T3 + m.T * .45, () => A.play('whoosh', .2, rnd(.8, 1.3))); cue('h' + i, T3 + m.T, () => { A.play('land', .5, m.s === 4 ? .7 : 1); A.play(m.s >= 4 && see >= 4 ? 'vio' : 'tick', m.s >= 4 && see >= 4 ? .4 : .5, pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][m.n % 10] / 12) * (m.s >= 4 ? .75 : .5)); shk = max(shk, m.s >= 4 ? .45 : .2); }); });
        if (!jaw) cue('last', TF, () => A.play('dive', 1, .8)); if (fake && !jaw) { const x = TF + FD * .74; cue('crack', x, () => { A.play('board', .8, 1.7); A.play('riser', .9, .9); }); cue('crack2', x + .32, () => A.play('board', .9, 2)); cue('crack3', x + .58, () => A.play('board', 1, 2.3)); cue('gold', x + HOLD, () => { A.play('gold', 1); A.play('boom', 1, .95); A.play('jam', .9); shk = 2.2; }); } cue('hit', END - .13, () => A.play('boom', .9, .8));
        if (jaw && t >= T3) return true; if (t < T1) tube(); else if (t < T3) night(); else if (t < TF) shower(); else fall(); return t >= END;
      }
    };
    function reset(b) {
      t = 0; shk = 0; done = {}; B = b; one = b.length === 1; jaw = one && b[0].c && b[0].c.id === 'draco'; top = max(...b.map(x => x.s)); fake = top === 5 && Math.random() < .4; see = fake ? one ? 3 + (Math.random() < .5) : 4 : top; /* 四成的五星先裝成藍色或紫色。只是演出，不影響抽到什麼 */
      TC = T2 + .82; stages = []; for (let s = 3; s <= see; s++) stages.push({ s, at: TC + (s - 3) * STEP }); T3 = stages[stages.length - 1].at + .92; FD = one ? 1.15 : 1.25; let n = 0; const L = b.map(x => x.s), ti = L.indexOf(top), X = [-7, 6, -13, 1.5, 12, -4, 9, -10, 3.5], Z = [-9, -14, -20, -24, -17, -31, -30, -36, -12];
      const sx = st.W0 < st.H0 ? .42 : 1; rain = L.map((s, i) => { if (i === ti) return { s, top: 1 }; const a = { s, n, x: X[n % 9] * sx + rnd(-.8, .8), z: Z[n % 9] + rnd(-1.5, 1.5), x0: X[n % 9] * .12 * sx, y0: 9 + rnd(-.8, .8), arc: rnd(3, 6.5), T: .72 + n * .125 + rnd(-.02, .02), r: rnd(.85, 1.15) }; n++; return a; }); TF = one ? T3 : T3 + 2.15; END = TF + (fake ? FD * .74 + HOLD + (FD * .245 - HOLD * .06) / .55 : FD * .985); U.uOff.value.set(rnd(0, 400), 0, rnd(0, 400)); T = rnd(0, 40);
    }
  };

  // ---------- 角色背後的雲海：剪影和三星四星的登場 ----------
  let bs = 3, bt = 0, bp = 0; const base = V3();
  const back = s => { if (!need(st)) return false; swap(); bs = s; bt = 0; bp = 0; shk = 0; base.set(rnd(0, 400), 0, rnd(0, 400)); U.uOff.value.copy(base); return true; };
  const pulse = () => { bp = 1; };
  const backDraw = dt => {
    bt += dt; T += dt; pace(dt); bp = max(0, bp - dt * 1.7); hide(); const c = COL[bs], e = out(bt / .5), b = bp * bp, por = st.W0 < st.H0; U.uOff.value.set(base.x + bt * .7, 0, base.z - bt * 1.6); cam.position.set(sin(bt * .4) * .3, 4.4, 11); look.set(0, por ? 5.2 : 5.5, -8); roll = sin(bt * .5) * .012; fov = 46 - 3 * out(bt / 3) + b * 4; mood(c, .95); U.uGap.value = 1.6; U.uLift.value = 1.4; U.uL.value.set(0, 5.5, -9); U.uLC.value.copy(c).multiplyScalar((13 + 3 * sin(bt * 2.4)) * e + b * 46);
    const g = M.main; g.show(false); g.un.uK.value.copy(c); g.un.uD.value.set(0, -1, 0); g.un.uH0.value.set(0, 3, -3); M.sprU.uA.value = .9; M.gemU.uA.value = .9; M.pu.uSp.value = 9; const f = M.all[0]; f.glow.visible = true; f.un.uK.value.copy(c); f.gu.uH0.value.set(0, 5.5, -9); f.gu.uSz.value = 19 * e + b * 12; f.gu.uA.value = 1.7 * e + b * 1.6; o.god = 1.3 * e + b * 2; o.ana = .5 + b * 3; o.bs = .5 + b * .4; o.ab = .003 + b * .02; if (bt > .02 && b > 0) { o.shR = (1 - bp) * 1.5; o.shA = b; } vis(); shoot(0);
  };
  // 離開抽卡頁：把顯示卡上的東西還回去。JS 這邊的模型留著，下次進來會自己再傳一次
  const free = () => { if (!ready || keep) return; G.Film.drop(S, [M.sea, M.tube, M.out]); G.Film.drop(S2); crt.dispose(); };
  return { need, can, Show, end, back, backDraw, pulse, on: () => !!keep, post: s => need(s) ? M.out : null, free };
})();
