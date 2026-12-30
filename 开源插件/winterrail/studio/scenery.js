const $=id=>document.getElementById(id),world=$('world'),g=world.getContext('2d'),box=$('box'),pi=Math.PI,tau=2*pi;
let w,h,d,layer,seed=8,r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),scene=0,t=0,stop=matchMedia('(prefers-reduced-motion:reduce)').matches,stars=[],flakes=[],sparks=[],mark=0,burstAt=0;
function circle(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function glow(c,x,y,R,col){let a=c.createRadialGradient(x,y,0,x,y,R);a.addColorStop(0,col);a.addColorStop(1,'transparent');circle(c,x,y,R,a)}
function line(c,x,y,X,Y,col,n=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=n;c.strokeStyle=col;c.stroke()}

function train(c,x,y,s,time){c.save();c.translate(x,y);c.scale(s,s);
for(let j=1;j<13;j++){let X=-129-j*136;rect(c,X,-47,132,37,'#ab493e');rect(c,X,-49,132,5,'#142334');rect(c,X,-51,132,3,'#ccdad7');rect(c,X,-19,132,2,'#ffcf83');for(let k=0;k<7;k++){let X1=X+6+k*18;rect(c,X1,-41,14,17,'#502733');rect(c,X1+1,-40,12,15,k%3?'#ffce77':'#ffedb2');line(c,X1+7,-40,X1+7,-25,'#af6937');glow(c,X1+6,-30,17,'#ffba4744');if(k%3===0)circle(c,X1+6,-27,3,'#593b39')}for(let u of [14,30,103,119])circle(c,X+u,-8,6,'#091628')}
rect(c,-135,-18,132,9,'#bf5940');rect(c,-129,-60,45,44,'#8e3430');rect(c,-134,-64,54,6,'#102236');rect(c,-134,-66,54,3,'#d9e4e1');for(let i of [-122,-104])rect(c,i,-53,14,21,'#ffd488');
rect(c,-85,-47,72,29,'#0b2532');for(let i of [-83,-57,-24,-14])rect(c,i,-47,3,29,'#c99959');rect(c,-37,-66,13,20,'#102331');rect(c,-40,-69,19,5,'#e3ae65');circle(c,-64,-47,8,'#172633');
for(let X of [-109,-80,-51,-20]){circle(c,X,-14,13,'#080f1c');circle(c,X,-14,10,'#be8052');circle(c,X,-14,8,'#192630');for(let j=0;j<4;j++){let a=time*3+j*pi/4;line(c,X-8*Math.cos(a),-14-8*Math.sin(a),X+8*Math.cos(a),-14+8*Math.sin(a),'#b98255')}}
line(c,-110,-12,-48,-12,'#fac181',2);circle(c,-10,-35,6,'#fff3aa');glow(c,-8,-35,38,'#ffce72');let a=c.createLinearGradient(-10,0,110,0);a.addColorStop(0,'#ffdf8677');a.addColorStop(1,'transparent');c.fillStyle=a;c.beginPath();c.moveTo(-9,-35);c.lineTo(115,-62);c.lineTo(115,0);c.fill();
for(let j=0;j<28;j++){let p=(j/28+t*.19)%1;circle(c,-30-p*238,-77-69*p+Math.sin(p*13)*8,6+p*23,'rgba(236,244,241,'+(.26*(1-p))+')')}
c.restore()}

let near,mid,far,base,ratio,trip=false,skyTime=-99,traces=[],entered=false;
function surface(W,H,scale=ratio){let b=document.createElement('canvas');b.width=Math.ceil(W*scale);b.height=Math.ceil(H*scale);let c=b.getContext('2d');c.scale(scale,scale);return c}
function path(c,col,...pts){c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fillStyle=col;c.fill()}
function gradient(c,y,z,...colors){let a=c.createLinearGradient(0,y,0,z);colors.forEach((s,i)=>a.addColorStop(i/(colors.length-1),s));return a}
function boxy(c,x,y,W,H,R,col){c.beginPath();if(c.roundRect)c.roundRect(x,y,W,H,R);else c.rect(x,y,W,H);c.fillStyle=col;c.fill()}
function star(c,x,y,z,col){path(c,col,x-z,y,x-.16*z,y-.18*z,x,y-z*1.4,x+z*.16,y-z*.18,x+z,y,x+z*.16,y+z*.18,x,y+z*1.4,x-z*.16,y+z*.18)}
function fir(c,x,y,z,dark){
 c.save();c.translate(x,y);c.scale(z,z);rect(c,-1,-30,2,30,dark);
 for(let k=6;k>=0;k--){let H=-48+k*6,L=3+1.6*k;for(let j of [-1,1]){let end=H+r()*2;path(c,dark,0,H-12,j*L*.65,H-1,j*L,end+3,0,end+1);path(c,'#7eb2c6aa',0,H-11,j*L*.65,H-1,j*L*.92,end+1,j*L*.53,H+.3,j*L*.47,H-1,0,H-3)}}
 c.restore()}
function chalet(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 rect(c,-18,-24,37,24,'#183143');rect(c,7,-39,5,15,'#233448');
 path(c,'#0e1d34',-22,-23,-5,-41,7,-25,22,-23,18,-5,-16,-7);
 path(c,'#7093af',-23,-22,-6,-43,11,-43,23,-21,8,-21,-6,-38);line(c,-23,-22,-6,-42,'#c5dded',2);
 for(let i=0;i<3;i++){let X=-12+i*11;rect(c,X,-18,6,10,'#ffd08c');glow(c,X+3,-14,17,'#ffad5770');line(c,X+3,-18,X+3,-8,'#91482c');line(c,X,-14,X+6,-14,'#935135')}
 c.restore()}
function tile(which){
 let W=Math.ceil(w),c=surface(W,h),a=h*.00098;
 if(which===0){for(let j=0;j<3;j++){let tops=[];for(let i=0;i<=12;i++){let x=i*W/12,y=h*(.55+.057*j-(i%2?.035+r()*.095:r()*.036));if(i===12)y=tops[1];tops.push(x,y)}
  path(c,['#456485','#244565','#113351'][j],...tops,W,h,0,h);
  for(let i=2;i<24;i+=4){let x=tops[i],y=tops[i+1],dx=W/12;
   path(c,['#99b7c9','#6286a1','#355d76'][j],x-dx*.68,y+(tops[i-1]-y)*.68,x,y,x+dx*.7,y+(tops[i+3]-y)*.7,x+.29*dx,y+.025*h,x+.32*dx,y+.046*h,x-.04*dx,y+.012*h,x-.3*dx,y+.038*h,x-.22*dx,y+.023*h)
  }}
  rect(c,0,h*.61,W,h*.39,gradient(c,h*.61,h*.83,'#32758a','#0f3956','#061628'));for(let i=0;i<400;i++)rect(c,r()*W,h*(.615+r()*.23),r()*32,.8,'#a1d5d93a')
 }else if(which===1){
  for(let x=0;x<W;x+=3)fir(c,x,h*(.65+.018*Math.cos(tau*x/W)),a*(.4+r()*1.35),'#0e344f');
  for(let i=0;i<W/24;i++){let x=r()*W;chalet(c,x,h*(.652+r()*.02),(.4+r())*a);for(let k=0;k<10;k++)rect(c,x+r()*13,h*.678+r()*h*.065,2+r()*7,1,'#ffd88b80')}
  if(scene===4){let X=.67*W,Y=.555*h,R=Math.min(.113*h,.21*W);for(let j of [-1,1])line(c,X,Y,X+R*.52*j,Y+R*1.3,'#12303e',6);for(let i=0;i<24;i++){let A=i*pi/12,x=X+R*Math.cos(A),y=Y+R*Math.sin(A);line(c,X,Y,x,y,'#edbe7588');line(c,x,y,X+R*Math.cos(A+pi/12),Y+R*Math.sin(A+pi/12),'#ffd097',1.6);circle(c,x,y,2,'#fffcc2');if(i%2===0){boxy(c,x-5,y,10,10,3,'#a94231');rect(c,x-4,y+2,8,5,'#ffcb7b');glow(c,x,y,14,'#ffb36caa')}}}
 }else{
  for(let x=0;x<W;x+=8+r()*23)fir(c,x,h*(.87+r()*.04),a*(r()*2.8+.6),'#0a2133');
  if(scene===3)for(let j=0;j<4;j++)chalet(c,(j+.3)*W/4,h*.865,2.2*a)
 }
 return c.canvas
}
function build(){
 w=innerWidth;h=innerHeight;d=Math.min(devicePixelRatio,2,Math.sqrt(3600000/(w*h)));ratio=Math.min(1.4,d);
 world.width=w*d;world.height=h*d;g.scale(d,d);seed=511;trip=scene>0&&scene<4;
 if(scene===5){paint();return}let c=surface(w,h);base=c.canvas;let sea=['#288696','#32749d','#8096aa','#814f76','#3b6586'][scene]||'#345a7b';
 rect(c,0,0,w,h,gradient(c,0,h*.68,'#030b20','#0c2142','#12445d',sea));
 for(let i=0;i<w;i+=2){let p=i/w,y=h*(.38+.095*Math.sin(p*5-.9)+.03*Math.cos(p*9)),a=c.createLinearGradient(i,y-h*.22,i,y+42);a.addColorStop(0,'#27d4b800');a.addColorStop(.85,'rgba(69,226,190,'+(.06+r()*.09)+')');a.addColorStop(1,'#3ad4be00');rect(c,i,y-.22*h,2,h*.22+42)}
 for(let k=0;k<2800;k++){let x=r()*w,y=h*(.48-x/w*.4+(r()+r()+r()-1.5)*.095);circle(c,x,y,r()*.95,'#f6e4ff45')}
 let X=w*(trip?.796:.835),Y=h*(w<h?.36:.245),R=Math.min(.043*h,.056*w);glow(c,X,Y,R*4,'#ffd88760');circle(c,X,Y,R,'#ffebbc');circle(c,X-R*.38,Y-R*.23,R*.94,'#14314e');
 for(let i=0;i<5;i++)star(c,X+R*(r()-.65),Y+R*(1.15+r()),1+r()*3,'#ffd795');
 stars=Array.from({length:Math.min(440,Math.ceil(w*h/1350))},()=>[r()*w,r()*h*.57,r()**5*2+.25,r()*6]);flakes=stars.slice(0,145);
 far=tile(0);mid=tile(1);near=tile(2);
 let F=surface(w,h);layer=F.canvas;
 if(trip)cabin(F);else{
 let y=h*.708;
 for(let x=-40;x<w;x+=104){path(F,'#092238',x,y,x+104,y,x+104,y+26,x,y+26);rect(F,x,y,14,h,'#061a2b');F.beginPath();F.arc(x+59,y+61,45,pi,tau);F.strokeStyle='#092237';F.lineWidth=10;F.stroke();circle(F,x+6,y+16,2,'#ffcc7b')}
 rect(F,0,y-5,w,12,'#061322');rect(F,0,y-6,w,2,'#f7f0cf');
 for(let x=0;x<w;x+=3){let Y=h*(.8+.028*Math.sin(6*x/w));rect(F,x,Y,3,h,'#0b2235');rect(F,x,Y,3,5,'#468099')}
 for(let i=0;i<32;i++){let x=r()**3*w*.16;fir(F,i%2?w-x:x,h*.88,(.5+r()*2.6)*h/870,'#061928')}
 rect(F,0,.74*h,w,h*.26,gradient(F,.74*h,h*.95,'#03102300','#041123f7','#020d1d'));
 if(!scene){for(let j of [-1,1]){let x=j<0?w*.07:w*.93,Y=h*.79,S=Math.min(h/760,w/530);F.save();F.translate(x,Y);F.scale(S,S);
 rect(F,-4,-256,8,260,'#051623');rect(F,-11,-27,22,27,'#061526');rect(F,-24,-242,48,5,'#0b1627');
 boxy(F,-11,-230,22,34,4,'#ffda8c');for(let u of [-11,0,11])line(F,u,-231,u,-195,'#452b22',2);
 path(F,'#071625',-19,-230,0,-249,19,-230);rect(F,-13,-196,26,5,'#101a23');glow(F,0,-215,66,'#ffa53488');circle(F,0,-215,5,'#ffefb3');F.restore()}}
 }
 paint()
}
function cabin(c){
 let X=w*.065,Y=h*.121,W=w-2*X,H=h*.626;
 rect(c,0,0,w,h,gradient(c,0,h,'#191320','#62382b','#75402e','#261b23','#0f1123'));
 for(let i=0;i<h;i+=3)rect(c,0,i,w,r()*2,'#ffb25210');
 for(let [b,color] of [[17,'#1c1521'],[14,'#925335'],[11,'#ebc187'],[9,'#493229'],[4,'#140f19']])boxy(c,X-b,Y-b,W+2*b,H+2*b,28+b,color);
 c.save();c.globalCompositeOperation='destination-out';boxy(c,X,Y,W,H,26,'#000');c.restore();
 rect(c,X,Y,W,H*.65,gradient(c,Y,Y+H*.65,'#041728d9','#061e3555','#031a2800'));
 let drape=Math.min(120,w*.13);
 for(let side of [0,1]){c.save();if(side){c.translate(w,0);c.scale(-1,1)}
 for(let i=5;i>=0;i--){let A=drape*(.4+i*.145);c.fillStyle=['#641c26','#922d32','#401929'][i%3];c.beginPath();c.moveTo(0,Y-12);c.lineTo(A,Y-12);c.quadraticCurveTo(A*.85,Y+H*.42,A*.39,Y+H*.61);c.lineTo(A*.68,Y+H);c.lineTo(0,Y+H);c.fill()}
 line(c,0,Y+H*.625,drape*.49,Y+H*.60,'#eeb668',6);circle(c,drape*.48,Y+H*.64,4,'#ffcf80');c.restore()}
 let sill=Y+H;rect(c,0,sill,w,h-sill,gradient(c,sill,h,'#995632','#482721','#0f1724','#050f22'));rect(c,0,sill,w,3,'#e9ba7b');
 for(let i=0;i<=20;i++){let x=X+W*i/20,y=Y+3+Math.abs(Math.sin(i*pi/5))*14;line(c,x,y,x,y+6,'#46362d');circle(c,x,y+6,2.5,'#fff0bc');glow(c,x,y+6,13,'#ffb851aa')}
 c.save();c.translate(.79*w,sill+3);let s=Math.min(1,w/450,h/710);c.scale(s,s);
 // Black cat, scarf, and baked sweet potato on wrapping paper
 c.lineCap='round';c.strokeStyle='#0d1422';c.lineWidth=10;c.beginPath();c.moveTo(9,-4);c.bezierCurveTo(51,5,70,-30,51,-33);c.stroke();
 boxy(c,-24,-48,48,49,20,'#101726');path(c,'#0c1524',-23,-51,-24,-85,-6,-71,9,-71,24,-85,22,-48);boxy(c,-25,-71,50,33,15,'#101829');
 for(let i of [-1,1]){circle(c,i*11,-56,4,'#ffca65');circle(c,i*11,-56,1.7,'#171731');circle(c,i*11-1,-57,1,'white')}
 path(c,'#ffaea2',-3,-51,3,-51,0,-48);boxy(c,-21,-42,42,8,3,'#c74737');rect(c,9,-40,8,21,'#b63125');
 path(c,'#f8d6a6',-54,1,-42,-8,-12,-9,-7,1);boxy(c,-48,-18,30,15,8,'#992e2a');boxy(c,-46,-17,26,9,5,'#ffb846');c.restore()
}
function animateLayer(img,speed){let u=trip?(t*speed)%w:0;g.drawImage(img,-u,0,w+.6,h);if(u)g.drawImage(img,w-u,0,w+.6,h)}
function fire(x,y,col,scale=1){
 if(sparks.length>900)return;let s=Math.min(w,h)*.23*scale;
 for(let i=0;i<84;i++){let A=tau*i/84,R=s*(i%3===0?.52:.86+.22*Math.random());sparks.push([x,y,R*Math.cos(A),R*Math.sin(A),t,col])}
}
function sky(){
 let age=t-skyTime;
 if(scene===4&&!watching&&!stop&&t>burstAt){
 let big=age<9;fire(w*(.13+Math.random()*.74),h*(.15+Math.random()*.35),['#ffd88f','#ffd1e3','#80f9f5','#ff9c55'][Math.floor(4*Math.random())],big?1.12:.73);burstAt=t+(big?.42:1.65);if(big)boom()}
 sparks=sparks.filter(q=>t-q[4]<1.75);
 for(let [x,y,u,v,start,col] of sparks){let a=t-start,k=1-Math.exp(-a*1.9),l=1-Math.exp(-Math.max(0,a-.065)*1.9);g.globalAlpha=1-a/1.75;line(g,x+u*k,y+v*k+42*a*a,x+u*l,y+v*l+42*(a-.065)**2,col,1.6)}g.globalAlpha=1;
 if(scene===4&&!watching&&stop)for(let j=0;j<3;j++){let x=w*[.18,.82,.47][j],y=h*[.41,.37,.12][j];for(let i=0;i<36;i++){let a=tau*i/36,R=(.075+.043*(i%2))*Math.min(w,h);line(g,x+R*.55*Math.sin(a),y+R*.55*Math.cos(a),x+R*Math.sin(a),y+R*Math.cos(a),['#fcc67c','#a9ffff','#ffd7f2'][j],1.5)}}
 if(scene===4&&traces.length){let u=stop?1:Math.min(1,(t-handTime)*.93);for(let i=0;i<traces.length;i++){let [x,y]=traces[i],X=w*(.5+(x-.5)*.79*u),Y=h*(.69+(y*.25-.31)*u);circle(g,X,Y,1.65,'#fff5cd');if(i%5===0)glow(g,X,Y,9,'#ffb448cc')}}
}
