import * as T from 'three';
import {V,rng} from './core.js';

// One clock per column. The next impact is different in both position and
// strength. Both the air above and the normal of the water read this record.
export const shower=`
 uniform sampler2D wxSeed;
 uniform float wxRain;
 const float spacing=.555;
 vec4 site(vec2 cell){
   return textureLod(wxSeed,(cell+.5)/128.,0.);
 }
 float duration(vec4 seed){return 1.33+.69*seed.z;}
 vec2 jitter(vec4 seed,float index){
   return .224+.552*fract(seed.xy+index*vec2(.618034,.414214));
 }
 float strength(vec4 seed,float index) {
   float k=fract(seed.w*15.371+index*.8191);
   return smoothstep(k*.76,k*.76+.24,wxRain)*(.38+.62*seed.y);
 }
`;

const refraction=shower+`
 uniform sampler2D wxRoof;
 uniform vec4 wxSteps[5];
 uniform int wxCount;
 // The peak and trough carry opposite slopes. The two capillary wavefronts
 // bend the reflected view, the view of the seabed and the solar caustic.
 vec3 ringAt(vec2 d,float radius,float w,float phase){
   float r=length(d);
   float x=(r-radius)/w;
   float a=exp2(-2.*x*x);
   float b=exp2(-2.8*(x+2.4)*(x+2.4));
   float slope=(x*a+(x+2.4)*b*.69)*phase;
   return vec3(d*(slope/max(.0001,r)), (a+.53*b)*phase);
 }
 vec3 showerWake(vec2 p,float footprint){
   vec2 cell=floor(p/spacing);
   vec4 seed=site(cell);
   float T=duration(seed);
   float cycle=t/T+seed.w;
   float age=fract(cycle)*T;
   if(age>.441)return vec3(0.);
   float index=floor(cycle);
   float amp=strength(seed,index);
   vec2 impact=(cell+jitter(seed,index))*spacing;
   vec2 d=p-impact;
   if(dot(d,d)>.0225||textureLod(wxRoof,(impact*2.+vec2(362.,418.))/vec2(1024.,1536.),0.).r>.007)return vec3(0.);
   float width=.0075+.013*age;
   float R=.012+.376*age-.274*age*age;
   float aa=width+.369*footprint;
   float life=smoothstep(.0,.034,age)*(1.-smoothstep(.052,.441,age));
   return ringAt(d,R,aa,amp*life*(width/aa));
 }
 float livingLight=0.,blueCrest=0.;
 vec3 shoeWake(vec2 p,float footprint,vec2 eddy,float froth){
   vec3 wave=vec3(0.);
   for(int i=0;i<5;i++){
     if(i>=wxCount)break;
     vec4 stepAt=wxSteps[i];
     float age=stepAt.z;
     vec2 offset=p-stepAt.xy;
     float rr=dot(offset,offset);
     // Long blue response travels ahead of the ordinary capillary rings.
     // Turbulent patches drift and decay in metres, not in screen pixels.
     if(day<.46&&rr<32.49){
       float f=length(offset)+.146*eddy.y+.066*eddy.x;
       float front=f-age*(4.62-.94*age);
       float spread=.147+.339*age;
       float diff=(front+.083)/spread;
       float rip=exp2(-2.19*diff*diff);
       float roll=exp2(-2.41*pow2(diff+1.71));
       float tail=exp2(-.32*rr)*smoothstep(-.21,.51,-front);
       float life=(1.-smoothstep(.03,1.921,age))*smoothstep(.0,.079,age);
       float lobe=.18+.82*smoothstep(-.41,.672,eddy.x-.24*eddy.y+.763*froth);
       livingLight+=(.746*rip+.369*roll+.279*tail)*life*lobe;
     }
     if(rr>2.8||age>=1.26)continue;
     float life=(1.-smoothstep(.019,1.26,age))*stepAt.w*smoothstep(.0,.034,age);
     float radius=.064+age*(1.52-.399*age);
     float w=.012+.011*age+.271*footprint;
     vec3 first=ringAt(offset,radius,w,.81*life);
     // The breaking edge excites a second, finer population than the
     // broad blue wave. Its light travels with the footfall in world space.
     if(day<.46){
       float band=(sqrt(rr)-radius+.023*eddy.x)/(w*4.+.018);
       blueCrest+=exp2(-1.36*band*band)*life*(.49+.81*froth);
     }
     vec3 returnWave=ringAt(offset-.009*eddy,radius-.108-.102*age,w*.826,.39*life*smoothstep(.041,.163,age));
     float area=smoothstep(.0,.036,.051-rr+age*.32)*(1.-smoothstep(.074,.323,age));
     wave.xy+=.051*eddy*area*life;
     wave.z+=.13*area*froth;
     vec3 front=first+returnWave;
     front.z*=.115+.594*froth;
     wave+=front;
   }
   return wave;
 }
`;
const slopes=`
 vec3 wxLens=vec3(0.);
 if(wxRain>.001 && d<19. && footprint<.124){
   wxLens=showerWake(p,footprint)*(.61*(1.-smoothstep(7.,19.,d))*(1.-smoothstep(.05,.124,footprint)));
 }
 if(wxCount>0 && d<10.){
   vec2 drift=f.xy+.46*g.xy;
   float pearl=smoothstep(-.667,.98,.84*g.x+.67*f.y+.31*c.z);
   wxLens+=shoeWake(p+.0061*drift+.0071*c.xy,footprint,drift,pearl);
 }
 grad+=wxLens.xy;
`;
const glint=`
 vec3 wxCaustic=mix(vec3(.084,.264,.413),vec3(.69,1.,1.18),day);
 wxCaustic=mix(wxCaustic,vec3(1.021,.657,.365),gold);
 sea+=wxCaustic*wxLens.z*(.577-.195*shade);
 if(day<.46&&livingLight+blueCrest>.0003){
    float blue=1.-smoothstep(.03,.46,day);
    vec2 drift=p+.024*vec2(sin(.751*t),cos(t*.55))+.009*f.xy+.011*g.xy;
    vec2 cells=drift*vec2(16.44,15.81)*axis;
    vec4 seed=site(floor(cells));
    vec2 offset=fract(cells)-(.193+.614*seed.xy);
    float width=max(.071,.091*seed.w+4.8*footprint);
    float blink=.627+.373*sin(33.21*seed.w+t*(3.436+seed.z*4.22));
    float radial=dot(offset,offset)/(width*width);
    float glitter=(exp2(-1.613*radial)+.043*exp2(-.24*radial))*smoothstep(.21,.83,seed.z)*blink;
    float lum=livingLight/(1.49+.79*livingLight);
    vec3 turquoise=mix(vec3(.021,.257,1.174),vec3(.031,.727,.936),clamp(.53+.53*a.z+.471*b.x,.0,1.));
    sea+=blue*lum*(turquoise*(.743+.33*closeWater)+vec3(.296,1.911,2.986)*wxLens.z);
    vec3 crest=vec3(.041,.619,1.42)*blueCrest*(.57+.43*c.x);
    float spark=min(1.,.827*livingLight+2.313*blueCrest);
    sea+=blue*closeWater*(crest+vec3(1.72,4.41,5.03)*glitter*spark);
 }
`;

