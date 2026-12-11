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

function deltaHarness(){
 const s=harness();
 const names=['join','chunks','validRevisionQ03','sameGroupQ03'];
 const single=names.map(name=>{const line=src.split(/\r?\n/).find(l=>l.startsWith('function '+name+'('));assert.ok(line);return line});
 const partsLine=src.split(/\r?\n/).find(l=>l.startsWith('const parts='));
 assert.ok(partsLine);
 vm.runInContext([partsLine,...single,...['split','preparePayloadQ02','manifestQ03','planDeltaQ03','classifyCommitQ09'].map(extract)].join('\n'),s);
 return s;
}
test('career serialization preserves roster, upgrades, packs and match archive',()=>{
 const s=deltaHarness();
 const data={save:{version:2,manager:1,clubs:[{id:1}],walletGBP:300,players:[{id:7,level:3,enhancementLevel:4}],coachCards:[{id:8,enhancementLevel:5}],coachPacks:[{id:'p1',tier:80}],coachItems:{protect:1},calendarMatchArchive:{m:1},economyLog:[{amount:20}]},archive:{matches:{m:{score:[2,1]}},seasons:{},cups:{},leagueScores:{}}};
 const restored=s.join(JSON.parse(JSON.stringify(s.split(data))));
 assert.deepEqual(JSON.parse(JSON.stringify(restored)),data);
});
test('delta save writes changed cards and keeps confirmed unchanged groups',()=>{
 const s=deltaHarness(),groups=restoreFixture(),before=s.preparePayloadQ02(groups);
 const manifest=s.manifestQ03({schema:1,revision:'r1',counts:before.counts});
 const confirmed={uid:'a',rev:'r1',refs:manifest.refs,payload:before.payload};
 groups.cards.coachCards.push({id:8,enhancementLevel:4});
 const after=s.preparePayloadQ02(groups),plan=s.planDeltaQ03(after,manifest,confirmed,'a','r1','r2');
 assert.equal(plan.schema,2);assert.deepEqual(Array.from(plan.jobs,j=>j[0]),['cards']);assert.equal(plan.refs.cards,'r2');assert.equal(plan.refs.players,'r1');
 const foreign=s.planDeltaQ03(after,manifest,confirmed,'b','r1','r2');assert.equal(foreign.schema,1);assert.equal(foreign.jobs.length,after.jobs.length);
});
test('invalid save manifests cannot point to missing or invalid parts',()=>{
 const s=deltaHarness(),p=s.preparePayloadQ02(restoreFixture());
 assert.throws(()=>s.manifestQ03({schema:1,revision:'r1',counts:{...p.counts,cards:0}}));
 assert.throws(()=>s.manifestQ03({schema:2,revision:'r1',counts:p.counts,partRevisions:{}}));
});
test('uncertain commit waits rather than assuming server failure',()=>{
 const s=deltaHarness();assert.equal(s.classifyCommitQ09(null,'r1'),'none');assert.equal(s.classifyCommitQ09({rev:'r2',state:'pending'},'r1'),'wait');assert.equal(s.classifyCommitQ09({rev:'r2',state:'pending'},'r2'),'confirmed');assert.equal(s.classifyCommitQ09({rev:'r2',state:'rejected'},'r1'),'settled');
});
