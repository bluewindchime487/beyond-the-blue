import * as T from 'three';
import {V,UP,Batch,col,hash,noise,tau,rng,ramp,sat,mix,standard} from './core.js';
import {scale} from './land.js';

// Mipped pigment, fissures and salt crystals. The brush marks follow the
// stone's bedding plane and stay locked in place in the reflected pass.
function shaleMaterial(){
 const n=256,data=new Uint8Array(n*n*4);
 function wash(u,v,f){
  const x=u*f,y=v*f,i=Math.floor(x),j=Math.floor(y);
  const sample=(a,b)=>hash((a+f)%f,(b+f)%f);
  const s=ramp(0,1,x-i),t=ramp(0,1,y-j);
  return mix(mix(sample(i,j),sample(i+1,j),s),mix(sample(i,j+1),sample(i+1,j+1),s),t);
 }
 const pigment=x=>Math.round(sat(x)*255);
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n;
  const mottling=wash(u,v,8),chips=wash(u,v,32),dust=wash(u,v,96);
  const x=u*5+.29*chips+.12*dust,y=v*5+.35*mottling+.12*dust;
  let near=10,second=10;
  for(let a=Math.floor(x)-1;a<=Math.floor(x)+1;a++)for(let b=Math.floor(y)-1;b<=Math.floor(y)+1;b++){
   const A=(a+5)%5,B=(b+5)%5;
   const dx=x-a-.13-.74*hash(A,B+32),dy=y-b-.13-.74*hash(A,B+55),q=dx*dx+dy*dy;
   if(q<near){second=near;near=q}else if(q<second)second=q;
  }
  const gap=second-near;
  const crack=(1-ramp(.014,.099,gap))*ramp(.21,.7,.76*mottling+.24*dust);
  const chalk=(1-ramp(.02,.06,Math.abs(gap-.117)))*ramp(.38,.69,chips);
  data[k++]=pigment(.55*mottling+.28*chips+.17*dust);
  data[k++]=pigment(.5-.47*crack+.23*chalk);
  data[k++]=pigment(.7*chips+.3*dust);
  data[k++]=pigment(dust);
 }
 const tex=new T.DataTexture(data,n,n);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.anisotropy=2;tex.generateMipmaps=true;tex.needsUpdate=true;
 const mat=standard();
 mat.onBeforeCompile=s=>{
  s.uniforms.silt={value:tex};
  s.vertexShader='varying vec4 stone;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   stone=vec4(uv,position.y,normal.y);
  `);
  s.fragmentShader='varying vec4 stone;uniform sampler2D silt;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec4 m=texture2D(silt,stone.xy*vec2(.148,.24));
   vec4 e=texture2D(silt,stone.xy*vec2(.28,.84));
   float face=smoothstep(.13,.9,stone.w);
   float water=1.-smoothstep(.16,.52,stone.z+.29*(m.r-.5)+.17*(e.b-.5));
   float edge=smoothstep(.56,.69,.46*m.b+.36*e.r+.18*m.a);
   float salt=smoothstep(.68,.79,e.b*.78+m.r*.22);
   diffuseColor.rgb*=.67+.59*m.r+.3*(e.r-.4)+.26*(e.a-.5);
   diffuseColor.rgb*=.27+1.45*m.g;
   diffuseColor.rgb+=vec3(.12,.108,.075)*edge*(.53+.47*face);
   diffuseColor.rgb+=vec3(.23,.22,.19)*salt;
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.33,.46,.53)+vec3(.006,.025,.037),water);
   diffuseColor.rgb+=vec3(.045,.071,.013)*water*smoothstep(.54,.65,m.r*.64+e.b*.36);
  `);
 };
 return mat;
}

