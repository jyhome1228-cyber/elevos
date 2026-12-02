import assert from 'node:assert/strict';
import {STAT_KEYS} from '../../core/match-input.mjs';
import {createMatchController} from '../../engine/match-controller.mjs';
let count=0;function test(n,fn){fn();count++;console.log('PASS '+n)}
const makeTeam=(clubId,base)=>({clubId,name:'Club '+clubId,formation:'433',bench:[],starters:Array.from({length:11},(_,i)=>({id:base+i,clubId,name:'P'+i,position:'CM',role:'CM',positionFit:1,available:true,fitness:100,enhancement:1,ovr:80,effectiveStats:Object.fromEntries(STAT_KEYS.map(k=>[k,80]))}))});
const fixture=(mode='direct')=>({scope:'practice',mode,attemptId:'test-1',rulesVersion:'v1',managerId:0,home:makeTeam(0,0),away:makeTeam(1,100)});
function setup(options={}){let busy=false,log=[];const factory=mode=>(s,r)=>{log.push(mode+':'+r.length);return {start(){log.push('start');if(options.failStart)throw Error('start failed')},pause(){log.push('pause')},resume(){log.push('resume')},step(dt){log.push(dt);if(options.failStep)throw Error('step failed')},dispose(){log.push('dispose');if(options.failDispose)throw Error('dispose failed')}}};return {log,setBusy:v=>busy=v,c:createMatchController({engines:{direct:factory('direct'),automatic:factory('automatic')},isLegacyBusy:()=>busy})}}
test('select direct engine',()=>{const {c,log}=setup();assert.equal(c.start(fixture()).phase,'running');assert.equal(log[0],'direct:22')});
test('select automatic engine',()=>{const {c,log}=setup();c.start(fixture('automatic'));assert.equal(log[0],'automatic:22')});
test('legacy guard',()=>{const {c,setBusy}=setup();setBusy(true);assert.throws(()=>c.start(fixture()));assert.equal(c.status().phase,'idle')});
test('no simultaneous starts',()=>{const {c}=setup();c.start(fixture());assert.throws(()=>c.start(fixture('automatic')))});
test('pause stops stepping and resume restores',()=>{const {c,log}=setup();c.start(fixture());c.pause();c.step(.016);assert(!log.includes(.016));c.resume();c.step(.016);assert(log.includes(.016))});
test('invalid timestep rejected',()=>{const {c}=setup();c.start(fixture());assert.throws(()=>c.step(1))});
test('practice result no settlement and duplicate finish blocked',()=>{const {c}=setup();c.start(fixture());const s=c.finish({homeGoals:2,awayGoals:1});assert.equal(s.result.officialSettlement,false);assert(Object.isFrozen(s.result));assert.throws(()=>c.finish({homeGoals:2,awayGoals:1}))});
test('official scope rejected',()=>{const {c}=setup();assert.throws(()=>c.start({...fixture(),scope:'official'}))});
test('start error cleanup',()=>{const {c,log}=setup({failStart:true});assert.equal(c.start(fixture()).phase,'failed');assert(log.includes('dispose'))});
test('step error cleanup',()=>{const {c}=setup({failStep:true});c.start(fixture());assert.equal(c.step(.016).phase,'failed');assert.equal(c.reset().phase,'idle')});
test('legacy activation during practice fails closed',()=>{const {c,setBusy}=setup();c.start(fixture());setBusy(true);assert.equal(c.step(.016).phase,'failed')});
test('dispose failure blocks reset and result',()=>{const {c}=setup({failDispose:true});c.start(fixture());assert.equal(c.finish({homeGoals:1,awayGoals:0}).phase,'failed');assert.equal(c.status().result,null);assert.equal(c.reset().phase,'failed')});
test('reset permits new practice',()=>{const {c}=setup();c.start(fixture());c.reset();assert.equal(c.start(fixture('automatic')).phase,'running')});
console.log(count+' tests passed');
