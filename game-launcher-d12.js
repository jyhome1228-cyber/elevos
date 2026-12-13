/* D12-01: launch a named standalone game window from an explicit user click. */
(function(root){
'use strict';
let gameWindow=null;
function launch(anchor,event){
 if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 const url=new URL(anchor.href,root.location.href);
 if(url.origin!==root.location.origin||!/(?:^|\/)game\/(?:index\.html)?$/.test(url.pathname))return;
 url.searchParams.set('window','standalone');
 const availableWidth=root.screen.availWidth||root.innerWidth||1440,availableHeight=root.screen.availHeight||root.innerHeight||900;
 const width=Math.max(320,Math.floor(availableWidth-16)),height=Math.max(240,Math.floor(availableHeight-40));
 const left=(root.screen.availLeft||0)+Math.max(0,Math.round(((root.screen.availWidth||width)-width)/2)),top=(root.screen.availTop||0)+Math.max(0,Math.round(((root.screen.availHeight||height)-height)/2));
 try{
  if(gameWindow&&!gameWindow.closed){
   event.preventDefault();try{gameWindow.focus()}catch(e){/* Focus may be denied by the browser. */}return
  }
  gameWindow=root.open('','ELEVOS_GAME','popup=yes,resizable=yes,scrollbars=yes,width='+width+',height='+height+',left='+left+',top='+top);
  if(gameWindow){try{if(gameWindow.location.href==='about:blank')gameWindow.location.replace(url.href);else if(gameWindow.location.origin!==url.origin||!/(?:^|\/)game\/(?:index\.html)?$/.test(gameWindow.location.pathname))gameWindow.location.replace(url.href)}catch(e){gameWindow=null;return}event.preventDefault();try{gameWindow.focus()}catch(e){/* Focus is best effort. */}}
 }catch(e){/* Preserve ordinary link navigation when popups are unavailable. */}
}
document.addEventListener('click',event=>{const anchor=event.target?.closest?.('a[data-elevos-launch]');if(anchor)launch(anchor,event)});
root.addEventListener('pageshow',()=>{try{if(gameWindow?.closed)gameWindow=null}catch(e){gameWindow=null}});
})(window);
