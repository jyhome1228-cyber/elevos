/* S03-02: read-only career preview; allocations are sandboxed in memory. */
(function(root){'use strict';
let assets;
function loadAssets(){
 if(assets)return assets;
 assets=new Promise((resolve,reject)=>{
  if(!document.querySelector('link[data-s99-css]')){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('ui/stat99-s02.css?v=s0302',document.baseURI).href;css.dataset.s99Css='1';document.head.append(css)}
  if(root.ElevosStat99S02)return resolve(root.ElevosStat99S02);
  const script=document.createElement('script');script.src=new URL('engine/stat99-s02.js?v=s0302',document.baseURI).href;script.onload=()=>root.ElevosStat99S02?resolve(root.ElevosStat99S02):reject(new Error('module'));script.onerror=()=>{script.remove();reject(new Error('load'))};document.head.append(script);
 }).catch(e=>{assets=null;throw e});return assets;
}
function authorized(){return typeof cloudLocalUid!=='undefined'&&!!cloudLocalUid&&typeof manager!=='undefined'&&manager!==null&&!document.getElementById('elevos-entry')&&root.ElevosCloud?.isAuthenticatedCareer?.(cloudLocalUid)===true}
function selected(){if(!authorized()||typeof selectedPlayer==='undefined'||typeof players==='undefined'||typeof simState==='undefined'||simState||root.ElevosPitchD0801?.isActive?.())return null;return players.find(p=>p.id===selectedPlayer&&p.club===manager)||null}
async function openPreview(button){
 const original=selected();if(!original)return;const uid=cloudLocalUid;button.disabled=true;
 try{
  const api=await loadAssets();if(!authorized()||uid!==cloudLocalUid||selected()!==original)return;
  const copy=JSON.parse(JSON.stringify(original));copy.detail={...detailed(copy)};
  const keys=OVR_KEYS[copy.pos]||OVR_KEYS.CM,eligible=growthKeysM30(copy);
  const groups=Object.fromEntries(Object.entries(ATTRIBUTE_GROUPS).map(([g,a])=>[g,a.filter(([k])=>eligible.includes(k))]));
  let player=api.preview(copy,eligible);
  const dlg=document.createElement('dialog');dlg.id='s99-preview-dialog';dlg.setAttribute('aria-label','99 능력치 육성 미리보기');dlg.style.cssText='width:min(460px,calc(100vw - 32px));max-height:85vh;overflow:auto;padding:16px;border:1px solid #aab8c8;border-radius:6px;background:#f2f5f8;color:#233143;box-sizing:border-box';
  const header=document.createElement('div');header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px';const label=document.createElement('strong');label.textContent='99 능력치 미리보기';const close=document.createElement('button');close.type='button';close.textContent='닫기';close.className='btn sub';close.onclick=()=>dlg.close();header.append(label,close);
  const note=document.createElement('p');note.textContent='현재 선수의 복사본입니다. 포인트 배분은 실제 계정에 저장되지 않습니다.';note.style.cssText='font-size:13px;line-height:1.5';
  const xpControls=document.createElement('div');xpControls.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:12px 0';const xpStatus=document.createElement('p');xpStatus.setAttribute('role','status');
  const need=playerLevelXpNeedP21();
  for(const [label,amount] of [['경기 경험치 +30',30],['레벨업 테스트',need]]){const b=document.createElement('button');b.type='button';b.className='btn sub';b.textContent=label;b.onclick=()=>{if(!authorized()||uid!==cloudLocalUid){dlg.close();return}const before=player;player=api.gainXP(player,amount,need);xpStatus.textContent='레벨 '+before.level+' → '+player.level+' · 획득 '+(player.pts-before.pts)+' PT';renderPanel()};xpControls.append(b)}
  const panel=document.createElement('div');function renderPanel(){panel.innerHTML=api.growthPanel(player,groups,keys,{xpNeed:playerLevelXpNeedP21()})}renderPanel();
  panel.addEventListener('click',event=>{const b=event.target.closest('button[data-stat99-key]');if(!b||b.disabled)return;if(!authorized()||uid!==cloudLocalUid){dlg.close();return}player=api.allocate(player,b.dataset.stat99Key,eligible);renderPanel()});
  dlg.append(header,note,xpControls,xpStatus,panel);dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.append(dlg);dlg.showModal();
 }catch(e){console.warn('S99 preview',e);if(button.isConnected)button.textContent='미리보기 다시 시도'}finally{button.disabled=false}
}
// S03-08: run a real pitch session from 99-scale snapshots without career settlement.
async function openMatchPreview(button){
 if(!authorized()||simState||pendingReward||root.ElevosPitchD0801?.isActive?.())return;
 const uid=cloudLocalUid;button.disabled=true;
 try{
  const api=await loadAssets();
  if(!authorized()||uid!==cloudLocalUid||simState||pendingReward||root.ElevosPitchD0801?.isActive?.())return;
  const context=directMatchContextD07();
  const teams=context.teams.map(team=>{
   const adapt=row=>{
    const source=players.find(p=>p.id===row.id&&p.club===team.id);if(!source)throw Error('선수 정보를 찾을 수 없습니다.');
    const copy=JSON.parse(JSON.stringify(source));copy.detail={...detailed(copy)};
    const keys=OVR_KEYS[copy.pos]||OVR_KEYS.CM,p=api.preview(copy,growthKeysM30(copy));
    return {...row,...api.matchSnapshot(p,keys,{opponent:team.id!==manager,fitness:row.fitness,positionFit:row.positionFit,difficulty:leagueDifficulty,competition:context.competition,stage:cupState?.[context.competition]?.stage||0,clubRating:clubs[team.id]?.rating||75})};
   };
   return {...team,players:team.players.map(adapt),bench:team.bench.map(adapt)};
  });
  const next=root.ElevosDirectD07.prepare({...context,statScale:99,teams});
  if(next.statScale!==99||next.teams.some(t=>t.players.some(p=>p.statScale!==99)))throw Error('99 경기 엔진 업데이트를 확인하세요.');
  root.ElevosPitchD0801.open(next);
 }catch(e){if(typeof showGameDialog==='function')showGameDialog('99 연습 경기 준비 불가',[['안내',e.message||'다시 시도하세요.']]);else console.warn(e)}finally{button.disabled=false}
}
function mountMatch(){
 if(!authorized()||typeof page==='undefined'||page!=='match'||simState||pendingReward)return;
 const main=document.getElementById('main');if(!main||main.querySelector('[data-s99-match]'))return;
 const button=document.createElement('button');button.type='button';button.dataset.s99Match='1';button.className='btn sub';button.textContent='99 능력치 연습 경기 (저장 없음)';button.onclick=()=>openMatchPreview(button);main.prepend(button)
}
// S03-09: review every owned player against the new scale without modifying legacy saves.
async function openRosterPreview(button){
 if(!authorized()||simState||document.getElementById('s99-roster-dialog'))return;
 const uid=cloudLocalUid;button.disabled=true;
 try{
  const api=await loadAssets();if(!authorized()||uid!==cloudLocalUid||simState)return;
  const owned=[...players.filter(p=>p.club===manager).map(p=>[p,'선수단']),...coachCards.map(p=>[p,'보유 카드']),...youthVault.map(p=>[p,'육성 보관함'])].filter(([p])=>p&&!p.rewardKind);
  const rows=owned.map(([source,group])=>{const p=JSON.parse(JSON.stringify(source));p.detail={...detailed(p)};const keys=OVR_KEYS[p.pos]||OVR_KEYS.CM;const next=api.preview(p,growthKeysM30(p));return {name:p.name,pos:p.pos,group,level:next.level,enhancement:next.enhancementLevel,ovr:api.overall99(next,keys),pts:next.pts}}).sort((a,b)=>b.ovr-a.ovr);
  const dlg=document.createElement('dialog');dlg.id='s99-roster-dialog';dlg.setAttribute('aria-label','전체 선수 99 능력치 검토');dlg.style.cssText='width:min(780px,calc(100vw - 32px));max-height:85vh;overflow:auto;padding:18px;border:1px solid #aab8c8;background:#fff;color:#233143;box-sizing:border-box';
  const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node};
  const head=el('div');head.style.cssText='display:flex;justify-content:space-between;align-items:center';const close=el('button','닫기');close.type='button';close.className='btn sub';close.onclick=()=>dlg.close();head.append(el('strong','전체 선수 능력치 · 99 기준'),close);
  const note=el('p','검토용 · 실제 능력치와 저장 데이터는 변경하지 않습니다.');const search=el('input');search.type='search';search.placeholder='선수 이름 검색';search.setAttribute('aria-label','선수 이름 검색');const table=el('table');table.style.cssText='width:100%;font-size:13px';const th=el('thead'),tr=el('tr');for(const label of ['선수','구분','POS','OVR','강화','레벨','PT'])tr.append(el('th',label));th.append(tr);const body=el('tbody');table.append(th,body);
  const count=el('p');function draw(){if(!authorized()||uid!==cloudLocalUid){dlg.close();return}const q=search.value.trim().toLowerCase(),filtered=rows.filter(p=>String(p.name).toLowerCase().includes(q));count.textContent=filtered.length+'명 / 전체 '+rows.length+'명';const frag=document.createDocumentFragment();for(const p of filtered.slice(0,250)){const row=el('tr');for(const v of [p.name,p.group,p.pos,p.ovr,'+'+p.enhancement,p.level,p.pts])row.append(el('td',String(v??'–')));frag.append(row)}body.replaceChildren(frag);if(filtered.length>250)count.textContent+=' · 상위 250명 표시';}search.addEventListener('input',draw);dlg.append(head,note,search,count,table);dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.append(dlg);dlg.showModal();draw();
 }catch(e){console.warn('S99 roster',e);if(button.isConnected)button.textContent='전체 선수 검토 다시 시도'}finally{button.disabled=false}
}
function mountRoster(){if(!authorized()||typeof page==='undefined'||page!=='squad'||simState)return;const host=document.querySelector('#main .squad-list-module .module-title');if(!host||host.querySelector('[data-s99-roster]'))return;const b=document.createElement('button');b.type='button';b.dataset.s99Roster='1';b.className='btn sub mini';b.textContent='전체 선수 99 검토';b.onclick=()=>openRosterPreview(b);host.append(b)}
function mount(){mountMatch();mountRoster();const profile=document.querySelector('#main .client-player-profile');if(!profile||!selected())return;if(profile.querySelector('[data-s99-preview]'))return;const button=document.createElement('button');button.type='button';button.dataset.s99Preview='1';button.className='btn sub';button.textContent='99 능력치 미리보기';button.style.cssText='margin:8px 0;width:100%';button.onclick=()=>openPreview(button);const title=profile.querySelector('.client-inner-title');if(title)title.insertAdjacentElement('afterend',button);else profile.prepend(button)}
function start(){const main=document.getElementById('main');if(!main)return;new MutationObserver(mount).observe(main,{childList:true,subtree:true});mount()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(globalThis);
