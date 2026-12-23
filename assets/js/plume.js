// Gas-plume backgrounds and jets. One shader, two combinable layers:
//  - cloud: soft swirling plume on a dark-turquoise gradient (current Solutions, Agility, CTA);
//  - jet:   gaseous plume — soft billows + wisps advected along the flow, emissive colours, shock nodes;
//           works as a lone jet (amb 0) or as a full background (amb > 0). Editor: /plume/.
// Markup: <canvas data-plume="solutions"> — preset name from PRESETS, or inline JSON data-plume='{"jet":1,...}'.
// Overrides saved in the editor ("Apply on site") live in localStorage 'isp-plume-live' {name: params}.
(() => {
  const DEFAULTS = {
    speed: 1, grain: 1,
    // cloud layer
    cloud: 1, cx: .5, cy: 1, ang: 90, len: 1, haze: 1,
    bg0: '#010506', bg1: '#031313', c1: '#1a8c85', c2: '#8cf2db', c3: '#ebfff7',
    // jet layer: passes through the frame centre; jpos = share of the length before the centre
    jet: 0, mode: 0, jang: 0, jlen: 1.35, jpos: .55, mirror: 0, anchor: 0, inset: .04, edge: 0,
    w0: .09, spread: -.85, soft: 1.6, tip: .3, head: 0, chev: 0, halo: .35, core: .5,
    scale: 1, warp: .8, detail: 5, contrast: .45, stretch: 8,
    lineFreq: 10, lineSharp: 6, accAmt: .5,
    nodes: 1, nodeN: 2, nodePos: .72, nodeGap: .14,
    expo: 1, gamma: 1.1, glow: .35, sat: 1.25, amb: 0, flow: 1,
    k0: '#c8fff0', k1: '#19f0c0', k2: '#0d6a4c', k3: '#000000', acc: '#8ff7da', k4: '#ff9a3c',
    // hot fire mode
    coreW: .022, cells: 7, cellLen: .13, cellDecay: 1.4, distort: 1, sheath: 1, sheathLen: 5, plume: 1
  };
  const JET = { cloud: 0, jet: 1 };
  const PRESETS = {
    // Solutions: Tamirlan's look from the editor (15.12)
    solutions: { cx: -.12, cy: .95, ang: 18, len: 1.7, ...{"speed":0.23,"grain":0,"cloud":0,"jet":1,"jang":46,"jlen":1,"jpos":0.62,"anchor":1,"edge":0.395,"w0":0.1,"spread":0.8,"soft":1.14,"head":0.3,"core":0.48,"scale":0.69,"warp":2,"contrast":1,"stretch":2.5,"lineFreq":11.9,"accAmt":0.05,"nodes":0,"nodePos":0.42,"expo":0.42,"glow":0,"sat":1.58,"amb":0.83,"flow":1.32,"k0":"#a8cff5","k1":"#4f80b3","k2":"#16283a","k3":"#010304","acc":"#c0dcf8"} },
    // same look in green for the HIP / Multi-Mode card (Miro v3)
    solutionsGreen: { cx: -.12, cy: .95, ang: 18, len: 1.7, ...{"speed":0.23,"grain":0,"cloud":0,"jet":1,"jang":46,"jlen":1,"jpos":0.62,"anchor":1,"edge":0.395,"w0":0.1,"spread":0.8,"soft":1.14,"head":0.3,"core":0.48,"scale":0.69,"warp":2,"contrast":1,"stretch":2.5,"lineFreq":11.9,"accAmt":0.05,"nodes":0,"nodePos":0.42,"expo":0.42,"glow":0,"sat":1.58,"amb":0.83,"flow":1.32,"k0":"#a9ecc9","k1":"#3f9f76","k2":"#0f3b29","k3":"#010403","acc":"#c0f5da"} },
    agility: { cx: 1.1, cy: 1.05, ang: 155, len: 1.6, ...{"speed":0.45,"grain":0,"cloud":0,"jet":1,"jang":46,"jlen":1,"jpos":0.62,"anchor":1,"edge":0.395,"w0":0.1,"spread":0.8,"soft":1.14,"head":0.3,"core":0.48,"scale":0.69,"warp":2,"contrast":1,"stretch":2.5,"lineFreq":1,"accAmt":0.05,"nodes":0,"nodePos":0.42,"expo":0.6,"glow":0,"sat":1.58,"amb":0.75,"flow":0.6,"k0":"#a2dcd3","k1":"#3c8a82","k2":"#08403b","k3":"#000605","acc":"#b5e6de"} },
    cta: {"speed":1.24,"grain":0.29,"cloud":0,"jet":1,"mode":1,"jlen":1,"jpos":0.31,"anchor":1,"edge":-0.275,"w0":0.17,"spread":0,"soft":1.8,"tip":0.2,"chev":0.67,"halo":0.3,"core":1,"scale":0.52,"warp":2.73,"detail":4,"contrast":0.9,"stretch":7.57,"nodes":0.33,"nodeN":3,"nodePos":0,"nodeGap":0.11,"expo":0.95,"sat":1,"amb":1.2,"flow":1.45,"k0":"#d6fff0","k1":"#3fdc9c","k2":"#0b6b47","k3":"#020203","acc":"#5effc0","k4":"#e0a040","coreW":0.026,"cells":8,"cellLen":0.159,"cellDecay":1.47,"distort":0,"sheath":0.45,"sheathLen":5.6,"plume":0.39},
    // jet styles (refs from Tamirlan, 15.12)
    horizon: { ...JET },
    meet: { ...JET, mirror: 1, jlen: .62, jpos: 1.1, w0: .1, nodePos: .74, k1: '#5fe0b4', k2: '#1a6e50', accAmt: .2 },
    nozzle: { ...JET, jlen: .9, jpos: .47, w0: .16, spread: -.9, head: .7, chev: .35, expo: .5, nodePos: .7, nodeGap: .14, soft: 1.6,
      k0: '#d8ecff', k1: '#6fb0ff', k2: '#1d4a86', acc: '#9fd0ff', contrast: .4, accAmt: .15 },
    ribbon: { ...JET, jang: 18, jlen: 1.7, w0: .04, expo: .55, halo: .6, gamma: 1, spread: -.5, nodes: 0, k0: '#d6f5ff', k1: '#5a9cff', k2: '#1e6b4a', acc: '#7fe0b0',
      stretch: 5, lineFreq: 20, accAmt: .35, glow: .25 },
    hotfire: { ...JET, mode: 1, jlen: 1.6, jpos: .31, w0: .17, spread: 0, soft: 1.8, tip: .2, core: 1, halo: .3, nodes: 1, expo: .9,
      k0: '#b9b4ff', k1: '#465f30', k2: '#a39d4e', k4: '#e0a040', k3: '#020203', contrast: .6, scale: .7, warp: 1.2, stretch: 4, sat: 1, flow: 1.2,
      plume: .55, sheath: .8, sheathLen: 6, distort: .45, nodes: .55 },
    smoke: { ...JET, jang: 25, jlen: 1.8, jpos: .62, w0: .1, spread: .8, soft: 1.4, nodes: 0, amb: .6, head: .3,
      k0: '#bff7e6', k1: '#3fb8a0', k2: '#0b4a44', k3: '#020a0a', acc: '#8cf2db', scale: .9, warp: 2, contrast: 1, expo: .6, stretch: 2.5,
      lineFreq: 9, accAmt: .2, flow: .6 }
  };
  const COLS = Object.keys(DEFAULTS).filter(k => typeof DEFAULTS[k] === 'string');
  const NUMS = Object.keys(DEFAULTS).filter(k => typeof DEFAULTS[k] === 'number');
  const hex = h => { const n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const live = () => { try { return JSON.parse(localStorage.getItem('isp-plume-live') || '{}'); } catch (e) { return {}; } };
  const resolve = v => {
    let p = {};
    if (v && v.trim().startsWith('{')) { try { p = JSON.parse(v); } catch (e) {} }
    else if (v) p = { ...(PRESETS[v] || {}), ...(live()[v] || {}) };
    return { ...DEFAULTS, ...p };
  };

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uR,u_dir,u_jdir;uniform float uT,uBoost;
uniform float ${NUMS.map(k => 'u_' + k).join(',')};
uniform vec3 ${COLS.map(k => 'u_' + k).join(',')};
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int k=0;k<5;k++){s+=a*n(p);p=m*p;a*=.5;}return s;}
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 perm(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
 const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
 vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
 vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
 vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
 i=mod289(i);
 vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
 float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
 vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
 vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 hh=1.-abs(x)-abs(y);
 vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
 vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(hh,vec4(0.));
 vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,hh.x);vec3 p1=vec3(a0.zw,hh.y);vec3 p2=vec3(a1.xy,hh.z);vec3 p3=vec3(a1.zw,hh.w);
 vec4 nr=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=nr.x;p1*=nr.y;p2*=nr.z;p3*=nr.w;
 vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
 return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p,float oct){
 float s=0.,a=.5,nn=0.;
 for(int i=0;i<7;i++){if(float(i)>=oct)break;s+=a*snoise(p);nn+=a;p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}
 return s/nn;
}
vec3 ramp(float t){
 vec3 c=mix(u_k3,u_k2,smoothstep(0.,.4,t));
 c=mix(c,u_k1,smoothstep(.4,.72,t));
 return mix(c,u_k0,smoothstep(.72,1.,t));
}
void main(){
 vec2 uv=gl_FragCoord.xy/uR;float asp=uR.x/uR.y;
 float t=uT*.045;
 vec3 c=vec3(0.);
 if(u_cloud>0.){
  vec2 q=(uv-vec2(u_cx,1.-u_cy))*vec2(asp,1.);
  vec2 d=normalize(u_dir),nrm=vec2(-d.y,d.x);
  float along=dot(q,d)/u_len,across=dot(q,nrm)/u_len;
  vec2 pc=vec2(across*2.2,along*1.6-t*1.4);
  vec2 w=vec2(fbm2(pc*1.3+vec2(0.,t)),fbm2(pc*1.3+vec2(5.2,1.3-t)));
  float sm=fbm2(pc*1.1+2.4*w+vec2(t*.3,0.));
  float sw=fbm2(pc*2.6+3.2*w-vec2(0.,t*1.6));
  float width=.10+.55*max(along,0.);
  float cone=exp(-pow(across/width,2.))*smoothstep(-.06,.12,along)*exp(-max(along,0.)*.75);
  float body=cone*(.35+1.1*sm*sm)+.18*cone*sw;
  float core=exp(-pow(across/(.03+.12*max(along,0.)),2.))*exp(-max(along,0.)*3.)*smoothstep(-.03,.05,along);
  float haze=fbm2(q*1.4+vec2(t*.6,-t*.4)+1.7*w);
  vec3 l=mix(u_bg0,u_bg1,smoothstep(1.2,-.2,length(q)))+u_c1*haze*haze*.16*u_haze;
  l+=u_c1*body*(.75+.5*uBoost)+u_c2*pow(body,2.2)*(.55+.6*uBoost)+u_c3*core*(.45+.5*uBoost);
  l+=u_c2*pow(.5+.5*cos(along*38.-t*2.),6.)*core*.6;
  c+=l*u_cloud;
 }
 if(u_jet>0.){
  float tt=t*u_flow*4.;
  vec2 bq=(uv-.5)*vec2(asp,1.);
  vec2 bd=normalize(u_jdir),bn=vec2(-bd.y,bd.x);
  // mirror: fold the frame about its centre line so two jets meet
  if(u_mirror>.5&&dot(bq,bd)>0.)bq-=2.*dot(bq,bd)*bd;
  // anchor: 0 = through the centre (jpos sets the start), 1-4 = from the left/right/bottom/top edge of the block,
  // inset = margin from that edge, edge = position along it; length 1 then reaches the opposite edge
  vec2 O=vec2(0.);float L=u_jlen;
  if(u_anchor>.5){
   float hw=asp*.5;
   if(u_anchor<1.5){O=vec2(-hw+u_inset,u_edge);L*=asp-2.*u_inset;}
   else if(u_anchor<2.5){O=vec2(hw-u_inset,u_edge);L*=asp-2.*u_inset;}
   else if(u_anchor<3.5){O=vec2(u_edge*asp,-.5+u_inset);L*=1.-2.*u_inset;}
   else{O=vec2(u_edge*asp,.5-u_inset);L*=1.-2.*u_inset;}
  }
  float s=dot(bq-O,bd);
  float a=u_anchor>.5?s/L:(s+L*u_jpos)/L,cr=dot(bq-O,bn);
  float sp=u_spread>0.?1.+u_spread*4.:1.+u_spread*.97;
  float w=u_w0*mix(1.,sp,clamp((a+.1)/1.1,0.,1.2))*(1.+.3*uBoost);
  // gas: soft billows advected along the flow + thin ridged wisps; no domain folding, so it reads as smoke, not liquid
  float al=a*L;
  vec3 tp=vec3(al*u_scale*2.4/u_stretch-tt*1.3,cr*u_scale*2.6,tt*.22);
  vec2 wv=vec2(fbm(tp*.6,2.),fbm(tp*.6+vec3(5.2,1.3,2.8),2.));
  float b=fbm(tp+u_warp*.35*vec3(wv,0.),u_detail);
  float cn=cr/w+wv.y*u_warp*.12;
  float body=exp(-pow(abs(cn),u_soft));
  float env=smoothstep(-.12,.06,a)*(1.-smoothstep(1.-u_tip,1.,a));
  vec3 wp=vec3(al*u_scale*3.6/u_stretch-tt*2.,cr*u_lineFreq*1.2,tt*.35)+vec3(wv*u_warp*.5,0.);
  float wsp=pow(1.-abs(snoise(wp)),u_lineSharp)*.65+pow(1.-abs(snoise(wp*vec3(1.7,2.1,1.)+3.1)),u_lineSharp*1.3)*.35;
  float wm=exp(-pow(cr/(w*2.2+.01),2.))*env;
  float f=b;
  float dd=body*env*max(0.,1.+u_contrast*b*1.6);
  dd+=u_accAmt*wsp*wm*.6;
  dd+=u_halo*exp(-pow(cr/(w*3.2+.02),2.))*env*.5*(.8+.4*b);
  dd+=u_core*exp(-cn*cn*14.)*smoothstep(-.05,.5,a)*env*(1.+.4*b);
  dd+=u_head*exp(-pow((a-.05)/.11,2.)-cn*cn*.5)*(1.+.3*b);
  float amp=1.;
  for(int i=0;i<6;i++){
   if(float(i)>=u_nodeN)break;
   float p=u_nodePos+float(i)*u_nodeGap;
   float dx=(a-p+u_chev*abs(cr)/L*1.5)/.04,dy=cr/(w*(.8+u_chev)+.004);
   dd+=u_nodes*amp*exp(-dx*dx-dy*dy*1.5)*(.9+.2*snoise(vec3(tt*3.,float(i),0.)));
   amp*=.6;
  }
  float amb=u_amb*(.55+.45*fbm(vec3(bq*1.1+vec2(-tt*.2,0.),tt*.1),3.))*smoothstep(1.6,.0,length(bq-O-bd*L*(u_anchor>.5?.3:.3-u_jpos)));
  float v=pow(1.-exp(-(dd+amb*.45)*u_expo*(1.+.4*uBoost)),u_gamma);
  // emissive gas: colours add up like light instead of a flat ramp
  vec3 em=u_k2*v*1.1+u_k1*v*v*1.3+u_k0*pow(v,4.)*(.6+u_glow)+u_acc*wsp*wm*u_accAmt*.35;
  if(u_mode>.5){
   // hot fire (static-fire photo): white-violet core with Mach diamonds, orange sheath at the nozzle,
   // green plume widening downstream, the whole jet wobbling through heat haze
   float aa=max(a,0.);
   float hz=snoise(vec3(al*9.-tt*5.,cr*22.,tt*1.1))*.65+snoise(vec3(al*23.-tt*9.,cr*48.,tt*1.9))*.35;
   float crd=cr+hz*u_distort*.006*(.3+aa*1.4);
   float ad=a+hz*u_distort*.008;
   float ex=smoothstep(-.004,.006,a);
   float wc=u_coreW*(1.+aa*.6);
   float P=u_cellLen,ph=ad/P;
   float pinch=.5+.5*abs(cos(3.14159*ph));
   float core=exp(-pow(crd/(wc*pinch),2.))*ex*exp(-aa*u_cellDecay*1.1)*(.55+.45*(1.-abs(cos(3.14159*ph))));
   float fp=fract(ph),ci=floor(ph);
   float kn=exp(-pow((fp-.5)/.26,2.)-pow(crd/(wc*(.4+.35*sin(fp*3.14159))),2.))*ex*exp(-ci*u_cellDecay*P*3.)*step(ci,u_cells-1.);
   float nz=exp(-pow(a/.012,2.)-pow(cr/(wc*1.3),2.));
   float shw=wc*(1.2+aa*4.5);
   float sh=(exp(-pow((abs(crd)-shw)/(wc*.9+aa*.03),2.))+.1*exp(-pow(cr/(shw*1.3),2.)))*ex*exp(-aa*u_sheathLen)*u_sheath;
   float wpl=u_w0*(.2+aa*1.4*(1.+u_spread*1.5));
   float pl=exp(-pow(abs((cr+wv.y*u_warp*.05)/wpl),u_soft))*smoothstep(.0,.45,a)*(1.-smoothstep(1.-u_tip,1.25,a))*max(0.,1.+u_contrast*b*1.6)*u_plume;
   float hzs=u_halo*.35*(.5+.5*b)*exp(-pow(cr/(wpl*2.5+.05),2.))*smoothstep(.1,.6,a);
   em=(u_k1*(pl*.8+hzs)+u_k2*pl*pl*.6+u_k4*sh*1.2+u_k0*(core*u_core*.9+kn*u_nodes*2.+nz*.6)+u_k0*amb*.05)*u_expo*(1.+.4*uBoost);
  }
  // hue-preserving tonemap: compress luminance only, so colours stay saturated instead of washing to white
  float lu=dot(em,vec3(.2126,.7152,.0722));
  vec3 col=em*(1.-exp(-lu*1.6))/max(lu,1e-4);
  col=max(mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,u_sat),0.)+u_k3;
  c=u_cloud>0.?c+col-u_k3:col;
 }
 c+=(h(gl_FragCoord.xy+fract(uT))-.5)/255.*3.*u_grain;
 gl_FragColor=vec4(max(c,0.),1.);
}`;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = [];
  const setP = (it, p) => {
    const gl = it.gl, U = it.U;
    it.p = { ...DEFAULTS, ...p };
    p = it.p;
    const dir = d => { const a = d * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; };
    gl.useProgram(it.pr);
    gl.uniform2f(U('u_dir'), ...dir(p.ang)); gl.uniform2f(U('u_jdir'), ...dir(p.jang));
    COLS.forEach(k => gl.uniform3f(U('u_' + k), ...hex(p[k])));
    NUMS.forEach(k => gl.uniform1f(U('u_' + k), +p[k]));
  };
  const attach = (c, p, o = {}) => {
    const gl = c.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: !!o.preserve });
    if (!gl) { c.classList.add('no-gl'); return null; }
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const cache = {}, U = k => cache[k] ?? (cache[k] = gl.getUniformLocation(pr, k));
    const it = { c, gl, pr, U, vis: !!o.always, res: o.res || .5, every: o.fps ? 1000 / o.fps : 0, lastDraw: 0, boost: 0, target: 0, time: Math.random() * 40, paused: false };
    setP(it, p);
    items.push(it);
    if (!o.always) io.observe(c);
    if (still) draw(it);
    return it;
  };
  const size = it => {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(it.c.clientWidth * dpr * it.res)), h = Math.max(1, Math.round(it.c.clientHeight * dpr * it.res));
    if (it.c.width !== w || it.c.height !== h) { it.c.width = w; it.c.height = h; it.gl.viewport(0, 0, w, h); }
  };
  const draw = it => { size(it); const gl = it.gl, U = it.U; gl.useProgram(it.pr); gl.uniform2f(U('uR'), it.c.width, it.c.height); gl.uniform1f(U('uT'), it.time); gl.uniform1f(U('uBoost'), it.boost); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const io = new IntersectionObserver(es => es.forEach(e => { const it = items.find(i => i.c === e.target); if (it) { it.vis = e.isIntersecting; if (still && it.vis) draw(it); } }), { rootMargin: '100px' });
  addEventListener('resize', () => items.forEach(it => it.vis && draw(it)));
  const find = c => items.find(i => i.c === c);
  window.ISPPlume = {
    DEFAULTS, PRESETS, resolve, attach,
    boost(c, v) { const it = find(c); if (it) it.target = v; },
    set(c, p) { const it = find(c); if (it) { setP(it, p); if (still || it.paused) draw(it); } },
    res(c, r) { const it = find(c); if (it) { it.res = r; draw(it); } },
    pause(c, v) { const it = find(c); if (it) it.paused = v; },
    seek(c, t) { const it = find(c); if (it) { it.time = t; draw(it); } },
    draw(c) { const it = find(c); if (it) draw(it); }
  };
  // on the site: soft backgrounds don't need full resolution or 60 fps — keeps scrolling and hovers smooth
  document.querySelectorAll('canvas[data-plume]').forEach(c => attach(c, resolve(c.dataset.plume), { res: .3, fps: 30 }));
  // editor preview: ?plumePreview=solutions|agility|cta (inside the /plume/ iframe) shows only that block and takes params by postMessage
  const pv = new URLSearchParams(location.search).get('plumePreview');
  const pvSec = pv && document.querySelector({ solutions: '.products', agility: '.whyus', cta: 'section.cta:not(.cta--contact)' }[pv]);
  if (pvSec && parent !== window) {
    for (let n = pvSec; n && n !== document.body; n = n.parentElement)
      [...n.parentElement.children].forEach(el => { if (el !== n && el.tagName !== 'SCRIPT') el.style.display = 'none'; });
    document.documentElement.style.background = '#000';
    const cv = pvSec.querySelector('canvas[data-plume]');
    const report = () => parent.postMessage({ plumeSize: [pvSec.offsetWidth, pvSec.offsetHeight] }, location.origin);
    addEventListener('resize', report); setTimeout(report, 50); setTimeout(report, 800);
    addEventListener('message', e => {
      if (e.origin !== location.origin || !e.data) return;
      if (e.data.plume) window.ISPPlume.set(cv, e.data.plume);
      if ('boost' in e.data) window.ISPPlume.boost(cv, e.data.boost);
    });
  }
  if (still) return;
  let last = performance.now();
  const loop = now => {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    items.forEach(it => {
      if (!it.vis || it.paused) return;
      it.boost += (it.target - it.boost) * .06;
      it.time += dt * it.p.speed;
      if (it.every && now - it.lastDraw < it.every - 2) return;
      it.lastDraw = now; draw(it);
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
