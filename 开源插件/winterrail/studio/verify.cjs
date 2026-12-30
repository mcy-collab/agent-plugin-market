const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('assert');
for(const [width,height] of [[390,844],[1440,900],[375,667],[844,390]]){
let record=[],errors=[],files=[],frames=[],draws=0;
let {window:w}=new JSDOM(fs.readFileSync('WinterRail-Studio.html','utf8'),{runScripts:'dangerously',beforeParse(w){
Object.defineProperty(w.document,"hidden",{value:false,configurable:true});let fakeNow=Date.UTC(2026,11,31,13);w.Date.now=()=>fakeNow;w.advance=ms=>{fakeNow+=ms;w.clockTick(fakeNow)};
Object.assign(w,{setTimeout:f=>f(),innerWidth:width,innerHeight:height,matchMedia:()=>({matches:width===375}),requestAnimationFrame:f=>frames.push(f)});
w.addEventListener('error',e=>errors.push(e.message));
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
w.Element.prototype.animate=()=>{};w.HTMLCanvasElement.prototype.getContext=function(){return new Proxy({canvas:this},{get(o,k){if(k in o)return o[k];if(k==='measureText')return str=>({width:Array.from(str).length*40});if(k==='fillText')return s=>record.push(s);return (...a)=>{draws++;assert(!a.includes(NaN));return {addColorStop(){}}}}})};w.HTMLCanvasElement.prototype.toDataURL=()=>'data:image/png;base64,AA==';w.URL.revokeObjectURL=()=>{};w.URL.createObjectURL=blob=>{files.push(blob.size);return 'blob:x'};w.HTMLAnchorElement.prototype.click=function(){files.push(this.download)}
}});
let $=id=>w.document.getElementById(id),act=k=>{let el=w.document.querySelector('dialog[open] [data-do="'+k+'"]')||w.document.querySelector('main [data-do="'+k+'"]');assert(el,k);el.click()},fill=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new w.Event('input',{bubbles:true}))};
frames.shift()(90);act('name');fill('n0','<b>试</b>');act('print');act('png');act('secret');act('ticket');act('board');act('cat');act('done');$('clock').click();act('countdown');w.advance(5000);act('backToSeat');act('memory');fill('memo','<晚安>');act('done');act('next');act(width===390||width===844?'sea':'peak');act(width===390||width===375?'light':'wind');
const stopName={390:'守灯人海岬',844:'白帆渡口',375:'山顶观星台',1440:'风车雪谷'}[width];assert($('screen').textContent.includes(stopName));act('wish');fill('wish','海边');act('done');act('next');act('letter');fill('l0','你好');fill('l1','回信');act('capsule');act('done');act('next');act('park');act('fish');for(let i=0;i<3;i++)w.document.querySelector('#pool button:enabled').click();act('park');act('gift');act('coupon');act('park');act('luck');act('park');act('photo');act('png');act('park');act('draw');let pad=$('pad');pad.setPointerCapture=()=>{};pad.getBoundingClientRect=()=>({width:200,height:180,left:0,top:0});pad.onpointerdown({clientX:40,clientY:70});act('launch');$('bag').click();act('invite');act('voucher');assert.equal($('content').querySelector('b'),null);assert.equal(files.length,8);$('close').click();$('clock').click();act('countdown');assert.equal(w.document.querySelector('.count').textContent,5);
w.advance(5000);assert($('screen').textContent.includes('2027'));act('park');act('letter');
assert.equal($('l0').value,'你好');fill('l0','零点还在写');w.advance(10780000);
assert.equal(w.document.querySelector('.count').textContent,10);w.advance(10000);act('resume');assert.equal($('l0').value,'零点还在写');
act('done');w.advance(1200);assert(!$('box').open);
$('bag').click();act('writeCard');act('excerpt');$('phrases').querySelector('button').click();assert.equal($('closing').value,'回信');
fill('closing','我在这里等日出。<b>雪</b>');record.length=0;act('postcard');act('saveCard');assert(record.join('').includes('我在这里等日出'));assert(!record.join('').includes('零点还在写'));assert(record.join('').includes(stopName));
act('dawn');assert.equal($('screen').querySelector('b'),null);assert($('screen').textContent.includes('下一页，留给你们写'));
act('postcard');act('writeCard');fill('closing','长'.repeat(400));act('postcard');assert($('closing'));fill('closing','');act('postcard');assert($('closing'));act('returnCard');
act('park');act('night');for(let i=0;i<260;i++)frames.shift()(2000+i*70);if(width!==375)assert($('screen').textContent.includes('下一页，留给你们写'));
act('park');act('timer');act('done');act('park');act('again');$('clock').click();act('countdown');act('cancel');assert($('screen').textContent.includes('领取双人车票'));
$('clock').click();act('countdown');w.advance(5000);Object.defineProperty(w.document,'hidden',{value:true,configurable:true});for(let i=0;i<260;i++)frames.shift()(25000+70*i);
assert($('screen').textContent.includes('回到原站'));act('backToSeat');act('name');act('print');act('board');act('next');act('sea');act('randomRoute');assert($('screen').textContent.includes('抽签揭晓'));
assert.deepEqual(errors,[]);console.log(width,height,'DOM PASS',draws,'mock rendering calls',files.join(' '));w.close()}
