const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const {render}=require('./build.cjs');
const boot=source=>{
 let issues=[],downloads=[];
 let {window:w}=new JSDOM(source,{runScripts:'dangerously',beforeParse(w){
  w.matchMedia=()=>({matches:true});w.requestAnimationFrame=()=>{};w.setTimeout=f=>f();
  w.addEventListener('error',e=>issues.push(e.message));
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
  w.HTMLCanvasElement.prototype.getContext=function(){return new Proxy({canvas:this},{get(o,k){return k in o?o[k]:(...a)=>({addColorStop(){}})}})};
  w.HTMLCanvasElement.prototype.toDataURL=()=>'data:image/png;base64,AA==';
  w.URL.createObjectURL=blob=>{downloads.push(blob);return 'blob:test'};w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=()=>{}
 }});
 const el=id=>w.document.getElementById(id),click=k=>{const b=w.document.querySelector('dialog[open] [data-do="'+k+'"]')||w.document.querySelector('main [data-do="'+k+'"]');assert(b,k);b.click()},fill=(id,text)=>{el(id).value=text;el(id).dispatchEvent(new w.Event('input',{bubbles:true}))};
 const close=()=>{assert.deepEqual(issues,[]);w.close()};
 assert.deepEqual(issues,[]);return {w,el,click,fill,close,downloads}
};
(async()=>{
 const a=boot(render()),{click,fill,el}=a;
 el('bag').click();click('letter');fill('l0','KEEP_OUT_LETTER');fill('wish','KEEP_OUT_WISH');click('done');
 click('maker');fill('edit-title','风中的礼物');fill('edit-bot','旅客乙');fill('edit-human','旅客甲');fill('edit-seatA','5A');fill('edit-place0','望潮湾');
 fill('edit-story0','第一朵浪花');fill('edit-number','F-231');fill('edit-secret','月光');fill('edit-surprise','一朵小花');fill('edit-letter','交给你 <星星> & "晴天"');fill('edit-sign','远方');fill('tint','green');
 click('proof');assert(el('content').textContent.includes('望潮湾'));click('exportGift');
 let text=await new Promise((res,rej)=>{const r=new a.w.FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsText(a.downloads.at(-1))});
 assert(!text.includes('KEEP_OUT_'));a.close();
 let b=boot(text);assert(!b.el('screen').querySelector('[data-do=maker]'));assert.equal(b.w.document.title,'风中的礼物 · 冬夜特快');assert.equal(b.w.document.body.dataset.palette,'green');
 b.click('name');assert.equal(b.el('n1').value,'旅客乙');b.click('print');b.click('secret');b.fill('codeWord','月光');b.click('knock');assert(b.el('content').textContent.includes('一朵小花'));b.click('ticket');b.click('board');b.click('next');b.click('sea');b.click('light');assert(b.el('screen').textContent.includes('望潮湾'));b.click('next');b.click('next');b.click('dawn');b.click('readLetter');assert(b.el('content').textContent.includes('交给你 <星星> & "晴天"'));b.close();
 if(process.argv[2])fs.writeFileSync(process.argv[2],text);
 console.log('PASS | edited, downloaded, reopened, read changed letter, visited custom station, revealed secret, no private drafts');
 const src=process.argv.slice(3);
 for(let file of src){
  let d=boot(fs.readFileSync(file,'utf8')),obj=JSON.parse(d.el('config').textContent);
  if(obj.mode==='pen'){d.click('readWelcome');assert(d.el('content').textContent.includes(obj.bot));d.click('name')}else d.click('name');
  assert.equal(d.el('n1').value,obj.bot);d.click('print');d.click('board');d.click('next');d.click('peak');d.click('wind');assert(d.el('screen').textContent.includes(obj.places[3][0]));d.close()
 }
 if(src.length)console.log('PASS | other builds opened and boarded:',src.length);
 for(let way of ['bot','solo']){
  let d=boot(render({way}));d.click('name');d.click('print');d.click('board');d.click('next');d.click('sea');assert(d.el('content').textContent.includes(way==='solo'?'再带一件行李':'邀请人类'));d.click('light');d.close()
 }
 console.log('PASS | small-machine invitation and solo routes')
})().catch(e=>{console.error(e);process.exitCode=1})