// Reconstruct the actual coarse shoreline triangles, including alternating
// diagonals. The finer depth map alone can lift small pebbles off steep sand.
function beach(ground){
 const {h}=ground,n=Math.sqrt(h.length),offset=n/2-.5;
 // drawCoast uses whole 192-cell chunks, beginning at index 2.
 const chunk=p=>Math.floor((p-2)/192)*192+2;
 const stride=(u,v)=>chunk(v)<352||chunk(u)<450||chunk(v)>1700?4:2;
 function floor(x,z){
  const u=x*scale+offset,v=z*scale+offset;
  const size=stride(u,v);
  const i=Math.floor((u-2)/size)*size+2,j=Math.floor((v-2)/size)*size+2;
  if(i<2||j<2||i+size>=n||j+size>=n)return -21;
  const k=i+j*n,X=(u-i)/size,Z=(v-j)/size;
  const a=h[k],b=h[k+size],c=h[k+size*n],d=h[k+size*(n+1)];
  if((i+j)%(size*2))return X>Z?a+(b-a)*X+(d-b)*Z:a+(d-c)*X+(c-a)*Z;
  return X+Z<1?a+(b-a)*X+(c-a)*Z:d+(c-d)*(1-X)+(b-d)*(1-Z);
 }
 // Clip in the stone's footprint. A 10 cm pebble should not require
 // blending an entire 2 m terrain triangle in a low shot.
 function stamp(g,x,z,w,d,a,small){
  const u=x*scale+offset,v=z*scale+offset;
  const C=Math.cos(a),S=Math.sin(a),r=(w*1.34+.014)*scale;
  const w0=1/(w*(small?.98:1.24)+.008),d0=1/(d*(small?1.04:1.28)+.009);
  function point(i,j){
   const X=(i-offset)/scale,Z=(j-offset)/scale;
   return [((X-x)*C+(Z-z)*S)*w0,((Z-z)*C-(X-x)*S)*d0,X,h[i+j*n],Z];
  }
  function triangle(A,B,D){
   let poly=[A,B,D];
   for(let j=0;j<4;j++){
    const axis=j>>1,sign=j%2?1:-1,out=[];
    let prev=poly[poly.length-1],a=sign*prev[axis]-1;
    for(const now of poly){
     const b=sign*now[axis]-1;
     if((a>0)!==(b>0))out.push(prev.map((v,k)=>mix(v,now[k],a/(a-b))));
     if(b<=0)out.push(now);
     prev=now;a=b;
    }
    if(out.length<3)return;
    poly=out;
   }
   const m=g.p.length/3;
   for(const [u,v,X,Y,Z] of poly){g.st.push(u,v);g.add(V(X,Y,Z),UP,0)}
   for(let j=2;j<poly.length;j++)g.i.push(m,m+j-1,m+j);
  }
  for(let j=2+2*Math.floor((v-r-2)/2)-2;j<v+r;j+=2){
   for(let i=2+2*Math.floor((u-r-2)/2)-2;i<u+r;i+=2){
    const s=stride(i,j);
    if((i-2)%s||(j-2)%s||i+s<u-r||j+s<v-r)continue;
    const k=i+j*n;
    if(Math.max(h[k],h[k+s],h[k+s*n],h[k+s*(n+1)])<-.1)continue;
    const A=point(i,j),B=point(i+s,j),L=point(i,j+s),R=point(i+s,j+s);
    if((i+j)%(s*2)){triangle(A,L,R);triangle(A,R,B)}
    else{triangle(A,L,B);triangle(L,R,B)}
   }
  }
 }
 return {floor,stamp};
}
function shadowMaterial(){
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`
   varying vec3 patchUV;
   void main(){
    patchUV=vec3(uv,1.-smoothstep(78.,150.,length(cameraPosition-position)));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 patchUV;
   void main(){
    float d=dot(patchUV.xy,patchUV.xy);
    float shadow=.58*(1.-smoothstep(.21,1.,d))*patchUV.z;
    gl_FragColor=vec4(.009,.016,.027,shadow);
    #include <colorspace_fragment>
   }`
 });
}

