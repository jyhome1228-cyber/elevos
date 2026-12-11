'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../engine/direct-match-d07.js');
require('../engine/direct-pitch-d0801.js');
const E = globalThis.ElevosPitchD0801;
const player = (id, x, y, own=true) => ({id, x, y, own, teamId:own?1:2, teamIndex:own?0:1, side:own?0:1, position:'CM', facing:0, fitness:100, ovr:75, statScale:99, positionFit:1, motionX:0, motionY:0, effectiveStats:{sprint:75,acceleration:75,stamina:75,firstTouch:75,dribble:75,shortPass:75,vision:75,longPass:75,shotPower:75,finishing:75,tackle:75,interception:75,strength:75}});
test('movement follows direction and sprint increases distance',()=>{
 const a=player(1,30,30),b=player(2,30,30);
 for(let i=0;i<30;i++){E.movePlayer(a,new Set(['ArrowRight']),1/60);E.movePlayer(b,new Set(['ArrowRight','KeyE']),1/60)}
 assert.ok(a.x>30);assert.equal(a.y,30);assert.ok(b.x>a.x);
});
test('released movement decelerates',()=>{
 const p=player(1,30,30);
 for(let i=0;i<10;i++)E.movePlayer(p,new Set(['ArrowRight']),1/60);
 const speed=p.motionX;
 for(let i=0;i<10;i++)E.movePlayer(p,new Set(),1/60);
 assert.ok(Math.abs(p.motionX)<speed*.1);
});
test('directional pass selects forward teammate',()=>{
 const p=player(1,30,30),q=player(2,45,30),r=player(3,15,30),ball=E.createBall(p);
 assert.equal(E.kickBall(ball,p,[p,q,r],'pass',.4,new Set(['ArrowRight']),null,()=>.5),true);
 assert.equal(ball.targetId,q.id);assert.ok(ball.vx>0);assert.equal(ball.ownerId,null);
 assert.equal(E.chooseControl([p,q,r],ball,p,false,true),q);
});
test('loose-ball assistance preserves manual selection',()=>{
 const p=player(1,10,20),q=player(2,40,20),ball=E.createBall();Object.assign(ball,{x:42,y:20});
 assert.equal(E.chooseControl([p,q],ball,p,false,true,false),p);
 assert.equal(E.chooseControl([p,q],ball,p,false,true,true),q);
});
test('standing tackle succeeds at close range without distant cooldown',()=>{
 const carrier=player(2,40,30,false),p=player(1,20,30),ball=E.createBall(carrier);
 assert.equal(E.stepDefense([p,carrier],ball,p,1/60,'stand',()=>0),false);
 assert.equal(p.tackleCooldown,0);
 p.x=40;p.y=31;
 assert.equal(E.stepDefense([p,carrier],ball,p,1/60,'stand',()=>0),true);
 assert.equal(ball.ownerId,p.id);
});
test('goal boundary increments score exactly once',()=>{
 const p=player(1,30,30),q=player(2,70,30,false),ball=E.createBall(p),m=E.createMatch();
 Object.assign(ball,{x:106,y:34,z:0,ownerId:null});
 assert.equal(E.boundaryEvent(ball,[p,q]).kind,'goal');
 E.advanceRules(m,[p,q],ball,1/60);
 assert.deepEqual(m.score,[1,0]);assert.equal(m.phase,'restart');
 E.advanceRules(m,[p,q],ball,1/60);
 assert.deepEqual(m.score,[1,0]);assert.equal(m.events.length,1);
});

test('goal restart keeps both sides and gives kickoff to conceding team',()=>{
 const p=Object.assign(player(1,30,30),{baseX:30,baseY:30}),q=Object.assign(player(2,70,30,false),{baseX:70,baseY:30}),ball=E.createBall(p),m=E.createMatch();
 Object.assign(ball,{x:106,y:34,z:0,ownerId:null});
 E.advanceRules(m,[p,q],ball,1/60);
 for(let i=0;i<120&&m.phase==='restart';i++)E.advanceRules(m,[p,q],ball,1/60);
 assert.equal(m.phase,'play');assert.deepEqual(m.score,[1,0]);assert.equal(ball.ownerId,q.id);
 assert.deepEqual([p.side,q.side],[0,1]);assert.deepEqual([p.baseX,q.baseX],[30,70]);
 assert.equal(ball.x,52.5);assert.equal(ball.y,34);
});
test('halftime swaps sides once and preserves team identity',()=>{
 const p=Object.assign(player(1,30,20),{baseX:30,baseY:20}),q=Object.assign(player(2,70,40,false),{baseX:70,baseY:40}),ball=E.createBall(p),m=E.createMatch();
 m.phase='halftime';m.half=2;m.pause=0;m.restart={kind:'half'};
 E.advanceRules(m,[p,q],ball,1/60);
 assert.deepEqual([p.side,q.side],[1,0]);assert.deepEqual([p.teamIndex,q.teamIndex],[0,1]);assert.deepEqual([p.baseX,q.baseX],[75,35]);
 E.advanceRules(m,[p,q],ball,1/60);
 assert.deepEqual([p.side,q.side],[1,0]);assert.equal(m.phase,'play');
});
test('wide and high shots are not counted as goals',()=>{
 const p=player(1,30,30),q=player(2,70,30,false),ball=E.createBall(p);
 Object.assign(ball,{x:106,y:20,z:0});assert.equal(E.boundaryEvent(ball,[p,q]).kind,'goalKick');
 Object.assign(ball,{y:34,z:3});assert.equal(E.boundaryEvent(ball,[p,q]).kind,'goalKick');
});
test('controlled ground pass transfers ownership to intended receiver',()=>{
 const p=player(1,30,34),q=player(2,43,34),ball=E.createBall(p);
 assert.equal(E.kickBall(ball,p,[p,q],'pass',.2,new Set(['ArrowRight']),null,()=>.5),true);
 for(let i=0;i<120&&ball.ownerId==null;i++)E.stepBall(ball,[p,q],1/60,new Set(),true);
 assert.equal(ball.ownerId,q.id);
});
