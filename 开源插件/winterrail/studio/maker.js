// Each output is assembled from the fixed program and chosen fields only.
// The current DOM, chat drafts, canvas data and local filenames stay out of the gift.
function encodeGift(data){
 const settings=JSON.stringify(data).replaceAll('<','\\u003c');
 const close='<'+'/script>';
 return '<!doctype html><html lang="zh-CN"><head>'+pageMeta+'<style id="design">'+$('design').textContent+'</style></head><body><script id="config" type="application/json">'+settings+close+'<script id="engine">'+$('engine').textContent+close+'</body></html>'
}
let draft=null;
const sections=[
 ['旅客与车票',[['human','人类昵称',16],['bot','小机昵称',16],['relation','票面关系或称呼',12],['date','纪念日或一句短注',22],['number','纪念票号 · 留空自动生成',22],['destination','目的地',10],['seatA','座位一',8],['seatB','座位二',8]]],
 ['封面与署名',[['title','礼物标题',10],['sub','标题上方的小字',16],['intro','上车前的话',34],['sign','落款',24]]],
 ['车票背面与彩蛋',[['back','票背故事',420],['secret','车窗暗号 · 页面会给提示',16],['surprise','答对后出现的彩蛋',220],['gifts','红包内容 · 每行一项',320]]],
 ...['海边与灯','海边与风','雪山与灯','雪山与风'].map((s,i)=>['路线 '+(i+1)+' · '+s,[['place'+i,'站名',8],['story'+i,'窗外故事 · 推荐两行短句',42]]]),
 ['清晨的信',[['line1','晨光序言 · 上句',22],['line2','晨光序言 · 下句',22],['final','清晨标题',12],['letter','写给乘客的整封信',2000]]]
];
function fields(list){
 return list.map(([key,label,max])=>'<label>'+label+(max>40?'<textarea':'<input')+' id="edit-'+key+'" maxlength="'+max+'"'+(max>40?'></textarea>':'>')+'</label>').join('')
}
function initMaker(){
 if(!draft){
  draft=JSON.parse(JSON.stringify(cfg));draft.human=names[0]==='一条围巾'?cfg.human:names[0];draft.bot=names[1];draft.way=way;
  draft.places.forEach(([n,s],i)=>{draft['place'+i]=n;draft['story'+i]=s})
 }
 show('制作一份礼物','<div id="editor"><p class="muted">点开任意一节修改。导出后，对方只要打开一个网页。</p><section id="sampler"><small></small><strong></strong><div></div><b></b></section><div class="modebar" id="editorWay">'+radioWay(draft.way)+'</div>'+
 sections.map(([title,list],i)=>'<details '+(!i?'open':'')+'><summary>'+title+'</summary>'+fields(list)+'</details>').join('')+
 '<details><summary>色调、站台背景与配乐</summary><label>车窗色调<select id="tint"><option value="blue">深蓝雪夜</option><option value="green">松林薄荷</option><option value="violet">紫藤暮色</option></select></label><label>站台照片 · JPG 或 PNG，最多 5 MB<input type="file" id="poster" accept="image/jpeg,image/png"></label><div id="pictureState"></div>'+btn('恢复手绘星空','clearPoster')+'<label>配乐<select id="musicMode"><option value="music">列车原声或已选 MP3</option><option value="effects">只保留音效</option></select></label><label>替换成自己的 MP3 · 最多 5 MB<input id="song" type="file" accept="audio/mpeg,.mp3"></label><div id="musicState"></div>'+btn('恢复列车原声','defaultTrack')+'<p class="muted">只选可以分享的素材。图片会缩放，音乐会整段嵌入，包括文件里的元数据。</p></details><p class="muted">导出的网页是明文。包含这里填写的内容和选中的素材，不含游玩时的私信、愿望、批注。刷新前请先保存。</p><div id="err" role="status"></div><div class="tools">'+btn('检查礼物','proof')+btn('导出礼物网页','exportGift',true)+'</div></div>');
 let editor=$('editor');for(let [,list] of sections)for(let [k] of list)$('edit-'+k).value=draft[k];
 $('tint').value=draft.theme;$('musicMode').value=draft.sound;
 editor.oninput=e=>{let a=e.target;if(a.id.startsWith('edit-'))draft[a.id.slice(5)]=a.value;
 if(a.id==='tint')draft.theme=a.value;if(a.id==='musicMode')draft.sound=a.value;if(a.name==='way')draft.way=a.value;sample()};
 $('poster').onchange=()=>asset('poster');$('song').onchange=()=>asset('song');sample()
}
function sample(){
 if(!$('sampler'))return;
 let s=$('sampler');s.dataset.hue=draft.theme;
 s.style.backgroundImage=draft.image?'linear-gradient(#06193380,#061933b5),url('+draft.image+')':'';
 [draft.sub,draft.title,draft.intro,draft.human+'   ×   '+draft.bot].forEach((v,i)=>s.children[i].textContent=v);
 $('musicState').textContent=draft.sound==='effects'?'仅音效':draft.music===cfg.music?'列车原声':'已嵌入所选 MP3';
 $('pictureState').textContent=draft.image?'已选站台照片':'手绘星空'
}
let pending=0;
async function asset(id){
 const file=$(id).files[0],root=$('editor');if(!file)return;pending++;
 try{
  if(file.size>5242880||!file.size)throw Error('素材需小于 5 MB 且有内容。');
  const data=await new Promise((ok,fail)=>{let f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>fail(Error('无法读取文件'));f.readAsDataURL(file)});
  if(id==='poster'){
   if(!/^data:image\/(jpeg|png);base64,/.test(data))throw Error('请选择 JPG 或 PNG');
   let im=new Image();im.src=data;await im.decode();let s=Math.min(1,1440/Math.max(im.width,im.height));
   let c=paper(Math.max(1,Math.round(im.width*s)),Math.max(1,Math.round(im.height*s)));c.drawImage(im,0,0,c.canvas.width,c.canvas.height);
   if(root.isConnected)draft.image=c.canvas.toDataURL('image/jpeg',.84)
  }else{
   if(!/\.mp3$/i.test(file.name))throw Error('请选择 MP3');
   let music='data:audio/mpeg;base64,'+data.split(',')[1];
   await new Promise((ok,fail)=>{const audio=new Audio();audio.onloadedmetadata=ok;audio.onerror=()=>fail(Error('浏览器无法播放这段音乐'));audio.src=music});
   if(root.isConnected){draft.music=music;draft.sound='music';$('musicMode').value='music'}
  }
  if(root.isConnected)sample()
 }catch(e){if(root.isConnected)toast(e.message||'读取失败，原素材未变')}finally{pending--}
}
function cleanGift(){
 if(pending){toast('正在处理素材，请稍候');return}
 let out={...draft,mode:'gift'};
 for(let [,list] of sections)for(let [k,label] of list){
  out[k]=out[k].trim();
  if(!out[k]&&!['date','number'].includes(k)){
   let f=$('edit-'+k);if(f){f.closest('details').open=true;f.focus()}toast('请填写'+label);return
  }
 }
 out.places=routes.map((_,i)=>[out['place'+i],out['story'+i]]);
 for(let i=0;i<4;i++){delete out['place'+i];delete out['story'+i]}
 if(out.sound==='effects')out.music='';
 if(!out.number)out.number=serial;
 return out
}
Object.assign(actions,{
 maker:initMaker,
 clearPoster(){draft.image='';$('poster').value='';sample()},
 defaultTrack(){draft.music=cfg.music;draft.sound='music';$('song').value='';$('musicMode').value='music';sample()},
 proof(){let o=cleanGift();if(!o)return;show('导出前检查','<div class="paper message">'+esc([o.title,o.human+' × '+o.bot+' · '+o.relation,o.number+' · '+o.seatA+' / '+o.seatB,o.date,o.places.map(a=>a.join('　')).join('\n'),o.final,o.letter,'—— '+o.sign].join('\n\n'))+'</div><p class="muted">随网页保存票背、彩蛋、红包和所选素材。请只分享愿意给收件人看的内容。</p>'+btn('返回修改','maker')+btn('导出礼物网页','exportGift',true))},
 exportGift(){let o=cleanGift();if(!o)return;save('WinterRail-Gift.html',new Blob([encodeGift(o)],{type:'text/html;charset=utf-8'}));toast('已请求保存，请到下载中查看')}
});
