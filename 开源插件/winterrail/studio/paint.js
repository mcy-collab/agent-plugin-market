function paint(){
 if(scene===5){morning();return}
 if(scene===2&&route!==null){
  landscape(g,w,h,route,t,false);g.drawImage(layer,0,0,w,h);return
 }
 g.drawImage(base,0,0,w,h);backdrop();for(let [x,y,z,p] of stars){g.globalAlpha=.71+.27*Math.sin(p+t);if(z>1.64)star(g,x,y,z*2.4,'#ffe4a8');else circle(g,x,y,z,'#fff4cb')}g.globalAlpha=1;
 let v=(t*74)%(w+280);if(v<w+70){let y=h*(.105+.23*v/w);line(g,v-43,y-43*.23*h/w,v,y,'#ffecb582');circle(g,v,y,1.3,'#fff9c2')}
 animateLayer(far,5);animateLayer(mid,28);
 if(trip)animateLayer(near,136);else{
 if(!scene){let progress=stop||entered?1:Math.min(1,t/4.3);train(g,w*(.818-.98*(1-progress)**2),h*.708-5,Math.min(h/595,w/420),progress*9)}
 sky()}
 for(let [x,y,z,p] of flakes){let xx=(x+t*(trip?-(30+z*24):9)+Math.sin(t+p)*8)%w;if(xx<0)xx+=w;circle(g,xx,(y*2+t*(14+z*13))%h,z+.28,'#efffffaa')}
 g.drawImage(layer,0,0,w,h);
 if(scene===4&&!watching&&showTime!==null)parade();
 if(trip){for(let i=0;i<4;i++){let a=(t*.39+i*.25)%1;g.globalAlpha=(1-a)*.55;circle(g,w*.79-30*Math.min(1,w/450,h/710)+Math.sin(a*6)*4,h*.747-16-a*38,1+4*a,'#ffedce')}g.globalAlpha=1}
}
let last=0;function tick(now){if(!stop&&!document.hidden&&now-last>=32){t+=Math.min(.066,(now-last)/1000);last=now;paint()}requestAnimationFrame(tick)}

