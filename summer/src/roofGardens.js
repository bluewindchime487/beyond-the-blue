import * as T from 'three';
import {V,col,Batch,standard,rng,tau,mix,noise} from './core.js';
import {coastTex} from './quarry.js';
import {lensScale} from './passageDetail.js';

const slate=0x264149,bronze=0x98704a,brass=0xc59053;

// Each garden is one mesh. The stone uses the portal's weathered texture,
// projected in metres onto each face, including the sides of the light well.
// A negative UV sentinel leaves enamel, iron and flower colours untouched.
function masonry(){
  const mat=standard({side:T.DoubleSide,map:coastTex()[1]});
  mat.name='长夏隧道 · 青石';
  mat.customProgramCacheKey=()=> 'garden stone';
  mat.onBeforeCompile=p=>{
    p.fragmentShader=p.fragmentShader.replace('#include <map_fragment>',`
      if(vMapUv.x>-40.){
        vec3 chip=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=.59+1.31*chip;
      }
    `);
  };
  return mat;
}
function finish(scene,b,stoneVertices,material,name){
  for(let i=0;i<b.p.length;i+=3){
    if(i>=stoneVertices){b.st.push(-64,0);continue}
    const x=b.p[i],y=b.p[i+1],z=b.p[i+2];
    if(Math.abs(b.n[i+1])>.65)b.st.push(.514*x,.514*z);
    else b.st.push(.482*(Math.abs(b.n[i])>.65?z:x),.482*y);
  }
  if(!scene)return b.geo();
  const o=b.send(scene,material,false,true);
  o.layers.set(1);o.name=name;return o;
}

// A graded stone bed under the rim follows the best slope through the
// half-metre terrain cells. The two end gardens slope in opposite directions.
function bed(height,x){
  const dx=(height(x+1.5,1)-height(x-1.5,1))/3;
  const dz=(height(x,3.7)-height(x,-1.7))/5.4;
  let top=-Infinity;
  for(let i=0;i<=12;i++)for(let j=0;j<=22;j++){
    if(i>1&&i<11&&j>1&&j<21)continue;
    const u=i*.25-1.5,v=j*.25-2.75;
    top=Math.max(top,height(x+u,1+v)-u*dx-v*dz);
  }
  return (u,v,h=0)=>V(x+u,top+.213+u*dx+v*dz+h,1+v);
}

function stonework(b,P,R,distant){
  const corners=(w,d,c)=>[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],
    [w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]];
  const ring=(w,d,c,h)=>corners(w,d,c).map(([x,z])=>P(x,z,h));
  const strip=(a,d,c,q=1,t=q,batch=b)=>{
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      batch.quad(a[i],d[i],d[j],a[j],c,q,t,t,q);
    }
  };
  // Splay the shaft to meet the wider old vault, offset from the grid cut.
  // Its lower edge follows the curve of the barrel, not the uphill plane.
  const seat=ring(1.131,2.27,.102,-.124);
  const foot=corners(1.493,2.716,.099).map(([u,v])=>{
    const p=P(u+.164,v+.35);p.y=13.045-.072*v*v;return p;
  });
  // The long walls curve with the arch so the bottom cannot float over it.
  for(let k=0;k<8;k++){
    const next=(k+1)%8,n=k===2||k===6?8:1;
    const point=(a,t)=>a[k].clone().lerp(a[next],t);
    const base=t=>{
      const p=point(foot,t);
      p.y=13.045-.072*(p.z-1.35)**2;
      return p;
    };
    for(let j=0;j<n;j++){
      const a=j/n,d=(j+1)/n;
      const A=base(a),B=base(d),C=point(seat,d),D=point(seat,a);
      const c=col(0x60858a).lerp(col(0x77918a),R()*.36);
      b.quad(A,D,C,B,c,.28,.86,.86,.28);
      distant.quad(A,D,C,B,c,.28,.86,.86,.28);
      const mid=P(0,0,0);
      const step=(a,d,t)=>{
        const p=a.clone().lerp(d,t);
        p.x=mix(p.x,mid.x,.009);p.z=mix(p.z,mid.z,.005);return p;
      };
      for(let l=1;l<=5;l++){
        const h=l/6;
        b.quad(step(A,D,h),step(A,D,h+.006),step(B,C,h+.006),step(B,C,h),0x506768,.49,.7,.7,.49);
      }
    }
  }
  const lower=ring(1.48,2.625,.18,-.81);
  // The distant profile keeps the whole aperture and the same outline.
  // Only the narrow mortar joints and individual bevels are removed.
  const rim=ring(1.533,2.672,.206,-.012),edge=ring(1.105,2.246,.084,-.012);
  strip(seat,edge,0x658989,.83,.83,distant);
  strip(lower,rim,0x81897c,.31,.92,distant);
  strip(rim,edge,0x93a092,1,1,distant);
  const joint=ring(1.48,2.625,.18,-.043);
  strip(lower,joint,0x798373,.31,.86);
  strip(joint,ring(1.131,2.27,.102,-.043),0x42595a);
  strip(ring(1.131,2.27,.102,-.043),seat,0x4b6262);

  // Individually bevelled voussoirs over a recessed, continuous mortar bed.
  const lip=[ring(1.476,2.619,.18,-.175),ring(1.533,2.672,.206,-.142),
    ring(1.533,2.672,.206,-.029),ring(1.502,2.641,.19,0),
    ring(1.138,2.279,.098,0),ring(1.105,2.246,.084,-.033),
    ring(1.105,2.246,.084,-.131),ring(1.144,2.282,.098,-.171)];
  const shades=[.58,.87,1.07,1,.92,.73,.53];
  for(let k=0;k<8;k++){
    const next=(k+1)%8,n=k%2?1:k%4?6:3;
    for(let j=0;j<n;j++){
      const stone=col(0x788d8c).lerp(col(0xb6b8a0),R()*.82);
      const shift=-R()*.009;
      const end=t=>lip.map(g=>{const v=g[k].clone().lerp(g[next],t);v.y+=shift;return v});
      const A=end((j+.008)/n),D=end((j+.992)/n);
      for(let i=0;i<lip.length-1;i++)b.quad(A[i],A[i+1],D[i+1],D[i],stone,shades[i]);
      for(const p of [A,D])b.quad(p[0],p[3],p[4],p[7],stone,.49);
    }
  }
}

