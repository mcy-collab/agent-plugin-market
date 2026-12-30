let names=[cfg.human,cfg.bot],wish='',letters=['',''],gift='',luck='';
const btn=(label,id,gold=false)=>'<button class="'+(gold?'gold':'')+'" data-do="'+id+'">'+label+'</button>',esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),pair=()=>names.join(' × '),show=(title,str)=>{$('content').innerHTML='<h2>'+esc(title)+'</h2>'+str;$('content').scrollTop=0;if(!box.open)box.showModal();box.scrollTop=0},p=s=>'<p>'+esc(s)+'</p>',poem=s=>'<div class="poem">'+esc(s)+'</div>';
function toast(s){$('toast').textContent=s;$('toast').hidden=false;setTimeout(()=>$('toast').hidden=true,2100)}
const towns=[[esc(cfg.sub),esc(cfg.title).replace('，','，<wbr>'),esc(cfg.intro)],['第一站　·　回望','记忆海','海面上那些闪烁的灯，\n是今年说过的每一句「在吗」。'],['第二站　·　抬头','愿望原野','风车转过一圈，\n你想和谁一起完成哪件小事？'],['第三站　·　留白','未完成的梦','有些愿望可以慢慢来。\n没写完的故事，也准许带上车。'],['终点站　·　跨年游园会','你好，2027','这一站，终于可以一起看烟花了。']];

let backTo=-1,handTime=0, previewEnd=0, countdownValue=null, autoPlayed=false, transition=0, punched=false, resumeDraft='', watching=false;
const target=Date.UTC(2026,11,31,16),started=Date.now();
const cabinCopy=['', '海面上那些闪烁的灯，\n是今年说过的每一句「在吗」。','等摩天轮升到最高处，\n我们就给明年许个小小的愿望。','有些愿望可以慢慢来。\n没写完的故事，也准许带上车。'];
function travel(i){
 if(stop){page(i);return}
 const seq=++transition;
 $('film').classList.remove('cut');void $('film').offsetHeight;$('film').classList.add('cut');
 setTimeout(()=>{if(seq===transition)page(i)},380)
}
function preview(photo){
 media=photo?photoSheet():tickets();
 let pic='<img alt="双人纪念图，可长按保存" src="'+media+'">';
 if(!photo)pic='<div class="ticket">'+pic+'<div class="seal">已检<br>2027</div><div class="seal">已检<br>2027</div></div>';
 show(photo?'跨年拍立得':'两张靠窗的车票',pic+btn('保存图片','png')+(photo?btn('回游园会','park'):btn('翻到背面','secret')+btn(scene?'关好行囊':'检票登车 →',scene?'done':'board',true))+'<p class="muted">手机也可以长按图片保存。</p>')
}
function launch(){
 if(!strokes.length)return toast('先画一笔吧');
 page(4);showTime=null;skyTime=-100;traces=strokes.slice();handTime=t;boom();paint()
}
function finale(){
 if(previewEnd&&returnScene!==4)backTo=returnScene;
 page(4);beginShow();bell(0);bell(1.6);bell(3.2);
 fire(w*.24,h*.29,'#ffdf90');fire(w*.76,h*.41,'#91fcef');paint()
}
function countdown(n,live){
 if(live){backTo=-1;previewEnd=0}
 if(countdownValue===n&&watching)return;
 if(!watching){
  if(box.open){
   resumeDraft=$('closing')?'writeCard':$('l0')?'letter':$('memo')?'memory':$('wish')?'wish':'';
   box.close()
  }
  document.body.classList.remove('sunrise');showTime=null;transition++;watching=true;document.body.classList.remove('trip');scene=4;traces=[];sparks=[];skyTime=-100;build();
 }
 countdownValue=n;burstAt=t+2;
 $('screen').innerHTML='<div class="hero"><small>'+(live?'北京时间　·　跨年夜':'试放烟花　·　不影响零点')+'</small><h1 class="count">'+n+'</h1><p>准备好了吗？</p></div>'+(live?'':'<div class="actions">'+btn('取消预演','cancel')+'</div>');
 tone(610,0,.15,.07)
}
let returnScene=0;
function clockTick(now=Date.now()){
 let secs=Math.ceil((target-now)/1000),pad=n=>String(n).padStart(2,'0');
 let stamp=secs>0?[pad(Math.floor(secs/3600)),pad(Math.floor(secs/60)%60),pad(secs%60)].join(':'):'新年快乐';
 $('clock').classList.toggle('after',secs<=0);
 if($('clock').textContent!==stamp)$('clock').textContent=stamp;
 if(started<target&&!autoPlayed&&secs<=10){
  if(now>=target){
   autoPlayed=true;
   if(now-target<60000){if(!watching)countdown(0,true);finale();return}
   if(watching){page(4);return}
  }else{previewEnd=0;countdown(secs,true);return}
 }
 if(previewEnd){if(now>=previewEnd)finale();else countdown(Math.ceil((previewEnd-now)/1000),false)}
}

function save(file,data){let a=document.createElement('a');a.href=typeof data==='string'?data:URL.createObjectURL(data);a.download=file;document.body.append(a);a.click();a.remove();if(a.href.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
