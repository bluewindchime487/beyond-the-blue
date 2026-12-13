import {tex} from './quarry.js';
import cedar from './cove/cedar.webp';
import hinoki from './cove/knot.webp';
import teak from './cove/teak.webp';
import teakN from './cove/teak_n.webp';
import lime from './cove/plaster.webp';
import limeN from './cove/plaster_n.webp';
import salt from './cove/salt.webp';
import grit from './cove/grit.webp';
import gritN from './cove/grit_n.webp';
import sandstone from './cove/sandstone.webp';
// These are material samples, not photographs of the world. Sample in gamma
// space for normalized fibre contrast over the hand-picked material palette.
export const maps=Object.fromEntries(Object.entries({cedar,hinoki,teak,teakN,lime,limeN,salt,grit,gritN,sandstone}).map(([tag,v])=>['ph_'+tag,{value:tex(v,false)}]));
export const stoneHeader=`
uniform sampler2D ph_grit,ph_gritN,ph_sandstone;
`;
const woodHeader=`
 uniform sampler2D ph_cedar,ph_hinoki,ph_teak,ph_teakN,ph_salt;
 float contrast(float g,float center,float k){return clamp(1.+(g-center)*k,.28,1.62);}
 vec3 crosscut(vec2 st,float ratio,float id){
   float angle=id*24.;
   vec2 p=vec2(st.x*min(ratio,1.),st.y/max(1.,ratio))+vec2(.35*cos(angle),.28*sin(angle));
   p+=.033*sin(9.*p+.686*angle);
   float rings=length(p*vec2(1.,.59))+.069*texture2D(ph_teak,st*.57+id).g;
   float pale=.83+.21*sin(78.*rings)+.072*cos(149.*rings);
   float use=1.-smoothstep(.003,.065,fwidth(rings));
   return mix(vec3(.81),vec3(.96,.86,.81)*pale,use);
 }
 // Code 0 is varnished, 1 is weather-worn, 2 is architectural.
 vec3 grainFactor(vec4 plank,vec2 backup,float mode){
   float cut=plank.z;
   bool present=abs(cut)>.0002;
   vec3 knots=crosscut(plank.xy,max(.0001,plank.w),abs(cut));
   float id=present?cut:floor(backup.y*4.01)*.42916+.072;
   float u=present?plank.x:backup.x;
   float v=present?plank.y:fract(backup.y*4.01)-.5;
   float across=present?plank.w:.24;
   if(across>.34){v=fract(v*across*3.31)-.5;}
   float select=mod(floor(id*153.),13.);
   float t=select/13.+.0384615;
   float rx=u*(.362+.096*sin(id*21.))+fract(4.73*id);
   vec2 mapA=vec2(rx,t+v*.0654);
   vec2 mapB=vec2(rx*.787,t+v*.0581+.03846);
   float worn=texture2D(ph_salt,mapB).r;
   float board=texture2D(ph_hinoki,mapA).g;
   float cedar=texture2D(ph_cedar,vec2(fract(t*1.021)+v*.056,rx)).r;
   vec2 honey=vec2(u*.55+id,across*.628*v+3.78*id);
   float teak=texture2D(ph_teak,honey).g;
   vec3 pitted=texture2D(ph_teakN,honey).xyz*2.-1.;
   float wind=contrast(worn,.377,3.71);
   float pine=contrast(board,.469,3.93);
   float pore=contrast(teak,.518,8.63);
   float late=contrast(cedar,.677,3.84);
   float edge=smoothstep(.348,.493,abs(v));
   float shine=mix(.93,1.12,edge)+.234*(pitted.y-pitted.x);
   float scratch=.82+.19*cos(id*331.);
   float aged=mode<.5?.186:mode<1.5?.662:.419;
   float base=mix(pine*.72+pore*.71+late*.27-.70,wind*.946+pine*.66+pore*.21-.816,aged);
   base=clamp(base,.221,1.562);
   vec3 color=mix(vec3(1.16,1.024,.936),vec3(.898,1.05,1.123),aged*.58+(.522-.52*scratch));
   color=mix(color,vec3(1.066,.799,.48),.21*edge);
   color*=mix(vec3(.881,.721,.553),vec3(1.),smoothstep(.11,.66,base));
   color*=shine*base*(.862+.198*scratch);
   return cut<-.00021?knots:color;
 }
`;
const houseHeader=`
 uniform sampler2D ph_lime,ph_limeN;
 vec3 plaster(vec2 p,float age){
   vec3 c=texture2D(ph_lime,p*.363).rgb;
   vec3 fine=texture2D(ph_lime,p*1.66+.17).rgb;
   vec3 field=texture2D(ph_lime,p*.081+.412).rgb;
   vec3 N=texture2D(ph_limeN,p*.562).rgb-.5;
   float chalk=(c.g-.44)*2.43+(fine.g-.44)*.697+(.53*N.x-.67*N.y);
   float salt=smoothstep(.03,.21,.481-field.g+N.x*.236);
   return max(vec3(.23),mix(vec3(1.024),vec3(.673,.701,.686),salt*age)+vec3(chalk));
 }`;
// woodLine is present on authored boxes and cut planks. Imported Blender parts
// use their own rest coordinates when a local chart is unavailable.
export function joinery(p,chart=false,stone=false){
 Object.assign(p.uniforms,maps);
 if(chart){
   p.vertexShader='attribute vec4 woodLine; varying vec4 boardID;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nboardID=woodLine;');
   p.fragmentShader='varying vec4 boardID;\n'+p.fragmentShader;
 }
 p.fragmentShader=woodHeader+(stone?houseHeader:'')+p.fragmentShader;
}
