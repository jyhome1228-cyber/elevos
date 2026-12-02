// C05: native dialog lifecycle; no gameplay or storage dependencies.
export function bindGameDialog(dialog,{onClose=()=>{}}={}){
 if(!dialog||typeof dialog.showModal!=='function'||typeof dialog.close!=='function')throw new TypeError('Native dialog required');
 let trigger=null,disposed=false;
 function restore(){const prior=trigger;trigger=null;if(prior?.isConnected&&typeof prior.focus==='function')prior.focus();onClose(dialog.returnValue)}
 function closeListener(){restore()}
 dialog.addEventListener('close',closeListener);
 return Object.freeze({
  open(source){if(disposed||dialog.open)return false;trigger=source??dialog.ownerDocument?.activeElement??null;dialog.returnValue='';try{dialog.showModal()}catch(e){trigger=null;throw e}return true},
  close(value='cancel'){if(disposed||!dialog.open)return false;dialog.close(String(value));return true},
  dispose(){if(disposed)return;disposed=true;dialog.removeEventListener('close',closeListener);if(dialog.open){dialog.close('cancel');restore()}else if(trigger){restore()}trigger=null}
 });
}
