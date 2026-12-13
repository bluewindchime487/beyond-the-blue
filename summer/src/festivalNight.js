import * as T from 'three';
import {V, tau, rng, col, mix, ramp} from './core.js';
import {motion,filament,star,cloudVertex,cloudFragment} from './festivalFire.js';

const palette={
  honey:0xffb33e,shell:0xffdc91,white:0xfff4de,brass:0xff6d20,red:0xff1528,
  rose:0xff2059,plum:0xff6ac7,ice:0x64eaff,jade:0x16ffa8,marine:0x2456ff,
  mauve:0xa348ff,lilac:0xc7baff,teal:0x00c5db
};
const tint=key=>col(palette[key]);
const honey=tint('honey'),frost=tint('white'),shell=tint('shell');
const pier=V(-49,3.66,18.4),front=V(-78,32,119).sub(pier).normalize();
const right=V().crossVectors(front,V(0,1)).normalize(),up=V().crossVectors(right,front);
const sea=V(front.x,0,front.z).normalize();
const scale=2*Math.tan(31*Math.PI/180);
// The score locates the different planes relative to the end of the pier.
// The resulting formations are fixed in world space, including when the
// audience is on the train, on the cliff or looking down from the air.
function skyPoint(u,v,depth){
  return pier.clone().addScaledVector(front,depth)
    .addScaledVector(right,u*scale*16/9*depth).addScaledVector(up,(.5-v)*scale*depth);
}
// Beat, lateral and vertical placement, span, distance, shape and colour.
// The rising lines follow the original cue track. The little floating
// constellations and the last shower of gold are deliberately silent.
const curtain=[
 [1.72,  .00,.323,.326,114,'chrys','rose','honey','ice'],
 [3.43,-.225,.338,.180,104,'ring','ice','mauve','rose'],
 [3.82, .208,.314,.231,117,'peony','marine','plum','honey'],
 [5.04,-.027,.323,.336,125,'willow','honey','rose','white'],
 [5.96,-.362,.358,.134,101,'chrys','jade','ice','shell'],
 [6.25, .351,.356,.159,108,'chrys','plum','lilac','honey'],
 [7.12, .145,.285,.201,114,'ring','mauve','rose','honey'],
 [7.55,-.160,.326,.227,101,'peony','marine','jade','ice'],
 [8.52, .005,.287,.268,120,'chrys','red','ice','honey'],
 [9.36,-.253,.304,.221,103,'willow','shell','rose','honey'],
 [9.47, .263,.299,.227,116,'willow','honey','jade','ice'],
 [10.29,.000,.388,.165, 99,'ring','rose','shell','jade'],
 [11.31,-.356,.241,.172,116,'chrys','red','plum','honey'],
 [11.63, .379,.223,.179,123,'peony','marine','jade','shell'],
 [12.52,-.23,.336,.233,109,'peony','marine','ice','rose'],
 [12.77,.234,.327,.239,112,'chrys','rose','plum','ice'],
 [13.07,.000,.325,.353,123,'willow','honey','brass','white'],
 [13.54,.000,.325,.182,109,'peony','rose','ice','honey'],
 [13.83,-.367,.328,.149,108,'ring','jade','ice','honey'],
 [13.91,.388,.287,.15,109,'ring','mauve','rose','shell'],
 [14.11,-.227,.228,.184,120,'bokeh','rose','honey','plum'],
 [14.18, .226,.239,.183,122,'bokeh','teal','lilac','shell'],
 [14.72,-.315,.416,.152, 99,'bokeh','marine','jade','honey'],
 [14.81, .322,.416,.154,103,'bokeh','rose','honey','shell'],
 [15.08,.000,.325,.203,103,'coda','rose','shell','ice'],
 [15.42,-.187,.410,.147, 97,'coda','shell','rose','white'],
 [15.49, .190,.416,.146,102,'coda','honey','ice','white']
];
const ordinary=[
 [1.51, .007,.324,.275,116,'chrys','rose','honey','ice'],
 [3.06,-.205,.319,.167,103,'ring','ice','rose','honey'],
 [3.54, .224,.288,.219,117,'chrys','lilac','jade','rose'],
 [5.78,-.014,.315,.305,118,'willow','honey','plum','white'],
 [8.64,-.193,.349,.229,112,'peony','marine','plum','honey'],
 [9.28, .229,.330,.211,116,'peony','red','honey','ice'],
 [10.79,.040,.327,.192,104,'ring','jade','plum','honey'],
 [12.24,-.03,.303,.269,124,'chrys','mauve','rose','honey'],
 [14.47,-.239,.326,.203,108,'willow','shell','ice','rose'],
 [14.82, .226,.295,.238,119,'willow','shell','jade','white'],
 [17.15,.000,.307,.245,115,'ring','rose','ice','honey'],
 [19.38,-.163,.302,.207,106,'chrys','red','white','jade'],
 [20.48, .218,.344,.206,117,'peony','jade','marine','honey'],
 [21.04,-.014,.309,.284,117,'willow','shell','plum','white'],
 [24.15,-.111,.306,.233,110,'peony','marine','rose','ice'],
 [25.03, .155,.288,.243,124,'chrys','rose','jade','shell']
];
const loop=27.8;

