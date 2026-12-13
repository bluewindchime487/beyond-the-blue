import * as T from 'three';
import {V, tau, ramp} from './core.js';
import {meshData} from './craft.js';
import {harbourKeeper} from './harbourKeeper.js';
import {palette as P} from './harbourWorkshop.js';

function around(g,count){
  const pos=g.attributes.position,nor=g.attributes.normal,tint=g.attributes.color;
  const verts=new Float32Array(pos.count*count*3), normals=new Int8Array(verts.length), colors=new Float32Array(verts.length);
  const idx=new Uint16Array(g.index.count*count),up=V(0,1),p=V();
  for(let i=0;i<count;i++){
    const a=i*tau/count;
    for(let j=0;j<pos.count;j++){
      let k=3*(i*pos.count+j);
      p.fromBufferAttribute(pos,j).applyAxisAngle(up,a).toArray(verts,k);
      p.fromBufferAttribute(nor,j).applyAxisAngle(up,a).multiplyScalar(127).round().toArray(normals,k);
      p.fromBufferAttribute(tint,j).toArray(colors,k);
    }
    for(let j=0;j<g.index.count;j++)idx[i*g.index.count+j]=i*pos.count+g.index.array[j];
  }
  const out=new T.BufferGeometry();
  out.setAttribute('position',new T.BufferAttribute(verts,3));
  out.setAttribute('normal',new T.BufferAttribute(normals,3,true));
  out.setAttribute('color',new T.BufferAttribute(colors,3));
  out.setIndex(new T.BufferAttribute(idx,1));out.computeBoundingSphere();return out;
}

export function lightstation(shop,ctx){
  const data=meshData(harbourKeeper),site=shop.site('白昼灯塔',-6,15.2,333);
  const {mesh,root,send}=site,rotor=new T.Group();
  root.add(rotor);rotor.name='Fresnel carriage';
  const far=106,med=69;
  for(const [key,style,distance,mirror] of [
    ['shell','entry',far,true],['masonry','shell',far,true],
    ['trim','entry',med],['steps','entry',med],['deck','deck',far,true],
    ['entry','entry',far],['window','pane',med],['bulb','bulb',med],['glass','glass',far]
  ])mesh(root,data[key],style,distance,0,mirror,!['window','glass','bulb'].includes(key));
  mesh(root,around(data.post,28),'metal',med);
  mesh(root,around(data.bay,14),'metal',far,0,true);
  mesh(root,around(data.rib,14),'entry',med);
  for(const key of ['prism','glint','motor'])mesh(rotor,data[key],key==='motor'?'metal':key,far,0,false,false);
  const coarse=shop.batch('flat','glint','pane');
  const f=coarse.flat;
  // For a train passenger several hundred metres away, this is just a silhouette.
  f.turn(0,0,0,[[0,3.41],[.67,3.13],[4.24,2.83],[16.67,2.085]],P.cloud,24);
  f.turn(0,0,0,[[16.67,2.143],[18.59,2.062]],0xe04131,24);
  f.turn(0,0,0,[[18.59,2.25],[19.32,2.62],[20.08,4.121],[20.55,4.157],[20.6,1.855],[22.622,1.855]],
    P.cloud,24);
  for(let i=0;i<14;i++){
    let a=tau*i/14;
    const x=1.79*Math.sin(a),z=1.79*Math.cos(a);
    f.cob(x,24.05,z,.105,2.5,.107,P.iron);
    f.cob(x*2.25,21.105,z*2.25,.072,1.077,.071,P.iron);
  }
  f.turn(0,0,0,[[21.603,4.01],[21.603,4.124],[21.74,4.124],[21.74,4.01]],P.iron,28);
  f.turn(0,0,0,[[22.532,1.805],[22.74,1.94],[22.822,.01]],P.iron,24);
  f.turn(0,0,0,[[25.196,.01],[25.196,2.14],[25.421,2.15]],P.iron,24);
  f.turn(0,0,0,[[25.421,2.106],[25.75,1.89],[26.52,1.205],[26.895,.603],[26.98,.188]],0xe04131,24);
  f.turn(0,0,0,[[26.899,.43],[27.44,.28],[27.6,.074],[29.494,.028]],P.ink,12);
  f.ball(0,27.855,0,.213,.221,.212,P.brass);
  coarse.glint.ball(0,24.05,0,1.261,1.12,1.261,0xffe7b2);
  for(let j=0;j<9;j++){
    const h=4.886+1.34*j,r=2.827-(h-4.28)*.0604;
    coarse.pane.at(0,h,0,0,tau*j/5+.19,0,b=>b.cob(0,0,-r,.773,1.006,.22,0x589aaa));
  }
  send(coarse,1800,far,true);
  const hardware=shop.batch('ink','metal');
  hardware.ink.at(0,2.69,-3.829,0,Math.PI,0,b=>b.sign('port',0,0,0,1.472,.261));
  const tilt=-.768;
  // Sloping enamel plaques are flush with the inside of the gallery rail.
  for(const [x,z,angle] of [[3.804,0,-Math.PI*.5],[-3.804,0,Math.PI*.5]]){
    for(const b of Object.values(hardware))b.at(x,.966+20.6,z,tilt,angle,0,o=>{
      if(o===hardware.ink){o.sign('table',.232,0,.036,.716,.346);o.at(-.41,0,.036,0,0,-angle,d=>d.sign('dial',0,0,0,.346,.346));}
      else{
        o.board(0,0,0,1.261,.39,.066,.015,P.ink);
        for(const s of [-1,1])o.beam(.41*s,0,-.024,.41*s,-.067,-.272,.037,.04,P.brass);
        for(const s of [-1,1]){
          o.cob(0,s*.182,.034,1.22,.011,.01,P.brass);
          o.cob(s*.601,0,.034,.011,.357,.01,P.brass);
        }
      }
    });
  }
  send(hardware,43);
  for(let i=-7;i<=7;i++){
    const span=Math.sqrt(3.466**2-(Math.max(0,Math.abs(i)-.5)*.455)**2);
    ctx.block(-6+(i-.5)*.455,333-span,-6+(i+.5)*.455,333+span);
  }
  ctx.block(-7.305,328.54,-4.695,330.34);
  return s=>{
    const a=.974+s.time*.524;
    rotor.rotation.y=-a;
  };
}
