import assert from 'node:assert/strict';
import {bindGameDialog} from '../../ui/game-dialog.mjs';
function fixture(){const listeners=new Map(),calls=[];const trigger={isConnected:true,focus(){calls.push('focus')}};const dialog={open:false,returnValue:'',ownerDocument:{activeElement:trigger},showModal(){this.open=true;calls.push('open')},close(v){this.open=false;this.returnValue=v;calls.push(v);listeners.get('close')?.()},addEventListener(k,f){listeners.set(k,f)},removeEventListener(k){listeners.delete(k)}};return {dialog,trigger,calls,listeners}}
let f=fixture(),values=[],c=bindGameDialog(f.dialog,{onClose:v=>values.push(v)});
assert.equal(c.open(f.trigger),true);assert.equal(c.open(f.trigger),false);assert.equal(c.close('confirm'),true);assert.equal(values[0],'confirm');assert.equal(f.calls.filter(x=>x==='focus').length,1);assert.equal(c.close(),false);
assert.equal(c.open(),true);assert.equal(f.dialog.returnValue,'');f.dialog.close('');assert.equal(values[1],'');
c.dispose();assert.equal(c.open(),false);assert.equal(f.listeners.size,0);assert.throws(()=>bindGameDialog({}));
console.log('12 dialog lifecycle assertions passed');
