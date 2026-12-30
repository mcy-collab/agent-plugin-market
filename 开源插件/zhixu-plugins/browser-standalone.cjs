const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-background-networking']})
 try{
 for(const width of [1180,390]){
  const c=await b.newContext({offline:true,viewport:{width,height:820}})
  const p=await c.newPage(),problems=[]
  p.setDefaultTimeout(4000)
  p.on('pageerror',e=>problems.push(e.message));p.on('console',m=>{if(m.type()==='error')problems.push(m.text())})
  p.on('request',r=>{if(/^https?:/.test(r.url()))problems.push('network')})
  await p.goto(pathToFileURL(path.resolve('read.html')).href)
  const click=name=>p.getByRole('button',{name,exact:true}).first().click()
  const has=async t=>assert.ok((await p.locator('body').innerText()).includes(t),t)
  const download=async label=>{
   const data=p.waitForEvent('download')
   await click(label);const f=await data
   return fs.readFileSync(await f.path(),'utf8')
  }
  await p.locator('summary').first().click()
  await p.locator('input[type=file]').setInputFiles({name:'fixture.md',mimeType:'text/markdown',buffer:Buffer.from('周末开放 30 个名额。欢迎报名。<script>不执行</script>')})
  await p.getByText('已读入',{exact:false}).first().waitFor()
  await click('一键阅读');await has('欢迎报名')
  await click('一键分析');await has('需核对的表述')
  const report=await download('保存本页结果')
  assert.ok(report.includes('周末开放')&&!report.includes('加入对比'))
  await click('加入对比');await click('微信公众号');await click('一键分析');await click('加入对比')
  await click('一键对比');const comparison=await download('保存对比报告')
  assert.ok(comparison.includes('周末开放')&&comparison.includes('阅览室'))
  assert.equal(await p.locator('.output script').count(),0)
  await click('清空对比')
  await click('抖音快照')
  await p.locator('input[type=file]').setInputFiles('examples/snapshot.json')
  await click('一键分析');await p.getByText('海边散步',{exact:false}).first().waitFor()
  await p.reload()
  assert.equal(await p.locator('textarea').inputValue(),'')
  await click('小红书')
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  if(process.env.CAPTURE)await p.screenshot({path:'../reader-'+width+'.png'})
  assert.deepEqual(problems,[])
  console.log('PASS read.html',width,'offline import, read, analyze, compare, export x2, literal markup, snapshot, no HTTP')
  await c.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
