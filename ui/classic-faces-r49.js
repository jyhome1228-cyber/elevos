/* R49: robust face renderer for standard and season-special players.
   A true portrait is shown when the atlas is available; an inline SVG face
   remains visible when an atlas URL is missing or blocked. No save mutation. */
(function(root){
  'use strict';
  if(root.ElevosFaceR49) return;
  const html = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  const integer = (n,max)=>n!==null&&n!==undefined&&n!==''&&Number.isInteger(Number(n))&&Number(n)>=0&&Number(n)<max?Number(n):null;
  function sprite(p){
    let src, cols, rows, col, row, i;
    if(p.ballonSpecial){
      i=integer(p.ballonFaceIndex,18);
      if(i===null) return null;
      src=BALLON_SHEETS54[Math.floor(i/6)];cols=3;rows=2;col=i%3;row=Math.floor((i%6)/3);
    }else if(p.momentSpecial){
      i=integer(p.momentFaceIndex,24);
      if(i===null) return null;
      src=MOMENT_SHEETS56[Math.floor(i/6)];cols=3;rows=2;col=i%3;row=Math.floor((i%6)/3);
    }else if(p.pioneersSpecial){
      i=integer(p.pioneersFaceIndex,PIONEERS_ROSTER.length);
      if(i===null) return null;
      const face=PIONEERS_ROSTER[i]?.face;
      if(!face) return null;
      src=face.url;cols=3;rows=2;col=Math.round(Number(face.x||0)/50);row=Math.round(Number(face.y||0)/100);
    }else if(p.lnSpecial){
      i=integer(p.lnFaceIndex,LN_ROSTER173.length);
      if(i===null) return null;
      const face=LN_ROSTER173[i];
      src=LN_SHEETS173[face.sheet];cols=2;rows=2;col=face.tile%2;row=Math.floor(face.tile/2);
    }else return null;
    if(typeof src!=='string'||!/^https:\/\//.test(src))return null;
    if(!Number.isInteger(col)||col<0||col>=cols||!Number.isInteger(row)||row<0||row>=rows)return null;
    return {src,cols,rows,col,row};
  }
  function render(p,size=94){
    if(!p) return '';
    const w=Math.max(32,Math.min(256,Number(size)||94));
    const name=html(p.name||p.nameKo||p.nameEn||'선수');
    const fallback=typeof svgAvatarFallback==='function'?svgAvatarFallback(p,w):'';
    const source=sprite(p);
    const face=source
      ? '<span class="r49-face-fallback" aria-hidden="true">'+fallback+'</span>'+
        '<img class="r49-face-sheet" alt="" draggable="false" loading="eager" decoding="async"'+
        ' src="'+html(source.src)+'" style="width:'+(source.cols*100)+'%;height:'+(source.rows*100)+'%;left:-'+(source.col*100)+'%;top:-'+(source.row*100)+'%;"'+
        ' onload="this.closest(\'.r49-face\')?.setAttribute(\'data-image\',\'loaded\')"'+
        ' onerror="this.style.display=\'none\';this.closest(\'.r49-face\')?.setAttribute(\'data-image\',\'fallback\')">'
      : '<span class="r49-face-atlas">'+(typeof avatar==='function'?avatar(p,w).replace(/loading="lazy"/g,'loading="eager"'):fallback)+'</span>';
    return '<span class="r49-face" role="img" aria-label="'+name+' 선수 얼굴" data-image="'+(source?'loading':'atlas')+'">'+face+'</span>';
  }
  root.ElevosFaceR49=Object.freeze({render});
})(window);
