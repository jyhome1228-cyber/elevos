'use strict';
const assert=require('node:assert/strict');
const api=require('../engine/stat99-s02.js');
const keys=['sprint','finishing'];
const raw={id:1,name:'QA',pos:'ST',level:24,xp:170,enhancementLevel:1,detail:{sprint:85,finishing:90},growthBase:{sprint:85,finishing:90},stats:{pace:85,shoot:90}};
let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name)}
test('conversion is bounded and monotonic',()=>{for(let i=0;i<=200;i++){assert.ok(api.convert(i)>=1&&api.convert(i)<=99);if(i)assert.ok(api.convert(i)>=api.convert(i-1))}});
const p=api.preview(raw,keys);
test('migration preserves identity and original',()=>{assert.equal(p.id,raw.id);assert.equal(raw.detail.sprint,85);assert.equal(p.pts,23);assert.deepEqual(api.preview(p,keys),p)});
test('XP gives exactly one point per level',()=>{const q=api.gainXP(p,30,200);assert.equal(q.level,25);assert.equal(q.pts,24);assert.equal(q.xp,0)});
test('maximum level does not grant additional points',()=>{const q=api.gainXP({...p,level:299,pts:298,xp:0},600,200);assert.equal(q.level,300);assert.equal(q.pts,299);assert.equal(q.xp,0)});
test('allocation respects effective cap and spends one point',()=>{const q=api.allocate(p,'sprint',keys);assert.equal(q.pts,p.pts-1);assert.equal(q.detail.sprint,p.detail.sprint+1);const capped={...p,enhancementLevel:10,detail:{...p.detail,sprint:90}};assert.deepEqual(api.allocate(capped,'sprint',keys),capped)});
test('enhancement success and protected failure',()=>{assert.equal(api.resolveEnhancement({...p,enhancementLevel:9},{random:()=>.1}).player.enhancementLevel,10);assert.equal(api.resolveEnhancement({...p,enhancementLevel:9},{random:()=>.9,protect:true}).player.enhancementLevel,9)});
test('AI and match stats stay within 99',()=>{for(let d=1;d<=8;d++){const q=api.matchSnapshot(p,keys,{opponent:true,difficulty:d});assert.ok(q.ovr<=99);assert.ok(api.normalizedMatchSkill(q,keys)<=1);assert.ok(api.simulationAction(q,'sprint')<=99)}});
test('eleven-player power and red card',()=>{const q=api.matchSnapshot(p,keys);assert.ok(Math.abs(api.simulationTeamPower(Array(11).fill(q))-q.ovr)<1e-9);assert.ok(api.simulationTeamPower([...Array(10).fill(q),{...q,sentOff:true}])<q.ovr)});
test('pack rarity and market value preserved',()=>{const q=api.newPackPlayer({...raw,level:1,xp:0,ballonSpecial:true},keys);assert.equal(q.pts,0);assert.equal(api.marketTier99(q),130);assert.ok(api.marketQuote99(q,keys).fee>=600000)});
test('career migration is reversible and idempotent',()=>{const save={version:2,manager:1,walletGBP:500,players:[raw],coachCards:[],youthVault:[],simState:null};const q=api.prepareCareerMigration(save,{keysFor:()=>keys});assert.equal(q.verified,true);assert.deepEqual(JSON.parse(q.backup),save);assert.equal(q.career.walletGBP,500);assert.equal(api.migrateCareer(q.career).report.converted,0);assert.equal(api.migrateCareer({...save,simState:{}}).status,'blocked')});
console.log(count+' tests passed');
