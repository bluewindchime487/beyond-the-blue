const {strict:assert}=require('node:assert');
const {motherOfTides}=require('../src/motherOfTides.js');
const {hull,fin,fluke,eye,sun,dorsal}=motherOfTides;
let tris=0;
for(const [name,[n,lo,u,data]] of Object.entries(motherOfTides)){
 const buf=Buffer.from(data,'base64');
 assert.ok(buf.length>12*n&&n>1&&n<65536,name);
 const values=new Uint16Array(buf.buffer,buf.byteOffset,buf.length/2);
 for(let i=6*n;i<values.length;i++)assert.ok(values[i]<n,name);
 tris+=(buf.length-12*n)/6;
 if(name==='hull'){
   let out=0,samples=0;
   for(let i=0;i<n;i++){
     const x=values[6*i]*u[0]+lo[0],y=values[6*i+1]*u[1]+lo[1],z=values[6*i+2]*u[2]+lo[2];
     if(x>.38||x<-.35)continue;
     samples++;
     if(y*buf.readInt8(i*12+7)+z*buf.readInt8(i*12+8)>0)out++;
   }
   console.log({samples,out});
   assert.ok(out>samples*.99,'inverted hull normals');
 }
}
assert.ok(tris<54000,'too many triangles on hero cetacean');
console.log('Triangles',tris);
for(const part of [hull,fin,fluke,dorsal,eye,sun,motherOfTides.iris,motherOfTides.lowerLid])assert.ok(part);
const {ribbonRay}=require('../src/ribbonRay.js');
let rays=0;
for(const key of ['mantle','scoop','barb','pupil','rim']){
 const [n,lo,u,data]=ribbonRay[key],buf=Buffer.from(data,'base64');
 rays+=(buf.length-12*n)/6;
 assert.ok(n>=12&&buf.length>12*n,key);
 if(key==='mantle'){
   const a=new Uint16Array(buf.buffer,buf.byteOffset,buf.length/2);
   let total=0,good=0;
   for(let i=0;i<n;i++){
     const z=a[6*i+2]*u[2]+lo[2];
     const y=a[6*i+1]*u[1]+lo[1];
     if(Math.abs(z)>.25||Math.abs(y)<.022)continue;
     if(y*buf.readInt8(i*12+7)>0)good++;
     total++;
   }
   assert.ok(total>40&&good>.973*total,'check mantle normals '+good+'/'+total);
 }
}
assert.ok(rays<9600);
console.log('Ray triangles',rays);
