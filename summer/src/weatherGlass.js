import {sat} from './core.js';

// Work in metres on the actual panes, including their rounded corners.
// Large beads break loose and leave a thin wet track. Wind draws them
// backwards along a moving coach. Fine pinned droplets dry independently.
const mist=`
 uniform sampler2D wxSeed;
 uniform float wxRain,wxVelocity;
 vec4 pinned(vec2 p,float aa){
   vec2 g=p/.058;
   vec4 seed=textureLod(wxSeed,(floor(g)+.5)/128.,0.);
   float t=btTime*(.123+.26*seed.w)+seed.g;
   float age=fract(t);
   vec2 centre=.126+.748*fract(seed.rb+floor(t)*vec2(.382,.614));
   vec2 d=(fract(g)-centre)*.058;
   float r=.00097+.00288*seed.w*seed.w;
   float emerge=smoothstep(0.,.049,age)*(1.-smoothstep(.86,1.,age));
   float scatter=smoothstep(seed.x*1.28,seed.x*1.28+.2,wxRain);
   float alpha=(1.-smoothstep(r-.4*aa,r+.63*aa,length(d)))*emerge*scatter;
   return vec4(d/r,alpha,0.);
 }
 vec4 runners(vec2 p,float aa,float signX){
   vec2 scale=vec2(.191,.293);
   vec2 g=p/scale;
   g.y+=fract(floor(g.x)*.618034);
   vec4 seed=textureLod(wxSeed,(floor(g)+vec2(33.5,65.5))/128.,0.);
   float t=btTime*(.181+.276*seed.w)+seed.z;
   float age=fract(t);
   vec2 c=fract(seed.xy+floor(t)*vec2(.382,.614));
   vec2 start=vec2(.36+.27*c.x,.648+.216*c.y)*scale;
   float stick=.193+.237*c.y;
   float slide=smoothstep(stick,.876,age);
   float moving=4.*slide*(1.-slide);
   vec2 lengthwise=vec2(-signX*(.006+.052*wxVelocity),-.149);
   vec2 q=fract(g)*scale-start;
   q.x+=.0011*sin(86.*q.y+23.*seed.x);
   vec2 d=q-lengthwise*slide;
   d.y*=.916-.348*moving;
   float r=(.0033+.0038*c.y)*(.69+.48*smoothstep(.0,stick,age));
   float scatter=smoothstep(seed.x*1.04,seed.x*1.04+.187,wxRain);
   float fade=smoothstep(0.,.069,age)*(1.-smoothstep(.79,.993,age))*scatter;
   float a=1.-smoothstep(r-.5*aa,r+.671*aa,length(d));
   float portion=clamp(dot(q,lengthwise)/dot(lengthwise,lengthwise),0.,slide);
   float trail=length(q-lengthwise*portion);
   float tail=(1.-smoothstep(.00044,.00139+aa,trail))*(1.-smoothstep(.0,.43,slide-portion));
   return vec4(d/r,a*fade,.172*tail*fade);
 }
`;
const windowFilm=`
 float wxRange=length(vBtWorld-cameraPosition);
 if(wxRange<8.51&&abs(vCarN.x)>.95){
   float wxSide=sign(vCarN.x);
   float wxCar=floor((vCarUV.x+.31)*.5);
   vec2 pane=vCarPos.zy+vec2(7.65*wxCar,5.73*wxSide);
   float footprint=clamp(length(fwidth(pane))*.71,.00018,.009);
   vec4 lens=pinned(pane,footprint);
   vec4 slide=runners(pane,footprint,wxCar>1.5?-1.:1.);
   if(slide.z>lens.z)lens=slide;
   float wt=max(lens.z,slide.w)*(1.-smoothstep(2.1,8.51,wxRange));
   if(wt>.001){
     vec2 offset=lens.xy/max(1.,length(lens.xy));
     float h=sqrt(max(.0,1.-dot(offset,offset)));
     vec3 dir=normalize(vBtWorld-cameraPosition);
     vec3 tangent=normalize(cross(normalize(vBtNormal),vec3(0.,1.,0.)))*wxSide;
     vec3 bend=normalize(dir-.96*(tangent*offset.x+vec3(.0,offset.y,.0)));
     vec3 sky=btProbe(vec3(bend.x,abs(bend.y)+.03,bend.z),1.6);
     vec3 blue=mix(vec3(.023,.089,.152),vec3(.018,.22,.327),btDay);
     vec3 colour=mix(blue,sky,smoothstep(-.19,.22,bend.y));
     float glint=pow(max(.0,dot(vec3(offset,h),normalize(vec3(-.413,.54,.71)))),26.);
     float focus=pow(max(.0,dot(vec3(offset,h),normalize(vec3(.214,-.789,.589)))),7.);
     vec3 tint=mix(vec3(.364,.715,1.017),vec3(.932,1.081,1.137),btDay);
     colour=.713*colour+tint*(1.61*glint+.831*focus+.164*(1.-h));
     float a=wt*(.459+.257*(1.-h)+.177*glint);
     diffuseColor.a+=a*(1.-diffuseColor.a);
     outgoingLight=mix(outgoingLight,colour,a/max(.001,diffuseColor.a));
   }
 }
`;
export function windowRain(cars,u){
 const panes=cars.map(c=>c.getObjectByName('Float glass'));
 const dry=panes[0].material,wet=dry.clone(),speed={value:0};
 wet.customProgramCacheKey=()=>dry.customProgramCacheKey()+':shower';
 wet.onBeforeCompile=(shader,renderer)=>{
   dry.onBeforeCompile(shader,renderer);
   Object.assign(shader.uniforms,{wxSeed:u.wxSeed,wxRain:u.wxRain,wxVelocity:speed});
   shader.fragmentShader=shader.fragmentShader
    .replace('void main() {',mist+'\nvoid main() {')
    .replace('#include <opaque_fragment>',windowFilm+'\n#include <opaque_fragment>');
 };
 let active=false;
 return (s,raining)=>{
   if(!raining&&!active)return;
   active=raining;speed.value=sat((s.speed||0)/18);
   for(let k=0;k<3;k++){
     const near=raining&&cars[k].position.distanceToSquared(s.camera.position)<15*15;
     panes[k].material=near?wet:dry;
   }
 };
}
