const actions={
optSound(){if(enabled)silence();else listen();box.querySelector('[data-do=optSound]').textContent=enabled?'关闭声音':'打开声音'},print(){names=names.map((v,i)=>$('n'+i).value.trim()||v);preview(false)},done(){box.close()},ticket(){preview(false)},photo(){preview(true)},png(){save(serial+(box.querySelector('.ticket')?'-Ticket.png':'-Photo.png'),media)},
async copy(){try{await navigator.clipboard.writeText($('msg').textContent);toast('邀请函已复制')}catch{let s=getSelection();s.removeAllRanges();s.selectAllChildren($('msg'));toast('请长按选中文字复制')}},
voucher(){save('Invitation.txt',new Blob([$('msg').textContent],{type:'text/plain;charset=utf-8'}))},
memory(){show('记忆海',field('今年有哪一句话，你不想忘记？','memo',memo)+btn('收进行囊','done',true))},
wish(){show('摩天轮的最高处','<div style="text-align:center;font-size:68px;color:#f3c979">☸</div>'+field('当我们升到最高处，一起许个愿吧。','wish',wish)+btn('把愿望带走','done',true));if(!stop)$('content').children[1].animate?.([{transform:'rotate(0)'},{transform:'rotate(360deg)'}],{duration:15000,iterations:Infinity})},
letter(){show('写给一年后的我们',field(names[0]+' 写给 '+names[1],'l0',letters[0])+field(names[1]+' 的回信 · 可粘贴','l1',letters[1])+field('共同愿望','wish',wish)+'<p class="muted">另附记忆海留言。下载后可离线拆信，约好 2027 年末再读。文件为明文，无密码或时间锁，请自己保管。</p>'+btn('下载时间胶囊','capsule',true)+btn('做成明信片','writeCard')+btn('继续旅行','done'))},
luck(){luck=['宜重逢。走散的故事，会在下一页碰头。','宜远游。地图空白的地方，留给你们命名。','宜偷懒。今天的雪替你们盖好被子。','宜见面。把那句「改天」写进日历。'][Math.floor(Math.random()*4)];show('新年签',poem(luck)+btn('再摇一次','luck')+btn('回游园会','park'))},
gift(){let options=cfg.gifts.split('\n').map(s=>s.trim()).filter(Boolean);gift=gift||options[Math.floor(Math.random()*options.length)]||'挑选下一站';show('新年红包','<div class="redpack">✦　新 年 快 乐　✦'+poem(names[1]+'\n'+gift)+'</div>'+btn('保存兑换券','coupon')+btn('回游园会','park'))},
coupon(){save('Gift.txt',new Blob([pair()+' · 新年兑换券\n'+gift]))},capsule,fish:game,park,draw,launch};
document.addEventListener('click',e=>{let b=e.target.closest('[data-do]');if(b&&!b.disabled)actions[b.dataset.do]()});$('content').oninput=e=>{let {id,value}=e.target;if(id==='closing')closing=value;if(id==='memo')memo=value;if(id==='wish')wish=value;if(/^l[01]$/.test(id))letters[+id[1]]=value};
