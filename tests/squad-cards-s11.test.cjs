'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../game-legacy.js'),'utf8');
const names=['resolveEnhancementLevel','enhancementResetRate','enhancementOutcome','retiredEnhancementItemEN05','rarePackPlayer64','rareBonus64','packEnhancement73','enhancementSeasonRoll193','reserveSlots212'];
const declarations=names.map(name=>{
 const lines=src.split(/\r?\n/).filter(line=>line.startsWith('function '+name+'('));
 assert.ok(lines.length,'Missing production function: '+name);return lines.at(-1);
});
const odds=src.match(/const ENHANCE_CHANCE=\{[^\n]+?\};/);
assert.ok(odds,'Missing enhancement odds');
function harness(){
 const state={slots:[1,1,2,99]},pool=[{id:1},{id:2},{id:3}];
 const s=vm.createContext({walletGBP:0,logEconomy:()=>{},reserveState212:()=>state,reserveLocked213:()=>false,myPlayers:()=>pool,reservePool212:()=>pool});
 vm.runInContext([odds[0],...declarations,'globalThis.odds=ENHANCE_CHANCE;'].join('\n'),s);return s;
}
test('base enhancement probabilities preserve high-level balance',()=>{const s=harness();assert.equal(s.odds[9],.30);assert.equal(s.odds[10],.15);for(let i=3;i<=10;i++)assert.ok(s.odds[i]<=s.odds[i-1])});
test('enhancement outcomes preserve low grades and drop only at +9/+10',()=>{
 const s=harness();
 for(let current=1;current<10;current++){
  const chance=s.odds[current+1];
  const success=s.enhancementOutcome(current,chance,false,()=>chance-.000001);
  assert.equal(success.success,true);assert.equal(success.level,current+1);assert.equal(success.reset,false);
  const failure=s.enhancementOutcome(current,chance,false,()=>chance);
  assert.equal(failure.success,false);assert.equal(failure.level,current>=8?current-1:current);assert.equal(failure.reset,false);
 }
});
test('retired protection flags do not prevent classic downgrades or cause resets',()=>{
 const s=harness();
 // Protection was removed from the classic rules; its legacy argument is retained for callers.
 assert.equal(s.retiredEnhancementItemEN05('protect'),true);
 for(const current of [4,8,9])for(const protect of [false,true]){
  const result=s.enhancementOutcome(current,s.odds[current+1],protect,()=>.99);
  assert.equal(result.success,false);assert.equal(result.level,current>=8?current-1:current);assert.equal(result.reset,false);
  assert.equal(s.enhancementResetRate(current+1,protect),0);
 }
});
test('enhancement retains the +1 floor and +10 ceiling without rolling at maximum',()=>{
 const s=harness();
 assert.equal(s.resolveEnhancementLevel(1,false),1);
 assert.equal(s.resolveEnhancementLevel(10,true),10);
 const result=s.enhancementOutcome(10,1,false,()=>{throw Error('Maximum enhancement must not roll')});
 assert.equal(result.success,false);assert.equal(result.level,10);assert.equal(result.reset,false);
});
test('rare acquisition bonus is not granted twice',()=>{const s=harness(),p={id:1,ballonSpecial:true};s.rareBonus64([p]);s.rareBonus64([p]);assert.equal(s.walletGBP,1000);assert.equal(p.rareBonus64,1000)});
test('pack enhancement roll boundaries and rare exclusion',()=>{const s=harness();for(const [roll,level] of [[0,8],[.005,7],[.012,6],[.027,5],[.057,4],[.117,3],[.217,2],[.367,1]])assert.equal(s.packEnhancement73({},()=>roll).enhancementLevel,level);const rare={ballonSpecial:true};s.packEnhancement73(rare,()=>0);assert.equal(rare.enhancementLevel,undefined)});
test('enhanced season pack respects maximum level',()=>{const s=harness();assert.equal(s.enhancementSeasonRoll193({},()=>.999).enhancementLevel,10);assert.equal(s.enhancementSeasonRoll193({lnSpecial:true},()=>.999).enhancementLevel,7)});
test('reserve lineup removes duplicated and missing player IDs',()=>{const s=harness(),slots=s.reserveSlots212();assert.equal(slots.length,16);assert.deepEqual(Array.from(slots.slice(0,4)),[1,null,2,null]);assert.equal(slots.filter(x=>x!==null).length,2)});
