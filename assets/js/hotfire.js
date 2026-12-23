// 07 Hotfire: a rocket nozzle modelled in the shader (ray-marched surface of revolution) with a live exhaust plume.
// Scroll drives ignition (0..1): the bell heats up, the plume runs out of it, the scale below fills to 50.000.
(() => {
  const sec = document.querySelector('.hotfire'); if (!sec) return;
  const c = sec.querySelector('.hotfire__gl'), num = sec.querySelector('[data-hotfire-num]'), total = 50000;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uR,uP;uniform float uT,uI,uS,uYaw;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}

// nozzle, exit radius = 1, exit plane at x = 0, axis along x; the throat sits at x = -2.5
float prof(float x){
 float t=clamp((x+2.5)/2.5,0.,1.);
 return mix(.32,1.,1.-pow(1.-t,1.75))+.42*smoothstep(-2.5,-3.4,x);
}
float map(vec3 q){
 float r=length(q.yz),x=q.x;
 float shell=abs(r-prof(x))-.028;
 float d=max(shell*.72,x);
 d=max(d,-(x+4.6));
 d=min(d,length(vec2(x+.03,r-1.015))-.045);                       // rolled lip
 d=min(d,length(vec2(x+1.25,r-prof(-1.25)-.03))-.05);             // stiffener
 vec2 f=abs(vec2(x+2.02,r-prof(-2.02)-.04))-vec2(.1,.13);         // manifold ring
 d=min(d,length(max(f,0.))+min(max(f.x,f.y),0.)-.025);
 return d*.9;
}
vec3 nor(vec3 p){vec2 e=vec2(.004,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
vec3 hot(float t){return vec3(.95,.20,.035)*smoothstep(0.,.7,t)+vec3(.35,.42,.10)*smoothstep(.5,1.15,t)+vec3(.2,.38,.4)*smoothstep(1.05,1.8,t);}
float box(float v,float a,float b,float s){return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v));}

void main(){
 vec2 uv=gl_FragCoord.xy/uR;
 vec2 p=(gl_FragCoord.xy-uP*uR)/(uS*uR.y);                        // exit centre at 0, 1 = exit radius
 float cs=cos(uYaw),sn=sin(uYaw);
 float heat=smoothstep(0.,.45,uI);
 vec3 col=vec3(0.);
 float flick=.94+.06*n2(vec2(uT*9.,3.));

 // ---- nozzle
 float cover=0.;
 if(p.x<.75&&abs(p.y)<1.25){
  vec3 rd=normalize(vec3(p.x*.012,p.y*.012,-1.));
  vec3 ro=vec3(p,5.);
  // world -> nozzle space (yaw turns the exit towards the viewer)
  mat3 M=mat3(cs,0.,-sn, 0.,1.,0., sn,0.,cs);
  ro=M*ro;rd=M*rd;
  float t=0.,d=1.;
  for(int i=0;i<96;i++){d=map(ro+rd*t);if(d<.002||t>12.)break;t+=d;}
  if(d<.012&&t<12.){
   vec3 q=ro+rd*t,n=nor(q),rf=reflect(rd,n);
   float r=length(q.yz),x=q.x;
   bool inside=dot(n.yz,q.yz)<0.&&x<-.03;
   float an=atan(q.z,q.y);
   float brushed=n2(vec2(x*90.,an*3.))*.5+n2(vec2(x*34.,an*1.5))*.5;
   float fr=pow(1.-max(dot(n,-rd),0.),3.);
   // studio light: a long cool softbox above, a thin strip below, a teal rim
   vec3 m=vec3(.012,.015,.017);
   vec3 rw=normalize(vec3(rf.x*cs+rf.z*sn,rf.y,-rf.x*sn+rf.z*cs));
   m+=vec3(.50,.60,.64)*box(rw.y,.38,.92,.34)*(.3+.6*brushed)*1.05;
   m+=vec3(.16,.34,.33)*box(rw.y,-.80,-.50,.24)*(.5+.4*brushed)*.6;
   m+=vec3(.22,.5,.46)*fr*.42;
   m*=.8+.2*sin(x*46.)*smoothstep(-1.95,-1.8,x)*(1.-smoothstep(-.2,-.05,x));   // fine cooling channels
   // heat: hottest just after the throat, fading towards the lip
   float hz=exp(-pow((x+1.62)/.62,2.))*.80+.20*exp(-pow((x+.75)/.7,2.));
   float ht=heat*hz*(.92+.16*fbm(vec2(x*2.5,an*2.)));
   if(inside){
    float dp=clamp(-x/2.4,0.,1.);
    m*=.35;
    m+=hot(heat*(.28+dp*1.5))*heat*(.16+2.1*dp*dp)*flick;
   }else m=m*(1.-.35*ht)+hot(ht)*ht*(.12+1.0*pow(max(dot(n,-rd),0.),1.3))*(.7+.45*brushed)*flick;
   // plume light on the lip
   m+=vec3(.35,.9,.75)*uI*.11*smoothstep(-.35,0.,x);
   col=m;cover=1.;
  }
 }
 // the rest of the engine stays in the dark
 col*=smoothstep(-2.35,-1.0,p.x);

 // ---- plume, along the projected axis
 float X=p.x/cs,Y=p.y;
 float T=uT;
 float go=smoothstep(.05,.92,uI);
 float front=mix(.5,19.,go*go*.45+go*.55);
 float wob=(fbm(vec2(X*.55-T*2.6,T*.35))-.47)*.10*smoothstep(.5,9.,X);
 float y=Y+wob;
 float ex=smoothstep(-.32,.22,X-.0+ (1.-sqrt(max(0.,1.-min(y*y,1.))))*sn*.9);
 float P=2.9;                                                     // shock cell length
 float ph=X/P,cell=fract(ph),ci=floor(ph);
 float dec=exp(-max(X,0.)*.13);
 float B=.90+.05*X*.55+.10*sin(3.14159*cell)*dec;                 // jet boundary
 float bil=fbm(vec2(X*.8-T*3.4,y*2.2+T*.2));
 float wsp=fbm(vec2(X*.42-T*2.4,y*5.5-T*.15));
 float ay=abs(y);
 float body=exp(-pow(ay/(B*.86),2.6));
 float shear=exp(-pow((ay-B*.9)/(.13+.028*X),2.));
 // oblique shocks: they cross on the axis at the end of every cell
 float arc=abs(cos(3.14159*ph));
 float dq=exp(-max(X,0.)*.19);
 float sh=exp(-pow((ay-arc*B*.66)/(.085+.07*arc+.02*X),2.))*dq;
 float kn=exp(-pow((cell-.5)*P/.62,2.)-pow(y/(.10+.012*X),2.))*dq*smoothstep(-.1,.4,X);
 float core=exp(-pow(y/(.26+.035*X),2.))*exp(-max(X,0.)*.12);
 float tail=exp(-max(X,0.)*.075);
 float mask=ex*(1.-smoothstep(front-3.2,front,X+bil*2.2))*smoothstep(.04,.24,uI);
 float soft=exp(-pow(ay/(B*.80),2.));
 float gas=smoothstep(.12,.85,bil);
 vec3 pl=vec3(0.);
 pl+=vec3(.055,.34,.28)*mix(soft,body,.35)*(.18+1.25*gas)*.80*tail;
 pl+=vec3(.10,.50,.40)*shear*wsp*wsp*1.15*tail;
 pl+=vec3(.34,.74,.68)*sh*(.25+.9*gas)*.34;
 pl+=vec3(.50,.88,.82)*core*(.15+.7*gas)*.62;
 pl+=vec3(.90,1.,.97)*kn*(.75+.3*gas);
 pl+=vec3(1.,.42,.12)*exp(-max(X,0.)*1.3)*soft*.42;               // still glowing where it leaves the bell
 pl*=mask*flick;
 col=col*(1.-.45*clamp(body*mask,0.,1.)*step(.0,X+sn))+pl;

 // ---- soft light in the air
 float halo=exp(-pow(ay/2.1,1.35))*smoothstep(-2.5,3.,X)*exp(-max(X,0.)*.05)*go;
 col+=vec3(.010,.058,.048)*halo*(.7+.6*fbm(p*.5-vec2(T*.25,0.)));
 col+=vec3(.085,.026,.008)*heat*exp(-dot(p+vec2(.9,0.),p+vec2(.9,0.))*.42)*(1.-cover*.7)*smoothstep(-3.4,-1.,p.x);

 col=1.-exp(-col*1.35);
 col+=(h1(gl_FragCoord.xy+fract(uT))-.5)/255.*2.5;
 gl_FragColor=vec4(max(col,0.),1.);
}`;

  const gl = c && c.getContext('webgl', { antialias: false, alpha: false });
  let U = null;
  if (gl) {
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['uR', 'uP', 'uT', 'uI', 'uS', 'uYaw'].map(k => [k, gl.getUniformLocation(pr, k)]));
  }
  const seg = (p, a, b) => { const t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t); };
  let q = 1, time = 7; // q: render quality, drops on slow GPUs
  const draw = p => {
    if (!U) return;
    const w = c.clientWidth, h = c.clientHeight, k = Math.min(devicePixelRatio || 1, 1.5) * q, W = Math.round(w * k), H = Math.round(h * k);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; gl.viewport(0, 0, W, H); }
    const narrow = w < 768, ign = seg(p, .03, .82);
    gl.uniform2f(U.uR, W, H); gl.uniform1f(U.uT, time); gl.uniform1f(U.uI, ign);
    gl.uniform2f(U.uP, narrow ? .34 : .22, narrow ? .72 : .65); // exit centre, share of the card
    gl.uniform1f(U.uS, narrow ? Math.min(.115, .24 * w / h) : Math.min(.165, .11 * w / h));
    gl.uniform1f(U.uYaw, .62 - .24 * seg(p, 0, 1)); // the engine turns side-on while it fires
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const paint = p => {
    const n = seg(p, .03, .88);
    sec.style.setProperty('--fill', n.toFixed(4));
    num.textContent = (Math.round(total * n / 10) * 10).toLocaleString('de-DE');
    draw(p);
  };
  if (still) { paint(1); addEventListener('resize', () => paint(1)); return; }

  const target = () => { const r = sec.getBoundingClientRect(), d = r.height - innerHeight; return d > 0 ? Math.min(1, Math.max(0, -r.top / d)) : 1; };
  let cur = 0, raf = 0, on = false, last = 0, slow = 0;
  const tick = now => {
    const dt = Math.min(.1, (now - last) / 1000); last = now; time += dt;
    slow = dt > .03 ? slow + 1 : Math.max(0, slow - 1); if (slow > 20 && q > .6) { q -= .2; slow = 0; }
    const t = target(); cur += (t - cur) * (1 - Math.exp(-dt * 8)); if (Math.abs(t - cur) < .0004) cur = t;
    paint(cur); raf = on ? requestAnimationFrame(tick) : 0;
  };
  window.ISPHotfire = { draw: (p, t) => { time = t; q = 1; paint(p); } }; // for screenshots and tuning
  sec.classList.add('is-live'); paint(0);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }).observe(sec);
})();
