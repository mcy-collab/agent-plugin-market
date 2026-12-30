Object.assign(actions,{
 board(){
  const ticket=box.querySelector('.ticket');if(!ticket)return;
  punched=true;ticket.classList.add('sealed');
  box.querySelectorAll('article button').forEach(b=>b.disabled=true);clack();clack(.27);
  let seq=++transition;
  function go(){if(!box.open||!ticket.isConnected||seq!==transition){punched=false;return}box.close();whistle();travel(1)}
  if(stop)go();else setTimeout(go,680)
 },
 backToSeat(){if(backTo>=0){let i=backTo;backTo=-1;page(i)}},
 next(){if(scene===1)return actions.pick();if(scene===3)bell(0);if(scene===2||scene===3)travel(scene+1)},
 again(){punched=false;entered=true;resumeDraft='';route=null;drawn=false;page(0)},
 cat(){show('临时列车长',poem('一只黑猫把烤红薯拨成两半，\n把更甜的那半推给了你。')+p('「本车可以带宠物吗？」\n「这位乘客，车是我的。」')+btn('谢谢列车长','done',true))},
 countdown(){if(watching)return;returnScene=backTo>=0?backTo:scene;previewEnd=Date.now()+5000;clockTick()},
 cancel(){if(previewEnd)page(returnScene)},
 resume(){let id=resumeDraft;resumeDraft='';page(4);if(id)actions[id]()},
 timer(){if(watching)return;show('跨年夜的钟声',p('北京时间 2027 年 1 月 1 日零点。\n跨年前保持页面在前台，最后十秒会自动倒数。时间以设备时钟为准。')+p('现在也可以先看一次。点右上角的喇叭，听听列车上的音乐。')+btn('试放烟花 · 5 秒','countdown',true)+btn('继续乘车','done'))}
});
$('bag').onclick=()=>{if(!watching)actions.bag()};$('invite').onclick=()=>{if(!watching)actions.invite()};
$('clock').onclick=actions.timer;
$('motion').onclick=()=>{stop=!stop;reflect();paint()};

$('close').onclick=actions.done;reflect();onresize=build;page(0);clockTick();setInterval(clockTick,200);requestAnimationFrame(tick)
