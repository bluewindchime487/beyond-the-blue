// Compile a short playback proof from real cameras of the *delivered file*.
// All frames are drawn by WebGL. No stored art or soundtrack enters this script.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{spawn}=require('node:child_process'),{once}=require('node:events'),{buildSync}=require('esbuild');
const [file='test.html',variant='test']=process.argv.slice(2);
const reel=variant==='render',width=reel?1920:820,height=reel?1080:461,fps=60,duration=46,frames=duration*fps,folder=path.resolve('qa');
const cuts=[
 [0,0,'follow',.98,0,0],
 [5.888,110,'cinema',1.,0,0],
 [8.737,321,'cinema',.94,0,0],
 [11.602,501,'cinema',.99,0,0],
 [14.443,539,'cabin',1.,0,0],
 [17.273,972,'cinema',1.04,0,0],
 [23.289,1117,'cinema',1.04,.03,.089],
 [25.859,1206,'cinema',1.,.11,.14],
 [28.442,1770,'cinema',1.01,.30,.42],
 [31.08,1915,'cinema',1.21,.71,.84],
 [36.301,2660,'cinema',1.,.84,.92],
 [38.916,2840,'follow',.997,.966,2.]
];
const score=buildSync({entryPoints:['src/sound.js'],bundle:true,write:false,globalName:'fieldMusic',format:'iife'}).outputFiles[0].text;
(async()=>{
 const b=await chromium.launch({headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--force-color-profile=srgb']});
 const errors=[];
 try{
 const page=await b.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,650));if(m.type()!=='debug')console.log(m.text().slice(0,900))});page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.goto(pathToFileURL(path.resolve(file)).href+'?qa=1');await page.waitForFunction(()=>window.app,null,{timeout:95000});
 await page.addScriptTag({content:score});
 await page.evaluate(({w,h,cuts,frames,fps,duration})=>{
   const {state:s,tour,renderer,camera,line}=app;
   app.resize(w,h,3);
   const composite=document.createElement('canvas');composite.width=w;composite.height=h;
   const c=composite.getContext('2d',{alpha:false,willReadFrequently:true});
   c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   let step=-1,last=0;
   const audio=new OfflineAudioContext(2,duration*44100,44100);
   const score=fieldMusic.soundMixer(audio);
   const clamp=t=>Math.max(0,Math.min(1,t)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
   window.paintFrame=n=>{
    const t=n/fps;
    let i=cuts.length-1;while(i>0&&t<cuts[i][0])i--;
    let [start,at,mode,rate,from,to]=cuts[i];
    const length=(cuts[i+1]?.[0]??duration)-start;
    if(i!==step){
      s.time=at/(at>539?11.246:11.51);s.rate=rate;s.force=true;
      tour.seek(at);tour.setMode(mode);step=i;last=n;
    }
    for(let j=last+1;j<=n;j++)tour.advance(1/fps);
    last=n;
    s.solar=from+(to-from)*smooth((t-start)/length);
    if(i===cuts.length-1)s.solar=from+(to-from)*smooth((t-start-.824)/(length-1.548));
    app.paint();
    if(n%4===0&&t<44.16)score.schedule(s,'music',t);
    c.drawImage(renderer.domElement,0,0,w,h);
    return composite.toDataURL('image/jpeg',.97).split(',')[1];
   };
   window.renderAudio=async()=>{
    const out=await audio.startRendering();
    const L=out.getChannelData(0),R=out.getChannelData(1);
    for(let i=0;i<L.length;i+=16384){
     const len=Math.min(16384,L.length-i),block=new Int16Array(2*len);
     for(let j=0;j<len;j++){
      block[j*2]=Math.round(32767*Math.max(-1,Math.min(1,L[i+j])));
      block[j*2+1]=Math.round(32767*Math.max(-1,Math.min(1,R[i+j])));
     }
     await window.dumpPCM(btoa(String.fromCharCode.apply(null,new Uint8Array(block.buffer))));
    }
   };
 },{w:width,h:height,cuts,frames,fps,duration});
 let pipe,completed;
 if(reel){
  if(fs.existsSync('qa/inputs.json'))fs.copyFileSync('qa/inputs.json','qa/rendered-inputs.json');
  pipe=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',''+fps,'-vcodec','mjpeg','-i','-','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=out:st=45.08:d=0.91','-c:v','libx264','-preset','fast','-crf','17','-threads','6','-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',path.join(folder,'preview-picture.mp4')],{windowsHide:true,stdio:['pipe','inherit','inherit']});
  completed=once(pipe,'close');
 }
 const at=performance.now();let n=0,store=0,shot=[];
 for(let i=0;i<cuts.length;i++){
  let fr=Math.ceil(cuts[i][0]*fps),to=Math.ceil((cuts[i+1]?.[0]??duration)*fps);
  shot.push(fr,Math.floor((fr+to)/2),to-1);
 }
 const list=reel?Array.from({length:frames},(_,i)=>i):shot;
 for(const k of list){
  const picture=await page.evaluate(k=>paintFrame(k),k);
  if(errors.length){pipe?.stdin.end();throw Error(errors[0])}
  const bytes=Buffer.from(picture,'base64');
  if(reel&&!pipe.stdin.write(bytes))await once(pipe.stdin,'drain');
  if(shot.includes(k))fs.writeFileSync(path.join(folder,(reel?'reel':'rough')+(store++)+'.jpg'),bytes);
  if(++n%150===0)console.log('render',n,Math.round((performance.now()-at)/1000),'seconds');
 }
 if(reel){
  pipe.stdin.end();
  const [status]=await completed;if(status!==0)throw Error('encoding failed');
  const raw=fs.createWriteStream(path.join(folder,'preview-sound.pcm'));
  await page.exposeFunction('dumpPCM',async b64=>new Promise(resolve=>raw.write(Buffer.from(b64,'base64'),resolve)));
  await page.evaluate(()=>renderAudio());await new Promise(resolve=>raw.end(resolve));
 }
 console.log('checked',list.length,'frames in',((performance.now()-at)/1000).toFixed(2),'seconds',await page.evaluate(()=>app.renderer.getContext().getError()));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
