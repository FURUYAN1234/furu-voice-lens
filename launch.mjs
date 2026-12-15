import {createHash} from 'node:crypto'
import {readFile,writeFile,stat,copyFile,mkdir,lstat} from 'node:fs/promises'
import {dirname,join,resolve} from 'node:path'
import {createServer} from 'node:net'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import {createInterface} from 'node:readline/promises'
const root=dirname(fileURLToPath(import.meta.url)), verb=process.argv[2], app='FURU Voice Lens'
const sha=b=>createHash('sha256').update(b).digest('hex')
const id=sha(root).slice(0,24), cache=join(tmpdir(),'voice-lens-'+id+'.json')
const names=['LICENSE','samples.txt','FURU-Voice-Lens.html','server.mjs','launch.mjs','package.json','NodeSetup.cmd','Setup.cmd','Start.cmd','Start-Voice-Lens.cmd','start_app.bat','Update.cmd','VoiceLens-Guide.pdf','VoiceLens-API.pdf','furu-voice-lens-skill.zip','control.mjs','Setup-MCP.cmd','mcp/service.mjs','mcp/package.json','mcp/package-lock.json','skills/furu-voice-lens/SKILL.md','skills/furu-voice-lens/agents/openai.yaml']
async function verify(folder){
 const m=JSON.parse(await readFile(join(folder,'manifest.json'),'utf8'))
 if(m.name!==app||!/^\d+\.\d+\.\d+$/.test(m.version))throw Error('Invalid Voice Lens package')
 for(const name of names){
 const p=join(folder,name)
 let dir=folder
 for(const part of name.split('/').slice(0,-1)){
  dir=join(dir,part)
  if(!(await lstat(dir)).isDirectory())throw Error('Invalid folder: '+part)
 }
 if(!(await lstat(p)).isFile()||sha(await readFile(p))!==m.files[name])throw Error('File check failed: '+name)
 }
 if(JSON.parse(await readFile(join(folder,'package.json'))).version!==m.version)throw Error('Wrong version')
 return m
}
async function running(){
 try{
 const x=JSON.parse(await readFile(cache,'utf8'))
 if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(x.origin))return null
 const res=await fetch(x.origin+'/version',{signal:AbortSignal.timeout(1200),redirect:'error'})
 const j=await res.json()
 if(j.app===app&&j.id===id&&j.version===x.version)return x
 }catch{}
 return null
}
async function single(){
 const name='\\\\.\\pipe\\FuruVoiceLens-'+id
 for(let n=0;n<160;n++){
  const lock=createServer(socket=>socket.destroy())
  const ok=await new Promise((res,rej)=>lock.once('error',e=>e.code==='EADDRINUSE'?res(false):rej(e)).listen(name,()=>res(true)))
  if(ok)return lock
  await new Promise(r=>setTimeout(r,150))
 }
 throw Error('Another launch is in progress')
}
async function perform(){
 const current=await verify(root)
 console.log(app+' v'+current.version+' file check OK')
 if(verb==='--check')return
 const lock=await single()
 try{
 const existing=await running()
 if(verb==='--update'||verb==='--inspect'){
 const folder=resolve(process.argv[3]||join(root,'update'))
 if(!await stat(join(folder,'manifest.json')).catch(()=>false)){
 console.log('No local update. Extract the next trusted Voice Lens release into the update folder.');return
 }
 const next=await verify(folder)
 const version=s=>s.split('.').reduce((v,n)=>v*100000+Number(n),0)
 if(version(next.version)<=version(current.version)){console.log('No newer version.');return}
 console.log('New version '+next.version+' from '+folder)
 if(verb==='--inspect')return
 if(existing)throw Error('Stop the running Voice Lens server first (Ctrl+C).')
 const rl=createInterface({input:process.stdin,output:process.stdout})
 const yes=await rl.question('Install only if you trust this release. Continue? [Y/N] ');rl.close()
 if(yes.trim().toLowerCase()!=='y'){console.log('Cancelled.');return}
 const backup=join(root,'backup-'+current.version+'-'+Date.now());await mkdir(backup)
 const move=async(a,b)=>{for(const n of [...names,'manifest.json']){await mkdir(dirname(join(b,n)),{recursive:true});await copyFile(join(a,n),join(b,n))}}
 await move(root,backup);await verify(backup)
 try{await move(folder,root);await verify(root)}catch(e){await move(backup,root);await verify(root);throw e}
 console.log('Updated. Previous version: '+backup);return
 }
 let origin
 if(existing){if(existing.version!==current.version)throw Error('Stop the earlier Voice Lens version first.');origin=existing.origin;console.log('Reusing this installation')}
 else{
 const {start}=await import('./server.mjs')
 const service=await start(null,{app,id,version:current.version})
 origin=service.origin
 try{await writeFile(cache,JSON.stringify({origin,version:current.version}),{mode:0o600})}catch{await service.close();throw Error('Unable to save local launcher status')}
 }
 console.log('Voice Lens: '+origin)
 if(!existing)console.log('Ctrl+C to exit')
 if(!process.argv.includes('--no-open'))spawn(join(process.env.SystemRoot,'System32','rundll32.exe'),['url.dll,FileProtocolHandler',origin],{windowsHide:true,stdio:'ignore'}).unref()
 }finally{lock.close()}
}
perform().catch(e=>{console.error(e.message);process.exitCode=1})