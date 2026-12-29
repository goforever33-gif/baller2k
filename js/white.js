'use strict';
// 大白鯊 3D：模型在 white3d.js，這裡管皮膚、光、游泳和張嘴。雲海（hunt.js）和海底（star.js）都用這一隻。
// 座標：頭朝 +x，全長大約 10.6。bend 是身體上下彎，sway 是左右擺
G.White = (() => {
  const { sin, cos, min, max, PI, exp, pow } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, u) => a + (b - a) * u, u = v => ({ value: v }), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  let geo = null; const HX = 3.06, HY = -.25; // 下巴的轉軸
  const load = () => {
    if (geo) return geo; const u8 = z => Uint8Array.from(atob(z), c => c.charCodeAt(0)), mk = d => { const g = new THREE.BufferGeometry(), p = new Int16Array(u8(d.p).buffer), P = new Float32Array(p.length); for (let i = 0; i < p.length; i++) P[i] = p[i] / 32767 * 6; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(u8(d.n).buffer), 3, true)); g.setAttribute('aM', new THREE.BufferAttribute(u8(d.m), 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(u8(d.i).buffer), 1)); return g; };
    geo = [mk(G.WHITE.body), mk(G.WHITE.jaw)]; G.WHITE = null; return geo;
  };
  // 下巴先轉，再跟身體一起彎，所以整隻都在著色器裡動
  const VS = `attribute float aM;uniform float uSw,uAm,uBd,uTn,uOp,uJw;varying vec3 vO,vN,vW;varying float vM;
void main(){vec3 p=position,n=normal;if(uJw>.5){float a=-uOp,c=cos(a),s=sin(a);p.xy-=vec2(${HX},${HY});p.xy=mat2(c,s,-s,c)*p.xy;p.xy+=vec2(${HX},${HY});n.xy=mat2(c,s,-s,c)*n.xy;}else{float h=smoothstep(2.4,3.4,p.x)*uOp*.22;vec2 o=vec2(2.4,.2);float c=cos(h),s=sin(h);p.xy=mat2(c,s,-s,c)*(p.xy-o)+o;n.xy=mat2(c,s,-s,c)*n.xy;}
vO=position;vM=aM;float x=p.x-1.2;float a=uBd*x,c=cos(a),s=sin(a);vec2 q=abs(uBd)>.001?vec2(s,1.-c)/uBd:vec2(x,0.);p.xy=q+vec2(-s,c)*p.y;n.xy=mat2(c,s,-s,c)*n.xy;
float t=max(0.,2.4-position.x),A=uAm*(.02+t*t*.0125),ph=position.x*.62+uSw,z=A*sin(ph)+uTn*t*t*.02,dz=A*.62*cos(ph)-uAm*t*.025*sin(ph)-uTn*t*.04;p.z+=z;n=normalize(vec3(n.x-dz*n.z,n.y,n.z+dz*n.x));
vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
  // 皮膚：背深肚子白，交界不整齊；鰓裂、黑眼睛、傷疤、濕濕的反光。嘴裡是暗紅色，牙齒是白的
  const FS = o => `precision highp float;${o.head || ''}varying vec3 vO,vN,vW;varying float vM;uniform vec3 uK1,uK1C,uR1,uR1C,uAmb2,uPL,uPLC,uFog;uniform float uFd,uBlk,uGut,uTm;uniform sampler2D uNz;
