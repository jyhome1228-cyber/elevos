/* R49: robust face renderer for standard and season-special players.
   A true portrait is shown when the atlas is available; an inline SVG face
   remains visible when an atlas URL is missing or blocked. No save mutation. */
(function(root){
  'use strict';
  if(root.ElevosFaceR49) return;
  const html = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  // R51: null/blank/boolean or fractional face IDs must never resolve to face zero.
  const integer = (n,max) => {
    if(typeof n!=='number' && typeof n!=='string')return null;
    if(typeof n==='string' && !/^\d+$/.test(n.trim()))return null;
    const value=Number(n);
    return Number.isSafeInteger(value)&&value>=0&&value<max?value:null;
  };
  const validDirect = p => [p.faceImage,p.faceUrl,p.portraitImage,p.portraitUrl,p.photoUrl]
    .find(v=>typeof v==='string' && /^(https:\/\/|\.\.?\/|\/?assets\/)[^\s<>"']+$/i.test(v.trim()))?.trim()||null;
  function safeFallback(p,size){
    try{
      if(typeof svgAvatarFallback==='function'){
        const svg=svgAvatarFallback(p,size);
        if(typeof svg==='string'&&svg.includes('<svg'))return svg;
      }
    }catch(_){}
    return '<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+
      '<rect width="80" height="80" fill="#fff"/><path d="M8 80Q12 53 40 53T72 80Z" fill="#526270"/>'+
      '<circle cx="40" cy="29" r="20" fill="#d3aa88"/><path d="M20 28Q15 7 40 7T60 28Q43 19 20 28Z" fill="#343b43"/></svg>';
  }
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
      src=face.url;cols=integer(face.cols,9);rows=integer(face.rows,9);
      if(!cols||!rows)return null;
      const tileX=Number(face.x)*(cols-1)/100,tileY=Number(face.y)*(rows-1)/100;
      if(!Number.isInteger(tileX)||!Number.isInteger(tileY))return null;
      col=tileX;row=tileY;
    }else if(p.lnSpecial){
      i=integer(p.lnFaceIndex,LN_ROSTER173.length);
      if(i===null) return null;
      const face=LN_ROSTER173[i],sheet=integer(face?.sheet,LN_SHEETS173.length),tile=integer(face?.tile,4);
      if(sheet===null||tile===null)return null;
      src=LN_SHEETS173[sheet];cols=2;rows=2;col=tile%2;row=Math.floor(tile/2);
    }else return null;
    if(typeof src!=='string'||!/^https:\/\//.test(src))return null;
    if(!Number.isInteger(col)||col<0||col>=cols||!Number.isInteger(row)||row<0||row>=rows)return null;
    return {src,cols,rows,col,row};
  }
  // The roster's dedicated photo overlay passes {direct:false}; cards may
  // use the same JPG directly, falling back to the matched season atlas.
  function render(p,size=94,options={}){
    if(!p)return '';
    const w=Math.max(32,Math.min(256,Number(size)||94));
    const name=html(p.name||p.nameKo||p.nameEn||'선수');
    const fallback=safeFallback(p,w);
    const special=!!(p.ballonSpecial||p.momentSpecial||p.pioneersSpecial||p.lnSpecial);
    const source=sprite(p);
    const direct=options?.direct===false?null:validDirect(p);
    const art=source
      ? '<span class="r49-face-fallback" aria-hidden="true">'+fallback+'</span>'+
        '<img class="r49-face-sheet" alt="" draggable="false" loading="eager" decoding="async"'+
        ' src="'+html(source.src)+'" style="width:'+(source.cols*100)+'%;height:'+(source.rows*100)+'%;left:-'+(source.col*100)+'%;top:-'+(source.row*100)+'%;"'+
        ' onload="this.closest(\'.r49-face\')?.setAttribute(\'data-image\',\'loaded\')"'+
        ' onerror="this.style.display=\'none\';this.closest(\'.r49-face\')?.setAttribute(\'data-image\',\'fallback\')">'
      : special
      ? '<span class="r49-face-fallback" aria-hidden="true">'+fallback+'</span>'
      : '<span class="r49-face-atlas">'+(typeof avatar==='function'?avatar(p,w).replace(/loading="lazy"/g,'loading="eager"'):fallback)+'</span>';
    const photo=direct?'<img class="r51-face-direct" draggable="false" loading="eager" decoding="async" alt="" src="'+html(direct)+'"'+
      ' onload="this.closest(\'.r49-face\')?.setAttribute(\'data-photo\',\'loaded\')"'+
      ' onerror="this.style.display=\'none\';this.closest(\'.r49-face\')?.setAttribute(\'data-photo\',\'fallback\')">':'';
    return '<span class="r49-face" role="img" aria-label="'+name+' 선수 얼굴" data-image="'+
      (source?'loading':special?'fallback':'atlas')+'"'+(direct?' data-photo="loading"':'')+'>'+art+photo+'</span>';
  }
  root.ElevosFaceR49=Object.freeze({render});
})(window);
