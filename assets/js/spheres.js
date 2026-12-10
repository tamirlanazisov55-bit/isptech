// Procedural spheres (shader + presets from /planets editor). One shared WebGL context renders into 2D canvases.
(() => {
const FS = "precision highp float;\nuniform vec4 uVP;       // viewport x,y,w,h in px\nuniform float uTime;\nuniform vec3 uC0,uC1,uC2,uC3,uAcc,uRimC;\nuniform vec3 uL;\nuniform float uWrap,uHard,uGamma,uMid;\nuniform float uScale,uWarp,uDetail,uStretch,uTilt,uContrast,uPatLit,uSeed;\nuniform float uLineFreq,uLineSharp,uAccAmt;\nuniform float uRimAmt,uRimPow;\nuniform float uSpecks,uSpeckSize,uSpeckAmt;\nuniform float uGrain,uSpin,uFlow,uRadius,uEdge;\n\nvec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}\nvec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}\nvec4 perm(vec4 x){return mod289(((x*34.)+1.)*x);}\nvec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}\nfloat snoise(vec3 v){\n  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);\n  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);\n  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);\n  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;\n  i=mod289(i);\n  vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));\n  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;\n  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);\n  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);\n  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);\n  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));\n  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;\n  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);\n  vec4 nr=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=nr.x;p1*=nr.y;p2*=nr.z;p3*=nr.w;\n  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;\n  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));\n}\nfloat fbm(vec3 p,float oct){\n  float s=0.,a=.5,n=0.;\n  for(int i=0;i<8;i++){ if(float(i)>=oct)break; s+=a*snoise(p);n+=a;p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}\n  return s/n;\n}\nfloat hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nvec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}\nmat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}\nmat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}\n\nvec3 ramp(float t){\n  float m=uMid;\n  vec3 c=mix(uC3,uC2,smoothstep(0.,m,t));\n  c=mix(c,uC1,smoothstep(m,mix(m,1.,.6),t));\n  return mix(c,uC0,smoothstep(mix(m,1.,.55),1.,t));\n}\n\nvoid main(){\n  vec2 uv=(gl_FragCoord.xy-uVP.xy)/uVP.zw*2.-1.;\n  uv/=uRadius;\n  float r=length(uv);\n  float px=2./(uVP.z*uRadius);\n  float a=1.-smoothstep(1.-px*(1.+uEdge*20.),1.,r);\n  if(a<=0.){gl_FragColor=vec4(0.);return;}\n  vec3 n=vec3(uv,sqrt(max(0.,1.-r*r)));\n\n  // lighting\n  float dl=dot(n,uL);\n  float d=clamp((dl+uWrap)/(1.+uWrap),0.,1.);\n  d=pow(d,uHard);\n\n  // surface pattern on rotating sphere\n  vec3 q=rotY(uTime*uSpin)*(rotZ(uTilt)*n);\n  q.y*=uStretch;\n  vec3 pp=q*uScale+uSeed*vec3(1.31,.73,2.17);\n  float tt=uTime*uFlow;\n  vec3 w=vec3(fbm(pp+vec3(0.,0.,tt),3.),fbm(pp+vec3(5.2,1.3,2.8)-tt,3.),fbm(pp+vec3(1.7,9.2,-.5*tt),3.));\n  float f=fbm(pp+uWarp*w+vec3(.0,.0,.3*tt),uDetail);\n  float pat=f*.5+.5;\n\n  float t=d+(pat-.5)*uContrast*mix(1.,d,uPatLit);\n  t=clamp(t,0.,1.);\n  t=pow(t,uGamma);\n  vec3 col=ramp(t);\n\n  // thin marbled lines\n  float ln=pow(.5+.5*sin((f+.5*w.x)*uLineFreq),uLineSharp);\n  col=mix(col,uAcc,clamp(ln*uAccAmt*smoothstep(0.,.6,d),0.,1.));\n\n  // particles\n  if(uSpecks>0.){\n    vec3 g=q*14./max(uSpeckSize,.2)+uSeed;\n    vec3 id=floor(g),fr=fract(g)-.5;\n    vec3 h=hash3(id+17.);\n    if(h.x<uSpecks){\n      vec3 o=(hash3(id+3.)-.5)*.5;\n      float rr=.08+.17*h.y;\n      float s=smoothstep(rr,rr*.2,length(fr-o));\n      col+=uC0*s*uSpeckAmt*(.35+.65*d)*(.4+.6*h.z);\n    }\n  }\n\n  // rim\n  float fr2=pow(1.-n.z,uRimPow);\n  col+=uRimC*fr2*uRimAmt;\n\n  // grain\n  col+=(hash(gl_FragCoord.xy+fract(uTime*7.)*91.)-.5)*uGrain;\n  col=max(col,0.);\n  gl_FragColor=vec4(col*a,a);\n}";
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
const MAP = {wrap:'uWrap',hard:'uHard',gamma:'uGamma',mid:'uMid',scale:'uScale',warp:'uWarp',detail:'uDetail',stretch:'uStretch',contrast:'uContrast',patLit:'uPatLit',seed:'uSeed',lineFreq:'uLineFreq',lineSharp:'uLineSharp',accAmt:'uAccAmt',rimAmt:'uRimAmt',rimPow:'uRimPow',specks:'uSpecks',speckSize:'uSpeckSize',speckAmt:'uSpeckAmt',grain:'uGrain',spin:'uSpin',flow:'uFlow',radius:'uRadius',edge:'uEdge'};
const targets = [...document.querySelectorAll('canvas[data-sphere]')];
if (!targets.length) return;
const glc = document.createElement('canvas');
const gl = glc.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
if (!gl) { targets.forEach(c => c.classList.add('no-gl')); return; }
const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
const prog = gl.createProgram();
gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
gl.linkProgram(prog); gl.useProgram(prog);
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const U = {}; const un = n => U[n] || (U[n] = gl.getUniformLocation(prog, n));
const hex = h => [1,3,5].map(i => parseInt(h.substr(i, 2), 16) / 255);
const setU = (p, t) => {
  for (const k in MAP) gl.uniform1f(un(MAP[k]), p[k]);
  gl.uniform1f(un('uTilt'), p.tilt * Math.PI / 180); gl.uniform1f(un('uTime'), t);
  const a = p.lAng * Math.PI / 180, e = p.lEl * Math.PI / 180;
  gl.uniform3f(un('uL'), Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e));
  ['c0','c1','c2','c3'].forEach((c, i) => gl.uniform3fv(un('uC' + i), hex(p[c])));
  gl.uniform3fv(un('uAcc'), hex(p.acc)); gl.uniform3fv(un('uRimC'), hex(p.rimC));
};
const NUM = Object.keys(BASE).filter(k => typeof BASE[k] === 'number');
const COL = Object.keys(BASE).filter(k => typeof BASE[k] === 'string');
const toRGB = h => [1,3,5].map(i => parseInt(h.substr(i, 2), 16));
const toHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mk = (c, idx) => {
  const d = c.dataset, bg = d.bg !== undefined;
  let tex = {};
  if (d.tex) { const [b, ...kv] = d.tex.split(';'); const src = PRESETS[+b] || {}; NUM.forEach(k => { if (src[k] !== undefined) tex[k] = src[k]; }); kv.forEach(x => { const [k, v] = x.split(':'); tex[k.trim()] = +v; }); }
  return P(Object.assign({}, PRESETS[idx] || PRESETS[0], tex, { radius: .985, edge: bg ? .3 : .02 }, bg ? { grain: 0, spin: (PRESETS[idx] || PRESETS[0]).spin * .35 || .01, flow: .015 } : {}, d.lang ? { lAng: +d.lang } : {}, d.lel ? { lEl: +d.lel } : {}, d['l' + idx] ? { lAng: +d['l' + idx].split(',')[0], lEl: +d['l' + idx].split(',')[1] } : {}));
};
const items = targets.map(c => { const p = mk(c, +c.dataset.sphere); return { c, ctx: c.getContext('2d'), bg: c.dataset.bg !== undefined, calm: c.dataset.bg !== undefined, p, from: null, to: null, t0: 0, vis: false, off: Math.random() * 50, boost: 0 }; });
const zoom = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1;
const DUR = 2200, ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const step = (it, now) => {
  if (!it.to) return;
  const x = Math.min(1, (now - it.t0) / (it.calm ? 2800 : DUR)), e = ease(x), q = {};
  if (it.calm) { it.ghostA = 1 - (x * x * (3 - 2 * x)); if (x >= 1) { it.ghost = null; it.ghostA = 0; it.to = null; } return; }
  NUM.forEach(k => { q[k] = it.calm && k !== 'lAng' && k !== 'lEl' ? it.from[k] : it.from[k] + (it.to[k] - it.from[k]) * e; });
  COL.forEach(k => { const a = toRGB(it.from[k]), b = toRGB(it.to[k]); q[k] = toHex(a.map((v, i) => v + (b[i] - v) * e)); });
  q.detail = Math.round(q.detail);
  const bump = it.calm ? 0 : Math.sin(Math.PI * x);
  q.warp += .9 * bump; q.contrast += .15 * bump;
  it.boost = it.calm ? 0 : .8 * (x - Math.sin(2 * Math.PI * x) / (2 * Math.PI)); // extra flow time during the morph
  it.p = q;
  if (x >= 1) { it.p = it.calm ? Object.assign({}, it.from, Object.fromEntries(COL.concat(['lAng', 'lEl']).map(k => [k, it.to[k]]))) : Object.assign({}, it.to); it.off += it.boost; it.boost = 0; it.to = null; }
};
const draw = (it, t) => {
  const z = zoom(), dpr = Math.min(devicePixelRatio || 1, 1.5), res = +it.c.dataset.res || 1;
  const w = Math.max(1, Math.round(it.c.offsetWidth * z * dpr * res)), h = it.bg ? Math.max(1, Math.round(it.c.offsetHeight * z * dpr * res)) : w;
  const W = Math.min(it.bg ? 900 : 640, w), H = Math.round(h * W / w);
  if (it.c.width !== W || it.c.height !== H) { it.c.width = W; it.c.height = H; }
  if (glc.width !== W || glc.height !== H) { glc.width = W; glc.height = H; }
  let vx = 0, vy = 0, vs = W;
  if (it.bg) { const R = (+it.c.dataset.r || 1) * (H > W ? Math.max(W, H * 1.6) : W); vx = (+it.c.dataset.cx || .5) * W - R; vy = H - (+it.c.dataset.cy || .5) * H - R; vs = 2 * R; }
  gl.viewport(0, 0, W, H); gl.uniform4f(un('uVP'), vx, vy, vs, vs);
  setU(it.p, t + it.off + it.boost);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  it.ctx.clearRect(0, 0, W, H); it.ctx.drawImage(glc, 0, 0);
  if (it.ghost && it.ghostA > 0) { setU(it.ghost, t + it.off); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); it.ctx.globalAlpha = it.ghostA; it.ctx.drawImage(glc, 0, 0); it.ctx.globalAlpha = 1; }
};
window.ISPSpheres = {
  morph(c, idx) { const it = items.find(i => i.c === c); if (!it) return; const to = mk(c, idx); if (it.to) { it.off += it.boost; it.boost = 0; }
    if (it.calm) { // same transition for every background: crossfade from the old look to the new one (texture keeps flowing in both)
      it.ghost = it.to && it.ghostA > .5 ? it.ghost : Object.assign({}, it.p);
      it.p = Object.assign({}, it.p, Object.fromEntries(COL.concat(['lAng', 'lEl']).map(k => [k, to[k]])));
      it.from = it.ghost; it.to = to; it.ghostA = 1; it.t0 = performance.now(); return; }
    it.from = Object.assign({}, it.p); it.to = to; it.t0 = performance.now(); }
};
const io = new IntersectionObserver(es => es.forEach(e => { const it = items.find(i => i.c === e.target); if (it) it.vis = e.isIntersecting; }), { rootMargin: '200px 0px' });
items.forEach(it => io.observe(it.c));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
items.forEach(it => draw(it, 0));
let last = 0;
const loop = now => { requestAnimationFrame(loop); if (document.hidden || now - last < 33) return; last = now; const t = reduce ? 0 : now / 1000; items.forEach(it => { if (!it.vis || it.c.closest('.orbs.is-gl')) return; if (it.to) step(it, now); else if (reduce) return; draw(it, t); }); };
requestAnimationFrame(loop);
addEventListener('resize', () => items.forEach(it => draw(it, performance.now() / 1000)));
})();
