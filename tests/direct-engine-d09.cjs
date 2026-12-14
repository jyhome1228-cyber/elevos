/* Run: node tests/direct-engine-d09.cjs */
const assert=require('node:assert/strict');
require('../engine/direct-match-d07.js');
require('../engine/direct-pitch-d0801.js');
const api=globalThis.ElevosPitchD0801;
const context=globalThis.ElevosDirectD07.prepare({manager:0,season:2026,round:0,competition:'league',teams:[0,1].map(id=>({id,name:'Club '+id,formation:'433',players:Array.from({length:11},(_,i)=>({id:id*100+i,name:'Player '+i,position:i===0?'GK':'ST',ovr:100,fitness:100,x:10+i*8,y:50,number:i+1}))}))});
const pawns=api.createPlayers(context),ball=api.createBall(pawns[1]),m=api.createMatch();
assert.equal(pawns.length,22);
assert.equal(new Set(pawns.map(p=>p.id)).size,22);
const before=pawns.map(p=>p.side);
api.kickoff(pawns,ball,0);
Object.assign(ball,{x:106,y:34,z:0,lastTouchTeam:0,lastTouchPlayer:1,ownerId:null});
api.advanceRules(m,pawns,ball,.05);
assert.deepEqual(m.score,[1,0]);
api.advanceRules(m,pawns,ball,2);
assert.deepEqual(pawns.map(p=>p.side),before);
m.elapsed=149.99;api.advanceRules(m,pawns,ball,.05);assert.equal(m.phase,'halftime');
api.advanceRules(m,pawns,ball,3);assert.deepEqual(pawns.map(p=>p.side),before.map(s=>1-s));
Object.assign(ball,{x:-1,y:34,z:0,lastTouchTeam:0,lastTouchPlayer:1,ownerId:null});
api.advanceRules(m,pawns,ball,.05);assert.deepEqual(m.score,[2,0]);
api.advanceRules(m,pawns,ball,2);
m.elapsed=299.99;api.advanceRules(m,pawns,ball,.05);assert.equal(m.phase,'finished');
const session=globalThis.ElevosDirectD07.createSession(context);session.start();session.finish();
assert.equal(api.practiceResult(context,m,session).outcome,'승리');
m.score[0]++;assert.throws(()=>api.practiceResult(context,m,session));m.score[0]--;
const p=pawns[1];p.x=50;p.y=30;const x=p.x;api.movePlayer(p,new Set(['ArrowRight']),.05);assert.ok(p.x>x);
Object.assign(ball,{x:50,y:-1,z:0,lastTouchTeam:0,ownerId:null});assert.equal(api.boundaryEvent(ball,pawns).team,1);
console.log('D09 direct-engine checks passed');

const runner={x:50,y:34,facing:0,ovr:100,fitness:100};
api.movePlayer(runner,new Set(['ArrowRight']),1/60);
assert.ok(runner.motionX>0&&runner.motionX<7);
for(let i=0;i<60;i++)api.movePlayer(runner,new Set(['ArrowRight']),1/60);
const velocity=runner.motionX;
api.movePlayer(runner,new Set(),1/60);
assert.ok(runner.motionX>0&&runner.motionX<velocity);
for(let i=0;i<120;i++)api.movePlayer(runner,new Set(),1/60);
assert.equal(runner.motionX,0);
runner.x=103.5;api.movePlayer(runner,new Set(['ArrowRight']),.05);
assert.equal(runner.x,103.5);assert.equal(runner.motionX,0);
console.log('D09 movement checks passed');

const passer={id:501,teamId:0,teamIndex:0,side:0,own:true,position:'CM',x:30,y:34,facing:0,ovr:120,fitness:100};
const receiver={...passer,id:502,x:48,position:'ST'};
const passBall=api.createBall(passer);
assert.ok(api.kickBall(passBall,passer,[passer,receiver],'pass',.5,new Set(['ArrowRight'])));
assert.equal(passBall.targetId,receiver.id);
assert.equal(api.chooseControl([passer,receiver],passBall,passer),passer);
for(let i=0;i<240&&passBall.ownerId!==receiver.id;i++)api.stepBall(passBall,[passer,receiver],1/60,new Set(),true);
assert.equal(passBall.ownerId,receiver.id);
assert.equal(api.chooseControl([passer,receiver],passBall,passer),receiver);
const lob=api.createBall(passer);assert.ok(api.kickBall(lob,passer,[passer,receiver],'lob',.5,new Set(['ArrowRight'])));
assert.ok(lob.vz>0&&Number.isFinite(lob.landingX));
console.log('D09 ball physics checks passed');

