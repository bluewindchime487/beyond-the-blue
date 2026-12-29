import * as T from 'three';
import {V,UP,limit,rng,tau,ramp,paint} from './core.js';

// Parallel-transport the bark rings through the bends. Shared vertices keep
// the shafts round while the irregular radii and pigment break up the fluting.
export function timber(batch,path,radii,sides,ink,phase){
 const bark=paint(ink),axis=V(),side=V(),out=V(),n=V(),p=V();
 const start=batch.p.length/3;
 if(batch.timberLod){
   // Re-use the same bark samples. Keep the centreline, the collars and the
   // end rings, with fewer steps along branches that never come near the eye.
   const ix=batch.timberLod;
   const around=sides>=10?6:sides>=7?4:3;
   const skip=path.length>=8?3:2;
   for(let k=0;k<path.length-1;k+=skip){
    const a=start+k*sides,b=start+Math.min(path.length-1,k+skip)*sides;
    for(let j=0;j<around;j++){
     const v=Math.floor(j*sides/around),w=Math.floor((j+1)%around*sides/around);
     ix.push(a+v,b+v,b+w,a+v,b+w,a+w);
    }
   }
 }
 for(let i=0;i<path.length;i++){
  axis.subVectors(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]).normalize();
  if(!i)side.set(Math.abs(axis.x)<.9?1:0,Math.abs(axis.x)<.9?0:1,0);
  out.crossVectors(side,axis).normalize();side.crossVectors(axis,out);
  for(let j=0;j<sides;j++){
   const a=j*tau/sides+phase+.038*i;
   const corrugation=.66*Math.cos(phase*3+j*8.23+.26*i)+.38*Math.sin(4*a+.497*i);
   n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(out,Math.sin(a));
   p.copy(path[i]).addScaledVector(n,radii[i]*(1.+.127*corrugation));
   batch.add(p,n,bark,(.99+.22*corrugation)*(i===0?.86:1.));
   if(i){
    const b=start+(i-1)*sides+j,e=start+(i-1)*sides+(j+1)%sides;
    batch.i.push(b,b+sides,e+sides,b,e+sides,e);
   }
  }
 }
}

// Group trees into large static draw calls while changing the index
// density per trunk. Switching detail on one tree no longer switches the
// whole hill. Neither vertices nor index arrays are allocated in the loop.
export function woodDetail(stem,b){
 const g=stem.geometry,ring=g.index.array,combs=b.stems;
 const coarse=new ring.constructor(b.timberLod);
 const index=new T.BufferAttribute(new ring.constructor(ring.length),1).setUsage(T.DynamicDrawUsage);
 g.setIndex(index);
 for(let j=0;j<combs.length;j++){
   const trunk=combs[j],next=combs[j+1];
   trunk.detail=ring.subarray(trunk.fin,next?.fin??ring.length);
   trunk.simple=coarse.subarray(trunk.rough,next?.rough??coarse.length);
 }
 const prior=V(1e4);
 let previous=-1;
 return s=>{
   if(!stem.visible)return;
   const eye=s.camera.position;
   const span=s.cpu?0:s.fast?limit(674/s.camera.fov,9,43):Infinity;
   if(prior.distanceToSquared(eye)<.16&&span===previous&&!s.force)return;
   prior.copy(eye);previous=span;
   let dirty=false;
   for(const t of combs){
      const edge=span+(t.high?.74:0);
      const high=(eye.x-t.x)**2+(eye.z-t.z)**2<edge*edge;
      if(high!==t.high){t.high=high;dirty=true}
   }
   if(!dirty)return;
   let size=0;
   for(const t of combs){
     const use=t.high?t.detail:t.simple;
     index.array.set(use,size);size+=use.length;
   }
   g.setDrawRange(0,size);
   index.clearUpdateRanges();index.addUpdateRange(0,size);index.needsUpdate=true;
 };
}

