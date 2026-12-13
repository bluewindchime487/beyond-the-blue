import * as T from 'three';
import {joinery} from './joinery.js';
import {Batch, V, col, tau, canvasTex, rng, mix, standard} from './core.js';
import {paperPrints} from './festivalInk.js';

const sin=Math.sin,cos=Math.cos;
const pi=Math.PI;
export const C={ink:0x2d2330,rope:0xc39a66,pine:0xd09968,cedar:0xad6143,bamboo:0xecbd77,rail:0x88432f,brass:0xd8a054,blue:0x284e69,ivory:0xffeed4,gold:0xffce68,red:0xe63c39,teal:0x288c90};

// Keep everything for one stall and finish together. Smooth turned pieces
// share their rings of vertices, while planks and cut edges keep hard normals.
export class Craft extends Batch {
  at(x,y,z,rx,ry,rz,body){
    const k=this.p.length;
    body(this);
    const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),v=V(),o=V(x,y,z);
    for(let j=k;j<this.p.length;j+=3){
      v.fromArray(this.p,j).applyQuaternion(q).add(o).toArray(this.p,j);
      v.fromArray(this.n,j).applyQuaternion(q).toArray(this.n,j);
    }
    return this;
  }
  cob(x,y,z,w,h,d,c,shade=1){return this.box(V(x,y,z),w,h,d,c,undefined,undefined,undefined,shade);}
  beam(x,y,z,X,Y,Z,w,d,c){return this.bar(V(x,y,z),V(X,Y,Z),w,d,c);}
  rod(x,y,z,X,Y,Z,r,c,n=8,R=r,cap=true){
    return this.pole(V(x,y,z),V(X,Y,Z),r,R,c,n,cap);
  }
  // Profile samples run from the base to the crown. Repeating a row
  // creates a crisp lip for a rim, or changes glaze halfway up a vessel.
  turn(x,y,z,profile,c,n=16){
    const base=this.p.length/3;
    for(let i=0;i<profile.length;i++){
      const [h,r,k=c,ao=1]=profile[i],lo=profile[Math.max(0,i-1)],hi=profile[Math.min(i+1,profile.length-1)];
      let dr=hi[1]-lo[1],dy=hi[0]-lo[0],L=Math.hypot(dr,dy)||1;
      for(let j=0;j<n;j++){
        const s=sin(tau*j/n),t=cos(tau*j/n);
        this.add(V(x+r*s,y+h,z+r*t),V(s*dy/L,-dr/L,t*dy/L),k,ao);
        if(i===0||(r===lo[1]&&h===lo[0]))continue;
        const a=base+i*n+j,b=base+i*n+(j+1)%n;
        if(lo[1])this.i.push(a-n,b-n,a);
        if(r)this.i.push(a,b-n,b);
      }
    }
    return this;
  }
  hoop(x,y,z,r,t,c,n=20,m=6){
    const profile=Array.from({length:m+1},(_,i)=>[t*sin(tau*i/m),r+t*cos(tau*i/m)]);
    return this.turn(x,y,z,profile,c,n);
  }
  ball(x,y,z,rx,ry,rz,c,n=12,m=8){
    let k=this.p.length/3;
    for(let i=0;i<=m;i++){
      const angle=pi*(i/m-.5),w=cos(angle),h=sin(angle);
      for(let j=0;j<n;j++){
        const a=(tau*j)/n,s=sin(a)*w,t=cos(a)*w;
        this.add(V(x+rx*s,y+ry*h,z+rz*t),V(s/rx,h/ry,t/rz).normalize(),c,.86+.14*h);
        if(!i)continue;
        const a0=k+i*n+j,b=k+i*n+(j+1)%n;
        if(i>1)this.i.push(a0-n,b-n,a0);
        if(i<m)this.i.push(a0,b-n,b);
      }
    }
    return this;
  }
  wire(path,r,c,n=6){
    let old=V(0,1,0);
    const k=this.p.length/3;
    for(let i=0;i<path.length;i++){
      const tan=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
      if(Math.abs(tan.dot(old))>.991)old=V(1,0,0);
      const across=V().crossVectors(tan,old).normalize();
      old=V().crossVectors(across,tan).normalize();
      for(let j=0;j<n;j++){
        const angle=tau*j/n;
        const norm=old.clone().multiplyScalar(cos(angle)).addScaledVector(across,sin(angle));
        this.add(path[i].clone().addScaledVector(norm,r),norm,c);
        if(i){
          const p=k+i*n+j,q=k+i*n+(j+1)%n;
          this.i.push(p-n,q-n,p,p,q-n,q);
        }
      }
    }
    return this;
  }
  // Horizontal wood planks with individual rounded shoulders and end grain.
  board(x,y,z,w,h,d,bevel,c){
    const fi=this.p.length/3;
    const e=Math.min(h*.46,d*.46,bevel),u=w*.5,v=h*.5,t=d*.5;
    const edge=[[-v,-t+e],[-v,t-e],[-v+e,t],[v-e,t],[v,t-e],[v,-t+e],[v-e,-t],[-v+e,-t]];
    const ring=(side,s=0)=>edge.map(([Y,Z])=>V(x+side*(u-e+s),y+Y*(1-s/v),z+Z*(1-s/t)));
    const a=ring(-1),b=ring(1),l=ring(-1,e),r=ring(1,e);
    for(let j=0;j<8;j++){
      const k=(j+1)%8,shade=[.67,.78,.94,1.08,1,1.08,.94,.79][j];
      this.quad(a[j],b[j],b[k],a[k],c,shade);
      this.quad(l[j],a[j],a[k],l[k],c,shade*.91);
      this.quad(b[j],r[j],r[k],b[k],c,shade*.91);
      this.tri(V(x-u,y,z),l[j],l[k],c,.8);
      this.tri(V(x+u,y,z),r[k],r[j],c,.8);
    }
    if(this.chip)this.wood(fi,V(x,y,z),w,h,d);
    return this;
  }
}
export class Printed extends Craft{
  constructor(keys){super();this.keys=keys; this.wind=[];}
  geo(){const g=super.geo();g.setAttribute('flutter',new T.Float32BufferAttribute(this.wind,1));return g;}
  patch(name,n,m,point,opt={}){
    const {u0=0,v0=0,u1=1,v1=1,c=0xffffff,flutter=0,shade=1}=opt;
    const [x,y,w,h]=this.keys[name];
    const cols=n+1,k=this.p.length/3;
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
      const u=j/n,v=i/m;
      const p=point(u,v);
      const U=point(u+.0001,v).sub(p),W=point(u,v+.0001).sub(p);
      const N=U.cross(W).normalize();
      if(N.lengthSq()<.5)N.set(0,0,-1);
      const tint=typeof shade==='function'?shade(u,v):shade;
      this.add(p,N,c,tint);
      const [a,b]=opt.mapping?opt.mapping(u,v):[mix(u0,u1,u),mix(v0,v1,v)];
      this.st.push((x+a*w)/2048,1-(y+(1-b)*h)/2048);
      this.wind.push(flutter*(1-v));
      if(i&&j){
        const a=k+cols*i+j;
        this.i.push(a-cols-1,a-cols,a-1,a-1,a-cols,a);
      }
    }
    return this;
  }
  sign(name,x,y,z,w,h,opt){
    return this.patch(name,1,1,(u,v)=>V(x+w*(u-.5),y+h*(v-.5),z),opt);
  }
}

