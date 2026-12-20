/* R44 — Classic uniform-card market. Existing career state, wallet and save are authoritative. */
(function(root){
'use strict';
if(root.ElevosClassicMarketR44 || typeof viewMarket!=='function')return;
const freshFilters=()=>({position:'',nation:'',league:'',club:'',ovr:''});
const freshOwnedFilters=()=>({position:'',grade:'',lock:''});
const S={cardFilters:freshOwnedFilters(),filters:freshFilters(),tab:'cards',owner:null,cardPage:0,cardId:null,cardSort:'stat',desc:true,cardQuery:'',query:'',resultPage:0,selected:null,legacy:false};
const SIZE=10;
// A02 read/write separation: existing UI keeps its presentation and fallback.
// This gateway can prevent duplicate actions within this browser game session;
// it does not provide cross-tab or server-side exactly-once guarantees.
let commandGatewayA02=null, validateMarketPurchaseA02=null, purchaseSequenceA02=0;
const commandScriptA02=root.document?.currentScript?.src;
if(commandScriptA02){
 void import(new URL('../core/career-commands-a02.mjs',commandScriptA02).href)
  .then(({createCareerCommandGateway,validateMarketPurchase})=>{
   commandGatewayA02=createCareerCommandGateway();
   validateMarketPurchaseA02=validateMarketPurchase;
  })
  .catch(error=>root.ElevosDiagnosticsQ10?.record('market-command-a02-module',error));
}
const norm=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').replace(/[\u1100-\u1112]/g,c=>initialLetters[c.charCodeAt(0)-0x1100]).toLowerCase().replace(/[\s.·_\-'’]+/g,'');
const initialLetters='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const initials=v=>Array.from(String(v??'').normalize('NFC'),c=>{const n=c.charCodeAt(0)-44032;return n>=0&&n<11172?initialLetters[Math.floor(n/588)]:c}).join('');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const parseId=v=>(typeof v==='number'||(typeof v==='string'&&/^\d+$/.test(v.trim())))&&Number.isSafeInteger(Number(v))&&Number(v)>=0?Number(v):NaN;
const idOf=p=>parseId(p?.id);
const role=p=>ROLE_FAMILY[p.pos]||'MF';
const isSpecial=p=>!!(p.lnSpecial||p.redSpecial||p.legendSpecial||p.ballonSpecial||p.momentSpecial||p.pioneersSpecial||p.growthSpecial||p.theList202);
const eligible=p=>p&&p.id!=null&&Number.isSafeInteger(idOf(p))&&idOf(p)>=0&&p.stats&&!p.rewardKind&&!p.challengeGuestV1&&!isSpecial(p);
function clubLabel(p){return clubOf(p)?.name||p.marketOriginR44||'미소속'}
function clubOf(p){return playerClubPS04(p)||clubs.find(c=>String(c.id)===String(p.marketOriginClubR44))||null}
function grade(p){return enhancementLevel(p)}
function stat(p){return overall(p)}
function statTier(p){const n=stat(p);return n>=100?'high':n>=90?'mid':'base'}
function names(p){const raw=[p.name,p.nameKo,p.nameEn,p.nameKr,p.nameEN,p.nameKR,p.searchName];if(typeof playerKorean==='function')for(const n of raw.slice(0,3))if(n)raw.push(playerKorean(n));return [...new Set(raw.filter(Boolean).map(String))]}
function rank(p,q){if(!q)return 0;const query=norm(q);if(!query)return 0;const consonants=/^[ㄱ-ㅎ]+$/.test(query);let best=99;for(const n of names(p)){const x=norm(n),ini=norm(initials(n));if(x===query)best=Math.min(best,0);else if(x.startsWith(query)||String(n).split(/\s+/).some(part=>norm(part).startsWith(query)))best=Math.min(best,1);else if(consonants&&ini.startsWith(query))best=Math.min(best,2);else if(x.includes(query)||(consonants&&ini.includes(query)))best=Math.min(best,3)}const tokens=String(q).trim().split(/\s+/).map(norm).filter(Boolean);if(best===99&&tokens.length>1&&tokens.every(t=>names(p).some(n=>norm(n).includes(t)||(/^[ㄱ-ㅎ]+$/.test(t)&&norm(initials(n)).includes(t)))))best=3;const club=clubOf(p);if(best===99&&[clubLabel(p),club?.nameEn,club?.nameKo].some(n=>norm(n).includes(query)))best=4;return best}
/* R53: identical names are independent rows; duplicate IDs are unsafe to trade. */
function catalog(){const byId=new Map();for(const p of players){const id=idOf(p);if(!Number.isSafeInteger(id))continue;byId.set(id,byId.has(id)?null:p)}return [...byId.values()].filter(eligible)}
function source(id){const key=parseId(id);if(!Number.isSafeInteger(key))return;let match;for(const p of players){if(idOf(p)!==key)continue;if(match)return;match=p}return eligible(match)?match:undefined}
function selectedSource(){return source(S.selected)}
function catalogCard(id,g){const key=parseId(id),p=source(key);return p&&S.selected===key&&Number.isInteger(g)&&g>=1&&g<=8?cloneCard(p,g,key):null}
function duplicateNames(){const counts=new Map();for(const p of catalog()){const name=norm(p.name||p.nameKo||p.nameEn);if(name)counts.set(name,(counts.get(name)||0)+1)}return counts}
function nameCell(p,counts){const name=p.name||p.nameKo||p.nameEn||'선수',duplicate=(counts.get(norm(name))||0)>1;return '<td class="r44-name" title="'+esc([name,p.nameEn,clubLabel(p),nationOf(p),p.pos,'ID '+idOf(p)].filter(Boolean).join(' · '))+'"><span class="r53-player-name">'+esc(name)+'</span>'+(duplicate?'<small class="r53-duplicate-id">#'+idOf(p)+(p.nameEn&&norm(p.nameEn)!==norm(name)?' · '+esc(p.nameEn):'')+'</small>':'')+'</td>'}