function ironwork(b,P,low=false){
  const bar=(x,z,u,v,h,w,d,c)=>b.bar(P(x,z,h),P(u,v,h),w,d,c);
  // Two leaves of an open grate, let into the stone, with a copper spine.
  for(const s of [-1,1]){
    bar(s*1.073,-2.24,s*1.073,2.24,-.089,.088,.082,slate);
    bar(-1.104,2.213*s,1.104,2.213*s,-.089,.087,.082,slate);
    for(let j=1;j<=2;j++)bar(s*j*.36,-2.214,s*j*.36,2.214,-.109,.027,.04,slate);
  }
  for(let i=-6;i<=6;i++){
    const v=i*.32;
    bar(-1.078,v,1.078,v,-.077,i===0?.063:.032,.043,i===0?0x496066:0x344f56);
  }
  bar(0,-2.226,0,2.226,-.067,.066,.054,slate);
  bar(0,-2.226,0,2.226,-.037,.016,.008,bronze);
  if(!low)for(const s of [-1,1])for(const f of [-1,1]){
    bar(s*.36,0,0,f*.32,-.037,.023,.023,bronze);
    const p=P(s*.895,f*2.222,-.046);
    b.pole(p,p.clone().add(V(0,.011)),.022,.022,brass,6);
  }
  b.pole(P(0,0,-.04),P(0,0,-.013),.108,.089,bronze,low?6:12);
  if(!low)b.pole(P(0,0,-.012),P(0,0,-.001),.069,.064,slate,12);
  if(!low)for(const s of [-1,1])for(const t of [-1,1]){
    b.tri(P(0,0,.008),P(s*.061,0,.002),P(0,t*.019,.002),brass);
    b.tri(P(0,0,.008),P(s*.019,0,.002),P(0,t*.061,.002),brass);
  }
  // Low guard rails leave a clear view in both directions from the path.
  const w=1.319,d=2.46;
  for(const x of [-w,w])for(const z of [-d,0,d]){
    const A=h=>P(x,z,h);
    if(low){
      b.pole(A(-.012),A(.556),.052,.034,slate,5,false);
      b.pole(A(.514),A(.592),.057,.025,bronze,5);continue;
    }
    b.pole(A(-.012),A(.051),.092,.073,slate,8);
    b.pole(A(.047),A(.548),.044,.032,slate,8,false);
    b.pole(A(.053),A(.088),.055,.052,bronze,8);
    b.pole(A(.496),A(.563),.057,.052,bronze,8);
    b.pole(A(.56),A(.592),.053,.019,brass,8);
  }
  for(const h of [.244,.523])for(const s of [-1,1]){
    const r=h>.5?.033:.015,c=h>.5?0x937554:0x37525a;
    b.pole(P(-w,s*d,h),P(w,s*d,h),r,r,c,low?4:8,false);
    b.pole(P(s*w,-d,h),P(s*w,d,h),r,r,c,low?4:8,false);
  }
}

