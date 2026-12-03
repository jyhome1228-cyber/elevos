import {recordModuleFailure} from '../core/module-diagnostics.mjs';
import {createMatchInput,createRuntimeRoster} from '../core/match-input.mjs';
// B05: isolated practice lifecycle; no official settlement or persistence.
export function createMatchController({engines,isLegacyBusy}){
 if(!engines||typeof isLegacyBusy!=='function')throw new TypeError('Engine registry and legacy guard required');
 let phase='idle',active=null,result=null,error=null;
 const status=()=>Object.freeze({phase,mode:active?.snapshot.mode??result?.mode??null,attemptId:active?.snapshot.attemptId??result?.attemptId??null,result,error});
 function fail(e,event='match-control'){recordModuleFailure(event);error=String(e?.message||e);phase='failed';try{active?.engine.dispose()}catch(cleanup){recordModuleFailure('match-cleanup');error+='; cleanup: '+String(cleanup?.message||cleanup);return status()}active=null;return status()}
 function invoke(name,...args){if(!active)throw Error('No active engine');try{active.engine[name](...args);return true}catch(e){fail(e,name==='step'?'match-step':name==='start'?'match-start':'match-control');return false}}
 return Object.freeze({status,start(raw){
  if(phase!=='idle')throw Error('Reset current practice first');
  if(isLegacyBusy())throw Error('Existing match is active');
  const snapshot=createMatchInput(raw),factory=engines[snapshot.mode];
  if(typeof factory!=='function')throw Error('Engine unavailable');
  phase='starting';
  try{
   const engine=factory(snapshot,createRuntimeRoster(snapshot));
   if(!engine||!['start','pause','resume','step','dispose'].every(k=>typeof engine[k]==='function')){if(typeof engine?.dispose==='function')engine.dispose();throw Error('Invalid engine interface')}
   active={snapshot,engine};if(invoke('start'))phase='running';
  }catch(e){fail(e,'match-start')}
  return status();
 },pause(){if(phase==='running'&&invoke('pause'))phase='paused';return status()},
 resume(){if(phase==='paused'){if(isLegacyBusy())throw Error('Existing match is active');if(invoke('resume'))phase='running'}return status()},
 step(dt){if(phase!=='running')return status();if(!Number.isFinite(dt)||dt<=0||dt>0.25)throw new RangeError('Invalid step duration');if(isLegacyBusy())return fail(Error('Existing match became active'));invoke('step',dt);return status()},
 finish(score){
  if(phase!=='running'&&phase!=='paused')throw Error('No finishable practice');
  if(!score||![score.homeGoals,score.awayGoals].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid score');
  const s=active.snapshot;
  try{active.engine.dispose()}catch(e){recordModuleFailure('match-cleanup');phase='failed';error=String(e?.message||e);return status()}
  active=null;result=Object.freeze({mode:s.mode,attemptId:s.attemptId,scope:'practice',homeGoals:score.homeGoals,awayGoals:score.awayGoals,officialSettlement:false});phase='finished';return status();
 },reset(){
  if(active){try{active.engine.dispose()}catch(e){recordModuleFailure('match-cleanup');phase='failed';error=String(e?.message||e);return status()}}
  active=null;result=null;error=null;phase='idle';return status();
 }});
}
