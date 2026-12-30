import {V,UP,col,Blocks,ramp,noise,fbm,tau,rng} from './core.js';
import {tile as packet} from './tiles.js';
import {sanctuary,roofOpening} from './gardenSoil.js';

// Generate vertex buffers and both levels of indices together. No renderer
// calls occur here. Portal ferns and the remote grove share this writer.
export function thicket(bank,seed,label){
 const r=rng(seed),g=new Blocks(),root=[],tissue=[],reduced=[];
 function add(p,N,c,x,t,anchor,kind,flex,light=1){
   let k=g.p.length/3;
   g.add(p,N,c,light);g.st.push(x,t);
   root.push(anchor.x,anchor.y,anchor.z);tissue.push(kind,flex);return k;
 }
 const byCicada=p=>Math.abs(p.y-21.029)<1.08&&Math.abs(p.z+68.3764)<1.08&&Math.abs(p.x+4.369)<1.08;
 function stem(path,w,c,pivot=path[0],flex=0){
   const n=path.length-1,W=V(),N=V();
   const close=byCicada(path[n])||byCicada(path[0]),sides=close?7:3;
   // Thinner tendrils are subpixel at this distance. Bridge their
   // neighbouring pairs on thicker stalks with the same shaded vertices.
   if(w>.009){
    const zero=g.p.length/3;
    for(let i=0;i<n;i+=3){
     const a=zero+sides*i,b=zero+sides*Math.min(i+3,n);
     for(let j=0;j<3;j++){
       const u=Math.floor(j*sides/3),v=Math.floor((j+1)%3*sides/3);
       reduced.push(a+u,b+u,b+v,b+v,a+v,a+u);
     }
    }
   }
   for(let j=0;j<=n;j++){
     let tangent=V().subVectors(path[Math.min(j+1,n)],path[Math.max(j-1,0)]).normalize();
     W.crossVectors(tangent,Math.abs(tangent.x)<.93?V(1):V(0,0,1)).normalize();
     N.crossVectors(W,tangent);let start=g.p.length/3;
     for(let f=0;f<sides;f++){
       const a=tau*f/sides;
       let out=W.clone().multiplyScalar(Math.cos(a)).addScaledVector(N,Math.sin(a));
       add(path[j].clone().addScaledVector(out,w*(1.-.615*j/n)),out,c,0,0,pivot,0,flex*j/n,close?1.18+.452*Math.sin(3*a+j*.173):1);
       if(j){let b=start+f,e=start+(f+1)%sides;g.i.push(b-sides,b,e,e,e-sides,b-sides)}
     }
   }
 }
 function leaf(p,L,axis,length,width,color,kind=1,flex=.35,pivot=p,rootFlex=0){
   L.normalize();
   const W=V().crossVectors(L,axis).normalize();
   const N=V().crossVectors(W,L).normalize();
   const bend=.071+.174*r(),pitch=r()-.5;
   // A close look at the cicada puts individual leaves within a metre of
   // the lens. Fold the two lobes around a rib and grow the blade out of a
   // short petiole, keeping the same wind phase and the same draw call.
   if(kind===1&&byCicada(p)){
     const knee=p.clone().addScaledVector(L,.052*length).addScaledVector(N,.018*length);
     const base=p.clone().addScaledVector(L,.127*length).addScaledVector(N,.034*length);
     stem([p,knee,base],.011*length,0x938f38,pivot,0);
     const b=g.p.length/3;
     const levels=[0,.082,.16,.236,.32,.384,.48,.557,.643,.732,.836,.926,1];
     for(let i=0;i<levels.length;i++){
       const v=levels[i],u=v*.873;
       const span=.025+4.18*v*(1-v)+.343*Math.exp(-((v-.238)**2)*111)+.135*Math.exp(-((v-.618)**2)*147);
       for(let j=-2;j<=2;j++){
          const x=span*j*.5;
          const arch=.075*Math.sin(Math.PI*v)-bend*u*u-.061*Math.abs(x)+.041*x*x+.13*x*v*pitch+
            .0083*x*x*Math.sin(23*v+pitch*8)+.0097*x*Math.sin(11*v);
          const point=base.clone().addScaledVector(L,length*(u-.048*x*x*(1-v)))
           .addScaledVector(W,width*(x+.43*pitch*u*u))
           .addScaledVector(N,length*arch);
          const n=N.clone().addScaledVector(W,.226*Math.sign(x)-.178*x-.46*v*pitch)
           .addScaledVector(L,.378*v-.165*Math.cos(Math.PI*v)+.076*x*x*Math.cos(v*23)).normalize();
          const k=add(point,n,color,x,v,pivot,kind,rootFlex+flex*v,.61+.375*v+.07*x);
          if(i&&j!==-2)g.i.push(k-6,k-5,k-1,k-1,k-5,k);
       }
     }
     reduced.push(b+2,b+20,b+24,b+24,b+20,b+62);
     return;
   }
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
   // Bend the twin runners outwards around the resin scar.
   const twig=path.some(byCicada);
   if(twig)for(const q of path)if(byCicada(q)){
     const x=q.x+4.369,y=q.y-21.029,z=q.z+68.3764;
     const u=.7664*x-.6423*z,f=ramp(.682,.251,Math.hypot(x,z))*ramp(.757,.221,Math.abs(y));
     const shift=f*(Math.sign(u)*.053+.011*Math.sin(17*y));
     const push=f*(.022-.44*shift*Math.sign(u)*Math.abs(u)+.006*Math.sin(13*y));
     q.x+=.7664*shift+.6423*push;
     q.z+=.7664*push-.6423*shift;
   }
   stem(path,(twig?.0084:.013)*size,twig?0x997839:0x6d6737);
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
        if(twig&&byCicada(o)){
           const tan=(o.x+4.369)*.7664-(o.z+68.3764)*.6423;
           const forward=L.x*.6423+L.z*.7664;
           if(forward<.12){
             L.addScaledVector(V(.6423,0,.7664),.21-forward);
             N.addScaledVector(V(.6423,0,.7664),.61-forward);
           }
           const inward=(L.x*.7664-L.z*.6423)*Math.sign(tan)<0;
           if(inward&&Math.abs(tan)<.23&&Math.abs(o.y-21.029)<.32){length*=.672;width*=.551}
        }
        leaf(o,L,N,length,width,color,1,.274+.28*t);
      }
   }
 }
 // Thin tiered polypores grow straight out of the visible bark. A narrow
 // ivory edge and concentric ochre band catch the light from underneath.
 function bracket(p,d,span,phase){
   const X=V(-d.z,0,d.x),sides=Math.abs(p.x)<7&&p.z< -54?24:12;
   const palette=[0x673929,0xae5c31,0xd69547,0xffdf91,0xe3b97b,0xb38258].map(col);
   const start=g.p.length/3;
   for(let i=0;i<=sides;i++){
      const a=i*2.397/sides-1.198;
      const L=d.clone().multiplyScalar(Math.cos(a)).addScaledVector(X,Math.sin(a)*1.132);
      const edge=.862+.071*Math.sin(phase+a*7.)+.031*Math.sin(17.*a)+.018*Math.sin(a*29.+phase);
      for(const [j,x,y] of [[0,0,.076],[1,.46,.147],[2,.904,.065],[3,1.,.037],[4,.966,-.031],[5,.0,-.187]]){
         const P=p.clone().addScaledVector(L,span*x*edge).addScaledVector(UP,span*(y+.081*x*Math.sin(a*3.+phase)));
         const N=UP.clone().multiplyScalar(j<3?.94:j<4?.3:-1).addScaledVector(L,j===3?.86:.316).normalize();
         const v=add(P,N,palette[j],a,x,p,-1,0,.93+.091*Math.cos(12*a));
         if(i&&j){
           if(j>1)g.i.push(v-7,v-1,v);
           if(j<5)g.i.push(v-7,v,v-6);
         }
      }
   }
   for(let i=0;i<sides;i+=2)reduced.push(start,start+6*i+3,start+6*i+15);
 }
 function finish(range){
   if(!g.i.length)return;
   const data=packet(g);
   const low=new data.index.constructor(reduced);
   bank.push({data,root:new Float32Array(root),grain:new Float32Array(tissue),low,label,range});
 }
 return {r,leaf,fern,spray,liana,bracket,finish};
}

