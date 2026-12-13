import * as T from 'three';
import {V, rng, mix, tau, canvasTex, standard, col} from './core.js';
const sin=Math.sin,cos=Math.cos,pi=Math.PI;

// One periodic noise pack, sampled at different scales for lichen, pits,
// bark and leaf shadows. The four octaves have no seam at the tile edge.
function field(){
  const rd=rng(2138),n=256,p=new Uint8Array(n*n*4);
  for(let k=0;k<4;k++){
    let s=4**k,w=n/s;
    const source=new Float32Array(w*w).map(()=>rd());
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      let x=Math.floor(i/s),y=Math.floor(j/s),a=i/s-x,b=j/s-y,X=(x+1)%w,Y=((y+1)%w)*w;
      a*=a*(3.-2.*a);b*=b*(3.-2.*b);
      let low=mix(source[y*w+x],source[y*w+X],a),high=mix(source[Y+x],source[Y+X],a);
      p[(j*n+i)*4+k]=Math.round(255*mix(low,high,b));
    }
  }
  const map=new T.DataTexture(p,n,n);map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;map.generateMipmaps=true;
  map.needsUpdate=true;map.anisotropy=4;return map;
}
// A 2.5 m x 48 cm rotary-cut sample. The earlywood narrows around knots.
// Long fibres tear into individual saw marks on later, drier growth rings.
function cedar(){
  const rd=rng(55192);
  const tx=canvasTex(1536,512,(g,w,h)=>{
    const image=g.createImageData(w,h),p=image.data;
    const knots=[[227,74,24,11.7],[932,306,41,14.7],[427,442,19,6.2],[1302,163,15,6],[649,211,26,9]];
    const wave=new Float32Array(w),loop=new Float32Array(w);
    for(let i=0;i<w;i++){
      const a=tau*i/w;wave[i]=2.8*sin(a)+2.2*cos(2*a+.34)+.94*cos(a*3)+.41*sin(7*a)+.17*sin(15*a);
      loop[i]=sin(a);
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(x+y*w)*4;
      let a=y*tau/h,v=y+wave[x]*sin(a*2+.3)+1.79*sin(a*12+loop[x]*1.39);
      let knot=0;
      for(let j=0;j<knots.length;j++){
        let [cx,cy,rx,ry]=knots[j],u=(x-cx)/rx,d=(y-cy)/ry;
        if(Math.abs(u)>6||Math.abs(d)>6)continue;
        const q=u*u+d*d;
        v-=d*ry*1.16*Math.exp(-q*.19);
        if(q<6)knot-=(.22+.26*sin(Math.sqrt(q)*13.6))*Math.exp(-q*.45)+.28*Math.exp(-q*1.7);
      }
      const t=v*tau/h,rings=.5+.5*sin(t*63+1.31*sin(t*8)+.97*cos(t*17));
      let c=.555-.132*rings**4+.033*cos(t*129)+.032*sin(t*21)+.015*cos(t*73)
          +.104*sin(t*4+.3)+.081*sin(8*t+.9)+knot;
      const n=rd()-.5;
      p[i]=Math.min(255,Math.max(0,Math.round((c+n*.098)*255)));
      p[i+1]=Math.round(255*(.52+n*.37-.12*rings**3));
      p[i+2]=Math.round(255*(.46+.349*sin(9*t+.7)+n*.14));p[i+3]=255;
    }
    g.putImageData(image,0,0);
    for(let i=0;i<4300;i++){
      const x=rd()*w,y=rd()*h,l=rd()**3*385+4;
      g.lineWidth=.2+rd()**2*1.43;
      g.strokeStyle=rd()<.6?'rgba(68,97,117,.342)':'rgba(239,171,143,.362)';
      g.beginPath();g.moveTo(x,y);
      for(let j=1;j<=5;j++)g.lineTo(x+l*j/5,y+sin(i+j*.71)*.53);
      g.stroke();
    }
    for(let i=0;i<24;i++){
      const x=rd()*w,y=rd()*h;g.beginPath();g.moveTo(x,y);
      for(let j=0;j<7;j++)g.lineTo(x+19*j,y+rd()*2);
      g.strokeStyle='rgba(11,64,108,.47)';g.lineWidth=.75+rd();g.stroke();
    }
  });
  tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.colorSpace=T.NoColorSpace;tx.anisotropy=8;
  return tx;
}

