import {V,tau,canvasTex,rng} from './core.js';

// Three salt-aged concrete wraps share an atlas with sixteen different
// enamel street numbers. Coordinates of the bands are measured from grade.
const W=1024,H=2048,grade=1900,ppm=288;
export const streetNames=['汐见','海风','鱼见','灯屿'];
export function utilityAtlas(poles){
 const random=rng(1769);
 const tex=canvasTex(W,H,c=>{
  const cloud=(w,h,amount)=>{
   const tile=document.createElement('canvas');
   tile.width=w;tile.height=h;
   const ct=tile.getContext('2d'),im=ct.createImageData(w,h),a=im.data;
   for(let k=0;k<a.length;k+=4){
    let g=255*random();a[k]=g;a[k+1]=g;a[k+2]=g;a[k+3]=255;
   }
   ct.putImageData(im,0,0);c.globalAlpha=amount;c.drawImage(tile,0,0,768,H);c.globalAlpha=1;
  };
  c.fillStyle='#b7b8af';c.fillRect(0,0,768,H);
  c.globalCompositeOperation='overlay';
  cloud(24,47,.32);cloud(65,115,.26);cloud(124,342,.17);
  c.globalCompositeOperation='source-over';
  for(let i=0;i<3;i++){
   let x=i*256;
   c.save();c.translate(x,0);c.beginPath();c.rect(0,0,256,H);c.clip();
   const base=c.createLinearGradient(0,grade-560,0,grade);
   base.addColorStop(0,'rgba(97,89,73,0)');base.addColorStop(.82,'rgba(114,104,75,.13)');base.addColorStop(1,'rgba(64,70,40,.64)');
   c.fillStyle=base;c.fillRect(0,0,256,H);
   // Streaks under the straps and a faint split mould line.
   for(let j=0;j<59;j++){
     let u=random()*256,y=124+random()*1550,h=28+random()*305;
     let q=c.createLinearGradient(u,y,u,y+h);
     q.addColorStop(0,'rgba(96,55,23,'+(.065+random()*.18)+')');q.addColorStop(1,'rgba(80,75,57,0)');
     c.fillStyle=q;c.fillRect(u,y,.7+random()*2.7,h);
   }
   for(const u of [51,179]){
    c.fillStyle='#514f411f';c.fillRect(u,0,2,H);
    c.fillStyle='#fff9d645';c.fillRect(u+2,0,1,H);
   }
   const high=grade-ppm*1.035,low=grade-ppm*.194;
   c.save();c.beginPath();c.rect(0,high,256,low-high);c.clip();
   c.fillStyle=['#efb543','#f1c34f','#da9d41'][i];c.fillRect(0,high,256,low-high);
   c.fillStyle=['#26303c','#2a3e48','#303b3e'][i];
   for(let j=-3;j<=3;j++){
     const u=128*j,offset=i===1?-235:235;
     c.beginPath();c.moveTo(u,high);c.lineTo(u+65,high);c.lineTo(u+65+offset,low);c.lineTo(u+offset,low);c.closePath();c.fill();
   }
   c.fillStyle='#5f4722b3';c.fillRect(18,high,2,low-high);
   c.fillStyle='#f8f3d799';c.fillRect(20,high,1,low-high);
   for(const y of [high+10,low-9])for(const u of [26,84,145,218]){
     c.fillStyle='#452e26';c.fillRect(u-1,y,4,4);c.fillStyle='#e2d6be';c.fillRect(u,y-1,3,3);
   }
   c.restore();
   for(let y of [1.035,.194,1.29,1.574]){
    let v=grade-ppm*y;
    c.fillStyle='#7440286b';c.fillRect(0,v-3,256,10);
    c.fillStyle='#262c3045';c.fillRect(0,v+1,256,10);
    for(let j=0;j<21;j++){
      const u=random()*256;
      c.fillStyle='#a258274b';c.fillRect(u,v,random()*3+.2,random()*32);
    }
   }
   // A small faded inspection stamp.
   c.textAlign='center';c.fillStyle='#465448b0';c.font='bold 13px monospace';
   c.fillText('’8'+(2+i)+' 海',128,grade-ppm*1.736);
   c.restore();
  }
  for(let j=0;j<18710;j++){
   const k=random();
   c.fillStyle=k<.35?'#422f2099':k<.66?'#fffbdaad':'#a6a59dba';
   const size=.5+random()**4*2.68;
   c.fillRect(random()*767,random()*H,size,size*.57+.44);
  }
  c.globalCompositeOperation='overlay';cloud(768,H,.175);c.globalCompositeOperation='source-over';
  for(const p of poles){
    const n=p.serial,dark=p.road===3?'#146669':'#174568',ivory='#fff5dc';
    c.save();c.translate(768+128*(n%2),256*Math.floor(n/2));
    c.fillStyle=dark;c.fillRect(0,0,128,256);
    c.lineWidth=2;c.strokeStyle=ivory;c.strokeRect(8,8,112,240);
    c.fillStyle=ivory;c.fillRect(10,91,108,106);
    c.fillStyle='#ffa345';c.beginPath();c.arc(64,35,13,Math.PI,2*Math.PI);c.fill();
    for(let j=0;j<2;j++){
      c.beginPath();
      for(let k=0;k<37;k++)c.lineTo(30+k*1.91,39+j*6+2.07*Math.sin(k*.35));
      c.stroke();
    }
    c.textAlign='center';c.font='bold 27px "Microsoft YaHei", sans-serif';
    c.fillStyle=ivory;c.fillText(streetNames[p.road],64,80);
    c.fillStyle=dark;c.font='bold 73px Arial';c.fillText(''+(11+2*n),64,158);
    c.font='bold 15px monospace';c.fillText('S'+(p.road+1)+' / '+(51+n),64,184);
    c.fillStyle=ivory;c.font='bold 17px "Microsoft YaHei",sans-serif';c.fillText('海岛电力',64,228);
    for(let j=0;j<84;j++){
      c.fillStyle=random()<.5?'#81857058':'#fefdfd40';
      c.fillRect(random()*128,random()*256,1+random()*2,1.2);
    }
    c.restore();
  }
 });
 tex.anisotropy=8;
 return tex;
}

