import * as T from 'three';
import {V,canvasTex,standard,tau} from './core.js';
import {Craft} from './festivalCraft.js';

// Warm cast brass, sea-green vitreous enamel and vulcanised eyecups.
const ink=0x152d3a,iron=0x234955,enamel=0x29878b,jade=0x186269,cream=0xf1ecd6;
const gold=0xd6a65f,pale=0xf6dca0,shadow=0x101f31,black=0x192331;
const half=Math.PI*.5;

function mark(){
  return canvasTex(768,112,(g,w,h)=>{
    g.fillStyle='#123445';g.fillRect(0,0,w,h);
    g.strokeStyle='#dbb574';g.lineWidth=4;g.strokeRect(4,4,w-8,h-8);
    g.fillStyle='#fff0c4';g.textAlign='center';
    g.font='bold 68px "KaiTi","SimSun",serif';
    g.fillText('灯 屿  ·  观 鲸 镜',w*.5,80);
    for(const x of [69,w-69]){
      g.beginPath();g.moveTo(x-34,49);
      g.quadraticCurveTo(x-11,42,x,58);g.quadraticCurveTo(x+11,42,x+34,49);
      g.quadraticCurveTo(x+15,48,x,70);g.quadraticCurveTo(x-15,48,x-34,49);g.fill();
    }
  });
}

