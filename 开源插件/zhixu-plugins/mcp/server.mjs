#!/usr/bin/env node
// Minimal stdio MCP compatibility transport (2025-11-25 / 2025-06-18).
import readline from 'node:readline'
import {randomUUID} from 'node:crypto'
import {definitions,createMarketTools} from './market.mjs'
import {openProfile} from './profile.mjs'
let profile=null,interactive=false,version=null,initialized=false,clientForm=false
let args=process.argv.slice(2),dir=null,enable=[]
try{
 while(args.length){
  const x=args.shift()
  if(x==='--state-dir'&&!dir)dir=args.shift()
  else if(x==='--enable'&&!enable.length)enable=args.shift().split(',').filter(Boolean)
  else if(x==='--trusted-owner-elicitation'&&!interactive)interactive=true
  else throw Error('未知参数')
 }
 if(dir){if(!interactive)throw Error('资料模式必须显式启用可信宿主本人审批');profile=openProfile(dir,enable)}
 else if(enable.length||interactive)throw Error('需要独立 --state-dir')
}catch(e){process.stderr.write('Market MCP 配置错误: '+e.message+'\n');process.exit(2)}
const pending=new Map(),running=new Map()
const send=o=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...o})+'\n')
const result=(id,data)=>send({id,result:data})
const err=(id,code,message)=>send({id,error:{code,message}})
function elicitation(p,signal){
 if(!clientForm||!interactive||signal?.aborted)return Promise.resolve(false)
 const id='owner-'+randomUUID()
 return new Promise(resolve=>{
  const finish=(yes,cancel=false)=>{
   if(!pending.has(id))return
   clearTimeout(timer);signal?.removeEventListener('abort',onAbort);pending.delete(id)
   if(cancel)send({method:'notifications/cancelled',params:{requestId:id,reason:'审批取消或过期'}})
   resolve(yes)
  }
  const onAbort=()=>finish(false,true)
  const timer=setTimeout(()=>finish(false,true),50000)
  pending.set(id,{finish})
  signal?.addEventListener('abort',onAbort,{once:true})
  send({id,method:'elicitation/create',params:{...(version==='2025-11-25'?{mode:'form'}:{}),message:'请本人核对并批准本次操作（60秒内有效）：'+JSON.stringify(p),requestedSchema:{type:'object',properties:{approved:{type:'boolean',title:'仅批准本次操作',default:false}},required:['approved']}}})
 })
}
const market=createMarketTools({model:profile?.model,owner:profile?.owner,confirm:elicitation,available:p=>Boolean(profile&&clientForm&&profile.available(p))})
function object(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)}
function toolResult(x,isError=false){return {content:[{type:'text',text:JSON.stringify(x)}],structuredContent:x,...(isError?{isError:true}:{})}}
async function handle(m){
 if(!object(m)||m.jsonrpc!=='2.0'){err(null,-32600,'Invalid Request');return}
 if(!m.method&&pending.has(m.id)){
  const r=m.result
  const yes=!m.error&&r?.action==='accept'&&object(r.content)&&Object.keys(r.content).length===1&&r.content.approved===true
  pending.get(m.id).finish(yes);return
 }
 const hasId=Object.hasOwn(m,'id')
 if(!hasId){
  if(m.method==='notifications/initialized'&&version)initialized=true
  if(m.method==='notifications/cancelled')running.get(m.params?.requestId)?.abort()
  return
 }
 const id=m.id
 if(typeof id!=='string'&&!Number.isInteger(id)){err(null,-32600,'Invalid request ID');return}
 if(m.method==='initialize'){
  if(version){err(id,-32600,'Already initialized');return}
  const offered=m.params?.protocolVersion
  if(typeof offered!=='string'){err(id,-32602,'Invalid protocolVersion');return}
  version=['2025-11-25','2025-06-18'].includes(offered)?offered:'2025-11-25'
  const e=m.params?.capabilities?.elicitation
  clientForm=object(e)&&(object(e.form)||!Object.hasOwn(e,'form')&&!Object.hasOwn(e,'url'))
  result(id,{protocolVersion:version,capabilities:{tools:{}},serverInfo:{name:'agent-plugin-market',version:'1.0.0-mcp-test.1'},instructions:'先 market_search 按需发现；只有可信客户端本人审批并启用独立资料时才可调用实际操作。'});return
 }
 if(m.method==='ping'){result(id,{});return}
 if(!initialized){err(id,-32002,'Server not initialized');return}
 if(m.method==='tools/list'){result(id,{tools:definitions});return}
 if(m.method!=='tools/call'){err(id,-32601,'Method not found');return}
 if(!object(m.params)||typeof m.params.name!=='string'||!definitions.some(t=>t.name===m.params.name)||running.has(id)){err(id,-32602,'Invalid tool call');return}
 const controller=new AbortController();running.set(id,controller)
 try{const v=await market.call(m.params.name,m.params.arguments===undefined?{}:m.params.arguments,controller.signal);result(id,toolResult(v))}
 catch(e){result(id,toolResult({status:'blocked',message:String(e.message).slice(0,300)},true))}
 finally{running.delete(id)}
}
const rl=readline.createInterface({input:process.stdin,crlfDelay:Infinity})
rl.on('line',line=>{
 if(Buffer.byteLength(line)>1048576){err(null,-32600,'Message too large');return}
 let m;try{m=JSON.parse(line)}catch{err(null,-32700,'Parse error');return}
 handle(m).catch(()=>err(m?.id??null,-32603,'Internal error'))
})
function close(){for(const c of running.values())c.abort();for(const p of pending.values())p.finish(false);profile?.close()}
rl.on('close',close)
process.on('SIGTERM',()=>{close();process.exit(0)})
process.on('SIGINT',()=>{close();process.exit(0)})