// Store each phrase in two interleaved streams. The spark-only stream
// needs just a billboard. The others also share a tapered ribbon mesh.
const stride=20;
function phrase(cue,origin,r,outer,inner,id,loud=false,gain=1){
  const random=rng(843+id*172371);
  const groups=[],halos=[];
  function group(){
    const batch={start:Infinity,end:-Infinity,lines:[],stars:[]};
    groups.push(batch);
    return (p,delay,drift,life,tail,g,power,a,b,dust,width,phase=random()*tau)=>{
      (tail?batch.lines:batch.stars).push(p.x,p.y,p.z,delay,drift.x,drift.y,drift.z,phase,
        life,tail,g,power,a.r,a.g,a.b,dust,b.r,b.g,b.b,width);
      batch.start=Math.min(batch.start,delay);batch.end=Math.max(batch.end,delay+life);
    };
  }
  function glow(p,time,size,face,heart,gain){
    halos.push([p,time,size,face,heart,gain]);
  }
  glow(origin,0,r,outer,inner,gain);
  function finish(){
    for(const g of groups){
       g.lines=new Float32Array(g.lines);g.stars=new Float32Array(g.stars);
    }
    const begin=Math.min(...groups.map(g=>g.start));
    const end=Math.max(r<0?1.68:4.66,...groups.map(g=>g.end));
    return {cue,origin,r,id,groups,halos,begin,end,loud};
  }
  return {random,group,glow,finish};
}

