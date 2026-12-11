'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../game-legacy.js'),'utf8');
const names=['resolveEnhancementLevel','enhancementResetRate','enhancementOutcome','rarePackPlayer64','rareBonus64','packEnhancement73','enhancementSeasonRoll193','reserveSlots212'];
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
test('enhancement outcomes respect success boundary and protection',()=>{const s=harness();assert.equal(s.enhancementOutcome(9,.15,false,()=>.149).level,10);assert.equal(s.enhancementOutcome(9,.15,false,()=>.15).level,8);assert.equal(s.enhancementOutcome(9,.15,true,()=>.99).level,9);assert.equal(s.resolveEnhancementLevel(1,false),1);assert.equal(s.resolveEnhancementLevel(10,true),10)});
test('rare acquisition bonus is not granted twice',()=>{const s=harness(),p={id:1,ballonSpecial:true};s.rareBonus64([p]);s.rareBonus64([p]);assert.equal(s.walletGBP,1000);assert.equal(p.rareBonus64,1000)});
test('pack enhancement roll boundaries and rare exclusion',()=>{const s=harness();for(const [roll,level] of [[0,8],[.005,7],[.012,6],[.027,5],[.057,4],[.117,3],[.217,2],[.367,1]])assert.equal(s.packEnhancement73({},()=>roll).enhancementLevel,level);const rare={ballonSpecial:true};s.packEnhancement73(rare,()=>0);assert.equal(rare.enhancementLevel,undefined)});
test('enhanced season pack respects maximum level',()=>{const s=harness();assert.equal(s.enhancementSeasonRoll193({},()=>.999).enhancementLevel,10);assert.equal(s.enhancementSeasonRoll193({lnSpecial:true},()=>.999).enhancementLevel,7)});
test('reserve lineup removes duplicated and missing player IDs',()=>{const s=harness(),slots=s.reserveSlots212();assert.equal(slots.length,16);assert.deepEqual(Array.from(slots.slice(0,4)),[1,null,2,null]);assert.equal(slots.filter(x=>x!==null).length,2)});
