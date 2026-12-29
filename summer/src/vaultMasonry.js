import * as T from 'three';
import {V,UP,col,Batch,rng} from './core.js';
import {rockMaterial} from './quarry.js';

// A single continuous barrel, in world metres. Course lines are parameterised
// by distance along the ellipse. The raised bands have their own face UVs.
const spring=8.964,axis=1.35,W=5.626,H=4.102,cut=5;
const pi=Math.PI,piers=[96.53,101.63,105.37,110.12,113.63,117.37,122.63,126.37,130.73,134.63,138.37,143.47];
const stone=0x9ca093,shadow=0x556567,lip=0xc6bd99,iron=0x435e60,brass=0xd4a05a;
function point(x,angle,raise=0){
 return V(x,spring+(H-raise)*Math.cos(angle),axis+(W-raise)*Math.sin(angle));
}
function barrel(b,centres){
 const section=[[-pi/2,5.94]],rows=[96,144];
 for(let j=-16;j<=16;j++)section.push([j*pi/32,null]);
 section.push([pi/2,5.94]);
 for(let x of centres)rows.push(x-1.486,x+1.486);
 rows.sort((a,b)=>a-b);
 const at=(x,[a,y])=>y?V(x,y,axis+Math.sign(a)*W):point(x,a);
 let s=0;
 for(let i=0;i<section.length-1;i++){
  const A=section[i],B=section[i+1],t=s+at(0,A).distanceTo(at(0,B));
  for(let j=0;j<rows.length-1;j++){
   if(j%2===1&&i>=17-cut&&i<17+cut)continue;
   const x=rows[j],u=rows[j+1],wall=i===0||i===33;
   b.quad(at(x,A),at(x,B),at(u,B),at(u,A),wall?0x96aba3:0xb48972);
   b.st.push((x-96)/4.57,s/3.19,(x-96)/4.57,t/3.19,(u-96)/4.57,t/3.19,(u-96)/4.57,s/3.19);
  }
  s=t;
 }
 // Narrow stone reveals bridge the gap between the vault and the well.
 for(const x of centres){
  for(const sign of [-1,1]){
   const a=sign*cut*pi/32,edge=point(x,a);
   const v=(u,h)=>V(u,edge.y+h,edge.z);
   b.quad(v(x-1.49,0),v(x-1.49,.64),v(x+1.49,.64),v(x+1.49,0),0x77a998,.48,1.12,1.12,.48);
   for(let j=-cut;j<cut;j++){
    const a=point(x+sign*1.486,j*pi/32),d=point(a.x,(j+1)*pi/32);
    b.quad(a,d,d.clone().addScaledVector(UP,.49),a.clone().addScaledVector(UP,.49),0x779e95,.38,.38,.89,.89);
   }
  }
 }
}
function voussoirs(b,x,r,i){
 const keys=25,band=i===0||i===piers.length-1;
 const reach=band?.287:.183;
 for(let j=0;j<keys;j++){
  const key=j===12,feet=j===0||j===24;
  const a=(j+.009)*pi/keys-pi*.5,d=(j+.991)*pi/keys-pi*.5;
  const w=key?.236:feet?.221:.157;
  const depth=reach+r()*.017+(key?.14:feet?.11:0);
  const face=key?lip:feet?stone:col(0x8f9a94).lerp(col(0xc8b291),r()*.68);
  const path=[[-w,-.026,.34],[-w,depth-.036,.68],[-w+.029,depth,1.27],[w-.029,depth,1],[w,depth-.036,.76],[w,-.026,.36]];
  for(let k=0;k<path.length-1;k++){
    let [q,h,s]=path[k],[u,y,t]=path[k+1];
    b.quad(point(x+q,a,h),point(x+u,a,y),point(x+u,d,y),point(x+q,d,h),face,s,t,t,s);
  }
 }
 // A shaded inner fillet makes the small joints read without black voids.
 for(const side of [-1,1]){
  const at=(h,depth)=>V(x,h,axis+side*(W-depth*.5+.01));
  b.box(at(7.58,.192),.324,2.83,.192,shadow);
  for(const [h,w,q,d,c]of [[6.72,.51,.25,.296,shadow],[6.86,.447,.071,.253,stone],[8.585,.437,.175,.251,stone],[8.704,.519,.083,.298,lip],[8.854,.59,.21,.342,stone],[8.99,.629,.073,.372,lip]]){
   b.box(at(h,d),w,q,d,c);
  }
 }
}
function dados(b,r){
 for(const side of [-1,1]){
  const z=axis+side*W;
  const at=(x,h,d=0)=>V(x,h,z-side*d);
  // Alternating courses of cut stone at splash level, with a rolled cap.
  b.box(at(120,6.43,.22),48,.54,.491,0x485b5e);
  for(let j=0;j<42;j++){
   const x=96+(j+.5)*48/42;
   const c=col(0x607977).lerp(col(0xabc1ad),r()*.69);
   b.box(at(x,6.612+.015*r(),.273),1.13,.23,.595,c);
  }
  for(const [y,w,d,c] of [[8.99,.106,.144,0x969984],[8.866,.14,.101,0x747568],[8.803,.034,.169,lip],[8.724,.095,.081,shadow],[6.736,.045,.226,0x6d8984]]){
    b.box(at(120,y,d*.45),48,w,d,c);
  }
 }
}
function equipment(b){
 for(const side of [-1,1]){
  const at=(x,h,d=.27)=>V(x,h,axis+side*(W-d));
  // Heavy ceramic cable guides and their two main conduits. The lower
  // bronze rail stands clear of the skirting, supported on every pier.
  for(const [y,d,r,c]of [[8.652,.341,.046,0x497879],[8.50,.318,.031,0xa5794b],[7.048,.468,.043,0xb38a5b]]){
    b.pole(at(95.81,y,d),at(144.19,y,d),r,r,c,8);
  }
  for(const x of piers){
   b.box(at(x,8.578,.291),.122,.314,.134,iron);
   b.box(at(x,8.579,.393),.078,.277,.026,0xa89569);
   b.box(at(x,7.01,.25),.109,.174,.133,iron);
   b.bar(at(x,6.943,.302),at(x,7.024,.464),.052,.046,brass);
   b.pole(at(x-.047,7.048,.468),at(x+.047,7.048,.468),.058,.058,brass,6,false);
  }
  for(const x of [96.2,143.8]){
   b.box(at(x,8.559,.269),.344,.428,.282,0x203d48);
   for(const y of [8.396,8.72])b.box(at(x,y,.412),.322,.033,.057,0x987c4e);
   for(let j=0;j<3;j++)b.box(at(x,8.497+.065*j,.418),.186,.016,.012,0x638477);
  }
 }
}
function permanentWay(b){
 // Fallen coastal stone packed to the underside of the sleepers. Use a
 // relief map on the full bed and model the rough edge beside the drain.
 const r=rng(3102);
 // Side channels close the strip between the bridge deck and masonry.
 // Depth in the central channel stops a reflected sky seam at the sleepers.
 b.box(V(120,5.976,1.722),48.11,.249,.656,0x314750);
 b.box(V(120,5.963,6.272),48.11,.368,.75,0x3c5254);
 for(const x of [95.729,144.271]){
   const z=-1.468;
   b.box(V(x,6.184,z),.253,.11,4.68,0x4a5855);
   for(const k of [-1,1])b.box(V(x+k*.121,6.235,z),.022,.022,4.709,0x977a4d);
   for(let i=0;i<37;i++){
     const u=z-2.269+.126*i;
     b.box(V(x,6.241,u),.201,.012,.038,0x758786);
   }
 }
 const sides=[2.01,5.988];
 for(const z of sides){
   b.box(V(120,6.082,z),48.31,.301,.146,0x4c6364);
   b.box(V(120,6.231,z),48.31,.032,.172,0x738589);
   for(let j=0;j<24;j++){
     const x=96.52+2.014*j;
     b.box(V(x,6.242,z),.171,.037,.158,j%3?0x43585d:0xb38749);
   }
 }
 for(let i=0;i<163;i++){
    const x=96+r()*48,z=4+(r()-.5)*3.678;
    const h=.031+.035*r(),a=V(x,6.159,z),c=col(0x52656a).lerp(col(0xb19884),r()*.56);
    const tip=V(x+.012,6.159+h,z+.014);
    const p=t=>V(x+Math.cos(t)*h*1.431,6.155,z+Math.sin(t)*h);
    for(let j=0;j<4;j++)b.tri(p(j*1.571),p((j+1)*1.571),tip,c,.58,.67,1.21);
 }
}
function plaques(parent){
 // The enamel strips tell the same short journey in both directions.
 // A single small atlas is shared by all seven distance plates.
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
 const g=canvas.getContext('2d'),b=new Batch();
 for(let j=0;j<8;j++){
  const u=(j%4)*256,v=Math.floor(j/4)*128;
  g.fillStyle='#173b41';g.fillRect(u,v,256,128);
  g.strokeStyle='#e8cd89';g.lineWidth=4;g.strokeRect(u+7,v+7,242,114);
  g.fillStyle='#ffeebd';g.textAlign='center';g.font='bold 68px Georgia,serif';
  g.fillText('0 + '+String(6*(j+1)).padStart(2,'0'),u+128,v+76);
  g.fillStyle='#89c1b0';g.font='bold 20px Georgia,serif';g.fillText('S H I O M I    •    0 1',u+128,v+106);
 }
 for(const sign of [-1,1])for(let i=0;i<7;i++){
   const x=102+6*i+(i===2?.6:i===4?-.22:0),z=axis+sign*(W-.048),a=(i%4)/4,t=1-Math.floor(i/4)/2;
   const p=(u,h)=>V(x-sign*u,h,z);
   b.quad(p(-.231,7.532),p(.231,7.532),p(.231,7.763),p(-.231,7.763),0xffffff);
   b.st.push(a,t-.5,a+.25,t-.5,a+.25,t,a,t);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshBasicMaterial({map,side:T.DoubleSide,color:0xb4c2ba});
 const plates=b.send(parent,m,false,false);plates.name='长夏隧道 · 里程牌';
 return m;
}
// A baked tangent frame follows the curved stone. Raised masonry and
// fixtures use a face-normal projection in the same draw as the lining.
function setStoneUV(b,n,bare){
 for(let i=n;i<b.p.length;i+=3){
   const x=b.p[i],y=b.p[i+1],z=b.p[i+2],nx=Math.abs(b.n[i]),ny=Math.abs(b.n[i+1]),nz=Math.abs(b.n[i+2]);
   const [u,v]=nx>ny&&nx>nz?[z,y]:ny>nz?[x-96,z]:[x-96,y];
   b.st.push((i>=bare?-96:-48)+u*.327,v*.327);
 }
}
function fabric(u){
 const rock=rockMaterial('stone');
 const m=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,
  uniforms:{...u,blocks:{value:rock.map},grain:{value:rock.normalMap}},
  vertexShader:`varying vec3 P,N,tint;varying vec2 st;
   void main(){
    P=position;N=normal;tint=color;st=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec3 P,N,tint;varying vec2 st;
   uniform float now,day,evening,awake,rain;
   uniform sampler2D blocks,grain;
   float fall(vec3 d){return 1./(.233+1.85*dot(d,d));}
   void main(){
    bool wall=st.x>-25.,metal=st.x<-63.;
    float x=P.x,h=P.y,z=P.z-1.35,d=abs(x-120.);
    vec3 tex=texture2D(blocks,st).rgb;
    vec3 relief=texture2D(grain,st).xyz*2.-1.;
    vec2 coarse=vec2((x+z*.221)*.074,(h+z*.07)*.039);
    vec3 pat=texture2D(blocks,coarse).rgb;
    float chalk=dot(tex,vec3(.32,.52,.16));
    float wear=clamp(.13+2.3*pat.g+.91*chalk,0.,1.);
    vec3 paint=tint;
    if(st.x<-127.){
      paint*=.24+4.48*chalk;
      paint*=.41+.61*smoothstep(.0,.211,abs(abs(P.z-4.)-.716));
      metal=false;
    }else if(wall){
      paint*=.164+2.52*tex;
      // Dark moss collects in mortar and below the roof drains.
      float moss=smoothstep(.27,.82,wear)*smoothstep(9.16,11.2,h);
      paint=mix(paint,paint*vec3(.324,.817,.573),moss);
      paint*=.875+.14*wear;
    }else if(metal) paint*=.731+1.66*chalk;
    else paint*=.31+1.89*chalk;
    vec3 n=normalize(N);if(dot(n,cameraPosition-P)<0.)n=-n;
    float sun=day*(1.-.69*rain);
    float edge=smoothstep(17.,25.,d);
    // Coordinates of the sun projected through each roof well. Their spacing
    // is symmetric but the projected pattern is offset towards the path.
    float dy=max(.0,13.08-h);
    float skyX=abs(x-120.+.218*dy);
    float ray=min(abs(skyX-4.5),abs(skyX-16.5));
    float yProj=z+.58*dy;
    float area=1./(1.+ray*ray*.57+yProj*yProj*.127);
    float slot=(1.-smoothstep(.91,1.68,ray))*(1.-smoothstep(1.63,2.92,abs(yProj)));
    float grid=.79-.124*cos(17.45*ray)-.087*cos(19.63*yProj);
    float sky=area*.462+slot*grid*.972;
    // The seven amber pools are a short analytic light list, independent
    // of shadow passes and of the headlamp on the passing carriage.
    float lamps=0.;
    if(z<0.){
      float l=abs(x-120.3);
      lamps=fall(vec3(min(abs(l-20.7),abs(l-8.68)),h-8.11,z+5.23));
    }else{
      float l=abs(x-119.905);
      lamps=fall(vec3(min(abs(l-11.365),abs(x-120.34)),h-8.11,z-5.23));
    }
    float foot=exp(-max(.0,h-6.23)*.837);
    float a=sin(4.23*x+.98*now+sin(3.67*h-.54*now))+.77*sin(6.52*h+x*.716+now*.436);
    float lens=.052/(.053+a*a);
    vec3 wash=mix(vec3(.082,.13,.312),vec3(.095,.207,.258),day);
    vec3 beam=mix(vec3(.036,.154,.32),vec3(.542,.816,.79),sun);
    beam=mix(beam,vec3(1.536,.758,.32),evening);
    vec3 hot=vec3(1.328,.493,.098);
    float rough=clamp(.92+.49*relief.y+.19*relief.x+.22*n.y,.49,1.26);
    vec3 illum=wash*(.73+.27*wear)+sky*beam*(.76+.24*n.y)+lamps*hot*1.48;
    illum+=edge*vec3(.4,.496,.47)*(.28+.84*day);
    illum+=vec3(.031,.451,.536)*(.14+1.04*lens+sky*.61)*foot*(z>0.?.35:1.)*(.4+.6*sun);
    vec3 c=paint*illum*rough;
    c+=hot*lamps*.027;
    if(metal){
      vec3 v=normalize(cameraPosition-P);
      float e=abs(dot(n,v));
      c+=tint*(.16+.48*pow(1.-min(1.,e),3.))*vec3(.729,.847,1.);
      c+=vec3(.73,.82,.74)*(.09+.26*sky+.67*lamps)*pow(max(.0,dot(reflect(-v,n),normalize(vec3(.278,.848,.45)))),13.);
    }
    // An amber reflection expands along the wet wall while the gem sings.
    vec3 amber=P-vec3(120.,7.78,-2.26);
    c+=hot*(.05+.54*awake)/(.5+dot(amber,amber));
    float veil=1.-exp(-.00079*dot(cameraPosition-P,cameraPosition-P));
    c=mix(c,vec3(.055,.167,.235)*(.31+.69*day),veil*.63);
    gl_FragColor=vec4(c,1.);
   }`
 });
 return m;
}
export function buildTunnel(scene,centres,weather){
 const vault=new T.Group();scene.add(vault);vault.name='长夏隧道 · 砖石拱廊';
 const m=fabric(weather),b=new Batch(),r=rng(910);
 barrel(b,centres);
 const curved=b.st.length/2*3;
 for(const [i,x]of piers.entries())voussoirs(b,x,r,i);
 dados(b,r);
 const bare=b.p.length;
 permanentWay(b);equipment(b);
 setStoneUV(b,curved,bare);
 b.quad(V(96,6.159,2.044),V(144,6.159,2.044),V(144,6.159,5.95),V(96,6.159,5.95),0x6c716f);
 b.st.push(-248,0,-161,0,-161,6.9,-248,6.9);
 const shell=b.send(vault,m,false,false);shell.name='长夏隧道 · 肋拱与管线';
 const plate=plaques(vault);
 return (show,s)=>{
   vault.visible=show;
   if(show)plate.color.setRGB(.16+s.daylight*.34,.168+s.daylight*.42,.28+s.daylight*.29);
 };
}
