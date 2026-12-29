import * as T from 'three';
import {enamel,rosette} from './skyWhale.js';
import {petalCurrent} from './blossomWind.js';
import {flowerTide} from './flowerTide.js';
import {ribbonRay} from './ribbonRay.js';
import {spineUniforms,bends,fanManta,choreograph} from './swim.js';
import {motherOfTides} from './motherOfTides.js';
import {meshData} from './craft.js';
import {roses} from './roseGeometry.js';
import {V,mix,ramp,limit,rng} from './core.js';

// Each petal has a persistent address on the animal. The same address is used
// when light rises from the sea, so the flukes, pleats and fins stay articulate.
function surfaces(asset){
 const atlas={};
 for(const [name,g] of Object.entries(meshData(asset))){
   const p=g.attributes.position.array,n=g.attributes.normal.array,i=g.index.array;
   const cum=new Float32Array(i.length/3);
   let len=0,v=V(),a=V(),b=V();
   for(let k=0;k<i.length;k+=3){
     v.fromArray(p,i[k]*3);a.fromArray(p,i[k+1]*3).sub(v);b.fromArray(p,i[k+2]*3).sub(v);
     len+=a.cross(b).length();cum[k/3]=len;
   }
   atlas[name]=r=>{
     let u=r()*len,l=0,h=cum.length-1;
     while(l<h){let m=(l+h)>>1;if(cum[m]<u)l=m+1;else h=m}
     let j=i[l*3]*3,k=i[l*3+1]*3,x=i[l*3+2]*3,t=Math.sqrt(r()),s=t*r(),q=t-s;
     let loc=(d,offset)=>d[j+offset]*(1-t)+d[k+offset]*q+d[x+offset]*s;
     return [loc(p,0),loc(p,1),loc(p,2),loc(n,0),loc(n,1),loc(n,2)];
   };
 }
 return atlas;
}
const pow=Math.pow,abs=Math.abs,sin=Math.sin,cos=Math.cos;
function beast(r,ray){
 let points=[],normal=[],data=[],tones=[];
 const add=(x,y,z,nx,ny,nz,i,tag=0)=>{
   const q=1/Math.sqrt(nx*nx+ny*ny+nz*nz+.00000001);
   points.push(x,y,z);normal.push(nx*q,ny*q,nz*q);
   data.push(r(),r(),r(),r());tones.push(i,tag);
 };
 const master=surfaces(ray?ribbonRay:motherOfTides);
 function raypoint(){
  let t=r(),tag=t<.911?0:t<.96?4:1;
  const [x,y,z,nx,ny,nz]=master[tag===0?'mantle':tag===4?'barb':'scoop'](r);
  const span=abs(z)*1.818;
  let heat=.198+.464*span+.163*sin(span*17.+x*19.)+.297*ramp(.08,-.047,y);
  if(tag===1)heat=.772;
  if(tag===4)heat=.433;
  add(x,y,z,nx,ny,nz,heat,tag);
 }
 function whalepoint(){
   const t=r();
   const who=t<.656?'hull':t<.845?'fin':t<.981?'fluke':t<.997?'dorsal':'gold';
   const [x,y,z,nx,ny,nz]=master[who](r);
   let tag={hull:0,fin:1,fluke:5,dorsal:6,smile:3,eye:3,sun:7,gold:8}[who];
   let u=.47-x,g=Math.atan2(y,z);
   let b=.058+.58*ramp(-.045,.116,y)+.081*sin(g*3+11*u)+.065*sin(5*u);
   if(!tag){
    const edge=.009+.04*cos(u*12.27),belly=ramp(edge+.009,edge-.013,y)*ramp(.63,.364,u);
    b=mix(b,.937-.214*(.5+.5*cos(g*34+u*3)),belly);
    if(belly>.6)tag=2;
   }
   if(tag===5)b=.15+.65*abs(z)*5+.12*sin(x*42);
   if(tag===1)b=who==='gold'?.899:.704+.239*cos(z*21);
   add(x,y,z,nx,ny,nz,b,tag);
 }
 for(let i=0,N=ray?12200:59200;i<N;i++)ray?raypoint():whalepoint();
 return {points,normal,data,tones};
}

