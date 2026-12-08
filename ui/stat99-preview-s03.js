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
  const panel=document.createElement('div');function renderPanel(){panel.innerHTML=api.growthPanel(player,groups,keys,{xpNeed:playerLevelXpNeedP21()})}renderPanel();
  panel.addEventListener('click',event=>{const b=event.target.closest('button[data-stat99-key]');if(!b||b.disabled)return;if(!authorized()||uid!==cloudLocalUid){dlg.close();return}player=api.allocate(player,b.dataset.stat99Key,eligible);renderPanel()});
  dlg.append(header,note,panel);dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.append(dlg);dlg.showModal();
 }catch(e){console.warn('S99 preview',e);if(button.isConnected)button.textContent='미리보기 다시 시도'}finally{button.disabled=false}
}
function mount(){const profile=document.querySelector('#main .client-player-profile');if(!profile||!selected())return;if(profile.querySelector('[data-s99-preview]'))return;const button=document.createElement('button');button.type='button';button.dataset.s99Preview='1';button.className='btn sub';button.textContent='99 능력치 미리보기';button.style.cssText='margin:8px 0;width:100%';button.onclick=()=>openPreview(button);const title=profile.querySelector('.client-inner-title');if(title)title.insertAdjacentElement('afterend',button);else profile.prepend(button)}
function start(){const main=document.getElementById('main');if(!main)return;new MutationObserver(mount).observe(main,{childList:true,subtree:true});mount()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(globalThis);
