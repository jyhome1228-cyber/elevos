// EN10 regression tests: node tests/enhancement-en10.cjs
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../game-legacy.js'),'utf8');
new vm.Script(source,{filename:'game-legacy.js'});
const names=['enhancementLevel','resolveEnhancementLevel','enhancementOutcome','classicTeamStatusEN04','classicTeamEffect','classicEnhancementBonus','effectiveStat','classicMaterialEligible','update2BoostChance','retiredEnhancementItemEN05','classicResetAdvancedEnhancement','normalizeGiftEN06'];
function extract(name){
 const start=source.indexOf('function '+name+'(');assert.ok(start>=0,name);
 const rest=source.slice(start),next=rest.slice(1).search(/\n(?:function |const |let |window\.|Object\.assign)/);
 assert.ok(next>=0,name+' boundary');return rest.slice(0,next+1);
}
const odds=source.match(/const ENHANCE_CHANCE=\{[^}]+\};/);assert.ok(odds);
const ctx=vm.createContext({manager:1,formation:'433',simState:null,players:[],lineups:{},squadBenchIds:[],playerUnavailable:p=>!!p.unavailable,isBTeam213:p=>!!p.reserve,trainedStatD11:()=>99,collectionKey:p=>p.key,collectionTier:p=>p.tier});
vm.runInContext(odds[0]+'\n'+names.map(extract).join('\n')+'\nthis.odds=ENHANCE_CHANCE;',ctx);
let count=0;function check(label,fn){fn();count++;console.log('PASS '+label)}
for(const [i,chance] of [1,1,1,.98,.95,.90,.85,.30,.15].entries()){
 const n=i+1;check('grade '+n+' probability boundary',()=>{assert.equal(ctx.odds[n+1],chance);assert.equal(ctx.enhancementOutcome(n,chance,false,()=>chance-.000001).level,n+1);const f=ctx.enhancementOutcome(n,chance,true,()=>chance);assert.equal(f.level,n>=8?n-1:n);assert.equal(f.reset,false)});
}
check('maximum grade',()=>assert.equal(ctx.enhancementOutcome(10,0,false,()=>1).level,10));
check('grade normalization',()=>{for(const [v,w] of [[0,1],[-3,1],[11,10],[4.9,4],['7',7],[undefined,1]])assert.equal(ctx.enhancementLevel({enhancementLevel:v}),w)});
const p={id:1,key:'a',tier:80,enhancementLevel:10,club:1};
check('material identity',()=>{const q={id:2,key:'a',tier:80};assert.equal(ctx.classicMaterialEligible(p,q),true);for(const x of [{...q,id:1},{...q,key:'b'},{...q,tier:90},{...q,locked:true},{...q,rewardKind:'cash'}])assert.equal(ctx.classicMaterialEligible(p,x),false)});
ctx.players=Array.from({length:20},(_,i)=>({...p,id:i+1}));ctx.lineups={'1:433':ctx.players.slice(0,11).map(p=>p.id)};ctx.squadBenchIds=[12,13,14,15,16];const first=ctx.players[0];
check('11 starters and 5 bench yield +2',()=>{assert.equal(ctx.classicTeamEffect(first),2);assert.equal(ctx.effectiveStat(first,'pace'),111);assert.equal(ctx.classicTeamEffect(ctx.players[11]),2);assert.equal(ctx.classicTeamEffect(ctx.players[19]),0)});
check('four bench yield +1',()=>{ctx.squadBenchIds=[12,13,14,15];assert.equal(ctx.classicTeamEffect(first),1)});
check('lower grade starter sets the qualifying team minimum',()=>{ctx.players[1].enhancementLevel=9;assert.equal(ctx.classicTeamStatusEN04(first).grade,9);assert.equal(ctx.classicTeamEffect(first),1);ctx.players[1].enhancementLevel=10});
check('unavailable starter',()=>{ctx.players[1].unavailable=true;assert.equal(ctx.classicTeamEffect(first),0);ctx.players[1].unavailable=false});
check('live substitution',()=>{ctx.simState={club:1,activeLineup:[12,...ctx.lineups['1:433'].slice(1)],matchBench:[12,13,14,15,16,1],substitutions:[{out:1,in:12}]};assert.equal(ctx.classicTeamEffect(ctx.players[11]),1);assert.equal(ctx.classicTeamEffect(first),0);ctx.simState=null});
check('retired items',()=>{assert.equal(ctx.update2BoostChance(.3),.3);for(const k of ['protect','boost','starToken','redStarToken','universalStar195'])assert.equal(ctx.retiredEnhancementItemEN05(k),true);assert.equal(ctx.retiredEnhancementItemEN05('xp'),false)});
ctx.ITEM_INFO={protect:{price:450},boost:{price:350},starToken:{price:1800},redStarToken:{price:6500}};
ctx.myPlayers=()=>ctx.players;ctx.youthVault=[];ctx.coachCards=[];ctx.walletGBP=100;ctx.coachItems={protect:2,boost:1,starToken:1,universalStar195:1,xp:3};ctx.players=[{id:1,enhancementLevel:11,stars:3,level:20,xp:500,skills:['base','extra'],starRoadSkillsV4:['extra']}];
ctx.save=()=>true;
check('legacy account migration and refund',()=>{ctx.classicResetAdvancedEnhancement();assert.equal(ctx.players[0].enhancementLevel,10);assert.equal(ctx.players[0].level,20);assert.equal(ctx.players[0].xp,500);assert.equal(ctx.players[0].skills.join(','),'base');assert.equal(ctx.walletGBP,21150);assert.equal(ctx.coachItems.xp,3);assert.equal(ctx.coachItems.protect,0)});
check('migration idempotency',()=>{const before=JSON.stringify([ctx.players,ctx.coachItems,ctx.walletGBP]);ctx.classicResetAdvancedEnhancement();assert.equal(JSON.stringify([ctx.players,ctx.coachItems,ctx.walletGBP]),before)});
check('migration save failure rollback',()=>{ctx.players[0].enhancementLevel=11;ctx.coachItems.boost=2;ctx.save=()=>false;const before=JSON.stringify([ctx.players,ctx.coachItems,ctx.walletGBP]);ctx.classicResetAdvancedEnhancement();assert.equal(JSON.stringify([ctx.players,ctx.coachItems,ctx.walletGBP]),before)});
check('pending gift conversion idempotency',()=>{const gift={money:100,items:{protect:2,xp:3}};const converted=ctx.normalizeGiftEN06(gift);assert.equal(converted.money,1000);assert.equal(converted.items.xp,3);assert.equal(gift.items.protect,2);assert.equal(JSON.stringify(ctx.normalizeGiftEN06(converted)),JSON.stringify(converted))});
console.log(count+' EN10/EN11 cases passed');
