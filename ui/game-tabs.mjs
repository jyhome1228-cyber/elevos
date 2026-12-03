// C10: accessible single-selection tab state. DOM binding is separate from game actions.
export function createGameTabs(root,{onChange=()=>{}}={}){
 const tabs=[...root.querySelectorAll('[role="tab"]')];
 if(!tabs.length)throw new TypeError('Tabs required');
 const doc=root.ownerDocument;
 const panels=tabs.map(t=>doc.getElementById(t.getAttribute('aria-controls')));
 if(panels.some(p=>!p)||new Set(panels).size!==panels.length)throw new TypeError('Unique tab panels required');
 let active=tabs.findIndex(t=>t.getAttribute('aria-selected')==='true');if(active<0)active=0;
 let disposed=false;
 const listeners=[];
 function sync(){tabs.forEach((t,i)=>{const selected=i===active;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;panels[i].hidden=!selected})}
 function select(i,{focus=false}={}){if(disposed||!Number.isInteger(i)||i<0||i>=tabs.length)return false;const changed=i!==active;active=i;sync();if(focus)tabs[i].focus();if(changed)onChange(i);return true}
 tabs.forEach((tab,i)=>{const click=()=>select(i),key=e=>{const next=e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:null;if(next!==null){e.preventDefault();select(next,{focus:true})}};tab.addEventListener('click',click);tab.addEventListener('keydown',key);listeners.push([tab,click,key])});
 sync();
 return Object.freeze({get active(){return active},select,dispose(){if(disposed)return;disposed=true;for(const [tab,click,key] of listeners){tab.removeEventListener('click',click);tab.removeEventListener('keydown',key)}}});
}
