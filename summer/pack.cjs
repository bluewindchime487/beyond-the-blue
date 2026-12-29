// Column-wise coding for the existing little-endian Blender vertex streams.
// Keep the exported meshes unchanged so an unpacked development build works too.
const fs=require('node:fs'),z=require('node:zlib');
function filtered(b,n,width,delta){
 const tmp=Buffer.allocUnsafe(b.length);
 let f=0;
 for(let j=0;j<width;j++){
  let prev=0;
  for(let i=0;i<n;i++){
   const v=b[i*width+j];tmp[f++]=delta?(v-prev)&255:v;prev=v;
  }
 }
 let last=0,high=f+(b.length-f)/2;
 for(let i=f;i<b.length;i+=2){
  const v=b.readUInt16LE(i),inc=(v-last)&65535;last=v;
  tmp[f++]=inc&255;tmp[high++]=inc>>8;
 }
 return z.deflateSync(tmp);
}
function encode(raw,n,width){
 const b=Buffer.from(raw,'base64'),tail=b.length-width*n;
 if(!Number.isInteger(n)||tail<0||tail%2)throw Error('Unexpected vertex layout');
 const a=filtered(b,n,width,false),d=n?filtered(b,n,width,true):a;
 const value=d.length<a.length?'!1'+d.toString('base64'):'!0'+a.toString('base64');
 return value.length<raw.length?value:raw;
}
// Only code reachable from the current entry point can contribute to the
// first download. Artists keep retired Blender exports next to their studies.
function used(){
 const meta=require('esbuild').buildSync({entryPoints:['src/main.js'],write:false,bundle:true,metafile:true,external:['three'],loader:{'.webp':'empty','.woff2':'empty'}}).metafile;
 return new Set(Object.keys(meta.inputs).filter(name=>name.startsWith('src/')).map(name=>name.slice(4)));
}
async function entries(files=used()){
 const records=[];
 const record=(file,raw,n=0,width=0)=>records.push({file,raw,n,width});
 for(const file of [...files].sort()){
  if(!file.endsWith('.js')||!fs.readFileSync('src/'+file,'utf8').startsWith('// Evaluated in Blender'))continue;
  const col=(await import('./src/'+file))[file.slice(0,-3)];
  for(const [n,,,raw] of Object.values(col))record(file,raw,n,12);
 }
 for(const col of Object.values((await import('./src/quarryData.js')).stoneKit))
  for(const [n,,,raw] of Object.values(col))record('quarryData.js',raw,n,14);
 for(const group of (await import('./src/gardenHerbarium.js')).herbarium)
  for(const [n,raw] of group)record('gardenHerbarium.js',raw,n,14);
 for(const group of Object.values((await import('./src/passageIndices.js')).passageIndices))
  for(const raw of group)record('passageIndices.js',raw);
 const {sculpt}=await import('./src/pelagicSculpt.js');
 for(const [raw,w] of [[sculpt.points,8],[sculpt.relief,5]])record('pelagicSculpt.js',raw,Buffer.from(raw,'base64').length/w,w);
 record('pelagicSculpt.js',sculpt.facets);
 return records;
}
module.exports={entries,encode,used};
