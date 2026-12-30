// Trusted application code. Catalogs never supply handlers.
(function(root){
'use strict'
if(typeof module==='object'&&module.exports){require('./daily.js');require('./social.js')}
const daily=root.ZhixuDaily,social=root.ZhixuSocial
const tools=['fetch_xiaohongshu_note','fetch_wechat_article','read_douyin_share','read_douyin_snapshot','compare_douyin_snapshots']
const labels=['小红书笔记','微信公众号正文','抖音公开分享','读抖音快照','对比抖音快照']
const definitions=[
 ['todo','待办','记下要做的事，点一下勾销','清单 提醒我 要做 买菜 事务 todo'],
 ['agenda','日程','按本地时间排列约会与会议','日历 安排 会议 行程 明天'],
 ['progress','任务进度','记录项目完成百分比','进度 项目 任务 到哪了'],
 ['brief','每日简报','汇总已安装的待办、今日日程与进度，只在此页计算','日报 早报 今天 简报'],
 ['weather','天气手记','手填地点与气温，保留观测记录，无实时预报','天气 气温 温度 下雨'],
 ['memo','便签','随手写一句，保留记录','笔记 随手记 备忘'],
 ['focus','专注','倒计时，关页回来按结束时间续算','番茄 计时 专心'],
 ['habit','习惯','按本地日期打卡，同一天只计一次','打卡 喝水 运动'],
 ['countdown','倒计时','显示离目标日期还有几天','纪念日 还有几天 倒数'],
 ['study','学业','记录科目与学习分钟数，累计时长','学习 课程 学时'],
 ['commute','通勤','按手填路线与耗时估算从现在出发的到达时间，不取定位','上班 下班 路线 多久 到达'],
 ['collect','收录草稿','手动输入房间别名和节选，只留在此浏览器，不投递、不读聊天','记忆 收录 保存片段 房间'],
 ['activity','AI 工作动态','仅显示宿主提供的当前活动任务，有任务才上卡','动态 小机 工作'],
 ['reader','外部阅读','三站公开链接需宿主连接。主动导出的快照可本地摘要及对比','小红书 微信 公众号 抖音 分享 快照'],
 ['skin','夜色','独立深色主题，卸载恢复浅色','皮肤 主题 深色 夜间'],
 ['board','专业看板','单独展开三个固定槽位的完整内容','看板 专业版 大屏']
]
const copy=structuredClone, json=JSON.stringify
function check(v,msg='请求无效，请重新打开详情'){if(!v)throw Error(msg)}
const manifests=definitions.map(([key,name,description,keywords])=>({
 id:'zhixu.'+key,manifestVersion:1,version:'1.1.0',name,description,keywords,
 ownerApprovedAdd:['todo','agenda','memo','countdown','study','progress'].includes(key)?{
  action:'add',approval:'explicit-owner-one-time',input:{text:'1..120',value:({agenda:'YYYY-MM-DDTHH:mm',countdown:'YYYY-MM-DD',study:'minutes 1..1440',progress:'integer 0..100'})[key]||'empty string'}
 }:null,
 defaultEnabled:false,distribution:{kind:'declarative',containsExecutable:false},
 permissions:({reader:tools,brief:['todo.read','agenda.read','progress.read'],activity:['host.activeTasks.read'],skin:['ui.theme'],board:['ui.expandSlots']})[key]||['own.records.readwrite'],
 sizes:['skin','board'].includes(key)?[]:['S','M','L'],
 agentCall:['reader','skin','board','collect'].includes(key)?null:{action:'summary',approval:'explicit-owner-one-time',maxResults:10,input:{}}
}))
manifests.push(...daily.manifests)
const originalReader=manifests.find(m=>m.id==='zhixu.reader')
const readerIndex=manifests.indexOf(originalReader)
manifests[readerIndex]={...originalReader,agentCall:{action:'article-digest',approval:'explicit-owner-one-time',maxResults:1,input:{}},optionalPermissions:['article.digest.once','knowledge.add.once','content.add.once'],version:'1.2.0',name:'社媒阅读与分析',description:'抖音、小红书、公众号公开链接用本机启动器。粘贴正文或导出快照，提要、核查提示与多篇对比。',keywords:originalReader.keywords+' 社媒 一键分析 一键阅读 外部阅读 视频号 微博 快手 哔哩哔哩 知乎 文案 分析 爆款 提要 社交媒体'}
const byId=new Map(manifests.map(m=>[m.id,m]))
function meta(id){const m=byId.get(id);check(m);return m}
function versions(id){
 const m=meta(id)
 return m.version==='1.2.0'?['1.0.0','1.1.0','1.2.0']:['1.0.0','1.1.0']
}
function bundle(id,v=meta(id).version){
 check(versions(id).includes(v))
 const m=id==='zhixu.reader'&&v!=='1.2.0'?originalReader:meta(id)
 return json({...m,version:v,sizes:v==='1.0.0'?m.sizes.slice(0,2):m.sizes})
}
function find(q=''){
 const query=q.toLowerCase().replace(/拉一个|帮我|插件|拉取|我想要|装一个|找一个|拉|安装|[ ，。？]/g,'')
 return copy(manifests.map(m=>[m,Math.max(0,...[m.name,m.id.slice(6),...m.keywords.split(' ')].map(k=>query.includes(k)?k.length:k.includes(query)?1:0))]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]))
}
function day(t=Date.now()){const d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function create(storage){
 const key='zhixu.market.local.v1'
 const read=()=>storage.getItem(key)
 let raw=read(),s=raw===null?{apps:{},data:{},slots:{S:null,M:null,L:null},grants:[],rev:0}:JSON.parse(raw)
 check(s?.apps&&s.data&&s.slots&&Array.isArray(s.grants)&&Number.isSafeInteger(s.rev),'记录异常，请保留原存储并恢复备份')
 for(const [id,a] of Object.entries(s.apps))bundle(id,a.version)
 let staged=null,generation=0,tasks=[],pending=new Map(),alive=true
 function fresh(){check(alive&&read()===raw,'另一窗口有修改或已退出，请刷新后重试')}
 function save(fn){
  fresh()
  const next=copy(s);fn(next);next.rev++
  const encoded=json(next)
  try{storage.setItem(key,encoded)}catch{throw Error('保存失败，原记录保留，请检查存储空间后重试')}
  raw=encoded;s=next;pending.clear();staged=null
 }
 function installed(id){fresh();meta(id);check(s.apps[id],'请先安装');return s.apps[id]}
 function slot(size,id){
  check(['S','M','L'].includes(size))
  if(id)check(JSON.parse(bundle(id,installed(id).version)).sizes.includes(size),'请升级后再选这个尺寸')
  save(n=>n.slots[size]=id||null)
 }
 function layout(mode){
  const plan=new Map([['学习',['countdown','study','agenda']],['工作',['commute','todo','progress']],['日常',['weather','habit','brief']],['下厨',['menu','shopping','pantry']],['旅行',['worldtime','packing','journey']],['创作',['content','script','performance']],['读书',['shelf','flash','knowledge']]]).get(mode)
  check(plan)
  const ids=plan.map(k=>'zhixu.'+k)
  const missing=ids.filter((id,i)=>!s.apps[id]||!JSON.parse(bundle(id,s.apps[id].version)).sizes.includes('SML'[i]))
  check(!missing.length,'请先安装或更新 '+missing.map(k=>meta(k).name).join('、')+'，原布局已保留')
  save(n=>ids.forEach((id,i)=>n.slots['SML'[i]]=id))
 }
 function install(bytes,consent){
  check(consent===true,'未授权，保持原状')
  check(typeof bytes==='string'&&bytes.length<4096)
  const {id,version}=JSON.parse(bytes)
  check(bytes===bundle(id,version),'包与宿主核准版本不符，请重新获取')
  const prev=s.apps[id]?.version
  check(!prev||prev<version,'版本无变化或需要使用回滚')
  save(n=>{
   n.apps[id]={version,prev:prev||null};n.data[id]??=[]
   if(id==='zhixu.reader')n.grants=[]
   if(!prev&&!meta(id).privateCard&&id!=='zhixu.collect'){const k=JSON.parse(bytes).sizes.find(k=>!n.slots[k]);if(k)n.slots[k]=id}
  })
 }
 function remove(id,rollback=false){
  const a=installed(id)
  if(rollback)check(versions(id).includes(a.prev)&&a.prev<a.version)
  save(n=>{
   if(rollback)n.apps[id]={version:a.prev,prev:null}
   else delete n.apps[id]
   for(const k of Object.keys(n.slots))if(n.slots[k]===id&&(!rollback||!JSON.parse(bundle(id,a.prev)).sizes.includes(k)))n.slots[k]=null
   if(id==='zhixu.reader')n.grants=[]
  })
  if(id==='zhixu.activity')tasks=[]
 }
 function validateEntry(id,text='',value=''){
  installed(id);const kind=id.slice(6)
  check(!meta(id).fields&&meta(id).permissions[0]==='own.records.readwrite')
  check(typeof text==='string'&&text.trim()&&text.length<=120&&!/[\p{Cc}\p{Cf}]/u.test(text),'请填写 1 至 120 字')
  text=text.trim()
  if(['commute','focus','progress','study','weather'].includes(kind)){
   const [lo,hi]=({commute:[1,1440],focus:[1,180],progress:[0,100],study:[1,1440],weather:[-100,70]})[kind]
   check(/^-?\d+$/.test(value)&&+value>=lo&&+value<=hi,'请输入整数 '+lo+' 至 '+hi)
   value=+value
  }else if(['agenda','countdown'].includes(kind)){
   check(typeof value==='string'&&value.length===(kind==='agenda'?16:10)&&/^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value.slice(0,10)).toISOString().startsWith(value.slice(0,10)),'请选有效日期')
  }else if(kind==='collect'){
   check(typeof value==='string'&&value.trim()&&value.length<=48,'请填目标房间别名')
  }else value=''
  return {text,value}
 }
 function add(id,title='',input=''){
  const {text,value}=validateEntry(id,title,input),kind=id.slice(6)
  const at=Date.now()
  save(n=>{
   let rows=n.data[id]
   if(kind==='habit')check(!rows.some(r=>r.text===text&&day(r.at)===day()),'今天已打卡')
   if(kind==='progress')rows=n.data[id]=rows.filter(r=>r.text!==text)
   if(kind==='focus')rows.length=0
   rows.unshift({text,value,at,done:false})
   if(kind==='agenda')rows.sort((a,b)=>a.value.localeCompare(b.value))
  })
 }
 function edit(id,index,toggle=false){
  installed(id);check(Number.isInteger(index)&&s.data[id][index])
  save(n=>{const rows=n.data[id];if(toggle){check(id==='zhixu.todo');rows[index].done=!rows[index].done}else rows.splice(index,1)})
 }
 function record(id,obj,index=null){
  installed(id);check(meta(id).fields)
  const k=id.slice(6)
  save(n=>{
   const records=n.data[id]
   if(index===null){
    check(records.length<500,'单个插件最多保留 500 条，请先整理旧记录。')
    records.unshift(daily.record(k,obj))
   }else{
    check(Number.isInteger(index)&&records[index])
    records[index]=daily.record(k,obj,records[index])
   }
   daily.sort(k,records)
  })
 }
 function detail(id){
  installed(id);check(meta(id).fields)
  return copy(daily.detail(id.slice(6),s.data[id]))
 }
 function advance(id,index,secondary=false){
  installed(id);check(meta(id).fields&&Number.isInteger(index)&&s.data[id][index])
  save(n=>{daily.act(id.slice(6),n.data[id][index],secondary);daily.sort(id.slice(6),n.data[id])})
 }
 function chooseMenu(exclude='',allowPantry=false,previous=''){
  installed('zhixu.menu')
  check(typeof exclude==='string'&&exclude.length<=200&&typeof previous==='string')
  if(allowPantry===true)installed('zhixu.pantry')
  const pantry=allowPantry===true?s.data['zhixu.pantry'].map(({title,qty,date})=>({title,qty,date})):null
  return copy(daily.menu(s.data['zhixu.menu'],exclude,pantry,previous))
 }
 function rows(id){
  installed(id)
  const kind=id.slice(6),data=s.data[id]
  if(meta(id).fields)return daily.list(kind,data)
  if(kind==='brief'){
   const use=k=>s.apps['zhixu.'+k]?s.data['zhixu.'+k]:[]
   return ['未完待办 '+use('todo').filter(x=>!x.done).length,'今日日程 '+use('agenda').filter(x=>x.value.startsWith(day())).length,'进行中项目 '+use('progress').filter(x=>x.value<100).length]
  }
  if(kind==='reader')return ['已开启 '+s.grants.length+' / 5 项']
  if(kind==='activity')return [...tasks]
  return data.map(({text,value,done,at})=>{
   switch(kind){
    case 'commute':return text+' · '+value+' 分钟，预计 '+new Date(Date.now()+value*60000).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
    case 'collect':return '待确认 · '+value+' · '+text
    case 'todo':return (done?'已完成 · ':'待办 · ')+text
    case 'agenda':return value.replace('T',' ')+' '+text
    case 'progress':return text+' '+value+'%'
    case 'focus':return text+' · '+(at+value*60000>Date.now()?Math.ceil((at+value*60000-Date.now())/1000)+' 秒':'已结束')
    case 'countdown':return text+' · '+((Date.parse(value)-Date.parse(day()))/86400000)+' 天'
    case 'habit':return day(at)+' ✓ '+text
    case 'study':return text+' '+value+' 分钟'
    case 'weather':return day(at)+' '+text+' '+value+'°C'
    default:return text
   }
  })
 }
 function card(id,size){
  check(JSON.parse(bundle(id,installed(id).version)).sizes.includes(size))
  const lines=rows(id)
  if(id==='zhixu.activity'&&!lines.length)return null
  if(meta(id).fields){
   const x={summary:daily.summary(id.slice(6),s.data[id])}
   if(!['worldtime','flash','content','script','journey','parcel','course','pets','shelf','knowledge','borrow','subscription','warranty','chores'].includes(id.slice(6))||!lines.length)lines.unshift(x.summary)
  }
  if(id==='zhixu.study')lines.unshift('累计 '+s.data[id].reduce((a,b)=>a+b.value,0)+' 分钟')
  return {id,size,title:meta(id).name,lines:lines.slice(0,{S:1,M:3,L:10}[size])}
 }
 function recordsOnly(id){
  installed(id)
  check(meta(id).permissions[0]==='own.records.readwrite','此插件不包含可备份的本地记录')
 }
 function backup(id){
  recordsOnly(id)
  return json({schema:'zhixu-records-v1',plugin:id,rows:s.data[id]})
 }
 function restore(id,rawText,yes=false){
  recordsOnly(id)
  check(typeof rawText==='string'&&rawText.length<=5000000,'备份文件太大')
  let doc
  try{doc=JSON.parse(rawText)}catch{throw Error('无法读取备份，请使用导出的原始 JSON 文件')}
  check(doc?.schema==='zhixu-records-v1'&&doc.plugin===id&&Array.isArray(doc.rows)&&Object.keys(doc).length===3&&doc.rows.length<=5000,'备份与插件不匹配或格式不对')
  check(!s.data[id].length,'本机已有记录，未覆盖。请在没有记录的同一插件内恢复。')
  const k=id.slice(6)
  if(meta(id).fields)check(doc.rows.length<=500,'超过插件的单次记录上限')
  const validated=doc.rows.map(row=>{
   check(row&&Object.getPrototypeOf(row)===Object.prototype&&typeof row.done==='boolean','备份有无效记录')
   if(meta(id).fields){
    const keys=[...meta(id).fields.map(f=>f.name),'done','turn','next','last'].sort()
    check(json(Object.keys(row).sort())===json(keys),'备份中含未登记字段')
    check(Number.isSafeInteger(row.turn)&&row.turn>=0&&row.turn<1000000&&typeof row.next==='string'&&/^\d{4}-\d\d-\d\d$/.test(row.next)&&Number.isFinite(Date.parse(row.next))&&typeof row.last==='string'&&(!row.last||/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(row.last)),'记录状态有误')
    const normalized=daily.record(k,daily.input(k,row),row)
    check(keys.every(field=>normalized[field]===row[field]),'备份字段不匹配')
    return normalized
   }
   const v=validateEntry(id,row.text,row.value)
   check(v.text===row.text&&v.value===row.value&&Object.keys(row).length===4&&Number.isSafeInteger(row.at)&&row.at>0&&row.at<8640000000000000,'备份内容不匹配')
   return {...v,done:row.done,at:row.at}
  })
  if(yes===true)save(n=>{n.data[id]=validated})
  return {name:meta(id).name,count:validated.length}
 }
 function stageArticle(doc){
  check(installed('zhixu.reader').version==='1.2.0','请先更新社媒阅读')
  check(doc&&typeof doc.text==='string'&&doc.text.trim(),'请先选择一篇带正文的资料')
  const a=social.analyze(doc)
  const output={platform:a.doc.platform,title:a.doc.title,summary:a.summary,keywords:a.keywords,verify:a.verify}
  pending.clear();staged={output,expires:Date.now()+60000,start:performance.now()}
  return copy(output)
 }
 function propose(req,session){
  check(typeof session==='string'&&session&&req&&Object.keys(req).sort().join()==='action,args,pluginId')
  const {pluginId:id,action,args}=req,a=installed(id),m=JSON.parse(bundle(id,a.version))
  check(args&&Object.getPrototypeOf(args)===Object.prototype)
  let checked={}
  if(action==='add'){
   check(m.ownerApprovedAdd&&Object.keys(args).sort().join()==='text,value'&&typeof args.text==='string')
   check(['string','number'].includes(typeof args.value))
   if(m.ownerApprovedAdd.input.value==='empty string')check(args.value==='')
   checked=validateEntry(id,args.text,args.value)
  }else if(action==='article-digest'){
   check(m.agentCall?.action===action&&Object.keys(args).length===0&&staged&&Date.now()<staged.expires&&performance.now()-staged.start<60000,'请本人重新选择本次可用的文章')
  }else check(m.agentCall?.action==='summary'&&action==='summary'&&Object.keys(args).length===0)
  const token=crypto.randomUUID(),expires=Date.now()+60000
  // New proposals replace only their own session; global invalidation on
  // data writes, revocation, selection changes, and closure stays unchanged.
  // Expired entries are pruned; never silently evict another session's ticket.
  for(const [key,p] of pending){
   if(p.session===session||p.expires<=Date.now()||performance.now()-p.start>=60000)pending.delete(key)
  }
  check(pending.size<32,'待审批会话已满，请先处理或等待过期后重试')
  pending.set(token,{id,session,expires,start:performance.now(),action,checked,digest:action==='article-digest'?staged.output:null})
  staged=null
  if(action==='article-digest')return {token,session,expires,id,version:a.version,action,args:{},scope:'仅本次选定的提要、标题、关键词与待核对原句',permissions:['article.digest.once'],limit:1}
  return {token,session,expires,id,version:a.version,action,args:copy(checked),scope:'本地插件',permissions:copy(m.permissions),limit:action==='add'?1:10}
 }
 function approve(token,session,yes){
  const p=pending.get(token);pending.delete(token)
  check(yes===true&&p&&p.session===session&&p.expires>Date.now()&&performance.now()-p.start<60000,'未批准或已失效，请重新提案')
  installed(p.id)
  if(p.action==='article-digest')return p.digest
  if(p.action==='add'){
   add(p.id,p.checked.text,p.checked.value)
   return {saved:true}
  }
  return rows(p.id).slice(0,10)
 }
 function grant(tool,on){
  installed('zhixu.reader');check(tools.includes(tool)&&typeof on==='boolean')
  save(n=>{n.grants=n.grants.filter(x=>x!==tool);if(on)n.grants.push(tool)})
 }
 async function reader(tool,input,call){
  installed('zhixu.reader');check(s.grants.includes(tool),'请先开启这一项权限')
  const i=tools.indexOf(tool),rev=s.rev,gen=generation
  check(i>=0)
  let args
  if(i<3){
   check(typeof input==='string'&&input.length<=4096&&!/[\s\\]/.test(input)&&/^https:\/\/[a-z0-9.]+\//.test(input),'请粘贴 HTTPS 公开链接')
   check(social.link(input).site===i,'请检查平台和链接')
   const url=new URL(input)
   check([['www.xiaohongshu.com','m.xiaohongshu.com','xhslink.com','xiaohongshu.com'],['mp.weixin.qq.com'],['www.douyin.com','v.douyin.com','douyin.com','m.douyin.com','www.iesdouyin.com']][i].includes(url.hostname)&&url.pathname!=='/'&&!url.hash&&!url.username&&!url.password&&!url.port,'请检查平台和链接')
   args=i===2?{share:input}:{url:input}
   check(call,'当前未连接公开阅读服务，链接未发送')
  }else{
   check(Array.isArray(input)&&input.length>0&&input.length<=(i===3?1:5),'请选择 1 至 5 份快照，单读只选一份')
   const summaries=input.map(str=>{
    check(typeof str==='string'&&new TextEncoder().encode(str).length<=180000)
    const x=JSON.parse(str)
    check(x?.schema==='douyin-visible-v1'&&typeof x.url==='string'&&/^https:\/\/(www\.)?douyin\.com\/(user|video|note)\/[\w-]+/.test(x.url)&&(x.works===undefined||Array.isArray(x.works)),'请选择有效的抖音可见快照')
    const sample=x.url.includes('/user/')?(x.works||[]).slice(0,50):[x]
    const likes=sample.map(r=>r?.metrics?.likes).filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0).sort((a,b)=>a-b)
    const middle=Math.floor(likes.length/2)
    return {样本条数:sample.length,已知点赞数样本:likes.length,点赞中位数:likes.length?(likes[middle]+likes[Math.floor((likes.length-1)/2)])/2:null,标题:sample.slice(0,5).map(r=>String(r?.title||r?.text||'无标题').slice(0,80))}
   })
   if(!call)return summaries
   args=i===3?{snapshot:input[0]}:{snapshots:input}
  }
  const result=await call(tool,args)
  fresh();check(gen===generation&&s.rev===rev,'权限或状态已变，结果已丢弃')
  return result
 }
 return {find,layout,backup,restore,stageArticle,record,detail,advance,chooseMenu,install,remove,slot,add,edit,rows,card,grant,reader,propose,approve,
  state(){fresh();return copy({apps:s.apps,slots:s.slots,grants:s.grants})},
  active(list){installed('zhixu.activity');check(Array.isArray(list)&&list.every(t=>typeof t==='string'&&t.length<=120));tasks=list.slice(0,10);pending.clear()},
  cancel(){pending.clear();staged=null},revoke(){pending.clear();staged=null;tasks=[];generation++},close(){alive=false;staged=null;pending.clear();tasks=[]}}
}
root.Zhixu={create,find,bundle,versions,tools:copy(tools),labels:copy(labels)}
})(globalThis)
