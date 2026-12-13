// Bake one smaller mip of our material maps for phones. The full maps
// remain the authority for the desktop and the full standalone HTML.
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const out='src/phone';
fs.mkdirSync(out,{recursive:true});
const src=fs.readdirSync('src/cove').filter(file=>file.endsWith('.webp'));
(async()=>{
 const clouds=Buffer.from((await import('../src/skyData.js')).default.split(',')[1],'base64');
 for(const file of [...src,'clouds.webp']){
  const sky=file==='clouds.webp',source=sky?clouds:fs.readFileSync('src/cove/'+file);
  const args=['-v','error','-nostdin','-i','pipe:0','-frames:v','1','-vf',sky?'scale=2048:1408:flags=lanczos':"scale='min(iw,448)':'min(ih,448)':force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos",'-c:v','libwebp','-quality',sky?'86':file.endsWith('_n.webp')?'80':'78','-compression_level','5','-f','webp','pipe:1'];
  const cooked=execFileSync('ffmpeg',args,{input:source,maxBuffer:5e6});
  if(cooked.toString('ascii',8,12)!=='WEBP')throw Error(file);
  fs.writeFileSync(out+'/'+file,cooked.length<source.length?cooked:source);
 }
})().catch(e=>{console.error(e.message);process.exitCode=1});
