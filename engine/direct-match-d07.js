/* D07: isolated practice match contract. No career writes or rewards. */
(function(root){'use strict';
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const STAT_KEYS=['acceleration','sprint','finishing','shotPower','positioning','shortPass','longPass','vision','dribble','firstTouch','tackle','interception','marking','stamina','strength','reflex','handling','gkPosition'];
function snapshotStats(p){
 if(p.effectiveStats==null)return null;
 if(!STAT_KEYS.every(k=>finite(p.effectiveStats[k],0,400)))throw Error('Invalid effective stats');
 return Object.freeze(Object.fromEntries(STAT_KEYS.map(k=>[k,p.effectiveStats[k]])));
}
function normalizeTactics(raw={}){
 const v=raw||{},out={mentality:['defend','balanced','attack'].includes(v.mentality)?v.mentality:'balanced'};
 for(const k of ['width','line','tempo','passing','pressure'])out[k]=typeof v[k]==='number'&&Number.isFinite(v[k])?Math.max(0,Math.min(100,v[k])):50;
 return Object.freeze(out);
}
function prepare(input){
 if(!input||!Number.isInteger(input.manager)||!Array.isArray(input.teams)||input.teams.length!==2)throw Error('Invalid match context');
 const ids=new Set(),clubs=new Set();
 const teams=input.teams.map(t=>{
  if(!Number.isInteger(t.id)||clubs.has(t.id)||!Array.isArray(t.players)||t.players.length!==11)throw Error('Invalid team');
  clubs.add(t.id);
  const readPlayer=p=>{
   if(!Number.isInteger(p.id)||ids.has(p.id)||!finite(p.ovr,0,300)||!finite(p.fitness,0,100)||!finite(p.x,0,100)||!finite(p.y,0,100))throw Error('Invalid player');
   ids.add(p.id);return Object.freeze({id:p.id,name:String(p.name),position:String(p.position),ovr:p.ovr,fitness:p.fitness,x:p.x,y:p.y,number:p.number??null,enhancement:finite(p.enhancement,1,11)?p.enhancement:1,positionFit:finite(p.positionFit,0,1)?p.positionFit:1,effectiveStats:snapshotStats(p),fits:Object.freeze(Object.fromEntries(Object.entries(p.fits||{}).filter(([k,v])=>/^[A-Z]{1,4}$/.test(k)&&finite(v,0,1))))});
  };
  const players=t.players.map(readPlayer);
  if(t.bench!=null&&(!Array.isArray(t.bench)||t.bench.length>8))throw Error('Invalid bench');
  const bench=(t.bench||[]).map(readPlayer);
  return Object.freeze({id:t.id,name:String(t.name),formation:String(t.formation),tactics:normalizeTactics(t.tactics),players:Object.freeze(players),bench:Object.freeze(bench)});
 });
 if(!clubs.has(input.manager))throw Error('Manager team missing');
 return Object.freeze({version:1,mode:'direct',practice:true,manager:input.manager,season:input.season,round:input.round,competition:String(input.competition),teams:Object.freeze(teams)});
}
function createSession(context){if(!context||context.practice!==true||context.mode!=='direct')throw Error('Practice context required');let state='ready';return Object.freeze({context,get state(){return state},start(){if(state!=='ready')return false;state='running';return true},cancel(){if(state==='finished'||state==='cancelled')return false;state='cancelled';return true},finish(){if(state!=='running')return false;state='finished';return true}})}
root.ElevosDirectD07=Object.freeze({prepare,normalizeTactics,createSession,careerWrites:false});
})(globalThis);
