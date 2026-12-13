// Rolled-edge moquette, ash joinery, summer curtains and railway souvenirs.
import {shade} from './trainMesh.js'
const fog='#fef0d2',ivory='#fffae7',satin='#b38f66',sun='#ffd691',oak='#bb6d3c',cedar='#8c4525',walnut='#663528',mahogany='#462b23',leather='#9b5139',blue='#175777',sea='#127e88',aqua='#52b5bd',blueGrey='#62808c',navy='#153549',black='#112631',none='#ffffff'
const u=s=>s>0?'X':'x',v=s=>s>0?'z':'Z'
function wall(B,A,uv,sgn,distant){
 const s=sgn,ax=u(s)
 function opening(z,W,w,r,d){
  const x=1.313*s,y=2.5275,h=d?1.04:1.137
  const pt=X=>[s*X,y,z]
  if(distant){
   B.wall(fog,ax,pt(1.339),w,h,r,W,1.48,2)
   B.box(blueGrey,s*1.36,2.902,z,.055,.048,w-.031)
   return
  }
  B.wall(d?'#b57647':fog,ax,pt(1.339),w,h,r,W,1.48,6)
  B.reveal('#c8a873',ax,pt(1.329),w+.008,h+.008,r+.004,.049,6)
  B.trim(satin,ax,pt(1.342),w+.114,h+.114,r+.057,.023,.031,6)
  B.trim('#ffe7b3',ax,pt(1.311),w+.068,h+.068,r+.034,.027,-.002,6)
  B.trim('#8a6e4b',ax,pt(1.313),w+.014,h+.014,r+.007,.011,-.016,6)
  B.trim('#335063',ax,pt(1.332),w-.001,h-.001,r,.01,-.008,6)
  B.trim('#152642',ax,pt(1.343),w-.019,h-.019,r-.009,.018,-.033,6)
  B.box('#b37d4e',s*1.306,y-h/2-.023,z,.066,.046,w-.034)
  B.box('#eee6c6',s*1.311,y-h/2+.009,z,.049,.018,w-.07)
  B.box('#5b5b53',s*1.322,y-h/2+.022,z,.043,.014,w-.084)
  if(!d){
   B.box(blueGrey,s*1.378,2.902,z,.061,.064,w-.031)
   B.box('#f5e8ca',s*1.344,2.904,z,.023,.034,w-.037)
   B.box('#5e7381',s*1.341,2.873,z,.019,.018,w-.051)
   for(let e of [-1,1]){
    B.box(blueGrey,s*1.335,2.894,z+e*(w*.5-.128),.043,.062,.069)
    B.box(sun,s*1.311,2.878,z+e*(w*.5-.128),.037,.017,.12)
    B.box(sun,s*1.329,1.981,z+e*(w*.5-.174),.048,.021,.091)
    const rim=z+e*(w*.5-.174)
    B.soft(blueGrey,u(s),[s*1.293,1.981,rim],.074,.026,.041,.006,.003,3)
    B.box('#d8d7b3',s*1.299,1.993,rim,.023,.004,.061)
    if(Math.abs(z)<1.){
     B.box('#485863',s*1.308,1.971,rim,.033,.007,.054)
     B.box('#849697',s*1.294,1.989,rim,.009,.006,.06)
     for(let off of [-.026,.026]){
      B.rod('#e8d7af',[s*1.297,1.981,rim+off],[s*1.29,1.981,rim+off],.004,8)
      B.box('#796d5d',s*1.2899,1.981,rim+off,.0006,.001,.006)
     }
    }
   }
  }
 }
 for(let k=0;k<6;k++){
  const z=(k-2.5)*1.69833
  opening(z,1.69834,1.405,.106,false)
  B.panel('#eec180',ax,[1.339*s,1.493,z],1.69834,.612)
  if(distant){
   B.box(oak,s*1.257,1.894,z,.171,.046,1.645)
   continue
  }
  B.box('#a4653c',s*1.321,1.901,z,.041,.018,1.697)
  for(let i=0;i<7;i++)B.box(i===6?'#794428':'#ad6940',s*1.335,1.521,z-.607+i*.2426,.012,.615,.009)
  B.soft(walnut,'y',[1.261*s,1.891,z],.173,1.646,.052,.014,.006)
  B.soft(oak,'y',[1.257*s,1.917,z],.171,1.645,.036,.024,.009)
  B.rod('#ebbc7b',[1.171*s,1.891,z-.803],[1.171*s,1.891,z+.803],.004,7)
  B.box(satin,s*1.311,1.163,z,.054,.127,1.689)
  if(k===3||k===0||k===4){
   B.box('#e7d19b',s*1.331,1.797,z,.027,.095,.417)
   A.panel(none,ax,[s*1.315,1.797,z],.4,.086,0,1,uv.caution)
  }
 }
 for(let d of [-1,1]){
  opening(d*7.123,1.236,.847,.091,false)
  B.box(oak,s*1.349,1.489,d*7.118,.03,.801,1.228)
  if(distant){
   B.box(cedar,s*1.295,3.181,d*5.8,.149,.235,1.621)
   continue
  }
  B.box(walnut,s*1.264,2.148,d*7.711,.142,2.096,.084)
  B.box('#c7b181',s*1.244,1.093,d*5.8,.196,.016,1.36)
  B.box('#fff2b4',s*1.176,1.101,d*5.8,.025,.004,1.36)
  for(let end of [-1,1]){
   const z=d*5.8+.689*end
   B.box('#8d633f',s*1.275,2.113,z,.081,1.935,.069)
   B.box(sun,s*1.225,2.113,z,.027,1.946,.009)
   B.box(blueGrey,s*1.289,1.718,z,.041,.146,.057)
   B.rod(blueGrey,[1.221*s,1.539,z],[1.221*s,2.602,z],.021,7)
   B.rod(blueGrey,[1.301*s,2.602,z],[1.221*s,2.602,z],.025,7)
   B.rod(blueGrey,[1.301*s,1.539,z],[1.221*s,1.539,z],.024,7)
  }
  B.box(cedar,s*1.295,3.181,d*5.8,.149,.235,1.621)
  B.box(mahogany,s*1.216,3.184,d*5.8,.043,.236,1.457)
  A.panel(none,ax,[s*1.191,3.184,d*5.8],1.381,.221,0,2,uv.line)
 }
 for(let k=0;k<7;k++){
  const z=(k-3)*1.69833
  B.box(mahogany,s*1.305,2.174,z,.059,1.879,.056)
  B.box(oak,s*1.273,2.173,z,.051,1.879,.039)
  B.box(sun,s*1.247,2.173,z-.007,.009,1.879,.008)
 }
}
function curtain(B,s,z,edge,index,minimal=false){
 // A gathering of folds pulled in by a sash.
 const xs=1.202,rows=minimal?5:18,cols=minimal?10:32
 const start=B.pos.length/3
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const a=i/rows,b=j/cols
  const tip=Math.sin(b*29.+index)
  const pinch=Math.exp(-Math.pow((a-.64)*7,2))
  const bend=Math.max(0,Math.min(1,(a-.515)*3.89))
  const hem=bend*bend*(3-2*bend)
  const w=.19+.021*a-.064*pinch-.108*hem
  const side=.802-.207*hem
  const tz=z+edge*(side-w+b*w)
  const tx=(xs+.024*tip+.028*pinch+.031*Math.cos(b*1.8+.2))*s
  const ty=3.047-a*(1.084+.013*Math.sin(b*4.+index)-.013*b+.012*tip)
  const l=.615+.168*Math.sin(b*29.+index+.91)+.183*Math.cos(.73*b+.98)+.12*b-.122*pinch
  const c=shade(j%7==0||i==8?'#fff7e4':index%3===0?'#a3e2db':'#c7e9f2',l)
  const nn=[-.88*s,-.011,edge*.425*Math.sin(b*29.+index+.91)]
  B.vert([tx,ty,tz],nn,c,[3.+a,b])
  if(i>0&&j>0){
   const k=start+i*(cols+1)+j,p=k-1,q=k-cols-1,r=q-1
   if(s*edge>0)B.idx.push(r,p,q,q,p,k)
   else B.idx.push(r,q,p,q,k,p)
  }
 }
 if(minimal)return
 const y=2.337,t=z+edge*.673
 // Leather curtain tie and a small brass snap.
 B.soft(leather,u(s),[1.137*s,y,t],.185,.071,.061,.022,.007,4)
 B.trim('#ffbd73',u(s),[s*1.135,y,t],.161,.053,.014,.002,.001)
 B.rod(mahogany,[s*1.137,y,t-edge*.044],[s*1.128,y,t-edge*.044],.016,15)
 B.rod(sun,[s*1.127,y,t-edge*.044],[s*1.122,y,t-edge*.044],.014,17,.011)
 B.rod('#f7be68',[s*1.122,y,t-edge*.044],[s*1.119,y,t-edge*.044],.011,15,.008)
 B.rod('#ffefb4',[s*1.119,y,t-edge*.044],[s*1.118,y,t-edge*.044],.008,15,.003)
 if(Math.abs(t)<2.12)for(let a of [-1,1])for(let j=-10;j<=10;j++)B.box('#dd975d',s*1.135,y+.02*a,t+j*.0067,.0012,.0012,.0045)
}
function canopy(B,A,L,uv,distant){
 const main='#eee9d4'
 B.panel(main,'Y',[0,3.468,0],1.708,15.648)
 for(let s of [-1,1]){
  B.quad([s*.849,3.468,-7.829],[s*1.342,3.176,-7.829],[s*1.342,3.176,7.829],[s*.849,3.468,7.829],'#eed9af')
  B.box(oak,s*.835,3.459,0,.052,.041,15.652)
  B.box(satin,s*.647,3.43,0,.023,.02,15.661)
  if(distant){
   B.box(shine,s*.856,3.03,0,.044,.043,10.2)
   B.box(satin,s*.45,3.03,0,.036,.036,12.88)
   B.box('#edc684',s*1.212,3.17,0,.033,.149,10.16)
   continue
  }
  // Luggage racks with sprung brackets
  for(let j=0;j<6;j++)B.rod(j?'#adc1b4':blueGrey,[s*(.897+.077*j),3.012,-5.095],[s*(.897+.077*j),3.012,5.095],.011,6)
  B.rod(shine,[s*.856,3.03,-5.101],[s*.856,3.03,5.101],.024,9)
  B.rod(satin,[s*.855,3.064,-5.101],[s*.855,3.064,5.101],.011,7)
  for(let k=0;k<7;k++){
   const z=(k-3)*1.69833
   B.rod(blueGrey,[s*.865,3.015,z],[s*1.341,3.015,z],.016,6)
   B.pipe(satin,[[s*.861,3.024,z],[s*.903,2.951,z],[s*1.219,2.876,z],[s*1.278,2.753,z]],.014,6)
   B.box(blueGrey,1.289*s,2.804,z,.035,.173,.065)
   B.rod(blueGrey,[s*.449,3.021,z],[s*.449,3.43,z],.018,7)
   B.box(satin,s*.449,3.436,z,.076,.049,.091)
  }
  B.rod(satin,[s*.45,3.03,-6.444],[s*.45,3.03,6.444],.022,8)
  for(let e of [-1,1]){
   B.pipe(satin,[[s*.45,3.03,e*6.433],[s*.45,3.047,e*6.478],[s*.45,3.091,e*6.502],[s*.45,3.453,e*6.502]],.021,8)
   B.box(blueGrey,s*.45,3.443,e*6.502,.079,.027,.079)
  }
  for(let k=0;k<6;k++){
   const z=(k-2.5)*1.69833
   B.box('#643c27',1.253*s,3.18,z,.059,.176,1.55)
   B.box('#edc684',1.212*s,3.17,z,.033,.149,1.532)
   A.panel(none,u(s),[s*1.191,3.168,z],1.51,.131,0,1,k%2?uv.ad1:uv.ad0)
  }
  for(let k=-9;k<=9;k++){
   const z=k*.785
   if(Math.abs(z)<.8||Math.abs(z)>5.85)continue
   const low=2.861+.019*Math.sin(k*31+s),x=s*.451
   const begin=B.uv.length
   B.box(leather,x,(3.035+low)*.5,z,.017,3.035-low,.042)
   B.box(sun,x,2.977,z,.028,.038,.045)
   B.rod(satin,[x-.012,2.969,z],[x+.012,2.969,z],.009,6)
   const N=17,p=[]
   for(let j=0;j<=N;j++)p.push([x,low-.065+Math.cos(j/N*2*Math.PI)*.071,z+.067*Math.sin(j/N*2*Math.PI)])
   B.pipe(ivory,p,.012,7)
   for(let j=begin;j<B.uv.length;j+=2){B.uv[j]=5;B.uv[j+1]=z}
  }
  for(let k=-3;k<=3;k++){
   const z=2.173*k
   B.rod(blueGrey,[s*.285,3.412,z-.849],[s*.285,3.412,z+.849],.062,9)
   L.rod('#fffadc',[s*.285,3.393,z-.819],[s*.285,3.393,z+.819],.055,9)
   for(let e of [-1,1])B.box('#8c9b93',s*.285,3.404,z+.837*e,.156,.079,.061)
  }
 }
 for(let k=-3;k<=3;k++)for(let j=-2;j<=2;j++)B.box('#b1a393',0,3.457,k*2.173+j*.039,.293,.027,.016)
}
// Bulkheads are built independently, with a crew door only at the outer ends.
export function bulkhead(B,A,uv,e,cab){
  const d=-e,ax=v(d),z=7.786*e
  if(cab){
  B.box('#eed09a',0,2.19,e*7.747,2.591,2.184,.052)
  B.box('#eed09a',0,3.375,z,1.935,.227,.077)
  B.box(walnut,0,2.08,7.723*e,1.015,1.902,.069)
  B.panel(oak,ax,[0,2.092,7.685*e],.926,1.873,.056)
  B.panel(mahogany,ax,[0,2.399,e*7.678],.692,.945,.128)
  B.panel('#243e4c',ax,[0,2.399,e*7.677],.635,.887,.096)
  B.panel('#617e82',ax,[0,2.399,e*7.674],.576,.829,.079)
  for(let n=0;n<15;n++)B.box(n%2?'#52686e':'#849d98',0,2.146+n*.04,e*7.668,.55,.025,.014)
  B.box('#d8b074',0,2.107,e*7.665,.582,.031,.016)
  A.panel(none,ax,[0,1.792,e*7.671],.611,.134,0,1,uv.end)
  B.box(satin,.386,1.823,e*7.614,.034,.209,.056)
  }else{
   B.box('#e8d9b6',0,3.138,z,2.676,.292,.071)
   B.box('#e8d9b6',0,3.374,z,2.149,.213,.071)
   B.box('#755e46',0,3.02,e*7.716,1.153,.081,.115)
   B.box('#eed59a',0,2.988,e*7.708,1.032,.048,.101)
   B.box('#897c60',0,1.098,e*7.732,1.035,.016,.137)
   for(let sign of [-1,1]){
    B.box('#f7e5bd',.932*sign,2.048,z,.869,1.917,.079)
    B.box('#a66538',.523*sign,2.054,e*7.727,.1,1.932,.127)
    B.box('#face7d',.51*sign,2.056,e*7.662,.026,1.939,.02)
    B.box('#574838',.491*sign,2.059,e*7.756,.04,1.941,.17)
    B.rod('#d6d6ae',[.534*sign,1.586,e*7.541],[.534*sign,2.541,e*7.541],.018,9)
    for(let y of [1.59,2.54])B.rod(satin,[.534*sign,y,e*7.526],[.534*sign,y,e*7.664],.023,9)
   }
  }
  for(let side of [-1,1]){
   B.box(walnut,.913*side,2.319,e*7.699,.601,.869,.062)
   if(side*e===1)A.panel(none,ax,[.913*side,2.319,e*7.659],.557,.815,0,1,uv.poster)
   else{
    B.panel(fog,ax,[.913*side,2.319,e*7.659],.558,.812)
    A.panel(none,ax,[.913*side,2.36,e*7.656],.514,.288,0,1,uv.floral)
    A.panel(none,ax,[.913*side,2.099,e*7.654],.322,.081,0,1,uv.route)
   }
  }
  B.box(cedar,0,3.166,e*7.671,1.507,.285,.059)
  A.panel(none,ax,[0,3.166,e*7.632],1.436,.234,0,1,uv.line)
}
const shine='#c8d7cf'
function baggage(B,A,uv,s,z,col){
 const x=1.066*s
 B.box(walnut,x,3.051,z,.346,.029,.62)
 B.box(col,x,3.153,z,.349,.192,.597)
 B.box(col,x,3.259,z,.332,.036,.575)
 B.box(leather,x,3.208,z,.355,.016,.607)
 B.box(sun,x,3.24,z,.333,.006,.578)
 for(let e of [-1,1]){
  B.box(mahogany,x,3.148,z+e*.184,.364,.221,.033)
  B.box(oak,x,3.276,z+e*.184,.326,.012,.033)
  B.box(satin,s*.874,3.159,z+e*.184,.02,.054,.045)
  B.box(mahogany,x,3.06,z+e*.28,.358,.039,.04)
 }
 B.pipe(oak,[[s*.872,3.143,z-.083],[s*.838,3.15,z-.069],[s*.838,3.15,z+.069],[s*.872,3.143,z+.083]],.011,7)
 A.panel(none,u(s),[s*.883,3.14,z+.104],.095,.059,0,1,uv.luggage)
}
function souvenirs(B,A,uv){
 // Woven sun hat. Elliptical, softly curled outer edge, split grosgrain bow.
 const cx=-.68,cy=1.579,cz=1.215
 const profile=[[.0,.009],[.061,.01],[.114,.01],[.159,.01],[.211,.008],[.214,.014],[.198,.016],[.155,.018],[.12,.022],[.107,.025],[.106,.037],[.103,.067],[.096,.101],[.086,.113],[.068,.121],[.029,.124],[0,.124]]
 const N=54
 for(let k=0;k<profile.length;k++){
  const [r,h]=profile[k]
  for(let j=0;j<N;j++){
   const a=Math.PI*2*j/N,start=B.pos.length/3
   const curl=r>.12?(.008+.012*Math.cos(a*2.7)+.011*Math.sin(a*.78))*(r-.12)*10.:0
   const x=cx+r*Math.cos(a)*1.016,y=cy+h+curl,z=cz+.827*r*Math.sin(a)
   const theta=k<5?Math.PI:k>12?(16-k)*.33:k>8?1.373:.165
   const c=k===5?'#b67838':k<5?'#ba834c':k<9?'#edc377':k===9?'#c78343':'#f4c67b'
   const norm=[Math.sin(theta)*Math.cos(a),Math.cos(theta),Math.sin(theta)*Math.sin(a)]
   B.vert([x,y,z],norm,c,[8.+k*.029,a])
   if(k>0){
    const next=j+1===N?start-N+1:start+1
    B.idx.push(start-N,start,next,start-N,next,next-N)
   }
  }
 }
 const thread='#1d7882',blue2='#126172'
 for(let j=0;j<48;j++){
  function mark(i,h){
   let a=i*Math.PI/24
   return [cx+(.116-h*.165)*Math.cos(a)*1.016,cy+h,cz+.93*(.116-h*.165)*Math.sin(a)]
  }
  B.quad( mark(j,.033),mark(j,.067),mark(j+1,.067),mark(j+1,.033),j%5?blue2:thread)
  B.quad(mark(j,.067),mark(j,.071),mark(j+1,.071),mark(j+1,.067),gold)
 }
 for(let e of [-1,1]){
  const fn=(t,side)=>[cx+.109+.037*Math.sin(t*3.07)+.012*side,cy+.052+.019*t*side+.004*Math.sin(t*4.),cz+e*(.002+.057*t)]
  for(let j=0;j<8;j++){
   let t=j/8,d=(j+1)/8
   B.quad(fn(t,-1),fn(d,-1),fn(d,1),fn(t,1),e<0?blue2:thread)
  }
  const ribbon=(q,b)=>[cx+.12+q*.064+b*e*.007,cy+.056-.03*q+.009*Math.sin(4.*q)+b*.003,cz+e*(.066*q)+b*.008]
  for(let j=0;j<9;j++){
   let t=j/9,d=(j+1)/9
   B.quad(ribbon(t,-1),ribbon(d,-1),ribbon(d,1),ribbon(t,1),thread)
  }
 }
 B.rod(blue2,[cx+.121,cy+.049,cz],[cx+.145,cy+.049,cz],.015,8)
 for(let j=0;j<9;j++){
  const a=j*Math.PI*2/9
  const dot=[cx+.146,cy+.049,cz]
  B.panel(ivory,[0,Math.cos(a),Math.sin(a),0,-Math.sin(a),Math.cos(a)], [dot[0],dot[1]+.011*Math.cos(a),dot[2]+.011*Math.sin(a)],.017,.007,.0034,3)
 }
 B.rod(gold,[cx+.145,cy+.049,cz],[cx+.153,cy+.049,cz],.007,9)
 // Clasped leather satchel and a folded railway guide.
 const p=-.851,q=.426
 const startBag=B.pos.length,startPrint=A.pos.length
 B.soft(walnut,'y',[p,1.682,q],.416,.192,.037,.038,.013)
 B.soft(cedar,'y',[p,1.931,q],.398,.167,.264,.039,.027,4)
 B.soft(leather,'z',[p,1.858,q+.096],.387,.148,.042,.022,.011,5)
 B.trim(satin,'z',[p,1.858,q+.097],.353,.126,.014,.003,.002,4)
 B.soft('#b35e31','y',[p,1.945,q+.022],.389,.153,.062,.034,.022,4)
 B.pipe(mahogany,[[p-.088,1.926,q],[p-.083,1.991,q],[p-.064,2.007,q],[p+.051,2.007,q],[p+.069,1.991,q],[p+.073,1.93,q]],.014,8)
 for(let e of [-1,1]){
  B.soft(mahogany,'z',[p+.143*e,1.807,q+.101],.032,.229,.018,.006,.004)
  B.trim(gold,'z',[p+.143*e,1.795,q+.106],.042,.055,.008,.006,.002)
  B.rod(sun,[p+.143*e,1.826,q+.102],[p+.143*e,1.826,q+.108],.006,9)
  B.box(satin,p+e*.082,1.948,q,.05,.012,.044)
  B.soft(mahogany,'y',[p+e*.143,1.949,q+.021],.032,.156,.019,.007,.003)
 }
 B.soft(satin,'z',[p,1.851,q+.111],.117,.061,.021,.011,.008)
 A.panel(none,'z',[p,1.851,q+.113],.101,.053,0,1,uv.luggage)
 B.soft(blue,'y',[-.597,1.671,.429],.141,.217,.026,.009,.004)
 B.box(ivory,-.597,1.672,.429,.133,.213*.045,.211)
 B.box(blue,-.597,1.682,.429,.143,.008,.219)
 A.panel(none,'y',[-.597,1.687,.429],.136,.211,0,1,uv.poster)
 for(let j=startBag+1;j<B.pos.length;j+=3)B.pos[j]-=.081
 for(let j=startPrint+1;j<A.pos.length;j+=3)A.pos[j]-=.081
}
const gold='#edb449'
function paper(B,A,uv){
 const pos=[1.218,1.918,.644]
 B.soft(cedar,'y',[1.215,1.842,.846],.305,1.213,.038,.041,.007,4)
 B.soft(sun,'y',[1.214,1.852,.846],.304,1.21,.012,.041,.006,4)
 B.soft('#cd8750','y',[1.215,1.875,.846],.299,1.205,.026,.041,.01,5)
 B.rod(satin,[1.076,1.872,.313],[1.076,1.872,1.379],.003,7)
 for(let t of [-1,1]){
  let c=.846+t*.442
  B.box(walnut,1.221,1.786,c,.203,.044,.041)
  B.rod(satin,[1.116,1.794,c],[1.297,1.62,c],.011,8)
  for(let x of [1.124,1.152]){
   B.rod('#d2ad6e',[x,1.875,c],[x,1.877,c],.006,10)
   B.box('#88673d',x,1.8775,c,.009,.0006,.0015)
  }
 }
 B.panel('#dfa360',[.239,0,.971,.971,0,-.239],[1.218,1.9175,.644],.197,.065,.003)
 A.panel(none,[.239,0,.971,.971,0,-.239],pos,.193,.061,0,1,uv.ticket)
}
function soda(B,A,uv){
 const x=1.221,z=1.279,y=1.917
 const glassStart=B.uv.length
 const hex=['#244c63','#d4fff4','#447b88','#36aeaa','#83e2d0','#eefcef','#a8e1e2','#7db7b9','#d8ffff','#80cedd','#c6f6ec','#308387','#cbf6f7']
 const spec=[[0,.033],[.008,.034],[.013,.035],[.023,.032],[.112,.032],[.121,.03],[.132,.029],[.145,.022],[.154,.018],[.166,.019],[.174,.017],[.182,.016],[.207,.015],[.212,.019]]
 for(let k=0;k<spec.length-1;k++){
  const [h,r]=spec[k],[h1,r1]=spec[k+1]
  B.rod(hex[k],[x,y+h,z],[x,y+h1,z],r,24,r1,false)
 }
 for(let j=glassStart;j<B.uv.length;j+=2){B.uv[j]=7;B.uv[j+1]=0}
 const n=22
 for(let j=0;j<n;j++){
  const a=(j/n-.5)*Math.PI*1.39-.68,b=a+Math.PI*1.39/n
  const q=(t,h)=>[x-.0328*Math.cos(t),y+h,z+.0328*Math.sin(t)]
  const [l,d,r,t]=uv.soda
  const u=l+(r-l)*j/n,u1=l+(r-l)*(j+1)/n
  A.quad(q(a,.04),q(b,.04),q(b,.106),q(a,.106),none,null,[[u,d],[u1,d],[u1,t],[u,t]])
 }
 B.rod('#177499',[x,y+.211,z],[x,y+.225,z],.021,20)
 B.rod('#88daf1',[x,y+.225,z],[x,y+.23,z],.019,24,.018)
 B.rod('#17566e',[x,y+.229,z],[x,y+.231,z],.016,24)
 B.rod('#91d7d8',[x,y+.231,z],[x,y+.232,z],.014,24,.012)
 A.panel(none,[0,0,1,1,0,0],[x,y+.2322,z],.017,.016,0,1,uv.linen)
 for(let i=0;i<20;i++){
  const a=Math.PI*i/10
  B.rod('#4fbac1',[x+.021*Math.sin(a),y+.213,z+.021*Math.cos(a)],[x+.021*Math.sin(a),y+.224,z+.021*Math.cos(a)],.001,4)
 }
 for(let k=0;k<3;k++){
  const a=-.88+.63*k
  B.rod('#fffdf3',[x-.032*Math.cos(a),y+.108,z+.032*Math.sin(a)],[x-.025*Math.cos(a),y+.142,z+.025*Math.sin(a)],.0013,5)
 }
 for(let i=0;i<28;i++){
  const h=.008+((i*7111)%117)/1000,a=i*2.399
  B.rod('#cdfdec',[x-.031*Math.cos(a),y+h,z+.031*Math.sin(a)],[x-.034*Math.cos(a),y+h+.002,z+.034*Math.sin(a)],.0011,6)
 }
}
export function saloon(B,A,L,uv,minimal=false,distant=false){
 for(let i=-6;i<=6;i++){
  const x=i*.204
  B.box(shade('#af7142',.78+.06*Math.cos(i*74)),x,1.088,0,.202,.024,15.648)
  B.box(mahogany,x+.101,1.091,0,.004,.016,15.637)
 }
 for(let s of [-1,1]){
  wall(B,A,uv,s,distant)
  if(!minimal)for(let i=0;i<6;i++)B.box(cedar,s*1.286,1.758,(i-2.5)*1.69833,.067,.31,1.59)
  for(let k=0;k<6;k++){
   const z=(k-2.5)*1.69833
   if(minimal){
    for(let e of [-1,1]){
     const end=z+e*.721
     B.box(walnut,s*.836,1.832,end,.951,.693,.069)
     B.box(blue,s*.836,1.841,end-e*.062,.931,.652,.086)
     B.box('#277d91',s*.836,1.582,end-e*.164,.94,.124,.475)
     B.box('#e8e6ce',s*.836,2.078,end-e*.114,.808,.169,.037)
     B.box(cedar,s*.34,1.87,end,.071,.622,.09)
     B.box(oak,s*.836,2.157,end,.953,.052,.129)
    }
   }
   curtain(B,s,z,1,k,minimal)
   if(k===3||k===1||k===5)curtain(B,s,z,-1,k,minimal)
  }
 }
 canopy(B,A,L,uv,distant)
 if(minimal)return
 baggage(B,A,uv,-1,1.143,'#c16a32')
 baggage(B,A,uv,1,2.36,'#a74b25')
 baggage(B,A,uv,1,-2.481,'#548692')
 baggage(B,A,uv,-1,-3.24,'#be732e')
}
export function luggage(B,A,uv){
 souvenirs(B,A,uv)
 paper(B,A,uv)
 soda(B,A,uv)
}