// The same place is illustrated at night through the cabin window and again at sunrise.
function landscape(c,W,H,id,time,day,print=false){
 const coast=id<2,S=Math.min(W/505,H/700),Y=H*(print?.73:.663),X=W*(print?.715:.63);
 let state=98341,rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 c.save();rect(c,0,0,W,H,gradient(c,0,H*.74,...(day?['#122f51','#4e7394','#f3a47f','#ffe0a1','#fcbb7a']:['#050f27','#0d2648','#235077','#288797','#86acb4'])));
 const rise=stop?1:Math.min(1,time/7),lift=1-(1-rise)**2;
 let R=Math.min(W,H)*(print?.106:.073),sx=W*(print?.325:W>H?.195:.265);
 let sy=Y-H*(print?.264:day?(coast?.088:.158)+lift*.098:coast?.14:.237);
 glow(c,sx,sy,R*4,day?'#ffdb8899':'#b6f0ff66');circle(c,sx,sy,R,day?'#ffefb7':'#ffeac1');
 if(!day)circle(c,sx-R*.37,sy-R*.25,R*.95,'#346083');
 for(let i=0;i<112;i++){
  let x=rand()*W,y=rand()*H*.51;c.globalAlpha=(.5+.34*Math.sin(i+time))*(day?.44:1);
  star(c,x,y,(.7+rand()*1.5)*Math.max(.85,S),'#fff2c1')
 }
 c.globalAlpha=1;
 for(let i=0;i<24;i++){
  let x=(rand()*W*1.3+time*(1+i%3))%(1.3*W)-.25*W,y=H*(.36+rand()*.23),l=rand()*.29*W;
  path(c,day?'#fff2cd57':'#9bdee429',x,y,x+l*.36,y-H*.005,x+l,y,x+.6*l,y+H*.002)
 }
 for(let j=0;j<3;j++){
  let k=coast?.59:1,top=Y-H*k*(.13-.045*j),width=W/5;
  for(let i=-1;i<6;i++){
   let x=(i+.35+rand()*.42)*width,y=top-H*k*rand()*.113;
   path(c,(day?['#c48576','#9d6d73','#615675']:['#477792','#285273','#153c59'])[j],x-width*1.35,Y+H*.05,x-width*.52,y+(Y-y)*.49,x,y,x+width*.53,y+(Y-y)*.43,x+width*1.4,Y+H*.05);
   path(c,day?'#ffe0b994':'#c5e5ed87',x-width*.45,y+(Y-y)*.42,x,y,x+width*.39,y+(Y-y)*.316,x+width*.14,y+(Y-y)*.22,x+width*.05,y+(Y-y)*.31,x-width*.07,y+(Y-y)*.15)
  }
 }
 rect(c,0,Y-1,W,H-Y+1,gradient(c,Y,H,day?'#df9480':'#276680','#273a55','#0c1f36'));
 for(let i=0;i<260;i++){
  let v=rand(),y=Y+H*.33*v,x=rand()*W,l=(4+rand()*29)*S;
  if(i%3===0)x=sx+(rand()-.5)*R*(1.1+v*2);
  rect(c,x+Math.sin(time*1.5+i)*3*S,y,l,Math.max(.85,S*1.3),i%3?day?'#ffe4cd55':'#78dcdf51':'#ffebacad')
 }
 if(!coast){
  c.save();let preserve=seed;seed=71;
  for(let i=0;i<60;i++)fir(c,rand()*W,Y+3*S,(.26+rand()*.86)*S,'#203952');seed=preserve;c.restore()
 }
 c.save();c.translate(X,Y);c.scale(S,S);
 const ink='#132c43',snow=day?'#ffe1bc':'#cee8e5',red='#bb4e35',brass='#ffce71';
 if(id!==1){
  path(c,ink,-121,2,-69,-20,-26,-22,-10,-31,34,-21,68,-26,116,-8,145,3);
  path(c,snow,-107,-3,-68,-22,-22,-23,-10,-32,38,-22,68,-27,122,-7,68,-20,13,-14,-56,-17)
 }
 if(id===0){
  path(c,snow,-19,-21,-10,-126,12,-126,23,-21);path(c,red,-16,-56,-14,-78,16,-78,19,-56);
  path(c,'#14293947',0,-21,2,-125,12,-125,23,-21);rect(c,-3,-42,9,21,ink);
  for(let y of [-101,-89])rect(c,-2,y,5,7,ink);
  rect(c,-15,-127,30,6,ink);rect(c,-10,-145,20,18,brass);
  path(c,red,-16,-145,0,-158,16,-145);line(c,0,-157,0,-168,ink,2);
  for(let i of [-10,0,10])line(c,i,-145,i,-127,ink,2);
  c.save();c.translate(0,-135);c.rotate(.11*Math.sin(time*.77));path(c,'#fff2a632',0,0,-312,-32,-312,39);c.restore();glow(c,0,-136,56,'#ffdb77d3')
 }else if(id===1){
  c.translate(-12*Math.sin(time*.37),2*Math.sin(time*2));c.rotate(.028*Math.sin(time*1.8));
  line(c,-10,-142,-10,0,ink,3);path(c,red,-10,-142,27,-135,-10,-130);
  path(c,snow,-16,-125,-16,-21,-98,-21);path(c,'#f6b169',-4,-112,56,-22,-4,-22);
  path(c,ink,-108,-17,80,-17,50,4,-85,4);line(c,-91,-11,70,-11,brass,3);
  for(let i=0;i<4;i++)circle(c,i*13-28,-6,2.5,brass)
 }else if(id===2){
  rect(c,-52,-77,105,55,ink);circle(c,0,-77,49,snow);rect(c,-53,-79,106,54,ink);
  c.save();c.translate(-4,-92);c.rotate(-.61);rect(c,0,-8,88,16,ink);rect(c,78,-11,9,22,'#c68150');c.restore();
  rect(c,-57,-81,114,5,brass);for(let i=-2;i<=2;i++)rect(c,i*18-4,-65,8,16,brass);
  glow(c,68,-143,31,'#ffe074aa');star(c,68,-143,8,'#ffefb6')
 }else{
  for(let k of [-1,1]){
   c.save();c.translate(k===1?22:-68,-22);c.scale(k===1?1:.58,k===1?1:.58);
   path(c,snow,-22,0,-10,-87,10,-87,24,0);path(c,red,-20,-79,0,-102,20,-79);rect(c,-5,-24,10,24,ink);
   c.translate(0,-78);c.rotate(time*.51);for(let i=0;i<4;i++){c.rotate(pi/2);rect(c,-2,-72,4,73,ink);path(c,'#d37d50',2,-72,15,-72,10,-24,2,-19);for(let j=0;j<5;j++)line(c,2,-69+j*10,12,-69+j*10,snow,1)}circle(c,0,0,6,brass);c.restore()
  }
 }
 c.restore();
 for(let i=0;i<5;i++){
  let x=((i*31+time*10)*S)%(W+140*S)-30*S,y=sy-H*.065+Math.sin(i*12.1)*18*S,l=S*(6+i);
  c.beginPath();c.moveTo(x-l,y-l*.42);c.quadraticCurveTo(x-l*.28,y-l*.45,x,y);c.quadraticCurveTo(x+l*.28,y-l*.42,x+l,y-l*.42);c.strokeStyle='#193651';c.lineWidth=Math.max(1,1.5*S);c.stroke()
 }
 if(!print)rect(c,0,.76*H,W,.24*H,gradient(c,H*.76,H,'#07152a00','#071426e8','#071428'));
 c.restore()
}
function morning(){
 landscape(g,w,h,route??0,stop?4:t-mark,true);
 let S=Math.min(w/535,h/790),Y=h*.775;
 rect(g,0,Y,w,6*S,'#182839');for(let x=0;x<w;x+=90*S)rect(g,x,Y,7*S,h*.06,'#172941');
 train(g,(stop?.8:Math.min(.83,.12+(t-mark)*.104))*w,Y,S,Math.min(6.83,t-mark));
}
function parade(){
 let age=stop?12:t-showTime;
 if(age<3.8)return;
 let u=Math.min(1,(age-3.8)/2),S=Math.min(w/390,h/720),W=78*S,Y=h*.705;
 g.save();g.globalAlpha=u;
 rect(g,0,Y-71*S,w,68*S,'#832f32');rect(g,0,Y-76*S,w,7*S,'#ffebc2');rect(g,0,Y-15*S,w,3*S,'#db9b57');
 let shift=stop?0:((age-3.8)*26*S)%W;
 for(let j=-1;j<=Math.ceil(w/W);j++){
  let X=j*W+shift,lit=age>4.3+3.8*(X/w);
  g.save();g.translate(X,Y);g.scale(S,S);
  boxy(g,4,-62,67,40,5,'#201b31');boxy(g,6,-60,63,36,4,lit?'#ffcf80':'#162c41');
  if(lit){
   glow(g,36,-40,52,'#ffab4755');
   for(let k of [0,1]){
    let x=k?50:25,y=k?-39:-44;circle(g,x,y,7,'#492937');boxy(g,x-10,y+6,20,-30-y+6,8,'#492937');
    if(k){line(g,x,y-4,x+2,y-11,'#492937',2);circle(g,x+2,y-13,2,'#492937')}
   }
   path(g,'#b24536',6,-60,21,-60,10,-38,16,-24,6,-24);path(g,'#b24536',69,-60,54,-60,65,-39,59,-24,69,-24)
  }
  g.restore()
 }
 g.restore();
 if(age>=6&&$('nightText')&&$('nightText').textContent!=='晚安，所有还在路上的旅客。')$('nightText').textContent='晚安，所有还在路上的旅客。';
 if(age>14&&!stop&&!box.open&&!resumeDraft&&!document.hidden){showTime=null;travel(5)}
}
