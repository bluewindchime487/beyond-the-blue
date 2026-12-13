// Expose an actual camera frame twice: as a clean photograph and on warm postcard stock.
export function createPost(cameraFrame,snapshot,stop,freeze,toast){
 const one=k=>document.getElementById(k);
 const paper=one('memory'),photo=one('photoView'),save=one('saveCard'),plain=one('savePlain');
 let images=[],prior=null,busy=false;
 const imgUrl=b=>{let u=URL.createObjectURL(b);images.push(u);return u};
 function release(){for(let url of images)URL.revokeObjectURL(url);images.length=0}
 const toPNG=canvas=>new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(new Error('Capture failed')),'image/png'));
 function letter(photo,location){
  const canvas=document.createElement('canvas');
  const w=photo.naturalWidth,h=photo.naturalHeight;
  const small=w/h<.93;
  const inset=Math.max(9,Math.round(w*(small?.035:.0195))),footer=Math.ceil(inset*(small?4.94:4.10));
  canvas.width=w+inset*2;canvas.height=h+inset+footer;
  const p=canvas.getContext('2d',{alpha:false});
  p.fillStyle='#fffdf6';p.fillRect(0,0,canvas.width,canvas.height);p.drawImage(photo,inset,inset);
  const cyan='#113e58',cx=inset+footer*.245,cy=inset+h+footer*.485,sz=footer*.59;
  p.fillStyle=cyan;p.strokeStyle=cyan;p.save();
  p.translate(cx-sz/2,cy-sz/2);p.scale(sz/64,sz/64);
  p.lineCap='round';p.lineWidth=1.65;
  const edges=document.querySelectorAll('#emblem path');
  edges.forEach(pt=>{
   let a=new Path2D(pt.getAttribute('d'));
   if(pt.getAttribute('fill'))p.fill(a);
   else{p.lineWidth=+(pt.getAttribute('stroke-width')||1.65);p.stroke(a)}
  });
  p.beginPath();p.arc(38,31,2.5,0,Math.PI*2);p.fill();p.restore();
  function tracked(txt,x,y,spacing){
   for(const ch of txt){p.fillText(ch,x,y);x+=p.measureText(ch).width+spacing}
  }
  const left=cx+sz*.72;
  p.font='500 '+(footer*.206)+'px "PingFang SC","Microsoft YaHei",sans-serif';
  tracked(location.name,left,cy-footer*.016,footer*.059);
  p.font='500 '+(footer*.121)+'px "Segoe UI",Arial,sans-serif';
  tracked(location.en,left,cy+footer*.216,footer*.027);
  p.textAlign='right';p.font='italic '+(footer*(small?.269:.346))+'px Garamond,Georgia,serif';
  p.fillText('Beyond the Blue',inset+w-2,cy+footer*.104,w*.45);
  return canvas;
 }
 function back(){
  if(!busy)return;
  busy=false;freeze(false);prior?.focus({preventScroll:true});prior=null;
 }
 paper.addEventListener('close',back);
 one('back').onclick=()=>paper.close();
 paper.addEventListener('click',e=>{if(e.target===paper)paper.close()});
 async function take(){
  if(busy)return;
  busy=true;prior=document.activeElement;freeze(true);
  try{
   release();
   const location=stop();
   const d=new Date(),s=n=>('0'+n).slice(-2);
   const label='Beyond-the-Blue_'+location.name+'_'+s(d.getHours())+s(d.getMinutes())+s(d.getSeconds());
   one('flash').animate?.([{opacity:.55},{opacity:0}],{duration:335,easing:'ease-out'});
   snapshot();
   const original=await toPNG(cameraFrame);
   plain.download=label+'.png';plain.href=imgUrl(original);
   one('postalPlace').textContent=location.name;
   one('postalEnglish').textContent=location.en;
   photo.src=plain.href;await photo.decode();
   const print=letter(photo,location);
   save.href=imgUrl(await toPNG(print));save.download=label+'_明信片.png';
   paper.showModal();
  }catch(e){console.warn(e);back();toast('这次没有拍到，请再试一次')}
 }
 return {take,isOpen:()=>busy};
}
