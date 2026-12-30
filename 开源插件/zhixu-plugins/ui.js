'use strict'
const $=s=>document.querySelector(s),dlg=$('dialog'),detail=$('#detail'),query=$('#query')
let market,only=false,timer,reading
function el(parent,tag,text,cls){
 const node=document.createElement(tag);node.textContent=text??'';if(cls)node.className=cls;parent.append(node);return node
}
function notify(msg){
 if(dlg.open){clearTimeout(timer);$('#warn').textContent=msg;timer=setTimeout(()=>$('#warn').textContent='',4200);return}
 clearTimeout(timer);$('#status').textContent=msg
 timer=setTimeout(()=>$('#status').textContent='',4500)
}
function button(parent,label,fn,main){
 const b=el(parent,'button',label,main?'primary':'')
 b.onclick=async()=>{try{await fn()}catch(e){notify(e.message)}}
 return b
}
const groups={
 '基础':['todo','agenda','progress','brief','weather','memo','focus','habit','countdown','study','commute'],
 '创作':['reader'],'界面':['board','skin','activity','collect']
}
function groupOf(m){
 return m.group||Object.keys(groups).find(g=>groups[g].includes(m.id.slice(6)))||'基础'
}
let group='全部'
function filters(){
 const panel=$('#filters')
 panel.replaceChildren()
 for(const g of ['全部','基础','创作','居家','账务','学习','出行','界面']){
  button(panel,g,()=>{group=g;render()},g===group)
 }
 const spot=$('#spotlight')
 spot.replaceChildren()
 const box=el(spot,'div')
 el(box,'small','本机分析　/　无需模型')
 el(box,'h3','读一篇，找重点')
 el(box,'p','抖音 · 小红书 · 微信公众号')
 button(spot,'社媒阅读',()=>openPlugin('zhixu.reader'),true)
 spot.hidden=!!query.value||only||group!=='全部'
}
function dailyEditor(id,m){
 const data=market.detail(id),k=id.slice(6)
 const box=el(detail,'section',null,'daily')
 el(box,'h3',data.summary,'totals')
 if(m.privateCard)el(box,'small','不会自动放到首页，不向模型开放摘要。')
 if(data.extra.length){
  const ds=el(box,'details')
  el(ds,'summary',k==='ledger'?'查看各月分类合计':'查看分平台复盘')
  for(const line of data.extra)el(ds,'p',line)
 }
 if(k==='menu'){
  const recipe=el(box,'section',null,'roll'),filter=el(recipe,'input')
  filter.placeholder='不想吃的食材（逗号隔开）';filter.maxLength=200
  const result=el(recipe,'div');let last=''
  function draw(stock){
   const item=market.chooseMenu(filter.value,stock,last);last=item.title
   result.replaceChildren();el(result,'h3',item.title);el(result,'p',item.needs+' · '+item.method)
   el(result,'small','符合条件 '+item.total+' 道 · '+(stock?'本次按库存名称筛选':'未读取库存'))
  }
  button(recipe,'随机抽一道',()=>draw(false),true)
  button(recipe,'本次允许按库存抽',()=>{if(!market.state().apps['zhixu.pantry'])throw Error('请先安装食材库存并录入食材，或直接随机抽取');draw(true)})
  el(recipe,'p','没有自选菜谱时使用 6 道示例。按名称匹配有余量且标注日期未过的食材，不判断实际新鲜度、份量或过敏原。')
 }
 if(k==='performance')el(box,'p','只有四项都填才计入互动统计。一次曝光可能产生多次互动，不代表独立用户。')
 if(k==='script')el(box,'p','忽略空白和标点，按输入语速估算，不生成音频。')
 const form=el(box,'section',null,'entry'),controls={}
 let editing=null,commit
 const heading=el(form,'h4','新增记录')
 const grid=el(form,'div',null,'fieldgrid')
 for(const f of m.fields){
  const label=el(grid,'label',f.label,f.type==='textarea'?'across':'')
  const control=el(label,f.type==='textarea'?'textarea':f.type==='select'?'select':'input')
  control.ariaLabel=f.label;control.autocomplete='off'
  if(f.type==='select')for(const opt of f.values)el(control,'option',opt).value=opt
  else if(f.type==='text'||f.type==='textarea'){control.maxLength=f.max;control.placeholder=f.optional?'选填':'必填'}
  else if(f.type==='money'){control.inputMode='decimal';control.placeholder='0.00'}
  else if(f.type==='integer'){control.type='number';control.min=f.min;control.max=f.max;control.value=f.initial}
  else{
   control.type=f.type
   control.value=f.type==='date'?ZhixuDaily.day():f.type==='datetime-local'?ZhixuDaily.now():''
  }
  controls[f.name]=control
 }
 const refresh=()=>{render();openPlugin(id)}
 commit=button(form,'保存记录',()=>{
  const fields=Object.fromEntries(Object.entries(controls).map(([name,control])=>[name,control.value]))
  market.record(id,fields,editing);refresh();notify(editing===null?'已保存':'已更新')
 },true)
 const cancel=button(form,'取消编辑',()=>openPlugin(id));cancel.hidden=true
 if(!data.records.length){el(box,'p','还没有记录，填写上面的内容即可开始。');return}
 const search=el(box,'input');search.placeholder='搜索本插件记录';search.type='search';search.ariaLabel=search.placeholder
 const list=el(box,'div',null,'records')
 const renderRows=()=>{
  list.replaceChildren()
  const terms=search.value.trim().toLowerCase().split(/\s+/)
  const filtered=data.records.filter(r=>{
   const hay=[r.line,r.body,...Object.values(r.input)].join(' ').toLowerCase()
   return terms.every(t=>hay.includes(t))
  })
  if(!filtered.length)el(list,'p','没有符合的记录，请换个关键词。')
  for(const item of filtered){
   const row=el(list,'section',null,'record')
   el(row,'b',item.line)
   if(item.body){
    const more=el(row,'details')
    el(more,'summary',k==='flash'?'翻看答案':'查看详情')
    el(more,'pre',item.body)
   }
   if(item.action)button(row,item.action,()=>{market.advance(id,item.index);refresh()})
   if(item.secondary)button(row,item.secondary,()=>{market.advance(id,item.index,true);refresh()})
   button(row,'编辑',()=>{
    editing=item.index;heading.textContent='修改记录'
    for(const [name,control] of Object.entries(controls))control.value=item.input[name]
    commit.textContent='保存修改';cancel.hidden=false
    form.scrollIntoView({block:'nearest'});controls.title.focus()
   })
   button(row,'移除',()=>{
    if(row.querySelector('.deleteCheck'))return
    const ok=el(row,'div','仅删除这一条记录？','deleteCheck')
    button(ok,'保留',()=>ok.remove());button(ok,'确认删除',()=>{market.edit(id,item.index);refresh()})
   })
  }
 }
 search.oninput=renderRows;renderRows()
}

