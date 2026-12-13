// The same 3D arc drives a curved filament and its point of light. The water
// camera reprojects the tangent and the diffraction halo independently.
export const motion=/* glsl */ `
 uniform float when, energy, pixel;
 attribute vec4 center, drift, shape, lamp, ink;
 varying vec3 glow;
 varying vec4 p;
 varying float phase;
 void main(){
    float age=when-center.w;
    float life=shape.x;
    if(age<=0. || age>=life){gl_Position=vec4(2.,2.,2.,1.);return;}
    float w=age/life, seed=drift.w;
    #ifdef STARS
      float t=age;
    #else
      float u=position.y;
      float lag=min(age,shape.y)*u;
      float t=max(0.,age-lag);
    #endif
    float a=t/life;
    vec3 off,vel;
    float g=shape.z;
    bool rise=g<0.&&g>=-1.;
    if(rise){
      float e=a*(1.55-.55*a);
      off=drift.xyz*e;
      vel=drift.xyz*((1.55-1.1*a)/life);
      off.x+=.073*sin(21.*t+seed)+.21*sin(4.8*t);
      off.z+=.11*sin(18.*t+33.);
    }else{
      bool spray=g<0.;
      float brake=spray?2.37:1.48;
      float att=exp(-brake*t);
      float sway=sin(seed+t*4.);
      float curl=(spray?.038:.063)+t*(spray?.045:.071);
      off=drift.xyz*(1.-att);
      vel=drift.xyz*(brake*att);
      off+=vec3(.162*t*t+sway*curl,-.5*abs(g)*t*t,cos(seed-t*3.)*curl);
      vel+=vec3(.324*t+4.*curl*cos(seed+t*4.),-abs(g)*t,3.*curl*sin(seed-t*3.));
    }
    vec3 world=center.xyz+off;
    vec4 eye=viewMatrix*vec4(world,1.);
    float px=max(.0001,-eye.z*pixel/projectionMatrix[1][1]);
    float thin=max(ink.a,px*.97);
    float sparkle=max(0.,sin(29.*t+seed*11.)*.69+.35*cos(42.*w-seed));
    float loss=1.-smoothstep(.62,1.,w);
    float cut=mix(1.,.19+1.49*sparkle,smoothstep(.36,.8,w)*lamp.a);
    float gain=shape.w*energy*loss*cut*min(1.,ink.a/max(.001,thin))*
               smoothstep(-.019,.029,age)*smoothstep(-.1,.31,world.y);
    if(rise)gain*=smoothstep(0.,.16,a);
    else gain*=(.4+.6*smoothstep(0.,.228,t))*(.7+.3*smoothstep(.18,.57,age));
    vec3 tint=mix(lamp.rgb,ink.rgb,smoothstep(.18,.65,a));
    if(!rise)tint=mix(tint,vec3(1.,.66,.29),.323*(1.-smoothstep(.016,.137,t)));
    glow=tint*gain;
    phase=seed+t*7.23;
    #ifdef STARS
      float dust=step(shape.y,0.);
      float twinkle=pow(max(0.,cos(9.7*age+seed*11.)),8.);
      float glint=smoothstep(.74,.94,fract(seed*29.57))*twinkle;
      float size=(3.88+3.6*glint)*thin;
      eye.xy+=size*position.xy;
      p=vec4(position.xy*(1.+.93*glint),glint,dust);
      glow*=mix((.66+.55*twinkle)*smoothstep(.08,.39,age),.67+twinkle,dust);
    #else
      vec3 line=mat3(viewMatrix)*vel;
      vec2 dir=line.xy-eye.xy*line.z/min(-.1,eye.z);
      vec2 tangent=normalize(dir+.0001);
      vec2 side=vec2(-tangent.y,tangent.x);
      float cap=position.z;
      float width=thin*(1.13-.57*u)*(.78+.22*loss);
      eye.xy+=width*(position.x*side+cap*tangent);
      float head=length(dir)*lag/width;
      p=vec4(position.x,head-cap,u,lamp.a);
    #endif
    gl_Position=projectionMatrix*eye;
 }
`;
export const filament = /* glsl */ `
 varying vec3 glow;
 varying vec4 p;
 varying float phase;
 void main(){
   float x=p.x, y=p.y;
   float d=x*x+min(y,0.)*min(y,0.);
   float tip=exp(-5.*(x*x+y*y));
   float edge=exp(-10.*d)+.187*exp(-2.02*d);
   float depth=1.-p.z;
   float flicker=.51+.49*cos(phase*4.72+p.z*36.);
   float dust=mix(1.,.21+1.76*flicker*flicker*flicker,p.w);
   float lobe=edge*depth*depth*dust;
   vec3 ray=glow*(lobe+1.1*tip);
   ray+=vec3(1.,.77,.51)*tip*max(glow.r,max(glow.b,glow.g))*.105;
   gl_FragColor=vec4(ray,1.);
 }
`;
export const star=/* glsl */ `
 varying vec3 glow;
 varying vec4 p;
 void main(){
   vec2 xy=abs(p.xy);
   float d=dot(xy,xy);
   float tip=exp(-d*62.);
   float spokes=exp(-xy.y*39.-xy.x*2.7)+exp(-xy.x*39.-xy.y*3.28);
   float halo=.23*exp(-d*12.)+.048*exp(-d*3.3);
   float lens=spokes*p.z*.84;
   vec3 core=glow*(halo+lens+tip*(.25+1.73*p.w));
   core+=(tip+spokes*p.z)*(.067+.15*p.w)*max(glow.r,max(glow.g,glow.b))*vec3(1.,.86,.68);
   gl_FragColor=vec4(core,1.);
 }
`;

