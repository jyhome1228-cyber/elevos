import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const tokens=read('styles/tokens.css'),css=read('styles/components.css'),html=read('previews/c04-components.html');
const vars=new Map([...tokens.matchAll(/(--e2-[\w-]+):\s*([^; }]+)/g)].map(m=>[m[1],m[2]]));
for(const m of css.matchAll(/var\((--e2-[\w-]+)\)/g))assert(vars.has(m[1]),m[1]);
const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
for(const [a,b] of [['text','panel'],['muted','panel'],['action-text','action'],['error','panel'],['fw','panel'],['mf','panel'],['df','panel'],['gk','panel']]){const x=lum(vars.get('--e2-'+a)),y=lum(vars.get('--e2-'+b));assert((Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=4.5,a)}
for(const id of [...html.matchAll(/aria-controls="([^"]+)"/g)].map(m=>m[1]))assert(html.includes('id="'+id+'"'));
assert(!/firebase|https?:\/\//i.test(html));console.log('C03/C04 static token, contrast and panel reference checks passed');