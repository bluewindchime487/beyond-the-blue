import * as T from 'three';
import {V,rng,tau,col,canvasTex,limit,ramp,UP} from './core.js';
import {pairedMaterial,air} from './gardenWind.js';

// These are only the long-distance and shadow silhouettes of the sprays.
// Each tree has a 3-D structure in all passes, including the sea reflection.
function silhouettes(){
 const r=rng(16018);
 const map=canvasTex(768,768,g=>{
   for(let j=0;j<4;j++){
     g.save();g.translate((j%2+.5)*384,(Math.floor(j/2)+.5)*384);
     for(let k=0;k<21;k++){
       let a=k*2.399963+.34*r(),d=Math.sqrt((k+.35)/21)*(84+42*r());
       const x=Math.cos(a)*d,y=Math.sin(a)*d;
       g.strokeStyle='#584739';g.lineWidth=2.6;g.beginPath();g.moveTo(0,0);g.lineTo(x,y);g.stroke();
       for(let i=0;i<15;i++){
         let b=i*2.39996+tau*r()*.147;
         let w=24+24*r(),h=w*(.21+.22*r()),z=r()*28.;
         g.save();g.translate(x+Math.cos(b)*z,y+Math.sin(b)*z);g.rotate(b);
         let tone=Math.floor(47+145*r()+47*(.5-y/340));
         g.fillStyle='rgb('+tone+','+Math.floor(254*r())+',94)';
         g.beginPath();g.moveTo(-w*.18,0);
         g.bezierCurveTo(.11*w,h,.54*w,h*.91,w,0);
         g.bezierCurveTo(.54*w,-h*1.08,.11*w,-h,-w*.18,0);g.fill();g.restore();
       }
     }
     g.restore();
   }
 });
 map.colorSpace=T.NoColorSpace;map.anisotropy=2;
 return map;
}
function templates(){
 const r=rng(630698),fine={p:[],n:[],t:[],u:[],i:[]},coarse={p:[],n:[],t:[],u:[],i:[]};
 function add(g,q,n,v,w,exposure,seed,tip){
   g.p.push(q.x,q.y,q.z);g.n.push(n.x,n.y,n.z);g.t.push(exposure,seed,tip);g.u.push(v,w);return g.p.length/3-1;
 }
 function stem(a,b,width){
   const N=b.clone().sub(a).normalize();
   const W=V().crossVectors(N,UP).normalize().multiplyScalar(width);
   for(let i=0;i<2;i++){
     let k=add(fine,a.clone().add(W),N,0,0,-1,0,0);
     add(fine,a.clone().sub(W),N,0,0,-1,0,0);add(fine,b,N,0,0,-1,0,0);
     fine.i.push(k,k+1,k+2);
     W.cross(N);
   }
 }
 function leaf(base,L,N,angle,length,width,light){
   const W=V().crossVectors(N,L).normalize().applyAxisAngle(L,angle);
   const face=V().crossVectors(L,W).normalize();
   const head=N.clone().addScaledVector(L,.237).addScaledVector(face,.786).normalize();
   const tilt=.149+.245*r(),lean=.17*(r()-.5),curl=.046+.023*r(),seed=tau*r();
   const point=(x,y,z,scale)=>{
     let P=base.clone().addScaledVector(L,x*length).addScaledVector(W,width*(y+x*x*lean)).addScaledVector(face,length*(z-tilt*x*x));
     let normal=head.clone().addScaledVector(W,.214*y).addScaledVector(L,.17*x);
     return add(fine,P,normal,x,y,scale*light,seed,x);
   };
   const b=point(0,0,0,.786);
   point(.303,-1.31,.026,.91);point(.317,1.34,.027,1.02);
   point(.641,-1.325,.016,1.045);point(.662,1.267,.018,1.11);
   point(.493,0,curl,1.012);point(1,0,-.039,1.19);
   fine.i.push(b,b+1,b+5,b,b+5,b+2,b+1,b+3,b+5,b+2,b+5,b+4,b+3,b+6,b+5,b+4,b+5,b+6);
 }
 // Each distal spray has a stem and five lateral twigs carrying alternately
 // mounted leaves. The folded blade keeps its ridge as the tip shivers.
 const count=36;
 for(let j=0;j<count;j++){
   const a=j*2.399963+r()*.242,y=1.-2.*(j+.19+.62*r())/count;
   const R=Math.sqrt(1.-y*y),N=V(R*Math.cos(a),y,R*Math.sin(a));
   const X=V().crossVectors(UP,N).normalize(),Y=V().crossVectors(N,X).normalize();
   const d=.224+.079*r(),o=N.clone().multiplyScalar(d);
   o.y*=.82;
   const light=.81+.141*N.y+.133*r();
   const p=o.clone().multiplyScalar(.34);
   stem(V(0,0,0),p,.0064);stem(p,o,.0048);
   for(let k=0;k<6;k++){
     const b=tau*(k+r()*.37)/6;
     const D=X.clone().multiplyScalar(Math.cos(b)).addScaledVector(Y,Math.sin(b));
     const L=N.clone().multiplyScalar(.43+.436*r()).add(D).normalize();
     const branch=o.clone().addScaledVector(L,.076+.063*r());
     const side=V().crossVectors(L,N).normalize();
     stem(o,branch,.0025);
     for(let h=0;h<6;h++){
       let ab=h<5?(h%2?1:-1):0,where=.49+h*.102;
       const u=o.clone().lerp(branch,where);
       const v=L.clone().addScaledVector(side,ab*(.62+r()*1.27)).addScaledVector(UP,.073-.538*r()).normalize();
       const length=.044+.048*r(),width=length*(.191+r()*.134);
       leaf(u,v,N,(r()-.5)*1.73,length,width,light*(.881+.271*r()));
     }
   }
   // Tilt the low-resolution fans around the same distribution of nodes.
   for(let f=0;f<(j%3===1?0:2);f++){
     const A=f?N:X,B=f?Y.clone().addScaledVector(X,.53).normalize():Y;
     const out=o.clone().addScaledVector(N,.053);
     const diam=.178+.066*r();
     const cell=Math.floor(4*r());
     for(let i=0;i<4;i++){
       let x=i===0||i===3?-.987:.987,y=i<2?-.987:.987;
       const q=out.clone().addScaledVector(A,x*diam).addScaledVector(B,y*diam);
       const axis=N.clone().addScaledVector(A,.42*x).addScaledVector(B,.42*y).normalize();
       const id=add(coarse,q,axis,(cell%2+.5+.5*x)*.5,(Math.floor(cell/2)+.5+.5*y)*.5,light,a,.34);
       if(i===3)coarse.i.push(id-3,id-2,id-1,id-3,id-1,id);
     }
   }
 }
 function geometry(g){
   const geo=new T.InstancedBufferGeometry();
   for(const [name,attr,n] of [['position',g.p,3],['normal',g.n,3],['uv',g.u,2],['tissue',g.t,3]])geo.setAttribute(name,new T.Float32BufferAttribute(attr,n));
   geo.setIndex(g.i);return geo;
 }
 return [geometry(coarse),geometry(fine)];
}
const deform=air+`
attribute vec3 foot,figure,palette,tissue;
uniform vec3 eyePoint;
uniform vec2 span;
varying vec3 vPoint,vNormal,ink;
varying vec2 chart;
varying vec3 gloss;
void grow(out vec3 pos,out vec3 N){
 float a=figure.z;
 mat2 yaw=turn(a);
 vec3 v=position;
 float wind=zephyr(foot,a);
 float distanceToEye=distance(eyePoint,foot);
 float end=span.x+span.y*min(figure.x,2.967);
 float fade=smoothstep(.605*end,.967*end,distanceToEye);
#ifdef DISTANT_FAN
 if(distance(cameraPosition,eyePoint)<.09)v*=fade;
#else
 v*=1.-.41*fade;
#endif
 v.xz=yaw*v.xz;
 N=normal;
 N.xz=yaw*N.xz;
 v.y+=v.x*.114*cos(a)-.091*v.z*sin(a);
 v.x*=1.+.14*cos(a*.137);
 float flutter=sin(4.31*now+tissue.y+a+.58*foot.x+2.14*v.x);
 float after=sin(1.41*foot.z+.97*foot.x-now*3.14+v.z*3.7);
 vec3 p=foot+v*figure.xyx;
 p.xz+=vec2(.055,.036)*wind*min(figure.x,3.1)+vec2(.028,.013)*after*breeze;
 p.y+=.023*wind+.023*breeze*after;
 float tip=tissue.z*flutter*breeze;
 p.xy+=min(figure.x,3.)*vec2(.004,.006)*tip;
 N+=vec3(.13*tip,.129,.051*tip);
 N=normalize(N);
 vPoint=pos=p;vNormal=N;chart=uv;ink=palette;
 gloss=vec3(tissue.x,.68+v.y*.94,.5+.5*sin(a+tissue.y*3.123));
}`;
const surface=`
uniform sampler2D leaves;
varying vec3 vPoint,vNormal,ink;
varying vec3 gloss;
varying vec2 chart;
void main(){
 float light=gloss.x,area=1.,tone=1.;
 float point=gloss.z;
 bool twig=light<.0;
#ifdef DISTANT_FAN
 vec4 sampleLeaf=texture2D(leaves,chart);
 if(sampleLeaf.a<.263)discard;
 area=smoothstep(.261,.78,sampleLeaf.a);
 light*=.623+.767*sampleLeaf.r;
 point=sampleLeaf.g;
#else
 if(!twig){
   float side=abs(chart.y);
   float edge=3.79*chart.x*(1.-chart.x)-side+.014*cos(53.*chart.x);
   area=clamp(.5+edge/max(.018,fwidth(edge)),.0,1.);
   if(area<.06)discard;
   float sharp=1.-smoothstep(.05,.25,fwidth(side));
   float midrib=1.-smoothstep(.0,.036+fwidth(side),side);
   float vein=abs(fract(chart.x*6.7-side*.966+chart.x*.111)-.5);
   tone+=sharp*(.165*midrib+.095*(1.-smoothstep(.0,.049+fwidth(vein),vein)));
   tone+=.085*sign(chart.y)+.121*side;
 }
#endif
 vec3 N=normalize(vNormal);
 vec3 view=cameraPosition-vPoint;
 vec3 V=normalize(view);
 float height=clamp(gloss.y,.022,1.16);
 float lobe=dot(N,sunAxis);
 float rim=1.-abs(dot(N,V));
 float lightway=pow(max(.0,-dot(V,sunAxis)),2.);
 float cloud=.89+.123*cos(.386*vPoint.x+.154*vPoint.z-.483*now);
 float wash=clamp(.049+.631*height+.439*lobe+.517*(light-.812)+.428*(point-.57),.0,1.18);
 float shadow=getShadowMask();
 float glow=.513+.532*shadow;
 vec3 base=mix(ink*.819,ink*vec3(1.297,1.076,.64),point);
 vec3 skylight=vec3(.004,.021,.032)+vec3(.016,.084,.032)*height;
 vec3 green=base*(.061+.113*height+1.41*wash*wash*glow)*max(.4,light);
 green+=(.48+lightway)*rim*base*(.116+.313*wash)*shadow;
 green+=vec3(.294,.187,.031)*pow(wash,3.)*max(.0,light-.737);
 vec3 rgb=skylight+green*mix(vec3(1.),vec3(1.28,.78,.51),honey);
 float rainwood=(1.-smoothstep(28.,49.,abs(vPoint.x)))*smoothstep(-119.,-107.,vPoint.z)*(1.-smoothstep(-60.,-46.,vPoint.z));
 rgb*=cloud*tone;
 vec3 humid=mix(vec3(.22,.49,.823),vec3(.986,1.126,.69),clamp(.12+.83*shadow*wash,.0,1.));
 rgb*=mix(vec3(1.),humid,rainwood);
 rgb+=rainwood*vec3(.004,.026,.023)*(1.-wash);
 if(twig)rgb=vec3(.044,.035,.027)+.119*base;
 rgb=mix(rgb*vec3(.085,.126,.317)+vec3(.004,.014,.049),rgb,skyDay);
 float haze=mist*length(view);
 gl_FragColor=vec4(mix(fogTint,rgb,exp(-haze*haze)),area);
 #include <colorspace_fragment>
}`;
// The reflected pass and shadow pass retain the whole silhouette. Only the
// traveller's camera resolves it into individual animated branches.
export function canopy(parent,sites,u){
 const tex=silhouettes(),geo=templates(),p=V(),span=new T.Vector2(),clip=new T.Frustum(),proj=new T.Matrix4();
 const active=new T.Sphere(),n=sites.length;
 const pairs=[0,1].map(i=>{
   const uniforms={...u,leaves:{value:tex},span:{value:span},eyePoint:{value:p}};
   return pairedMaterial(uniforms,(i?'':'#define DISTANT_FAN\n')+deform,(i?'':'#define DISTANT_FAN\n')+surface,
    i?'':'uniform sampler2D leaves;varying vec2 chart;bool trim(){return texture2D(leaves,chart).a<.46;}',{alphaToCoverage:true});
 });
 function batch(i,group,cell=0){
   const pair=pairs[i],g=new T.InstancedBufferGeometry();
   for(const [key,attr] of Object.entries(geo[i].attributes))g.setAttribute(key,attr);
   g.setIndex(geo[i].index);
   let m=new T.Mesh(g,pair.color);
   m.frustumCulled=!i;m.name=i?'木漏れ日 · leaves':'海风林 · '+cell;m.layers.set(i);
   m.castShadow=!i;m.receiveShadow=true;m.customDepthMaterial=pair.shadow;
   const buf=new T.InstancedInterleavedBuffer(new Float32Array(9*group.length),9);
   for(const [k,a]of [['foot',0],['figure',3],['palette',6]])g.setAttribute(k,new T.InterleavedBufferAttribute(buf,3,a));
   if(i)buf.setUsage(T.DynamicDrawUsage);
   parent.add(m);g.instanceCount=i?0:group.length;
   if(!i){
     const box=new T.Box3();
     for(let j=0;j<group.length;j++){
       const site=group[j];
       buf.array.set(site,j*9);box.expandByPoint(V().fromArray(site));
     }
     g.boundingSphere=box.expandByScalar(4.981).getBoundingSphere(new T.Sphere());
   }
   return {g,m,buf};
 }
 const tiles=new Map(),stands=[];
 for(const site of sites){
   const tile=Math.floor(site[0]/31)+64*Math.floor(site[2]/31);
   if(!tiles.has(tile))tiles.set(tile,[]);
   tiles.get(tile).push(site);
 }
 for(const [cell,group]of tiles){
   const tile=batch(0,group,cell);
   stands.push(tile);
 }
 const high=batch(1,sites);
 const prior=V(1e3,1e3,1e3),priorRot=new T.Quaternion();let prevFov=0,prevQ=-1;
 return {update(s){
   p.copy(s.camera.position);const q=s.quality;
   if(!s.force&&prevQ===q&&prior.distanceToSquared(p)<.0008&&Math.abs(priorRot.dot(s.camera.quaternion))>.999996&&Math.abs(s.camera.fov-prevFov)<.15)return;
   prior.copy(p);priorRot.copy(s.camera.quaternion);prevQ=q;prevFov=s.camera.fov;
   for(const t of stands){
     const d=t.g.boundingSphere.distanceToPoint(p),n=t.g.index.count;
     const limit=s.cpu?(d>40?3:d>14?6:15):s.fast?(d>79?6:d>41?15:d>18?24:39):q===0?45:n;
     t.g.setDrawRange(0,Math.min(limit*3,n));
   }
   span.set([1.27,2.26,3.27,3.78][q],[1.09,1.99,2.78,3.34][q]*limit(58/s.camera.fov,.87,1.32));
   clip.setFromProjectionMatrix(proj.multiplyMatrices(s.camera.projectionMatrix,s.camera.matrixWorldInverse));
   let count=0;
   for(const site of sites){
     active.center.fromArray(site);
     const radius=.671*site[3]+.32;
     if(active.center.distanceToSquared(p)>(span.x+span.y*Math.min(site[3],2.967))**2)continue;
     active.radius=radius;
     if(!clip.intersectsSphere(active))continue;
     high.buf.array.set(site,count++*9);
   }
   high.g.instanceCount=count;
   if(count){
     high.buf.clearUpdateRanges();high.buf.addUpdateRange(0,count*9);high.buf.needsUpdate=true;
   }
 }};
}
