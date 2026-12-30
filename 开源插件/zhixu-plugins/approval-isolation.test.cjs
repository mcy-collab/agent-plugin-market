const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto')
require('./host.js')
const id='zhixu.todo', sreq={pluginId:id,action:'summary',args:{}}, wreq=text=>({pluginId:id,action:'add',args:{text,value:''}})
function make(api=Zhixu){let v=null;const storage={getItem:()=>v,setItem:(_,x)=>{v=x}},h=api.create(storage);h.install(api.bundle(id),true);h.add(id,'虚构-纸雕展','');return {h,storage}}
function deny(fn){assert.throws(fn,/未批准或已失效/)}
function p(h,session,req=sreq){return h.propose(req,session).token}
function txt(h){return JSON.stringify(h.rows(id))}
test('甲乙交错两次：独立摘要均可批准一次，不因仅提案改变对方票据',()=>{
 for(const [one,two]of [['甲','乙'],['乙','甲']]){
  const {h}=make(),a=p(h,one),b=p(h,two)
  assert.equal(h.approve(a,one,true).length,1)
  assert.equal(h.approve(b,two,true).length,1)
  deny(()=>h.approve(a,one,true));deny(()=>h.approve(b,two,true))
 }
})
test('同一会话新提案替换旧票，另一会话有效',()=>{
 const {h}=make(),a=p(h,'A'),b=p(h,'B'),a2=p(h,'A')
 deny(()=>h.approve(a,'A',true))
 assert.equal(h.approve(a2,'A',true).length,1)
 assert.equal(h.approve(b,'B',true).length,1)
})
test('跨会话错误批准消耗目标票且不影响乙的真实票；拒绝也不串',()=>{
 const {h}=make(),a=p(h,'A',wreq('假写甲')),b=p(h,'B')
 deny(()=>h.approve(a,'B',true));deny(()=>h.approve(a,'A',true))
 assert.equal(h.approve(b,'B',true).length,1);assert.doesNotMatch(txt(h),/假写甲/)
 const a2=p(h,'A'),b2=p(h,'B')
 deny(()=>h.approve(a2,'A',false));assert.equal(h.approve(b2,'B',true).length,1)
})
test('两张写入提案并存；首写成功后保留旧安全边界，第二张旧票拒绝，重提后独立批准',()=>{
 for(const [one,two]of [['A','B'],['B','A']]){
  const {h}=make(),a=p(h,one,wreq('假写甲')),b=p(h,two,wreq('假写乙'))
  assert.deepEqual(h.approve(a,one,true),{saved:true})
  deny(()=>h.approve(b,two,true));assert.doesNotMatch(txt(h),/假写乙/)
  const b2=p(h,two,wreq('假写乙'));assert.deepEqual(h.approve(b2,two,true),{saved:true})
  assert.equal(h.rows(id).length,3);deny(()=>h.approve(a,one,true));deny(()=>h.approve(b2,two,true))
 }
})
test('时钟61秒：两个过期票均拒绝写入，提案Prune释放容量',()=>{
 const {h}=make(),a=p(h,'A',wreq('假写甲')),b=p(h,'B',wreq('假写乙')),now=Date.now
 try{Date.now=()=>now()+61000;const c=p(h,'C');deny(()=>h.approve(a,'A',true));deny(()=>h.approve(b,'B',true));assert.equal(h.approve(c,'C',true).length,1)}
 finally{Date.now=now}
 assert.equal(h.rows(id).length,1)
})
test('限额拒绝而非静默覆盖：32会话，满时旧票仍可批准',()=>{
 const {h}=make(),tokens=Array.from({length:32},(_,n)=>p(h,'s'+n))
 assert.throws(()=>p(h,'extra'),/待审批会话已满/)
 assert.equal(h.approve(tokens[0],'s0',true).length,1)
 const y=p(h,'extra');assert.equal(h.approve(y,'extra',true).length,1)
 assert.equal(h.approve(tokens[31],'s31',true).length,1)
})
test('撤权、主动取消、写入、更新、卸载与回滚继续使所有旧票失效',()=>{
 for(const action of [h=>h.revoke(),h=>h.cancel(),h=>h.add(id,'虚构新写',''),h=>h.remove(id),h=>{h.remove(id);h.install(Zhixu.bundle(id,'1.0.0'),true)},h=>h.close()]){
  const {h}=make(),a=p(h,'A',wreq('假写甲')),b=p(h,'B',wreq('假写乙'));action(h)
  deny(()=>h.approve(a,'A',true));deny(()=>h.approve(b,'B',true))
 }
 let {h}=make();h.remove(id);h.install(Zhixu.bundle(id,'1.0.0'),true)
 let a=p(h,'A'),b=p(h,'B');h.install(Zhixu.bundle(id),true);deny(()=>h.approve(a,'A',true));deny(()=>h.approve(b,'B',true))
 a=p(h,'A');b=p(h,'B');h.remove(id,true);deny(()=>h.approve(a,'A',true));deny(()=>h.approve(b,'B',true));assert.equal(h.state().apps[id].version,'1.0.0')
})
test('另一宿主真实存储变化使待审批票拒绝（模拟共享存储）',()=>{
 const {h,storage}=make(),other=Zhixu.create(storage),a=p(h,'A'),b=p(h,'B')
 other.add(id,'虚构 另一宿主先写','')
 for(const [t,x]of [[a,'A'],[b,'B']])assert.throws(()=>h.approve(t,x,true),/另一窗口/)
})
test('适配器会话切换、账号变换仍强制撤销原票，不把后台待票带到新会话',async()=>{
 let session='main',scope='fake-owner',auth=true
 const {connect}=await import('./adapter.mjs'),{h,storage}=make();h.close()
 const {model,owner}=connect({storage,sessionId:()=>session,ownerScope:()=>scope,ownerAuthenticated:()=>auth})
 model.propose(sreq);const a=owner.ticket()
 session='b'.repeat(32);model.propose(sreq);const b=owner.ticket()
 assert.throws(()=>owner.decide(a,true));assert.equal(owner.decide(b,true).length,1)
 session='main';model.propose(sreq);const again=owner.ticket();scope='different';assert.throws(()=>owner.decide(again,true))
})
test('候选 offline.html 精确内嵌脚本入口：CSP匹配，从内嵌宿主执行双会话验证',()=>{
 const html=fs.readFileSync('offline.html','utf8'),all=html.match(/<script>([\s\S]*?)<\/script>/)[1],
 hash=crypto.createHash('sha256').update(all).digest('base64')
 assert.ok(html.includes('script-src \'sha256-'+hash+'\''))
 const ctx=vm.createContext({structuredClone,TextEncoder,TextDecoder,URL,crypto:crypto.webcrypto,performance})
 const source=all.slice(0,all.lastIndexOf('})(globalThis)')+15)
 vm.runInContext(source,ctx)
 assert.equal(vm.runInContext(`
 let raw=null; const h=Zhixu.create({getItem:()=>raw,setItem:(_,v)=>raw=v}),id='zhixu.todo'
 h.install(Zhixu.bundle(id),true); h.add(id,'虚构 内嵌入口','')
 const req={pluginId:id,action:'summary',args:{}}
 const a=h.propose(req,'A'),b=h.propose(req,'B')
 h.approve(a.token,'A',true).length+h.approve(b.token,'B',true).length`,ctx),2)
})
test('文章单次提要与普通提案依然不泄露；换文章、撤权使既有待票失效',()=>{
 const {h}=make(),reader='zhixu.reader';h.install(Zhixu.bundle(reader),true)
 const req={pluginId:reader,action:'article-digest',args:{}}
 h.stageArticle({platform:'微信公众号',title:'虚构标题甲',text:'虚构第一段。'})
 const a=p(h,'A',req),b=p(h,'B')
 deny(()=>h.approve(a,'B',true));assert.equal(h.approve(b,'B',true).length,1)
 const again=()=>p(h,'A',req);assert.throws(again,/重新选择/)
 h.stageArticle({platform:'微信公众号',title:'虚构标题乙',text:'虚构第二段。'})
 const a2=again(), b2=p(h,'B')
 h.stageArticle({platform:'小红书',title:'虚构新标题',text:'仅新资料。'})
 deny(()=>h.approve(a2,'A',true));deny(()=>h.approve(b2,'B',true))
 const final=again();assert.equal(h.approve(final,'A',true).title,'虚构新标题')
 deny(()=>h.approve(final,'A',true))
})
