import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../../home-career.js',import.meta.url),'utf8');
const start=source.indexOf('async function remoteCareer('),end=source.indexOf('function display(',start);
assert(start>=0&&end>start);
const body=source.slice(start,end).replace(/await import\('[^']+'\)/,'await loadSdk()');
const cached={manager:0,clubs:[{id:0}],coachName:'Synthetic'};
async function run({local=null,summary=null,failSummary=false,switchAccount=false}={}){
 const calls=[],auth={currentUser:{uid:'test'}},app={};
 const valid=s=>s&&s.manager!=null&&Array.isArray(s.clubs)&&s.clubs.some(c=>c.id===s.manager);
 const sdk={getFirestore:()=>({}),doc:(_,...p)=>p.join('/'),getDocFromServer:async path=>{
 calls.push(path);if(path.endsWith('/summary/current')){if(switchAccount)auth.currentUser={uid:'other'};if(failSummary)throw Error('offline');return {exists:()=>!!summary,data:()=>summary}}
 if(path.endsWith('/career/main'))return {exists:()=>true,data:()=>({schema:1,revision:'testrev',counts:{core:2}})};
 const raw=JSON.stringify(cached),mid=Math.floor(raw.length/2);return {exists:()=>true,data:()=>({data:path.endsWith('core-0')?raw.slice(0,mid):raw.slice(mid)})};
 }};
 const remote=new Function('loadSdk','auth','app','valid',body+';return remoteCareer')(async()=>sdk,auth,app,valid);
 return {calls,result:await remote('test',local)};
}
const summary={coachName:'Remote',clubName:'Club',level:2,portraitId:0,season:'2026',round:1,updatedAt:{toMillis:()=>0}};
let x=await run({local:cached,summary});assert.equal(x.calls.length,1);assert.equal(x.result.state.coachName,'Remote');
x=await run({local:cached});assert.equal(x.calls.length,1);assert.equal(x.result.state,cached);assert.match(x.result.source,/현재 기기/);
x=await run({local:cached,failSummary:true});assert.equal(x.calls.length,1);assert.equal(x.result.state,cached);
x=await run();assert.equal(x.calls.length,4);assert.deepEqual(x.result.state,cached);
await assert.rejects(()=>run({local:cached,switchAccount:true}));
console.log('5 B06 homepage read tests passed');