function fibres(){
 const random=rng(73813);
 const t=canvasTex(1024,512,(g,w,h)=>{
    const raw=g.createImageData(w,h),a=raw.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(x+y*w)*4;
      const k=y+.94*sin(y*.091+x*tau/w*2)+1.82*sin(x*tau/w+.13*y)+.23*sin(x*tau/w*5);
      a[i]=130+18*sin(k*.47)+9*sin(k*2.9)+14*sin(k*1.7+.45*sin(k*.69))+34*(random()-.5);
      a[i+1]=110+54*random();
      a[i+2]=108+63*random();
      a[i+3]=255;
    }
    g.putImageData(raw,0,0);
    for(let i=0;i<3200;i++){
      const x=1024*random(),y=512*random(),l=2+random()**3*470,phase=tau*random();
      g.lineWidth=.24+1.64*random()**2;
      g.strokeStyle=random()>.38?'rgba(40,123,125,.32)':'rgba(250,124,128,.47)';
      g.beginPath();
      for(let j=0;j<9;j++)g.lineTo(x+l*j/8,y+.7*sin(phase+j*.34));
      g.stroke();
    }
    for(let j=0;j<32;j++){
      const x=48+910*random(),y=18+465*random();
      for(let k=0;k<6;k++){
        g.strokeStyle='rgba(36,122,130,'+(.45-.052*k)+')';g.lineWidth=1.34;
        g.beginPath();g.ellipse(x,y,4+k*5.2,1+k*.89,random()*.057-.025,0,tau*.94);g.stroke();
      }
    }
 });
 t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;
 return t;
}