function flower(spec,id){
  const [cue,x,y,size,depth,kind,key1,key2,key3]=spec;
  const r=size*scale*depth,p=skyPoint(x,y,depth);
  const outer=tint(key1),inner=tint(key2),gem=tint(key3);
  const willow=kind==='willow',ring=kind==='ring',peony=kind==='peony';
  const coda=kind==='coda',silent=kind==='bokeh'||coda;
  const {random,group,glow,finish}=phrase(cue,p,r,outer,inner,id,!silent,silent?.75:1.);
  const color=(a,b,t)=>a.clone().lerp(b,t);
  const sight=p.clone().sub(pier).multiplyScalar(1/depth);
  function sphere(angle,height,flat=1){
    const radius=Math.sqrt(1-height*height);
    return right.clone().multiplyScalar(radius*Math.cos(angle)).addScaledVector(up,height)
      .addScaledVector(sight,radius*Math.sin(angle)*flat);
  }
  function circle(a,slope=.079){
    return right.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
      .addScaledVector(sight,slope*Math.sin(2*a+.23));
  }
  if(!silent){
    const rise=group(),travel=.92+p.y*.0128;
    const foot=V(p.x+random()*10-5,.34,p.z+random()*6-3);
    const arc=p.clone().sub(foot);
    rise(foot,-travel,arc,travel,.64,-1,2.53,honey,frost,.33,.49);
    for(let i=0;i<71;i++){
       const k=.027+.94*i/71,at=foot.clone().addScaledVector(arc,k*(1.55-.55*k));
       rise(at,-(1.-k)*travel,V((random()-.5)*1.4,.2+random()*.94,random()-.5),
         .3+.58*random(),i%3?0:.22,3.4,1.59,honey,outer,.82,.12+.178*random());
    }
  }
  const draw=group(),trail=group(),late=group();
  const density=Math.floor(58+r*4.58);
  // The gold folds slowly over itself. Small, short-lived stars detach
  // from the longer strands and descend through their curved paths.
  function drape(count,radius,top,tip){
    const layers=Math.round(Math.sqrt(count)/2);
    for(let i=0;i<count;i++){
      const h=2*((i%layers)+random()*.89)/layers-1;
      const angle=i*2.3999632297+random()*.068;
      const d=sphere(angle,h,.72);
      d.y+=.26-.313*h;
      d.multiplyScalar(radius*(.775+random()*.268));
      const g=3.96+random()*1.02,life=3.78+1.58*random();
      const delay=.08*random(),phase=random()*tau;
      const a=color(top,honey,random()*.36),b=color(tip,shell,random()*.27);
      draw(p,delay,d,life,2.25+random()*1.57,g,1.55+1.27*random(),a,b,.78,.204+.14*random(),phase);
      const n=4+Math.floor(random()*4);
      for(let j=0;j<n;j++){
        const t=.46+(j+random())*2.73/n;
        const drop=p.clone().addScaledVector(d,1.-Math.exp(-1.48*t));
        drop.x+=.162*t*t; drop.y-=.5*g*t*t;
        const delta=d.clone().multiplyScalar(.46*Math.exp(-1.48*t));
        delta.x+=(random()-.46)*1.36;
        delta.y+=.23-g*t*.32;
        const birth=delay+t;
        (t<1.82?trail:late)(drop,birth,delta,.52+random()*.89,0,3.35,
            1.12+random()*1.68,b,j%5?shell:frost,.88,.108+.115*random());
      }
    }
  }
  function bloom(n,radius,style,start,end,bright,when=0){
    for(let j=0;j<n;j++){
      const h=2*(j+random())/n-1;
      const a=j*2.3999632297+random()*.097;
      const d=sphere(a,h,.69);
      let drag=3.36+random()*1.01,life=2.12+random()*.82;
      let tail=.426+random()*.758,width=.236+random()*.101;
      let sparkle=.35+.57*random(),power=bright*(.7+.61*random());
      let span=.939+.099*random(),delay=.066*random();
      if(style==='circle'){
         d.copy(circle(tau*j/n+.121));
         span=1.+.009*random();tail=.21+.14*random();
         life=2.06+.27*random();drag=2.61;width=.381;delay=.011*random();
      }else if(style==='peony'){
         tail=.249+.449*random();span=.869+random()*.161;
         sparkle=.77;life=1.94+random()*.81;width=.262+random()*.143;
      }else if(style==='mist'){
         span=.23+.83*random();tail=0;sparkle=1.;life=1.55+random()*1.4;
         drag=3.73;width=.14+.131*random();delay=.06+random()*.32;
      }else if(style==='bouquet'){
         span=.71+.36*random();tail=1.07+random();
         sparkle=.9;life=2.35+random()*.91;width=.18+.16*random();
      }
      const c=color(start,frost,.08*random()*random());
      draw(p,when+delay,d.multiplyScalar(radius*span),life,tail,drag,power,c,end,sparkle,width);
    }
  }
  // A broken circle of warm pinpoints opens into distinct little flowers.
  function satellites(count,radius,time,a,b){
    for(let k=0;k<count;k++){
       const angle=(k+.31)*tau/count+.16*random();
       const n=circle(angle,.17).multiplyScalar(radius*(.91+random()*.13));
       const t=time+random()*.34;
       const offset=p.clone().addScaledVector(n,1.-Math.exp(-1.48*t));
       offset.y-=1.54*t*t;
       draw(p,0,n,t,.66,3.08,2.18,honey,b,.5,.323);
       glow(offset,t,.134*r,a,b,.41);
       const wind=n.clone().multiplyScalar(.83*Math.exp(-1.48*t));
       wind.y-=2.31*t;
       for(let i=0;i<27;i++){
          const delta=sphere(i*2.3999632297,(i+random())*2/27-1,.8)
            .multiplyScalar(r*(.065+random()*.118)).add(wind);
          trail(offset,t,delta,.96+random()*.87,i%4?.382:0,3.8,
             1.68+random()*1.42,i%6?a:frost,b,.72,.143+.123*random());
       }
    }
  }
  if(ring){
    bloom(68,r,'circle',outer,outer,2.94);
    bloom(47,.819*r,'circle',inner,inner,2.52,.072);
    bloom(86,.56*r,'chrys',gem,honey,1.82,.14);
    bloom(110,.923*r,'mist',outer,inner,1.79);
  }else if(willow){
    drape(Math.floor(density*1.13),r,outer,shell);
    drape(Math.floor(density*.54),r*.671,inner,honey);
    bloom(113,r*.36,'peony',gem,inner,1.96,.14);
    bloom(density,r*.96,'mist',shell,honey,2.33);
    if(size>.29)satellites(11,r*.85,1.27,shell,honey);
  }else if(coda){
    bloom(density,r,'bouquet',outer,shell,1.99);
    bloom(74,.638*r,'peony',inner,shell,2.09,.162);
    bloom(density,r,'mist',honey,frost,2.19);
    satellites(8,r*.96,1.02,shell,honey);
    // The last three flowers shed suspended stars after the strong final beat.
    for(let i=0;i<237;i++){
       const t=1.48+random()*.61;
       const drift=sphere(i*2.3999632297,random()*2-1,.72).multiplyScalar(r*(.32+.65*random()));
       const at=p.clone().addScaledVector(drift,1.-Math.exp(-1.48*t));
       at.y-=1.95*t*t;
       drift.multiplyScalar(.19);drift.y-=2.;
       late(at,t,drift,.88+random()*1.44,0,2.94,1.4+random()*1.41,
         i%6?honey:frost,i%2?shell:honey,.94,.119+random()*.138);
    }
  }else{
    bloom(density,r,peony?'peony':'chrys',outer,outer,peony?2.86:2.34);
    bloom(Math.floor(density*.57),r*.68,'chrys',inner,inner,2.11,.082);
    bloom(Math.floor(density*.39),r*.421,'peony',gem,gem,2.24,.166);
    bloom(Math.round(density*1.31),r,'mist',honey,outer,2.32);
    if(size>.216||silent)satellites(size>.26?13:9,r*1.035,peony?.88:1.12,inner,gem);
    else bloom(49,.953*r,'circle',outer,inner,2.02,.15);
  }
  bloom(44,r*.257,'peony',frost,honey,1.81,.213);
  return finish();
}