/* R52 market: search only the ordinary catalog; filter the same +1 OVR shown in the purchase panel. */
const OVR_BANDS=[['0-69','69 이하'],['70-79','70 ~ 79'],['80-89','80 ~ 89'],['90-99','90 ~ 99'],['100-999','100 이상']];
const ROLE_LABELS=[['GK','골키퍼 (GK)'],['DF','수비수 (DF)'],['MF','미드필더 (MF)'],['FW','공격수 (FW)']];
const sortedOptions=entries=>entries.sort((a,b)=>String(a[1]).localeCompare(String(b[1]),'ko'));
function nationOf(p){return String(p.nationality??'').trim()}
function leagueOf(c){return c?.league==null?'':String(c.league)}
function baseStat(p){return stat(cloneCard(p,1,idOf(p)))}
function activeSearch(){return !!S.query.trim()||Object.values(S.filters).some(Boolean)}
function matchingFilters(p,f){
 const c=clubOf(p);
 if(f.position&&String(p.pos)!==f.position&&role(p)!==f.position)return false;
 if(f.nation&&nationOf(p)!==f.nation)return false;
 if(f.league&&leagueOf(c)!==f.league)return false;
 if(f.club&&String(c?.id??'')!==f.club)return false;
 if(f.ovr){const [min,max]=f.ovr.split('-').map(Number),v=baseStat(p);if(!Number.isFinite(v)||v<min||v>max)return false}
 return true
}
function hits(){if(!activeSearch())return [];const q=S.query.trim();return catalog().filter(p=>matchingFilters(p,S.filters)).map(p=>({p,r:rank(p,q)})).filter(x=>x.r<99).sort((a,b)=>a.r-b.r||String(a.p.name).localeCompare(String(b.p.name),'ko')||idOf(a.p)-idOf(b.p)).map(x=>x.p)}
function filterOptions(key){
 switch(key){
 case 'position':return ROLE_LABELS.concat(Object.keys(ROLE_FAMILY).filter(k=>k!=='GK').map(k=>[k,k]));
 case 'nation':return sortedOptions([...new Set(catalog().map(nationOf).filter(Boolean))].map(n=>[n,n]));
 case 'league':return typeof LEAGUES==='undefined'?[]:LEAGUES.map((l,i)=>[String(i),l[0]+' · '+l[1]]);
 case 'club':return sortedOptions(clubs.filter(c=>!S.filters.league||leagueOf(c)===S.filters.league).map(c=>[String(c.id),c.name]));
 case 'ovr':return OVR_BANDS;
 default:return []
 }
}
function optionMarkup(key){return '<option value="">전체</option>'+filterOptions(key).map(([v,label])=>'<option value="'+esc(v)+'"'+(S.filters[key]===v?' selected':'')+'>'+esc(label)+'</option>').join('')}
function filterMarkup(){return '<div class="r52-market-filters" aria-label="상세 검색 조건">'+[['position','포지션'],['nation','국적'],['league','리그'],['club','구단'],['ovr','평균 능력치 (+1)']].map(([key,label])=>'<label for="r52-filter-'+key+'"><span>'+label+'</span><select id="r52-filter-'+key+'" onchange="ElevosClassicMarketR44.filter(\''+key+'\',this.value)">'+optionMarkup(key)+'</select></label>').join('')+'</div>'}
function refreshSearch(){S.selected=null;S.resultPage=0;replace('r44-profile',profile(null,'auction'));replace('r44-results',searchResults());replace('r44-grades',gradeList(null))}
function filter(key,value){if(!Object.hasOwn(S.filters,key))return;const v=String(value??'');if(v&&!filterOptions(key).some(([k])=>k===v))return;if(S.filters[key]===v)return;S.filters[key]=v;if(key==='league'){S.filters.club='';const el=document.getElementById('r52-filter-club');if(el)el.innerHTML=optionMarkup('club')}refreshSearch()}

