// Gas-plume backgrounds: soft light swirls on a dark-turquoise gradient.
// <canvas data-plume data-cx=".5" data-cy="1" data-ang="90" data-len="1"> — source point (0..1, y from top),
// flow direction in degrees (90 = up), plume length relative to the canvas diagonal.
(() => {
  const cs = [...document.querySelectorAll('canvas[data-plume]')];
  if (!cs.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;
uniform vec2 uR;uniform float uT,uBoost,uLen;uniform vec2 uSrc,uDir;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int k=0;k<5;k++){s+=a*n(p);p=m*p;a*=.5;}return s;}
void main(){
 vec2 uv=gl_FragCoord.xy/uR;float asp=uR.x/uR.y;
 vec2 q=(uv-uSrc)*vec2(asp,1.);
 vec2 d=normalize(uDir),nrm=vec2(-d.y,d.x);
 float along=dot(q,d)/uLen,across=dot(q,nrm)/uLen;
 float t=uT*.045;
 // plume coordinates: flow streams away from the source and widens
 vec2 pc=vec2(across*2.2,along*1.6-t*1.4);
 vec2 w=vec2(fbm(pc*1.3+vec2(0.,t)),fbm(pc*1.3+vec2(5.2,1.3-t)));
 float sm=fbm(pc*1.1+2.4*w+vec2(t*.3,0.));
 float sw=fbm(pc*2.6+3.2*w-vec2(0.,t*1.6));
 float width=.10+.55*max(along,0.);
 float cone=exp(-pow(across/width,2.))*smoothstep(-.06,.12,along)*exp(-max(along,0.)*.75);
 float body=cone*(.35+1.1*sm*sm)+.18*cone*sw;
 float core=exp(-pow(across/(.03+.12*max(along,0.)),2.))*exp(-max(along,0.)*3.)*smoothstep(-.03,.05,along);
 // ambient haze so the whole field breathes
 float haze=fbm(q*1.4+vec2(t*.6,-t*.4)+1.7*w);
 vec3 base=mix(vec3(.004,.02,.022),vec3(.012,.075,.075),smoothstep(1.2,-.2,length(q)));
 vec3 teal=vec3(.10,.55,.52),mint=vec3(.55,.95,.86),white=vec3(.92,1.,.97);
 vec3 c=base+teal*haze*haze*.16;
 c+=teal*body*(.75+.5*uBoost);
 c+=mint*pow(body,2.2)*(.55+.6*uBoost);
 c+=white*core*(.45+.5*uBoost);
 // soft shock diamonds near the nozzle
 float sh=pow(.5+.5*cos(along*38.-t*2.),6.)*core*.6;
 c+=mint*sh;
 c+=(h(gl_FragCoord.xy+fract(uT))-.5)/255.*3.;
 gl_FragColor=vec4(c,1.);
}`;
  const items = cs.map(c => {
    const gl = c.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) { c.classList.add('no-gl'); return null; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k), d = c.dataset, a = (+d.ang || 90) * Math.PI / 180;
    gl.uniform2f(U('uSrc'), +(d.cx ?? .5), 1 - +(d.cy ?? 1)); gl.uniform2f(U('uDir'), Math.cos(a), Math.sin(a)); gl.uniform1f(U('uLen'), +d.len || 1);
    return { c, gl, uR: U('uR'), uT: U('uT'), uB: U('uBoost'), vis: false, boost: 0, target: 0, off: Math.random() * 40 };
  }).filter(Boolean);
  const res = 0.5;
  const size = it => {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(it.c.clientWidth * dpr * res)), h = Math.max(1, Math.round(it.c.clientHeight * dpr * res));
    if (it.c.width !== w || it.c.height !== h) { it.c.width = w; it.c.height = h; it.gl.viewport(0, 0, w, h); }
  };
  const draw = (it, t) => { size(it); it.gl.uniform2f(it.uR, it.c.width, it.c.height); it.gl.uniform1f(it.uT, t + it.off); it.gl.uniform1f(it.uB, it.boost); it.gl.drawArrays(it.gl.TRIANGLES, 0, 3); };
  const io = new IntersectionObserver(es => es.forEach(e => { const it = items.find(i => i.c === e.target); if (it) { it.vis = e.isIntersecting; if (still && it.vis) draw(it, 0); } }), { rootMargin: '100px' });
  items.forEach(it => io.observe(it.c));
  addEventListener('resize', () => items.forEach(it => it.vis && draw(it, performance.now() / 1000)));
  window.ISPPlume = { boost(c, v) { const it = items.find(i => i.c === c); if (it) it.target = v; } };
  if (still) return;
  const loop = now => {
    const t = now / 1000;
    items.forEach(it => { if (!it.vis) return; it.boost += (it.target - it.boost) * .06; draw(it, t); });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
