// Products orbs as metaballs: one shader, spheres fuse into one surface when they meet
(() => {
const FS = "precision highp float;\nuniform vec4 uB[5];\nuniform float uS[5];\nuniform vec3 uC0[5],uC1[5],uC2[5],uC3[5],uAc[5];\nuniform float uTime,uPx;\nuniform vec3 uL;\nuniform float uWrap,uHard,uGamma,uMid,uScale,uWarp,uDetail,uStretch,uTilt,uContrast,uPatLit,uLineFreq,uLineSharp,uAccAmt,uGrain,uSpin,uFlow;\nvec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}\nvec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}\nvec4 perm(vec4 x){return mod289(((x*34.)+1.)*x);}\nvec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}\nfloat snoise(vec3 v){\n  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);\n  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);\n  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);\n  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;\n  i=mod289(i);\n  vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));\n  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;\n  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);\n  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);\n  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);\n  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));\n  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;\n  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);\n  vec4 nr=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=nr.x;p1*=nr.y;p2*=nr.z;p3*=nr.w;\n  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;\n  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));\n}\nfloat fbm(vec3 p,float oct){\n  float s=0.,a=.5,n=0.;\n  for(int i=0;i<8;i++){ if(float(i)>=oct)break; s+=a*snoise(p);n+=a;p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}\n  return s/n;\n}\nfloat hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nvec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}\nmat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}\nmat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}\n\n\nfloat field(vec2 p,float z){float F=0.;for(int i=0;i<5;i++){vec4 b=uB[i];if(b.z<.5)continue;vec2 d=p-b.xy;F+=b.z*b.z/(dot(d,d)+z*z+1.);}return F;}\nvoid main(){\n  vec2 p=gl_FragCoord.xy;\n  float F0=field(p,0.);\n  vec2 g2=vec2(0.);for(int i=0;i<5;i++){vec4 b=uB[i];if(b.z<.5)continue;vec2 d=p-b.xy;float q=dot(d,d)+1.;g2+=-2.*b.z*b.z/(q*q)*d;}\n  float a=clamp((F0-1.)/max(length(g2),1e-5)+.5,0.,1.);\n  if(a<=0.){gl_FragColor=vec4(0.);return;}\n  float lo=0.,hi=0.;for(int i=0;i<5;i++)hi=max(hi,uB[i].z);\n  for(int k=0;k<14;k++){float m=.5*(lo+hi);if(field(p,m)>1.)lo=m;else hi=m;}\n  float z=lo;\n  vec3 g=vec3(0.);float W=0.;vec3 c0=vec3(0.),c1=c0,c2=c0,c3=c0,ac=c0;float dim=0.,seed=0.;\n  for(int i=0;i<5;i++){vec4 b=uB[i];if(b.z<.5)continue;vec2 d=p-b.xy;float q=dot(d,d)+z*z+1.;float w=b.z*b.z/q;\n    g+=-2.*b.z*b.z/(q*q)*vec3(d,z);w=w*w;W+=w;c0+=uC0[i]*w;c1+=uC1[i]*w;c2+=uC2[i]*w;c3+=uC3[i]*w;ac+=uAc[i]*w;dim+=b.w*w;seed+=uS[i]*w;}\n  c0/=W;c1/=W;c2/=W;c3/=W;ac/=W;dim/=W;seed/=W;\n  vec3 n=normalize(-g);\n  float dl=dot(n,uL);float dd=clamp((dl+uWrap)/(1.+uWrap),0.,1.);dd=pow(dd,uHard);\n  vec3 q=rotY(uTime*uSpin)*(rotZ(uTilt)*n);q.y*=uStretch;\n  vec3 pp=q*uScale+vec3(1.31,.73,2.17)*(3.+seed*7.);\n  float tt=uTime*uFlow;\n  vec3 w3=vec3(fbm(pp+vec3(0.,0.,tt),3.),fbm(pp+vec3(5.2,1.3,2.8)-tt,3.),fbm(pp+vec3(1.7,9.2,-.5*tt),3.));\n  float f=fbm(pp+uWarp*w3+vec3(0.,0.,.3*tt),uDetail);\n  float pat=f*.5+.5;\n  float t=dd+(pat-.5)*uContrast*mix(1.,dd,uPatLit);t=clamp(t,0.,1.);t=pow(t,uGamma);\n  float m=uMid;vec3 col=mix(c3,c2,smoothstep(0.,m,t));col=mix(col,c1,smoothstep(m,mix(m,1.,.6),t));col=mix(col,c0,smoothstep(mix(m,1.,.55),1.,t));\n  float ln=pow(.5+.5*sin((f+.5*w3.x)*uLineFreq),uLineSharp);col=mix(col,ac,clamp(ln*uAccAmt*smoothstep(0.,.6,dd),0.,1.));\n  col*=dim;\n  col*=mix(.05,1.,smoothstep(-.5,.5,dl));\n  col+=(hash(p+fract(uTime*7.)*91.)-.5)*uGrain;\n  col=max(col,0.);\n  gl_FragColor=vec4(col*a,a);\n}\n";
const BASE = {lAng:125,lEl:-5,wrap:.35,hard:2.2,gamma:1,mid:.4,scale:.35,warp:1.3,detail:3,stretch:3.2,tilt:-15,contrast:.2,patLit:.5,seed:1,
 lineFreq:9,lineSharp:10,accAmt:.035,rimAmt:0,rimPow:4,specks:0,speckSize:1,speckAmt:.5,grain:.014,edge:.05,radius:.6616,spin:.03,flow:.04,
 c0:'#a6f0cf',c1:'#2fa576',c2:'#06492f',c3:'#000302',acc:'#c9f5e2',rimC:'#000000'};
const P = o => Object.assign({}, BASE, o);
const PRESETS = [
 P({lAng:138,lEl:22,c0:'#8ff0c6',c1:'#2a9f73',c2:'#05472d',c3:'#000201',acc:'#bff2db',seed:3}),
 P({lAng:140,lEl:22,c0:'#9ff0ff',c1:'#2f8fab',c2:'#03394a',c3:'#000304',acc:'#c8f3ff',tilt:-30,seed:11,warp:2}),
 P({lAng:85,lEl:5,wrap:.45,hard:1.9,gamma:.75,c0:'#e8fff2',c1:'#a8e3c4',c2:'#22b06a',c3:'#000f07',acc:'#f2d9e6',accAmt:.25,lineFreq:8,lineSharp:12,contrast:.45,warp:1.8,scale:.4,tilt:-20,seed:27,mid:.38}),
 P({lAng:165,lEl:15,wrap:.6,hard:1.6,c0:'#c4e0f5',c1:'#5b7f9c',c2:'#0d2f4c',c3:'#001729',acc:'#b5d4ec',rimAmt:.35,rimPow:5,rimC:'#3a6a96',seed:41,tilt:-25}),
 P({lAng:145,lEl:20,c0:'#d3ecc7',c1:'#6e8f66',c2:'#173612',c3:'#020a00',acc:'#e0f2d6',stretch:3,tilt:-5,seed:55}),
 P({lAng:50,lEl:20,wrap:.9,hard:1.2,gamma:.85,c0:'#eef7ff',c1:'#93bfe8',c2:'#3a6995',c3:'#022649',acc:'#e3f1ff',accAmt:.2,lineFreq:12,lineSharp:6,tilt:-32,stretch:4.5,specks:.12,speckSize:1,speckAmt:.45,seed:63}),
 P({lAng:125,lEl:25,c0:'#a2dcd3',c1:'#3c8a82',c2:'#08403b',c3:'#000605',acc:'#b5e6de',seed:71,tilt:-10,warp:2.2}),
 P({lAng:175,lEl:10,wrap:.3,hard:1.3,c0:'#a8cff5',c1:'#4f80b3',c2:'#16283a',c3:'#010304',acc:'#c0dcf8',rimAmt:.25,rimPow:6,rimC:'#5d6f84',seed:83,tilt:-40,warp:2.4}),
 P({lAng:85,lEl:5,wrap:.45,hard:1.9,gamma:.75,mid:.38,scale:.4,warp:1.8,detail:3,stretch:3.2,tilt:-20,contrast:.45,patLit:.5,seed:27,lineFreq:8,lineSharp:12,accAmt:.25,c0:'#e8fff2',c1:'#daa3ff',c2:'#2145b0',c3:'#000f07',acc:'#f2d9ef'})
];
const host = document.querySelector('.products .orbs');
if (!host) return;
const cv = document.createElement('canvas'); cv.className = 'orbs-gl';
const gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false });
if (!gl) return;
const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
const prog = gl.createProgram();
gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
gl.useProgram(prog);
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const U = {}; const un = n => U[n] || (U[n] = gl.getUniformLocation(prog, n));
const hex = h => [1,3,5].map(i => parseInt(h.substr(i, 2), 16) / 255);
host.append(cv); host.classList.add('is-gl');
const label = document.createElement('span'); label.className = 'orbs-label'; host.append(label);
const NAMES = ['HyNOx', 'HIP', 'Multi-Mode'], PM = [1, 0, 8];
const S0 = P(PRESETS[0]);
// shared surface params
const setShared = () => {
  ['wrap','hard','gamma','mid','scale','warp','detail','stretch','contrast','patLit','lineFreq','lineSharp','accAmt','grain','spin','flow'].forEach(k => gl.uniform1f(un('u' + k[0].toUpperCase() + k.slice(1)), S0[k]));
  gl.uniform1f(un('uTilt'), S0.tilt * Math.PI / 180);
  const a = S0.lAng * Math.PI / 180, e = S0.lEl * Math.PI / 180;
  gl.uniform3f(un('uL'), Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e));
};
setShared();
// 6 balls on a ring of slots; slot 0 = centre, ±1 = sides, ±2.. hidden
const N = 6; let k = 0;
const balls = [...Array(N)].map((_, j) => { const pr = P(PRESETS[PM[j % 3]]); return { j, prod: j % 3, s: 0, from: 0, to: 0, pr }; });
const slotOf = j => { const d = ((j - k) % N + N) % N; return d <= 2 ? d : d - N; };
balls.forEach(b => { b.s = b.from = b.to = slotOf(b.j); });
// colours: arrays of 5 visible balls max
const geo = s => { const a = Math.abs(s), sg = Math.sign(s);
  const x = sg * Math.pow(Math.min(a, 1), 2.2) + sg * Math.max(0, a - 1) * .45; // eased: halfway slots sit close to centre -> fusion
  const r = a <= 1 ? 1 - .5 * a : Math.max(0, .5 - .5 * (a - 1) / .4);
  const dim = a <= 1 ? 1 - .3 * a : .7;
  return { x, r, dim }; };
