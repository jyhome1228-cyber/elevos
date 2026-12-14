'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../engine/direct-pitch-d0801.js'),'utf8');
const a=source.indexOf('function firstTouchVelocityR45('),b=source.indexOf('function keeperBackPass(',a);
assert.ok(a>=0&&b>a);const ctx={Math,Number};vm.createContext(ctx);vm.runInContext(source.slice(a,b),ctx);
test('R45 retained ground speed stays finite, directed and capped',()=>{
 const v=ctx.firstTouchVelocityR45(21,8,.7);assert.ok(v.vx>0&&v.vy>0&&Math.hypot(v.vx,v.vy)<4);
 for(const [x,y] of [[0,0],[200,-180],[Infinity,5],[NaN,NaN]]){
 const n=ctx.firstTouchVelocityR45(x,y,.5);assert.ok(Number.isFinite(n.vx)&&Number.isFinite(n.vy)&&Math.hypot(n.vx,n.vy)<=4);
 }
});
test('R45 reception preserves keeper handling and offside order',()=>{
 assert.match(source,/nearest.position==='GK'\?\{vx:0,vy:0\}/);
 const off=source.indexOf('if((ball.offsideIds||[]).includes(nearest.id))');
 const kept=source.indexOf('firstTouchVelocityR45(ball.vx,ball.vy');
 assert.ok(off>=0&&kept>off);assert.match(source,/receiving&&pace<1\.4&&Number.isFinite\(owner.receiveAngle\)/);
});
