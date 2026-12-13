// High Tide Railway · HT-31, a three-car summer interurban
import * as THREE from 'three'
import {joinery} from './joinery.js'
import { Batch } from './trainMesh.js'
import { shell,plates,bogie,compactBogie,compactCar } from './trainShell.js'
import { lettering } from './trainInk.js'
import { seatModel,textile,addPicnic } from './trainSeat.js'
import { fittings,special,headroom } from './trainTreasures.js'
import { saloon,bulkhead,luggage } from './trainInterior.js'
import { doorModel,slideDoors } from './trainDoors.js'
import { gangway } from './trainGangway.js'
import {trainReflections, optics, lacquer} from './trainLight.js'

function finish(material, uniform, tag, prep, code,vertex=''){
 material.customProgramCacheKey=()=> 'ht-31:'+tag
 material.onBeforeCompile=(shader)=>{
  Object.assign(shader.uniforms,uniform)
  const shared='varying vec3 vCarPos,vCarEye,vCarN,vBtNormal,vBtWorld; varying vec2 vCarUV; varying float btOrigin; uniform vec3 btMiddle; uniform float btDay,btTime,btMove;\n'
  shader.vertexShader=shared+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex).replace('#include <project_vertex>', '#include <project_vertex>\nbtOrigin=dot(modelMatrix[3].xyz-btMiddle,modelMatrix[2].xyz); vBtNormal=mat3(modelMatrix)*normal; vBtWorld=(modelMatrix*vec4(transformed,1.)).xyz; vCarPos = position; vCarN = normal; vCarUV = uv; vCarEye = (cameraPosition - modelMatrix[3].xyz)*mat3(modelMatrix);' )
  shader.fragmentShader=shared+prep+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',code+'\n#include <opaque_fragment>')
  if(code.includes('grainFactor'))joinery(shader);
 }
 return material
}
const body=`
 float btVertical=smoothstep(.3,.87,abs(vCarN.y));
 float btTrim=smoothstep(.74,1.02,vCarPos.y);
 vec3 btFill=mix(vec3(.099,.152,.267),vec3(.276,.31,.342),btDay);
 float btInlay= .8+.2*smoothstep(1.19,2.54,vCarPos.y);
 outgoingLight+=diffuseColor.rgb*btFill*mix(.46,btInlay,btTrim);
 outgoingLight*=.94+.036*btVertical+.028*btTrim;
`
const fan=`
 if(uv.x>10.5){
  float a=btTime*4.18+uv.y*9.738;
  vec2 q=vec2(0.,uv.y);
  transformed.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xz-q)+q;
 }
`
const rolling=`
 if(uv.x>8.5){
  float spin=btMove/.407;
  vec2 q=vec2(.405,uv.y);
  transformed.yz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*(position.yz-q)+q;
 }
`
const swaying=`
 if(uv.x>11.5&&uv.x<12.5){
  float theta=btTime*7.235+uv.y;
  vec2 p=vec2(0.,uv.y);
  transformed.xz=p+mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*(position.xz-p);
 }
 if(uv.x>8.94&&uv.x<9.6){
  float q=2.852-position.y;
  float freq=btTime*2.93+uv.y*3.14;
  float tail=max(.0,2.636-position.y);
  float a=.115*sin(freq)+.041*sin(1.722*freq);
  transformed.z+=a*q+tail*.194*sin(freq*1.91);
  transformed.x+=.063*q*cos(freq*.883)+tail*.114*cos(1.73*freq);
  transformed.y+=q*a*a*.5;
 }
 if(uv.x>=2.96&&uv.x<4.09){
  float wave=sin(btTime*1.53-uv.y+2.1*uv.x+position.z*2.31)+.21*sin(btTime*5.19+6.91*uv.y);
  float hem=smoothstep(3.608,4.,uv.x);
  transformed.x-=sign(position.x)*(.016*wave+.025)*(hem+.124*sin((uv.x-3.)*4.7));
  transformed.z+=wave*hem*.022;
 }
 if(uv.x>=5.&&uv.x<6.){
  float theta=.059*sin(1.63*btTime+.23*uv.y)+.014*sin(4.*btTime+uv.y*.23);
  vec2 p=vec2(position.x>0.?.45:-.45,3.03);
  transformed.xy=p+mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*(position.xy-p);
 }
`
const interior=`
 // Window-shaped pools of reflected daylight wander across the saloon.
 float btShift=.35*sin(.23*btTime)+.18*sin(.459*btTime);
 vec3 btTint=diffuseColor.rgb;
 vec3 q=vCarPos;
 vec3 V=normalize(vCarEye-q);
 float daylight=btDay;
 float btLate=1.-smoothstep(.01,.23,abs(.74-daylight));
 float btAcross=1.405-vCarPos.x;
 float btSourceY=vCarPos.y+btAcross*(.607+.174*sin(.164*btTime));
 float btSourceZ=vCarPos.z+btAcross*btShift;
 float btU=abs(fract(btSourceZ/1.6983)-.5);
 float btStripe=(1.-smoothstep(.394,.512,btU))*smoothstep(1.835,2.21,btSourceY)*(1.-smoothstep(2.822,3.179,btSourceY));
 float btGentle=.45+.23*cos(btTime*.33-vCarPos.z*.326)+.145*sin(btTime*.77);
 vec3 btWash=mix(vec3(.399,.298,.241),vec3(.342,.392,.467),btDay);
 btWash+=btLate*vec3(.12,.056,.018);
 float btHeight=smoothstep(1.12,1.62,vCarPos.y);
 float btWheelShadow=.117*smoothstep(.68,.952,sin(2.4*q.z-1.3*q.x+btMove*.71));
 float btRich=btStripe*btDay*(.76+btGentle*.32)*(1.-btWheelShadow);
 vec3 cookedLight=outgoingLight*.41+btTint*((.514+.521*btHeight)*btWash+btRich*vec3(.62,.461,.257));
 float wood=1.-step(btTint.r,1.61*btTint.g);
 float fabric=step(1.2*btTint.r,btTint.b)*step(1.085*btTint.g,btTint.b);
 // Curved ash and teak fibres. A fine, view-filtered nap on moquette.
 if(wood>.5){
  vec3 n=abs(vCarN);
  vec2 g=n.y>.59?q.zx:(n.x>.72?q.zy:q.xy);
  if(q.y<1.2||abs(q.z)>.1&&abs(q.x)<.399&&q.y>1.746&&n.x>.64)g=g.yx;
  float grain=btNoise(vec2(g.x*2.18,g.y*24.));
  g.y+=.014*grain;
  float dark=.036*sin(g.y*290.+1.26*grain)+.167*(btNoise(g*vec2(7.,139.))-.5);
  float glaze=.046*sin(g.y*887.+sin(16.*g.x));
  float magnif=1.-smoothstep(.0004,.005,fwidth(g.y));
  cookedLight*=.98+(grain-.5)*.108+dark*.66+glaze*magnif;
  vec3 teakGrain=grainFactor(vec4(0.),g,.0);
  cookedLight*=mix(vec3(1.),teakGrain,.683);
  cookedLight+=vec3(.052,.039,.027)*(.7*daylight+.3)*pow(1.-clamp(abs(dot(vCarN,V)),0.,1.),3.);
 }
 if(fabric>.5){
  vec2 g=abs(vCarN.y)>.58?q.xz:q.xy;
  float key=1.-smoothstep(.0011,.0036,max(fwidth(g.y),fwidth(g.x)));
  float weave=.41*sin(g.x*1549.)*sin(g.y*1549.)+.59*sin(1381.*(g.x+g.y));
  float nap=btNoise(g*371.);
  cookedLight*=1.+(.167*weave+(nap-.5)*.26)*key+.052*sin(77.*g.x);
  if(q.y<2.168&&q.y>1.466&&abs(q.x)>.32&&abs(q.x)<1.313&&abs(q.z)<5.116){
   // Two offset rows of stitched scallops in the moquette. Keep the
   // threads softer than the piping so the pattern holds at a distance.
   vec2 uv=g*vec2(19.4,28.1);
   vec2 ij=floor(uv);
   uv.x+=mod(ij.y,2.)*.5;
   vec2 c=fract(uv)-vec2(.5,.22);
   float arc=length(vec2(c.x,c.y*.473));
   float mm=min(.18,max(.018,fwidth(arc)));
   float sea=1.-smoothstep(.016,.025+mm,abs(arc-.391));
   sea+=.59*(1.-smoothstep(.014,.024+mm,abs(arc-.332)));
   float glint=1.-smoothstep(.061,.102+mm,length(c));
   float visible=1.-smoothstep(.046,.21,fwidth(uv.x)+fwidth(uv.y));
   cookedLight+=vec3(.011,.059,.067)*(glint+.64*sea)*visible*(.37+.63*daylight);
   cookedLight*=1.-.067*smoothstep(.85,1.,cos(71.*g.x))*visible;
  }
 }
 if(vCarUV.x>9.3&&vCarUV.x<9.5){
  vec3 ray=reflect(-V,normalize(vCarN));
  float lip=pow(1.-abs(dot(V,normalize(vCarN))),3.);
  float stripe=exp(-abs(ray.y-.29)*12.);
  vec3 glint=vec3(.526,.791,.84)*stripe+vec3(.714,.895,.885)*lip;
  glint+=vec3(.699,.751,.781)*exp(-abs(ray.z+.412)*14.)*smoothstep(.0,.71,ray.y);
  cookedLight+=glint*(.19+.65*btDay)+btTint*vec3(.06,.164,.226);
 }
 // Painted iron handles and brushed nickel.
 if(vCarUV.x<19.&&q.y>1.94&&q.y<2.161&&abs(q.x)<.392&&q.x*q.x>.042&&btTint.g>.368&&btTint.r<.456){
  vec3 m=reflect(-V,normalize(vCarN));
  float horizon=.13+.272*smoothstep(-.33,.027,m.y);
  float rim=.319*exp(-abs(m.y-.01)*11.)+.579*exp(-abs(m.y-.53)*17.);
  vec3 chrome=vec3(.039,.091,.127)+(.57+.43*btDay)*horizon*vec3(.836,.922,1.);
  chrome+=rim*vec3(.952,.877,.699)*(.43+.57*btDay);
  cookedLight=mix(cookedLight,chrome,.94);
 }
 float zEdge=abs(fract(q.z/1.69833)-.5);
 float aisle=abs(q.x);
 float under=smoothstep(1.10,1.75,q.y);
 float outer=smoothstep(.17,.527,aisle);
 float panelAO=smoothstep(.399,.482,zEdge)*smoothstep(1.1,1.42,aisle)*.51;
 float cushionAO=smoothstep(.315,.426,zEdge)*(1.-smoothstep(1.607,1.709,q.y))*outer*.72;
 float floorAO=(1.-under)*outer*(.13+.66*smoothstep(.067,.396,zEdge));
 float cornerAO=smoothstep(1.06,1.357,aisle)*(1.-smoothstep(1.62,1.939,q.y))*.266;
 float roofAO=smoothstep(.641,1.31,aisle)*smoothstep(3.,3.46,q.y)*.47;
 float occ=1.-max(max(cushionAO,floorAO),max(panelAO,max(cornerAO,roofAO)));
 cookedLight*=vec3(.75,.77,.815)*occ+.213;
 if(q.y<1.111&&q.y>1.096){
  float edge=fract(q.z*1.144+floor((q.x+.102)/.204)*.371);
  float join=smoothstep(.994,1.,edge);
  float line=1.-smoothstep(.002,.014,fwidth(q.z));
  float toe=smoothstep(.193,.381,abs(q.x))*(1.-smoothstep(4.884,5.138,abs(q.z)));
  cookedLight*=1.-.28*line*join-.22*toe;
  float gloss=pow(1.-max(.0,V.y),3.);
  cookedLight+=vec3(.035,.029,.021)*gloss;
 }
 // Direct light filtered through real window mullions, with cool sea fill.
 // Project the moving sun in the car's own basis so the warm patch crosses
 // the seatbacks naturally through a bend.
 float sideSign=btLocalSun.x>.0?1.:-1.;
 float pathToSide=(1.386*sideSign-q.x)/max(abs(btLocalSun.x),.16)*sideSign;
 vec2 crossing=q.yz+pathToSide*btLocalSun.yz;
 float trackEdge=abs(fract(crossing.y/1.69833)-.5);
 float sunMask=(1.-smoothstep(.328,.474,trackEdge))*smoothstep(1.902,2.041,crossing.x)*(1.-smoothstep(3.,3.15,crossing.x));
 sunMask*=1.-.55*exp(-abs(crossing.x-2.902)*23.);
 sunMask*=smoothstep(.052,.411,abs(btLocalSun.x))*smoothstep(-.024,.105,btLocalSun.y);
 vec3 bounce=vec3(.082,.174,.168)*max(.0,vCarN.x*sign(q.x))*(.52+.21*sin(btTime*.9+.392*q.z));
 vec3 hot=mix(vec3(.547,.437,.287),vec3(.737,.321,.09),btWarmth)*sunMask;
 cookedLight+=(hot*(.28+.67*max(.0,dot(btLocalSun,vCarN)))+bounce)*btTint*btDay;
 if(q.y>1.095&&q.y<1.107){
  float gloss=pow(1.-max(.0,V.y),3.);
  float lit=smoothstep(.29,.45,abs(q.x));
  cookedLight+=vec3(.184,.205,.218)*btDay*gloss*sunMask*(1.-.849*lit);
 }
 // Metal fittings are cooler than the wooden surround.
 if(q.y>1.967&&q.y<2.001&&abs(q.x)>1.286&&abs(q.x)<1.339&&btTint.g>=btTint.r){
  vec3 ray=reflect(-V,normalize(vCarN));
  float lip=exp(-abs(ray.y-.34)*24.);
  cookedLight+=vec3(.203,.237,.231)*(.183+.433*smoothstep(-.37,.17,ray.y)+lip)*(.32+.68*btDay);
 }
 // Cane curtain fibres and side seam, sway anchored at leather tie.
 if(vCarUV.x>=2.99&&vCarUV.x<4.09){
  vec2 cloth=vCarUV-vec2(3.,0.);
  float folds=sin(cloth.y*29.+q.z*.17+cloth.x*2.26);
  float shade=.732+.168*folds;
  float edge=abs(fract(cloth.y*4.)-.5);
  float stripe=smoothstep(.431,.452,edge);
  vec3 dye=mix(vec3(.184,.556,.609),vec3(.87,.935,.843),stripe*.744);
  float fibre=(1.-smoothstep(.0021,.005,fwidth(cloth.x)))*.04*sin(cloth.y*352.);
  float tie=exp(-pow(abs(cloth.x-.645)*15.,2.));
  cookedLight=(cookedLight*.48+dye*(shade+fibre)*(.43+.42*btDay))*(.967-.38*tie);
  cookedLight+=vec3(.138,.108,.064)*(.5+.5*sin(btMove*.158+3.*cloth.y))*(.16+btDay*.84);
 }
 // Glints, turquoise lemonade glass, reflected window and its contact shadow.
 vec2 bottle=vec2(1.221,1.279);
 if(q.y<1.919&&q.y>1.902&&abs(btOrigin)<.19){
  float d=length((q.xz-bottle+vec2(.02,.003))*vec2(.739,1.03));
  cookedLight*=1.-.741*exp(-d*d*338.);
  cookedLight+=vec3(.004,.044,.052)*btDay*max(vCarN.y,.0)*exp(-pow(abs(d-.04+.005*sin(q.x*78.+btTime*.31))*182.,2.));
 }
 if(vCarUV.x>6.5&&vCarUV.x<7.5){
  vec3 n=normalize(vCarN);
  vec3 r=reflect(-V,n);
  float facing=1.-abs(dot(n,V));
  float spec=smoothstep(.862,.94,dot(normalize(vec3(-.673,.809,.101)),r));
  float rail=1.-smoothstep(.0,.06,abs(r.y-.044));
  float glowing=1.-smoothstep(.0,.035,abs(r.z+.08));
  float edge=pow(max(facing,.0),2.);
  float height=(q.y-1.917)*4.39;
  float glass=sin(height*31.-.53*r.y);
  vec3 reflected=mix(vec3(.039,.248,.286),vec3(.096,.624,.71),.5+.43*glass);
  reflected*=.567+.56*abs(r.y);
  reflected+=vec3(.214,.236,.168)*rail;
  reflected+=vec3(.415,.487,.46)*glowing;
  reflected+=vec3(.327,.51,.464)*edge;
  reflected+=vec3(1.,.87,.653)*spec;
  // Condensation and a thin meniscus leave a glint that moves with the eye.
  float meniscus=exp(-abs(q.y-2.055)*475.);
  reflected+=vec3(.231,.343,.192)*meniscus;
  vec2 uvBottle=vec2(atan(q.x-bottle.x,q.z-bottle.y)*.032,q.y)*163.;
  vec2 cell=floor(uvBottle);
  float h=btHash(cell);
  vec2 bead=fract(uvBottle)-.5+.22*vec2(sin(h*9.),cos(h*16.));
  float fine=1.-smoothstep(.2,.92,fwidth(uvBottle.y));
  float fall=step(.63,h)*fine;
  float wet=1.-smoothstep(.121,.225,length(bead));
  float spark=1.-smoothstep(.023,.159,length(bead-vec2(-.045,.078)));
  reflected=reflected*(1.-fall*wet*.26)+fall*spark*vec3(.793,.922,.821);
  reflected+=vec3(.068,.183,.172)*smoothstep(.49,.86,dot(n,btLocalSun));
  cookedLight=(.32+.68*btDay)*(.12*cookedLight+reflected);
 }
 if(q.y>1.913&&q.y<1.919&&max(abs(q.z-.644),abs(q.x-1.218))<.147){
  vec2 t=q.xz-vec2(1.216,.644);
  vec2 card=abs(vec2(dot(t,vec2(.239,.971)),dot(t,vec2(.971,-.239))))-vec2(.099,.031);
  float shadow=1.-smoothstep(.0,.008,length(max(card,.0)));
  cookedLight*=1.-shadow*.288;
 }
 if(vCarUV.x>=7.98&&vCarUV.x<8.7){
  float weave=sin(vCarUV.x*937.+2.12*sin(vCarUV.y*93.));
  float line=sin(vCarUV.x*396.);
  float count=1.-smoothstep(.0002,.0091,fwidth(vCarUV.x));
  cookedLight*=.962+count*(.073*weave+.129*line);
 }
 if(q.y<=1.605&&q.y>1.562&&q.x<.0&&abs(btOrigin)<.14){
  float hat=smoothstep(.0,.261,length(q.xz-vec2(-.68,1.215)));
  float bag=smoothstep(.0,.118,length(max(vec2(0.),abs(q.xz-vec2(-.851,.426))-vec2(.184,.081))));
  float book=smoothstep(.0,.038,length(max(vec2(0.),abs(q.xz-vec2(-.589,.429))-vec2(.061,.1))));
  cookedLight*=.22+.78*min(hat,min(book,bag));
 }
 if(q.y<=1.605&&q.y>1.562&&q.x>.0&&abs(btOrigin+1.698)<.12){
  float basket=length((q.xz-vec2(.849,.414))*vec2(4.86,9.02));
  float cameraCase=length((q.xz-vec2(.737,1.235))*vec2(10.2,16.8));
  cookedLight*=.281+.719*min(smoothstep(.34,1.28,basket),smoothstep(.37,1.48,cameraCase));
 }
 if(q.y>2.006&&q.y<2.156&&abs(q.x)>.468&&btTint.r>.622&&btTint.g>.613&&vCarUV.x<1.) cookedLight*=.854;
 ${textile}
 outgoingLight=cookedLight;
`
const prep=`
float btHash(vec2 p){vec3 h=fract(p.xyx*vec3(.1013,.1157,.0949));h+=dot(h,h.zyx+25.44);return fract((h.x+h.y)*h.z);}
float btNoise(vec2 p){vec2 ij=floor(p),d=fract(p);d=d*d*(3.-2.*d);
 return mix(mix(btHash(ij),btHash(ij+vec2(1.,0.)),d.x),mix(btHash(ij+vec2(0.,1.)),btHash(ij+vec2(1.)),d.x),d.y);}
`
const windows=`
 if(!gl_FrontFacing){
  // A faint inner reflection leaves the scenery clear from the seat.
  vec3 eye=normalize(vCarEye-vCarPos);
  float face=clamp(abs(dot(vCarN,eye)),.0,1.);
  float rim=pow(1.-face,3.);
  vec3 ray=reflect(normalize(vBtWorld-cameraPosition),normalize(vBtNormal));
  float bar=1.-smoothstep(.015,.06,abs(ray.y-.322));
  vec3 sky=btProbe(vec3(ray.x,abs(ray.y)+.061,ray.z),1.9);
  outgoingLight=mix(sky*.63,vec3(.247,.334,.383),.41)*(.34+.66*btDay)+vec3(.14,.12,.1)*bar;
  diffuseColor.a=.013+.165*rim;
 }else{
 vec3 btV=normalize(vCarEye-vCarPos);
 float btF=pow(max(0.,1.-abs(dot(btV,vCarN))),3.);
 float btW=vCarN.x*btV.z-vCarN.z*btV.x;
 float btAxis=vCarPos.z*vCarN.x-vCarPos.x*vCarN.z;
 float btCar=floor((vCarUV.x+.31)*.5);
 float btY=vCarUV.y,btX=vCarUV.x-2.*btCar;
 float btDir=btCar>1.5?-1.:1.;
 bool btCab=abs(vCarN.z)>.8;
 bool btCoach=abs(vCarPos.z)<5.1;
 float btIndex=floor(.58879*vCarPos.z)+19.*btCar+vCarN.x*7.318;
 float btSeed=btHash(vec2(btIndex,.913));
 float btSway=sin(btTime*.982+btSeed*31.);
 float btAng=clamp(btW/(.001+abs(dot(btV,vCarN))),-1.91,1.91);
 float btL=btX+btAng*.076;
 float btQ=btY-.24*btV.y;
 float btProp=.263*btAxis-.643*btW+.0251*btMove*btDir+1.923*btCar;
 float btC=.261*btAxis-.117*btY+.37*btW-.167*btV.y+.017*btMove*btDir+btCar*.88;
 float btBand=abs(fract(btC)-.5);
 vec2 btP=vec2(btProp*.61,btY*.818-.415*btV.y+btW*.212);
 float btHaze=btNoise(btP*2.18)+.524*btNoise(btP*4.24)+.192*btNoise(btP*10.2);
 float btCloud=smoothstep(.943,1.169,btHaze+.158*btY);
 float btView=abs(dot(btV,vCarN));
 float btBlur=clamp(fwidth(btL),.003,.148);
 float btWindow=smoothstep(.09,.12+btBlur,btL)*smoothstep(.01,.05+btBlur,1.-btL)*smoothstep(.17,.2+btBlur,btQ)*smoothstep(.19,.216+btBlur,1.-btQ);
 float btTrim=btCab?.0:(1.-smoothstep(.012,.022+btBlur,abs(btQ-.584)))*btWindow;
 float btShadeHeight=.0;
 if(btCoach&&!btCab)btShadeHeight=.076+.447*pow(btSeed,4.);
 float btBlindDrop=smoothstep(1.-btShadeHeight-btBlur,1.-btShadeHeight+btBlur,btY);
 float btRod=(1.-smoothstep(.003,.012+btBlur,abs(.99-btShadeHeight-btY)))*btBlindDrop;
 float btCloth=0.;
 if(btCoach&&!btCab){
  float btFold=btSeed>.5?btL:1.-btL;
  float btEdge=.069+.045*sin(btY*6.24+.77)+.186*btSeed*btSeed+.018*btSway;
  btCloth=(1.-smoothstep(btEdge-btBlur,btEdge+btBlur,btFold))*(.784+.195*sin(btFold*91.+btY*3.3));
 }
 vec2 btParallax=vec2(btX+btAng*.165,btY-.189*btV.y);
 float btSeat=0.;
 if(btCoach&&!btCab){
  float btDist=abs(btParallax.x-.5);
  float btChair=.669-.462*btSeed;
  float btRound=length(max(vec2(abs(btDist-.328)-.126,btParallax.y-btChair*.383),vec2(0.)));
  btSeat=1.-smoothstep(.047,.063+btBlur,btRound);
 }
 float btBlind=smoothstep(.72,.99,btY);
 vec3 btReflect=mix(vec3(.005,.023,.077),vec3(.027,.151,.263),btY);
 btReflect+=vec3(.027,.139,.164)*btWindow;
 btReflect+=vec3(.003,.056,.144)*smoothstep(.22,.48,btQ);
 btReflect*=1.-.69*btTrim;
 btReflect*=1.-.604*btSeat;
 vec3 btVoile=mix(vec3(.24,.403,.427),vec3(.427,.393,.274),btSeed*btSeed);
 btReflect=mix(btReflect,btVoile,btCloth*.82);
 btReflect=mix(btReflect,vec3(.224,.266,.222),btBlindDrop*.868);
 btReflect+=btRod*vec3(.202,.158,.089);
 btReflect+=btCloud*vec3(.098,.123,.132)*(.11+.709*btY);
 float btD=.8+.2*btSeed;
 btReflect*=mix(1.,btD,btView);
 if(btCab){
  float btDash=smoothstep(.19,.23+btBlur,btQ+.064*sin(btL*8.));
  btReflect*=.481+.53*btDash;
  float btPost=abs(btL-.32);
  btReflect*=1.-.224*(1.-smoothstep(.008,.022+btBlur,btPost));
 }
 btReflect+=vec3(.033,.066,.079)*(1.-smoothstep(.023,.085,btBand));
 btReflect+=vec3(.029,.059,.069)*(1.-smoothstep(.002,.013,abs(.1-btBand)));
 btReflect+=.075*vec3(.67,.89,.99)*(1.-smoothstep(.03,.38,abs(.33-btY)));
 btReflect*=1.-.41*btBlind;
 btReflect+=btF*vec3(.14,.226,.251);
 float btShade=.46+.54*smoothstep(.0,.115,min(min(btX,1.-btX),min(btY,1.-btY)));
 vec3 btNight=mix(vec3(.041,.085,.186),vec3(.98,.474,.105),smoothstep(.064,.922,btY)*(.584+.228*btCloud+.166*btSeed));
 btNight=mix(btNight,vec3(.683,.219,.052),.58*btBlindDrop);
 btNight*=1.-.269*btCloth-.156*btTrim;
 btNight*=1.-.677*btSeat;
 btNight*=btCab?.315:1.;
 float btEven=1.-smoothstep(.05,.29,abs(.74-btDay));
 btReflect=mix(btReflect,btReflect*vec3(1.22,.853,.824)+vec3(.182,.067,.033)*btCloud,btEven);
 btReflect=mix(btNight,btReflect,smoothstep(.0,.79,btDay));
 // Slight crown in hand-rolled glass spreads the real horizon across the
 // window. Camera motion changes its reflection without moving the interior.
 vec3 btRay=reflect(normalize(vBtWorld-cameraPosition),normalize(vBtNormal));
 btRay.y+=(btY-.46)*(btCab?.287:.139)+.009*sin(7.12*btX+btSeed*42.);
 btRay.xz+=vec2(btRay.z,-btRay.x)*((btX-.5)*.053+.006*btSeed);
 vec3 btLand=btSeascape(vBtWorld,btRay,.236);
 float btBlaze=pow(max(.0,dot(btSun,normalize(btRay))),367.)*btDay;
 vec3 btTint=btLand*vec3(.682,.898,1.);
 float btAmount=(.421+.391*btF)*(btCab?1.15:1.)*(.593+.407*btDay);
 vec3 btGlaze=btReflect*(.702-.121*btF);
 btGlaze+=btTint*btAmount*(1.-.171*btBlindDrop);
 btGlaze+=btBlaze*vec3(.963,.713,.378);
 btGlaze+=smoothstep(.0,.929,btDay)*(.039+.078*btF)*vec3(.213,.542,.71)*exp(-30.*abs(btRay.y-.018));
 if(btCab){
  float btPost=1.-smoothstep(.003,.01+btBlur,abs(btL-.321));
  float btSteering=1.-smoothstep(.003,.017+btBlur,abs(length(vec2((btL-.5)*.6,btQ+.007))-.139));
  btGlaze*=1.-.169*btPost-.216*btSteering;
 }
 // Up close the actual seats, passengers' belongings and opposite windows
 // are visible through clear glass. The sky only dominates at glancing angles.
 float btFar=smoothstep(14.,29.,length(vCarEye-vCarPos));
 float btFilm=.105+.263*btF+.055*btCloud+.242*btBlaze;
 vec3 btSurface=mix(btTint,vec3(.174,.373,.451),.253)*(.39+.61*btDay);
 btSurface+=vec3(.926,.721,.447)*btBlaze;
 float btDust=btNoise(vCarPos.zy*vec2(167.,77.));
 btSurface+=.078*(btDust-.5)*smoothstep(.8,.982,btView)*btDay;
 float mirror=btCab?1.:btFar;
 diffuseColor.a=mix(clamp(btFilm,.0,.822),1.,mirror);
 outgoingLight=mix(btSurface,diffuseColor.rgb*btGlaze*btShade,mirror);
 }
`
const enamel=`
 if(vCarPos.x>1.18&&vCarPos.x<1.257&&abs(vCarPos.z-1.279)<.039&&vCarPos.y>1.955&&vCarPos.y<2.026){
  vec3 N=normalize(vCarN);
  float facing=abs(dot(N,normalize(vCarEye-vCarPos)));
  outgoingLight*=.47+.53*facing;
  outgoingLight+=vec3(.117,.147,.146)*exp(-abs(facing-.85)*23.)*(.37+.63*btDay);
 }
 if(vCarPos.z>8.025){
  vec3 V=normalize(vCarEye-vCarPos);
  if(vCarPos.y<2.12){
   vec2 q=(vCarPos.xy-vec2(.0,1.511))/.415;
   float d=length(q);
   vec3 n=normalize(vec3(.24*q,1.));
   vec3 ray=reflect(-V,n);
   float gleam=pow(max(0.,dot(ray,normalize(vec3(-.41,.57,.8)))),22.);
   float sky=smoothstep(.13,.523,ray.y);
   float rim=smoothstep(.85,.976,d);
   vec3 lacquer=vec3(.073,.123,.147)*sky+vec3(.231,.183,.091)*gleam;
   outgoingLight*=1.-.161*rim+.082*q.y;
   outgoingLight+=lacquer*(.46+.54*btDay);
  }else if(vCarPos.y>3.13){
   float band=sin((vCarPos.x-.24*V.x)*8.814+1.33*vCarPos.y);
   outgoingLight*=1.01+.777*(1.-btDay);
   outgoingLight+=vec3(.037,.044,.036)*(.54+.46*band)*(.63+.37*btDay);
  }
 }
`
const trainLights=rear=>`
 bool crown=diffuseColor.g>.4;
 bool on=`+(rear?'!':'')+`crown;
 vec2 uvLens=2.*vCarUV-1.;
 float radius=length(uvLens);
 float aa=clamp(fwidth(uvLens.x),.001,1.);
 vec3 N=normalize(vBtNormal),V=normalize(cameraPosition-vBtWorld);
 vec3 ray=reflect(-V,N);
 float sun=pow(max(.0,dot(ray,btSun)),49.);
 float edge=smoothstep(.642,.987,radius);
 float filament=exp(-dot(uvLens,uvLens)*8.2);
 float lampRing=exp(-abs(radius-.662)*17.);
 float prismatic=(.5+.5*cos(uvLens.x*42.61))*(1.-smoothstep(.017,.111,aa));
 float fresnel=(.5+.5*cos(radius*83.79))*(1.-smoothstep(.009,.056,aa));
 vec3 sky=btProbe(ray,1.4)*(.047+.173*edge);
 float glint=(1.-smoothstep(.0,.072+aa,abs(ray.y-.49+.16*ray.x)))*(1.-smoothstep(.19,.73,ray.x));
 float arc=exp(-abs(radius-.838)*28.)*smoothstep(.0,.631,-uvLens.y);
 vec3 tint=crown?vec3(.93,.713,.405):vec3(.483,.037,.016);
 float lit=.59+.416*prismatic+.172*fresnel+.622*lampRing+.511*filament;
 vec3 lens=tint*lit*(1.-.47*edge)*(.43+.57*btDay);
 lens+=sky+vec3(.133,.196,.213)*sun;
 if(on){
  vec3 warm=crown?vec3(1.831,1.212,.428):vec3(1.325,.054,.006);
  float amount=(.671+.661*(1.-btDay))*(.231+.273*prismatic+.771*lampRing+filament);
  lens+=warm*amount+vec3(1.431,.914,.582)*filament;
 }else{
  lens*=crown?vec3(.44,.519,.612):vec3(.864,.773,.819);
 }
 outgoingLight=lens+vec3(.559,.702,.767)*glint+vec3(.743,.513,.227)*arc;
`
function markerGlass(uniform,rear){
 const g=new Batch()
 for(let x of [-1,1])g.panel('#ffffff','z',[x*(rear?1.009:.932),rear?1.478:3.243,8.12],rear?1.073:2.298,rear?.831:1.689)
 const halo=finish(new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}),uniform,'corona'+rear,'',`
  vec2 q=2.*vCarUV-1.;
  vec3 V=normalize(vCarEye-vCarPos);
  float r=dot(q*vec2(1.3,1.),q*vec2(1.3,1.));
  float fall=.155*exp(-r*6.7)+.563*exp(-r*47.)+.807*exp(-r*228.);
  float ray=exp(-abs(q.y)*146.-abs(q.x)*4.);
  float light=(.18+.86*max(0.,V.z))*(1.-.94*btDay);
  outgoingLight=`+(rear?'vec3(.99,.082,.018)':'vec3(1.,.72,.345)')+`*light*(fall+.142*ray);
 `)
 const flare=g.mesh(halo)
 flare.name=rear?'Tail lamp halation':'Warm headlamp halation'
 flare.receiveShadow=false
 return flare
}
export function createTrain(context){
 const u={btMiddle:{value:new THREE.Vector3()},btDay:{value:1},btTime:{value:0},btMove:{value:0},btLocalSun:{value:new THREE.Vector3()}}
 const cabinRotation=new THREE.Quaternion()
 const updateReflections=trainReflections(u,context)
 const {areas,tex}=lettering()
 u.btNeedle={value:tex};u.btEmbroidery={value:new THREE.Vector4(...areas.linen)}
 const mat={shell:finish(new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,specular:0x495360,shininess:54}),u,'outer',optics,body+lacquer,fan),
  trucks:finish(new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,specular:0x5e7286,shininess:47}),u,'trucks',optics,body+lacquer,rolling),
  window:finish(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide}),u,'glass',prep+optics,windows),
  prints:finish(new THREE.MeshBasicMaterial({map:tex,alphaTest:.22,side:THREE.FrontSide}),u,'signage','',enamel),
  inside:finish(new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,specular:0x556475,shininess:36}),u,'cabin',prep+'uniform vec3 btLocalSun;uniform float btWarmth;uniform sampler2D btNeedle;uniform vec4 btEmbroidery;\n',interior,swaying),
  beam:finish(new THREE.MeshBasicMaterial({vertexColors:true}),u,'frontBulb',optics,trainLights(false)),
  brake:finish(new THREE.MeshBasicMaterial({vertexColors:true}),u,'rearBulb',optics,trainLights(true)),
  warm:new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})}
 const rollingB=new Batch();bogie(rollingB)
 const truck=rollingB.mesh(mat.trucks,true);truck.name='Sprung bogie'
 const bogies=[],cars=[],interiors=[],connections=[],doorsByCar=[]
 const access=doorModel(mat,areas)
 function compartment(minimal){
  const [B,A,L]=[new Batch(),new Batch(),new Batch()]
  saloon(B,A,L,areas,minimal)
  if(!minimal){fittings(B);headroom(B,A,areas)}
  const group=new THREE.Group()
  group.name=minimal?'Window view':'Sea-view saloon'
  for(const [d,m,name] of [[B,mat.inside,'Joinery & upholstery'],[A,mat.prints,'Lettering'],[L,mat.warm,'Reading lamps']]){
   const obj=d.mesh(m);obj.name=name
   obj.layers.set(1);group.add(obj)
  }
  return group
 }
 const detailed=compartment(false),simple=compartment(true),mount=seatModel(mat.inside)
 // Each LOD uses the original materials and mesh transforms. Reuse both
 // motor-car bodies; only their pane UVs carry a different carriage index.
 const rail=new Batch(),joineryBatch=new Batch()
 compactBogie(rail)
 saloon(joineryBatch,new Batch(),new Batch(),areas,true,true)
 const lightTruck=rail.mesh(mat.trucks).geometry,lightSaloon=joineryBatch.mesh(mat.inside).geometry
 function distantStock(cab){
  const B=new Batch(),G=new Batch(),L=new Batch(),open=compactCar(B,G,L,cab)
  return {body:B.mesh(mat.shell).geometry,glass:G.mesh(mat.window).geometry,
   lamps:cab?L.mesh(mat.beam).geometry:null,open}
 }
 const motor=distantStock(true),trailer=distantStock(false)
 const stock=[motor,trailer,{...motor,glass:motor.glass.clone()}]
 for(let k=1;k<3;k++){
  const uv=stock[k].glass.attributes.uv.array
  for(let i=0;i<uv.length;i+=2)uv[i]+=2*k
 }
 for(let k=0;k<3;k++){
  const car=new THREE.Group(),unit=new THREE.Group()
  car.name='HT-31 '+(k+1);unit.name='Body'
  car.add(unit)
  if(k===2)unit.rotation.y=Math.PI
  const A=new Batch(),paint={...areas,car:areas['car'+k]}
  let ex,windows,bulbs
  if(k===2){
   // Both cab units have identical steelwork and lenses. Only the numbers
   // and glass phase differ, so never tessellate a second set of fittings.
   plates(A,paint,true)
   const first=interiors[0]
   ex=first.ex.clone()
   windows=first.windows.clone()
   windows.geometry=first.glass.clone()
   const uv=windows.geometry.attributes.uv.array
   for(let j=0;j<uv.length;j+=2)uv[j]+=4
   bulbs=first.bulbs.clone()
   bulbs.material=mat.brake
  }else{
   const B=new Batch(),G=new Batch(),L=new Batch()
   shell(B,G,A,L,paint,k===0)
   for(let j=0;j<G.uv.length;j+=2)G.uv[j]+=2*k
   ex=B.mesh(mat.shell,true)
   windows=G.mesh(mat.window,false)
   if(k===0)bulbs=L.mesh(mat.beam)
  }
  ex.name='Jade enamel & steel';windows.name='Float glass'
  unit.add(ex,windows)
  for(const sign of [-1,1]){
   const p=truck.clone();p.position.z=5.005*sign
   car.add(p);bogies.push(p)
  }
  const mark=A.mesh(mat.prints);mark.name='Whale headmark & plates'
  unit.add(mark)
  if(bulbs){
   bulbs.name='Marker lamps'
   unit.add(bulbs,markerGlass(u,k===2))
  }
  const full=detailed.clone(),lite=simple.clone(),doors=access.clone()
  const B2=new Batch(),A2=new Batch()
  for(let e of [-1,1])bulkhead(B2,A2,areas,e,(k===0&&e===1)||(k===2&&e===-1))
  const wall=B2.mesh(mat.inside),posters=A2.mesh(mat.prints)
  const details=new THREE.Group(),props=new Batch(),labels=new Batch()
  if(k===1){luggage(props,labels,areas);addPicnic(props)}
  special(props,labels,areas,k)
  details.add(props.mesh(mat.inside),labels.mesh(mat.prints))
  details.traverse(o=>o.layers.set(1))
  car.add(full,lite,wall,posters,doors,details)
  doorsByCar.push(doors)
  interiors.push({full,lite,wall,posters,details,upholstery:mount(full),
   ex,windows,bulbs,body:ex.geometry,glass:windows.geometry,lamps:bulbs?.geometry})
  cars.push(car)
 }
 for(let j=0;j<2;j++)connections.push(gangway(cars[j],cars[j+1],mat.inside))
 const doors=[-5.8,5.8]
 const cameraBounds={floor:1.10,eye:2.69,aisle:.19,minZ:-7.26,maxZ:7.26,vestibule:5.26,side:1.025,doorHalf:.46,gangway:7.28}
 const seats=[3,0,1,2,4,5].map((k)=>{
  const z=(k-2.5)*1.69833
  return {position:new THREE.Vector3(.366,2.352,z-.137),target:new THREE.Vector3(1.41,2.305,z-.009)}
 })
 const seat=seats[0],probe=new THREE.Vector3()
 function update(timeSeconds,speedMps,daylight,cabin,travelMeters,state){
  u.btMiddle.value.copy(cars[1].position)
  updateReflections(state,cars[1].position)
  u.btLocalSun.value.copy(u.btSun.value).applyQuaternion(cabinRotation.copy(cars[1].quaternion).invert())
  u.btDay.value=daylight??1;u.btTime.value=timeSeconds;u.btMove.value=travelMeters??timeSeconds*speedMps
  const turn=(a)=>Math.atan2(Math.sin(a),Math.cos(a))/16.4
  const front=turn(cars[0].rotation.y-cars[1].rotation.y)
  const back=turn(cars[1].rotation.y-cars[2].rotation.y)
  const camera=state?.camera,quality=state?.quality??2
  const zoom=Math.max(1,(camera?.zoom??1)*.6/Math.tan((camera?.fov??62)*Math.PI/360))
  const range=zoom*(state?.fast?13:(state?.budget??9)<=3?16:([17,20,24,30][quality]??24))
  const moving=(state?.door??0)>0
  for(let i=0;i<6;i++){
   const curvature=i<2?front:i>3?back:.5*(front+back)
   const b=bogies[i]
   b.rotation.y=curvature*b.position.z
   b.position.x=-2.59*curvature
   b.visible=!cabin
  }
  for(let k=0;k<3;k++){
   const car=cars[k]
   const {full,lite,wall,posters,details,ex,windows,bulbs,body,glass,lamps}=interiors[k]
   probe.copy(camera?.position??cars[1].position).sub(car.position).applyQuaternion(cabinRotation.copy(car.quaternion).invert())
   const distance=Math.hypot(Math.max(0,Math.abs(probe.x)-1.39),Math.max(0,Math.abs(probe.z)-7.8),probe.y-2.2)
   // Use the closest side/end, never the carriage centre. Leave the full
   // vestibules and real door leaves in place throughout a boarding cycle.
   // A small return margin prevents head bob from oscillating between meshes.
   const low=stock[k],far=!cabin&&distance>=range-(ex.geometry===low.body ? .65 : 0)
   ex.geometry=far?low.body:body
   windows.geometry=far?low.glass:glass
   if(bulbs)bulbs.geometry=far?low.lamps:lamps
   doorsByCar[k].visible=!far||moving
   if(far){
    low.body.setDrawRange(0,moving?low.open.body:Infinity)
    low.glass.setDrawRange(0,moving?low.open.glass:Infinity)
   }
   for(let j=2*k;j<2*k+2;j++){
    const b=bogies[j]
    const d=Math.hypot(Math.max(0,Math.abs(probe.x)-1.3),Math.max(0,Math.abs(probe.z-b.position.z)-1.5),probe.y-.52)
    const limit=range*.67-(b.geometry===lightTruck ? .5 : 0)
    b.geometry=d>=limit?lightTruck:truck.geometry
   }
   const saloonMesh=lite.children[0]
   const limit=range*.77-(saloonMesh.geometry===lightSaloon ? .6 : 0)
   saloonMesh.geometry=!cabin&&distance>=limit?lightSaloon:simple.children[0].geometry
   full.visible=distance<(cabin?2.4:3.75)
   lite.visible=!full.visible&&distance<30
   wall.visible=posters.visible=distance<31
   details.visible=distance<11
   if(full.visible)interiors[k].upholstery(probe,state?.quality??2)
   slideDoors(doorsByCar[k],state?.door??0)
  }
  for(const updateJoint of connections)updateJoint()
  mat.prints.color.setRGB(.464+.536*u.btDay.value,.38+.62*u.btDay.value,.357+.643*u.btDay.value)
  mat.warm.color.setRGB(1.84-u.btDay.value*.672,1.311-u.btDay.value*.184,.74+u.btDay.value*.2)
 }
 // The two car centres lie on different chords on a bend. Interpolate the
 // same attachment sections that drive the bellows so walking between them
 // remains continuous when the car index changes at ±8.20 m.
 const other=new THREE.Vector3()
 function worldPoint(k,x,y,z,out=new THREE.Vector3()){
  const edge=7.813,sign=z>0?1:-1,a=cars[k],b=cars[k-sign]
  if(Math.abs(z)<=edge||!b)return out.set(x,y,z).applyQuaternion(a.quaternion).add(a.position)
  const t=(Math.abs(z)-edge)/(16.4-2*edge)
  out.set(x,y,sign*edge).applyQuaternion(a.quaternion).add(a.position)
  other.set(x,y,-sign*edge).applyQuaternion(b.quaternion).add(b.position)
  return out.lerp(other,t)
 }
 function worldYaw(k,z){
  const a=cars[k],b=cars[k-(z>0?1:-1)],yaw=a.rotation.y
  if(!b||Math.abs(z)<6.4)return yaw
  const t=(Math.abs(z)-6.4)/3.6,delta=b.rotation.y-yaw
  return yaw+Math.atan2(Math.sin(delta),Math.cos(delta))*t*t*(3-2*t)
 }
 return {cars,seat,seats,doors,cameraBounds,update,worldPoint,worldYaw,interior:interiors[1].full}
}