// One shaded material for the entire instrument. The glass is curved mesh,
// so a reflection slides across the pupil as the observer walks past.
function finish(day,sun){
  const m=standard();
  m.name='白昼灯塔 · 珐琅和镀膜';
  m.customProgramCacheKey=()=> 'lighthouse enamel';
  m.onBeforeCompile=p=>{
    Object.assign(p.uniforms,{scopeDay:day,scopeSun:sun,scopeMark:{value:markTexture}});
    p.vertexShader='attribute vec3 optic; varying vec3 coating;\n'+p.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncoating=optic;');
    p.fragmentShader=`
      uniform float scopeDay;uniform vec3 scopeSun;uniform sampler2D scopeMark;
      varying vec3 coating;
    `+p.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(coating.z>1.5)diffuseColor.rgb=texture2D(scopeMark,coating.xy).rgb;
    `).replace('#include <opaque_fragment>',`
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 E=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 R=reflect(-E,N);
      float glancing=pow(clamp(1.-dot(N,E),0.,1.),3.5);
      float sky=smoothstep(-.14,.27,R.y);
      float beacon=pow(max(0.,dot(R,vec3(-.14,.49,.86))),29.);
      vec3 blue=mix(vec3(.13,.23,.49),vec3(.55,.81,1.),scopeDay);
      vec3 amber=vec3(1.,.524,.223);
      vec3 streak=vec3(1.56,1.25,.83)*scopeDay*pow(max(0.,dot(R,scopeSun)),192.);
      vec3 lamp=(1.-scopeDay)*amber;
      streak+=lamp*beacon*1.56;
      float glint=pow(max(0.,1.-abs(R.y-.248)*4.25),4.)*smoothstep(-.48,.69,sin(10.*R.x-8.*R.z));
      if(coating.z>.5&&coating.z<1.5){
        float r=length(coating.xy);
        vec3 sapphire=mix(vec3(.003,.009,.023),vec3(.012,.102,.107),smoothstep(.273,.891,r));
        sapphire+=vec3(.058,.043,.203)*smoothstep(.78,.94,r);
        vec3 flash=vec3(.29,.83,.825)*glint*.76+blue*(.06+.38*sky);
        flash+=vec3(.071,.208,.209)*exp2(-200.*abs(r-.83));
        float dot1=dot(coating.xy-vec2(.39,.46),coating.xy-vec2(.39,.46));
        float dot2=dot(coating.xy-vec2(.225,.57),coating.xy-vec2(.225,.57));
        flash+=vec3(.96,1.,1.)*(exp2(-186.*dot1)+.67*exp2(-576.*dot2));
        outgoingLight=sapphire*(.22+.78*scopeDay)+flash*(.17+.83*scopeDay)+.77*streak;
        outgoingLight*=1.-.66*smoothstep(.87,1.,r);
      }else{
        vec3 c=diffuseColor.rgb;
        float brass=smoothstep(.116,.38,c.r-c.b);
        float gloss=.18+.82*smoothstep(.026,.094,c.g)+.34*brass;
        vec3 shine=blue*(sky*(.041+.18*glancing)+.09*glint);
        shine+=streak*.75;
        outgoingLight+=mix(shine,shine*vec3(1.83,1.1,.44),brass)*gloss;
        outgoingLight+=lamp*c*(.11+.29*max(0.,dot(N,vec3(-.14,.49,.86))));
      }
      #include <opaque_fragment>
    `);
  };
  const markTexture=mark();
  return m;
}

// A rounded die-cast shell. Lofted sections share a tangent on either
// side of a shoulder. The end plates have their own sharp perimeter.
function casting(b,sections,c,n=32){
  const start=b.p.length/3,sp=x=>Math.sign(x)*Math.pow(Math.abs(x),.69);
  const rings=sections.map(([z,w,h])=>Array.from({length:n},(_,j)=>{
    const a=tau*j/n;
    return V(w*sp(Math.sin(a)),h*sp(Math.cos(a)),z);
  }));
  for(let i=0;i<rings.length;i++)for(let j=0;j<n;j++){
    const v=rings[i][j];
    const along=V().subVectors(rings[Math.min(i+1,rings.length-1)][j],rings[Math.max(0,i-1)][j]);
    const tangent=V().subVectors(rings[i][(j+1)%n],rings[i][(j+n-1)%n]);
    b.add(v,along.cross(tangent).normalize(),sections[i][3]??c,.91+.09*v.y/sections[i][2]);
    if(!i)continue;
    const a=start+i*n+j,d=start+i*n+(j+1)%n;
    b.i.push(a-n,a,d-n,d-n,a,d);
  }
}

function pedestal(b){
  b.turn(0,0,0,[
    [-1.43,.138,ink,.55],[-1.419,.138],[-1.411,.134],[-1.403,.118],[-1.403,.091],
    [-1.39,.082],[-1.361,.075],[-1.34,.068],[-1.328,.068],[-1.31,.057],[-1.265,.046],
    [-.43,.044],[-.356,.046],[-.332,.046],[-.322,.05],[-.316,.063],[-.284,.063],[-.284,0]
  ],iron,28);
  b.turn(0,0,0,[[-1.34,.068],[-1.338,.071],[-1.327,.071],[-1.323,.064]],gold,28);
  b.turn(0,0,0,[[-.333,.046],[-.327,.051],[-.321,.052],[-.316,.049]],gold,24);
  b.turn(0,0,0,[[-.301,.063],[-.295,.068],[-.277,.068],[-.272,.062],[-.272,0]],gold,36);
  for(let j=0;j<8;j++){
    const a=tau*(j+.5)/8,x=.108*Math.sin(a),z=.108*Math.cos(a);
    b.rod(x,-1.404,z,x,-1.397,z,.012,ink,10);
    b.rod(x,-1.397,z,x,-1.389,z,.008,gold,6);
  }
  // Brass clamp joining the rear of the column to the round handrail.
  b.at(0,-.39,0,0,Math.PI-.122,0,q=>{
    q.board(0,0,.075,.101,.067,.106,.009,ink);
    q.turn(0,0,0,[[-.034,.045],[-.029,.051],[.029,.051],[.034,.045]],jade,20);
    for(const x of [-.038,.038])q.rod(x,.029,.043,x,.039,.043,.007,gold,6);
  });
  for(let i=-12;i<=12;i++){
    const a=i*Math.PI/30;
    b.at(0,-.287,0,0,Math.PI+a,0,q=>{
      q.cob(0,0,.068,.0017,i%3?.007:.013,.0015,i%3?0x885930:ink);
    });
  }
}

function yoke(b){
  b.turn(0,0,0,[[-.277,.06],[-.273,.063],[-.263,.063],[-.259,.056],[-.255,.055],
    [-.249,.064],[-.224,.073],[-.201,.06],[-.196,0]],jade,28);
  b.turn(0,-.26,0,[[0,.057],[.008,.058],[.011,.062]],ink,24);
  b.ball(0,-.267,-.062,.0036,.004,.002,0xe96640,8,4);
  for(const s of [-1,1]){
    // The arms are two sides of the same yoke. Both bearings remain
    // horizontal while the optical head tips independently between them.
    const x=s*.142;
    const path=[V(s*.035,-.222,0),V(s*.088,-.213,0),V(s*.119,-.2,0),V(s*.135,-.178,0),
      V(x,-.149,0),V(x,-.087,0),V(x,-.008,0)];
    b.wire(path,.0178,jade,14);
    b.wire(path.map(p=>V(p.x,p.y,-.0171)),.0018,gold,6);
    b.at(0,0,0,0,0,-s*half,q=>{
      q.turn(0,0,0,[[.108,.027],[.128,.028],[.13,.032],[.14,.037],[.152,.037],
        [.159,.034],[.161,.03],[.161,0]],iron,28);
      q.turn(0,0,0,[[.159,.031],[.16,.032],[.164,.032],[.166,.028],[.166,0]],gold,24);
      q.turn(0,0,0,[[.166,.025],[.171,.023],[.172,.017],[.172,0]],ink,24);
      q.rod(0,.171,0,0,.177,0,.011,gold,8);
      q.cob(0,.177,0,.002,.001,.012,0x6e4b28);
    });
    // Low, rounded grips with finger grooves.
    b.wire([V(x,-.083,0),V(s*.174,-.083,-.004),V(s*.19,-.082,-.021),V(s*.19,-.079,-.063)],.0095,gold,10);
    b.at(s*.19,-.074,-.084,-.136,0,0,q=>{
      q.turn(0,0,0,[[-.078,0],[-.078,.013],[-.075,.018],[-.071,.02],[-.061,.02],
        [-.05,.016],[-.019,.017],[.021,.019],[.054,.019],[.061,.02],[.068,.02],[.074,.016],[.074,0]],ink,16);
      for(const h of [-.071,.057])q.turn(0,h,0,[[0,.019],[.001,.021],[.007,.021],[.008,.019]],gold,16);
      for(let i=0;i<4;i++)q.turn(0,-.041+i*.021,0,[[0,.016],[.003,.018+i*.0006],[.006,.017]],black,16);
    });
  }
}

function binocular(b){
  const optic=[];
  casting(b,[[-.105,.0001,.0001],[-.105,.086,.056],[-.102,.094,.06],[-.094,.099,.064],
    [-.079,.106,.067],[-.046,.115,.072],[-.031,.117,.072],[.075,.121,.074],
    [.106,.12,.072],[.115,.114,.068],[.118,.103,.062],[.118,.0001,.0001]],cream);
  casting(b,[[-.081,.1055,.067],[-.078,.1075,.068],[-.072,.109,.0686],
    [-.0695,.109,.0689],[-.032,.119,.0735],[-.027,.119,.0735],[-.021,.116,.072]],jade);
  casting(b,[[-.073,.108,.068],[-.072,.1095,.069],[-.069,.1104,.0694],[-.068,.109,.0689]],gold);
  casting(b,[[.079,.12,.073],[.081,.122,.075],[.092,.122,.0748],[.094,.12,.073]],gold);
  for(const s of [-1,1]){
    b.at(0,0,0,0,0,-s*half,q=>{
      q.turn(0,0,0,[[.113,.04],[.118,.041],[.122,.038],[.123,.035],[.123,0]],jade,24);
      q.turn(0,0,0,[[.119,.04],[.122,.039],[.124,.037],[.124,.032]],gold,24);
    });
    // Ocular and rubber fold-down cup. All axial dimensions are in Z.
    const x=.041*s;
    b.at(x,0,0,half,0,0,q=>{
      q.turn(0,0,0,[[-.161,.0235],[-.166,.025],[-.169,.028],[-.169,.031],
        [-.166,.035],[-.162,.036],[-.158,.035],[-.153,.03],[-.143,.03],
        [-.139,.035],[-.123,.035],[-.12,.031],[-.107,.031],[-.105,.038]],black,28);
      q.turn(0,0,0,[[-.16,.022],[-.16,.025],[-.153,.025],[-.153,.023]],gold,28);
      q.turn(0,0,0,[[-.123,.034],[-.121,.036],[-.117,.036],[-.115,.033]],gold,28);
      q.turn(0,0,0,[[-.116,.031],[-.112,.0375],[-.108,.039],[-.102,.039]],iron,28);
      for(let i=0;i<24;i++)q.at(0,-.131,0,0,i*tau/24,0,r=>r.cob(0,0,.035,.0033,.013,.0019,0x38454a));
    });
    const X=.058*s;
    b.at(X,0,0,half,0,0,q=>{
      q.turn(0,0,0,[[.107,.057],[.124,.056],[.155,.054],[.193,.054],[.203,.055],[.215,.055],
        [.222,.052],[.222,.047],[.219,.045,ink],[.212,.044,ink],[.19,.043,shadow],[.177,.041,ink]],jade,32);
      q.turn(0,0,0,[[.146,.054],[.149,.0555],[.156,.0555],[.157,.054]],gold,32);
      q.turn(0,0,0,[[.207,.055],[.208,.056],[.216,.056],[.221,.053],[.223,.05],[.223,.046],[.221,.045]],gold,32);
    });
    // Store normalized coordinates on just the four optical surfaces.
    for(const [u,z,r,dir] of [[x,-.155,.024,-1],[X,.189,.0445,1]]){
      const start=b.p.length/3;
      const profile=Array.from({length:6},(_,i)=>{
        const t=dir<0?i/5:1-i/5;
        return [z+dir*r*(.194-.376*t*t),r*t];
      });
      b.at(u,0,0,half,0,0,q=>q.turn(0,0,0,profile,ink,28));
      for(let j=start;j<b.p.length/3;j++)optic.push(j,(b.p[3*j]-u)/r,b.p[3*j+1]/r,1);
    }
    for(const y of [-.031,.031])b.rod(s*.075,y,-.105,s*.075,y,-.107,.0034,gold,8);
    // Low brass aiming bead and two fine lines in the enamel.
    b.wire([V(s*.049,.061,-.071),V(s*.049,.067,-.028),V(s*.049,.069,.079)],.0012,gold,6);
  }
  // The focus wheel is inset in the narrow bridge between the two barrels.
  b.at(0,.069,.015,half,0,0,q=>{
    q.turn(0,0,0,[[-.023,0],[-.023,.012],[-.02,.015],[.02,.015],[.023,.012],[.023,0]],ink,20);
    for(let i=0;i<12;i++)q.at(0,0,0,0,i*tau/24,0,r=>r.cob(-.0152,0,0,.002,.034,.0026,gold));
    for(const z of [-.021,.017])q.turn(0,z,0,[[0,.015],[.001,.016],[.003,.016],[.004,.015]],gold,20);
  });
  b.board(0,-.047,-.105,.119,.02,.005,.0023,gold);
  const first=b.p.length/3;
  const p=(x,y)=>V(x*.057,y*.0083-.047,-.1082);
  b.quad(p(1,-1),p(-1,-1),p(-1,1),p(1,1),cream);
  for(let i=0;i<4;i++)optic.push(first+i,i===1||i===2?1:0,i>=2?1:0,2);
  return optic;
}

export function installScope(stand,fork,head){
  const day={value:1},sun={value:V(0,1)},material=finish(day,sun);
  for(const [root,build] of [[stand,pedestal],[fork,yoke],[head,binocular]]){
    const b=new Craft(),special=build(b)||[];
    const mesh=b.send(root,material,false,true);
    const a=new Float32Array(b.p.length);
    for(let i=0;i<special.length;i+=4){
      const k=special[i]*3;
      a[k]=special[i+1];a[k+1]=special[i+2];a[k+2]=special[i+3];
    }
    mesh.geometry.setAttribute('optic',new T.BufferAttribute(a,3));
  }
  return s=>{day.value=s.daylight;sun.value.copy(s.sun)};
}
