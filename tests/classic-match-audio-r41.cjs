'use strict';

// Exercise async loading, playback ownership and teardown without a sound device.
// Run: node --test tests/classic-match-audio-r41.cjs
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../game-audio.js'),'utf8');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no});return {promise,resolve,reject}}

function fixture(options={}){
 const store=new Map([['elevos-pack-sound','off']]);
 if(options.enabled)store.set('elevos-direct-audio','on');
 const contexts=[],requests=[],listeners=new Map();
 class Param{
  constructor(value=0){this.value=value;this.targets=[]}
  setTargetAtTime(value){this.value=value;this.targets.push(value)}
  setValueAtTime(value){this.value=value}
  exponentialRampToValueAtTime(value){this.value=value}
  linearRampToValueAtTime(value){this.value=value}
 }
 class Node{
  connect(node){this.connected=node;return node}
  disconnect(){this.disconnected=true}
 }
 class Context{
  constructor(){this.state=options.resume?'suspended':'running';this.currentTime=5;this.sampleRate=22050;this.destination=new Node();this.gains=[];this.sources=[];this.resumes=0;this.decodes=0;this.closes=0;contexts.push(this)}
  createGain(){const node=new Node();node.gain=new Param();this.gains.push(node);return node}
  createDynamicsCompressor(){return new Node()}
  createBiquadFilter(){const node=new Node();node.frequency=new Param();node.Q=new Param();return node}
  createBuffer(channels,length,sampleRate){return {kind:'synth',duration:length/sampleRate,getChannelData:()=>new Float32Array(length)}}
  createBufferSource(){const node=new Node();node.starts=[];node.stops=[];node.start=(...args)=>node.starts.push(args);node.stop=at=>node.stops.push(at);this.sources.push(node);return node}
  createOscillator(){const node=new Node();node.frequency=new Param();node.start=()=>{};node.stop=()=>{};return node}
  decodeAudioData(bytes){this.decodes++;return Promise.resolve({kind:new Uint8Array(bytes)[0]===1?'crowd':'replay',duration:new Uint8Array(bytes)[0]===1?1.558:53.943})}
  resume(){this.resumes++;return options.resume.promise.then(()=>{if(this.state!=='closed')this.state='running'})}
  close(){this.closes++;this.state='closed';return Promise.resolve()}
 }
 const document={
  hidden:false,baseURI:'https://elevos.test/',currentScript:{src:'https://elevos.test/game-audio.js?v=test'},
  getElementById:()=>null,
  addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn)},
  removeEventListener(name,fn){listeners.get(name)?.delete(fn)}
 };
 const response=url=>({ok:true,arrayBuffer:async()=>new Uint8Array([url.includes('crowd-loop')?1:2]).buffer});
 const fetch=async url=>{requests.push(url);return options.fetch?options.fetch(url,response):response(url)};
 const window={AudioContext:Context};
 vm.runInNewContext(source,{window,document,localStorage:{getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)},fetch,URL});
 return {create:()=>window.ElevosMatchAudio.create(),contexts,requests,store,document,response,
  visibility(hidden){document.hidden=hidden;for(const fn of listeners.get('visibilitychange')||[])fn()},
  visibilityListeners:()=>listeners.get('visibilitychange')?.size||0};
}

test('construction and replay state never autoplay; saved mute prevents requests',async()=>{
 const f=fixture(),audio=f.create();
 audio.setReplay(true);audio.start();audio.setVolume(.8);
 await flush();assert.equal(f.contexts.length,0);assert.equal(f.requests.length,0);
 audio.close();
 const on=fixture({enabled:true}),saved=on.create();saved.setReplay(true);
 await flush();assert.equal(on.contexts.length,0);assert.equal(on.requests.length,0);saved.close();
});

test('repeated match input reuses one context and one sample request; music loads only for replay',async()=>{
 const f=fixture({enabled:true}),audio=f.create();
 for(let i=0;i<40;i++){audio.start();audio.crowd(i/40)}
 await flush();
 assert.equal(f.contexts.length,1);assert.equal(f.requests.length,1);
 const ctx=f.contexts[0];assert.equal(ctx.decodes,1);assert.equal(ctx.sources.length,2);
 assert.equal(ctx.sources[1].buffer.kind,'crowd');assert.equal(ctx.sources[1].loop,true);
 audio.setReplay(true);audio.setReplay(true);audio.start();await flush();
 assert.equal(f.requests.length,2);assert.equal(ctx.decodes,2);assert.equal(ctx.sources.length,3);
 assert.equal(ctx.sources[2].buffer.kind,'replay');assert.equal(audio.replaying,true);
 audio.setReplay(false);assert.equal(audio.replaying,false);assert.equal(ctx.sources[2].stops.length,1);
 assert.equal(ctx.sources[2].stops[0],ctx.currentTime+.2);
 audio.close();
});

