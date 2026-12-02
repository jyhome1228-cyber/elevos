import {recordModuleFailure} from '../core/module-diagnostics.mjs';
// B04: UI boundary; no storage, Firebase or game mutation on reads.
export const LEGACY_ROUTES=Object.freeze(["dashboard","gifts","news","tactics","squad","immortalArchive226","reserveTeam212","coach","operations","facilities","archive","match","league","cupSchedule194","challengeCups","difficulty","trophies206","pkPractice266","cards","trade","collection","hallRed","hallLegend","hallMoment","hallBallon","hallPioneers","hallLN","enhance","immortal226","traits","growthUpgrade","starRoad","positionUpgrade","theList","packs","items","shop","shopItems","capsule","legendCapsule","pioneersCapsule","momentCapsule","ballonCapsule","lnCapsule","market","marketItems","missions","start","hall","leagueCup","worldCup","europaPro","worldLegend","oneChamp","derbyShield","nationsLegend","legendarySilver","legendaryGold"]);
const allowed=new Set(LEGACY_ROUTES);
const scalar=(v,fallback=null)=>typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v))?v:fallback;
export function projectView(raw){
 if(!raw||typeof raw!=='object')throw new TypeError('Missing view state');
 const managerId=Number.isSafeInteger(raw.managerId)&&raw.managerId>=0?raw.managerId:null;
 const list=Array.isArray(raw.roster)?raw.roster:[];
 const roster=list.filter(p=>p&&Number.isSafeInteger(p.id)&&p.id>=0&&managerId!==null&&p.club===managerId).map(p=>Object.freeze({id:p.id,name:scalar(p.name,''),position:scalar(p.pos,''),level:scalar(p.level,1),enhancement:scalar(p.enhancementLevel,1),fitness:scalar(p.fitness,100)}));
 return Object.freeze({page:allowed.has(raw.page)?raw.page:null,managerId,clubName:scalar(raw.clubName,''),season:scalar(raw.season),round:scalar(raw.round),wallet:scalar(raw.wallet),formation:scalar(raw.formation,''),matchRunning:raw.matchRunning===true,rewardPending:raw.rewardPending===true,roster:Object.freeze(roster)});
}
export function createUiGateway({readState,navigate}){
 if(typeof readState!=='function'||typeof navigate!=='function')throw new TypeError('UI dependencies required');
 const read=()=>{try{return projectView(readState())}catch(e){recordModuleFailure('ui-read');throw e}};
 return Object.freeze({read,open(route){
 if(!allowed.has(route))return Object.freeze({ok:false,reason:'unknown-route'});
 const target=route==='hall'?'hallRed':route;
 const before=read();
 if(before.managerId===null&&!['start','league'].includes(target))return Object.freeze({ok:false,reason:'career-required',view:before});
 try{navigate(target)}catch(e){recordModuleFailure('ui-navigation');throw e} // existing guarded go(); never assign page directly
 const view=read();
 return Object.freeze({ok:view.page===target,reason:view.page===target?null:'navigation-not-completed',view});
 }});
}
