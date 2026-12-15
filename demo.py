"""Create the web demo with optional Astra analysis from the Windows build (Python 3.10+)."""
from pathlib import Path
import hashlib,json,re
p=Path(__file__).parent
text=(p/'FURU-Voice-Lens.html').read_text('utf8')
import base64
marker='<script type="application/octet-stream" id="apiPdf">'
pos=text.index(marker)+len(marker)
text=text[:pos]+base64.b64encode((p/'VoiceLens-Web-API.pdf').read_bytes()).decode()+text[text.index('</script>',pos):]
manifest={}
for id,path in [('wasm',p/'package/dist/ort-wasm-simd-threaded.wasm'),('net',next(p.glob('3dspeaker*.onnx'))),('aux',p/'eres2net.onnx'),('vad',p/'silero.onnx')]:
 manifest[id]=[path.relative_to(p).as_posix(),hashlib.sha256(path.read_bytes()).hexdigest()]
 start=text.index('<script type="application/octet-stream" id="'+id+'">')
 text=text[:start]+text[text.index('</script>',start)+9:]
text=text.replace("function startEngine(){", """const parts="""+json.dumps(manifest)+"""
let dataCache
async function engineAssets(){
 return Promise.all(Object.entries(parts).map(async ([id,[name,hash]])=>{
 const res=await fetch('./'+name,{credentials:'omit',redirect:'error'})
 if(!res.ok)throw Error('モデルを取得できません。接続をご確認ください。')
 const data=await res.arrayBuffer()
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(v=>v.toString(16).padStart(2,'0')).join('')
 if(digest!==hash)throw Error('モデルの整合性を確認できません。再読み込みしてください。')
 return new Uint8Array(data)
 }))
}
async function startEngine(token){
 if(!dataCache)dataCache=engineAssets().catch(e=>{dataCache=null;throw e})
 const readyAssets=await dataCache
 if(token!==job)return null
""").replace("const wasm=unpack('wasm'),net=unpack('net'),aux=unpack('aux'),vad=unpack('vad')","const [wasm,net,aux,vad]=readyAssets.map(a=>a.slice())").replace("worker=startEngine()","const readyWorker=await startEngine(token);if(job!==token)return;worker=readyWorker")
i=text.index('async function call(path')
j=text.index('function applyApi(data)',i)
server=(p/'server.mjs').read_text('utf8')
request=server[server.index('const fields='):server.index('function valid(s)')].replace('export function','function')
client=(p/'web-api.js').read_text('utf8').replace('/* REQUEST_SCHEMA */',request)
text=text[:i]+client+text[j:]
def sub(old,new):
 global text
 if text.count(old)!=1:raise ValueError(old)
 text=text.replace(old,new)
sub('id="mcpGuide"','id="mcpGuide" hidden style="display:none"')
sub('id="useAstra" type="checkbox" checked','id="useAstra" type="checkbox" autocomplete="off"')
sub('キーはこのPCの起動プロセス内だけで保持し、終了時に消去します。','キーはこのタブのメモリだけで保持し、OpenAIへの認証に使います。再読み込み・接続解除で消去します。')
sub("function settings(){",'''function settings(){
 if(!isSecureContext||window.top!==window.self){show('API設定はHTTPSでこのページを直接開いてご利用ください。');return}
''')
sub('<h3>OpenAI　/　GPT-6.3 Astra</h3>',"""<h3>OpenAI　/　GPT-6.3 Astra</h3><p>ご自身のAPIキーを使います。チャットのモデル選択とは別です。接続確認では音声を送りません。</p><p class="cost">Astraをオンにして「解析を開始」を押すと、音声2本がOpenAIへ直接送信され、API利用料がかかります。</p>""")
sub(" if(change)change.onclick=()=>{"," if(!registered)btn.textContent='接続を確認してAstraをオンにする'\n if(change)change.onclick=()=>{")
sub("  const key=field?.value.trim()||''","  let key=field?.value.trim()||''")
sub("   const data=await call('check',{key})","   const request=call('check',{key});key='';const data=await request")
sub("registered&&key?", "registered?")
sub('   applyApi(data)\n   if(dlg.open',"""   applyApi(data)
   if(!registered){$('#useAstra').checked=true;$('#useAstra').onchange()}
   if(dlg.open""")
sub('<h1>声紋照合</h1>','<h1>声紋照合 <small>Webデモ</small></h1>')
sub('2つの音声から、話している人が同じかどうかを推定します。','「サンプルで試す」か、A・Bに音声を入れて「解析を開始」を押してください。')
sub('<div class="title">','''<div class="webInfo"><span><b>声紋照合はAPIキー不要</b>　音質・発話も分析する場合は、ご自身のOpenAI APIキーでAstraに接続できます。</span><a href="https://github.com/FURUYAN1234/furu-voice-lens/releases/download/v1.0.0/VoiceLens-Windows.zip" rel="noreferrer">Windows版 ZIP ↓</a></div><div class="title">''')
sub('</style>',"""h1 small{font-size:.46em;font-weight:500;color:var(--a)}.webInfo{margin-top:18px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 16px;color:#bccddd;font-size:13px;line-height:1.7}.webInfo b{color:var(--a)}.webInfo a{white-space:nowrap;text-underline-offset:4px}#dialog .cost,.external #sendInfo{color:#ffca8c}#dialog #connection{font-size:13px}#dialog{max-height:90dvh;overflow:auto}#dialog #check{white-space:normal;height:auto;min-height:44px}#sendInfo{max-width:680px}</style>""")
sub("$('#useAstra').onchange=()=>{","""$('#useAstra').onchange=()=>{
 document.body.classList.toggle('external',$('#useAstra').checked&&!!api.connected)
 if($('#useAstra').checked&&!api.connected){
  $('#useAstra').checked=false
  if(!dlg.open&&!checking&&!document.hidden)settings()
 }""")
sub("$('#run').onclick=run","""$('#useAstra').checked=false
$('#useAstra').onchange()
$('#run').onclick=run""")
sub('このPC内で声紋を照合します。音声の外部送信はありません。','音声は端末内で照合します。初回は約110 MBのモデルなどを読み込みます。')
# Verify all model downloads before initiating a billable request.
a=text.index(' const readyWorker=await startEngine(token)')
b=text.index('\n',a)
start=text[a:b]
text=text[:a]+text[b:]
sub(" const report=localOnly?",start+"\n const report=localOnly?")
import base64
scripts=re.findall(r'<script>(.*?)</script>',text,re.S)
assert len(scripts)==2
hashes=' '.join("'sha256-"+base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()+"'" for script in scripts)
sub('<meta charset="utf-8">',"""<meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src """+hashes+""" 'wasm-unsafe-eval' data:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src blob: data:; connect-src 'self' blob: data: https://api.openai.com/v1/; base-uri 'none'; form-action 'none'">""")
(p/'index.html').write_bytes(text.encode('utf8'))
(p/'.nojekyll').write_bytes(b'')
