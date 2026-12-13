import * as T from 'three';
import {V,UP,col,tau,noise,hash,fbm,rng,ramp,mix,limit,Batch} from './core.js';
import {timber} from './botany.js';
import {meshData} from './craft.js';
import {gardenCamphor,crownSites} from './gardenCamphor.js';
import {canopy} from './gardenCanopy.js';
import {protectedSite,sanctuary,lanternWindows,roofOpening} from './gardenMeadow.js';

// The camphor has interlocking vertical plates, shallow scars, moss and
// islands of pale lichen. Bark detail is projected in object space so that
// the fused root crown has a continuous surface, including under the forks.
function bark(){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.923,side:T.DoubleSide});
 let n=256,data=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let index=(j*n+i)*4;
   const value=fbm(i*.086,j*.083);
   data[index]=Math.floor(hash(i,j)*255);
   data[index+1]=Math.floor(value*255);
   data[index+2]=Math.floor(255*noise(i*.21,j*.21));
   data[index+3]=255;
 }
 let tx=new T.DataTexture(data,n,n);
 tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;
 tx.generateMipmaps=true;tx.needsUpdate=true;tx.anisotropy=4;
 m.onBeforeCompile=pr=>{
  pr.uniforms.barkField={value:tx};
  pr.vertexShader='varying vec3 oak,orientation;\n'+pr.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n oak=position;orientation=normal;');
  pr.fragmentShader=`
    varying vec3 oak,orientation;
    uniform sampler2D barkField;
    vec3 plates(vec2 uv){
      vec3 warp=texture2D(barkField,uv*vec2(.081,.057)).rgb;
      uv+=.084*warp.gb;
      vec3 rough=texture2D(barkField,uv*vec2(.193,.063)).rgb;
      vec3 vein=texture2D(barkField,uv*vec2(.656,.154)+.012*rough.bg).rgb;
      vec3 speck=texture2D(barkField,uv*vec2(1.31,1.08)).rgb;
      float wood=.48*rough.b+.33*vein.g+.19*speck.g;
      float gap=1.-smoothstep(.016,.085,abs(rough.g-.41)+.05*(speck.r-.5));
      float roll=.461+wood-.358*gap-.174*(1.-smoothstep(.13,.33,vein.b));
      roll+=.262*(speck.r-.5)+.149*(rough.r-.5)+.237*(vein.b-.5);
      float moss=smoothstep(.544,.803,.48*warp.y+.31*rough.g+.21*speck.g);
      float lichen=smoothstep(.664,.791,.44*speck.b+.32*rough.g+.24*vein.g);
      return vec3(roll,moss,lichen);
    }
    `+pr.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 dir=normalize(orientation);
      vec3 xgrain=plates(oak.xy+vec2(oak.z*.136,oak.z*.29));
      vec3 zgrain=plates(oak.zy+vec2(oak.x*.131,oak.x*.413));
      vec3 patina=mix(xgrain,zgrain,smoothstep(.318,.88,abs(dir.x)));
      vec3 cane=diffuseColor.rgb*(.09+1.182*patina.x);
      float root=1.-smoothstep(.25,1.37,oak.y);
      float grove=(1.-smoothstep(29.,50.,abs(oak.x)))*smoothstep(-124.,-109.,oak.z)*(1.-smoothstep(-61.,-48.,oak.z));
      root=max(root,grove*(1.-smoothstep(19.,23.4,oak.y)));
      float collar=pow(max(.0,dir.y),2.);
      float mossling=clamp((.83+root*.63+.446*collar)*patina.y+.238*root+.317*collar,.0,1.);
      vec3 moss=vec3(.109,.196,.056)*patina.x;
      cane=mix(cane,moss,mossling);
      cane=mix(cane,vec3(.319,.35,.243),patina.z*.62);
      diffuseColor.rgb=cane*(1.-.236*root)*mix(vec3(1.),vec3(.617,.698,.739),grove);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 du=dFdx(-vViewPosition),dv=dFdy(-vViewPosition);
      vec3 R=cross(dv,normal),S=cross(normal,du);
      vec3 slope=dFdx(patina.x)*R+dFdy(patina.x)*S;
      float det=dot(du,R);
      normal=normalize(normal-sign(det)*.0038*slope/max(.000001,abs(det)));
    `);
 };
 return m;
}
export function grove(parent,ctx,u,ornament){
 const r=rng(775802),sites=[],trees=[],trunks=new Map(),material=bark();
 const foliage=[0x679b33,0x699d3f,0x83af3d,0x549743,0x8bb834,0x529143,0x79ae3c,0x458c45].map(col);
 const site=(p,w,h,c,spin=r()*tau)=>{
   if(Math.abs(p.x)<30&&p.z<-51.5&&p.z>-110&&p.y>23.4){
     // Keep irregular windows in the canopy along the direction of the
     // midday sun. One larger opening brings light into the ruined shrine.
     let light=1.;
     const dy=p.y-20.26;
     const x=p.x-dy*.674,z=p.z-dy*1.14;
     for(const [a,b,rad]of [[.461,-58.67,2.151],[-.96,-66.34,1.12],[.527,-71.21,1.8],[-.39,-80.12,1.94],[.322,-91.89,2.4],[-.611,-100.98,1.614],[8.53,-83.944,4.13]]){
       const d=Math.sqrt((x-a)**2+(z-b)**2);
       light=Math.min(light,ramp(rad-.286,rad+w*.417,d));
     }
     if(sanctuary(p.x,p.z,-.69))light=Math.min(light,.295);
     if(Math.abs(p.x)<1.578&&noise(p.z*.28,p.y*.16)>.441)light*=.73;
     w*=.308+.692*light;h*=.414+.586*light;
   }
   if(p.x>92&&p.x<149&&p.z>-17&&p.z<17){
     const dx=p.x,dz=p.z-1.35;
     for(const slot of lanternWindows){
        const interval=Math.hypot(Math.max(0,Math.abs(dx-slot)-3.3),Math.max(0,Math.abs(dz)-4.9));
        if(interval<.6*w)w=Math.max(.53,interval*1.604);
        if(p.z>6&&p.y>16.1){
          const intercept=dx-.5833*dz,shade=Math.abs(intercept-slot);
          const ray=13.45+.875*dz;
          if(shade<3.16&&Math.abs(p.y-ray)<.58*h+2.9)w=Math.min(w,.41+.599*shade);
        }
     }
     h=Math.min(h,w*1.137);
   }
   sites.push([p.x,p.y,p.z,w,h,spin,c.r,c.g,c.b]);
 };
 function wood(x,z){
   const tile=Math.floor(x/36)+Math.floor(z/36)*32;
   if(!trunks.has(tile)){
     const b=new Batch();b.timberLod=[];trunks.set(tile,b);
   }
   return trunks.get(tile);
 }
 const camphor=new T.Mesh(meshData(gardenCamphor).bark,material);
 camphor.position.set(0,18,-122);camphor.name='萤火树 · 根和枝';
 camphor.castShadow=camphor.receiveShadow=true;
 parent.add(camphor);ctx.region.add(camphor,270);
 ctx.block(-.963,-122.96,.969,-121.11);
 for(let [x,y,z,d,k]of crownSites){
   const p=V(x,18+y,-122+z),h=d*(.597+.183*r());
   const high=ramp(3.1,9.32,y);
   const tone=col(0x397648).lerp(col(0x92bf31),high*.788+.17*r());
   site(p,d*1.14,h*1.17,tone);
   const b=wood(0,-122);
   for(let i=0;i<2;i++){
     let a=k*3.774+i*2.959;
     const N=V(Math.cos(a),1.1*r()-.4,Math.sin(a));
     let q=p.clone().addScaledVector(N,d*.209);
     let e=q.clone().addScaledVector(N,d*.147).addScaledVector(UP,d*.087);
     timber(b,[p,q,e],[.055,.038,.003],5,0x594633,a);
     if(i===0&&r()<.84)site(e,d*.57,h*.648,tone.clone().multiplyScalar(.93+r()*.224));
   }
 }
 // Lower combs broaden the profile of the two oldest horizontal boughs.
 for(let f of [-1,1])for(let j=0;j<4;j++){
   const p=V(f*(4.17+.551*j),22.76+r()*.714,-120.97+(r()-.17)*1.15);
   const end=p.clone().add(V(f*(.612+.826*r()),.57-.967*r(),.51+1.13*r()));
   timber(wood(0,-122),[p,p.clone().lerp(end,.686).addScaledVector(UP,.241),end],[.108,.051,.016],6,0x5e4932,j*2.491);
   site(end,2.89,1.719,col(0x599439));
 }
 const curve=(a,b,mid,steps)=>new T.CatmullRomCurve3([a,mid,b]).getPoints(steps);
 function tree(x,z,H,W=1,frame=0,slender=false,woodland=false){
    if(woodland&&Math.abs(x)<6&&z<-48&&z>-112){
      // Set the near row back from the curved public lane. The extra room
      // is for the buttress roots extending to either side of the trunk.
      if(sanctuary(x,z,.73))return;
      for(let i=0;i<12&&ctx.pathDist(x,z)<2.47+.062*H;i++)x+=Math.sign(x)*.137;
      if(Math.abs(x)<2.87||ctx.pathDist(x,z)<2.19+.042*H)return;
    }
    const y=ctx.height(x,z),roof=x>=96&&x<=144&&z>=-16&&z<=13&&y>11;
    if((roof?ctx.pathDist(x,z)<1.97:!ctx.canGrow(x,z,.41))||protectedSite(x,z,.73))return;
    const trunk=wood(x,z),phi=r()*tau;
    const base=V(x,y,z);
    const radius=H*(woodland?.025+.009*r():slender?.023:.032);
    // The hill has a pedestrian passage and a railway below it. Coast
    // obstacles are 2D, so a roof collider would also block the platforms.
    if(!roof)ctx.block(x-radius-.09,z-radius-.09,x+radius+.09,z+radius+.09);
      else (ctx.highObstacles??=[]).push([x,z,radius+.136]);
    const tip=base.clone().add(V((.546-r())*.174*H,.726*H,(.612-r())*.181*H));
    if(woodland&&Math.abs(x)<5.1)tip.x=x+Math.sign(x)*(.46-r())*1.13;
    const mid=base.clone().lerp(tip,.485).add(V(.039*H*Math.sin(phi),0,.022*H*Math.cos(phi)));
    const knee=base.clone().lerp(mid,.41).add(V(-.015*H,0,.008*H));
    const ground=base.clone().addScaledVector(UP,-.36);
    const barkColor=woodland?0x4c4938:0x624a36;
    const shaft=new T.CatmullRomCurve3([ground,knee,mid,mid.clone().lerp(tip,.466).add(V(.02*H,.0,-.016*H)),tip]);
    const points=shaft.getPoints(10);
    timber(trunk,points,points.map((p,i)=>radius*(1.19-.102*i+(i===0?.312:.0))),frame?15:woodland&&Math.abs(x)<9?14:10,barkColor,phi);
    for(let j=0;j<6;j++){
      const a=tau*j/6+r()*.342,d=V(Math.cos(a),0,Math.sin(a));
      const foot=base.clone().addScaledVector(d,radius*(woodland?3.1+r()*1.81:2.96));
      if(woodland&&Math.abs(x)<9){
        for(let i=0;i<9&&ctx.pathDist(foot.x,foot.z)<2.04;i++)foot.lerp(base,.19);
      }
      foot.y=ctx.height(foot.x,foot.z)-.146;
      const heel=base.clone().addScaledVector(d,radius*1.372);
      if(woodland&&Math.abs(x)<9&&ctx.pathDist(heel.x,heel.z)<1.97)heel.lerp(base,.42);
      heel.y=ctx.height(heel.x,heel.z)+.243;
      if(woodland){
        const knuckle=heel.clone().lerp(foot,.54).addScaledVector(V(-d.z,0,d.x),.214*(r()-.51));
        knuckle.y=ctx.height(knuckle.x,knuckle.z)+.09;
        const socket=base.clone().addScaledVector(UP,radius*(2.63+1.22*r()));
        timber(trunk,[socket,socket.clone().lerp(heel,.61),heel,knuckle,foot],[radius*.473,radius*.689,radius*.634,radius*.388,.029],7,0x494b31,a);
      }else timber(trunk,[knee,heel,foot],[radius*.65,radius*.467,radius*.094],6,0x554637,a);
    }
    const tone=woodland?col(0x1c7154).lerp(col(0x78ab26),.21+.691*r()):foliage[Math.floor(r()*foliage.length)];
    const limbs=slender?8:frame?12:woodland?7:9;
    const crownWidth=H*W*(slender?.311:woodland?.462:.541);
    for(let j=0;j<limbs;j++){
      const a=phi+j*2.399963+r()*.272;
      const dir=V(Math.cos(a),0,Math.sin(a)),cross=V(-dir.z,0,dir.x);
      const u=j/(limbs-1);
      const height=H*(slender?.323+.544*u:.606+.239*u+.062*r());
      const extension=(.417+.265*r())*crownWidth*(1.-.47*u*u);
      const end=base.clone().addScaledVector(dir,extension).addScaledVector(UP,height);
      end.x+=.036*H;
      if(frame&&end.z>z+1.14)end.y+=.152*H;
      const start=shaft.getPoint((woodland?.427:.37)+.42*u);
      const collar=start.clone().lerp(end,.32).addScaledVector(UP,.043*H);
      const hinge=start.clone().lerp(end,.644).addScaledVector(cross,H*(r()-.5)*.133).addScaledVector(UP,H*(r()-.65)*.081);
      if(woodland){
        collar.y-=.029*H;
        hinge.addScaledVector(cross,H*(r()-.5)*.067);
        hinge.y=mix(start.y,end.y,.624)+H*(r()-.57)*.059;
      }
      const path=new T.CatmullRomCurve3([start,collar,hinge,end]).getPoints(frame?7:woodland?10:5);
      timber(trunk,path,path.map((p,i)=>radius*(.514-.474*i/(path.length-1))),frame?8:woodland?7:5,0x644d39,a);
      const width=crownWidth*(.652+.259*r())*(slender?.91:1.);
      const shade=tone.clone().multiplyScalar(.68+.36*u+.162*r());
      site(end,width,width*(slender?1.82:.581+.154*r()),shade);
      for(let k=0;k<(frame?2:1);k++){
        const spur=hinge.clone().lerp(end,.698).addScaledVector(cross,(k?-1:1)*(.131+.146*r())*crownWidth);
        spur.y+=.027*H;
        timber(trunk,[hinge,hinge.clone().lerp(spur,.627).addScaledVector(UP,.027*H),spur],[radius*.205,radius*.103,.006],4,barkColor,a);
        site(spur,width*.744,width*(slender?.943:.539),shade.clone().multiplyScalar(.733+.29*r()));
      }
    }
    if(woodland&&Math.abs(x)<25){
      const sail=slender?.432:.276,swale=tip.clone().addScaledVector(UP,.024*H);
      site(swale,H*sail,H*.237,tone.clone().multiplyScalar(.81),phi);
    }
    trees.push([x,z,H,radius,woodland,shaft]);
    if(woodland&&H>7.1&&r()<.62){
       const h=.381+.184*r();
       const basePoint=shaft.getPoint(h);
       const bearing=r()*tau;
       const length=H*(.116+.094*r());
       const d=V(Math.cos(bearing),0,Math.sin(bearing));
       const arm=basePoint.clone().addScaledVector(d,length).addScaledVector(UP,.19+.89*r());
       if(Math.abs(arm.x)>2.17||arm.y>y+3.29){
         timber(trunk,[basePoint,basePoint.clone().lerp(arm,.412).addScaledVector(UP,.42),arm],[.129,.076,.017],6,barkColor,phi);
         site(arm,1.46+.92*r(),.787+.74*r(),tone.clone().multiplyScalar(.787));
       }
    }
    if(!frame)return;
    const sign=Math.sign(x);
    // A single low lateral bough reaches in above the opening view. Its tips
    // are individually posed to leave the whale's trajectory open.
    const bend=V(sign*(Math.abs(x)-.891),y+3.68,z+.686);
    const arm=V(sign*(Math.abs(x)-1.971),y+4.241,z+1.496);
    const end=V(sign*(sign>0?2.532:3.81),y+(sign>0?3.948:4.447),z+2.266);
    const branch=new T.CatmullRomCurve3([shaft.getPoint(.434),bend,arm,end]).getPoints(11);
    timber(trunk,branch,branch.map((q,i)=>radius*(.59-.539*i/11)),10,0x584731,phi);
    for(let i=0;i<7;i++){
       const f=i/6;
       const root=branch[3+Math.floor(f*7)];
       const p=root.clone().add(V(-sign*(.36+.416*r()),.161+.654*r(),(i%2?1:-1)*(.246+.677*r())));
       timber(trunk,curve(root,p,root.clone().lerp(p,.523).addScaledVector(UP,.073),3),[.056,.046,.022,.008],5,0x624e3b,phi+i);
       const width=1.35+.873*r();
       site(p,width,width*.719,tone.clone().multiplyScalar(.756+.427*r()));
    }
 }
 tree(6.13,-45.36,8.19,1.11,1);
 tree(-6.89,-45.031,8.53,1.,1);
 for(const v of [
   [-8.31,-53.5,8.14],[7.86,-53.42,7.467],[-13.2,-55.34,8.74],[13.45,-54.46,9.127],
   [-9.406,-109.16,8.533],[8.574,-110.23,7.19],[-12.38,-112.62,8.993],[11.48,-106.61,8.2],
   [-14.22,-119.4,7.54],[12.67,-117.25,7.637],[13.49,-124.562,8.17],[-11.2,-126.12,6.35],
   [-17.62,-45.8,7.08],[15.36,-45.21,6.27],[24.65,-46.17,5.54],[45.72,-44.36,7.44],
   [-28.29,-43.47,6.76],[-41.81,-39.17,6.71],[-46.09,-31.21,7.53],
   [-30.47,-29.28,5.12],[41.89,-20.73,4.718],[50.73,-32.65,6.88],[-40.45,-21.73,4.94],
   [17.88,-24.47,4.131],[-19.08,-22.27,4.056],[10.83,310.72,5.41],[-9.37,310.74,6.65],
   [5.44,325.25,6.311],[18.37,328.61,5.17],[16.59,337.73,6.28],[7.06,346.12,6.48],
   [43.29,308.73,5.42],[48.99,317.68,6.46],[51.14,342.57,4.612],[32.74,343.91,5.23],
   [-18.91,339.47,6.12],[-21.18,329.37,7.42],[-14.72,352.39,5.71]
 ])tree(...v);
 for(let j=0;j<51;j++){
   const x=(j%2?-1:1)*(37+49*r()),z=-49-44*r();
   if(trees.some(([a,b])=>(x-a)**2+(z-b)**2<5.13**2))continue;
   tree(x,z,3.78+r()*5.13,1.07,0,r()<.246);
 }
 for(const [x,z,h]of [[-17.32,324.53,5.72],[-19.86,320.16,5.93],[-19.18,314.86,6.84],[8.75,316.7,5.49],[13.47,339.17,5.24],[42.65,308.16,6.02]])tree(x,z,h,1.,0,true);
 // A winding, vaulted woodland. Wider bays correspond to small pools of
 // sunlight. Staggering the young and mature stems preserves the sightline
 // along the path and the low branches below the main green canopy.
 const scatter=rng(3608);
 for(const [x,z,h,w]of [
  [4.78,-53.3,10.63,1.18],[-4.28,-55.6,13.42,1.06],
  [3.53,-60.67,14.48,1.121],[-6.75,-63.76,11.88,1.307],
  [5.45,-65.81,12.17,1.144],[-3.366,-68.494,14.39,1.069],
  [-5.887,-75.791,11.286,1.063],[3.519,-76.43,12.798,1.136],
  [4.87,-82.842,14.477,1.15],[-3.41,-83.18,12.138,1.104],
  [3.372,-88.54,13.286,1.217],[-5.166,-89.993,11.32,1.217],
  [-3.5,-96.559,14.339,1.062],[5.128,-99.62,13.954,1.167],
  [-4.437,-104.414,12.449,1.105],[3.668,-106.522,11.22,1.169]
 ])tree(x,z,h,w,0,false,true);
 for(let j=0;j<570;j++){
   const x=(j%2?1:-1)*(7.12+scatter()*35.3),z=-51.53-scatter()*61.379;
   const rim=ramp(32.,43.,Math.abs(x));
   if(scatter()<rim*.83)continue;
   const H=9.02+scatter()*7.21;
   if(trees.some(([a,b,h])=>(x-a)**2+(z-b)**2<(.23*(h+H))**2))continue;
   tree(x,z,H,1.102+scatter()*.24,0,scatter()<.077,true);
 }
 for(let j=0;j<245;j++){
   const x=(j%2?1:-1)*(3.04+scatter()*35.46),z=-53.46-scatter()*55.627;
   if(trees.some(([a,b])=>(x-a)**2+(z-b)**2<3.89**2))continue;
   tree(x,z,3.413+scatter()*4.286,.92+scatter()*.313,0,false,true);
 }
 // Woodland on the long tunnel roof. The positive-Z side remains low in
 // front of the lights. The denser ridge lines up behind the glass openings.
 for(let j=0;j<139;j++){
   const x=95.17+49.86*scatter(),z=-5.93-10.43*scatter();
   if(roofOpening(x,z,1.14)||trees.some(([a,b])=>(x-a)**2+(z-b)**2<4.776**2))continue;
   const H=5.899+5.24*scatter();
   tree(x,z,H,1.12+scatter()*.231,0,scatter()<.092,true);
 }
 for(const [x,z,h]of [[97.1,9.87,5.067],[101.4,11.67,6.49],[112.6,10.76,5.24],[113.72,13.05,4.32],[124.18,8.83,4.81],[125.5,13.07,5.21],[135.5,9.67,5.028],[136.17,12.89,4.213],[144.15,10.64,6.37]]){
    if(roofOpening(x,z,1.07)||lanternWindows.some(slot=>Math.abs(x-.5833*(z-1.35)-slot)<3.42))continue;
    tree(x,z,h,1.09,0,false,true);
 }
 // Slender, low-crowned saplings form layered silhouettes beyond the
 // forest footpaths. The main gap at the end frames the firefly tree.
 for(let j=0;j<237;j++){
   const x=(j%2?1:-1)*(6.66+scatter()**1.23*28.52),z=-60.11-58.376*scatter();
   if(trees.some(([a,b])=>(x-a)**2+(z-b)**2<3.12**2)||sanctuary(x,z,2.17))continue;
   if(z> -101&&noise(.114*x,.137*z)<.424)continue;
   tree(x,z,4.057+scatter()*3.41,1.14+scatter()*.241,0,true,true);
 }
 for(const [x,z,h] of [[100.02,9.24,3.593],[110.88,12.24,4.687],[117.15,9.91,4.81],[124.98,11.86,4.364],[134.71,10.823,4.28],[139.17,12.91,4.061],[141.318,8.121,4.671]]){
   if(roofOpening(x,z,1.08)||trees.some(([a,b])=>(x-a)**2+(z-b)**2<3.091**2))continue;
   if(lanternWindows.some(slot=>Math.abs(x-.5833*(z-1.35)-slot)<3.21))continue;
   tree(x,z,h,1.18,0,true,true);
 }
 // Each wind-trained tree starts near-vertical, bends back at its elbow,
 // then fans horizontally over needle pads facing out towards the water.
 function coastalPine(x,z,H,drift){
   if(!ctx.canGrow(x,z,.52)||ctx.pathDist(x,z)<2.25)return;
   const o=V(x,ctx.height(x,z),z),d=V(Math.cos(drift),0,Math.sin(drift)),c=V(-d.z,0,d.x);
   const p=(u,v,w=0)=>o.clone().addScaledVector(d,u*H).addScaledVector(UP,v*H).addScaledVector(c,w*H);
   const shaft=new T.CatmullRomCurve3([p(0,-.12),p(-.011,.197),p(.16,.314),p(.195,.472,.021),p(.389,.632,.07),p(.723,.773,.063),p(.887,.84,.01)]);
   const trunk=wood(x,z),seg=shaft.getPoints(23);
   timber(trunk,seg,seg.map((q,i)=>H*(.008+.055*(1.-i/23)**1.33)),10,0x493833,r()*tau);
   for(let j=0;j<5;j++){
     const a=j*2.39997;
     const toe=p(.223*Math.cos(a),0,.26*Math.sin(a));
     toe.y=ctx.height(toe.x,toe.z)-.118;
     const q=toe.clone().lerp(o,.573).addScaledVector(UP,.122);
     timber(trunk,[shaft.getPoint(.143),q,toe],[.112,.092,.019],7,0x544338,a);
   }
   const needles=[0x386b40,0x387842,0x528229,0x659532,0x477a42].map(col);
   for(let i=0;i<13;i++){
     const t=i/12,a=2.4*i;
     const socket=shaft.getPoint(.318+.623*t),span=H*(.953-.494*t);
     const tip=socket.clone().addScaledVector(d,span*(.134+.411*Math.cos(a))).addScaledVector(c,span*.413*Math.sin(a));
     tip.y=o.y+H*(.527+.486*t)+.088*Math.sin(a);
     const mid=socket.clone().lerp(tip,.657).addScaledVector(UP,-span*.078);
     const branch=curve(socket,tip,mid,6);
     timber(trunk,branch,branch.map((_,j)=>H*(.024-.021*j/6)),7,0x5c4839,a);
     const tone=needles[i%5].clone().multiplyScalar(.752+t*.334);
     const width=H*(.483+.284*r());
     site(tip,width,width*(.284+.13*r()),tone,a);
     const end=tip.clone().addScaledVector(c,.106*span).addScaledVector(d,.172*span).addScaledVector(UP,.064*span);
     timber(trunk,[mid,mid.clone().lerp(end,.64),end],[.034,.026,.003],5,0x524639,a);
     site(end,width*.684,width*.251,tone.clone().multiplyScalar(1.046),a+.571);
   }
   ctx.block(x-.211,z-.211,x+.211,z+.211);
 }
 for(const p of [[149.591,-7.896,3.53,.427],[158.273,-11.637,3.834,.575],[162.286,-14.153,2.683,.462]])coastalPine(...p);
 for(const [i,b]of trunks){
   let stem=b.send(parent,material,true,true);
   stem.name='樟树林 · '+i;
   stem.userData.lowIndex=b.timberLod;ctx.region.add(stem,235);
 }
 ornament?.(site,trees);
 return canopy(parent,sites,u);
}
