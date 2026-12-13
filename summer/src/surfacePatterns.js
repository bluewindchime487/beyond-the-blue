// Deterministic procedural textures. Shared by the early worker and the
// synchronous fallback, including the same fine grain and full canvas sizes.
export function rng(seed) {
 return ()=>{ seed=seed+0x6D2B79F5|0;let x=seed;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return ((x^x>>>14)>>>0)/4294967296; };
}

const sin=Math.sin,cos=Math.cos,tau=2*Math.PI;
export const patterns={
 cedar:[1536,512,(g,w,h)=>{
    const rd=rng(55192);
    const image=g.createImageData(w,h),p=image.data;
    const knots=[[227,74,24,11.7],[932,306,41,14.7],[427,442,19,6.2],[1302,163,15,6],[649,211,26,9]];
    const wave=new Float32Array(w),loop=new Float32Array(w);
    for(let i=0;i<w;i++){
      const a=tau*i/w;wave[i]=2.8*sin(a)+2.2*cos(2*a+.34)+.94*cos(a*3)+.41*sin(7*a)+.17*sin(15*a);
      loop[i]=sin(a);
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(x+y*w)*4;
      let a=y*tau/h,v=y+wave[x]*sin(a*2+.3)+1.79*sin(a*12+loop[x]*1.39);
      let knot=0;
      for(let j=0;j<knots.length;j++){
        let [cx,cy,rx,ry]=knots[j],u=(x-cx)/rx,d=(y-cy)/ry;
        if(Math.abs(u)>6||Math.abs(d)>6)continue;
        const q=u*u+d*d;
        v-=d*ry*1.16*Math.exp(-q*.19);
        if(q<6)knot-=(.22+.26*sin(Math.sqrt(q)*13.6))*Math.exp(-q*.45)+.28*Math.exp(-q*1.7);
      }
      const t=v*tau/h,rings=.5+.5*sin(t*63+1.31*sin(t*8)+.97*cos(t*17));
      let c=.555-.132*rings**4+.033*cos(t*129)+.032*sin(t*21)+.015*cos(t*73)
          +.104*sin(t*4+.3)+.081*sin(8*t+.9)+knot;
      const n=rd()-.5;
      p[i]=Math.min(255,Math.max(0,Math.round((c+n*.098)*255)));
      p[i+1]=Math.round(255*(.52+n*.37-.12*rings**3));
      p[i+2]=Math.round(255*(.46+.349*sin(9*t+.7)+n*.14));p[i+3]=255;
    }
    g.putImageData(image,0,0);
    for(let i=0;i<4300;i++){
      const x=rd()*w,y=rd()*h,l=rd()**3*385+4;
      g.lineWidth=.2+rd()**2*1.43;
      g.strokeStyle=rd()<.6?'rgba(68,97,117,.342)':'rgba(239,171,143,.362)';
      g.beginPath();g.moveTo(x,y);
      for(let j=1;j<=5;j++)g.lineTo(x+l*j/5,y+sin(i+j*.71)*.53);
      g.stroke();
    }
    for(let i=0;i<24;i++){
      const x=rd()*w,y=rd()*h;g.beginPath();g.moveTo(x,y);
      for(let j=0;j<7;j++)g.lineTo(x+19*j,y+rd()*2);
      g.strokeStyle='rgba(11,64,108,.47)';g.lineWidth=.75+rd();g.stroke();
    }
 }],
 patina:[512,512,(g,w,h)=>{
    const rnd=rng(5114);
    const img=g.createImageData(w,h),p=img.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=4*(x+w*y);
      const curve=y+1.7*Math.sin(x*tau/w+Math.sin(y*.148))+1.98*Math.cos(x*tau*2/w+.084*y)+.33*Math.cos(x*tau*7/w);
      p[i]=126+52*(rnd()-.5)+23*Math.sin(curve*tau*32/h)+14*Math.cos(curve*tau*81/h);
      p[i+1]=129+147*(rnd()-.5);p[i+2]=129+151*(rnd()-.5);p[i+3]=255;
    }
    g.putImageData(img,0,0);
    for(let i=0;i<1700;i++){
      const x=rnd()*w,y=rnd()*h;
      g.lineWidth=rnd()**1.4*1.67+.145;
      g.strokeStyle=rnd()<.36?'rgba(238,126,127,.46)':'rgba(35,126,127,.32)';
      g.beginPath();g.moveTo(x,y);g.lineTo(x+39+rnd()**2*148,y+rnd()*1.6-.8);g.stroke();
    }
    for(let i=0;i<18;i++){
      const x=38+rnd()*430,y=18+rnd()*472;
      for(let j=1;j<7;j++){
        g.beginPath();g.strokeStyle='rgba(38,122,131,'+(.53-j*.05)+')';g.lineWidth=1.2;
        g.ellipse(x,y,j*(4.56+rnd()),j*.85+.83,.04*Math.cos(i),0,tau);g.stroke();
      }
    }
 }],
 fibres:[1024,512,(g,w,h)=>{
    const random=rng(73813);
    const raw=g.createImageData(w,h),a=raw.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(x+y*w)*4;
      const k=y+.94*sin(y*.091+x*tau/w*2)+1.82*sin(x*tau/w+.13*y)+.23*sin(x*tau/w*5);
      a[i]=130+18*sin(k*.47)+9*sin(k*2.9)+14*sin(k*1.7+.45*sin(k*.69))+34*(random()-.5);
      a[i+1]=110+54*random();
      a[i+2]=108+63*random();
      a[i+3]=255;
    }
    g.putImageData(raw,0,0);
    for(let i=0;i<3200;i++){
      const x=1024*random(),y=512*random(),l=2+random()**3*470,phase=tau*random();
      g.lineWidth=.24+1.64*random()**2;
      g.strokeStyle=random()>.38?'rgba(40,123,125,.32)':'rgba(250,124,128,.47)';
      g.beginPath();
      for(let j=0;j<9;j++)g.lineTo(x+l*j/8,y+.7*sin(phase+j*.34));
      g.stroke();
    }
    for(let j=0;j<32;j++){
      const x=48+910*random(),y=18+465*random();
      for(let k=0;k<6;k++){
        g.strokeStyle='rgba(36,122,130,'+(.45-.052*k)+')';g.lineWidth=1.34;
        g.beginPath();g.ellipse(x,y,4+k*5.2,1+k*.89,random()*.057-.025,0,tau*.94);g.stroke();
      }
    }
 }],
};
