/* D07: isolated practice match contract. No career writes or rewards. */
(function(root){'use strict';
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
function prepare(input){
 if(!input||!Number.isInteger(input.manager)||!Array.isArray(input.teams)||input.teams.length!==2)throw Error('Invalid match context');
 const ids=new Set(),clubs=new Set();
 const teams=input.teams.map(t=>{
  if(!Number.isInteger(t.id)||clubs.has(t.id)||!Array.isArray(t.players)||t.players.length!==11)throw Error('Invalid team');
  clubs.add(t.id);
  const players=t.players.map(p=>{
   if(!Number.isInteger(p.id)||ids.has(p.id)||!finite(p.ovr,0,300)||!finite(p.fitness,0,100)||!finite(p.x,0,100)||!finite(p.y,0,100))throw Error('Invalid player');
   ids.add(p.id);return Object.freeze({id:p.id,name:String(p.name),position:String(p.position),ovr:p.ovr,fitness:p.fitness,x:p.x,y:p.y,number:p.number??null});
  });
  return Object.freeze({id:t.id,name:String(t.name),formation:String(t.formation),players:Object.freeze(players)});
 });
 if(!clubs.has(input.manager))throw Error('Manager team missing');
 return Object.freeze({version:1,mode:'direct',practice:true,manager:input.manager,season:input.season,round:input.round,competition:String(input.competition),teams:Object.freeze(teams)});
}
function createSession(context){if(!context||context.practice!==true||context.mode!=='direct')throw Error('Practice context required');let state='ready';return Object.freeze({context,get state(){return state},start(){if(state!=='ready')return false;state='running';return true},cancel(){if(state==='finished'||state==='cancelled')return false;state='cancelled';return true},finish(){if(state!=='running')return false;state='finished';return true}})}
root.ElevosDirectD07=Object.freeze({prepare,createSession,careerWrites:false});
})(globalThis);
