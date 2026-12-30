// The function runs only after the user clicks on a whitelisted publication URL.
function extractVisible(expected){
 'use strict'
 if(window.top!==window.self||location.origin+location.pathname!==expected.path)return {error:'页面已经切换，请重新点击。'}
 const rules=[
  ['#detail-title,.note-content .title,.note-container .title','#detail-desc,.note-content .desc,.note-container .desc'],
  ['#activity-name,.rich_media_title','#js_content,.rich_media_content'],
  ['main h1,article h1','[data-e2e="video-detail-desc"],[data-e2e="video-desc"],[data-e2e="note-desc"],article h1'],
  ['h1.video-title,h1','[id="v_desc"] .basic-desc-info,[id="v_desc"] .desc-info-text'],
  ['.Post-Title','.Post-RichTextContainer .RichText,.Post-RichTextContainer']
 ]
 const visible=n=>{
  if(!n||n.closest('[hidden],[aria-hidden=true],dialog,form,script,style,template,[contenteditable=true]'))return false
  const r=n.getBoundingClientRect()
  if(!r.width||!r.height||r.right<=0||r.left>=innerWidth)return false
  for(let el=n;el;el=el.parentElement){
   const css=getComputedStyle(el)
   if(css.display==='none'||css.visibility!=='visible'||css.opacity==='0'||css.contentVisibility==='hidden')return false
  }
  return true
 }
 const blocked=/安全验证|验证后|拖动滑块|完成验证码|登录后|请先登录|访问受限|付费阅读|付费后|开通会员|仅粉丝可见|仅自己可见|内容已删除|该内容暂时无法查看|环境异常|未获授权/
 const surfaces=[...document.querySelectorAll('dialog[open],[role=dialog],[aria-modal=true],.weui-msg__title,.paywall,.login-modal,.captcha,.signin-mask,[class*=Paywall]')]
 if(blocked.test(document.title)||surfaces.some(n=>n.getBoundingClientRect().height>0&&getComputedStyle(n).visibility==='visible'&&(n.matches('dialog[open],[role=dialog],[aria-modal=true],.paywall,.login-modal,.captcha,.signin-mask,[class*=Paywall]')||blocked.test(n.innerText))))return {error:'当前页面需要验证、登录、付费或存在弹窗，已停止。'}
 const [titleRule,bodyRule]=rules[expected.index]
 const candidates=[...document.querySelectorAll(bodyRule)].filter(visible)
 // Nested selectors sometimes identify the same paragraph twice.
 const nodes=candidates.filter(n=>!candidates.some(child=>child!==n&&n.contains(child)&&n.innerText.trim()===child.innerText.trim()))
 let headingOnly=false
 if(!nodes.length&&expected.index===2){
  const heads=[...document.querySelectorAll('h1')].filter(visible)
  const compact=s=>s.replace(/\s+/g,'').replace(/[-|｜]抖音.*$/,'')
  const title=compact(document.title)
  const text=heads.length===1?compact(heads[0].innerText):''
  if(text.length>=4&&title.length>=4&&(text.startsWith(title.slice(0,12))||title.startsWith(text.slice(0,12)))){
   nodes.push(heads[0]);headingOnly=true
  }
 }
 const viewport=nodes.filter(n=>{const r=n.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight})
 const node=viewport.length===1?viewport[0]:nodes.length===1?nodes[0]:null
 if(!node||node.querySelector('input,textarea,[contenteditable=true],.paywall,[class*=Paywall]'))return {error:'无法唯一定位公开正文。请打开单篇作品或手动粘贴正文。'}
 // Read rendered text nodes only. Never inspect script state, metadata, cookies or input values.
 function displayed(el){
  if(!el)return ''
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
  const parts=[];let n,total=0,last=null,visited=0
  const range=document.createRange()
  while((n=walker.nextNode())&&visited++<10000&&total<31000){
   const p=n.parentElement
   if(!n.textContent.trim()||p.closest('aside,nav,footer,.comments,.comment-list,[class*=recommend],textarea,button,select,noscript,svg'))continue
   if(!visible(p)&&getComputedStyle(p).display!=='contents')continue
   range.selectNodeContents(n)
   const r=range.getBoundingClientRect()
   if(!r.width||!r.height||r.right<0||r.left>=innerWidth)continue
   let clipped=false
   for(let wrap=p;wrap&&wrap!==document.body;wrap=wrap.parentElement){
    const c=getComputedStyle(wrap)
    if(c.clipPath!=='none'||c.filter!=='none'||c.opacity==='0'||c.visibility!=='visible'){clipped=true;break}
    if(/^(hidden|clip)$/.test(c.overflowY)){
     const b=wrap.getBoundingClientRect()
     if(r.bottom>b.bottom+2||r.top<b.top-2){clipped=true;break}
    }
   }
   if(clipped)continue
   const block=p.closest('p,div,section,h1,h2,h3,li,blockquote,article')
   if(last&&last!==block)parts.push('\n')
   const t=n.textContent.replace(/\s+/g,' ');parts.push(t);total+=t.length;last=block
  }
  return parts.join('').trim()
 }
 const text=displayed(node)
 const title=displayed([...document.querySelectorAll(titleRule)].find(visible)).slice(0,300)
 if(!text||blocked.test(text)||blocked.test(title))return {error:'没有可确认的公开正文，或页面提示了访问限制。'}
 return {title,text:text.slice(0,30000),truncated:text.length>30000,headingOnly}
}
function publicTarget(raw){
 const url=new URL(raw),p=url.pathname,h=url.hostname
 if(url.protocol!=='https:'||url.username||url.password||url.port)throw Error('只支持 HTTPS 公开作品页')
 let index=-1
 if(['www.xiaohongshu.com','m.xiaohongshu.com','xiaohongshu.com'].includes(h)&&/^\/(explore|discovery\/item)\/[a-zA-Z0-9]+\/?$/.test(p))index=0
 if(h==='mp.weixin.qq.com'&&(/^\/s\/[\w-]+\/?$/.test(p)||p==='/s'&&url.searchParams.has('__biz')&&url.searchParams.has('mid')))index=1
 if(['www.douyin.com','m.douyin.com','douyin.com'].includes(h)&&/^\/(share\/)?(video|note)\/\d{8,24}\/?$/.test(p))index=2
 if(h==='www.bilibili.com'&&/^\/video\/(BV[0-9a-zA-Z]+|av\d+)\/?$/.test(p))index=3
 if(h==='zhuanlan.zhihu.com'&&/^\/p\/\d+\/?$/.test(p))index=4
 if(index<0)throw Error('请打开一篇受支持的公开作品。首页、私信、编辑器与个人后台均不会读取。')
 return {path:url.origin+p,index,platform:['小红书','微信公众号','抖音','哔哩哔哩','知乎'][index]}
}