export function castConcrete(b,p){
 const {base,face,h,serial}=p;
 const x0=256*(serial%3);
 const glow=y=>p.fit==='lamp'?Math.exp(-.47*(h-2.86-y)**2):0;
 b.lampWash??=[];
 const ring=(y,r,light,normalY=.007)=>{
  const start=b.p.length/3;
  for(let j=0;j<=18;j++){
    const t=j/18,a=tau*(t-.5)+face,x=Math.sin(a),z=Math.cos(a);
    b.add(base.clone().add(V(x*r,y,z*r)),V(x,normalY,z).normalize(),0xffffff,light);
    b.st.push((x0+3+250*t)/W,1-(grade-ppm*y)/H);
    b.lampWash.push(glow(y)*Math.max(0,Math.cos(a-face)));
    if(j&&start>first){
      const i=start+j;
      b.i.push(i-20,i-19,i,i-20,i,i-1);
    }
  }
 };
 const first=b.p.length/3;
 ring(-.459,.192,.45);ring(.052,.186,.74);ring(.081,.174,.88,1);
 ring(.081,.134,.67,4);ring(.197,.133,.91);ring(1.049,.128,.94);
 ring(1.625,.124,.97);ring(h-2.86,.111,.98);ring(h-2.128,.106,.985);ring(h-1.18,.102,.985);ring(h-.079,.092,1);
 const x=768+128*(serial%2),y=256*Math.floor(serial/2);
 const local=(a,u)=>base.clone().add(V(a,u,.167).applyAxisAngle(Y,face));
 b.quad(local(-.079,1.267),local(.079,1.267),local(.079,1.593),local(-.079,1.593),0xffffff);
 b.lampWash.push(glow(1.267),glow(1.267),glow(1.593),glow(1.593));
 for(let [u,v] of [[2,254],[126,254],[126,2],[2,2]])b.st.push((x+u)/W,1-(y+v)/H);
}
const Y=V(0,1);
