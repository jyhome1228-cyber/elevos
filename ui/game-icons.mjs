// C07: trusted icon names only; text labels remain visible in caller.
export const ICON_NAMES=Object.freeze(["lobby","team","match","collection","shop","records","gift","settings","ball","whistle","yellow","red","injury","substitution","var","enhance","lock","check","warning","clock","coin","pack","energy","close"]);
const allowed=new Set(ICON_NAMES),ns='http://www.w3.org/2000/svg';
export function iconReference(name){if(!allowed.has(name))throw new TypeError('Unknown game icon');return 'e2-'+name}
export function createGameIcon(name,{document:doc=globalThis.document,sprite='./assets/v2/game-icons.svg',label=null}={}){
 const id=iconReference(name);
 if(typeof sprite!=='string'||!/^\.{1,2}\/(?:[a-z0-9_-]+\/)*game-icons\.svg$/i.test(sprite))throw new TypeError('Invalid local sprite path');
 const svg=doc.createElementNS(ns,'svg'),use=doc.createElementNS(ns,'use');
 svg.setAttribute('class','e2-icon');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('focusable','false');
 if(typeof label==='string'&&label.trim()){svg.setAttribute('role','img');svg.setAttribute('aria-label',label)}else svg.setAttribute('aria-hidden','true');
 use.setAttribute('href',sprite+'#'+id);svg.append(use);return svg;
}
