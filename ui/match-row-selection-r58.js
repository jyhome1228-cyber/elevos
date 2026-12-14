/* R58: delegated row selection, no changes to game state or match settlement. */
(function(){
 'use strict';
 if(window.ElevosMatchRowR58)return;
 window.ElevosMatchRowR58=true;
 const selector='#main .r31-match-preparation .r31-lineup-table tbody tr.r58-selectable';
 function select(row){
  const section=row.closest('.r31-lineup-section');
  if(!section)return;
  const already=row.getAttribute('aria-selected')==='true';
  document.querySelectorAll(selector+'[aria-selected="true"]').forEach(el=>el.setAttribute('aria-selected','false'));
  document.querySelectorAll('#main .r58-player-inspector').forEach(el=>el.remove());
  if(already)return;
  row.setAttribute('aria-selected','true');
  const cells=row.cells;
  if(!cells||cells.length<6)return;
  const info=document.createElement('div');info.className='r58-player-inspector';info.setAttribute('role','status');info.setAttribute('aria-live','polite');
  const identity=document.createElement('div');
  const name=document.createElement('strong');name.textContent=cells[1].querySelector('.r31-match-name span')?.textContent?.trim()||'선수';
  const role=document.createElement('small');role.textContent='포지션 '+cells[0].textContent.trim()+' · '+(section.classList.contains('is-own')?'내 선수단':'상대 선수단');
  identity.append(name,role);
  const numbers=document.createElement('div');numbers.className='r58-numbers';
  [['강화',cells[2].textContent.trim()],['스탯',cells[4].textContent.trim()],['체력',cells[5].querySelector('[aria-valuenow]')?.getAttribute('aria-valuenow')||'–']].forEach(([label,value])=>{
   const stat=document.createElement('span'),title=document.createElement('small'),number=document.createElement('b');
   title.textContent=label;number.textContent=value;stat.append(title,number);numbers.append(stat);
  });
  info.append(identity,numbers);
  section.append(info);
 }
 document.addEventListener('click',event=>{
  const row=event.target?.closest?.(selector);if(row)select(row);
 });
 document.addEventListener('keydown',event=>{
  const row=event.target?.closest?.(selector);if(!row)return;
  if(event.key==='Enter'||event.key===' '){event.preventDefault();select(row)}
  if(event.key==='Escape'&&row.getAttribute('aria-selected')==='true'){event.preventDefault();select(row)}
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
   const rows=Array.from(row.closest('tbody').querySelectorAll('tr.r58-selectable'));
   const next=rows[rows.indexOf(row)+(event.key==='ArrowDown'?1:-1)];
   if(next){event.preventDefault();next.focus()}
  }
 });
})();
