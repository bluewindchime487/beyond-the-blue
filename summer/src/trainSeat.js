// Blender export: 0.1 mm quantised coordinates, unit normals, material ID,
// bivariate textile coordinates. The same four-benches bay is reused along
// every car; only the nearest bays request the subdivided mesh.
import * as T from 'three'
import { unzlibSync } from 'three/addons/libs/fflate.module.js'
import { seatHigh,seatLow,seatColors,picnicBasket,picnicCamera } from './trainSeatData.js'
const pitch=1.69833
function unpack(compressed){
 const buffer=unzlibSync(Uint8Array.from(atob(compressed),x=>x.charCodeAt(0)))
 const d=new DataView(buffer.buffer,buffer.byteOffset,buffer.byteLength)
 const n=d.getUint32(0,true),m=d.getUint32(4,true)
 const g=new T.BufferGeometry()
 const pos=new Float32Array(12*n),norm=new Float32Array(12*n)
 const color=new Float32Array(12*n),uv=new Float32Array(8*n)
 const index=n*4<65535?new Uint16Array(4*m):new Uint32Array(4*m)
 const palette=seatColors.map(t=>new T.Color(t))
 let row=0
 for(let side of [-1,1])for(let end of [-1,1]){
  for(let j=0;j<n;j++){
   const p=8+12*j,q=(row*n+j)*3,t=(row*n+j)*2,id=d.getUint8(p+11)
   pos[q]=side*(.859+d.getInt16(p,true)*.0001)
   pos[q+1]=d.getInt16(p+4,true)*.0001
   pos[q+2]=pitch*.5+end*(.733+d.getInt16(p+2,true)*.0001)
   norm[q]=side*d.getInt8(p+6)/127
   norm[q+1]=d.getInt8(p+8)/127
   norm[q+2]=end*d.getInt8(p+7)/127
   uv[t]=20+id*2+d.getUint8(p+9)/255
   uv[t+1]=d.getUint8(p+10)/255
   const c=palette[id]
   color[q]=c.r;color[q+1]=c.g;color[q+2]=c.b
  }
  let b=8+n*12
  for(let j=0;j<m;j+=3){
   const k=row*m+j
   index[k]=row*n+d.getUint16(b+2*j,true)
   index[k+1]=row*n+d.getUint16(b+2*j+(side*end>0?4:2),true)
   index[k+2]=row*n+d.getUint16(b+2*j+(side*end>0?2:4),true)
  }
  row++
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('normal',new T.BufferAttribute(norm,3))
 g.setAttribute('color',new T.BufferAttribute(color,3))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingSphere()
 return g
}
export function addPicnic(B){
 // Single placement of each still life, facing into the seats opposite.
 function prop(compressed,x0,y0,z0,turn){
  const buffer=unzlibSync(Uint8Array.from(atob(compressed),c=>c.charCodeAt(0)))
  const view=new DataView(buffer.buffer,buffer.byteOffset,buffer.byteLength)
  const n=view.getUint32(0,true),m=view.getUint32(4,true),first=B.pos.length/3
  const c=Math.cos(turn),s=Math.sin(turn)
  for(let j=0;j<n;j++){
   const p=8+j*12
   const x=view.getInt16(p,true)*.0001,y=view.getInt16(p+4,true)*.0001,z=-view.getInt16(p+2,true)*.0001
   const u=view.getInt8(p+6)/127,v=view.getInt8(p+8)/127,w=-view.getInt8(p+7)/127
   const id=view.getUint8(p+11)
   B.vert([x0+c*x+s*z,y0+y,z0-s*x+c*z],[u*c+w*s,v,-u*s+w*c],seatColors[id],[20+id*2,0])
  }
  for(let j=0;j<m;j++)B.idx.push(first+view.getUint16(8+n*12+j*2,true))
 }
 prop(picnicBasket,.849,1.577,-1.284,-.089)
 prop(picnicCamera,.737,1.588,-.463,-2.745)
}
export function seatModel(material){
 const finely=unpack(seatHigh),roughly=unpack(seatLow)
 return function mount(group){
  const bays=[]
  for(let j=0;j<6;j++){
   const seat=new T.Mesh(roughly,material)
   seat.position.z=(j-3)*pitch
   seat.layers.set(1)
   seat.receiveShadow=true;seat.name='HT-31 upholstered bay '+(j+1)
   group.add(seat);bays.push(seat)
  }
  return (local,quality)=>{
   for(const seat of bays){
    const dz=Math.abs(local.z-seat.position.z-pitch*.5)
    const near=dz<(quality>=2?1.461:.94)&&Math.abs(local.x)<(quality>=2?3.713:1.955)
    seat.geometry=near?finely:roughly
   }
  }
 }
}
export const textile=`
 if(vCarUV.x>=19.9){
  float id=floor(.5*(vCarUV.x-20.)+.00001);
  vec2 st=vCarUV-vec2(20.+2.*id,0.);
  vec2 texel=vec2(fwidth(st.x),fwidth(st.y));
  float fade=1.-smoothstep(.012,.044,max(texel.x,texel.y));
  if(id==6.||id==7.||id==9.){
   // Piping and topstitches follow the actual cloth parameterisation.
   // A shallow thread shadow separates sewing from the blue brocade.
   bool head=id==9.;
   vec2 extent=head?vec2(.338,.19):(id==6.?vec2(.878,.468):vec2(.426,.614));
   vec2 g=st*extent;
   vec2 p=abs(g-.5*extent)-.5*extent;
   float key=min(texel.x*extent.x,texel.y*extent.y);
   float aa=.00056+key*.84;
   vec2 h=p+vec2(head?.031:.049);
   float groove=length(max(h,0.))+min(max(h.x,h.y),.0)-(head?.014:.016);
   float shadow=1.-smoothstep(.0,.0028+aa,abs(groove));
   float line=1.-smoothstep(.00035,.0007+aa,abs(groove+.0008));
   float strand=smoothstep(.127,.28,fract((g.x+g.y)*168.));
   float fine=1.-smoothstep(.0004,.0026,key);
   float turn=head?.14:.233;
   cookedLight*=1.-shadow*turn*fade;
   cookedLight+=line*mix(.39,strand,fine)*fade*(head?vec3(.229,.12,.041):vec3(.046,.113,.116));
   if(!head){
    float style=smoothstep(6.,11.,abs(btOrigin));
    vec3 yarn=btOrigin>.0?vec3(.818,1.183,.784):vec3(.873,.883,1.351);
    cookedLight*=mix(vec3(1.),yarn,style);
    if(id==7.){
     float fold=abs(fract(st.x*4.+.5)-.5);
     float press=1.-smoothstep(.003,.059+aa*11.,fold);
     float rib=1.-smoothstep(.0003,.001+aa,fold*.109);
     float relief=exp(-abs(st.y-.79)*19.)*smoothstep(.0,.394,min(st.x,1.-st.x));
     cookedLight*=1.-.134*press-.09*relief;
     cookedLight+=rib*vec3(.014,.033,.032)*fade*(.6+.4*strand);
    }
    if(id==6.){
     float join=exp(-abs(st.x-.5)*61.);
     cookedLight*=1.-.18*join;
    }
    cookedLight*=1.-.147*(1.-smoothstep(.0,.063,min(-p.x,-p.y)));
   }else{
    vec2 t=(st-.5)*vec2(4.26,2.52)+.5;
    t.x=vCarN.z*vCarPos.x<.0?1.-t.x:t.x;
    if(abs(t.x-.5)<.494&&abs(t.y-.5)<.494&&abs(vCarN.z)>.65){
     vec4 logo=texture2D(btNeedle,mix(btEmbroidery.xy,btEmbroidery.zw,t));
     cookedLight=mix(cookedLight,cookedLight*logo.rgb,logo.a*.96);
    }
    float twill=sin(g.x*2217.+g.y*412.)*cos(g.y*2166.-g.x*617.);
    cookedLight*=1.+.13*twill*(1.-smoothstep(.00027,.00107,key));
   }
  }else if(id==3.||id==4.||id==5.){
   vec3 r=reflect(-V,normalize(vCarN));
   float strip=exp(-abs(r.y-.329)*12.)+.29*exp(-abs(r.y+.47)*21.);
   float sky=smoothstep(-.344,.708,r.y);
   vec3 metal=id==5.?vec3(.191,.22,.254):vec3(.241,.155,.051);
   cookedLight=cookedLight*.63+metal*(.42+sky*.82+strip)*(.43+.57*btDay);
  }else if(id==26.){
   float pores=btNoise(q.xy*483.);
   cookedLight*=.95+.114*pores;
   cookedLight+=vec3(.155,.046,.014)*max(.0,dot(vCarN,btLocalSun))*btDay;
  }else if(id==12.){
   float glare=pow(1.-abs(dot(V,normalize(vCarN))),2.);
   cookedLight+=vec3(.146,.272,.293)*glare*(.37+.63*btDay);
  }
 }
`