test('mute, zero volume and background visibility gate the same output and preserve preferences',async()=>{
 const f=fixture({enabled:true}),audio=f.create();audio.start();await flush();
 const ctx=f.contexts[0],output=ctx.gains[0].gain;
 audio.setEnabled(false);assert.equal(output.value,0);assert.equal(f.store.get('elevos-direct-audio'),'off');
 audio.setEnabled(true);assert.ok(output.value>0);
 f.visibility(true);assert.equal(output.value,0);
 f.visibility(false);assert.ok(output.value>0);assert.equal(f.contexts.length,1);
 audio.setVolume(0);assert.equal(output.value,0);
 audio.setVolume(3);assert.equal(audio.volume,1);assert.equal(output.value,.6);
 audio.setVolume(.2);assert.equal(output.value,.12);audio.close();
 const next=f.create();assert.equal(next.enabled,true);assert.equal(next.volume,.2);
 next.start();await flush();assert.equal(f.requests.length,1,'decoded crowd buffer is shared across matches');
 assert.equal(f.contexts[1].decodes,0);next.close();
});

test('skipping a replay while its sample loads never starts the obsolete music',async()=>{
 const music=deferred();
 const f=fixture({enabled:true,fetch:(url,response)=>url.includes('replay-music')?music.promise:response(url)}),audio=f.create();
 audio.start();await flush();audio.setReplay(true);await flush();audio.setReplay(false);
 music.resolve(f.response('replay-music'));await flush();
 assert.equal(f.contexts[0].sources.length,2,'only synth and crowd should exist after skip');
 audio.setReplay(true);await flush();assert.equal(f.contexts[0].sources.length,3);assert.equal(f.requests.length,2);
 audio.close();assert.ok(f.contexts[0].sources.every(node=>node.stops.length>0&&node.disconnected));
 assert.equal(f.visibilityListeners(),0);
});

test('failed sample requests retain audible synthetic ambience without retrying on every input',async()=>{
 const f=fixture({enabled:true,fetch:()=>Promise.reject(new Error('offline'))}),audio=f.create();
 audio.start();await flush();audio.crowd(.8);
 const ctx=f.contexts[0];assert.equal(ctx.sources.length,1);assert.equal(ctx.sources[0].buffer.kind,'synth');
 assert.ok(ctx.gains[1].gain.value>0);
 for(let i=0;i<30;i++)audio.start();await flush();assert.equal(f.requests.length,1);
 audio.setReplay(true);await flush();audio.setReplay(false);audio.setReplay(true);await flush();
 assert.equal(f.requests.length,2);assert.equal(ctx.sources.length,1);audio.close();
});

test('late loading after close cannot resurrect audio or leave visibility handlers',async()=>{
 const pending=deferred(),f=fixture({enabled:true,fetch:()=>pending.promise}),audio=f.create();
 audio.start();await flush();const ctx=f.contexts[0];audio.close();audio.close();
 pending.resolve(f.response('crowd-loop'));await flush();audio.start();audio.setEnabled(true);audio.setReplay(true);
 assert.equal(ctx.sources.length,1);assert.equal(ctx.closes,1);assert.equal(ctx.sources[0].stops.length,1);
 assert.equal(f.contexts.length,1);assert.equal(f.requests.length,1);assert.equal(f.visibilityListeners(),0);
});

test('suspended audio waits for the existing user-gesture resume before fetching samples',async()=>{
 const resume=deferred(),f=fixture({enabled:true,resume}),audio=f.create();
 for(let i=0;i<30;i++)audio.start();await flush();
 assert.equal(f.contexts.length,1);assert.equal(f.contexts[0].resumes,1);assert.equal(f.requests.length,0);
 resume.resolve();await flush();assert.equal(f.requests.length,1);audio.close();
});

test('closing during an unfinished resume prevents later sample downloads',async()=>{
 const resume=deferred(),f=fixture({enabled:true,resume}),audio=f.create();audio.start();audio.close();
 resume.resolve();await flush();assert.equal(f.requests.length,0);assert.equal(f.contexts[0].closes,1);
});
