// Gas-plume / beam backgrounds. One shader, two combinable layers:
//  - cloud: soft swirling plume on a dark-turquoise gradient (Solutions, Agility, CTA);
//  - beam:  glowing jet through the frame centre with shock nodes; styles horizon/meet/nozzle/ribbon (editor: /plume/).
// Markup: <canvas data-plume="solutions"> — preset name from PRESETS, or inline JSON
// data-plume='{"beam":1,"bang":10}', or empty + legacy data-cx/cy/ang/len.
// Overrides saved in the editor ("Apply on site") live in localStorage 'isp-plume-live' {name: params}.
(() => {
  const DEFAULTS = {
    speed: 1, bright: 1, grain: 1,
    bg0: '#010506', bg1: '#031313', c1: '#1a8c85', c2: '#8cf2db', c3: '#ebfff7',
    haze: 1,
    // cloud
    cloud: 1, cx: .5, cy: 1, ang: 90, len: 1, swirl: 1, cwidth: 1, cshock: 1,
    // beam: through the frame centre; pos = share of the length before the centre; mirror = two jets meeting
    beam: 0, bang: 0, blen: 1.35, pos: .55, mirror: 0, b1: '#1d7a55', b2: '#13806a', b3: '#19f0c0',
    bw0: .12, bw1: .006, taper: .8, tip: .25, stripes: 6, stripeAmt: .6, hollow: .5, turb: .25, core: .5, tail: .5,
    fan: .6, fanW: 2.6, head: 0, shocks: 2, sStart: .71, sGap: .16, sSize: .045, sBright: 1.3, sDecay: .55, chev: 0, flicker: .25
  };
  const PRESETS = {
    solutions: { cx: -.12, cy: .95, ang: 18, len: 1.7 },
    agility: { cx: 1.1, cy: 1.05, ang: 155, len: 1.6 },
    cta: { cx: .5, cy: -.1, ang: -90, len: .9 },
    // beam styles (refs from Tamirlan, 15.12)
    horizon: { cloud: 0, beam: 1, haze: 0, bg0: '#000000', bg1: '#03120c', bright: .8 },
    meet: { cloud: 0, beam: 1, haze: 0, bg0: '#000000', bg1: '#020c08', bright: .8, mirror: 1, blen: .62, pos: 1.1, bw0: .1, bw1: .005,
      b1: '#2a8c63', b2: '#1f8a6a', b3: '#5fd8b0', sStart: .72, sGap: .15, sSize: .05, sBright: .7, fan: .9, fanW: 2.2, hollow: .3 },
    nozzle: { cloud: 0, beam: 1, haze: 0, bg0: '#000000', bg1: '#010409', bright: .55, blen: .9, pos: .47, bw0: .28, bw1: .006, taper: .5,
      b1: '#46b8b8', b2: '#2a5c9c', b3: '#7ab8ff', head: .8, chev: .6, sStart: .7, sGap: .14, sSize: .03, sBright: .7, sDecay: .6,
      stripes: 2, stripeAmt: .3, hollow: 0, fan: .4, fanW: 1.4, core: .8, turb: .15 },
    ribbon: { cloud: 0, beam: 1, haze: 0, bg0: '#000000', bg1: '#02080a', bright: .6, bang: 18, blen: 1.7, pos: .55, bw0: .035, bw1: .012, taper: 1,
      b1: '#1e6b4a', b2: '#5a9cff', b3: '#4fd38f', shocks: 0, stripes: 3, stripeAmt: .5, hollow: 0, fan: .9, fanW: 4.5, core: .6, tip: .35, turb: .1, tail: 0 }
  };
  const NUM = Object.keys(DEFAULTS).filter(k => typeof DEFAULTS[k] === 'number');
  const hex = h => { const n = parseInt(String(h).replace('#', ''), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const live = () => { try { return JSON.parse(localStorage.getItem('isp-plume-live') || '{}'); } catch (e) { return {}; } };
  const resolve = (v, d = {}) => {
    let p = {};
    if (v && v.trim().startsWith('{')) { try { p = JSON.parse(v); } catch (e) {} }
    else if (v) p = { ...(PRESETS[v] || {}), ...(live()[v] || {}) };
    ['cx', 'cy', 'ang', 'len'].forEach(k => { if (d[k] != null && !(v && v.trim().startsWith('{'))) p[k] = +d[k]; });
    return { ...DEFAULTS, ...p };
  };

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uR;uniform float uT,uBoost,uBright,uGrain,uHaze;
uniform vec3 uBg0,uBg1,uC1,uC2,uC3;
uniform float uCloud,uLen,uSwirl,uCW,uCShock;uniform vec2 uSrc,uDir;
uniform float uBeam,uBLen,uW0,uW1,uTaper,uTip,uStripes,uStripeAmt,uHollow,uTurb,uCore,uTail,uFan,uFanW;
uniform float uShocks,uSStart,uSGap,uSSize,uSBright,uSDecay,uFlicker,uPos,uMirror,uHead,uChev;uniform vec2 uBDir;uniform vec3 uB1,uB2,uB3;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int k=0;k<5;k++){s+=a*n(p);p=m*p;a*=.5;}return s;}
void main(){
 vec2 uv=gl_FragCoord.xy/uR;float asp=uR.x/uR.y;
 float t=uT*.045;
 vec2 q=(uv-uSrc)*vec2(asp,1.);
 vec3 c=mix(uBg0,uBg1,smoothstep(1.2,-.2,length(q)));
 vec3 L=vec3(0.);
 if(uCloud>0.){
  vec2 d=normalize(uDir),nrm=vec2(-d.y,d.x);
  float along=dot(q,d)/uLen,across=dot(q,nrm)/uLen;
  vec2 pc=vec2(across*2.2,along*1.6-t*1.4);
  vec2 w=vec2(fbm(pc*1.3+vec2(0.,t)),fbm(pc*1.3+vec2(5.2,1.3-t)))*uSwirl;
  float sm=fbm(pc*1.1+2.4*w+vec2(t*.3,0.));
  float sw=fbm(pc*2.6+3.2*w-vec2(0.,t*1.6));
  float width=(.10+.55*max(along,0.))*uCW;
  float cone=exp(-pow(across/width,2.))*smoothstep(-.06,.12,along)*exp(-max(along,0.)*.75);
  float body=cone*(.35+1.1*sm*sm)+.18*cone*sw;
  float core=exp(-pow(across/((.03+.12*max(along,0.))*uCW),2.))*exp(-max(along,0.)*3.)*smoothstep(-.03,.05,along);
  float haze=fbm(q*1.4+vec2(t*.6,-t*.4)+1.7*w);
  c+=uC1*haze*haze*.16*uHaze*uCloud;
  vec3 l=uC1*body*(.75+.5*uBoost)+uC2*pow(body,2.2)*(.55+.6*uBoost)+uC3*core*(.45+.5*uBoost);
  l+=uC2*pow(.5+.5*cos(along*38.-t*2.),6.)*core*.6*uCShock;
  L+=l*uCloud;
 }
 if(uBeam>0.){
  vec2 bq=(uv-.5)*vec2(asp,1.);
  vec2 bd=normalize(uBDir),bn=vec2(-bd.y,bd.x);
  float s=dot(bq,bd);if(uMirror>.5)s=-abs(s);
  float a=(s+uBLen*uPos)/uBLen,cr=dot(bq,bn),ac=clamp(a,0.,1.);
  vec3 col=ac<.5?mix(uB1,uB2,ac*2.):mix(uB2,uB3,ac*2.-1.);
  float wA=max(mix(uW0,uW1,pow(clamp((a+.2)/1.2,0.,1.),uTaper)),.002)*(1.+.35*uBoost);
  float wob=(fbm(vec2(a*2.5-t*3.,t*.7+cr*2.))-.5)*uTurb*wA*2.;
  float cn=(cr+wob)/wA;
  float env=smoothstep(-.2,.02,a)*(1.-smoothstep(1.-uTip,1.,a));
  float st=fbm(vec2(cn*uStripes*.5,a*1.5-t*8.));
  float body=exp(-cn*cn*1.5)*mix(1.,.3+1.4*st,uStripeAmt);
  body*=1.-uHollow*exp(-cn*cn*10.)*(1.-ac);
  float core=exp(-cn*cn*28.)*smoothstep(.15,.75,a)*uCore;
  float tail=exp(-pow(cr/.0035,2.))*smoothstep(-.1,.2,a)*(1.-smoothstep(1.,1.12,a))*uTail;
  float fw=uW0*uFanW*(1.-ac*.6)+.01;
  float rays=n(vec2(cr/(abs(a)+.35)*9.,t*.8))*.6+.4;
  float fan=exp(-pow(cr/fw,2.))*smoothstep(-.3,.05,a)*(1.-smoothstep(.1,1.,a))*rays*uFan;
  float hd=uHead*exp(-pow((a-.06)/.12,2.)-pow((cr+wob*.5)/(uW0*.8),2.))*(.85+.15*n(vec2(t*6.,1.)));
  float sh=0.,amp=1.;
  for(int i=0;i<8;i++){
   if(float(i)>=uShocks)break;
   float p=uSStart+float(i)*uSGap;
   float fl=1.+uFlicker*(n(vec2(t*40.+float(i)*7.3,float(i)))-.5)*2.;
   float dx=(a-p+uChev*abs(cr)/uBLen*1.5)/uSSize,dy=cr/(wA*(.9+uChev)+.004);
   sh+=amp*fl*exp(-dx*dx-dy*dy*2.);
   amp*=uSDecay;
  }
  sh*=uSBright*(1.+.6*uBoost);
  vec3 hot=mix(mix(col,uB3,.6),vec3(1.),.15);
  vec3 l=col*(fan*.35+body*.55)*(1.-smoothstep(.85,1.05,a)*.5);
  l+=col*pow(body,1.6)*.75+hot*(core+sh)+col*tail*.6;
  l=l*env+mix(uB1,uB2,.35)*hd*.45;
  L+=l*uBeam+col*fan*.3*uBeam;
 }
 c+=L*uBright;
 c+=(h(gl_FragCoord.xy+fract(uT))-.5)/255.*3.*uGrain;
 gl_FragColor=vec4(c,1.);
}`;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = [];
  const setP = (it, p) => {
    const gl = it.gl, U = it.U;
    it.p = { ...DEFAULTS, ...p };
    p = it.p;
    const dir = d => { const a = d * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; };
    gl.useProgram(it.pr);
    gl.uniform2f(U('uSrc'), p.cx, 1 - p.cy); gl.uniform2f(U('uDir'), ...dir(p.ang));
    gl.uniform2f(U('uBDir'), ...dir(p.bang));
    ['bg0', 'bg1', 'c1', 'c2', 'c3', 'b1', 'b2', 'b3'].forEach(k => gl.uniform3f(U('u' + k[0].toUpperCase() + k.slice(1)), ...hex(p[k])));
    const map = { bright: 'uBright', grain: 'uGrain', haze: 'uHaze', cloud: 'uCloud', len: 'uLen', swirl: 'uSwirl', cwidth: 'uCW', cshock: 'uCShock',
      beam: 'uBeam', blen: 'uBLen', bw0: 'uW0', bw1: 'uW1', taper: 'uTaper', tip: 'uTip', stripes: 'uStripes', stripeAmt: 'uStripeAmt', hollow: 'uHollow',
      turb: 'uTurb', core: 'uCore', tail: 'uTail', fan: 'uFan', fanW: 'uFanW', shocks: 'uShocks', sStart: 'uSStart', sGap: 'uSGap', sSize: 'uSSize',
      sBright: 'uSBright', sDecay: 'uSDecay', flicker: 'uFlicker', pos: 'uPos', mirror: 'uMirror', head: 'uHead', chev: 'uChev' };
    for (const k in map) gl.uniform1f(U(map[k]), +p[k]);
    if (still || !it.loop) it.dirty = true;
  };
  const attach = (c, p, o = {}) => {
    const gl = c.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: !!o.preserve });
    if (!gl) { c.classList.add('no-gl'); return null; }
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const cache = {}, U = k => cache[k] ?? (cache[k] = gl.getUniformLocation(pr, k));
    const it = { c, gl, pr, U, vis: !!o.always, always: !!o.always, res: o.res || .5, boost: 0, target: 0, time: Math.random() * 40, paused: false, loop: true };
    setP(it, p);
    items.push(it);
    if (!it.always) io.observe(c);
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
    DEFAULTS, PRESETS, NUM, resolve, attach,
    boost(c, v) { const it = find(c); if (it) it.target = v; },
    set(c, p) { const it = find(c); if (it) { setP(it, p); if (still || it.paused) draw(it); } },
    pause(c, v) { const it = find(c); if (it) it.paused = v; },
    seek(c, t) { const it = find(c); if (it) { it.time = t; draw(it); } },
    draw(c) { const it = find(c); if (it) draw(it); }
  };
  document.querySelectorAll('canvas[data-plume]').forEach(c => attach(c, resolve(c.dataset.plume, c.dataset)));
  if (still) return;
  let last = performance.now();
  const loop = now => {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    items.forEach(it => {
      if (!it.vis || it.paused) return;
      it.boost += (it.target - it.boost) * .06;
      it.time += dt * it.p.speed;
      draw(it);
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
