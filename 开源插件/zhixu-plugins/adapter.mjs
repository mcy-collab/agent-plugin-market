// Import this code only from the reviewed local host build.
import './social.js'
import './daily.js'
import './host.js'
const {create,find,bundle}=globalThis.Zhixu
export function connect({storage,ownerAuthenticated,sessionId,ownerScope,readPublic,readSnapshot}){
 const scope=ownerScope()
 if(typeof scope!=='string'||!scope||ownerAuthenticated()!==true)throw Error('请先登录')
 const host=create(storage)
 let session=null,epoch=0,closed=false
 function reset(){
  host.revoke();pending=null;session=null;epoch++
 }
 function current(){
  const next=sessionId()
  if(closed||ownerAuthenticated()!==true||ownerScope()!==scope||typeof next!=='string'||!/^(main|[a-f0-9]{32})$/.test(next)){
   reset();throw Error('登录或会话已变，请重新打开')
  }
  if(next!==session){reset();session=next}
  return session
 }
 function guard(fn){return (...args)=>{current();return fn(...args)}}
 const model=Object.freeze({
  search:guard(q=>{
   if(typeof q!=='string'||q.length>160)throw Error('请输入简短搜索词')
   return find(q)
  }),
  propose:guard(req=>{
   const {token,...proposal}=host.propose(req,current())
   pending=token
   return proposal
  })
 })
 let pending=null
 const owner=Object.freeze({
  backup:guard(host.backup),restore:guard(host.restore),stageArticle:guard(host.stageArticle),
  async readAndAnalyze(share){
   current();const before=epoch
   const {site,url}=globalThis.ZhixuSocial.link(share)
   const result=await owner.reader(globalThis.Zhixu.tools[site],url)
   current();if(before!==epoch)throw Error('会话已变，已丢弃结果')
   return globalThis.ZhixuSocial.analyze(globalThis.ZhixuSocial.fromMCP(site,result))
  },
  // Owner UI reads its own opaque ticket. Never give it to model code.
  ticket:guard(()=>pending),
  decide:guard((ticket,yes)=>{
   if(!ticket||ticket!==pending)throw Error('提案已更换')
   pending=null
   return host.approve(ticket,current(),yes)
  }),
  state:guard(host.state),install:guard(host.install),remove:guard(host.remove),
  card:guard(host.card),slot:guard(host.slot),layout:guard(host.layout),
  record:guard(host.record),detail:guard(host.detail),advance:guard(host.advance),chooseMenu:guard(host.chooseMenu),
  add:guard(host.add),edit:guard(host.edit),rows:guard(host.rows),
  active:guard(host.active),grant:guard(host.grant),
  reader:guard(async(tool,input)=>{
   const before=epoch
   const call=globalThis.Zhixu.tools.slice(0,3).includes(tool)?readPublic:readSnapshot
   const result=await host.reader(tool,input,call)
   current()
   if(before!==epoch)throw Error('会话已变，已丢弃结果')
   return result
  }),
  reset(){pending=null;reset()},
  close(){closed=true;pending=null;host.close()}
 })
 return {model,owner}
}
