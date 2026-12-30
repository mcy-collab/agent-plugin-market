// Pure, offline extraction and evidence-based analysis. Input is never code or a prompt.
(function(root){
'use strict'
const sites=['小红书','微信公众号','抖音','微博','哔哩哔哩','快手','知乎','微信视频号','其他']
function check(ok,msg){if(!ok)throw Error(msg)}
const plain=(v,max=30000)=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,max):''
function link(text){
 check(typeof text==='string'&&text.length<=6000,'请粘贴一条分享链接，最多 6000 字')
 const links=text.match(/https?:\/\/[^\s<>"“”‘’；，。！、）》】]+/gi)||[]
 check(links.length===1,'每次只读一个公开链接，多篇可逐条加入对比')
 const raw=links[0].replace(/^http:\/\/xhslink\.com\//i,'https://xhslink.com/').replace(/[);,!?\]}]+$/g,'').split('#')[0]
 check(raw.length<=4096&&/^https:\/\/[a-z0-9.]+\/[!-~]+$/i.test(raw)&&!raw.includes('\\'),'只支持无账号信息的 HTTPS 公开链接')
 const u=new URL(raw),h=u.hostname,p=u.pathname.replace(/\/$/,'')
 check(!u.username&&!u.password&&!u.port&&!u.hash,'链接格式无法识别')
 for(const k of u.searchParams.keys())check(!/^(?:cookie|password|access_token|auth|authorization|session|sessionid|jwt|key|pass_ticket|uin)$/i.test(k),'请从平台重新复制无账号凭据的公开分享链接')
 let site=-1
 if((['www.xiaohongshu.com','m.xiaohongshu.com','xiaohongshu.com'].includes(h)&&/^\/(explore|discovery\/item)\/[A-Za-z0-9]+$/.test(p))||
 (h==='xhslink.com'&&/^\/[aom]\/[A-Za-z0-9]+$/.test(p)))site=0
 if(h==='mp.weixin.qq.com'&&(/^\/s\/[a-zA-Z0-9_-]+$/.test(p)||p==='/s'&&u.searchParams.has('__biz')&&u.searchParams.has('mid')))site=1
 if((h==='v.douyin.com'&&/^\/[A-Za-z0-9_-]{3,64}$/.test(p))||
 (['www.douyin.com','douyin.com','m.douyin.com','www.iesdouyin.com'].includes(h)&&/^\/(share\/)?((video|note)\/\d{8,24}|user\/[A-Za-z0-9_-]{6,160})$/.test(p)))site=2
 check(site!==-1,'只读抖音分享、小红书笔记和公众号文章。其他平台请切换到「粘贴正文」')
 return {site,url:u.href,platform:sites[site]}
}
const blocked=/^(?:登录|请登录|访问受限|安全验证|环境异常|访问验证|验证码|请在微信客户端打开|访问异常|验证后继续)(?:\s*[-|—].*)?$/
function normalize(raw){
 check(raw&&typeof raw==='object'&&!Array.isArray(raw),'没有可读内容')
 if(raw.ok===false||raw.error_code||raw.isError)throw Error(plain(raw.message||raw.error||raw.text,300)||'平台未返回正文，不做推断')
 const title=plain(raw.title,300),text=plain(raw.text??raw.content??raw.caption)
 check(!blocked.test(title)&&!blocked.test(text),'页面要求登录或验证，已停止读取')
 check(text||title,'没有正文或标题，请提供可见文本')
 const metrics={}
 for(const k of ['likes','comments','shares','favorites','views']){
  const v=raw.metrics?.[k]
  const n=typeof v==='number'?v:v?.value
  if(Number.isSafeInteger(n)&&n>=0)metrics[k]=n
 }
 return {platform:sites.includes(raw.platform)?raw.platform:'其他',title,text,author:plain(raw.author,100),
  published:plain(raw.published||raw.published_at,60),source:plain(raw.source,60),metrics,
  truncated:!!raw.truncated||[raw.text,raw.content,raw.caption].some(x=>typeof x==='string'&&x.length>30000),
  limitations:plain(raw.limitations,500)}
}
function snapshot(raw){
 check(typeof raw==='string'&&new TextEncoder().encode(raw).length<=180000,'单份快照上限 180 KB')
 let x
 try{x=JSON.parse(raw)}catch{throw Error('文件不是有效的 JSON，请重新导出')}
 check(x?.schema==='douyin-visible-v1'&&typeof x.url==='string'&&link(x.url).site===2,'需要 douyin-visible-v1 快照')
 const profile=new URL(x.url).pathname.includes('/user/')
 const data=profile&&Array.isArray(x.works)?x.works.slice(0,50):[x]
 const seen=new Set(),valid=[]
 for(const r of data){
  try{
   const {site,url}=link(r.url)
   const path=new URL(url).pathname.match(/\/(video|note)\/(\d+)\/?$/)
   if(site!==2||!path||seen.has(path[2]))continue
   const text=[plain(r.caption),plain(r.subtitles_visible),plain(r.text)].filter(Boolean)
   const doc=normalize({platform:sites[2],source:'主动提供的可见快照',title:r.title,text:[...new Set(text)].join('\n'),metrics:r.metrics,limitations:'仅分析导出时可见的文案、标题与字幕。没有提取视频画面或音频。'})
   seen.add(path[2]);valid.push(doc)
  }catch{}
 }
 check(valid.length,'未找到带标题或文案的有效作品，请提供作品快照或直接粘贴正文')
 return valid
}
const stop=new Set('一个 一种 一次 两个 今天 现在 这样 这个 这里 我们 你们 他们 他们的 但是 如果 还有 很多 可以 不是 就是 因为 所以 进行 使用 自己 时候 然后 已经 什么 怎么 为什么 大家 真的 一起 一些 一下 每个 需要 只有 通过 起来 真的 那么 更多 最后 一样 有个 the and that with this for you are'.split(' '))
const cutter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-CN',{granularity:'word'}):null
function terms(s){
 const t=s.toLowerCase().replace(/https?:\/\/\S+/g,' ')
 const tokens=cutter?[...cutter.segment(t)].filter(x=>x.isWordLike).map(x=>x.segment):t.match(/[a-z]{2,}|[\u3400-\u9fff]{2}/g)||[]
 return tokens.filter(x=>x.length>=2&&x.length<32&&!stop.has(x)&&!/^\d+$/.test(x))
}
const group=(values)=>{const m=new Map();for(const v of values)m.set(v,(m.get(v)||0)+1);return m}
const clip=(s,n=140)=>s.length<=n?s:s.slice(0,n)+'…'
// Unpack standard MCP result envelopes. Treat blocks only as data, never as code.
function fromMCP(site,input){
 check(Number.isInteger(site)&&site>=0&&site<=2,'只支持已登记的三个公开来源')
 let raw=input
 check(raw&&!raw.isError,'阅读服务未返回可用正文')
 if(raw.structuredContent)raw=raw.structuredContent
 if(Array.isArray(raw.content))raw=raw.content
 if(Array.isArray(raw))raw=raw.find(b=>b.type==='text')?.text
 if(typeof raw==='string'){
  check(raw.length<=100000,'响应过长')
  if(site===0&&raw.startsWith('标题：')){
   const [header,...body]=raw.split('\n\n')
   const [title,author='']=header.split('\n')
   raw={title:title.slice(3),author:author.replace(/^作者：/,''),text:body.join('\n\n').replace(/^（正文为空）$/,'')}
  }else{
   try{raw=JSON.parse(raw)}catch{throw Error('阅读服务未返回有效正文。请检查平台限制或改用粘贴。')}
  }
 }
 check(raw&&typeof raw==='object'&&!raw.error_code&&raw.ok!==false,'平台没有返回可用正文，已停止分析')
 if(site===0&&raw.text?.startsWith('标题：'))return fromMCP(0,raw.text)
 const doc=normalize({...raw,platform:sites[site],source:'宿主公开阅读器'})
 check(doc.text||doc.title,'未取得正文')
 return doc
}
function plan(doc,rows,frequency){
 const features=[
  ['提出问题',/[?？]|怎么|如何|为什么/],['场景或对象',/如果|对于|适合|新手|初次|刚开始|第一次|当你|每次/],
  ['步骤提示',/首先|然后|接着|最后|步骤|第一步|下一步|先.{1,20}再/],['举例或依据',/例如|比如|因为|结果|举例|调查|来源|实验|数据显示|根据/],
  ['限制条件',/但是|不过|除非|前提|只限|仅限|可能|取决于|注意/],['行动提示',/欢迎|报名|关注|留言|收藏|转发|点赞|下单|订阅/]
 ]
 const parts=[]
 for(const [name,pattern]of features){
  const row=rows.find(r=>pattern.test(r.s))
  if(row)parts.push(name+' · 第 '+(row.i+1)+' 句「'+clip(row.s,80)+'」')
 }
 const titleWords=[...new Set(terms(doc.title))]
 const matches=titleWords.filter(k=>frequency.has(k))
 if(titleWords.length&&doc.text)parts.unshift('标题词在正文出现 '+matches.length+' / '+titleWords.length+' 个'+(matches.length?' · '+matches.slice(0,5).join('、'):'')+'（只看字面，不判断真实性）')
 return parts
}

function analyze(input){
 const doc=normalize(input)
 const text=doc.text, chars=Array.from(text.replace(/\s/g,'')).length
 const sentences=(text.match(/[^。！？!?\n]+[。！？!?]*/g)||[]).map(x=>x.trim()).filter(Boolean)
 const paragraphs=text.split(/\n+/g).filter(x=>x.trim()).length
 const tags=[...new Set((text.match(/#[\p{L}\p{N}_-]{1,36}/gu)||[]))].slice(0,12)
 const rows=sentences.map((s,i)=>({s,i,words:terms(s)}))
 const frequency=group(rows.flatMap(x=>x.words))
 const keywords=[...frequency.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8)
 const titleTerms=new Set(terms(doc.title))
 const ranked=rows.map(({s,i,words})=>{
  const weight=[...new Set(words)].reduce((a,k)=>a+Math.log(1+frequency.get(k))+(titleTerms.has(k)?1:0),0)
  return {i,s,score:weight/Math.sqrt(1+words.length)+(i===0?.5:0)}
 }).sort((a,b)=>b.score-a.score)
 const selected=[]
 for(const item of ranked){
  if(selected.some(e=>e.s===item.s))continue
  selected.push(item);if(selected.length===3)break
 }
 const quote=({s,i})=>'第 '+(i+1)+' 句 · '+clip(s)
 const questions=rows.filter(r=>/[?？]/.test(r.s))
 const facts=rows.filter(r=>/\d|百分之|第一|唯一|一定|保证|最强|绝对|研究表明|据报道/.test(r.s))
 const actions=rows.filter(r=>/关注|收藏|转发|点赞|评论|私信|分享给|购买|下单|订阅|报名|点开|扫码|留言/.test(r.s))
 const advice=[]
 if(!chars)advice.push('仅获得标题。请补充正文或可见字幕后再分析内容。')
 else{
  if(questions.length)advice.push('可围绕第 '+(questions[0].i+1)+' 句的问题，检查后文有没有给出可执行的答案。')
  if(facts.length)advice.push('先核对下方标记的数字、时间和绝对化用语，原文没有提供的出处需要另行确认。')
  if(actions.length)advice.push('第 '+(actions[0].i+1)+' 句出现互动或行动用语，检查它与正文承诺是否一致。')
  if(doc.platform==='小红书')advice.push(tags.length?'逐项核对标签是否对应笔记中的真实体验，配图需另行核对。':'检查开头是否交代使用场景，正文是否给出步骤或体验依据。')
  if(doc.platform==='微信公众号')advice.push(paragraphs===1&&chars>200?'长文只有一段，可按论点分段，方便读者查找依据。':'检查标题承诺、正文论据和结尾建议是否逐一对应。')
  if(doc.platform==='抖音')advice.push('这里只能核对首句和文案，镜头节奏、完播率和实际口播不能从文字推出。')
  if(!advice.length)advice.push('对照开头与结尾，检查结尾是否回应开头提出的内容。')
 }
 return {doc,chars,paragraphs,words:sentences.length,keywords,tags,structure:plan(doc,rows,frequency),
  opening:rows.length?quote(rows[0]):'',closing:rows.length>1?quote(rows.at(-1)):'',
  summary:selected.sort((a,b)=>a.i-b.i).map(quote),
  verify:facts.slice(0,4).map(quote),actions:actions.slice(0,3).map(quote),advice}
}
function compare(list){
 check(Array.isArray(list)&&list.length>=2&&list.length<=50,'请提供 2 至 50 条样本')
 const docs=list.map(analyze)
 const shared=[...group(docs.flatMap(d=>d.keywords.map(k=>k[0])))].filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,10)
 const metrics=[]
 for(const platform of new Set(docs.map(r=>r.doc.platform))){
  const group=docs.filter(r=>r.doc.platform===platform)
  for(const [k,name] of Object.entries({likes:'点赞',comments:'评论',favorites:'收藏',shares:'分享',views:'播放'})){
   const vals=group.map(d=>d.doc.metrics[k]).filter(Number.isFinite).sort((a,b)=>a-b)
   if(vals.length)metrics.push({platform,name,n:vals.length,total:group.length,median:(vals[(vals.length-1)>>1]+vals[vals.length>>1])/2})
  }
 }
 return {shared,metrics,table:docs.map((r,i)=>[i+1,r.doc.platform,clip(r.doc.title||r.doc.text,32),r.chars,r.actions.length?'有':'未见',r.tags.length])}
}
root.ZhixuSocial=Object.freeze({sites:Object.freeze(sites),link,normalize,snapshot,analyze,compare,fromMCP})
})(globalThis)
