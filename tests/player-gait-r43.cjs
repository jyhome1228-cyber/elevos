'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'../engine/direct-pitch-d0801.js'),'utf8');
const section=(start,end)=>{const a=src.indexOf(start);const b=src.indexOf(end,a);assert.ok(a>=0&&b>a);return src.slice(a,b);};
const scope={Math,Number};
vm.createContext(scope);
vm.runInContext(section('function advanceMotion(p,dt){','// GQ05:' )+'\n'+section('function footCycle(phase,run=0){','// QL03:'),scope);
test('R43 gait cadence ramps rather than starting at maximum instantly',()=>{
 const p={id:1,moving:true,motionX:9,motionY:0};
 scope.advanceMotion(p,1/60);
 assert.ok(p.visualCadence>0&&p.visualCadence<8,'cadence ramps at first frame');
 let before=p.visualCadence;
 for(let i=0;i<60;i++)scope.advanceMotion(p,1/60);
 assert.ok(p.visualCadence>before&&p.visualCadence<19.001);
 p.moving=false;p.motionX=0;
 const prev=p.visualCadence;
 scope.advanceMotion(p,1/60);
 assert.ok(p.visualCadence>0&&p.visualCadence<prev,'cadence eases to rest');
 for(let i=0;i<90;i++)scope.advanceMotion(p,1/60);
 assert.ok(p.visualCadence<.001,'cadence reaches rest');
});
test('R43 stance remains grounded and transitions continuously into swing',()=>{
 for(const run of [0,.5,1]){
  const stance=.60-.17*run;
  const early=scope.footCycle((stance-.0001)*Math.PI*2,run);
  const late=scope.footCycle((stance+.0001)*Math.PI*2,run);
  assert.equal(early.lift,0);
  assert.ok(Math.abs(early.stride-late.stride)<.01);
  const cycle0=scope.footCycle(0,run),cycle1=scope.footCycle((1-.0001)*Math.PI*2,run);
  assert.ok(Math.abs(cycle0.stride-cycle1.stride)<.01);
 }
});
test('R43 visual-only advance leaves physics positions and possession unchanged',()=>{
 const p={id:9,x:55,y:20,fitness:88,hasBall:true,moving:true,motionX:4,motionY:1,visualTime:0};
 const prior={x:p.x,y:p.y,fitness:p.fitness,hasBall:p.hasBall,motionX:p.motionX,motionY:p.motionY};
 for(let i=0;i<40;i++)scope.advanceMotion(p,1/60);
 for(const [key,value] of Object.entries(prior))assert.equal(p[key],value,key);
});
