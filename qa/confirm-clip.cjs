// Compare the published movie to the actual twelve camera takes and to the current scene.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const file=process.argv[2]||'preview.mp4';
const src=JSON.parse(fs.readFileSync('qa/rendered-inputs.json')),now=JSON.parse(fs.readFileSync('qa/inputs.json'));
const unchanged=now.files.filter(f=>src.files.some(a=>a.file===f.file&&a.sha256===f.sha256));
const changes=now.files.filter(f=>!unchanged.includes(f)).map(f=>f.file);
assert.equal(src.files.length,now.files.length);
assert.ok(changes.every(s=>s==='src/interact.js'));
const invoke=(args,cap=90*1024*1024)=>{
 const res=spawnSync('ffmpeg',['-v','error','-xerror','-threads','2','-filter_threads','1',...args],{maxBuffer:cap,windowsHide:true});
 if(res.status!==0)throw Error(res.stderr?.toString()||res.error+'');
 return res.stdout;
};
const data=invoke(['-i',file,'-an','-vf','scale=160:90:flags=area','-pix_fmt','gray','-f','rawvideo','-']);
const stride=160*90,count=data.length/stride;
assert.equal(count,2760);
let identical=0,mean=0,worst=0;
let last,span=0;
for(let k=0;k<count;k++){
 const g=data.subarray(k*stride,(k+1)*stride);
 if(last&&last.equals(g)){identical++;span++;worst=Math.max(span,worst)}else span=0;
 last=g;
}
const rate=60;
const times=[0,5.888,8.737,11.602,14.443,17.273,23.289,25.859,28.442,31.08,36.301,38.916,46];
const chosen=[],errors=[];
for(let i=0;i<times.length-1;i++){
 const f=Math.ceil(times[i]*rate),g=Math.ceil(times[i+1]*rate);
 chosen.push(f,Math.floor((f+g)/2),g-1);
}
for(let j=0;j<chosen.length-1;j++){
 const ref=invoke(['-i','qa/reel'+j+'.jpg','-vf','scale=160:90:flags=area','-pix_fmt','gray','-frames:v','1','-f','rawvideo','-']);
 assert.equal(ref.length,stride);
 let d=0;const idx=chosen[j]*stride;
 for(let i=0;i<stride;i++)d+=Math.abs(data[idx+i]-ref[i]);
 errors.push(+(d/stride).toFixed(3));
}
const tail=+(data.subarray(-stride).reduce((a,v)=>a+v,0)/stride).toFixed(3);
const evidence={movieSha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),sourceHTML:src.sha256,finalHTML:now.sha256,changedSincePreview:changes,inputsUnchanged:unchanged.length,frames:count,identicalAdjacentFrames:identical,maximumRepeat:worst,framesCompared:errors.length,meanAbsoluteErrorByFrame:errors,maxMeanAbsoluteError:Math.max(...errors),fadeLuminance:tail};
assert.ok(tail<3,'check fade');
assert.ok(worst<2,'check motion');
assert.ok(evidence.maxMeanAbsoluteError<6,'check sampled frames '+JSON.stringify(evidence));
evidence.pass=true;
fs.writeFileSync('qa/preview-check.json',JSON.stringify(evidence,null,2));
console.log(evidence);
