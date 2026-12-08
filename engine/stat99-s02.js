/* S02-02: staged stat migration. Not wired into live saves until engine cutover. */
(function(root){
'use strict';
const bands=[[0,1],[40,40],[59,59],[79,72],[99,79],[110,82],[120,87],[130,91],[140,95],[200,99]];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function convert(n){n=Number(n);if(!Number.isFinite(n))return 1;n=clamp(n,0,200);for(let i=1;i<bands.length;i++){const [b,y]=bands[i], [a,x]=bands[i-1];if(n<=b)return clamp(Math.round(x+(n-a)*(y-x)/(b-a)),1,99)}return 99}
function budget(level){return clamp(Math.floor(Number(level)||1)-1,0,299)}
function convertMap(map){return Object.fromEntries(Object.entries(map||{}).map(([k,v])=>[k,typeof v==='number'?convert(v):v]))}
function preview(player,keys){if(!player||!player.detail)throw new TypeError('Materialized player detail required');if(player.statSchemaS02===99)return {...player};const base=player.growthBudgetBaseM39||player.growthBase||player.detail;const detail=convertMap(player.detail),baseline=convertMap(base);const eligible=[...new Set(keys||Object.keys(detail))].filter(k=>Number.isFinite(detail[k])&&Number.isFinite(baseline[k]));const spent=eligible.reduce((n,k)=>n+Math.max(0,detail[k]-baseline[k]),0);const pts=Math.max(0,budget(player.level)-spent);return {...player,detail,stats:convertMap(player.stats),growthBase:convertMap(player.growthBase||base),growthBudgetBaseM39:baseline,potential:convert(player.potential||99),pts,statSchemaS02:99}}
const api=Object.freeze({convert,budget,preview});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ElevosStat99S02=api;
})(globalThis);