const attacker={...passer,id:601,own:false,teamIndex:1,teamId:1,x:50,y:34};
const defender={...receiver,id:602,own:true,teamIndex:0,teamId:0,x:51.6,y:34};
const duel=api.createBall(attacker);
assert.equal(api.stepDefense([attacker,defender],duel,defender,1/60,false),false);
assert.equal(api.stepDefense([attacker,defender],duel,defender,1/60,true),true);
assert.equal(duel.ownerId,defender.id);
assert.ok(Math.hypot(duel.x-defender.x,duel.y-defender.y)<=1.16);
assert.equal(duel.touchCooldown,0);
const dismissedH07={...defender,id:19003,sentOff:true,x:attacker.x,y:attacker.y,tackleCooldown:0};
assert.equal(api.resolveContacts([attacker,dismissedH07],1/60),false);
const looseH07={...api.createBall(null),x:dismissedH07.x,y:dismissedH07.y};
api.stepBall(looseH07,[dismissedH07],1/60,new Set(),true);
assert.equal(looseH07.ownerId,null);
assert.equal(api.stepDefense([attacker,dismissedH07],api.createBall(attacker),dismissedH07,1/60,true,()=>0),false);
assert.equal(api.stepDefense([attacker,defender],duel,defender,1/60,true),false);
defender.x=70;defender.tackleCooldown=0;const distant=api.createBall(attacker);
assert.equal(api.stepDefense([attacker,defender],distant,defender,1/60,true),false);
defender.x=attacker.x;defender.y=attacker.y;
attacker.motionX=attacker.motionY=defender.motionX=defender.motionY=0;
// PL04 separates overlapping opponents gradually to their 1.72 m contact radius.
// Verify smooth separation and no invented rebound, rather than an instant jump.
let contactDistance=0;
for(let i=0;i<60;i++){
 const before=[attacker,defender].map(p=>({x:p.x,y:p.y}));
 api.resolveContacts([attacker,defender],1/60);
 const nextDistance=Math.hypot(attacker.x-defender.x,attacker.y-defender.y);
 assert.ok(nextDistance>=contactDistance-1e-9&&nextDistance<=1.72+1e-9);
 for(const [j,p] of [attacker,defender].entries()){
  assert.ok(Math.hypot(p.x-before[j].x,p.y-before[j].y)<=.075+1e-9);
  assert.equal(p.motionX,0);assert.equal(p.motionY,0);
 }
 contactDistance=nextDistance;
}
assert.ok(contactDistance>1.70);
console.log('D09 collision and defense checks passed');

assert.equal(api.tacticalRole({position:'CB'}),'defense');
assert.equal(api.tacticalRole({position:'LW'}),'attack');
assert.equal(api.tacticalRole({position:'CM'}),'midfield');
const aiCarrier={...passer,id:701,own:false,teamId:1,teamIndex:1,side:0,x:40,y:34};
const aiRunner={...receiver,id:702,own:false,teamId:1,teamIndex:1,side:0,x:58,y:45};
const marker={...defender,id:703,teamId:0,teamIndex:0,x:41,y:32};
const action=api.planAIAction(aiCarrier,[aiCarrier,aiRunner,marker]);
assert.equal(action.kind,'through');
assert.equal(action.target,aiRunner);
const aiBall=api.createBall(aiCarrier);
assert.ok(api.kickBall(aiBall,aiCarrier,[aiCarrier,aiRunner,marker],action.kind,.65,new Set(),action.target));
assert.equal(aiBall.targetId,aiRunner.id);
aiCarrier.x=90;aiCarrier.y=34;
assert.equal(api.planAIAction(aiCarrier,[aiCarrier,aiRunner,marker]).kind,'shot');
aiCarrier.side=1;aiCarrier.x=12;
assert.equal(api.planAIAction(aiCarrier,[aiCarrier,aiRunner,marker]).kind,'shot');
console.log('D09 tactical AI checks passed');

const shot={x:20,y:32,vx:-30,vy:3,z:0,vz:0,kickKind:'shot'};
const intercept=api.keeperIntercept(shot,0);
assert.ok(intercept.time>20/30);
assert.equal(intercept.y,34);
assert.equal(api.keeperIntercept(shot,105),null);
const weakKeeper={ovr:50,fitness:60};
const strongKeeper={ovr:280,fitness:100};
assert.ok(api.keeperSaveProfile(strongKeeper,30,1.5,0).chance>api.keeperSaveProfile(weakKeeper,30,1.5,0).chance);
assert.ok(api.keeperSaveProfile(strongKeeper,30,1.5,0).reach>api.keeperSaveProfile(weakKeeper,30,1.5,0).reach);
const keeper={id:901,teamId:0,teamIndex:0,side:0,position:'GK',x:3,y:34,facing:0,ovr:250,fitness:100};
const saveBall={...api.createBall(null),x:4,y:34,vx:-30,ownerId:null,kickKind:'shot',lastTouchTeam:1};
assert.ok(api.stepKeepers([keeper],saveBall,keeper,1/60,()=>0));
assert.equal(saveBall.ownerId,keeper.id);
assert.equal(saveBall.lastTouchTeam,0);
keeper.saveCooldown=0;
const rebound={...api.createBall(null),x:4,y:34,vx:-35,ownerId:null,kickKind:'shot',lastTouchTeam:1};
let rolls=[0,.999];
assert.ok(api.stepKeepers([keeper],rebound,keeper,1/60,()=>rolls.shift()??.999));
assert.equal(rebound.ownerId,null);
assert.ok(rebound.vx>0&&rebound.vz>0);
assert.equal(rebound.lastTouchPlayer,keeper.id);
console.log('D09 keeper prediction and save checks passed');

