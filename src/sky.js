import * as THREE from 'three';
import transfer from './skyData.js';

// The weather is lit at display time. The texture encodes 3 directional
// optical integrals through each volume and total opacity, no baked sky colours.
const parameters = `
uniform vec3 sun, horizon;
uniform float time, daylight, warmth, wind;
uniform sampler2D atmosphere;
vec4 n(vec2 p) {return texture2D(atmosphere,p/256.);}
float sat(float s){return clamp(s,0.,1.);}
float sqr(float x){return x*x;}
float Mie(float x,float k){return exp(-max(.0,1.-x)*k);}
`;
const canopyVertex=`
varying vec3 ray;
void main(){
  ray=position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix)*position,1.);
  gl_Position=p.xyww;
}
`;
const canopyFragment=parameters+`
varying vec3 ray;
vec3 firmament(vec3 d){
  float h=max(.0,d.y);
  float k=dot(sun,d);
  float s=pow(h,.58);
  float forward=Mie(k,5.4);
  // The blue band just above the water is the key colour of the sequence.
  vec3 air = mix(horizon,vec3(.018,.414,.896),smoothstep(.0,.257,s));
  air=mix(air,vec3(.007,.127,.623),smoothstep(.117,.591,s));
  air=mix(air,vec3(.009,.046,.36),smoothstep(.51,1.07,s));
  air+=forward*vec3(.059,.076,.065);
  vec3 dusk=mix(horizon,vec3(.698,.193,.137),smoothstep(.0,.213,s));
  dusk=mix(dusk,vec3(.094,.122,.29),smoothstep(.1,.474,s));
  dusk=mix(dusk,vec3(.042,.079,.24),smoothstep(.328,.8,s));
  dusk+=vec3(.284,.141,.064)*Mie(k,9.4);
  vec3 blue=mix(horizon,vec3(.139,.113,.263),smoothstep(.0,.195,s));
  blue=mix(blue,vec3(.008,.028,.107),smoothstep(.09,.452,s));
  blue=mix(blue,vec3(.003,.007,.038),smoothstep(.435,.847,s));
  blue+=vec3(.066,.015,.021)*Mie(k,10.2);
  vec3 base=mix(blue,air,smoothstep(.01,.983,daylight));
  return mix(base,dusk,warmth);
}
vec3 starlight(vec3 d){
  vec2 p=d.xz/(1.+max(.0,d.y))*115.;
  vec2 q=floor(p);
  vec4 star=n(q+.5);
  vec2 uv=fract(p)-(.25+.5*star.rg);
  float glow=exp(-dot(uv,uv)*463.)+.062*exp(-dot(uv,uv)*36.);
  glow*=smoothstep(.864,.99,star.b)*(.88+.12*cos(.77*time+157.*star.a));
  return .81*glow*mix(vec3(.47,.685,1.),vec3(1.,.862,.665),star.a);
}
vec3 orbit(vec3 d){
  vec3 face=normalize(vec3(-.822,.233,.568));
  float dist=length(d-face);
  vec3 other=normalize(face+vec3(.004,.008,-.011));
  float m=(1.-smoothstep(.016,.0176,dist))*smoothstep(.0172,.0185,length(d-other));
  float halo=exp(-dist*16.)*.166+.22*exp(-dist*72.);
  return vec3(.768,.88,1.)*halo+vec3(1.3,1.23,1.1)*m;
}
float streaks(vec3 d){
  vec2 p=d.xz/max(.048,d.y+.04);
  p += cameraPosition.xz*.000096;
  p = mat2(.866,.5,-.5,.866)*p;
  float drift=.008*time;
  p+=vec2(1.95-drift,4.);
  float regional=n(p*1.37).g;
  p*=vec2(3.1,8.5);
  p.y+=sin(p.x*1.72)*.129+.71*n(p*.65).a;
  float g=.57*n(p).r+.23*n(p*vec2(2.12,3.732)).g;
  g+=.129*n(p*vec2(4.3,9.33)).b+.071*n(p*vec2(8.56,17.)).a;
  return min(1.,sqr(smoothstep(.48,.88,g)))*smoothstep(.24,.82,regional);
}
vec3 corona(vec3 d){
  float r=length(sun-d);
  float edge=mix(.009,.018,warmth);
  float glare=1.-smoothstep(edge,edge+.003,r);
  vec3 side=normalize(cross(sun,vec3(0.,1.,0.)));
  vec3 above=cross(side,sun);
  vec2 uv=vec2(dot(d,side),dot(d,above));
  float angle=atan(uv.y,uv.x+.0000001);
  float beams=pow(abs(cos(angle*6.)),56.);
  beams*=.64+.36*cos(angle*4.);
  beams+=.51*pow(abs(sin(angle*4.+.177)),113.);
  float line=exp(-abs(uv.y)*621.)*.23;
  vec3 daylightColour=vec3(.95,1.,1.);
  vec3 warmthColour=vec3(1.,.477,.154);
  vec3 tint=mix(daylightColour,warmthColour,warmth);
  vec3 c=tint*(.27*exp(-4.41*r)+.41*exp(-11.63*r)+2.24*exp(-56.*r));
  c+=tint*(line+beams*1.33)*exp(-r*15.)*(1.-.883*warmth);
  c+=mix(vec3(3.),vec3(2.74,1.753,.653),warmth)*glare;
  return c*smoothstep(-.038,.012,sun.y);
}
void main(){
  vec3 d=normalize(ray);
  vec3 c=firmament(d);
  float h=smoothstep(.005,.161,d.y);
  if(daylight<.4){
    float skyCover=smoothstep(.015,.017,length(d-normalize(vec3(-.822,.233,.568))));
    c+=h*(1.-smoothstep(.0,.399,daylight))*(skyCover*starlight(d)+orbit(d));
  }
  if(d.y>.01){
    vec3 feathers=mix(vec3(.077,.084,.235),vec3(.943,1.,1.),daylight);
    feathers=mix(feathers,vec3(1.,.573,.319),warmth);
    c=mix(c,feathers,h*streaks(d)*.249);
  }
  c+=corona(d)*smoothstep(-.006,.002,d.y);
  c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.00268;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}
`;
const cloudVertex=`
uniform float time, wind;
uniform vec3 sun;
attribute vec4 anchor, shape, tile;
attribute vec2 weight;
varying vec2 coord, depth;
varying vec4 region;
varying vec3 ray, facing;
void main(){
  float phase=anchor.w;
  float angle=anchor.x+.04*sin(.0057*time+phase)-.04*sin(phase);
  float R=anchor.y;
  float h=anchor.z;
  float pulse=sin(.031*time+phase);
  float advect=(.006+.018*wind)*sin(.012*time+phase);
  vec3 normal=vec3(sin(angle),0.,cos(angle));
  vec3 east=vec3(-normal.z,0.,normal.x);
  vec3 centre=normal*R;
  centre.y+=h*R;
  vec3 world=centre;
  world+=east*R*((position.x-.5)*shape.x+advect+shape.w*position.y);
  world.y+=R*(position.y*shape.y*(.992+.027*pulse)+.007*pulse);
  ray=world-cameraPosition;
  facing=vec3(dot(sun,east)*shape.z,sun.y,dot(sun,normal));
  coord=vec2(mix(1.-position.x,position.x,.5+.5*shape.z),position.y);
  region=tile;depth=weight;
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
  gl_Position=p.xyww;
}
`;
const cloudFragment=parameters+`
uniform sampler2D irradiance;
varying vec2 coord, depth;
varying vec4 region;
varying vec3 ray, facing;
void main(){
  vec3 d=normalize(ray);
  vec2 uv=coord;
  vec2 point=uv*vec2(21.,11.)+region.xy*42.;
  float cTime=time*.048;
  // Shear envelopes grow from the base of each cell. The turbulence travels
  // across the cell separately from the advection of its parent bank.
  vec3 billow=n(point-vec2(.333,1.)*cTime).rgb-.5;
  vec3 tuft=n(point*4.5+vec2(.76,-.173)*cTime).rgb-.5;
  uv+=vec2(.0067,.013)*(billow.rg+.227*tuft.rg);
  uv.y-=.008*uv.y*billow.b;
  vec4 m=texture2D(irradiance,uv*region.zw+region.xy);
  float dissolve=(billow.b+.47*tuft.r)*4.*m.a*(1.-m.a);
  m.a=sat(m.a+.25*dissolve);
  m.rgb+=vec3(.031,.025,.031)*dissolve;
  if(m.a<.009)discard;
  float alt=sat(uv.y);
  float side=facing.x;
  float sky=m.g;
  float lateral=mix(m.r,m.b,smoothstep(-.09,.09,side));
  float mu=dot(sun,d);
  float L=mix(lateral,sky,.108+.749*max(.0,sun.y));
  L+=.06*(m.r+m.b)+.027*tuft.b;
  float key=.275*sat(L*1.176)+.438*smoothstep(.07,.886,L)+.287*smoothstep(.40,.627,L);
  // Blue penumbra under the white turret, warm diffuse light along its rim.
  vec3 low=mix(vec3(.101,.216,.498),vec3(.199,.423,.838),.18+.82*alt);
  vec3 white=vec3(1.146,1.054,.962);
  vec3 bright=mix(low,white,.004+.849*key);
  bright+=vec3(.081,.106,.123)*min(1.,.17+sky);
  bright+=vec3(.049,.092,.117)*Mie(mu,7.);
  vec3 dusk=mix(vec3(.195,.096,.276),vec3(1.013,.43,.196),.06+.94*key);
  dusk=mix(dusk,vec3(1.3,.786,.274),.471*Mie(mu,5.)*(.24+.76*key));
  dusk+=vec3(.237,.065,.076)*smoothstep(.42,.927,sky);
  vec3 night=mix(vec3(.013,.027,.103),vec3(.134,.164,.301),.65*L+.28*sky);
  night+=max(m.b,m.r)*vec3(.174,.065,.08)*Mie(mu,4.6);
  vec3 col=mix(night,bright,smoothstep(.0,.89,daylight));
  col=mix(col,dusk,warmth);
  float lunar=Mie(dot(d,normalize(vec3(-.822,.233,.568))),12.);
  col+=vec3(.031,.066,.121)*lunar*sky*(1.-smoothstep(.0,.461,daylight));
  float edge=pow(sat(.383*m.r+.383*m.b+.46*m.g),4.);
  col+=mix(vec3(.916,.91,.832),vec3(1.,.549,.117),warmth)*(
     (edge*.56+.052)*Mie(mu,26.)+(.86+edge*.92)*Mie(mu,369.))*smoothstep(-.05,.06,sun.y);
  // Aerial perspective softens successive banks near the horizon.
  float haze=.127*(1.-smoothstep(.0,.236,d.y))+.392*depth.y;
  col=mix(col,horizon,haze);
  float feathers=smoothstep(.008,.069,d.y);
  float bloom=warmth*smoothstep(.0,.052,sun.y);
  vec3 amber=vec3(1.35,.639,.208);
  float r=length(d-sun);
  col+=bloom*amber*(.238*exp(-r*12.)+.98*exp(-r*54.));
  float thin=1.-.923*bloom*(.833*exp(-r*51.)+.278*(1.-smoothstep(.014,.02,r)));
  gl_FragColor=vec4(col,sat(m.a*1.014+tuft.b*.035)*depth.x*feathers*thin);
  #include <colorspace_fragment>
}
`;

