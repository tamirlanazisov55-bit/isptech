// Tables: soft inner glow along the frame contour (shader), slowly drifting greens
(() => {
const FS = `precision highp float;
uniform vec2 uRes;uniform float uTime,uK,uSeed,uGain,uSat;
const float PI=3.14159265;
vec3 pal(float s){s=fract(s);
  vec3 c0=vec3(.48,.90,.75),c1=vec3(.10,.62,.45),c2=vec3(.08,.70,.66),c3=vec3(.20,.58,.86),c4=vec3(.36,.46,.92);
  float x=s*5.;
  if(x<1.)return mix(c0,c1,x);if(x<2.)return mix(c1,c2,x-1.);if(x<3.)return mix(c2,c3,x-2.);if(x<4.)return mix(c3,c4,x-3.);return mix(c4,c0,x-4.);}
void main(){
  vec2 p=gl_FragCoord.xy;vec2 R=uRes;
  vec4 D=vec4(p.x,R.x-p.x,p.y,R.y-p.y);
  vec2 c=p-R*.5;float s=atan(c.y*R.x/R.y,c.x)/(2.*PI)+.5;
  float t=uTime*.03;
  float I=.3+.7*pow(.5+.5*sin((s+uSeed)*2.*PI*2.-uTime*1.3),1.6)*(.8+.2*sin(uTime*.9+s*6.*PI));
  vec4 E=exp(-D/uK)*.7+exp(-D/(uK*2.5))*.06;float g=(E.x+E.y+E.z+E.w)*.75;
  g*=I*uGain;
  vec3 col=pal(s*2.-uTime*.12+uSeed);float Lm=dot(col,vec3(.299,.587,.114));col=clamp(mix(vec3(Lm),col,uSat),0.,1.);
  float a=clamp(g,0.,1.);
  gl_FragColor=vec4(col*a,a);
}`;
const kp = document.querySelector('.kpis');
if (kp && !kp.querySelector('.kpis__hl')) { const d = document.createElement('div'); d.className = 'kpis__hl'; d.setAttribute('aria-hidden', 'true'); kp.prepend(d); }
const els = [...document.querySelectorAll('.kpis__hl, .compare__hl, .cta__hl')];
const glc = document.createElement('canvas');
const gl = glc.getContext('webgl', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
if (!gl) return;
const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
const prog = gl.createProgram();
gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
gl.useProgram(prog);
const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const U = {}; const un = n => U[n] || (U[n] = gl.getUniformLocation(prog, n));
const items = els.map((el, i) => { el.classList.add('glow-on'); const c = document.createElement('canvas'); c.className = 'glow-fill'; el.prepend(c); const card = el.closest('.card'), btn = el.classList.contains('cta__hl') && card ? card.querySelector('.btn') : (el.closest('.outcomes') ? el.closest('.outcomes').querySelector(':scope > .btn') : null); const it = { el, c, x: c.getContext('2d'), seed: i * .37, vis: false, gain: 1, tg: 1 }; if (btn) { btn.addEventListener('mouseenter', () => it.tg = 1.6); btn.addEventListener('mouseleave', () => it.tg = 1); } return it; });
if (matchMedia('(hover:hover) and (pointer:fine)').matches) document.querySelectorAll('.btn--light, .btn--glass, .icon-btn').forEach((b, i) => {
  const c = document.createElement('canvas'); c.className = 'btn-glow'; c.setAttribute('aria-hidden', 'true'); b.prepend(c); b.classList.add('has-glow');
  const it = { el: b, c, x: c.getContext('2d'), seed: .13 + i * .29, vis: false, gain: 0, tg: 0, btn: true };
  b.addEventListener('mouseenter', () => it.tg = 1); b.addEventListener('mouseleave', () => it.tg = 0); items.push(it);
});
// Solutions cards: the CTA contour glow, thinner and softer, only on hover
if (matchMedia('(hover:hover) and (pointer:fine)').matches) document.querySelectorAll('.sol').forEach((b, i) => {
  const c = document.createElement('canvas'); c.className = 'glow-fill sol-glow'; c.setAttribute('aria-hidden', 'true'); b.prepend(c);
  const it = { el: b, c, x: c.getContext('2d'), seed: .21 + i * .37, vis: false, gain: 0, tg: 0, btn: true, soft: true };
  b.addEventListener('mouseenter', () => it.tg = 1); b.addEventListener('mouseleave', () => it.tg = 0); items.push(it);
});
if (!items.length) return;
const draw = (it, t) => {
  const z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1, sc = z * .75;
  const W = Math.max(1, Math.round(it.el.offsetWidth * sc)), H = Math.max(1, Math.round(it.el.offsetHeight * sc));
  if (it.c.width !== W || it.c.height !== H) { it.c.width = W; it.c.height = H; }
  if (glc.width !== W || glc.height !== H) { glc.width = W; glc.height = H; }
  gl.viewport(0, 0, W, H); gl.uniform2f(un('uRes'), W, H); gl.uniform1f(un('uTime'), t); if (it.soft) { gl.uniform1f(un('uK'), 6 * sc); gl.uniform1f(un('uGain'), it.gain * .7); gl.uniform1f(un('uSat'), 1.2); } else if (it.btn) { gl.uniform1f(un('uK'), 7 * sc); gl.uniform1f(un('uGain'), it.gain * 1.5); gl.uniform1f(un('uSat'), 1.35); } else { gl.uniform1f(un('uK'), 11 * sc * (1 + (it.gain - 1) * .7)); gl.uniform1f(un('uGain'), it.gain); gl.uniform1f(un('uSat'), 1 + (it.gain - 1) * 1.5); } gl.uniform1f(un('uSeed'), it.seed);
  gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  it.x.clearRect(0, 0, W, H); it.x.drawImage(glc, 0, 0); it.drawn = true;
};
const io = new IntersectionObserver(es => es.forEach(e => { const it = items.find(i => i.el === e.target); if (it) it.vis = e.isIntersecting; }), { rootMargin: '200px 0px' });
items.forEach(it => { if (it.btn) return; io.observe(it.el); draw(it, 0); });
addEventListener('resize', () => items.forEach(it => !it.btn && draw(it, performance.now() / 1000)));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = 0;
const loop = now => { requestAnimationFrame(loop); if (reduce || document.hidden || now - last < 33) return; last = now; items.forEach(it => { it.gain += (it.tg - it.gain) * .12; if (it.btn) { if (it.tg || it.gain > .004) draw(it, now / 1000); else if (it.drawn) { it.x.clearRect(0, 0, it.c.width, it.c.height); it.drawn = false; } return; } it.vis && draw(it, now / 1000); }); };
requestAnimationFrame(loop);
})();