const op={...passer,id:1001,x:60,y:34,side:0,teamIndex:0};
const off={...op,id:1002,x:85};
const on={...op,id:1003,x:69};
const backs=[{...op,id:1004,teamIndex:1,side:1,x:90},{...op,id:1005,teamIndex:1,side:1,x:75}];
assert.deepEqual(api.offsideCandidates(op,[op,off,on,...backs],api.createBall(op)),[off.id]);
const rulesPawns=api.createPlayers(context),rulesBall=api.createBall(rulesPawns[1]),rulesMatch=api.createMatch();
const offender=rulesPawns.find(p=>p.teamIndex===1&&p.position!=='GK');
for(let i=0;i<2;i++){
 rulesBall.ruleEvent={kind:'freeKick',team:0,x:40,y:34,offender:offender.id,card:'yellow'};
 api.advanceRules(rulesMatch,rulesPawns,rulesBall,.05);
 assert.equal(rulesMatch.phase,'restart');
 api.advanceRules(rulesMatch,rulesPawns,rulesBall,2);
 assert.equal(rulesMatch.phase,'setPiece');
 rulesMatch.phase='play';rulesMatch.setPiece=null;
}
assert.equal(offender.sentOff,true);
assert.equal(rulesMatch.discipline[1].card,'red');
assert.deepEqual(rulesMatch.score,[0,0]);
console.log('D09 referee checks passed');

const hudPlayers=api.createPlayers(context),hudMatch=api.createMatch(),hudBall=api.createBall(hudPlayers[1]);
hudPlayers[1].fitness=83.7;hudPlayers[12].sentOff=true;
hudMatch.score=[2,1];hudMatch.half=2;hudMatch.elapsed=200;
const hud=api.hudSnapshot(hudMatch,hudPlayers,hudBall,hudPlayers[1],62.4);
assert.equal(hud.time,'60:00');
assert.equal(hud.half,'후반');
assert.equal(hud.score,'2 : 1');
assert.deepEqual(hud.reds,[0,1]);
assert.equal(hud.fitness,84);
assert.equal(hud.power,62);
assert.equal(hud.possession,'우리 팀 공격');
assert.equal(api.hudSnapshot(hudMatch,hudPlayers,hudBall,hudPlayers[1],150).power,100);
console.log('D09 HUD snapshot checks passed');

const fullCamera=api.camera(1170,800,1,{x:0,y:0});
assert.equal(fullCamera.scale,10);
assert.equal(fullCamera.x,60);
assert.equal(fullCamera.y,60);
const leftCamera=api.camera(1170,800,1.65,{x:0,y:34});
const rightCamera=api.camera(1170,800,1.65,{x:105,y:34});
assert.ok(leftCamera.x>rightCamera.x);
assert.ok(Math.abs(leftCamera.x-6*leftCamera.scale)<1e-8);
assert.ok(Math.abs(rightCamera.x+111*rightCamera.scale-1170)<1e-8);
const view={x:52.5,y:34,zoom:1};
api.followCamera(view,{x:90,y:20,vx:5,vy:0},1/60,true);
assert.ok(view.x>52.5&&view.x<90);
assert.ok(view.zoom>1&&view.zoom<1.65);
for(let i=0;i<180;i++)api.followCamera(view,{x:90,y:20},1/60,false);
assert.ok(Math.abs(view.x-52.5)<.001&&Math.abs(view.zoom-1)<.001);
console.log('D09 camera tracking checks passed');

const inherited={acceleration:180,sprint:180,finishing:110,shotPower:110,positioning:110,shortPass:110,longPass:110,vision:110,dribble:110,firstTouch:110,tackle:110,interception:110,marking:110,stamina:150,strength:110,reflex:110,handling:110,gkPosition:110};
const raw={...context,teams:context.teams.map(t=>({...t,players:t.players.map(p=>({...p,effectiveStats:{...inherited},enhancement:10,positionFit:.8}))}))};
const snapshot=globalThis.ElevosDirectD07.prepare(raw);
raw.teams[0].players[0].effectiveStats.sprint=1;
const inheritedPawn=api.createPlayers(snapshot)[0];
assert.equal(inheritedPawn.effectiveStats.sprint,180);
assert.equal(inheritedPawn.enhancement,10);
assert.ok(Object.isFrozen(inheritedPawn.effectiveStats));
assert.ok(Math.abs(api.attributeSkill(inheritedPawn,['sprint','acceleration'])-.72)<1e-9);
console.log('D10 card attribute inheritance checks passed');

