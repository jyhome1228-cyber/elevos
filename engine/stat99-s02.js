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
function allocate(p,key,keys){if(p.statSchemaS02!==99)throw new Error('Migrate player first');if(!Object.prototype.hasOwnProperty.call(p.detail,key)||!Number.isFinite(p.detail[key])||(keys&&!keys.includes(key))||effective(p,key)>=MAX_STAT||!(p.pts>=1))return {...p};return {...p,pts:p.pts-1,detail:{...p.detail,[key]:Math.min(MAX_STAT,p.detail[key]+1)}}}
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
function validateMigratedPlayer(p){
 if(!p.detail||!Object.keys(p.detail).length||Object.values(p.detail).some(v=>!Number.isInteger(v)||v<1||v>99))throw new Error('Invalid migrated stats for '+p.id);
 if(!Number.isInteger(p.pts)||p.pts<0||p.pts>budget(p.level))throw new Error('Invalid migrated points for '+p.id);
 if(!Number.isInteger(p.level)||p.level<1||p.level>300)throw new Error('Invalid migrated level for '+p.id);
}
function migrateCareer(save,{materialize,keysFor}={}){
 if(!save||typeof save!=='object'||!Array.isArray(save.players))throw new TypeError('Invalid career');
 if(save.simState)return {status:'blocked',reason:'active-match',career:null};
 const career=JSON.parse(JSON.stringify(save)),report={converted:0,alreadyConverted:0,collections:{}};
 const sources=[...['players','coachCards','youthVault'].map(field=>({field,host:career,key:field}))];
 const market=career.marketReloadState;
 if(market&&typeof market==='object')for(const key of ['rare','heldV37'])sources.push({field:'marketReloadState.'+key,host:market,key});
 for(const [cup,state] of Object.entries(career.cupState||{}))for(const key of Object.keys(state?.rosters||{}))sources.push({field:'cupState.'+cup+'.rosters.'+key,host:state.rosters,key});
 for(const {field,host,key} of sources){
  if(host[key]==null){if(field==='players')throw new TypeError('Missing players');continue}
  if(!Array.isArray(host[key]))throw new TypeError('Invalid '+field);
  let count=0;
  host[key]=host[key].map(p=>{
   if(!p||typeof p!=='object'||p.id==null)throw new TypeError('Invalid player in '+field);
   if(p.rewardKind)return p;
   if(p.statSchemaS02===99){validateMigratedPlayer(p);report.alreadyConverted++;return p}
   if(!p.detail){if(typeof materialize!=='function')throw new Error('Missing detail for '+p.id);p.detail=materialize(p)}
   if(!p.detail||!Object.keys(p.detail).length||Object.values(p.detail).some(v=>!Number.isFinite(v)))throw new Error('Invalid stats for '+p.id);
   const next=preview(p,typeof keysFor==='function'?keysFor(p):undefined);
   validateMigratedPlayer(next);count++;report.converted++;return next;
  });
  report.collections[field]=count;
 }
 career.statSchemaS02=99;
 return {status:'ready',career,report};
}
// S02-06: compact accessible player growth panel; host owns save and event handling.
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function growthPanel(p,groups,positionKeys,{busy=false,xpNeed=100}={}){
 if(p.statSchemaS02!==99)throw new Error('Migrate player first');
 const pts=Math.max(0,Math.floor(Number(p.pts)||0)),lv=clamp(Math.floor(Number(p.level)||1),1,MAX_LEVEL),xp=Math.max(0,Number(p.xp)||0);
 const rows=Object.entries(groups).map(([name,attrs])=>{
 const cells=attrs.filter(([k])=>Number.isFinite(p.detail[k])).map(([k,label])=>{
 const v=effective(p,k),disabled=busy||pts===0||v>=MAX_STAT;
 return '<div class="s99-row"><span>'+escapeHTML(label)+'</span><span class="s99-meter" aria-hidden="true"><i style="width:'+v+'%"></i></span><b>'+v+'</b><button type="button" data-stat99-key="'+escapeHTML(k)+'" aria-label="'+escapeHTML(label)+' 1 증가" '+(disabled?'disabled':'')+'>+1</button></div>';
 }).join('');
 return cells?'<section class="s99-group"><h4>'+escapeHTML(name)+'</h4>'+cells+'</section>':'';
 }).join('');
 return '<section class="s99-panel"><header class="s99-head"><div><strong>'+escapeHTML(p.name)+'</strong><small>'+escapeHTML(p.pos)+' · Lv. '+lv+' · +'+clamp(Math.floor(Number(p.enhancementLevel)||1),1,10)+'</small></div><div class="s99-ovr"><small>OVR</small><b>'+overall99(p,positionKeys)+'</b></div></header><div class="s99-budget"><span>잔여 포인트</span><b>'+pts+' PT</b></div><div class="s99-xp"><span>'+ (lv===MAX_LEVEL?'최대 레벨':'EXP '+xp+' / '+Math.max(1,Number(xpNeed)||100))+'</span><span class="s99-meter"><i style="width:'+ (lv===MAX_LEVEL?100:clamp(xp/Math.max(1,Number(xpNeed)||100)*100,0,100))+'%"></i></span></div>'+rows+'</section>';
}
// S02-07: transparent basic enhancement; no random reset or card deletion.
const ENHANCE_RATE=Object.freeze({2:0.95,3:0.90,4:0.80,5:0.67,6:0.51,7:0.40,8:0.35,9:0.30,10:0.15});
function enhancementQuote(p,{protect=false}={}){
 if(p.statSchemaS02!==99)throw new Error('Migrate player first');
 const current=clamp(Math.floor(Number(p.enhancementLevel)||1),1,10);
 if(current===10)return {available:false,current,target:null,chance:0,failureLevel:current};
 return {available:!p.locked,current,target:current+1,chance:ENHANCE_RATE[current+1],failureLevel:protect?current:Math.max(1,current-1),protect:!!protect};
}
function resolveEnhancement(p,{protect=false,random=Math.random}={}){
 const quote=enhancementQuote(p,{protect});
 if(!quote.available)return {player:{...p},attempted:false,success:false,quote};
 const roll=random();if(!Number.isFinite(roll)||roll<0||roll>=1)throw new RangeError('Invalid random roll');
 const success=roll<quote.chance;
 return {player:{...p,enhancementLevel:success?quote.target:quote.failureLevel},attempted:true,success,quote,protectionUsed:!success&&!!protect};
}
// S02-08: deterministic match-only AI profiles; collectible data is never mutated.
const LEAGUE_AI=Object.freeze([55,61,67,73,79,85,91,96]);
const CUP_AI=Object.freeze({leagueCup:[65,3],worldCup:[76,2],europaPro:[72,3],worldLegend:[82,2],oneChamp:[87,2],derbyShield:[89,1],nationsLegend:[90,1],legendarySilver:[93,1],legendaryGold:[96,0]});
function aiHash(p,salt=''){let h=2166136261;for(const c of String(p.id)+':'+String(p.club)+':'+salt)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
function aiProfile(p,{difficulty=1,competition='league',stage=0,clubRating=75}={}){
 const n=clamp(Math.floor(Number(difficulty)||1),1,8),round=clamp(Math.floor(Number(stage)||0),0,5),cup=Object.prototype.hasOwnProperty.call(CUP_AI,competition)?CUP_AI[competition]:null,h=aiHash(p,competition),adj=clamp(Math.round(((Number(clubRating)||75)-75)*.25),-4,4);
 const target=cup?cup[0]+cup[1]*round:competition==='league'?LEAGUE_AI[n-1]:null;
 return {target:target===null?null:clamp(target+adj+(h%5)-2,1,99),level:clamp(Math.round((target??55)*3-30+(h%13)-6),1,300),hidden:0};
}
function aiStat(p,key,positionKeys,options={}){
 const profile=aiProfile(p,options),raw=effective(p,key);if(profile.target===null)return raw;
 const base=overall99(p,positionKeys),delta=clamp(raw-base,-45,18);
 return clamp(Math.round(profile.target+delta),1,99);
}
function aiOverall(p,positionKeys,options={}){if(!Array.isArray(positionKeys)||!positionKeys.length)throw new RangeError('Position keys required');return Math.round(positionKeys.reduce((n,k)=>n+aiStat(p,k,positionKeys,options),0)/positionKeys.length)}
// S02-09: explicit stat scale at the match boundary.
function matchSnapshot(p,positionKeys,{opponent=false,fitness=100,positionFit=1,...options}={}){
 if(p.statSchemaS02!==99)throw new Error('Migrate player first');
 const read=k=>opponent?aiStat(p,k,positionKeys,options):effective(p,k);
 const effectiveStats=Object.fromEntries(Object.keys(p.detail).filter(k=>Number.isFinite(p.detail[k])).map(k=>[k,read(k)]));
 return {statScale:99,ovr:Math.round(positionKeys.reduce((n,k)=>n+read(k),0)/positionKeys.length),effectiveStats,fitness:clamp(Number(fitness)||0,0,100),positionFit:clamp(Number(positionFit)||0,0,1)};
}
function normalizedMatchSkill(snapshot,keys){const scale=snapshot.statScale===99?99:200;const fit=Number.isFinite(snapshot.positionFit)?snapshot.positionFit:1;const values=keys.map(k=>snapshot.effectiveStats?.[k]);if(!values.length||values.some(v=>!Number.isFinite(v)))return clamp((Number(snapshot.ovr)||0)/(scale===99?99:300),0,1);return clamp(values.reduce((n,v)=>n+v,0)/values.length/scale*fit,0,1)}
// S03-03: isolated simulation adapter; match stats stay on 99 scale.
function simulationAction(snapshot,key,{fitness=snapshot.fitness,positionFit=snapshot.positionFit,condition=0}={}){
 if(snapshot.statScale!==99)throw new Error('99-scale snapshot required');
 const raw=Number(snapshot.effectiveStats?.[key]);if(!Number.isFinite(raw))throw new RangeError('Unknown stat');
 const f=clamp(Number(fitness)||0,0,100)/100,fit=clamp(Number(positionFit)||0,0,1);
 const weight=['sprint','acceleration','dribble','strength'].includes(key)?.46:['finishing','shotPower','tackle','interception','reflex'].includes(key)?.32:['shortPass','longPass','firstTouch','handling'].includes(key)?.25:.18;
 return clamp(raw*(1+clamp(Number(condition)||0,-.1,.1))*(.5+.5*fit)*(1-weight*(1-f)),0,99);
}
function simulationTeamPower(snapshots){
 if(!Array.isArray(snapshots)||snapshots.length>11)throw new RangeError('Invalid lineup');
 return snapshots.reduce((sum,p)=>{if(!p||p.sentOff)return sum;if(p.statScale!==99)throw new Error('99-scale snapshot required');return sum+clamp(Number(p.ovr)||0,0,99)*clamp(Number(p.positionFit)||0,0,1)*(.6+.4*clamp(Number(p.fitness)||0,0,100)/100)},0)/11;
}
// Convert only at a legacy calculation boundary, never in saved or displayed stats.
function legacySimulationValue(value){if(!Number.isFinite(value))throw new RangeError('Invalid match value');return clamp(value,0,99)*200/99}
// S03-04: new-card conversion. Existing draw probabilities and tier IDs remain intact.
const PACK_MIN_99=Object.freeze({50:convert(50),60:convert(60),70:convert(70),80:convert(80),90:convert(90),100:convert(100)});
function newPackPlayer(p,positionKeys){
 if(!p||p.rewardKind)return p;
 if(p.statSchemaS02===99)return {...p};
 if(!Array.isArray(positionKeys)||!positionKeys.length||!p.detail||positionKeys.some(k=>!Number.isFinite(p.detail[k])))throw new TypeError('Incomplete generated player');
 if((Number(p.level)||1)!==1||Number(p.xp||0)!==0||Number(p.enhancementLevel||1)!==1)throw new Error('New card conversion only');
 const next=preview(p,positionKeys);
 // The raw legacy draw is still the source of rarity; no second random draw.
 const detail=Object.fromEntries(Object.entries(next.detail).map(([k,v])=>[k,clamp(v,1,95)]));
 return {...next,detail,growthBase:{...detail},growthBudgetBaseM39:{...detail},pts:0,level:1,xp:0,enhancementLevel:1};
}
function packMinimum99(tier){if(!Object.prototype.hasOwnProperty.call(PACK_MIN_99,tier))throw new RangeError('Unknown pack tier');return PACK_MIN_99[tier]}
// S03-05: preserve collectible rarity independently of displayed OVR.
const MARKET_ANCHORS=Object.freeze([[1,40],[25,100],[50,500],[60,1000],[66,2500],[72,6000],[76,15000],[79,45000],[82,100000],[87,180000],[99,300000]].map(Object.freeze));
const RARE_MARKET=Object.freeze({110:[120000,8000,82],120:[250000,12000,84],123:[450000,20000,91],125:[350000,18000,89],128:[450000,20000,88],130:[600000,25000,91]});
function marketTier99(p){return p.lnSpecial?128:p.ballonSpecial?130:p.momentSpecial?125:p.pioneersSpecial?123:p.legendSpecial?120:p.redSpecial?110:p.growthSpecial?105:Number(p.packTier)||0}
function marketBase99(ovr){if(!Number.isFinite(ovr))throw new RangeError('Invalid OVR');const v=clamp(ovr,1,99),i=MARKET_ANCHORS.findIndex(a=>a[0]>=v),hi=MARKET_ANCHORS[i],lo=MARKET_ANCHORS[Math.max(0,i-1)];return hi[0]===lo[0]?hi[1]:lo[1]+(hi[1]-lo[1])*(v-lo[0])/(hi[0]-lo[0])}
function marketQuote99(p,positionKeys){
 if(p.statSchemaS02!==99)throw new Error('Migrate player first');
 const ovr=overall99(p,positionKeys),baseOVR= Math.round(positionKeys.reduce((n,k)=>n+clamp(Number(p.detail[k]),1,99),0)/positionKeys.length);
 const tier=marketTier99(p),rare=RARE_MARKET[tier],level=clamp(Math.floor(Number(p.enhancementLevel)||1),1,10),age=Number(p.age)||27,ageFactor=age<=21?1.2:age<=25?1.1:age<=29?1:age<=32?.85:.7;
 const base=rare?rare[0]+Math.max(0,baseOVR-rare[2])*rare[1]:marketBase99(baseOVR),factor=1+.035*(level-1),fee=Math.max(40,Math.round(base*factor*(rare?1:ageFactor)/(rare?100:5))*(rare?100:5));
 return {tier,ovr,baseOVR,enhancement:level,fee,currency:'GBP',rare:!!rare};
}
// S03-11: prepare a reversible migration package, never commit it to live storage.
function prepareCareerMigration(save,options={}){
 const backup=JSON.stringify(save);
 const result=migrateCareer(JSON.parse(backup),options);
 if(result.status!=='ready')return result;
 const candidate=JSON.stringify(result.career);
 const checked=migrateCareer(JSON.parse(candidate),options);
 if(checked.status!=='ready'||checked.report.converted!==0||JSON.stringify(checked.career)!==candidate)throw new Error('Migration is not idempotent');
 const protectedFields=['manager','walletGBP','season','round','coachName','coachProgress','coachPacks','coachItems','lineups','fixtures','matchResults','calendarMatchArchive','pendingReward','latestReward','economyLog','pendingTransfers'];
 for(const key of protectedFields)if(JSON.stringify(save[key])!==JSON.stringify(result.career[key]))throw new Error('Protected field changed: '+key);
 if(JSON.stringify(save)!==backup)throw new Error('Original career changed');
 return {...result,backup,candidate,verified:true,requiresCutover:true};
}
const api=Object.freeze({MAX_LEVEL,MAX_STAT,convert,budget,preview,levelUp,allocate,gainXP,retiredRoutes,retiredActions,canUseAdvanced,visibleRoutes,effective,overall99,hiddenBonus,migrateCareer,growthPanel,ENHANCE_RATE,enhancementQuote,resolveEnhancement,LEAGUE_AI,CUP_AI,aiProfile,aiStat,aiOverall,matchSnapshot,normalizedMatchSkill,simulationAction,simulationTeamPower,legacySimulationValue,PACK_MIN_99,newPackPlayer,packMinimum99,marketTier99,marketBase99,marketQuote99,prepareCareerMigration});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ElevosStat99S02=api;
})(globalThis);
