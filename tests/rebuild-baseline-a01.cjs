/* ELEVOS 2.0 rebuild: read-only, production-free baseline contract.
   Run: node tests/rebuild-baseline-a01.cjs
   This is NOT an end-to-end save/restore or gameplay test. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const mustContain=(src,marker,label)=>assert.ok(src.includes(marker),label+' missing: '+marker);

const html=read('game/index.html');
const legacy=read('game-legacy.js');
const cloud=read('cloud-save.js');
const canon=JSON.parse(read('data/club-world-l17.json'));

assert.equal(canon.schemaVersion,2,'club canon schema must remain readable');
assert.equal(canon.fictional,true,'do not substitute real-world club canon silently');
assert.equal(canon.clubs.length,144,'club canon count changed; explicit migration/review needed');
const ids=canon.clubs.map(c=>c.id);
assert.equal(new Set(ids).size,ids.length,'duplicate club IDs');
assert.deepEqual([...ids].sort((a,b)=>a-b),Array.from({length:144},(_,i)=>i),'club IDs changed');
for(const club of canon.clubs){
 assert.equal(typeof club.name,'string','missing club name');
 assert.ok(club.name.length,'blank club name');
}

mustContain(html,'./game-legacy.js','game entry');
for(const p of [
 './ui/classic-shell-r31.js',
 './ui/classic-squad-r31.js',
 './ui/classic-market-r44.js',
 './ui/classic-packs-r45.js',
 './ui/classic-match-r31.js',
 './engine/direct-match-d07.js',
 './engine/direct-pitch-d0801.js',
 './cloud-save.js',
 './styles/classic-squad-system.css'
])mustContain(html,p,'preserved UI/game asset');
const legacyLoad=html.indexOf('src="./game-legacy.js');
for(const ui of ['./ui/classic-squad-r31.js','./ui/classic-market-r44.js','./ui/classic-packs-r45.js']){
 assert.ok(html.indexOf('src="'+ui)>legacyLoad,'legacy UI callback load order changed: '+ui);
}

mustContain(legacy,"saveKey='elevos-v1-save'",'legacy local-save namespace');
mustContain(legacy,'saved.version===1||saved.version===2','legacy v1/v2 reader');
for(const marker of ['function buildCareerSave(','function save(','function commitSimulation(','function enhanceStoredCard(']){
 mustContain(legacy,marker,'legacy career/settlement entry');
}
mustContain(cloud,"const parts=['core','players','matches','seasons','cups','scores','calendar','cards','economy']",'nine cloud save groups');
for(const p of ['firestore.rules','firebase.json','firebase-config.js','functions/index.js',
 'tests/direct-engine-d09.cjs','tests/classic-market-r44.cjs','tests/classic-enhancement-r34.cjs']){
 assert.ok(fs.statSync(path.join(root,p)).isFile(),'required preservation source missing: '+p);
}

console.log('ELEVOS rebuild A01 baseline: PASS (144 stable club IDs, UI entry and save compatibility markers)');
console.log('NOTE: static-only guard; full account, match and migration regression is still required.');
