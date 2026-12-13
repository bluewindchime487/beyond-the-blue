import * as T from 'three';
import {V,col,noise,fbm,mix,ramp,limit,tau,rng} from './core.js';
import {specimen,flowerMaterial} from './gardenWind.js';
import {grassTemplate,grassMaterial} from './gardenGrass.js';
import {plantingSurvey} from './gardenSoil.js';

const stride=10,area=7;
const names=['滨玫瑰','波斯菊','法兰西菊','朝颜','紫阳花','野青茅','狗尾草','蔓长春花','芒'];
const colors=[
 [0xff5587,0xff97a5,0xffe6da,0xff7184,0xfff7e4,0xf24381],
 [0xff4974,0xfa7eac,0xffafcb,0xf3516c,0xff6d47,0xffcc24,0xffedcb],
 [0xfff8df,0xfffbee,0xfffad7,0xffd328,0xffcf19,0xfffbee],
 [0x6953ef,0x3675fa,0x6436cf,0xd435ac,0x3978ff,0x704df8],
 [0x3574fc,0x6858fc,0x8a5beb,0x49abff,0xc36dcc,0x748df8,0x7ab9ff],
 [0x689636,0xaaba3f,0x88b83d,0x488238,0x7fae25,0x84b645,0x489242,0x638e32],
 [0x83b12c,0x76a02e,0x8fa838],
 [0x6274ff,0x768dff,0x7165fa,0x6071f9,0x918aff],
 [0x93b447,0x9fb240,0xa7a43f]
].map(c=>c.map(col));