// No screen-space decal and no second water draw. Keep the original material
// in clear weather so an idle scene pays no per-pixel cost. Both variants
// share the sea's uniform records, including the planar reflection and chart.
export function waterContact(scene){
 const sea=scene.getObjectByName('Sea • moving shallows');
 const regular=sea.material;
 const motion=regular.vertexShader.split(/void\s+main\s*\(/,1)[0].replaceAll('varying vec3','vec3');
 const seed=rng(1670083),data=Uint8Array.from({length:128*128*4},()=>seed()*256);
 const grid=new T.DataTexture(data,128,128);
 grid.wrapS=grid.wrapT=T.RepeatWrapping;
 grid.needsUpdate=true;
 const u={...regular.uniforms,wxRain:{value:0},wxSeed:{value:grid},wxCount:{value:0},
   wxSteps:{value:Array.from({length:5},()=>new T.Vector4())},
   wxCars:{value:Array.from({length:3},()=>new T.Vector4())},
   wxBoat:{value:new T.Vector4()},wxAir:{value:V()},wxScreen:{value:720},wxVeil:{value:1}};
 const source=regular.fragmentShader.replace('void main()',refraction+'\nvoid main()')
    .replace('vec3 N=normalize(vec3(-grad.x,1.,-grad.y));',slopes+'\n$&')
    .replace('float haze=1.-exp(-pow2(d*density',glint+'\n$&');
 const wet=new T.ShaderMaterial({vertexShader:regular.vertexShader,fragmentShader:source,uniforms:u,side:regular.side});
 wet.name='波间 · 雨落与足音';
 return {u,motion,variants:[new T.Mesh(sea.geometry,wet)],active(on){
    if(on)sea.material=wet;else if(sea.material===wet)sea.material=regular;
 }};
}
