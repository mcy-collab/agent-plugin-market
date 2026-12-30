function paper(W,H){
 let canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;let c=canvas.getContext('2d');
 rect(c,0,0,W,H,gradient(c,0,H,'#fff3d5','#f4dfb6'));return c
}
function label(c,str,x,y,size,col,max,align='center',font='Georgia, "Songti SC", serif'){
 c.fillStyle=col;c.font=size+'px '+font;c.textAlign=align;c.fillText(str,x,y,max)
}
function tickets(){
 let c=paper(1200,1230);
 names.forEach((name,j)=>{
  let dark=j?'#185457':'#11334c',accent='#ac482f';
  c.save();c.translate(0,j*615);
  boxy(c,17,17,1166,581,25,dark);boxy(c,25,25,1150,565,18,'#fae9c7');
  boxy(c,41,41,1118,88,12,dark);label(c,'✦   W I N T E R   R A I L    /    2 0 2 7',82,99,36,'#ffedbb',690,'left');
  label(c,'靠窗    '+(j?cfg.seatB:cfg.seatA),1110,99,35,'#ffedbb',340,'right');
  for(let i=0;i<32;i++)rect(c,845,139+i*14,2,7,'#987351');
  label(c,'2026    →    '+cfg.destination,442,247,73,dark,705);
  label(c,name,442,335,63,accent,696);label(c,station()+'   ·   '+cfg.relation,442,409,37,dark,699);
  label(c,serial+(cfg.date?'   /   '+cfg.date:''),442,477,31,dark,720);
  for(let i=0;i<112;i++)rect(c,105+i*6,497,1+((serial.charCodeAt(i%serial.length)+i)%4),42,dark);
  label(c,'乘 车 日',1007,211,32,dark,256);label(c,stampDate,1007,267,38,dark,250);
  c.save();c.translate(1004,416);c.rotate(-.17);
  for(let n of [92,101]){c.strokeStyle=accent;c.lineWidth=4;c.beginPath();c.arc(0,0,n,0,tau);c.stroke()}
  label(c,punched?'已 检':'纪 念',0,-2,40,accent,150);label(c,'✦  2027  ✦',0,46,27,accent,149);c.restore();
  for(let y of [25,590])circle(c,846,y,17,dark);
  c.restore()
 });return c.canvas.toDataURL('image/png')
}
function photoSheet(){
 let c=paper(1000,1150),scale=Math.max(920/w,880/h);
 c.save();c.beginPath();c.rect(40,40,920,880);c.clip();c.drawImage(world,500-w*scale/2,480-h*scale/2,w*scale,h*scale);c.restore();
 label(c,pair(),500,1010,52,'#124055',880);label(c,stampDate+'   ·   '+station()+'   ·   '+serial,500,1091,28,'#124055',880);
 return c.canvas.toDataURL('image/png')
}
function postcard(){
 const c=paper(1080,1440),ink='#183b4d',rust='#a84735',s=closing.trim();
 const glyphs=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(s),x=>x.segment):Array.from(s);
 if(glyphs.length>290)return null;
 let lines=[],sz;
 for(sz of [60,54,48,44,40,36,32]){
  c.font=sz+'px "Songti SC",serif';lines=[''];
  for(let letter of glyphs){
   if(letter==='\n'){lines.push('');continue}
   let i=lines.length-1;
   if(c.measureText(lines[i]+letter).width>882)lines.push(letter);
   else lines[i]+=letter
  }
  if(lines.length*sz*1.4<=462)break
 }
 if(lines.length*sz*1.4>462)return null;
 c.save();c.translate(34,34);landscape(c,1012,530,route??0,6,true,true);c.restore();
 label(c,'W I N T E R    R A I L     /     2 0 2 7',85,110,26,'#fff0c8',665,'left');
 label(c,'寄自 '+station(),85,175,41,'#fff4d3',690,'left');
 c.save();c.translate(910,160);c.rotate(.13);
 for(let n of [84,93]){c.strokeStyle='#ffe5b4';c.lineWidth=3;c.beginPath();c.arc(0,0,n,0,tau);c.stroke()}
 label(c,'晨光邮局',0,-8,31,'#ffedbc',138);label(c,'✦  01.01  ✦',0,37,23,'#ffedbc',130);c.restore();
 label(c,'致　'+(way==='solo'?'未来的我':names[0]),94,657,40,rust,872,'left');
 lines.forEach((str,i)=>label(c,str,94,907+(i-(lines.length-1)/2)*sz*1.4+sz*.35,sz,ink,890,'left','"Songti SC",serif'));
 label(c,'—— '+names[1],985,1210,43,ink,865,'right');
 line(c,82,1277,998,1277,'#c2a072',2);
 label(c,stampDate,92,1355,33,rust,300,'left');label(c,serial,991,1355,30,ink,500,'right');
 star(c,482,1341,10,rust);
 return c.canvas.toDataURL('image/png')
}
