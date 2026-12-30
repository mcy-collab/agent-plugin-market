import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import readline from 'node:readline'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {searchMarket,createMarketTools} from './market.mjs'
import {connect} from '../adapter.mjs'
const here=path.dirname(fileURLToPath(import.meta.url)),server=path.join(here,'server.mjs')
let checks=0
function eq(a,b,label){assert.deepEqual(a,b,label);checks++}
function yes(a,label){assert.ok(a,label);checks++}
function client(extra=[],capabilities={elicitation:{form:{}}}){
 const child=spawn(process.execPath,[server,...extra],{stdio:['pipe','pipe','pipe']})
 const replies=new Map(),requests=[]
 let stderr='',seq=0,hold=false,decision={action:'accept',content:{approved:true}},waiter
 child.stderr.on('data',x=>stderr+=x)
 const closed=new Promise(resolve=>child.once('close',(code,signal)=>resolve({code,signal,stderr})))
 const rl=readline.createInterface({input:child.stdout})
 const send=m=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...m})+'\n')
 rl.on('line',line=>{
  const x=JSON.parse(line)
  if(x.method==='elicitation/create'){
   requests.push(x); if(!hold)send({id:x.id,result:decision})
   waiter?.(x);waiter=null
  }else if(replies.has(x.id)){replies.get(x.id)(x);replies.delete(x.id)}
 })
 function request(method,params={}){
  const id=++seq
  const promise=new Promise(resolve=>replies.set(id,resolve))
  send({id,method,params})
  return {id,promise}
 }
 async function call(name,args={}){const x=await request('tools/call',{name,arguments:args}).promise;assert.ok(x.result,JSON.stringify(x));return x.result}
 async function init(version='2025-11-25'){
  const x=await request('initialize',{protocolVersion:version,capabilities,clientInfo:{name:'independent-test',version:'1'}}).promise
  send({method:'notifications/initialized'})
  return x.result
 }
 return {child,closed,requests,send,request,call,init,setDecision:v=>decision=v,hold:v=>hold=v,
  nextApproval:()=>new Promise(resolve=>waiter=resolve),
  async stop(){child.stdin.end();return closed}}
}
const root=fs.mkdtempSync(path.join(os.tmpdir(),'agent-market-test-'))
const profile=path.join(root,'profile')
const catalog=searchMarket({limit:40});eq(catalog.total,40,'37+3');eq(catalog.items.filter(p=>p.id.startsWith('zhixu.')).length,37)
eq(catalog.items.filter(p=>p.boundary==='frontend-only').length,2)
eq(catalog.items.filter(p=>p.boundary==='external-mcp-separate-connection').length,3)
eq(catalog.items.filter(p=>p.actions.includes('add')).length,6)
eq(catalog.items.filter(p=>p.actions.length>0).length,22)
const all=catalog.items.filter(p=>p.actions.includes('summary')&&!['zhixu.activity'].includes(p.id))
eq(all.length,20)
const write=[
 ['zhixu.todo','合成待办',''],['zhixu.memo','合成便签',''],['zhixu.agenda','合成日程','2027-01-03T10:30'],['zhixu.countdown','合成倒数','2027-01-03'],['zhixu.progress','合成进度',42],['zhixu.study','合成学业',25]
]
const c0=client()
eq((await c0.init()).protocolVersion,'2025-11-25')
const tools=(await c0.request('tools/list').promise).result.tools
eq(tools.map(t=>t.name),['market_search','market_use'])
const list=await c0.call('market_search',{limit:40});eq(list.structuredContent.total,40)
eq(list.structuredContent.items.filter(p=>p.available).length,0)
yes((await c0.call('market_use',{pluginId:'zhixu.todo',action:'summary',args:{}})).isError)
eq(c0.requests.length,0)
eq((await c0.stop()).code,0)
const launch=['--state-dir',profile,'--enable',all.map(p=>p.id).join(','),'--trusted-owner-elicitation']
const c=client(launch);await c.init()
eq((await c.call('market_search',{limit:40})).structuredContent.items.filter(p=>p.available).length,20)
for(const [id,text,value] of write){
 const r=await c.call('market_use',{pluginId:id,action:'add',args:{text,value}})
 eq(r.structuredContent.status,'completed',id);eq(r.structuredContent.result.saved,true)
 const req=c.requests.at(-1);yes(req.params.message.includes(text)&&req.params.message.includes(id));eq(req.params.requestedSchema.properties.approved.default,false)
 yes(!req.params.message.includes('"token"')&&!req.params.message.includes('"ticket"'))
}
for(const p of all){
 const r=await c.call('market_use',{pluginId:p.id,action:'summary',args:{}})
 eq(r.structuredContent.status,'completed',p.id);yes(Array.isArray(r.structuredContent.result))
}
const state=path.join(profile,'records.json'),before=fs.readFileSync(state,'utf8')
c.setDecision({action:'decline'})
eq((await c.call('market_use',{pluginId:'zhixu.memo',action:'add',args:{text:'拒绝样本',value:''}})).structuredContent.status,'not_approved')
eq(fs.readFileSync(state,'utf8'),before)
c.setDecision({action:'accept',content:{approved:'true'}})
eq((await c.call('market_use',{pluginId:'zhixu.memo',action:'add',args:{text:'假批准',value:''}})).structuredContent.status,'not_approved')
eq(fs.readFileSync(state,'utf8'),before)
c.setDecision({action:'accept',content:{approved:true}})
for(const req of [
 {pluginId:'zhixu.ledger',action:'summary',args:{}},
 {pluginId:'zhixu.skin',action:'summary',args:{}},
 {pluginId:'external.theater-mcp',action:'summary',args:{}},
 {pluginId:'zhixu.memo',action:'add',args:{text:'越权',value:'',approved:true}},
 {pluginId:'zhixu.memo',action:'add',args:{text:'越权',value:''},approved:true},
 {pluginId:'zhixu.memo',action:'add',args:{text:'越权',value:'unexpected'}},
 {pluginId:'zhixu.todo',action:'summary',args:{all:true}}
])yes((await c.call('market_use',req)).isError)
eq(fs.readFileSync(state,'utf8'),before)
c.hold(true)
const waiting=c.nextApproval()
const outstanding=c.request('tools/call',{name:'market_use',arguments:{pluginId:'zhixu.memo',action:'add',args:{text:'取消样本',value:''}}})
const approval=await waiting
yes((await c.call('market_use',{pluginId:'zhixu.todo',action:'summary',args:{}})).isError,'concurrent reject')
c.send({method:'notifications/cancelled',params:{requestId:outstanding.id}})
eq((await outstanding.promise).result.structuredContent.status,'not_approved')
c.send({id:approval.id,result:{action:'accept',content:{approved:true}}})
eq(fs.readFileSync(state,'utf8'),before)
c.hold(false)
const good=await c.call('market_use',{pluginId:'zhixu.memo',action:'summary',args:{}})
yes(good.structuredContent.result.includes('合成便签'))
eq(fs.statSync(state).mode&0o777,0o600)
eq((await c.stop()).code,0)
const reopen=client(['--state-dir',profile,'--trusted-owner-elicitation'])
await reopen.init('2025-06-18')
yes((await reopen.call('market_use',{pluginId:'zhixu.memo',action:'summary',args:{}})).structuredContent.result.includes('合成便签'))
eq((await reopen.stop()).code,0)
const noapproval=client(['--state-dir',profile,'--trusted-owner-elicitation'],{})
await noapproval.init()
yes((await noapproval.call('market_use',{pluginId:'zhixu.memo',action:'summary',args:{}})).isError)
eq(noapproval.requests.length,0)
eq((await noapproval.stop()).code,0)
eq(fs.readFileSync(state,'utf8'),before)
const existing=path.join(root,'nonprofile');fs.mkdirSync(existing,{mode:0o700});fs.writeFileSync(path.join(existing,'sample.txt'),'untouched')
const blocked=client(['--state-dir',existing,'--trusted-owner-elicitation'])
eq((await blocked.closed).code,2)
eq(fs.readFileSync(path.join(existing,'sample.txt'),'utf8'),'untouched')
// Embedding a real existing host: selected article and task list remain owner-controlled.
const storage={v:null,getItem(){return this.v},setItem(_,v){this.v=v}}
let room='main'
const bridge=connect({storage,ownerScope:()=> 'fixture',ownerAuthenticated:()=>true,sessionId:()=>room})
bridge.owner.install(globalThis.Zhixu.bundle('zhixu.reader'),true)
bridge.owner.install(globalThis.Zhixu.bundle('zhixu.activity'),true)
bridge.owner.active(['合成任务'])
const embedded=createMarketTools({...bridge,available:p=>['zhixu.reader','zhixu.activity'].includes(p.id),confirm:async p=>true})
eq((await embedded.call('market_use',{pluginId:'zhixu.activity',action:'summary',args:{}})).result,['合成任务'])
bridge.owner.stageArticle({platform:'小红书',title:'合成文章',text:'这是独立测试的原创合成文本。只用于验证选定的文章提要。'})
const digest=await embedded.call('market_use',{pluginId:'zhixu.reader',action:'article-digest',args:{}})
eq(digest.status,'completed');eq(digest.result.title,'合成文章')
await assert.rejects(embedded.call('market_use',{pluginId:'zhixu.reader',action:'article-digest',args:{}}));checks++
const switched=createMarketTools({...bridge,available:()=>true,confirm:async()=>{room='a'.repeat(32);return true}})
await assert.rejects(switched.call('market_use',{pluginId:'zhixu.activity',action:'summary',args:{}}));checks++
bridge.owner.close()
fs.rmSync(root,{recursive:true,force:true})
console.log(JSON.stringify({status:'PASS',assertions:checks,catalog:40,zhixu:37,external:3,standaloneSummary:all.length,approvedAdds:write.length,hostDependent:2,networkCalls:0,realAccounts:0}))