// The low fans sweep alternately across two stretches of water. Their
// near tier sits in front of the railway, with a longer reflection from
// the back tier. All of these ribbons are visible to the water camera.
function fan(cue,x,depth,height,key,id,wide=1){
  const p=pier.clone().addScaledVector(sea,depth).addScaledVector(right,x*scale*16/9*depth);
  p.y=.17;
  const size=height*depth;
  const face=tint(key),tip=face.clone().lerp(honey,.095);
  const {random,group,finish}=phrase(cue,p,-size*.68,face,honey,id,false,1.);
  const shoot=group(),s=size/10;
  const n=6;
  // Flecks fan out just above the water and catch the coloured reflection.
  for(let i=0;i<76;i++){
     const a=(random()-.5)*2.4,speed=.043+random()*.171;
     const d=right.clone().multiplyScalar(Math.sin(a)*speed*size);
     d.y=Math.cos(a)*speed*size;
     shoot(p,random()*.79,d,.25+random()*.32,0,-8.3*s,1.06+random()*1.08,
       i%3?honey:face,shell,.74,s*(.023+random()*.025));
  }
  for(let i=-n;i<=n;i++){
    const f=i/n,angle=wide*f*1.05;
    const d=right.clone().multiplyScalar(Math.sin(angle)*size);
    d.y=(.19+.81*Math.cos(angle))*size;
    const delay=.04+.19*Math.abs(f);
    const speed=-9.5*s;
    const a=i%2?honey:face,b=i%2?shell:tip;
    shoot(p,delay,d,1.32,.94,speed,2.55,a,b,.36,.069*s);
    for(let j=0;j<7;j++){
       const off=d.clone().multiplyScalar(.53+.51*random());
       off.addScaledVector(right,(random()-.5)*.067*size);
       off.addScaledVector(sea,(random()-.5)*.114*size);
       shoot(p,delay+random()*.25,off,.84+random()*.61,.39+random()*.53,
         speed*(.94+.25*random()),1.46+random()*.87,a,b,.75,.026*s+random()*.029*s);
    }
    for(let j=0;j<15;j++){
       const t=.067+.88*random(),at=p.clone().addScaledVector(d,1.-Math.exp(-2.37*t));
       at.y+=.5*speed*t*t;at.x+=.162*t*t;
       const drift=d.clone().multiplyScalar(.43*Math.exp(-2.37*t));
       drift.addScaledVector(right,s*(random()-.51)*1.12);
       drift.y+=speed*t*.17;
       shoot(at,delay+t,drift,.23+random()*.63,0,5.6*s,1.5+random()*1.42,
         b,j%4?shell:a,.84,(.03+.051*random())*s);
    }
  }
  return finish();
}
function score(list,show){
  const events=list.map((spec,i)=>flower(spec,i+(show?61:1)));
  let index=show?191:125;
  const fountains=(time,xs,z,h,keys,sweep=0,span=1)=>{
    xs.forEach((u,i)=>events.push(fan(time+Math.abs(u)*sweep,u,z,h,keys[i%keys.length],index++,span)));
  };
  if(show){
    fountains(1.71,[-.253,.175],41,.371,['rose','honey']);
    fountains(3.37,[-.35,-.18,0,.18,.35],48,.364,['ice','rose','shell'],.72,.82);
    fountains(5.16,[-.285,.285],16,.753,['honey'],.37,.84);
    fountains(5.1,[-.425,-.134,.134,.425],47,.435,['shell'],1.31,.72);
    fountains(7.14,[.36,.19,0,-.19,-.36],42,.477,['mauve','ice','rose'],1.25,.79);
    fountains(8.53,[-.335,.335],17,.678,['rose'],0,.88);
    fountains(9.61,[-.31,-.16,0,.16,.31],45,.382,['shell','jade','honey'],-.65,.79);
    fountains(11.28,[-.395,-.205,0,.205,.395],43,.428,['rose','ice','honey'],1.5);
    fountains(12.52,[-.251,.251],16,.642,['ice','rose'],.22,.9);
    fountains(12.67,[-.362,-.178,0,.178,.362],50,.466,['rose','honey','shell','honey','teal'],.76,.81);
    fountains(13.63,[-.341,.345],17,.764,['honey'],0,.645);
    fountains(13.71,[-.428,-.302,-.194,.189,.304,.43],46,.368,['honey','rose','ice'],.68,.71);
    fountains(14.94,[-.349,.349],16,.651,['rose','teal'],.73,.87);
    fountains(15.19,[-.416,-.263,.263,.416],46,.454,['honey','shell'],.68,.816);
  }else{
    fountains(1.38,[-.26,.26],44,.417,['honey','rose']);
    fountains(5.93,[-.31,.31],17,.636,['shell'],.19,.79);
    fountains(6.08,[-.414,-.126,.126,.414],45,.396,['honey'],.78,.8);
    fountains(10.37,[-.36,-.18,0,.18,.36],42,.398,['jade','plum','honey'],1.02,.83);
    fountains(14.79,[-.283,.283],17,.622,['honey'],.08,.86);
    fountains(17.29,[-.363,-.17,.17,.363],43,.44,['jade','rose'],.39,.8);
    fountains(20.81,[-.35,.35],16,.654,['honey'],.44,.81);
    fountains(21.27,[-.248,0,.248],43,.411,['shell','honey']);
    fountains(24.62,[-.363,-.17,.17,.363],45,.445,['ice','plum'],1.08,.8);
  }
  return events;
}

