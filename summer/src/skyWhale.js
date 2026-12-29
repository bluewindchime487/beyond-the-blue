// A whale woven of petals in the sun, and of tide-washed stars after dark.
// The sculpt and its loose petals run the exact same skin deformation.
import * as T from 'three';
import {meshData} from './craft.js';
import {motherOfTides} from './motherOfTides.js';
import {ribbonRay} from './ribbonRay.js';
import {bends,fanManta} from './swim.js';
import {rng} from './core.js';

const partIds={hull:0,fin:1,fluke:5,dorsal:6,smile:3,eye:4,iris:9,lowerLid:10,sun:7,gold:8,mantle:0,barb:4,scoop:1,rim:8,pupil:11,dew:7};

// One draw for both flippers, all the throat and back, eyes and whisker buds.
// The side of the body is not a billboard. A close flyby sees the relief.
function sculpture(ray){
 const parts=Object.entries(meshData(ray?ribbonRay:motherOfTides));
 let n=0,m=0;
 for(const [,g] of parts){n+=g.attributes.position.count;m+=g.index.count}
 const p=new Float32Array(3*n),a=new Int8Array(3*n),label=new Uint8Array(n),indices=new Uint16Array(m);
 let v=0,k=0;
 for(const [name,g] of parts){
  const l=g.attributes.position.count;
  p.set(g.attributes.position.array,v*3);a.set(g.attributes.normal.array,v*3);
  label.fill(partIds[name],v,v+l);
  for(let i=0;i<g.index.count;i++)indices[k++]=g.index.array[i]+v;
  v+=l;
 }
 const geometry=new T.BufferGeometry();
 geometry.setIndex(new T.BufferAttribute(indices,1));
 geometry.setAttribute('position',new T.BufferAttribute(p,3));
 geometry.setAttribute('normal',new T.BufferAttribute(a,3,true));
 geometry.setAttribute('anatomy',new T.BufferAttribute(label,1));
 geometry.boundingSphere=new T.Sphere(new T.Vector3(),58);
 return geometry;
}