const forms=/*glsl*/`
uniform float clock,solar,wing,bodySize,ventral,resolution,phase;
uniform vec3 starSun,receiver,stream;uniform float ritual;
attribute vec4 personal;
attribute vec3 spot,sideways;
attribute vec2 coat;
float clip01(float x){return clamp(x,0.,1.);}
mat2 turn(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
${bends}
${rosette}
${fanManta}
vec3 animal(inout vec3 n){
 vec3 p=spot;
 if(wing<.5)spine(p,n);else silk(p,n);
 return p;
}
vec3 form(vec3 p){return (modelMatrix*vec4(p*bodySize,1.)).xyz;}
float leaves(){return smoothstep(.765,1.159,solar-.208*spot.x-.115*personal.y);}
float rise(){
 // Separate eddies reach the back in succession. Roughly a third of the
 // stars trace the outline before the star-coloured solid begins to appear.
 float leading=.163*spot.x+.221*personal.y+.086*personal.w;
 return smoothstep(1.484,1.978,solar+leading);
}
vec3 wandering(vec3 pos,float size){
 // Wind field: the feather vanes of the tail lift first, then the head.
 float loose=pow(personal.x,29.);
 if(wing<.5)loose*=smoothstep(.031,.12,distance(abs(spot),vec3(.265,.003,.114)));
 float age=fract(clock*(.025+personal.w*.043)+personal.x*47.54);
 float a=clock*(.62+personal.z*.38)+personal.z*45.;
 vec3 wind=vec3(sin(a+.42*pos.z),cos(.834*a+spot.z*3.),cos(a+sin(a*.81+pos.x*.29)));
 pos+=wind*(.032+loose*.643)*size;
 pos+=vec3(-3.5-9.*personal.w,2.*sin(a*.49)+2.,6.*personal.z-3.)*loose*age*size*(1.-smoothstep(.82,1.,age));
 return pos;
}
vec3 easeWind(vec3 o,float m){
 float a=personal.x*6.283+clock*.61+spot.x*3.;
 float w=personal.y+.25*personal.w;
 vec3 d=vec3(-(.45+w)*32.*m+12.*cos(a),17.+w*38.+18.*m,22.*sin(a*.81)+17.*(personal.w-.5));
 vec3 freePath=o+d*m;
 vec3 right=normalize(cross(stream,vec3(0.,1.,0.)));
 float q=m*m*(1.42-.42*m);
 float signedArc=sin(3.14159*q);
 vec3 toEye=mix(o,receiver+stream*26.,q);
 toEye+=right*((personal.z-.5)*79.+19.*sin(a+q*2.)+sin(q*5.2)*19.)*m;
 toEye.y+=(sin(a*.81)*12.+21.+w*22.)*signedArc+(personal.x-.36)*36.*m;
 return mix(freePath,toEye,ritual);
}
`;
const pv=/*glsl*/`
varying vec3 paint;
varying vec2 petal;
varying float salt;
void main(){
 vec3 dirN=sideways;vec3 q=animal(dirN);float m=leaves();
 float breast=lightBreast(spot,coat.y,sideways);
 vec3 support=wing<.5?dirN*(.0006+.00176*personal.z+.00105*sin(spot.x*71.+spot.z*33.+clock*.86)):dirN*.0024;
 vec3 o=wandering(form(q+support),bodySize/62.);
 if(m>.0001)o=easeWind(o,m);
 float a=personal.y*6.28+sin(clock*(1.+personal.y*.24)+personal.z*5.)*.39+1.9*m*cos(clock*2.+personal.x*5.);
 float angle=personal.x*6.28;
 vec3 N=normalize(mix(dirN,vec3(sin(a),cos(angle),sin(angle)),.16+.213*personal.z+.451*m));
 N=normalize(mat3(modelMatrix)*N);
 vec3 L=normalize(cross(N,vec3(.05,.857,.381)));
 vec3 W=cross(N,L);
 float w=bodySize*.00654*(.56+personal.z*.84)*(1.+wing*.98);
 if(wing<.5){
  float oval=length((vec3(spot.xy,abs(spot.z))-vec3(.265,-.003,.114))*vec3(1.,1.27,1.));
  float clear=smoothstep(.014,.024,oval);
  float curl=smoothstep(.001,.006,abs(spot.y-jaw(spot)));
  float assembled=(.577-.333*breast)*clear*mix(1.,.135+.865*curl,smoothstep(.236,.287,spot.x));
  w*=mix(assembled,.862,smoothstep(.0,.17,m));
 }else{
  w*=mix(.533,.891,smoothstep(.0,.24,m));
  w*=mix(smoothstep(.021,.058,distance(vec3(spot.xy,abs(spot.z)),vec3(.157,.02,.124))),1.,m);
 }
 w*=(1.-smoothstep(.63,1.,m))*mix(1.,.39,smoothstep(.24,.92,m));
 // Preserve the outline while it opens, then carry only a few strands
 // through the foreground. The curved near field takes over at the eye.
 float part=smoothstep(.23,.78,m);
 float yieldToGust=1.-smoothstep(.0,.24,part-.85*personal.w);
 w*=mix(1.,yieldToGust,ritual);
 float separation=distance(o,cameraPosition);
 w=min(w,.035*separation)*smoothstep(.74,1.72,separation);
 if(w<.004){gl_Position=vec4(3.,4.,5.,1.);gl_PointSize=1.;return;}
 petal=uv*2.-1.;
 vec2 pt=turn(a)*vec2(position.x*.827,position.y);
 vec2 nn=turn(a)*normal.xy;
 vec3 localN=normalize(N*normal.z+L*nn.x+W*nn.y);
 vec3 pos=o+w*(L*pt.x+W*pt.y+N*position.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 vec3 view=normalize(cameraPosition-o);
 float fres=pow(1.-abs(dot(N,view)),2.);
 float f=dot(mix(N,localN,.74),starSun)*.39+.64;
 float heat=clip01(.937*coat.x+.163*(personal.z-.5));
 vec3 c=pigments(spot,coat.y,breast,personal.z);
 if(wing>.5){
   c=mix(vec3(.031,.036,.233),vec3(.167,.688,.974),heat);
   c=mix(c,vec3(.941,.512,.972),.35+.22*sin(spot.z*32.+spot.x*41.));
   c=mix(c,vec3(.587,.812,1.041),1.-smoothstep(-.849,.1,sideways.y));
 }
 float high=smoothstep(.759,1.,personal.w);
 vec3 glitter=mix(vec3(1.24,.318,.076),vec3(1.341,.841,.466),personal.x);
 c=mix(c,glitter,high*(.189+.617*personal.x)*(1.-.37*wing));
 float edge=pow(max(.0,1.-abs(dot(view,N))),3.);
 float light=.356+.612*f+.137*N.y;
 if(wing<.5)light*=1.-.222*breast*(1.-m);
 vec3 bounce=vec3(.034,.041,.093)*(1.-N.y);
 paint=c*(light+.147*personal.w)+bounce+.138*edge*vec3(1.,.361,.218);
 paint+=vec3(1.18,.758,.474)*pow(personal.w,51.)*.39;
 paint*=mix(vec3(1.),vec3(1.18,.746,.534),smoothstep(.3,.95,solar));
 salt=personal.z;
}`;
const pf=/*glsl*/`
varying vec3 paint;varying vec2 petal;varying float salt;
void main(){
 vec2 d=clamp(petal,vec2(-1.),vec2(1.));
 float river=d.x/(.93+.32*d.y)+salt*.054*sin(5.*d.y);
 float aa=1.-smoothstep(.03,.25,fwidth(river));
 float rib=pow(.5+.5*cos(37.*river+salt*2.),6.)*.121*aa;
 rib+=.089*(1.-smoothstep(.0,.03,abs(river)))*aa;
 rib+=.052*smoothstep(.83,.998,abs(d.x))*aa;
 vec3 c=paint*(.947+.173*d.y-rib+.17*pow(abs(d.x),4.));
 gl_FragColor=vec4(clamp(c,vec3(.001),vec3(1.48)),1.);
}`;
const sv=/*glsl*/`
varying vec3 ink;varying float flare;
void main(){
 vec3 dirN=sideways;vec3 p=animal(dirN);
 vec3 o=wandering(form(p+dirN*.00161),.32*bodySize/65.);
 float k=rise();
 float a=personal.x*6.283+4.1*spot.x;
 float mid=4.*k*(1.-k);
 if(k<.999){
   float eddy=floor(7.*personal.z);
   float r=2.27+5.4*personal.w+4.23*sin(eddy+.629*clock);
   float spin=.732*clock+eddy*4.67+a*.133+k*5.12;
   vec3 base=vec3(modelMatrix[3].x,.124,modelMatrix[3].z);
   vec2 clouds=vec2(12.1*eddy-36.+5.1*cos(spin),12.1*sin(2.*eddy+.471*clock));
   vec3 origin=base+vec3(clouds.x+7.*cos(a),.032+.377*personal.z,clouds.y+12.*sin(a));
   float u=k*k*(1.71-.71*k);
   vec3 course=mix(origin,o,u);
   course.xz+=vec2(cos(spin),sin(spin))*mid*r;
   course.y+=mid*(.67*cos(a+spin)+1.7+2.12*cos(1.6*eddy+clock*.61));
   o=course;
 }
 float s=pow(personal.w,96.);
 float flicker=.67+.33*sin(3.83*clock+spot.y*32.+personal.x*15.4);
 float sheen=clamp(1.-abs(dot(normalize(cameraPosition-o),mat3(modelMatrix)*dirN)),.0,1.);
 float bands=pow(.5+.5*sin(64.*spot.x+53.*spot.z+31.*spot.y+clock*1.7),5.);
 vec4 v=viewMatrix*vec4(o,1.);
 gl_Position=projectionMatrix*v;
 float S=(.82+.89*s+.38*sheen)*(.98+.53*wing);
 float spread=resolution*projectionMatrix[1].y*bodySize/max(.15,-v.z)*.00127;
 float H=smoothstep(.9978,1.,personal.w);
 flare=H;
 float fade=smoothstep(1.318,1.516,solar+.058*personal.z);
 gl_PointSize=clamp(spread*S*(1.64+H*2.36)+mid*(1.52+2.06*s),1.,48.);
 vec3 c=mix(vec3(.009,.079,.67),vec3(.127,.83,1.15),.07+.78*coat.x);
 c=mix(c,vec3(1.45,.598,.146),smoothstep(.92,1.,personal.y)*.77+smoothstep(.18,.45,-spot.x)*.53);
 c=mix(c,vec3(1.82,1.37,.807),H*.82);
 if(wing<.5){
  c=mix(vec3(.053,.291,.982),vec3(.132,.936,1.376),.143+.767*coat.x);
  c=mix(c,vec3(1.68,.635,.202),.83*smoothstep(.876,.989,personal.y));
  if(spot.x<-.338||coat.y==1.)c+=vec3(.306,.091,.346);
  c=mix(c,vec3(1.51,1.37,.962),H*.85);
  float orbit=distance(vec3(spot.xy,abs(spot.z)),vec3(.265,-.003,.114));
  c*=mix(smoothstep(.012,.024,orbit),1.,1.-k);
 }
 if(wing>.5)c=vec3(.073,.226,.381)+c.zxy*.76;
 ink=c*(.59+.61*flicker)*(.186+.369*sheen*sheen+.485*bands+s*.74)*fade*(.186+.814*k);
 ink+=vec3(.126,.457,.73)*(.17+.79*personal.w)*mid*fade;
 ink+=vec3(1.084,.597,.239)*s*mid*1.49;
 ink*=smoothstep(.46,2.8,-v.z);
 ink*=smoothstep(.16,1.5,-v.z)*mix(.47,1.,1.-smoothstep(.12,.30,-spot.x))*mix(.85,.89,wing);
}`;
const sf=/*glsl*/`
varying vec3 ink;varying float flare;
void main(){
 vec2 p=gl_PointCoord-.5;
 float a=dot(p,p),q=exp(-a*32.);
 float ray=exp(-abs(p.x*p.y)*233.)*(1.-smoothstep(.0,.494,length(p)));
 gl_FragColor=vec4(ink*(q*q+q*.295+flare*ray*.92),1.);
}`;
// A distant petal spans a few pixels. Carry the same individual petal position,
// spine weights, pigment and lighting into a small analytically cut silhouette.
const pocketVertex=pv.replace('varying vec3 paint;', 'varying vec2 fold; varying vec3 paint;')
 .replace('mat3(modelMatrix)*N','mat3(modelMatrix)*N')
 .replace('petal=uv*2.-1.;','petal=vec2(0.);')
 .replace('gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);',`
   vec4 eye=viewMatrix*vec4(o,1.);
   fold=vec2(cos(a),sin(a));
   float diameter=resolution*projectionMatrix[1].y*w*.972/max(-eye.z,.01);
   gl_PointSize=clamp(diameter,1.,24.);
   gl_Position=diameter<.32+.77*personal.z?vec4(3.,4.,5.,1.):projectionMatrix*eye;
 `)
 .replace('vec3 localN=normalize(N*normal.z+L*nn.x+W*nn.y);','vec3 localN=N;');