function plantRock(g,r,x,z,base,w,d,h,angle,tint,grade,floor){
 const C=Math.cos(angle),S=Math.sin(angle);
 const point=(u,y,v)=>V(x+C*u*w-S*v*d,y,z+S*u*w+C*v*d);
 const lean=(r()-.5)*.7,roll=(r()-.5)*.51,rough=r()*.16+.1;
 const n=grade===2?12:grade===1?7:5;
 const rim=[],brow=[],foot=[];
 const crown=point(lean*.73,base+h,roll*.6);
 const phase=r()*tau;
 for(let i=0;i<n;i++){
  const t=phase+(i+.56*r())/n*tau,rad=.79+.37*r();
  const u=Math.cos(t)*rad,v=Math.sin(t)*rad;
  const slope=.38*lean*u+.4*roll*v;
  const chip=grade===2&&(i===0||i===7)?.17:0;
  const flat=.49+.27*r()-chip;
  brow.push(point(flat*u+lean*.45,base+h*(.8+slope+rough*(r()-.5)-chip*.62),flat*v+roll*.5));
  rim.push(point(.94*u,base+h*(.19+slope*.61+r()*.25),.94*v));
  // Every root continues through both the beach and the lowest swell.
  const span=grade===2?1.08:grade===1?1.2:1.46;
  const root=point(span*u,0,span*v);
  root.y=Math.min(-.44,base-.24*h,floor(root.x,root.z)-.16);
  foot.push(root);
 }
 const start=g.p.length,light=tint.clone().lerp(col(0xdad2b4),.33);
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  const q=.77+r()*.33;
  const lower=grade>=1?rim:brow;
  g.tri(foot[i],lower[i],foot[j],tint,.22,q*.7,.22);
  g.tri(foot[j],lower[i],lower[j],tint,.22,q*.7,q*.73);
  if(grade>=1){
   g.tri(rim[i],brow[i],rim[j],tint,q*.65,q*1.13,q*.71);
   g.tri(rim[j],brow[i],brow[j],tint,q*.67,q*1.14,q*1.16);
  }
  g.tri(brow[i],crown,brow[j],light,q,1.09,q*.98);
 }
 // Project the grain along the bedding. On a face nearly parallel to the
 // projection, use the dominant plane instead of stretching a single texel.
 for(let k=start;k<g.p.length;k+=9){
  const A=C*g.n[k]+S*g.n[k+2],B=-S*g.n[k]+C*g.n[k+2],Y=g.n[k+1];
  const edge=Math.abs(.5355*A+(1+.2142*lean)*B-.85*Y)<.43;
  for(let p=k;p<k+9;p+=3){
   const X=g.p[p]-x,Z=g.p[p+2]-z,H=g.p[p+1],u=C*X+S*Z,v=-S*X+C*Z;
   if(!edge)g.st.push(u+.63*H+x,.85*v+H-.34*lean*u+z);
   else if(Math.abs(Y)>.68)g.st.push(u+x,v+z);
   else g.st.push((Math.abs(A)>Math.abs(B)?v:u)+x,H-.34*lean*u+z);
  }
 }
}

// Put the same contact footprint into the dry sand and the existing water
// chart. Sea foam and the refracted shadow then follow the moving waves.
function contact(ground,x,z,w,d,h,a,bed){
 const C=Math.cos(a),S=Math.sin(a);
 if(bed>-.95&&w>.36){
  for(const k of [-.51,0,.51])ground.shade(x+k*w*C,z+k*w*S,d*1.72+.48,.57);
 }
 if(w<.53||bed>1.26)return;
 const radius=w+1.82;
 ground.plot(x,z,radius,radius,(i,u,v)=>{
  const k=i*4,n=ground.par;
  const dist=Math.hypot((u*C+v*S)/(w+.38),(v*C-u*S)/(d+.38));
  const cast=Math.hypot(((u+.36*h)*C+(v+.62*h)*S)/(w+.76),((v+.62*h)*C-(u+.36*h)*S)/(d+.74));
  n[k+1]=Math.max(n[k+1],Math.round(139*ramp(1.43,.45,cast)));
  n[k+2]=Math.max(n[k+2],Math.round(243*ramp(1.51,.72,dist)));
 });
}

