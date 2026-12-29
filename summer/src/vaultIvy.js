import * as T from 'three';
import {V,Batch,rng,tau} from './core.js';

function botany(seed){
 const r=rng(seed),b=new Batch(),life=[];
 const greens=[0x337353,0x398043,0x589031,0x75a740,0x286347,0x96bd39,0x5e9833];
 const pick=()=>greens[Math.floor(r()*greens.length)];
 function mark(weight){
   while(life.length<b.p.length/3)life.push(weight);
 }
 function blade(p,u,v,h,c,weight){
   const q=p.clone().addScaledVector(u,.46),tip=p.clone().add(u);tip.y-=h;
   const a=q.clone().add(v),d=q.clone().sub(v);
   q.y+=.177*v.length()+.22*h;
   b.tri(p,a,q,c,.47,.82,1.03).tri(q,a,tip,c,.99,.82,1.24);
   b.tri(p,q,d,c,.34,.74,.486).tri(q,tip,d,c,.79,1.05,.602);
   mark(weight);
 }
 function rosette(p,size,amount,lean=V()){
   for(let k=0;k<amount;k++){
     const a=tau*k/amount+r()*.63,w=(.54+.59*r())*size;
     const dir=V(Math.cos(a),.31+r(),Math.sin(a)).add(lean).normalize().multiplyScalar(w);
     const flank=V(-Math.sin(a),.14*(r()-.5),Math.cos(a)).multiplyScalar(w*(.091+.097*r()));
     blade(p,dir,flank,w*.31,pick(),.21);
   }
 }
 function flower(p,size,tint,w,root){
   if(root)b.quad(root,p,p.clone().add(V(.009,0,.008)),root.clone().add(V(.009,0,.008)),0x648642);
   const a=r()*tau;
   const pt=(phi,f,h)=>V(p.x+f*size*Math.cos(phi),p.y+size*(h+.38*Math.sin(phi+a)),p.z+size*f*Math.sin(phi));
   for(let j=0;j<5;j++){
     const d=j*tau/5+a;
     b.quad(p,pt(d-.629,.78,.56),pt(d,1,.69),pt(d+.629,.78,.56),tint,.42,.93,1.31,.91);
   }
   b.tri(pt(a,.39,.65),pt(a+2.09,.39,.65),pt(a+4.19,.39,.65),0xffda58,1.68);
   mark(w);
 }
 function vine(o,L,reach,size,phase,blossom){
   const count=Math.ceil(L/.13),h=r()*tau,w=.081+.094*r();
   let prev=o;
   for(let k=1;k<=count;k++){
     const t=k/count,a=t*4.86+h;
     const p=V(o.x+Math.sin(a)*w*t,o.y-L*t,o.z+Math.cos(a*.96)*w*t).addScaledVector(reach,Math.min(1,t*4.16));
     const side=V(.013-.009*t,0,.006);
     b.quad(prev,p,p.clone().add(side),prev.clone().add(side),0x73753a,.741);
     mark(t);
     const theta=phase+2.4*k+.43*r();
     const z=size*(.73+.47*r())*(1.16-.54*t);
     const dir=V(Math.cos(theta),-.47-r()*.34,Math.sin(theta)).multiplyScalar(z);
     const flank=V(-dir.z,.23*z,dir.x).multiplyScalar(.43);
     blade(p,dir,flank,z*.29,pick(),t);
     if(blossom&&k%5===2)flower(p.clone().addScaledVector(dir,.45),z*.33,blossom,t);
     prev=p;
   }
 }
 return {r,b,life,rosette,vine,flower};
}
function material(u){
 return new T.ShaderMaterial({uniforms:u,vertexColors:true,side:T.DoubleSide,
  vertexShader:`uniform float now,day,evening,rain;
   attribute float flex;
   varying vec3 lit;
   void main(){
    vec3 p=position;
    float d=abs(p.x-120.);
    float mouth=smoothstep(21.,24.47,d);
    float ray=min(abs(d-4.5),abs(d-16.5));
    float ambient=1.-smoothstep(.3,3.,ray);
    float phase=now*.83+.46*p.x+.79*p.z;
    float f=flex*flex*(.031+.048*mouth);
    p.x+=f*sin(phase);
    p.z+=f*cos(phase*1.217+.76);
    float height=smoothstep(6.72,13.2,p.y);
    float sun=.27+.46*abs(normal.y)+.32*abs(normal.z);
    float brightness=mix(.31+.66*ambient*height,.61+height*.47,mouth);
    vec3 sky=mix(vec3(.105,.22,.389),vec3(.734,.951,.867),day);
    sky*=mix(vec3(1.),vec3(1.16,.816,.537),evening);
    float glow=smoothstep(12.4,13.7,p.y)*ambient;
    lit=color*(sky*brightness*(sun+.43)+vec3(.069,.24,.204)*(1.-mouth));
    lit+=glow*vec3(.064,.149,.04)*day;
    lit=mix(lit,lit*vec3(.65,.82,.81),rain);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`varying vec3 lit;void main(){gl_FragColor=vec4(lit,1.);}`});
}
function finish(scene,plants,m,name){
 const o=plants.b.send(scene,m,false,false);
 o.geometry.setAttribute('flex',new T.Float32BufferAttribute(plants.life,1));
 o.name=name;return o;
}
function vines(scene,m,x,i){
 const b=botany(153+i*317),{vine,rosette,flower,r}=b;
 const tint=[0xc3acff,0xf9edc9,0x96c9ff,0xfad0bd][i];
 for(const sign of [-1,1]){
   const rail=sign>0;
   for(let j=0;j<19;j++){
     const q=(r()-.5)*2.83;
     const z=1.35+sign*(2.64+.12*r());
     const p=V(x+q,12.68+.21*r(),z);
     const l=rail?.731+.864*r():.62+Math.pow(r(),1.52)*2.54;
     vine(p,l,V(.01,0,-sign*(.14+.55*r())),.19+.094*r(),j*.817,j%7===0?tint:null);
     if(j%3===0)rosette(V(x+q,12.60,z-sign*.047),.61,8,V(0,-.82,-sign*.542));
   }
   // Shorter edge runners turn the corner of the light well. A narrow
   // centre opening is retained so the grated skylight stays legible.
   for(const end of [-1,1])for(let k=0;k<5;k++){
     const p=V(x+end*1.49,13.179,1.35+sign*(2.46-.334*k));
     vine(p,.711+r()*(rail?.55:1.089),V(-end*.24,0,.071*sign),.121+r()*.096,k+end,null);
   }
   // A sprung clump in each damp joint, well away from the walkway and train.
   for(let j=0;j<7;j++){
     const q=x+(r()-.5)*3.47-.72;
     const p=V(q,6.735,1.35+sign*(5.209+.23*r()));
     rosette(p,.39+.37*r(),13,V(0,0,-sign*.29));
     if(j%2===0)for(let k=0;k<5;k++){
       const a=r()*tau;
       const f=p.clone().add(V(.15*Math.cos(a),.16+.22*r(),.14*Math.sin(a)));
       flower(f,.041+.048*r(),tint,.092,p);
     }
   }
 }
 return finish(scene,b,m,'长夏隧道 · 天井垂藤 '+(i+1));
}
function portalPlants(scene,ctx,m,x,face){
 const b=botany(823+x),{vine,rosette,flower,r}=b;
 const p=(w,y,d)=>V(x+face*d,y,1.35+w);
 for(let j=0;j<70;j++){
   const w=14.21*(r()-.5),edge=ctx.height(x,1.35+w);
   // Bring the hill over the top edge and break its straight silhouette.
   const root=p(w,edge-.095,.046);
   rosette(root,.51+.49*r(),9,V(.61*face,.172,0));
   const target=Math.abs(w)<2.13?14.56:9.06+Math.sqrt(Math.max(0,5.37**2-(w*.73)**2));
   if(edge>target+.04){
     const l=Math.min(2.18,(edge-target)*(.62+r()*.43));
     vine(root,l,V(face*(.32+.19*r()),0,0),.217+.174*r(),j*.729,null);
   }
 }
 for(const sign of [-1,1]){
   const tint=sign>0?0xaec4ff:0xf5e4be;
   for(let j=0;j<24;j++){
     const t=.33+.88*r(),wid=sign*7.36*Math.sin(t);
     const y=8.981+5.43*Math.cos(t);
     const root=p(wid,y,.453);
     const length=.44+1.23*r()**2;
     vine(root,length,V(face*(.13+.18*r()),0,0),.17+.121*r(),t*9.16,j%7===0?tint:null);
     if(j%3===0)rosette(root,.43+.33*r(),6,V(face*.9,-.57,0));
   }
   for(let k=0;k<15;k++){
     const root=p(sign*(5.83+.94*r()),6.28,.78+.47*r());
     rosette(root,.498+.36*r(),11,V(face*.28,.12,0));
     if(k%3===0)for(let j=0;j<6;j++)flower(root.clone().add(V(.173*(r()-.5),.37+.23*r(),.24*(r()-.5))),.058+.04*r(),tint,.19,root);
   }
 }
 return finish(scene,b,m,'长夏隧道 · 洞口常春藤');
}
export function vaultIvy(scene,ctx,centres,u){
 const m=material(u);
 const inside=centres.map((x,i)=>vines(scene,m,x,i));
 const outside=[portalPlants(scene,ctx,m,96,-1),portalPlants(scene,ctx,m,144,1)];
 return (s,show)=>{
    const p=s.camera.position;
    for(const [i,o]of inside.entries())o.visible=show&&Math.abs(p.x-centres[i])<(s.fast?38:54);
    for(const [i,o]of outside.entries())o.visible=Math.abs(p.x-(i?144:96))<45&&Math.abs(p.z-1.35)<31&&p.y<38;
 };
}
