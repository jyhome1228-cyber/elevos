import {bindGameDialog} from '../ui/game-dialog.mjs';
const status=document.getElementById('status'),controllers=new Map();
for(const d of document.querySelectorAll('dialog')){
 const controller=bindGameDialog(d,{onClose(value){const mode=d.querySelector('[data-mode][aria-pressed="true"]')?.dataset.mode;status.textContent=value==='confirm'?(d.id==='match'?(mode==='direct'?'직접 경기':'자동 경기')+' 선택 · 데모':d.id==='enhance'?'강화 확인 · 데모':'보상 확인 · 데모'):'팝업 닫힘 · 데모'}});
 controllers.set(d.id,controller);d.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>controller.close(b.dataset.close)));
 d.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{d.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}));
}
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>controllers.get(b.dataset.open)?.open(b)));
