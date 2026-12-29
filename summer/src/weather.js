import * as T from 'three';
import {V,ramp,rad,sat,mix} from './core.js';
import {waterContact} from './weatherSurface.js';
import {makeRain} from './weatherRain.js';
import {makeFoot} from './weatherFoot.js';

const fronts=new WeakMap();
// Use the same light for the clouds, sea, shadows and bow. When the shower
// passes the hill the late-afternoon sun breaks through behind the observer.
// The main clock still controls sunset, twilight and night.
export function sunshowers(s){
 const rain=sat(s.rain||0);
 if(rain<.0001)return;
 // Smoothing the direction separately from rainfall keeps shadows moving
 // continuously if the observer interrupts a shower halfway through.
 let f=fronts.get(s);
 if(!f){f={time:s.time,cover:rain,last:rain};fronts.set(s,f)}
 const dt=s.time-f.time;
 if(dt<0||dt>.32||Math.abs(f.last-rain)>.39||!s.dt)f.cover=rain;
 else f.cover+=(rain-f.cover)*(1-Math.exp(-dt*1.67));
 f.time=s.time;f.last=rain;
 if(s.solar>=.98)return;
 const k=ramp(.022,.969,f.cover)*ramp(.98,.28,s.solar);
 const sun=s.sun;
 const az=mix(Math.atan2(sun.x,sun.z),174*rad+.018*Math.sin(s.time*.051),k);
 const el=mix(Math.asin(sun.y),16.5*rad,k)+Math.sin(Math.PI*k)*.547;
 sun.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
}

// Only tessellate the thin sector over the horizon. At the rain curtain
// the outer edge is red (42.4 degrees); the secondary has reversed dispersion.
function sunbow(parent,u){
 const mat=new T.ShaderMaterial({
  uniforms:u,side:T.DoubleSide,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
  vertexShader:`
   uniform vec3 sun;
   varying vec3 worldRay;
   void main(){
    vec3 axis=-sun;
    vec3 right=normalize(cross(vec3(0.,1.,0.),axis));
    vec3 top=cross(axis,right);
    float a=position.x*3.156, r=.798+position.y*.468;
    worldRay=axis*cos(r)+(top*cos(a)+right*sin(a))*sin(r);
    vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*worldRay,1.);
    gl_Position=p.xyww;
   }`,
  fragmentShader:`
   uniform vec3 sun;
   uniform float stormTime,bowLight;
   varying vec3 worldRay;
   vec3 spectrum(float f) {
     vec3 d=(f-vec3(.845,.515,.226))*vec3(3.48,3.13,3.86);
     vec3 c=exp(-d*d);
     c.r+=.22*exp(-48.*(f-.11)*(f-.11));
     return c*vec3(1.08,1.1,.91);
   }
   void main(){
    vec3 ray=normalize(worldRay);
    float height=smoothstep(.002,.12,ray.y);
    float d=dot(-sun,ray);
    float r=degrees(acos(d))-40.;
    float band=(r-.10)/2.17;
    float secondary=(12.24-r)/3.25;
    float water=ray.x*6.+.066*stormTime;
    float light=height*bowLight*(.79+.122*sin(water)+.088*sin(.37*water+7.*ray.z));
    float halo=exp(-.067*(r-.36)*(r-.36));
    float penumbra=smoothstep(1.6,4.2,r)*(1.-smoothstep(7.1,11.4,r));
    float azure=smoothstep(-7.,-2.,r)*(1.-smoothstep(-1.7,1.63,r));
    float fringe=exp(-3.8*(r+.61)*(r+.61));
    vec3 tint=.303*spectrum(band)+.031*spectrum(secondary);
    tint+=vec3(.297,.601,.982)*(.116*halo+.051*azure+.095*fringe);
    float veil=.121*halo+.038*azure+.059*penumbra+.219*exp(-.67*(r-1.4)*(r-1.4));
    gl_FragColor=vec4(light*tint,light*veil);
   }`
 });
 const o=new T.Mesh(new T.PlaneGeometry(1,1,104,4),mat);
 o.name='日光雨 · 海上的虹';o.frustumCulled=false;o.visible=false;o.renderOrder=3;
 parent.add(o);
 return o;
}

export function makeWeather(scene,ctx){
 const u={sun:{value:V()},stormTime:{value:0},bowLight:{value:0}};
 const arc=sunbow(ctx.sky.mesh,u);
 const pass=waterContact(scene),rainUpdate=makeRain(scene,ctx,pass),feet=makeFoot(scene,pass);
 let idle=true;
 return {variants:pass.variants,update(s){
   const rain=sat(s.rain||0);
   const dry=rain<=.002&&!(s.splashTime<(s.solar>1.41?1.94:1.26));
   if(idle&&dry)return;
   idle=dry;
   pass.u.wxRain.value=rain;pass.u.wxScreen.value=s.pixelH||720;
   rainUpdate(s);
   const count=feet(s);
   pass.active(rain>.002||count>0);
   u.stormTime.value=s.time;u.sun.value.copy(s.sun);
   u.bowLight.value=ramp(.34,.98,rain)*ramp(-.02,.184,s.sun.y)
      *ramp(.68,.51,s.sun.y)*(1-.72*s.warmth);
   arc.visible=u.bowLight.value>.001&&!s.dive;
 }};
}
