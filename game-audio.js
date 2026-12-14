(function(){let ctx,master,enabled=true,noise;const last={};try{enabled=localStorage.getItem('elevos-pack-sound')!=='off'}catch{}function unlock(){if(!enabled)return;try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.65;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-18;limiter.ratio.value=5;master.connect(limiter);limiter.connect(ctx.destination);noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*3),ctx.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}}function sync(){const b=document.getElementById('pack-sound-toggle');if(b)b.textContent='게임 효과음: '+(enabled?'켜짐':'꺼짐');if(master)master.gain.value=enabled?.65:0}function run(key,fn,gap=.08){if(!enabled||!ctx||ctx.state!=='running')return;const t=ctx.currentTime;if(t-(last[key]??-10)<gap)return;last[key]=t;try{fn(t+.008)}catch{}}function air(t,d,from,peak,to,vol,attack=.22,q=.48){const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=noise;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(peak,t+d*attack);f.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+d*attack);g.gain.exponentialRampToValueAtTime(.0001,t+d);src.connect(f);f.connect(g);g.connect(master);src.start(t,Math.random()*Math.max(0,noise.duration-d-.02),d)}function softTone(t,d,from,to,vol){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.01)}function rare(p){return !!(p?.redSpecial||p?.legendSpecial||p?.ballonSpecial||p?.momentSpecial||p?.pioneersSpecial)}function play(p){run('flip',t=>{if(rare(p)){air(t,.50,350,3200,550,.27);air(t+.09,.65,90,300,75,.22,.15)}else{air(t,.32,480,4400,720,.26,.19);air(t+.035,.19,180,900,140,.13,.18)}},.10)}function open(){run('open',t=>{air(t,.57,220,3800,480,.32,.30);air(t+.07,.40,95,360,80,.18,.24)},.35)}function reward(){run('reward',t=>{air(t,.52,600,5400,1100,.24,.28);air(t+.07,.34,1200,7000,1500,.12,.20)},.45)}function icon(p){run('icon',t=>{const premium=p?.momentSpecial||p?.ballonSpecial||p?.pioneersSpecial;air(t,premium?1.35:1.12,160,4200,500,.34,.40);air(t+.30,.82,65,220,48,.37,.16);air(t+.37,1.05,700,6800,1200,.21,.12);for(let i=0;i<9;i++){const at=t+.25+i*.11,f=1250+i*135;air(at,.42,f,f*1.8,f*.8,.045,.12,2.4)}},1)}function click(){run('click',t=>{softTone(t,.075,480,245,.075);air(t,.065,500,2000,400,.055,.12)},.15)}function matchEnd(win){run('end',t=>{if(win){for(let i=0;i<9;i++){const at=t+i*.09;air(at,Math.min(2.1,1.15+i*.10),220+i*23,900+i*70,420,.065,.23,.32)}air(t+.16,2.65,380,1900,600,.17,.22,.28)}else{air(t,.36,350,1200,280,.08,.22)}},3)}function upgradeCharge(ms,star){run('upgrade-charge',t=>{const d=Math.min(2.7,Math.max(.2,ms/1000-.08));air(t,d,110,star?3800:2400,650,.18,.72,.42);air(t+d*.35,d*.65,80,450,120,.14,.65,.35);if(star)for(let i=0;i<4;i++)air(t+d*(.30+i*.13),.18,900+i*450,4200+i*380,1100,.045,.22,1.1)},.3)}function upgradeResult(success,level,star){run('upgrade-result',t=>{if(!success){air(t,.48,1100,650,90,.18,.14,.5);air(t+.04,.32,180,100,45,.15,.10,.4);return}const high=star?level>=5:level>=8,mid=star||level>=5;air(t,high?1.25:mid?.85:.50,180,high?6400:4200,550,high?.35:.26,.14,.5);air(t+.035,high?.82:.40,65,230,48,high?.32:.19,.12,.42);if(mid)for(let i=0;i<(high?8:4);i++){const f=1450+i*220;air(t+.10+i*.065,.43,f,f*1.7,f*.7,.055,.12,1.8)}},.35)}function matchCueM5(kind){if(document.hidden)return;run('match-'+kind,t=>{const whistle=(at)=>{softTone(at,.17,2300,2700,.075);softTone(at+.025,.14,3100,2800,.035);air(at,.18,1800,3500,1900,.045,.12,2)};const crowd=(at,vol=.1)=>{air(at,.92,280,1450,470,vol,.25,.38);air(at+.07,.7,520,2600,650,vol*.55,.24,.5)};if(kind==='whistle'){whistle(t)}else if(kind==='penalty'){whistle(t);whistle(t+.21)}else if(kind==='var'){softTone(t,.12,420,660,.04);softTone(t+.18,.13,660,880,.04);air(t,.48,220,1100,350,.045,.4)}else if(kind==='kick'){air(t,.13,170,1150,100,.12,.12);softTone(t,.095,120,55,.11)}else if(kind==='goal'){crowd(t,.17);air(t+.12,.8,370,2300,650,.065,.22,.45)}else if(kind==='save'){air(t,.22,180,950,150,.11,.13);crowd(t+.08,.07)}else if(kind==='miss'){air(t,.28,400,950,180,.065,.12)}else if(kind==='cancel'){whistle(t);softTone(t+.17,.24,530,260,.045)}},kind==='whistle'?.85:kind==='goal'?2.4:.5)}/* D11-07: separate match audio preferences and disposable crowd ambience. */
/* R41: decoded samples are shared across matches; failed loads retain the synth bed. */
const classicMatchSamples=new Map();
const classicMatchFiles={crowd:'crowd-loop.mp3?v=r41-20261214-1',replay:'replay-music.mp3?v=r41-20261214-1'};
const classicMatchBase=(()=>{try{return new URL('assets/audio/classic/',document.currentScript?.src||document.baseURI).href}catch{return './assets/audio/classic/'}})();
function loadClassicMatchSample(kind,audio){
 if(!classicMatchSamples.has(kind)){
  const promise=Promise.resolve().then(()=>fetch(classicMatchBase+classicMatchFiles[kind],{cache:'force-cache',credentials:'same-origin'}))
   .then(response=>{if(!response.ok)throw new Error('Match audio unavailable');return response.arrayBuffer()})
   .then(bytes=>audio.decodeAudioData(bytes))
   .then(buffer=>buffer&&buffer.duration>0?buffer:null)
   .catch(()=>null);
  classicMatchSamples.set(kind,promise);
 }
 return classicMatchSamples.get(kind);
}
function createMatchAudio(){
 let audio,output,source,bed,filter,resuming;
 let closed=false,enabled=false,volume=.55,replaying=false,intensity=0;
 let crowdVoice=null,musicVoice=null,visibilityBound=false;
 const lastCue={},voices=new Set(),loading=new Set(),buffers={crowd:null,replay:null};
 try{enabled=localStorage.getItem('elevos-direct-audio')==='on';const v=localStorage.getItem('elevos-direct-volume');if(v!==null&&Number.isFinite(Number(v)))volume=Math.max(0,Math.min(1,Number(v)))}catch{}
 const remember=()=>{try{localStorage.setItem('elevos-direct-audio',enabled?'on':'off');localStorage.setItem('elevos-direct-volume',String(volume))}catch{}};
 const audible=()=>!closed&&enabled&&volume>0&&!document.hidden&&audio?.state==='running';
 function refresh(){
  if(closed||!output||!audio)return;
  output.gain.setTargetAtTime(enabled&&!document.hidden?volume*.6:0,audio.currentTime,.06);
 }
 function mix(){
  if(closed||!audio||!bed)return;
  const t=audio.currentTime;
  // The sampled chant replaces only the ambience; kicks and whistles stay distinct.
  bed.gain.setTargetAtTime(crowdVoice?0:(.08+intensity*.26)*(replaying&&musicVoice ? .35 : 1),t,.16);
  filter.frequency.setTargetAtTime(450+intensity*650,t,.24);
  if(crowdVoice)crowdVoice.gain.gain.setTargetAtTime((.22+intensity*.15)*(replaying ? .35 : 1),t,.16);
  if(musicVoice)musicVoice.gain.gain.setTargetAtTime(replaying ? .28 : 0,t,.16);
 }
 function releaseVoice(voice){
  voices.delete(voice);
  if(crowdVoice===voice)crowdVoice=null;
  if(musicVoice===voice)musicVoice=null;
  try{voice.source.disconnect();voice.gain.disconnect()}catch{}
 }
 function playSample(kind,buffer){
  if(!audible()||!buffer||(kind==='replay'&&!replaying))return;
  if(kind==='crowd'?crowdVoice:musicVoice)return;
  try{
   const sample=audio.createBufferSource(),gain=audio.createGain(),voice={source:sample,gain,stopping:false};
   sample.buffer=buffer;sample.loop=true;gain.gain.value=0;
   sample.connect(gain);gain.connect(output);voices.add(voice);
   sample.onended=()=>releaseVoice(voice);
   sample.start();
   if(kind==='crowd')crowdVoice=voice;else musicVoice=voice;
   mix();
  }catch{}
 }
 function ensureSample(kind){
  if(!audible()||(kind==='replay'&&!replaying)||buffers[kind]===false)return;
  if(buffers[kind]){playSample(kind,buffers[kind]);return}
  if(loading.has(kind))return;
  loading.add(kind);const context=audio;
  loadClassicMatchSample(kind,context).then(buffer=>{
   loading.delete(kind);
   if(closed||audio!==context)return;
   buffers[kind]=buffer||false;
   if(buffer)playSample(kind,buffer);
  });
 }
 function ready(){
  if(!audible())return;
  refresh();ensureSample('crowd');if(replaying)ensureSample('replay');
 }
 function visibility(){refresh();if(!document.hidden)start()}
 function start(){
  // Called by the existing match controls; constructing this controller never plays.
  if(closed||!enabled||volume<=0||document.hidden)return;
  try{
   if(!audio){
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    audio=new C();output=audio.createGain();output.gain.value=0;
    const limiter=audio.createDynamicsCompressor();output.connect(limiter);limiter.connect(audio.destination);
    const buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),data=buffer.getChannelData(0);
    let smooth=0;for(let i=0;i<data.length;i++){smooth=.86*smooth+.14*(Math.random()*2-1);data[i]=smooth}
    source=audio.createBufferSource();source.buffer=buffer;source.loop=true;
    filter=audio.createBiquadFilter();filter.type='bandpass';filter.frequency.value=580;filter.Q.value=.6;
    bed=audio.createGain();bed.gain.value=.08;source.connect(filter);filter.connect(bed);bed.connect(output);source.start();
    document.addEventListener('visibilitychange',visibility);visibilityBound=true;
   }
   refresh();mix();
   if(audio.state==='running'){ready();return}
   if(audio.state==='suspended'&&!resuming){
    const context=audio;
    resuming=Promise.resolve(audio.resume()).then(()=>{resuming=null;if(!closed&&audio===context)ready()},()=>{resuming=null});
   }
  }catch{}
 }
 function setEnabled(v){if(closed)return;enabled=!!v;remember();start();refresh()}
 function setVolume(v){if(closed)return;volume=Math.max(0,Math.min(1,Number(v)||0));remember();start();refresh()}
 function setReplay(v){
  if(closed||replaying===!!v)return;
  replaying=!!v;
  if(replaying){ensureSample('replay')}
  else if(musicVoice){
   const voice=musicVoice;musicVoice=null;voice.stopping=true;
   try{voice.gain.gain.setTargetAtTime(0,audio.currentTime,.04);voice.source.stop(audio.currentTime+.2)}catch{releaseVoice(voice)}
  }
  mix();
 }
 function crowd(value=0){if(closed)return;intensity=Math.max(0,Math.min(1,Number(value)||0));mix()}
 function cue(kind){if(!audible())return;const t=audio.currentTime,gaps={kick:.10,save:.25,goal:1.8,whistle:.55,miss:.5,post:.25,end:1};if(!(kind in gaps)||t-(lastCue[kind]??-10)<gaps[kind])return;lastCue[kind]=t;try{
  const tone=(f,to,d,v,offset=0,type='sine')=>{const o=audio.createOscillator(),g=audio.createGain(),at=t+offset;o.type=type;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(to,at+d);g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(v,at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+d);o.connect(g);g.connect(output);o.onended=()=>{o.disconnect();g.disconnect()};o.start(at);o.stop(at+d+.02)};
  if(kind==='kick')tone(125,48,.11,.22);
  if(kind==='save'){tone(155,70,.14,.17);crowd(.8)}
  if(kind==='post')tone(780,420,.22,.13,0,'triangle');
  if(kind==='whistle'||kind==='end'){tone(2450,2800,.19,.055);tone(2900,2400,.18,.035,.04);if(kind==='end')tone(2450,2800,.22,.055,.28)}
  if(kind==='goal'){crowd(1);tone(330,430,.45,.06);tone(440,550,.65,.045,.13)}
  if(kind==='miss'){crowd(.65);tone(190,95,.25,.06)}
 }catch{}}
 function close(){
  if(closed)return;closed=true;replaying=false;
  if(visibilityBound)document.removeEventListener('visibilitychange',visibility);
  for(const voice of voices){try{voice.source.stop()}catch{}releaseVoice(voice)}
  try{source?.stop();source?.disconnect();filter?.disconnect();bed?.disconnect();output?.disconnect();audio?.close().catch(()=>{})}catch{}
  audio=output=source=bed=filter=crowdVoice=musicVoice=null;
 }
 return {start,setEnabled,setVolume,setReplay,crowd,cue,refresh,close,get enabled(){return enabled},get volume(){return volume},get replaying(){return replaying}};
}
window.ElevosMatchAudio={create:createMatchAudio};
window.ElevosPackAudio={play,open,reward,icon,click,matchEnd,upgradeCharge,upgradeResult,matchCueM5,toggle(){enabled=!enabled;try{localStorage.setItem('elevos-pack-sound',enabled?'on':'off')}catch{}sync();if(enabled)unlock()}};document.addEventListener('pointerdown',unlock,{capture:true,passive:true});document.addEventListener('keydown',unlock,{capture:true});sync()})()