const prefix=/*glsl*/`
 uniform sampler2D vNoise;
 uniform float vNight, vClock;
 varying vec3 boardP;
 const float spring=.524;
`;
const cap=/*glsl*/`
 vec3 A=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
 vec3 w=boardP;
 vec3 weights=pow(A,vec3(4.));
 weights/=max(.0001,dot(weights,vec3(1.)));
 vec2 top=w.xz+vec2(.08,.33)*w.y;
 vec4 grain=texture2D(vNoise,top*1.812)*weights.y+
            texture2D(vNoise,w.zy*1.812)*weights.x+
            texture2D(vNoise,w.xy*1.812)*weights.z;
 vec4 grain2=texture2D(vNoise,top*.677)*weights.y+
             texture2D(vNoise,w.zy*.677)*weights.x+
             texture2D(vNoise,w.xy*.677)*weights.z;
 vec4 grain3=texture2D(vNoise,top*4.379)*weights.y+
             texture2D(vNoise,w.zy*4.379)*weights.x+
             texture2D(vNoise,w.xy*4.379)*weights.z;
 float soil=.28*grain2.g+.33*grain2.b+.18*grain3.g+.21*grain3.r;
 float curl=.35*grain.a+.26*grain2.a+.19*grain.g+.20*grain2.g;
 float salt=smoothstep(.723,.78,soil+.139*(grain3.g-.5));
 float rain=1.-smoothstep(.042,.415,w.y+.024*grain.b);
 float wet=1.-smoothstep(.516,.715,w.y+.162*(grain.b-.37)+.042*(grain3.g-.55));

 float ferns=smoothstep(.563,.673,curl+.176*(grain3.b-.5)+.128*(grain3.r-.5)+.115*wet+.064*rain);
 float limestone=smoothstep(.621,.765,.51*grain2.a+.27*grain.b+.22*grain3.g);
 vec3 stoneColor=mix(diffuseColor.rgb,vec3(.54,.532,.428),limestone*.287);
 stoneColor=mix(stoneColor,vec3(.133,.164,.125),rain*.63);
 stoneColor=mix(stoneColor,mix(vec3(.033,.089,.039),vec3(.288,.389,.063),smoothstep(.381,.77,soil)),ferns);
 stoneColor*=.72+.168*grain.g+.141*grain2.b+.16*grain3.g+.18*grain3.r;
 float inset=1.-smoothstep(.09,.169,length(w.xz-vec2(-.398,.615)));
 float counter=1.-smoothstep(.24,.321,max(abs(w.x-.776),abs(w.z-.078)));
 stoneColor*=1.-.28*wet-.527*inset-.389*counter;
 diffuseColor.rgb=stoneColor+.123*salt-.051*pow(1.-grain3.r,8.);
 float relief=(.42*grain3.b+.22*grain3.g+.12*grain2.r+.31*grain.g+.18*ferns);
`;
const oak=/*glsl*/`
 vec3 p=boardP;
 vec2 U=vec2(p.x,p.z+p.y*.883);
 vec3 N=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
 vec2 d=p.xy+vec2(.023,.711)*p.z;
 vec4 wood=texture2D(vWood,U*vec2(.392,2.073));
 vec4 sweep=texture2D(vWood,U*vec2(.299,1.28)+vec2(.162,.051));
 vec4 patina=texture2D(vNoise,vec2(p.x*.126,U.y*.631));
 vec4 dust=texture2D(vNoise,d*1.78);
 float edge=smoothstep(.788,.984,N.x);
 float circle=length(p.yz+vec2(.033,.011))+.003*patina.g;
 float endWood=sin(circle*427.+.77*sin(circle*133.))*.15-.126;
 float grain=(wood.r-.532)*1.07+(sweep.r-.513)*.66+(wood.g-.463)*.51;
 float dry=smoothstep(.515,.752,patina.a*.44+patina.b*.37+patina.r*.19+.063*(wood.b-.5));
 float rub=smoothstep(.51,.949,wood.g+.079*(dust.r-.5));
 float scuff=.074*dry+.111*rub;
 vec3 warm=diffuseColor.rgb;
 vec3 grey=vec3(.43,.323,.212);
 diffuseColor.rgb=mix(warm,grey,scuff);
 diffuseColor.rgb*=clamp(1.+mix(grain,endWood,edge)+.33*(dust.g-.5)+.222*(dust.r-.5),.23,1.73);
 float ambient=1.-smoothstep(.146,.211,length(boardP.xz-vec2(.776,.078)));
 diffuseColor.rgb*=1.-.542*ambient*(1.-smoothstep(.754,.761,boardP.y));
 float relief=wood.r*.69+wood.g*.34+dust.g*.24;
`;
// Surface gradient in view space, including sloped boards.
const relief=/*glsl*/`
 vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
 vec3 s1=cross(sy,normal),s2=cross(normal,sx);
 float D=dot(sx,s1);
 vec3 grad=sign(D)*(dFdx(relief)*s1+dFdy(relief)*s2);
 normal=normalize(max(1.e-10,abs(D))*normal-bumpMeter*grad);
`;
export function joinery(){
  const uniforms={vNoise:{value:field()},vWood:{value:cedar()},vNight:{value:0},vClock:{value:0},vSun:{value:V()}};
  const mats={};
  function material(kind,axis='x'){
    const key=kind+axis;
    if(mats[key])return mats[key];
    const wood=kind==='wood',rock=kind==='stone';
    const mat=standard({side:kind==='leaves'?T.DoubleSide:T.FrontSide});
    mat.name='Wind pavilion / '+key;
    mat.customProgramCacheKey=()=> 'veranda / '+key;
    mat.onBeforeCompile=p=>{
      Object.assign(p.uniforms,uniforms);
      const swizzle={x:'xyz',y:'yzx',z:'zxy'}[axis];
      let surface='',shade='',light='',wind='',extra='';
      if(wood||rock){
        surface=wood?oak.replace('p=boardP;',`p=boardP.${swizzle};`).replace('viewMatrix));',`viewMatrix)).${swizzle};`):cap;
        shade='float bumpMeter='+(wood?'.00063':'.00169')+';'+relief;
      }else if(kind==='leaves'){
        extra='varying vec2 venation;\n';
        surface=`
          if(venation.x>.01){
            float u=venation.x-1.,w=venation.y;
            vec4 dust=texture2D(vNoise,venation*.463);
            vec4 pore=texture2D(vNoise,venation*1.61);
            float curve=u-w*(.276+.91*u)+.18*w*w+.022*(dust.b-.5);
            float vein=1.-smoothstep(.003,.013,w);
            float branch=abs(fract(curve*6.14+.183)-.5);
            float small=(1.-smoothstep(.003,.038,branch))*(1.-smoothstep(.04,.362,w));
            float rib=vein+.542*small;
            float mottled=dust.b*.44+dust.a*.24+dust.g*.18+pore.r*.14;
            diffuseColor.rgb*=.651+.622*mottled+.114*pore.g;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.442,.652,.11),.378*rib);
          }`;
        wind=`venation=uv;float seed=position.x*1.864+position.z*.763+position.y*.351;
          vec2 f=vec2(sin(seed+vClock*2.11),cos(seed*1.96+vClock*1.48));
          float lift=smoothstep(1.71,2.97,position.y);
          transformed.xz+=f*vec2(.018,.013)*lift;
          transformed.y+=lift*(.0067*f.x+.006*f.y);`;
        light='outgoingLight+=diffuseColor.rgb*(.17+.12*max(.0,normal.z));';
      }else if(kind==='hemp'){
        surface=`vec2 weave=boardP.xy*vec2(3.04,8.989)+boardP.zz*vec2(.41,2.21);
          vec4 fibre=texture2D(vNoise,weave);
          diffuseColor.rgb*=.723+.275*fibre.g+.26*fibre.r;
          float relief=.752*fibre.g+.46*fibre.r;`;
        shade='float bumpMeter=.00047;'+relief;
      }else if(kind==='bronze'){
        surface='vec4 marks=texture2D(vNoise,boardP.xz*2.+boardP.y*vec2(.23,2.04)); diffuseColor.rgb*=.871+.22*marks.g+.09*marks.r;';
        light=`vec3 n=inverseTransformDirection(normal,viewMatrix);
           vec3 e=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
           vec3 R=reflect(-e,n);float highlight=pow(max(.0,dot(R,vSun)),93.);
           outgoingLight+=vec3(1.,.744,.383)*(.72*highlight+.139*pow(1.-abs(dot(e,n)),3.));`;
      }else if(kind==='light')light='outgoingLight=diffuseColor.rgb*(.864+vNight*5.457);';
      if(kind!=='light')light+=`
        float t=exp2(-1.08*pow(abs(boardP.y-2.485),2.));
        outgoingLight+=diffuseColor.rgb*vNight*vec3(.73,.345,.147)*(.213+.792*t);`;
      p.vertexShader=extra+'uniform float vClock; varying vec3 boardP;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n boardP=position;\n'+wind);
      p.fragmentShader=extra+prefix+'uniform sampler2D vWood; uniform vec3 vSun;\n'+p.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n'+surface)
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+shade)
        .replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>');
    };
    return mats[key]=mat;
  }
  function update(s){
    uniforms.vNight.value=Math.min(1,1.-s.daylight+.273*s.warmth);
    uniforms.vClock.value=s.time;uniforms.vSun.value.copy(s.sun);
  }
  return {uniforms,material,update};
}

// The paving casts no shadow of its own. Feathered contact patches keep
// small objects visibly seated as the dynamic shadow map changes resolution.
export function grounding(){
  const map=canvasTex(128,128,(g,w)=>{
    const t=g.createRadialGradient(64,64,0,64,64,64);
    for(const [u,a]of [[0,.93],[.54,.75],[.81,.265],[1,0]])t.addColorStop(u,'rgba(255,255,255,'+a+')');
    g.fillStyle=t;g.fillRect(0,0,w,w);
  });
  const g=new T.PlaneGeometry(2,2);g.rotateX(-pi/2);
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:col(0x162832),opacity:.782});
  return function(parent,x,z,rx,rz=rx){
    const o=new T.Mesh(g,mat);o.layers.set(1);o.renderOrder=-2;o.position.set(x,.007,z);o.scale.set(rx,1,rz);parent.add(o);
  };
}
