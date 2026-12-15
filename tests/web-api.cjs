const {chromium}=require(process.env.PW || 'playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{const b=await chromium.launch({headless:true})
try{
 const p=await b.newPage({viewport:{width:1440,height:980}}),errors=[],calls=[],requests=[],url=process.argv[2],origin=new URL(url).origin
 const check='voice-lens-dummy-noncredential'
 p.on('pageerror',err=>{errors.push(err.message.slice(0,150));console.log('page error')})
 p.on('console',e=>{if(e.type()==='error')assert(!e.text().includes(check))})
 const sample={comparison:'音質の比較',rows:Array.from({length:11},()=>({a:'基準の分析',b:'比較の分析'}))}
 const keys=['excerpt','articulation','tempo','intonation','dynamics','tone','breath','hesitation','impression','environment','confidence']
 const data={comparison:sample.comparison}
 for(const side of ['a','b'])data[side]=Object.fromEntries(keys.map((key,i)=>[key,sample.rows[i][side]]))
 let http=401
 await p.context().route('https://api.openai.com/**',async r=>{
  const req=r.request(),path=new URL(req.url()).pathname
  assert.equal(new URL(req.url()).search,'');assert(!req.url().includes(check))
  calls.push(path)
  assert.equal(req.headers().authorization,'Bearer '+check)
  assert.equal(req.headers().referer,undefined)
  if(path==='/v1/models/gpt-6.3-astra'){
   assert.equal(req.method(),'GET')
   return r.fulfill({status:http,json:{id:'gpt-6.3-astra'}})
  }
  assert.equal(path,'/v1/responses')
  if(http===503)return r.fulfill({status:503,json:{error:{message:check}}})
  const payload=req.postDataJSON()
  assert(!JSON.stringify(payload).includes(check))
  assert.equal(payload.model,'gpt-6.3-astra');assert.equal(payload.store,false)
  assert.equal(payload.input[0].content.filter(v=>v.type==='input_audio'&&v.audio_url.startsWith('data:audio/wav;base64,')).length,2)
  return r.fulfill({json:{model:payload.model,status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(data)}]}],usage:{input_tokens:880,output_tokens:878}}})
 })
 p.on('request',r=>{if(r.url().startsWith('http')&&new URL(r.url()).origin!==origin&&!r.url().startsWith('https://api.openai.com/'))requests.push(r.url().split('?')[0])})
 await p.goto(url,{timeout:120000})
 await p.waitForSelector('#demo')
 for(const width of [1440,375,320]){
  await p.setViewportSize({width,height:930});await p.waitForTimeout(330)
  assert(await p.isChecked('#stress'));assert.equal(await p.locator('#useAstra').count(),0);assert.match(await p.innerText('#run'),/API設定/)
  assert(!await p.isVisible('#mcpGuide'));assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await p.screenshot({path:'home'+width+'.png'})
  await p.click('#api');await p.waitForSelector('#secret')
  assert(await p.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
  await p.screenshot({path:'api'+width+'.png'});await p.click('#close')
 }
 assert.equal(calls.length,0)
 await p.setViewportSize({width:1440,height:930})
 await p.click('#demo');await p.click('#same');await p.waitForSelector('#name1')
 await p.click('#run')
 assert.equal(calls.length,0);assert(!await p.isVisible('#results'))
 assert.match(await p.innerText('#sendInfo'),/OpenAI.*API利用料/)
 await p.waitForSelector('#secret')
 for(const code of [401,403,404,429,200]){
  http=code;await p.fill('#secret',check);await p.click('#check')
  if(code===200){await p.waitForSelector('#apiMask');break}
  await p.waitForFunction(c=>document.querySelector('#response').textContent.includes(String(c)),code)
  assert.equal(await p.inputValue('#secret'),'')
 }
 assert.match(await p.innerText('#run'),/解析を開始/);assert(!await p.isVisible('#secret'))
 console.log('API controls OK',calls.length)
 if(!process.argv.includes('--controls')){
  http=503
  await p.click('#run')
  await p.waitForFunction(()=>['COMPLETE','PARTIAL','ERROR'].includes(document.querySelector('#mode').textContent),null,{timeout:240000})
  assert.equal(await p.innerText('#mode'),'ERROR')
  assert(!await p.isVisible('#results'));assert(!await p.isVisible('#saveAtScore'))
  assert(!await p.innerText('body').then(s=>s.includes(check)))
  console.log('failed Astra response blocked verdict')
  http=200;await p.click('#run')
  await p.waitForFunction(()=>['COMPLETE','PARTIAL','ERROR'].includes(document.querySelector('#mode').textContent),null,{timeout:240000})
  console.log(await p.innerText('#mode'),await p.innerText('#notice'),calls)
  assert.equal(await p.innerText('#mode'),'COMPLETE')
  assert.equal(calls.filter(x=>x==='/v1/responses').length,2)
  assert.equal(await p.locator('.speechOptions input:checked').count(),2)
  assert.equal(await p.locator('#report .compare').count(),11)
  assert.equal(await p.locator('.exportPanel').count(),1)
  await p.locator('#results').screenshot({path:'result.png'})
  const dl=p.waitForEvent('download');await p.click('#saveAtScore');const bytes=fs.readFileSync(await(await dl).path(),'utf8')
  assert(!bytes.includes(check));assert.equal(JSON.parse(bytes).trials.length,8)
 }
 await p.click('#api');await p.click('#forget');await p.waitForSelector('#secret')
 assert.match(await p.innerText('#run'),/API設定/);assert(!await p.isVisible('#apiMask'))
 await p.fill('#secret',check);await p.click('#check');await p.waitForSelector('#apiMask')
 assert(!await p.evaluate(key=>[document.documentElement.innerHTML,JSON.stringify(localStorage),JSON.stringify(sessionStorage),document.cookie,window.name].some(v=>v.includes(key)),check))
 await p.reload({timeout:120000});await p.waitForSelector('#demo')
 assert(!await p.isVisible('#apiMask'));assert.match(await p.innerText('#run'),/API設定/)
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log('PASS')
}finally{await b.close()}})().catch(e=>{console.error(e.message.slice(0,220),e.stack.split('\n').slice(-2));process.exitCode=1})
