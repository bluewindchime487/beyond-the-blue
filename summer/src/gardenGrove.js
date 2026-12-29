import * as T from 'three';
import {noise,hash,fbm,rng,mix} from './core.js';
import {woodDetail} from './botany.js';
import {meshData} from './craft.js';
import {gardenCamphor} from './gardenCamphor.js';
import {canopy} from './gardenCanopy.js';
import {canopySites} from './gardenPlan.js';
import {mount} from './tiles.js';

// The camphor has interlocking vertical plates, shallow scars, moss and
// islands of pale lichen. Bark detail is projected in object space so that
// the fused root crown has a continuous surface, including under the forks.
function bark(u){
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
  pr.uniforms.barkField={value:tx};pr.uniforms.woodsDay=u.skyDay;pr.uniforms.woodsTime=u.now;
  pr.vertexShader='varying vec3 oak,orientation;\n'+pr.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n oak=position;orientation=normal;');
  pr.fragmentShader=`
    varying vec3 oak,orientation;
    uniform sampler2D barkField;
    uniform float woodsDay,woodsTime;
    vec3 plates(vec2 uv){
      vec3 warp=texture2D(barkField,uv*vec2(.081,.057)).rgb;
      uv+=vec2(.103,.064)*warp.gb;
      vec3 rough=texture2D(barkField,uv*vec2(.193,.063)).rgb;
      vec3 vein=texture2D(barkField,uv*vec2(.656,.154)+.012*rough.bg).rgb;
      vec3 speck=texture2D(barkField,uv*vec2(1.31,1.08)).rgb;
      float wood=.48*rough.b+.33*vein.g+.19*speck.g;
      float gap=1.-smoothstep(.016,.085,abs(rough.g-.41)+.05*(speck.r-.5));
      float fissure=1.-smoothstep(.012,.117,abs(vein.b-.487));
      float roll=.57+wood-.414*gap-.211*(1.-smoothstep(.13,.38,vein.b))-.313*fissure;
      roll+=.262*(speck.r-.5)+.149*(rough.r-.5)+.237*(vein.b-.5);
      float moss=smoothstep(.544,.803,.48*warp.y+.31*rough.g+.21*speck.g);
      float lichen=smoothstep(.638,.73,.44*speck.b+.32*rough.g+.24*vein.g);
      // Recover narrow splits and crust lichen when examining the bark
      // at eye height. Derivatives fade the hairlines before they alias.
      float macro=1.-smoothstep(.002,.017,max(fwidth(uv.x),fwidth(uv.y)));
      if(macro>.0){
        vec3 ridge=texture2D(barkField,uv*vec2(3.135,.836)+.031*speck.bg).rgb;
        vec3 dust=texture2D(barkField,uv*vec2(6.8,4.9)).rgb;
        float hair=1.-smoothstep(.021,.113,abs(ridge.b-.453));
        vec3 pores=texture2D(barkField,uv*vec2(13.1,9.74)+.007*dust.rg).rgb;
        float split=1.-smoothstep(.016,.168,abs(ridge.g-.434));
        roll+=macro*(.497*(ridge.g-.473)+.42*(dust.g-.494)-.298*hair-.18*split+.44*(pores.r-.482));
        lichen=clamp(lichen+macro*(.173*smoothstep(.718,.84,.63*dust.g+.37*ridge.b)-.36*lichen*hair),0.,1.);
        moss*=1.+macro*(.41*ridge.g+.33*dust.b-.384);
      }
      return vec3(roll,moss,lichen);
    }
    `+pr.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 dir=normalize(orientation);
      vec3 xgrain=plates(oak.xy+vec2(oak.z*.136,oak.z*.29));
      vec3 zgrain=plates(oak.zy+vec2(oak.x*.131,oak.x*.413));
      vec3 patina=mix(xgrain,zgrain,smoothstep(.318,.88,abs(dir.x)));
      vec3 cane=diffuseColor.rgb*(.11+1.35*patina.x);
      float root=1.-smoothstep(.25,1.37,oak.y);
      float grove=(1.-smoothstep(29.,50.,abs(oak.x)))*smoothstep(-124.,-109.,oak.z)*(1.-smoothstep(-61.,-48.,oak.z));
      root=max(root,grove*(1.-smoothstep(19.,23.4,oak.y)));
      float collar=pow(max(.0,dir.y),2.);
      float mossling=clamp((.83+root*.63+.446*collar)*patina.y+.238*root+.317*collar,.0,1.);
      vec3 moss=vec3(.079,.192,.048)*patina.x;
      cane=mix(cane,moss,mossling);
      cane=mix(cane,vec3(.317,.37,.223),patina.z*.67);
      // Patches of reflected light turn with the trunk, with a cooler
      // cast low down under the ivy and fine warm light in the forks.
      vec2 sunPlane=oak.xz-oak.y*vec2(.663,1.14);
      vec2 sway=.0021*vec2(sin(woodsTime*.94+oak.x),cos(woodsTime*.763-.44*oak.z));
      float dapple=texture2D(barkField,sunPlane*.034+sway).g*.62;
      dapple+=texture2D(barkField,sunPlane*.089-sway).b*.38;
      float glint=smoothstep(.566,.719,dapple)*woodsDay;
      cane*=vec3(.911,.936,1.027)+glint*vec3(1.67,1.28,.62);
      vec3 ray=oak-vec3(-4.369,21.029,-68.3764);
      float slit=length(ray*vec3(2.63,2.19,2.63));
      float penumbra=(1.-smoothstep(.21,.726,slit+(.36-patina.x)*.23))*woodsDay;
      totalEmissiveRadiance+=max(vec3(0.),cane)*(.036+.235*penumbra)*vec3(1.24,.97,.61)*woodsDay;
      diffuseColor.rgb=cane*(1.-.169*root)*mix(vec3(1.),vec3(.697,.877,.946),grove);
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
export function grove(parent,ctx,u,ornament,{stems,sites,shrubs}){
 const frames=[],material=bark(u);
 const camphor=new T.Mesh(meshData(gardenCamphor).bark,material);
 camphor.position.set(0,18,-122);camphor.name='萤火树 · 根和枝';
 camphor.castShadow=camphor.receiveShadow=true;
 parent.add(camphor);ctx.region.add(camphor,270);
 for(const b of stems){
   const stem=mount(parent,b.data,material);
   stem.name='樟树林 · '+b.id;
   frames.push(woodDetail(stem,b));ctx.region.add(stem,235);
 }
 const floor=ornament(parent,ctx,u,canopySites(sites,rng(94545)),shrubs);
 const foliagePass=canopy(parent,sites,u);
 return {update(s){for(const step of frames)step(s);floor?.(s);foliagePass.update(s)}};
}
