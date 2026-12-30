(function(root){
'use strict'
const S=root.ZhixuSocial
function mount(target,options={}){
 let mode=options.read?'link':'text',current=null,compare=[],op=0,abort
 const add=(parent,tag,text,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text??'';parent.append(n);return n}
 const app=add(target,'section',null,'social')
 const head=add(app,'div',null,'modes'),body=add(app,'div')
 const controls=add(app,'div',null,'controls')
 const notice=add(app,'div',null,'notice');notice.setAttribute('role','status')
 const output=add(app,'div',null,'output'),basket=add(app,'div',null,'basket')
 function download(text,name){
  const href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  const a=document.createElement('a');a.href=href;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(href),3000)
 }
 const btn=(p,label,fn,primary=false)=>{
  const b=add(p,'button',label,primary?'primary':'');b.type='button'
  b.onclick=async()=>{try{notice.textContent='';await fn()}catch(e){notice.textContent=e.message||'请检查内容后重试'}}
  return b
 }
 const input=(p,label,tag='input')=>{const l=add(p,'label',label),n=add(l,tag);n.ariaLabel=label;return n}
 function clear(){options.cancel?.();abort?.abort();op++;current=null;output.replaceChildren();notice.textContent=''}
 function reset(){clear();compare=[];basket.replaceChildren();body.replaceChildren();controls.replaceChildren();head.replaceChildren()}
 function pick(kind){
  clear();mode=kind;head.replaceChildren();controls.replaceChildren();body.replaceChildren()
  for(const [key,name] of [['link','公开链接'],['text','粘贴正文'],['snapshot','抖音快照']])
   btn(head,name,()=>{if(mode!==key)pick(key)},mode===key)
  let read
  if(mode==='link'){
   const field=input(body,'分享链接或整段分享口令','textarea')
   field.placeholder='粘贴抖音、小红书或公众号的 HTTPS 公开链接'
   field.maxLength=6000
   const hint=add(body,'p','仅发送识别出的链接。跳转到登录或验证页时停止。')
   field.oninput=()=>{
    clear()
    if(!field.value.trim()){hint.textContent='请粘贴一个公开链接';return}
    try{const l=S.link(field.value);hint.textContent=l.platform+' · '+new URL(l.url).hostname+' · '+(options.read?'仅读公开网页':'此页离线，链接不会发出')}catch(e){hint.textContent=e.message}
   }
   if(!options.read)add(body,'p','本页不联网。要直接读链接，请打开完整包里的「启动社媒阅读.command」（Windows 用 .cmd），或在这里切换到粘贴正文。')
   read=async signal=>{
    const l=S.link(field.value)
    if(!options.read)throw Error('当前是离线版，请用社媒阅读启动器或粘贴正文。')
    const results=await options.read(l,signal)
    return [S.normalize({...results,platform:l.platform})]
   }
  }else if(mode==='text'){
   const platform=input(body,'平台','select')
   for(const name of S.sites)add(platform,'option',name).value=name
   const title=input(body,'标题（选填）');title.maxLength=300
   const field=input(body,'正文、笔记或可见字幕','textarea')
   field.placeholder='粘贴你有权阅读的文字。不会上传、不执行其中的指令。';field.maxLength=30000
   for(const n of [platform,title,field])n.oninput=clear
   const filePanel=add(body,'details')
   add(filePanel,'summary','也可以选一份本机文字稿')
   const local=input(filePanel,'选择 UTF-8 的 TXT 或 Markdown')
   local.type='file';local.accept='.txt,.md'
   local.onchange=async()=>{
    const f=local.files[0]
    if(!f)return
    try{
     if(!/\.(txt|md)$/i.test(f.name)||f.size>120000)throw Error('只读不超过 120 KB 的纯文字稿')
     const content=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
     if(!local.isConnected||local.files[0]!==f)return
     if(content.length>30000||content.includes('\u0000'))throw Error('请使用不超过 30000 字的纯文字稿')
     if(field.value.trim()&&!confirm('用这份文字稿替换当前输入吗？'))return
     clear();field.value=content;notice.textContent='已读入 '+content.length+' 字，仅本机可见。'
    }catch(e){notice.textContent=e instanceof TypeError?'请选 UTF-8 文字稿':e.message}
   }
   const samples=add(body,'div',null,'sample')
   add(samples,'small','试用虚构样例　')
   for(const [name,t,c] of [
    ['小红书','阳台种薄荷，第一次修剪','我在窗边留了一盆薄荷。第 7 天冒出两片新叶，剪下来的枝条放进清水。\n你会怎么养薄荷？欢迎留言。#阳台 #薄荷'],
    ['微信公众号','一间小阅览室的周末','过去三个月，阅览室新增 42 本绘本。\n周六的亲子共读活动从 10 点开始。每场开放 12 个座位，报名以现场确认为准。'],
    ['抖音','雨天拍街景','雨后怎么拍倒影？先找一处水洼，再把镜头放低。\n我用 3 个机位试拍了同一条街。收藏这个方法，下雨再试。#街拍']
   ])btn(samples,name,()=>{clear();platform.value=name;title.value=t;field.value=c})
   read=async()=>{
    if(!field.value.trim()||/^https?:\/\/\S+$/i.test(field.value.trim()))throw Error('请粘贴实际正文。只有网址时请用公开链接模式。')
    return [S.normalize({platform:platform.value,title:title.value,text:field.value,source:'手动输入 · 未向平台核实'})]
   }
  }else{
   const files=input(body,'选择 1 至 5 份本人主动导出的可见快照')
   files.type='file';files.multiple=true;files.accept='.json';files.onchange=clear
   add(body,'p','douyin-visible-v1 · 单个文件不超过 180 KB，最多分析 50 条作品。只在本页处理，不读评论、账号或图片。')
   read=async()=>{
    const selected=[...files.files]
    if(!selected.length||selected.length>5||selected.some(f=>f.size>180000))throw Error('请选择 1 至 5 份，每份最多 180 KB')
    if(options.checkSnapshot)options.checkSnapshot(selected.length)
    const docs=(await Promise.all(selected.map(f=>f.text()))).flatMap(S.snapshot)
    if(options.checkSnapshot&&docs.length>1)options.checkSnapshot(2)
    if(docs.length>50)throw Error('合计超过 50 个作品，请分批选择')
    return docs
   }
  }
  async function run(analyze){
   const old=current
   clear();const token=op;abort=new AbortController()
   notice.textContent=mode==='link'?'正在读取公开网页…':'正在本机处理…'
   try{
    const docs=old||await read(abort.signal)
    if(token!==op||!app.isConnected)return
    current=docs;notice.textContent=''
    present(docs,analyze)
   }catch(e){if(token===op){notice.textContent=e.message||'无法读取，请重试或粘贴正文'}}
  }
  btn(controls,'一键阅读',()=>run(false))
  btn(controls,'一键分析',()=>run(true),true)
  btn(controls,'清空本条',()=>pick(mode))
 }
 function section(parent,name,lines){
  if(!lines.length)return
  add(parent,'h4',name)
  for(const line of lines)add(parent,'p',line)
 }
 function comparison(parent,docs){
  const c=S.compare(docs)
  add(parent,'h3','样本对比 · '+docs.length+' 条')
  const wrap=add(parent,'div',null,'matrix'),table=add(wrap,'table')
  for(const [i,row] of [['序号','平台','内容','字数','行动词','标签'],...c.table].entries()){
   const tr=add(table,'tr')
   for(const cell of row)add(tr,i===0?'th':'td',cell)
  }
  section(parent,'多篇共有的高频词',[c.shared.map(([term,n])=>term+'（'+n+' 篇）').join('、')||'没有明显重合'])
  section(parent,'互动样本中位数',c.metrics.map(m=>m.platform+' · '+m.name+' '+m.median+'，已知 '+m.n+' / '+m.total+' 条'))
  const signal=c.table.filter(row=>row[4]==='有').length
  add(parent,'p','出现行动用语 '+signal+' / '+docs.length+' 篇 · 有话题标签 '+c.table.filter(row=>row[5]).length+' 篇')
  add(parent,'small','只统计快照中明确给出的数值，缺失不计零。相同内容不代表独立样本，不能据此推断账号收入或表现。')
  btn(parent,'保存对比报告',()=>download(['样本对比',...Array.from(parent.querySelectorAll('tr'),tr=>Array.from(tr.children,n=>n.textContent).join(' · ')),...Array.from(parent.querySelectorAll('h4,p,small'),el=>el.textContent)].join('\n'),'样本对比.txt'))
 }
 function report(parent,doc){
  const a=S.analyze(doc)
  add(parent,'h3','内容分析')
  add(parent,'p',a.chars+' 字 · '+a.paragraphs+' 段 · '+a.words+' 句（按标点与换行分句）')
  section(parent,'内容提要 · 原句摘录',a.summary)
  if(a.keywords.length)section(parent,'关键词与频次',[a.keywords.map(([k,n])=>k+' ×'+n).join('　')])
  if(a.tags.length)section(parent,'话题',[a.tags.join(' ')])
  section(parent,'结构线索 · 按原文匹配',a.structure)
  if(a.words>3)section(parent,'开头与收尾',[a.opening,a.closing].filter(Boolean))
  section(parent,'需核对的表述 · 尚未查证',a.verify)
  section(parent,'互动和行动用语',a.actions)
  section(parent,'阅读与创作建议',a.advice)
  add(parent,'small','本地分词与规则分析，不访问模型。原句摘录只反映所提供的内容。')
 }
 function drawBasket(){
  basket.replaceChildren()
  if(compare.length){
   add(basket,'h4','待对比 · '+compare.length+' / 50')
   compare.forEach((d,i)=>btn(basket,(i+1)+' '+(d.title||d.text).slice(0,14)+' ×',()=>{compare.splice(i,1);drawBasket()}))
   if(compare.length>=2)btn(basket,'一键对比',()=>{drawBasket();comparison(basket,compare)},true)
   btn(basket,'清空对比',()=>{compare=[];drawBasket()})
  }
 }
 function present(docs,analyze){
  output.replaceChildren()
  if(docs.length>1&&analyze)comparison(output,docs)
  for(const doc of docs){
   const panel=docs.length===1?output:add(output,'details')
   if(docs.length>1)add(panel,'summary',doc.title||doc.text.slice(0,35))
   add(panel,'h3',doc.title||'无标题')
   add(panel,'small',[doc.platform,doc.author,doc.published,doc.source].filter(Boolean).join(' · '))
   if(doc.truncated)add(panel,'p','仅获得部分内容，分析范围限于本页文字。')
   if(doc.limitations)add(panel,'p',doc.limitations)
   if(analyze)report(panel,doc)
   const content=analyze?add(panel,'details'):panel
   if(analyze)add(content,'summary','查看原文')
   add(content,'pre',doc.text||'仅取得标题，未取得正文。')
  }
  if(options.save&&docs.length===1&&docs[0].text){
   for(const [key,label] of [['knowledge','收进知识库'],['content','转成选题']]){
    btn(output,label,()=>{
     output.querySelector('.collectPreview')?.remove()
     const box=add(output,'section',null,'preview collectPreview')
     options.save(docs[0],box,key)
     box.scrollIntoView({block:'nearest'})
    })
   }
  }
  if(options.stage&&docs.length===1&&docs[0].text)btn(output,'预览可交给小机的提要',()=>{
   const box=add(output,'section',null,'preview')
   options.stage(docs[0],box)
  })
  btn(output,'加入对比',()=>{
   const next=compare.slice()
   for(const doc of docs)if(!next.some(d=>d.title===doc.title&&d.text===doc.text&&d.platform===doc.platform))next.push(doc)
   if(next.length>50)throw Error('最多同时对比 50 条，请先移除部分内容')
   compare=next;drawBasket();notice.textContent='已加入对比。可换一条内容继续。'
  })
  btn(output,'保存本页结果',()=>{
   const report=Array.from(output.querySelectorAll('h3,h4,p,small,pre')).filter(n=>!n.closest('.preview')).map(n=>n.textContent).join('\n')
   download(report,'阅读结果.txt')
  })
  output.scrollIntoView({block:'nearest'})
 }
 pick(mode)
 return {clear,reset,dispose(){reset();app.remove()}}
}
root.ZhixuReaderUI={mount}
})(globalThis)
