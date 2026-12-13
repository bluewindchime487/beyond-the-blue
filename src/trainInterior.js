// Interior of the middle car. No panorama or window photograph: both sides are open apertures.
import {shade} from './trainMesh.js'
const fog='#fef0d2',ivory='#fffae7',satin='#b38f66',sun='#ffd691',oak='#bb6d3c',cedar='#8c4525',walnut='#663528',mahogany='#462b23',leather='#9b5139',blue='#0e4b6c',sea='#197d9a',aqua='#52b5bd',blueGrey='#62808c',navy='#153549',black='#112631',none='#ffffff'
const u=s=>s>0?'X':'x',v=s=>s>0?'z':'Z'
function wall(B,A,uv,sgn){
 const s=sgn,ax=u(s)
 function opening(z,W,w,r,d){
  const x=1.313*s,y=2.5275,h=d?1.04:1.137
  const pt=X=>[s*X,y,z]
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
   B.box(blueGrey,s*1.378,2.814,z,.061,.064,w-.031)
   B.box('#f5e8ca',s*1.344,2.812,z,.023,.034,w-.037)
   B.box('#5e7381',s*1.341,2.786,z,.019,.018,w-.051)
   for(let e of [-1,1]){
    B.box(blueGrey,s*1.335,2.802,z+e*(w*.5-.128),.043,.062,.069)
    B.box(sun,s*1.311,2.791,z+e*(w*.5-.128),.037,.017,.12)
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
  B.box('#a4653c',s*1.321,1.901,z,.041,.018,1.697)
  for(let i=0;i<7;i++)B.box(i===6?'#794428':'#ad6940',s*1.335,1.521,z-.607+i*.2426,.012,.615,.009)
  B.soft(walnut,'y',[1.261*s,1.891,z],.173,1.646,.052,.014,.006)
  B.soft(oak,'y',[1.257*s,1.917,z],.171,1.645,.036,.024,.009)
  B.rod('#ebbc7b',[1.171*s,1.891,z-.803],[1.171*s,1.891,z+.803],.004,7)
  B.box(satin,s*1.311,1.209,z,.054,.091,1.689)
  if(k===3||k===0||k===4){
   B.box('#e7d19b',s*1.331,1.797,z,.027,.095,.417)
   A.panel(none,ax,[s*1.315,1.797,z],.4,.086,0,1,uv.caution)
  }
 }
 for(let d of [-1,1]){
  opening(d*5.8,1.413,.751,.092,true)
  opening(d*7.176,1.342,.851,.091,false)
  B.box(oak,s*1.349,1.509,d*7.176,.035,.721,1.346)
  B.box(cedar,s*1.311,1.494,d*5.8,.062,.68,1.406)
  B.box(walnut,s*1.304,1.192,d*5.8,.071,.082,1.427)
  for(let end of [-1,1]){
   const z=d*5.8+.689*end
   B.box('#8d633f',s*1.275,2.113,z,.081,1.935,.069)
   B.box(sun,s*1.225,2.113,z,.027,1.946,.009)
   B.box(blueGrey,s*1.289,1.718,z-end*.153,.041,.146,.051)
   B.rod(blueGrey,[1.221*s,1.539,z],[1.221*s,2.602,z],.021,7)
   B.rod(blueGrey,[1.301*s,2.602,z],[1.221*s,2.602,z],.025,7)
   B.rod(blueGrey,[1.301*s,1.539,z],[1.221*s,1.539,z],.024,7)
  }
  B.box(cedar,s*1.295,3.181,d*5.8,.149,.276,1.621)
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
function curtain(B,s,z,edge,index){
 // A gathering of folds pulled in by a sash.
 const xs=1.202,rows=8,cols=28
 const start=B.pos.length/3
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const a=i/rows,b=j/cols
  const tip=Math.sin(b*29.+index)
  const pinch=Math.exp(-Math.pow((a-.64)*7,2))
  const w=.187+.052*a-.083*pinch
  const side=.808-.048*a+.02*pinch
  const tz=z+edge*(side-w*.89+b*w)
  const tx=(xs+.024*tip+.028*pinch+.031*Math.cos(b*1.8+.2))*s
  const ty=3.047-a*(1.184+.027*Math.sin(b*4.+index)-.024*b+.02*tip)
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
 const y=2.292,t=z+edge*.724
 // Leather curtain tie and a small brass snap.
 B.soft(leather,u(s),[1.137*s,y,t],.185,.071,.061,.022,.007,4)
 B.trim('#ffbd73',u(s),[s*1.135,y,t],.161,.053,.014,.002,.001)
 B.rod(mahogany,[s*1.137,y,t-edge*.044],[s*1.128,y,t-edge*.044],.016,15)
 B.rod(sun,[s*1.127,y,t-edge*.044],[s*1.122,y,t-edge*.044],.014,17,.011)
 B.rod('#f7be68',[s*1.122,y,t-edge*.044],[s*1.119,y,t-edge*.044],.011,15,.008)
 B.rod('#ffefb4',[s*1.119,y,t-edge*.044],[s*1.118,y,t-edge*.044],.008,15,.003)
 if(Math.abs(t)<2.12)for(let a of [-1,1])for(let j=-10;j<=10;j++)B.box('#dd975d',s*1.135,y+.02*a,t+j*.0067,.0012,.0012,.0045)
}
function seats(B,A,uv,s){
 // Face-to-face moquette benches.
 const x=.836*s
 for(let k=0;k<6;k++){
  const z=(k-2.5)*1.69833
  B.box(cedar,s*1.281,1.772,z,.065,.355,1.59)
  for(let end of [-1,1]){
   const b=z+end*.721,t=xx=>b-end*xx,side=v(-end)
   B.box(mahogany,x,1.331,t(.14),.737,.379,.28)
   B.box(oak,x,1.455,t(.124),.937,.099,.452)
   B.box(navy,x,1.501,t(.114),.959,.039,.467)
   B.soft(blue,'y',[x,1.625,t(.161)],.953,.499,.126,.069,.047,5)
   B.soft('#24698a','y',[x,1.642,t(.164)],.941,.474,.058,.069,.045,5)
   B.trim('#70b3bc','y',[x,1.644,t(.166)],.834,.361,.017,.0035,0,5)
   B.rod('#187390',[x-.439,1.567,t(.412)],[x+.439,1.567,t(.412)],.003,6)
   // Seat back and ash-wood edging
   B.soft(walnut,side,[x,1.837,t(-.011)],.947,.688,.089,.052,.009,4)
   B.soft(oak,'y',[x,2.199,t(-.069)],.944,.117,.084,.038,.022,4)
   B.rod(satin,[x-.439,2.183,t(-.01)],[x+.439,2.183,t(-.01)],.005,8)
   for(let m of [-1,1]){
    const tx=x+m*.231
    B.soft(blue,side,[tx,1.847,t(.089)],.458,.606,.122,.056,.033,5)
    B.trim('#78acb8',side,[tx,1.861,t(.092)],.381,.517,.029,.0028,.001,4)
    for(let j=-1;j<=1;j++)B.rod('#1e6281',[tx+j*.095,1.665,t(.09)],[tx+j*.095,2.009,t(.09)],.002,5)
    B.soft('#cedcd5',side,[tx,2.071,t(.107)],.306,.171,.031,.031,.021,4)
    B.trim('#e3b061',side,[tx,2.068,t(.108)],.265,.129,.018,.0025,.001,4)
    B.soft('#e7e6d4','y',[tx,2.156,t(.055)],.273,.061,.027,.018,.01)
    A.panel(none,side,[tx,2.061,t(.111)],.055,.049,0,1,uv.linen)
   }
   // Brass handle and teak armrest
   const hand=.347*s
   B.soft(cedar,u(s),[s*.325,1.868,b],.112,.628,.044,.026,.009,4)
   B.rod(satin,[hand,1.7,t(.348)],[hand,1.836,t(.349)],.017,10)
   B.rod('#996443',[hand,1.793,t(.348)],[hand,1.814,t(.348)],.022,10,.028)
   B.rod('#a36d3e',[hand,1.701,t(.348)],[hand,1.727,t(.348)],.026,10,.021)
   B.rod(sun,[hand,1.574,t(.348)],[hand,1.725,t(.348)],.024,8)
   B.soft(cedar,'y',[hand,1.848,t(.129)],.085,.495,.043,.039,.012,4)
   B.soft(oak,'y',[hand,1.866,t(.129)],.085,.492,.032,.037,.015,4)
   const arc=[]
   for(let j=0;j<=14;j++){
    const a=(j/14-.5)*Math.PI
    arc.push([hand-s*(.047+.049*Math.cos(a)),2.081+Math.sin(a)*.063,t(.023+.106*Math.cos(a))])
   }
   B.pipe('#aac1bb',[[s*.326,2.018,t(.0)],...arc,[s*.326,2.144,t(.0)]],.0125,9)
   for(let y of [2.018,2.144]){
    B.rod(walnut,[s*.329,y,b],[s*.321,y,b],.03,12,.027)
    B.rod(satin,[s*.321,y,b],[s*.312,y,b],.026,12,.022)
    B.rod('#b4c5c0',[s*.312,y,b],[s*.303,y,b],.02,11,.014)
   }
  }
 }
}
function canopy(B,A,L,uv){
 const main='#eee9d4'
 B.panel(main,'Y',[0,3.468,0],1.708,15.648)
 for(let s of [-1,1]){
  B.quad([s*.849,3.468,-7.829],[s*1.342,3.176,-7.829],[s*1.342,3.176,7.829],[s*.849,3.468,7.829],'#eed9af')
  B.box(oak,s*.835,3.459,0,.052,.041,15.652)
  B.box(satin,s*.647,3.43,0,.023,.02,15.661)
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
  B.rod(satin,[s*.45,3.03,-7.334],[s*.45,3.03,7.334],.022,8)
  for(let k=-9;k<=9;k++){
   const z=k*.785
   if(Math.abs(z)<.8||Math.abs(z)>5.85)continue
   const low=2.792+.019*Math.sin(k*31+s),x=s*.451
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
 for(let e of [-1,1]){
  const d=-e,ax=v(d),z=7.786*e
  B.box('#eed09a',0,2.297,z,2.73,2.377,.077)
  B.box(walnut,0,2.08,7.723*e,1.015,1.902,.069)
  B.panel(oak,ax,[0,2.092,7.685*e],.926,1.873,.056)
  B.panel(mahogany,ax,[0,2.399,e*7.678],.692,.945,.128)
  B.panel('#67a3bd',ax,[0,2.399,e*7.677],.63,.881,.097)
  B.box(satin,.386,1.823,e*7.614,.034,.209,.056)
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
 const cx=-.626,cy=1.647,cz=1.345
 const profile=[[.0,.009],[.061,.01],[.114,.01],[.159,.01],[.211,.008],[.214,.014],[.198,.016],[.155,.018],[.12,.022],[.107,.025],[.106,.037],[.103,.067],[.096,.101],[.086,.113],[.068,.121],[.029,.124],[0,.124]]
 const N=54
 for(let k=0;k<profile.length;k++){
  const [r,h]=profile[k]
  for(let j=0;j<N;j++){
   const a=Math.PI*2*j/N,start=B.pos.length/3
   const curl=r>.12?(.008+.012*Math.cos(a*2.7)+.011*Math.sin(a*.78))*(r-.12)*10.:0
   const x=cx+r*Math.cos(a)*1.016,y=cy+h+curl,z=cz+.93*r*Math.sin(a)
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
 const thread='#295487',blue2='#17427a'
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
 const p=-.851,q=.327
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
 B.soft(blue,'y',[-.589,1.671,.294],.141,.217,.026,.009,.004)
 B.box(ivory,-.589,1.672,.294,.133,.213*.045,.211)
 B.box(blue,-.589,1.682,.294,.143,.008,.219)
 A.panel(none,'y',[-.589,1.687,.294],.136,.211,0,1,uv.poster)
}
const gold='#edb449'
function paper(B,A,uv){
 const pos=[1.218,1.918,.644]
 B.box(cedar,1.228,1.834,.846,.321,.042,1.359)
 B.box(sun,1.222,1.857,.846,.315,.016,1.361)
 B.box('#cf8950',1.224,1.866,.846,.309,.014,1.358)
 B.box(walnut,1.069,1.835,.846,.011,.053,1.373)
 B.box('#e3b061',1.071,1.855,.846,.011,.009,1.372)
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
export function saloon(B,A,L,uv){
 for(let i=-6;i<=6;i++){
  const x=i*.204
  B.box(shade('#af7142',.78+.06*Math.cos(i*74)),x,1.145,0,.202,.024,15.648)
  B.box(mahogany,x+.101,1.149,0,.004,.016,15.637)
 }
 for(let s of [-1,1]){
  wall(B,A,uv,s)
  seats(B,A,uv,s)
  for(let k=0;k<6;k++){
   const z=(k-2.5)*1.69833
   curtain(B,s,z,1,k)
   if(k===3||k===1||k===5)curtain(B,s,z,-1,k)
  }
 }
 canopy(B,A,L,uv)
 baggage(B,A,uv,-1,1.143,'#c16a32')
 baggage(B,A,uv,1,2.36,'#a74b25')
 baggage(B,A,uv,1,-2.481,'#548692')
 baggage(B,A,uv,-1,-3.24,'#be732e')
 souvenirs(B,A,uv)
 paper(B,A,uv)
 soda(B,A,uv)
}
