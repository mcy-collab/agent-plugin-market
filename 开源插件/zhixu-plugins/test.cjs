const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
require('./host.js')
const {create,find,bundle,tools}=Zhixu
const id=k=>'zhixu.'+k, todo=id('todo'), reader=id('reader')
function mock(){
 let v=null
 return {getItem(){return v},setItem(k,x){v=x}}
}
const add=(m,k,v)=>m.install(bundle(id(k),v),true)
const request={pluginId:todo,action:'summary',args:{}}
const snapshot=fs.readFileSync('examples/snapshot.json','utf8')
for(const m of find())test(m.name+' 双版本安装、降级、卸载',()=>{
 const h=create(mock())
 for(const version of ['1.0.0','1.1.0']){
  const body=fs.readFileSync('packages/'+m.id+'-'+version+'.json','utf8')
  assert.throws(()=>h.install(body,false))
  h.install(body,true)
  for(const size of JSON.parse(body).sizes){
   h.slot(size,m.id)
   const c=h.card(m.id,size)
   assert.equal(c?.size??null,m.id===id('activity')?null:size)
  }
 }
 h.remove(m.id,true)
 assert.equal(h.state().slots.L,null)
 h.remove(m.id);assert.throws(()=>h.rows(m.id))
})
test('官方目录语句、无匹配、拒绝隐式安装',()=>{
 const h=create(mock())
 assert.equal(find('帮我拉一个待办插件')[0].id,todo)
 assert.equal(find('拉插件').length,37)
 assert.equal(find('不存在的软件').length,0)
 assert.equal(find('我想要读微信公众号')[0].id,reader)
 assert.deepEqual(h.state().apps,{})
})
test('逐字核准，未知 ID、重复键、扩大权限、脚本与混淆尾部拒绝',()=>{
 const h=create(mock()),good=bundle(todo)
 for(const text of [good.replace('todo','unknown'),good.replace('{','{"id":"zhixu.todo",'),good.replace('own.records.readwrite','admin'),good.replace('{','{"exec":"run",'),good+' ',good.replace('1.1.0','2.0.0'),'{','a'.repeat(5000)])assert.throws(()=>h.install(text,true))
 assert.deepEqual(h.state().apps,{})
})
test('日用功能与简报按安装范围读取，更新后不丢记录',()=>{
 const h=create(mock())
 for(const k of ['todo','agenda','progress','brief','study','memo','habit','countdown','focus','commute','weather','collect'])add(h,k)
 h.add(todo,'测试');h.add(id('progress'),'项目',10);h.add(id('progress'),'项目',70)
 assert.equal(h.rows(id('progress')).length,1)
 h.add(id('agenda'),'会议','2030-01-01T09:00')
 h.add(id('agenda'),'早会','2030-01-01T08:00')
 assert.match(h.rows(id('agenda'))[0],/早会/)
 h.add(id('study'),'外语',15);h.add(id('study'),'阅读',20)
 assert.match(h.card(id('study'),'S').lines[0],/35/)
 h.add(id('memo'),'文字');h.add(id('habit'),'运动');assert.throws(()=>h.add(id('habit'),'运动'))
 h.add(id('focus'),'阅读',15);assert.match(h.rows(id('focus'))[0],/秒/)
 h.add(id('countdown'),'目标','2030-01-01');assert.match(h.rows(id('countdown'))[0],/天/)
 h.add(id('commute'),'路线',20);assert.match(h.rows(id('commute'))[0],/预计/)
 h.add(id('weather'),'示例',-5);assert.match(h.rows(id('weather'))[0],/-5°C/)
 h.add(id('collect'),'摘录','示例房间');assert.match(h.rows(id('collect'))[0],/待确认/)
 assert.throws(()=>h.propose({...request,pluginId:id('collect')},'x'))
 assert.equal(h.rows(id('brief'))[0],'未完待办 1')
 h.remove(todo);assert.equal(h.rows(id('brief'))[0],'未完待办 0')
 add(h,'todo');assert.equal(h.rows(todo).length,1)
 for(const mode of ['工作','学习','日常'])h.layout(mode)
 assert.equal(h.state().slots.L,id('brief'))
})
test('错误输入、模板欠缺与存储失败保留原状态',()=>{
 const store=mock(),h=create(store);add(h,'progress')
 const old=store.getItem()
 assert.throws(()=>h.add(id('progress'),'项目',101))
 assert.throws(()=>h.layout('工作'))
 store.setItem=()=>{throw Error()}
 assert.throws(()=>h.add(id('progress'),'项目',30))
 assert.equal(store.getItem(),old);assert.equal(h.rows(id('progress')).length,0)
})
test('重新打开、不同存储与过时窗口',()=>{
 const store=mock(),a=create(store);add(a,'todo');a.add(todo,'示例')
 const b=create(store);assert.equal(b.rows(todo).length,1)
 assert.throws(()=>create(mock()).rows(todo));b.edit(todo,0,true)
 assert.throws(()=>a.add(todo,'不覆盖'));assert.match(b.rows(todo)[0],/完成/)
 b.close();assert.throws(()=>b.rows(todo))
})
test('AI 仅提案，拒绝、过期、越权参数、跨会话、重放、重装与变更后失效',()=>{
 const h=create(mock());add(h,'todo')
 for(let i=0;i<12;i++)h.add(todo,'示例'+i)
 const ask=()=>h.propose(request,'s').token
 for(const r of [{...request,args:{url:'x'}},{...request,action:'write'},{...request,session:'x'}])assert.throws(()=>h.propose(r,'s'))
 let t=ask();assert.equal(h.approve(t,'s',true).length,10);assert.throws(()=>h.approve(t,'s',true))
 for(const [session,yes]of [['z',true],['s',false]]){t=ask();assert.throws(()=>h.approve(t,session,yes));assert.throws(()=>h.approve(t,'s',true))}
 t=ask();h.remove(todo);add(h,'todo');assert.throws(()=>h.approve(t,'s',true))
 t=ask();h.revoke();assert.throws(()=>h.approve(t,'s',true))
 t=ask();const now=Date.now
 try{Date.now=()=>now()+61000;assert.throws(()=>h.approve(t,'s',true))}finally{Date.now=now}
})
test('工作动态空时隐藏，退出清空',()=>{
 const h=create(mock()),k=id('activity');add(h,'activity')
 assert.equal(h.card(k,'M'),null);h.active(['任务']);assert.deepEqual(h.card(k,'M').lines,['任务']);h.revoke();assert.equal(h.card(k,'M'),null)
})
test('三站单独开关，MCP 参数映射和撤权丢弃（模拟传输）',async()=>{
 const h=create(mock());add(h,'reader')
 const links=['https://www.xiaohongshu.com/explore/example','https://mp.weixin.qq.com/s/example','https://v.douyin.com/example/']
 for(const [i,t] of tools.entries()){
  const input=i<3?links[i]:[snapshot]
  await assert.rejects(h.reader(t,input))
  h.grant(t,true)
  const call=async(name,args)=>({name,args})
  const res=await h.reader(t,input,call)
  assert.equal(res.name,t)
  assert.deepEqual(Object.keys(res.args),[['url'],['url'],['share'],['snapshot'],['snapshots']][i])
  if(i<3){
   await assert.rejects(h.reader(t,links[(i+1)%3],call))
   await assert.rejects(h.reader(t,'https://localhost/a',call))
   await assert.rejects(h.reader(t,input))
  }else assert.equal((await h.reader(t,input))[0].样本条数,1)
  const job=h.reader(t,input,call);h.grant(t,false);await assert.rejects(job)
 }
 h.grant(tools[0],true);h.remove(reader);add(h,'reader');assert.deepEqual(h.state().grants,[])
})
test('适配器隔离模型与用户、切换会话与账号撤权、旧票据不批新提案',async()=>{
 const {connect}=await import('./adapter.mjs')
 let session='main',auth=true,scope='demo'
 const {owner,model}=connect({storage:mock(),ownerScope:()=>scope,ownerAuthenticated:()=>auth,sessionId:()=>session})
 assert.deepEqual(Object.keys(model),['search','propose'])
 owner.install(bundle(todo),true)
 assert.equal(model.propose(request).token,undefined)
 const first=owner.ticket()
 model.propose(request);assert.throws(()=>owner.decide(first,true))
 session='a'.repeat(32);assert.throws(()=>owner.decide(owner.ticket(),true))
 model.propose(request);auth=false;assert.throws(()=>owner.ticket())
 auth=true;scope='other';assert.throws(()=>owner.state())
 scope='demo';owner.close();assert.throws(()=>model.search('待办'))
})
test('固定 GitHub 路径，模拟成功、离线、重定向、扩权和超长响应',async t=>{
 const {repositoryClient}=await import('./sync.mjs')
 const cache=fs.mkdtempSync('./.test-cache-')
 t.after(()=>fs.rmSync(cache,{force:true,recursive:true}))
 let mode='ok'
 const opts={repository:'example/plugins',commit:'a'.repeat(40),cache,transport:async(url,options)=>{
  assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error')
  assert.ok(url.startsWith('https://raw.githubusercontent.com/example/plugins/'+'a'.repeat(40)+'/'))
  if(mode==='offline')throw Error('断网')
  return new Response(mode==='ok'?fs.readFileSync(url.endsWith('catalog.json')?'catalog.json':'packages/zhixu.todo-1.1.0.json'):mode==='oversized'?'x'.repeat(50000):'{"exec":true}',{status:mode==='redirect'?302:200})
 }}
 assert.throws(()=>repositoryClient({...opts,commit:'main'}))
 assert.throws(()=>repositoryClient({...opts,repository:'../evil'}))
 const repo=repositoryClient(opts)
 assert.equal((await repo.search('待办')).source,'bundled')
 await repo.refresh()
 assert.equal(await repo.download(todo,'1.1.0'),bundle(todo))
 for(mode of ['offline','redirect','oversized','malicious']){
  await assert.rejects(repo.refresh())
  await assert.rejects(repo.download(todo,'1.1.0'))
  assert.equal((await repo.search('待办')).source,'verified-cache')
 }
})
test('AI 写入需先核准每个字段，改写返回对象不影响实际批准内容',()=>{
 const h=create(mock())
 for(const [k,value]of Object.entries({todo:'',agenda:'2030-01-01T09:00',countdown:'2030-01-01',study:30,progress:50,memo:''})){
  add(h,k)
  const r={pluginId:id(k),action:'add',args:{text:'原始',value}}
  const p=h.propose(r,'main')
  r.args.text='已改';p.args.text='已改'
  assert.equal(h.rows(id(k)).length,0)
  assert.deepEqual(h.approve(p.token,'main',true),{saved:true})
  assert.match(h.rows(id(k))[0],/原始/)
  assert.throws(()=>h.approve(p.token,'main',true))
  assert.throws(()=>h.propose({...r,args:{...r.args,command:'x'}},'main'))
 }
 add(h,'collect')
 assert.throws(()=>h.propose({pluginId:id('collect'),action:'add',args:{text:'x',value:'y'}},'main'))
})