const inkVertex=/* glsl */`
 varying vec3 town;
 uniform float nightWind;
`;
const inks=/* glsl */`
 varying vec3 town;
 uniform float lamps;
 uniform vec3 burst;
 uniform sampler2D grain;
 float sqr1(float x){return x*x;}
`;
// Low frequency indirect lighting comes from the six open shop fronts,
// the chains of paper lanterns and two pools around the seats at the end.
const pool=/* glsl */`
  vec3 f=town;
  float x=abs(f.x),z=f.z;
  float u=abs(mod(z+.5,6.4)-3.2);
  float row=(1.-smoothstep(17.8,19.6,z))*smoothstep(-1.,.5,z);
  float ceiling=exp2(-.45*sqr1(x-3.48)-.46*sqr1(f.y-1.76));
  float inside=row*(1.-smoothstep(1.89,2.78,u))*(1.-smoothstep(3.56,4.67,f.y));
  float lanterns=ceiling*inside*(1.21+.38*cos(3.22*u)+.32*cos(6.48*u));
  lanterns+=.39*inside*exp2(-.674*sqr1(x-5.42)-.92*sqr1(f.y-1.57));
  float line=exp2(-.71*sqr1(abs(mod(z-.24+3.2,6.4)-3.2)));
  float path=(.093+.35*line)*(1.-smoothstep(18.3,22.,z))*(1.-smoothstep(3.15,4.19,x));
  path+=.52*exp2(-.34*sqr1(x-5.26)-.31*sqr1(z-22.6));
  float endLight=.78*exp2(-.46*sqr1(x-6.28)-.31*sqr1(z-25.49));
  vec3 worldN=inverseTransformDirection(normal,viewMatrix);
  vec3 eyeDir=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec3 warm=vec3(.94,.413,.167);
  float face=.41+.59*max(.0,worldN.y);
  float lower=1.-smoothstep(.0,.386,f.y);
  float shadows=lower*(.57*inside*smoothstep(2.84,3.46,x));
  // Contact patches from the two benches, large water basin and planters.
  shadows+=lower*(.39*exp2(-3.*sqr1(max(.0,abs(x-4.66)-.69))-6.*sqr1(z-21.74))
     +.61*exp2(-3.8*sqr1(f.x+2.57)-3.8*sqr1(z-9.1))
     +.54*exp2(-34.*sqr1(x-3.53)-20.*sqr1(abs(mod(z+.28+3.09,6.18)-3.09))));
  vec3 lit=lamps*warm*((lanterns+endLight)*(.741+.259*face)+path*face);
  lit+=burst*(.21+.74*max(.0,dot(worldN,vec3(-.27,.56,.782))));
  outgoingLight+=diffuseColor.rgb*lit;
  outgoingLight*=1.-clamp(shadows,0.,.76);
`;