function directFace(p){return [p.faceImage,p.faceUrl,p.portraitImage,p.portraitUrl,p.photoUrl].find(v=>typeof v==='string'&&/^(https:\/\/|\.\.?\/|\/?assets\/)[^\s<>"']+$/i.test(v.trim()))?.trim()||''}
function portrait(p){const label=esc((p.name||'선수')+' 얼굴'),direct=directFace(p),fallback='<svg viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" fill="#fff"/><circle cx="40" cy="29" r="15" fill="#b9bdc1"/><path d="M12 80V71c0-15 13-23 28-23s28 8 28 23v9" fill="#b9bdc1"/></svg>';let markup='';try{markup=root.ElevosFaceR49?.render(p,80,{direct:false})||avatar(p,80)||''}catch{}return '<div class="r44-face" role="img" aria-label="'+label+'"><span class="r44-face-placeholder">'+fallback+'</span><span class="r44-face-layer">'+markup.replace(/loading="lazy"/g,'loading="eager"')+'</span>'+(direct?'<img class="r44-face-direct" alt="" loading="eager" decoding="async" src="'+esc(direct)+'" onerror="this.hidden=true">':'')+'</div>'}
function cloneCard(p,g,id){
 const c={id,club:null,name:p.name,nameEn:p.nameEn,nameKo:p.nameKo,pos:p.pos,age:p.age,nationality:p.nationality,height:p.height,weight:p.weight,foot:p.foot,portraitPreset:p.portraitPreset,faceImage:directFace(p)||undefined,identityFace:playerFaceKey(p),identityKey:playerIdentity(p),stats:{...p.stats},detail:{...(p.growthBase||detailed(p))},statSchemaS02:p.statSchemaS02,packTier:marketGrade(p),sourcePackTier:marketGrade(p),potential:p.potential,level:1,xp:0,pts:0,enhancementLevel:g,stars:1,locked:false,marketOriginR44:clubLabel(p),marketOriginClubR44:clubOf(p)?.id??p.club,marketSourceIdR53:idOf(p)};
 if(!Number.isFinite(c.age))c.age=25;
 return c
}
function quote(p,g){
 if(!eligible(p)||!Number.isInteger(g)||g<1||g>8)return NaN;
 const base=cloneCard(p,1,idOf(p)),card=cloneCard(p,g,idOf(p)),valuation=transferFeeGBP(base),baseSale=storedCardPrice(base,1),sale=storedCardPrice(card,g),investment=cardUpgradeInvestmentR55(base,g,true);
 if(![valuation,baseSale,sale,investment].every(Number.isFinite)||valuation<0||baseSale<=0||sale<=0||investment<0)return NaN;
 const fee=Math.ceil(Math.max(40,Math.max(valuation,baseSale*1.25)+investment*1.25,sale*1.25)/5)*5;
 return Number.isSafeInteger(fee)&&fee>0?fee:NaN
}
function nextId(){let n=0;for(const list of [players,coachCards,youthVault])for(const p of list){const id=idOf(p);if(Number.isSafeInteger(id))n=Math.max(n,id)}if(n>=Number.MAX_SAFE_INTEGER)throw Error('player ID limit');return n+1}
function profile(p,mode){if(!p)return '<div class="r44-profile r44-blank">선수를 선택하세요.</div>';const c=clubOf(p),card=mode==='auction'?cloneCard(p,1,idOf(p)):p;return '<div class="r44-profile" data-player-id="'+idOf(p)+'">'+portrait(card)+'<div class="r44-profile-kit">'+retroUniformBadgeR16(card)+'</div><div class="r44-profile-copy"><strong>'+esc(p.name)+'</strong><span class="r44-profile-club">'+(c?'<span class="r44-club-mark">'+shield(c)+'</span>':'')+'<span>'+esc(clubLabel(p))+'</span></span><small>'+esc(p.nationality||'')+' · '+esc(p.pos)+(mode==='auction'?' · #'+idOf(p):'')+'</small>'+(mode==='auction'?button('선수 정보','ElevosClassicPlayerDetailR45.openCatalog('+idOf(p)+',1)',false,'r53-profile-info'):'')+'</div><div class="r44-profile-stat"><small>평균 능력치</small><b class="r47-stat-total r47-stat-'+statTier(card)+'">'+stat(card)+'</b></div></div>'}
function pos(p){return '<span class="r44-pos" data-role="'+esc(role(p))+'"><i></i>'+esc(p.pos)+'</span>'}
function button(label,action,disabled=false,cls=''){return '<button type="button" class="r44-btn '+cls+'" onclick="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>'}
function pager(current,total,method,count,suffix){return '<div class="r44-pager"><span>'+count+suffix+'</span><div>'+button('◀◀','ElevosClassicMarketR44.'+method+'(0)',current===0)+button('◀ 이전','ElevosClassicMarketR44.'+method+'('+Math.max(0,current-1)+')',current===0)+'<b>'+(current+1)+' / '+total+'</b>'+button('다음 ▶','ElevosClassicMarketR44.'+method+'('+Math.min(total-1,current+1)+')',current>=total-1)+button('▶▶','ElevosClassicMarketR44.'+method+'('+(total-1)+')',current>=total-1)+'</div><span></span></div>'}
/* R54 market: compact card inventory, exact selected ID, combined filters. */
const OWNED_SORTS=['lock','grade','position','name','stat','season','club'];
function ownedCatalog(){const ids=new Map();for(const p of coachCards){const id=idOf(p);if(Number.isSafeInteger(id))ids.set(id,ids.has(id)?null:p)}return [...ids.values()].filter(p=>p&&!p.rewardKind&&p.stats)}
function ownedSource(id){const key=parseId(id);return Number.isSafeInteger(key)?ownedCatalog().find(p=>idOf(p)===key):undefined}
function ownedOptions(key){switch(key){case 'position':return ROLE_LABELS.concat(Object.keys(ROLE_FAMILY).filter(k=>k!=='GK').map(k=>[k,k]));case 'grade':return Array.from({length:10},(_,i)=>[String(i+1),'+'+(i+1)]);case 'lock':return [['locked','잠금'],['unlocked','미잠금']];default:return []}}
function sortCards(cards=ownedCatalog()){
 const q=S.cardQuery.trim(),f=S.cardFilters,rows=cards.filter(p=>(!q||rank(p,q)<99)&&(!f.position||p.pos===f.position||role(p)===f.position)&&(!f.grade||String(grade(p))===f.grade)&&(!f.lock||(f.lock==='locked')===!!p.locked));
 const d=S.desc?-1:1,values=S.cardSort==='stat'?new Map(rows.map(p=>[p,stat(p)])):null;
 return rows.sort((a,b)=>{let v=0;switch(S.cardSort){case'name':v=String(a.name).localeCompare(String(b.name),'ko');break;case'grade':v=grade(a)-grade(b);break;case'position':v=String(a.pos).localeCompare(String(b.pos));break;case'club':v=clubLabel(a).localeCompare(clubLabel(b),'ko');break;case'lock':v=Number(!!a.locked)-Number(!!b.locked);break;case'season':v=String(specialLabel(a)).localeCompare(String(specialLabel(b)),'ko');break;default:v=values.get(a)-values.get(b)}return d*v||idOf(a)-idOf(b)})
}
function header(label,key){const active=S.cardSort===key;return '<th scope="col" aria-sort="'+(active?(S.desc?'descending':'ascending'):'none')+'"><button type="button" data-owned-sort="'+key+'" onclick="ElevosClassicMarketR44.sort(\''+key+'\')">'+label+(active?(S.desc?' ▼':' ▲'):'')+'</button></th>'}
function ownedFilterControls(){return '<div class="r54-owned-filters" aria-label="카드 검색 조건">'+[['position','포지션'],['grade','강화'],['lock','잠금 상태']].map(([key,label])=>'<label for="r54-owned-'+key+'"><span>'+label+'</span><select id="r54-owned-'+key+'" onchange="ElevosClassicMarketR44.ownedFilter(\''+key+'\',this.value)"><option value="">전체</option>'+ownedOptions(key).map(([v,name])=>'<option value="'+esc(v)+'"'+(S.cardFilters[key]===v?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>').join('')+button('초기화','ElevosClassicMarketR44.resetOwned()')+'</div>'}
function lockButton(p){const locked=!!p.locked,label=(locked?'잠금 해제':'카드 잠금')+' · '+p.name;return '<button type="button" class="r44-btn r54-lock '+(locked?'locked':'')+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" aria-pressed="'+locked+'" onclick="ElevosClassicMarketR44.lock('+idOf(p)+')" '+(simState?'disabled':'')+'><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1"/><path d="'+(locked?'M5 7V5a3 3 0 0 1 6 0v2':'M5 7V5a3 3 0 0 1 6 0')+'"/></svg></button>'}
function ownedActions(p){const blocked=!p||!!p.locked||!!simState,id=p?idOf(p):0,action=k=>"ElevosClassicMarketR44.ownedAction('"+k+"',"+id+")";return '<div class="r54-owned-selection"><strong>'+esc(p?p.name+' +'+grade(p):'선수를 선택하세요.')+'</strong><span>'+(p?(p.locked?'잠금 상태 · 관리 제한':'판매가 '+esc(formatGBP(storedCardPrice(p,grade(p))))):'')+'</span></div><div class="r54-owned-actions">'+button('선수 정보',action('info'),!p)+button('선수단 등록',action('register'),blocked)+button('강화',action('enhance'),blocked||(!p||grade(p)>=10))+button('카드 판매',action('sell'),blocked)+button('재활용','go(\'trade\')',!!simState)+button('전체 보관함','go(\'cards\')')+'</div>'}
function ownedMarkup(){
 const catalogRows=ownedCatalog(),all=sortCards(catalogRows),pages=Math.max(1,Math.ceil(all.length/SIZE));S.cardPage=Math.max(0,Math.min(S.cardPage,pages-1));const rows=all.slice(S.cardPage*SIZE,(S.cardPage+1)*SIZE),p=rows.find(x=>idOf(x)===S.cardId)||rows[0];S.cardId=p?idOf(p):null;
 const body=rows.map(x=>{const id=idOf(x),v=stat(x),tier=v>=100?'high':v>=90?'mid':'base';return '<tr data-owned-id="'+id+'" tabindex="0" class="'+(x===p?'on':'')+'" aria-selected="'+(x===p)+'" onclick="ElevosClassicMarketR44.card('+id+')" onkeydown="if(event.target===this&&(event.key===\'Enter\'||event.key===\' \')){event.preventDefault();ElevosClassicMarketR44.card('+id+')}"><td onclick="event.stopPropagation()">'+lockButton(x)+'</td><td>'+retroUniformBadgeR16(x)+'</td><td>'+pos(x)+'</td><td class="r44-name" title="'+esc(x.name)+'">'+esc(x.name)+'</td><td class="r47-stat-total r47-stat-'+tier+'">'+v+'</td><td title="'+esc(specialLabel(x))+'">'+esc(specialLabel(x))+'</td><td class="r44-team" title="'+esc(clubLabel(x))+'">'+esc(clubLabel(x))+'</td><td onclick="event.stopPropagation()">'+button('정보',"ElevosClassicMarketR44.ownedAction('info',"+id+")")+'</td></tr>'}).join('');
 const excluded=coachCards.filter(x=>x&&!x.rewardKind).length-catalogRows.length,count='검색 '+all.length.toLocaleString('ko-KR')+' / 보유 '+catalogRows.length.toLocaleString('ko-KR')+'장',list=ownedList(body,pages,all.length)+(excluded>0?'<div class="r44-note" role="status">식별 정보 확인이 필요한 카드 '+excluded+'장은 관리 목록에서 제외됩니다.</div>':''),actions=ownedActions(p);
 return {profile:profile(p,'cards'),list,actions,count,body:'<div class="r44-toolbar"><label for="r44-owned-query">카드 검색</label><input id="r44-owned-query" type="search" autocomplete="off" value="'+esc(S.cardQuery)+'" placeholder="선수명 / 구단" oninput="if(!event.isComposing)ElevosClassicMarketR44.filterOwned(this.value)" oncompositionend="ElevosClassicMarketR44.filterOwned(this.value)"><span id="r54-owned-count" aria-live="polite">'+count+'</span></div>'+ownedFilterControls()+'<div id="r44-owned-list">'+list+'</div><div class="r44-bottom r54-owned-bottom" id="r54-owned-actions">'+actions+'</div>'}
}
function ownedList(body,pages,n){return '<div class="r44-table-scroll"><table class="r44-table"><thead><tr>'+header('잠금','lock')+header('등급','grade')+header('포지션','position')+header('이름','name')+header('OVR','stat')+header('카드 종류','season')+header('팀 이름','club')+'<th scope="col">정보</th></tr></thead><tbody>'+body+'</tbody></table>'+(!n?'<div class="r44-empty">'+(S.cardQuery||Object.values(S.cardFilters).some(Boolean)?'검색 조건에 맞는 카드가 없습니다.':'보유 선수 카드가 없습니다.')+'</div>':'')+'</div>'+pager(S.cardPage,pages,'ownedPage',n,'장')}
function refreshOwned(focusSelector){const m=ownedMarkup(),scroll=document.querySelector?.('#r44-owned-list .r44-table-scroll'),left=scroll?.scrollLeft||0;replace('r44-profile',m.profile);replace('r44-owned-list',m.list);replace('r54-owned-actions',m.actions);const count=document.getElementById('r54-owned-count');if(count)count.textContent=m.count;const next=document.querySelector?.('#r44-owned-list .r44-table-scroll');if(next)next.scrollLeft=left;if(focusSelector)document.querySelector?.(focusSelector)?.focus({preventScroll:true})}
function retainOwnedPage(){const all=sortCards(),i=all.findIndex(p=>idOf(p)===S.cardId);S.cardPage=i<0?0:Math.floor(i/SIZE)}
function ownedFilter(key,value){if(!Object.hasOwn(S.cardFilters,key))return;const v=String(value??'');if(v&&!ownedOptions(key).some(([x])=>x===v))return;if(S.cardFilters[key]===v)return;S.cardFilters[key]=v;retainOwnedPage();refreshOwned()}
function resetOwned(){S.cardFilters=freshOwnedFilters();S.cardQuery='';S.cardPage=0;S.cardId=null;const q=document.getElementById('r44-owned-query');if(q)q.value='';for(const key of Object.keys(S.cardFilters)){const el=document.getElementById('r54-owned-'+key);if(el)el.value=''}refreshOwned();q?.focus()}
function ownedAction(action,id){const p=ownedSource(id);if(!p||manager===null)return;if(action==='info')return openPitchPlayer(p.id,'card');if(p.locked||simState)return;if(action==='register')return registerStoredCard(p.id);if(action==='enhance'&&grade(p)<10)return enhanceStoredCard(p.id);if(action==='sell')return tm04Confirm(p.id)}
function ownedLock(id){const p=ownedSource(id);if(!p||manager===null||simState)return;const old=p.locked,oldRecycle=recycleIds.slice(),oldSales=batchSellIds.slice();p.locked=!p.locked;recycleIds=recycleIds.filter(x=>parseId(x)!==idOf(p));batchSellIds=batchSellIds.filter(x=>parseId(x)!==idOf(p));let saved=false;try{saved=!!save(true)}catch(_){}if(!saved){if(old===undefined)delete p.locked;else p.locked=old;recycleIds=oldRecycle;batchSellIds=oldSales;showGameDialog('잠금 저장 실패',[['안내','기존 잠금 상태를 복구했습니다. 다시 시도해 주세요.']]);return}retainOwnedPage();refreshOwned('[data-owned-id="'+idOf(p)+'"] .r54-lock')}
function searchResults(){
 const all=hits(),pages=Math.max(1,Math.ceil(all.length/SIZE));S.resultPage=Math.max(0,Math.min(S.resultPage,pages-1));const rows=all.slice(S.resultPage*SIZE,(S.resultPage+1)*SIZE),counts=duplicateNames();
 if(!activeSearch())return '<div class="r44-empty r44-search-empty">선수명을 입력하거나 상세 검색 조건을 선택하세요.</div>';
 if(!all.length){const q=S.query.trim(),filtered=Object.values(S.filters).some(Boolean),regular=q?catalog().filter(p=>rank(p,q)<99):[],special=q?[...players,...coachCards,...youthVault].filter(p=>p&&isSpecial(p)&&!p.rewardKind&&rank(p,q)<99):[];const unique=[...new Map(special.map(p=>[norm(p.name||p.nameKo||p.nameEn),p])).values()].slice(0,5);return '<div class="r44-empty r44-search-empty">검색 조건에 맞는 일반 선수가 없습니다.'+(filtered&&regular.length?' 상세 조건 초기화 후 '+regular.length+'명을 확인할 수 있습니다.':unique.length?' 특별 시즌 선수: '+unique.map(p=>esc(p.name||p.nameKo||p.nameEn)).join(', ')+' · 일반 경매 구매 대상이 아닙니다.':' 이름이나 상세 조건을 변경해 주세요.')+'</div>';}
 return '<div class="r44-result-scroll"><table class="r44-table r44-results"><thead><tr><th>포지션</th><th>이름</th><th>국적</th><th>팀 이름</th><th>OVR</th><th>상세</th></tr></thead><tbody>'+rows.map(p=>'<tr data-player-id="'+idOf(p)+'" tabindex="0" class="'+(S.selected===idOf(p)?'on':'')+'" aria-selected="'+(S.selected===idOf(p))+'" onclick="ElevosClassicMarketR44.select('+idOf(p)+')" onkeydown="if(event.target===this&&event.key===\'Enter\')ElevosClassicMarketR44.select('+idOf(p)+')"><td>'+pos(p)+'</td>'+nameCell(p,counts)+'<td title="'+esc(nationOf(p))+'">'+esc(nationOf(p)||'–')+'</td><td class="r44-team" title="'+esc(clubLabel(p))+'">'+esc(clubLabel(p))+'</td><td class="r47-stat-total r47-stat-'+statTier(cloneCard(p,1,idOf(p)))+'">'+baseStat(p)+'</td><td>'+button('상세검색','event.stopPropagation();ElevosClassicMarketR44.select('+idOf(p)+')')+'</td></tr>').join('')+'</tbody></table></div>'+pager(S.resultPage,pages,'resultPage',all.length,'명')
}
function gradeList(p){if(!p)return '<div class="r44-empty r44-grade-empty">검색 결과에서 선수를 선택하면 +1 ~ +8 카드의 가격을 확인할 수 있습니다.</div>';const rows=Array.from({length:8},(_,i)=>{const g=i+1,card=cloneCard(p,g,idOf(p)),fee=quote(p,g),valid=Number.isSafeInteger(fee)&&fee>0,affordable=valid&&Number.isFinite(walletGBP)&&walletGBP>=fee;return '<tr><td>'+retroUniformBadgeR16(card)+'</td><td class="r44-name"><button type="button" class="r44-detail-link" onclick="ElevosClassicPlayerDetailR45.openCatalog('+idOf(p)+','+g+')" aria-label="'+esc(p.name)+' +'+g+' 선수 정보">'+esc(p.name)+'</button></td><td>'+pos(p)+'</td><td class="r47-stat-total r47-stat-'+statTier(card)+'">'+stat(card)+'</td><td class="r44-price"><span>'+(valid?formatGBP(fee):'가격 확인 필요')+'</span><small class="r55-resale-price">판매 '+formatGBP(storedCardPrice(card,g))+'</small></td><td>'+button(valid?(affordable?'구매':'LP 부족'):'불가',valid?'ElevosClassicMarketR44.buy('+idOf(p)+','+g+','+fee+')':'void(0)',!!simState||!affordable)+'</td></tr>'}).join('');
 return '<div class="r44-grade-title"><b>'+esc(p.name)+' · '+esc(clubLabel(p))+' · #'+idOf(p)+' · 강화 등급별 구매</b><span>구매 시 카드함 즉시 지급</span></div><div class="r44-table-scroll r44-grade-scroll"><table class="r44-table"><thead><tr><th>등급</th><th>이름</th><th>포지션</th><th>OVR</th><th>구매가</th><th>거래</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="r44-note">일반 선수 NPC 카드 · +1 ~ +8 구매 가능 · +9/+10은 LP 강화로 도전 · 보유 '+formatGBP(walletGBP)+'</div>'
}
function legacyMarkup(){const s=marketEnsure();const rare=(s.rare||[]).map(p=>'<div class="r44-rare-row">'+avatar(p,34)+retroUniformBadgeR16(p)+'<b>'+esc(p.name)+'</b><span>'+formatGBP(p.marketFee)+'</span>'+button('영입','buyRareMarket('+idOf(p)+')',!!simState||walletGBP<p.marketFee)+button('보류','holdMarketV37('+idOf(p)+')',!!simState)+'</div>').join('');return '<details class="r44-legacy" '+(S.legacy?'open':'')+' ontoggle="ElevosClassicMarketR44.legacy(this.open)"><summary>특별 매물 · 기존 입찰 및 거래 내역</summary><div class="r44-legacy-inner">'+(rare||'<div class="r44-note">현재 특별 매물이 없습니다.</div>')+transferWindowSummary()+tm05BidList()+marketHeldHTMLV37()+pendingTransfersHTML()+'</div></details>'}
function auctionMarkup(){const p=selectedSource();if(!p)S.selected=null;return {profile:profile(p,'auction'),body:'<div class="r44-toolbar"><label for="r44-query">선수명</label><input type="search" id="r44-query" autocomplete="off" value="'+esc(S.query)+'" placeholder="선수명 / 초성 / 영문 / 구단" oninput="if(!event.isComposing)ElevosClassicMarketR44.search(this.value)" oncompositionend="ElevosClassicMarketR44.search(this.value)" onkeydown="if(event.key===\'Enter\'&&!event.isComposing&&event.keyCode!==229){event.preventDefault();ElevosClassicMarketR44.enter()}">'+button('검색','ElevosClassicMarketR44.enter()')+button('초기화','ElevosClassicMarketR44.clear()')+'</div>'+filterMarkup()+'<div id="r44-results" aria-live="polite">'+searchResults()+'</div><div id="r44-grades">'+gradeList(p)+'</div>'+legacyMarkup()}}
function view(){if(manager===null)return viewStart();if(S.owner!==manager){Object.assign(S,{owner:manager,tab:'cards',cardPage:0,cardId:null,cardQuery:'',cardFilters:freshOwnedFilters(),cardSort:'stat',desc:true,query:'',resultPage:0,selected:null,legacy:false,filters:freshFilters()})}const m=S.tab==='cards'?ownedMarkup():auctionMarkup();return '<section class="r44-market" aria-label="유니폼 카드 이적시장"><div class="r44-title"><span>유니폼카드</span><b>보유 '+formatGBP(walletGBP)+'</b></div><div id="r44-profile">'+m.profile+'</div><nav class="r44-tabs" aria-label="선수 거래"><button type="button" class="'+(S.tab==='cards'?'on':'')+'" aria-pressed="'+(S.tab==='cards')+'" onclick="ElevosClassicMarketR44.tab(\'cards\')">내 유니폼카드</button><button type="button" class="'+(S.tab==='auction'?'on':'')+'" aria-pressed="'+(S.tab==='auction')+'" onclick="ElevosClassicMarketR44.tab(\'auction\')">경매시장</button></nav>'+m.body+'</section>'}
function replace(id,markup){const el=document.getElementById(id);if(el)el.innerHTML=markup}
function filterOwned(q){q=String(q??'');if(q===S.cardQuery)return;S.cardQuery=q;retainOwnedPage();refreshOwned()}
function search(q){q=String(q??'');if(q===S.query)return;S.query=q;refreshSearch()}
function select(id){const p=source(id);if(!p||!hits().includes(p))return;S.selected=idOf(p);replace('r44-profile',profile(p,'auction'));replace('r44-results',searchResults());replace('r44-grades',gradeList(p))}
function enter(){const input=document.getElementById('r44-query');if(input)search(input.value);const rows=hits();if(rows.some(p=>idOf(p)===S.selected))return;if(rows.length===1){S.resultPage=0;select(idOf(rows[0]))}else{S.resultPage=0;replace('r44-results',searchResults())}}
function buy(id,g,quoted){if(manager===null||S.owner!==manager||S.tab!=='auction'||simState||!Number.isInteger(g)||g<1||g>8)return;const p=source(id);if(!p||S.selected!==idOf(p))return;const fee=quote(p,g),buyer=manager;if(!Number.isSafeInteger(fee)||fee<=0||fee!==quoted||!Number.isFinite(walletGBP)||walletGBP<fee){showGameDialog('구매 조건 확인',[['안내','구매 가격과 보유 LP를 확인해 주세요.']]);return}let done=false;
 economyConfirm('유니폼 카드 구매',[['선수',p.name],['구단',clubLabel(p)],['국적 · 포지션',(nationOf(p)||'–')+' · '+p.pos],['선수 ID','#'+idOf(p)],['강화 등급','+'+g],['구매 금액',formatGBP(fee)],['구매 후 잔액',formatGBP(walletGBP-fee)],['지급','내 유니폼카드']],()=>{
 if(done)return;done=true;if(simState||manager!==buyer||S.owner!==buyer||S.tab!=='auction'||S.selected!==idOf(p)||source(id)!==p||quote(p,g)!==fee||!Number.isFinite(walletGBP)||walletGBP<fee)return showGameDialog('구매 조건 변경',[['안내','다시 검색해 주세요.']]);
 const oldWallet=walletGBP,oldCards=coachCards.slice(),oldLog=economyLog.slice();let card;
 const mutatePurchaseA02=()=>{
  card=cloneCard(p,g,nextId());normalizePlayerBody45(card);ensurePlayerSkills(card);
  if(grade(card)!==g||storedCardPrice(card,g)>=fee)throw Error('purchase price/grade');
  walletGBP-=fee;coachCards.push(card);logEconomy('이적시장 영입',-fee,p.name+' +'+g);
  return card.id;
 };
 const rollbackPurchaseA02=()=>{walletGBP=oldWallet;coachCards=oldCards;economyLog=oldLog};
 if(commandGatewayA02&&validateMarketPurchaseA02){
  const result=commandGatewayA02.execute({
   key:'market.purchase:'+buyer+':'+(++purchaseSequenceA02),kind:'market.purchase',
   check:()=>manager===buyer&&S.owner===buyer&&S.tab==='auction'&&S.selected===idOf(p)&&
    !simState&&source(id)===p&&quote(p,g)===fee&&validateMarketPurchaseA02({managerId:buyer,playerId:idOf(p),grade:g,fee,wallet:walletGBP}),
   apply:mutatePurchaseA02,
   verify:()=>walletGBP===oldWallet-fee&&coachCards.length===oldCards.length+1&&
    coachCards.includes(card)&&idOf(card)!==idOf(p)&&grade(card)===g&&economyLog.length===oldLog.length+1,
   persist:()=>save(true)===true,
   rollback:rollbackPurchaseA02,
   verifyRollback:()=>walletGBP===oldWallet&&coachCards.length===oldCards.length&&economyLog.length===oldLog.length,
   recover:()=>save(true)===true
  });
  if(!result.ok){
   const message=result.reason==='recovery-required'?
    '저장 상태를 확인할 수 없습니다. 추가 구매를 중단하고 저장 기록을 확인해 주세요.':
    result.reason==='stale'?'구매 조건이 변경되었습니다. 다시 검색해 주세요.':'기존 카드와 잔액을 복구했습니다.';
   showGameDialog(result.reason==='recovery-required'?'저장 상태 확인 필요':'구매 저장 실패',[['안내',message]]);
   return;
  }
 }else{
  // Pre-gateway browser compatibility: preserve the tested legacy action path.
  try{mutatePurchaseA02();if(!save(true))throw Error('save');}
  catch(e){rollbackPurchaseA02();try{save()}catch(_){}showGameDialog('구매 저장 실패',[['안내','기존 카드와 잔액을 복구했습니다.']]);return}
 }
 S.tab='cards';S.cardQuery='';S.cardFilters=freshOwnedFilters();S.cardSort='stat';S.desc=true;S.cardId=idOf(card);S.cardPage=Math.max(0,Math.floor(sortCards().indexOf(card)/SIZE));render();showGameDialog('카드 구매 완료',[['선수',p.name+' +'+g],['구매 금액',formatGBP(fee)],['지급','내 유니폼카드']])
 },'구매','게임 시스템에서 일반 선수 카드를 구매합니다. 원본 구단의 선수는 이동하지 않습니다.')
}
const oldGo=go,oldDiscovery=marketDiscoveryV37;
root.ElevosClassicMarketR44=Object.freeze({tab(t){S.tab=t==='auction'?'auction':'cards';render()},card(id){const p=ownedSource(id);if(!p)return;const i=sortCards().indexOf(p);if(i<0)return;S.cardId=idOf(p);S.cardPage=Math.floor(i/SIZE);refreshOwned('[data-owned-id="'+S.cardId+'"]')},ownedPage(n){if(!Number.isInteger(n))return;S.cardPage=n;S.cardId=null;refreshOwned()},sort(k){if(!OWNED_SORTS.includes(k))return;if(S.cardSort===k)S.desc=!S.desc;else{S.cardSort=k;S.desc=!['name','position','club','season'].includes(k)}retainOwnedPage();refreshOwned('[data-owned-sort="'+k+'"]')},lock:ownedLock,ownedFilter,resetOwned,ownedAction,filterOwned,search,filter,select,enter,clear(){S.query='';S.filters=freshFilters();S.selected=null;S.resultPage=0;render();document.getElementById('r44-query')?.focus()},resultPage(n){S.resultPage=n;replace('r44-results',searchResults())},buy,legacy(open){S.legacy=!!open},rank,initials,quote,cloneCard,catalogCard});
viewMarket=view;
go=function(p){if(p==='market'&&page!=='market'){S.tab='cards';S.cardPage=0;S.cardId=null;S.cardQuery='';S.cardFilters=freshOwnedFilters();S.query='';S.filters=freshFilters();S.resultPage=0;S.selected=null;S.legacy=false}return oldGo.apply(this,arguments)};
marketOpenRare=function(){if(manager===null)return;go('market');S.tab='auction';S.legacy=true;render()};
marketDiscoveryV37=function(){if(S.tab==='auction'&&S.legacy)return oldDiscovery.apply(this,arguments)};
if(page==='market'&&manager!==null)render();
})(globalThis);
