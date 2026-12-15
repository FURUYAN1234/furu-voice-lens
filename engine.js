const F=n=>new Float32Array(n), SR=16000, tick=ms=>new Promise(r=>setTimeout(r,ms))
const powWin=F(400),banks=[],cs=F(256),sn=F(256),rev=new Uint16Array(512)
for(let i=0;i<400;i++)powWin[i]=(.5-.5*Math.cos(2*Math.PI*i/399))**.85
for(let i=0;i<512;i++){
 rev[i]=Number.parseInt(i.toString(2).padStart(9,'0').split('').reverse().join(''),2)
 if(i<256){cs[i]=Math.cos(Math.PI*i/256);sn[i]=-Math.sin(Math.PI*i/256)}
}
const mel=x=>1127*Math.log1p(x/700)
for(let j=0;j<80;j++){
 const row=[]
 for(let i=1;i<256;i++){
 const w=1-Math.abs((mel(i*31.25)-mel(20))*81/(mel(8000)-mel(20))-j-1)
 if(w>0)row.push([i,w])
 }
 banks.push(row)
}
function fbank(x){
 const n=1+Math.floor((x.length-400)/160), data=F(n*80),av=new Float64Array(80),a=F(512),b=F(512)
 for(let t=0;t<n;t++){
  a.fill(0);b.fill(0)
  const o=t*160
  let mean=0
  for(let i=0;i<400;i++)mean+=x[o+i]
  mean/=400
  let last=x[o]-mean
  for(let i=0;i<400;i++){let v=x[o+i]-mean;a[rev[i]]=(v-.97*last)*powWin[i];last=v}
  for(let h=1;h<512;h*=2)for(let k=0;k<512;k+=2*h)for(let j=k;j<k+h;j++){
   const p=(j-k)*256/h,r=j+h,u=cs[p]*a[r]-sn[p]*b[r],v=sn[p]*a[r]+cs[p]*b[r]
   a[r]=a[j]-u;b[r]=b[j]-v;a[j]+=u;b[j]+=v
  }
  for(let i=0;i<256;i++)a[i]=a[i]**2+b[i]**2
  for(let j=0;j<80;j++){
   let sum=0
   for(const [i,w] of banks[j])sum+=a[i]*w
   av[j]+=data[t*80+j]=Math.log(Math.max(1.192093e-7,sum))
  }
 }
 const map=F(96*80)
 for(let i=0;i<96;i++)map.set(data.subarray(Math.floor(i*n/96)*80,Math.floor(i*n/96)*80+80),80*i)
 for(let i=0;i<data.length;i++)data[i]-=av[i%80]/n
 return {data,n,map}
}
let vad,net,aux
const tensor=(d,s)=>new ort.Tensor('float32',d,s)
async function init(m){
 ort.env.wasm.numThreads=1
 ort.env.wasm.wasmBinary=m.wasm
 ort.env.wasm.wasmPaths={mjs:m.mjs}
 ort.env.logLevel='error'
 const conf={executionProviders:['wasm'],graphOptimizationLevel:'all'}
 vad=await ort.InferenceSession.create(m.vad,conf)
 net=await ort.InferenceSession.create(m.net,conf)
 aux=await ort.InferenceSession.create(m.aux,conf)
 postMessage({ready:true})
}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
function unit(a){const l=Math.sqrt(dot(a,a)); if(!Number.isFinite(l)||l<1e-8)throw Error('声の特徴を抽出できません。別の音声をお試しください。');return a.map(v=>v/l)}
async function scan(x,id,quick=false){
 let state=tensor(F(256),[2,1,128]),sr=new ort.Tensor('int64',BigInt64Array.of(16000n),[]),buf=F(576)
 const blocks=Math.ceil(x.length/512),flags=[],cam=[],other=[],sum=F(192)
 let active=0,energy=0,clip=0,peak=0,last=performance.now()
 const update=(stage,progress,more={})=>postMessage({id,stage,progress,secs:active*.032,db:10*Math.log10(Math.max(1e-10,energy/Math.max(1,flags.length*512))),peak,...more})
 const norm=x.reduce((p,v)=>Math.max(p,Math.abs(v)),0),gain=Math.min(20,.92/(norm||1))
 for(let i=0;i<blocks;i++){
  buf.copyWithin(0,512);buf.fill(0,64)
  for(let j=0;j<512;j++){
   const v=x[512*i+j]||0
   energy+=v*v;peak=Math.max(peak,Math.abs(v));clip+=Math.abs(v)>=.999?1:0;buf[64+j]=v*gain
  }
  const r=await vad.run({input:tensor(buf,[1,576]),state,sr})
  state=r.stateN
  const prob=r.output.data[0]
  flags.push(prob>.5);if(prob>.5)active++
  if(performance.now()-last>40||i===blocks-1){update('発話区間を検出',.35*(i+1)/blocks,{prob});last=performance.now()}
 }
 const bad=active*.032<1.5?'発話が短すぎます。静かな場所で5秒以上お話しください。':clip/x.length>.025?'音割れが多いため、マイクの音量を下げてください。':null
 const gaps=[]
 let gap=0,seen=false
 for(const on of flags){
  if(on){if(gap>=8)gaps.push(gap*.032);seen=true;gap=0}
  else if(seen)gap++
 }
 const power=[0,0],sizes=[0,0]
 for(let j=0;j<x.length;j++){
  const bucket=flags[j>>9]?1:0
  power[bucket]+=x[j]*x[j];sizes[bucket]++
 }
 const levels=power.map((v,i)=>sizes[i]>=4096&&v>0?10*Math.log10(v/sizes[i]):null)
 const quality={speechDb:levels[1],backgroundDb:levels[0],separation:levels.includes(null)?null:levels[1]-levels[0],duration:x.length/SR,active:Math.min(x.length/SR,active*.032),speechRatio:100*active/blocks,clipping:100*clip/x.length,longestPause:Math.max(0,...gaps),pauseCount:gaps.length}
 update('品質検査',.35,{quality})
 if(bad){update('判定保留',1,{done:true,bad});return}
 const voice=F(x.length)
 let pos=0
 for(let i=0;i<blocks;i++)if(flags.slice(Math.max(0,i-3),i+4).some(Boolean)){
  const slice=x.subarray(i*512,(i+1)*512);voice.set(slice,pos);pos+=slice.length
 }
 const count=Math.ceil(pos/(6*SR))
 for(let j=0;j<count;j++){
  const z=voice.slice(Math.floor(pos*j/count),Math.floor(pos*(j+1)/count))
  const {data,n,map}=fbank(z)
  update('周波数を解析',.35+.6*j/count,{map,part:j+1,count})
  if(!quick)await tick(100)
  const r=await net.run({x:tensor(data,[1,n,80])}),e=unit(r.embedding.data)
  cam.push(e)
  update('ERes2NetV2 で再照合',.35+.6*(j+.5)/count)
  const result=await aux.run({[aux.inputNames[0]]:tensor(data,[1,n,80])})
  other.push(unit(result[aux.outputNames[0]].data))
  for(let i=0;i<192;i++)sum[i]+=e[i]
  update('声紋を抽出',.35+.6*(j+1)/count,{vector:unit(sum),part:j+1,count})
 }
 const vector=unit(sum),consistency=Math.min(...cam.map(e=>dot(e,vector)))
 const sumAux=F(other[0].length)
 for(const v of other)for(let i=0;i<v.length;i++)sumAux[i]+=v[i]
 const alt=unit(sumAux)
 update('抽出完了',1,{done:true,vector,consistency,pieces:cam,physical:acoustics(x,flags),alt,other,quality})
}
self.onmessage=async({data:m})=>{
 try{if(m.init)await init(m);else await scan(m.x,m.id,m.quick)}
 catch(err){postMessage({error:String(err.message||err),id:m.id})}
}
function acoustics(x,flags){
 const pitches=[],levels=[]
 let rests=0,gap=0,heard=false
 for(let k=0;k<flags.length;k++){
  if(!flags[k]){if(heard)gap++;continue}
  if(gap>=8)rests++
  gap=0;heard=true
  const pos=k*512
  if(pos+640>x.length)break
  const s=F(320)
  let mean=0
  for(let i=0;i<320;i++)mean+=s[i]=(x[pos+i*2]+x[pos+i*2+1])*.5
  for(let i=0;i<320;i++)s[i]-=mean/320
  const e=dot(s,s)
  if(e<.0001)continue
  levels.push(10*Math.log10(e/320))
  let best=.72,lag=0
  const corr=F(126)
  for(let q=14;q<=125;q++){
   let ab=0,aa=0,bb=0
   for(let i=0;i<320-q;i++){
    const a=s[i],b=s[i+q]
    ab+=a*b;aa+=a*a;bb+=b*b
   }
   corr[q]=ab/Math.sqrt(aa*bb+1e-14)
  }
  for(let q=15;q<125;q++){
   if(corr[q]>best&&corr[q]>=corr[q-1]&&corr[q]>corr[q+1]){lag=q;best=corr[q]+.1}
  }
  if(lag)pitches.push(8000/lag)
 }
 const range=(arr,p)=>arr[Math.floor((arr.length-1)*p)]
 pitches.sort((a,b)=>a-b);levels.sort((a,b)=>a-b)
 return {rests,pitch:pitches.length>=8?[.1,.5,.9].map(p=>Math.round(range(pitches,p))):null,dynamic:levels.length>5?(range(levels,.9)-range(levels,.1)).toFixed(1):null}
}