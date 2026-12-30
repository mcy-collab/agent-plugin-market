const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {spawn}=require('node:child_process'),{once}=require('node:events'),path=require('node:path'),fs=require('node:fs')
const script=fs.readFileSync('extension/extract.js','utf8')
const sites=[
 ['https://www.xiaohongshu.com/explore/abc123','<div id="detail-title">种花</div><div id="detail-desc">薄荷的新叶。<span hidden>隐私</span></div>','薄荷'],
 ['https://mp.weixin.qq.com/s/demo','<h1 id="activity-name">活动</h1><div id="js_content"><p>报名开放。</p><p style="display:none">隐私</p></div>','报名'],
 ['https://www.douyin.com/video/1234567890','<main><h1>机位</h1><div data-e2e="video-desc">低角度拍倒影。</div></main>','倒影'],
 ['https://www.bilibili.com/video/BV123abc','<h1>学吉他</h1><div id="v_desc"><span class="basic-desc-info">练习和弦。</span></div>','和弦'],
 ['https://zhuanlan.zhihu.com/p/123456','<h1 class="Post-Title">水彩</h1><div class="Post-RichTextContainer"><p>色彩观察。</p></div>','色彩']
]
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-background-networking','--no-first-run']})
 const python=spawn(process.env.PYTHON||'python3',['-ISB','reader/test_service.py','--synthetic'],{stdio:['ignore','pipe','inherit']})
 try{
 const [chunk]=await once(python.stdout,'data')
 const url=chunk.toString().trim(),context=await browser.newContext({viewport:{width:1180,height:900}})
 const p=await context.newPage(),errors=[]
 p.setDefaultTimeout(3500)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(new URL(r.url()).origin!==new URL(url).origin)errors.push('offsite');if(r.method()==='POST')reads++})
 let reads=0
 const click=text=>p.getByRole('button',{name:text,exact:true}).first().click()
 const text=t=>p.getByText(t,{exact:false}).first().waitFor()
 await p.goto(url)
 p.once('dialog',d=>d.dismiss())
 await p.locator('textarea').fill(sites[0][0]);await click('一键阅读')
 await text('未授权');assert.equal(reads,0)
 for(const [i,[link]]of sites.slice(0,3).entries()){
  p.once('dialog',d=>d.accept())
  await p.locator('textarea').fill('分享链接 '+link)
  await click(i===1?'一键分析':'一键阅读')
  if(i!==1){await text(['薄荷观察','周末活动','雨后倒影'][i]);await click('一键分析')}
  await text('内容提要')
  assert.equal(reads,i+1)
  await click('加入对比')
 }
 await click('一键对比');await text('样本对比 · 3 条')
 if(process.env.CAPTURE)await p.screenshot({path:'../社媒阅读.png'})
 await click('清空内容和权限')
 assert.equal(await p.locator('input:checked').count(),0)
 assert.equal(await p.locator('.output').innerText(),'')
 await click('粘贴正文');await click('微信公众号');await click('一键分析')
 await text('内容分析');assert.equal(reads,3)
 await click('抖音快照');await p.locator('input[type=file]').setInputFiles('examples/snapshot.json')
 await click('一键分析');await text('海边散步');assert.equal(reads,3)
 assert.deepEqual(errors,[])
 console.log('PASS actual loopback server + three real parsers, synthetic pages: deny, read, analyze reuse, compare, revoke, pasted text and snapshot local only')
 await context.close()
 const c=await browser.newContext({viewport:{width:1024,height:768}})
 const page=await c.newPage()
 let html
 await c.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'+html+'<aside>隐私</aside>'}))
 for(const [link,fixture,expected]of sites){
  html=fixture
  await page.goto(link)
  await page.addScriptTag({content:script})
  const read=()=>page.evaluate(()=>extractVisible(publicTarget(location.href)))
  const doc=await read()
  assert.ok(doc.text?.includes(expected),JSON.stringify(doc));assert.ok(!doc.text.includes('隐私'))
  await page.evaluate(()=>{const d=document.createElement('dialog');d.textContent='请先登录';document.body.append(d);d.showModal()})
  assert.ok((await read()).error)
  console.log('PASS isolated rendered fixture + reject modal:',new URL(link).host)
 }
 for(const link of ['https://www.douyin.com/user/me','https://www.xiaohongshu.com/message','https://mp.weixin.qq.com/admin','https://www.bilibili.com/account','https://zhuanlan.zhihu.com/write']){
  assert.ok(await page.evaluate(url=>{try{publicTarget(url);return false}catch{return true}},link))
 }
 console.log('PASS rejected non-public routes')
 await c.close()
 }finally{
  python.kill();await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
