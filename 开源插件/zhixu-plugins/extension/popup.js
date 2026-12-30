'use strict'
const q=s=>document.querySelector(s)
const el=(node,tag,text)=>{const child=document.createElement(tag);child.textContent=text;node.append(child);return child}
const button=(name,fn)=>{const b=el(q('#buttons'),'button',name);b.onclick=fn}
const platforms=['小红书','微信公众号','抖音','哔哩哔哩','知乎']
let epoch=0
async function run(){
 const id=++epoch,box=q('#result'),notice=q('#notice')
 box.replaceChildren();q('#buttons').replaceChildren();q('#settings').replaceChildren()
 try{
  const allowed=await chrome.storage.local.get(platforms)
  if(id!==epoch)return
  for(const site of platforms){
   const row=el(q('#settings'),'label',''),input=el(row,'input','');input.type='checkbox'
   row.append(site);input.checked=allowed[site]===true
   input.onchange=async()=>{epoch++;box.replaceChildren();q('#buttons').replaceChildren();await chrome.storage.local.set({[site]:input.checked});notice.textContent='设置已保存，重新点击扩展后生效。'}
  }
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  if(!tab?.url)throw Error('请从公开作品所在标签页点击扩展。')
  const target=publicTarget(tab.url)
  if(id!==epoch)return
  if(allowed[target.platform]!==true){
   notice.textContent='允许在点击扩展时读取「'+target.platform+'」当前公开作品的可见正文？仅在本机分析。'
   button('允许并阅读分析',async()=>{await chrome.storage.local.set({[target.platform]:true});run()})
   button('拒绝',()=>{notice.textContent='未读取任何正文。';q('#buttons').replaceChildren()})
   return
  }
  notice.textContent='正在提取公开文字…'
  const [response]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:extractVisible,args:[target]})
  if(id!==epoch)return
  if(!response?.result||response.result.error)throw Error(response?.result?.error||'没有可确认的正文。')
  const a=ZhixuSocial.analyze({...response.result,platform:target.platform})
  notice.textContent=target.platform+' · '+a.chars+' 字 · '+a.paragraphs+' 段'+(a.doc.truncated?' · 已截断':'')+(response.result.headingOnly?' · 仅作品页可见标题文案，未读取视频口播':'')
  const section=(title,lines)=>{if(lines.length){el(box,'h3',title);for(const line of lines)el(box,'p',line)}}
  function show(analysis){
   box.replaceChildren()
   el(box,'h2',a.doc.title||'可见正文')
   if(!analysis){el(box,'pre',a.doc.text);return}
   section('内容提要 · 原句摘录',a.summary)
   if(a.keywords.length)section('关键词',[a.keywords.map(([k,n])=>k+' ×'+n).join('　')])
   section('结构线索 · 按原文匹配',a.structure)
   section('需核对 · 尚未查证',a.verify)
   section('互动和行动用语',a.actions)
   section('建议',a.advice)
   el(box,'small','本地分词与规则分析，只反映页面可见的文字。')
  }
  button('阅读原文',()=>show(false));button('一键分析',()=>show(true));show(true)
 }catch(e){if(epoch===id)notice.textContent='无法阅读。'+e.message}
}
run()
for(const name of ZhixuSocial.sites)el(q('#platform'),'option',name)
q('#reset').onclick=()=>{q('#paste').value='';q('#local').replaceChildren()}
q('#analyze').onclick=()=>{
 const out=q('#local');out.replaceChildren()
 try{
  const text=q('#paste').value.trim()
  if(!text||/^https?:\/\/\S+$/i.test(text))throw Error('请粘贴正文，不要只填链接。')
  const a=ZhixuSocial.analyze({text,platform:q('#platform').value})
  el(out,'h3','原句提要 · '+a.chars+' 字')
  for(const s of a.summary)el(out,'p',s)
  if(a.keywords.length)el(out,'p','关键词 · '+a.keywords.map(x=>x[0]).join('、'))
  if(a.verify.length)el(out,'h3','待核查')
  for(const s of a.verify)el(out,'p',s)
  for(const s of a.advice)el(out,'p',s)
 }catch(e){el(out,'p',e.message)}
}
