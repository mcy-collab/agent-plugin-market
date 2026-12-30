import {connect} from '../adapter.mjs'
const storage={v:null,getItem(){return this.v},setItem(_,value){this.v=value}}
const {model,owner}=connect({
 storage,ownerScope:()=> 'demo',ownerAuthenticated:()=>true,sessionId:()=> 'main'
})
const [m]=model.search('拉一个待办插件')
console.log(m.name,m.version,m.permissions)
// Simulated owner click. Replace with a real confirmation UI.
owner.install(globalThis.Zhixu.bundle(m.id),true)
owner.add(m.id,'给绿植浇水')
console.log(owner.card(m.id,'S'))
const proposal=model.propose({pluginId:m.id,action:'summary',args:{}})
const ticket=owner.ticket()
console.log(proposal.action,proposal.limit)
console.log(owner.decide(ticket,true))
owner.close()
