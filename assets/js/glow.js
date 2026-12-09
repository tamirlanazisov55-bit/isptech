// Tables: soft inner glow along the frame contour (shader), slowly drifting greens
(() => {
const FS = `precision highp float;
uniform vec2 uRes;uniform float uTime,uK,uSeed;
const float PI=3.14159265;
vec3 pal(float s){s=fract(s);
  vec3 a=vec3(.48,.90,.75),b=vec3(.17,.58,.44),c=vec3(.04,.45,.30),d=vec3(.12,.62,.62);
  float x=s*4.;
  if(x<1.)return mix(a,b,x);if(x<2.)return mix(b,c,x-1.);if(x<3.)return mix(c,d,x-2.);return mix(d,a,x-3.);}
void main(){
  vec2 p=gl_FragCoord.xy;vec2 R=uRes;
  float d=min(min(p.x,R.x-p.x),min(p.y,R.y-p.y));
  vec2 c=p-R*.5;float s=atan(c.y*R.x/R.y,c.x)/(2.*PI)+.5;
  float t=uTime*.03;
  float I=.25+.75*pow(.5+.5*sin((s+uSeed)*2.*PI+uTime*.12),2.2);
  float g=exp(-d/uK)*1.15+exp(-d/(uK*3.5))*.35;
  g*=I;
  vec3 col=pal(s*1.+t+uSeed);
  float a=clamp(g,0.,1.);
  gl_FragColor=vec4(col*a,a);
}`;
const els = [...document.querySelectorAll('.kpis, .compare')];
if (!els.length) return;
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
const items = els.map((el, i) => { el.classList.add('glow-on'); const c = document.createElement('canvas'); c.className = 'glow-fill'; el.prepend(c); return { el, c, x: c.getContext('2d'), seed: i * .37, vis: false }; });
const draw = (it, t) => {
  const z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1, sc = z * .75;
  const W = Math.max(1, Math.round(it.el.offsetWidth * sc)), H = Math.max(1, Math.round(it.el.offsetHeight * sc));
  if (it.c.width !== W || it.c.height !== H) { it.c.width = W; it.c.height = H; }
  if (glc.width !== W || glc.height !== H) { glc.width = W; glc.height = H; }
  gl.viewport(0, 0, W, H); gl.uniform2f(un('uRes'), W, H); gl.uniform1f(un('uTime'), t); gl.uniform1f(un('uK'), 18 * sc); gl.uniform1f(un('uSeed'), it.seed);
  gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  it.x.clearRect(0, 0, W, H); it.x.drawImage(glc, 0, 0);
};
const io = new IntersectionObserver(es => es.forEach(e => { const it = items.find(i => i.el === e.target); if (it) it.vis = e.isIntersecting; }), { rootMargin: '200px 0px' });
items.forEach(it => { io.observe(it.el); draw(it, 0); });
addEventListener('resize', () => items.forEach(it => draw(it, performance.now() / 1000)));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = 0;
const loop = now => { requestAnimationFrame(loop); if (reduce || document.hidden || now - last < 40) return; last = now; items.forEach(it => it.vis && draw(it, now / 1000)); };
requestAnimationFrame(loop);
})();
