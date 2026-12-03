// B03: pure match input contract. No DOM, storage, Firebase or career mutations.
export const STAT_KEYS=Object.freeze(['acceleration','sprint','finishing','shotPower','positioning','shortPass','longPass','vision','dribble','firstTouch','tackle','interception','marking','stamina','strength','reflex','handling','gkPosition']);
export const MATCH_INPUT_VERSION=1;
const requireValue=(ok,message)=>{if(!ok)throw new TypeError(message)};
const idOk=v=>Number.isSafeInteger(v)&&v>=0;
const numberOk=v=>typeof v==='number'&&Number.isFinite(v);
const stringOk=v=>typeof v==='string'&&v.trim().length>0;
function frozen(value){if(value&&typeof value==='object'){Object.values(value).forEach(frozen);Object.freeze(value)}return value}
function player(input,clubId,starter){
 requireValue(input&&idOk(input.id)&&input.clubId===clubId,'Invalid player identity or club');
 requireValue(stringOk(input.name)&&stringOk(input.position),'Invalid player name or position');
 requireValue(!starter||input.available===true,'Unavailable starter');
 requireValue(typeof input.available==='boolean','Missing availability');
 requireValue(numberOk(input.fitness)&&input.fitness>=0&&input.fitness<=100,'Invalid fitness');
 requireValue(Number.isInteger(input.enhancement)&&input.enhancement>=1&&input.enhancement<=11,'Invalid enhancement');
 requireValue(numberOk(input.ovr)&&input.ovr>=0&&input.ovr<=300,'Invalid OVR');
 requireValue(input.effectiveStats&&STAT_KEYS.every(k=>numberOk(input.effectiveStats[k])&&input.effectiveStats[k]>=0),'Missing or invalid effective stats');
 if(starter)requireValue(stringOk(input.role)&&numberOk(input.positionFit)&&input.positionFit>=0&&input.positionFit<=1,'Missing starter role or fit');
 const result={id:input.id,clubId,name:input.name,position:input.position,available:input.available,fitness:input.fitness,enhancement:input.enhancement,ovr:input.ovr,effectiveStats:Object.fromEntries(STAT_KEYS.map(k=>[k,input.effectiveStats[k]]))};
 if(starter){result.role=input.role;result.positionFit=input.positionFit}
 return result;
}
function team(input){
 requireValue(input&&idOk(input.clubId)&&stringOk(input.name)&&stringOk(input.formation),'Invalid team');
 requireValue(Array.isArray(input.starters)&&input.starters.length===11&&Array.isArray(input.bench),'Expected 11 starters and bench array');
 const starters=input.starters.map(p=>player(p,input.clubId,true)),bench=input.bench.map(p=>player(p,input.clubId,false));
 const ids=[...starters,...bench].map(p=>p.id);
 requireValue(new Set(ids).size===ids.length,'Duplicate player ID');
 return {clubId:input.clubId,name:input.name,formation:input.formation,starters,bench};
}
export function createMatchInput(input){
 requireValue(input&&['automatic','direct'].includes(input.mode),'Invalid mode');
 requireValue(input.scope==='practice','Only isolated practice inputs enabled in B03');
 requireValue(stringOk(input.attemptId)&&stringOk(input.rulesVersion),'Missing attempt or rules version');
 requireValue(idOk(input.managerId),'Invalid manager club ID');
 const home=team(input.home),away=team(input.away);
 requireValue(home.clubId!==away.clubId&&[home.clubId,away.clubId].includes(input.managerId),'Invalid fixture teams');
 const ids=[...home.starters,...home.bench,...away.starters,...away.bench].map(p=>p.id);
 requireValue(new Set(ids).size===ids.length,'Duplicate player ID across teams');
 return frozen({version:MATCH_INPUT_VERSION,mode:input.mode,scope:'practice',attemptId:input.attemptId,rulesVersion:input.rulesVersion,managerId:input.managerId,home,away});
}
export function createRuntimeRoster(snapshot){
 requireValue(snapshot?.version===MATCH_INPUT_VERSION&&snapshot.scope==='practice','Invalid practice snapshot');
 return ['home','away'].flatMap(side=>snapshot[side].starters.map(p=>({id:p.id,clubId:p.clubId,side,role:p.role,fitness:p.fitness,x:0,y:0,vx:0,vy:0})));
}
