'use strict';
// ABSOLUTE ZERO：寒冰籃球的參數、球體材質、程式畫的霜花。只有畫面，不碰比賽判定、命中率和存檔
// 球本體是另外一顆網格蓋在原本的球上，其他球皮的材質完全沒動；沒人拿寒冰球時整個不畫
{
  const C = c => G.lin(c), V3 = THREE.Vector3, { sin, cos } = Math;
  // ---------- 所有美術參數集中在這裡（開發用的 FROST VFX LAB 直接改這個物件） ----------
  const P = G.FROST = {
    col: { abyss: '#020912', deep: '#061827', core: '#092b43', sea: '#08263c', glacier: '#196180', cyan: '#57c5e6', pale: '#a4e9ff', frost: '#e8faff' },
    ball: { ior: 1.31, frost: 1, crack: 1, inner: 1, bubble: 1, spec: 1, env: 1, seam: 1 },
    // 每種事件的強度：粒子數、碎冰大小、霧、拖尾、材質亮度、霜的範圍、消散時間都看它
    lv: { idle: .08, hold: .12, dribble: .18, fast: .25, cross: .36, pass: .3, shot: .45, perfect: .68, graze: .24, rim: .56, board: .48, swish: .65, pswish: .82, dunk: .78, skill: .9, ult: 1 },
    trail: { len: .42, max: 3.4, spine: .036, silk: .12, wake: .2, k: 1 }, mist: { k: 1, sink: .55, drag: 2.2, curl: 1.5 }, shard: { k: 1, g: 9.2, size: 1.45 }, dust: { k: 1 }, decal: { k: 1, size: 1 }, warp: 1,
    on: { ball: 1, mist: 1, shard: 1, dust: 1, trail: 1, decal: 1, rim: 1, net: 1, warp: 1 }, tier: '', // tier 空的＝自動
    // 各級上限。先少遠處的冰塵、小碎冰、霧，最後才動球本身
    q: { ULTRA: { lod: 3, mist: 96, shard: 96, needle: 32, dust: 260, seg: 48, silk: 3, warp: 1, decal: 6, k: 1 }, HIGH: { lod: 3, mist: 72, shard: 76, needle: 26, dust: 180, seg: 36, silk: 3, warp: 1, decal: 6, k: .8 }, MEDIUM: { lod: 2, mist: 38, shard: 44, needle: 16, dust: 100, seg: 26, silk: 2, warp: 0, decal: 4, k: .55 }, LOW: { lod: 1, gain: 1.3, mist: 12, shard: 16, needle: 6, dust: 44, seg: 18, silk: 1, warp: 0, decal: 3, k: .32 } }
  };

  const N3 = G.FROSTN = `vec3 iH(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float iN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(iH(i).x,iH(i+vec3(1,0,0)).x,f.x),mix(iH(i+vec3(0,1,0)).x,iH(i+vec3(1,1,0)).x,f.x),f.y),mix(mix(iH(i+vec3(0,0,1)).x,iH(i+vec3(1,0,1)).x,f.x),mix(iH(i+vec3(0,1,1)).x,iH(i+vec3(1,1,1)).x,f.x),f.y),f.z);}
`;
  // 球場的光：主燈、補光、太陽、天空和地面的顏色，每次換球場跟著變。冰只反射和透這些光，自己不發光
  const L = G.FROSTL = { uKd: { value: new V3(0, 1, 0) }, uKc: { value: new V3(1, 1, 1) }, uFd: { value: new V3(0, 0, 1) }, uFc: { value: new V3(.5, .5, .5) }, uSd: { value: new V3(1, 0, 0) }, uSc: { value: new V3(1, 1, 1) }, uSky: { value: new V3(.3, .4, .6) }, uHor: { value: new V3(.5, .5, .5) }, uGnd: { value: new V3(.1, .1, .2) } };
  const t3 = new V3(), put = (u, c, k) => u.value.set(c.r * k, c.g * k, c.b * k);
  G.frostLight = st => { L.uKd.value.copy(st.key.position).sub(t3.copy(st.key.target.position)).normalize(); L.uFd.value.copy(st.fill.position).normalize(); L.uSd.value.copy(st.sunL.position).normalize(); put(L.uKc, st.key.color, st.key.intensity); put(L.uFc, st.fill.color, st.fill.intensity); put(L.uSc, st.sunL.color, st.sunL.intensity); const T = G.TH; if (T && T.sky) { put(L.uSky, C(T.sky[1]), 1); put(L.uHor, C(T.sky[2]), .9); put(L.uGnd, C(T.hemi[1]), .55); } };
  const ENV = G.FROSTENV = `uniform vec3 uKd,uKc,uFd,uFc,uSd,uSc,uSky,uHor,uGnd;
vec3 iEnv(vec3 d,float r){vec3 c=mix(uGnd,uHor,smoothstep(-.3-r*.4,.06+r*.4,d.y));c=mix(c,uSky,smoothstep(.02,.62,d.y));float w=mix(260.,9.,r);
float row=smoothstep(.9,.98,cos(d.x*9.+1.))*smoothstep(.09,.0,abs(d.y-.52-d.x*.06))*(1.-r);/* 球場高處那一排探照燈的倒影 */
return c+uKc*(pow(max(dot(d,uKd),0.),w)*(1.-r*.8)*5.+row*1.6)+uFc*pow(max(dot(d,uFd),0.),w*.35)*1.6*(1.-r*.7)+uSc*pow(max(dot(d,uSd),0.),w*.5)*2.2*(1.-r*.75);}
`;

  // ---------- 球 ----------
  // 五道冰川斷層：穿過整顆球的平面。露在表面的那條線就是主裂紋，往裡看得到同一片斷面，所以裂紋有真的深度
  const PL = [[.62, .55, .56, .22], [-.71, .32, .63, .12], [.18, -.86, .47, .31], [.83, -.21, -.52, -.16], [-.36, .74, -.57, .4]].map(([x, y, z, d]) => { const l = Math.hypot(x, y, z); return `vec4(${[x / l, y / l, z / l, d].map(v => v.toFixed(4)).join()})`; });
  const VS = `varying vec3 vL,vO,vW;varying vec3 vA,vB,vC;void main(){mat3 m=mat3(modelMatrix);float s=dot(m[0],m[0]);vL=position/${G.K.BR.toFixed(3)};vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec3 cam=-(viewMatrix[3].xyz*mat3(viewMatrix));vO=(cam-modelMatrix[3].xyz)*m/s/${G.K.BR.toFixed(3)};float q=1./sqrt(s);vA=m[0]*q;vB=m[1]*q;vC=m[2]*q;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const FS = `varying vec3 vL,vO,vW;varying vec3 vA,vB,vC;uniform float uGa,uF,uT,uLod,uCg,uUn,uEn,uFr,uCr,uIn,uBu,uSp,uEv,uSe,uIor;uniform vec3 uG,uAb,uDe,uCo,uSea,uGl,uCy,uPa,uWh;uniform vec4 uH0,uH1,uH2;uniform vec3 uHe;
${N3}${ENV}
float iL(vec3 p){vec3 i=floor(p),f=fract(p);return mix(mix(mix(iH(i).x,iH(i+vec3(1,0,0)).x,f.x),mix(iH(i+vec3(0,1,0)).x,iH(i+vec3(1,1,0)).x,f.x),f.y),mix(mix(iH(i+vec3(0,0,1)).x,iH(i+vec3(1,0,1)).x,f.x),mix(iH(i+vec3(0,1,1)).x,iH(i+vec3(1,1,1)).x,f.x),f.y),f.z);}
float seam(vec3 q){return min(min(abs(q.x),abs(q.y)),abs(abs(q.z)-.62-q.y*q.y*.22+q.x*q.x*.1));}
vec3 T(float t){return exp(-t*vec3(2.35,.86,.46));}
float wave(vec3 l,vec4 h,float e){if(e<.003)return 0.;float a=acos(clamp(dot(l,h.xyz),-1.,1.)),f=(a-h.w*7.5)/.42;return e*(exp(-f*f)*exp(-h.w*3.2)*1.3+exp(-a*2.6)*exp(-h.w*11.)*1.2);}
/* 一道斷層：表面的裂紋(x)、離裂紋多遠(y)、往裡看到的斷面(z)、斷面深度(w) */
vec4 sheet(vec4 pl,float k,vec3 l,vec3 r,float ch,vec3 e){float w=(iL(l*2.3+k*7.3)-.5)*.42+(iL(l*7.+k*3.1)-.5)*.13;if(uLod>1.)w+=(iL(l*24.+k)-.5)*.035;
float d=abs(dot(l,pl.xyz)-pl.w+w),m=smoothstep(.40,.60,iN(l*1.55+k*3.7+2.)),wd=(.002+.016*pow(iN(l*4.+k*5.),2.))*m;float c=m*smoothstep(wd+.006,wd*.2,d);
float dn=dot(r,pl.xyz),t=(pl.w-dot(l,pl.xyz)-w*.6)/(abs(dn)<.05?.05*sign(dn+1e-4):dn),a=0.;if(t>.015&&t<ch){vec3 q=l+r*t;float n=iL(q*3.6+k*9.)*.64+iL(q*vec3(9.,13.,8.)+k)*.36;a=(smoothstep(.47,.53,n)*.45+smoothstep(.56,.80,n)*.9)*(.16+.84*pow(abs(dn),1.4));a+=smoothstep(.02,.0,abs(n-.50))*.22;}
return vec4(c,d+(1.-m)*.35,a,t);}
float bub(vec3 l,vec3 r,float R,float n,float k){float b=dot(l,r),c=1.-R*R,D=b*b-c;if(D<0.)return 0.;vec3 q=(l+r*(-b-sqrt(D)))*n+k,i=floor(q),h=iH(i);if(h.x<.70)return 0.;vec3 o=fract(q)-.5-(h.yzx-.5)*.5;float d=length(o)/(.07+.20*fract(h.x*17.));return smoothstep(1.,.8,d)*(.3+.7*smoothstep(.45,.95,d))+smoothstep(.35,.0,length(o-vec3(.03,.06,.03))/.1)*.5;}
void main(){vec3 l=normalize(vL),e=normalize(vO-l);mat3 M=mat3(vA,vB,vC);vec3 mW=M*l;float dist=length(vO)*.12,far=smoothstep(3.,11.,dist),near=smoothstep(2.6,.7,dist);
/* 結冰從手掌那側爬過來 */float ok=1.,edge=0.;if(uF<1.){float n=iN(l*3.2+1.)*.5+iN(l*9.)*.32+iN(l*26.)*.18,bd=dot(l,uG)+(n-.5)*1.15,th=mix(1.7,-1.7,uF);if(bd<th)discard;edge=exp(-(bd-th)*9.);}
float sd=seam(l),sw=mix(.034,.052,far),val=smoothstep(sw+.012,sw-.012,sd),lip=smoothstep(sw+.045,sw+.01,sd)*(1.-val);
/* 法線：天然冰的大切面、球縫的斜坡、霜的細粒 */
vec3 g1=vec3(iL(l*2.9),iL(l*2.9+7.),iL(l*2.9+13.))-.5,n=l+g1*.46;if(uLod>0.)n+=(vec3(iN(l*8.),iN(l*8.+5.),iN(l*8.+11.))-.5)*.16;
float sn=smoothstep(.20,.03,sd),f0=iN(l*3.1+4.)*.20+iL(l*8.5+1.)*.30+iL(l*21.)*.28+(uLod>0.?iL(l*47.)*.18:.09)+sn*.075,fr=smoothstep(.53-.09*uCg,.72-.07*uCg,f0+lip*.13+mW.y*.05+edge*.4)*uFr;fr*=1.-val*.8;
float fz=0.;if(uLod>1.){vec3 q=l*64.;vec3 g3=vec3(iL(q),iL(q+7.),iL(q+15.))-.5;n+=g3*(.05+.55*fr)*near;float a=iL(l*vec3(46.,19.,27.)+iN(l*7.)*3.),b2=iL(l*vec3(21.,52.,33.)+iN(l*6.+4.)*3.);fz=max(smoothstep(.09,.0,abs(a-.5)),smoothstep(.09,.0,abs(b2-.5)));}n=normalize(n);
vec3 r=refract(-e,normalize(mix(l,n,.45)),1./uIor);float ch=max(-2.*dot(l,r),.02),cl=-dot(l,r);vec3 cp=l+r*cl;float b=length(cp),ne=max(dot(n,e),0.);vec3 nW=normalize(M*n),eW=M*e;
/* 斷層與裂紋 */
vec4 s0=sheet(${PL[0]},0.,l,r,ch,e),s1=sheet(${PL[1]},1.,l,r,ch,e),s2=sheet(${PL[2]},2.,l,r,ch,e),s3=vec4(0.,1.,0.,0.),s4=s3;if(uLod>0.){s3=sheet(${PL[3]},3.,l,r,ch,e);}if(uLod>1.){s4=sheet(${PL[4]},4.,l,r,ch,e);}
float cid=0.,mc=s0.x;if(s1.x>mc){mc=s1.x;cid=1.;}if(s2.x>mc){mc=s2.x;cid=2.;}if(s3.x>mc){mc=s3.x;cid=3.;}if(s4.x>mc){mc=s4.x;cid=4.;}float nd=min(min(min(s0.y,s1.y),min(s2.y,s3.y)),s4.y);
float sc=0.,mi=0.;if(uLod>0.){float v=iL(l*5.6+iN(l*3.)*1.6);sc=smoothstep(.016,.0,abs(v-.5))*smoothstep(.34,.02,nd)*smoothstep(.35,.6,iN(l*4.+9.));}
if(uLod>1.){float v=iL(l*17.+iN(l*9.)*1.5);mi=smoothstep(.030,.0,abs(v-.5))*smoothstep(.45,.7,iN(l*6.+3.))*near;}
/* 光：上面亮、背光深，冰厚的地方更深更藍 */
float kl=max(dot(nW,uKd),0.),up=nW.y*.5+.5;vec3 amb=mix(uGnd,uSky,up)*.55+uHor*.25,li=amb+uKc*(.12+.5*kl)+uFc*(.10+.35*max(dot(nW,uFd),0.))+uSc*(.05+.28*max(dot(nW,uSd),0.));float lum=dot(li,vec3(.3,.55,.15));vec3 lw=mix(li,vec3(lum),.55);
vec3 back=iEnv(M*r,.35);float tn=clamp(1.-(ch-1.22)/.74,0.,1.),thin=.12+1.05*tn*tn;vec3 deep=mix(uGl,uSea,smoothstep(.35,1.35,ch+(f0-.5)*.7));deep=mix(deep,uAb+uDe*.6,smoothstep(.72,.10,b)*(.62+.3*g1.x));
vec3 col=deep*lw*1.25+mix(uCy,uPa,thin)*back*thin*.80+T(ch)*back*.24+uGl*lw*.30*smoothstep(.2,.95,b);
/* 內部：斷面反光、深處的氣泡、緩慢流動的能量 */
float en=uEn+uCg*.8,pu=.5+.5*sin(uT*1.25);vec3 inn=vec3(0.);
#define SH(s,p) inn+=T(s.w*.75)*s.z*mix(uCy,uPa,.4+.4*s.z)*(.30+.55*pow(abs(dot(reflect(-e,p.xyz),l)),3.));
SH(s0,${PL[0]})SH(s1,${PL[1]})SH(s2,${PL[2]})SH(s3,${PL[3]})SH(s4,${PL[4]})
if(uLod>2.){float a=dot(r,${PL[0]}.xyz)*3.+dot(e,l)*2.;inn*=1.+.16*cos(6.283*(a+vec3(0.,.33,.67)));}
if(uLod>0.)inn+=(bub(l,r,.90,7.,3.)*T(.12)+bub(l,r,.74,5.5,9.)*T(.4)*.8+(uLod>1.?bub(l,r,.55,6.5,17.)*.6:0.)*T(.7))*uPa*uBu*(.35+.65*near)*.55;
col+=inn*lw*uIn*(1.-far*.35);float mk=iN(l*1.9+r*ch*.5*2.+9.)*.6+iL(cp*5.+3.)*.4;col=mix(col,mix(uGl*1.6,uPa,.45)*lw*.85,smoothstep(.46,.74,mk)*.42*(1.-.4*smoothstep(.6,.1,b)));
float fil=smoothstep(.10,.0,abs(iN(cp*(4.6+uCg*3.)+vec3(0.,uT*.12,0.))-.5));col+=uCy*fil*pow(max(1.-b*(1.05+uCg*.7),0.),1.6)*(.10+.16*pu+en*1.5);col+=uPa*pow(max(1.-b*(1.5+uCg),0.),3.)*en*1.1;
/* 裂紋：冰裡的白色斷口，受力時才亮 */
float wv=wave(l,uH0,uHe.x)+wave(l,uH1,uHe.y)+wave(l,uH2,uHe.z),seq=smoothstep(cid*.15+.12,cid*.15+.34,uCg),fl=uUn>0.?1.-uUn*.75*step(.45,iN(vec3(uT*19.,cid*3.,1.))):1.;
float cr=clamp(mc+sc*.55,0.,1.)*uCr;col=mix(col,uDe*lw*.7,smoothstep(.055,.0,nd)*.42*(1.-cr));col=mix(col,(uPa*.55+uWh*.35)*lw*1.15,cr*(.60+.2*thin));col+=mi*uPa*lw*.16;
float gl=(cr+mi*.35+.05)*(wv*2.2+seq*.95*fl+uEn*.9);col+=mix(uCy,uWh,clamp(wv+uEn*.6,0.,.8))*gl*1.15;col+=uCy*wv*.22;
/* 球縫：深色冰谷，只有幾段透一點光 */
vec3 vc=uAb*1.3+uDe*lw*.55+uGl*lw*.10*smoothstep(sw*.4,sw,sd);float leak=smoothstep(.55,.78,iN(l*2.2+21.))*smoothstep(sw,.0,sd);vc+=uCy*leak*(.10+.08*pu+en*.7+wv*.8);col=mix(col,vc,val*uSe*.94);
/* 霜：漫反射的白，厚薄不均 */
float gr=uLod>0.?.62+.40*iL(l*52.):.86;vec3 fc=mix(uPa,uWh,.35)*lw*(gr*.60+fz*.42);col=mix(col,fc,clamp(fr*(.34+.26*iN(l*11.+2.)+fz*.32),0.,.74));float lipn=lip*smoothstep(.3,.75,iL(l*15.+3.));col=mix(col,uPa*lw*.95,lipn*.42);
if(uLod>1.){float sk=smoothstep(.80,.86,iN(l*vec3(70.,7.,11.)+iN(l*4.)*3.))*near;col+=sk*uPa*lw*.12;}
/* 表面反光 */
float ro=mix(.06,.62,clamp(fr*.95+val*.5,0.,1.)),F=.035+.965*pow(1.-ne,5.);vec3 R=reflect(-eW,nW);col+=iEnv(R,ro)*F*uEv*(1.-fr*.55)*(1.-val*.75)*1.15;
vec3 hK=normalize(uKd+eW),hF=normalize(uFd+eW),hS=normalize(uSd+eW);float pw=2./(ro*ro*ro*ro*30.+.0035);float sp=mix(1.,.05,smoothstep(.08,.5,ro))*(1.-val*.92);
col+=(uKc*pow(max(dot(nW,hK),0.),pw)*2.6+uFc*pow(max(dot(nW,hF),0.),pw*.6)*1.5+uSc*pow(max(dot(nW,hS),0.),pw*.7)*1.6)*sp*uSp;
if(uLod>1.){vec3 q=l*82.,h=iH(floor(q));float dq=length(fract(q)-.5-(h-.5)*.4),s=smoothstep(.34,.05,dq)*pow(max(dot(normalize(M*normalize(h-.5+l*.6)),hK),0.),220.)+0.;col+=uWh*s*step(.72,h.y)*(.25+fr)*(1.-val)*near*3.*uSp;}
/* 遠看：收掉細紋，邊緣一圈冷光讓輪廓清楚 */
float rim=pow(1.-max(dot(l,e),0.),2.6);col+=mix(uCy,uPa,.5)*rim*(.14+.55*far)*(.45+lum*.5);col=mix(col,col*1.55+mix(uCy,uPa,.35)*lw*.34*smoothstep(.2,.9,dot(l,e)),far*(1.-val));col=mix(col,uAb+col*.35,far*smoothstep(.55,.86,1.-max(dot(l,e),0.))*(1.-smoothstep(.86,1.,1.-max(dot(l,e),0.)))*.4);
col+=mix(uCy,uWh,.6)*edge*.9;gl_FragColor=vec4(max(col*uGa,0.),1.);${G.TAIL}}`;
  G.frostMat = () => { const c = P.col, U = Object.assign({ uGa: { value: 1 }, uF: { value: 1 }, uT: { value: 0 }, uLod: { value: 3 }, uCg: { value: 0 }, uUn: { value: 0 }, uEn: { value: 0 }, uG: { value: new V3(.7, -.5, .5).normalize() }, uH0: { value: new THREE.Vector4(0, 1, 0, 9) }, uH1: { value: new THREE.Vector4(0, 1, 0, 9) }, uH2: { value: new THREE.Vector4(0, 1, 0, 9) }, uHe: { value: new V3() }, uFr: { value: 1 }, uCr: { value: 1 }, uIn: { value: 1 }, uBu: { value: 1 }, uSp: { value: 1 }, uEv: { value: 1 }, uSe: { value: 1 }, uIor: { value: 1.31 } }, L); for (const [u, k] of [['uAb', 'abyss'], ['uDe', 'deep'], ['uCo', 'core'], ['uSea', 'sea'], ['uGl', 'glacier'], ['uCy', 'cyan'], ['uPa', 'pale'], ['uWh', 'frost']]) U[u] = { value: C(c[k]) }; return new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS }); };
  // 不在球場上的時候（登場動畫、彈窗小圖）用固定的冷光，不吃球場的夕陽
  G.frostCool = m => { const u = m.uniforms, v = (k, c, n) => { const q = C(c); u[k] = { value: new V3(q.r * n, q.g * n, q.b * n) }; }, d = (k, x, y, z) => { u[k] = { value: new V3(x, y, z).normalize() }; }; d('uKd', -1.5, 2.6, 4); v('uKc', '#eaf6ff', 1.5); d('uFd', 3, 2, -3); v('uFc', '#6ac8ff', 1.6); d('uSd', 0, 1, .3); v('uSc', '#cfe6ff', .7); v('uSky', '#7fb4e6', .8); v('uHor', '#9ccbee', .8); v('uGnd', '#284a90', .5); return m; };
  G.frostKnobs = m => { const b = P.ball, u = m.uniforms; u.uFr.value = b.frost; u.uCr.value = b.crack; u.uIn.value = b.inner; u.uBu.value = b.bubble; u.uSp.value = b.spec; u.uEv.value = b.env; u.uSe.value = b.seam; u.uIor.value = b.ior; };

  // ---------- 霜花：一枝一枝長出來的蕨葉狀冰晶。紅＝多早長到（越大越早）、綠＝冰的濃淡 ----------
  let fern = null;
  G.frostTex = () => { if (fern) return fern; const S = 512, c = G.cv(S * 2, S), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S * 2, S); x.lineCap = 'round'; x.globalCompositeOperation = 'lighten';
    [11, 29].forEach((sd, v) => { const r = G.rng(sd), X = S * v + S / 2, Y = S / 2, R = S * .47; x.save(); x.beginPath(); x.rect(S * v, 0, S, S); x.clip();
      const seg = (a, b, c2, d, w, t, g) => { x.strokeStyle = `rgb(${255 * clamp(1 - t, 0, 1) | 0},${255 * g | 0},0)`; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); };
      const arm = (px, py, a, len, w, t, dep) => { const st = dep ? 5 : 8, n = Math.max(2, len / st | 0), bend = (r() - .5) * (dep ? .09 : .045); let side = r() < .5 ? 1 : -1; for (let i = 0; i < n; i++) { a += bend + (r() - .5) * .11; const q = px + cos(a) * st, z = py + sin(a) * st, u = i / n, T = Math.min(1, Math.hypot(q - X, z - Y) / R * .8 + t * .2); seg(px, py, q, z, w * (1 - u * .75), T, (dep ? .5 + .2 * (2 - dep) : .95) * (1 - u * .35)); px = q; py = z; if (dep < 2 && i > (dep ? 0 : 1) && r() < (dep ? .5 : .82)) { side = -side; const L2 = len * (dep ? .30 : .40) * (1 - u * .72) * (.45 + r() * .8); if (L2 > 6) arm(px, py, a + side * (.86 + (r() - .5) * .3), L2, w * .55, T, dep + 1); } } };
      const N = 8 + v; for (let i = 0; i < N; i++) { if (r() < .12) continue; arm(X, Y, (i + (r() - .5) * .75) / N * TAU, R * (.42 + r() * .56), 3.1, 0, 0); } for (let i = 0; i < 420; i++) { const a = r() * TAU, d = Math.pow(r(), .7) * R * .8, q = X + cos(a) * d, z = Y + sin(a) * d, b = r() * TAU, l = 1.5 + r() * 5; seg(q, z, q + cos(b) * l, z + sin(b) * l, .8, d / R, .22 + r() * .3); } x.restore(); });
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return fern = t; };
}
