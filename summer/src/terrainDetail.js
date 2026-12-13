import * as T from 'three';
import {V} from './core.js';
import {chooseLevel,lensScale,reindex} from './passageDetail.js';

// Each rectangular terrain chunk has an independent index array. A coarse
// patch keeps every sample along a fine neighbour and along the chunk edge.
// This avoids T-junctions even when adjoining chunks change level separately.
function terrainIndex(g,n,m,step,error){
  const broad=error>.25;
  const src=g.index.array;
  const xyz=g.attributes.position.array,uv=g.attributes.uv.array;
  const cols=Math.ceil((n-1)/step),rows=Math.ceil((m-1)/step);
  const dense=new Uint8Array(cols*rows),present=new Uint8Array(n*m);
  for(let k=0;k<src.length;k+=6)present[src[k]]=1;
  function canJoin(p){
    const a=p,b=p+step*n,c=b+step,d=a+step;
    for(let j=0;j<=step;j++)for(let i=0;i<=step;i++){
      const k=p+i+j*n;
      if(i<step&&j<step&&!present[k])return false;
      // Evaluate the same diagonal as drawTerrain. Preserve steep terraces,
      // small bends in the footpaths and every missing portal/skylight cell.
      const x=i/step,z=j/step,u=1-Math.max(x,z),v=Math.min(x,z),w=1-u-v;
      const edge=x<z?b:d;
      const h=xyz[a*3+1]*u+xyz[c*3+1]*v+xyz[edge*3+1]*w;
      if(Math.abs(h-xyz[k*3+1])>error)return false;
      if(broad)continue;
      const dist=uv[2*a]*u+uv[2*c]*v+uv[2*edge]*w;
      if(Math.min(dist,uv[2*k])<1.63&&Math.abs(dist-uv[2*k])>.11*step)return false;
      const slope=uv[2*a+1]*u+uv[2*c+1]*v+uv[2*edge+1]*w;
      if(Math.abs(slope-uv[2*k+1])>.048*step)return false;
    }
    return true;
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    dense[j*cols+i]=+(i*step+step>=n||j*step+step>=m||!canJoin((j*n+i)*step));
  }
  const dst=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=(j*n+i)*step,k=j*cols+i;
    if(dense[k]){
      for(let z=0;z<step&&j*step+z<m-1;z++)for(let x=0;x<step&&i*step+x<n-1;x++){
        const q=a+z*n+x;
        if(present[q])dst.push(q,q+n,q+n+1,q,q+n+1,q+1);
      }
      continue;
    }
    const b=a+step*n,c=b+step,d=a+step;
    const L=!i||dense[k-1],D=j===rows-1||dense[k+cols];
    const R=i===cols-1||dense[k+1],U=!j||dense[k-cols];
    if(!L&&!D&&!R&&!U){dst.push(a,b,c,a,c,d);continue}
    const mid=(a+c)/2;
    for(let q=0;q<step;q++){
      if(L)dst.push(a+n*q,a+n*(q+1),mid);
      if(D)dst.push(b+q,b+q+1,mid);
      if(R)dst.push(c-n*q,c-n*(q+1),mid);
      if(U)dst.push(d-q,d-q-1,mid);
    }
    if(!L)dst.push(a,b,mid);
    if(!D)dst.push(b,c,mid);
    if(!R)dst.push(c,d,mid);
    if(!U)dst.push(d,a,mid);
  }
  return dst.length<src.length*.94?reindex(g,new Uint16Array(dst)):g;
}