export function buildShoals(scene,region,ground,towns){
 const material=shaleMaterial(),ink=shadowMaterial(),groups=new Map(),{floor,stamp}=beach(ground),seeds=[];
 function patch(x,z,w,height,key=0){
  const y=floor(x,z);
  if(y>1.37||y<-.84*w||ground.dist(x,z)<4.45+w||towns.blocked(x,z,w))return;
  if(seeds.some(([a,b,s])=>Math.hypot(a-x,b-z)<5.2+1.85*(w+s)))return;
  seeds.push([x,z,w]);
  const r=rng(key||Math.floor(hash(Math.round(x*7),Math.round(z*7))*2e9));
  const near=key||ground.dist(x,z)<32;
  const id=(x<90?0:x<535?1:2)+(z<-204?0:z<214?3:6);
  if(!groups.has(id))groups.set(id,[new Batch(),new Batch(),new Batch()]);
  const [main,fine,shade]=groups.get(id);
  const dx=floor(x+2,z)-floor(x-2,z),dz=floor(x,z+2)-floor(x,z-2);
  const a=Math.atan2(-dx,dz)+(r()-.5)*.76,C=Math.cos(a),S=Math.sin(a);
  const color=col(0x74868a).lerp(col(0xaaa18a),r()*.81);
  const side=r()<.5?-1:1;
  function stone(u,v,width,high,grade){
   const X=x+u*C-v*S,Z=z+u*S+v*C,bed=floor(X,Z);
   if(bed>1.83||bed<-.98*width||ground.dist(X,Z)<4.18+width||towns.blocked(X,Z,width))return;
   const base=Math.max(-.17,bed-.1*high);
   if(base+.81*high<.045)return;
   const depth=width*(.51+.34*r());
   const az=a+(r()-.5)*(grade===2?.68:1.32);
   const tint=color.clone().multiplyScalar(.78+.42*r());
   plantRock(grade===0?fine:main,r,X,Z,base,width,depth,high,az,tint,grade,floor);
   contact(ground,X,Z,width,depth,high,az,bed);
   if(bed>-.24-.47*width)stamp(shade,X,Z,width,depth,az,grade===0);
  }
  stone(0,0,w,height,near||w>1.85?2:1);
  stone(side*w*(.71+.47*r()),(-.33+.4*r())*w,w*(.42+.35*r()),height*(.39+.39*r()),1);
  stone(-side*w*(.77+.39*r()),(.34-r()*.56)*w,w*(.27+.28*r()),height*(.22+.33*r()),1);
  if(!near)return;
  stone((r()-.5)*w,-.48*w,w*.52,height*.41,1);
  for(let i=0;i<(key?7:3);i++){
   const size=w*(.11+.23*r());
   stone((r()-.5)*3.78*w,(r()-.68)*1.54*w,size,size*(.4+.4*r()),0);
  }
  // A short fan of shingle at one end. Open sand between groups.
  for(let i=0;i<(key?20:8);i++){
   const size=.069+.25*r()**2;
   stone(side*(.97+.57*(r()+r())+.77*r())*w,(r()+r()-.92)*.78*w,size,size*(.41+.38*r()),0);
  }
  if(key&&key%5===0){
   stone(-side*w*1.54,-.25*w,w*.32,height*.31,1);
   stone(-side*w*1.76,-.35*w,w*.21,height*.17,0);
   stone(-side*w*1.88,-.11*w,w*.12,height*.11,0);
  }
 }
 const ledges=[
  [227.7,-389.6,2.42,1.46],[189,-386,1.87,1.1],[149.1,489.8,2.5,1.29],[135.4,487.8,1.26,.58],
  [197,509,1.95,1.12],[726.6,248.9,3.33,1.93],[744.1,269,3.16,1.62],[690,250.8,2.33,1.07],
  [-22.5,193.8,2.43,1.59],[-51.8,243.8,2.37,1.18],[-159.2,15.2,3.6,2.1],[-116.1,31.2,2.89,1.28]
 ];
 ledges.forEach(([x,z,w,h],i)=>patch(x,z,w,h,9025+i));
 const r=rng(18773);
 for(let j=0;j<ground.islands.length&&j<49;j++){
  const [x,z,w,d,angle]=ground.islands[j];
  const N=Math.floor((w+d)*.18),c=Math.cos(angle),s=Math.sin(angle);
  for(let i=0;i<N;i++){
   const t=tau*(i+r()*.68)/N,k=.91+.2*r();
   const u=Math.cos(t)*w*k,v=Math.sin(t)*d*k;
   const X=x+u*c-v*s,Z=z+u*s+v*c;
   if(noise(X*.033,Z*.033)<.41)continue;
   if((X>-127&&X<-90&&Z>38&&Z<57)||(X>480&&X<535&&Z>375&&Z<419))continue;
   const span=.83+2.09*r()**1.45;
   patch(X,Z,span,span*(.33+.45*r()));
  }
 }
 for(const [main,fine,shade] of groups.values()){
  if(shade.i.length){
   const mesh=shade.send(scene,ink,false,false);
   mesh.name='Shoal • sand shadows';
   region.add(mesh,150,-1,false);
  }
  for(const [g,detail] of [[main,false],[fine,true]]){
   if(!g.i.length)continue;
   const mesh=g.send(scene,material,true,true);
   mesh.name=detail?'Shoal • tumbled shingle':'Shoal • weathered ledges';
   region.add(mesh,detail?128:630,-1,!detail);
  }
 }
}
