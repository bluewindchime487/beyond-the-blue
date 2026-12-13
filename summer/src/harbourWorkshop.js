import * as T from 'three';
import {joinery} from './joinery.js';
import {V, canvasTex, standard, rng, mix, ramp, tau} from './core.js';
import {Craft, Printed} from './festivalCraft.js';
import {harbourPrints} from './harbourPrints.js';

export const palette={ink:0x193447,iron:0x27465b,brass:0xd7a864,cream:0xffefd3,cloud:0xfbf4df,
  brick:0xca4d37,walnut:0x673c2c,cedar:0xad6b42,bamboo:0xd0995c,soot:0x382738,
  drift:0x82959b,ash:0x463932,jade:0x14656c,peacock:0x198c93,white:0xfef8f0,glass:0x6895a7};

function patina(){
  const rnd=rng(5114);
  const tex=canvasTex(512,512,(g,w,h)=>{
    const img=g.createImageData(w,h),p=img.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=4*(x+w*y);
      const curve=y+1.7*Math.sin(x*tau/w+Math.sin(y*.148))+1.98*Math.cos(x*tau*2/w+.084*y)+.33*Math.cos(x*tau*7/w);
      p[i]=126+52*(rnd()-.5)+23*Math.sin(curve*tau*32/h)+14*Math.cos(curve*tau*81/h);
      p[i+1]=129+147*(rnd()-.5);p[i+2]=129+151*(rnd()-.5);p[i+3]=255;
    }
    g.putImageData(img,0,0);
    for(let i=0;i<1700;i++){
      const x=rnd()*w,y=rnd()*h;
      g.lineWidth=rnd()**1.4*1.67+.145;
      g.strokeStyle=rnd()<.36?'rgba(238,126,127,.46)':'rgba(35,126,127,.32)';
      g.beginPath();g.moveTo(x,y);g.lineTo(x+39+rnd()**2*148,y+rnd()*1.6-.8);g.stroke();
    }
    for(let i=0;i<18;i++){
      const x=38+rnd()*430,y=18+rnd()*472;
      for(let j=1;j<7;j++){
        g.beginPath();g.strokeStyle='rgba(38,122,131,'+(.53-j*.05)+')';g.lineWidth=1.2;
        g.ellipse(x,y,j*(4.56+rnd()),j*.85+.83,.04*Math.cos(i),0,tau);g.stroke();
      }
    }
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.NoColorSpace;return tex;
}

const reflection=/* glsl */`
  vec3 N=inverseTransformDirection(normalize(normal),viewMatrix);
  vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec3 R=reflect(-eye,N);
  float edge=pow(clamp(1.-dot(eye,N),0.,1.),3.);
  float sky=smoothstep(-.135,.24,R.y);
  float hot=pow(max(.0,dot(R,hSun)),198.)*(1.-afterglow);
  float pane=pow(max(.0,1.-abs(R.y-.195)*5.),3.)*smoothstep(.25,.8,cos(R.x*15.+R.z*5.));
  vec3 glimmer=mix(vec3(.51,.765,.911),vec3(.289,.36,.61),afterglow);
  vec3 shine=glimmer*((.042+.25*edge)*sky+.409*pane)+vec3(1.78,1.352,.933)*hot;
`;

export function dockyard(scene){
  const archive=harbourPrints(),sets=[],clock={value:0},night={value:0},sun={value:V(0,1,0)},grain={value:patina()};
  function finish(type,params){
    const m=standard(params);
    m.name='Harbour · '+type;
    m.defaultAttributeValues={woodLine:[0,0,0,0]};
    m.customProgramCacheKey=()=> 'harbour / '+type;
    m.onBeforeCompile=p=>{
      Object.assign(p.uniforms,{afterglow:night,windTime:clock,hSun:sun,hGrain:grain});
      const ink=type==='ink';
      p.vertexShader='varying vec3 hue; uniform float windTime;\n'+(ink?'attribute float flutter;\n':'')+p.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        hue=position;
        `+(ink?`
          float a=position.x*2.03+position.z*.741+position.y*1.75+windTime*1.87;
          transformed.z+=flutter*(.707*sin(a)+.22*sin(a*2.33+.8)+.38);
          transformed.x+=flutter*.23*cos(a*1.488);
          transformed.y+=flutter*(.083*cos(1.539*a)+.06); `:''));
      let tint='',light='';
      if(['block','wood','deck','shell','stone','tile','casework','cladding','trim','zinc'].includes(type)){
        tint=`
          vec3 A=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
          vec2 S=(A.y>.64?hue.xz:vec2(A.x>A.z?hue.z:hue.x,hue.y));
          vec3 nap=texture2D(hGrain,S*.413).rgb-.5;
          vec3 cloud=texture2D(hGrain,S*.041+hue.zy*.009).rgb-.5;
          float fuel=1.+.343*nap.g+.366*cloud.b;`;
        if(type==='wood'||type==='trim'){
          tint+=`
            vec2 uvW=A.y>.64?S*vec2(.396,1.65):(A.x>A.z?S.yx*vec2(.298,1.481):S*vec2(.271,1.731));
            float knot=texture2D(hGrain,uvW).r-.5;
            float pith=texture2D(hGrain,uvW*.478+vec2(.16,.12)).r-.5;
            fuel+=knot*1.12+pith*.811+.078;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.283,.176,.113),.066*smoothstep(.05,.24,cloud.g+knot));
          `;
        }else if(type==='cladding'){
          tint+=`
            float woodMix=smoothstep(.12,.384,abs(diffuseColor.r-diffuseColor.g)+abs(diffuseColor.g-diffuseColor.b)*.46);
            vec2 uvW=A.y>.64?S*vec2(.384,1.411):S.yx*vec2(.397,1.18);
            float grain=texture2D(hGrain,uvW).r-.5;
            float bleach=texture2D(hGrain,uvW*.17).b-.5;
            float salt=1.-smoothstep(.0,.534,hue.y+.121*bleach);
            float runoff=texture2D(hGrain,S*vec2(.406,.017)).b-.5;
            fuel+=mix(nap.g*.088+cloud.b*.362,grain*.839+bleach*.381,woodMix);
            fuel*=1.-salt*(.14-.211*runoff);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.195,.234,.127),salt*(.151+.23*cloud.b));
          `;
        }else if(type==='zinc'){
          tint+=`
            float variance=texture2D(hGrain,S*.241).b+texture2D(hGrain,S*.061).b-.938;
            float corrosion=smoothstep(.191,.497,variance+.36*nap.g);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.389,.145,.051),corrosion*.682);
            fuel+=.42*cloud.b+.39*nap.g;
          `;
        } else if(type==='stone'||type==='deck'){
          tint+=`
            float row=floor(S.y*2.84);
            vec2 uvB=fract(vec2(S.x*(1.17+.16*cos(row))+row*.395,S.y*2.84));
            float bed=smoothstep(.0,.029,uvB.y)*smoothstep(.0,.012,uvB.x);
            fuel*=.768+.23*bed+.142*nap.g+.048*cos(row*87.+floor(S.x*1.198+row*.395)*43.);
          `;
        } else if(type==='shell'){
          tint+=`
            float runoff=texture2D(hGrain,vec2(hue.y*.067,S.x*.836)).b-.5;
            float row=smoothstep(.0,.043,fract(hue.y*2.));
            fuel=1.+.202*nap.g+.229*cloud.b+.14*runoff-.081*(1.-row);
            fuel*=.856+.144*smoothstep(.77,2.99,hue.y);
            fuel*=1.-.14*exp(-1.8*abs(hue.y-4.05));
          `;
        }
        tint+='diffuseColor.rgb*=clamp(fuel,.25,1.63);';
        if(['wood','trim','casework','cladding','block','tile','stone','shell','deck'].includes(type)){
          let k=['wood','trim'].includes(type)?'1.':type==='tile'||type==='stone'||type==='shell'||type==='deck'?'0.':'smoothstep(.024,.121,diffuseColor.r-diffuseColor.g*1.113)';
          tint+=`
           vec2 houseFlow=A.y>.64?S:(A.z>.65?S:S.yx);
           if(abs(boardID.z)<.0001 && hue.y>.562 && hue.y<3.933)houseFlow=S.yx;
           vec3 planks=grainFactor(boardID,houseFlow,2.);
           vec3 limewash=plaster(S,.765);
           float isWood=`+k+`;
           float damp=1.-smoothstep(.061,.881,hue.y+.196*nap.b);
           vec3 border=mix(vec3(1.),vec3(.45,.627,.493),damp*(.531+.719*cloud.b));
           vec3 tone=mix(limewash*(.855+.166*smoothstep(.023,1.56,hue.y)),planks,isWood);
           diffuseColor.rgb*=mix(vec3(1.),tone,`+(type==='tile'?'.77':type==='casework'?'.411':'.926')+`)*border;
          `;
          if(['wood','trim','cladding'].includes(type))light+=`
            float graz=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.83);
            float polish=smoothstep(.381,.497,abs(boardID.y));
            outgoingLight+=isWood*(graz+.095*polish)*(1.-.671*afterglow)*vec3(.043,.044,.052);
          `;
        }
        if(type==='tile')light+=reflection+'outgoingLight+=shine*.193;';
      }
      if(type==='glaze'||type==='metal'||type==='zinc'){
        light+=reflection+`
          float stripe=pow(max(.0,dot(R,normalize(vec3(.092,.762,.47)))),98.);
          outgoingLight+=shine*(.42+.43*edge)+vec3(1.,.623,.29)*stripe*(.36+.71*afterglow);
        `;
      }
      if(type==='vinyl')light+=reflection+`
        float r=length(hue.xz);
        vec2 delta=hue.xz/max(r,.0001);
        float radial=pow(.5+.5*cos(2.*atan(delta.y,delta.x)+.5*eye.x),9.);
        float groove=.5+.5*sin(r*2241.)*(1.-smoothstep(1.,3.,2241.*fwidth(r)));
        outgoingLight+=vec3(.16,.211,.233)*radial*(.46+.41*groove);
        outgoingLight+=glimmer*.047*groove+shine*.191;
      `;
      if(type==='pane'){
        light+=reflection+`
          float cloud=texture2D(hGrain,hue.xy*.006+hue.zy*.005+R.xy*.019).b;
          vec3 day=outgoingLight+shine*.646+(.088+.312*edge)*glimmer*mix(.53,1.1,sky);
          float grainK=.7+.3*cloud;
          vec3 room=vec3(1.368,.63,.237)*grainK*(.835+.165*cos(hue.y*3.16-.39));
          outgoingLight=mix(day,room+.168*shine,afterglow);
        `;
      }else if(type==='casework'){
        light+=`
          vec3 D=hue-vec3(.609,.32,-.342);
          float lamp=exp2(-1.763*dot(D,D));
          float nearSky=smoothstep(-.73,-.133,hue.z);
          outgoingLight*=.697+.255*nearSky;
          outgoingLight+=diffuseColor.rgb*(vec3(.184,.117,.09)+afterglow*(.513+1.448*lamp)*vec3(1.123,.629,.26));
        `;
      }else if(type==='glass'||type==='glazing'){
        light+=reflection+`
         outgoingLight=shine+glimmer*(.199+.649*edge)+.26*outgoingLight;
         diffuseColor.a=clamp(.087+.483*edge+.745*shine.r+.061*sky,.065,.901);
        `;
      }else if(type==='ink'){
        tint+=`vec2 sheet=hue.xz+vec2(.12,1.)*hue.y;
          vec3 fibre=texture2D(hGrain,sheet*.57).rgb-.5;
          diffuseColor.rgb*=1.+fibre.g*.284+fibre.r*.102;`;
        light+='outgoingLight+=diffuseColor.rgb*(.103+.231*afterglow);';
      }else if(type==='bulb')light+='outgoingLight=diffuseColor.rgb*(.934+2.63*afterglow);';
      else if(type==='prism')light+=reflection+'outgoingLight=(outgoingLight+shine*1.702)*.487+diffuseColor.rgb*(.336+5.11*afterglow);';
      else if(type==='glint')light+='outgoingLight=diffuseColor.rgb*(.94+7.36*afterglow);';
      if(['wood','block','ink','glaze','stone','metal','leaf','trim','cladding'].includes(type)){
        light+=`
          vec3 d=hue-vec3(0.,1.64,-.475);
          float front=exp2(-.512*d.z*d.z-.468*d.y*d.y);
          float lamp=.298+.758*pow(.5+.5*cos(2.174*d.x),2.);
          float spread=front*lamp;
          spread+=.34*exp2(-.217*d.z*d.z-.822*(d.y-2.61)*(d.y-2.61));
          spread+=.19*exp2(-.087*(d.z+1.)*(d.z+1.)-.53*d.y*d.y);
          outgoingLight+=diffuseColor.rgb*vec3(1.113,.55,.219)*spread*afterglow;
        `;
      }else if(['shell','entry','deck'].includes(type)){
        light+=`
          vec3 d=vec3(abs(hue.x)-1.,hue.y-2.125,hue.z+3.955);
          float entry=exp2(-.991*dot(d,d));
          float lit=exp2(-.65*abs(22.-hue.y));
          outgoingLight+=diffuseColor.rgb*vec3(1.43,.652,.205)*(entry+.38*lit)*afterglow;
        `;
      }
      p.fragmentShader='varying vec3 hue; uniform float afterglow; uniform vec3 hSun; uniform sampler2D hGrain;\n'+p.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n'+tint)
        .replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>');
      if(tint.includes('grainFactor'))joinery(p,true,true);
    };
    return m;
  }
  const materials={};
  for(const k of ['block','wood','stone','tile','glaze','metal','pane','shell','entry','deck','bulb','prism','glint','vinyl','cladding','casework','trim','zinc'])materials[k]=finish(k);
  materials.glass=finish('glass',{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  materials.glazing=finish('glazing',{transparent:true,depthWrite:false});
  materials.leaf=finish('leaf',{side:T.DoubleSide});
  materials.ink=finish('ink',{map:archive.map,side:T.DoubleSide,alphaTest:.33});
  materials.flat=standard();
  function site(name,x,y,z,yaw=0){
    const root=new T.Group(),p=V(x,y,z),levels=[];
    root.name=name;root.userData.harbour=true;root.position.copy(p);root.rotation.y=yaw;scene.add(root);
    sets.push({p,levels});
    function register(o,max=1000,min=0,reflect=false,cast=true,view=null){
      if(!o)return;
      o.layers.set(reflect?0:1);o.castShadow=cast;o.receiveShadow=true;
      if(view){
        const orient=root.quaternion;
        view.at=view.at.clone().applyQuaternion(orient).add(p);
        if(view.dir)view.dir=view.dir.clone().applyQuaternion(orient);
      }
      levels.push({o,min,max,view});return o;
    }
    function mesh(parent,g,tag,max,min,reflect,cast){
      const ob=new T.Mesh(g,materials[tag]);ob.name=name+' / '+tag;parent.add(ob);
      return register(ob,max,min,reflect,cast);
    }
    function send(batches,max,min=0,mirror=false,parent=root){
      for(const [tag,b]of Object.entries(batches)){
        if(!b.i.length)continue;
        mesh(parent,b.geo(),tag,max,min,mirror,!['pane','glass','glint','prism','bulb','leaf','tile'].includes(tag));
      }
    }
    return {root,mesh,register,send,materials};
  }
  function batch(...types){
    return Object.fromEntries(types.map(k=>[k,k==='ink'?new Printed(archive.keys):new Craft()]));
  }
  const aim=V();
  function update(s){
    night.value=Math.min(1,1.-s.daylight+.373*s.warmth);
    clock.value=s.time;sun.value.copy(s.sun);
    const q=[.727,.9,1,1.149][s.quality]||1;
    for(const site of sets){
      const d=s.camera.position.distanceTo(site.p)/q;
      for(const {o,min,max,view}of site.levels){
        if(!view){o.visible=d>=min&&d<max;continue;}
        aim.subVectors(s.camera.position,view.at);
        const length=view.site?d:aim.length()/q;
        o.visible=length>=min&&length<max&&(!view.dir||aim.dot(view.dir)>-.83);
      }
    }
  }
  return {materials,site,batch,update};
}
