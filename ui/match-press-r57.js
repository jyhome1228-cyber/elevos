/* R57 — short click feedback survives quick mouse releases without delaying actions. */
(function(){
 'use strict';
 if(window.ElevosMatchPressR57)return;
 window.ElevosMatchPressR57=true;
 const scope='#main .r31-match-preparation, #main .r31-match-result';
 document.addEventListener('pointerdown',function(event){
  if(event.button!==0 || !event.target?.closest)return;
  const control=event.target.closest('button,.btn');
  if(!control||!control.closest(scope)||control.matches(':disabled,[aria-disabled="true"]'))return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(typeof control.animate!=='function')return;
  control.animate([
   {transform:'translateY(0) scale(1)',filter:'brightness(1)'},
   {transform:'translateY(2px) scale(.985)',filter:'brightness(.88)',offset:.28},
   {transform:'translateY(0) scale(1)',filter:'brightness(1)'}
  ],{duration:185,easing:'ease-out',composite:'replace'});
 },{capture:true,passive:true});
})();