const skillLow={...passer,effectiveStats:{...inherited,shotPower:30,finishing:30,strength:30},positionFit:1};
const skillHigh={...skillLow,effectiveStats:{...skillLow.effectiveStats,shotPower:190,finishing:190,strength:190}};
const lowShot=api.createBall(skillLow),highShot=api.createBall(skillHigh);
assert.ok(api.kickBall(lowShot,skillLow,[skillLow],'shot',.5,new Set(),null,()=>.9));
assert.ok(api.kickBall(highShot,skillHigh,[skillHigh],'shot',.5,new Set(),null,()=>.9));
assert.ok(Math.hypot(highShot.vx,highShot.vy)>Math.hypot(lowShot.vx,lowShot.vy));
assert.ok(Math.abs(highShot.vy/highShot.vx)<Math.abs(lowShot.vy/lowShot.vx));
const strongBody={...skillHigh,x:50,y:30},weakBody={...skillLow,id:9999,x:51,y:30};
api.resolveContacts([strongBody,weakBody],1/60);
assert.ok(50-strongBody.x<weakBody.x-51);
console.log('D10 individual action skill checks passed');

const tRaw={mentality:'attack',width:90,line:90,tempo:85,passing:80,pressure:90};
const tSnapshot=globalThis.ElevosDirectD07.normalizeTactics(tRaw);
tRaw.width=0;
assert.equal(tSnapshot.width,90);
assert.ok(Object.isFrozen(tSnapshot));
assert.equal(globalThis.ElevosDirectD07.normalizeTactics({pressure:120}).pressure,100);
const tBase={...passer,position:'CB',baseX:25,baseY:15,side:0};
const tBall={x:52.5,y:34};
const highShape=api.tacticalShape({...tBase,tactics:tSnapshot},tBall,false);
const lowShape=api.tacticalShape({...tBase,tactics:{mentality:'defend',line:10,width:10,pressure:10}},tBall,false);
assert.ok(highShape.x>lowShape.x);
assert.ok(highShape.y<lowShape.y);
assert.equal(highShape.pressCount,3);
assert.equal(lowShape.pressCount,1);
const reverseShape=api.tacticalShape({...tBase,side:1,baseX:80,baseY:53,tactics:tSnapshot},tBall,false);
assert.ok(Math.abs(reverseShape.x+highShape.x-105)<1e-9);
console.log('D10 tactical snapshot and mirrored shape checks passed');

const subContext=globalThis.ElevosDirectD07.prepare({...context,teams:context.teams.map((t,i)=>({...t,bench:i===0?Array.from({length:6},(_,j)=>({...t.players[1],id:9000+j,name:'Bench '+j,fitness:100,position:'ST',fits:{ST:.95}})):[]}))});
const subPawns=api.createPlayers(subContext),subMatch=api.createMatch(),subBall=api.createBall(subPawns[1]);
const original=subPawns[1],replacement=api.substitutePlayer(subContext,subMatch,subPawns,subBall,original.id,9000);
assert.ok(replacement);
assert.equal(replacement.positionFit,.95);
assert.equal(subPawns.length,22);
assert.equal(subBall.ownerId,null);
assert.equal(subContext.teams[0].players[1].id,original.id);
assert.equal(api.substitutePlayer(subContext,subMatch,subPawns,subBall,9000,original.id),null);
for(let j=1;j<5;j++)assert.ok(api.substitutePlayer(subContext,subMatch,subPawns,subBall,subPawns[j+1].id,9000+j));
assert.equal(api.substitutePlayer(subContext,subMatch,subPawns,subBall,subPawns[6].id,9005),null);
api.applyMatchTactics(subPawns,{mentality:'attack',pressure:95});
assert.equal(subPawns[1].tactics.pressure,95);
assert.equal(subContext.teams[0].tactics.pressure,50);
assert.equal(subPawns[12].tactics.pressure,50);
console.log('D10 substitution and live tactics isolation checks passed');

