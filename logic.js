async function call(path,data={},signal){
 if(location.protocol==='file:')throw Error('API連携には Start-Voice-Lens.cmd から起動してください。')
 const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Voice-Lens':'1'},body:JSON.stringify(data),signal,redirect:'error'})
 const j=await r.json()
 if(!r.ok)throw Error(j.error||'ローカル接続を確認してください。')
 return j
}
function applyApi(data){
 api=data;if(!mcpChanging)mcpDisplay(data.mcpConnected);document.body.classList.toggle('online',!!(api.connected&&api.enabled))
 $('#apiMask').hidden=!api.connected
 $('#api').title=api.connected?'APIキー登録済み':'API設定'
 $('#api').setAttribute('aria-label',api.connected?'API設定・登録済み':'API設定・未登録')
 $('#access').textContent=api.connected?(api.enabled?(api.linked?'連携中':'接続済み'):'生成無効'):'未接続'
}
async function refresh(){try{applyApi(await call('status'))}catch{applyApi({})}}
function pcmWav(x){
 const a=new Uint8Array(44+x.length*2),v=new DataView(a.buffer)
 const str=(p,s)=>[...s].forEach((c,k)=>a[p+k]=c.charCodeAt(0))
 str(0,'RIFF');v.setUint32(4,a.length-8,true);str(8,'WAVEfmt ');v.setUint32(16,16,true)
 for(const [p,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(p,n,true)
 v.setUint32(24,16000,true);v.setUint32(28,32000,true);str(36,'data');v.setUint32(40,a.length-44,true)
 for(let i=0;i<x.length;i++)v.setInt16(44+i*2,Math.round(32767*Math.max(-1,Math.min(1,x[i]))),true)
 return a
}
function toWav(x){
 const a=pcmWav(x)
 let s='';for(let k=0;k<a.length;k+=16384)s+=String.fromCharCode(...a.subarray(k,k+16384))
 return btoa(s)
}
const cosine=(a,b)=>Math.max(-1,Math.min(1,a.reduce((s,x,i)=>s+x*b[i],0)))
function compareSegments(a,b,parts){
 const grid=a[parts].map(u=>b[parts].map(v=>cosine(u,v)))
 const all=grid.flat()
 return {grid,min:Math.min(...all),max:Math.max(...all)}
}
function assess(a,b,repeat){
 const bad=[a,b].map((s,i)=>s.bad?letter(i)+'　'+s.bad:'').filter(Boolean).join(' ')
 const hold=reason=>['判定保留',reason]
 if(bad)return {decision:hold(bad)}
 const cam=cosine(a.vector,b.vector),aux=cosine(a.alt,b.alt)
 const primary=compareSegments(a,b,'pieces'),secondary=compareSegments(a,b,'other')
 const evidence={cam,aux,primary,secondary}
 const varying=m=>m.min<.38&&m.max>.62
 const consistency=Math.min(a.consistency,b.consistency,...[a,b].flatMap(s=>s.other.map(v=>cosine(v,s.alt))))
 if(repeat)evidence.decision=hold('同じ音声データが入力されています。別の録音を選んでください。')
 else if(varying(primary)||varying(secondary)||consistency<.73)evidence.decision=hold('区間によって声の特徴に大きな差があります。1人だけが話す区間で比較してください。')
 else if(cam>=.63&&aux>=.63)evidence.decision=['同じ話者の可能性が高い','両モデルで声の特徴が近い結果です。合成や声の変換の有無は判定できません。']
 else if(cam<=.45&&aux<=.45)evidence.decision=['別の話者の可能性が高い','両モデルで声の特徴に差があります。録音条件や発声の違いも影響します。']
 else if(cam>=.63&&aux<=.45||cam<=.45&&aux>=.63)evidence.decision=hold('2つのモデルで判定が分かれました。録音機器と距離をそろえ、別の台詞で再録してください。')
 else evidence.decision=hold('類似度が中間域にあります。雑音の少ない環境で別々の台詞を各10秒ほど録音してください。')
 return evidence
}
const trials=['音量 −12 dB','通話帯域の近似','雑音 ＋15 dB S/N','残響の近似']
function vary(source,kind,side){
 const copy=new Float32Array(source.length)
 let seed=0x213de9+side,low=0,mid=0
 const rms=Math.sqrt(source.reduce((s,v)=>s+v*v,0)/source.length)
 const noise=rms*Math.sqrt(3)*10**(-15/20)
 for(let j=0;j<copy.length;j++){
  const v=source[j]
  if(kind===0)copy[j]=v*10**(-12/20)
  if(kind===1){
   low+=(v-low)*(1-Math.exp(-2*Math.PI*300/16000))
   mid+=(v-low-mid)*(1-Math.exp(-2*Math.PI*3400/16000))
   copy[j]=mid
  }
  if(kind===2){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   copy[j]=Math.max(-1,Math.min(1,v+noise*(seed/2147483648-1)))
  }
  if(kind===3)copy[j]=(v+.33*(source[j-944]||0)+.2*(source[j-1728]||0)+.1*(source[j-2976]||0))/1.63
 }
 return copy
}
async function robustness(token){
 if(!$('#stress').checked||stats.some(s=>s.bad))return []
 const rows=[]
 for(const [k,label] of trials.entries())for(const side of [0,1]){
  if(token!==job)return []
  const signal=vary(slots[side].x,k,side)
  const test=await new Promise((resolve,reject)=>{
   const data={}
   worker.onerror=e=>reject(Error(e.message||'追加試験が中断されました。'))
   worker.onmessage=({data:m})=>{
    if(m.error){reject(Error(m.error));return}
    Object.assign(data,m)
    progress=.55+.34*(rows.length+m.progress)/(trials.length*2)
    status('ANALYZING','精密検証 '+(rows.length+1)+'/8　'+letter(side)+'　'+label)
    numbers()
    if(m.done)resolve(data)
   }
   worker.postMessage({x:signal,id:side,quick:true},[signal.buffer])
  })
  if(job!==token)return []
  const check=side?assess(stats[0],test,false):assess(test,stats[1],false)
  rows.push({side:letter(side),test:label,cam:check.cam??null,aux:check.aux??null,verdict:check.decision[0],reason:check.decision[1]})
 }
 return rows
}
function qualityTable(root,summaries,make){
 const q=make(root,'div','','qualityRows')
 for(const [i,s] of summaries.entries()){
  const line=make(q,'div','','qualityRow')
  make(line,'b',letter(i))
  const m=s.quality
  if(!m){make(line,'span','測定できませんでした');continue}
  const fmt=(v,d=1)=>v==null?'—':v.toFixed(d)
  for(const metric of ['発話 '+fmt(m.active,2)+' 秒','発話率 '+fmt(m.speechRatio)+'％','最長の間 '+fmt(m.longestPause,2)+' 秒','音割れ候補 '+fmt(m.clipping,2)+'％','全長 '+fmt(m.duration,2)+' 秒','発話 '+fmt(m.speechDb)+' dBFS','無発話 '+fmt(m.backgroundDb)+' dBFS','レベル差 '+fmt(m.separation)+' dB'])make(line,'span',metric)
 }
 make(root,'p','発話と無発話の平均レベル差は、背景音の影響を考える目安です。無発話が短い場合は測定できません。')
}
function addTrials(root,report,make){
 const info=make(root,'div','','summaryRow')
 const n=report.trials.length
 const stable=report.trials.filter(t=>t.verdict===report.original[0]).length
 if(n){
  make(info,'b','精密検証　元の判定と同じ結果 '+stable+' / '+n)
  make(info,'span','条件変化への安定性を示します。正解率ではありません。')
  const scroller=make(root,'div','','matrixScroll')
  const table=make(scroller,'table','','trials')
  const h=make(table,'tr','')
  for(const t of ['変化させた音声','CAM++','ERes2NetV2','判定'])make(h,'th',t)
  for(const row of report.trials){
   const line=make(table,'tr','')
   make(line,'th',row.side+'　'+row.test)
   for(const key of ['cam','aux'])make(line,'td',row[key]?.toFixed(3)??'—')
   const cell=make(line,'td',row.verdict)
   if(row.verdict!==report.original[0])cell.className='changed'
   cell.title=row.reason
  }
 }else make(info,'span',report.requested?'発話不足または音割れのため追加試験は省略しました。':'精密検証は未実施です。')
 make(root,'p','合成・変換、再生録音、複数話者の混在、編集の有無は未検証です。どの結果も本人性を保証しません。')

}
let exportSpeech=null,includeSpeech=false,includeQuotes=false
function syncExportOptions(){
 for(const group of $$('.speechOptions')){
  group.hidden=!exportSpeech
  const [analysis,quotes]=group.querySelectorAll('input')
  analysis.checked=includeSpeech
  quotes.disabled=!includeSpeech
  quotes.checked=includeQuotes
  const caution=group.querySelector('small')
  caution.hidden=!includeSpeech
  caution.textContent=includeQuotes?'分析文と発話の抜粋に名前などが含まれる場合があります。共有前にご確認ください。':'分析文に名前などが含まれる場合があります。共有前にご確認ください。'
 }
}
function selectedReport(){
 if(!lastReport)return
 if(!includeSpeech||!exportSpeech)return lastReport
 const {model,comparison,rows}=exportSpeech
 return {...lastReport,astra:{model,comparison,excerpts:includeQuotes,rows:rows.slice(includeQuotes?0:1)}}
}
function addSaveButton(root){
 const panel=document.createElement('div')
 panel.className='exportPanel'
 const options=document.createElement('div')
 options.className='speechOptions'
 options.hidden=true
 for(const [index,label] of ['Astraの分析文を含める','発話の抜粋も含める'].entries()){
  const option=document.createElement('label'),input=document.createElement('input')
  input.type='checkbox';input.autocomplete='off'
  option.append(input,label);options.append(option)
  input.onchange=()=>{
   if(index)includeQuotes=includeSpeech&&input.checked
   else{includeSpeech=input.checked;if(!includeSpeech)includeQuotes=false}
   syncExportOptions()
  }
 }
 options.append(document.createElement('small'))
 const actions=document.createElement('div')
 actions.className='exportButtons'
 for(const ext of ['pdf','json']){
  const save=document.createElement('button')
  save.textContent=ext==='pdf'?'図表付きPDFを保存':'JSONで保存'
  save.type='button';save.id=ext==='pdf'?'saveAtScorePdf':'saveAtScore';save.className='saveReport '+ext
  save.onclick=()=>{
   const data=selectedReport()
   if(!data)return
   try{
    const file=ext==='pdf'?voiceReportPdf(data):new Blob([JSON.stringify(data,null,2)],{type:'application/json'})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(file);a.download='VoiceLens-'+Date.now()+'.'+ext
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   }catch{show('レポートの作成に失敗しました。結果を残したまま、もう一方の形式で保存してください。')}
  }
  actions.append(save)
 }
 panel.append(options,actions);root.append(panel)
}
let lastReport=null
function displayEvidence(tests){
 const [a,b]=stats,[x,y]=slots.map(s=>s.x)
 const result=assess(a,b,x.length===y.length&&x.every((s,i)=>s===y[i]))
 score=result.cam??null
 const root=$('#evidence')
 root.replaceChildren()
 const make=(p,tag,value,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=value;p.append(el);return el}
 const cards=make(root,'div','','scoreCards')
 for(const [name,key] of [['CAM++','cam'],['ERes2NetV2','aux']]){
  const el=make(cards,'div','','scoreCard'),v=result[key]
  make(el,'span',name);make(el,'b',v==null?'—':v.toFixed(3))
  const meter=make(el,'div','','dualMeter')
  if(v!=null)meter.style.setProperty('--pos',Math.max(1,Math.min(99,50*(v+1)))+'%')
  meter.hidden=v==null
 }
 const original=[...result.decision]
 if(tests.some(r=>r.verdict!==original[0])&&original[0]!=='判定保留'){
  result.decision=['判定保留','条件を変えると結果が変わりました。元の判定は「'+original[0]+'」です。精密検証の内訳をご確認ください。']
 }
 const report=lastReport={format:'voice-lens/1',time:new Date().toISOString(),models:['CAM++','ERes2NetV2'],limits:{same:.63,different:.45},requested:$('#stress').checked,original,...result,trials:tests,recordings:stats.map(s=>({quality:s.quality,physical:s.physical,problem:s.bad||null})),warning:$('#limit').textContent.trim(),notTested:['合成・変換','再生録音','複数話者の混在','編集の有無']}
 const bar=make(root,'div','','scoreExport')
 addSaveButton(bar)
 make(bar,'span','判定・測定値・試験結果を保存。録音とファイル名は含みません。')


 const d=make(root,'details','')
 const summary=make(d,'summary','')
 const switchText=make(summary,'span','','detailControl')
 make(switchText,'span','＋ 詳細を開く','whenClosed')
 make(switchText,'span','− 詳細を閉じる','whenOpen')
 const label=make(summary,'span','','detailInfo')
 make(label,'b','録音品質・区間比較・レポート')
 if(tests.length)make(label,'span','精密検証 '+tests.filter(t=>t.verdict===original[0]).length+'/'+tests.length+' 件が元の判定と一致')
 qualityTable(d,stats,make)
 addTrials(d,report,make)
 if(result.primary){
  make(d,'p','Aの区間を縦、Bの区間を横に表示します。無音を除いた音声を、前後に短い余白を残して最大約6秒ずつに分けます。')
  for(const [title,data] of [['CAM++',result.primary],['ERes2NetV2',result.secondary]]){
   make(d,'h4',title+'　'+data.min.toFixed(3)+' 〜 '+data.max.toFixed(3))
   const scroller=make(d,'div','','matrixScroll')
   const table=make(scroller,'table','')
   const row=make(table,'tr','')
   make(row,'th','A / B')
   data.grid[0].forEach((v,i)=>make(row,'th','B'+(i+1)))
   data.grid.forEach((values,i)=>{
    const r=make(table,'tr','');make(r,'th','A'+(i+1))
    values.forEach(v=>{const cell=make(r,'td',v.toFixed(3));cell.style.backgroundColor=v>=.63?'#114d4b':v<=.45?'#553729':'#293447'})
   })
  }
 }
 make(d,'p','各モデルの暫定基準は0.630以上で一致寄り、0.450以下で不一致寄りです。両方が同じ方向を示し、品質と区間の検査を通った場合のみ判定します。本人確認や捜査上の人物特定には使えません。')
 return result.decision
}
function localScan(index,token){
 return new Promise((ok,no)=>{
 const fail=e=>no(Error(e||'解析エンジンを開けませんでした。'))
 worker.onerror=e=>fail(e.message)
 worker.onmessage=({data:m})=>{
 if(token!==job)return
 if(m.error)return fail(m.error)
 if(m.ready){worker.postMessage({x:slots[0].x,id:0});return}
 const i=m.id
 Object.assign(stats[i],m);updateFX(i,m)
 progress=(i+m.progress)*($('#stress').checked?.27:.43)
 status('ANALYZING',letter(i)+'　'+m.stage+(m.count>1?'  '+m.part+'/'+m.count:''))
 numbers()
 if(m.done)ok()
 }
 if(index)worker.postMessage({x:slots[index].x,id:index})
 })
}
function renderReport(r){
 const list=$('#findings');list.replaceChildren();$('#usage').textContent=''
 exportSpeech=null
 includeSpeech=includeQuotes=!r.error
 if(r.error){syncExportOptions();list.textContent=r.error;return}
 const titles=['発話の抜粋','発音・明瞭さ','話速・間・リズム','抑揚・強調','声の張り・揺れ','響き・かすれ','息継ぎ・咳','言い直し・笑い','話し方の印象','録音環境・重なり','分析の限界・録音の助言']
 const keys=['excerpt', 'articulation', 'tempo', 'intonation', 'dynamics', 'tone', 'breath', 'hesitation', 'impression', 'environment', 'confidence']
 exportSpeech={model:r.model,comparison:r.comparison,rows:keys.map((k,i)=>({title:titles[i],a:r.a[k],b:r.b[k]}))}
 syncExportOptions()
 const summary=document.createElement('p');summary.id='comparison';summary.textContent=r.comparison;list.append(summary)
 const table=document.createElement('div')
 table.className='comparisonTable'
 table.innerHTML='<div class="reportCols"><span>分析項目</span><span>A　基準音声</span><span>B　比較音声</span></div>'
 list.append(table)
 for(const [i,k] of keys.entries()){
 const line=document.createElement('div');line.className='compare'
 const h=document.createElement('strong');h.textContent=titles[i];line.append(h)
 for(const id of ['a','b']){
 const p=document.createElement('p');p.dataset.side=id.toUpperCase();p.setAttribute('aria-label','音声 '+p.dataset.side+'　'+r[id][k]);p.textContent=r[id][k];line.append(p)
 }
 table.append(line)
 }
 $('#usage').textContent=r.model+(r.input!=null?'　入力 '+r.input+' / 出力 '+r.output+' tokens':'')
}
function goTo(sel){
 const el=$(sel)
 if(sel==='#results')window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})
 else el.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'})
}
$('#toReport').onclick=()=>goTo('#report')
$('#toDecision').onclick=()=>goTo('#results')
$('#returnToExport').onclick=()=>{
 const button=$('#saveAtScorePdf')
 if(!button)return
 button.focus({preventScroll:true})
 button.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'})
}
function cancel(){
 job++;abort?.abort();worker?.terminate();worker=null;busy=false;reset();controls()
 show('解析を中止しました。送信済みの場合はAPI料金が発生することがあります。')
}
async function run(){
 if(busy){cancel();return}
 if(!slots.every(Boolean)){show('音声 A と B を両方セットしてください。「サンプルで試す」からも始められます。');return}
 reset();busy=true;controls();const token=++job;abort=new AbortController()
 try{
 beginFX();status('LOADING','解析エンジンを準備中')
 await refresh()
 if(job!==token)return
 const localOnly=!$('#useAstra').checked
 const connected=!localOnly&&api.connected&&api.enabled
 stage('stepApi',connected,false,connected?'Astra':localOnly?'送信なし':'未接続')
 const report=localOnly?Promise.resolve(null):connected?call('listen',{clips:slots.map(s=>toWav(s.x))},abort.signal).catch(e=>({error:e.message})):
 Promise.resolve({error:location.protocol==='file:'?'Start-Voice-Lens.cmd から起動してAPI設定を開いてください。':api.connected?'現在の接続では音声分析が許可されていません。':'API未接続です。API設定で接続して再解析してください。'})
 if(connected)report.then(r=>{if(job===token&&busy)stage('stepApi',false,!r.error,r.error?'未完了':'Astra')})
 worker=startEngine()
 await localScan(0,token)
 if(job!==token)return
 await localScan(1,token)
 if(job!==token)return
 const tests=await robustness(token)
 if(job!==token)return
 worker.terminate();worker=null
 status('COMPARING','声紋を照合中');progress=.9;matchFX()
 const [title,detail]=displayEvidence(tests);numbers()
 $('#physical').innerHTML='<div><span>音声</span><span>基本周波数（範囲）</span><span>音量差</span><span>間</span></div>'
 $('#indexScore').textContent=score==null?'類似度 —':'類似度 '+score.toFixed(3)
 for(const [i,s] of stats.entries()){
  const m=s.physical
  const row=document.createElement('div')
  for(const v of [letter(i),m?.pitch?m.pitch[1]+' Hz（'+m.pitch[0]+'〜'+m.pitch[2]+'）':'—',m?.dynamic?m.dynamic+' dB':'—',m?m.rests+' 回':'—']){
   const el=document.createElement('span');el.textContent=v;row.append(el)
  }
  $('#physical').append(row)
 }
 $('#report').hidden=localOnly;$('#jump').hidden=localOnly
 $('#toReport').textContent=connected?'Astra 分析中 ↓':'API接続状況 ↓'
 $('#verdict').textContent=title;$('#reason').textContent=detail;$('#results').hidden=false
 $('#verdict').style.color=title.startsWith('同じ')?'var(--a)':title.startsWith('別')?'var(--b)':'#f4d185'
 $('#results').style.setProperty('--verdict',$('#verdict').style.color)
 if(localOnly){
  goTo('#results');completed=true;progress=1;endFX(false);stage('stepApi',false,false,'送信なし');numbers()
  status('COMPLETE','照合完了 • 外部送信なし');return
 }
 renderReport({error:'音声 A・B を分析しています…'})
 goTo('#results')
 status('ANALYZING','Astra 音質・発話分析中');progress=.94;numbers()
 const result=await report
 if(token!==job)return
 renderReport(result)
 completed=true;progress=1;endFX(!result.error);numbers()
 status(result.error?'PARTIAL':'COMPLETE',result.error?'声紋照合のみ • Astra 未完了':'解析完了')
 if(result.error)show('Astra分析は未完了です。'+result.error)
 $('#toReport').textContent=result.error?'API接続状況 ↓':'Astra 分析を見る ↓'
 }catch(e){
 if(job===token){abort.abort();worker?.terminate();worker=null;clearFX();changeView(0);show('解析エラー　'+e.message+'　送信済みの場合は利用履歴をご確認ください。');status('ERROR','解析失敗')}
 }finally{if(job===token){worker?.terminate();worker=null;busy=false;controls()}}
}
$('#useAstra').onchange=()=>{
 $('#sendInfo').textContent=$('#useAstra').checked?'解析ごとに音声 A・B をOpenAIに送信します。API利用料がかかります。':'このPC内で声紋を照合します。音声の外部送信はありません。'
}
$('#run').onclick=run
let checking=false
function settings(){
 const registered=!!api.connected
 modal('API設定','<h3>OpenAI　/　GPT-6.3 Astra</h3><p id="connection"></p>'+
 (registered?'<div id="registered"><span>●●●</span> 登録済み'+(api.linked?'':'<button id="change">キーを変更</button>')+'</div>':'')+
 (api.linked?'':'<div id="entry" '+(registered?'hidden':'')+'><label for="secret">OpenAI APIキー</label><input id="secret" type="password" autocomplete="off" spellcheck="false" placeholder="sk-…"></div>')+
 '<button class="primary" id="check">接続を確認</button>'+(!api.linked&&registered?'<button id="forget">接続を解除</button>':'')+
 '<p id="response" role="status"></p><button id="how">API設定 PDF ↓</button>')
 $('#connection').textContent=api.linked?(api.enabled?'登録済みの認証を使用します。':'現在は生成が無効です。'):'キーはこのPCの起動プロセス内だけで保持し、終了時に消去します。'
 $('#how').onclick=()=>manual(true)
 const msg=$('#response'),btn=$('#check'),field=$('#secret'),change=$('#change'),forget=$('#forget')
 if(change)change.onclick=()=>{
   const edit=$('#entry').hidden
   $('#entry').hidden=!edit;field.value='';msg.textContent=''
   change.textContent=edit?'変更をやめる':'キーを変更'
   btn.textContent=edit?'変更して接続を確認':'接続を確認'
   if(edit)field.focus()
 }
 if(field)field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();btn.click()}}
 btn.onclick=async()=>{
  if(checking)return
  const key=field?.value.trim()||''
  if(field&&!$('#entry').hidden&&!key){msg.textContent='APIキーを入力してください。';field.focus();return}
  if(field)field.value=''
  checking=true
  for(const item of [field,change,forget,btn])if(item)item.disabled=true
  msg.textContent='接続を確認しています…'
  try{
   const data=await call('check',{key})
   if(!data.connected)throw Error('APIに接続できませんでした。')
   applyApi(data)
   if(dlg.open&&body.contains(msg))dlg.close()
  }catch(e){
   msg.textContent=e.message+(registered&&key?'　登録済みのキーは変更していません。':'')
  }finally{
   checking=false
   for(const item of [field,change,forget,btn])if(item)item.disabled=false
  }
 }
 if(forget)forget.onclick=async()=>{
  try{applyApi(await call('disconnect'));if(dlg.open&&body.contains(msg))settings()}catch(e){msg.textContent=e.message}
 }
}
$('#api').onclick=async()=>{if(checking)return;await refresh();if(!busy&&!dlg.open)settings()}
function downloadAsset(id,filename,type){
 const url=URL.createObjectURL(new Blob([unpack(id)],{type})),link=document.createElement('a')
 link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),40000)
}
function manual(apiTab=false){
 if(apiTab){downloadAsset('apiPdf','VoiceLens-API.pdf','application/pdf');return}
 modal('マニュアルをダウンロード','<button id="manualA" class="demoRow">アプリ操作 PDF ↓<small>起動・録音・照合結果・精密検証・更新・MCP・スキル</small></button><button id="manualB" class="demoRow">API設定 PDF ↓<small>接続手順・送信内容・利用料金・切断・エラー対応</small></button>')
 $('#manualA').onclick=()=>downloadAsset('usePdf','VoiceLens-Guide.pdf','application/pdf')
 $('#manualB').onclick=()=>manual(true)
}
$('#guide').onclick=()=>manual()
$('#skillGuide').onclick=()=>downloadAsset('skillZip','furu-voice-lens-skill.zip','application/zip')
let mcpOn=false,mcpChanging=false
function mcpDisplay(value){
 if(typeof value!=='boolean')return
 mcpOn=value
 const b=$('#mcpGuide')
 b.textContent=value?'MCP切断':'MCP接続'
 b.title=value?'MCP接続中。押すと切断します':'ローカルのMCPサービスに接続します'
 b.setAttribute('aria-pressed',String(value))
}
async function toggleMcp(){
 if(mcpChanging)return
 if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(location.origin)){show('MCP接続にはWindows版を start_app.bat から起動してください。');return}
 mcpChanging=true
 const next=!mcpOn,btn=$('#mcpGuide')
 btn.disabled=true;btn.textContent=next?'接続中…':'切断中…'
 try{
  const data=await call('mcp',{enable:next})
  if(data.mcpConnected!==next)throw Error('MCPの状態を確認できません。')
  mcpDisplay(data.mcpConnected)
  show(next?'MCPに接続しました。接続中はAIクライアントから入力フォルダーの音声を照合できます。':'MCPを切断しました。')
 }catch(e){mcpDisplay(mcpOn);show(e.message)}
 finally{mcpChanging=false;btn.disabled=false}
}
$('#mcpGuide').onclick=toggleMcp
if(/^http:\/\/127\.0\.0\.1:\d+$/.test(location.origin)){
 window.addEventListener('focus',()=>{if(!mcpChanging&&!busy)refresh()})
 setInterval(()=>{if(!document.hidden&&!mcpChanging&&!busy&&!checking)call('status').then(d=>{if(!mcpChanging)mcpDisplay(d.mcpConnected)}).catch(()=>mcpDisplay(false))},5000)
}
refresh();render();requestAnimationFrame(draw)
