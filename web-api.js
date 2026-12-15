// Only the API worker retains the verified key, until disconnect or page exit.
const call=(()=>{
 function astraWorker(){
 const model='gpt-6.3-astra'
 const api='https://api.openai.com/v1/'
 /* REQUEST_SCHEMA */
 let sessionKey='',epoch=0
 const info=()=>({connected:!!sessionKey,enabled:!!sessionKey,model})
 async function request(path,secret,signal,payload){

  const headers={Authorization:'Bearer '+secret}
  if(payload)headers['Content-Type']='application/json'
  let response
  try{
   response=await fetch(api+path,{method:payload?'POST':'GET',headers,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal,body:payload?JSON.stringify(payload):undefined})
  }catch{
   throw Error(payload?'通信が完了していません。再送前にOpenAIの利用履歴をご確認ください。':'OpenAIに接続できません。通信環境を確認してください。')
  }
  if(!response.ok)throw Error(({
   401:'APIキーを確認してください。',403:'このキーでの操作が許可されていません。',404:'指定したAstraモデルを利用できません。',429:'API利用枠や呼び出し頻度をご確認ください。',400:'音声または分析形式をAPIが受理しませんでした。'
  }[response.status]||'OpenAIへのリクエストが完了しませんでした。')+' HTTP '+response.status)
  try{return await response.json()}catch{throw Error('APIからの応答を読み取れません。')}
 }

 async function processJob(path,data,signal){
  if(path==='check'){
   const secret=data.key||sessionKey
   if(!/^[!-~]{16,500}$/.test(secret))throw Error('APIキーの形式をご確認ください。')
   const id=++epoch
   const result=await request('models/'+model,secret,AbortSignal.timeout(30000))
   if(id!==epoch)throw Error('接続確認を中止しました。')
   if(result?.id!==model)throw Error('指定したモデルを確認できません。')
   sessionKey=secret
   return info()
  }
  if(path!=='listen'||!sessionKey)throw Error('Astraの設定を確認してください。')
  const id=epoch
  const r=await request('responses',sessionKey,AbortSignal.any([signal,AbortSignal.timeout(180000)]),makeRequest(data.clips))
  if(epoch!==id||!(r?.model===model||r?.model?.startsWith(model+'-'))||r.status!=='completed')throw Error('指定モデルの分析が完了しませんでした。')
  let result
  try{result=JSON.parse(r.output.flatMap(o=>o.content||[]).find(x=>x.type==='output_text').text)}catch{}
  const valid=v=>typeof v==='string'&&v.trim()&&!v.includes(sessionKey)
  if(!valid(result?.comparison)||!['a','b'].every(side=>fields.every(k=>valid(result[side]?.[k]))))throw Error('Astraの回答を読み取れません。')
  return {a:result.a,b:result.b,comparison:result.comparison,model:r.model,input:r.usage?.input_tokens,output:r.usage?.output_tokens}
 }
 let active=null
 self.onmessage=async({data:{id,path,data}})=>{
  if(path==='cancel'){active?.abort();return}
  const ctrl=new AbortController()
  active=ctrl
  try{self.postMessage({id,result:await processJob(path,data,ctrl.signal)})}
  catch(err){const message=String(err.message);self.postMessage({id,error:/^(OpenAI|API|接続|Astra|通信|このキー|指定|音声)/.test(message)?message:'API接続を確認してください。'})}
  finally{if(active===ctrl)active=null}
 }
}

 let service=null,sequence=0,pending=null,connected=false
 const info=()=>({enabled:connected,connected,model:'gpt-6.3-astra'})
 function clear(){
  service?.terminate()
  service=null
  connected=false
  pending?.reject(Error('接続を解除しました。'))
  pending=null
  const field=$('#secret')
  if(field)field.value=''
  $('#useAstra').checked=false
  $('#useAstra').onchange?.()
  applyApi(info())
 }
 window.addEventListener('pagehide',clear)
 document.addEventListener('freeze',clear)
 function start(){
  const url=blobJS('('+astraWorker.toString()+')()')
  try{service=new Worker(url)}finally{URL.revokeObjectURL(url)}
  service.onmessage=({data:{id,result,error}})=>{
   if(id!==pending?.id)return
   if(error)pending.reject(Error(error))
   else{
    if(pending.path==='check')connected=true
    pending.resolve(result)
   }
   pending=null
  }
  service.onerror=clear
 }
 return async(path,data={},signal)=>{
  if(path==='status')return info()
  if(path==='disconnect'){clear();return info()}
  if(!isSecureContext||window.top!==window.self)throw Error('API設定は安全な接続で、ページを直接開いてご利用ください。')
  if(pending)throw Error('処理中です。')
  if(path!=='check'&&!(path==='listen'&&connected&&$('#useAstra').checked))throw Error('Astraの設定を確認してください。')
  if(signal?.aborted)throw Error('解析を中止しました。')
  if(!service)start()
  const id=++sequence
  const abort=()=>{if(pending?.id===id)service.postMessage({path:'cancel'})}
  signal?.addEventListener('abort',abort,{once:true})
  try{
   return await new Promise((resolve,reject)=>{
    pending={id,path,resolve,reject}
    service.postMessage({id,path,data})
   })
  }finally{signal?.removeEventListener('abort',abort)}
 }
})()
