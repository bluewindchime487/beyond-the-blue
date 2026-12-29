// Every number in the wave atlases is synthesized from a periodic set of
// directional harmonics. No image plates, external assets or video.
// First derivatives bend the reflected rays; the Hessian controls the
// focusing/defocusing of refracted light on the sand.
function waveOptics() {
  const n = 256, count = n*n, tau = 2*Math.PI;
  let seed = 589021;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
  const [H, X, Z, XX, XZ, ZZ] = Array.from({length:6}, () => new Float32Array(count));
  const waves = new Set();
  for(let k=0; k<70; k++) {
    const kz = 3+Math.floor(16*random()**1.25);
    const kx = Math.round((random()+random()-1)*(kz*1.28+2));
    const key = kz*100+kx;
    if(waves.has(key)) { k--; continue; }
    waves.add(key);
    const phase = tau*random(), sq = kx*kx+kz*kz;
    const weight = (.46+.54*random()) * Math.exp(-27/sq) / (2+sq);
    const sy = tau*kz/n, sx = tau*kx/n, cs = Math.cos(sx), sn = Math.sin(sx);
    for(let j=0, idx=0;j<n;j++){
      let a=phase+sy*j, c=weight*Math.cos(a), s=weight*Math.sin(a);
      for(let i=0;i<n;i++,idx++){
        H[idx]+=c; X[idx]-=kx*s; Z[idx]-=kz*s;
        XX[idx]-=kx*kx*c; XZ[idx]-=kx*kz*c; ZZ[idx]-=kz*kz*c;
        let p=c*cs-s*sn; s = cs*s + sn*c; c=p;
      }
    }
  }
  const sigma = array => Math.sqrt(array.reduce((a,x)=>a+x*x,0)/count);
  const n1=1/sigma(H), n2=1/sigma(Z), n3=1/sigma(ZZ);
  const noise = new Float32Array(count), cells = new Float32Array(count);
  for(let k=4; k<=128; k*=2) {
    const grid = Float32Array.from({length:k*k},()=>random()*2-1);
    const smooth=t=>t*t*(3-2*t);
    for(let j=0, idx=0;j<n;j++){
      const y=j*k/n, r=Math.floor(y), b=smooth(y-r), r1=(r+1)%k;
      for(let i=0;i<n;i++,idx++){
        const x=i*k/n, f=Math.floor(x), a=smooth(x-f), f1=(f+1)%k;
        let q = ((1-a)*grid[r*k+f]+a*grid[r*k+f1])*(1-b) + ((1-a)*grid[r1*k+f]+a*grid[r1*k+f1])*b;
        noise[idx] += q/Math.sqrt(k);
        if(k>=16) cells[idx] += q/Math.sqrt(k);
      }
    }
  }
  const encode = x => Math.min(255, Math.max(0, Math.round(127.5+37*x)));
  const a=new Uint8Array(4*count), b=new Uint8Array(a.length);
  for(let k=0,j=0;k<count;k++,j+=4) {
    a[j]=encode(X[k]*n2);    a[j+1]=encode(Z[k]*n2);
    a[j+2]=encode(H[k]*n1);  a[j+3]=encode(4*noise[k]);
    b[j]=encode(XX[k]*n3);   b[j+1]=encode(ZZ[k]*n3);
    b[j+2]=encode(XZ[k]*n3); b[j+3]=encode(cells[k]*7.8);
  }
  return [a,b];
}

// Rounded gaps and beads of air in the swash. The channels are distances
// rather than paint. We shade them separately as each breaker runs out.
function cellularFoam(){
  const n=384, k=24;
  const data=new Uint8Array(n*n*4), points=new Float32Array(k*k*3);
  let seed=527930;
  for(let i=0;i<points.length;i++){
    seed=Math.imul(seed,1664525)+1013904223|0;
    points[i]=.064+.872*(seed>>>0)/4294967296;
  }
  for(let i=0,h=0;i<n;i++){
    const y=(i+.5)*k/n, j0=Math.floor(y);
    for(let l=0;l<n;l++,h+=4){
      const x=(l+.5)*k/n, i0=Math.floor(x);
      let first=20, second=20, id=0;
      for(let j=j0-1;j<=j0+1;j++){
        for(let m=i0-1;m<=i0+1;m++){
          const off=3*(k*((j+k)%k)+(m+k)%k);
          const dx=m+points[off]-x, dy=j+points[off+1]-y;
          const d=dx*dx+dy*dy;
          if(d<first){second=first;first=d;id=off;}
          else if(d<second){second=d;}
        }
      }
      const f=Math.sqrt(first), gap=Math.sqrt(second)-f;
      const bead=f/(.113+.184*points[id+2]);
      data[h]  =255*Math.exp(-4.15*gap);
      data[h+1]=255*Math.exp(-6.0*(bead-.77)**2);
      data[h+2]=255*points[id+2];
      data[h+3]=255*Math.exp(-6.6*bead*bead);
    }
  }
  return data;
}

export function seaPatterns(){return [...waveOptics(),cellularFoam()]}