const fixtureD10={manager:subContext.manager,season:subContext.season,round:subContext.round,competition:subContext.competition,pair:subContext.teams.map(t=>t.id),stage:subContext.round,attempt:1};
const resultD10={manager:subContext.manager,season:subContext.season,round:subContext.round,competition:subContext.competition,careerApplied:false,score:[1,0],events:[{team:0,second:120,playerId:subContext.teams[0].players[1].id,ownGoal:false}],substitutions:[{out:subContext.teams[0].players[1].id,in:9000,second:300}]};
const payloadD10=globalThis.ElevosDirectD07.settlementPayload(subContext,resultD10,fixtureD10);
assert.equal(payloadD10.homeGoals,1);
assert.equal(payloadD10.events[0].type,'goal');
assert.equal(payloadD10.events[0].minute,2);
assert.ok(payloadD10.participants.includes(9000));
assert.throws(()=>globalThis.ElevosDirectD07.settlementPayload(subContext,resultD10,{...fixtureD10,round:fixtureD10.round+1}));
assert.throws(()=>globalThis.ElevosDirectD07.settlementPayload(subContext,{...resultD10,score:[2,0]},fixtureD10));
assert.throws(()=>globalThis.ElevosDirectD07.settlementPayload(subContext,{...resultD10,careerApplied:true},fixtureD10));
console.log('D10 fixture settlement payload checks passed');

const fitnessResultD10={...resultD10,fitness:{[subContext.teams[0].players[1].id]:42,9000:85},discipline:[{team:1,second:360,playerId:subContext.teams[0].players[2].id,card:'red'}]};
const fitnessPayloadD10=globalThis.ElevosDirectD07.settlementPayload(subContext,fitnessResultD10,fixtureD10);
assert.equal(fitnessPayloadD10.mode,'direct');
assert.equal(fitnessPayloadD10.directFitness[9000],85);
assert.ok(fitnessPayloadD10.events.some(e=>e.type==='red'&&e.team===0));
assert.throws(()=>globalThis.ElevosDirectD07.settlementPayload(subContext,{...fitnessResultD10,fitness:{999999:90}},fixtureD10));
assert.throws(()=>globalThis.ElevosDirectD07.settlementPayload(subContext,{...fitnessResultD10,fitness:{9000:101}},fixtureD10));
console.log('D10 fitness and discipline settlement checks passed');

const actionMatchD10=api.createMatch();
const actionPawnsD10=api.createPlayers(subContext),actionBallD10=api.createBall(actionPawnsD10[1]);
actionBallD10.recordAction=e=>actionMatchD10.actions.push({...e,second:0});
assert.ok(api.kickBall(actionBallD10,actionPawnsD10[1],actionPawnsD10,'shot',.5,new Set()));
assert.equal(actionMatchD10.actions[0].type,'shot');
actionMatchD10.score=[1,0];
actionMatchD10.events=[{team:0,second:120,playerId:actionPawnsD10[1].id,assistId:actionPawnsD10[2].id,ownGoal:false}];
const summaryD10=api.buildPlayerSummary(subContext,actionMatchD10);
assert.equal(summaryD10[0].id,actionPawnsD10[1].id);
assert.equal(summaryD10.find(p=>p.id===actionPawnsD10[2].id).assists,1);
const actionResultD10={...resultD10,events:actionMatchD10.events,actions:actionMatchD10.actions};
const actionPayloadD10=globalThis.ElevosDirectD07.settlementPayload(subContext,actionResultD10,fixtureD10);
assert.ok(actionPayloadD10.events.some(e=>e.type==='shot'));
assert.equal(actionPayloadD10.events.find(e=>e.type==='goal').assistId,actionPawnsD10[2].id);
assert.throws(()=>globalThis.ElevosDirectD07.settlementPayload(subContext,{...actionResultD10,actions:[{type:'shot',team:1,playerId:actionPawnsD10[1].id,second:0}]},fixtureD10));
console.log('D10 match action and MVP summary checks passed');

const difficultyLowD10=globalThis.ElevosDirectD07.difficultyProfile(1);
const difficultyHighD10=globalThis.ElevosDirectD07.difficultyProfile(8);
assert.ok(difficultyHighD10.decisionDelay<difficultyLowD10.decisionDelay);
assert.ok(difficultyHighD10.pressRadius>difficultyLowD10.pressRadius);
assert.ok(difficultyHighD10.pressCount>difficultyLowD10.pressCount);
assert.equal(globalThis.ElevosDirectD07.difficultyProfile(99).level,8);
for(let level=2;level<=8;level++){
 const prev=globalThis.ElevosDirectD07.difficultyProfile(level-1),next=globalThis.ElevosDirectD07.difficultyProfile(level);
 assert.ok(next.shotRange>prev.shotRange&&next.shotLane<prev.shotLane);
 assert.ok(next.precisionScale<prev.precisionScale&&next.keeperBias>prev.keeperBias&&next.keeperReactionScale<prev.keeperReactionScale);
}
const j03Keeper={ovr:120,fitness:100};
assert.ok(api.keeperSaveProfile({...j03Keeper,difficulty:difficultyHighD10},30,1.5,0).chance>api.keeperSaveProfile({...j03Keeper,difficulty:difficultyLowD10},30,1.5,0).chance);
const j03Shooter={id:31003,teamIndex:1,side:0,x:79,y:34};
assert.equal(api.planAIAction({...j03Shooter,difficulty:difficultyLowD10},[j03Shooter]).kind,null);
assert.equal(api.planAIAction({...j03Shooter,difficulty:difficultyHighD10},[j03Shooter]).kind,'shot');
console.log('J03 progressive AI shot and keeper difficulty checks passed');
const difficultyContextD10=globalThis.ElevosDirectD07.prepare({...subContext,difficulty:8});
assert.equal(difficultyContextD10.difficulty,8);
assert.throws(()=>globalThis.ElevosDirectD07.settlementPayload(difficultyContextD10,resultD10,{...fixtureD10,difficulty:1}));
assert.equal(globalThis.ElevosDirectD07.settlementPayload(difficultyContextD10,resultD10,{...fixtureD10,difficulty:8}).difficulty,8);
console.log('D10 difficulty snapshot and settlement checks passed');

