const {buildSync}=require('esbuild'), fs=require('node:fs'), path=require('node:path');
const compiled=buildSync({metafile:true,entryPoints:['src/main.js'],format:'iife',bundle:true,write:false,minify:true,platform:'browser',target:'es2020',legalComments:'none',loader:{'.webp':'dataurl','.woff2':'dataurl'}});
const script=compiled.outputFiles[0].text;
const face='data:font/woff2;base64,'+fs.readFileSync('src/islet.woff2').toString('base64');
const notices=['src/OFL.txt','src/cove/credits.txt'].map(f=>fs.readFileSync(f,'utf8')).join('\n\n').replaceAll('*/','* /');
const base=fs.readFileSync('src/page.html','utf8').replace('/*DISPLAY*/',()=>fs.readFileSync('src/display.css','utf8').replace('/*TYPE*/',()=>face));
const license=fs.readFileSync('node_modules/three/LICENSE','utf8');
const data=base.replace('<!--BUNDLE-->',()=>'<script>/*! Three.js r160\n'+license+'\n'+notices+'*/\n'+script.replace(/<\/script/ig,'<\\/script')+'</script>');
const custom=process.argv.find(p=>p.startsWith('--out='));
const name=custom?custom.slice(6):'test.html';
const inputs=Object.keys(compiled.metafile.inputs).concat(['src/page.html','src/display.css','node_modules/three/LICENSE','src/islet.woff2','src/cove/credits.txt','src/OFL.txt']);
const crypto=require('node:crypto'),sha256=d=>crypto.createHash('sha256').update(d).digest('hex');
if(inputs.some(f=>!/^src\//.test(f)&&!/^node_modules\/three\//.test(f)))throw new Error('unexpected import outside the project');
const manifest={output:path.basename(name),sha256:sha256(data),bytes:Buffer.byteLength(data),files:inputs.sort().map(file=>{
 const d=fs.readFileSync(file);
 return {file,bytes:d.length,sha256:sha256(d)};
})};
fs.mkdirSync('qa',{recursive:true});fs.writeFileSync('qa/inputs.json',JSON.stringify(manifest,null,2)+'\n');
fs.mkdirSync(path.dirname(name),{recursive:true}); fs.writeFileSync(name,data,'utf8');console.log(name,manifest.bytes+' bytes',manifest.files.length+' inputs',manifest.sha256);
