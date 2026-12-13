// Fade the score, choose one transparent gain, mux and decode the complete proof.
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const dest=process.argv[2]||'preview.mp4';
const execute=(exe,args)=>{
 const r=spawnSync(exe,args,{encoding:'utf8',maxBuffer:2e6,windowsHide:true});
 if(r.error)throw r.error;
 if(r.status!==0)throw new Error(r.stderr.slice(-1500));
 return r;
};
if(fs.existsSync(dest))throw new Error('The output already exists. Choose a new file name.');
const vid=path.join('qa','preview-picture.mp4'),audio=path.join('qa','preview-sound.pcm');
const sound=['-f','s16le','-ar','44100','-ac','2','-i',audio];
const fade='afade=t=in:st=0:d=0.38,afade=t=out:st=43.25:d=2.74';
function loudness(input,filter=''){
 const text=execute('ffmpeg',['-hide_banner','-nostats',...input,'-vn','-af',filter+'ebur128=peak=true','-f','null','-']).stderr.split('Summary:').at(-1);
 const lufs=+text.match(/\sI:\s+(-?[\d.]+) LUFS/)[1],peak=+text.match(/Peak:\s+(-?[\d.]+) dBFS/)[1];
 if(!Number.isFinite(lufs+peak)||lufs<-47)throw new Error('Check soundtrack');
 return {lufs,peak};
}
if(fs.statSync(audio).size!==46*44100*4)throw new Error('PCM length');
const input=loudness(sound,fade+',');
const gain=+Math.min(6,-18-input.lufs,-1.7-input.peak).toFixed(2);
console.log({input,gain});
execute('ffmpeg',['-hide_banner','-nostats','-n','-i',vid,...sound,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','224k','-af',fade+',volume='+gain+'dB','-movflags','+faststart','-metadata','title=Beyond the Blue ｜ 向着更远的地方','-metadata','comment=WebGL · Blue Cape · 12 views','-shortest',dest]);
const output=loudness(['-i',dest]);
const proof=JSON.parse(execute('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,nb_frames,duration,r_frame_rate,sample_rate,channels:format=size,duration','-of','json',dest]).stdout);
const [v,a]=proof.streams;
if(+v.nb_frames!==2760||v.width!==1920||v.height!==1080||v.codec_name!=='h264'||a.channels!==2||a.codec_name!=='aac'||Math.abs(+v.duration-46)>.01||Math.abs(+a.duration-46)>.05||output.peak>-.1)throw new Error('Check export '+JSON.stringify([proof,output]));
const errors=execute('ffmpeg',['-hide_banner','-loglevel','error','-xerror','-threads','4','-i',dest,'-f','null','-']).stderr;
if(errors.trim())throw new Error(errors);
const record={file:path.basename(dest),input,gain,output,...proof,decoded:true};
fs.writeFileSync('qa/preview.json',JSON.stringify(record,null,2));
console.log(record);
