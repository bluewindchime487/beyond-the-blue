import * as T from 'three';
import {V,col,Blocks as Batch,ramp,noise,fbm,mix,sat,rng} from './core.js';
import {tile} from './tiles.js';

// Two narrow islands encircle a sunken caldera. One coordinate is one metre.
export const roads=[
 [[0,-112],[-1.5,-103],[0,-93],[.94,-85],[0,-76],[-1.2,-68],[.64,-58],[0,-48],[-1,-42],[-5,-34],[-6,-25],[-12,-18],[-19,-13],[-21,-5],[-22,1],[-26,8],[-25,12]],
 [[0,-44],[7,-40],[18,-35],[25,-35],[32,-34],[39,-32],[45,-24],[48,-16],[55,-11],[55,-4]],
 [[-5,-28],[-15,-29],[-24,-27],[-32,-22],[-42,-16],[-49,-9],[-49,3]],
 [[-41,-16],[-35,-11],[-27,-10],[-20,-9],[-12,-10],[-2,-14],[10,-16],[24,-15],[36,-13],[53,-10]],
 [[-4,-35],[3,-30],[12,-27],[22,-20],[31,-14]],
 [[0,-111],[-1,-118],[-5,-122],[-3,-127],[3,-128],[8,-124],[7,-118],[0,-112]],
 [[20,291],[20,301],[18,307],[9,314],[1,319],[-5,326],[-6,333]],
 [[20,301],[29,307],[33,315],[34,327],[30,335],[21,342],[12,342],[0,335],[-5,330]],
 [[34,327],[44,332],[52,332],[57,329],[64,328]],
 [[21,342],[21.6,349],[24,356],[24,363],[22,369],[20,374],[16,380],[10,392]],
 [[55,-11],[65.9,-13],[66,-23],[64.7,-30],[65,-32.8]],
 [[-49,-9],[-61.6,-13.4],[-61.6,-23],[-63.1,-31],[-61,-33]],
 [[55,-10],[67,-9],[80,-8],[85,-6],[91,-2],[97,-1.47],[145,-1.47],[151,-2],[158,-5],[164,-8]],
 [[78,-9],[88,-15],[102,-19],[118,-18],[134,-20],[148,-14],[159,-7]],
 [[110,-18],[112,-9],[115,-5],[119,0],[124,1],[131,-4],[137,-11],[141,-16]],
 [[0,-76],[3.4,-78.5],[6,-80.4],[10,-80.4],[12,-84],[9.5,-88.7],[5.7,-88.7],[2.9,-90.6],[0,-93]]
];
export const lightPos=V(-6,39.25,333);
const rect=(x,z,a,b,c,d,k=4)=>ramp(a-k,a,x)*ramp(c+k,c,x)*ramp(b-k,b,z)*ramp(d+k,d,z);
const oval=(x,z,c,d,a,b)=>Math.sqrt(((x-c)/a)**2+((z-d)/b)**2);
const bump=(x,z,a,b,w,d)=>Math.exp(-((x-a)**2/w**2+(z-b)**2/d**2));
export function height(x,z){
 if(z>155){
  if(z<264||z>402||x< -68||x>102)return -24;
  const r=oval(x,z,16,332,56,48),n=fbm(x*.048,z*.051)-.49;
  let land=Math.min(12+2.3*n+2.4*Math.sin(x*.084+.32*z*.1)+5.4*bump(x,z,-10,342,19,22),(.978-r+.159*n+.035*Math.sin(x*.174+z*.089))*35);
  land=mix(land,15.2,rect(x,z,-13,326,1,339,13));
  land=mix(land,10.4,rect(x,z,27,320,40,335,9));
  land=mix(land,7.495,rect(x,z,-10,291,50,301,10));
  land=Math.min(land,7.49+Math.max(0,z-302)*1.2-3.4*Math.max(0,292.93-z));
  if(z>339){
    const foot=24-.455*Math.max(0,z-362);
    const bank=Math.abs(x-foot);
    let y=12.7-11.2*ramp(341,364,z)-1.82*ramp(363,378,z)-.28*ramp(380,396,z);
    y+=(n-.1)*mix(.86,.34,ramp(356,366,z));
    land=mix(land,y,ramp(341,346,z)*ramp(23,6,bank)*ramp(400,396,z));
  }
  return land;
 }
 if(z>54||z< -184||x< -152||x>205)return -24;
 let r=oval(x,z,0,-68,117,87);
 let n=fbm(x*.052,z*.044)-.46,grain=fbm(x*.19,z*.17)-.5;
 let ridge=ramp(0,1,(-z+2)/66),y=1.24+18.4*ridge;
 y+=3*n+.45*grain+1.27*Math.sin(x*.057-.27)*ridge+2.28*Math.pow(Math.abs(x)/83,2);
 y+=4.6*bump(x,z,64,-48,20,23)+6.4*bump(x,z,-66,-51,33,24);
 y+=ramp(-47,-74,z)*ramp(-132,-91,z)*(8+19*(n+.46));
 y=Math.min(y,37*(1.075+.14*n+.025*Math.sin(x*.24+z*.09)-r));
 const beach=(13.6+Math.sin(x*.22)*1.3+6.5*n-z)*(.14+.11*ramp(5,-8,z));
 y=Math.min(y,beach+19*ramp(-5,-54,z));
 // Bench for the wind chimes, ledge beneath the tunnel, an old well, and the lantern wharf.
 y=mix(y,18,rect(x,z,-5,-58,5,-46,8));
 y=mix(y,13.35,rect(x,z,21,-39,40,-30,9));
 y=mix(y,2.045,rect(x,z,-57.6,-7,-40.4,-.5,6));
 y=mix(y,Math.min(y,1.828),rect(x,z,-57.55,-.47,-40.45,8,.77));
 y=mix(y,7.495,rect(x,z,25,-13,85,-4,13));
 y=mix(y,Math.min(y,7.49+1.2*Math.max(0,-13-z)-4.8*Math.max(0,z+4.1)),ramp(11,23,x));
 y=mix(y,18,rect(x,z,-9,-128,10,-106,7));
 // Forest road behind the summer hill.
 const woods=rect(x,z,-14,-106,14,-57,20);
 y=mix(y,18+Math.sin(ramp(-54,-113,z)*Math.PI)*(2.75+1.62*n+.72*Math.cos(.41*x)),woods);
 if(x>72&&z> -58){
   const edge=oval(x,z,121,-11,59,41);
   let hill=(1-edge+.082*n+.022*grain)*31;
   let roof=17.41+3.34*n+.39*grain+1.086*Math.sin(.145*x+.174*z);
   hill=Math.min(hill,roof);
   hill=mix(hill,roof,rect(x,z,96,-9,144,9,5.3));
   let trail=6.21+1.285*ramp(96,85,x);
   // Approaches converge, maintaining a continuous public footpath alongside rail.
   let flat=mix(5.97,trail,ramp(1.85,-1.,z));
   if(x<96||x>144){
     let dist=x<96?96-x:x-144;
     let nearGate=ramp(-7.7,-3.95,z)*ramp(10.4,7.35,z)*ramp(25,15,dist);
     hill=mix(hill,flat,nearGate);
   }
   // The seaward face of the tunnel is a broken headland. Broad stone
   // benches carry shrubs; the two notches descend to little coves.
   if(z>10.4&&x<166){
     const arm=ramp(10.4,16.16,z)*ramp(81,93,x)*ramp(166,148,x)*ramp(42,32,z);
     const head=2.44*Math.sin(.314*x+.107*z)+2.17*Math.sin(.157*x+.39)+1.67*Math.sin(.717*x+.164*z+.3)+4.7*grain;
     const bed=.82*Math.sin(x*.114-z*.167)+.327*Math.cos(.631*x);
     const raw=hill+head*.842+4.27*bump(x,z,141,20,6.4,5.1)-1.2*bump(x,z,128,18,6.5,7.6);
     const d=(raw+bed)*.214,k=Math.floor(d),f=d-k;
     const ledge=(k+.19*f+.81*ramp(.372,.669,f))/.214-bed;
     hill=mix(hill,mix(raw,ledge,.792*ramp(-.67,2.71,raw)),arm);
   }
   hill=mix(hill,trail,rect(x,z,78,-9,85,-4.35,5.9));
   hill=mix(hill,6.193,rect(x,z,148,-10,163,-1,7));
   y=mix(y,hill,ramp(74,85,x)*ramp(-52,-39,z));
   if(x>82&&x<96){
     let lane=mix(-7.,-1.42,ramp(82,92,x));
     y=mix(y,trail,ramp(5.,1.94,Math.abs(z-lane)));
   }
 }
 return y;
}
// An independent obstacle list makes the same planting rules usable in a
// worker. Outdoor collisions always use the live world's own obstacle list.
export function terrainLimits(obstacles=[]){
 const block=(a,b,c,d)=>obstacles.push([Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)]);
 function inside(x,z,e=0){
    for(let i=0;i<obstacles.length;i++){
      const o=obstacles[i];
      if(x>o[0]-e&&x<o[2]+e&&z>o[1]-e&&z<o[3]+e)return true;
    }
    return false;
 }
 const canGrow=(x,z,g=.1,site=null)=>{
  if((z>349&&Math.abs(x-21)<12)||(site?.y??height(x,z))<1.54||(site?.dist??pathDist(x,z))<1.14+g||(site?.occupied??inside(x,z,g)))return false;
  if(x>=-59-g&&x<=-39+g&&z> -7-g&&z<27)return false;
  if(z> -14-g&&z<5&&x>24-g&&x<87+g||z<303+g&&z>285&&x> -12-g&&x<52+g)return false;
  if(x>20-g&&x<41+g&&z> -40-g&&z< -29+g||x>87-g&&x<169+g&&z> -5-g&&z<7.7+g)return false;
  if((x+6)**2+(z-333)**2<(6+g)**2||Math.abs(x)<4+g&&Math.abs(z+122)<5+g)return false;
  return true;
 };
 return {height,pathDist,inside,canGrow,block,obstacles};
}
export const stationAt=(x,z)=>x>27.42&&x<82.58&&z>=-4.62&&z<2.42?0:x>-7.58&&x<47.58&&z>286.58&&z<=293.62?1:-1;
// A raised stone tread follows the rails. The reflecting pool remains
// shallow enough to wade across on the way to the suspended amber.
export const tread=-.83;
export const wetStone=(x,z)=>x>=95.75&&x<=144.25&&z>=-3.87&&z<tread;
export function floorAt(x,z){
 if(stationAt(x,z)>=0)return 7.5;
 if(x>-57&&x< -41&&z>=-1.04&&z<=26.02)return 2.05;
 if(x>=95.5&&x<=144.5&&z>=-4.31&&z<1.51)return 6.228+.043*ramp(tread-.08,tread+.08,z)*ramp(24.25,23.99,Math.abs(x-120));
 if(x>82.2&&x<95.5&&z> -4&&z<1.6)return 6.21+1.285*ramp(96,85,x);
 return height(x,z);
}
const pathSegments=roads.map(r=>new T.CatmullRomCurve3(r.map(p=>V(p[0],0,p[1])),false).getSpacedPoints(Math.max(20,r.length*5)));
// Index the same 11 m search windows once. Terrain, plants and collision
// queries only inspect the road samples that could actually affect this cell.
const trackCells=new Map(),cell=(x,z)=>Math.floor(x/8)+Math.floor(z/8)*1024;
for(const path of pathSegments)for(let j=1;j<path.length;j++){
 const a=path[j-1],b=path[j],u=b.x-a.x,v=b.z-a.z;
 const seg={x:a.x,z:a.z,u,v,len:u*u+v*v};
 for(let i=Math.floor((a.x-11)/8);i<=Math.floor((a.x+11)/8);i++){
  for(let k=Math.floor((a.z-11)/8);k<=Math.floor((a.z+11)/8);k++){
   const id=i+k*1024;
   if(!trackCells.has(id))trackCells.set(id,[]);
   trackCells.get(id).push(seg);
  }
 }
}
export function pathDist(x,z){
 const items=trackCells.get(cell(x,z));
 if(!items)return 1000;
 let best=1e6;
 for(let j=0;j<items.length;j++){
  const a=items[j];
  if(x<a.x-11||x>a.x+11||z<a.z-11||z>a.z+11)continue;
  const dx=x-a.x,dz=z-a.z,t=sat((dx*a.u+dz*a.v)/a.len);
  best=Math.min(best,(dx-a.u*t)**2+(dz-a.v*t)**2);
 }
 return Math.sqrt(best);
}
export function depths(line,n,SPAN){
  const step=SPAN/n,m=new Uint8Array(n*n*4);
  for(const [a,b,c,d] of [[-145,-180,205,45],[-65,260,94,401]]){
   for(let j=Math.floor(b/step+n/2);j<=d/step+n/2;j++)for(let i=Math.floor(a/step+n/2);i<=c/step+n/2;i++){
    m[(j*n+i)*4]=Math.round(sat(.5+height((i+.5-n/2)*step,(j+.5-n/2)*step)/40)*255);
   }
  }
  function stamp(x,z,r,inset,t,gain){
   const y=(z/step+n/2),u=x/step+n/2,q=r/step;
   for(let j=Math.floor(y-q);j<=y+q;j++)for(let i=Math.floor(u-q);i<=u+q;i++){
    const k=(j*n+i)*4+t,d=Math.sqrt((i+.5-u)**2+(j+.5-y)**2)*step;
    m[k]=Math.max(m[k],Math.round(gain*ramp(r,inset,d)));
   }
  }
  for(let s=0;s<line.length;s+=.56){const p=line.at(s);stamp(p.x-3.35,p.z-5.9,3.68,1.13,1,233);stamp(p.x,p.z,3.76,0,1,61)}
  for(let i=0;i<line.count;i++){let p=line.at(line.pier(i));stamp(p.x,p.z,4.8,1.58,2,255)}
  return m;
 }

