// Only a disposable Chrome for Testing context, with local synthetic articles.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
 const c=await chromium.launchPersistentContext('',{
  executablePath:process.env.CHROME_TEST,headless:true,channel:'chromium',
  ignoreDefaultArgs:['--disable-extensions'],
  args:['--enable-unsafe-extension-debugging','--disable-background-networking','--no-first-run']
 })
 try{
  const page=c.pages()[0]||await c.newPage(), dev=await c.newCDPSession(page)
  const browser=await c.browser().newBrowserCDPSession();const {id}=await browser.send('Extensions.loadUnpacked',{path:path.resolve('extension')})
  console.log('Loaded local extension in disposable profile')
  const websites=[
   ['https://mp.weixin.qq.com/s/article','<h1 id="activity-name">样例公告</h1><div id="js_content"><p>新增 12 本绘本，周六开放。</p></div>'],
   ['https://www.douyin.com/video/123456789','<main><div data-e2e="video-desc">新增 12 个机位。</div></main>'],
   ['https://www.xiaohongshu.com/explore/abc123','<div id="detail-desc">新增 12 片叶子。</div>'],
   ['https://www.bilibili.com/video/BV123abc','<div id="v_desc"><span class="basic-desc-info">新增 12 个章节。</span></div>'],
   ['https://zhuanlan.zhihu.com/p/123456','<div class="Post-RichTextContainer">新增 12 次练习。</div>']
  ]
  let source
  await c.route('https://**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'+source}))
  for(const [url,html] of websites){
   source=html
   await page.goto(url)
   await page.bringToFront()
   const targetInfo=(await browser.send('Target.getTargets',{filter:[{type:'tab'}]})).targetInfos.find(t=>t.url===url);assert.ok(targetInfo,'test tab not found')
   await browser.send('Extensions.triggerAction',{id,targetId:targetInfo.targetId})
   const wait=ms=>new Promise(ok=>setTimeout(ok,ms))
   let popup
   for(let i=0;i<40&&!popup;i++){
    await wait(75)
    popup=(await browser.send('Target.getTargets')).targetInfos.find(t=>t.url==='chrome-extension://'+id+'/popup.html')
   }
   assert.ok(popup,'no extension popup')
   const {sessionId}=await browser.send('Target.attachToTarget',{targetId:popup.targetId,flatten:false})
   let seq=0
   const evaluate=expression=>new Promise((resolve,reject)=>{
    const msgId=++seq
    const timer=setTimeout(()=>{browser.off('Target.receivedMessageFromTarget',listener);reject(Error('extension UI timed out'))},2500)
    function listener(e){
     if(e.sessionId!==sessionId)return
     const reply=JSON.parse(e.message)
     if(reply.id!==msgId)return
     browser.off('Target.receivedMessageFromTarget',listener);clearTimeout(timer)
     if(reply.error||reply.result?.exceptionDetails)reject(Error('extension UI error'))
     else resolve(reply.result.result.value)
    }
    browser.on('Target.receivedMessageFromTarget',listener)
    browser.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id:msgId,method:'Runtime.evaluate',params:{expression,returnByValue:true}})}).catch(reject)
   })
   const click=async label=>{
    for(let i=0;i<30;i++){
     if(await evaluate('(()=>{const b=Array.from(document.querySelectorAll("button")).find(x=>x.textContent==='+JSON.stringify(label)+');if(!b)return false;b.click();return true})()'))return
     await wait(70)
    }
    throw Error('missing button '+label+' '+await evaluate('document.querySelector("#notice").innerText'))
   }
   await click('允许并阅读分析')
   await click('阅读原文')
   assert.match(await evaluate('document.querySelector("pre").innerText'),/新增 12/)
   await click('一键分析')
   assert.ok(await evaluate('document.querySelector("#result").innerText.includes("内容提要")'))
   await evaluate('document.querySelector("#manual").open=true;document.querySelector("#paste").value="测试交流内容 20 字";document.querySelector("#analyze").click()')
   assert.ok(await evaluate('document.querySelector("#local").innerText.includes("原句提要")'))
   await evaluate('document.querySelector("#reset").click()')
   assert.equal(await evaluate('document.querySelector("#local").innerText'),'')
   console.log('PASS real extension action, grant, original, analysis on synthetic '+new URL(url).hostname)
   await browser.send('Target.closeTarget',{targetId:popup.targetId});await wait(120)
  }
 }finally{await c.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
