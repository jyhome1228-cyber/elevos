/* D07: isolated practice match contract. No career writes or rewards. */
(function(root){'use strict';
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const STAT_KEYS=['acceleration','sprint','finishing','shotPower','positioning','shortPass','longPass','vision','dribble','firstTouch','tackle','interception','marking','stamina','strength','reflex','handling','gkPosition'];
// Classic cards train to 99 and can receive a combined personal/team bonus of 12.
const CLASSIC_STAT_MAX=99+12;
function snapshotStats(p,scale){
 if(p.effectiveStats==null)return null;
 if(!STAT_KEYS.every(k=>finite(p.effectiveStats[k],0,scale===99?CLASSIC_STAT_MAX:400)))throw Error('Invalid effective stats');
 return Object.freeze(Object.fromEntries(STAT_KEYS.map(k=>[k,p.effectiveStats[k]])));
}
function normalizeTactics(raw={}){
 const v=raw||{},out={mentality:['defend','balanced','attack'].includes(v.mentality)?v.mentality:'balanced'};
 for(const k of ['width','line','tempo','passing','pressure'])out[k]=typeof v[k]==='number'&&Number.isFinite(v[k])?Math.max(0,Math.min(100,v[k])):50;
 return Object.freeze(out);
}
function difficultyProfile(level=1){
 const n=Number.isInteger(level)?Math.max(1,Math.min(8,level)):1;
 const t=(n-1)/7;
 return Object.freeze({level:n,decisionDelay:1.45-.65*t,pressRadius:8+6*t,pressCount:n>=7?3:n>=3?2:1,challengeBias:-.08+.16*t,tempo:35+40*t,pressure:30+55*t,shotRange:20+10*t,shotLane:2.2-1.1*t,precisionScale:1.18-.36*t,keeperBias:-.07+.14*t,keeperReactionScale:1.2-.4*t});
}
function prepare(input){
 if(!input||!Number.isInteger(input.manager)||!Array.isArray(input.teams)||input.teams.length!==2)throw Error('Invalid match context');
 const scale=input.statScale===99?99:200;
 const ids=new Set(),clubs=new Set();
 const teams=input.teams.map(t=>{
  if(!Number.isInteger(t.id)||clubs.has(t.id)||!Array.isArray(t.players)||t.players.length!==11)throw Error('Invalid team');
  clubs.add(t.id);
  const readPlayer=p=>{
   if(!Number.isInteger(p.id)||ids.has(p.id)||!finite(p.ovr,0,scale===99?CLASSIC_STAT_MAX:300)||!finite(p.fitness,0,100)||!finite(p.x,0,100)||!finite(p.y,0,100))throw Error('Invalid player');
   ids.add(p.id);return Object.freeze({id:p.id,name:String(p.name),position:String(p.position),ovr:p.ovr,fitness:p.fitness,x:p.x,y:p.y,number:p.number??null,enhancement:finite(p.enhancement,1,11)?p.enhancement:1,positionFit:finite(p.positionFit,0,1)?p.positionFit:1,statScale:scale,effectiveStats:snapshotStats(p,scale),fits:Object.freeze(Object.fromEntries(Object.entries(p.fits||{}).filter(([k,v])=>/^[A-Z]{1,4}$/.test(k)&&finite(v,0,1))))});
  };
  const players=t.players.map(readPlayer);
  if(t.bench!=null&&(!Array.isArray(t.bench)||t.bench.length>8))throw Error('Invalid bench');
  const bench=(t.bench||[]).map(readPlayer);
  return Object.freeze({id:t.id,name:String(t.name),formation:String(t.formation),kit:Object.freeze(Object.fromEntries(['fill','text','edge'].filter(k=>/^#[0-9a-f]{6}$/i.test(t.kit?.[k]||'')).map(k=>[k,t.kit[k]]))),tactics:normalizeTactics(t.tactics),players:Object.freeze(players),bench:Object.freeze(bench)});
 });
 if(!clubs.has(input.manager))throw Error('Manager team missing');
 return Object.freeze({version:1,statScale:scale,mode:'direct',practice:true,manager:input.manager,season:input.season,round:input.round,competition:String(input.competition),difficulty:difficultyProfile(input.difficulty).level,teams:Object.freeze(teams)});
}
/* D10-05: validated result adapter. Caller owns persistence and fixture locking. */
function settlementPayload(context,result,fixture){
 if(!context||!result||result.careerApplied!==false||result.manager!==context.manager||result.season!==context.season||result.round!==context.round||result.competition!==context.competition)throw Error('Result context mismatch');
 const pair=context.teams.map(t=>t.id);
 if((fixture?.difficulty??1)!==context.difficulty)throw Error('Difficulty changed');
 if(!fixture||fixture.manager!==context.manager||fixture.season!==context.season||fixture.round!==context.round||fixture.competition!==context.competition||!Array.isArray(fixture.pair)||fixture.pair.length!==2||pair.some((id,i)=>id!==fixture.pair[i]))throw Error('Fixture changed');
 if(!Array.isArray(result.score)||result.score.length!==2||!result.score.every(n=>Number.isSafeInteger(n)&&n>=0)||!Array.isArray(result.events))throw Error('Invalid result');
 const counts=[0,0],events=[];let prev=0;
 for(const e of result.events){
  if(![0,1].includes(e.team)||!Number.isInteger(e.second)||e.second<prev||e.second>5400)throw Error('Invalid goal');
  prev=e.second;counts[e.team]++;
  const t=context.teams[e.ownGoal?1-e.team:e.team];
  if(![...t.players,...t.bench].some(p=>p.id===e.playerId))throw Error('Unknown scorer');
  events.push({type:'goal',team:pair[e.team],minute:Math.floor(e.second/60),playerId:e.ownGoal?null:e.playerId,ownGoal:!!e.ownGoal,ownGoalPlayerId:e.ownGoal?e.playerId:null,assistId:!e.ownGoal&&e.assistId!==e.playerId&&[...t.players,...t.bench].some(p=>p.id===e.assistId)?e.assistId:null});
 }
 if(counts.some((n,i)=>n!==result.score[i]))throw Error('Score mismatch');
 const own=context.teams.find(t=>t.id===context.manager),participants=new Set(own.players.map(p=>p.id)),active=new Set(participants),used=new Set(participants),substitutions=[];
 for(const e of result.substitutions||[]){
  if(substitutions.length>=5||!active.has(e.out)||used.has(e.in)||!own.bench.some(p=>p.id===e.in)||!Number.isInteger(e.second)||e.second<0||e.second>5400)throw Error('Invalid substitution');
  active.delete(e.out);active.add(e.in);used.add(e.in);participants.add(e.in);substitutions.push({out:e.out,in:e.in,minute:Math.floor(e.second/60)});
 }
 const fitness={};
 for(const [key,value] of Object.entries(result.fitness||{})){const id=Number(key);if(!participants.has(id)||!finite(value,0,100))throw Error('Invalid participant fitness');fitness[id]=value}
 for(const e of result.discipline||[]){
  if(![0,1].includes(e.team)||!Number.isInteger(e.second)||e.second<0||e.second>5400||![null,'yellow','red'].includes(e.card))throw Error('Invalid discipline');
  const offender=context.teams[1-e.team];
  if(![...offender.players,...offender.bench].some(p=>p.id===e.playerId))throw Error('Unknown offender');
  const record={team:offender.id,minute:Math.floor(e.second/60),playerId:e.playerId};
  events.push({...record,type:'foul'});if(e.card)events.push({...record,type:e.card});
 }
 for(const e of result.actions||[]){
  if(!['shot','pass','passComplete','save','tackle'].includes(e.type)||![0,1].includes(e.team)||!Number.isInteger(e.second)||e.second<0||e.second>5400)throw Error('Invalid action');
  const team=context.teams[e.team],roster=[...team.players,...team.bench];
  if(!roster.some(p=>p.id===e.playerId))throw Error('Unknown action player');
  if(e.type==='passComplete'&&(!roster.some(p=>p.id===e.receiverId)||e.receiverId===e.playerId))throw Error('Invalid pass receiver');
  events.push({type:e.type,team:team.id,playerId:e.playerId,minute:Math.floor(e.second/60),...(e.type==='passComplete'?{receiverId:e.receiverId}:{})});
 }
 events.sort((a,b)=>a.minute-b.minute);
 return {directFitness:fitness,difficulty:context.difficulty,mode:'direct',competition:context.competition,cupStageV7:fixture.stage,cupAttemptV12:fixture.attempt||1,pair,homeGoals:counts[0],awayGoals:counts[1],events,participants:[...participants],substitutions,instruction:own.tactics.mentality,shootout:null};
}
function createSession(context){if(!context||context.practice!==true||context.mode!=='direct')throw Error('Practice context required');let state='ready';return Object.freeze({context,get state(){return state},start(){if(state!=='ready')return false;state='running';return true},cancel(){if(state==='finished'||state==='cancelled')return false;state='cancelled';return true},finish(){if(state!=='running')return false;state='finished';return true}})}
root.ElevosDirectD07=Object.freeze({prepare,normalizeTactics,difficultyProfile,settlementPayload,createSession,careerWrites:false});
})(globalThis);
