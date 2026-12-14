'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../engine/direct-pitch-d0801.js'),'utf8');
const snippet=(a,b)=>{const start=src.indexOf(a);const end=src.indexOf(b,start);assert.ok(start>=0&&end>start,a);return src.slice(start,end);};
const sandbox={Math,Number};
vm.createContext(sandbox);
vm.runInContext(snippet('const MOTION_DURATION=','// GQ05:')+snippet('function keeperDivePose(','function drawPlayers(').replace(/function motionPose\(p,clock=0\)/,'function motionPose(p,clock=0)'),sandbox);
const pawn=()=>({id:3,motionX:3,motionY:0,moving:true,hasBall:true,position:'CM',facing:0,visualPhase:1,visualBlend:.3,visualDribble:1});
test('receive action peaks and returns to neutral, without changing authoritative movement',()=>{
 const p=pawn(),original={x:12,y:17,fitness:94,hasBall:true};Object.assign(p,original);
 assert.equal(sandbox.triggerMotion(p,'receive',1.1,.4,true),true);
 const before=sandbox.motionPose(p);
 assert.equal(before.state,'receive');assert.ok(before.receive>0&&before.receive<=1,'contact frames begin partway into the reception animation');
 for(let i=0;i<7;i++)sandbox.advanceMotion(p,1/60);
 const mid=sandbox.motionPose(p);
 assert.ok(mid.receive>.4,'receiving leg moves while ball is trapped');
 assert.ok(Number.isFinite(mid.angle));
 for(let i=0;i<24;i++)sandbox.advanceMotion(p,1/60);
 const after=sandbox.motionPose(p);
 assert.equal(after.receive,0);assert.notEqual(after.state,'receive');
 for(const [key,value] of Object.entries(original))assert.equal(p[key],value,key);
});
test('shot follow-through is not overwritten by receiving transition',()=>{
 const p=pawn();sandbox.triggerMotion(p,'receive',0,.4,true);
 sandbox.triggerMotion(p,'shot',.25,.8,true);
 for(let i=0;i<9;i++)sandbox.advanceMotion(p,1/60);
 const pose=sandbox.motionPose(p);
 assert.equal(pose.state,'shot');assert.equal(pose.receive,0);assert.ok(pose.follow>0);
});
test('pass capture triggers receiving animation without goalkeeper handling change',()=>{
 const acquisition=snippet('if(nearest){if((ball.offsideIds','  }\n }\n // Keep legacy');
 assert.match(acquisition,/nearest\.position!=='GK'\)triggerMotion\(nearest,'receive'/);
 assert.match(acquisition,/nearest\.receiveRemaining=\.18/);
 assert.match(src,/visualCadence:lerp\(/);
});
