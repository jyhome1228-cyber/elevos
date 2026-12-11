import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
function load(search){const ctx={location:{search},ELEVOS_DEV_MODE:true};vm.createContext(ctx);vm.runInContext(read('ui/navigation-d01.js'),ctx);return ctx}
const ctx=load('?ui=v2'),n=ctx.ElevosNavigationD01,full=load('?ui=v2&menu=full').ElevosNavigationD01;
const idsOf=n=>[...n.groups.flatMap(g=>g[1].map(x=>x[0])),...n.utilities.map(x=>x[0])];
const ids=idsOf(n),all=idsOf(full),retired=['immortal226','traits','growthUpgrade','starRoad','positionUpgrade','theList'];
assert.equal(n.groups.length,8);assert.equal(Array.from(n.groups,g=>g[0]).join(','),'로비,감독 관리,선수단,경기,이적시장,강화,상점,미션');assert.equal(n.owner('enhance'),5);assert.equal(n.owner('market'),4);assert.equal(n.owner('cards'),2);assert.equal(new Set(ids).size,ids.length);assert.equal(new Set(all).size,all.length);assert.ok(ids.length<all.length);
for(const id of ['dashboard','squad','tactics','match','league','difficulty','market','enhance','packs','shop'])assert.ok(ids.includes(id),id);
for(const id of retired){assert.ok(!ids.includes(id)&&!all.includes(id),id);assert.equal(n.routeAllowed(id),false)}
const legacy=read('game-legacy.js');const original=vm.runInNewContext(legacy.slice(legacy.indexOf('const NAV_GROUPS=')+17,legacy.indexOf('function updatePrimaryNavP10')).trim().replace(/;$/,''));
for(const id of original.flatMap(g=>g[1].map(x=>x[0])))assert.ok(all.includes(id)||retired.includes(id),id);
for(const id of n.cups)assert.equal(n.owner(id),3);assert.equal(n.owner('coach'),1);assert.equal(n.owner('missions'),7);assert.equal(n.owner('hall'),0);assert.equal(n.owner('gifts'),-1);assert.equal(n.enabled(),true);ctx.ELEVOS_DEV_MODE=false;assert.equal(n.enabled(),false);ctx.ELEVOS_DEV_MODE=true;ctx.location.search='';assert.equal(n.enabled(),false);
console.log('D01 simplified and full menu coverage, retired routes and opt-in checks passed');
