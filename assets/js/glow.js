// Table glow: soft animated shader field behind the table + the same light tinting the contour lines
(() => {
const FS = `precision highp float;
uniform vec2 uRes;uniform float uTime,uGain;uniform vec4 uBl[3];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;uv.y=1.-uv.y;
  float asp=uRes.x/uRes.y;
  vec2 q=uv*vec2(asp,1.)*1.6;float t=uTime*.05;
  vec2 w=vec2(fb(q+vec2(t,0.)),fb(q+vec2(3.1,-t)))-.5;
  vec2 p=uv+w*.12;
  float f=0.;
  for(int i=0;i<3;i++){vec4 b=uBl[i];if(b.z<=0.)continue;vec2 d=(p-b.xy)/b.zw;f+=exp(-dot(d,d)*1.6);}
  f=1.-exp(-f*uGain*(.85+.3*fb(q*1.3+t)));
  vec3 c=mix(vec3(0.),vec3(0.,.27,.17),smoothstep(0.,.3,f));
  c=mix(c,vec3(.04,.45,.30),smoothstep(.25,.6,f));
  c=mix(c,vec3(.17,.58,.44),smoothstep(.55,.85,f));
  c=mix(c,vec3(.48,.9,.75),smoothstep(.85,1.,f));
  float a=smoothstep(0.,.5,f);
  gl_FragColor=vec4(c*a,a);
}`;
const cfg = [
  { sel: '.kpis', blobs: [[.27, -.05, .22, .75], [.5, -.25, .14, .6], [0, 0, 0, 0]], cells: '.kpi', gain: 1.0 },
  { sel: '.compare__hl', blobs: [[.15, -.02, .7, .22], [.95, 1.04, .6, .2], [0, 0, 0, 0]], cells: null, gain: 1.0 }
];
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
const items = cfg.map(c => {
  const el = document.querySelector(c.sel); if (!el) return null;
  el.classList.add('glow-on');
  const fill = document.createElement('canvas'), lines = document.createElement('canvas');
  fill.className = 'glow-fill'; lines.className = 'glow-lines';
  el.prepend(fill); (c.sel === '.compare__hl' ? el.closest('.compare') : el).append(lines);
  return { c, el, fill, lines, fx: fill.getContext('2d'), lx: lines.getContext('2d'), vis: false };
}).filter(Boolean);
// contour mask: outlines of every cell (and the frame) inside the glowing area
const mask = it => {
  const host = it.lines.parentElement, hr = host.getBoundingClientRect(), z = hr.width / host.offsetWidth || 1;
  const area = it.el.getBoundingClientRect();
  Object.assign(it.lines.style, { left: (area.left - hr.left) / z + 'px', top: (area.top - hr.top) / z + 'px', width: area.width / z + 'px', height: area.height / z + 'px' });
  const W = area.width / z, H = area.height / z;
  const cells = it.c.cells ? [...it.el.querySelectorAll(it.c.cells)] : [...host.children].filter(e => !e.matches('.compare__hl,canvas'));
  let d = `<rect x='.5' y='.5' width='${W - 1}' height='${H - 1}'/>`;
  cells.forEach(e => { const r = e.getBoundingClientRect(); const x = (r.left - area.left) / z, y = (r.top - area.top) / z, w = r.width / z, h = r.height / z; if (x > W || x + w < 0) return; d += `<rect x='${x + .5}' y='${y + .5}' width='${w - 1}' height='${h - 1}'/>`; });
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'><g fill='none' stroke='#fff' stroke-width='1'>${d}</g></svg>`;
  const url = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  it.lines.style.webkitMaskImage = it.lines.style.maskImage = url;
};
const draw = (it, t) => {
  const z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1;
  const W = Math.max(1, Math.round(it.el.offsetWidth * z * .6)), H = Math.max(1, Math.round(it.el.offsetHeight * z * .6));
  [it.fill, it.lines].forEach(c => { if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } });
  if (glc.width !== W || glc.height !== H) { glc.width = W; glc.height = H; }
  gl.viewport(0, 0, W, H); gl.uniform2f(un('uRes'), W, H); gl.uniform1f(un('uTime'), t);
  gl.uniform4fv(un('uBl'), new Float32Array(it.c.blobs.flat()));
  gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(un('uGain'), it.c.gain); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  it.fx.clearRect(0, 0, W, H); it.fx.drawImage(glc, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(un('uGain'), it.c.gain * 3.2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  it.lx.clearRect(0, 0, W, H); it.lx.drawImage(glc, 0, 0);
};
const io = new IntersectionObserver(es => es.forEach(e => { const it = items.find(i => i.el === e.target); if (it) it.vis = e.isIntersecting; }), { rootMargin: '200px 0px' });
items.forEach(it => { io.observe(it.el); mask(it); draw(it, 0); });
addEventListener('resize', () => items.forEach(it => { mask(it); draw(it, performance.now() / 1000); }));
document.fonts && document.fonts.ready.then(() => items.forEach(mask));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = 0;
const loop = now => { requestAnimationFrame(loop); if (reduce || document.hidden || now - last < 40) return; last = now; items.forEach(it => it.vis && draw(it, now / 1000)); };
requestAnimationFrame(loop);
})();