function garland(b,P,R,index,distant){
  const greens=[0x4c963a,0x759e37,0x36804d,0x99bd48,0x538e40,0x457b3a];
  const asters=[0xa6bdfe,0xfff3d7,0x8796ed,0xe4dbfd];
  function leaf(p,a,size,fall){
    const d=V(Math.sin(a),fall,Math.cos(a)).multiplyScalar(size);
    const axis=V(Math.cos(a),.086,-Math.sin(a)).multiplyScalar(.53*size);
    const mid=p.clone().addScaledVector(d,.72);
    const tip=p.clone().addScaledVector(d,1.72);tip.y-=size*.39;
    const l=mid.clone().add(axis),r=mid.clone().sub(axis);
    mid.y+=.031;
    const c=greens[Math.floor(R()*greens.length)];
    distant.quad(p,l,tip,r,c,.49,.82,1.14,.76);
    b.tri(p,l,mid,c,.43,.82,1.12).tri(mid,l,tip,c,1.12,.82,1.19)
      .tri(mid,tip,r,c,.81,1.12,.79).tri(p,mid,r,c,.48,.81,.72);
  }
  function flower(p,size,c){
    const t=R()*tau;
    const petal=(a,r,h)=>p.clone().add(V(Math.cos(a),h+.36*Math.sin(a+t),Math.sin(a)).multiplyScalar(size*r));
    distant.quad(petal(t,1.,.31),petal(t+1.57,1.,.31),petal(t+3.14,1.,.31),petal(t+4.71,1.,.31),c);
    for(let k=0;k<5;k++){
      const a=t+tau*k/5;
      b.quad(p,petal(a-.556,.81,.36),petal(a,1.08,.31),petal(a+.556,.81,.37),c,.47,.94,1.26,1);
    }
    b.tri(petal(t,.38,.45),petal(t+2.09,.38,.45),petal(t+4.19,.38,.45),0xffce50);
  }
  for(const side of [-1,1]){
    const f=(index%2?1:-1)*side,z0=(1.79+.37*R())*f;
    for(let k=0;k<4;k++){
      const z=k===3?(R()-.5)*1.7:z0-f*k*.31;
      const upright=k===0||k===3;
      const len=.69+R()*.72;
      let last=P(side*1.547,z,-.553);
      for(let j=0;j<=10;j++){
        const t=j/10,angle=4.*t+R()*.58,reach=1.557-.56*Math.min(1,t*2.9);
        const p=upright
          ?P(side*(1.32+.067*Math.cos(13*t)+.175*Math.max(0,1-4*t)),mix(z,k===3?0:2.46*f,t)+.077*Math.sin(13*t),.034+.597*t)
          :P(side*(reach+.107*t*Math.sin(angle)),z+.173*Math.sin(angle),.035+.107*Math.sin(5.5*t)-len*Math.max(0,t-.264));
        b.pole(last,p,.011,.009,0x4b6431,4,false);
        leaf(p,angle+3.3*j,.07+R()*.082,.06+R()*.41);
        if(j%3===0)leaf(p,angle+3.3*j+2.45,.088+R()*.068,-.11);
        if((upright&&j>4&&j%2===1)||(!upright&&j===2)){
          const a=R()*tau;
          const top=p.clone().add(V(.061*Math.sin(a),.083+.067*R(),.061*Math.cos(a)));
          b.pole(p,top,.005,.003,0x658c3c,4,false);
          flower(top,.038+.019*R(),asters[(index+j+k)%4]);
        }
        last=p;
      }
    }
  }
}

// The two edge strips meet the unmodified terrain exactly at the crest.
// They back the natural moss-covered rocks, filling only the gap above
// the stone portal. The lower contour stays clear of the open arch.
function escarpment(scene,height,mat,x,inward){
  const b=new Batch();
  let prev;
  for(let j=0;j<=25;j++){
    const z=-5+j*.5,y=height(x,z),u=(z-1.35)/1.765;
    const rough=noise(x*.37,z*1.21),h=6.019+1.275*(6.04-.146*u*u);
    const row=[V(x+.08*inward,y-.087,z),V(x,y,z),
      V(x-inward*(.078+rough*.148),y-.12-.19*rough,z),
      V(x-inward*.048,Math.max(h+.02,y-.47-.29*rough),z),V(x+.12*inward,h,z)];
    if(prev){
      const colors=[0x78a342,0x688d3c,0x5c723c,0x586447];
      for(let k=0;k<4;k++){
        b.quad(prev[k],prev[k+1],row[k+1],row[k],colors[k],.91,.61,.67,1.);
      }
    }
    prev=row;
  }
  return finish(scene,b,b.p.length,mat,'长夏隧道 · 洞门草坡');
}

export function makeRoofGardens(scene,ctx,centres){
  const stone=masonry(),beds=[];
  for(const [x,d]of [[96,1],[144,-1]]){
    const o=escarpment(scene,ctx.height,stone,x,d);
    beds.push([o,V(x,15,1)]);
  }
  for(const [i,x] of centres.entries()){
    // A skipped terrain cell is indexed by its far corner. Its actual centre
    // is displaced by half a sample from the axis of the arched bay.
    const P=bed(ctx.height,x-.25),R=rng(5972+i*47),b=new Batch();
    const distant=new Batch();
    stonework(b,P,R,distant);
    const n=b.p.length,m=distant.p.length;
    ironwork(b,P);ironwork(distant,P,true);garland(b,P,R,i,distant);
    const o=finish(scene,b,n,stone,'长夏隧道 · 天井 '+(i+1));
    beds.push([o,P(0,0,-1.2),o.geometry,finish(null,distant,m)]);
  }
  return (cam,s)=>{
    const scale=s?.fast?lensScale(s)**2:0;
    for(const [o,c,full,low] of beds){
      const d=c.distanceToSquared(cam);
      o.visible=d<63*63;
      if(low)o.geometry=d*scale>(o.geometry===low?18**2:21**2)?low:full;
    }
  };
}
