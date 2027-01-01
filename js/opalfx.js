'use strict';
// 極光籃球的動態反應。只讀比賽的狀態和事件，不改任何規則。
// 平常最多三個繪製：光帶加外光、地板、星塵；碰到籃框時再加一個。籃網染色和照到周圍的光寫在原本的材質裡，不多畫
// 大小看畫面決定：球在畫面上越小，光帶、外光、光斑就放得越寬（見 this.a）
{
  const K = G.K, V3 = THREE.Vector3, hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const LIB = `uniform vec3 uC[7];${G.NOISE}
    vec3 ramp(float s){s=clamp(s,0.,1.)*4.;vec3 c=mix(uC[1],uC[2],smoothstep(0.,1.,s));c=mix(c,uC[3],smoothstep(1.,2.,s));c=mix(c,uC[4],smoothstep(1.8,2.7,s));float g=smoothstep(2.5,3.9,s);return mix(c,uC[5],g)*mix(vec3(1.),vec3(1.22,.84,1.06),4.*g*(1.-g));}
    vec3 deep(vec3 c){return max(mix(vec3(dot(c,vec3(.3,.55,.15))),pow(c,vec3(1.45)),1.05),0.);}
    float pn(float x,float P,float y){x=fract(x)*P;float i=floor(x),f=x-i,j=floor(y),g=y-j;f=f*f*(3.-2.*f);g=g*g*(3.-2.*g);float k=mod(i+1.,P);return mix(mix(h21(vec2(i,j)),h21(vec2(k,j)),f),mix(h21(vec2(i,j+1.)),h21(vec2(k,j+1.)),f),g);}\n`;
  const mk = (u, vs, fs) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, /* 又發光又稍微蓋住後面：亮色地板上也看得到 */ extensions: { derivatives: true }, uniforms: u, vertexShader: vs, fragmentShader: LIB + fs.replace('#OUT', G.TAIL) });

  // ---------- 籃網染色：掛在每座球場的籃網材質上 ----------
  const N = G.opalNet = { uAt: { value: 9 }, uAk: { value: 0 }, uAd: { value: .8 }, uAf: { value: 0 }, uAc: { value: new THREE.Vector2(0, 1) }, uC: { value: Array.from({ length: 7 }, () => new THREE.Color()) } };
  G.opalNetHook = s => { Object.assign(s.uniforms, N); s.vertexShader = 'varying vec3 vAq;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAq=position;');
    s.fragmentShader = 'varying vec3 vAq;uniform float uAt,uAk,uAd,uAf;uniform vec2 uAc;' + LIB + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 aqE=vec3(0.);if(uAk>.001){float d=clamp((.22-vAq.y)/.44,0.,1.),a=atan(vAq.x,vAq.z)/6.2831853,t=uAt/uAd,fr=t*1.55-.05; // d：0 籃框、1 網底。fr：光往下走到哪裡
        float w=pn(a,12.,d*4.+3.),n=pn(a+.13,31.,d*7.-uAt*6.),c=dot(normalize(vAq.xz+1e-4),uAc),side=mix(.62+.38*smoothstep(-.4,.6,c),1.,uAf);
        float I=smoothstep(fr+.03,fr-.10,d+w*.12)*exp(-max(fr-d,0.)*mix(2.3,1.1,uAf))*side*(.25+1.5*smoothstep(.3,.7,w*.55+n*.45))*uAk*smoothstep(1.,.7,t);I+=exp(-abs(fr-d-.04)*16.)*side*uAk*.5*smoothstep(1.,.6,t);
        vec3 k=deep(ramp(.92-d*.95+.35*(w-.5)));float m=clamp(I*2.6,0.,.97);diffuseColor.rgb=mix(diffuseColor.rgb,k*.5,m);aqE=k*min(I,1.1)*2.4;}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance=totalEmissiveRadiance*(1.-clamp(dot(aqE,vec3(1.6)),0.,.97))+aqE;'); };

  // ---------- 光帶：0 中間一層很淡的光、1～3 三條細光絲繞著球走過的路交織，尾端收成一點，再加一圈球的外光。同一個網格，一次畫完 ----------
  const SEG = 36, SH = 4, HN = 64, WD = [.95, .56, .48, .42];
  const RIB_V = 'attribute vec4 q;varying vec4 vQ;void main(){vQ=q;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
  const RIB_F = `varying vec4 vQ;uniform float uT,uK,uL,uX,uHa,uHr,uFa;void main(){vec3 c;float A;
      if(vQ.z>8.){vec2 p=vQ.xy*uHr;float r=length(p);vec2 d=p/max(r,1e-3);float e=max(r-1.,0.),n=vn(d*2.3+vec2(uT*.45,-uT*.3)),I=(exp(-e*e*14.)*1.1+exp(-e*2.6)*.42)*(.25+.75*n)*smoothstep(uHr,uHr*.5,r)*uHa*.34;
        c=deep(ramp(.42+.42*dot(d,vec2(.8,-.6))+.25*(n-.5)))*I*1.2;A=min(I*.6,.3);}
      else{float u=vQ.x,v=vQ.y,s=vQ.z,x=u*uL,g=vQ.w;
        float px=fwidth(v),hd=smoothstep(0.,.05,u),n=vn(vec2(x*2.2+s*7.,s*3.)),tl=pow(1.-u,1.1);vec3 k=ramp(clamp(.02+.46*u+.27*(s-1.)*step(.5,s)+.14*(n-.5),0.,.86));k=mix(k,uC[5]*vec3(1.,.72,.34),uX*.9*(1.-u*.6)*(s>2.5?0.:1.));
        if(s<.5){float I=exp(-v*v*5.)*smoothstep(1.,.7,abs(v))*tl*tl*hd*uK*.20;c=deep(k)*I;A=I*.35;}
        else{float cr=exp(-v*v*min(46.,.45/max(px*px,1e-4))),gl=exp(-v*v*7.)*smoothstep(1.,.65,abs(v)),fr=.62+.38*g;float I=tl*hd*uK*fr*(.80+.40*n);
          c=(deep(k)*(gl*.95+cr*1.9)+mix(k,uC[6],.5)*cr*pow(1.-u,4.)*.7)*I*(1.15+.35*uFa);A=min((gl*.34+cr*.8)*I,.9);}}
      gl_FragColor=vec4(c,A);#OUT}`;
  class Ribbon {
    constructor(sc, C) {
      const nv = (SEG + 1) * 2 * SH + 4, q = this.q = new Float32Array(nv * 4), ix = [], g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage); let k = 0;
      this.hq = nv - 4; ix.push(nv - 4, nv - 3, nv - 2, nv - 2, nv - 3, nv - 1); /* 外光先畫，在最底下 */ for (const s of [3, 1, 2, 0]) for (let i = 0; i <= SEG; i++) { const z = (s * (SEG + 1) + i) * 2; if (i) ix.push(z - 2, z - 1, z, z - 1, z + 1, z); for (let v = 0; v < 2; v++) q.set([i / SEG, v * 2 - 1, s, 1], (z + v) * 4); } [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((a, i) => q.set([a[0], a[1], 9, 1], (nv - 4 + i) * 4));
      g.setAttribute('position', this.p); g.setAttribute('q', this.qa = new THREE.BufferAttribute(q, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix); this.u = { uC: C, uT: { value: 0 }, uK: { value: 0 }, uL: { value: 1 }, uX: { value: 0 }, uHa: { value: 0 }, uHr: { value: 2 }, uFa: { value: 0 } };
      this.m = new THREE.Mesh(g, mk(this.u, RIB_V, RIB_F)); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; sc.add(this.m); this.h = new Float32Array(HN * 3); this.n = 0; this.i = 0; this.go = 0; this.S = new Float32Array((SEG + 1) * 3);
    }
    clear() { this.n = 0; this.m.visible = false; }
    push(x, y, z) { const h = this.h; if (this.n) { const j = this.i * 3, d = hyp(x - h[j], y - h[j + 1], z - h[j + 2]); if (d < .004) return; if (d > 1.6) this.n = 0; /* 瞬移不要拉長線 */ else this.go += d; } this.i = (this.i + 1) % HN; h.set([x, y, z], this.i * 3); this.n = Math.min(HN, this.n + 1); }
    halo(cam, x, y, z, r) { const e = cam.matrixWorld.elements, P = this.p.array; for (let i = 0; i < 4; i++) { const a = (i & 1 ? r : -r), b = (i & 2 ? r : -r), o = (this.hq + i) * 3; P[o] = x + e[0] * a + e[4] * b; P[o + 1] = y + e[1] * a + e[5] * b; P[o + 2] = z + e[2] * a + e[6] * b; } this.p.needsUpdate = true; }
    // 沿真正走過的路，從球往回量 L 公尺，等距取點；點和點之間用平滑曲線接，不會有折角
    put(cam, L, W) {
      const h = this.h, S = this.S, P = this.p.array, Q = this.q, at3 = k => ((this.i - Math.max(0, Math.min(this.n - 1, k)) + HN) % HN) * 3; let len = 0; if (this.n > 1) { let tot = 0; for (let k = 0; k < this.n - 1 && tot < L; k++) { const a = at3(k), b = at3(k + 1); tot += hyp(h[a] - h[b], h[a + 1] - h[b + 1], h[a + 2] - h[b + 2]); } len = Math.min(L, tot); }
      if (len < .03) { P.fill(0, 0, this.hq * 3); this.p.needsUpdate = true; return 0; } let k = 0, run = 0, a = at3(0), b = at3(1), d = hyp(h[a] - h[b], h[a + 1] - h[b + 1], h[a + 2] - h[b + 2]);
      for (let i = 0; i <= SEG; i++) { const at = len * i / SEG; while (at - run > d && k < this.n - 2) { run += d; k++; a = b; b = at3(k + 1); d = hyp(h[a] - h[b], h[a + 1] - h[b + 1], h[a + 2] - h[b + 2]); } const f = d > 1e-6 ? Math.min(1, (at - run) / d) : 0, m = at3(k - 1), n = at3(k + 2), f2 = f * f, f3 = f2 * f; for (let c = 0; c < 3; c++) S[i * 3 + c] = .5 * (2 * h[a + c] + (h[b + c] - h[m + c]) * f + (2 * h[m + c] - 5 * h[a + c] + 4 * h[b + c] - h[n + c]) * f2 + (3 * h[a + c] - h[m + c] - 3 * h[b + c] + h[n + c]) * f3); }
      const e = cam.position, T = this.u.uT.value; for (let i = 0; i <= SEG; i++) {
        const o = i * 3, u = i / SEG, p = Math.max(0, i - 1) * 3, q = Math.min(SEG, i + 1) * 3; let tx = S[q] - S[p], ty = S[q + 1] - S[p + 1], tz = S[q + 2] - S[p + 2]; const tl = hyp(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl; const vx = e.x - S[o], vy = e.y - S[o + 1], vz = e.z - S[o + 2]; let nx = ty * vz - tz * vy, ny = tz * vx - tx * vz, nz = tx * vy - ty * vx; const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, w0 = W * (1 - .80 * u), ph = (this.go - len * u) * 3.1, rad = this.rad * Math.pow(1 - u, .75) * sm(0, .10, u + .03); /* 光絲的位置跟著走過的距離算，留在空中不會亂扭 */
        for (let s = 0; s < SH; s++) { const th = ph + s * 2.0944, cs = s ? Math.cos(th) * rad : 0, sn = s ? Math.sin(th) * rad : 0, z = (s * (SEG + 1) + i) * 2; for (let v = 0; v < 2; v++) { const A = cs + (v ? 1 : -1) * w0 * WD[s], j = (z + v) * 3; P[j] = S[o] + nx * A + bx * sn; P[j + 1] = S[o + 1] + ny * A + by * sn; P[j + 2] = S[o + 2] + nz * A + bz * sn; Q[(z + v) * 4 + 3] = s ? Math.sin(th) : 1; } }
      } this.p.needsUpdate = this.qa.needsUpdate = true; return len;
    }
  }

  // ---------- 星塵：固定 200 顆，用完從頭輪流用，一次畫完 ----------
  const DN = 200, DU_V = 'attribute vec3 v;attribute vec4 k;uniform float uT,uPx;varying vec3 vK;void main(){float t=uT-k.x,l=t/k.y;vec3 p=position+v*(1.-exp(-3.2*t))/3.2;p.y-=.55*t*t;p.x+=sin(t*7.+k.w*40.)*.02*l;vec4 m=viewMatrix*vec4(p,1.);gl_Position=l<0.||l>1.?vec4(2.,2.,2.,1.):projectionMatrix*m;float s=k.z*.95*uPx/max(.3,-m.z);vK=vec3(l,k.w,min(1.,s/5.));gl_PointSize=clamp(s,4.,30.);}';
  const DU_F = 'varying vec3 vK;uniform float uT;void main(){vec2 p=gl_PointCoord-.5;float a=vK.y*6.28,cs=cos(a),sn=sin(a);p=mat2(cs,-sn,sn,cs)*p;vec2 d=abs(p);float r=dot(p,p),g=exp(-r*46.)+exp(-d.x*46.)*exp(-d.y*9.)*.8+exp(-d.y*46.)*exp(-d.x*15.)*.5;float I=g*smoothstep(.25,.12,r)*(1.-vK.x)*(1.-vK.x)*smoothstep(0.,.06,vK.x)*(.7+.3*sin(uT*14.+vK.y*50.))*vK.z*.5;gl_FragColor=vec4(mix(deep(ramp(vK.y)),uC[6],smoothstep(.5,1.4,g))*I*3.2,min(I*.7,.8));#OUT}';
  class Dust {
    constructor(sc, C) { const g = new THREE.BufferGeometry(), A = n => new THREE.BufferAttribute(new Float32Array(DN * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p = A(3)); g.setAttribute('v', this.v = A(3)); g.setAttribute('k', this.k = A(4)); this.u = { uC: C, uT: { value: 0 }, uPx: { value: 400 } }; this.m = new THREE.Points(g, mk(this.u, DU_V, DU_F)); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; sc.add(this.m); this.i = 0; this.end = 0; this.s = 7; }
    rnd() { this.s = (this.s * 16807) % 2147483647; return this.s / 2147483647; } // 自己的亂數，不動到比賽用的
    clear() { this.k.array.fill(-99); this.k.needsUpdate = true; this.end = 0; this.m.visible = false; }
    add(x, y, z, vx, vy, vz, l, s, h) { const i = this.i = (this.i + 1) % DN, T = this.u.uT.value; this.p.setXYZ(i, x, y, z); this.v.setXYZ(i, vx, vy, vz); this.k.setXYZW(i, T, l, s, h); this.end = Math.max(this.end, T + l); this.p.needsUpdate = this.v.needsUpdate = this.k.needsUpdate = true; }
    // 朝一個方向噴：n 顆、方向、散開多少、速度
    burst(n, x, y, z, dx, dy, dz, sp, v, l, s, r = .05, hu = 0, hw = .72) { for (let i = 0; i < n; i++) { const R = () => this.rnd() * 2 - 1, q = v * (.45 + .75 * this.rnd()); this.add(x + R() * r, y + R() * r, z + R() * r, (dx + R() * sp) * q, (dy + R() * sp) * q, (dz + R() * sp) * q, l * (.6 + .6 * this.rnd()), s * (.6 + .8 * this.rnd()), hu + hw * this.rnd()); } }
  }

  // ---------- 地板：每次落地一組「往外散的漣漪＋一圈矮光幕」，最多四組疊著，一次畫完 ----------
  const FN = 4;
  const FL_V = 'attribute vec3 q;uniform vec4 uQ[4];uniform float uS,uT;varying vec2 p;varying vec4 z;void main(){vec4 o=q.x<.5?uQ[0]:q.x<1.5?uQ[1]:q.x<2.5?uQ[2]:uQ[3];float S=uS*(.62+.38*o.w),g=1.-pow(1.-o.z,2.4);p=position.xz;z=vec4(o.z,o.w,q.y,q.z);vec3 w=vec3(o.x+position.x*S,.032,o.y+position.z*S);if(q.y>.5){float a=q.z*6.2831853,R=S*(.10+.62*g);w=vec3(o.x+sin(a)*R,.03+position.y*S*.42*(1.-g*.55)*(.65+.35*sin(a*3.+uT*3.+q.x*2.)),o.y+cos(a)*R);p=vec2(q.z,position.y);}gl_Position=o.w<.01||o.z>=1.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(w,1.);}';
  const FL_F = `varying vec2 p;varying vec4 z;uniform float uT;void main(){float f=1.-z.x,g=1.-pow(f,2.4),I;vec3 c;
      if(z.z<.5){float r=length(p);vec2 d=p/max(r,1e-3);float n=vn(d*2.6+z.x*2.+z.y*9.),r2=r+(n-.5)*.05,px=fwidth(r),e=min(46.,.8/max(px,.004));
        I=exp(-abs(r2-g*.86)*e)*1.5+exp(-abs(r2-g*.58)*e*.8)*.75*f+exp(-abs(r2-g*.32)*e*.8)*.45*f+exp(-pow((r2-g*.80)*5.,2.))*.20+exp(-r*r*26.)*1.5*f*f*f;I*=(.65+.7*n)*pow(f,1.15)*z.y*smoothstep(1.,.9,r);c=deep(ramp(clamp(.02+.85*r+.3*(n-.5),0.,.84)))*I*2.3+uC[6]*exp(-r*r*70.)*f*f*f*z.y*.9;}
      else{float y=p.y,n=pn(p.x,26.,uT*2.+z.y*7.)*.6+pn(p.x,70.,uT*3.)*.4;I=(exp(-y*7.)*.9+smoothstep(.3,.85,n)*pow(1.-y,1.6)*1.3)*smoothstep(0.,.03,y)*pow(f,1.7)*z.y;c=deep(ramp(clamp(.02+.80*y+.3*(n-.5),0.,.84)))*I*2.;}
      gl_FragColor=vec4(c,min(I*.5,.7));#OUT}`;
  const floorGeo = () => { const P = [], Q = [], I = []; for (let k = 0; k < FN; k++) { let b = P.length / 3; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(x, 0, z); Q.push(k, 0, 0); } I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); b += 4; for (let i = 0; i <= 40; i++) for (let j = 0; j < 4; j++) { P.push(0, j / 3, 0); Q.push(k, 1, i / 40); if (i < 40 && j < 3) { const n = b + i * 4 + j; I.push(n, n + 1, n + 4, n + 1, n + 5, n + 4); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); return g; };

  // ---------- 籃框：0 框上的光波、1 往下的光幕、2 飄散的光絲。同一個網格，一次畫完 ----------
  const HP_V = `attribute vec4 q;varying vec4 vQ;varying vec3 vD;uniform float uT,uWl,uAz,uO,uWr;void main(){vQ=q;vec3 p=position;
      if(q.x>.5&&q.x<1.5){float d=1.-uv.y;p.y=-.02-d*uWl;p.xz*=1.+.10*sin(d*5.-uT*7.+q.y*6.28*3.)*d-.30*smoothstep(0.,.35,d)+(.30+.22*uAz)*d*uWl;}
      vD=p;vec4 w=modelMatrix*vec4(p+vec3(0.,${K.HY},${K.HZ}),1.);
      if(q.x>1.5&&q.x<2.5){float a=q.y*6.2831853,s=q.z,t=uT*(.5+.4*s),r=.26+t*(.35+.5*s);vec3 c=vec3(sin(a+t*.7)*r,-.35-s*.5+t*(.55-s*.5)+(uv.y-.5)*(.26+.2*s),cos(a+t*.7)*r);c.x+=sin(uv.y*4.+uT*3.+a)*.035;vec4 v=viewMatrix*modelMatrix*vec4(c+vec3(0.,${K.HY},${K.HZ}),1.);v.x+=(uv.x-.5)*.022;vD=c;gl_Position=projectionMatrix*v;}
      else gl_Position=projectionMatrix*viewMatrix*w;vQ.w=uv.y;if(q.x>2.5){float a=q.y*6.2831853,R=.25+uv.y*(.75+.28*uAz)*uWr,y=-.06;if(q.x>3.5){float g=1.-pow(1.-clamp((uO-.10)/.60,0.,1.),2.6);g+=.55*(1.-smoothstep(0.,.10,uO));R=.26+g*(.62+.22*uAz)*uWr+uv.y*.16*uWr+.05*sin(a*5.+uT*5.)*uv.y;y=-.05+uv.y*(.34+.16*uAz)*uWr*(.5+.5*g)*(.75+.25*sin(a*3.+uT*2.));}vD=vec3(sin(a)*R,y,cos(a)*R);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(vD+vec3(0.,${K.HY},${K.HZ}),1.);}}`;
  const HP_F = `varying vec4 vQ;varying vec3 vD;uniform float uT,uR,uRk,uRf,uW,uWk,uWd,uZ,uO,uOk,uWr;uniform vec2 uRc;void main(){vec3 c=vec3(0.);float a=vQ.y;
      if(vQ.x<.5){if(uRk<.002)discard;vec2 n=normalize(vD.xz);float ad=acos(clamp(dot(n,uRc),-1.,1.)),f=uR*mix(7.,24.,uRf),w=pn(a,40.,uR*9.)*.6+.4*pn(a,90.,uR*14.),in_=smoothstep(.245,.225,length(vD.xz))*.6+.4;
        float I=exp(-pow((ad-f)/mix(.22,.5,uRf),2.))*mix(1.2,1.8,uRf)+exp(-ad*mix(4.5,.4,uRf))*step(ad,f+.2)*(.6+.8*w)*(.6+.4*sin(ad*34.-uR*70.));I*=uRk*in_*smoothstep(mix(.24,.55,uRf),0.,uR);c=deep(ramp(.15+.5*ad/3.14+.3*(w-.5)+.25*uRf*sin(a*12.566)))*min(I,1.3)*mix(3.,1.7,uRf);}
      else if(vQ.x<1.5){if(uWk<.002)discard;float d=1.-vQ.w,t=uW,fr=t*mix(6.5,3.2,uZ),n=pn(a,22.,d*1.6-t*4.5),h=pn(a,70.,d*1.3-t*6.),g=pn(a+.3,7.,t*1.2+d*.5);
        float th=smoothstep(.34,.82,n*.45+h*.35+g*.3);float I=smoothstep(fr,fr-.22,d)*(th*1.5+.06)*pow(1.-d,.9)*(.45+.9*g)*smoothstep(0.,.16,d)+exp(-abs(d-fr)*10.)*th*(1.-d)*.8;
        I*=uWk*smoothstep(uWd,uWd*.45,t)*smoothstep(0.,.05,t);c=deep(ramp(.95-d*.9+.45*(g-.5)))*I*1.15;}
      else if(vQ.x>3.5){if(uOk<.002||uWr<1.)discard;float y=vQ.w,n=pn(a,14.,uO*2.6+y*.4)*.6+.4*pn(a,34.,uO*3.4),f=pn(a,96.,uO*4.+y*.7),th=smoothstep(.30,.80,n*.6+f*.4);float I=(exp(-y*16.)*1.1+th*1.5*pow(1.-y,1.5)+.10*(1.-y))*smoothstep(0.,.03,y)*uOk*smoothstep(0.,.06,uO)*(1.+1.1*exp(-pow((uO-.14)*14.,2.)))*pow(smoothstep(.75,.16,uO),1.4);c=deep(ramp(.02+.96*y+.35*(n-.5)))*I*2.6;}
      else if(vQ.x>2.5){if(uOk<.002)discard;float x=vQ.w,g=1.-pow(1.-min(uO/.75,1.),2.2),n=pn(a,9.,uO*2.)*.6+.4*pn(a,30.,uO*3.),I=(exp(-abs(x-g*.95)*mix(30.,13.,g))*(.5+.9*n)+exp(-abs(x-g*.6)*22.)*.4)*uOk*smoothstep(.75,.25,uO)*smoothstep(1.,.85,x);c=deep(ramp(.04+.6*x+.3*(n-.5)))*I*3.4;}
      else{if(uZ<.5)discard;float s=vQ.z,t=uW;float y=vQ.w;c=deep(ramp(s))*sin(y*3.14159)*smoothstep(.15,.45,t)*smoothstep(uWd,uWd*.5,t)*uWk*1.5;}
      gl_FragColor=vec4(c,min(dot(c,vec3(.26)),.7));#OUT}`;
  const hoopGeo = () => { const P = [], U = [], Q = [], I = []; let k = 0; const add = (g, f) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); U.push(u.getX(i), u.getY(i)); Q.push(...f(u.getX(i)), 0); } for (const i of g.index.array) I.push(i + k); k += p.count; g.dispose(); };
    add(new THREE.TorusGeometry(K.RR, .019, 6, 72).rotateX(Math.PI / 2), u => [0, u, 0]); add(new THREE.CylinderGeometry(K.RR + .012, K.RR + .012, 1, 48, 14, true), u => [1, u, 0]); for (let i = 0; i < 14; i++) add(new THREE.PlaneGeometry(1, 1, 1, 8), () => [2, (i + .5) / 14, (i * .618) % 1]);
    add(new THREE.PlaneGeometry(1, 1, 48, 10), u => [3, u, 0]); add(new THREE.PlaneGeometry(1, 1, 60, 6), u => [4, u, 0]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I); return g; };

  const P2 = new V3();
  class Fx {
    constructor(st) {
      this.st = st; const C = { value: AURORA.PRE.opal.c.map(AURORA.lin) }; N.uC.value = C.value; this.rb = new Ribbon(st.scene, C); this.du = new Dust(st.scene, C); this.lc = [C.value[2], C.value[4]];
      this.f = { uC: C, uT: { value: 0 }, uS: { value: .8 }, uQ: { value: Array.from({ length: FN }, () => new THREE.Vector4(0, 0, 1, 0)) } }; this.fi = 0; this.fm = new THREE.Mesh(floorGeo(), mk(this.f, FL_V, FL_F)); this.h = { uC: C, uT: { value: 0 }, uR: { value: 9 }, uRk: { value: 0 }, uRf: { value: 0 }, uRc: { value: new THREE.Vector2(0, 1) }, uW: { value: 9 }, uWk: { value: 0 }, uWl: { value: 1 }, uWd: { value: 1 }, uZ: { value: 0 }, uO: { value: 9 }, uOk: { value: 0 }, uAz: { value: 1 }, uWr: { value: 1 } }; this.hm = new THREE.Mesh(hoopGeo(), mk(this.h, HP_V, HP_F)); this.hm.matrixAutoUpdate = false;
      for (const m of [this.fm, this.hm]) { m.frustumCulled = false; m.renderOrder = m === this.fm ? 2 : 5; m.visible = false; st.scene.add(m); } this.p = new V3(); this.v = new V3(); this.o = new V3(); this.clear();
    }
    clear() { const u = G.opal.u; this.rb.clear(); this.fm.visible = this.hm.visible = false; this.du.clear(); G.U.uAuC.value.setRGB(0, 0, 0); this.lk = this.L = this.kk = this.em = 0; this.pf = 0; this.a = 1; this.f.uQ.value.forEach(q => q.set(0, 0, 1, 0)); this.h.uOk.value = this.h.uRk.value = this.h.uWk.value = N.uAk.value = 0; this.h.uR.value = this.h.uW.value = N.uAt.value = 9; this.ga = this.gv = this.hk = 0; this.ct = this.sk = 0; this.sh = 0; this.has = false; this.win = null; this.dv = 0; this.v.set(0, 0, 0); u.uHk.value = u.uGa.value = 0; u.uVl.value.set(0, 0, 0); u.uRp.value.set(9, 0); }
    // 真正的比賽事件。b 是球，M 只拿來讀
    event(e, M, on, calm) {
      const b = M.ball, u = G.opal.u, q = calm ? .5 : 1;
      if (e.k === 'score') this.win = on ? { t: M.t, w: M.p[e.p].team, z: M.clock < 4 || M.time < 3 || !!M.sudden } : null;
      if (e.k === 'over') { if (this.win && this.win.w === e.win && this.win.z && M.t - this.win.t < 4) { this.fall(1.7, 2.4, 1.25 * q, 1); this.win = null; return true; } this.win = null; return; }
      if (!on) return; const a = hyp(b.x, b.z - K.HZ), ax = a > .02 ? b.x / a : 0, az = a > .02 ? (b.z - K.HZ) / a : 1;
      switch (e.k) {
        case 'bounce': { const held = b.mode === 'held', v = cl(Math.max(this.dv, held ? 0 : (e.v || 0) * 6) / 6, .3, 1), x = held ? b.x : e.x, z = held ? b.z : e.z; this.fi = (this.fi + 1) % FN; this.f.uQ.value[this.fi].set(x, z, 0, (.55 + .45 * v) * q); this.hk = Math.max(this.hk, .55 + .45 * v); this.hd = 0; this.lk = Math.max(this.lk, .5 * v); if (!calm) { const h = hyp(this.v.x, this.v.z) || 1; this.du.burst(G.q.low ? 4 : 5 + 5 * v | 0, x, .06, z, this.v.x / h * .3, 1.1, this.v.z / h * .3, .95, 1.1 + 1.1 * v, .5, .045, .06); } break; }
        case 'cross': this.ct = .34; break;
        case 'shot': case 'layup': this.pf = e.gold || e.q === 0 ? 1 : 0; this.gv = -7.5; this.rb.n = 0; this.hk = 1; this.lk = (this.pf ? 2 : 1.2) * q; if (!calm) this.du.burst(this.pf ? 16 : 4, b.x, b.y - .06, b.z, 0, .2, 0, 1, this.pf ? 1.5 : .9, this.pf ? .55 : .4, this.pf ? .062 : .036, .07, this.pf ? .9 : 0, this.pf ? .1 : .6); break;
        case 'pass': this.rb.n = 0; this.lk = .8 * q; this.hk = Math.max(this.hk, .6); break;
        case 'rim': case 'board': { const rim = e.k === 'rim', d = u.uHd.value, ev = e.v || .5; if (rim) d.set(ax * K.RR - b.x, K.HY - b.y, K.HZ + az * K.RR - b.z).normalize(); else d.set(0, 0, -1); this.hd = .22; u.uRp.value.set(0, (.05 + .07 * ev) * q); this.hk = Math.max(this.hk, .8); this.lk = (.7 + .5 * ev) * q; if (rim) this.rim(ax, az, (.9 + .6 * ev) * q, 0); if (rim) this.wave(.45 * ev * q); if (!calm) this.du.burst(8 + 8 * ev | 0, b.x + d.x * K.BR, b.y + d.y * K.BR, b.z + d.z * K.BR, -d.x, -d.y * .6 + .25, -d.z, .38, 1.8 + 1.8 * ev, .42, .055, .02, .1, .55); break; }
        case 'swish': this.net(ax, az, e.clean ? 1.5 : .7, e.clean ? 1.15 : .55, e.clean ? .5 : 0); this.hk = 1; this.lk = (e.clean ? 1.8 : 1) * q; this.wave((e.clean ? 1.1 : .6) * q, e.clean ? 1.1 : .8); if (e.clean) this.fall(1.05, 1.1, 1.5 * q, 0); /* 光從網底往下流 */ if (!calm) this.du.burst(e.clean ? 18 : 8, 0, K.HY - .28, K.HZ, 0, -.55, 0, .5, 1, 1, .042, .15); break;
        case 'dunk': this.rim(ax, az, 1.25 * q, 1); this.fall(1.6, 1, 1.9 * q, 0); this.net(ax, az, 1.3, .9, 1); this.hk = 1; this.lk = 2 * q; this.wave(1.9 * q, 1.75); if (!calm) this.du.burst(46, 0, K.HY - .05, K.HZ, 0, .05, 0, 1, 3, .7, .062, .22, .35, .65); break;
      }
    }
    wave(k, r = .7) { this.h.uWr.value = Math.min(r, 1.55); this.h.uO.value = 0; this.h.uOk.value = k * .5; }
    rim(x, z, k, f) { const h = this.h; h.uR.value = 0; h.uRk.value = k * .6; h.uRf.value = f; h.uRc.value.set(x, z); }
    net(x, z, k, T, f) { N.uAt.value = 0; N.uAk.value = k * .65; N.uAd.value = T; N.uAf.value = f; N.uAc.value.set(x, z); }
    fall(L, T, k, z) { const h = this.h; h.uW.value = 0; h.uWl.value = L; h.uWd.value = T; h.uWk.value = k * .6; h.uZ.value = z; if (z) { this.rim(0, 1, 1.2, 1); this.net(0, 1, 1.3, 1.5, 1); this.wave(1.4, 2.1); this.du.burst(60, 0, K.HY - .2, K.HZ, 0, .15, 0, 1, 1.8, 1.8, .05, .25); } }
    step(dt, M, b, on, ve, calm) {
      const u = G.opal.u, p = this.p, T = this.h.uT.value += dt; this.f.uT.value = this.rb.u.uT.value = this.du.u.uT.value = T; const x = b.x, y = b.y, z = b.z;
      if (dt > 0) { if (this.has) { const o = this.o, vx = (x - p.x) / dt, vy = (y - p.y) / dt, vz = (z - p.z) / dt, k = 1 - Math.exp(-dt * 22); if (hyp(vx, vy, vz) > 40) this.v.set(0, 0, 0); else { o.set(vx, vy, vz); this.v.lerp(o, k); } if (vy < -.5) this.dv = -vy; else if (vy > .5) this.dv *= Math.exp(-dt * 12); } p.set(x, y, z); this.has = true; }
      const v = this.v, sp = v.length(), hz = hyp(v.x, v.z);
      // 收束和舒展：只看「正在投籃」，固定 0.22 秒收完就不再變，看不出時機
      const w = b.mode === 'held' && b.owner && (b.owner.st === 'shoot' || b.owner.st === 'fin'); if (w) { this.ga += (1 - this.ga) * (1 - Math.exp(-dt * 14)); this.gv = 0; } else { this.gv += (-this.ga * 150 - this.gv * 13) * dt; this.ga = cl(this.ga + this.gv * dt, -.6, 1); if (Math.abs(this.ga) < .004 && Math.abs(this.gv) < .05) this.ga = this.gv = 0; }
      // 接觸能量：下墜接近地板先往下集中，碰到後很快散掉
      this.hd = Math.max(0, (this.hd || 0) - dt); if (!this.hd) u.uHd.value.set(0, -1, 0); const near = b.mode !== 'shot' && b.mode !== 'net' && v.y < -.8 ? sm(.5, .13, y) * .75 : 0; this.hk = Math.max(near, this.hk * Math.exp(-dt * 11)); if (this.hk < .004) this.hk = 0;
      // 變向：球真的橫著快移才拉伸
      this.ct = Math.max(0, this.ct - dt); const cr = this.ct > 0 && b.mode === 'held' ? sm(1.1, 3.4, hz) * Math.min(1, this.ct * 9) : 0; this.sk += (cr - this.sk) * (1 - Math.exp(-dt * (cr > this.sk ? 26 : 12))); const fly = b.mode === 'shot' && !b.rim;
      const kq = calm ? .5 : 1, L = sp > .1 ? (this.sk * .30 + (fly ? .10 : 0)) * kq / sp : 0; if (on) { u.uVl.value.set(-v.x * L, -v.y * L, -v.z * L); u.uHk.value = this.hk; u.uGa.value = this.ga; const r = u.uRp.value; if (r.y > 0) { r.x += dt; r.y *= Math.exp(-dt * 9); if (r.y < .001) r.set(9, 0); } } else { u.uVl.value.set(0, 0, 0); u.uHk.value = u.uGa.value = 0; u.uRp.value.set(9, 0); }
      // 球在畫面上多大（半徑佔半個畫面高的比例）。手機平常約 .025，目標是看起來像 .05
      const R = this.rb, cam = this.st.cam, th = Math.tan(cam.fov * Math.PI / 360), D = Math.max(.6, hyp(x - cam.position.x, y - cam.position.y, z - cam.position.z)), a = this.a = cl(.058 / (K.BR / (D * th)), 1, 2.6); this.du.u.uPx.value = this.st.H * .5 / th * Math.min(1.7, a);
      // 長度（公尺）和濃度跟著球的狀態走：運球 .15～.35、傳球 .6～1.2、投籃 1.2～2.2
      const f = sm(2.5, 9, sp), md = b.mode, near2 = md === 'shot' && hyp(x, z - K.HZ) < .9 && y < K.HY + .1; let tl = 0, tk = 0, ha = .46 + .08 * Math.sin(T * 1.57); if (md === 'shot' && !b.rim) { tl = 1.2 + f + (this.pf ? .25 : 0); tk = near2 ? .7 : 1; ha = this.pf ? 1.25 : .85; } else if (md === 'pass') { tl = .6 + .6 * sm(5, 13, sp); tk = .95; ha = .8; } else if (md === 'held') { tl = .15 + .2 * sm(1, 6, sp) + .25 * this.sk; tk = b.owner && b.owner.st === 'shoot' ? 0 : .62 * sm(1.2, 4, sp) + .3 * this.sk; ha += .22 * this.sk + .3 * this.hk + .4 * Math.max(0, this.ga); } else { tl = .35 + .5 * f; tk = .6 * sm(1.5, 5, sp); ha = .5 + .3 * this.hk; }
      if (tl > .5 && sp > 1) { /* 往鏡頭深處飛會縮短：依投影補長一點 */ const ex = x - cam.position.x, ey = y - cam.position.y, ez = z - cam.position.z, c = (ex * v.x + ey * v.y + ez * v.z) / (hyp(ex, ey, ez) * sp || 1); tl = Math.min(md === 'pass' ? 1.4 : 2.4, tl / Math.max(.6, Math.sqrt(1 - Math.min(.99, c * c)))); }
      if (dt > 0) { this.L += (tl - this.L) * (1 - Math.exp(-dt * (tl > this.L ? 14 : 5))); this.kk += (tk - this.kk) * (1 - Math.exp(-dt * (tk > this.kk ? 18 : 6))); this.ha = (this.ha || 0) + (ha - (this.ha || 0)) * (1 - Math.exp(-dt * 10)); R.push(x, y, z); }
      R.rad = K.BR * (md === 'held' ? .60 : .95); const k = on ? this.kk * kq : 0, ln = R.put(cam, k > .02 ? this.L * (.85 + .15 * a) : 0, K.BR * (.50 + .42 * a) * (md === 'held' ? .75 : .95)), hr = 1 + .75 * a; R.halo(cam, x, y, z, K.BR * hr); R.m.visible = !!on; R.u.uK.value = k; R.u.uL.value = Math.max(.2, ln * 2.6); R.u.uX.value += ((this.pf && md === 'shot' ? 1 : 0) - R.u.uX.value) * .2; R.u.uHa.value = on ? this.ha * kq * (.55 + .45 * a) : 0; R.u.uHr.value = hr; R.u.uFa.value = sm(1.1, 2.2, a); /* 球在畫面上越小，薄紗越紮實 */
      // 飛行時沿路留下星塵，照距離放，不管每秒幾格都一樣密
      if (dt > 0 && on && !calm && (md === 'shot' && !b.rim || md === 'pass') && sp > 2) { this.em += sp * dt * (this.pf && md === 'shot' ? 8 : md === 'pass' ? 1.5 : 4); while (this.em > 1) { this.em--; const g = Math.min(1, this.du.rnd()) * dt; this.du.burst(1, x - v.x * g, y - v.y * g, z - v.z * g, v.x / sp * .3, v.y / sp * .3, v.z / sp * .3, .35, .8, .75, .036, .07); } } this.du.m.visible = this.du.end > T;
      // 照到周圍：手、球員、地板、籃網都會染到一點
      if (dt > 0) this.lk *= Math.exp(-dt * 5); const lu = G.U, lk = on ? ((md === 'held' ? .16 : .22) + this.lk * .45) * kq * (G.q.low ? .7 : 1) : 0; lu.uAuP.value.set(x, y, z); lu.uAuC.value.copy(this.lc[0]).lerp(this.lc[1], .28 + .3 * sm(1.5, 3, y)).multiplyScalar(lk);
      // 球飛到計分板後面時，計分板變半透明，三分球的最高點才看得到
      { P2.set(x, y, z).project(cam); const c = !!(on && md === 'shot' && P2.y > .6 && Math.abs(P2.x) < .5); if (c !== this.bd) { this.bd = c; const e = document.getElementById('board'); if (e) e.style.opacity = c ? .14 : ''; } }
      // 地板
      { let any = false; for (const q of this.f.uQ.value) { if (q.z < 1) { q.z = Math.min(1, q.z + dt / .62); if (q.z < 1) any = true; } } this.fm.visible = any; this.f.uS.value = .62 + .24 * a; }
      // 籃框、光幕、籃網
      const H = this.h; H.uR.value += dt; H.uW.value += dt; N.uAt.value += dt; H.uAz.value = a; H.uO.value += dt; if (H.uO.value > .75) H.uOk.value = 0; if (H.uR.value > .6) H.uRk.value = 0; if (H.uW.value > H.uWd.value) H.uWk.value = 0; if (N.uAt.value > N.uAd.value) N.uAk.value = 0; const hv = H.uRk.value > 0 || H.uWk.value > 0 || H.uOk.value > 0; this.hm.visible = hv; if (hv && ve && ve.hp) { ve.hp.updateMatrixWorld(); this.hm.matrix.copy(ve.hp.matrixWorld); this.hm.matrixWorldNeedsUpdate = true; }
    }
  }
  // 極光球在場時，籃框旁邊原本的火花、圈圈先不放，免得蓋掉光絲；腳下的圈和彩帶照舊
  let fx = null; G.opalFx = { get fx() { return fx; }, on(st) { return fx = fx || new Fx(st); }, clear() { if (fx) fx.clear(); }, quiet(st) { return st.oq = st.oq || { puff() { }, pillar() { }, ring: (x, y, ...a) => { if (y < .1) st.ring(x, y, ...a); }, confetti: (...a) => st.confetti(...a), set flash(v) { st.flash = v * .5; }, set party(v) { st.party = v; }, get time() { return st.time; } }; } };
}
