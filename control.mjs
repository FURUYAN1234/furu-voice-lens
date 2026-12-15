import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
export function mcpControl(){
 let client=null,active=false,starting=false,epoch=null
 const state=()=>({mcpConnected:active,mcpStarting:starting,mcpEpoch:epoch})
 const end=async()=>{const c=client;active=false;epoch=null;client=null;if(c)await c.close().catch(()=>{});return state()}
 async function set(value){
  if(starting)throw Error('MCPの起動中です。')
  if(!value)return end()
  if(active)return state()
  starting=true
  try{
   const {Client}=await import('./mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js')
   const {StdioClientTransport}=await import('./mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/stdio.js')
   const child=new Client({name:'Voice Lens',version:'1.0.0'})
   client=child
   child.onclose=()=>{if(client===child){client=null;active=false;epoch=null}}
   await child.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./mcp/service.mjs',import.meta.url))],stderr:'ignore'}),{timeout:10000})
   const tools=(await child.listTools()).tools.map(x=>x.name)
   if(client!==child||!['voice_lens_status','voice_lens_sample','voice_lens_compare'].every(x=>tools.includes(x)))throw Error()
   epoch=randomUUID();active=true;return state()
  }catch{await end();throw Error('MCPを起動できません。初回は Setup-MCP.cmd を実行してから再度接続してください。')}
  finally{starting=false}
 }
 return {set,state,end}
}