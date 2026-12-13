import * as T from 'three';
import {V,rng,tau,UP} from './core.js';
import {plantVertex,pairedMaterial,sunlight} from './gardenWind.js';

// Wind runs through the hillside in overlapping gusts. Established bent
// blades persist as the stand thins out into the distance.
export function grassTemplate(lod,seedHeads,silver=false){
 const r=rng(seedHeads?608501:9301),p=[],n=[],uv=[],ink=[],idx=[];
 function add(v,N,u,t,mode,val,tint){
   const i=p.length/3;
   p.push(v.x,v.y,v.z);n.push(N.x,N.y,N.z);uv.push(u,t);
   ink.push(mode,Math.round(val*180),Math.round(255*tint),0);
   return i;
 }
 const blades=seedHeads?[6,5,4,3][lod]:[13,10,7,5][lod];
 const sides=[6,3,2,1][lod];
 for(let i=0;i<blades;i++){
    const a=tau*(i/2.618+r()*.058);
    const out=V(Math.cos(a),0,Math.sin(a)),right=V(-out.z,0,out.x);
    const width=(.014+r()*.024)*(seedHeads?.6:1.)*[1,1.14,1.32,1.55][lod];
    const rad=.046+r()*.192;
    const height=(.79+r()*.477)*(1.-rad*1.14)*(seedHeads?.581:1);
    const bend=.099+r()*.364+rad;
    const twist=r()*1.321,jitter=r()-.51;
    const tint=r(),lit=.79+.263*r();
    let base;
    for(let j=0;j<=sides;j++){
      const t=j/sides;
      const pt=out.clone().multiplyScalar((rad+bend*t*t)*(seedHeads?.65:1)).addScaledVector(right,.12*jitter*t*t);
      pt.y=height*(t+(.178+bend*.47)*Math.sin(t*2.69))-(j===0?.12:0);
      const k=.69-twist*.58+t*twist;
      const W=right.clone().multiplyScalar(Math.cos(k)).addScaledVector(out,Math.sin(k));
      W.y=.14*Math.sin(k*1.42);
      const N=out.clone().multiplyScalar(Math.cos(k)).addScaledVector(right,-Math.sin(k));N.y=.426+.591*t;
      if(j===sides){
        const tip=add(pt,N,.5,1.,16,lit*1.19,tint);
        idx.push(base,base+1,tip);
      }else{
        const w=width*(1.-.579*t);
        const v=add(pt.clone().addScaledVector(W,-w),N,.0,t,16,lit,tint);
        add(pt.clone().addScaledVector(W,w),N,1.,t,16,lit*.931,tint);
        if(j)idx.push(base,base+1,v,base+1,v+1,v);
        base=v;
      }
    }
 }
 if(seedHeads){
   for(let k=0;k<2;k++){
     const angle=k*Math.PI+.37,forward=V(Math.cos(angle),0,Math.sin(angle)),width=V(-forward.z,0,forward.x);
     const at=t=>forward.clone().multiplyScalar((.066+(silver?.294:.19)*t*t*t)).addScaledVector(UP,(1.-.162*k)*t);
     const knots=[8,5,3,2][lod];let base;
     for(let j=0;j<=knots;j++){
       const t=j/knots,p=at(t),w=(.0056-.0021*t)*(1.+.32*lod);
       const b=add(p.clone().addScaledVector(width,-w),forward,.0,t,17,1.,.5);
       add(p.clone().addScaledVector(width,w),forward,1.,t,17,1.,.5);
       if(j)idx.push(base,base+1,b,base+1,b+1,b);
       base=b;
     }
     if(silver){
       const count=[37,25,15,9][lod];
       for(let i=0;i<count;i++){
          const a=i*2.399963;
          const d=V(Math.cos(a),.0,Math.sin(a)),w=V(-d.z,0,d.x);
          const from=.756+.218*(i/count);
          const scale=(.033+.063*r())*(1.213-.51*i/count);
          const f=at(from),to=at(from+.109).addScaledVector(d,scale);
          const joint=f.clone().lerp(to,.62).addScaledVector(UP,.037);
          const len=.0041+.003*r()+lod*.0017;
          const first=add(f,d,.5,0,19,.74,.17);
          add(joint.clone().addScaledVector(w,len),d,.0,.47,19,.91,.497);
          add(joint.clone().addScaledVector(w,-len),d,1.,.47,19,1.21,.888);
          add(to,d,.5,1.,19,1.19,.925);
          idx.push(first,first+1,first+2,first+1,first+2,first+3);
       }
       continue;
     }
     for(let l=0;l<2;l++){
       const W=l?forward:width;
       const N=l?width:forward,segments=[6,4,3,2][lod];
       for(let j=0;j<=segments;j++){
          const v=j/segments,t=.847+v*.173;
          const w=.0154*(.19+.88*Math.sin(v*Math.PI)**.46)*(1.+lod*.22);
          const pt=at(t),b=add(pt.clone().addScaledVector(W,-w),N,0,v,18,.88,.24);
          add(pt.clone().addScaledVector(W,w),N,1.,v,18,1.15,.82);
          if(j)idx.push(base,base+1,b,base+1,b+1,b);
          base=b;
       }
     }
     if(lod<2){
      for(let i=0;i<(lod?19:48);i++){
        const a=i*2.39996;
        const dx=V(Math.cos(a),.17,Math.sin(a));
        const v=(i+.29)/(lod?19:48),t=.836+.163*v,pt=at(t);
        const w=lod?.011:.0054;
        const toe=add(pt.clone().addScaledVector(width,-w),dx,0.,v,18,.876,.122);
        add(pt.clone().addScaledVector(width,w),dx,1.,v,18,1.,.881);
        add(at(t+.044).addScaledVector(dx,.012+.016*Math.sin(v*Math.PI)),dx,.5,Math.min(1,v+.17),18,1.28,.742);
        idx.push(toe,toe+1,toe+2);
      }
     }
   }
 }
 let g=new T.InstancedBufferGeometry();
 for(const [name,data,size] of [['position',p,3],['normal',n,3],['uv',uv,2],['pigment',ink,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
 g.setIndex(idx);return g;
}
const surface=sunlight+`
varying vec3 vPoint,vNormal,vDye;
varying vec2 chart;
varying vec4 vInk;
varying vec3 layer;
void main(){
 float gain=layer.x;
 vec3 rgb=mix(vec3(.019,.09,.035),vDye,smoothstep(.03,.81,gain));
 rgb=mix(rgb,vec3(.648,.73,.151),smoothstep(.682,1.,gain)*(.252+.41*vInk.z));
 rgb*=mix(vec3(.715,.793,.996),vec3(1.13,1.,.883),vInk.z);
 float blade=chart.x-.5;
 float spine=1.-smoothstep(.024,.07+fwidth(blade),abs(blade));
 rgb*=vInk.y*(1.+.157*spine+.059*sign(blade));
 if(vInk.x>16.5)rgb=mix(vec3(.125,.257,.038),vec3(.673,.753,.13),gain);
 if(vInk.x>17.5){
   rgb=mix(vec3(.524,.45,.079),vec3(1.18,1.039,.664),.67*vInk.z+.33*chart.y);
   rgb*=vInk.y;
 }
 if(vInk.x>18.5)rgb=mix(vec3(.667,.464,.212),vec3(1.301,1.149,.872),chart.y*.478+.522*vInk.z)*vInk.y;
 float shadow=getShadowMask();
 vec3 eye=cameraPosition-vPoint;
 vec3 N=normalize(vNormal);
 vec3 light=lightSheet(rgb,N,normalize(eye),shadow,.07,rainfall);
 float glow=.5+.5*sin(.57*vPoint.x-.311*vPoint.z+.37*now+layer.z);
 light*=.896+.175*glow;
 float h=mist*length(eye);
 gl_FragColor=vec4(mix(fogTint,light,exp(-h*h)),1.);
 #include <colorspace_fragment>
}`;
export const grassMaterial=u=>pairedMaterial(u,plantVertex,surface);