function glade(bank,ctx){
 const {r,spray,fern,liana,finish}=thicket(bank,2019,'樟树 · 蕨谷');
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

export function woodland(ctx,site,trees,hooks){
 const bank=[],boulders=[];
 glade(bank,ctx);
 const r=rng(540705),thickets=new Map(),hues=[0x195e47,0x4d8c37,0x61a724,0x2e864a,0x3f8737].map(col);
 function tile(x,z){
    const key=Math.floor((x+6)/12)*41+Math.floor(z/14);
    if(!thickets.has(key))thickets.set(key,thicket(bank,key+614218,'常绿林 · '+key));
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
      const rad=size*(.339+.292*r());
      boulders.push([i%6,x,base.y-.021-rad*.087,z,rad,rad*(1.021+.976*r()),.284*(r()-.5),r()*tau,.33*(r()-.5)]);
      stones++;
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
 // Rock ferns on the upper surfaces, ivy breaking the dark underside.
 // The anchor points are actual branch forks so the plants never hover.
 // Leaves alternate along real side twigs, under the coarser canopy.
 const caps=rng(88115);
 for(const [a,knee,end] of hooks.shoots){
   const b=tile(a.x,a.z),L=end.clone().sub(a).normalize();
   const X=V().crossVectors(UP,L).normalize();
   for(let i=0;i<11;i++){
      const hand=i%2?-1:1,f=i/10;
      const p=f<.4?a.clone().lerp(knee,f/.4):knee.clone().lerp(end,(f-.4)/.6);
      const d=L.clone().multiplyScalar(.38+.81*f).addScaledVector(X,hand*(.63+.41*caps())).addScaledVector(UP,.076-.56*caps());
      const w=(.14+caps()*.128)*(1.-.254*f);
      const color=hues[Math.floor(caps()*hues.length)].clone().lerp(col(0xa3c23b),f*.29);
      b.leaf(p,d,UP,w,w*(.196+.135*caps()),color,3,.714);
   }
 }
 for(const [x,z,H,R,forest,shaft] of trees){
   if(!forest||H<6.8||(Math.abs(x)>11&&x<90)||caps()<.41)continue;
   const b=tile(x,z);
   const start=.107+.151*caps(),angle=(x>0?2.39:.779)+caps()-.5;
   const n=3+Math.floor(4*caps());
   for(let j=0;j<n;j++){
      const phi=angle+.751*Math.sin(2.1*j)+.12*j;
      const f=start+j*.011,rad=V(Math.cos(phi),0,Math.sin(phi));
      const p=shaft.getPoint(f).addScaledVector(rad,R*(1.078-1.014*f));
      const w=.113+.176*caps();
      // Keep the sunny strip clear of shelves and maintain the same random
      // sequence for the other trees. The cicada needs room to take off.
      if(Math.hypot(p.x+4.369,p.z+68.3764)<w+.48&&Math.abs(p.y-21.029)<.606)continue;
      b.bracket(p,rad,w,j);
   }
 }
 const k=rng(845166);
 for(const group of hooks){
   for(const p of group){
      const b=tile(p.x,p.z),sign=Math.sign(p.x),a=k()*tau;
      const s=V(Math.cos(a),.791,Math.sin(a)).normalize();
      b.spray(p,s,.27+.19*k(),12);
      if(k()>.657)b.fern(p,.37+.493*k(),4,s);
      const count=4+Math.floor(k()*9),line=[];
      for(let i=0;i<count;i++)line.push(p.clone().add(V(.074*Math.sin(a+i*.691),-.113*i,.052*Math.cos(i*.41+a)+.009*i)));
      b.liana(line,.686+k()*.427,.736+.315*k());
   }
 }
 // The track narrows and widens through patches of sorrel and young grass.
 // Loose islands of growth avoid the mown edge along the main forest road.
 for(let j=0;j<1611;j++){
   const x=(k()-.5)*7.4,z=-52.9-k()*59.79;
   const d=ctx.pathDist(x,z);
   if(d<1.174||d>2.492||sanctuary(x,z,.11))continue;
   const energy=noise(x*.87,z*.994);
   if(energy<.227||k()>.21+.72*energy)continue;
   const b=tile(x,z),s=.052+ramp(1.09,2.41,d)*(.114+.247*k());
   const p=V(x,ctx.height(x,z)-.025,z);
   if(j%4===0){b.spray(p,UP,s*.836,9);continue}
   const hue=hues[Math.floor(k()*hues.length)].clone().multiplyScalar(.831+.571*k());
   for(let t=0;t<10;t++){
      const a=t*2.4+.51*k();
      const L=V(Math.cos(a),.346+k()*1.328,Math.sin(a));
      const w=s*(.626+.619*k());
      b.leaf(p,L,UP,w,w*(.046+.048*k()),hue,2,.329);
   }
 }
 // The first wind of the afternoon leaves a few old ochre leaves
 // caught along the uneven shoulder of the path.
 const faded=[0xb4a45b,0xa7743e,0x657f37,0x8d924a,0xcaa548,0xd5b971].map(col);
 for(let j=0;j<1157;j++){
    const x=6.*(k()-.5),z=-51.3-k()*60.72;
    const d=ctx.pathDist(x,z);
    if(d>1.74||d<.716&&k()<.829||noise(x*2,z*1.74)<.402)continue;
    const b=tile(x,z),a=tau*k(),length=.07+.115*k(),D=V(Math.cos(a),.111,Math.sin(a));
    const h=ctx.height(x,z),rise=ctx.height(x+D.x*length,z+D.z*length)-h;
    D.y+=rise/length;
    b.leaf(V(x,h+.012,z),D,UP,length,length*.24,faded[j%faded.length],2,.034);
 }
 for(const patch of thickets.values())patch.finish(31);
 return {bank,boulders};
}
