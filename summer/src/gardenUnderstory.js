import * as T from 'three';
import {V,UP,col,Batch,mix,ramp,noise,fbm,tau,rng,limit} from './core.js';
import {air,sunlight,pairedMaterial} from './gardenWind.js';
import {natural,rockMaterial} from './quarry.js';
import {sanctuary,roofOpening} from './gardenMeadow.js';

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
    c+=vec3(.142,.131,.028)*(.887*spine+.361*vein)*(1.-smoothstep(.034,.168,fwidth(x)));
  }
  float mask=getShadowMask();
  vec3 rgb=lightSheet(c,N,normalize(V),mask,.053,.39+rainfall);
  float forest=smoothstep(-120.,-101.,point.z)*(1.-smoothstep(-59.,-46.,point.z));
  rgb*=mix(vec3(1.),mix(vec3(.386,.641,.789),vec3(1.14,1.12,.94),mask),forest);
  float haze=length(V)*mist;
  gl_FragColor=vec4(mix(fogTint,rgb,exp(-haze*haze)),a);
  #include <colorspace_fragment>
}`;
function thicket(parent,ctx,mat,seed,label){
 const r=rng(seed),g=new Batch(),root=[],tissue=[],reduced=[];
 function add(p,N,c,x,t,anchor,kind,flex,light=1){
   let k=g.p.length/3;
   g.add(p,N,c,light);g.st.push(x,t);
   root.push(anchor.x,anchor.y,anchor.z);tissue.push(kind,flex);return k;
 }
 function stem(path,w,c,pivot=path[0],flex=0){
   const n=path.length-1,W=V(),N=V();
   // Thinner tendrils are subpixel at this distance. Bridge their
   // neighbouring pairs on thicker stalks with the same shaded vertices.
   if(w>.009){
    const zero=g.p.length/3;
    for(let i=0;i<n;i+=3){
     const a=zero+3*i,b=zero+3*Math.min(i+3,n);
     for(let u=0;u<3;u++){const v=(u+1)%3;reduced.push(a+u,b+u,b+v,b+v,a+v,a+u)}
    }
   }
   for(let j=0;j<=n;j++){
     let tangent=V().subVectors(path[Math.min(j+1,n)],path[Math.max(j-1,0)]).normalize();
     W.crossVectors(tangent,Math.abs(tangent.x)<.93?V(1):V(0,0,1)).normalize();
     N.crossVectors(W,tangent);let start=g.p.length/3;
     for(let f=0;f<3;f++){
       const a=tau*f/3;
       let out=W.clone().multiplyScalar(Math.cos(a)).addScaledVector(N,Math.sin(a));
       add(path[j].clone().addScaledVector(out,w*(1.-.615*j/n)),out,c,0,0,pivot,0,flex*j/n);
       if(j){let b=start+f,e=start+(f+1)%3;g.i.push(b-3,b,e,e,e-3,b-3)}
     }
   }
 }
 function leaf(p,L,axis,length,width,color,kind=1,flex=.35,pivot=p,rootFlex=0){
   L.normalize();
   const W=V().crossVectors(L,axis).normalize();
   const N=V().crossVectors(W,L).normalize();
   const bend=.071+.174*r(),pitch=r()-.5;
   const pt=(x,t,crest)=>{
     const v=p.clone().addScaledVector(L,length*t)
       .addScaledVector(W,width*(x+.47*t*t*pitch))
       .addScaledVector(N,length*(crest-bend*t*t+.116*x*t*pitch));
     const n=N.clone().addScaledVector(W,.39*x).addScaledVector(L,.386*t).normalize();
     return add(v,n,color,x,t,pivot,kind,rootFlex+flex*t);
   };
   const b=pt(0,0,0);
   pt(-1.17,.31,.034);pt(1.23,.298,.012);
   if(kind!==2){
     pt(-1.16,.654,.011);pt(1.16,.661,-.013);pt(0,.488,.089);pt(0,1,-.062);
     g.i.push(b,b+1,b+5,b,b+5,b+2,b+1,b+3,b+5,b+5,b+4,b+2,b+3,b+6,b+5,b+5,b+6,b+4);
     reduced.push(b,b+1,b+2,b+2,b+1,b+6);
   }else{
     pt(0,1,-.029);g.i.push(b,b+1,b+2,b+2,b+1,b+3);
     reduced.push(b,b+1,b+2,b+2,b+1,b+3);
   }
 }
 const ivy=[0x328144,0x458e36,0x72af3c,0x559437,0x376a43,0x619e43,0x74a734].map(col);
 function spray(p,n,size,count=7){
   const X=V().crossVectors(n,Math.abs(n.y)<.9?UP:V(1,0,0)).normalize(),Y=V().crossVectors(X,n);
   for(let j=0;j<count;j++){
     const a=tau*(j+r()*.47)/count;
     const d=X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y,Math.sin(a));
     let L=d.clone().addScaledVector(n,.147+r()*.991);
     const length=size*(.63+.441*r()),width=length*(.21+.149*r());
     const c=ivy[Math.floor(r()*ivy.length)];
     leaf(p,L,n,length,width,c,3,.271);
   }
 }
 function fern(p,size,count=7,face=0){
   for(let j=0;j<count;j++){
     const a=face?Math.atan2(face.z,face.x)+(.5-r())*2.71:tau*(j+.43*r())/count;
     const d=V(Math.cos(a),0,Math.sin(a)),w=V(-d.z,0,d.x);
     const L=size*(.67+r()*.484),h=.364+.739*r(),curl=.367+.458*r(),bend=.46*(r()-.5);
     const pt=t=>p.clone().addScaledVector(d,L*(.45+.38*t)*t).addScaledVector(UP,L*(h*t-curl*t*t)).addScaledVector(w,L*bend*t*t);
     const path=Array.from({length:10},(_,k)=>pt(k/9));
     stem(path,L*.0087,0x728e2e,p,.49);
     const c=ivy[Math.floor(r()*ivy.length)].clone().lerp(col(0xb7ce31),.13+r()*.318);
     for(let k=0;k<11;k++)for(let s of [-1,1]){
       const t=.181+k*.072+s*.012;
       const toe=pt(t);
       const scale=L*(.16*Math.pow(1.-t,.536)+.021);
       const Q=w.clone().multiplyScalar(s).addScaledVector(d,.438+t*.59).addScaledVector(UP,.339-.52*t);
       leaf(toe,Q,UP,scale,scale*.237,c,2,.088,p,t*.49);
     }
   }
 }
 function liana(path,size,light=1){
   stem(path,.013*size,0x6d6737);
   for(let j=0;j<path.length-1;j++){
      const p=path[j],p1=path[j+1];
      let t=j/(path.length-1);
      for(let s=0;s<(j%3===0?3:2);s++){
        const a=j*2.39996+tau*s*.376;
        const o=p.clone().lerp(p1,r()*.83);
        const L=V(Math.cos(a),-.65-.481*r(),Math.sin(a));
        const N=V(Math.cos(a),.784,Math.sin(a));
        let length=(.135+.174*r())*size*(1.-.27*t);
        let width=length*(.33+.133*r());
        const color=ivy[Math.floor(r()*ivy.length)].clone().multiplyScalar(light*(.813+.47*r()));
        leaf(o,L,N,length,width,color,1,.274+.28*t);
      }
   }
 }
 function finish(range){
   if(!g.i.length)return;
   let geo=g.geo();
   geo.setAttribute('root',new T.Float32BufferAttribute(root,3));geo.setAttribute('grain',new T.Float32BufferAttribute(tissue,2));
   const m=new T.Mesh(geo,mat.color);m.name=label;m.castShadow=m.receiveShadow=true;m.customDepthMaterial=mat.shadow;
   m.userData.lowIndex=reduced;
   parent.add(m);ctx.region.add(m,range,-1,false);
 }
 return {r,leaf,fern,spray,liana,finish};
}
function portal(parent,ctx,mat,anchor,yaw,site){
 const facing=V(Math.sin(yaw),0,Math.cos(yaw));
 const side=V(Math.cos(yaw),0,-Math.sin(yaw));
 const sample=relief(ctx,anchor,side,facing);
 const {r,fern,spray,liana,finish}=thicket(parent,ctx,mat,317+Math.sign(yaw)*5,yaw<0?'长夏 · 西藤':'长夏 · 东藤');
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
function glade(parent,ctx,mat){
 const {r,spray,fern,liana,finish}=thicket(parent,ctx,mat,2019,'樟树 · 蕨谷');
 for(let j=0;j<55;j++){
    let a=tau*r(),d=1.08+r()*2.423;
    const p=V(Math.cos(a)*d,17.956,-122+Math.sin(a)*d);
    if(ctx.pathDist(p.x,p.z)<1.28)continue;
    if(j%2===0)fern(p,.43+.637*r(),6);
    else spray(p,UP,.316+.427*r(),9);
 }
 for(let j=0;j<15;j++){
   let a=tau*r(),y=1.96+r()*1.514;
   let radial=V(Math.cos(a),0,Math.sin(a));
   let p=V(-.09,y+18,-121.97).addScaledVector(radial,.569+.172*r());
   spray(p,radial.clone().addScaledVector(UP,.44).normalize(),.21+.238*r(),9);
   if(j%3)continue;
   const row=[];
   for(let i=0;i<15;i++){
      const b=a+i*.047;
      const d=.771+.054*Math.cos(a+i*.247);
      row.push(V(d*Math.cos(b),18+y-.112*i,-122+d*Math.sin(b)));
   }
   liana(row,.72,.716);
 }
 finish(68);
}
export function understory(parent,ctx,u,site,trees){
 const mat=pairedMaterial(u,transform,surface,'',{alphaToCoverage:true});
 for(const [anchor,yaw] of ctx.gardenArches??[])portal(parent,ctx,mat,anchor,yaw,site);
 glade(parent,ctx,mat);
 woodland(parent,ctx,mat,site,trees);
}

function woodland(parent,ctx,mat,site,trees){
 const r=rng(540705),thickets=new Map(),hues=[0x195e47,0x4d8c37,0x61a724,0x2e864a,0x3f8737].map(col);
 function tile(x,z){
    const key=Math.floor(x/14)*41+Math.floor(z/16);
    if(!thickets.has(key))thickets.set(key,thicket(parent,ctx,mat,key+614218,'常绿林 · '+key));
    return thickets.get(key);
 }
 // Polypodies rooted in the forks, vine curtains and unfurling ferns. These
 // use the exact cambium curve used to sweep each trunk, even where it leans.
 for(const [x,z,H,R,forest,shaft]of trees){
   if(!forest)continue;
   const b=tile(x,z),near=Math.abs(x)<15;
   const stalk=(t,a,scale=1)=>{
      const p=shaft.getPoint(t);
      const d=V(Math.cos(a),0,Math.sin(a));
      const w=R*(1.17-1.014*t)*scale;
      return p.addScaledVector(d,w);
   };
   for(let j=0;j<(near?3:1);j++){
      const az=tau*r(),base=.29+.154*r();
      const path=[],n=11+Math.floor(12*r());
      if(j===0&&H>8.1&&r()<.647){
        let stem=stalk(base+.156,az,.865);
        let spread=.288+.483*r();
        for(let i=0;i<=n;i++){
           let v=i/n,a=az+v*.54;
           path.push(stem.clone().add(V(Math.cos(a)*spread*Math.min(1,v*4.2)+.063*Math.sin(i*.638),-v*(1.53+spread*1.18),Math.sin(a)*spread*Math.min(1,v*4.1))));
        }
      }else{
        for(let i=0;i<=n;i++){
          const v=i/n;
          const a=az+v*(1.29+.091*Math.sin(az*16))+.057*Math.sin(i*.417);
          path.push(stalk(base-v*(base-.034),a,1.011+.019*Math.cos(i*.932)));
        }
      }
      b.liana(path,.78+.413*r(),.83+.295*r());
      if(j&&near)b.spray(path[0],V(Math.cos(az),.771,Math.sin(az)).normalize(),.332+.211*r(),9);
   }
   for(let j=0;j<(near?6:3);j++){
      const a=tau*r(),d=R*(1.25+2.74*r());
      const X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;
      if((Math.abs(X)<2.318||sanctuary(X,Z,.48))&&x<80||roofOpening(X,Z,1.14)||ctx.pathDist(X,Z)<(near?2.19:1.682))continue;
      let p=V(X,ctx.height(X,Z)-.034,Z);
      if(near&&j%2===0)b.fern(p,.514+.712*r(),5+Math.floor(r()*3));
      else b.spray(p,UP,.362+.506*r(),14);
   }
 }
 // Long ferns, patches of woodland sorrel and the staggered lower storey of
 // juvenile trees. A varying setback keeps the path from looking trimmed.
 for(let i=0;i<492;i++){
   const s=i%2?1:-1;
   const z=-51.5-59.7*r();
   const x=s*(2.35+4.64*r()**1.86+.462*noise(.37*z,s));
   if(!ctx.canGrow(x,z,.933)||sanctuary(x,z,.73))continue;
   const p=V(x,ctx.height(x,z)-.037,z);
   const b=tile(x,z);
   let mass=fbm(x*.27,z*.227);
   if(mass<.28)continue;
   let size=(.661+r()*.746)*(.683+.72*mass)*ramp(1.85,3.191,ctx.pathDist(x,z));
   if(i%4===2)b.fern(p,size,6);
   else b.spray(p,UP,size*(.364+r()*.296),10);
 }
 for(let i=0;i<316;i++){
   const x=(i%2?1:-1)*(3.09+28.74*r()**1.31),z=-52.676-r()*60.371;
   if(sanctuary(x,z,1.68)||!ctx.canGrow(x,z,1.82))continue;
   const h=ctx.height(x,z);
   const form=fbm(x*.22,z*.156);
   if(form<.414)continue;
   const span=(1.589+1.7*r())*ramp(2.637,4.524,ctx.pathDist(x,z));
   for(let j=0;j<2;j++){
      const f=span*(j?.697:1.);
      const p=V(x+(j?r()-.541:0),h+f*(.137+.143*r()),z+(j?r()-.56:0));
      site(p,f,f*(.613+.394*r()),hues[Math.floor(5*r())]);
   }
   if(Math.abs(x)<13)tile(x,z).spray(V(x,h,z),UP,1.137,18);
 }
 // Low thickets behind the taller ferns can be seen through gaps in the
 // primary canopy. They tuck into the slopes instead of ringing the grove.
 const moss=rockMaterial('boulders',.82);moss.color.setHex(0x8ab682);
 let stones=0;
 for(let i=0;i<238;i++){
   const s=i%2?1:-1;
   const x=s*(5.02+19.881*r()),z=-55.14-61.03*r();
   if(!ctx.canGrow(x,z,.763)||sanctuary(x,z,2.71)||ctx.pathDist(x,z)<3.69)continue;
   const base=V(x,ctx.height(x,z),z);
   const wet=fbm(x*.114,z*.125);
   if(wet<.356&&z> -96)continue;
   const size=1.291+1.87*r();
   if(i%5===1&&stones<32){
      const stone=new T.Mesh(natural('rock_moss_set_01',i%6),moss);
      const rad=size*(.339+.292*r());
      stone.position.copy(base).addScaledVector(UP,-.021-rad*.087);
      stone.scale.set(rad,rad*(1.021+.976*r()),rad*.918);
      stone.rotation.set(.284*(r()-.5),r()*tau,.33*(r()-.5));
      stone.name='林泉 · 苔石 '+stones++;stone.castShadow=stone.receiveShadow=true;
      parent.add(stone);ctx.region.add(stone,80,-1,false);
      const w=.731*rad;
      ctx.block(x-w,z-w,x+w,z+w);
      const c=tile(x,z);
      for(let j=0;j<4;j++){
         const a=2.4*j+tau*r(),X=x+Math.cos(a)*rad,Z=z+Math.sin(a)*rad;
         const p=V(X,ctx.height(X,Z)-.038,Z);
         if(j&&Math.abs(x)<13)c.fern(p,.417+.772*r(),4);
         else c.spray(p,UP,.618+.416*r(),10);
      }
   }
   for(let j=0;j<(z< -91?3:2);j++){
     const a=j*2.39996+.613*r();
     const q=base.clone().add(V(Math.cos(a)*.791*size,.0,Math.sin(a)*.457*size));
     if(ctx.pathDist(q.x,q.z)<3.312||sanctuary(q.x,q.z,2.16)||Math.abs(q.x)<4.988)continue;
     const spread=size*(.641+.721*r());
     const h=spread*(.726+.697*r());
     q.y=ctx.height(q.x,q.z)+h*(.221+.154*r());
     const tint=hues[Math.floor(5*r())].clone().multiplyScalar(.533+.413*r());
     site(q,spread,h,tint);
   }
 }
 // A loose skirt of ferns follows the exposed eastern hill above the tracks.
 for(let i=0;i<216;i++){
    const x=94.98+r()*50.27,z=-5.23-r()*11.09;
    if(roofOpening(x,z,1.117)||!ctx.canGrow(x,z,.154))continue;
    const p=V(x,ctx.height(x,z)-.068,z);
    if(i%4===0)tile(x,z).fern(p,.55+.924*r(),5);
    else tile(x,z).spray(p,UP,.412+.479*r(),10);
    if(i%5===0)site(p.clone().addScaledVector(UP,.64),1.68+1.287*r(),1.634,hues[i%5]);
 }
 for(let i=0;i<188;i++){
   const x=96.32+47.392*r(),z=7.06+r()*6.33;
   if(roofOpening(x,z,.796)||ctx.height(x,z)<11.13||ctx.pathDist(x,z)<1.672)continue;
   const p=V(x,ctx.height(x,z)-.04,z);
   if(i%4===0)tile(x,z).fern(p,1.216,6);
   else tile(x,z).spray(p,UP,.619+1.17*r(),13);
   if(i%3===1){
      const size=1.184+1.816*r();
      site(p.clone().addScaledVector(UP,.312*size),size,.712*size,hues[Math.floor(5*r())]);
   }
 }
 for(const patch of thickets.values())patch.finish(34);
}
