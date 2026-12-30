const cfg=JSON.parse($('config').textContent);
const studio=cfg.mode==='studio',mail=cfg.mode==='pen',personal=cfg.mode==='keepsake';
const bgImage=new Image();
if(cfg.image){bgImage.onload=()=>{if(w&&h)paint()};bgImage.src=cfg.image}
function backdrop(){
 if(!bgImage.naturalWidth||scene!==0)return;
 let u=Math.max(w/bgImage.naturalWidth,h/bgImage.naturalHeight),W=u*bgImage.naturalWidth,H=u*bgImage.naturalHeight;
 g.save();g.globalAlpha=.65;g.drawImage(bgImage,(w-W)/2,(h-H)/2,W,H);g.restore();
 rect(g,0,0,w,h,gradient(g,0,h*.7,'#061023a6','#06102359','#06102322'))
}
document.title=cfg.title+' · 冬夜特快';
document.body.dataset.palette=cfg.theme;
$('service').textContent=mail?'POST '+cfg.number.slice(-3):personal?'NO. '+cfg.seatA:'NO. 2027';
if(cfg.sound==='music')$('score').src=cfg.music;
let way=cfg.way,entryRoute=null;
