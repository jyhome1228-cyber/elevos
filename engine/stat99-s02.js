/* S02-02: staged stat migration. Not wired into live saves until engine cutover. */
(function(root){
'use strict';
const bands=[[0,1],[40,40],[59,59],[79,72],[99,79],[110,82],[120,87],[130,91],[140,95],[200,99]];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function convert(n){n=Number(n);if(!Number.isFinite(n))return 1;n=clamp(n,0,200);for(let i=1;i<bands.length;i++){const [b,y]=bands[i], [a,x]=bands[i-1];if(n<=b)return clamp(Math.round(x+(n-a)*(y-x)/(b-a)),1,99)}return 99}
function budget(level){return clamp(Math.floor(Number(level)||1)-1,0,299)}
function convertMap(map){return Object.fromEntries(Object.entries(map||{}).map(([k,v])=>[k,typeof v==='number'?convert(v):v]))}
function preview(player,keys){if(!player||!player.detail)throw new TypeError('Materialized player detail required');if(player.statSchemaS02===99)return {...player};const base=player.growthBudgetBaseM39||player.growthBase||player.detail;const detail=convertMap(player.detail),baseline=convertMap(base);const eligible=[...new Set(keys||Object.keys(detail))].filter(k=>Number.isFinite(detail[k])&&Number.isFinite(baseline[k]));const spent=eligible.reduce((n,k)=>n+Math.max(0,detail[k]-baseline[k]),0);const pts=Math.max(0,budget(player.level)-spent);return {...player,detail,stats:convertMap(player.stats),growthBase:convertMap(player.growthBase||base),growthBudgetBaseM39:baseline,potential:convert(player.potential||99),pts,statSchemaS02:99}}
const MAX_LEVEL=300,MAX_STAT=99;
function levelUp(p){if(p.statSchemaS02!==99)throw new Error('Migrate player first');const lv=clamp(Math.floor(Number(p.level)||1),1,MAX_LEVEL);if(lv>=MAX_LEVEL)return {...p};return {...p,level:lv+1,pts:Math.max(0,Math.floor(Number(p.pts)||0))+1}}
function allocate(p,key,keys){if(p.statSchemaS02!==99)throw new Error('Migrate player first');if(!Object.prototype.hasOwnProperty.call(p.detail,key)||!Number.isFinite(p.detail[key])||(keys&&!keys.includes(key))||p.detail[key]>=MAX_STAT||!(p.pts>=1))return {...p};return {...p,pts:p.pts-1,detail:{...p.detail,[key]:Math.min(MAX_STAT,p.detail[key]+1)}}}
function gainXP(p,amount,need){if(p.statSchemaS02!==99)throw new Error('Migrate player first');if(!Number.isFinite(need)||need<=0||!Number.isFinite(amount)||amount<0)throw new RangeError('Invalid XP');let next={...p,xp:Math.max(0,Number(p.xp)||0)+amount};while(next.level<MAX_LEVEL&&next.xp>=need){next.xp-=need;next=levelUp(next)}if(next.level>=MAX_LEVEL)next.xp=0;return next}
// S02-04: advanced progression is retired in the new ruleset, not deleted from saved cards.
const retiredRoutes=Object.freeze(['immortal226','traits','growthUpgrade','starRoad','positionUpgrade','theList']);
const retiredActions=Object.freeze(['hiddenSpend','hiddenXP','traitUpgrade','growthUpgrade','starRoad','positionUpgrade','theList','immortalUpgrade']);
function canUseAdvanced(action){return !retiredActions.includes(action)}
function visibleRoutes(routes){return routes.filter(route=>!retiredRoutes.includes(typeof route==='string'?route:route[0]))}
function effective(p,key){if(p.statSchemaS02!==99)throw new Error('Migrate player first');const base=Number(p.detail?.[key]);if(!Number.isFinite(base))throw new RangeError('Unknown stat');const enhancement=clamp(Math.floor(Number(p.enhancementLevel)||1),1,10);return clamp(Math.round(base+(enhancement-1)),1,MAX_STAT)}
function overall99(p,keys){if(!Array.isArray(keys)||!keys.length)throw new RangeError('Position keys required');return Math.round(keys.reduce((n,k)=>n+effective(p,k),0)/keys.length)}
function hiddenBonus(){return 0}
// S02-05: dry-run career migration. Never writes storage or cloud data.
function migrateCareer(save,{materialize,keysFor}={}){
 if(!save||typeof save!=='object'||!Array.isArray(save.players))throw new TypeError('Invalid career');
 if(save.simState)return {status:'blocked',reason:'active-match',career:null};
 const career=JSON.parse(JSON.stringify(save)),report={converted:0,alreadyConverted:0,collections:{}};
 for(const field of ['players','coachCards','youthVault']){
  if(career[field]==null){if(field==='players')throw new TypeError('Missing players');continue}
  if(!Array.isArray(career[field]))throw new TypeError('Invalid '+field);
  let count=0;
  career[field]=career[field].map(p=>{
   if(!p||typeof p!=='object'||p.id==null)throw new TypeError('Invalid player in '+field);
   if(p.rewardKind)return p;
   if(p.statSchemaS02===99){report.alreadyConverted++;return p}
   if(!p.detail){if(typeof materialize!=='function')throw new Error('Missing detail for '+p.id);p.detail=materialize(p)}
   if(!p.detail||!Object.keys(p.detail).length||Object.values(p.detail).some(v=>!Number.isFinite(v)))throw new Error('Invalid stats for '+p.id);
   const next=preview(p,typeof keysFor==='function'?keysFor(p):undefined);
   count++;report.converted++;return next;
  });
  report.collections[field]=count;
 }
 career.statSchemaS02=99;
 return {status:'ready',career,report};
}
const api=Object.freeze({MAX_LEVEL,MAX_STAT,convert,budget,preview,levelUp,allocate,gainXP,retiredRoutes,retiredActions,canUseAdvanced,visibleRoutes,effective,overall99,hiddenBonus,migrateCareer});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ElevosStat99S02=api;
})(globalThis);