// Index, azimuth, depth, bottom slope, width, height, orientation,
// top shear, optical coverage, atmospheric distance.
const formations=[
 // A high chain seen from far down the railway
 [3,173,23700,-.004,.946,.152,1,.022,.83,.44],
 [2,114,22500,-.012,.867,.181,-1,.02,.83,.44],
 [1,56,26000,.007,1.56,.149,1,.02,.91,.356],
 [3,-6,25000,-.017,.916,.142,-1,-.03,.86,.356],
 [1,-63,21300,-.022,1.36,.182,1,-.03,.86,.295],
 [0,-126,22600,.003,1.17,.286,-1,-.03,.86,.375],
 // Towers at several depths and bearings, each with its own drift
 [2,188,14800,.006,1.311,.587,1,.056,.995,.166],
 [1,93,11500,.013,1.477,.694,-1,-.085,1.,.099],
 [3,36,13300,.021,.837,.247,1,.006,.986,.097],
 [0,-27,11600,.01,.963,.36,1,-.041,1.,.03],
 [2,-94,10200,.016,1.497,.447,-1,-.027,1.,.005],
 [3,-134,10700,.004,.849,.296,-1,-.041,.979,.124],
 // Distinct lower decks crossing the fronts of the towers
 [4,1,8930,.028,.653,.171,1,.036,.967,.013],
 [5,-38,8820,.019,.469,.161,-1,.018,.986,.012],
 [7,-87,8790,.027,.639,.146,1,.014,.967,.033],
 [6,-113,7540,.022,.826,.154,-1,.018,.97,.012],
 [4,-162,8920,.026,.553,.129,-1,.03,.967,.011],
 [7,135,9440,.016,.793,.112,1,.018,.97,.034],
 [5,108,8510,.018,.913,.241,1,.015,.99,.012],
 [6,72,7950,.014,.614,.134,1,.025,.98,.013],
 [5,-29,6680,.071,.564,.158,1,-.055,.943,.017],
 [7,11,7810,.02,.615,.114,-1,.026,.964,.024],
 // Breakaway fragments above the main banks
 [15,-68,6860,.478,.317,.078,-1,.056,.725,.012],
 [13,-47,7110,.165,.308,.045,1,.033,.426,.003],
 [9,-32,6330,.372,.255,.055,-1,.044,.51,.006],
 [12,-12,6530,.587,.382,.067,-1,.033,.762,.008],
 [8,46,6400,.271,.443,.117,1,.026,.856,.011],
 [11,117,7340,.53,.609,.158,1,.035,.775,.003],
 [10,139,6660,.358,.492,.091,-1,.065,.842,.008],
 [14,-168,6460,.587,.601,.135,1,.088,.91,.01],
 [9,-152,7210,.266,.581,.138,1,.047,.87,.009],
 [11,-104,6540,.403,.574,.109,-1,.049,.82,.02]
];
function cards(){
 const g=new THREE.BufferGeometry();
 const arrays={position:[],shape:[],anchor:[],tile:[],weight:[]};
 let i=0;
 for (const [j,deg,depth,base,x,y,flip,skew,a,b] of formations){
   const n=j<4?2:j<8?4:8, k=j<4?j:j<8?j-4:j-8;
   const row=j<4?0:j<8?2048:2560;
   const scale=2048/n;
   for (const [u,v] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
     arrays.position.push(u,v,0);
     arrays.anchor.push(deg*Math.PI/180,depth,base,i*2.414+.14);
     arrays.shape.push(x,y,flip,skew);
     arrays.weight.push(a,b);
     arrays.tile.push((k%n)/n,1.-(row+(1+Math.floor(k/n))*scale)/2816,1/n,scale/2816);
   }
   i++;
 }
 for(const [tag,a] of Object.entries(arrays)) {
   g.setAttribute(tag,new THREE.Float32BufferAttribute(a,tag==='position'?3:tag==='weight'?2:4));
 }
 return g;
}
export function createSky(){
 const pixels=new Uint8Array(256*256*4);
 let v=726393;
 for(let i=0;i<pixels.length;i++){
    v^=v<<13;v^=v>>>17;v^=v<<5;pixels[i]=v&255;
 }
 const flow=new THREE.DataTexture(pixels,256,256,THREE.RGBAFormat);
 flow.wrapS=flow.wrapT=THREE.RepeatWrapping;
 flow.magFilter=THREE.LinearFilter;
 flow.minFilter=THREE.LinearMipmapLinearFilter;
 flow.generateMipmaps=true;flow.needsUpdate=true;
 let onReady,onFail;
 const ready=new Promise((res,rej)=>{onReady=res;onFail=rej;});
 const group=new THREE.Group();
 group.name='光与积云';
 group.renderOrder=5000;
 const atlas=new THREE.TextureLoader().load(transfer,()=>{banks.visible=true;onReady();},undefined,onFail);
 atlas.anisotropy=1;
 const uniforms={sun:{value:new THREE.Vector3()},horizon:{value:new THREE.Color()},time:{value:0},wind:{value:.5},daylight:{value:1},warmth:{value:0},atmosphere:{value:flow},irradiance:{value:atlas}};
 function create(geometry,vs,fs,cloud){
   const mat=new THREE.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:fs,
     depthWrite:false,side:cloud?THREE.DoubleSide:THREE.BackSide,
     blending:cloud?THREE.CustomBlending:THREE.NoBlending,
     blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
     blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor});
   const mesh=new THREE.Mesh(geometry,mat);
   mesh.frustumCulled=false;
   mesh.renderOrder=cloud?2:1;
   mesh.name=cloud?'云团':'晴空';
   group.add(mesh);
   return mesh;
 }
 const vault=create(new THREE.BoxGeometry(2,2,2),canopyVertex,canopyFragment,false);
 const banks=create(cards(),cloudVertex,cloudFragment,true);
 banks.visible=false;
 function update(state){
    uniforms.sun.value.copy(state.sun);
    uniforms.horizon.value.copy(state.horizon);
    for(const k of ['time','wind','daylight','warmth'])uniforms[k].value=state[k]??uniforms[k].value;
 }
 function dispose(){
   for(const m of [vault,banks]){m.geometry.dispose();m.material.dispose();}
   flow.dispose();atlas.dispose();
 }
 return {mesh:group,update,ready,dispose};
}