export function terraces(mobile){
 const tiles=[],low=col(0x478944),high=col(0xb3cf51),green=col(0x77b14b);
 for(const [x0,z0,x1,z1] of [[-128,-170,196,41],[-52,271,88,392]]){
  const L=32;
  for(let x=x0;x<x1;x+=L)for(let z=z0;z<z1;z+=L){
   // Separate axis spacing keeps adjacent edges identical. Retain the
   // original half-metre samples across all tunnel portals and skylights.
   const dx=mobile&&(x<64||x>=160)?1:.5,dz=mobile&&z!==-10?1:.5;
   const n=Math.min(L,x1-x)/dx+1,m=Math.min(L,z1-z)/dz+1;
   let b=new Batch(),p=V(),norm=V(),c=col(0);
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    let X=x+i*dx,Z=z+j*dz,Y=height(X,Z);
    p.set(X,Y,Z);
    norm.set(height(X-.28,Z)-height(X+.28,Z),.56,height(X,Z-.28)-height(X,Z+.28)).normalize();
    c.copy(low).lerp(high,sat(fbm(X*.125,Z*.124)*1.72-.28)).lerp(green,.31*noise(X*.44,Z*.44));
    let d=Y<-.7?3:Math.min(3,pathDist(X,Z));
    let o=b.p.length/3;
    const ao=1-.176*ramp(26,12,Math.abs(X))*ramp(-48,-65,Z)*ramp(-118,-102,Z);
    b.add(p,norm,c,ao);b.st.push(d,norm.y);
    if(X>95.5&&X<145&&Z>-4.73&&Z<7.98){
     if(X===96||X===144.5)continue;
     if(Math.abs(Z-1.35)<2.5&&[103.5,115.5,124.5,136.5].some(q=>Math.abs(X-q)<1.286))continue;
    }
    if(i&&j&&(Y>-.125||b.p[(o-1)*3+1]>-.125||b.p[(o-n)*3+1]>-.125||b.p[(o-n-1)*3+1]>-.125))b.i.push(o-n-1,o-1,o,o-n-1,o,o-n);
   }
   if(b.i.length)tiles.push([tile(b),n,m]);
  }
 }
 const rd=rng(355),small=new Batch();
 for(let t=0;t<18540;t++){
   const ribbon=pathSegments[t%pathSegments.length],j=Math.floor(rd()*(ribbon.length-1)),k=rd();
   let x=mix(ribbon[j].x,ribbon[j+1].x,k)+(rd()-.5)*3.22;
   let z=mix(ribbon[j].z,ribbon[j+1].z,k)+(rd()-.5)*3.22;
   if(z>-2&&z<5&&x>17||z<293&&z>276)continue;
   let y=height(x,z);if(y<-.08)continue;
   let r=.012+.034*rd()**2,p=V(x,y+.015,z),u=rd(),c=col(0x987050).lerp(col(0xfff3cb),u);
   const a=V(x-r,y-.004,z+r*.7),b=V(x+r,y,z+r*.57),d=V(x+.37*r,y-.003,z-r),e=V(x-r,y-.002,z-r*.63);
   small.tri(a,b,p,c,.8,.8,1).tri(b,d,p,c).tri(d,e,p,c,.85,.9,1).tri(e,a,p,c);
 }
 return {tiles,pebbles:tile(small)};
}