assert.equal(api.isActive(),false);
const fs=require('node:fs'),path=require('node:path');
const entryD10=fs.readFileSync(path.join(__dirname,'../game/index.html'),'utf8');
assert.match(entryD10,/get busy\(\)\{return !!simState\|\|!!window\.ElevosPitchD0801\?\.isActive/);
assert.match(entryD10,/direct-pitch-d0801\.js\?v=[a-zA-Z0-9-]+"/);
assert.match(entryD10,/direct-match-d07\.js\?v=[a-zA-Z0-9-]+"/);
console.log('D10 lifecycle and game entry integration checks passed');

const visualHomeD11=api.playerVisual({teamIndex:0,position:'ST',number:10,selected:true});
const visualAwayD11=api.playerVisual({teamIndex:1,position:'ST',number:9});
const visualKeeperD11=api.playerVisual({teamIndex:0,position:'GK',number:1});
assert.notEqual(visualHomeD11.kit.shirt,visualAwayD11.kit.shirt);
assert.notEqual(visualHomeD11.kit.shirt,visualKeeperD11.kit.shirt);
assert.equal(visualHomeD11.number,'10');
assert.equal(visualHomeD11.selected,true);
assert.equal(visualKeeperD11.keeper,true);
assert.equal(api.playerVisual({teamIndex:0,position:'CB'}).number,'–');
assert.ok(Object.isFrozen(visualHomeD11.kit));
console.log('D11 player visual identity checks passed');

const motionD11={id:12001,x:50,y:30,facing:0,moving:true,motionX:8,motionY:0};
for(let i=0;i<30;i++)api.advanceMotion(motionD11,1/60);
assert.equal(api.motionPose(motionD11).state,'sprint');
motionD11.hasBall=true;
assert.equal(api.motionPose(motionD11).state,'dribble');
const motionPositionD11=[motionD11.x,motionD11.y];
assert.ok(api.triggerMotion(motionD11,'shot',Math.PI/2));
for(let i=0;i<12;i++)api.advanceMotion(motionD11,1/60);
assert.equal(api.motionPose(motionD11).state,'shot');
assert.ok(api.motionPose(motionD11).kick>.5);
assert.ok(api.motionPose(motionD11).angle>0&&api.motionPose(motionD11).angle<=Math.PI/2);
assert.deepEqual([motionD11.x,motionD11.y],motionPositionD11);
for(let i=0;i<60;i++)api.advanceMotion(motionD11,1/60);
assert.equal(api.motionPose(motionD11).state,'dribble');
motionD11.moving=false;motionD11.motionX=0;motionD11.hasBall=false;
for(let i=0;i<60;i++)api.advanceMotion(motionD11,1/60);
assert.equal(api.motionPose(motionD11).state,'idle');
assert.ok(Math.abs(api.motionPose(motionD11).stride)<.001);
console.log('D11 independent motion transitions passed');

const turfD11=api.stadiumTexture(2026,1800);
assert.equal(turfD11.length,1800);
assert.deepEqual(turfD11,api.stadiumTexture(2026,1800));
assert.notDeepEqual(turfD11.slice(0,5),api.stadiumTexture(2027,5));
assert.ok(turfD11.every(row=>row.length===3&&row.every(v=>Number.isFinite(v)&&v>=0&&v<1)));
assert.deepEqual(api.stadiumTexture(1,0),[]);
console.log('D11 deterministic stadium texture checks passed');

const cameraBallD11={x:92,y:34,vx:8,vy:0,ownerId:1},cameraPawnD11={id:1,x:89,y:35,side:0};
assert.equal(api.cameraTarget('full',cameraBallD11,cameraPawnD11,{},[]).zoom,1);
const broadcastZoomS0413=api.cameraTarget('broadcast',cameraBallD11,cameraPawnD11,{},[cameraPawnD11]).zoom;
const midfieldZoomD11=api.cameraTarget('broadcast',{...cameraBallD11,x:52.5},cameraPawnD11,{},[cameraPawnD11]).zoom;
const playerZoomD11=api.cameraTarget('player',cameraBallD11,cameraPawnD11,{},[cameraPawnD11]).zoom;
const celebrationZoomD11=api.cameraTarget('broadcast',cameraBallD11,cameraPawnD11,{restart:{kind:'goal'}},[cameraPawnD11]).zoom;
assert.ok(midfieldZoomD11>1&&broadcastZoomS0413>midfieldZoomD11&&broadcastZoomS0413<playerZoomD11);
assert.ok(celebrationZoomD11>=broadcastZoomS0413&&celebrationZoomD11<playerZoomD11);
assert.ok(api.cameraTarget('player',cameraBallD11,cameraPawnD11,{},[]).x<cameraBallD11.x);
const cameraViewD11={x:52.5,y:34,zoom:1};
api.updateCameraMode(cameraViewD11,'broadcast',cameraBallD11,cameraPawnD11,{},[cameraPawnD11],1/60);
assert.ok(cameraViewD11.x>52.5&&cameraViewD11.x<92);
assert.ok(cameraViewD11.zoom>1&&cameraViewD11.zoom<1.78);
assert.ok(Math.hypot(cameraViewD11.x-52.5,cameraViewD11.y-34)<=48/60+1e-9);
assert.ok(cameraViewD11.zoom-1<=.8/60+1e-9);
const cameraEdgeH14=x=>api.cameraTarget('broadcast',{x,y:34,vx:22,vy:0},null,{},[]).zoom;
assert.ok(Math.abs(cameraEdgeH14(21.99)-cameraEdgeH14(22.01))<.001);
console.log('D11 adaptive camera checks passed');

const replayPawnsD11=[{id:1,teamIndex:0,x:10,y:20,facing:0}],replayBallD11={x:10,y:20,z:0,vx:4,vy:0};
const replayFramesD11=[];
api.pushReplayFrame(replayFramesD11,api.replayFrame(replayPawnsD11,replayBallD11,0));
replayPawnsD11[0].x=12;replayBallD11.x=14;
api.pushReplayFrame(replayFramesD11,api.replayFrame(replayPawnsD11,replayBallD11,.05));
const replayMidD11=api.sampleReplay(replayFramesD11,.025);
assert.equal(replayMidD11.ball.x,12);
assert.equal(replayMidD11.pawns[0].x,11);
assert.equal(replayPawnsD11[0].x,12);
assert.equal(replayFramesD11[0].pawns[0].x,10);
for(let i=0;i<80;i++)api.pushReplayFrame(replayFramesD11,api.replayFrame(replayPawnsD11,replayBallD11,i));
assert.equal(replayFramesD11.length,61);
assert.equal(api.sampleReplay([],0),null);
console.log('D11 bounded replay and snapshot isolation checks passed');

const piecePawnsD11=[{id:1,teamId:0,teamIndex:0,side:0,own:true,position:'ST',x:80,y:34,facing:0},{id:2,teamId:1,teamIndex:1,side:1,position:'GK',x:100,y:34,facing:Math.PI},...Array.from({length:3},(_,i)=>({id:3+i,teamId:1,teamIndex:1,side:1,position:'CB',x:90,y:32+i*2,facing:Math.PI}))];
const pieceBallD11=api.createBall(piecePawnsD11[0]);pieceBallD11.x=80;pieceBallD11.y=34;
const pieceD11=api.setPieceSetup(piecePawnsD11,pieceBallD11,'freeKick');
assert.equal(pieceD11.wall.length,3);assert.equal(pieceD11.remaining,8);assert.equal(pieceD11.attacking,true);
assert.ok(api.setPieceShot(pieceBallD11,piecePawnsD11[0],piecePawnsD11,-1,.6,()=>.5));assert.ok(pieceBallD11.vy<0);assert.equal(pieceBallD11.ownerId,null);
const pausedPieceD11=api.createMatch();pausedPieceD11.phase='setPiece';api.advanceRules(pausedPieceD11,piecePawnsD11,pieceBallD11,.05);assert.equal(pausedPieceD11.elapsed,0);
console.log('D11 set-piece wall, aim and clock checks passed');

const giveH05={...passer,id:19001,own:true,x:35,y:34,fitness:100},receiveH05={...receiver,id:19002,own:true,x:48,y:34};
const ballH05=api.createBall(giveH05);assert.ok(api.oneTwoPass(ballH05,giveH05,[giveH05,receiveH05],new Set(['ArrowRight'])));assert.equal(ballH05.targetId,receiveH05.id);assert.equal(giveH05.oneTwo.receiverId,receiveH05.id);assert.equal(api.chooseControl([giveH05,receiveH05],ballH05,giveH05,false,true),receiveH05);assert.equal(api.oneTwoPass(ballH05,giveH05,[giveH05,receiveH05],new Set()),false);
console.log('H05 give-and-go targeting and ownership checks passed');


/* S04-25: regression coverage for user-reported direct-play issues. */
const carrierS25={...passer,id:25001,teamId:1,teamIndex:1,side:1,own:false,x:50,y:34,facing:Math.PI,hasBall:true};
const defenderS25={...receiver,id:25002,teamId:0,teamIndex:0,side:0,own:true,x:46,y:34,tackleCooldown:0};
const duelS25=api.createBall(carrierS25);
assert.equal(api.stepDefense([carrierS25,defenderS25],duelS25,defenderS25,1/60,'stand',()=>0),false);
assert.equal(duelS25.ownerId,carrierS25.id,'Starting a tackle outside reach must not steal the ball');
defenderS25.x=47;defenderS25.tackleCooldown=0;
assert.equal(api.stepDefense([carrierS25,defenderS25],duelS25,defenderS25,1/60,'stand',()=>0),true);
assert.equal(duelS25.ownerId,defenderS25.id);
assert.equal(duelS25.ruleEvent,undefined);
assert.equal(api.stepDefense([carrierS25,defenderS25],duelS25,carrierS25,1/60,'stand',()=>0),false);
const edgeS25={...passer,id:25003,x:103.5,y:34,facing:0,moving:true,selected:true};
const edgeBallS25=api.createBall(edgeS25);
for(let i=0;i<30;i++)api.stepBall(edgeBallS25,[edgeS25],1/60,new Set(),true);
assert.ok(edgeBallS25.x<=105-.45+1e-9);
assert.equal(edgeBallS25.ownerId,edgeS25.id);
const shapeS25={position:'CB',side:0,baseX:17,baseY:25};
assert.ok(api.tacticalShape(shapeS25,{x:1,y:34},false).x>=9);
const passS25={...passer,id:25004,x:25,y:34}, receiveS25={...receiver,id:25005,x:45,y:34};
const fastBallS25=api.createBall(passS25);
assert.ok(api.kickBall(fastBallS25,passS25,[passS25,receiveS25],'pass',.5,new Set(['ArrowRight'])));
for(let i=0;i<90&&fastBallS25.ownerId!==receiveS25.id;i++)api.stepBall(fastBallS25,[passS25,receiveS25],1/60,new Set(),true);
assert.equal(fastBallS25.ownerId,receiveS25.id);
console.log('S04-25 standing tackle, goal-line possession, defensive depth and quick pass checks passed');


/* S06-01: restarts remain playable after goalkeeper dismissal. */
const restartPawnsS601=api.createPlayers(context),restartBallS601=api.createBall(restartPawnsS601[1]),restartMatchS601=api.createMatch();
restartPawnsS601.find(p=>p.teamIndex===0&&p.position==='GK').sentOff=true;
Object.assign(restartMatchS601,{phase:'restart',pause:0,restart:{kind:'goalKick',team:0,x:5.5,y:34}});
const restartPlayerS601=api.advanceRules(restartMatchS601,restartPawnsS601,restartBallS601,.05);
assert.ok(restartPlayerS601&&!restartPlayerS601.sentOff&&restartPlayerS601.teamIndex===0);
assert.equal(restartBallS601.ownerId,restartPlayerS601.id);
assert.equal(restartBallS601.aiLastPossession,0);
assert.equal(restartBallS601.aiTransitionRemaining,0);
api.kickoff(restartPawnsS601,restartBallS601,1);
assert.equal(restartBallS601.aiLastPossession,1);
assert.equal(restartBallS601.aiTransitionRemaining,0);
console.log('S06-01 dismissed goalkeeper restart and possession reset checks passed');


/* S07-01: stable selection and predicted loose-ball destination. */
const selectionS701=[{id:70101,own:true,position:'CM',x:30,y:34},{id:70102,own:true,position:'CB',x:31,y:34},{id:70103,own:true,position:'ST',x:48,y:34},{id:70104,own:true,position:'GK',x:50,y:34},{id:70105,own:true,position:'CB',x:50,y:34,sentOff:true}];
assert.equal(api.defensiveControl(selectionS701,{ownerId:999,x:32,y:34},selectionS701[0]).id,70101);
assert.equal(api.defensiveControl(selectionS701,{ownerId:null,x:30,y:34,vx:20,vy:0,landingX:50,landingY:34},selectionS701[0]).id,70103);
console.log('S07-01 stable defensive selection and loose-ball prediction checks passed');