const pocketFragment=`
 varying vec2 fold; varying vec3 paint; varying float salt;
 void main(){
  vec2 v=gl_PointCoord*2.-1.;
  vec2 p=mat2(fold.x,fold.y,-fold.y,fold.x)*v;
  float d=p.x/(.626+.18*salt+.193*p.y);
  if(d*d+p.y*p.y+.16*max(p.y,0.)*exp(-46.*p.x*p.x)>.992)discard;
  gl_FragColor=vec4(paint*(.926+.185*p.y),1.);
 }`;
function instantiate(scene,seed,isRay){
 const count=seed.data.length/4;
 const lights=new T.BufferGeometry(),attrs=[];
 for(const [name,key,dim] of [['spot','points',3],['sideways','normal',3],['personal','data',4],['coat','tones',2]]){
   const buf=new Float32Array(seed[key]);
   attrs.push([name,buf,dim]);lights.setAttribute(name,new T.BufferAttribute(buf,dim));
   if(key==='points')lights.setAttribute('position',lights.getAttribute(name));
 }
 const uniforms={...spineUniforms(),receiver:{value:V()},stream:{value:V(0,0,-1)},ritual:{value:0},clock:{value:0},wing:{value:isRay?1:0},bodySize:{value:isRay?24:78},phase:{value:0},resolution:{value:1000},solar:{value:0},starSun:{value:V()}};
 const shell=new T.ShaderMaterial({uniforms,vertexShader:forms+pv,fragmentShader:pf,side:T.DoubleSide});
 const petals=new T.Group(),subsets=[];
 // Sorted spans let a viewer flying under the jaw see the rolled rim of a
 // blossom without paying that tessellation cost at the remote tail.
 let pieces=isRay?3:7,sections=Array.from({length:pieces},()=>[]),sorted=[];
 for(let i=0;i<count;i++)sections[limit(Math.floor((seed.points[i*3]+.51)*pieces),0,pieces-1)].push(i);
 for(let i=0;i<sections.length;i++){
  const subset=sections[i],n=subset.length;if(!n)continue;
  const center=V(),scale=uniforms.bodySize.value;
  for(let j of subset)center.add(V(...seed.points.slice(j*3,j*3+3)));
  center.multiplyScalar(scale/n);
  const arrays=attrs.map(([name,buf,dim])=>{
   const sorted=new Float32Array(n*dim);
   for(let k=0;k<n;k++)for(let l=0;l<dim;l++)sorted[k*dim+l]=buf[subset[k]*dim+l];
   return [name,new T.InstancedBufferAttribute(sorted,dim)]
  });
  const meshes=roses[i%3].slice(0,3).map(base=>{
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(base.p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(base.n,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(base.t,2));g.setIndex(base.i);
    for(let [nm,a] of arrays)g.setAttribute(nm,a);
    g.instanceCount=n;
    g.boundingSphere=new T.Sphere(center,(isRay?19:31));
    return g;
  });
  const shellPart=new T.Mesh(meshes[0],shell);
  shellPart.onBeforeRender=(render,scene,camera,g)=>{g.instanceCount=Math.round(n*(camera.layers.isEnabled(1)?1:.322)*shellPart.userData.draw)};
  petals.add(shellPart);subsets.push({shellPart,n,meshes,center});
 }
 const stars=new T.Points(lights,new T.ShaderMaterial({uniforms,vertexShader:forms+sv,fragmentShader:sf,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 petals.frustumCulled=stars.frustumCulled=false;petals.name=isRay?'海芋 · 双翼':'海棠 · 花鲸';stars.name=isRay?'星尘 · 翼':'星尘 · 鲸';
 stars.renderOrder=21;
 const pocket=new T.Points(lights,new T.ShaderMaterial({uniforms,vertexShader:forms+pocketVertex,fragmentShader:pocketFragment}));
 pocket.visible=false;pocket.frustumCulled=false;pocket.name='风里 · 远花';
 const group=new T.Group();scene.add(group);group.add(petals,stars,pocket);
 const updateSkin=enamel(group,uniforms,isRay);
 const blossom=isRay?null:flowerTide(group,uniforms,seed);
 const worldCenter=V();
 return {group,uniforms,update(s){
   let qty=[.354,.594,.861,1][s.quality];
   const daylight=s.whaleSolar??s.solar;
   for(let {shellPart,n,meshes,center} of subsets){
    let r=s.camera.position.distanceTo(worldCenter.copy(center).applyQuaternion(group.quaternion).add(group.position));
    const lod=(r<(isRay?4:6)&&s.quality>1&&n<2700)?2:r<(isRay?18:28)&&s.quality>0?1:0;
    shellPart.geometry=meshes[lod];shellPart.userData.draw=qty;
    shellPart.frustumCulled=daylight<.775||daylight>1.286;
  }
   const distant=s.cpu||s.fast&&s.camera.position.distanceTo(group.position)>(isRay?21:43)&&s.camera.fov>=35;
   lights.setDrawRange(0,Math.floor(count*(s.cpu?.206:distant?(s.budget<2?.39:.62):qty)));
   uniforms.solar.value=s.whaleSolar??(Number.isFinite(s.skyT)?s.solar:s.solar<1.51?.773*ramp(.41,1.082,s.solar)+.651*ramp(1.104,1.515,s.solar):mix(1.424,2,ramp(1.506,1.89,s.solar)));
   uniforms.ritual.value=s.flowerWind??(Number.isFinite(s.skyT)?1:0);
   uniforms.receiver.value.copy(s.camera.position);
   uniforms.stream.value.subVectors(s.camera.position,group.position).setY(0);
   if(uniforms.stream.value.lengthSq()<.09)uniforms.stream.value.set(0,0,-1);else uniforms.stream.value.normalize();
   uniforms.clock.value=s.time;
   uniforms.starSun.value.copy(s.sun);uniforms.resolution.value=(s.pixelH||1080)*(s.cpu?1.323:1);
   updateSkin(s);blossom?.(s);
   pocket.visible=!!s.preflight||distant&&uniforms.solar.value<1.35;
   petals.visible=!!s.preflight||!distant&&uniforms.solar.value<1.35;stars.visible=!!s.preflight||uniforms.solar.value>1.29;
  }};
}
function meteors(scene){
 // Trailing strips share the exact same kinematics as the star particles.
 // A third pass draws expanding, perspective-correct concentric rings at impact.
 const N=283,rand=rng(5631);
 const seeds=[];
 for(let n=0;n<N;n++)seeds.push(rand(),rand(),rand(),rand());
 const u={sunset:{value:1},now:{value:0},h:{value:900},center:{value:V()}};
 const flight=/*glsl*/`
 attribute vec4 launch;
 varying vec3 color;
 varying vec2 st;
 uniform vec3 center;
 uniform float now,sunset,h;
 void main(){
   float luck=pow(launch.w,5.);
   float b=launch.w*.38+.72+.42*luck;
   float alpha=smoothstep(1.167,1.326,sunset)*(1.-.94*smoothstep(1.501,1.881,sunset));
   float phase=fract(now*(.103+.1*launch.y)+launch.x);
   vec3 fall=vec3((launch.z-.5)*148.,0.,(launch.y-.5)*55.+18.);
   vec3 foot=vec3(center.x,.123,center.z)+fall;
   float age=(phase-.61);
   vec3 path=vec3(49.+19.*launch.x,105.+19.*launch.z,-21.+47.*launch.y);
   vec3 dawn=mix(vec3(.193,.557,1.772),vec3(1.346,.674,.246),smoothstep(.333,.741,fract(launch.x*18.73+launch.y*16.29)));
   color=alpha*dawn*(.336+.75*launch.w+1.947*luck);
   st=position.xy;
   #ifdef RINGS
     vec3 o=foot+vec3(st.x,0.,st.y)*(.31+age*12.8)*b;
     color*=(1.-smoothstep(.057,.404,age))*step(0.,age);
     gl_Position=projectionMatrix*viewMatrix*vec4(o,1.);
   #else
     float d=max(.0,1.-pow(phase/.61,1.421));
     #ifdef TAIL
       vec3 o=foot+path*(d+st.y*(.049+.087*luck)*b);
       vec3 side=normalize(cross(path,cameraPosition-o));
       float width=clamp(distance(o,cameraPosition)/h,.045,.74);
       o+=side*st.x*(.24*b+width*2.44);
       gl_Position=projectionMatrix*viewMatrix*vec4(o,1.);
       color*=(1.-smoothstep(.611,.691,phase+st.y*.051))*(1.-st.y*.74);
     #else
       vec3 o=foot+path*d;
       vec4 v=viewMatrix*vec4(o,1.);
       gl_Position=projectionMatrix*v;gl_PointSize=clamp(h*(1.34+1.16*luck+1.18*exp(-abs(age)*94.))/max(1.,-v.z)*b,1.,51.);
       color*=(1.+1.33*exp(-abs(age)*106.))*(1.-smoothstep(.619,.668,phase));
     #endif
   #endif
 }`;
 const f=/*glsl*/`
 varying vec3 color;varying vec2 st;
 void main(){
 #ifdef RINGS
  float d=length(st);
  float k=.238*exp(-6.*d)+.51*(1.-smoothstep(.0,.126,abs(d-.741)));
  k+=.148*(1.-smoothstep(.0,.117,abs(d-.48)));
 #elif defined(TAIL)
  float x=st.x*st.x;
  float k=(exp(-29.*x)*.88+exp(-3.5*x)*.167)*(1.-st.y);
 #else
  vec2 uv=gl_PointCoord-.5;float k=exp(-137.*dot(uv,uv))*2.413+.26*exp(-28.*dot(uv,uv))+.46*exp(-abs(uv.x*uv.y)*236.)*max(1.-2.*length(uv),.0);
 #endif
 gl_FragColor=vec4(color*k,1.);
 }`;
 const all=[];
 for(let kind of ['HEAD','RINGS','TAIL']){
  const H=kind==='HEAD',g=H?new T.BufferGeometry():new T.InstancedBufferGeometry();
  const mat=new T.ShaderMaterial({defines:{[kind]:1},uniforms:u,vertexShader:flight,fragmentShader:f,depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending});
  mat.forceSinglePass=true;
  g.setAttribute('launch',H?new T.Float32BufferAttribute(seeds,4):new T.InstancedBufferAttribute(new Float32Array(seeds),4));
  if(!H){
    const t=kind==='TAIL'?0:-1;
    g.setAttribute('position',new T.Float32BufferAttribute([-1,t,0,1,t,0,1,1,0,-1,1,0],3));
    g.setIndex([0,1,2,0,2,3]);g.instanceCount=N;
  }else g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(N*3),3));
  const o=H?new T.Points(g,mat):new T.Mesh(g,mat);o.frustumCulled=false;o.renderOrder=25;all.push(o);scene.add(o);
 }
 return(s,c)=>{
   u.h.value=s.pixelH||1080;u.now.value=s.time;u.sunset.value=s.whaleSolar??s.solar;
   u.center.value.copy(c);
   all.forEach(o=>{o.visible=s.preflight||u.sunset.value>1.12;if(o.geometry.isInstancedBufferGeometry)o.geometry.instanceCount=u.sunset.value>1.92?50:N;else o.geometry.setDrawRange(0,u.sunset.value>1.92?50:N)});
 };
}
export function makeMigration(scene){
 const seed=beast(rng(82),false);
 const w=instantiate(scene,seed,false);
 const current=petalCurrent(scene,seed);
 const f=instantiate(scene,beast(rng(60),true),true);
 const meteor=meteors(scene);
 const focus=V(),swim=choreograph();
 function refresh(s){w.update(s);f.update(s);meteor(s,focus);current(s,focus)}
 function steer(s){swim(s,w,f);focus.copy(w.group.position);s.swamAt=s.time}
 return {whale:w.group,ray:f.group,focus,refresh,steer,update(s){steer(s);refresh(s)}};
}
