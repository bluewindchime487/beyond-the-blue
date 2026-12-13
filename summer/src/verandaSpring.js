import * as T from 'three';
import {V,rng,mix,tau,ramp,paint} from './core.js';
import {Craft} from './festivalCraft.js';
const sin=Math.sin,cos=Math.cos,spring=.524;

const rind=/*glsl*/`
uniform sampler2D vNoise;
uniform float vNight,vClock;
uniform vec3 vSun;
vec3 skin(vec3 p){
  vec3 K=normalize(p);
  vec2 uv=K.xz*.21+K.y*vec2(.173,.317);
  vec4 fine=texture2D(vNoise,uv*3.447);
  vec4 rough=texture2D(vNoise,uv*1.833);
  vec4 blot=texture2D(vNoise,uv*.674);
  float meridian=atan(K.z,K.x);
  float lat=asin(clamp(K.y,-1.,1.));
  float jag=.73*(rough.b-.5)+.65*(blot.g-.5)+.44*(rough.g-.5)+.22*(fine.g-.5);
  float theta=meridian*11.+.81*sin(meridian*3.+.717*lat)+.49*cos(meridian*5.-1.6*lat)+jag*3.37+.56*sin(5.13*lat);
  float stripe=.52+.5*cos(theta)+.166*cos(2.*theta+.14)+.322*(rough.b-.5)+.091*(rough.r-.5);
  float deep=smoothstep(.605,.719,stripe);
  float green=smoothstep(.323,.506,stripe);
  float freckles=smoothstep(.612,.723,.34*rough.b+.35*rough.g+.31*fine.r);
  vec3 l=mix(vec3(.246,.447,.054),vec3(.442,.682,.079),.17+.34*rough.b+.34*blot.a+.15*rough.g);
  vec3 d=mix(vec3(.008,.067,.029),vec3(.024,.17,.053),.32*rough.a+.33*rough.b+.35*rough.g);
  l=mix(l,vec3(.131,.359,.048),green);
  vec3 m=mix(l,d,deep)+mix(vec3(.091,.118,.018),vec3(.049,.067,.025),deep)*freckles;
  float spot=smoothstep(.713,.934,-K.y+.18*(blot.b-.5));
  float pole=smoothstep(.959,.999,K.y);
  m=mix(m,vec3(.703,.661,.242),spot*.69);
  m=mix(m,vec3(.061,.133,.014),pole*.72);
  return max(vec3(.0),m*(.891+.176*(rough.r-.5)+.31*(blot.b-.5)+.33*(blot.a-.5)));
}
float sq(float x){return x*x;}
vec3 wetShine(vec3 R){
  vec2 v=R.xz*vec2(1.,.913);
  float skySpot=texture2D(vNoise,v*.119+vec2(vClock*.000677,.0)).b;
  float day=1.-vNight,bright=pow(max(.0,dot(R,vSun)),96.);
  vec3 reflected=mix(vec3(.125,.394,.468),vec3(.407,.871,1.),smoothstep(.23,.65,skySpot));
  float speck=pow(max(.0,dot(R,normalize(vec3(-.31,.622,-.721)))),47.);
  return reflected*(.39+.61*day)*(.246+.795*smoothstep(.28,.97,R.y))
    +vec3(1.,.954,.876)*(bright*day*2.71+.41*speck);
}`;
function fruitMaterial(uniforms){
  const mat=new T.MeshLambertMaterial();
  mat.onBeforeCompile=p=>{
    Object.assign(p.uniforms,uniforms);
    p.vertexShader='varying vec3 fruit,located;\n'+p.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      fruit=position;located=(modelMatrix*vec4(position,1.)).xyz;`);
    p.fragmentShader=rind+'\nvarying vec3 fruit,located;\n'+p.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=skin(fruit);')
      .replace('#include <opaque_fragment>',`
        vec3 e=normalize(cameraPosition-located);
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        vec3 reflected=reflect(-e,n);
        float edge=pow(max(0.,1.-dot(e,n)),3.);
        float wet=1.-smoothstep(.022,.071,located.y-13.874);
        float m=exp(-147.*abs(located.y-13.874));
        outgoingLight+=wetShine(reflected)*(.157+.521*edge+.149*wet);
        outgoingLight+=vec3(.584,.912,.945)*m*.27;
        outgoingLight+=vNight*vec3(.45,.587,.369)*diffuseColor.rgb;
        #include <opaque_fragment>`);
  };
  return mat;
}
// The refracted silhouettes use the exact two animated object transforms,
// avoiding a second rendering of the world for this small area of water.
const glass=/*glsl*/`
  varying vec2 spot;
  varying vec3 realP;
  uniform vec4 green0,green1;
  uniform mat3 inv0,inv1;
  uniform float drop;
  vec2 wake(vec2 p,float age,float velocity,float damping){
    float r=max(.0001,length(p));
    float q=r-age*velocity;
    float f=exp(-sq(q/.159)-age*damping)*smoothstep(0.,.053,age);
    return p/r*f*(sin(94.*q)+.35*cos(137.*q));
  }
  vec2 halo(vec2 p,vec4 melon){
    vec2 d=p-melon.xz;
    float r=length(d);
    float edge=sqrt(max(.0,sq(melon.w)-sq(.524-melon.y)));
    float trace=exp(-sq((r-edge-.013)*71.));
    return d/max(.0001,r)*trace;
  }
  vec3 under(vec3 origin,vec3 dir,vec4 fruit,mat3 inv){
    vec3 p=origin-fruit.xyz;
    float t=dot(p,dir),d=t*t-dot(p,p)+fruit.w*fruit.w;
    if(d<.0)return vec3(-1.);
    float k=-t-sqrt(d);
    if(k<-.036||k>.53)return vec3(-1.);
    vec3 n=normalize(p+k*dir);
    vec3 c=skin(inv*n);
    float rim=clamp(-dot(dir,n),.0,1.);
    vec3 green=c*(.39+.57*max(.0,dot(vSun,n)))+.084*vec3(.233,.657,.723);
    vec3 tint=mix(green,vec3(.014,.194,.233),.091+.67*min(.73,k*2.1)+.169*(1.-rim));
    return tint;
  }
  void main(){
    float T=vClock;
    vec2 p=spot;
    vec3 E=normalize(cameraPosition-realP);
    vec2 source=p-vec2(-.398,-.122);
    vec4 texel=texture2D(vNoise,.83*p+vec2(.019,.041)*T);
    vec4 n=texture2D(vNoise,.526*p-vec2(.033,.006)*T);
    vec2 norm=vec2(.067*sin(26.4*p.x+12.8*p.y+1.61*T)+.036*sin(19.*p.y-2.5*T),.051*cos(9.2*p.x+16.7*p.y-2.21*T));
    norm+=.097*(texel.ba+vec2(n.b,n.a)-1.);
    float pulse=exp(-.67*drop)*3.+1.;
    float r=length(source);
    norm+=source/max(.0001,r)*.078*pulse*exp(-r*5.12)*sin(67.*r-15.67*T);
    float impact=0.;
    if(drop<6.){
      for(int i=0;i<5;i++){
        float t=drop-.359-.389*float(i);
        if(t>.0){
          vec2 w=wake(source,t,.656,1.32);
          norm+=w*.226;
          impact+=max(.0,length(w)-.369);
        }
      }
      norm+=.142*wake(p-green0.xz,max(.0,drop-.63),.474,1.17);
      norm+=.151*wake(p-green1.xz,max(.0,drop-.93),.471,1.23);
    }
    float currentPower=length(norm);
    vec2 contact=halo(p,green0)+halo(p,green1);
    norm+=contact*.157;
    float d=length(p);
    norm+=normalize(p+vec2(.0001))*.362*smoothstep(.586,.627,d);
    vec3 N=normalize(vec3(norm.x,1.,norm.y));
    vec3 R=reflect(-E,N),ray=refract(-E,N,.7482);
    vec3 pos=vec3(p.x,.524,p.y),c=under(pos,ray,green0,inv0);
    if(c.r<.0)c=under(pos,ray,green1,inv1);
    float fruit=step(.0,c.r);
    vec2 foot=p+ray.xz*.342/max(.43,-ray.y);
    vec4 bed=texture2D(vNoise,foot*.387);
    float shade=1.-.49*exp(-27.*dot(foot-green0.xz,foot-green0.xz))-.39*exp(-43.*dot(foot-green1.xz,foot-green1.xz));
    float wall=smoothstep(.389,.671,length(foot));
    vec3 bottom=mix(vec3(.007,.112,.173),vec3(.041,.366,.329),.45*bed.a+.33*bed.b+.22*bed.g);
    vec2 q=foot*.829+vec2(.018*T,.005*T)+norm*.109;
    vec2 glaze=texture2D(vNoise,q).ab-texture2D(vNoise,q*.91-.012*T).ab;
    float caustic=exp(-sq(11.5*glaze.x))*exp(-sq(1.42*glaze.y))+.45*exp(-sq(17.*glaze.y));
    bottom=(bottom+.053*caustic*vec3(.33,1.,.85))*shade;
    bottom=mix(bottom,vec3(.021,.072,.076),wall);
    c=mix(bottom,c,fruit);
    float eta=pow(1.-clamp(dot(E,N),.0,1.),3.);
    vec3 reflected=wetShine(R);
    vec2 uv=R.xz/(1.+R.y*.75)*.207+vec2(.0009*T,.0);
    vec4 tree=texture2D(vNoise,uv);
    float leaf=.33*tree.g+.29*tree.b+.38*tree.a;
    float sky=smoothstep(.434,.639,leaf);
    vec3 blue=mix(vec3(.024,.151,.106),vec3(.125,.565,.927),sky);
    blue=mix(blue,vec3(.87,.969,1.),smoothstep(.633,.86,leaf)*.82);
    float glint=pow(max(.0,dot(R,vSun)),83.)*1.7;
    float milk=pow(max(.0,dot(R,normalize(vec3(-.37,1.,.21)))),98.)*.521;
    vec3 glare=vec3(.913,.992,1.)*(glint+.22*milk+impact*.134);
    float foam=exp(-sq(r-.029)*3167.)*(.119+.551*sq(texel.b))*(1.+.65*impact);
    float brightness=.163+.197*smoothstep(.0,.61,d)+.321*eta;
    c=mix(c,blue,brightness);
    c+=glare*.689+reflected*.076;
    c+=vec3(.507,.923,1.)*(.135*length(contact)+foam+.162*smoothstep(.249,.417,currentPower));
    c=mix(c,c*vec3(.227,.416,.628)+vec3(.011,.042,.073),vNight);
    float alpha=mix(.726+.213*sky,.977,fruit);
    gl_FragColor=vec4(c,min(1.,alpha+.189*impact+.17*length(contact)));
  }
`;
function waterMaterial(uniforms){
  return new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
    vertexShader:`varying vec2 spot; varying vec3 realP;
      void main(){
        spot=position.xz;
        realP=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(realP,1.);
      }`,
    fragmentShader:rind+glass
  });
}
function drops(rd){
  const b=new Craft();
  for(let i=0;i<38;i++){
    const a=rd()*tau,Y=.342+.596*rd(),w=Math.sqrt(1.-Y*Y)*1.009;
    const h=.0059+.019*rd()**2;
    b.ball(cos(a)*w,Y*1.044,sin(a)*w,h,h*1.38,h,0xa1dfab,6,4);
  }
  return b.geo();
}
export function springWell(A,W){
  const rd=rng(819),parts=A.data;
  const U={...A.finishes.uniforms,drop:{value:8}};
  const near=W.close;
  const pebble=new Craft(),lime=new Craft(),moss=new Craft();
  // Rounded shell gravel, darkening towards the centre of the throat.
  pebble.rod(0,.014,0,0,.021,0,.683,0x154344,38);
  for(let j=0;j<210;j++){
    const r=.634*Math.sqrt(rd()),a=tau*rd(),h=.025+.05*rd();
    pebble.ball(r*cos(a),.029+rd()*.036,r*sin(a),h,h*(.281+.49*rd()),h*(.638+.6*rd()),[0x33645e,0x215156,0x39776b,0x70826f][j%4],6,4);
  }
  A.batch(near,pebble,'base',false);
  // Sea-moss pads and tiny leaves spill between a few capstones.
  for(let j=0;j<23;j++){
    const a=rd()*tau,y=[.504,.692,.168,.354][j%4],r=y>.6?.792:.858;
    for(let i=0;i<16;i++){
      const w=a+.187*(rd()-.5),R=r+(rd()-.5)*.067;
      const x=R*cos(w),z=R*sin(w),h=.008+.024*rd();
      const c=paint(j%3?0x53702c:0x688838,.543+.38*rd());if(y>.607&&(Math.hypot(x+.398,z-.615)<.177||x>.569))continue;
      moss.ball(x,y+(rd()-.5)*.024,z,h,h*.611,h*.865,c,6,4);
      if(rd()<.57)lime.rod(x,y,z,x+.018*rd(),y+.034+rd()*.043,z-.031*rd(),.0027,0x8d992e,4,.001);
    }
  }
  A.batch(near,moss,'leaves',false);A.batch(near,lime,'leaves',false);

  const fruit=fruitMaterial(U);
  const skins=[],dew=drops(rd),water=new T.MeshPhongMaterial({color:0xb0f4ec,specular:0xffffff,shininess:93,transparent:true,opacity:.59,depthWrite:false});
  const wglow=new T.MeshBasicMaterial({color:0xf1ffff,transparent:true,opacity:.82,depthWrite:false});
  for(let i=0;i<2;i++){
    const node=new T.Group();node.name='冷やし西瓜 '+i;
    const r=i?.159:.195;
    node.scale.setScalar(r);W.mid.add(node);
    A.mesh(node,parts.melon,fruit,true);
    A.mesh(node,parts.stem,A.finishes.material('base'),false);
    const beads=A.mesh(node,dew,water,false);beads.renderOrder=4;
    U['green'+i]={value:new T.Vector4(0,0,0,r)};
    U['inv'+i]={value:new T.Matrix3()};
    skins.push({node,r,beads});
  }
  const disc=new T.CircleGeometry(.676,64);disc.rotateX(-Math.PI/2);
  const pool=A.mesh(W.mid,disc,waterMaterial(U),false);pool.name='井泉 / cold spring';pool.renderOrder=2;pool.position.y=spring;
  const streamMat=new T.MeshBasicMaterial({color:0x96e2f3,transparent:true,opacity:.551,depthWrite:false});
  const pour=new Craft();
  const flow=[];
  for(let i=0;i<15;i++){
    let u=i/14;
    flow.push(V(-.504+.094*(1.-(1.-u)**1.8),.858-.349*(.079*u+.921*u*u),-.122));
  }
  pour.wire(flow,.0084,0xffffff,8);
  const ribbon=A.mesh(near,pour.geo(),streamMat,false);ribbon.renderOrder=4;
  const drips=new T.InstancedMesh(new T.SphereGeometry(1,7,4),wglow,36);
  drips.layers.set(1);drips.renderOrder=5;drips.boundingSphere=new T.Sphere(V(-.44,.68,-.122),.441);near.add(drips);
  const sample=Array.from({length:36},()=>[rd(),rd()*tau,rd(),rd()]);
  const p=new T.Object3D(),swing=new T.Matrix4();
  return (s,d)=>{
    const T=s.time,age=Math.min(8,s.wellTime??8);U.drop.value=age;
    const surge=ramp(.13,.388,age)*ramp(2.32,1.62,age);
    for(let i=0;i<2;i++){
      const {node,r,beads}=skins[i];
      const q=Math.max(0,age-(i?.769:.477));
      const damp=q<5?Math.exp(-1.038*q):0;
      const bob=damp*sin(q*9.71);
      const drift=.014*cos(1.82*T+i*3.)+damp*.052*sin(q*4.16);
      node.position.set((i?.226:-.146)+drift,(i?.472:.456)+.006*sin(T*3.+i*2.5)+.075*bob,
        (i?-.156:.073)+.014*sin(T*1.42+i)+.031*bob);
      node.rotation.set((i?-.417:.572)+.067*sin(T*1.79+i)+.173*bob,
        i+.197*cos(T*.49+i)+.097*damp*sin(q*6.),
        (i?1.063:-.689)+.092*sin(.913*T+i)+.346*damp*sin(q*6.713));
      beads.visible=d<8;
      const c=U['green'+i].value;
      c.set(node.position.x,node.position.y,node.position.z,r);
      U['inv'+i].value.setFromMatrix4(swing.makeRotationFromQuaternion(node.quaternion)).transpose();
    }
    if(!near.visible)return;
    streamMat.opacity=.398+.349*surge;
    for(let i=0;i<sample.length;i++){
      const [seed,angle,w,v]=sample[i];
      const u=(T*(.993+.656*w)+seed)%1;
      if(i<16){
        p.position.set(-.504+.094*(1-(1-u)**1.8)+.003*sin(i+u*10),.858-.349*(.079*u+.921*u*u),-.122+.004*cos(i+u*12));
        let r=(.0014+.0026*v)*(1.+1.13*surge);
        p.scale.set(r,.0125*(1.+surge),r);
      }else{
        let r=(.056+.048*w)*u*(1.+surge);
        p.position.set(-.408+r*cos(angle),spring+(.046+w*.053)*4.*u*(1.-u)*(1.+1.16*surge),-.122+r*sin(angle));
        p.scale.setScalar((.0018+.0028*v)*(1.+surge)*(1.-u*u));
      }
      p.updateMatrix();drips.setMatrixAt(i,p.matrix);
    }
    drips.instanceMatrix.needsUpdate=true;
  };
}
