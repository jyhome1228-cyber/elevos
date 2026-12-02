import assert from 'node:assert/strict';
import {projectView,createUiGateway,LEGACY_ROUTES} from '../../ui/game-gateway.mjs';
let count=0;
function test(label,fn){fn();count++;console.log('PASS '+label)}
const fixture=()=>({page:'dashboard',managerId:0,clubName:'Synthetic',wallet:0,roster:[{id:0,club:0,name:'A',pos:'GK',level:2,detail:{sprint:80}},{id:1,club:1,name:'Other'}]});
test('zero IDs and balances retained',()=>{let v=projectView(fixture());assert.equal(v.managerId,0);assert.equal(v.wallet,0);assert.equal(v.roster[0].id,0)});
test('other clubs excluded',()=>assert.equal(projectView(fixture()).roster.length,1));
test('detached frozen projection',()=>{let r=fixture(),v=projectView(r);r.roster[0].name='B';assert.equal(v.roster[0].name,'A');assert(Object.isFrozen(v.roster[0]));assert(Object.isFrozen(v.roster));assert.equal(v.roster[0].detail,undefined)});
test('read never navigates',()=>{let n=0;createUiGateway({readState:fixture,navigate:()=>n++}).read();assert.equal(n,0)});
test('unknown route blocked',()=>{let n=0;let g=createUiGateway({readState:fixture,navigate:()=>n++});assert.equal(g.open('invalid').ok,false);assert.equal(n,0)});
test('career guard',()=>{let n=0;let g=createUiGateway({readState:()=>({...fixture(),managerId:null}),navigate:()=>n++});assert.equal(g.open('cards').reason,'career-required');assert.equal(n,0)});
test('delegates to guarded navigation once',()=>{let r=fixture(),n=0;let g=createUiGateway({readState:()=>r,navigate:p=>{n++;r.page=p}});assert.equal(g.open('tactics').ok,true);assert.equal(n,1)});
test('blocked legacy navigation reported',()=>{let g=createUiGateway({readState:fixture,navigate:()=>{}});assert.equal(g.open('match').ok,false)});
test('hall alias',()=>{let r=fixture();let g=createUiGateway({readState:()=>r,navigate:p=>r.page=p});assert.equal(g.open('hall').view.page,'hallRed')});
test('route coverage unique',()=>{assert.equal(LEGACY_ROUTES.length,58);assert.equal(new Set(LEGACY_ROUTES).size,58)});
console.log(count+' tests passed');
