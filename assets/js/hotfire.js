// 07 Hotfire: a rocket nozzle modelled in the shader (ray-marched surface of revolution) with a live exhaust plume.
// The firing follows the hotfire film that used to open the page: an orange start, a green jet, then full thrust
// with a bright core and shock cells, while the chamber turns incandescent and the bell glows red.
// The start itself runs in real time, about .8 s, as soon as the scene is scrolled into; from there
// scroll drives the thrust (0..1) and the scale below fills to 50.000.
(() => {
  const sec = document.querySelector('.hotfire'); if (!sec) return;
  const c = sec.querySelector('.hotfire__gl'), num = sec.querySelector('[data-hotfire-num]'), total = 50000;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uR,uP;uniform float uT,uI,uS,uYaw,uG,uA;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}

// nozzle after the HyNOx thruster, exit radius = 1, exit plane at x = 0, axis along x; the throat sits at x = -2.73
float prof(float x){
 float d=x+2.73;
 if(d<0.)return .22+.29*smoothstep(0.,-.82,d)-.12*smoothstep(-.9,-1.9,d);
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
 float lit=uA*smoothstep(0.,.05,uG);                              // uG: seconds since ignition, uA: engine on
 float spark=exp(-pow((uG-.07)/.05,2.))*uA;                       // the propellant catches inside the bell
 float warm0=1.-smoothstep(.13,.24,uG);                           // the first gas out is orange, then it burns green
 float heat=smoothstep(.12,.95,uI)*smoothstep(.1,1.1,uG);                               // soaks in slowly, behind the jet
 vec3 col=vec3(0.);
 float flick=.93+.07*n2(vec2(uT*17.,3.))+.05*n2(vec2(uT*41.,9.));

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
   m+=vec3(.10,.30,.27)*fr*(.14+.5*uI*lit);
   // heat: starts at the throat, climbs up the chamber in bright lengthwise streaks, reddens the panels of the bell
   float back=-2.62-x,reach=mix(.12,1.75,smoothstep(.1,1.,heat));
   float cham=smoothstep(-.06,.24,back)*(1.-smoothstep(reach-.55,reach,back));
   float lobe=.5+.5*cos(an*7.+.9+1.1*(fbm(vec2(x*1.6-uT*.25,an*1.4))-.5));
   float face=pow(max(dot(n,-rd),0.),.7);
   float ht=heat*cham*(.42+.72*pow(lobe,1.4)*face+.40*(stain-.5));
   float bell=heat*heat*(exp(-pow((x+2.62)/.34,2.))*.62+(.10+.42*pn)*smoothstep(-.35,-1.7,x)*smoothstep(-2.75,-2.3,x));
   if(inside){
    float dp=clamp(-x/2.4,0.,1.);
    m*=.35;
    m+=hot(heat*(.28+dp*1.5))*heat*(.16+2.1*dp*dp)*flick;
    m+=mix(vec3(.16,.62,.50),vec3(1.1,.36,.08),warm0)*lit*(.55+.45*smoothstep(.16,.85,uI))*flick;
    m+=vec3(3.2,1.7,.65)*spark*(.35+.65*dp);   // lit by the jet
   }else{
    m*=1.-.75*clamp(ht*1.4,0.,1.);
    m+=vec3(2.5,.36,.045)*ht+vec3(2.6,1.55,.62)*pow(ht,2.6)*flick;
    m+=vec3(.95,.085,.022)*bell*(.75+.3*brushed);
   }
   // plume light on the lip
   m+=mix(vec3(.35,.9,.75),vec3(1.2,.5,.14),warm0)*lit*(.10+.20*smoothstep(.12,.6,uI)+.35*spark)*smoothstep(-.42,0.,x)*flick;
   col=m;cover=1.;
  }
 }
 // the rest of the engine stays in the dark
 col*=smoothstep(-4.25,-3.35,p.x);

 // ---- plume, along the projected axis
 float X=p.x/cs,Y=p.y,T=uT,Xp=max(X,0.);
 float kick=exp(-pow((uG-.17)/.12,2.));                            // the start is a hard burst that settles into a thin jet
 float jet=lit,pw=max(smoothstep(.16,.85,uI),.8*kick)*uA;
 float front=26.*smoothstep(.03,.40,uG);
 float roll=fbm(vec2(X*.5-T*3.2,T*.5))-.47;
 float y=Y+roll*.16*smoothstep(1.5,12.,X);
 float ay=abs(y);
 float strk=fbm(vec2(X*.55-T*6.5,y*7.+T*.3));                      // fast lengthwise streaks
 float eddy=fbm(vec2(X*1.5-T*5.2,y*3.6-T*.4));                     // eddies on the edges
 // the gas starts behind the near edge of the lip, so it fills the whole visible mouth of the bell
 float ex=smoothstep(-.012,.012,X+sn/cs*.97*sqrt(max(0.,1.-min(Y*Y/.94,1.))));
 float size=mix(.42,1.,pw)*mix(.35,1.,uA),fray=smoothstep(.5,11.,X)+.55*kick;
 float green=34.*smoothstep(.10,.46,uG)-4.;                        // green flame pushes the orange gas out
 float warm=smoothstep(green-1.8,green+1.6,X+(eddy-.5)*3.5);
 // core: a lens that closes at the shock and opens again
 float c1=cos(3.14159*X/6.4),wave=sqrt(c1*c1+.012);
 float cr=(.13+.47*wave*exp(-Xp*.085)+.008*Xp)*size;
 cr*=1.+(eddy-.5)*(.16+.8*fray);
 float cw=.045+.022*Xp;
 float core=1.-smoothstep(cr-cw,cr+cw*1.3,ay);
 float heart=exp(-pow(ay/(cr*.75+.02),2.));
 // envelope: expands out of the bell, then the air squeezes it
 float er=(.74+.20*cos(6.28318*(X-1.5)/6.4)*exp(-Xp*.05)+.030*Xp)*mix(.52,1.,pw);
 er*=1.+(eddy-.5)*(.10+.75*fray);
 float ew=.07+.030*Xp;
 float env=1.-smoothstep(er-ew*1.6,er+ew,ay);
 float skin=exp(-pow((ay-er+.02)/(.10+.02*Xp),2.));
 float tail=exp(-Xp*.055),knot=exp(-pow((mod(X,6.4)-3.9)/.95,2.))*step(0.,X)*exp(-Xp*.06);
 float mask=ex*(1.-smoothstep(front*.55-.3,front,X+(eddy-.3)*min(front*.6,2.5)));
 vec3 pl=vec3(0.);
 pl+=mix(vec3(.27,.60,.54),vec3(.95,.24,.045),warm)*env*(.42+.95*strk)*tail*mix(.45,1.,pw);
 pl+=mix(vec3(.05,.36,.28),vec3(.55,.10,.015),warm)*skin*(.45+.9*eddy)*tail;
 pl+=mix(vec3(.95,2.05,1.68),vec3(2.7,1.15,.30),warm)*core*(.30+.85*strk)*(tail*.80+.70*knot)*mix(.62,1.,pw);
 pl+=mix(vec3(1.25,1.45,1.38),vec3(2.2,1.6,.85),warm)*heart*(exp(-Xp*.55)*.62+.62*knot)*pw;     // white hot at the exit and behind the shock
 pl*=mask*jet*flick;
 col=col*(1.-clamp(core*mask*jet,0.,1.))+pl;

 // ---- light in the air: the jet lights the room green, the chamber orange
 float air=jet*(.35+.65*pw+.8*spark)*flick;
 float along=smoothstep(-1.6,1.8,X)*exp(-Xp*.045)*(1.-smoothstep(front*.6,front+2.5,X));
 col+=mix(vec3(1.),vec3(4.6,.24,.05),warm)*(vec3(.018,.125,.098)*exp(-pow(ay/1.35,1.5))+vec3(.010,.050,.042)*exp(-pow(ay/3.1,1.6)))*along*air*(1.-cover*.85);
 float cd=length(vec2(p.x-clamp(p.x,-3.75,-3.05),p.y));
 float sp=smoothstep(.1,.9,heat)*flick*(1.-cover)*smoothstep(-4.5,-3.4,p.x);
 col+=(vec3(1.0,.30,.045)*exp(-pow(max(cd-.38,0.)/.20,1.15))*.60+vec3(.13,.036,.010)*exp(-cd*cd*.34))*sp;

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
    U = Object.fromEntries(['uR', 'uP', 'uT', 'uI', 'uS', 'uYaw', 'uG', 'uA'].map(k => [k, gl.getUniformLocation(pr, k)]));
  }
  const seg = (p, a, b) => { const t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t); };
  let gt = still ? 9 : 0, amp = still ? 1 : 0; // ignition clock (runs at .6 of real time, the start takes about .8 s), engine on (0..1)
  let q = 1, time = 7; // q: render quality, drops on slow GPUs
  const draw = p => {
    if (!U) return;
    const w = c.clientWidth, h = c.clientHeight, k = Math.min(devicePixelRatio || 1, 1.5) * q, W = Math.round(w * k), H = Math.round(h * k);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; gl.viewport(0, 0, W, H); }
    const narrow = w < 768, ign = seg(p, .03, .82);
    gl.uniform2f(U.uR, W, H); gl.uniform1f(U.uT, time); gl.uniform1f(U.uI, ign); gl.uniform1f(U.uG, gt); gl.uniform1f(U.uA, amp);
    // full thrust shakes the stand a little
    const sh = still ? 0 : amp * (.0011 * seg(ign, .12, .5) + .0030 * Math.exp(-(((gt - .15) / .14) ** 2))), sx = Math.sin(time * 71) + Math.sin(time * 113 + 1), sy = Math.sin(time * 83 + 2) + Math.sin(time * 127);
    gl.uniform2f(U.uP, (narrow ? .55 : .40) + sh * sx * h / w, (narrow ? .72 : .65) + sh * sy); // exit centre, share of the card
    gl.uniform1f(U.uS, narrow ? Math.min(.105, .17 * w / h) : Math.min(.155, .0945 * w / h));
    gl.uniform1f(U.uYaw, .34 - .24 * seg(p, 0, .5)); // the engine turns side-on while it fires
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
    if (cur > .05) { gt += dt * .6; amp = Math.min(1, amp + dt * 14); } else { amp *= Math.exp(-dt * 9); if (amp < .01) amp = gt = 0; }
    paint(cur); raf = on ? requestAnimationFrame(tick) : 0;
  };
  window.ISPHotfire = { draw: (p, t, g = 9) => { time = t; gt = g; amp = p > .05 ? 1 : 0; q = 1; paint(p); } }; // for screenshots and tuning
  sec.classList.add('is-live'); paint(0);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }).observe(sec);
})();
