import {unzlibSync} from 'three/addons/libs/fflate.module.js';

function base64(s){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);
 const str=atob(s),b=new Uint8Array(str.length);
 for(let i=0;i<b.length;i++)b[i]=str.charCodeAt(i);
 return b;
}

// The vertex bytes are transposed. Index deltas follow in two byte planes.
// A negative count denotes a vertex-only array (no trailing index stream).
export function readMesh(value,n=0,width=0){
 if(value[0]!=='!')return base64(value);
 const delta=value[1]==='1',tmp=unzlibSync(base64(value.slice(2))),buf=new Uint8Array(tmp.length);
 if(n<0)n=tmp.length/width;
 let k=0;
 for(let j=0;j<width;j++){
  let prev=0;
  for(let i=0;i<n;i++){
   const v=tmp[k++];
   buf[i*width+j]=delta?(prev=(prev+v)&255):v;
  }
 }
 let last=0,high=k+((tmp.length-k)>>1);
 for(let i=k;i<tmp.length;i+=2){
  last=(last+tmp[k++]+(tmp[high++]<<8))&65535;
  buf[i]=last;buf[i+1]=last>>8;
 }
 return buf;
}
