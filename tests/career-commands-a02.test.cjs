'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const api=import('../core/career-commands-a02.mjs');

function marketFixture({fee=120,wallet=500,saveOK=true,repairOK=true}={}){
 const state={wallet,cards:[{id:5,grade:1}],log:[],source:[{id:0,name:'Player 0'}]};
 const calls={check:0,apply:0,save:0,rollback:0,recover:0};
 const before=structuredClone(state);
 const command={
  key:'market:owner0:purchase1',kind:'market.purchase',
  check(){calls.check++;return state.wallet>=fee&&state.source.length===1},
  apply(){
   calls.apply++;
   state.wallet-=fee;state.cards.push({id:6,grade:3});state.log.push(['debit',fee]);
   return 6;
  },
  verify(id){return id===6&&state.wallet===before.wallet-fee&&state.cards.length===before.cards.length+1},
  persist(){calls.save++;return saveOK},
  rollback(){
   calls.rollback++;state.wallet=before.wallet;state.cards=structuredClone(before.cards);state.log=structuredClone(before.log);
  },
  verifyRollback(){return state.wallet===before.wallet&&state.cards.length===before.cards.length&&state.log.length===before.log.length},
  recover(){calls.recover++;return repairOK}
 };
 return {state,calls,command,before};
}

test('market intent accepts manager/player ID zero and grades 1..8',async()=>{
 const {validateMarketPurchase}=await api;
 const buy={managerId:0,playerId:0,grade:8,fee:120,wallet:120};
 assert.equal(validateMarketPurchase(buy),true);
 for(const value of [-1,NaN,'0',null])assert.equal(validateMarketPurchase({...buy,managerId:value}),false);
 for(const grade of [0,9,1.5])assert.equal(validateMarketPurchase({...buy,grade}),false);
 for(const fee of [0,-1,120.5,Infinity])assert.equal(validateMarketPurchase({...buy,fee}),false);
 assert.equal(validateMarketPurchase({...buy,wallet:119}),false);
 assert.equal(validateMarketPurchase({...buy,wallet:NaN}),false);
});

test('valid command debits once, verifies persistence and rejects repeated token',async()=>{
 const {createCareerCommandGateway}=await api;
 const gateway=createCareerCommandGateway(),f=marketFixture();
 assert.equal(gateway.execute(f.command).ok,true);
 assert.equal(f.state.wallet,380);
 assert.equal(f.state.cards.length,2);
 assert.equal(f.calls.save,1);
 assert.equal(f.calls.apply,1);
 assert.deepEqual(gateway.execute(f.command),{ok:false,reason:'duplicate'});
 assert.equal(f.calls.save,1);
});

test('stale conditions do not mutate or persist',async()=>{
 const {createCareerCommandGateway}=await api;
 const gateway=createCareerCommandGateway(),f=marketFixture({wallet:50});
 assert.equal(gateway.execute(f.command).reason,'stale');
 assert.deepEqual(f.state,f.before);
 assert.equal(f.calls.apply,0);
 assert.equal(f.calls.save,0);
});

test('partial mutation failures roll back before any persistence attempt',async()=>{
 const {createCareerCommandGateway}=await api;
 const gateway=createCareerCommandGateway(),f=marketFixture();
 f.command.apply=()=>{f.state.wallet=0;f.state.cards.push({id:100});throw Error('asset normalization failed')};
 const result=gateway.execute(f.command);
 assert.equal(result.reason,'failed');
 assert.deepEqual(f.state,f.before);
 assert.equal(f.calls.save,0);
 assert.equal(f.calls.rollback,1);
 assert.equal(f.calls.recover,0);
 assert.equal(gateway.needsRecovery,false);
});

test('failed verified save restores state and invokes compensation once',async()=>{
 const {createCareerCommandGateway}=await api;
 const gateway=createCareerCommandGateway(),f=marketFixture({saveOK:false,repairOK:true});
 const result=gateway.execute(f.command);
 assert.equal(result.reason,'failed');
 assert.deepEqual(f.state,f.before);
 assert.equal(f.calls.save,1);
 assert.equal(f.calls.rollback,1);
 assert.equal(f.calls.recover,1);
 assert.equal(gateway.needsRecovery,false);
});

test('uncertain persistence without successful repair blocks subsequent commands',async()=>{
 const {createCareerCommandGateway}=await api;
 const gateway=createCareerCommandGateway(),f=marketFixture({saveOK:false,repairOK:false});
 assert.equal(gateway.execute(f.command).reason,'recovery-required');
 assert.equal(gateway.needsRecovery,true);
 assert.deepEqual(f.state,f.before);
 const newer=marketFixture();
 newer.command.key='market:owner0:purchase2';
 assert.equal(gateway.execute(newer.command).reason,'recovery-required');
 assert.equal(newer.calls.apply,0);
});

test('invalid postcondition and failed rollback also fail closed',async()=>{
 const {createCareerCommandGateway}=await api;
 const gateway=createCareerCommandGateway(),f=marketFixture();
 f.command.verify=()=>false;
 assert.equal(gateway.execute(f.command).reason,'failed');
 assert.equal(f.calls.save,0);
 assert.deepEqual(f.state,f.before);
 const second=createCareerCommandGateway(),broken=marketFixture();
 broken.command.rollback=()=>{throw Error('rollback failure')};
 broken.command.persist=()=>false;
 assert.equal(second.execute(broken.command).reason,'recovery-required');
});

test('reentrancy uses one running token, avoiding duplicate in-session mutation',async()=>{
 const {createCareerCommandGateway}=await api;
 const gateway=createCareerCommandGateway(),f=marketFixture();
 const inner=f.command.apply;
 f.command.apply=()=>{
  assert.equal(gateway.execute(f.command).reason,'duplicate');
  return inner();
 };
 assert.equal(gateway.execute(f.command).ok,true);
 assert.equal(f.calls.apply,1);
});

test('does not allow arbitrary command types or incomplete operations',async()=>{
 const {createCareerCommandGateway}=await api;
 const gateway=createCareerCommandGateway(),f=marketFixture();
 assert.throws(()=>gateway.execute({...f.command,kind:'wallet.grant'}),TypeError);
 assert.throws(()=>gateway.execute({...f.command,rollback:null}),TypeError);
 assert.equal(f.calls.apply,0);
});

test('market UI wires new gateway without replacing its original visual markup',()=>{
 const market=fs.readFileSync(path.resolve(__dirname,'../ui/classic-market-r44.js'),'utf8');
 assert.match(market,/career-commands-a02\.mjs/);
 assert.match(market,/commandGatewayA02\.execute\(/);
 assert.match(market,/validateMarketPurchaseA02/);
 assert.match(market,/persist:\(\)=>save\(true\)===true/);
 assert.match(market,/rollback:rollbackPurchaseA02/);
 assert.match(market,/const oldWallet=walletGBP,oldCards=coachCards\.slice\(\),oldLog=economyLog\.slice\(\)/);
 assert.match(market,/class="r44-market"/);
 assert.match(market,/function gradeList\(p\)/);
});
