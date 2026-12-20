// A02: synchronous career command guard, independent of DOM/Firebase/storage.
// This protects one in-memory game session, not separate browser tabs or a server ledger.
const kinds=new Set(['market.purchase','squad.assign','growth.apply','card.enhance','card.sell']);
const keyOK=v=>typeof v==='string'&&v.length>0&&v.length<=180;
const fn=f=>typeof f==='function';
const idOK=v=>Number.isSafeInteger(v)&&v>=0;
const moneyOK=v=>Number.isSafeInteger(v)&&v>=0;

export function validateMarketPurchase({managerId,playerId,grade,fee,wallet}) {
 return idOK(managerId)&&idOK(playerId)&&Number.isSafeInteger(grade)&&grade>=1&&grade<=8&&
   Number.isSafeInteger(fee)&&fee>0&&moneyOK(wallet)&&wallet>=fee;
}

export function createCareerCommandGateway() {
 const running=new Set(),completed=new Set();
 let recoveryRequired=false;
 function execute(command) {
  if (!command||!keyOK(command.key)||!kinds.has(command.kind)||
      ![command.check,command.apply,command.persist,command.rollback].every(fn))
    throw new TypeError('Invalid career command contract');
  if (recoveryRequired) return Object.freeze({ok:false,reason:'recovery-required'});
  if (running.has(command.key)||completed.has(command.key))
    return Object.freeze({ok:false,reason:'duplicate'});
  running.add(command.key);
  let started=false;
  let persistAttempted=false;
  let outcome;
  try {
   if (command.check()!==true) return Object.freeze({ok:false,reason:'stale'});
   // Set this before apply(): partial mutations must also be rolled back.
   started=true;
   outcome=command.apply();
   if (fn(command.verify)&&command.verify(outcome)!==true)
     throw Error('Career command postcondition failed');
   persistAttempted=true;
   if (command.persist()!==true) throw Error('Career command persistence failed');
   completed.add(command.key);
   return Object.freeze({ok:true,value:outcome});
  } catch(error) {
   let restored=false;
   if (started) {
    try {
     command.rollback();
     if (fn(command.verifyRollback)&&command.verifyRollback()!==true)
      throw Error('Career command rollback verification failed');
     // Only compensate when persistence may have been attempted.
     // If no recovery is available after an uncertain write, fail closed.
     restored=!persistAttempted||(fn(command.recover)&&command.recover()===true);
    } catch(recoveryError) {
     restored=false;
    }
    if (!restored) recoveryRequired=true;
   }
   return Object.freeze({ok:false,reason:recoveryRequired?'recovery-required':'failed',error});
  } finally {
   running.delete(command.key);
  }
 }
 return Object.freeze({
  execute,
  get needsRecovery(){return recoveryRequired}
 });
}