// Objects with access points have their own garden beds. Do not seed through
// them even if the island is built before a site's colliders are registered.
export const lanternWindows=[103.5,115.5,124.5,136.5];
export function sanctuary(x,z,gap=0){
  return x>2.06-gap&&x<14.31+gap&&z> -91.36-gap&&z< -76.89+gap;
}
export function roofOpening(x,z,gap=0){
  return Math.abs(z-1.35)<4.9+gap&&lanternWindows.some(slot=>Math.abs(x-slot)<3.3+gap);
}
export function protectedSite(x,z,gap=0){
 if(sanctuary(x,z,gap)||roofOpening(x,z,gap))return true;
 if(z>362)return true;
 if((x+26)**2+(z+2)**2<(3+gap)**2)return true;
 if(Math.abs(x)<.63+gap&&z< -48.1&&z> -111.46)return true;
 return z>-40-gap&&z<-30+gap&&x>21-gap&&x<41+gap;
}
// Stream one contiguous instance buffer per species and level, independent of
// the number of hillsides. A terrain cell can be rejected before any sampling.
function nursery(parent,u){
 const wild=flowerMaterial(u),grass=grassMaterial(u);
 const cells=new Map(),pool=[],byKind=[];
 for(let kind=0;kind<names.length;kind++){
   const group=byKind[kind]=[];
   for(let lod=0;lod<4;lod++){
     const flower=kind<5||kind===7;
     let g=flower?specimen(kind===7?5:kind,lod):grassTemplate(lod,kind!==5,kind===8);
     const mat=flower?wild:grass;
     let m=new T.Mesh(g,mat.color);
     m.name=names[kind]+' · '+lod;
     m.frustumCulled=false;m.visible=false;m.layers.set(1);parent.add(m);
     m.customDepthMaterial=mat.shadow;m.castShadow=flower?lod<=2:lod<1&&kind!==5;
     m.receiveShadow=true;
     let n=(kind===5?[1300,7600,17000,32000]:[160,680,3500,9500])[lod];
     const buffer=new T.InstancedInterleavedBuffer(new Float32Array(stride*n),stride);
     buffer.setUsage(T.DynamicDrawUsage);
     for(let [name,size,index] of [['root',3,0],['stature',4,3],['dye',3,7]])g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,size,index));
     const slot={g,m,buffer,a:buffer.array,count:0,n,kind,lod,size:g.index.count/3};
     pool.push(slot);group.push(slot);
   }
 }
 function plant(kind,x,y,z,h,w,phi,bend,c){
   let i=Math.floor(x/area),j=Math.floor(z/area),id=i+j*512;
   let tile=cells.get(id);
   if(!tile){
     tile={sphere:new T.Sphere(V((i+.5)*area,0,(j+.5)*area),0),low:1e5,high:-1e5,items:[]};cells.set(id,tile);
   }
   tile.low=Math.min(y,tile.low);tile.high=Math.max(y+h*1.25,tile.high);
   tile.items.push(x,y,z,h,w,phi,bend,c.r,c.g,c.b,kind);
 }
 const clip=new T.Frustum(),proj=new T.Matrix4(),ball=new T.Sphere();
 let primed=false,lastQ=-1,lastF=-1,lastTime=-50;const origin=V(99,198,22),rotation=new T.Quaternion();
 function prepare(){
   for(const cell of cells.values()){
     const {sphere,low,high}=cell;
     sphere.center.y=(high+low)*.5;
     sphere.radius=Math.hypot(area*.71+1.35,(high-low)*.5);
     cell.items=Float32Array.from(cell.items);
   }
 }
 function update(s){
   const camera=s.camera,eye=camera.position;
   const quality=s.quality;
   const same=s.camera.position.distanceToSquared(origin)<.00029&&Math.abs(rotation.dot(camera.quaternion))>.999997;
   if(primed&&!s.force&&lastQ===quality&&Math.abs(lastF-camera.fov)<.114&&same)return;
   origin.copy(eye);rotation.copy(camera.quaternion);lastQ=quality;lastF=camera.fov;lastTime=s.time;
   const zoom=limit(58/camera.fov,.85,1.56);
   const q=(s.cpu?.278:[.48,.72,1.,1.19][quality])*zoom;
   const q2=q*q;
   const extent=s.cpu?19:s.fast?(s.budget<2?33:48):[68,98,128,164][quality];
   const meadowRange=s.cpu?8:s.fast?17:[22,35,49,61][quality];
   const flowerEnd=extent*extent,grassEnd=meadowRange*meadowRange;
   clip.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const slot of pool)slot.count=0;
   for(const cell of cells.values()){
     if(cell.sphere.distanceToPoint(eye)>extent||!clip.intersectsSphere(cell.sphere))continue;
     const row=cell.items;
     for(let i=0;i<row.length;i+=11){
       const x=row[i],y=row[i+1],z=row[i+2],h=row[i+3],k=row[i+10];
       const dx=x-eye.x,dy=y+h*.61-eye.y,dz=z-eye.z;
       const d2=dx*dx+dy*dy+dz*dz;
       if(d2>(k===5?grassEnd:flowerEnd))continue;
       const phi=row[i+5],b=row[i+6];
       const rand=phi*.03125-Math.floor(phi*.03125);
       if(s.cpu&&d2>12+rand*135&&k>4)continue;
       let lod;
       if(k===5){
         if(d2>grassEnd*(.091+.9*rand))continue;
         if(d2>82*q2&&rand<.21)continue;
         const t=d2/(q2*(.635+h*.726)**2);
         lod=t<27?0:t<92?1:t<379?2:3;
       }else if(k===6||k===8){
         if(d2>grassEnd*(.42+rand))continue;
         lod=d2<25*q2?0:d2<81*q2?1:d2<312*q2?2:3;
       }else{
         if(d2>flowerEnd*(.11+.89*rand))continue;
         const t=d2/(q2*(.48+.59*h*row[i+4])**2);
         lod=t<6.73?0:t<49?1:t<289?2:3;
       }
       ball.center.set(x,y+h*.563,z);ball.radius=(.821+(k<5?.25:.0))*h+.09;
       if(!clip.intersectsSphere(ball))continue;
       let slot=byKind[k][lod];
       if(slot.count>=slot.n)continue;
       const a=slot.a,j=slot.count++*stride;
       a[j]=x;a[j+1]=y;a[j+2]=z;a[j+3]=h;a[j+4]=row[i+4];a[j+5]=phi;a[j+6]=b;
       a[j+7]=row[i+7];a[j+8]=row[i+8];a[j+9]=row[i+9];
     }
   }
   for(const slot of pool){
     const {g,m,count,buffer}=slot;
     m.visible=count>0||!primed;g.instanceCount=count;
     if(!count)continue;
     buffer.clearUpdateRanges();buffer.addUpdateRange(0,count*stride);buffer.needsUpdate=true;
   }
   primed=true;
 }
 return {plant,prepare,update,pool};
}
export function meadow(parent,coast,u){
 const ctx=plantingSurvey(coast);
 const grow=nursery(parent,u),r=rng(6214881),{height,canGrow,pathDist}=ctx;
 const special=[];
 const ready=(x,z,g=.02)=>!protectedSite(x,z,g)&&canGrow(x,z,z<-48&&z>-112?.767:g)&&height(x,z)<=21&&
   ((Math.abs(x)<44&&z<260)||!ctx.inside(x,z,.37));
 function set(k,x,z,h,c,phi,w=1,lean=0){
    if(!ready(x,z,0))return;
    grow.plant(k,x,height(x,z)-.019,z,h,w,phi,lean,col(c));
    if(k<5)special.push([x,z,(k===4?.264:.112)*w*h]);
 }
 // Opening composition. A rose looks back at the traveller and the far side
 // of the path carries the blue of the bay in successive bands of hydrangea.
 for(const args of [
   [0,1.224,-45.413,1.259,0xff6083,-.411,1.048,-.129],
   [2,1.143,-44.964,1.003,0xffffeb,-.114,1.09,-.036],
   [1,1.768,-45.102,1.48,0xffbc32,-.72,.984,-.042],
   [4,1.874,-44.837,.961,0x3277ff,-.49,1.17,-.021],
   [3,1.715,-44.406,.936,0x6353f8,-.16,1.08,-.077],
   [2,2.13,-43.913,1.359,0xfffff1,-.41,1.12,.08],
   [0,2.625,-44.275,1.35,0xfff2e6,-.821,1.12,.079],
   [2,1.179,-45.653,.887,0xffc521,-.215,1.16,-.074],
   [4,-1.945,-45.313,1.063,0x3369f3,.26,1.021,.003],
   [0,-2.16,-44.869,1.399,0xffe1cc,.431,1.059,-.053],
   [1,-1.896,-44.746,1.033,0xff4785,.375,1.028,-.039],
   [1,-2.639,-45.177,1.501,0xff77a3,.667,.947,-.023],
   [2,-1.593,-45.612,.977,0xffe11a,.63,1.094,.038],
   [2,-1.758,-45.838,.977,0xfff8f2,.24,1.084,-.026],
   [0,-2.562,-44.294,1.118,0xff617c,.418,1.15,.059],
   [4,-2.67,-44.141,1.012,0x6e46fa,1.14,1.112,.01],
   [3,-1.933,-44.167,.981,0x4a65fb,.5,1.18,.003],
   [4,-3.01,-43.806,1.23,0x266cfe,.66,1.11,.032],
   [6,-1.785,-45.537,1.27,0x76ab39,.5,.87,-.093],
   [6,1.386,-45.307,1.178,0x8eaf31,-.3,.85,-.199]
 ])set(...args);
 function swathe(x,z,radius,n,k,hue,h){
   for(let i=0;i<n;i++){
     const a=tau*r(),d=radius*Math.sqrt(r());
     let X=x+d*Math.cos(a),Z=z+d*Math.sin(a)*.74;
     if(!ready(X,Z,.016))continue;
     let H=h*(.695+.394*r());
     if(Math.abs(X)<3.15&&Z< -42.45&&Z> -47)H*=.697;
     if(special.some(([x,z,rad])=>(X-x)**2+(Z-z)**2<(.117+rad)**2))continue;
     const type=r()<.81?k:r()<.64?2:1;
     const c=colors[type],t=type===k&&r()<.628?hue%c.length:Math.floor(r()*c.length);
     grow.plant(type,X,height(X,Z)-.036,Z,H,.88+.37*r(),tau*(5*r()),.221*(r()-.5),c[t]);
   }
 }
 // Dense painterly ribbons of one species give way to short daisies on the
 // salt-facing side. Broad changes of colour precede the fine mixed fringe.
 for(const [x,z,rad,n,k,hue,h] of [
   [2.8,-44.7,1.63,39,0,1,1.075],[-3.12,-44.58,1.68,33,1,0,1.12],
   [4.73,-43.98,1.951,47,4,1,1.18],[-4.86,-43.93,2.02,42,4,3,1.24],
   [1.09,-40.36,1.52,28,2,0,1.09],[-4.32,-40.85,1.31,37,2,3,1.16],
   [-8.14,-40.22,3.21,71,1,0,1.21],[7.33,-43.48,2.86,72,0,0,1.14],
   [9.38,-39.43,2.9,73,2,1,.96],[-11.5,-34.94,4.63,156,1,2,1.09],
   [1.77,-36.22,3.08,97,1,0,1.06],[11.78,-31.93,3.02,99,1,5,.958],
   [-16.54,-32.56,4.33,121,4,1,1.14],[-8.44,-26.15,2.34,84,2,1,.932],
   [19.15,-32.63,1.93,37,4,0,.91],[-26.11,-24.37,3.49,98,1,0,1.033],
   [14.41,307.56,3.06,92,2,1,.974],[23.84,307.63,3.6,118,1,1,1.04],
   [-1.1,312.6,4.17,114,4,0,.987],[18.69,322.81,3.46,86,0,2,1.034]
 ])swathe(x,z,rad,n,k,hue,h);
 function field(l,t,w,d,density){
   let count=Math.floor(w*d*density);
   for(let i=0;i<count;i++){
     const x=l+r()*w,z=t+r()*d;
     if(!ready(x,z))continue;
     const y=height(x,z),expansion=fbm(x*.154,z*.152);
     if(r()>.225+expansion*.876)continue;
     const patch=noise(x*.113,z*.113);
     const chroma=.63*noise(x*.084+13,z*.096)+.213*noise(x*.21,z*.209)+.157*r();
     let k=chroma<.247?3:chroma<.389?4:chroma<.518?2:chroma<.712?1:0;
     if(r()<.223)k=r()<.5?2:1;
     if(y<2.5)k=2;
     const dx=Math.abs(x),hero=dx<3.89&&z<-42.715&&z>-47;
     const c=colors[k],phase=r()*.163+patch*.837;
     let index=Math.min(c.length-1,Math.floor(phase*c.length));
     if(k===2&&patch>.512&&patch<.653)index=3;
     const near=pathDist(x,z);
     const h=(.426+.616*r())*(.817+.396*expansion)*(.761+.239*ramp(1.32,2.41,near))*(.653+.347*ramp(1.54,3.37,y));
     if(!hero)grow.plant(k,x,y-.035,z,h,.994+.272*r(),tau*5*r(),.312*(r()-.5),c[index]);
   }
 }
 field(-48,-51,99,48,3.64);
 field(-84,-54,171,71,1.434);
 field(-19,-136,37,29,1.66);
 field(-37,301,103,68,2.581);
 field(-15,-47,31,12,3.249);
 function grasses(l,t,w,d,step){
   for(let b=t;b<t+d;b+=step)for(let a=l;a<l+w;a+=step){
     const x=a+r()*step,z=b+r()*step;
     if(!ready(x,z,-.077))continue;
     let y=height(x,z),scale=ramp(1.53,3.24,y);
     let profile=fbm(x*.232,z*.252);
     const lucidity=fbm(x*.072+3.,z*.097-13.);
     const edge=ramp(1.09,1.77,pathDist(x,z));
     let h=(.21+.369*profile+.191*r())*(.307+.737*edge)*(.756+.247*scale);
     const tone=limit(Math.floor((.5*lucidity+.22*profile+.28*r())*8),0,7);
     let k=r()<.058*edge?6:5;
     if(k===6)h*=1.49;
     const hue=k===6?colors[6][tone%3]:colors[5][tone];
     grow.plant(k,x,y-.014,z,h,.89+.53*r(),tau*5*r(),.136*(r()-.5),hue);
   }
 }
 grasses(-85,-54,167,68,.429);
 grasses(-27,-137,49,31,.419);
 grasses(-38,303,111,59,.435);
 grasses(-18,-48,36,24,.282);
 grasses(-7,-47,14,7.6,.187);
 forestFloor(grow,ctx);bluebells(grow,ctx);headland(grow,ctx);platformBeds(grow,ctx);
 grow.prepare();
 return grow;
}

