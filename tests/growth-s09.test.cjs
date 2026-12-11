'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../game-legacy.js'),'utf8');
// Test the actual production functions with isolated dependencies, not duplicated formulas.
// These functions are single-line declarations in the legacy bundle; fail explicitly if refactored.
const names=['stat99ConvertS03','balanceBaseStat1211','rebalanceGrowth1211','effectiveStat','growthRoomM38','syncGrowthM39','migrateGrowthM33','levelGrowthM33','playerLevelXpNeedP21','recoverableXP','matchGrowthFactorM60','matchGrowthXPM60'];
const declarations=names.map(name=>{
 const lines=src.split(/\r?\n/).filter(line=>line.startsWith('function '+name+'('));
 assert.ok(lines.length,'Missing production function: '+name);
 return lines.at(-1);
});
const constants=['LEVEL_PT_M33','PLAYER_LEVEL_MAX_S03'].map(name=>{
 const match=src.match(new RegExp('const '+name+'=\\d+;'));
 assert.ok(match,'Missing production constant: '+name);return match[0];
});
const scope=vm.createContext({OVR_KEYS:{CM:['sprint','shortPass'],ST:['sprint','finishing']},detailed:p=>p.detail||{},enhancementLevel:p=>p.enh||1,rand:(a,b)=>(a+b)/2,difficultyReward:()=>1,facilityLevel:()=>0,simFinalOverride:null,leagueDifficulty:1});
vm.runInContext([...constants,...declarations].join('\n'),scope);
test('stat migration stays between 1 and 99',()=>{for(let i=0;i<=300;i++)assert.ok(scope.stat99ConvertS03(i)>=1&&scope.stat99ConvertS03(i)<=99)});
test('enhancement and growth never exceed 99',()=>{const p={detail:{sprint:98},statSchemaS02:99,enh:10,stat99GrowthS03:{sprint:30}};assert.equal(scope.effectiveStat(p,'sprint'),99);assert.equal(scope.growthRoomM38(p,'sprint'),0)});
test('level up grants one point and respects max level',()=>{const p={level:299,pts:4,detail:{}};scope.levelGrowthM33(p);assert.equal(p.level,300);assert.equal(p.pts,5);scope.levelGrowthM33(p);assert.equal(p.level,300);assert.equal(p.pts,5)});
test('XP threshold and card recovery remain consistent',()=>{assert.equal(scope.playerLevelXpNeedP21(),200);const p={level:1,pts:0,detail:{},xp:0};scope.levelGrowthM33(p);p.xp=50;assert.equal(scope.recoverableXP(p),100)});
test('league and cup growth ratio is preserved',()=>{assert.equal(scope.matchGrowthFactorM60('league'),.6);assert.equal(scope.matchGrowthFactorM60('leagueCup'),1);assert.equal(scope.matchGrowthXPM60(true,'league'),16);assert.equal(scope.matchGrowthXPM60(true,'leagueCup'),27)});

test('elite and standard base stats have distinct growth headroom',()=>{const detail={sprint:140,shortPass:140};const elite={pos:'CM',detail,ballonSpecial:true};const normal={pos:'CM',detail};assert.ok(scope.effectiveStat(elite,'sprint')>=86&&scope.effectiveStat(elite,'sprint')<=91);assert.ok(scope.effectiveStat(normal,'sprint')<=77);});
test('legacy excessive point budget resets once and preserves level and enhancement',()=>{const p={level:36,pts:175,enh:8,detail:{sprint:200,shortPass:200},growthBase:{sprint:130,shortPass:130},stat99GrowthS03:{sprint:99}};assert.equal(scope.rebalanceGrowth1211(p),true);assert.equal(p.pts,35);assert.equal(p.level,36);assert.equal(p.enh,8);assert.equal(p.detail.sprint,130);assert.equal(Object.keys(p.stat99GrowthS03).length,0);assert.equal(scope.rebalanceGrowth1211(p),false)});
test('test account reset refunds level-based budget once',()=>{const p={level:162,pts:283,detail:{sprint:140,shortPass:140},stat99GrowthS03:{sprint:15}};scope.rebalanceGrowth1211(p,true);assert.equal(p.pts,161);assert.equal(Object.keys(p.stat99GrowthS03).length,0);assert.equal(scope.rebalanceGrowth1211(p,true),false)});
