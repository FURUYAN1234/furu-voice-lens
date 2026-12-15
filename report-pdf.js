// Standalone, local A4 export. Raster pages keep Japanese glyphs independent of PDF viewer fonts.
function voiceReportPdf(r){
 const canvas=document.createElement('canvas'),W=840,H=1188
 canvas.width=W*2;canvas.height=H*2
 const c=canvas.getContext('2d',{alpha:false}),pages=[]
 c.scale(2,2)
 const ink='#10283a',sub='#445d70',teal='#00776e',orange='#b54a16',gray='#eaf1f5'
 const num=(x,n=3)=>Number.isFinite(x)?x.toFixed(n):'—'
 const font=(size,bold=false)=>{c.font=(bold?'700 ':'400 ')+size+'px "Yu Gothic","Meiryo","Noto Sans CJK JP",sans-serif'}
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const text=(s,x,y,size=15,color=ink,bold=false,align='left',max=748)=>{
  font(size,bold);c.textAlign=align;c.fillStyle=color;c.textBaseline='middle';c.fillText(String(s),x,y,max)
 }
 function wrap(s,width,size){
  font(size)
  const lines=[]
  for(const row of String(s??'—').split(/\r?\n/)){
   let t=''
   for(const ch of row){if(t&&c.measureText(t+ch).width>width){lines.push(t);t=''}t+=ch}
   lines.push(t)
  }
  return lines
 }
 function start(title,tag){
  rect(0,0,W,H,'white');rect(0,0,W,9,teal);rect(660,0,180,9,orange)
  text('FURU   /   VOICE LENS',46,45,15,teal,true)
  text(new Date(r.time).toLocaleString('ja-JP'),794,45,14,sub,false,'right')
  text(title,46,96,31,ink,true);text(tag,794,99,14,teal,true,'right')
  rect(46,132,748,2,ink)
 }
 function end(){
  rect(46,1092,748,1,'#b9cbd3')
  text('AIによる推定で、誤判定の可能性があります。類似度は本人である確率ではありません。',46,1118,14,'#943811',true)
  text('FURU Voice Lens   /   音声解析レポート',46,1151,13,sub)
  text(String(pages.length+1).padStart(2,'0'),794,1151,15,teal,true,'right')
  const raw=atob(canvas.toDataURL('image/jpeg',.95).split(',')[1])
  pages.push(Uint8Array.from(raw,ch=>ch.charCodeAt(0)))
 }
 function band(x,y,w,v){
  const at=n=>x+w*(n+1)/2
  rect(x,y,w,13,'#f6d7c5');rect(at(r.limits.different),y,w*(1-r.limits.different)/2,13,'#e2e8ed')
  rect(at(r.limits.same),y,w*(1-r.limits.same)/2,13,'#8bddcc')
  if(Number.isFinite(v))rect(at(Math.max(-1,Math.min(1,v)))-2,y-5,4,23,ink)
 }
 start('声紋照合の結果','01    /    OVERVIEW')
 rect(46,154,748,137,'#edf6f6');rect(46,154,6,137,teal)
 text(r.decision[0],68,187,26,ink,true)
 wrap(r.decision[1],700,16).forEach((line,i)=>text(line,68,227+i*23,16))
 text('2モデルのコサイン類似度',46,328,19,ink,true)
 for(const [i,k] of ['cam','aux'].entries()){
  const y=373+i*47
  text(r.models[i],46,y,16,ink,true);text(num(r[k]),256,y,20,teal,true,'right')
  band(286,y-6,500,r[k])
 }
 for(const n of [-1,0,1])text(String(n),286+250*(n+1),449,12,sub,false,'center')
 text('橙  0.450 以下で別話者寄り      灰  中間域      緑  0.630 以上で同話者寄り      黒線  測定値',46,479,14,sub)
 text('録音品質と音声の特徴',46,538,19,ink,true)
 const rows=[
  ['録音時間',q=>num(q.duration,2)+' 秒'],['発話時間',q=>num(q.active,2)+' 秒'],
  ['発話率',q=>num(q.speechRatio,1)+' %'],['最長の間',q=>num(q.longestPause,2)+' 秒'],
  ['発話の音量',q=>num(q.speechDb,1)+' dBFS'],['無発話の音量',q=>num(q.backgroundDb,1)+' dBFS'],
  ['音量の差',q=>num(q.separation,1)+' dB'],['音割れ候補',q=>num(q.clipping,2)+' %'],
  ['基本周波数',(_,p)=>p?.pitch?.length===3?p.pitch[1]+' Hz  ('+p.pitch[0]+'–'+p.pitch[2]+')':'—']
 ]
 rect(46,569,748,39,ink)
 for(const [i,t] of ['測定項目','A   基準音声','B   比較音声'].entries())text(t,[62,296,557][i],589,15,'white',true)
 rows.forEach(([title,get],i)=>{
  const y=608+i*39
  if(i%2===0)rect(46,y,748,39,gray)
  text(title,62,y+19)
  r.recordings.forEach(({quality:q,physical:p},j)=>{
   const x=[296,557][j],col=j?orange:teal
   text(q?get(q,p):'—',x,y+19,15,col,true)
   if(i===2&&Number.isFinite(q?.speechRatio)){rect(x+89,y+14,120,10,'#cbdbe1');rect(x+89,y+14,1.2*q.speechRatio,10,col)}
  })
 })
 text('数値が得られなかった項目は「—」で示します。録音条件や発話の長さで結果は変わります。',46,991,14,sub)
 text('本人確認や捜査で人物を特定する根拠には使えません。',46,1022,15,ink,true)
 text(r.astra?(r.astra.excerpts?'Astraの分析文と発話抜粋を含みます。共有先にご注意ください。':'Astraの分析文を含みます。発話抜粋は除外しています。'):'録音・ファイル名・Astraの分析文・APIキーは含みません。',46,1058,14,sub)
 end()

 start('精密検証','02    /    STABILITY')
 const n=r.trials.length,consistent=r.trials.filter(t=>t.verdict===r.original[0]).length
 text('元の判定',46,174,15,sub,true);text(r.original[0],151,174,19,ink,true)
 text(n?'元の判定と一致  '+consistent+' / '+n:r.requested?'測定条件を満たさず省略':'追加試験はオフ',794,174,17,teal,true,'right')
 text('片方の音声だけを加工して照合する試験です。一致数は条件を変えたときの安定性を示します。',46,212,15,sub)
 if(n){
  rect(46,246,748,42,ink)
  for(const [i,t] of ['対象と試験','CAM++','ERes2NetV2','判定'].entries())text(t,[60,252,422,590][i],267,15,'white',true)
  r.trials.forEach((t,i)=>{
   const y=288+i*76
   rect(46,y,748,75,i%2?'#f7fafb':gray)
   text(t.side,60,y+37,18,t.side==='A'?teal:orange,true)
   text(t.test,88,y+37,15,ink,false,'left',150)
   for(const [j,k] of ['cam','aux'].entries()){
    const x=252+j*170
    text(num(t[k]),x,y+21,17,ink,true);band(x,y+44,131,t[k])
   }
   text(t.verdict,590,y+37,14,t.verdict===r.original[0]?teal:orange,true,'left',194)
  })
  text('棒の範囲は −1 から 1。黒線は測定値、橙・灰・緑は1ページ目と同じ区分です。',46,930,15,sub)
  text('元の判定と異なる試験がある場合、最終判定を保留することがあります。',46,966,15,sub)
 }else{
  text(r.requested?'発話不足や音割れのため、比較できる試験結果がありません。':'精密検証をオンにすると、音量・通話帯域・雑音・反響を変えた8試験を確認できます。',46,275,16,sub)
 }
 text('未検証項目',46,1015,16,ink,true)
 text(r.notTested.join('  /  '),46,1050,15,sub)
 end()
 const exceptions=r.trials.filter(t=>t.verdict!==r.original[0]||t.reason!==r.original[1])
 if(exceptions.length){
  start('判定理由の変化','DETAILS')
  exceptions.forEach((t,i)=>{
   const y=173+i*111
   text(t.side+'   '+t.test+'     /     '+t.verdict,46,y,17,orange,true)
   wrap(t.reason,730,15).forEach((l,j)=>text(l,46,y+30+j*20,15))
  })
  end()
 }
 if(r.primary?.grid?.length&&r.secondary?.grid?.length){
  const grid=r.primary.grid
  for(let ai=0;ai<grid.length;ai+=10)for(let bi=0;bi<grid[0].length;bi+=10){
   start('区間ごとの類似度','03    /    SEGMENTS')
   text('縦が音声A、横が音声Bの発話区間です。値が大きいほど、その組み合わせの特徴が近くなります。',46,167,14,sub)
   ;[r.primary,r.secondary].forEach(({grid,min,max},i)=>{
    const y=214+i*(grid.length<=4?310:427),rows=grid.slice(ai,ai+10),cols=Math.min(grid[0].length-bi,10)
    text(r.models[i],46,y,20,ink,true);text('最小 '+num(min)+'      最大 '+num(max),794,y,15,sub,false,'right')
    const w=677/cols,h=Math.min(55,325/rows.length)
    for(let k=0;k<cols;k++)text('B'+(bi+k+1),114+w*(k+.5),y+36,14,orange,true,'center')
    rows.forEach((row,j)=>{
     const cy=y+55+j*h
     text('A'+(ai+j+1),47,cy+h/2,14,teal,true)
     row.slice(bi,bi+10).forEach((v,k)=>{
      rect(114+w*k,cy,w-2,h-2,v>=r.limits.same?'#b2e9da':v<=r.limits.different?'#f8d7c0':gray)
      text(num(v),114+w*(k+.5)-1,cy+h/2,14,ink,true,'center',w-5)
     })
    })
   })
   if(grid.length<=4){
    rect(46,832,748,197,gray)
    text('声の高さと音量の変化',62,860,17,ink,true)
    const top=Math.max(400,...r.recordings.map(t=>t.physical?.pitch?.[2]||0))
    text('基本周波数の範囲と中央値',62,896,13,sub)
    text('音量差',560,896,13,sub);text('間の回数',684,896,13,sub)
    r.recordings.forEach(({physical:p},j)=>{
     const color=j?orange:teal,cy=932+j*40
     text(j?'B':'A',64,cy,16,color,true)
     if(p?.pitch?.length===3){
      const [low,mid,high]=p.pitch
      const x=f=>100+f/top*224
      rect(100,cy-3,224,6,'#cadde4')
      rect(x(low),cy-4,x(high)-x(low),8,color);rect(x(mid)-2,cy-9,4,18,ink)
      text(low+' – '+high+' Hz  (中央 '+mid+')',342,cy,14,ink,false,'left',195)
     }else text('測定不可',100,cy,14,sub)
     text(p?.dynamic!=null?p.dynamic+' dB':'—',560,cy,15,ink,true)
     text(p?.rests!=null?p.rests+' 回':'—',684,cy,15,ink,true)
    })
    text('帯は基本周波数の10～90パーセンタイル、黒線は中央値です。',62,1009,14,sub)
   }
   text('色は数値の区分です。最終判定では録音品質や区間によるばらつきも確認します。',46,1065,14,sub)
   end()
  }
 }

 if(r.astra){
  let y
  function speechPage(){
   start('音質・発話の分析','04    /    ASTRA')
   text(r.astra.model+'    /    '+(r.astra.excerpts?'発話の抜粋を含む':'発話抜粋を除外'),46,164,15,teal,true)
   text('分析文には個人に関する情報が含まれる場合があります。共有前に内容を確認してください。',46,194,14,sub)
   y=230
  }
  speechPage()
  for(const row of [{title:'総評',summary:r.astra.comparison},...r.astra.rows]){
   const single=typeof row.summary==='string'
   const lines=single?[wrap(row.summary,722,16)]:[wrap(row.a,340,16),wrap(row.b,340,16)]
   const total=Math.max(...lines.map(a=>a.length))
   let pos=0
   while(pos<total){
    if(y+118>1083||(total*24+92<840&&y+total*24+92>1083)){end();speechPage()}
    const count=Math.min(total-pos,Math.floor((1083-y-82)/24))
    text(row.title+(pos?'（続き）':''),46,y+12,18,ink,true)
    rect(46,y+35,748,count*24+40,gray)
    lines.forEach((list,j)=>{
     const x=58+j*376
     if(!single)text(j?'B   比較音声':'A   基準音声',x,y+53,14,j?orange:teal,true)
     list.slice(pos,pos+count).forEach((l,k)=>text(l,x,y+(single?59:79)+k*24,16))
    })
    pos+=count;y+=count*24+96
   }
  }
  end()
 }
 // Each page uses one JPEG object, drawn edge-to-edge on A4 paper.
 const chunks=[],offsets=[0],encoder=new TextEncoder()
 let size=0
 function write(data){const b=typeof data==='string'?encoder.encode(data):data;chunks.push(b);size+=b.length}
 function obj(id,content){offsets[id]=size;write(id+' 0 obj\n'+content+'\nendobj\n')}
 write('%PDF-1.4\n%VL\n')
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>')
 obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>')
 pages.forEach((bytes,i)=>{
  const id=3+i*3
  obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Img '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>')
  const cmd='q 595 0 0 842 0 0 cm /Img Do Q\n'
  obj(id+1,'<< /Length '+cmd.length+' >>\nstream\n'+cmd+'endstream')
  offsets[id+2]=size
  write((id+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n')
  write(bytes);write('\nendstream\nendobj\n')
 })
 const xref=size
 write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const off of offsets.slice(1))write(String(off).padStart(10,'0')+' 00000 n \n')
 write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
 return new Blob(chunks,{type:'application/pdf'})
}
