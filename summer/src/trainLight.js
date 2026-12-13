// The same cumulus field seen in the sky, reflected in glazing and lacquer.
// Cache only the sky, not the whole world. The changing shore and sightlines
// are traced from the individual windows against the island height map.
import * as THREE from 'three'
import { SPAN } from './track.js'

function coast(ground){
 const n=224, texels=new Uint8Array(n*n*4)
 const heights=new Float32Array(n*n)
 const getHeight=typeof ground==='function'?ground:((x,z)=>ground.height(x,z))
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  heights[j*n+i]=getHeight(((i+.5)/n-.5)*SPAN,((j+.5)/n-.5)*SPAN)
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const ix=j*n+i,q=ix*4,e=heights[ix]
  const x=(heights[ix-1]-heights[ix+1])*(.5*n/SPAN)||0
  const z=(heights[ix-n]-heights[ix+n])*(.5*n/SPAN)||0
  const c=126/Math.hypot(x,1,z)
  texels[q]=Math.max(0,Math.min(255,Math.round(48+e*2.25)))
  texels[q+1]=127+Math.round(x*c)
  texels[q+2]=127+Math.round(z*c)
  texels[q+3]=e>2.2?221:0
 }
 const m=new THREE.DataTexture(texels,n,n,THREE.RGBAFormat,THREE.UnsignedByteType)
 m.magFilter=m.minFilter=THREE.LinearFilter
 m.needsUpdate=true
 return m
}

export function trainReflections(u,context={}){
 const {renderer,sky,ground}=context
 const sun=new THREE.Vector3(.42,.63,.72).normalize()
 Object.assign(u,{btSun:{value:sun},btSkyCube:{value:null},btShore:{value:null},btCloudMap:{value:0},btWarmth:{value:0}})
 if(!renderer||!sky?.mesh||!ground)return s=>{if(s?.sun)sun.copy(s.sun);u.btWarmth.value=s?.warmth??0}
 const rt=new THREE.WebGLCubeRenderTarget(192,{depthBuffer:false,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true})
 const probe=new THREE.CubeCamera(.1,1e5,rt)
 let t=-1e5,solar=-1,travel=0
 u.btSkyCube.value=rt.texture
 return (s,pos)=>{
  if(!s)return
  if(s.sun)sun.copy(s.sun);u.btWarmth.value=s.warmth??0
  // The interior itself needs no probe. Lighting slider motion is quantized
  // for this distant reflection only. All near reflection math runs each frame.
  if(s.cabin&&u.btShore.value&&Math.abs(solar-s.solar)<.072&&Math.abs(t-s.time)<3.5)return
  if(!u.btShore.value)u.btShore.value=coast(ground)
  if(Math.abs(t-s.time)<(s.quality>=2?1.16:2.33)&&Math.abs(solar-s.solar)<.072&&Math.abs(travel-s.travel)<46)return
  probe.position.copy(pos);probe.position.y+=2.5
  const save=renderer.shadowMap.autoUpdate
  try{
   renderer.shadowMap.autoUpdate=false
   probe.update(renderer,sky.mesh)
   u.btCloudMap.value=1
   t=s.time;solar=s.solar;travel=s.travel
  }finally{renderer.shadowMap.autoUpdate=save}
 }
}