// All coordinates on the shoots are local to the branch, with diameter one.
// The outer leaves have a raised midrib and pointed tips. The inner layer is
// made of larger overlapping, cambered blades, each with its own petiole.
function shoots(outer,buds){
 const random=rng(outer?47193:15499),p=[],n=[],root=[],detail=[],surface=[],ids=[];
 function add(point,normal,anchor,light,flex,phase,width=0){
  p.push(point.x,point.y,point.z);
  n.push(normal.x,normal.y,normal.z);
  root.push(anchor.x,anchor.y,anchor.z);
  detail.push(light,flex,phase);
  surface.push(flex,width,outer?1:light<0?-1:0);
  return p.length/3-1;
 }
 const count=outer?buds.length:42;
 for(let i=0;i<count;i++){
  const a=i*2.399963+random()*.41,h=1.-2.*(i+.22+.56*random())/count;
  const r=Math.sqrt(1.-h*h),N=V(Math.cos(a)*r,h,Math.sin(a)*r);
  if(outer)N.copy(buds[i].point).normalize();
  const X=V().crossVectors(UP,N).normalize(),Y=V().crossVectors(N,X);
  const phase=tau*random(),exposure=(.83+random()*.33)*(outer?1.13:.97);
  const origin=outer?buds[i].point:N.clone().multiplyScalar(.207+.110*random());
  const bladeCount=outer?7:8;
  if(!outer){
   // Fine, tapering secondary branch. Use two intersecting faces along its axis.
   const foot=origin.clone().multiplyScalar(.27).addScaledVector(Y,-.028);
   const tip=add(origin,N,origin,-1,0,phase);
   for(const side of [X,Y]){
    const a=add(foot.clone().addScaledVector(side,.0038),N,foot,-1,0,phase);
    add(foot.clone().addScaledVector(side,-.0038),N,foot,-1,0,phase);
    ids.push(a,a+1,tip);
   }
  }
  for(let j=0;j<bladeCount;j++){
   const angle=phase+tau*(j+random()*.44)/bladeCount;
   const S=X.clone().multiplyScalar(Math.cos(angle)).addScaledVector(Y,Math.sin(angle));
   const D=S.clone().addScaledVector(N,.29+random()*1.33).normalize();
   const W=V().crossVectors(N,D).normalize().applyAxisAngle(D,(random()-.5)*1.54);
   const B=V().crossVectors(D,W).normalize();
   const length=outer?.047+.054*random():.115+.075*random();
   const width=length*(outer?.245+.11*random():.356+.16*random());
   const petiole=origin.clone().addScaledVector(S,.012*random());
   const color=exposure*(.78+random()*.38);
   const normal=N.clone().addScaledVector(B,.21).addScaledVector(S,.11).normalize();
   const curl=.05+random()*.18,lean=(random()-.5)*.34;
   // Each new shoot sprouts from a real point along the parent blade's rib.
   if(!outer&&(j===0||(i%4===0&&j===4))){
    buds.push({root:petiole,point:petiole.clone().addScaledVector(D,.81*length).addScaledVector(B,-curl*.34*length)});
   }
   const pt=(x,y,z,light)=>add(petiole.clone().addScaledVector(D,x*length)
     .addScaledVector(W,(y+x*x*lean)*width).addScaledVector(B,z*length),
     normal,outer?buds[i].root:petiole,color*light,x,phase,y);
   const b=pt(0,0,0,.8);
   pt(.31,-1.16,.035,.95);pt(.34,1.17,.019,.98);
   pt(.76,-1.03,-curl*.14,1.00);pt(.72,1.07,-curl*.26,1.06);
   pt(1,0,-curl,1.12);
   if(outer){
    pt(.54,0,.123,1.015);
    ids.push(b,b+1,b+6,b,b+6,b+2,b+1,b+3,b+6,b+6,b+4,b+2,b+3,b+5,b+6,b+5,b+4,b+6);
   }else ids.push(b,b+1,b+2,b+1,b+3,b+2,b+3,b+4,b+2,b+3,b+5,b+4);
  }
 }
 const g=new T.InstancedBufferGeometry();
 for(const [name,array] of Object.entries({position:p,axis:n,petiole:root,detail}))
   g.setAttribute(name,new T.Float32BufferAttribute(array,3));
 g.setAttribute('surface',new T.Float32BufferAttribute(surface,3));
 g.setIndex(ids);return g;
}
function paintShoots(uniforms){
 return new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,alphaToCoverage:true,
  vertexShader:`
   attribute vec3 axis,petiole,detail,offset,base,surface;
   attribute vec4 form;
   uniform vec3 sun,fogTint;
   uniform float t,day,gold,haze,wind;
   varying vec3 rgb,blade;
   void main(){
    blade=surface;
    float phi=form.z;
    float c=cos(phi),s=sin(phi);
    mat2 yaw=mat2(c,s,-s,c);
    float size=clamp(1.132-.058*form.x,.675,1.);
    vec3 p=petiole*(1.+(1.-size)*.16)+(position-petiole)*form.w*size;
    p.xz=yaw*p.xz;
    p.y+=p.x*.12*s+p.z*.079*c;
    p.xz*=vec2(1.+.107*c,.97-.061*s);
    vec3 N=axis;
    N.xz=yaw*N.xz;
    N=normalize(N+1.35*p+vec3(0.,.12,0.));
    vec3 q=offset+p*form.xyx;
    float gust=sin(t*1.81+offset.x*.43+offset.z*.76);
    float eddy=sin(t*3.34+1.16*q.x+q.z*1.38+.46*q.y);
    float flutter=sin(t*5.1+detail.z+q.x*.84+q.z*.55);
    float flex=detail.y*form.w;
    float sway=min(1.,form.x*.24)*wind;
    q.x+=sway*(.116*gust+.042*eddy+.033*flex*flutter);
    q.z+=sway*(.085*cos(offset.z*.52+t*1.29)+.026*eddy);
    q.y+=sway*(.026*eddy+.037*flex*flutter);
    gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
    vec3 eye=cameraPosition-q;
    float light=detail.x;
    float glow=clamp(light-.65,0.,.65);
    float lambert=dot(N,sun);
    float exposure=clamp(.49+.52*N.y+.44*(light-.9),.04,1.18);
    float rim=1.-abs(dot(normalize(eye),N));
    float through=smoothstep(.13,.86,-dot(normalize(eye),sun));
    float filtered=through*(.074+.157*exposure);
    float direct=clamp(.49+.59*lambert+.33*(light-.91)+.114*N.y+.024*flutter*flex+filtered,.0,1.);
    vec3 tint=mix(base,base*vec3(1.33,.78,.52),gold);
    vec3 ambient=vec3(.0045,.042,.049)+vec3(.014,.068,.02)*exposure;
    vec3 leaf=ambient+tint*(1.21*pow(direct,1.55)*(.55+.50*light)+.18*exposure);
    leaf+=glow*vec3(.30,.256,.047)*(direct*direct*rim+.32*through*(.42+rim));
    leaf+=tint*filtered*exposure;
    leaf*=.88+.21*exposure;
    if(light<0.) leaf=vec3(.024,.047,.036)+.04*tint;
    leaf*=.11+.92*day;
    leaf*=1.-.126*sin(offset.x*.098+offset.z*.128+t*.41);
    leaf+=vec3(.014,.022,.08)*(1.-day);
    rgb=mix(fogTint,leaf,exp(-haze*haze*dot(eye,eye)));
   }`,
  fragmentShader:`
   varying vec3 rgb,blade;
   void main(){
    float x=blade.x,y=abs(blade.y);
    float tone=1.,margin=1.;
    if(blade.z>.5) {
     float edge=3.86*x*(1.-x);
     margin=edge-y;
     tone+=.085*smoothstep(.61,.95,y)+.092*(1.-smoothstep(.0,.075,y));
     tone+=.072*smoothstep(-.08,.11,blade.y);
    } else if(blade.z>-.5){
     vec2 tip=vec2((x-.73)*3.83,y*2.51);
     vec2 pair=vec2((x-.421-.23*y)*4.75,(y-.451)*2.16);
     vec2 low=vec2((x-.22-.17*y)*5.13,(y-.445)*2.08);
     float a=dot(tip,tip),b=dot(pair,pair),c=dot(low,low);
     margin=1.-min(a,min(b,c));
     tone=a<1.?1.09-.1*a:b<1.?(1.+blade.y*.11-.052*b):(.91-blade.y*.07-.082*c);
    }
    float coverage=clamp(.5+margin/max(.012,fwidth(margin)),0.,1.);
    if(coverage<.05)discard;
    gl_FragColor=vec4(rgb*tone,coverage);
    #include <colorspace_fragment>
   }`
 });
}