// The colour of the heart lingers after the flash. Lit flecks and small
// wind-swept clouds drift down through the expanding envelope.
export const cloudVertex=/* glsl */ `
 uniform float when, energy;
 attribute vec4 focus, ember, heart;
 varying vec3 haze,light,uvw;
 varying float fan;
 void main(){
   float t=when-focus.w;
   float end=(ember.w<0.?1.62:(ember.w<9.?1.83:5.8));
   if(t<0. || t>end){gl_Position=vec4(2.,2.,2.,1.);return;}
   fan=step(ember.w,0.);
   vec3 drift=mix(vec3(.48*t*t,-1.19*t*t,0.),vec3(.13*t,t*.63,0.),fan);
   vec4 p=viewMatrix*vec4(focus.xyz+drift,1.);
   float rad=abs(ember.w)*mix(.42+1.13*(1.-exp(-1.74*t))+.08*t,1.,fan);
   float power=energy*heart.w*(1.-smoothstep(.53*end,end,t));
   haze=ember.rgb*power;
   light=heart.rgb*power;
   uvw=vec3(position.xy,t);
   p.xy+=rad*position.xy;
   gl_Position=projectionMatrix*p;
 }
`;
export const cloudFragment=/* glsl */ `
 varying vec3 haze,light,uvw;
 varying float fan;
 float hash(vec2 p){
   vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
 }
 float cloud(vec2 p){
   vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
   return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.,1.)),b.x),b.y);
 }
 void main(){
   vec2 uv=uvw.xy;
   float d=dot(uv,uv),t=uvw.z;
   if(d>1.) discard;
   vec2 p=uv*5.1+vec2(.037,.19)*t;
   float smoke=.62*cloud(p)+.25*cloud(p*2.63)+.13*cloud(p*7.25);
   float dust=smoothstep(.18,.84,smoke);
   float decay=exp(-.73*t)*(1.-smoothstep(2.41,5.5,t));
   float fog=(.163*dust+.027)*exp(-d*3.8)*decay;
   float flash=exp(-t*12.);
   float core=flash*(10.*exp(-d*1170.)+1.3*exp(-d*72.)+.44*exp(-d*8.));
   float lens=exp(-abs(uv.y)*221.-abs(uv.x)*3.5)+.35*exp(-abs(uv.x)*109.-abs(uv.y)*6.);
   float corona=.057*exp(-d*4.)+.223*exp(-d*37.)+.406*exp(-d*266.);
   float edge=abs(sqrt(d)-(.22+.31*(1.-exp(-2.7*t))));
   vec3 mist=mix(haze,light,min(1.,t*.22))*fog;
   vec3 rim=haze*exp(-edge*edge*97.)*(.022+.083*dust);
   vec3 glow=decay*(rim+light*corona);
   vec3 flashColor=mix(haze,light,.46)+.48*dot(haze,vec3(.66,.51,.39))*vec3(1.,.73,.43);
   vec3 rgb=mist+glow+flashColor*(core+flash*lens*.55);
   if(fan>.5){
      float pulse=smoothstep(0.,.083,t)*(1.-smoothstep(.46,1.62,t));
      rgb=(light*(.124*exp(-d*7.)+.56*exp(-d*132.))+haze*(.06+.14*dust)*exp(-d*3.5))*pulse;
   }
   gl_FragColor=vec4(rgb,1.);
 }
`;
