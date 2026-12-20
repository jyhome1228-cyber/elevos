'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const modulePath = '../core/career-state-a01.mjs';

const fixture = () => ({
  managerId:0,club:{id:0,name:'Northbridge Athletic',league:0,country:'잉글랜드',tier:1,color:'#000'},
  season:2026,round:12,formation:'433',page:'squad',walletGBP:2500,
  players:[
    {id:0,club:0,name:'Starter',pos:'ST',level:5,xp:80,pts:2,fitness:75,enhancementLevel:3,faceImage:'/assets/player.png',stats:{pace:88}},
    {id:1,club:0,name:'Reserve',pos:'GK',level:1,xp:0,pts:0,fitness:100},
    {id:2,club:1,name:'Opponent',pos:'ST',level:2}
  ],
  cards:[{id:99,enhancementLevel:10}],record:{w:6,d:3,l:3},
  matchRunning:false,rewardPending:true,otherCareerField:{a:1}
});
const reader = import(modulePath);

test('manager ID zero, own players, club record, LP source values are retained', async () => {
  const {projectCareerState}=await reader;
  const data=projectCareerState(fixture());
  assert.equal(data.managerId,0);
  assert.equal(data.club.id,0);
  assert.equal(data.rosterCount,2);
  assert.deepEqual(data.roster.map(p=>p.id),[0,1]);
  assert.equal(data.walletGBP,2500);
  assert.equal(data.roster[0].enhancementLevel,3);
  assert.deepEqual(data.record,{w:6,d:3,l:3});
  assert.equal(data.rewardPending,true);
  assert.equal(data.cardCount,1);
});

test('projection never mutates, grants or normalizes the source career', async () => {
  const {projectCareerState}=await reader;
  const raw=fixture();
  const before=structuredClone(raw);
  const data=projectCareerState(raw);
  assert.deepEqual(raw,before);
  assert.notStrictEqual(data.club,raw.club);
  assert.notStrictEqual(data.roster[0],raw.players[0]);
  raw.players[0].name='Updated';
  raw.cards.push({id:98});
  assert.equal(data.roster[0].name,'Starter');
  assert.equal(data.cardCount,1);
});

test('all returned collections and nested records are immutable', async () => {
  const {projectCareerState}=await reader;
  const data=projectCareerState(fixture());
  for(const x of [data,data.club,data.roster,data.roster[0],data.record])assert.equal(Object.isFrozen(x),true);
  assert.throws(()=>{data.roster[0].level=999},TypeError);
  assert.throws(()=>data.roster.push({id:123}),TypeError);
});

test('guest career does not inherit a previous account roster', async () => {
  const {projectCareerState}=await reader;
  const raw=fixture();
  raw.managerId=null;
  const data=projectCareerState(raw);
  assert.equal(data.managerId,null);
  assert.equal(data.club,null);
  assert.deepEqual(data.roster,[]);
  assert.equal(data.rosterCount,0);
});

test('invalid IDs, duplicate owned records and mismatched clubs fail closed', async () => {
  const {projectCareerState}=await reader;
  const raw=fixture();
  raw.players.push({...raw.players[0]});
  assert.throws(()=>projectCareerState(raw),/duplicated/);
  raw.players.pop();
  raw.club.id=1;
  assert.throws(()=>projectCareerState(raw),/mismatch/);
  raw.club.id=0;
  raw.managerId=-1;
  assert.throws(()=>projectCareerState(raw),/manager/);
  raw.managerId=0;
  raw.players=null;
  assert.throws(()=>projectCareerState(raw),/array/);
});

test('reader takes exactly one live-state snapshot per invocation', async () => {
  const {createCareerReader}=await reader;
  let reads=0;
  const api=createCareerReader(()=>{reads++;return fixture()});
  assert.equal(reads,0);
  const a=api.read(), b=api.read();
  assert.equal(reads,2);
  assert.deepEqual(a,b);
  assert.ok(Object.isFrozen(api));
});

test('core and legacy binding are independent of browser storage and Firebase', async () => {
  const src=fs.readFileSync(path.resolve(__dirname,'../core/career-state-a01.mjs'),'utf8');
  assert.doesNotMatch(src,/localStorage|sessionStorage|firebase|Firestore|document\.|window\.|fetch\(/i);
  assert.doesNotMatch(src,/\b(save|render|buildCareerSave|currentLineup|squadGroups)\s*\(/);
});

test('classic squad reads immutable career summary but leaves player actions on old references', async () => {
  const ui=fs.readFileSync(path.resolve(__dirname,'../ui/classic-squad-r31.js'),'utf8');
  assert.match(ui,/career-state-a01\.mjs/);
  assert.match(ui,/createCareerReader/);
  assert.match(ui,/careerA01\?\.club\?\.name/);
  assert.match(ui,/const squad = myPlayers\(\)\.slice\(\)/);
  assert.match(ui,/players\.includes\(p\)/);
});