// Re-use two small meshes and stream only visible crowns. Keep distant trees,
// reflections and shadow maps on the cheaper coverage proxy.
export function buildCanopy(scene,attributes,uniforms){
 const size=24,key=(i,j)=>i*4096+j,cells=new Map();
 const {offset,form,base}=attributes;
 for(let k=0;k<offset.count;k++){
  const cell=key(Math.floor(offset.getX(k)/size),Math.floor(offset.getZ(k)/size));
  if(!cells.has(cell))cells.set(cell,[]);
  cells.get(cell).push(k);
 }
 const sphere=new T.Sphere(),clip=new T.Frustum(),matrix=new T.Matrix4();
 const material=paintShoots(uniforms),buds=[];
 const batches=[false,true].map(outer=>{
  const geo=shoots(outer,buds);
  const mesh=new T.Mesh(geo,material);mesh.name=outer?'Canopy tips':'Canopy shoots';
  mesh.layers.set(1);mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
  const buffer=new T.InstancedInterleavedBuffer(new Float32Array(offset.count*10),10);
  buffer.setUsage(T.DynamicDrawUsage);
  for(let [name,n,start] of [['offset',3,0],['form',4,3],['base',3,7]])
   geo.setAttribute(name,new T.InterleavedBufferAttribute(buffer,n,start));
  return {mesh,geo,buffer};
 });
 function insert(batch,k,growth){
  const a=batch.buffer.array,i=10*batch.geo.instanceCount++;
  a[i]=offset.getX(k);a[i+1]=offset.getY(k);a[i+2]=offset.getZ(k);
  a[i+3]=form.getX(k);a[i+4]=form.getY(k);a[i+5]=form.getZ(k);a[i+6]=growth;
  a[i+7]=base.getX(k);a[i+8]=base.getY(k);a[i+9]=base.getZ(k);
 }
 let primed=false;
 return s=>{
  const camera=s.camera,p=camera.position,q=s.quality;
  const reach=uniforms.reach.value;
  const lens=limit(46/camera.fov,.79,1.4);
  reach.set([0,4,8,10][q],[0,3.4,5.35,6.4][q]*lens,[0,19,35,44][q]*lens);
  uniforms.viewer.value.copy(p);uniforms.wind.value=(s.wind??.63)/.63;
  for(const b of batches)b.geo.instanceCount=0;
  if(q>0){
   clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   const max=reach.z;
   for(let i=Math.floor((p.x-max)/size);i<=Math.floor((p.x+max)/size);i++)
   for(let j=Math.floor((p.z-max)/size);j<=Math.floor((p.z+max)/size);j++){
    const cell=cells.get(key(i,j));if(!cell)continue;
    for(const k of cell){
     sphere.center.fromBufferAttribute(offset,k);
     const diameter=Math.max(form.getX(k),form.getY(k));
     const end=Math.min(reach.z,reach.x+diameter*reach.y);
     const d2=sphere.center.distanceToSquared(p);
     if(d2>=end*end)continue;
     sphere.radius=diameter*.65+.3;
     if(!clip.intersectsSphere(sphere))continue;
     const d=Math.sqrt(d2)/end;
     insert(batches[0],k,ramp(1.,.61,d));
     if(q>=2&&d<.75)insert(batches[1],k,ramp(.75,.45,d));
    }
   }
  }
  for(const {mesh,geo,buffer} of batches){
   // Compile both templates during the existing warm-up frame, even if
   // no crowns are close to that camera. Zero instances draw nothing.
   mesh.visible=geo.instanceCount>0||(!primed&&q>0);
   if(!geo.instanceCount)continue;
   buffer.clearUpdateRanges();buffer.addUpdateRange(0,geo.instanceCount*10);buffer.needsUpdate=true;
  }
  if(q>0)primed=true;
 };
}
