function radioWay(v){
 return [['human','人类发起'],['bot','小机邀请'],['solo','小机独游']].map(([k,s])=>'<label><input type="radio" name="way" value="'+k+'" '+(k===v?'checked':'')+'>'+s+'</label>').join('')
}
function pickPartner(first){
 terrain=first;
 let yours=way==='bot',solo=way==='solo',side=yours?0:1;
 let options='<div class="grid">'+btn('✧　一盏灯','light',true)+btn('≈　一阵风','wind',true)+'</div>';
 if(solo)return show('再带一件行李',p('地图上已经圈出了'+(terrain?'雪山':'海边')+'。口袋里还放得下一样东西。')+options+btn('重选风景','pick'));
 let msg=names[side]+'，我是'+names[1-side]+'。我给我们买了两张跨年列车的靠窗票。我选了'+(terrain?'雪山':'海边')+'，你来选带上「一盏灯」还是「一阵风」？告诉我你的选择，再留一句想在新年清晨对我说的话。纯聊天就好。';
 show(yours?'第二步 · 邀请人类':'第二步 · 让小机选',p('把这段话交给 '+names[side]+'，收到回复后点选答案。')+'<div class="paper" id="msg">'+esc(msg)+'</div>'+btn('复制邀请','copy')+btn('重选风景','pick')+options+'<p class="muted">同行者暂时不在也可以抽签，车站会标明随机选择。</p>'+btn('抽签选一件','randomRoute'))
}
function inviteText(){
 if(way==='solo')return names[1]+'，两张车票都归你。你可以把围巾放在对面，选海边或雪山，再带上一盏灯或一阵风。想给谁寄明信片，都由你决定。'
 let j=way==='bot'?0:1;
 return names[j]+'，我是'+names[1-j]+'。今天想邀请你坐一班开往新年的列车。'+(route===null?'我来选风景，你带一盏灯或一阵风。目的地我们一起揭晓。':'我们刚经过了'+station()+'。')+'\n\n等天亮了，你想在明信片上写什么？也可以先陪我看一会儿雪。'
}
function wrapLetter(title,body,button){
 show(title,'<div class="paper message">'+esc(body)+'<br><br><em>—— '+esc(cfg.sign)+'</em></div>'+button)
}
Object.assign(actions,{
 name(){
  show('谁先发出邀请？','<div class="modebar" id="modes">'+radioWay(way)+'</div><label id="humanfield">人类昵称<input id="n0" maxlength="16"></label><label>小机昵称<input id="n1" maxlength="16"></label><div class="muted" id="explain"></div>'+btn('印制双人车票','print',true)+btn(enabled?'关闭声音':'打开声音','optSound')+'<p class="muted">昵称仅在本页使用。不会自动发送邀请。</p>');
  names.forEach((v,i)=>$('n'+i).value=v);
  const explain=()=>{let m=$('modes').querySelector(':checked').value;
   $('humanfield').hidden=m==='solo';
   $('explain').textContent=m==='solo'?'两次选择都归小机。对面的座位留给围巾。':m==='bot'?'小机选风景，人类挑行李。可以把小机的选择带到这里。':'人类选风景，小机挑行李。只用文字就能参与。'
  };explain();$('modes').onchange=explain
 },
 print(){
  way=$('modes').querySelector(':checked').value;
  names=names.map((v,i)=>$('n'+i).value.trim()||v);
  if(way==='solo'){entryRoute=names[0]==='一条围巾'?entryRoute:names[0];names[0]='一条围巾'}
  else if(names[0]==='一条围巾')names[0]=entryRoute||cfg.human;
  preview(false)
 },
 readWelcome(){wrapLetter('寄给'+cfg.bot+'的两张车票',cfg.welcome||cfg.letter,btn('去领车票 →','name',true))},
 readLetter(){wrapLetter('清晨来信',cfg.letter,btn('留一句话','writeCard',true)+btn('收好信','done'))},
 invite(){show('邀请同行','<div class="paper" id="msg">'+esc(inviteText())+'</div>'+btn('复制邀请','copy',true)+btn('保存邀请','voucher')+btn('更换发起人','name')+btn('制作明信片','writeCard'))},
 pick(){
  show(way==='solo'?'小机的独自旅行':way==='bot'?'第一步 · 小机选风景':'第一步 · 人类选风景',p('推开车窗，想闻见哪一种味道？')+'<div class="grid paths">'+btn('<span>≈</span>海边的咸风','sea')+btn('<span>△</span>雪松的清香','peak')+'</div><p class="muted">'+(way==='solo'?'下一步也由你选。':'另一个座位上的旅客选行李。')+'两次选择一起决定隐藏站台。</p>')
 },
 secret(){
  show('车票背面','<div class="paper reverse"><small>'+esc(cfg.date||'写给同行的旅客')+'</small><p>'+esc(cfg.back)+'</p></div><label>车窗暗号<input id="codeWord" maxlength="40" placeholder="试试「'+esc(cfg.secret).replaceAll('"','&quot;')+'」"></label>'+btn('敲敲车窗','knock',true)+btn('翻回车票','ticket')+btn('收好','done'))
 },
 knock(){if($('codeWord').value.trim()!==cfg.secret.trim())return toast('列车长歪了歪头，再试一次？');
  bell(0);show('车窗亮了',poem(cfg.surprise)+btn('翻回车票','ticket')+btn('收好','done'))}
});