export function workshop(){
 const night={value:0},clock={value:0},burst={value:V()},grain={value:fibres()};
 const paper=paperPrints();
 function style(kind,options){
   const m=standard(options);
   m.name='夜店 · '+kind;
   m.customProgramCacheKey=()=> 'festival-'+kind;
   m.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,{lamps:night,nightWind:clock,burst,grain});
     const cloth=kind==='wash';
     shader.vertexShader=inkVertex+(cloth?'attribute float flutter;\n':'')+shader.vertexShader
       .replace('#include <begin_vertex>',`#include <begin_vertex>
        town=(modelMatrix*vec4(transformed,1.)).xyz-vec3(-49.,2.05,0.);
        `+(cloth?`float a=nightWind*1.35+town.x+town.z*.91+position.y*1.23;
        transformed.z+=flutter*(.71*sin(a)+.29*sin(3.1*a+town.z*1.4));
        transformed.y+=flutter*(.13*cos(a)+.05*cos(4.3*a));`:kind==='vine'?`float a=nightWind*1.38+town.x+town.z*.92+position.y*3.;
        transformed.z+=(.015*sin(a)+.007*sin(3.1*a+town.x*3.))*smoothstep(.28,1.,town.y);
        transformed.x+=.017*cos(a)*smoothstep(.28,1.,town.y);`:''));
     let tint='',sheen='';
     if(kind==='cedar'||kind==='board'){
       tint=`
         vec3 F=town;
         vec3 A=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
         vec2 ST=`+(kind==='board'?'F.xz*vec2(.216,1.153)':'(A.y>.57?F.zx*vec2(.342,1.17):vec2(F.y*.38,(F.x+F.z)*1.24))')+`;
         vec3 chip=texture2D(grain,ST).rgb-.5;
         vec3 knot=texture2D(grain,ST*vec2(.47,.62)+.11).rgb-.5;
         vec2 timberUV=A.y>.69?F.xz:A.z>.63?F.xy:F.yz;
         float worn=F.y<.147?1.:.0;
         diffuseColor.rgb*=grainFactor(boardID,timberUV,worn)*clamp(1.03+chip.r*.571+knot.r*.392+chip.g*.23,.43,1.5);
         float left=abs(boardID.y);
         diffuseColor.rgb*=.946+.154*smoothstep(.429,.49,left);
         diffuseColor.rgb+=vec3(.042,.034,.024)*max(.0,chip.r+.11)*smoothstep(.0,.13,F.y+.16);
       `;
       sheen=`
         float grazing=pow(clamp(1.-dot(eyeDir,worldN),0.,1.),3.);
         outgoingLight+=max(worldN.y,0.)*vec3(.094,.144,.172)*grazing*(.56+chip.r)*(1.-.52*lamps);
         outgoingLight+=vec3(.318,.138,.046)*lamps*grazing*face*(.36*lanterns+path+endLight)*(.45+chip.r);
       `;
     }else if(kind==='wash'){
       tint=`
         vec3 nap=texture2D(grain,(town.xz+town.y)*.71).rgb-.5;
         diffuseColor.rgb*=1.+nap.b*.51+nap.r*.16;
       `;
       sheen='outgoingLight+=diffuseColor.rgb*(.115+.125*lamps);';
     }else if(kind==='glaze'||kind==='glass'){
       sheen=`
         vec3 refl=reflect(-eyeDir,worldN);
         float edge=pow(clamp(1.-abs(dot(eyeDir,worldN)),0.,1.),3.3);
         vec3 key=normalize(vec3(.42,.63,.72));
         vec3 shade=mix(vec3(.57,.83,1.),vec3(.3,.58,.93),lamps);
         float lampDot=max(0.,dot(refl,normalize(vec3(.02,.785,.536))));
         vec3 sky=shade*(.055+.19*edge)*smoothstep(-.1,.57,refl.y);
         vec3 sunspot=pow(max(.0,dot(refl,key)),177.)*vec3(1.4,1.04,.77)*(1.-lamps);
         vec3 catchlight=(.22+.78*lamps)*vec3(.95,.57,.303)*(pow(lampDot,30.)*.28+pow(lampDot,156.)*1.74);
         float band=pow(max(0.,1.-abs(refl.y-.31)*4.),6.)*max(.0,cos(9.4*refl.x+3.*refl.z));
         vec3 shine=sky+sunspot+catchlight+band*vec3(.59,.63,.64);
       `+(kind==='glass'?`
          outgoingLight+=1.44*shine+shade*(edge*.44+.116);
          diffuseColor.a=clamp(.175+.51*edge+1.5*shine.r+.13*max(.0,refl.y),.073,.95);
        `:'outgoingLight+=shine*.87;');
     }
     shader.fragmentShader=inks+shader.fragmentShader
       .replace('#include <color_fragment>','#include <color_fragment>\n'+tint)
       .replace('#include <opaque_fragment>',pool+sheen+'\n#include <opaque_fragment>');
     if(kind==='cedar'||kind==='board')joinery(shader,true);
   };
   return m;
 }
 const materials={
    wood:style('cedar'),plank:style('board'),solid:style('solid'),vine:style('vine',{side:T.DoubleSide}),glaze:style('glaze'),
    glass:style('glass',{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}),
    print:style('wash',{map:paper.map,side:T.DoubleSide,alphaTest:.38})
 };
 function batch(){return {wood:new Craft(),solid:new Craft(),glaze:new Craft(),glass:new Craft(),print:new Printed(paper.keys)};}
 function send(parent,parts,layer=0,cast=true,prefix=''){
    for(const [tag,b] of Object.entries(parts)){
      if(!b.i.length)continue;
      const mesh=b.send(parent,materials[tag],cast&&tag!=='glass',true);
      mesh.name=prefix+tag;mesh.layers.set(layer);
    }
 }
 let impact=-2;
 const flash=(x,y,z,k,t)=>{impact=t;};
 function update(s){
   night.value=1.-s.daylight+.43*s.warmth;
   clock.value=s.time;
   burst.value.set(1,.61,.39).multiplyScalar(.19*Math.exp(-4.93*Math.abs(s.time-impact))*(1.-s.daylight));
 }
 return {batch,send,materials,paper,night,clock,update,flash};
}
