const icons={pause:'M5 4h5v16H5zM14 4h5v16h-5z',rewind:'M5 5v14M19 5l-10 7 10 7Z',key:'M15 7h.1 M21 8a5 5 0 0 1-7 4.6L11 16H8v3H5v2H2v-5l9.4-9A5 5 0 0 1 21 8Z',book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',sample:'M2 10v4m4-9v14m4-16v18m4-14v10m4-12v14m4-9v4',reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',close:'M6 6l12 12M18 6 6 18',scan:'M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4M6 11v2m3-5v8m3-10v12m3-9v6m3-5v4',upload:'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6',play:'M6 4v16l13-8Z',stop:'M5 5h14v14H5Z'}
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'}
$$('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
let slots=[null,null],stats=[{},{}],recording=null,progress=0,busy=false,completed=false,score=null,loading=false,play=null,api={},job=0,worker=null,abort=null
const dlg=$('#dialog'),body=$('#body'),letter=i=>'AB'[i],nap=ms=>new Promise(r=>setTimeout(r,ms))
function modal(title,html){$('#dt').textContent=title;body.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
$('#close').onclick=()=>dlg.close()
dlg.onclose=()=>body.replaceChildren()
$('#licenses').onclick=()=>modal('ライセンス',$('#legal').innerHTML)
function show(s=''){$('#notice').textContent=s;$('#notice').hidden=!s}
function status(mode,label){$('#mode').textContent=mode;$('#readout').textContent=label;dirty=true}
function numbers(){
 for(const [id,fn] of [['seconds',s=>s.secs?.toFixed(2)],['level',s=>s.db?.toFixed(1)],['peak',s=>s.peak!=null?(20*Math.log10(Math.max(.00001,s.peak))).toFixed(1):null],['dims',s=>s.vector?.length]]){
  $('#'+id).innerHTML=stats.map(s=>'<span>'+(fn(s)??'—')+'</span>').join('<i></i>')
 }
 $('#score').textContent=score==null?'—':score.toFixed(3)
 $('#bar div').style.width=progress*100+'%'
 $('#plotnote').textContent=!slots.some(Boolean)&&!recording?'待機イメージ':view===3?'声紋スキャン  /  可視化':view===2?'192 次元  /  正規化特徴量':view===1?'振幅  /  時間':recording?'マイク入力  /  周波数':stats.some(s=>s.map)?'メル周波数  /  発話区間':'周波数  /  時間'
 dirty=true
}
function changeView(v){view=v;$$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.view)===v));numbers()}
$$('[data-view]').forEach(b=>b.onclick=()=>changeView(+b.dataset.view))
function stopPlay(){if(play){play.stop();play=null}}
function reset(){
 clearFX()
 stopPlay();show();stats=[{},{}];progress=0;score=null;completed=false;$('#results').hidden=true;$('#evidence').replaceChildren();lastReport=null;exportSpeech=null;includeSpeech=false;includeQuotes=false;$('#report').hidden=true;$('#findings').replaceChildren()
 status(slots.every(Boolean)?'READY':'STANDBY',slots.every(Boolean)?'解析できます':'入力待ち')
 changeView(0)
}
function controls(){
 const lock=loading||busy||!!recording
 $$('#slots button,#demo,#api,#reset,#useAstra,#stress').forEach(b=>b.disabled=lock)
 if(recording)$('#rec'+recording.id).disabled=recording.ending
 slots.forEach((s,i)=>{
  const box=$('#slot'+i)
  box.querySelectorAll('.play,.rewind,.seek').forEach(el=>el.disabled=!s||loading||!!recording)
 })
 const btn=$('#run')
 btn.classList.toggle('busy',busy)
 btn.disabled=!busy&&(loading||!!recording)
 btn.innerHTML=busy?icon('stop')+'解析を中止':icon('scan')+(completed?'再解析する':'解析を開始')
}
const players=new Set()
function releasePlayers(){
 stopPlay()
 for(const p of players)p.dispose()
 players.clear()
}
function setupPlayer(box,s,i){
 const b=box.querySelector('.play'),seek=box.querySelector('.seek'),clock=box.querySelector('.time'),cursor=box.querySelector('.playhead'),label=letter(i)
 const duration=s.x.length/16000
 const audio=new Audio(),url=URL.createObjectURL(new Blob([pcmWav(s.x)],{type:'audio/wav'}))
 audio.preload='auto';audio.src=url
 seek.max=duration
 let frame=0,disposed=false
 function update(){
  const t=Math.min(duration,audio.currentTime||0)
  const percent=(100*t/duration).toFixed(2)+'%'
  cursor.style.left=percent
  seek.value=t
  seek.style.setProperty('--at',percent)
  clock.textContent=t.toFixed(1)+' / '+duration.toFixed(1)+' s'
  seek.setAttribute('aria-valuetext',clock.textContent)
 }
 function step(){
  update()
  if(!audio.paused&&!disposed)frame=requestAnimationFrame(step)
 }
 function toggle(playing){
  const verb=playing?'一時停止':'再生'
  b.innerHTML=icon(playing?'pause':'play')+verb
  b.setAttribute('aria-label','音声 '+label+' を'+verb)
  box.classList.toggle('isPlaying',playing)
 }
 function stop(){
  cancelAnimationFrame(frame);audio.pause();toggle(false);update()
  if(play===p)play=null
 }
 const p={stop,dispose(){disposed=true;stop();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url)}}
 players.add(p)
 b.onclick=async()=>{
  if(play===p){stop();return}
  stopPlay()
  if(audio.ended||audio.currentTime>=duration-.005)audio.currentTime=0
  play=p;toggle(true)
  try{await audio.play();if(!disposed&&play===p)step()}
  catch(e){if(!disposed&&play===p){stop();show('音声を再生できませんでした。出力機器をご確認ください。')}}
 }
 audio.onended=()=>{stop();audio.currentTime=0;update()}
 audio.onpause=()=>{if(!disposed&&play===p&&audio.paused)stop()}
 seek.oninput=()=>{audio.currentTime=Number(seek.value);update()}
 box.querySelector('.wavebox').onclick=e=>{
  if(seek.disabled)return
  const r=e.currentTarget.getBoundingClientRect()
  audio.currentTime=Math.max(0,Math.min(duration,duration*(e.clientX-r.left)/r.width));update()
 }
 box.querySelector('.rewind').onclick=()=>{audio.currentTime=0;update()}
 toggle(false);update()
}
function render(){
 releasePlayers()
 $('#slots').innerHTML=slots.map((s,i)=>{
 const live=recording?.id===i
 return '<section class="slot" id="slot'+i+'"><div class="audiohead"><h3><span class="badge">'+letter(i)+'</span>'+(i?'比較音声':'基準音声')+'</h3><small id="len'+i+'">'+(live?'REC':s?(s.x.length/16000).toFixed(2)+' s':'未入力')+'</small><button class="play" aria-label="音声 '+letter(i)+' を再生" disabled>'+icon('play')+'再生</button></div><div class="info">'+
 (s||live?'<div class="track"><strong id="name'+i+'"></strong><div class="wavebox"><canvas id="mini'+i+'"></canvas>'+(live?'':'<span class="playhead"></span>')+'</div>'+(live?'':'<input type="range" class="seek" aria-label="音声 '+letter(i)+' の再生位置" min="0" step="0.01" value="0">')+'<div class="actions">'+(live?'録音中 • 最長60秒':'<span class="time"></span><button class="rewind" title="先頭へ戻す" aria-label="音声 '+letter(i)+' を先頭へ戻す">'+icon('rewind')+'</button><button class="pick">変更</button><button class="remove">削除</button>')+'</div></div>':
 '<button class="drop pick">'+icon('upload')+'音声ファイルをドロップ<small>またはクリックして選択</small></button>')+
 '<button class="rec '+(live?'live':'')+'" id="rec'+i+'">'+icon(live?'stop':'mic')+(live?'停止':'録音')+'</button><input type="file" hidden accept="audio/*,.m4a,.wav,.mp3,.flac,.ogg,.webm,.mp4"></div></section>'
 }).join('')
 slots.forEach((s,i)=>{
  const box=$('#slot'+i),inp=box.querySelector('input[type=file]'),pick=box.querySelector('.pick')
  if(pick)pick.onclick=()=>inp.click()
  inp.onchange=()=>{if(inp.files.length)loadFiles([...inp.files],i)}
  box.ondragover=e=>{e.preventDefault();if(!busy&&!recording&&!loading)box.classList.add('over')}
  box.ondragleave=()=>box.classList.remove('over')
  box.ondrop=e=>{e.preventDefault();box.classList.remove('over');loadFiles([...e.dataTransfer.files],i)}
  $('#rec'+i).onclick=()=>recording?finishMic():beginMic(i)
  if(recording?.id===i){$('#name'+i).textContent='マイク入力';return}
  if(!s)return
  $('#name'+i).textContent=s.name;$('#name'+i).title=s.name;mini(i,s.x)
  box.querySelector('.remove').onclick=()=>{slots[i]=null;reset();render()}
  setupPlayer(box,s,i)
 });controls();numbers()
}
for(const ev of ['drop','dragover'])window.addEventListener(ev,e=>e.preventDefault())
async function decode(file){
 if(file.size>40*1024*1024||file.size===0)throw Error('空のファイルか、40 MBを超えています。')
 const ac=new OfflineAudioContext(1,1,16000)
 let audio
 try{audio=await ac.decodeAudioData(await file.arrayBuffer())}catch{throw Error('音声を読み込めません。WAV、MP3などをお試しください。')}
 if(audio.duration>60.05||audio.duration<.03)throw Error('音声は1本60秒以内にしてください。')
 const x=new Float32Array(Math.min(960000,audio.length))
 for(let k=0;k<audio.numberOfChannels;k++){
 const a=audio.getChannelData(k)
 for(let j=0;j<x.length;j++)x[j]+=a[j]/audio.numberOfChannels
 }
 return {x,name:file.name,map:preview(x)}
}
async function loadFiles(files,i){
 if(loading||recording||busy)return
 if(!files.length||files.length>2)return show('音声を1本または2本ドロップしてください。')
 loading=true;controls();stopPlay();show();status('LOADING','音声を読み込み中')
 try{
 const ss=await Promise.all(files.map(decode))
 if(ss.length===2)slots=ss;else slots[i]=ss[0]
 reset()
 }catch(e){show(e.message);status('ERROR','読み込み失敗')}
 finally{loading=false;render()}
}
$('#reset').onclick=()=>{slots=[null,null];reset();render()}
$('#demo').onclick=()=>{
 modal('サンプルで試す','<p>日本語の合成音声を2本読み込みます。どちらも台詞は異なります。現在の入力は置き換わります。</p><button class="demoRow" id="same">同じ声を比較<small>A　東北 F01「朝の光が…」　／　B　東北 F01「次の駅で…」</small></button><button class="demoRow" id="other">違う声を比較<small>A　東北 F01「朝の光が…」　／　B　NITech M001「次の駅で…」</small></button>')
 for(const same of [true,false])$(same?'#same':'#other').onclick=()=>{
  dlg.close()
  const wav=(id,name)=>new File([unpack(id)],name+'.wav',{type:'audio/wav'})
  loadFiles([wav('a0','東北 F01・朝の光'),wav(same?'a1':'b1',(same?'東北 F01':'NITech M001')+'・次の駅')],0)
 }
}
async function beginMic(id){
 stopPlay();show();loading=true;controls()
 let ac,stream
 try{
  ac=new AudioContext();await ac.resume()
  stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
  const rec=new MediaRecorder(stream),an=ac.createAnalyser(),chunks=[]
  an.fftSize=2048;ac.createMediaStreamSource(stream).connect(an)
  const r={id,ac,rec,stream,data:new Float32Array(an.fftSize),freq:new Uint8Array(an.frequencyBinCount),ending:false}
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  rec.onstop=async()=>{
   if(r!==recording)return
   stream.getTracks().forEach(t=>t.stop());ac.close();recording=null;loading=false;render()
   if(r.failed){show('録音が中断されました。入力機器をご確認ください。');return}
   await loadFiles([new File(chunks,'マイク録音 '+letter(id),{type:rec.mimeType})],id)
  }
  rec.onerror=()=>{r.failed=true;finishMic()}
  rec.start();recording=r;reset();render();status('RECORDING','音声 '+letter(id)+' を録音中')
  const start=performance.now()
  function update(t){
   if(r!==recording||r.ending)return
   an.getFloatTimeDomainData(r.data);an.getByteFrequencyData(r.freq)
   mini(id,r.data);dirty=true
   $('#len'+id).textContent='REC '+Math.max(0,(t-start)/1000).toFixed(1)+' s'
   if(t-start>=59500)finishMic();else requestAnimationFrame(update)
  }
  r.timer=setTimeout(finishMic,59600);requestAnimationFrame(update)
 }catch(e){
  stream?.getTracks().forEach(t=>t.stop());ac?.close()
  show('録音を開始できません。マイクの接続とブラウザーの使用許可をご確認ください。')
 }finally{loading=false;controls()}
}
function finishMic(){
 if(!recording||recording.ending)return
 const r=recording;r.ending=true;clearTimeout(r.timer);controls()
 if(r.rec.state!=='inactive')r.rec.stop()
 r.stream.getTracks().forEach(t=>t.stop())
}
addEventListener('pagehide',()=>{finishMic();worker?.terminate();abort?.abort();stopPlay()})