// Sort the four faces of each pebble into 8 m bins. Refill one draw only
// after moving 3 m. The extra margin lies beyond the shader's fade range.
function pebbles(mesh){
  const g=mesh.geometry,src=g.index.array,p=g.attributes.position;
  const bins=new Map(),last=V(1e5),range={value:1e4};
  for(let j=0;j<src.length;j+=12){
    const k=src[j+2],x=Math.floor(p.getX(k)/8),z=Math.floor(p.getZ(k)/8);
    const id=x*160+z;
    if(!bins.has(id))bins.set(id,{x:x*8+4,z:z*8+4,ids:[]});
    const a=bins.get(id).ids;
    for(let m=j;m<j+12;m++)a.push(src[m]);
  }
  const nearby=reindex(g,new Uint32Array(src.length));
  nearby.index.setUsage(T.DynamicDrawUsage);
  mesh.material.customProgramCacheKey=()=> 'coast pebbles';
  mesh.material.onBeforeCompile=p=>{
    p.uniforms.gravelRange=range;
    p.vertexShader='uniform float gravelRange;\n'+p.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float d=length(position-cameraPosition);
      transformed.y-=.117*smoothstep(gravelRange*.64,gravelRange,d);
    `);
  };
  let radius=0;
  return (cam,scale)=>{
    if(!scale){
      mesh.geometry=g;range.value=1e4;radius=0;return;
    }
    const reach=Math.min(65,22/scale);
    range.value=reach;mesh.geometry=nearby;
    if(last.distanceToSquared(cam)<9&&Math.abs(radius-reach)<1.8)return;
    radius=reach;last.copy(cam);
    const attr=nearby.index;
    let n=0;
    for(const {x,z,ids} of bins.values()){
      if((cam.x-x)**2+(cam.z-z)**2>(reach+11)**2)continue;
      attr.array.set(ids,n);n+=ids.length;
    }
    nearby.setDrawRange(0,n);
    if(n){
      attr.clearUpdateRanges();attr.addUpdateRange(0,n);attr.needsUpdate=true;
    }
  };
}

// Keep the ridge, the midtone and the foothill. A summit can be skipped
// only if its change of elevation subtends less than a milliradian.
function skyline(g){
  const p=g.attributes.position;
  const out=[];
  for(let row=0;row<p.count;row+=164*3){
    let a=row;
    const end=row+163*3,tol=Math.hypot(p.getX(a),p.getZ(a))*.00092;
    while(a<end){
      let b=a+3;
      while(b<end&&b-a<18){
        const h0=p.getY(a+2),h1=p.getY(b+5);
        let error=0;
        for(let k=a+3;k<=b;k+=3){
          const y=h0+(h1-h0)*(k-a)/(b+3-a);
          error=Math.max(error,Math.abs(y-p.getY(k+2)));
        }
        if(error>tol)break;
        b+=3;
      }
      out.push(a,a+1,b+1,a,b+1,b,a+1,a+2,b+2,a+1,b+2,b+1);
      a=b;
    }
  }
  return reindex(g,new Uint16Array(out));
}

export function terrainDetail(){
  const tiles=[],ranges=[19*19,58*58];
  let active=false,stones,hills,original,low;
  return {
    tile(mesh,n,m){
      const g=mesh.geometry;
      g.computeBoundingBox();mesh.name='岛坡 · 地表';
      tiles.push({mesh,g,n,m,levels:[g],lod:0});
    },
    setStones(mesh){
      mesh.name='岛坡 · 小径砂砾';stones=pebbles(mesh);
    },
    setHills(mesh){
      mesh.name='岛坡 · 海上远山';hills=mesh;original=mesh.geometry;low=skyline(original);
    },
    update(s){
      if(!s.fast&&!active)return;
      active=!!s.fast;
      const scale=active?lensScale(s)*(s.cpu?2.85:1):0,cam=s.camera.position;
      stones(cam,scale);hills.geometry=scale>.61?low:original;
      for(const p of tiles){
        const d=p.g.boundingBox.distanceToPoint(cam)*scale;
        const lod=s.cpu&&d>(p.lod===3?59:67)?3:chooseLevel(Math.min(p.lod,2),d*d,ranges);
        if(lod===p.lod)continue;
        p.lod=lod;
        if(!p.levels[lod])p.levels[lod]=terrainIndex(p.g,p.n,p.m,lod===1?2:4,lod===1?.041:lod===3?.374:.109);
        p.mesh.geometry=p.levels[lod];
      }
    }
  };
}
