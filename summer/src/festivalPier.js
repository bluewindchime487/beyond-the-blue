import * as T from 'three';
import {V, tau, mix, rng, col, paint} from './core.js';
import {shadePrint} from './festivalInk.js';
import {Craft,C,Printed} from './festivalCraft.js';
const {cos,sin,PI}=Math;

function lampStrings(parent,studio,records){
 const g=new T.InstancedBufferGeometry();
 const points=[],uv=[],indices=[],lips=[];
 const turn=[
   [-.50,.237,1],[-.494,.273,1],[-.476,.279,1],[-.464,.284,2],[-.452,.284,1],[-.414,.272,1],
   [-.412,.262,0],[-.383,.322,0],[-.323,.386,0],[-.249,.438,0],[-.137,.479,0],[0,.495,0],
   [.137,.479,0],[.249,.438,0],[.323,.386,0],[.383,.322,0],[.412,.262,0],
   [.414,.272,1],[.452,.284,1],[.464,.284,2],[.476,.279,1],[.494,.273,1],[.50,.237,1]
 ];
 const n=18;
 const p=[[ -.5,.001,1 ],...turn,[.5,.001,1]];
 p.forEach(([h,r,k],j)=>{
    for(let i=0;i<=n;i++){
       const a=tau*i/n;
       points.push(r*sin(a),h,r*cos(a));uv.push(i/n,h/.824+.5);lips.push(k);
       if(!j||i===0)continue;
       const t=j*(n+1)+i;indices.push(t-n-2,t-n-1,t-1,t-1,t-n-1,t);
    }
 });
 g.setIndex(indices);
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('lip',new T.Float32BufferAttribute(lips,1));
 const halos=new T.InstancedBufferGeometry();
 const quad=new T.PlaneGeometry(2,2);
 halos.index=quad.index;halos.setAttribute('position',quad.attributes.position);
 const pivots=[],skin=[];
 records.forEach(([x,y,z,h,w,pale,mark,turn])=>{pivots.push(x,y,z,h);skin.push(w,pale,mark,turn)});
 for(const geo of [g,halos]){
    geo.setAttribute('pivot',new T.InstancedBufferAttribute(new Float32Array(pivots),4));
    geo.setAttribute('skin',new T.InstancedBufferAttribute(new Float32Array(skin),4));
    geo.instanceCount=records.length;
    geo.boundingSphere=new T.Sphere(V(0,2.5,12),18);
 }
 // Reuse the same lathed vertices with sparser index buffers as the lamps
 // shrink to a few pixels on the far shore. This also lightens the mirror.
 function simpler(rows,step){
   const geo=new T.InstancedBufferGeometry(),ix=[];
   Object.assign(geo.attributes,g.attributes);
   for(let j=1;j<rows.length;j++)for(let i=0;i<n;i+=step){
     const a=(n+1)*rows[j-1]+i,b=(n+1)*rows[j]+i;
     ix.push(a,a+step,b,b,a+step,b+step);
   }
   geo.setIndex(ix); geo.instanceCount=g.instanceCount;geo.boundingSphere=g.boundingSphere;
   return geo;
 }
 const lod1=simpler([0,2,6,7,9,12,15,17,18,22,24],2);
 const lod2=simpler([0,6,9,12,15,18,24],3);
 const uniforms={dusk:studio.night,elapsed:studio.clock,stamps:{value:shadePrint()}};
 const swing=/* glsl */ `
    uniform float dusk,elapsed;
    attribute vec4 pivot,skin;
    vec3 wind(vec3 point){
      float phi=1.2*elapsed+pivot.z*.62+pivot.x*.54;
      float angle=.045*sin(phi)+.022*sin(phi*1.92);
      point.x+=angle*point.y;
      point.z+=.042*cos(.87*phi)*point.y;
      return point;
    }
 `;
 const shade=new T.ShaderMaterial({
   uniforms,
   vertexShader:swing+/* glsl */`
     attribute float lip;
     centroid varying vec4 scroll,attrs;
     void main(){
       float a=skin.w+.058*sin(elapsed+2.*pivot.z);
       vec3 v=position;
       v.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*v.xz;
       vec3 p=pivot.xyz+wind((v-vec3(0.,.5,0.))*vec3(skin.x,pivot.w,skin.x))+vec3(0.,.5*pivot.w,0.);
       vec3 dir=normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz);
       float light=dot(normalize(v*vec3(1.,.42,1.)),dir);
       scroll=vec4(uv,lip,light);
       attrs=vec4(skin.yz,pivot.z,dot(normalize(v),vec3(.42,.63,.72)));
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
   fragmentShader:/* glsl */`
     uniform float dusk,elapsed;
     uniform sampler2D stamps;
     centroid varying vec4 scroll,attrs;
     void main(){
       float k=scroll.z;
       float y=scroll.y;
       float ivory=clamp(attrs.x,0.,1.),lit=clamp(scroll.w,0.,1.);
       float pulse=.982+.018*sin(1.39*elapsed+attrs.z*1.1);
       float center=clamp(.23+.874*lit-.974*abs(.5-y),.0,1.);
       float grid=y*21.;
       float ridge=smoothstep(.315,.479,abs(fract(grid)-.5));
       float roll=(-.084*cos(grid*6.283)-.157*ridge)*(1.-smoothstep(.31,1.13,fwidth(grid)));
       float u=fract(2.*scroll.x+.5);
       vec2 st=vec2(clamp((u-.5)*1.42+.5,.004,.996),clamp((y-.5)*.835+.5,.0,1.));
       vec2 grad=vec2(1.42*scroll.x,.835*y);
       vec3 ink=textureGrad(stamps,vec2((st.x+1.-ivory)*.5,st.y),dFdx(grad),dFdy(grad)).rgb;
       float seal=attrs.y;
       if(y>.079&&y<.92&&seal<.5)ink=vec3(1.);
       float fibre=fract(sin(dot(floor(vec2(u,y)*vec2(502.,401.)),vec2(127.1,311.7)))*423.31);
       vec3 red=mix(vec3(.94,.046,.041),mix(vec3(.74,.029,.034),vec3(1.18,.114,.042),center),dusk);
       vec3 milk=mix(vec3(.99,.842,.614),mix(vec3(.946,.429,.139),vec3(1.17,.768,.324),center),dusk);
       vec3 shade=mix(red,milk,ivory);
       float gold=1.-smoothstep(.25,.46,abs(k-2.));
       float daylight=.54+.45*clamp(attrs.w,0.,1.)+.175*center;
       float warm=dusk*(.46+1.34*center)*pulse;
       vec3 paper=shade*ink*(.87+roll+.041*fibre)*mix(daylight,1.,dusk*.35);
       paper+=warm*ink*shade*(.51+.62*center+.72*roll);
       if(ivory<.5&&seal>.5&&y>.19&&y<.81){
         vec3 stamp=mix(vec3(.18,.028,.011),vec3(.97,.578,.161),ink.g);
         float coverage=1.-smoothstep(.88,.975,ink.b);
         paper=mix(paper,stamp*(1.+.77*dusk+roll),coverage);
       }
       vec3 cap=mix(vec3(.032,.018,.021),vec3(.61,.38,.12),gold)*(daylight+.25*dusk);
       cap+=vec3(.18,.11,.066)*pow(clamp(attrs.w,0.,1.),17.);
       gl_FragColor=vec4(clamp(mix(paper,cap,smoothstep(.19,.77,k)),0.,4.),1.);
     }`
 });
 const mesh=new T.Mesh(g,shade);mesh.name='提灯 · 竹骨和紙';parent.add(mesh);
 const spill=new T.ShaderMaterial({
   uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
   vertexShader:swing+/* glsl */`
     varying vec2 st;
     varying vec3 color;
     void main(){
       vec3 p=pivot.xyz+wind(vec3(0.,-.5*pivot.w,0.))+vec3(0.,.5*pivot.w,0.);
       vec4 pos=modelViewMatrix*vec4(p,1.);
       pos.xy+=position.xy*vec2(skin.x,pivot.w)*1.85;
       pos.z+=.51*skin.x;
       color=mix(vec3(.99,.131,.036),vec3(.97,.49,.118),skin.y)*dusk;
       st=position.xy;
       gl_Position=projectionMatrix*pos;
     }`,
   fragmentShader:/* glsl */`
     varying vec2 st;
     varying vec3 color;
     void main(){
       float r=dot(st,st);
       float ring=.11*exp(-4.8*r)+.099*exp(-18.*r);
       gl_FragColor=vec4(color*ring,1.);
     }`
 });
 const aura=new T.Mesh(halos,spill);aura.name='提灯 · 灯晕';aura.renderOrder=5;parent.add(aura);
 return {aura,mesh,g,lod1,lod2};
}

export function pier(parent,studio,ctx){
 const random=rng(2131), timber=new Craft(), deck=new Craft(), detail=new Craft(), fittings=new Craft();
 const records=[];
 function lantern(x,y,z,h=.51,w=.37,ivory=0,seal=0,yaw=0){
   records.push([x,y,z,h,w,ivory,seal,yaw]);
 }
 function block(x,z,w,d){ctx.block(x-w/2-49,z-d/2,x+w/2-49,z+d/2);}
 const iron=0x465060,aged=0x967259,copper=0x8c593f,ox=0x456c71;
 const plank=[0xb98960,0xbb845a,0xad7959,0xb98860,0xbf9066,0xb67e53,0xad7c58,0xc18c62];
 // Each row of deck boards has staggered joints and two lines of nail heads.
 const rows=102;
 for(let i=0;i<rows;i++){
   const step=27/rows,d=step-.009-random()*.003,z=-1+(i+.5)*step;
   let x=-8;
   while(x<7.99){
     let r=Math.min(8,x+((x===-8)?1.88+(i%3)*1.88:5.64));
     if(r>7.1)r=8;
     const w=r-x-.011,top=.002*random();
     deck.board((r+x)/2,top-.068,z,w,.136,d,.013,plank[Math.floor(random()*plank.length)]);
     for(const q of [x+.065,r-.065])for(const j of [-1,1]){
       const pos=q+.009*(random()-.5),a=z+j*.063;
       detail.rod(pos,top-.001,a,pos,top+.0017,a,.0104,iron,7,.0097,false);
       detail.tri(V(pos-.008,top+.002,a-.006),V(pos+.007,top+.002,a+.006),V(pos+.008,top+.002,a-.006),iron);
       detail.tri(V(pos-.008,top+.002,a-.006),V(pos-.007,top+.002,a+.006),V(pos+.007,top+.002,a+.006),0x78858c);
     }
     x=r;
   }
 }
 timber.cob(0,-.185,12.5,16,.112,27,0x513734);
 for(const s of [-1,1]){
   timber.cob(7.91*s,-.269,12.5,.245,.343,27,0x97634b);
   timber.cob(0,-.251,12.5+13.386*s,15.6,.343,.211,0x94674a);
   for(const offset of [3.63,7.64])timber.cob(s*offset,-.287,12.5,.307,.221,26.81,0x774632);
   for(let i=0;i<8;i++){
     const z=-.6+3.72*i;
     for(const q of [3.63,7.64]){
       const x=s*q;
       timber.rod(x,-4.67,z,x,-.26,z,.229,aged,12,.242);
       for(const h of [-.52,-.82,-1.95])timber.rod(x,h-.032,z,x,h+.032,z,.259,ox,12);
       timber.rod(x,-4.85,z,x,-1.82,z,.238,0x47525b,12,.244);
       // Knee braces lock into a post and the underside of the stringer.
       // Stop the short shore bays above the sand instead of cutting through it.
       const floor=ctx.height(x-49,z)-2.05, foot=Math.max(-1.78,floor+.146);
       if(foot<-.706){
         const run=Math.min(1.57,(-.23-foot)*1.13);
         for(const sign of [-1,1])if(i+sign>=0&&i+sign<8)
            timber.beam(x,foot,z,x,-.227,z+run*sign,.148,.174,0x80523b);
         timber.rod(x,foot-.079,z,x,foot+.004,z,.247,ox,12);
       }
     }
     if(s===1)timber.cob(0,-.39,z,15.77,.29,.279,copper);
   }
 }
 function capPost(x,z,h=.82,c=C.rail){
   timber.cob(x,h*.5,z,.137,h,.137,c,.68);
   timber.cob(x,h-.047,z,.142,.041,.142,iron);
   timber.cob(x,h+.023,z,.154,.046,.154,C.brass);
   timber.cob(x,.082,z,.157,.164,.157,iron);
   for(let k=0;k<3;k++)fittings.hoop(x,h-.222+.023*k,z,.091,.0125,C.rope,11,4);
 }
 function rope(x,z,X,Z,h=.733){
   const curve=[];
   for(let i=0;i<=12;i++){
     const t=i/12;
     curve.push(V(mix(x,X,t),h-.53*t*(1-t),mix(z,Z,t)));
   }
   timber.wire(curve,.021,C.rope,6);
   const v=[];
   for(let i=0;i<=48;i++){
      const t=i/48,a=t*tau*14;
      v.push(V(mix(x,X,t)+.017*sin(a),h-.53*t*(1-t)+.017*cos(a),mix(z,Z,t)+.017*sin(a)));
   }
   detail.wire(v,.0067,0xf0c794,4);
 }
 // Seaward handrail is deliberately kept low and thin through the centre
 // of the viewing arc. On the two long sides it rises to a full metre.
 for(const side of [-1,1]){
   const x=7.84*side;
   for(let i=0;i<=12;i++){
     const z=-.82+26.66*i/12;
     capPost(x,z,1.02);
     if(i<12){
       rope(x,z,x,z+26.66/12,.823);
       timber.cob(x,.33,z+26.66/24,.07,.073,26.66/12,C.rail);
       timber.cob(x,.91,z+26.66/24,.097,.07,26.66/12,C.cedar);
     }
   }
   block(x,12.5,.19,26.89);
 }
 for(let j=0;j<7;j++){
   const x=mix(-7.84,7.84,j/7),X=mix(-7.84,7.84,(j+1)/7);
   if(j)capPost(x,25.84,.79);
   rope(x,25.84,X,25.84,.632);
 }
 block(0,25.84,15.76,.19);
 // Low viewing benches. Chamfered slats separated by narrow dark gaps.
 for(const s of [-1,1]){
   const x=s*4.66,z=21.74;
   block(x,z,2.51,.67);
   for(const a of [-1,1]){
     const p=x+a*.958;
     for(const b of [-1,1]){
       timber.cob(p,.179,z+b*.229,.129,.356,.104,C.rail);
       timber.cob(p,.067,z+b*.229,.136,.134,.117,ox);
       fittings.rod(p,.301,z+b*.289,p,.301,z+b*.296,.0162,C.gold,8);
     }
     timber.cob(p,.373,z,.124,.112,.68,0x72452d);
     timber.beam(p,.137,z-.224,p,.817,z-.357,.084,.084,0x805032);
   }
   timber.cob(x,.209,z,2.03,.12,.092,C.rail);
   for(let k=-2;k<=2;k++)deck.board(x,.465,z+k*.133,2.49,.08,.121,.011,C.pine);
   for(let k=0;k<2;k++)timber.board(x,.649+k*.161,z-.336-k*.024,2.45,.125,.058,.011,C.pine);
   for(const a of [-1,1])for(let k=-2;k<=2;k++)fittings.rod(x+a*.958,.503,z+k*.133,x+a*.958,.506,z+k*.133,.014,ox,8);
   for(const dz of [19.98,24.82]){
     const X=s*6.36;
     block(X,dz,.41,.41);
     capPost(X,dz,1.68);
     timber.cob(X,.17,dz,.318,.34,.318,0x6d4843);
     timber.cob(X,.309,dz,.366,.08,.366,ox);
     timber.cob(X,1.644,dz,.592,.072,.592,C.rail);
     timber.cob(X,1.692,dz,.534,.037,.534,C.brass);
     lantern(X,2.026,dz,.682,.464,1,1,-s*.62);
     timber.cob(X,2.398,dz,.647,.068,.647,C.rail);
     timber.cob(X,2.438,dz,.599,.041,.599,ox);
     timber.rod(X,2.453,dz,X,2.608,dz,.347,ox,4,.034);
     fittings.ball(X,2.62,dz,.058,.067,.058,C.brass,10,6);
     for(const a of [-1,1])for(const b of [-1,1])fittings.cob(X+a*.224,2.025,dz+b*.224,.032,.667,.032,C.rail);
   }
 }
 // Catenaries dip between the standards beside the stalls.
 const standards=[.21,5.42,11.85,18.13];
 const high=[4.75,4.29,4.41,4.45];
 function cable(p,q,dip,count,offset,size){
   const at=t=>p.clone().lerp(q,t).add(V(.0,-4.*dip*t*(1-t),0));
   const span=Array.from({length:25},(_,j)=>at(j/24));
   timber.wire(span,.017,0x282832);
   for(let k=0;k<count;k++){
     const v=at((k+.5)/count),k2=(k+offset)%3;
     const l=size*(.92+.12*random()),drop=.09+.038*random();
     lantern(v.x,v.y-drop-l*.5,v.z,l,l*.807,k2===1?1:0,+(k%3===1),random()*.52-.26);
     fittings.rod(v.x,v.y,v.z,v.x,v.y-drop-.01,v.z,.01,C.ink,5);
   }
 }
 for(let i=0;i<4;i++){
   const z=standards[i],h=high[i],w=3.009;
   for(const s of [-1,1]){
     let x=s*w;
     block(x,z,.228,.217);
     timber.cob(x,.5*h,z,.122,h+.36,.122,0x9e553b);
     timber.cob(x,.244,z,.216,.488,.216,0x593633);
     timber.cob(x,.47,z,.249,.066,.249,0xab713a);
     timber.cob(x,.063,z,.257,.123,.257,ox);
     timber.cob(x,h+.19,z,.137,.045,.137,C.brass);
     timber.cob(x,h+.235,z,.146,.055,.146,0x453339);
     for(let j=0;j<4;j++)fittings.hoop(x,h+.044-j*.031,z,.087,.017,C.rope,10,4);
     fittings.rod(x-.096,h-.129,z,x+.096,h-.129,z,.025,ox,8);
     if(i!==3)cable(V(x,h,z),V(x,high[i+1],standards[i+1]),.294,6,i+s,.367);
   }
   cable(V(-w,h,z),V(w,h,z),i===0?.71:.46,9,i,.502);
 }
 // Tall painted festival flags at the gate. Narrow timber base and real ties.
 const banners=new Printed(studio.paper.keys);
 for(const s of [-1,1]){
    const x=s*4.638,z=-.41,sign=s===1?0:1;
    block(x,z,.394,.394);
    timber.cob(x,.171,z,.411,.342,.411,C.rail);
    timber.cob(x,.22,z,.423,.082,.423,C.brass);
    timber.rod(x,0,z,x,3.89,z,.038,C.bamboo,10,.028);
    for(let j=0;j<7;j++)fittings.rod(x,.24+j*.57,z,x,.271+j*.57,z,.042,0x956336,9);
    timber.rod(x-s*.945,3.7,z,x+s*.081,3.7,z,.027,C.bamboo,8);
    for(let j=0;j<6;j++)fittings.cob(x-.056*s,3.476-j*.385,z,.165,.076,.062,C.ivory);
    for(let j=0;j<3;j++)fittings.cob(x-s*(.22+j*.26),3.642,z,.093,.188,.067,C.ivory);
    banners.patch('flag'+sign,10,16,(u,v)=>V(x-s*.505-(u-.5)*.793,1.397+2.21*v,z-.01+.059*sin(8*u+3*v)),{flutter:.115});
 }
 const near=new T.Group();parent.add(near);
 studio.send(near,{wood:timber,print:banners},0,true,'栈桥 · ');
 studio.send(near,{plank:deck},0,false,'甲板 · ');
 studio.send(near,{solid:fittings},1,false,'桥头 · ');
 const close=detail.send(parent,studio.materials.solid,false,true);
 close.layers.set(1);close.name='甲板 · 钉与缆绳';
 function finish(){
    const {aura,mesh,g,lod1,lod2}=lampStrings(parent,studio,records);
    return (s,range)=>{
      aura.visible=studio.night.value>.002&&range<198;
      close.visible=range<31;
      near.visible=range<56;
      mesh.geometry=range>46?lod2:range>22||s.quality===0?lod1:g;
    };
 }
 return {lantern,block,finish};
}