#define NZ(p) texture2D(uNz,p)
void main(){vec3 n=normalize(vN),e=normalize(cameraPosition-vW),o=vO;float az=abs(o.z);vec3 al;float gl=.0,sh=30.,em=0.;
vec2 q=vec2(o.x*.22,atan(o.y,az)*.35);float g1=NZ(q*1.3).r,g2=NZ(q*5.).b,g3=NZ(q*15.).b;
if(vM<.5){float lim=mix(-.30,-.12,smoothstep(1.,4.6,o.x))+.18*smoothstep(-1.,-4.5,o.x)+(g1-.5)*.42+(g2-.5)*.10;float b=smoothstep(lim+.09,lim-.05,o.y);if(o.y<-.6&&az>1.05)b=mix(b,.0,smoothstep(1.05,1.25,az)*step(0.,n.y*1.+.1));
vec3 up=mix(vec3(.030,.046,.066),vec3(.085,.115,.145),g1*.7+g2*.45);al=mix(up,vec3(.62,.66,.68)*(.82+.25*g2),b);al*=.86+.28*g3;
float x=o.x-(2.62+.0)+o.y*.10;float s=1e3;for(int i=0;i<5;i++)s=min(s,abs(x+float(i)*.19));float gy=smoothstep(.55,.42,o.y+.0)*smoothstep(-.72,-.55,o.y);float gs=smoothstep(.030,.010,s)*gy*step(o.x,2.9)*step(.55,az);al*=1.-.9*gs;al+=vec3(.06)*smoothstep(.02,.0,abs(s-.05))*gy*step(.55,az)*step(o.x,2.9);
float sc=smoothstep(.012,.0,abs(o.y-.35-(o.x-1.6)*.5+(g2-.5)*.06))*step(1.2,o.x)*step(o.x,2.3)*step(0.,o.z);sc+=smoothstep(.012,.0,abs(o.y-.62-(o.x-1.8)*.42+(g2-.5)*.06))*step(1.5,o.x)*step(o.x,2.5)*step(0.,o.z);al=mix(al,vec3(.35,.38,.4),sc*.6);
float ey=length(vec3(o.x-4.02,o.y-.17,0.));if(ey<.125&&az>.4){float r=smoothstep(.095,.08,ey);al=mix(al*.35,vec3(.004),r);gl=r*2.;sh=mix(30.,220.,r);}
float no=length(vec2(o.x-4.52,(o.y-.02)*1.6));if(az>.2&&no<.05)al*=.2;gl+=.42*(1.-b*.5)*(.6+.8*g3);}
else if(vM<1.5){float dp=smoothstep(4.3,2.3,o.x);al=mix(vec3(.42,.085,.08),vec3(.035,.004,.008),dp)*(.75+.5*g2);gl=.5;sh=50.;em=uGut*(.25+dp*1.6);}
else if(vM<2.5){al=vec3(.40,.105,.105)*(.8+.4*g2);gl=.6;sh=60.;}else{al=vec3(.86,.82,.72);gl=.5;sh=70.;}
float k=max(dot(n,uK1),0.),r=max(dot(n,uR1),0.),f=pow(1.-max(dot(n,e),0.),3.);vec3 L=uPL-vW;float d2=dot(L,L);L/=sqrt(d2)+1e-4;float pl=(dot(n,L)*.6+.4);pl=pl*pl*step(0.,pl);
vec3 c=al*(uAmb2*(.55+.45*n.y)+uK1C*k+uR1C*r*.5+uPLC*pl/(1.+d2*.035));
c+=uK1C*pow(max(dot(n,normalize(uK1+e)),0.),sh)*gl+uPLC*pow(max(dot(n,normalize(L+e)),0.),sh)*gl/(1.+d2*.035)+uR1C*(f*.55+pow(max(dot(n,normalize(uR1+e)),0.),18.)*gl*.5)*smoothstep(-.2,.5,dot(n,uR1)+.35);
c+=uPLC*em*vec3(1.,.55,.3)*.12;${o.water ? 'float ca=NZ(vW.xz*.16+vW.y*.05+uTm*.03).b*NZ(vW.xz*.19-uTm*.04).b;c+=al*vec3(.3,.8,1.)*smoothstep(.22,.5,ca)*max(n.y,0.)*2.4;' : ''}
${o.wet || o.water ? 'if(vM<.5){float w1=NZ(vec2(o.x*.35+uTm*.35,atan(o.y,az)*.8)).b,w2=NZ(vec2(o.x*.9+uTm*.7,atan(o.y,az)*2.1)).b;vec3 m=normalize(n+vec3(w1-.5,w2-.5,w1-w2)*.16);float ff=pow(1.-max(dot(m,e),0.),4.);c+=(vec3(.10,.22,.32)+uR1C*.10)*ff*1.3;c+=(uK1C+uR1C*.6)*(pow(max(dot(m,normalize(uK1+e)),0.),190.)*.7+pow(max(dot(m,normalize(uR1+e)),0.),90.)*.35);}' : ''}c*=1.-uBlk;c=mix(c,uFog,1.-exp(-length(cameraPosition-vW)*uFd));float A=1.;${o.tail || ''}gl_FragColor=vec4(c,A);${o.enc ? G.TAIL : ''}}`;
  let nz = null; const noiseTex = () => nz || (nz = G.Epic.noise.t || (G.Epic.noise.t = G.Epic.noise()));
  const make = o => {
    const g = load(), U = Object.assign({ uSw: u(0), uAm: u(1), uBd: u(0), uTn: u(0), uOp: u(0), uK1: u(V3(-.4, .75, .5).normalize()), uK1C: u(V3(1, 1.1, 1.3)), uR1: u(V3(.5, .4, -.75).normalize()), uR1C: u(V3(.6, .9, 1.4)), uAmb2: u(V3(.10, .14, .22)), uPL: u(V3()), uPLC: u(V3()), uFog: u(V3()), uFd: u(0), uBlk: u(0), uGut: u(0), uTm: u(0), uNz: u(noiseTex()) }, o.un || {}), root = new THREE.Group();
    const mk = (geo, j) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, { uJw: u(j) }), vertexShader: VS, fragmentShader: FS(o), transparent: !!o.tail, side: THREE.DoubleSide, extensions: { derivatives: true } })); m.frustumCulled = false; m.renderOrder = o.order || 0; root.add(m); return m; }; mk(g[0], 0); mk(g[1], 1);
    // 海底版：在 Shark 背後繞圈游
    const swim = (t, P, ro, pre, h) => { const a = t * .55 + 1.2, w = ro >= 0 ? 1 - Math.pow(1 - cl(ro / .9), 3) : 0; if (pre < 9) { root.visible = true; const v = cl(pre / 1.6); root.scale.setScalar(.62); root.position.set(mix(6, -5, v), 1.9, -4.6); root.rotation.set(.1, PI, 0); } else { root.scale.setScalar(.52); const x = mix(7, .3, w); root.position.set(P[0] + x + sin(a) * .35, 1.75 * h + sin(t * 1.1) * .08, P[2] - 1.9); root.rotation.set(sin(t * .8) * .06, PI + .42, .06); } U.uSw.value = -t * 5.2; U.uAm.value = .9; U.uTn.value = pre < 9 ? 0 : -.7; U.uOp.value = pre < 9 ? .08 : .30 + .16 * sin(t * 1.7) + .35 * exp(-max(ro, 0) * 2); U.uFog.value.set(.004, .035, .10); U.uFd.value = .05; U.uTm.value = t; U.uK1.value.set(-.25, .9, .4).normalize(); U.uK1C.value.set(.9, 1.6, 2.1); U.uAmb2.value.set(.06, .16, .30); U.uR1.value.set(.3, .5, -.8).normalize(); U.uR1C.value.set(.3, 1.1, 2.2); };
    return { root, U, swim };
  };
  return { load, make };
})();
