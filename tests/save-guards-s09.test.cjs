'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../cloud-save.js'),'utf8');
function extract(name){
 const pattern=new RegExp('(?:async )?function '+name+'\\([^\\n]*\\)\\{[\\s\\S]*?\\n\\}');
 const found=src.match(pattern);assert.ok(found,'Missing production function '+name);return found[0];
}
function harness(){
 const state={ready:true,auth:{currentUser:{uid:'test'}},local:{uid:'test'},autoBlocked:false,autoFlight:null,busy:false,autoClosing:false,activationRun:1,remoteRevision:'r1',dirty:'d1',serverRevision:'r1'};
 const scope=vm.createContext({...state,ptr:uid=>uid});
 scope.dirtyToken=()=>scope.dirty;
 scope.readServerQ01=async()=>({exists:()=>true,data:()=>({revision:scope.serverRevision})});
 vm.runInContext(extract('directRevisionGuard')+'\n'+extract('assertRestoreContextB07'),scope);
 return scope;
}
test('matching account and revision permit settlement',async()=>{const s=harness();assert.equal(await s.directRevisionGuard('test'),'r1')});
test('remote revision conflict rejects settlement',async()=>{const s=harness();s.serverRevision='r2';await assert.rejects(s.directRevisionGuard('test'))});
test('account change during server read rejects settlement',async()=>{const s=harness();s.readServerQ01=async()=>{s.auth.currentUser.uid='other';return {exists:()=>true,data:()=>({revision:'r1'})}};await assert.rejects(s.directRevisionGuard('test'))});
test('dirty token change during server read rejects settlement',async()=>{const s=harness();s.readServerQ01=async()=>{s.dirty='d2';return {exists:()=>true,data:()=>({revision:'r1'})}};await assert.rejects(s.directRevisionGuard('test'))});
test('busy or blocked save rejects settlement',async()=>{for(const key of ['busy','autoBlocked','autoClosing']){const s=harness();s[key]=true;await assert.rejects(s.directRevisionGuard('test'))}});
test('restore refuses account, epoch, dirty or busy changes',()=>{const s=harness(),expected={uid:'test',epoch:1,dirty:'d1'};assert.doesNotThrow(()=>s.assertRestoreContextB07(expected,{...expected,busy:false}));for(const change of [{uid:'other'},{epoch:2},{dirty:'d2'},{busy:true}])assert.throws(()=>s.assertRestoreContextB07(expected,{...expected,...change}))});

function restoreFixture(){
 return {core:{version:2,manager:1,clubs:[{id:1}]},players:[{id:1,level:2,pts:1,growthSinglePointS03:true,stat99GrowthS03:{sprint:1}}],matches:{},seasons:{},cups:{},scores:{},calendar:{},cards:{coachCards:[],coachPacks:[],coachItems:{}},economy:[]};
}
test('valid career restore preserves records',()=>{
 const s=harness();vm.runInContext(extract('validateRestoreGroupsB07'),s);
 const groups=restoreFixture(),before=JSON.stringify(groups);
 assert.equal(s.validateRestoreGroupsB07(groups),groups);assert.equal(JSON.stringify(groups),before);
});
test('invalid career restore rejects missing club, malformed cards and growth overflow',()=>{
 const s=harness();vm.runInContext(extract('validateRestoreGroupsB07'),s);
 for(const mutate of [g=>g.core.manager=9,g=>g.cards.coachCards=null,g=>g.players[0].stat99GrowthS03.sprint=100,g=>g.players[0].level=301,g=>g.players[0].pts=-1,g=>g.matches=null]){
  const groups=restoreFixture();mutate(groups);assert.throws(()=>s.validateRestoreGroupsB07(groups));
 }
});
test('account-scoped restore markers never overwrite another account',()=>{
 const s=harness(),localMap=new Map(),sessionMap=new Map();
 s.local.guestKey='career';s.localStorage={setItem:(k,v)=>localMap.set(k,v)};s.sessionStorage={setItem:(k,v)=>sessionMap.set(k,v)};
 const line=src.split(/\r?\n/).find(l=>l.startsWith('function restoreMarker('));assert.ok(line);vm.runInContext(line,s);
 s.restoreMarker('a','r1');s.restoreMarker('b','r2');
 assert.equal(localMap.get('career:uid:a:cloud-revision'),'r1');assert.equal(localMap.get('career:uid:b:cloud-revision'),'r2');
 assert.equal(sessionMap.get('elevos-restored-revision:a'),'r1');assert.equal(sessionMap.get('elevos-restored-revision:b'),'r2');
});
