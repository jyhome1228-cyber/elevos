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