function forestFloor(grow,ctx){
 const r=rng(84284);
 const pigment=[0x2a764a,0x418730,0x438739,0x60a432,0x338054,0x679d36,0x7cab32].map(col);
 function bed(x,z,amplitude=1,glade=false){
   const edge=ctx.pathDist(x,z);
   if(edge<(glade?1.23:1.919)||ctx.inside(x,z,.031)&&x<92||roofOpening(x,z,.42))return;
   const y=ctx.height(x,z);
   if(y<1.69)return;
   if(!glade&&x<92&&!ctx.canGrow(x,z,-.012))return;
   if(sanctuary(x,z,0))return;
   let vigor=fbm(x*.316,z*.317);
   let h=(.173+.433*vigor+.222*r())*(.126+.939*ramp(1.954,3.24,edge))*amplitude;
   let c=pigment[Math.floor(r()*pigment.length)];
   grow.plant(5,x,y-.014,z,h,.861+.6*r(),5*tau*r(),.14*(r()-.5),c);
   if(r()<.042*amplitude&&edge>2.36&&.53<noise(x*.31,z*.34)){
      const k=r()<.518?4:r()<.75?2:3;
      let t=k===4?Math.floor(4.4*noise(x*.42,z*.168)):k===2?0:1;
      grow.plant(k,x,y-.031,z,(h+.19)*(.73+.334*r()),.861+.239*r(),5*tau*r(),.22*(r()-.5),colors[k][t]);
   }
 }
 for(let z=-113;z< -52.68;z+=.496)for(let x=-39;x<=39;x+=.496)bed(x+r()*.49,z+r()*.49);
 for(let z=-112;z< -48;z+=.298)for(let x=-8;x<8;x+=.298)bed(x+r()*.29,z+r()*.29);
 for(let z=-16;z<13;z+=.347)for(let x=96.4;x<143.78;x+=.347)bed(x+r()*.347,z+r()*.347,.883);
 for(let z=-127;z< -117;z+=.209)for(let x=-4.34;x<4.63;x+=.209)bed(x+r()*.207,z+r()*.207,.697,true);
}