export function makeNightGarden(scene,ctx){
  const meadows=score(ordinary,false),finale=score(curtain,true);
  const requests=[];let order=0;
  ctx.seaFlower=(t,u=.5,v=.35,dest=null)=>{
   const j=order++%7;
   const color=[['plum','rose','white'],['shell','jade','ice'],['marine','lilac','white'],['honey','rose','white'],['jade','rose','shell'],['red','honey','ice'],['rose','jade','lilac']][j];
   const ball=flower([0,(u-.5)*.834,Math.max(.169,Math.min(.462,v)),.193+.048*(j%3),94+(j%4)*4,['peony','ring','chrys','willow'][j%4],...color],409+order);
   if(dest){
     const delta=dest.clone().sub(ball.origin);
     for(let g of ball.groups)for(let buf of [g.lines,g.stars])for(let i=0;i<buf.length;i+=stride){buf[i]+=delta.x;buf[i+1]+=delta.y;buf[i+2]+=delta.z}
     let visited=new Set();
     for(let q of ball.halos)if(!visited.has(q[0])){visited.add(q[0]);q[0].add(delta)}
   }
   requests.push([ball,t-ball.begin+.04]);if(requests.length>5)requests.shift();
  };
  const viewport=new T.Vector4();
  const uniforms={when:{value:0},energy:{value:0},pixel:{value:.002}};
  function stream(fields,cap){
    const width=fields.length*4;
    const buffer=new T.InstancedInterleavedBuffer(new Float32Array(cap*width),width);
    buffer.setUsage(T.DynamicDrawUsage);
    const attrs=fields.map((key,i)=>[key,new T.InterleavedBufferAttribute(buffer,4,i*4)]);
    function upload(n){
      if(!n)return;
      buffer.clearUpdateRanges();buffer.addUpdateRange(0,n*width);buffer.needsUpdate=true;
    }
    return {attrs,array:buffer.array,upload};
  }
  const lights=stream(['center','drift','shape','lamp','ink'],28672);
  const haze=stream(['focus','ember','heart'],244);
  function layer(name,data,vert,frag,divisions){
    const geom=new T.InstancedBufferGeometry();
    const verts=[],faces=[];
    if(divisions){
      const sections=[0,0,.027,.066,.109,.156,.216,.281,.349,.418,.49,.561,.63,.694,.76,.823,.884,.944,1];
      sections.forEach((v,i)=>{
        verts.push(-1,v,+(i===0),1,v,+(i===0));
        let k=i*2;
        if(i)faces.push(k-2,k-1,k,k,k-1,k+1);
      });
    }else{
      verts.push(-1,-1,0,1,-1,0,-1,1,0,1,1,0);
      faces.push(0,1,2,2,1,3);
    }
    geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geom.setIndex(faces);
    for(const [k,a] of data.attrs)geom.setAttribute(k,a);
    geom.instanceCount=0;
    geom.boundingSphere=new T.Sphere(V(-70,34,91),157);
    const material=new T.ShaderMaterial({
      vertexShader:vert,fragmentShader:frag,uniforms,transparent:true,depthWrite:false,
      side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true
    });
    const mesh=new T.Mesh(geom,material);
    mesh.name=name;mesh.renderOrder=8;scene.add(mesh);
    mesh.onBeforeRender=renderer=>{
      const vp=renderer.getCurrentViewport(viewport);
      uniforms.pixel.value=2./Math.max(1,vp.w);
    };
    return mesh;
  }
  const strokes=layer('花火 · 流星',lights,motion,filament,true);
  const stars=layer('花火 · 星砂',lights,'#define STARS\n'+motion,star,false);
  const mist=layer('花火 · 余光',haze,cloudVertex,cloudFragment,false);
  let old='',last=NaN,cueStart=-Infinity,wasActive=false,reprise=-Infinity;
  return function update(s){
    const glow=ramp(.49,.053,s.daylight)*(1.-(s.hush||0));
    const active=Number.isFinite(s.finaleTime)&&s.finaleTime>=0&&s.finaleTime<19.56;
    if(active&&(!wasActive||Math.abs(cueStart-(s.time-s.finaleTime))>.1))cueStart=s.time-s.finaleTime;
    // Resume on a rising line, without cutting back to an open night flower.
    if(!active&&wasActive)reprise=s.time+.43;
    wasActive=active;
    if(glow<=.001){
      strokes.visible=stars.visible=mist.visible=false;
      last=NaN;
      return;
    }
    const t=s.time;
    uniforms.when.value=t;
    uniforms.energy.value=glow*(active?1.-ramp(18.1,19.47,s.finaleTime):1.);
    let showing=[],key=''+s.quality;
    function cue(e,at){
      const age=t-at;
      if(age<e.begin-.02||age>e.end)return;
      if(e.loud&&age>=0&&at>last&&t-last<=.75){
        const {x,y,z}=e.origin;
        ctx.boom?.(x,y,z,mix(.46,1.08,ramp(15,42,e.r))*glow);
      }
      let bits=0;
      for(let i=0;i<e.groups.length;i++){
         const g=e.groups[i];if(age>=g.start-.02&&age<g.end)bits|=(1<<i);
      }
      showing.push([e,at,bits]);key+='|'+e.id+':'+at.toFixed(3)+':'+bits;
    }
    if(active){
       for(const e of finale)cue(e,e.cue+cueStart);
    }else{
       for(const e of meadows){
         const offset=Number.isFinite(reprise)?reprise:0;
         const cycle=Math.floor((t-offset-e.begin+.02-e.cue)/loop);
         if(cycle>=0||!Number.isFinite(reprise))cue(e,offset+cycle*loop+e.cue);
       }
    }
    if(!active)for(const [q,time]of requests)cue(q,time);
    last=t;
    strokes.visible=stars.visible=mist.visible=showing.length>0;
    if(key===old)return;
    old=key;
    let index=0,n=0;
    const pending=[];
    for(const [e,at,bits] of showing){
      for(const [p,delay,r,a,b,gain] of e.halos){
        haze.array.set([p.x,p.y,p.z,at+delay,a.r,a.g,a.b,r,b.r,b.g,b.b,gain],index*12);
        index++;
      }
      for(let j=0;j<e.groups.length;j++)if(bits&(1<<j))pending.push([e.groups[j],at]);
    }
    function pack(which){
      const dest=lights.array,low=s.quality===0;
      for(const [batch,at] of pending){
        const data=batch[which];
        if(!data.length)continue;
        if(low){
          for(let i=0;i<data.length;i+=stride){
            if((i/stride)%3===2)continue;
            for(let j=0;j<stride;j++)dest[n+j]=data[i+j];
            dest[n+3]+=at;n+=stride;
          }
        }else{
          const stop=n+data.length;
          dest.set(data,n);
          for(;n<stop;n+=stride)dest[n+3]+=at;
        }
      }
      return n/stride;
    }
    mist.geometry.instanceCount=index;
    strokes.geometry.instanceCount=pack('lines');
    stars.geometry.instanceCount=pack('stars');
    lights.upload(n/stride);haze.upload(index);
  };
}