function render(){
 const {apps}=market.state()
 document.body.classList.toggle('dark',!!apps['zhixu.skin'])
 filters()
 const tabs=$('#tabs'),list=$('#list')
 tabs.replaceChildren();list.replaceChildren()
 for(const [v,label] of [[false,'全部插件'],[true,'已安装 · '+Object.keys(apps).length]])button(tabs,label,()=>{only=v;render()},only===v)
 button(tabs,'我的卡片 ↓',()=>$('#layouts').scrollIntoView())
 for(const m of market.find(query.value)){
  const a=apps[m.id]
  if(only&&!a||group!=='全部'&&groupOf(m)!==group)continue
  const item=el(list,'article'),box=el(item,'div')
  el(box,'b',m.name);el(box,'small','　'+groupOf(m)+' · v'+(a?.version||m.version)+(a&&a.version!==m.version?' · 可更新':''))
  el(box,'p',m.description)
  button(item,a?'打开':'查看',()=>openPlugin(m.id),!!a)
 }
 if(!list.children.length){el(list,'p','没有匹配的插件。');button(list,'清除筛选',()=>{only=false;group='全部';query.value='';render()})}
 slots()
}
function slots(){
 const s=market.state(),panel=$('#slots')
 panel.replaceChildren()
 for(const [size,id] of Object.entries(s.slots)){
  const card=id&&market.card(id,size)
  const section=el(panel,'section',null,'slot')
  el(section,'b',size+'　')
  const select=el(section,'select');select.ariaLabel=size+' 卡片'
  el(select,'option','选择卡片').value=''
  for(const [key,a] of Object.entries(s.apps)){
   const m=JSON.parse(Zhixu.bundle(key,a.version))
   if(m.sizes.includes(size))el(select,'option',m.name).value=key
  }
  select.value=id||''
  select.onchange=()=>{try{market.slot(size,select.value);slots()}catch(e){notify(e.message)}}
  if(card){
   const lines=s.apps['zhixu.board']?market.rows(id):card.lines
   for(const line of lines.length?lines:['暂无记录'])el(section,'div',line)
   button(section,'打开'+card.title,()=>openPlugin(id))
  }else el(section,'small',id?'暂无活动任务':'装好后可以在这里换卡')
 }
}
const permissions={'own.records.readwrite':'仅在本浏览器读写本插件记录','todo.read':'读取待办','agenda.read':'读取日程','progress.read':'读取任务进度','host.activeTasks.read':'读取宿主当前任务标题（演示未连接）','ui.theme':'更改外观','ui.expandSlots':'展开已选卡片内容'}
function backupPanel(id){
 const section=el(detail,'details',null,'backup')
 el(section,'summary','备份和恢复本插件记录')
 el(section,'p','备份为明文文件，只含本插件记录。请妥善保管。恢复只写入空插件，不带安装、权限或账号。')
 button(section,'导出本地记录',()=>{
  const file=new Blob([market.backup(id)],{type:'application/json'})
  const url=URL.createObjectURL(file),a=document.createElement('a')
  a.href=url;a.download=id+'-'+ZhixuDaily.day()+'.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
 })
 const picker=el(section,'input')
 picker.type='file';picker.accept='.json';picker.ariaLabel='选择本插件备份'
 const preview=el(section,'div')
 picker.onchange=async()=>{
  const f=picker.files[0]
  preview.replaceChildren()
  if(!f)return
  try{
   if(f.size>16000000)throw Error('备份文件过大，请重新选择')
   const text=await f.text()
   if(!section.isConnected||picker.files[0]!==f)return
   const info=market.restore(id,text)
   el(preview,'p','将恢复「'+info.name+'」的 '+info.count+' 条记录。请只用自己的备份。')
   button(preview,'确认恢复',()=>{
    market.restore(id,text,true);render();openPlugin(id);notify('恢复完成')
   },true)
   button(preview,'取消恢复',()=>{preview.replaceChildren();picker.value=''})
  }catch(e){notify(e.message)}
 }
}
function stageToLibrary(doc,box,k){
 const destination='zhixu.'+k
 const rendered=ZhixuSocial.analyze(doc)
 const target=JSON.parse(Zhixu.bundle(destination))
 if(!market.state().apps[destination])throw Error('请先从目录安装「'+target.name+'」，资料没有写入。')
 box.replaceChildren()
 el(box,'h4','本次存入「'+target.name+'」 · 可先改内容')
 const title=el(box,'input')
 title.maxLength=80;title.ariaLabel='收录标题'
 title.value=(doc.title||doc.text.split('\n')[0]).slice(0,80)
 const excerpt=el(box,'textarea')
 excerpt.ariaLabel='收录提要';excerpt.maxLength=600
 excerpt.value=rendered.summary.join('\n').slice(0,600)
 let time
 if(k==='content'){
  time=el(box,'input');time.type='datetime-local';time.value=ZhixuDaily.now();time.ariaLabel='计划时间'
 }
 el(box,'p','只保存上面的内容和平台名「'+doc.platform+'」，不带作者、链接或账号信息字段。请检查提要内的文字。')
 button(box,'确认存入'+target.name,()=>{
  const values=k==='content'?{title:title.value,note:excerpt.value,platform:doc.platform,status:'灵感',start:time.value}:
   {title:title.value,body:excerpt.value,tags:doc.platform,source:'手动收录 · '+doc.platform}
  market.record(destination,values)
  render();box.replaceChildren();el(box,'p','已写入「'+target.name+'」，只保留在本机。')
 },true)
 button(box,'取消收录',()=>box.remove())
}
function openPlugin(id,bytes){
 const a=market.state().apps[id],m=JSON.parse(bytes||Zhixu.bundle(id,a?.version))
 reading?.dispose();reading=null
 dlg.classList.toggle('wide',!!a&&(id==='zhixu.reader'||!!m.fields))
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
 detail.replaceChildren();$('#warn').textContent=''
 el(detail,'h2',m.name+' · '+m.version)
 el(detail,'p',m.description)
 el(detail,'small','权限 · '+m.permissions.map(k=>permissions[k]||Zhixu.labels[Zhixu.tools.indexOf(k)]).join('、'))
 if(m.optionalPermissions?.includes('article.digest.once'))el(detail,'p','可选 · 预览并确认后，单次提供文章提要，或收进已安装的知识库、转成选题。离线演示不外发。')
 if(m.optionalPermissions?.includes('pantry.names.once'))el(detail,'p','可选权限 · 只有点「本次允许按库存抽」才用食材名和有效库存筛选一次。')
 if(m.sizes.length)el(detail,'p','卡片尺寸　'+m.sizes.join(' / '))
 if(!a||bytes){
  if(id==='zhixu.reader')el(detail,'p','安装后五项仍关闭。公开链接需联网，离线页只处理主动选择的快照。')
  const install=(body)=>{market.install(body,true);render();openPlugin(id);notify('已保存，原有资料保留')}
  button(detail,a?'同意并更新':'同意并安装',()=>install(bytes||Zhixu.bundle(id)),true)
  button(detail,'拒绝',()=>{dlg.close();notify('未授权，保持原状')})
  if(!a&&!bytes)button(detail,'同意试装 1.0.0（S / M）',()=>install(Zhixu.bundle(id,'1.0.0')))
  return
 }
 if(m.fields)dailyEditor(id,m)
 else if(m.permissions.includes('own.records.readwrite'))editor(id)
 if(id==='zhixu.reader'){
  if(m.version==='1.2.0')reading=ZhixuReaderUI.mount(detail,{save:stageToLibrary,cancel:()=>market.cancel(),stage:(doc,box)=>{
   const preview=market.stageArticle(doc)
   const proposal=market.propose({pluginId:id,action:'article-digest',args:{}},'demo')
   el(box,'h4','演示 · 本次仅允许以下提要，60 秒有效')
   el(box,'pre',JSON.stringify(preview,null,2))
   button(box,'仅演示批准一次',()=>{market.approve(proposal.token,'demo',true);box.replaceChildren();el(box,'p','本机批准演示完成，未向模型发送。')})
   button(box,'拒绝本次',()=>{market.cancel();box.remove()})
  },checkSnapshot:n=>{
   const key=Zhixu.tools[n>1?4:3]
   if(!market.state().grants.includes(key))throw Error('请先在下方开启「'+Zhixu.labels[Zhixu.tools.indexOf(key)]+'」')
  }})
  reader(m.version)
 }
 if(id==='zhixu.brief'||id==='zhixu.activity')el(detail,'p',market.rows(id).join(' · ')||'未连接宿主，暂无任务')
 if(m.agentCall?.action==='summary')button(detail,'模拟 AI 请求摘要',()=>{
  const p=market.propose({pluginId:id,action:'summary',args:{}},'demo')
  const box=el(detail,'section')
  el(box,'p','演示会话 · 只读 '+m.name+' 摘要，参数为空，最多 10 条，60 秒内一次有效。结果仅在本页显示。')
  for(const yes of [true,false])button(box,yes?'仅允许一次':'拒绝本次',()=>{
   box.replaceChildren()
   if(!yes){market.cancel();notify('已拒绝');return}
   el(box,'pre',market.approve(p.token,'demo',true).join('\n')||'暂无记录')
  })
 })
 if(m.ownerApprovedAdd)button(detail,'模拟 AI 添加一条',()=>{
  const value=({agenda:'2030-01-01T09:00',countdown:'2030-01-01',study:30,progress:50})[id.slice(6)]??''
  const p=market.propose({pluginId:id,action:'add',args:{text:'示例 · 整理资料',value}},'demo')
  const box=el(detail,'section')
  el(box,'p','仅写入本机「'+m.name+'」 · '+p.args.text+' '+p.args.value+' · 60 秒有效'+(id==='zhixu.progress'?'，会更新同名项目':''))
  button(box,'确认写入一次',()=>{market.approve(p.token,'demo',true);render();openPlugin(id);notify('已写入')},true)
  button(box,'不写入',()=>{market.cancel();box.remove();notify('已拒绝')})
 })
 if(m.permissions.includes('own.records.readwrite'))backupPanel(id)
 el(detail,'hr')
 const latest=JSON.parse(Zhixu.bundle(id))
 if(a.version!==latest.version)button(detail,'查看更新 '+latest.version,()=>openPlugin(id,Zhixu.bundle(id)))
 if(a.prev)button(detail,'回滚至 '+a.prev,()=>{market.remove(id,true);render();openPlugin(id);notify('已回滚，保留兼容槽位与资料')})
 button(detail,'卸载并保留资料',()=>{market.remove(id);dlg.close();render();notify('已卸载，资料留在本机')})
}
function editor(id){
 const kind=id.slice(6),title=el(detail,'input')
 title.placeholder=({collect:'要收录的节选',commute:'路线别名',weather:'地点',study:'科目',progress:'项目名（同名更新）',focus:'专注事项'})[kind]||'写点什么…'
 title.maxLength=120
 const type=({collect:'text',commute:'number',agenda:'datetime-local',countdown:'date',weather:'number',study:'number',focus:'number',progress:'number'})[kind]
 let value
 if(type){value=el(detail,'input');value.type=type;value.placeholder=kind==='collect'?'房间别名（仅草稿）':kind==='weather'?'气温 °C':kind==='progress'?'完成百分比':'分钟';value.ariaLabel=value.placeholder||'日期'}
 const refresh=()=>{render();openPlugin(id)}
 const add=button(detail,kind==='focus'?'开始':'保存',()=>{market.add(id,title.value,value?.value);refresh()},true)
 title.onkeydown=e=>{if(e.key==='Enter')add.click()}
 market.rows(id).forEach((line,i)=>{
  const row=el(detail,'nav');el(row,'span',line)
  if(kind==='todo')button(row,line.startsWith('已完成')?'恢复':'完成',()=>{market.edit(id,i,true);refresh()})
  button(row,'移除',()=>{market.edit(id,i);refresh()})
 })
}
function reader(version){
 el(detail,'h3','单项权限')
 const grants=market.state().grants
 Zhixu.tools.forEach((tool,i)=>{
  const on=grants.includes(tool)
  const row=el(detail,'nav');el(row,'span',Zhixu.labels[i])
  button(row,on?'关闭':'允许',()=>{market.grant(tool,!on);openPlugin('zhixu.reader')},on)
  if(!on)return
  if(i<3){el(detail,'small','离线页不联网。独立阅读器需另行同意，授权不互通。');return}
  if(version==='1.2.0')return
  const input=el(detail,'input');input.type='file';input.multiple=i===4;input.accept='.json'
  const output=el(detail,'pre')
  button(detail,'本地摘要',async()=>{
   const files=[...input.files]
   if(files.length>5||files.some(f=>f.size>180000))throw Error('最多 5 份，每份不超过 180 KB')
   output.textContent=JSON.stringify(await market.reader(tool,await Promise.all(files.map(f=>f.text()))),null,2)
  })
 })
}
dlg.onclose=()=>{if(dlg.open)return;reading?.dispose();reading=null;market?.cancel();detail.replaceChildren()}
$('#close').onclick=()=>dlg.close()
query.oninput=render
$('#packageFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 try{
  if(f.size>4096)throw Error()
  const bytes=await f.text(),{id,version}=JSON.parse(bytes)
  if(bytes!==Zhixu.bundle(id,version))throw Error()
  openPlugin(id,bytes)
 }catch{notify('此包未通过本版核验，请使用 packages 中的原始文件')}
}
try{
 market=Zhixu.create(localStorage);render()
 for(const name of ['日常','工作','学习','下厨','旅行','创作','读书'])button($('#layouts'),name,()=>{market.layout(name);render();notify('已换卡，资料不变')})
 const refreshTimer=setInterval(()=>{
  try{
   if(!document.querySelector('.slot :focus')&&document.querySelector('.slot')&&Object.values(market.state().slots).some(k=>['zhixu.focus','zhixu.commute','zhixu.worldtime'].includes(k)))slots()
  }catch(e){clearInterval(refreshTimer);notify(e.message)}
 },1000)
}catch{el($('#list'),'p','无法读取存储，请允许本地存储或恢复备份。原记录未覆盖。')}