export const optics=`
uniform vec3 btSun;
uniform float btCloudMap,btWarmth;
uniform samplerCube btSkyCube;
uniform sampler2D btShore;

vec3 btProbe(vec3 ray,float soften){
 vec3 c=textureCube(btSkyCube,ray,soften).rgb;
 if(btCloudMap<.5)c=mix(vec3(.58,.79,.86),vec3(.021,.18,.58),smoothstep(.0,.59,ray.y));
 return c;
}
vec3 btSeascape(vec3 pos,vec3 dir,float soft){
 vec3 ray=normalize(dir);
 vec3 sky=btProbe(normalize(vec3(ray.x,abs(ray.y)+.039,ray.z)),soft);
 float shore=0.,grade=.0,d=5.,sand=.0;
 float depth=0.;
 float reach=pos.y/max(-ray.y,.001);
 if(ray.y<.506&&btCloudMap>.5){
  // The geometric interval keeps nearby promontories smooth at driving speed.
  for(int j=0;j<15;j++){
   vec3 p=pos+ray*d;
   vec4 h=texture2D(btShore,p.xz/`+SPAN.toFixed(1)+`+.5);
   float hill=(h.r*255.-48.)*.4444;
   float cover=smoothstep(1.1,4.4,hill)*smoothstep(.35,.93,h.a);
   float w=.62+.009*d;
   float elevation=hill+cover*2.9;
   float hit=smoothstep(-w,w,elevation-p.y)*smoothstep(-.32,.38,hill);
   hit*=1.-smoothstep(reach*.95,reach*1.28+.9,d);
   hit*=1.-shore;
   shore+=hit;
   vec2 n=h.gb*2.-1.;
   grade+=hit*(.512+dot(n,btSun.xz)*.633);
   depth+=hit*d;
   sand+=hit*(1.-smoothstep(.3,2.9,hill));
   d*=1.435;
  }
 }
 vec3 water=mix(vec3(.05,.34,.484),vec3(.007,.128,.247),smoothstep(.04,.521,-ray.y));
 vec3 sea=mix(water,sky,.093+.195*(1.-smoothstep(.0,.2,-ray.y)));
 vec3 ridge=mix(vec3(.021,.105,.133),vec3(.214,.427,.182),clamp(grade,0.,1.));
 ridge+=sand*vec3(.314,.188,.098);
 float mist=min(.724,depth*.00161);
 ridge=mix(ridge,vec3(.289,.488,.625),mist);
 vec3 sunlit=mix(sea,ridge,shore);
 sunlit*=mix(vec3(.121,.15,.317),vec3(1.),btDay);
 sunlit=mix(sunlit,sunlit*vec3(1.21,.868,.863)+vec3(.06,.019,.015),btWarmth);
 return mix(sky,sunlit,max(shore,1.-smoothstep(-.019,.019,ray.y)));
}
`
export const lacquer=`
 vec3 P=vCarPos,C=diffuseColor.rgb;
 vec3 N=normalize(vBtNormal),V=normalize(cameraPosition-vBtWorld);
 float face=abs(dot(V,N));
 float edge=pow(1.-clamp(face,.0,1.),3.);
 vec3 R=reflect(-V,N);
 float sx=abs(P.x),sz=abs(P.z);
 bool isSide=sx>1.315;
 bool isFront=P.z>7.542;
 bool isPaint=C.r<.05&&C.b>.067&&C.g>.057&&C.b<.35;
 bool isCream=C.r>.63&&C.b>.39&&C.g>.53&&P.y>1.67;
 float v=P.y;
 // Contact occlusion beneath eaves, mouldings, bumper and luggage racks.
 float eave=1.-smoothstep(.0,.184,abs(v-3.206));
 float belt=1.-smoothstep(.0,.097,abs(v-1.757));
 float skirt=1.-smoothstep(.0,.089,abs(v-1.039));
 float inset=1.-smoothstep(.06,.147,abs(abs(abs(P.z)-5.8)-.707));
 if((isPaint||isCream)&&(isFront||isSide)){
  float emboss=isFront?.0:inset;
  float occ=1.-.221*eave-.128*belt-.107*skirt-.163*emboss;
  if(isFront&&v>1.025){
   float seal=length(vec2(P.x,P.y-1.511));
   occ*=.745+.255*smoothstep(.432,.51,seal);
   float head=length(vec2(sx-.932,v-3.242));
   occ*=.758+.242*smoothstep(.181,.259,head);
   float tail=length(vec2(sx-1.009,v-1.478));
   occ*=.65+.35*smoothstep(.135,.221,tail);
   vec2 q=abs(vec2(sx-.588,v-2.516))-vec2(.465,.458);
   float gasket=length(max(vec2(.0),q));
   occ*=.815+.185*smoothstep(.137,.211,gasket);
  }
  // Shallow pressed rivets along the enamel belt line. Filter at distance.
  if(isPaint&&isSide&&abs(sx-1.408)<.003&&sz<5.034){
   float band=abs(v-1.417);
   vec2 q=vec2(mod(P.z+.070765,.14153)-.070765,band-.286);
   float w=max(.0009,fwidth(P.z)+fwidth(v));
   float rivet=(1.-smoothstep(.006,.009+w*.52,length(q)))*(1.-smoothstep(.005,.037,w));
   float roundness=clamp((v-1.417)*q.y*512.,-1.,1.);
   occ*=1.-.124*rivet;
   outgoingLight+=vec3(.014,.102,.088)*roundness*rivet;
  }
  outgoingLight*=occ;
  vec3 ray=R;
  float along=isFront?P.x:P.z;
  ray.y+=.067*sin(v*4.82+.3)+.009*cos(along*3.69)+.081*sin(6.64*v);
  vec3 scene=btSeascape(vBtWorld,ray,2.1);
  float gloss=(isPaint?.052:.071)+.19*edge;
  float glint=exp(-abs(ray.y-.011)*29.);
  vec3 strip=vec3(.33,.47,.56)*(.014+.066*edge)*glint*btDay;
  outgoingLight+=gloss*scene*mix(vec3(.836,.801,.765),vec3(.517,.819,.884),isPaint?.43:.0)+strip;
  if(isPaint)outgoingLight*=.927+.096*smoothstep(.98,1.68,v);
 }else if(v>3.382){
  // Curved roof and vent casings. Painted seams cast a narrow contact shadow.
  float d=length(max(vec2(.0),vec2(sx-.787,abs(sz-3.955)-1.105)));
  float roof=1.-smoothstep(3.638,3.696,v);
  float ao=.549+.451*smoothstep(.011,.371,d);
  ao*=.731+.269*smoothstep(.068,.474,length(vec2(sx,abs(sz-1.519))));
  ao*=.766+.234*smoothstep(.062,.412,length(vec2(sx,abs(sz-6.392))));
  outgoingLight*=mix(1.,ao,roof);
  outgoingLight+=btProbe(R,3.)*(.027+.096*edge)*btDay;
 }else if(v<.936){
  // Cool bounce on the bogies, underside and wheel rims.
  float under=smoothstep(.31,.81,v);
  float amount=smoothstep(.011,.17,C.g);
  float occlusion=(.91-.337*under*(1.-smoothstep(.89,1.312,sx)));
  float gleam=.176+.827*smoothstep(-.47,.128,R.y);
  outgoingLight*=occlusion;
  outgoingLight+=vec3(.055,.091,.126)*(.42+.58*btDay)*amount*(.23+.781*gleam+edge);
  outgoingLight+=vec3(.079,.135,.164)*amount*exp(-abs(R.y-.13)*17.)*(.39+.61*btDay);
 }else if(C.r>.39&&C.g>C.b*1.6&&C.g>.24){
  float band=exp(-abs(R.y-.16)*12.);
  float sky=smoothstep(-.31,.09,R.y);
  outgoingLight=.79*outgoingLight+vec3(.67,.46,.218)*(.251*sky+.61*band+.639*edge)*(.44+.56*btDay);
 }else if(C.b>C.r*.68&&C.g>.081){
  // Plated trim catches the bright horizon at glancing angles.
  float glint=exp(-abs(R.y-.17)*11.);
  outgoingLight+=btProbe(R,1.7)*(.047+.147*edge+.139*glint)*btDay;
 }
`
