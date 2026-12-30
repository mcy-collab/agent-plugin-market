const score=$('score');let ac,master,enabled=false,noiseBuf,railAt=0;
function glyph(s){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+s+'"/></svg>'}
function reflect(){
 document.body.classList.toggle('still',stop);$('motion').innerHTML=glyph(stop?'M7 4L20 12L7 20Z':'M8 5V19M16 5V19');$('motion').setAttribute('aria-label',stop?'播放动画':'暂停动画');
 $('audio').innerHTML=glyph('M3 9H7L12 5V19L7 15H3Z'+(enabled?'M16 8Q20 12 16 16M19 5Q26 12 19 19':'M16 10L21 15M21 10L16 15'));$('audio').setAttribute('aria-label',enabled?'关闭声音':'打开声音')}
function tone(f,delay,len,amt,end=f){
 if(!ac||!enabled||document.hidden)return;let o=ac.createOscillator(),gain=ac.createGain(),n=ac.currentTime+delay;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(end,n+len);gain.gain.setValueAtTime(.0001,n);gain.gain.linearRampToValueAtTime(amt,n+Math.min(len*.15,.11));gain.gain.exponentialRampToValueAtTime(.0001,n+len);o.connect(gain).connect(master);o.start(n);o.stop(n+len)}
function noise(f,n,len,amt){
 if(!ac||!enabled||document.hidden)return;let s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain(),a=ac.currentTime+n;s.buffer=noiseBuf;b.type='lowpass';b.frequency.value=f;v.gain.setValueAtTime(amt,a);v.gain.exponentialRampToValueAtTime(.0001,a+len);s.connect(b).connect(v).connect(master);s.start(a);s.stop(a+len)}
function clack(dt=0){noise(3600,dt,.12,.35);tone(610,dt,.07,.09,130);noise(1200,dt+.09,.16,.33)}
function whistle(){for(let f of [294,370,440])tone(f,.02,2,.09,f*1.018);noise(1200,0,2.4,.15)}
function bell(delay){for(let m of [1,2.01,2.72,4.17])tone(294*m,delay,4/m**.4,.18/m)}
function boom(){noise(200,.13,.65,.33);tone(92,.12,.53,.075,36)}
function silence(){enabled=false;score.pause();if(ac)ac.suspend();reflect()}
function listen(){
 try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.65;master.connect(ac.destination);noiseBuf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);let f=noiseBuf.getChannelData(0);for(let i=0;i<f.length;i++)f[i]=Math.random()*2-1}
 enabled=true;ac.resume();score.volume=.42;if(cfg.sound==='music')score.play().catch(()=>{if(enabled){silence();show('声音暂不可用',p('请在支持音频的浏览器打开。静音也能完整乘车。'))}});reflect();if(!scene)whistle();else bell(0)}catch{silence()}}
$('audio').onclick=()=>enabled?silence():listen();
setInterval(()=>{if(enabled&&trip&&!stop&&!document.hidden&&ac.currentTime>=railAt){noise(590,0,.18,.16);noise(430,.13,.18,.13);railAt=ac.currentTime+.64}},100);
document.addEventListener('visibilitychange',()=>{if(!enabled)return;if(document.hidden){score.pause();ac.suspend()}else{ac.resume();if(cfg.sound==='music')score.play().catch(silence)}})