function bluebells(grow,ctx){
 const r=rng(68301299);
 const patches=[
   [-2.99,-53.6,1.275],[3.71,-57.43,1.367],[-4.702,-59.768,2.84],
   [5.38,-61.17,1.92],[1.924,-66.73,1.074],[-4.713,-69.47,1.313],
   [-2.716,-74.123,1.116],[3.821,-73.651,2.127],[-5.14,-77.86,2.391],
   [-2.003,-80.254,1.16],[-4.36,-84.883,1.783],[-2.153,-87.159,1.38],
   [3.238,-93.924,1.886],[-4.657,-94.964,1.463],[-3.819,-99.721,1.318],
   [4.364,-102.928,2.813],[1.883,-107.624,1.413],[-4.133,-111.207,1.385],
   [-2.13,-121.248,1.448],[2.155,-120.867,1.213],[-.64,-125.263,1.502],
   [106.171,-6.463,1.373],[123.622,-7.477,1.461],[134.877,-9.093,1.715]
 ];
 for(const [a,b,rad]of patches){
   const hue=Math.floor(r()*5),n=Math.floor(9+rad*13);
   for(let j=0;j<n;j++){
     let angle=r()*tau,d=rad*Math.sqrt(r());
     let x=a+Math.cos(angle)*d,z=b+Math.sin(angle)*d;
     if(ctx.pathDist(x,z)<(z< -112?1.313:2.031)||ctx.inside(x,z,.088)||sanctuary(x,z,.13))continue;
     const h=(.444+.247*r())*(1.-d/rad*.257);
     grow.plant(7,x,ctx.height(x,z)-.019,z,h,1.+.228*r(),tau*5*r(),.19*(r()-.5),colors[7][r()<.5?hue:Math.floor(5*r())]);
   }
 }
}
// The edge of each public platform has its own flower beds. A central
// apron and two short cross-paths remain open for the station entrances,
// ticket office, post box, vending machine and benches.
function platformBeds(grow,ctx){
 const r=rng(253151);
 for(const [cx,cz,dir]of [[55,-4.62,-1],[20,293.62,1]]){
    const n=dir>0?6107:6974;
    for(let j=0;j<n;j++){
       const dx=(r()-.5)*58.62,x=cx+dx;
       const margin=.381+r()*8.927,z=cz+dir*margin;
       const entry=Math.abs(dx)-3.614-.792*ramp(1.91,6.31,margin);
       const bench=Math.abs(Math.abs(dx)-(dir<0?16.66:16.92))-(.964+.37*r());
       const lane=Math.min(entry,bench,ctx.pathDist(x,z)-1.214,margin-.264);
       if(lane<.123||ctx.inside(x,z,.299)||ctx.height(x,z)<5.6)continue;
       const y=ctx.height(x,z)-.019;
       const patch=fbm(x*.289+.81,z*.356);
       const line=fbm(x*.13-.41,z*.847);
       const foliage=limit(Math.floor((.29*patch+.36*line+.35*r())*8),0,7);
       const h=(.266+.246*patch+.154*r())*(.278+.719*ramp(.05,.967,lane));
       const meadow=ramp(.239,.72,patch);
       const kind=r()<.944?5:6;
       grow.plant(kind,x,y,z,h*(kind===5?.862:1.193),1.012+.412*r(),tau*5*r(),.109*(r()-.5),colors[kind][foliage%colors[kind].length]);
       if(lane<.254||r()>.056+meadow*.285)continue;
       const k=margin<2.926&&line>.354?4:patch>.541?1:line>.626?0:line>.456?3:2;
       const single=colors[k];
       const dye=single[Math.floor(r()*(k===2?3:k===4?4:single.length))];
       const X=x+(r()-.5)*.143,Z=z+(r()-.5)*.135;
       grow.plant(k,X,ctx.height(X,Z)-.019,Z,h*(1.286+r()*.531),1.+.176*r(),tau*5*r(),.116*(r()-.5),dye);
    }
 }
}
function headland(grow,ctx){
 const r=rng(400871),chalk=[0xfff7ed,0xffefcc,0xffa4b9,0xffe1e1,0xffe5e8].map(col);
 function patch(x,z,extent=1){
   if(ctx.inside(x,z,.096)||ctx.pathDist(x,z)<1.17||z>-.377)return;
   const y=ctx.height(x,z);
   if(y<1.84)return;
   const edge=ramp(1.21,1.866,ctx.pathDist(x,z)),mass=fbm(x*.34,z*.311);
   const h=(.247+.274*r()+.157*mass)*(.47+.56*edge)*extent;
   const phi=r()*5*tau;
   let k=r()<.695?5:r()<.437&&edge>.56?8:r()<.38?2:1;
   const c=k===5?colors[5][Math.floor(r()*8)]:k===8?colors[8][Math.floor(3*r())]:chalk[Math.floor(5*r())];
   grow.plant(k,x,y-.022,z,h*(k===5?1.:k===8?1.824:1.193),.88+.284*r(),phi,.063+.14*r(),c);
 }
 for(let j=0;j<4157;j++)patch(145.123+r()*22.69,-.591-r()*15.52,.937);
 for(let j=0;j<1168;j++)patch(84.18+r()*11.199,-3.22-r()*4.85,.859);
 for(let j=0;j<920;j++)patch(145.1+r()*10.06,-.619-r()*8.94,.889);
 // The narrow verge between the rail foundation and the footpath.
 for(let j=0;j<1312;j++){
   const x=j%2===0?86.1+9.222*r():144.728+18.429*r();
   const z=-.604+1.628*r();
   if(ctx.pathDist(x,z)<1.293||ctx.inside(x,z,.098))continue;
   const y=ctx.height(x,z);
   if(y<4.61||y>8.26)continue;
   const h=(.256+.479*r())*(.42+.437*fbm(x*.76,z*.67));
   const k=r()<.827?5:2;
   grow.plant(k,x,y-.017,z,h*(k===5?1.:1.127),.981+.242*r(),5*tau*r(),.037+.131*r(),k===5?colors[5][Math.floor(r()*8)]:chalk[Math.floor(5*r())]);
 }
}
