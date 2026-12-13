import * as T from 'three';
import {V,standard,rng,paint,mix,ramp,tau} from './core.js';
import {Craft} from './festivalCraft.js';
import {enamel} from './verandaPrints.js';
const pi=Math.PI,sin=Math.sin,cos=Math.cos;
const pigments=[0x52efe4,0x86caf8,0x2450cc,0xfea032,0xffb136,0x1ba3b8,0x79d589,0xec5c95];
function bells(uniforms){
 return new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:/*glsl*/`
      attribute vec2 printID;
      varying vec2 style;
      varying vec3 N,local,where,inkHue;
      void main(){
        vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);
        where=q.xyz;local=position;
        N=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
        style=printID;
        inkHue=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*q;
      }`,
   fragmentShader:/*glsl*/`
      uniform sampler2D vEnamel,vNoise;
      uniform float vNight,vClock;
      uniform vec3 vSun;
      varying vec2 style;
      varying vec3 N,local,where,inkHue;
      float sq(float x){return x*x;}
      void main(){
        vec3 E=normalize(cameraPosition-where);
        vec3 A=gl_FrontFacing?normalize(N):-normalize(N);
        vec3 R=reflect(-E,A);
        float p=atan(local.x,local.z)*.15915494+.5;
        float id=floor(style.x+.5);
        float y=clamp((.101-local.y)/.18,.001,.999);
        vec2 pos=vec2((mod(id,2.)+p)*.5,1.-(floor(id*.5)+y)*.14990234);
        vec4 paint=texture2D(vEnamel,pos);
        float eye=abs(dot(E,A));
        float edge=pow(1.-clamp(eye,.0,1.),2.32);
        float lip=exp(-sq((local.y+.071)*208.));
        float cut=exp(-sq((local.y+.056)*535.));
        float sky=smoothstep(-.014,.31,R.y);
        vec2 plate=R.xz/(1.+abs(R.y))*.399;
        vec4 dappling=texture2D(vNoise,plate*.61+vec2(.041,.0008)*vClock*.11);
        float gap=smoothstep(.44,.664,dappling.b*.45+dappling.a*.55);
        float trellis=1.-smoothstep(.063,.16,abs(fract(plate.x*9.651)-.5));
        float crossbar=1.-smoothstep(.064,.169,abs(fract(plate.y*7.11)-.5));
        float sunpatch=(1.-.75*max(trellis,crossbar))*gap;
        vec3 skyColor=mix(vec3(.039,.196,.155),vec3(.668,.951,1.),sunpatch);
        vec3 surroundings=mix(vec3(.12,.356,.339),skyColor,sky);
        float strip=exp(-sq((R.y-.164)*15.35))*smoothstep(.036,.2,abs(R.x));
        float horizon=exp(-sq((R.y-.021)*58.63));
        float streak=exp(-sq((R.x+.721)*20.93))*smoothstep(.16,.428,R.y);
        float amber=exp(-sq((R.x+.422)*18.34)-sq((R.y-.281)*10.6));
        float sparkle=pow(max(.0,dot(R,vSun)),173.)*2.647;
        float glint=pow(max(.0,dot(R,normalize(vec3(-.17,.84,.431)))),318.)*2.1;
        float lobe=pow(max(.0,dot(R,normalize(vec3(-.517,.289,.619)))),107.);
        vec3 spec=vec3(.91,.989,1.)*(.77*strip+.6*horizon+.375*streak+glint+sparkle+.92*lobe);
        spec+=vec3(1.186,.65,.243)*amber*(1.+4.*vNight);
        float cap=smoothstep(.067,.094,local.y);
        vec3 tint=mix(inkHue,vec3(.914,.982,1.),.174+.13*cut);
        vec3 glass=mix(surroundings,tint,.498+.341*lip);
        glass+=spec+vec3(.761,.924,1.)*(.35*edge+.336*cut+.247*cap);
        float opacity=.269+.491*edge+.117*sky+.442*lip+.353*cut+.128*cap+.557*spec.r;
        if(!gl_FrontFacing){
          opacity*=.665;
          paint.a*=.451;
          glass=mix(glass,inkHue,.49);
        }
        vec3 enamel=paint.rgb*(.751+.272*max(.0,dot(A,vSun))+.214*eye)+spec*.511;
        vec3 c=mix(glass,enamel,paint.a);
        c=mix(c,c*vec3(.852,.779,.695)+spec*.25+vec3(.028,.016,.024),vNight);
        gl_FragColor=vec4(c,min(1.,max(opacity,paint.a)));
      }`
 });
}
function paper(uniforms){
 const m=standard({vertexColors:false,side:T.DoubleSide,alphaTest:.237});
 m.onBeforeCompile=p=>{
   Object.assign(p.uniforms,uniforms);
   const top='varying vec2 stripTex; uniform float vClock,vNight,vGust;\n';
   p.vertexShader=top+'attribute vec2 printID;\n'+p.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float flap=1.-uv.y;
     float wave=vClock*5.73+printID.y+flap*1.96;
     float gust=vGust*.673+.35;
     float angle=flap*(.275*sin(wave)+.153*cos(wave*1.467))*gust;
     transformed.z+=flap*flap*(.011+.012*cos(wave)+.013*gust*sin(.741*wave));
     transformed.z+=sin(angle)*position.x;
     transformed.x*=cos(angle);
     transformed.y+=.003*flap*cos(wave);
     stripTex=vec2((printID.x+.006+uv.x*.988)/8.,(.39648*uv.y+.000976));
   `);
   p.fragmentShader=top+'uniform sampler2D vEnamel,vNoise;\n'+p.fragmentShader
     .replace('#include <color_fragment>',`
       #include <color_fragment>
       vec4 ink=texture2D(vEnamel,stripTex);
       float grain=texture2D(vNoise,stripTex*3.).g;
       diffuseColor.rgb=ink.rgb*(.939+.121*grain);
       diffuseColor.a=ink.a;`)
     .replace('#include <opaque_fragment>',`
       outgoingLight+=diffuseColor.rgb*(.282+vNight*.42);
       #include <opaque_fragment>`);
 };
 return m;
}
export function windChimes(A,G){
 const b=new Craft(),h=new Craft(),lights=new Craft();
 const rd=rng(2714),strings=[],U={...A.finishes.uniforms,vGust:{value:0},vEnamel:{value:enamel()}};
 function add(x,y,z,k,r,yaw,height=2.734){
   strings.push({x,y,z,k,r,yaw,top:height,seed:rd()*tau,length:height-y});
 }
 function spar(x,z,X,Z,y){
   b.rod(x,y,z,X,y,Z,.032,0xc17e42,12);
   b.rod(x,y-.019,z,X,y-.019,Z,.016,0x814630,8);
   for(let i=0;i<=10;i++){
     const t=i/10;
     let v=mix(x,X,t),w=mix(z,Z,t);
     const L=V(X-x,0,Z-z).normalize();
     for(let q=-1;q<=1;q++){
       const a=V(v,y,w).addScaledVector(L,q*.011);
       h.pole(a,a.clone().addScaledVector(L,.008),.037,.037,0x462924,9,false);
     }
     if(i%2===1)b.rod(v,y,w,v,2.982,w,.006,0x393738,6);
   }
 }
 spar(-3.8,-1.221,3.8,-1.221,2.734);
 spar(-3.8,1.941,3.8,1.941,2.734);
 spar(3.34,-1.221,3.34,1.941,2.731);
 spar(-3.36,-1.221,-3.36,1.941,2.731);
 for(let j=0;j<13;j++){
   const x=-3.37+j*.602;
   const k=[1,5,3,7,2,6,4,1,0,2,3,7,5][j];
   let y=[2.409,2.273,2.395,2.261,2.403,2.211,2.303,2.467,2.235,2.42,2.195,2.342,2.268][j];
   const size=j===8?1.291:j===6?1.182:.883+rd()*.203;
   add(x,y,-1.221,k,size,j===8?-.488:-.258+.61*(rd()-.5));
 }
 for(let j=0;j<11;j++){
   add(-3.132+j*.611,2.322+.107*sin(j*1.441),1.941,[2,5,7,1,2,0,4,3,5,6,1][j],.916+rd()*.139,-.63+.513*rd());
 }
 for(let s of [-1,1])for(let j=0;j<4;j++){
   add(s*(s>0?3.34:3.36),2.322+.117*cos(j*2.5),-.661+j*.672,s>0?[1,0,2,7][j]:[6,7,5,0][j],.984+rd()*.177,-1.322+.284*rd(),2.731);
 }
 // A few isolated low notes under the central cross slats.
 for(const [x,y,z,k,r,a] of [[.536,2.219,-.601,5,1.096,.219],[-1.257,2.468,.663,7,.92,.19],[-2.271,2.241,-.47,0,1.1,-.63],[2.273,2.308,-.229,7,1.192,-1.17],[2.786,2.313,1.151,6,1,-1.15]]){
   add(x,y,z,k,r,a,2.788);h.hoop(x,2.795,z,.024,.008,0x734634,12,4);
 }
 for(const {x,z,top}of strings){
   h.ball(x,top-.038,z,.014,.018,.014,0xbd4827,8,5);
   h.ball(x,top-.061,z,.008,.012,.008,0xffcf73,8,4);
 }
 // Warm pin bulbs on a slack catenary below the outer beams.
 for(let row of [-1,1]){
   const at=u=>V((u-.5)*7.51,2.646-.109*Math.abs(sin(u*pi*4.)),row*2.276);
   b.wire(Array.from({length:45},(_,i)=>at(i/44)),.006,0x4a4230,5);
   for(let j=0;j<17;j++){
     const v=at((j+.493)/17);
     h.rod(v.x,v.y,v.z,v.x,v.y-.046,v.z,.019,0x976733,7);
     lights.ball(v.x,v.y-.072,v.z,.032,.041,.032,0xffc777,9,6);
   }
 }
 A.batch(G.mid,b,A.finishes.material('wood'));A.batch(G.close,h,'bronze',false);A.batch(G.mid,lights,'light',false);
 const hits=strings.map(()=>[V(),V(),V(),V()]);
 A.ctx.glassBells=hits;
 const print=new T.InstancedBufferAttribute(new Float32Array(strings.flatMap(o=>[o.k,o.seed])),2);
 function copies(name,model,mat,cast=false){
   const m=new T.InstancedMesh(model,mat,strings.length);
   m.geometry.setAttribute('printID',print);
   m.name=name;m.layers.set(1);m.boundingSphere=new T.Sphere(V(0,2.24,.28),4.747);
   m.castShadow=cast;m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);G.mid.add(m);return m;
 }
 const bell=copies('吹き硝子 · 薄玻璃',A.data.glass,bells(U));bell.renderOrder=6;
 const stopper=copies('Slip knots',A.data.stopper,A.finishes.material('bronze'));
 const tongue=copies('Furin tongues',A.data.tongue,A.finishes.material('bronze'));
 const tether=copies('Silk cords',new T.CylinderGeometry(.0038,.0038,1,5,1),new T.MeshLambertMaterial({color:0xb44529}));
 const card=copies('風の短冊',new T.PlaneGeometry(.119,.365,4,9).translate(0,-.1825,0),paper(U),true);
 strings.forEach(({k},j)=>bell.setColorAt(j,new T.Color(pigments[k])));
 const temp=new T.Object3D(),anchor=V(),release=V(),core=V(),below=V(),vert=V(0,1,0);
 const gesture=new T.Quaternion(),qTilt=new T.Quaternion(),spin=new T.Quaternion(),knock=new T.Quaternion();
 const angles=new T.Euler();
 function emit(holder,id,p,q,x,y=x){
   temp.position.copy(p);temp.quaternion.copy(q);temp.scale.set(x,y,x);temp.updateMatrix();holder.setMatrixAt(id,temp.matrix);
 }
 // Only the silhouettes matter beyond the pergola. Keep the same matrices,
 // firing order and painted surface when the lightweight geometry takes over.
 const simple=new Craft();
 simple.turn(0,0,0,[[-.076,.079],[-.063,.077],[-.024,.1],[.012,.104],[.053,.09],[.085,.058],[.099,.007]],0xffffff,12);
 const small=simple.geo(),wire=new T.CylinderGeometry(.004,.004,.25,4).translate(0,-.125,0);
 const simpleCard=new T.PlaneGeometry(.119,.365,1,3).translate(0,-.1825,0),fullCard=card.geometry;
  for(const g of [small,simpleCard])g.setAttribute('printID',print);
 const thread=new Float32Array(wire.attributes.position.count*3);
 const threadColor=new T.Color(0xae4334);
 for(let n=0;n<thread.length;n+=3)threadColor.toArray(thread,n);
 wire.setAttribute('color',new T.BufferAttribute(thread,3));
 return s=>{
   const close=G.close.visible;
   bell.geometry=close?A.data.glass:small;
   stopper.visible=close;
   tongue.geometry=close?A.data.tongue:wire;
   card.geometry=close?fullCard:simpleCard;
   const T=s.time,age=Math.min(9,s.ringTime??9);
   const wind=.612+.884*(s.wind??.51);
   U.vGust.value=ramp(.13,.478,age)*ramp(3.94,.93,age);
   for(let i=0;i<strings.length;i++){
     const {x,z,yaw,r,seed,length,top}=strings[i];
     const d=Math.hypot(x-1.446,z+1.221);
     const t=Math.max(0,age-.183-d*.117);
     const struck=T-(s.bellStrikes?.[i]??-30);
     const impulse=struck>=0&&struck<4.1?Math.exp(-1.19*struck)*ramp(0,.096,struck):0;
     const amp=(t<5?ramp(0,.147,t)*Math.exp(-.781*t)/(1.+d*.234):0)+impulse*.43;
     const gust=sin(t*7.231+seed*.147)*amp+1.19*impulse*sin(9.48*struck);
     const flow=.083*sin(1.527*T-z*.41+x*1.87)+.039*sin(2.432*T+seed);
     const bob=wind*(flow+.068)+.348*gust;
     const shift=wind*.074*cos(1.47*T+seed)+.18*gust;
     anchor.set(x,top,z);
     gesture.setFromEuler(angles.set(shift,0,bob,'XYZ'));
     spin.setFromAxisAngle(vert,yaw+.149*sin(1.937*T+seed)+.528*gust);
     core.set(0,-length,0).applyQuaternion(gesture).add(anchor);
     qTilt.copy(gesture).multiply(spin);
     emit(bell,i,core,qTilt,r);emit(stopper,i,core,qTilt,r);
     const L=length-.107*r;
     release.set(0,-L*.5,0).applyQuaternion(gesture).add(anchor);
     emit(tether,i,release,gesture,1,L);
     release.set(0,.096*r,0).applyQuaternion(gesture).add(core);
     const flick=amp*sin(11.99*t);
     knock.setFromEuler(angles.set(.09*cos(2.56*T+seed)+.133*flick,0,.532*flow+.061*sin(3.52*T+seed)+.323*flick));
     knock.premultiply(gesture);emit(tongue,i,release,knock,r);
     below.set(0,-.221*r,0).applyQuaternion(knock).add(release);
     const twist=.233*sin(2.633*T+seed)+amp*.78*cos(8.42*t);
     spin.setFromAxisAngle(vert,yaw+twist);
     knock.multiply(spin);
     qTilt.setFromEuler(angles.set(-.175+.158*sin(seed+T*2.866)-.391*amp,0,.143*cos(seed+T*2.31)+.113*gust));
     knock.multiply(qTilt);
     emit(card,i,below,knock,Math.min(1.234,r),Math.min(1.,r));
     if(close){
       hits[i][0].copy(core).add(G.main.position);
       for(let j=1;j<=3;j++)hits[i][j].set(0,-.117*(j-1),0).applyQuaternion(knock).add(below).add(G.main.position);
     }
   }
   for(const m of [bell,stopper,tongue,tether,card])m.instanceMatrix.needsUpdate=true;
 };
}