export const rosette=/*glsl*/`
float jaw(vec3 p){
 float u=.47-p.x;
 return .007+.034*cos(13.31*u)-.0031*sin(24.*u);
}
float lightBreast(vec3 p,float id,vec3 n){
 if(id==1.)return .18+.8*smoothstep(.078,.316,abs(p.z))*(.71+.29*max(0.,-n.y));
 if(id==5.)return .55*(1.-smoothstep(.044,.213,abs(p.z)))*smoothstep(.0,.92,-n.y);
 if(id==6.)return .0;
 float side=abs(p.z);
 float u=.47-p.x;
 float pale=jaw(p)-p.y;
 float edge=smoothstep(.19,.326,u);
 float channels=sin(51.*p.x+25.*side)*.004+.003*sin(102.*p.x-27.*p.y+.7);
 float throat=mix(pale,-.024-.027*cos(8.*u-3.28)-p.y+channels,edge);
 return smoothstep(-.002,.0028+edge*.012,throat)* (1.-smoothstep(.49,.71,u));
}
vec3 pigments(vec3 p,float id,float breast,float scatter){
 float mottle=sin(31.*p.x+14.*p.y+4.*sin(12.*p.z))+sin(41.*p.y-14.*p.x+12.*abs(p.z));
 float h=clamp(.26+.43*smoothstep(-.056,.092,p.y)+.12*mottle+.35*(scatter-.46)+.04*cos(144.*p.z),.0,1.);
 vec3 wine=vec3(.177,.015,.145),scarlet=vec3(.756,.022,.098);
 vec3 rose=mix(wine,scarlet,smoothstep(.06,.53,h));
 rose=mix(rose,vec3(1.38,.165,.137),smoothstep(.45,.826,h));
 rose=mix(rose,vec3(1.43,.538,.258),smoothstep(.84,1.,h));
 vec3 peach=mix(vec3(.533,.357,.477),vec3(1.188,.938,.699),.393+.607*scatter);
 float blush=.26*smoothstep(.056,.116,abs(p.z))*(.55+.45*cos(p.x*52.+13.*p.y));
 peach=mix(peach,vec3(1.035,.373,.245),blush);
 if(id==1.||id==5.)rose=mix(rose,vec3(.566,.069,.342),.26+.16*sin(77.*p.z+17.*p.x));
 return mix(rose,peach,breast);
}
`;
const vertex=/*glsl*/`
attribute float anatomy;
uniform float clock,bodySize,solar,wing;
varying float detail;
varying vec3 coord,side,worldNormal,world;
vec2 coat;
mat2 turn(float x){float c=cos(x),s=sin(x);return mat2(c,s,-s,c);}
${bends}
${fanManta}
void main(){
 float id=anatomy;
 vec3 p=position,n=normal;
 coord=position;side=normal;detail=id;coat=vec2(.0,id);
 if(wing<.5&&(id==4.||id==7.||id==9.||id==10.)){
  float blink=1.-smoothstep(.035,.219,abs(mod(clock+2.,12.17)-10.));
  p.y=mix(p.y,-.003+.118*(p.x-.265),.97*blink);
  p.z-=blink*sign(p.z)*(id==10.?.00037:.00369);
 }
 if(wing<.5)spine(p,n);else silk(p,n);
 worldNormal=normalize(mat3(modelMatrix)*n);
 world=(modelMatrix*vec4(p*bodySize,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;

const fragment=/*glsl*/`
uniform float clock,solar,wing;
float id;
uniform vec3 starSun;
uniform sampler2D currents;
varying float detail;
varying vec3 coord,side,worldNormal,world;
${rosette}
float cloud(vec2 p){
 vec4 a=texture2D(currents,p*.00390625);
 vec4 b=texture2D(currents,p*.010137+.237);
 return a.x*.417+a.z*.15+b.y*.262+b.w*.171;
}
vec3 pearl(vec3 p,vec3 n,vec3 v,float edge,float fade){
 float u=.47-p.x;
 vec2 st=vec2(u,abs(p.z)+p.y*.81);
 if(id==5.||id==1.)st=vec2(p.z,p.x);
 float a=cloud(st*86.);
 float b=cloud(st.yx*228.+a*1.97);
 float c=cloud(st*19.+2.);
 float belly=lightBreast(p,id,side);
 vec3 dye=pigments(p,id,belly,.22+.67*c);
 float sun=dot(starSun,n);
 float warm=smoothstep(.376,1.12,solar);
 float shine=max(0.,dot(n,normalize(v+starSun)));
 float speck=smoothstep(.66,.83,b+.412*(a-.47));
 float height=clamp(.55+.49*n.y,0.,1.);
 vec3 bounce=mix(vec3(.374,.415,.578),vec3(.664,.655,.842),height);
 vec3 key=mix(vec3(.728,.623,.526),vec3(.962,.477,.189),warm);
 vec3 light=bounce+key*smoothstep(-.28,.82,sun)+vec3(.218,.126,.046)*max(sun,.0);
 float r=atan(p.z,-p.y+.006);
 float throat=(.5+.5*cos(36.*r+u*3.))*smoothstep(-.006,.053,-p.y);
 float taper=1.-smoothstep(.40,.57,u);
 float groove=pow(max(throat,.0),4.)*taper*(1.-smoothstep(.016,.09,fwidth(r)));
 float ribs=groove*belly;
 float vein=.78+.39*a+.23*(b-.5)-.397*ribs;
 float rim=pow(edge,3.);
 vec3 col=dye*light*vein;
 col+=vec3(.75,.372,.122)*(.35*speck+.66*pow(shine,16.)*(.32+.4*a));
 col+=vec3(.14,.251,.371)*rim*(1.-max(0.,sun));
 col+=vec3(.596,.156,.064)*rim*(.42+.74*warm);
 col*=mix(vec3(1.),vec3(1.085,.72,.583),warm);
 if(id==3.)col=vec3(.158,.015,.058)+vec3(.17,.035,.031)*a;
 if(id==8.)col=mix(col,vec3(1.51,.742,.223),.58+.16*n.y);
 if(id==0.){
   vec3 socket=vec3((p.x-.265)*.79,p.y+.003-.118*(p.x-.265),abs(p.z)-.109);
   col*=.59+.41*smoothstep(.006,.017,length(socket));
 }
 if(id==10.)col=vec3(.351,.057,.081)*(.821+.421*sun)+vec3(.16,.067,.049)*rim;
 col+=vec3(1.789,.557,.183)*fade;
 return col;
}
vec3 night(vec3 p,vec3 n,vec3 v,float edge,float fade){
 vec2 q=vec2(.47-p.x,p.y+.47*abs(p.z));
 if(id==1.||id==5.)q=vec2(abs(p.z),.68*p.x+.334*p.y);
 float a=cloud(q*15.+vec2(-clock*.124,clock*.032));
 float b=cloud(q*49.+.446*a-vec2(.294*clock,0.));
 float d=cloud(q*180.+b*3.);
 float tide=sin(p.x*21.+p.y*29.+abs(p.z)*16.+clock*.83+2.*a);
 float vein=sin(p.x*12.95-.7*tide+.45*clock+53.*p.y+17.*abs(p.z));
 float arc=1.-abs(vein);
 float path=.001+.195*pow(max(arc,0.),3.);
 float glow=smoothstep(.24,.74,a+.35*b-.093);
 float sky=.428+.496*max(0.,n.y)+.126*tide;
 vec3 ink=mix(vec3(.002,.014,.091),vec3(.062,.047,.209),a);
 ink+=vec3(.009,.141,.222)*glow*sky;
 vec3 river=mix(vec3(.044,.45,1.475),vec3(.116,1.146,1.299),.41+.56*tide);
 ink+=river*(smoothstep(.383,.80,a+.274*(d-.5))*path+.274*pow(edge,2.76));
 ink+=vec3(1.,.41,.154)*(.144*pow(max(b+.085,.0),4.)+.104*max(.0,tide)*a);
 float ribs=1.-smoothstep(.06,.59,abs(sin(18.*atan(p.z,-p.y+.006)+1.5*(.47-p.x))));
 ink+=vec3(.057,.211,.316)*ribs*lightBreast(p,id,side)*smoothstep(.0,.065,-p.y);
 ink+=vec3(.481,1.017,1.473)*pow(edge,10.)*(.237+.47*b);
 ink+=vec3(.182,.783,1.142)*fade;
 if(id==3.)ink=mix(ink,vec3(.604,.257,.109),.353);
 if(id==8.)ink+=vec3(2.3,1.37,.65)*pow(max(.0,n.y),1.4);
 if(id==10.)ink=vec3(.019,.087,.206)+vec3(.032,.319,.416)*edge*edge;
 return ink;
}
vec3 kite(vec3 p,vec3 n,vec3 v,float edge,float fade){
 float span=abs(p.z)*1.81818;
 float g=cloud(vec2(p.x,abs(p.z))*62.);
 float brim=smoothstep(.34,.98,span);
 float phase=sin(59.*span+.83*sin(9.*p.x-1.3*clock)+p.x*9.);
 float wave=sin(19.*span-31.*p.x+2.1*g);
 vec3 blue=mix(vec3(.023,.029,.155),vec3(.092,.241,.501),.49+.36*wave+.15*g);
 blue=mix(blue,vec3(.086,.616,.724),brim*.79);
 blue+=vec3(.326,.189,.353)*smoothstep(.45,.997,phase)*brim;
 blue=mix(blue,vec3(.587,.823,.967),1.-smoothstep(-.97,.02,side.y));
 blue=mix(blue,vec3(1.058,.756,.435),.72*smoothstep(.76,.954,span));
 blue*=.648+.421*max(0.,dot(starSun,n))+.13*n.y;
 blue+=vec3(.098,.163,.196)*pow(edge,2.7);
 if(id==4.)blue=vec3(.081,.051,.279);
 if(id==8.)blue=vec3(.163,.279,.403);
 if(id==1.)blue=mix(blue,vec3(.741,.841,.854),.67);
 if(solar>1.36)blue=blue*vec3(.057,.118,.342)+vec3(.212,.623,1.562)*(.79*pow(edge,3.)+.125*brim+.129*wave*wave);
 if(id==11.)blue=vec3(.006,.012,.052)+.47*pow(edge,3.);
 if(id==7.)blue=vec3(2.51,2.149,1.732);
 return blue+vec3(.531,1.13,1.654)*fade;
}
void main(){
 id=floor(detail+.5);
 vec3 p=coord,v=normalize(cameraPosition-world),n=normalize(worldNormal);
 float edge=clamp(1.-abs(dot(n,v)),0.,1.);
 float fade=0.;
 if(solar>.764&&solar<1.964){
  // A rippling front breaks out of the tail. The back edge of each hole
  // incandesces very briefly before its last petals leave.
  vec2 q=vec2(p.x+.384*p.y,p.z+.717*p.y);
  float v1=cloud(q*34.+1.23),v2=cloud(q*167.);
  float mesh=cloud(q*928.+3.1*v1);
  float grain=(v1-.5)*.169+(v2-.5)*.098+(mesh-.48)*.144;
  float body=solar<1.36?.919+.255*p.x+.163*abs(p.z)+grain-solar:
   solar-(1.763-.227*p.x-.157*p.y+grain);
  if(body<.0)discard;
  if(id==4.||id==9.||id==7.||id==11.)if(body<.034)discard;
  fade=1.-smoothstep(.0,.028,body);
 }
 if(wing>.5){
   gl_FragColor=vec4(kite(p,n,v,edge,fade),1.);
   return;
 }
 vec3 rgb=solar<1.36?pearl(p,n,v,edge,fade):night(p,n,v,edge,fade);
 if(id==4.){
   vec3 R=reflect(-v,n);
   float bound=smoothstep(.24,.91,R.y);
   float sky=smoothstep(-.47,.1,R.y);
   rgb=vec3(.009,.005,.023)+vec3(.118,.065,.123)*pow(edge,2.)+vec3(.018,.021,.046)*sky+vec3(.214,.307,.41)*bound;
 }
 if(id==9.)rgb=mix(vec3(1.17,.41,.079),vec3(.871,.411,.128),smoothstep(1.34,1.61,solar))*(.66-.40*n.y);
 if(id==7.)rgb=vec3(4.,3.34,2.768);
 gl_FragColor=vec4(rgb,1.);
}`;

let tx;
function flowNoise(){
 if(tx)return tx;
 const rand=rng(79104),noise=new Uint8Array(128*128*4);
 for(let i=0;i<noise.length;i++)noise[i]=rand()*256;
 tx=new T.DataTexture(noise,128,128);
 tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipMapLinearFilter;
 tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.generateMipmaps=true;tx.needsUpdate=true;
 return tx;
}
export function enamel(group,uniforms,ray){
 const mat=new T.ShaderMaterial({uniforms:{...uniforms,currents:{value:flowNoise()}},vertexShader:vertex,
  fragmentShader:fragment,side:T.DoubleSide});
 const shell=new T.Mesh(sculpture(ray),mat);
 shell.name=ray?'玻璃鸢 · 萤蓝':'海棠鲸 · 珠母与星潮';
 group.add(shell);
 return s=>{shell.visible=s.preflight||uniforms.solar.value<1.19||uniforms.solar.value>1.413};
}
