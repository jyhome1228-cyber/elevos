// B09: only fixed categories and a fixed code cross this boundary.
const categories=new Set(['match-start','match-step','match-cleanup','match-control','ui-read','ui-navigation']);
export function recordModuleFailure(event,sink=globalThis.ElevosDiagnosticsQ10){
 if(!categories.has(event))return false;
 try{if(typeof sink?.record!=='function')return false;sink.record(event,'unknown');return true}catch{return false}
}
