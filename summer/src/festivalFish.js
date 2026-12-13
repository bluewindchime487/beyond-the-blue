import * as T from 'three';
import {V,tau} from './core.js';
import {C} from './festivalCraft.js';
import {festivalRyukin} from './festivalRyukin.js';
import {meshData} from './craft.js';
import {slatBox,tag} from './festivalGoods.js';

const {cos,sin,PI}=Math;

// The fins, forked tail and scales are an evaluated Blender sculpt. A wave
// travels down each spine, with a much softer response at the gills. The
// bodies follow three separate lanes and scatter outwards after the splash.
function school(o){
 const n=8;
 const uniforms={clock:o.studio.clock,dusk:o.studio.night,splash:{value:12}};
 const m=new T.ShaderMaterial({
    uniforms,vertexColors:true,side:T.DoubleSide,
    vertexShader:/* glsl */`
      varying vec3 ink,norm,pond;
      uniform float clock,splash;
      void main(){
         float seed=float(gl_InstanceID)*2.39996;
         vec3 p=position;
         float a=clock*(9.14+.81*cos(seed))+seed+2.6*(1.-exp(-3.*splash));
         float tail=1.-smoothstep(-.141,.016,p.x);
         float fluke=1.-smoothstep(-.083,-.034,p.x);
         float phase=a+p.x*28.;
         float pulse=.027+.014*exp(-1.24*splash);
         p.z+=sin(phase)*pulse*tail*tail+sin(a+.4)*.002;
         p.y+=fluke*sin(.73*a+2.*sign(p.z))*.005;
         p.x+=cos(phase)*.006*tail;
         vec3 c=color;
         int idx=gl_InstanceID;
         if(c.r>.44){
            float pale=sin(position.x*139.+seed)+.88*cos(position.y*162.+.41*seed)+.44*sin(position.z*154.);
            float mask=smoothstep(.23,.82,pale)*(1.-smoothstep(.34,.71,c.g));
            if(idx==1||idx==5)c=mix(c,vec3(1.,.883,.702),mask);
            if(idx==3)c=mix(c,vec3(.04,.055,.12),(.77+mask*.22)*(1.-smoothstep(.3,.68,c.g)));
            if(idx==6)c=mix(c,vec3(1.,.48,.034),1.-smoothstep(.28,.57,c.g));
            if(idx==2)c=mix(vec3(.87,.87,.77),c,smoothstep(.032,.043,p.x)+.12);
         }
         ink=c;
         vec3 N=normal;
         N.x-=tail*.49*cos(phase)*normal.z;
         norm=normalize(mat3(instanceMatrix)*N);
         pond=(instanceMatrix*vec4(p,1.)).xyz;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(pond,1.);
      }
    `,
    fragmentShader:/* glsl */`
      varying vec3 ink,norm,pond;
      uniform float clock,dusk;
      void main(){
        vec3 n=normalize(norm);
        if(!gl_FrontFacing)n=-n;
        float f=.608+.36*n.y+.22*max(.0,n.x);
        float ray=sin(pond.x*55.+clock*1.04)+cos(pond.z*68.+.91*clock+sin(pond.x*26.));
        float light=.28*pow(max(.0,1.-abs(ray)*.54),6.);
        float glint=pow(max(0.,dot(n,normalize(vec3(.34,.94,.24)))),32.);
        vec3 c=ink*(f+light)*mix(vec3(1.11,1.18,1.24),vec3(1.27,1.06,.9),dusk);
        c+=.19*glint+vec3(.00,.023,.048);
        gl_FragColor=vec4(c,1.);
      }
    `
 });
 const fish=new T.InstancedMesh(meshData(festivalRyukin).koi,m,n);
 fish.layers.set(1);fish.name='琉金 · 游鱼';
 fish.position.set(0,.605,.93);
 fish.instanceMatrix.setUsage(T.DynamicDrawUsage);
 fish.boundingSphere=new T.Sphere(V(0,0,0),.69);
 o.close.add(fish);
 const base=new T.CircleGeometry(.599,56);
 base.rotateX(-PI/2);
 const surface=new T.Mesh(base,new T.ShaderMaterial({
   uniforms,depthWrite:false,transparent:true,
   vertexShader:/* glsl */`
     varying vec2 point;
     void main(){
        point=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:/* glsl */`
     varying vec2 point;
     uniform float splash,clock,dusk;
     void main(){
       float r=length(point),t=clock;
       float a=sin(30.*point.x+sin(31.*point.y+t)+t);
       float b=cos(22.*point.y-t+1.7*a);
       float d=length(point+vec2(.022,-.051));
       float front=.69*splash-d;
       float wave=sin(front*68.)*smoothstep(-.038,.037,front)*(1.-smoothstep(.15,.55,front));
       float scatter=wave*exp(-.93*splash);
       float line=pow(max(.0,1.-abs(a+.85*b+.56*scatter)*.64),5.);
       float crest=smoothstep(.22,.94,scatter);
       float rim=smoothstep(.581,.599,r);
       float hot=sin(a*1.71+b+t*.51);
       float flare=pow(max(.0,hot),18.)*line;
       vec3 tint=mix(vec3(.14,.69,.91),vec3(.15,.53,.86),dusk);
       vec3 glint=mix(vec3(.91,1.,1.),vec3(1.,.79,.52),dusk);
       float h=clamp(crest+.57*rim+.19*line+.52*flare,0.,1.);
       vec3 c=mix(tint,glint,h);
       gl_FragColor=vec4(c,.071+.48*h+.11*abs(scatter));
     }`
 }));
 surface.name='水纹';surface.renderOrder=2;surface.position.copy(fish.position);surface.layers.set(1);o.mid.add(surface);
 const pose=new T.Object3D();
 o.ticks.push((s,d)=>{
   const dt=Number.isFinite(s.fishTime)?Math.min(14,Math.max(0,s.fishTime)):14;
   uniforms.splash.value=dt;
   if(!o.close.visible)return;
   const splash=(1.-Math.exp(-5.2*dt))*Math.exp(-1.28*dt);
   for(let j=0;j<n;j++){
      const band=j<2?0:j<5?1:2;
      const seed=2.399963*j;
      const speed=[.66,-.47,.391][band],phase=seed+s.time*.77;
      const turn=s.time*speed+tau*(j-(band===0?0:band===1?2:5))/(band===0?2:3)+2.2*band;
      const a=turn+.154*sin(phase)+speed*1.47*splash;
      const r=[.157,.30,.464][band]+.024*sin(.76*s.time+seed)+splash*(.162-.064*band);
      pose.position.set(r*cos(a),-.111-.017*(j%3)+.014*sin(phase),r*sin(a));
      pose.rotation.set(.12*sin(phase*1.93),-a-PI*.5*Math.sign(speed)+.117*cos(phase)-.62*splash*Math.sign(speed),.063*sin(phase*.89),'YXZ');
      pose.scale.setScalar(.846+.146*cos(1.73*j));
      pose.updateMatrix();fish.setMatrixAt(j,pose.matrix);
   }
   fish.instanceMatrix.needsUpdate=true;
 });
}

function basin(o){
 const {props,detail,random}=o;
 const wood=props.solid,metal=props.glaze,c=.93;
 const n=33;
 o.block(0,c,1.354,1.354);
 wood.turn(0,0,c,[[.013,.544],[.171,.55],[.637,.632],[.672,.634],[.673,.608],[.62,.608],[.268,.597],[.266,0]],0x8c6042,40);
 for(let i=0;i<n;i++){
    const a=tau*i/n;
    const stain=[0xcf8d58,0xd59d64,0xbb7d4c,0xba7948,0xd49b64][i%5];
    wood.at(0,0,c,0,a,0,m=>m.at(0,.346,.6,.151,0,0,b=>b.cob(0,0,0,.112,.607,.037,stain,.65)));
    for(const h of [.143,.548]){
      const r=.58+(h-.143)*.155;
      detail.glaze.ball((r+.016)*sin(a),h,(r+.016)*cos(a)+c,.0082,.0089,.0083,C.brass,7,4);
    }
 }
 for(const h of [.143,.548]){
    const r=.601+(h-.143)*.152;
    metal.turn(0,h,c,[[-.024,r-.007],[-.02,r],[.018,r+.004],[.021,r-.005]],0x596562,40);
    detail.glaze.hoop(0,h+.019,c,r+.003,.0035,C.brass,43,4);
 }
 wood.hoop(0,.668,c,.621,.033,0xdea572,46,7);
 // Painted lining and pebbles on the bottom catch the blue-green caustics.
 wood.turn(0,0,c,[[.635,.585],[.578,.583],[.312,.548],[.307,.432],[.291,.192],[.284,0]],0x218795,38);
 for(let j=0;j<69;j++){
    const a=tau*random(),r=random()**.58*.515;
    const color=[0x4c9893,0x74b6ba,0x558994,0x34838f][j%4];
    detail.solid.ball(r*sin(a),.297+r*.032,c+r*cos(a),.018+.016*random(),.008+.008*random(),.027,color,7,4);
 }
 for(const s of [-1,1]){
   const x=.639*s;
   metal.at(x,.49,c,0,0,PI*.5,b=>b.hoop(0,0,0,.087,.009,C.brass,18,5));
   metal.rod(x-.027,.565,c,x+.03,.565,c,.018,0x5a4a40,8);
 }
 school(o);
}
function scoop(o,x,y,z,color,tilt){
 o.props.solid.at(x,y,z,-1.19,0,tilt,b=>{
    b.hoop(0,0,0,.075,.006,color,18,5);
    b.rod(0,0,.071,0,0,.211,.008,color,7,.009);
    b.rod(0,-.001,0,0,.001,0,.072,0xffefd1,18);
 });
}
export function goldfish(o){
 basin(o);
 const {props,detail}=o;
 const b=props.solid;
 const palette=[0xe23d3c,0x2397ae,0xffbe43,0x3eaa81];
 for(let k=0;k<2;k++){
   const x=.962*(k?1:-1);
   slatBox(o,x,1,-.318,.791,.186,.469);
   for(let i=0;i<7;i++){
      const q=x+.093*(i-3),p=-.381+.081*(i%2);
      scoop(o,q,1.204+.048*(i%3),p,palette[(i+k)%4],(i-3)*.113);
   }
   props.print.sign('tape3',x,1.092,-.078,.43,.096);
 }
 // Rice-paper nets in the hanging display. Ceramic dipping bowls below.
 for(let j=0;j<8;j++){
    const x=(j-3.5)*.245;
    const a=.076*sin(j*1.72),h=1.664+.119*cos(j*1.1);
    b.rod(x,h+.128,-2.016,x,2.22,-2.016,.004,C.rope,5);
    scoop(o,x,h,-2.038,palette[j%4],a);
 }
 for(const x of [-.32,0,.32]){
    props.glaze.turn(x,1,.012,[[.0,.068],[.03,.069],[.055,.096],[.11,.13],[.12,.13],[.124,.122],[.079,.089],[.039,.056],[.039,0]],0xc9e7de,19);
    props.glaze.hoop(x,1.113,.012,.13,.0048,0x1d6586,19,4);
    detail.glaze.hoop(x,1.068,.012,.105,.0031,0x3d869b,19,4);
 }
 for(const [x,z] of [[-1.587,-.39],[1.526,-.367],[-.203,-.394],[.146,-.434]]){
    props.glass.turn(x,1,z,[[.0,.052],[.01,.092],[.041,.116],[.124,.122],[.256,.041],[.279,.018],[.313,.046],[.34,.064]],0x8dddf1,14);
    props.glaze.turn(x,1,z,[[.008,.071],[.046,.103],[.112,.114],[.117,.11],[.115,0]],0x65c0c9,13);
    b.hoop(x,1.284,z,.022,.006,0xe14543,12,5);
    detail.solid.ball(x,1.082,z+.101,.034,.019,.013,C.red,10,7);
    detail.solid.tri(V(x+.025,1.084,z+.101),V(x+.048,1.063,z+.103),V(x+.052,1.109,z+.104),0xf34028);
 }
 tag(o,.863,1,.119);
}
