'use strict';
// AURORA 極光籃球共用材質（three.js r128）。
// 皮革、溝槽、標誌開場先烘成兩張立方體貼圖：用球面方向取樣，沒有接縫，也沒有極點拉伸。
// 極光每張畫面在 shader 裡算，跟著球自己的座標走，所以轉動時會黏在球上。
self.AURORA = (() => {
  const NOISE = `
    float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
    vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}`;

  // ---------- 烘焙：六面各畫一次，之後不再重算 ----------
  const BAKE = `precision highp float;varying vec2 vUv;uniform int uF;uniform int uK;uniform vec3 uL,uT;${NOISE}
    vec3 dir(vec2 u){float s=u.x,t=u.y;return normalize(uF==0?vec3(1.,-t,-s):uF==1?vec3(-1.,-t,s):uF==2?vec3(s,1.,t):uF==3?vec3(s,-1.,-t):uF==4?vec3(s,-t,1.):vec3(-s,-t,-1.));}
    // 溝槽：兩個大圓加左右兩個橢圈，和真的八片籃球一樣。回傳到最近溝槽中線的距離（弧度）
    float seam(vec3 p){float d=min(abs(asin(p.x)),abs(asin(p.y)));float w=acos(clamp(abs(p.x),0.,1.)),q=dot(p.yz,p.yz)+1e-5;return min(d,abs(w-(1.27*p.z*p.z+.80*p.y*p.y)/q));}
    // 皮革顆粒：不規則小圓粒。x 是高度，y 是每一粒的亂數
    vec2 peb(vec3 p){p+=.022*vec3(sin(p.y*23.+p.z*9.),sin(p.z*21.+p.x*11.),sin(p.x*25.+p.y*8.));p*=70.;vec3 i=floor(p),f=p-i;float a=9.,b=9.,id=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(float(x),float(y),float(z)),r=h3(i+g+7.);float d=length(g+r-f);if(d<a){b=a;a=d;id=r.x;}else b=min(b,d);}return vec2(smoothstep(.02,.42,b-a)*(.82+.18*id),id);}
    // 球面剛好貼平格子的地方，顆粒會排成一圈一圈：那裡換成另一組轉過方向的格子
    vec2 pebble(vec3 p){vec3 a=abs(p);float w=smoothstep(.90,.95,max(a.x,max(a.y,a.z)));const mat3 M=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);return w<=0.?peb(p):w>=1.?peb(M*p):mix(peb(p),peb(M*p),w);}
    float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
    // 標誌：兩條斜線，正值在裡面
    float logo(vec3 p){vec3 b=cross(uL,uT);vec2 q=vec2(dot(p,uT),dot(p,b));if(dot(p,uL)<.5)return -1.;q.x-=q.y*.62;float d=-1.;for(int i=0;i<2;i++){vec2 e=abs(q-vec2(float(i)*.062-.031,0.))-vec2(.0165,.062);d=max(d,-max(e.x,e.y));}return d;}
    // 珍珠母貝：扭曲過的平滑流場，沒有硬邊，之後依視角把等高線變成一片片柔和的變彩
    float opal(vec3 p){vec3 q=p+.55*(vec3(vn(p*2.3),vn(p*2.3+9.),vn(p*2.3+17.))-.5);q+=.22*(vec3(vn(q*6.1+3.),vn(q*6.1+21.),vn(q*6.1+33.))-.5);return clamp(vn(q*3.1)*.62+vn(q*7.3+5.)*.28+vn(q*17.)*.10,0.,1.);}
    float H(vec3 p,out float sm,out vec2 pb,out float lg){float s=seam(p);sm=1.-smoothstep(.021,.029,s);pb=pebble(p);lg=smoothstep(-.001,.003,logo(p));float edge=smoothstep(.026,.06,s);float h=mix(.72,mix(.55,1.,pb.x),mix(.35,1.,edge));h=mix(h,-2.6+2.*smoothstep(.0,.03,s),sm);h-=.10*smoothstep(.62,.8,vn(p*9.))*vn(p*70.)*(1.-sm);return mix(h,1.35+.5*smoothstep(0.,.008,logo(p)),lg);}
    void main(){vec3 p=dir(vUv*2.-1.);float sm,lg;vec2 pb;float h=H(p,sm,pb,lg);
      if(uK==0){vec3 t=normalize(cross(abs(p.y)<.9?vec3(0,1,0):vec3(1,0,0),p)),b=cross(p,t);float a,c;vec2 e;const float E=.0016;float hx=H(normalize(p+t*E),a,e,c)-H(normalize(p-t*E),a,e,c),hy=H(normalize(p+b*E),a,e,c)-H(normalize(p-b*E),a,e,c);vec3 n=normalize(p-(t*hx+b*hy)*1.45);gl_FragColor=vec4(n*.5+.5,clamp(h*.5+.25,0.,1.));}
      else{float wear=vn(p*3.1)*.6+vn(p*8.)*.4;gl_FragColor=vec4(sm,clamp(.35+.4*pb.y+.35*(wear-.5),0.,1.),wear,opal(p));}}`;

  const LOGO = new THREE.Vector3(.80, .43, .42).normalize(), LT = new THREE.Vector3(.5, -.05, -1); LT.addScaledVector(LOGO, -LT.dot(LOGO)).normalize();
  const bake = (gl, size) => {
    const u = { uF: { value: 0 }, uK: { value: 0 }, uL: { value: LOGO }, uT: { value: LT } }, m = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: BAKE }), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cam = new THREE.Camera(); q.frustumCulled = false; sc.add(q);
    const old = gl.getRenderTarget(), out = [0, 1].map(k => { const rt = new THREE.WebGLCubeRenderTarget(k ? size / 2 : size, { format: THREE.RGBAFormat, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false }); u.uK.value = k; for (let f = 0; f < 6; f++) { u.uF.value = f; gl.setRenderTarget(rt, f); gl.render(sc, cam); } return rt; });
    gl.setRenderTarget(old); m.dispose(); q.geometry.dispose(); return out;
  };

  // ---------- 即時 ----------
  const lin = h => { const c = new THREE.Color(h); return c.convertSRGBToLinear(); };
  const FRAG = `
    precision highp float;varying vec3 vP;uniform samplerCube uN,uM;uniform vec3 uCam;uniform mat3 uInv,uA;uniform float uT,uOn,uGlow,uDim;
    uniform vec3 uC[7];uniform vec4 uL0,uL1,uL2;uniform vec3 uL,uTg;uniform vec4 uFil;uniform vec3 uBase;vec3 uLod;
    #ifdef GAME
    uniform vec3 uLd[3],uLc[3],uHs,uHg,uWh;uniform float uExp;uniform vec3 uHd,uVl;uniform vec2 uRp;uniform float uHk,uGa,uGr;uniform vec3 uGd; // uHd 接觸方向、uHk 接觸能量、uVl 拉伸、uRp 碰撞波紋、uGa 收束。全 0 就是平常的樣子
    // 球場的三盞燈、天光、閃白、曝光
    #endif
    #define TAU 6.2831853
    float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    // 橫向會繞一圈接回來的雜訊，x 是 0～1 的經度，P 是一圈幾格（整數）
    float pn(float x,float P,float y){x=fract(x)*P;float i=floor(x),f=x-i,j=floor(y),g=y-j;f=f*f*(3.-2.*f);g=g*g*(3.-2.*g);float k=i+1.>P-.5?0.:i+1.;i=i>P-.5?0.:i;return mix(mix(h2(vec2(i,j)),h2(vec2(k,j)),f),mix(h2(vec2(i,j+1.)),h2(vec2(k,j+1.)),f),g);}
    // 依位置取色：翡翠→冰川青→藍寶石→紫晶→香檳金。s 由流場決定，所以同一刻球上同時有好幾種顏色
    vec3 ramp(float s){s=clamp(s,0.,1.)*4.;vec3 c=mix(uC[1],uC[2],smoothstep(0.,1.,s));c=mix(c,uC[3],smoothstep(1.,2.,s));c=mix(c,uC[4],smoothstep(1.8,2.7,s));float g=smoothstep(2.5,3.9,s);return mix(c,uC[5],g)*mix(vec3(1.),vec3(1.22,.84,1.06),4.*g*(1.-g));}
    vec3 gV; // 視線在極光座標裡的方向
    // 一層光幕。L = (高度, 起伏, 相位, 速度)。底部亮脊，往上分成光絲再散掉
    vec4 curtain(vec3 a,vec4 L,float seed,float k,vec2 S){
      float x=atan(a.x,a.z)/TAU,ph=x*TAU,t=uT*L.w,y=a.y;
      float w=(pn(x,7.,y*1.7+t*.22+seed)-.5)*.058+(pn(x+.31,19.,y*2.6+t*.31+seed)-.5)*.019;float u=x+w; // 域扭曲：讓光幕有摺痕
      float h=L.x+L.y*sin(ph+L.z+(pn(x,3.,t*.11+seed)-.5)*.6)+.115*sin(3.*ph+2.7+seed*.3+t*.16)+.20*(pn(u,5.,t*.13+seed*3.)-.5)+.09*(pn(u,11.,t*.21+seed*5.)-.5);
      #if TIER>0
      h+=.035*(pn(u,27.,t*.34+seed)-.5);
      #endif
      float d=y-h,up=max(d,0.),b=pn(u,19.,t*.2+seed*2.),b2=pn(x+.57,11.,t*.15+seed*4.),g=mix(pn(u,uFil.x,t*.30+seed+b2*2.),.5,uLod.z*.8),f=mix(pn(u,uFil.y,t*(.35+.5*b2)+seed+y*.5),.5,uLod.x); // b、b2 讓每一區的粗細、密度、消散速度都不同
      #if TIER>1
      f=mix(f,pn(u,uFil.z,t*.8+seed+y*.8),.22+.5*b2);
      #endif
      // 光絲：越往上差別越大，底部連成一片，頂端散成一根一根
      float th=f*mix(.35,.85,b2)+g*mix(.65,.15,b2);th=smoothstep(.20+.12*b,.86-.16*b2,th);th*=mix(.55,1.,smoothstep(.15,.6,b2+.35*g));float fray=smoothstep(0.,.34,up);float len=uFil.w*(.26+.95*b*b+.75*g*b2)*(.45+1.15*th*th)*(1.+.35*uLod.x);
      float veil=exp(-up/len-up*up*7.)*mix(.62+.38*th,.12+1.15*th*th,fray)*(.62+.6*b);
      float low=exp(min(d,0.)*min(34.,uLod.y)),ridge=exp(-abs(d-.010)*(d>0.01?min(mix(30.,13.,b),uLod.y):min(mix(60.,30.,b2),uLod.y)));
      float pole=smoothstep(.97,.74,abs(y));float e2=.5+.5*cos(2.*ph-.25-seed*.06+(pn(x+.4,3.,t*.09+seed)-.5)*1.3);float pres=mix(S.y,S.x,smoothstep(.12,.78,e2))*(cos(ph)<0.?mix(1.,.74,smoothstep(0.,-.6,cos(ph))):1.)*mix(.62,1.15,b2);
      float I=(veil*.85+ridge*(.14+.62*b*mix(.5,1.2,b2)+.22*th))*low*pole*pres;
      float s=.47+.46*sin(ph)+.27*(a.x*gV.z-a.z*gV.x)/max(length(a.xz),.2)+.17*sin(3.*ph+t*.05)+.62*(pn(u+.2,5.,y*2.1+t*.10+seed*2.)-.5)-up*.75+ridge*.13+k;
      vec3 c=ramp(s),deep=pow(c,vec3(1.75));vec3 col=mix(deep,c,clamp(veil*.75*low,0.,1.));col=mix(col,uC[6],clamp(ridge*ridge*ridge*low*(.10+.62*b*b+.20*th),0.,.62)*(1.-.85*uLod.x));
      float halo=(exp(-up*4.5)*.6+exp(-abs(d)*9.)*.4)*exp(min(d,0.)*5.)*pole*pres;return vec4(col*I+deep*halo*.075,I);}
    // 兩極：經線在這裡會擠成一點，所以改用平面座標另外掛一道低亮度光幕（真的極光在頭頂也會散成放射狀）
    vec3 cap(vec3 a){float m=smoothstep(.50,.86,abs(a.y));if(m<.002)return vec3(0.);float sd=a.y>0.?3.3:7.7,t=uT*.8;vec2 q=a.y>0.?a.xz:vec2(a.z,-a.x);q=mat2(.8,.6,-.6,.8)*q;
      float x=q.x*.08+.5,u=x+(pn(x,40.,t*.2+sd+q.y)-.5)*.016,b=pn(u,34.,t*.2+sd),f=mix(pn(u,310.,t*.5+sd+q.y),.5,uLod.x),g=pn(u,120.,t*.3+sd);float d=q.y+.20-.22*sin(q.x*3.1+sd+t*.13)-.34*(pn(u,30.,t*.15+sd)-.5),up=max(d,0.),th=smoothstep(.22,.8,f*.6+g*.4);
      float I=exp(-up/(.10+.30*b*b+.16*th*g))*mix(.7,.15+th*th,smoothstep(0.,.25,up))*(.5+.6*b)*.6+exp(-abs(d-.01)*min(26.,uLod.y))*(.10+.45*b);I*=exp(min(d,0.)*min(30.,uLod.y))*m;
      vec3 c=ramp(.5+.55*sin(q.x*2.2+sd)+.5*(pn(x,22.,t*.1+sd)-.5)-up*.5);return mix(pow(c,vec3(1.7)),c,min(I,1.))*I;}
    float D(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.14159*d*d);}
    float V(float nl,float nv,float r){float k=(r+1.);k=k*k*.125;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
    // 攝影棚：柔和主光箱、兩側輪廓燈、地面微光
    vec3 env(vec3 r,float g){float s=mix(.06,.5,g);float a=smoothstep(.62-s,.86+s,dot(r,normalize(vec3(-.45,.78,.52))));float b=smoothstep(.70-s,.95+s,dot(r,normalize(vec3(.96,.18,-.34)))),c=smoothstep(.72-s,.96+s,dot(r,normalize(vec3(-.95,.05,-.42))));return vec3(.86,.93,1.)*a*.17+vec3(.86,.72,1.)*b*.75+vec3(.55,.85,1.)*c*.75+vec3(.012,.016,.028)*(1.+r.y);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){
      vec3 p=normalize(vP);
      #ifdef GAME
      float ge=0.;if(uGr<1.){float ga=atan(p.z,p.x)/TAU,gn=pn(ga,9.,p.y*3.+uT*.4)*.6+pn(ga+.3,31.,p.y*6.)*.4,gf=dot(p,uGd)+(gn-.5)*.9-mix(1.5,-1.5,uGr);if(gf<0.)discard;ge=exp(-gf*9.);} // 極光從手掌那側長滿整顆
      #endif
      #ifndef GAME
      float cut=1.;if(uDim<.9){cut=smoothstep(.02,.34,(p*uInv).y);if(cut<=0.)discard;} // 倒影球被地面蓋住的部分不用算
      #endif
      vec3 v=normalize(uCam-vP);float px=length(fwidth(p))*.7;/* 一個像素等於球面多寬：球越小越簡化細絲，光帶則加寬，遠看輪廓還在 */uLod=vec3(smoothstep(.006,.020,px),.62/max(px,.004),smoothstep(.018,.055,px));vec4 nb=textureCube(uN,p),m=textureCube(uM,p);vec3 n=normalize(nb.xyz*2.-1.);float hgt=clamp((nb.w-.25)*2.,-1.,1.),sm=m.r,lg=0.;{vec2 q=vec2(dot(p,uTg),dot(p,cross(uL,uTg)));q.x-=q.y*.62;float l=-1.;for(int i=0;i<2;i++){vec2 e=abs(q-vec2(float(i)*.062-.031,0.))-vec2(.0165,.062);l=max(l,-max(e.x,e.y));}if(dot(p,uL)>.5)lg=smoothstep(-px*.5,px*.5+.001,l);}
      vec3 N=n*uInv,W=v*uInv,P=p*uInv;float nv=clamp(dot(N,W),.02,1.),gv=clamp(dot(P,W),0.,1.);
      float ao=mix(smoothstep(.15,.95,hgt),.22,sm);
      vec3 alb=mix(uBase*(.72+.5*m.g)*(.25+.75*ao*ao),vec3(.0022),sm);alb=mix(alb,vec3(0.),lg);
      float r=mix(mix(.37,.53,m.g)+.10*(m.b-.5),.50,sm);r=mix(r,.30,lg)+.16*uLod.x*(1.-lg);vec3 f0=mix(vec3(.042),vec3(.90,.79,.60),lg);
      vec3 col=vec3(0.);
      #ifdef GAME
      for(int i=0;i<3;i++){vec3 l=uLd[i],h=normalize(l+W);float nl=max(dot(N,l),0.)*smoothstep(-.15,.25,dot(P,l));vec3 F=f0+(1.-f0)*pow(1.-max(dot(W,h),0.),5.);col+=uLc[i]*nl*(alb+3.14159*F*mix(.52*(.2+.8*ao),1.,lg)*D(max(dot(N,h),0.),r)*V(nl,nv,r));}
      vec3 R=reflect(-W,N),Fe=f0+(max(vec3(1.-r),f0)-f0)*.55*pow(1.-nv,5.),am=mix(uHg,uHs,.5+.5*N.y),ar=mix(uHg,uHs,smoothstep(-.5,.5,R.y));col+=alb*am+(ar*.55+env(R,r)*1.6)*Fe*mix(.35,1.,ao)*(1.+lg*.6);
      #else
      ${[['-.45,.78,.52', '.90,.94,1.', '2.5'], ['.94,.22,-.40', '.86,.72,1.', '2.6'], ['-.93,.10,-.46', '.50,.84,1.', '2.4']].map(([d, c, i]) => `{vec3 l=normalize(vec3(${d})),h=normalize(l+W);float nl=max(dot(N,l),0.)*smoothstep(-.15,.25,dot(P,l));vec3 F=f0+(1.-f0)*pow(1.-max(dot(W,h),0.),5.);col+=vec3(${c})*${i}*nl*(alb/3.14159+F*mix(.52*(.2+.8*ao),1.,lg)*D(max(dot(N,h),0.),r)*V(nl,nv,r));}`).join('\n      ')}
      vec3 R=reflect(-W,N);vec3 Fe=f0+(max(vec3(1.-r),f0)-f0)*.55*pow(1.-nv,5.);col+=env(R,r)*Fe*mix(.35,1.,ao)*(1.+lg*2.4)+alb*vec3(.04,.045,.07)+lg*vec3(.115,.098,.070);
      #endif
      // 虹彩：越斜看越明顯，顏色跟著角度和皮革厚薄變；正面幾乎看不到
      float gz=pow(1.-gv,3.6);float ct=sqrt(1.-(1.-gv*gv)*.44),fd=.36+.16*m.b+.05*m.g+.05*P.y;vec3 film=.5-.5*cos(12.566*1.5*fd*ct/vec3(.650,.540,.455));film=mix(vec3(dot(film,vec3(.3,.55,.15))),film,.75);vec3 ir=mix(film,ramp(.5+.6*dot(P,vec3(.7,.35,0.))),.42);
      col+=ir*gz*(.20+.26*ao*(.6+.8*m.g))*(1.+uLod.x*FAR*.2)*(1.-sm*.85)*(1.-lg)*(.35+.65*smoothstep(-.6,.5,P.y+abs(P.x)*.5));
      // 輪廓光：青到紫，遠看時加強，十幾個像素也看得出是一顆深色球加一圈極光
      {float fr=pow(1.-gv,5.)*(.25+.75*smoothstep(-.35,.8,dot(P,normalize(vec3(-.55,.75,.3)))));vec3 rc=ramp(clamp(.46+.44*dot(P,normalize(vec3(.75,-.55,.2)))+.12*(m.b-.5),0.,1.));col+=(mix(rc*rc,rc,.5))*fr*(.22+1.3*uLod.z*FAR)*(1.-sm*.5)*uOn;}
      if(uOn>.001){
        // 往皮革裡面折進去一點再取光幕，每層深度不同，轉動時就有前後差
        vec3 q=uA*p,rf=uA*(-v*.66-p*.45);
        #ifdef GAME
        float hd=dot(P,uHd),ha=acos(clamp(hd,-1.,1.));{vec3 H=uInv*uHd;H/=max(length(H),1e-4);vec3 L=uInv*uVl;q+=uA*(L*(.35+.65*smoothstep(-1.,1.,dot(p,L)*8.))-H*uHk*.22+H*sin(ha*20.-uRp.x*60.)*uRp.y*exp(-ha*2.2));q.y*=1.+uGa*.6;}
        #endif
        gV=uA*v;
        vec4 A=curtain(normalize(q+rf*.012),uL0,1.7,.07,vec2(1.,TIER>1?.24:.50));vec3 e=A.rgb;
        #if TIER>0
        vec4 B=curtain(normalize(q+rf*.085),uL1,4.3,.10,vec2(1.,TIER>1?.12:.40));e+=B.rgb*.78*(1.-.35*clamp(A.a,0.,1.));
        #endif
        #if TIER>1
        vec4 C=curtain(normalize(q+rf*.19),uL2,8.9,.08,vec2(.40,.95));e+=C.rgb*.34;
        #endif
        e+=cap(normalize(q+rf*.03))*.46;
        #if TIER>0
        if(uLod.x<.98){vec3 z=normalize(q+rf*.30)*21.,i=floor(z),f=z-i-.5;vec3 h=fract(sin(vec3(dot(i,vec3(127.1,311.7,74.7)),dot(i,vec3(269.5,183.3,246.1)),dot(i,vec3(113.5,271.9,124.6))))*43758.5);float k=step(.90,h.x),r2=dot(f-(h.yzx-.5)*.6,f-(h.yzx-.5)*.6);e+=mix(uC[6],ramp(h.y),.55)*k*exp(-r2*mix(900.,260.,h.z*h.z))*(.35+.65*pow(.5+.5*sin(dot(v,vec3(17.,23.,13.))+h.z*40.+uT*.5),3.))*1.5*(1.-uLod.x);}
        #endif
        #ifdef GAME
        {float c=exp(-(1.-hd)*6.);e*=1.+uHk*(.8*c-.06)+uGa*.14+uRp.y*3.*exp(-ha*3.);e+=ramp(.16+.55*(1.-hd))*uHk*exp(-(1.-hd)*9.)*.20;e=max(mix(vec3(dot(e,vec3(.3,.55,.15))),e,1.+.3*abs(uGa)),0.);}
        #endif
        float br=1.+.10*sin(uT*1.57); // 約 4 秒一次呼吸
        // 被皮革蓋住：粒頂透得多，粒縫暗；溝槽和標誌把光擋掉
        float grain=mix(.22,1.28,ao)*(.80+.40*m.g)*(.62+.38*pow(max(dot(n,p),0.),6.));
        e*=grain*(1.-sm*.985)*(1.-lg)*br*uGlow*uOn*(.55+.45*gv)*(1.+uLod.x*FAR);e=max(mix(vec3(dot(e,vec3(.3,.55,.15))),e,1.+.75*uLod.x),0.); // 遠看補亮，光帶才壓得過球場地板
        // 沿光絲方向拉長的細高光
        vec3 ax=vec3(0.,1.,0.)*uA,tg=normalize(ax-n*dot(ax,n))*uInv,hh=normalize(normalize(vec3(-.45,.78,.52))+W);float th=dot(tg,hh);e+=e*pow(max(1.-th*th,0.),24.)*.35;
        col+=e;
        #ifdef GAME
        col+=mix(ramp(.1+.5*(1.-uGr)),uC[6],ge*.6)*ge*1.6;
        #endif
        // 球縫：一條很細的能量線，沿著縫慢慢流
        float sq=acos(clamp(abs(p.x),0.,1.)),sd=min(min(abs(asin(p.x)),abs(asin(p.y))),abs(sq-(1.27*p.z*p.z+.80*p.y*p.y)/(dot(p.yz,p.yz)+1e-5))),sl=exp(-pow(sd/(.0055+px*.45),2.))*min(1.,.012/max(px,.004));
        float fw=pn(atan(p.y,p.z)/TAU,9.,p.x*3.+uT*.35)*.65+pn(atan(p.x,p.z)/TAU,14.,p.y*3.-uT*.5)*.35;vec3 se=ramp(.12+.72*fw+.2*p.y)*sl*smoothstep(.34,.78,fw)*(1.-lg);
        #ifdef GAME
        se*=.10+.9*uHk+.7*abs(uGa);
        #else
        se*=.10;
        #endif
        col+=se*.34*uGlow*uOn;}
      #ifdef GAME
      {float l=max(col.r,max(col.g,col.b));col*=l>.7?(.7+.75*(1.-exp(-(l-.7)/.75)))/l:1.;float y=dot(col,vec3(.25,.60,.15));col=max(mix(vec3(y),col,.80-.30*smoothstep(.25,1.2,l)),0.)*1.04;}
      gl_FragColor=vec4(col*uExp+uWh,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      #else
      col*=uDim*cut;col=aces(col*1.12);col=pow(col,vec3(1./2.2));col+=(h2(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(col,1.);
      #endif
    }`;
  const VERT = 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

  // 每一款只換參數。第一階段只做 OPAL
  const PRE = { opal: { name: 'OPAL', c: ['#080E1C', '#5AF3E6', '#7CCBFF', '#94A6FF', '#CB9BFF', '#FFDDA9', '#FFF9F0'], l: [[.04, .42, -.10, 1], [-.27, .40, -.16, -.72], [.20, .34, .30, .5]], fil: [92, 268, 551, .20], glow: 1.18, base: '#14161f' } };
  const TIERS = { lite: 0, high: 1, ultra: 2 };

  class Ball {
    constructor(gl, id, tier, share, gm) { // gm：放進比賽用 { size 貼圖大小, u 球場燈光 }
      const p = PRE[id], v = a => new THREE.Vector4(...a), t0 = performance.now(); this.maps = share ? share.maps : bake(gl, gm ? gm.size : tier === 'lite' ? 512 : 1024); this.bakeMs = performance.now() - t0;
      this.u = Object.assign({ uCam: { value: new THREE.Vector3() }, uInv: { value: new THREE.Matrix3() }, uDim: { value: 1 } }, share ? share.common : {});
      this.common = share ? share.common : { uN: { value: this.maps[0].texture }, uM: { value: this.maps[1].texture }, uT: { value: 0 }, uOn: { value: 1 }, uGlow: { value: p.glow }, uL: { value: LOGO }, uTg: { value: LT }, uC: { value: p.c.map(lin) }, uL0: { value: v(p.l[0]) }, uL1: { value: v(p.l[1]) }, uL2: { value: v(p.l[2]) }, uFil: { value: v(p.fil) }, uBase: { value: lin(p.base) }, uA: { value: new THREE.Matrix3() } };
      Object.assign(this.u, this.common, gm && gm.u); this.mats = {}; for (const k in TIERS) this.mats[k] = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, extensions: { derivatives: true }, fragmentShader: `#define TIER ${TIERS[k]}\n${gm ? '#define GAME\n#define FAR .8\n' : '#define FAR .4\n'}` + FRAG }); if (gm) return; this.mesh = new THREE.Mesh(share ? share.mesh.geometry : new THREE.SphereGeometry(1, 96, 64), this.mats[tier]); this.tier = tier;
    }
    set(tier) { this.tier = tier; this.mesh.material = this.mats[tier]; }
    update(cam) { const m = this.mesh; m.updateMatrixWorld(); const inv = Ball.M.copy(m.matrixWorld).invert(); this.u.uCam.value.copy(cam.position).applyMatrix4(inv); this.u.uInv.value.setFromMatrix4(inv); }
  }
  Ball.M = new THREE.Matrix4();
  return { Ball, PRE, lin };
})();
