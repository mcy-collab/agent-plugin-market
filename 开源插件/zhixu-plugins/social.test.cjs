const test=require('node:test'),A=require('node:assert/strict')
require('./social.js')
const s=ZhixuSocial
test('识别平台、整段分享文本和去除片段',()=>{
 A.deepEqual(s.link('试试看 https://v.douyin.com/abc12/#share ，打开'),{site:2,platform:'抖音',url:'https://v.douyin.com/abc12/'})
 A.equal(s.link('复制 https://xhslink.com/a/abc').site,0)
 A.equal(s.link('https://mp.weixin.qq.com/s/abc').site,1)
 A.equal(s.link('https://mp.weixin.qq.com/s?__biz=demo&mid=12').site,1)
})
test('异站、多个链接、错误页面和敏感参数拒绝',()=>{
 for(const url of ['https://mp.weixin.qq.com.evil.example/s/demo','https://mp.weixin.qq.com/login','https://v.douyin.com/abc?cookie=a','https://xhslink.com/a/abc https://mp.weixin.qq.com/s/xyz','http://www.xiaohongshu.com/explore/test','https://@mp.weixin.qq.com/s/test','https://www.douyin.com/user/self'])A.throws(()=>s.link(url))
 for(const r of [{title:'安全验证'},{text:''},{isError:true,text:'oops'},{error_code:'denied',text:'oops'}])A.throws(()=>s.analyze(r))
})
test('证据句、话题、行动用语、待核查内容与无正文提示',()=>{
 const r=s.analyze({title:'种花',platform:'小红书',text:'阳台种花。种花需要 3 只盆吗？请收藏。#种花'})
 A.match(r.verify[0],/第 2 句/)
 A.match(r.actions[0],/第 3 句/);A.deepEqual(r.tags,['#种花'])
 A.equal(s.analyze({title:'仅标题'}).summary.length,0)
 A.equal(s.analyze({title:'仅标题'}).chars,0)
})
test('只统计已知值，跨平台分别对比',()=>{
 const r=s.compare([{platform:'抖音',title:'一',metrics:{likes:10}},{platform:'抖音',title:'二',metrics:{likes:0}},{platform:'抖音',title:'三'},{platform:'小红书',title:'四',metrics:{likes:999}}])
 A.equal(r.metrics[0].median,5);A.equal(r.metrics[0].n,2);A.equal(r.metrics[0].total,3)
 A.equal(r.metrics[1].median,999)
})
test('快照只取公开作品，去重，不把评论或作者带入分析',()=>{
 const work={url:'https://www.douyin.com/video/1234567890',title:'示例视频',metrics:{likes:1},comments:['不包含']}
 const input={schema:'douyin-visible-v1',url:'https://www.douyin.com/user/example0',works:[work,work,{...work,url:'https://example.org/video/999'}]}
 const docs=s.snapshot(JSON.stringify(input));A.equal(docs.length,1)
 A.ok(!JSON.stringify(docs).includes('不包含'))
 A.throws(()=>s.snapshot('{}'));A.throws(()=>s.snapshot('x'.repeat(180001)))
})
test('小红书短链仅升级为 HTTPS，不把分享口令送出',()=>{
 A.equal(s.link('试试 http://xhslink.com/a/Example123 ，分享文字').url,'https://xhslink.com/a/Example123')
})
test('三站 MCP 响应映射，忽略图片块与错误正文',()=>{
 const note={content:[{type:'text',text:'标题：样本\n作者：示例\n\n只读可见文案'},{type:'image',data:'ignored'}]}
 A.equal(s.fromMCP(0,note).text,'只读可见文案')
 A.equal(s.fromMCP(1,{structuredContent:{ok:true,content:'正文'}}).text,'正文')
 A.equal(s.fromMCP(2,{content:[{type:'text',text:'{"ok":true,"caption":"视频标题"}'}]}).text,'视频标题')
 A.throws(()=>s.fromMCP(0,[{type:'text',text:'ACCESS_DENIED：无法阅读'}]))
 A.throws(()=>s.fromMCP(1,{ok:false,message:'异常'}))
})
test('主人工具一次性选择文章，模型没有读网址、读全文、切换资料或复用票据的权力',async()=>{
 const {connect}=await import('./adapter.mjs')
 const storage={data:null,getItem(){return this.data},setItem(_,v){this.data=v}}
 let calls=0
 const {owner,model}=connect({storage,ownerAuthenticated:()=>true,ownerScope:()=> 'demo',sessionId:()=> 'main',readPublic:async(tool,args)=>{
  A.equal(tool,'fetch_wechat_article');A.equal(args.url,'https://mp.weixin.qq.com/s/mock');calls++
  return {ok:true,content:'公开文字。共有 5 个步骤。',author:'示例作者'}
 }})
 const id='zhixu.reader'
 owner.install(Zhixu.bundle(id),true)
 await A.rejects(owner.readAndAnalyze('https://mp.weixin.qq.com/s/mock'))
 owner.grant('fetch_wechat_article',true)
 const r=await owner.readAndAnalyze('点击 https://mp.weixin.qq.com/s/mock 看一看')
 A.equal(calls,1);A.equal(r.verify.length,1)
 const ask=()=>model.propose({pluginId:id,action:'article-digest',args:{}})
 A.throws(ask)
 owner.stageArticle(r.doc);let proposal=ask()
 A.ok(!JSON.stringify(proposal).includes('公开文字'))
 A.throws(()=>owner.decide(owner.ticket(),false));A.throws(ask)
 owner.stageArticle(r.doc);ask();const ticket=owner.ticket()
 const digest=owner.decide(ticket,true)
 A.ok(!digest.text&&!digest.author&&!digest.doc)
 A.match(digest.summary[0],/公开文字/)
 A.throws(()=>owner.decide(ticket,true));A.throws(ask)
 owner.stageArticle(r.doc);ask();owner.reset();A.throws(()=>owner.decide(owner.ticket(),true))
 A.ok(!storage.data.includes('公开文字'))
})
