import * as T from 'three';
import {V} from './core.js';
import {meshData} from './craft.js';
import {verandaCraft} from './verandaCraft.js';
import {joinery,grounding} from './verandaTimber.js';
import {windChimes} from './verandaFurin.js';
import {bindweed,pondFlora} from './verandaVines.js';
import {springWell} from './verandaSpring.js';

export function makeVeranda(scene,ctx){
  const root=new T.Group();root.name='Courtyard';scene.add(root);
  const finishes=joinery(),data=meshData(verandaCraft),shadow=grounding();
  const sites=[];
  function mesh(parent,geo,mat,cast=false){
    let o=new T.Mesh(geo,mat);
    o.castShadow=cast;o.receiveShadow=true;o.layers.set(1);parent.add(o);return o;
  }
  function batch(parent,b,tag='base',cast=true){
    if(!b.i.length)return;
    if(tag==='leaves')while(b.st.length<b.p.length/3*2)b.st.push(-1,0);
    return mesh(parent,b.geo(),typeof tag==='string'?finishes.material(tag):tag,cast);
  }
  function site(x,z,name,far,near){
    const main=new T.Group(),mid=new T.Group(),close=new T.Group();
    main.position.set(x,13.35,z);main.name=name;main.add(mid,close);root.add(main);
    const site={main,mid,close,far,near};sites.push(site);return site;
  }
  const garden=site(26,-34.65,'听风庭 / morning glories',96,17),well=site(34.47,-32.35,'井凉 / watermelon',62,12);
  const A={finishes,data,shadow,mesh,batch,ctx};
  function part(site,key,tag,cast=true){
    let mat=finishes.material(tag,tag==='wood'?key.slice(-1):'x');
    const o=mesh(site,data[key],mat,cast);o.name=key;
  }
  for(const k of ['beamx','beamy','beamz'])part(garden.main,k,'wood');
  part(garden.main,'granite','stone');part(garden.mid,'joint','bronze',false);
  for(const k of ['woodx','woody','reedx','reedy'])part(well.main,k,'wood');
  part(well.main,'stone','stone');part(well.mid,'metal','bronze',false);part(well.close,'hemp','hemp',false);
  for(let x of [-3.8,3.8])for(let z of [-2.35,2.35]){
    ctx.block(26+x-.211,-34.65+z-.211,26+x+.211,-34.65+z+.211);
    shadow(garden.main,x,z,.502,.467);
  }
  ctx.block(22.52,-36.925,25.19,-36.27);
  shadow(garden.main,-2.14,-1.932,1.893,.634);
  const X=34.47,Z=-32.35;
  for(const [a,b]of [[.321,.837],[.66,.654],[.851,.389]])ctx.block(X-a,Z-b,X+a,Z+b);
  ctx.block(X-.999,Z-.268,X-.696,Z+.028);
  ctx.block(X+.635,Z-.126,X+1.02,Z+.292);
  shadow(well.main,0,0,1.231,1.266);
  well.update=springWell(A,well);
  garden.update=windChimes(A,garden);
  pondFlora(A,well);bindweed(A,garden);
  function update(s){
    const k=[.782,.922,1,1.17][s.quality]??1;
    finishes.update(s);
    for(const t of sites){
      const d=s.camera.position.distanceTo(t.main.position);
      t.main.visible=d<t.far*k;
      if(!t.main.visible)continue;
      t.mid.visible=d<Math.max(t.near+5,t.far*.426)*k;
      t.close.visible=d<t.near*k;
      if(t.mid.visible)t.update?.(s,d);
    }
  }
  return {update};
}
