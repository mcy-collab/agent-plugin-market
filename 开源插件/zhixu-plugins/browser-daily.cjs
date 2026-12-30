const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const samples=require('./examples/daily.cjs')
require('./host.js')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-background-networking','--no-first-run']})
 try{
 for(const width of [1240,390]){
 const context=await browser.newContext({offline:true,viewport:{width,height:840}})
 const p=await context.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')})
 p.setDefaultTimeout(3500)
 await p.goto(pathToFileURL(require('path').resolve('offline.html')).href)
 const click=text=>p.getByRole('button',{name:text,exact:true}).first().click()
 const close=()=>click('关闭 ×')
 const search=t=>p.locator('#query').fill(t)
 const show=async()=>p.locator('article button').first().click()
 const has=async t=>assert.ok((await p.locator('body').innerText()).includes(t),t)
 for(const [k,sample]of Object.entries(samples)){
  const m=JSON.parse(Zhixu.bundle('zhixu.'+k))
  await search(m.name);await show()
  await has(m.name+' · 1.1.0')
  await click('同意并安装')
  for(const f of m.fields){
   const input=p.getByLabel(f.label,{exact:true}).first()
   if(f.type==='select')await input.selectOption(sample[f.name])
   else await input.fill(String(sample[f.name]))
  }
  await click('保存记录');await has(sample.title)
  assert.equal(await p.locator('.record').count(),1)
  if(k==='menu'){
   await click('本次允许按库存抽');await has('本次按库存名称筛选')
  }
  if(k==='knowledge'){
   await p.getByLabel('搜索本插件记录').fill('第七天')
   await clickSummary('查看详情')
   await has('第七天出现新叶')
  }
  async function clickSummary(name){await p.locator('summary').filter({hasText:name}).first().click()}
  await click('编辑');await p.locator('.fieldgrid input').first().fill('改名样本')
  await click('保存修改');await has('改名样本')
  assert.ok(await p.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+1}),'overflow '+m.name)
  await close();await p.reload();await search(m.name);await show();await has('改名样本')
  if(k==='pantry'){await click('编辑');await p.locator('.fieldgrid input').first().fill(sample.title);await click('保存修改')}else{
   await click('移除');await click('保留')
   await click('移除');await click('确认删除');assert.equal(await p.locator('.record').count(),0)
  }
  await close();console.log('PASS offline',width,m.name)
 }
 await search('');await click('社媒阅读');await click('同意并安装')
 await click('小红书');await click('一键分析');await has('需核对的表述')
 await click('收进知识库');await click('取消收录')
 await click('收进知识库');await click('确认存入知识库');await has('已写入「知识库」')
 await click('转成选题');await click('确认存入选题排期');await has('已写入「选题排期」')
 await click('加入对比');await click('微信公众号');await click('一键分析');await click('加入对比')
 await click('一键对比');await has('样本对比 · 2 条')
 if(process.env.CAPTURE)await p.screenshot({path:'../analysis-'+width+'.png'})
 await close();await has('已安装 · 22')
 for(const q of ['知识库','选题排期']){
  await search(q);await show();await has('阳台种薄荷');assert.equal(await p.locator('.record').count(),1);await close()
 }
 console.log('PASS explicit local article to knowledge and content with cancel / confirm',width)
 await search('')
 assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 if(process.env.CAPTURE)await p.screenshot({path:'../market-'+width+'.png'})
 console.log('PASS comparison, offline, 0 HTTP requests',width)
 await context.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
