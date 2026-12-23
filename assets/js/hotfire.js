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

// nozzle after the HyNOx thruster, exit radius = 1, exit plane at x = 0, axis along x; the throat sits at x = -2.73
float prof(float x){
 float d=x+2.73;
 if(d<0.)return .22+.29*smoothstep(0.,-.82,d)-.04*smoothstep(-1.,-1.8,d);
 float t=clamp((sqrt(d*d+.007)-.084)/2.647,0.,1.);
 return .22+.78*(1.-pow(1.-t,1.9));
}
// eight recessed panels between raised ribs: a sharp step behind the throat, running out towards the lip
float panel(float x,float an){
 float a=abs(fract(an*1.27324+.14)-.5);
 return (1.-smoothstep(.325,.35,a))*smoothstep(-2.045,-2.02,x)*(1.-smoothstep(-1.7,-.25,x));
}
float map(vec3 q){
 float r=length(q.yz),x=q.x,o=r-prof(x),cut=0.;
 if(abs(o)<.12&&x<0.)cut=panel(x,atan(q.z,q.y))*.034;
 float d=max(max(o-.03+cut,-.022-o),x+.012);
 d=max(d*.74,-(x+4.8));
 d=min(d,length(vec2(x+2.73,r-.235))-.03);                        // weld at the throat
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
   float brushed=n2(vec2(x*2.2,an*46.))*.6+n2(vec2(x*5.,an*17.))*.4;   // lengthwise, as on the real bell
   float stain=fbm(vec2(x*2.6+4.,an*2.2));
   vec3 nw=vec3(n.x*cs+n.z*sn,n.y,-n.x*sn+n.z*cs),rw=vec3(rf.x*cs+rf.z*sn,rf.y,-rf.x*sn+rf.z*cs);
   float fr=pow(1.-max(dot(n,-rd),0.),3.);
   // bare metal: soot-brown at the throat, pale steel at the lip
   float pale=smoothstep(-1.9,-.2,x+(stain-.5)*.7);
   vec3 base=mix(vec3(.235,.178,.140),vec3(.45,.49,.51),pale);
   base=mix(base,vec3(.085,.080,.076),smoothstep(-2.5,-2.95,x));
   base*=.72+.38*brushed+.30*(stain-.5);
   float pn=panel(x,an),edge=smoothstep(.05,.5,pn)*(1.-smoothstep(.5,.95,pn));
   base*=1.-.16*pn-.5*edge;
   float key=pow(clamp(dot(nw,normalize(vec3(.12,.80,.58)))*.62+.38,0.,1.),1.9);
   vec3 m=base*(key*1.25+.03);
   m+=mix(vec3(.30,.25,.21),vec3(.46,.54,.58),pale)*box(rw.y,.45,.95,.32)*(.25+.75*brushed)*.34;
   m+=vec3(.10,.30,.27)*fr*(.14+.5*uI);
   // heat: a dull glow around the throat, the lip stays metal
   float hz=exp(-pow((x+2.55)/.55,2.))*.62+.20*exp(-pow((x+1.7)/.6,2.));
   float ht=heat*hz*(.85+.3*stain);
   if(inside){
    float dp=clamp(-x/2.4,0.,1.);
    m*=.35;
    m+=hot(heat*(.28+dp*1.5))*heat*(.16+2.1*dp*dp)*flick;
   }else m+=hot(ht)*ht*(.10+.75*pow(max(dot(n,-rd),0.),1.3))*(.7+.45*brushed)*flick;
   // plume light on the lip
   m+=vec3(.35,.9,.75)*uI*.11*smoothstep(-.35,0.,x);
   col=m;cover=1.;
  }
 }
 // the rest of the engine stays in the dark
 col*=smoothstep(-3.08,-2.25,p.x);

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
 col+=vec3(.085,.026,.008)*heat*exp(-dot(p+vec2(1.9,0.),p+vec2(1.9,0.))*.5)*(1.-cover*.7)*smoothstep(-4.,-1.6,p.x);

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
    gl.uniform2f(U.uP, narrow ? .57 : .32, narrow ? .72 : .65); // exit centre, share of the card
    gl.uniform1f(U.uS, narrow ? Math.min(.105, .195 * w / h) : Math.min(.165, .105 * w / h));
    gl.uniform1f(U.uYaw, .56 - .22 * seg(p, 0, 1)); // the engine turns side-on while it fires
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
