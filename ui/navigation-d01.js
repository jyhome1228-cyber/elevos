/* D01: isolated opt-in navigation. */
(function(root){'use strict';
const groups=[["로비",[["dashboard","구단 현황"],["news","구단 소식"]]],["선수단",[["squad","선수단"],["tactics","포메이션"],["reserveTeam212","2군"]]],["경기",[["match","경기 시작"],["league","리그"],["cupSchedule194","컵 대회"],["challengeCups","특별 대회"],["difficulty","난이도"],["pkPractice266","연습 경기"]]],["영입·강화",[["market","이적시장"],["enhance","선수 강화"],["cards","보유 선수"],["trade","트레이드"]]],["상점",[["packs","선수팩 개봉"],["shop","선수팩 구매"],["items","보유 아이템"]]],["기록실",[["archive","구단 기록실"],["immortalArchive226","베스트 11 기록실"],["trophies206","나의 트로피"],["collection","컬렉션 도감"],["hallRed","RED 명예의 전당"],["hallLegend","LEGEND 명예의 전당"],["hallMoment","ONE MOMENT 명예의 전당"],["hallBallon","BALLON D’OR 명예의 전당"],["hallPioneers","PIONEERS 명예의 전당"],["hallLN","LOST NATIONS 명예의 전당"]]]],advanced=[[],[["operations","계약 및 운영"],["facilities","구단 시설"]],[],[["immortal226","불멸 강화"],["traits","특성 강화"],["growthUpgrade","그로스 강화"],["starRoad","스타로드 강화"],["positionUpgrade","포지션 강화"],["theList","더 리스트 강화"]],[["shopItems","육성 아이템"],["marketItems","이적시장 아이템"],["capsule","RED CAPSULE"],["legendCapsule","LEGEND CAPSULE"],["pioneersCapsule","PIONEERS CAPSULE"],["momentCapsule","ONE MOMENT CAPSULE"],["ballonCapsule","BALLON D’OR CAPSULE"],["lnCapsule","LOST NATIONS CAPSULE"]],[]],utilities=[["coach","감독 관리"],["gifts","선물함"],["missions","미션"]],cups=["leagueCup","worldCup","europaPro","worldLegend","oneChamp","derbyShield","nationsLegend","legendarySilver","legendaryGold"];
const retiredGrowth=new Set(['immortal226','traits','growthUpgrade','starRoad','positionUpgrade','theList']);
const primaryGroups=[
 ['로비',groups[0][1]],
 ['감독 관리',[['coach','감독 정보']]],
 ['선수단',[...groups[1][1],['cards','보유 선수']]],
 ['경기',groups[2][1]],
 ['이적시장',[['market','이적시장'],['trade','트레이드']]],
 ['강화',[['enhance','선수 강화']]],
 ['상점',groups[4][1]],
 ['미션',[['missions','미션']]]
];
const simpleGroups=primaryGroups.map(([label,entries],i)=>[label,[...entries,...(i===0?groups[5][1]:i===2?advanced[1]:i===4?[['marketItems','이적시장 아이템']]:i===6?advanced[4].filter(([id])=>id!=='marketItems'):[])].filter(([route])=>!retiredGrowth.has(route))]);
// Keep the original route ownership for legacy deep links, but do not advertise retired growth.
const routeAllowed=route=>!retiredGrowth.has(route);
// Advanced routes remain visible when visited; keep ordinary navigation concise.
for(const g of groups){g[1].forEach(Object.freeze);Object.freeze(g[1]);Object.freeze(g)}utilities.forEach(Object.freeze);
const owner=route=>route==='hall'?0:cups.includes(route)?3:retiredGrowth.has(route)?5:simpleGroups.findIndex(g=>g[1].some(e=>e[0]===route));
function attachMenuToggle(){const host=document.getElementById('nav');if(!host||!host.parentElement)return;let link=document.getElementById('d01-full-menu-toggle');if(!link){link=document.createElement('a');link.id='d01-full-menu-toggle';link.style.cssText='display:inline-block;padding:6px 10px;font-size:12px;color:inherit;text-decoration:underline';const u=new URL(root.location.href);const full=u.searchParams.get('menu')==='full';if(full)u.searchParams.delete('menu');else u.searchParams.set('menu','full');link.href=u.href;link.textContent=full?'간단 메뉴':'전체 메뉴';host.insertAdjacentElement('afterend',link)}link.hidden=host.hidden||!enabled();link.style.display=link.hidden?'none':'inline-block';}
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',()=>{const host=document.getElementById('nav');if(host){new MutationObserver(attachMenuToggle).observe(host,{attributes:true,attributeFilter:['hidden']});attachMenuToggle()}});
const enabled=()=>root.ELEVOS_DEV_MODE===true&&/(?:^|[?&])ui=v2(?:&|$)/.test(root.location.search);
root.ElevosNavigationD01=Object.freeze({groups:Object.freeze(/(?:^|[?&])menu=full(?:&|$)/.test(root.location.search)?simpleGroups:primaryGroups),utilities:Object.freeze(utilities),cups:Object.freeze(cups),owner,enabled,routeAllowed});
// Load the isolated growth preview after the game scripts have initialized.
if(typeof document!=='undefined'&&enabled())document.addEventListener('DOMContentLoaded',()=>{if(document.querySelector('script[data-s99-preview-loader]'))return;const script=document.createElement('script');script.dataset.s99PreviewLoader='1';script.src=new URL('ui/stat99-preview-s03.js?v=s0302',document.baseURI).href;document.head.append(script)},{once:true});
})(globalThis);
