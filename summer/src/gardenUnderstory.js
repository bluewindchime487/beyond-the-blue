import * as T from 'three';
import {V,UP,col,mix,tau} from './core.js';
import {air,sunlight,pairedMaterial} from './gardenWind.js';
import {stoneDetail,portalBatch} from './passageDetail.js';
import {natural,rockMaterial} from './quarry.js';
import {meshBuffer} from './tiles.js';
import {thicket} from './gardenThickets.js';

// Project the rock faces into a small depth field. Each stem can follow the
// actual ledges of the escarpment instead of floating over a vertical plane.
function relief(ctx,origin,side,front){
 const n=395,h=185,step=.079,top=-.38;
 const field=new Float32Array(n*h).fill(-15),half=(n-1)*.5;
 const p=V();
 for(let {obj}of ctx.region.items){
   if(!obj.isMesh||!obj.material.normalMap)continue;
   const o=obj.getWorldPosition(V()).sub(origin);
   if(Math.abs(o.dot(side))>15.5||Math.abs(o.dot(front))>5.31||o.y<-.72||o.y>14.6)continue;
   const geo=obj.geometry,idx=geo.index?.array;
   if(!idx)continue;
   obj.updateMatrixWorld();
   const attr=geo.attributes.position,pts=new Float32Array(attr.count*3);
   for(let i=0;i<attr.count;i++){
     p.fromBufferAttribute(attr,i).applyMatrix4(obj.matrixWorld).sub(origin);
     pts[3*i]=p.dot(side)/step+half;pts[3*i+1]=(p.y-top)/step;pts[3*i+2]=p.dot(front);
   }
   for(let j=0;j<idx.length;j+=3){
     const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2];
     let X=pts[a],Y=pts[a+1],D=pts[a+2];
     let u=pts[b]-X,v=pts[b+1]-Y,r=pts[c]-X,s=pts[c+1]-Y,den=u*s-v*r;
     if(Math.abs(den)<.0001)continue;
     const x0=Math.max(0,Math.ceil(X+Math.min(0,u,r))),x1=Math.min(n-1,Math.floor(X+Math.max(0,u,r)));
     const y0=Math.max(0,Math.ceil(Y+Math.min(0,v,s))),y1=Math.min(h-1,Math.floor(Y+Math.max(0,v,s)));
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
       let f=((x-X)*s-(y-Y)*r)/den,g=((y-Y)*u-(x-X)*v)/den;
       if(f<0||g<0||f+g>1.)continue;
       let z=D*(1.-f-g)+f*pts[b+2]+g*pts[c+2];
       const key=y*n+x;
       if(z>field[key])field[key]=z;
     }
   }
 }
 // The cut through the ridge can sit in front of the decorative stone
 // shoulders. Rasterise its skin too, preserving a margin for the lamps.
 for(let i=0;i<n;i++){
    const x=(i-half)*step;
    if(Math.abs(x)<6.46)continue;
    for(let j=0;j<=76;j++){
      const d=5.324-.124*j;
      const X=origin.x+side.x*x+front.x*d,Z=origin.z+side.z*x+front.z*d;
      const up=(ctx.height(X,Z)-origin.y-top)/step;
      for(let k=0;k<=up&&k<h;k++){
         const key=i+n*k;
         if(d>field[key])field[key]=d;
      }
    }
 }
 return (x,y)=>{
   const i=Math.round(x/step+half),j=Math.round((y-top)/step);
   if(i<1||j<1||i>=n-1||j>=h-1)return -15;
   const e=i+j*n;
   return Math.max(field[e],field[e-1],field[e+1],field[e-n],field[e+n]);
 };
}
const transform=air+`
attribute vec3 color,root;
attribute vec2 grain;
varying vec3 point,axis,ink;
varying vec2 chart;
varying float species;
void grow(out vec3 pos,out vec3 N){
  pos=position;
  float gust=zephyr(root,root.y+grain.x);
  float flap=sin(now*4.36+3.1*position.z+2.76*position.y+grain.x*9.);
  float reach=grain.y;
  float curl=reach*flap*breeze*uv.y;
  pos+=vec3(.037*gust,.014*flap*breeze,.016*gust)*reach;
  pos+=vec3(.019,.021,.012)*curl;
  N=normalize(normal+vec3(curl*.31,.1*gust*reach,.28*curl));
  point=pos;axis=N;ink=color;chart=uv;species=grain.x;
}`;
const surface=sunlight+`
varying vec3 point,axis,ink;
varying vec2 chart;
varying float species;
void main(){
  vec3 V=cameraPosition-point;
  vec3 N=normalize(axis);
  float side=chart.x;
  float x=abs(side);
  float v=chart.y;
  vec3 c=ink;
  float a=1.;
  if(species>0.){
    float edge=4.1*v*(1.-v);
    if(species<1.5)edge+=.34*exp(-pow(abs(v-.254)*9.,2.))+.17*exp(-pow(abs(v-.617)*11.,2.));
    edge+=.016*sin(73.*v);
    float cut=edge-x;
    a=clamp(.5+cut/max(.006,fwidth(cut)),.0,1.);
    if(a<.03)discard;
    float spine=1.-smoothstep(.0,.022+fwidth(x),x);
    float lateral=abs(fract(v*6.85-x*1.54+x*x*.212)-.5);
    float vein=1.-smoothstep(.017,.062+fwidth(lateral),lateral);
    c*=.681+.441*v+.086*sign(side)+.091*x;
    if(species<1.5&&dot(V,V)<13.){
      // Veins follow local blade coordinates even in a gust. The smallest
      // branches fade as they reach one pixel, keeping leaf motion quiet.
      float nearLeaf=1.-smoothstep(4.,13.,dot(V,V));
      float r=fract(sin(dot(floor(chart*vec2(97.,204.)),vec2(6.11,78.233)))*4793.633);
      float aa=max(fwidth(v)*2.,fwidth(x));
      float stem=1.-smoothstep(.022,.19,lateral);
      float cells=abs(fract(x*4.97+v*16.48+lateral*1.223+.11*sin(v*31.))-.5);
      float branch=(1.-smoothstep(.02,.067+aa*4.,cells))*(1.-smoothstep(.006,.033,aa));
      float rim=1.-smoothstep(.0,.038+aa,cut);
      float fine=(r-.5)*(1.-smoothstep(.004,.024,aa));
      float shade=.93+.27*fine+.192*stem+.165*branch+.068*sin(v*51.+x*13.2);
      c*=mix(1.,shade,nearLeaf);
      c+=vec3(.23,.275,.028)*nearLeaf*(.29*rim+.17*stem+.128*branch+.13*spine);
      N=normalize(N+nearLeaf*vec3(.14*fine,.083*sin(39.*v),.16*stem));
    }
    c+=vec3(.142,.131,.028)*(.887*spine+.361*vein)*(1.-smoothstep(.034,.168,fwidth(x)));
  }
  if(species<-.5){
    // Ochre growth rings, a pale fresh lip and the fine pore layer below.
    float band=v*(1.+.016*sin(9.*side+v*4.)+.019*sin(15.*side+v*9.4));
    float edge=smoothstep(.904,.944,band);
    float veins=sin(87.*band)+.46*sin(166.*band+2.6);
    float pores=sin(point.x*826.)*cos(point.z*794.);
    vec3 top=c*(.867+.135*veins+.114*sin(band*23.6));
    vec3 below=c*(.842+pores*.19*(1.-smoothstep(.0006,.006,fwidth(point.x))));
    c=mix(below,top,smoothstep(-.3,.35,N.y));
    c=mix(c,vec3(.956,.693,.384),edge*.79);
  }
  float mask=getShadowMask();
  vec3 rgb=lightSheet(c,N,normalize(V),mask,.053,.39+rainfall);
  float forest=smoothstep(-120.,-101.,point.z)*(1.-smoothstep(-59.,-46.,point.z));
  rgb*=mix(vec3(1.),mix(vec3(.386,.641,.789),vec3(1.14,1.12,.94),mask),forest);
  if(species>.5&&species<1.5&&dot(V,V)<8.){
    vec3 d=point-vec3(-4.369,21.029,-68.3764);
    float opening=(1.-smoothstep(.19,.7,length(d)))*skyDay;
    float fleck=smoothstep(.04,.81,sin(d.x*17.+d.y*14.)*cos(8.*d.z-5.*d.y+.24*sin(now)));
    rgb+=opening*(.145+.71*fleck)*c*vec3(1.35,.937,.34);
  }
  float haze=length(V)*mist;
  gl_FragColor=vec4(mix(fogTint,rgb,exp(-haze*haze)),a);
  #include <colorspace_fragment>
}`;
function portal(bank,ctx,anchor,yaw,site){
 const facing=V(Math.sin(yaw),0,Math.cos(yaw));
 const side=V(Math.cos(yaw),0,-Math.sin(yaw));
 const sample=relief(ctx,anchor,side,facing);
 const {r,fern,spray,liana,finish}=thicket(bank,317+Math.sign(yaw)*5,yaw<0?'长夏 · 西藤':'长夏 · 东藤');
 const at=(x,y,d)=>anchor.clone().addScaledVector(side,x).addScaledVector(UP,y).addScaledVector(facing,d);
 const moss=[0x35703f,0x4e8c33,0x6b9326,0x76a139,0x467147].map(col);
 const shape=x=>Math.abs(x)<1.72?8.739:Math.abs(x)<6.6?2.193+Math.sqrt(Math.max(0,6.338**2-x*x)):.235;
 for(let i=0;i<225;i++){
   const x=(r()-.5)*27.761;
   let y=shape(x)+.37+r()*4.237;
   if(Math.abs(x)>6.67)y+=.36*r();
   const d=sample(x,y);
   if(d< -5||d>4.9)continue;
   const o=at(x,y,d-.024);
   if(i%2===0)fern(o,.493+.623*r(),3+Math.floor(3*r()),facing);
   else spray(o,facing,.313+.339*r(),14);
   let size=.71+.92*r();
   if(i%4===0||y>8.77)site(o.clone().addScaledVector(UP,.34).addScaledVector(facing,-.267),size,size*(.664+.42*r()),moss[Math.floor(r()*moss.length)]);
 }
 // Hanging curtains start at real ledges. They are free to curl away where
 // the stone undercuts, but can never descend over the arch or the lettering.
 for(let i=0;i<167;i++){
   const x=(r()-.5)*28.61;
   const y=shape(x)+1.912+r()*3.48;
   let d=sample(x,y);if(d< -5.2)continue;
   const n=10+Math.floor(r()*23),span=.317*(r()-.5);
   const phase=tau*r(),path=[];
   for(let j=0;j<=n;j++){
     let dx=x+span*j/n+.141*Math.sin(j*.419+phase);
     let dy=y-j*.124;
     let stop=shape(dx);
     if(dy<stop)break;
     if(Math.abs(dx)<7.046&&dy<3.346)break;
     const depth=sample(dx,dy);
     d=Math.max(depth,d-.062);
     if(Math.abs(dx)<6.77&&dy<shape(dx)+.83)d=Math.max(d,-.018);
     path.push(at(dx,dy,d+.093+.052*Math.sin(j*.463)));
   }
   if(path.length>3)liana(path,.826+.493*r());
 }
 for(let f of [-1,1])for(let i=0;i<45;i++){
    const x=f*(7.11+5.64*r()),y=.18+r()*7.213,d=sample(x,y);
    if(d< -4.87||d>5.23)continue;
    const point=at(x,y,d-.06);
    const w=1.231+1.708*r();
    site(point,w,w*(.685+.458*r()),moss[Math.floor(5*r())]);
    if(i%2)fern(point,.706+.933*r(),5,facing);
 }
 // The cut banks turn away from the portal's face. Sample height along
 // their own slopes so pendant ivy and clumps of hart's-tongue fern lie
 // snug against the earth even on the triangular shoulders at either end.
 for(let side of [-1,1]){
    const lane=side<0;
    const face=V(0,.313,-side).normalize();
    const strip=lane?(yaw<0?8.237:1.813):(yaw<0?6.276:10.659);
    const edge=lane?-4.718:7.846;
    const rising=lane?2.802:2.233;
    for(let i=0;i<strip*10;i++){
       const x=anchor.x+(.332+strip*r())*Math.sign(yaw);
       const from=edge+side*rising*(.71+.338*r());
       const to=edge+side*rising*(.036+.463*r());
       const run=ctx.height(x,from)-ctx.height(x,to);
       if(run<.472)continue;
       const size=.614+.664*r(),phase=r()*tau;
       const steps=Math.min(23,Math.max(6,Math.floor(run*5.231)));
       const path=[];
       for(let j=0;j<=steps;j++){
          const v=j/steps;
          const z=mix(from,to,v);
          const X=x+.176*Math.sin(phase+v*4.03);
          const p=V(X,ctx.height(X,z),z).addScaledVector(face,.069);
          if(Math.abs(X-anchor.x)<1.27&&p.y<anchor.y+3.12)break;
          if(ctx.pathDist(X,z)<1.813)break;
          path.push(p);
       }
       if(path.length<5)continue;
       if(i%4!==1)liana(path,size,(lane?.86:1.14));
       let root=path[Math.floor(r()*path.length)].clone().addScaledVector(face,-.093);
       if(i%5===3)fern(root,.517+.431*r(),4,face);
       else spray(root,face,.239+.352*r(),9);
       if(i%3===0||i%5===2){
          const w=(lane?.849:1.136)*(.71+1.169*r());
          site(root.clone().addScaledVector(face,-.092),w,w*(.731+.361*r()),moss[Math.floor(r()*5)]);
       }
    }
    if(!lane){
      for(let i=0;i<48;i++){
         const x=anchor.x+(.941+r()*(strip+3.14))*Math.sign(yaw);
         const z=7.391+r()*.817;
         const p=V(x,ctx.height(x,z)-.078,z);
         if(i%4===1)fern(p,.633+.493*r(),4,face);
         else spray(p,face,.476+.714*r(),9);
         if(i%3===2)site(p.clone().addScaledVector(UP,.341),1.894,1.323,moss[Math.floor(5*r())]);
      }
    }
 }
 finish(78);
}
export function understory(parent,ctx,u,site,{bank,boulders}){
 const mat=pairedMaterial(u,transform,surface,'',{alphaToCoverage:true});
 // Only the portal needs the final world matrices of the placed masonry.
 for(const [anchor,yaw] of ctx.gardenArches??[])portal(bank,ctx,anchor,yaw,site);
 for(const {data,root,grain,low,label,range} of bank){
   const g=meshBuffer(data);
   g.setAttribute('root',new T.BufferAttribute(root,3));
   g.setAttribute('grain',new T.BufferAttribute(grain,2));
   const m=new T.Mesh(g,mat.color);m.name=label;
   m.castShadow=m.receiveShadow=true;m.customDepthMaterial=mat.shadow;
   m.userData.lowIndex=low;
   parent.add(m);ctx.region.add(m,range,-1,false);
 }
 const moss=rockMaterial('boulders',.82);moss.color.setHex(0x8ab682);
 const stoneLOD=stoneDetail(),stoneGroup=new T.Group(),slabs=[];
 stoneGroup.layers.set(1);parent.add(stoneGroup);
 for(const [k,x,y,z,rad,h,a,b,c] of boulders){
   const stone=new T.Mesh(natural('rock_moss_set_01',k),moss);
   stone.position.set(x,y,z);
   stone.scale.set(rad,h,rad*.918);stone.rotation.set(a,b,c);
   stone.name='林泉 · 苔石 '+slabs.length;stone.castShadow=stone.receiveShadow=true;
   stoneGroup.add(stone);ctx.region.add(stone,71,-1,false);
   slabs.push(stoneLOD.add(stone));
 }
 const gather=slabs.length?portalBatch(stoneGroup,slabs):()=>{};
 stoneGroup.traverse(o=>o.layers.set(1));
 return s=>{stoneLOD.update(s);gather(s)};
}
