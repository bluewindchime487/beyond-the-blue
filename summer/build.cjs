const {build}=require('esbuild'),fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto'),sha256=d=>crypto.createHash('sha256').update(d).digest('hex');
const {entries,encode,used}=require('./pack.cjs');
const site=process.argv.includes('--site');
async function bundle(){
const bank=[],delayed=new Map(),modules=new Map(),maps=[],ranges=[],extras=[];
// Keep the download in the order the builders actually consume it. Entries
// can have several exports so a stage completes at the end of the group.
// Unknown sculptures go first to stay safe when extending the world.
const batches=[
 ['motherOfTides','ribbonRay','roseGeometry'],
 ['festivalRyukin'],
 ['pelagicSculpt','cutter','littoral','ramuneCase','ramuneBottle','passageGate'],
 ['tideGate','quarryData','passageIndices','harbourKeeper','harbourStereo','harbourKawara'],
 ['chronometer','verandaCraft'],
 ['noon','gardenHerbarium','gardenCamphor','utilityKit']
];
const stages=new Map(batches.flatMap((files,i)=>files.map(file=>[file+'.js',i])));
const stage=new Map();
const packed=new Map();
const filesInUse=used();
const records=await entries(filesInUse);
for(const {raw,n,width} of records)packed.set(raw,encode(raw,n,width));
function add(value,kind=''){
 const index=bank.length;
 if(kind)delayed.set(index,kind);
 bank.push(JSON.stringify(value,(_,v)=>typeof v==='string'?packed.get(v)??v:v).replaceAll('<','\\u003c'));
 return 'window.__tideBank['+index+']';
}
// Keep the embedded resources in independent parser-sized blocks. The browser
// can paint the loader and report real download progress before main executes.
const files=new Set(records.map(r=>r.file).concat(['musicSamples.js','trainSeatData.js','roseGeometry.js']));
for(const file of [...files].sort()){
 const data=await import('./src/'+file);
 const fields=Object.entries(data).map(([name,value])=>{
  // Only the train, sky and ground are needed in the first construction pass.
  const kind=file==='trainSeatData.js'?'':name==='bank'?'music':Array.isArray(value)?'[]':'{}';
  if(kind&&kind!=='music'&&typeof value!=='object')throw Error('Unknown asset '+file);
  if(kind)stage.set(bank.length,kind==='music'?batches.length:stages.get(file)??0);
  return 'export const '+name+'='+add(value,kind)+';';
 });
 modules.set(file,fields.join('\n'));
}
let offset=0;
// Only package textures actually used by the scene. The working art
// directory also contains unused bake outputs that are not in the release.
const importedMaps=new Set();
for(const f of [...filesInUse].filter(f=>f.endsWith('.js'))){
 const code=fs.readFileSync('src/'+f,'utf8');
 for(const m of code.matchAll(/from\s*['"]\.\/cove\/([\w-]+\.webp)['"]/g))importedMaps.add(m[1]);
}
for(const f of [...importedMaps].sort().concat('clouds.webp')){
 const sky=f==='clouds.webp';
 const original=sky?Buffer.from((await import('./src/skyData.js')).default.split(',')[1],'base64'):fs.readFileSync('src/cove/'+f);
 const phone='src/phone/'+f;
 if(site){
  extras.push(phone);
  maps.push(original);
  ranges.push([bank.length,offset,offset+original.length]);offset+=original.length;
 }
 const url='data:image/webp;base64,'+(site?fs.readFileSync(phone):original).toString('base64');
 modules.set(sky?'skyData.js':f,'export default '+add(url)+';');
}
const plugin={name:'embedded-assets',setup(b){
 b.onLoad({filter:/\.(js|webp)$/},args=>{
  const contents=modules.get(path.basename(args.path));
  if(contents&&args.path.startsWith(path.resolve('src')+path.sep))return {contents,loader:'js'};
 });
}};
const compiled=await build({metafile:true,plugins:[plugin],entryPoints:['src/main.js'],format:'iife',bundle:true,write:false,minifyWhitespace:true,minifySyntax:true,minifyIdentifiers:!process.env.TIDE_PROFILE,platform:'browser',target:'es2020',legalComments:'none',loader:{'.webp':'dataurl','.woff2':'dataurl'}});
const script=compiled.outputFiles[0].text;
const face='data:font/woff2;base64,'+fs.readFileSync('src/islet.woff2').toString('base64');
const notices=['src/OFL.txt','src/cove/credits.txt'].map(f=>fs.readFileSync(f,'utf8')).join('\n\n').replaceAll('*/','* /');
const base=fs.readFileSync('src/page.html','utf8').replace('/*DISPLAY*/',()=>fs.readFileSync('src/display.css','utf8').replace('/*TYPE*/',()=>face));
const license=fs.readFileSync('node_modules/three/LICENSE','utf8');
const hd=Buffer.concat(maps),hash=sha256(hd);
const tag=src=>'<script>'+src.replace(/<\/script/ig,'<\\/script')+'</script>\n';
let start=`
 window.__tideBank=[];
 window.__tideOpen=[];
 window.__tideStages=Array.from({length:${batches.length}},()=>new Promise(resolve=>window.__tideOpen.push(resolve)));
 window.__tideAssets=new Promise(resolve=>window.__tideFinish=resolve);
 window.__tideStep=n=>{
  const bar=document.querySelector('.loadline i');
  bar.dataset.assets=n;bar.style.width=(n+Number(bar.dataset.scene||0))+'%';
 };`;
const survey=await build({entryPoints:['src/survey.js'],bundle:true,alias:{three:'three/src/Three.js'},write:false,minify:true,target:'es2020',legalComments:'none'});
extras.push('src/survey.js','src/footprints.json');
start+=`
 if(typeof Worker!=='undefined'){
   try{
    let worker,deadline,finish,garden,coast;
    const answer=new Promise(resolve=>finish=resolve);
    const stop=()=>{clearTimeout(deadline);worker?.terminate();finish(null)};
    const url=URL.createObjectURL(new Blob([${JSON.stringify(survey.outputFiles[0].text)}],{type:'text/javascript'}));
    try{
     worker=new Worker(url);
     worker.onmessage=({data})=>{
       if(data.garden){garden=data.garden;stop()}
       else if(data.platforms){if(coast)coast.platforms=data.platforms}
       else {clearTimeout(deadline);coast=data;finish(data)}
     };
     worker.onerror=e=>{e.preventDefault();stop()};
     worker.onmessageerror=stop;
     const mobile=matchMedia('(pointer:coarse)').matches||/iPhone|iPad|iPod|Android|Mobile/.test(navigator.userAgent);
     worker.postMessage({mobile});
     window.__tideSurvey=()=>{
       delete window.__tideSurvey;
       deadline=setTimeout(stop,1700);
       return answer.finally(()=>clearTimeout(deadline));
     };
     window.__tideOrchard=()=>{
       delete window.__tideOrchard;
       worker.onmessage=null;stop();
       return garden;
     };
    }finally{URL.revokeObjectURL(url)}
   }catch{}
 }`;
const worker=await build({entryPoints:['src/bake.js'],bundle:true,alias:{three:'three/src/Three.js'},write:false,minify:true,target:'es2020',legalComments:'none'});
extras.push('src/bake.js');
start+=`
 if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'){
  const link=URL.createObjectURL(new Blob([${JSON.stringify(worker.outputFiles[0].text)}],{type:'text/javascript'}));
  try{
   const w=new Worker(link);
   window.__tidePrints={};
   window.__tideInks={};
   w.onmessage=({data:t})=>{
    if(t.bitmap)window.__tideInks[t.key]=t;
    else window.__tidePrints[t.key]=t.image;
   };
   w.postMessage({mobile:matchMedia('(pointer:coarse)').matches||/iPhone|iPad|iPod|Android|Mobile/.test(navigator.userAgent)});
   w.onerror=e=>{e.preventDefault();w.terminate()};
   window.__tideStop=()=>{w.onmessage=null;w.terminate();
    for(const t of Object.values(window.__tideInks))t.bitmap.close();
    delete window.__tideInks;delete window.__tidePrints;delete window.__tideStop};
  }catch{}finally{URL.revokeObjectURL(link)}
 }`;
if(site)start+=`
 if(/^https?:$/.test(location.protocol)&&!matchMedia('(pointer:coarse)').matches&&!/iPhone|iPad|iPod|Android|Mobile/.test(navigator.userAgent)){
  const controller=new AbortController(),end=setTimeout(()=>controller.abort(),30000);
  window.__tideHD=fetch('./detail.bin?v=${hash.slice(0,12)}',{signal:controller.signal})
   .then(r=>r.ok?r.blob():null).catch(()=>null).finally(()=>clearTimeout(end));
 }`;
// Start the engine before the large sculpture and audio blocks arrive.
const total=bank.reduce((s,b)=>s+b.length,0);
let received=0;
const early=[],late=[];
function part(i,body,target){
 received+=bank[i].length;
 target.push(tag(body+';window.__tideStep('+Math.round(received*40/total)+');'));
}
bank.forEach((b,i)=>{
 if(!delayed.has(i))part(i,'window.__tideBank['+i+']='+b,early);
});
// Make the typed shells available to the engine before the data arrives.
// The audio bank already has its own promise. Never block scenery on it.
for(let j=0;j<=batches.length;j++){
 for(const [i,kind] of delayed){
  if(stage.get(i)!==j)continue;
  const slot='window.__tideBank['+i+']';
  start+=slot+'='+(kind==='music'?'new Promise(r=>window.__tideAudio=r)':kind)+';';
  part(i,kind==='music'?'window.__tideAudio('+bank[i]+')':'Object.assign('+slot+','+bank[i]+')',late);
 }
 if(j<batches.length)late.push(tag('window.__tideOpen['+j+']();'));
}
const load=site?`
 if(window.__tideHD){
  document.getElementById('loading').textContent='正在载入高清纹理';
  const hd=await window.__tideHD;
  if(hd?.size===${offset})for(const [i,a,b] of ${JSON.stringify(ranges)})
    window.__tideBank[i]=URL.createObjectURL(hd.slice(a,b,'image/webp'));
  delete window.__tideHD;
 }`:'';
const run='/*! Three.js r160\n'+license+'\n'+notices+'*/\n(async()=>{'+load+'\n'+script+'\n await window.__tideAssets;delete window.__tideStep;delete window.__tideBank;delete window.__tideAudio;delete window.__tideFinish;delete window.__tideStages;delete window.__tideOpen;})();';
const data=base.replace('<!--BUNDLE-->',()=>tag(start)+early.join('')+tag(run)+late.join('')+tag('window.__tideFinish();'));
const custom=process.argv.find(p=>p.startsWith('--out='));
const name=custom?custom.slice(6):'test.html';
const inputs=Object.keys(compiled.metafile.inputs).concat(extras,['src/page.html','src/display.css','node_modules/three/LICENSE','src/islet.woff2','src/cove/credits.txt','src/OFL.txt']);
if(inputs.some(f=>!/^src\//.test(f)&&!/^node_modules\/three\//.test(f)))throw new Error('unexpected import outside the project');
const manifest={output:path.basename(name),sha256:sha256(data),bytes:Buffer.byteLength(data),files:inputs.sort().map(file=>{
 const d=fs.readFileSync(file);
 return {file,bytes:d.length,sha256:sha256(d)};
})};
fs.mkdirSync(path.dirname(name),{recursive:true});
if(site){
 manifest.texturePack={sha256:hash,bytes:hd.length};
 fs.writeFileSync(path.join(path.dirname(name),'detail.bin'),hd);
}
fs.mkdirSync('qa',{recursive:true});fs.writeFileSync(site?'qa/site-inputs.json':'qa/inputs.json',JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(name,data,'utf8');console.log(name,manifest.bytes+' bytes',manifest.files.length+' inputs',manifest.sha256);
}
bundle().catch(e=>{console.error(e.message.slice(0,420));process.exitCode=1});
