// Every Blender mesh and every level of detail must survive the phone build
// bit for bit. This also covers unsigned index wraparound and split UVs.
const {strict:assert}=require('node:assert');
const {encode,entries}=require('../pack.cjs');
(async()=>{
 const {readMesh}=await import('../src/binary.js');let count=0,bytes=0;
 const records=await entries();
 const graph=require('esbuild').buildSync({entryPoints:['src/main.js'],write:false,bundle:true,metafile:true,external:['three'],loader:{'.webp':'empty','.woff2':'empty'}}).metafile;
 for(const name of new Set(records.map(x=>x.file)))assert.ok(graph.inputs['src/'+name],'unused payload '+name);
 for(const record of records){
  const {raw,n,width}=record;
  const expected=Buffer.from(raw,'base64');
  for(const value of [raw,encode(raw,n,width)]){
    const actual=readMesh(value,n,width);
    assert.equal(actual.byteOffset,0);
    assert.equal(actual.buffer.byteLength,expected.length);
    assert.ok(expected.equals(actual),record.file);
  }
  bytes+=expected.length;count++;
 }
 console.log('Lossless',count,'meshes,',bytes,'uncompressed bytes');
 assert.ok(bytes>9800000);
})().catch(e=>{console.error(e.message);process.exitCode=1});
