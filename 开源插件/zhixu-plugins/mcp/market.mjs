// MIT, mcy-collab. Trusted host-side adapter, not a new authorization engine.
import '../adapter.mjs'
const {find} = globalThis.Zhixu
const obj=(v)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype
function check(ok,msg='参数无效'){if(!ok)throw new Error(msg)}
const exact=(v,keys)=>obj(v)&&Object.keys(v).every(k=>keys.includes(k))
const external=[
 {id:'external.theater-mcp',name:'文游剧场 MCP',description:'独立文游与角色接戏工具',url:'https://github.com/mcy-collab/theater-mcp',keywords:'文游 剧场 演戏 角色 theater'},
 {id:'external.note-reader-mcp',name:'社媒阅读 MCP',description:'独立公开笔记阅读工具',url:'https://github.com/mcy-collab/note-reader-mcp',keywords:'小红书 微信 公众号 抖音 阅读 note-reader'},
 {id:'external.dieshi-mcp',name:'叠时 MCP',description:'独立长期记忆接口',url:'https://github.com/mcy-collab/dieshi-mcp',keywords:'叠时 记忆 检索 dieshi'}
]
const actionSchema={type:'object',properties:{pluginId:{type:'string',maxLength:80},action:{type:'string',enum:['summary','add','article-digest']},args:{type:'object',additionalProperties:false,properties:{text:{type:'string',maxLength:120},value:{anyOf:[{type:'string',maxLength:32},{type:'integer'}]}}}},required:['pluginId','action','args'],additionalProperties:false}
export const definitions=[
 {name:'market_search',description:'按需发现小机插件。返回公开目录、现有操作和接入限制，不读取个人记录。不自动安装。',inputSchema:{type:'object',properties:{query:{type:'string',maxLength:160},offset:{type:'integer',minimum:0},limit:{type:'integer',minimum:1,maximum:40}},additionalProperties:false},annotations:{readOnlyHint:true,openWorldHint:false}},
 {name:'market_use',description:'请求已安装插件的一个明确操作。每次都需宿主本人确认；仅返回已获批的结果，未获批不读写。',inputSchema:actionSchema,annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false}}
]
const all=find('')
function actions(p){return [p.agentCall?.action,p.ownerApprovedAdd?.action].filter(Boolean)}
function listEntry(p,available){
 return {id:p.id,name:p.name,version:p.version,description:p.description,actions:actions(p),permissions:p.permissions,approval:actions(p).length?'explicit-owner-one-time':null,available:available(p),boundary:['zhixu.skin','zhixu.board'].includes(p.id)?'frontend-only':actions(p).length?'host-approved':'owner-ui-only'}
}
export function searchMarket(input={},available=()=>false){
 check(exact(input,['query','offset','limit']))
 const {query='',offset=0,limit=12}=input
 check(typeof query==='string'&&query.length<=160&&Number.isInteger(offset)&&offset>=0&&offset<=40&&Number.isInteger(limit)&&limit>=1&&limit<=40)
 const q=query.trim(), requested=q.toLowerCase()
 const items=(q?find(q):all).map(p=>listEntry(p,available))
 // Exact ID must always be discoverable, even when the fuzzy host search does not match.
 const single=all.find(p=>p.id===q)
 if(single&&!items.some(x=>x.id===single.id))items.unshift(listEntry(single,available))
 for(const p of external)if(!q||[p.id,p.name,p.keywords].join(' ').toLowerCase().includes(requested)||p.keywords.split(' ').some(k=>requested.includes(k)))
  items.push({id:p.id,name:p.name,description:p.description,url:p.url,actions:[],available:false,boundary:'external-mcp-separate-connection'})
 return {total:items.length,offset,limit,nextOffset:offset+limit<items.length?offset+limit:null,items:items.slice(offset,offset+limit)}
}
function validateUse(req){
 check(exact(req,['pluginId','action','args'])&&Object.keys(req).length===3)
 const p=all.find(x=>x.id===req.pluginId)
 check(p&&actions(p).includes(req.action),'该插件无此模型操作；请使用原宿主界面或单独连接外部 MCP。')
 check(obj(req.args))
 if(req.action==='add'){
  check(exact(req.args,['text','value'])&&Object.keys(req.args).length===2&&typeof req.args.text==='string'&&req.args.text.length<=120&&(typeof req.args.value==='string'&&req.args.value.length<=32||Number.isSafeInteger(req.args.value)))
 }else check(Object.keys(req.args).length===0)
 return p
}
// The callback belongs to the trusted UI. Never expose an approve/ticket tool.
export function createMarketTools({model,owner,confirm,available=()=>false}={}){
 let busy=false
 return {
  async call(name,args={},signal){
   if(name==='market_search')return searchMarket(args,available)
   check(name==='market_use','未知工具')
   const p=validateUse(args)
   check(model&&owner&&typeof confirm==='function'&&available(p),'此宿主未开启此项或未提供可信审批界面；未读取或改写记录。')
   check(!busy,'已有一项待批，请先处理。')
   check(!signal?.aborted,'请求已取消')
   busy=true
   let ticket=null,consumed=false
   try{
    const proposal=model.propose(args);ticket=owner.ticket()
    check(ticket,'审批票据不存在')
    // Only exact, normalized action data and public permissions reach the owner.
    const yes=await confirm(structuredClone(proposal),signal)
    if(yes!==true||signal?.aborted){try{owner.decide(ticket,false)}catch{}consumed=true;return {status:'not_approved',changed:false}}
    const result=owner.decide(ticket,true);consumed=true
    return {status:'completed',pluginId:p.id,action:args.action,result}
   }finally{
    if(ticket&&!consumed)try{owner.decide(ticket,false)}catch{}
    busy=false
   }
  }
 }
}
