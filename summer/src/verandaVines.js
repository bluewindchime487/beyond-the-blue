import * as T from 'three';
import {V,UP,rng,col,paint,tau,mix} from './core.js';
import {Craft} from './festivalCraft.js';
const pi=Math.PI,sin=Math.sin,cos=Math.cos;
const hues=[0x256f3b,0x5e962c,0x2e7a31,0x77ad37,0x49872d,0x83ac33,0x1e6e4c];
function green(g,rd){
  // Each leaf is folded along its midrib. The two lobes sit behind the
  // petiole, so the unmistakable heart shape survives backlighting.
  function leaf(p,L,a,tilt,hue,lean=0){
    const along=V(cos(a)*cos(tilt),sin(tilt),sin(a)*cos(tilt));
    const across=V(-sin(a),0,cos(a)).applyAxisAngle(along,lean);
    const up=V().crossVectors(across,along);
    const A=(u,v,t)=>p.clone().addScaledVector(along,u*L).addScaledVector(across,v*L).addScaledVector(up,L*t);
    // Leaf-local texture coordinates follow the folded midrib, leaving
    // other shapes in this batch unmarked.
    while(g.st.length<g.p.length/3*2)g.st.push(-1,0);
    const mid=A(.38,0,.123),tip=A(1,0,-.147);
    for(let s of [-1,1]){
      const l=A(-.082,s*.21,.058),m=A(-.033,s*.337,.045);
      const q=A(.174,s*.418,.033),r=A(.521,s*.348,-.034),v=A(.784,s*.162,-.129);
      const color=s===1?paint(hue,1.109):hue;
      const start=g.p.length/3;
      const controls=[[p,0,0,.627],[l,-.082,.21,.827],[m,-.033,.337,.924],[q,.174,.418,.943],
        [r,.521,.348,1.017],[v,.784,.162,1.105],[tip,1,0,1.131],[mid,.38,0,1.215]];
      for(const [pos,U,t,c]of controls){
        const n=up.clone().addScaledVector(across,s*t*1.23).addScaledVector(along,.39*U-.2).normalize();
        g.add(pos,n,color,c);g.st.push(1.+U,t);
      }
      for(const i of [0,1,2,0,2,3,0,3,7,7,3,4,7,4,5,7,5,6])g.i.push(start+i);
    }
  }
  function opening(p,L,a,tilt,c){
    const axis=V(cos(a)*cos(tilt),sin(tilt),sin(a)*cos(tilt));
    const right=V(-sin(a),0,cos(a)),norm=V().crossVectors(right,axis);
    const light=col(c).lerp(col(0xfff6e2),.672);
    const lip=col(c).lerp(col(0xffffff),.232);
    const seed=rd()*tau;
    // A five-pointed white star radiates from the yellow throat through
    // pleats in the corolla. Each corolla is an open, continuous funnel.
    const profile=[[0,.053,0x78a334],[.462,.116,0xffeeb4],[.61,.177,0xfffced],[.831,.564,c],[.851,.69,c]];
    let prev,prevColor;
    for(let j=0;j<profile.length;j++){
      const [h,r,b]=profile[j],ring=[],colors=[];
      for(let i=0;i<20;i++){
        const u=tau*i/20;
        const dr=1.-.066*cos(5*u)-.038*cos(10*u);
        const z=h+.082*cos(5*u+.35*seed)*r+.034*sin(2*u+seed);
        const v=p.clone().addScaledVector(axis,z*L).addScaledVector(right,dr*r*L*cos(u)).addScaledVector(norm,dr*r*L*sin(u));
        ring.push(v);
        colors.push((j>=3&&!(i%4))?(j===3?light:lip):col(b).multiplyScalar(.934+.1*sin(i*3.+seed)));
      }
      if(j){
        const first=g.p.length/3;
        for(let i=0;i<20;i++){
          let d=i*tau/20;
          const n=axis.clone().multiplyScalar(.36+j*.16).addScaledVector(right,-cos(d)*(1.-.172*j)).addScaledVector(norm,-sin(d)*(1.-.172*j)).normalize();
          g.add(prev[i],n,prevColor[i],.921);g.add(ring[i],n,colors[i],1.11);
          const k=first+i*2,l=first+((i+1)%20)*2;
          g.i.push(k,k+1,l,l,l+1,k+1);
        }
      }
      prev=ring;prevColor=colors;
    }
    const anther=p.clone().addScaledVector(axis,L*.644);
    g.ball(anther.x,anther.y,anther.z,L*.071,L*.069,L*.081,0xffbe54,6,4);
  }
  return {leaf,opening};
}
export function bindweed(A,G){
  const vine=new Craft(),canopy=new Craft(),petals=new Craft(),cord=new Craft();
  const rd=rng(479),{leaf}=green(canopy,rd),{leaf:small,opening}=green(petals,rd);
  function shade(){return paint(hues[Math.floor(rd()*hues.length)],.846+.32*rd())}
  function color(){return [0x4a61f8,0x5684ff,0x7161d3,0xed548d,0x9184ff,0xc5dcff,0x267ff4][Math.floor(rd()*7)]}
  function runner(path,size,flowers=true,rare=.144){
    vine.wire(path,.012*size,0x477033,5);
    for(let i=0;i<path.length;i++){
      const p=path[i],a=i*2.399+rd()*.594;
      const q=p.clone().addScaledVector(V(cos(a),-.481+rd()*.726,sin(a)),size*(.06+.124*rd()));
      const h=size*(.154+.142*rd());
      vine.pole(p,q,.004,.003,0x82a439,4,false);
      leaf(q,h,a,-.76+.947*rd(),shade(),rd()*1.71-.85);
      if(rd()<.39)small(p,h*.77,a+pi,-.946+.967*rd(),shade(),.38);
      if(flowers&&rd()<rare){
        const f=a+(rd()-.5);
        opening(q,.083*size+rd()*.056,f,-.462+.845*rd(),color());
      }
    }
  }
  // The root climbs the support, forks at the beam, wanders over the
  // lattice and drops long tendrils into the shaded space below it.
  for(let x of [-3.8,3.8])for(let z of [-2.35,2.35]){
    const stem=Array.from({length:34},(_,i)=>{
      let a=i*.789+x+z;return V(x+cos(a)*.192,i*.086+.072,z+sin(a)*.192);
    });
    runner(stem,1.036,true,.12);
    for(let j=0;j<8;j++){
      const a=j*2.39;
      leaf(V(x+.172*cos(a),.149,z+.172*sin(a)),.248+rd()*.177,a,-.073+rd()*.611,shade());
    }
    for(let j=0;j<2;j++){
      const w=rd()*tau;
      const path=Array.from({length:18},(_,i)=>V(x+sin(w+i*.56)*.218,
        2.786-.064*i+.063*cos(i*.66),z-Math.sign(z)*(.082*i+.187*j)));
      runner(path,.681,true,.129);
    }
  }
  for(let s of [-1,1]){
    for(let j=0;j<2;j++){
      runner(Array.from({length:47},(_,i)=>V((i-23)*.18,2.883+.158*sin(i*.777+s+j*2.34),
        s*(2.29+.237*j)+.206*sin(i*.474+j))),1.067,j===0,.147);
      runner(Array.from({length:32},(_,i)=>V(s*3.823+.133*cos(i*.791+s+j*3.),
        2.784+.159*sin(i*.568+j*2.114),.163*(i-16))),.988,j===1,.169);
    }
  }
  for(let j=0;j<11;j++){
    const x=(j-5)*.748;
    const path=Array.from({length:20},(_,i)=>V(x+.244*sin(i*.627+j*5.71),3.07+.067*sin(j+i*.91),
      (i-10)*.229));
    runner(path,.846+rd()*.388,false);
  }
  // Lower runners curve over the outer bell strings instead of draping
  // over their paper vanes.
  for(const [x,z,r,yaw]of [[-3.7,-1.24,.78,0],[-2.62,-1.29,.53,0],[.53,-1.31,.77,0],[2.701,-1.46,.714,0],[3.543,-.237,.524,pi/2],[3.739,1.416,.826,pi/2],[-1.763,1.894,.795,0],[2.778,2.012,.811,0],[1.37,-2.431,.91,0]]){
    const d=rd()*tau,cnt=13;
    const path=Array.from({length:cnt},(_,i)=>{
      const t=i/(cnt-1),u=(t-.5)*1.368;
      return V(x+u*cos(yaw)+.123*sin(i*.877+d),2.947-r*(.49*sin(t*pi)+.182*cos(i*.86)),
        z+u*sin(yaw)+.067*cos(i*.859+d));
    });
    runner(path,.781,true,.217);
    const p=path[8];
    const tendril=Array.from({length:42},(_,i)=>V(p.x+.05*sin(i*.473),p.y-.009*i,p.z+.05*cos(i*.473)));
    cord.wire(tendril,.003,0x7baa36,4);
    for(let j=1;j<4;j++)small(tendril[j*9],.154,j*2.35+x,-.996,shade(),.156);
  }
  A.batch(G.main,vine,'base',false);A.batch(G.main,canopy,'leaves',true);
  A.batch(G.close,petals,'leaves',false);A.batch(G.close,cord,'leaves',false);
}

