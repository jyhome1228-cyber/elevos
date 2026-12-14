'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../game-legacy.js'),'utf8');
// Test the actual production functions with isolated dependencies, not duplicated formulas.
// Include the current training/enhancement dependencies, including the multiline team helper.
const names=['stat99ConvertS03','balanceBaseStat1211','trainedStatD11','enhancementLevel','classicTeamStatusEN04','classicTeamEffect','classicEnhancementBonus','rebalanceGrowth1211','effectiveStat','growthRoomM38','syncGrowthM39','migrateGrowthM33','levelGrowthM33','playerLevelXpNeedP21','recoverableXP','matchGrowthFactorM60','matchGrowthXPM60'];
const sourceLines=src.split(/\r?\n/);
const declarations=names.map(name=>{
 const start=sourceLines.findLastIndex(line=>line.startsWith('function '+name+'('));
 assert.ok(start>=0,'Missing production function: '+name);
 const end=sourceLines[start].endsWith('}')?start:sourceLines.findIndex((line,index)=>index>start&&line==='}');
 assert.ok(end>=start,'Missing production function boundary: '+name);
 return sourceLines.slice(start,end+1).join('\n');
});
const constants=['LEVEL_PT_M33','PLAYER_LEVEL_MAX_S03'].map(name=>{
 const match=src.match(new RegExp('const '+name+'=\\d+;'));
 assert.ok(match,'Missing production constant: '+name);return match[0];
});
function harness(){
 const scope=vm.createContext({OVR_KEYS:{CM:['sprint','shortPass'],ST:['sprint','finishing']},detailed:p=>p.detail||{},rand:(a,b)=>(a+b)/2,difficultyReward:()=>1,facilityLevel:()=>0,simFinalOverride:null,leagueDifficulty:1,manager:1,formation:'433',simState:null,players:[],lineups:{},squadBenchIds:[],playerUnavailable:p=>!!p.unavailable,isBTeam213:p=>!!p.reserve});
 vm.runInContext([...constants,...declarations].join('\n'),scope);
 return scope;
}
test('stat migration stays between 1 and 99',()=>{const scope=harness();for(let i=0;i<=300;i++)assert.ok(scope.stat99ConvertS03(i)>=1&&scope.stat99ConvertS03(i)<=99)});
test('training caps at 99 before personal enhancement is applied',()=>{
 const scope=harness(),p={id:1,club:1,pos:'CM',detail:{sprint:77,shortPass:77},statSchemaS02:99,enhancementLevel:10,stat99GrowthS03:{sprint:30}};
 assert.equal(scope.trainedStatD11(p,'sprint'),99);
 assert.equal(scope.classicTeamEffect(p),0);
 assert.equal(scope.effectiveStat(p,'sprint'),109);
 assert.equal(scope.growthRoomM38(p,'sprint'),0);
});
test('complete squad bonus stacks after training and does not consume growth headroom',()=>{
 const scope=harness();
 scope.players=Array.from({length:16},(_,i)=>({id:i+1,club:1,pos:'CM',detail:{sprint:77,shortPass:77},statSchemaS02:99,enhancementLevel:10,stat99GrowthS03:{sprint:22}}));
 scope.lineups={'1:433':scope.players.slice(0,11).map(p=>p.id)};
 scope.squadBenchIds=scope.players.slice(11).map(p=>p.id);
 const p=scope.players[0];
 assert.equal(scope.classicTeamEffect(p),2);
 assert.equal(scope.classicEnhancementBonus(p),12);
 assert.equal(scope.trainedStatD11(p,'sprint'),99);
 assert.equal(scope.effectiveStat(p,'sprint'),111);
 assert.equal(scope.growthRoomM38(p,'sprint'),0);
 // A displayed stat above 99 can still be trained when its unboosted value is below 99.
 p.stat99GrowthS03.sprint=18;
 assert.equal(scope.trainedStatD11(p,'sprint'),95);
 assert.equal(scope.effectiveStat(p,'sprint'),107);
 assert.equal(scope.growthRoomM38(p,'sprint'),4);
});
test('level up grants one point and respects max level',()=>{const scope=harness(),p={level:299,pts:4,detail:{}};scope.levelGrowthM33(p);assert.equal(p.level,300);assert.equal(p.pts,5);scope.levelGrowthM33(p);assert.equal(p.level,300);assert.equal(p.pts,5)});
test('XP threshold and card recovery remain consistent',()=>{const scope=harness();assert.equal(scope.playerLevelXpNeedP21(),200);const p={level:1,pts:0,detail:{},xp:0};scope.levelGrowthM33(p);p.xp=50;assert.equal(scope.recoverableXP(p),100)});
test('league and cup growth ratio is preserved',()=>{const scope=harness();assert.equal(scope.matchGrowthFactorM60('league'),.6);assert.equal(scope.matchGrowthFactorM60('leagueCup'),1);assert.equal(scope.matchGrowthXPM60(true,'league'),16);assert.equal(scope.matchGrowthXPM60(true,'leagueCup'),27)});

test('elite and standard base stats have distinct growth headroom before enhancement',()=>{
 const scope=harness(),detail={sprint:140,shortPass:140};
 const elite={pos:'CM',detail,ballonSpecial:true,enhancementLevel:1},normal={pos:'CM',detail,enhancementLevel:1};
 const eliteBase=scope.trainedStatD11(elite,'sprint'),normalBase=scope.trainedStatD11(normal,'sprint');
 assert.ok(eliteBase>=86&&eliteBase<=91);
 assert.ok(normalBase<=77);
 assert.ok(scope.growthRoomM38(elite,'sprint')<scope.growthRoomM38(normal,'sprint'));
 assert.equal(scope.effectiveStat(elite,'sprint'),eliteBase+1);
 assert.equal(scope.effectiveStat(normal,'sprint'),normalBase+1);
});
test('legacy excessive point budget resets once and preserves level and enhancement',()=>{const scope=harness(),p={level:36,pts:175,enhancementLevel:8,detail:{sprint:200,shortPass:200},growthBase:{sprint:130,shortPass:130},stat99GrowthS03:{sprint:99}};assert.equal(scope.rebalanceGrowth1211(p),true);assert.equal(p.pts,35);assert.equal(p.level,36);assert.equal(p.enhancementLevel,8);assert.equal(p.detail.sprint,130);assert.equal(Object.keys(p.stat99GrowthS03).length,0);assert.equal(scope.rebalanceGrowth1211(p),false)});
test('test account reset refunds level-based budget once',()=>{const scope=harness(),p={level:162,pts:283,detail:{sprint:140,shortPass:140},stat99GrowthS03:{sprint:15}};scope.rebalanceGrowth1211(p,true);assert.equal(p.pts,161);assert.equal(Object.keys(p.stat99GrowthS03).length,0);assert.equal(scope.rebalanceGrowth1211(p,true),false)});
