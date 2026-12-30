const routes=cfg.places;
let route=null,terrain=0,closing='',showTime=null,drawn=false;
const station=()=>route===null?'冬夜特快':routes[route][0];
const stampDate=new Date(Date.now()+8*3600000).toISOString().slice(0,10).replaceAll('-','.');
const serial=cfg.number||'WR-'+stampDate.slice(2).replaceAll('.','')+'-'+Math.random().toString(36).slice(2,8).toUpperCase().padEnd(6,'0');
function page(i){
 if(i!==4&&i!==5)backTo=-1;
 transition++;previewEnd=0;countdownValue=null;watching=false;showTime=null;
 if(box.open)box.close();scene=i;mark=t;traces=[];sparks=[];burstAt=t;skyTime=-100;
 let [a,b,c]=towns[i]||[],car=i>0&&i<4;
 if(car)c=cabinCopy[i];
 if(i===2){a='加停一站　·　'+(drawn?'抽签揭晓':way==='solo'?'独自远行':'两个人的选择');[b,c]=routes[route].map(esc)}
 if(i===4){b='你好，<em>2027</em>';c='烟花过后，请留意那一扇扇亮起来的窗。'}
 document.body.classList.toggle('trip',car);document.body.classList.toggle('sunrise',i===5);
 let story='<div class="hero"><small>'+a+'</small><h1>'+b+'</h1><p id="nightText">'+c+'</p><div class="steps">'+(car?[1,2,3,4].map(j=>'<b class="'+(j<=i?'on':'')+'"></b>').join(''):'')+'</div></div>';
 if(i===5)story='<div class="hero end"><small>2027　·　清晨来信</small><p>'+esc(cfg.line1)+'<br>'+esc(cfg.line2)+'</p><h1>'+esc(cfg.final)+'</h1><button class="paperLink" data-do="readLetter">拆开清晨的信　✉</button>'+(closing.trim()?'<div class="lastline">'+esc(closing)+'<br>—— '+esc(names[1])+'</div>':'')+'</div>';
 let extra=car?'<button id="stageBtn" data-do="secret">靠窗座位　'+esc(cfg.seatA)+' · '+esc(cfg.seatB)+'</button><button id="cat" aria-label="摸摸窗边的黑猫" data-do="cat"></button>':'';
 if(i>=4&&backTo>=0&&backTo!==i)extra='<button id="stageBtn" data-do="backToSeat">←　回到原站</button>';
 let buttons=[btn('领取双人车票　→','name',true),btn('留一句回忆','memory')+btn('一起选站 →','next',true),btn('许个愿','wish')+btn('去下一站 →','next',true),btn('写时间胶囊','letter')+btn('抵达新年 →','next',true),btn('逛游园会','park')+btn('去看日出 →','dawn',true),btn('游园会','park')+btn(closing.trim()?'看明信片':'请小机写最后一句',closing.trim()?'postcard':'writeCard',true)][i];
 if(!i){
  buttons=btn(mail?'拆开来信 →':'领取双人车票　→',mail?'readWelcome':'name',true)+(studio?btn('制作礼物','maker'):(personal?btn('翻看票背','secret'):''));
 }
 if(i>=4&&resumeDraft)buttons=btn('继续写','resume',true)+btn('逛游园会','park');
 $('screen').innerHTML=story+extra+'<div class="actions">'+buttons+'</div>';
 build();
 if(i===4&&backTo<0&&!resumeDraft)beginShow();
 if(i===5&&backTo===5)backTo=-1
}
function beginShow(){skyTime=t;showTime=t;if(stop)paint()}
function choose(item,random=false){route=terrain*2+item;drawn=random;clack();box.close();travel(2)}
Object.assign(actions,{
 bag(){show('随身行囊','<div class="strap">'+esc(pair())+'<br>'+esc(serial)+'　·　'+esc(station())+'</div><div class="grid">'+btn('双人纪念票','ticket')+btn('回信明信片','writeCard')+btn('邀请同行','invite')+btn('时间胶囊','letter')+btn('记忆海','memory')+btn('共同愿望','wish')+btn('跨年倒数','timer')+btn('游园会','park')+btn('清晨来信','readLetter')+(studio?btn('制作礼物','maker'):btn('车票背面','secret'))+'</div><p class="muted">仅在本页暂存。关闭前请下载想留的信和纪念品。</p>'+btn('返回始发站','again')+btn('继续乘车','done',true))},
 sea(){pickPartner(0)},peak(){pickPartner(1)},light(){choose(0)},wind(){choose(1)},randomRoute(){choose(Math.floor(Math.random()*2),true)},
 dawn(){page(5)},night(){page(4);beginShow()},
 writeCard(){
  let msg=names[1]+'，我们在跨年列车上看完了烟花。天快亮了，请你在明信片上写下最后一句话吧。只要这句话，建议不超过 60 字。';
  show('明信片的最后一句','<div class="paper" id="msg">'+esc(msg)+'</div>'+btn('复制给小机','copy')+(letters[1].trim()?btn('从回信里选一句','excerpt'):'')+'<label>粘贴 '+esc(names[1])+' 的原话<textarea id="closing" maxlength="6000" placeholder="这句话留给它自己写。">'+esc(closing)+'</textarea></label><p class="muted">只把这一栏、昵称、站名、乘车日和票号印上去。整封信和愿望留在行囊里。</p>'+btn('预览明信片','postcard',true)+btn('回到车窗','returnCard'))
 },
 returnCard(){if(scene===5)page(5);else box.close()},
 excerpt(){show('选一句印在卡上',p('点一句带回编辑页，原信保持不变。')+'<div id="phrases"></div>'+btn('返回编辑','writeCard'));let list=$('phrases');for(let item of letters[1].split(/(?<=[。！？!?])|\n/).filter(s=>s.trim())){let b=document.createElement('button');b.textContent=item;b.onclick=()=>{closing=item;actions.writeCard()};list.append(b)}},
 postcard(){
  if(!closing.trim()){if(!$('closing'))actions.writeCard();return toast('还在等小机的那句话呀')}
  let data=postcard();if(!data){if(!$('closing'))actions.writeCard();return toast('放不下啦，请选短一点的一句')}
  media=data;show('寄自'+station(),'<img alt="回信明信片，长按可保存" src="'+data+'">'+btn('保存明信片','saveCard',true)+btn('修改','writeCard')+btn('去看日出','dawn')+'<p class="muted">分享前请检查昵称和原话。手机可长按图片保存。</p>')
 },
 saveCard(){save(serial+'-Postcard.png',media)}
});
box.addEventListener('close',()=>{if(!box.open&&scene===5&&($('closing')||$('content').querySelector('[data-do=saveCard]'))&&!watching)page(5)});