export function pondFlora(A,W){
  const plants=new Craft(),b=new Craft(),rd=rng(471),{leaf,opening}=green(b,rd);
  function fern(p,a,L,h){
    const across=V(-sin(a),0,cos(a)),along=V(cos(a),0,sin(a));
    const stem=Array.from({length:11},(_,i)=>{
      const k=i/10;
      return p.clone().addScaledVector(UP,h*(1.38*sin(1.84*k)-.63*k*k)).addScaledVector(along,k*k*L);
    });
    plants.wire(stem,.0032,0x739a2e,4);
    for(let i=2;i<10;i++){
      const y=stem[i],u=i/10,w=(.066+.056*sin(u*pi))*(1-.76*u*u);
      const forward=stem[i+1].clone().sub(y).normalize();
      for(let s of [-1,1]){
        const k=paint(hues[Math.floor(rd()*hues.length)],.83+.421*rd());
        const d=y.clone().addScaledVector(across,s*w).addScaledVector(forward,.683*w);d.y+=.052*(1.-u);
        const m=y.clone().lerp(d,.417).addScaledVector(forward,-.017);
        const f=y.clone().lerp(d,.416).addScaledVector(forward,.019);f.y+=.016;
        plants.tri(y,m,d,k,.52,.86,1).tri(y,d,f,k,.72,1.226,1.173);
      }
    }
  }
  for(let j=0;j<9;j++){
    const a=[1.152,1.88,2.49,2.822,3.018,3.726,4.917,.323,.62][j];
    const x=.946*cos(a),z=.946*sin(a);
    let r=(j===2||j===3||j===8)?1:.672;
    for(let k=0;k<5;k++)fern(V(x,.035,z),a+(rd()-.5)*2.87,
      (.253+rd()*.141)*r,(.312+rd()*.307)*r);
    for(let k=0;k<16;k++){
      const angle=a+(rd()-.5)*1.34;
      const p=V((.92+.24*rd())*cos(angle),.009,(.925+.221*rd())*sin(angle));
      leaf(p,.13+rd()*.217,angle+.98*(rd()-.5),rd()*1.236,paint(hues[k%7],.814+.337*rd()));
    }
    if(j===1||j===4||j===8){
      const path=Array.from({length:17},(_,i)=>V(x+.061*sin(i*.822),.042+i*.04,z+.059*cos(i*1.034)));
      for(let i=0;i<path.length;i++){
        const u=i*2.39;
        leaf(path[i],.095+rd()*.067,u,-.375+.86*rd(),hues[i%7],.31);
        if(i===15||i===11||i===12)opening(path[i],.089,u,.539,i===15?0xcddfff:0x4f7dfb);
      }
      b.wire(path,.006,0x657c36,5);
    }
  }
  A.batch(W.close,plants,'leaves',false);A.batch(W.mid,b,'leaves',true);
}
