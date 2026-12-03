import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ctx={location:{search:'?ui=v2'},ELEVOS_DEV_MODE:true};vm.createContext(ctx);vm.runInContext(read('ui/navigation-d01.js'),ctx);const n=ctx.ElevosNavigationD01;
assert.equal(n.groups.length,6);const ids=[...n.groups.flatMap(g=>g[1].map(x=>x[0])),...n.utilities.map(x=>x[0])];assert.equal(ids.length,47);assert.equal(new Set(ids).size,47);
const legacy=read('game-legacy.js');const original=vm.runInNewContext(legacy.slice(legacy.indexOf('const NAV_GROUPS=')+17,legacy.indexOf('function updatePrimaryNavP10')).trim().replace(/;$/,''));for(const id of original.flatMap(g=>g[1].map(x=>x[0])))assert(ids.includes(id),id);
for(const id of n.cups)assert.equal(n.owner(id),2);assert.equal(n.owner('hall'),5);assert.equal(n.owner('gifts'),-1);assert.equal(n.enabled(),true);ctx.ELEVOS_DEV_MODE=false;assert.equal(n.enabled(),false);ctx.ELEVOS_DEV_MODE=true;ctx.location.search='';assert.equal(n.enabled(),false);
console.log('D01 route coverage and opt-in checks passed');