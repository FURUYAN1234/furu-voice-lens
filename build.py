import pathlib,sys,base64,hashlib,json,html
p=pathlib.Path(__file__).parent
d=p/'package/dist'
def read(f):return f.read_text('utf8')
def b(f):return base64.b64encode(f.read_bytes()).decode()
def js(f):return json.dumps(read(f),ensure_ascii=False).replace('</','<\\/')
assert hashlib.sha256((p/'eres2net.onnx').read_bytes()).hexdigest()=='eda0bf86422a9725a3523d5a1d3d75dedf340664e0ba65cfc1c7b2a78b6cf0b5'
model=next(p.glob("3dspeaker*.onnx"))
assert hashlib.sha256(model.read_bytes()).hexdigest()=='53cab20ba8f2eb2f6e2d89ecc18e88ef3222169b61b4419cbc13666744a4574b'
assert hashlib.sha256((p/'silero.onnx').read_bytes()).hexdigest()=='f6f4407b41e05e277e7f5cfd9b9ae957b1dfe763c6076a934734c0b448e09b31'
runtime="""function blobJS(s){return URL.createObjectURL(new Blob([s],{type:'text/javascript'}))}
const unpack=id=>{const s=document.getElementById(id).textContent;return Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
function startEngine(){
 const src=blobJS(ORT+'\\n'+ENGINE), worker=new Worker(src)
 URL.revokeObjectURL(src)
 const wasm=unpack('wasm'),net=unpack('net'),aux=unpack('aux'),vad=unpack('vad')
 worker.postMessage({init:true,mjs:MODULE,wasm,net,aux,vad},[wasm.buffer,net.buffer,aux.buffer,vad.buffer])
 return worker
}
"""
assets=''.join('<script type="application/octet-stream" id="'+k+'">'+b(f)+'</script>' for k,f in [('usePdf',p/'VoiceLens-Guide.pdf'),('apiPdf',p/'VoiceLens-API.pdf'),('skillZip',p/'furu-voice-lens-skill.zip'),('wasm',d/'ort-wasm-simd-threaded.wasm'),('net',model),('aux',p/'eres2net.onnx'),('vad',p/'silero.onnx'),('a0',p/'f0.wav'),('a1',p/'f1.wav'),('b1',p/'m1.wav')])
assets+='<script>const ORT='+js(d/'ort.wasm.min.js')+',ENGINE='+js(p/'engine.js')+',MODULE="data:text/javascript;charset=utf-8,"+encodeURIComponent('+js(d/'ort-wasm-simd-threaded.mjs').replace('new URL(\\"ort-wasm-simd-threaded.wasm\\",import.meta.url)','new URL(\\"data:application/wasm,\\")')+');'+runtime+'</script>'
if len(sys.argv)>1:
 text=read(p/'app.html').replace('/*STYLE*/',read(p/'style.css')).replace('<!--BUNDLE-->',assets).replace('/*APP*/',read(p/'graph.js')+'\n'+read(p/'app.js')+'\n'+read(p/'report-pdf.js')+'\n'+read(p/'logic.js')).replace('<!--LICENSES-->',html.escape('\n\n'.join(read(p/(x+'.txt')) for x in ['samples','3d','silero','ort','notices'])))
 target=pathlib.Path(sys.argv[1])/'FURU-Voice-Lens.html'
else:
 text='<!doctype html><meta charset="utf-8">'+assets
 target=p/'bench.html'
target.write_bytes(text.encode('utf8'))
print(target.name,target.stat().st_size,hashlib.sha256(target.read_bytes()).hexdigest())