"""Create the local-processing web demo from the Windows build (Python 3.10+)."""
from pathlib import Path
import hashlib,json,re
p=Path(__file__).parent
text=(p/'FURU-Voice-Lens.html').read_text('utf8')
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
j=text.index('function pcmWav',i)
text=text[:i]+"""async function refresh(){$('#access').textContent='Windows版で利用可'}
"""+text[j:]
i=text.index(" const localOnly=!$('#useAstra')")
j=text.index(' const readyWorker=',i)
text=text[:i]+""" const localOnly=true,connected=false,report=Promise.resolve(null)
 stage('stepApi',false,false,'送信なし')
"""+text[j:]
i=text.index("$('#api').onclick=")
j=text.index('function downloadAsset(',i)
text=text[:i]+"""$('#api').onclick=()=>manual(true)
"""+text[j:]
text=text.replace('id="mcpGuide"','id="mcpGuide" hidden style="display:none"').replace("if(/^http:\\/\\/127\\.0\\.0\\.1:\\d+$/.test(location.origin)){","if(false){")
text=text.replace('id="useAstra" type="checkbox" checked','id="useAstra" type="checkbox" disabled').replace('id="useAstra" type="checkbox" disabled> Astraで発話も分析する','id="useAstra" type="checkbox" disabled> Webデモ • 外部送信なし').replace('解析ごとに音声 A・B をOpenAIに送信します。API利用料がかかります。','初回は約110 MBのモデルなどを取得します。録音はこの端末で処理します。').replace('<span>API設定</span>','<span>APIガイド</span>').replace('<h1>声紋照合</h1>','<h1>声紋照合 <small>Webデモ</small></h1>').replace('</style>',"""#useAstra{display:none}h1 small{font-size:.44em;font-weight:500;color:#61eed0}</style>""",1)
text=text.replace('b=>b.disabled=lock)','b=>b.disabled=b.id==="useAstra"||lock)')
text=text.replace('<meta charset="utf-8">',"""<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob: data:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src blob: data:; connect-src 'self' blob: data:; base-uri 'none'; form-action 'none'">""",1)
(p/'index.html').write_bytes(text.encode('utf8'))
(p/'.nojekyll').write_bytes(b'')