let t0 = 0, dur = 1000, anim = false;
const easeIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const setLabel = i => { label.classList.add('is-swap'); setTimeout(() => { label.textContent = NAMES[i]; label.classList.remove('is-swap'); }, 300); };
label.textContent = NAMES[0];
window.ISPOrbs = {
  go(delta, i) {
    k += delta;
    balls.forEach(b => { b.from = b.s; let tg = slotOf(b.j); if (Math.abs(tg - b.from) > 3) b.from += Math.sign(tg - b.from) * N; b.to = tg; });
    t0 = performance.now(); anim = true; setLabel(i);
  }
};
let W = 0, H = 0;
const size = () => { const z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1, dpr = Math.min(devicePixelRatio || 1, 1.5);
  const w = Math.round(cv.offsetWidth * z * dpr), h = Math.round(cv.offsetHeight * z * dpr);
  if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; gl.viewport(0, 0, W, H); } };
const dxPx = () => (parseFloat(getComputedStyle(host).getPropertyValue('--dx')) || 287.5) / cv.offsetWidth * W;
const hostR = () => host.offsetHeight / cv.offsetHeight * H / 2 * .98;
const B = new Float32Array(20), SD = new Float32Array(5), C = { c0: new Float32Array(15), c1: new Float32Array(15), c2: new Float32Array(15), c3: new Float32Array(15), acc: new Float32Array(15) };
const render = now => {
  size(); if (!W) return;
  if (anim) { const x = Math.min(1, (now - t0) / dur), e = easeIO(x); balls.forEach(b => { b.s = b.from + (b.to - b.from) * e; }); if (x >= 1) { anim = false; balls.forEach(b => { b.s = b.to; }); } }
  const R = hostR(), dx = Math.max(dxPx(), R * 2.45);
  const vis = balls.map(b => ({ b, g: geo(b.s) })).filter(o => o.g.r > .01).sort((a, b) => b.g.r - a.g.r).slice(0, 5);
  B.fill(0); SD.fill(0); for (const k2 in C) C[k2].fill(0);
  vis.forEach((o, i) => { SD[i] = o.b.j * .37; B.set([W / 2 + o.g.x * dx, H / 2, o.g.r * R, o.g.dim], i * 4); ['c0','c1','c2','c3','acc'].forEach(c => C[c].set(hex(o.b.pr[c]), i * 3)); });
  gl.uniform4fv(un('uB'), B); gl.uniform1fv(un('uS'), SD); gl.uniform3fv(un('uC0'), C.c0); gl.uniform3fv(un('uC1'), C.c1); gl.uniform3fv(un('uC2'), C.c2); gl.uniform3fv(un('uC3'), C.c3); gl.uniform3fv(un('uAc'), C.acc);
  gl.uniform1f(un('uTime'), now / 1000);
  gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
};
let visible = false, last = 0;
new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '200px 0px' }).observe(host);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
render(0);
const loop = now => { requestAnimationFrame(loop); if (!visible || document.hidden) return; if (!anim && (reduce || now - last < 33)) return; last = now; render(now); };
requestAnimationFrame(loop);
addEventListener('resize', () => render(performance.now()));
})();
