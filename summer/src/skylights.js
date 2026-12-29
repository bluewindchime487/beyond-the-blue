import * as T from 'three';
import {V,ramp} from './core.js';
import {natural,rockMaterial} from './quarry.js';
import {readMesh} from './binary.js';
import {reindex} from './passageDetail.js';
import {passageIndices} from './passageIndices.js';

export const windows=[-64.5,-76.5,-85.5,-97.5];
export const positions=[[-1,-60.63],[1,-69.54],[-1,-72.72],[1,-81.34],[-1,-90.43],[1,-93.27],[-1,-102.03]];
export const weather={now:{value:0},day:{value:1},evening:{value:0},awake:{value:0},rain:{value:0}};

// The old facade was all one piece of planar sandstone. Restore the
// sculptor's per-block colours and roll the texture around the reveal.
export function passageStone(){
 const m=rockMaterial('patch',.62);
 m.side=T.DoubleSide;m.vertexColors=true;m.roughness=.872;
 m.onBeforeCompile=p=>{
   p.uniforms.dusk=weather.day;
   p.vertexShader='varying vec3 gatePos;\n'+p.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     gatePos=position;
     vec3 n=abs(normal);
     vec2 st=n.z>.55?position.xy:n.y>n.x?position.xz:position.zy;
     vMapUv=vNormalMapUv=(st+vec2(1.33,1.06)*position.z)*.314;
   `);
   p.fragmentShader='varying vec3 gatePos;uniform float dusk;\n'+p.fragmentShader.replace('#include <map_fragment>',`
   vec3 v=gatePos;
   float radius=length(vec2(v.x,max(.0,v.y-2.31)));
   float stone=dot(texture2D(map,vMapUv).rgb,vec3(.38,.49,.13));
   float salt=texture2D(map,vec2(v.x*.111+.32*v.z,.082*v.y)).g;
   float weathering=clamp(1.57*salt+.31*stone,.0,1.);
   vec3 age=vColor.rgb;
   float block=step(3.171,radius)*(1.-step(4.048,radius))*step(2.31,v.y);
   vec3 slate=vec3(.235,.318,.306);
   vec3 red=vec3(.705,.234,.147);
   vec3 brick=mix(slate,red,.15+.84*block);
   float accent=step(.368,age.r);
   brick=mix(brick,vec3(.807,.783,.658),accent);
   float value=.366+2.43*age.g;
   vec3 pigment=brick*value*(.38+1.26*stone);
   float moss=smoothstep(.12,.94,weathering)*(.58*smoothstep(4.88,6.33,v.y)+.54*(1.-smoothstep(.06,1.32,v.y)));
   pigment=mix(pigment,pigment*vec3(.345,.831,.417),moss);
   diffuseColor.rgb=pigment*(.74+.29*weathering);
   `).replace('#include <color_fragment>','').replace('#include <opaque_fragment>',`
   vec3 bulb=vec3(abs(v.x)-3.65,v.y-1.72,v.z-.74);
   float glow=1./(.21+dot(bulb,bulb)*4.);
   float lip=.44+.56*smoothstep(-.76,.36,v.z);
   outgoingLight*=lip;
   outgoingLight+=vec3(1.19,.406,.071)*glow*(.049+.116*(1.-dusk));
   #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=> 'railway gate masonry';
 return m;
}

// Salt-proof lamps. Reuse the cast cage and ribbed glass at two resolutions.
// Each resolution has one draw for the cages and one for the glass.
function luminaires(scene){
 const glass=new T.MeshBasicMaterial({color:0xffcf63}),steel=rockMaterial('lamp',.73);
 steel.color.setHex(0xb99459);steel.roughness=.416;steel.metalness=.31;
 steel.emissive.setHex(0x281708);
 glass.onBeforeCompile=p=>{
  p.vertexShader='varying vec3 pane;\n'+p.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pane=position;`);
  p.fragmentShader='varying vec3 pane;\n'+p.fragmentShader.replace('#include <opaque_fragment>',`
    float stripe=.91+.09*sin(pane.y*428.);
    float core=1.-smoothstep(.009,.096,abs(pane.x));
    float ends=1.-smoothstep(.051,.167,abs(pane.y));
    outgoingLight=mix(vec3(1.17,.374,.057),vec3(2.84,1.64,.528),ends*(.39+.61*core))*stripe;
    #include <opaque_fragment>`);
 };
 const records=[];
 function lamp(x,y,z,angle,w,h,d){
    const t=new T.Object3D();t.position.set(x,y,z);t.rotation.y=angle;
    t.scale.set(w,h,d);t.updateMatrix();
    records.push({p:t.position,m:t.matrix,center:V(0,0,.151).applyMatrix4(t.matrix),near:false});
 }
 for(const [sg,z] of positions)lamp(39-z,8.11,1.35+sg*5.605,sg<0?0:Math.PI,1.48,1.592,1.72);
 for(let f of [-1,1])for(let s of [-1,1])lamp(120+f*24.587,8.212,1.35+s*6.442,f*Math.PI/2,1.94,2.046,1.7);
 const meshes=[[],[]];
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const g=natural('industrial_wall_lamp',j);
   const data=readMesh(passageIndices[j?'glass':'lamp'][i?0:2]);
   const o=new T.InstancedMesh(reindex(g,new Uint16Array(data.buffer)),j?glass:steel,records.length);
   o.name='长夏隧道 · 防潮壁灯';o.count=0;o.boundingSphere=new T.Sphere(V(120,8.16,1.35),26.31);scene.add(o);meshes[i].push(o);
 }
 const geo=new T.BufferGeometry(),p=[],st=[],idx=[];
 for(const {center:q}of records){
   const a=p.length/3;
   for(const [u,v]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     p.push(q.x,q.y,q.z);st.push(u,v);
   }
   idx.push(a,a+1,a+2,a,a+2,a+3);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(st,2));geo.setIndex(idx);
 const halos=new T.Mesh(geo,new T.ShaderMaterial({uniforms:weather,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 st;void main(){st=uv;vec4 v=viewMatrix*vec4(position,1.);v.xy+=st*1.374;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec2 st;uniform float day;void main(){
    float d=dot(st,st);
    gl_FragColor=vec4(vec3(1.,.427,.104)*(.24*exp(-24.*d)+.147*exp(-4.97*d))*(1.35-day*.46),1.);
  }`}));
 halos.name='长夏隧道 · 暖晕';halos.renderOrder=18;scene.add(halos);
 let old=-1;
 return s=>{
   const p=s.camera.position;
   const show=p.y<24&&Math.abs(p.z-1.35)<39&&Math.abs(p.x-120)<85;
   halos.visible=show;
   let mask=0;
   if(show)for(const [i,o]of records.entries()){
     o.near=p.distanceToSquared(o.p)<(o.near?108:85);
     if(o.near)mask|=1<<i;
   }
   if(!show)mask=-2;
   if(old===mask)return;old=mask;
   for(const [i,list]of meshes.entries()){
     let n=0;
     if(show)for(const r of records)if(i===+r.near){
       for(const m of list)m.setMatrixAt(n,r.m);
       n++;
     }
     for(const m of list){
       m.visible=n>0;m.count=n;
       if(n)m.instanceMatrix.needsUpdate=true;
     }
   }
 };
}

// Nine sheared slices per shaft. All four follow the same skylight vector
// as the mottling on the masonry and shallow water. Opacity is distributed
// across their depth, so the eye and the carriage can enter each shaft.
function makeRays(scene){
 const xyz=[],indexes=[],co=[];
 const n=9;
 for(const [i,z]of windows.entries()){
   for(let j=0;j<n;j++){
    const phase=(j+.5)/n*2.-1.,b=xyz.length/3;
    for(const [h,e]of [[0,-1],[0,1],[1,1],[1,-1]]){
     const drop=h*6.95;
     xyz.push(39-z+phase*1.22-.218*drop,13.152-drop,1.13-.58*drop+e*2.45*(1.+h*.23));
     co.push(e,phase,h,i*1.521);
    }
    indexes.push(b,b+2,b+1,b,b+3,b+2);
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('seed',new T.Float32BufferAttribute(co,4));g.setIndex(indexes);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 uniforms:weather,vertexShader:`attribute vec4 seed;varying vec3 where;varying vec4 st;void main(){where=position;st=seed;gl_Position=projectionMatrix*viewMatrix*vec4(where,1.);}`,
 fragmentShader:`varying vec4 st;varying vec3 where;uniform float evening,day,now,rain;
  void main(){
    vec3 v=where-cameraPosition;
    float d=length(v);
    float edge=1.-smoothstep(.52,1.,dot(st.xy,st.xy));
    float ray=st.x+.013*sin(st.y*3.19+now*.62+st.w);
    float bands=.72+.211*sin(ray*17.+st.w)+.164*sin(44.*ray+st.w)+.104*sin(82.*ray);
    float flare=max(.0,.87-.42*sin(8.3*ray+st.w));
    float fade=exp(-1.93*st.z);
    vec3 warm=mix(vec3(.146,.485,1.14),vec3(1.039,1.,.78),day);
    warm=mix(warm,vec3(1.36,.781,.318),evening);
    float air=edge*fade*bands*flare*smoothstep(.43,4.33,d);
    air*=1.-.644*smoothstep(10.,36.,d);
    gl_FragColor=vec4(warm*air*.091*(.348+.803*day)*(1.-.71*rain),1.);
  }`});
 m.forceSinglePass=true;
 const o=new T.Mesh(g,m);scene.add(o);o.renderOrder=7;o.name='长夏隧道 · 天井光束';
 return s=>{o.visible=s.camera.position.x>68&&s.camera.position.x<172&&Math.abs(s.camera.position.z-1.35)<15&&s.camera.position.y<16.3};
}
export function makeVaultLight(scene){
 const glows=luminaires(scene),shafts=makeRays(scene);
 return s=>{
   weather.now.value=s.time;weather.evening.value=s.warmth;weather.day.value=s.daylight;
   weather.awake.value=ramp(.0,.99,s.amberTime)*ramp(4.21,1.15,s.amberTime);
   weather.rain.value=s.rain||0;
   glows(s);shafts(s);
 };
}
