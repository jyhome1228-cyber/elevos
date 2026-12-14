/* R40: supplied classic adboards, decoded once and painted into the pitch cache. */
(function(root){'use strict';
const boards=Object.freeze([
 {file:'adidas.png',background:'#221f20'},
 {file:'nike.png',background:'#221f20'},
 {file:'hyundai.png',background:'#1e3775'},
 {file:'powerade.png',background:'#000000'},
 {file:'emirates.png',background:'#d91a26'},
 {file:'toyota.png',background:'#df0032'},
 {file:'epson.png',background:'#ffffff'},
 {file:'pocari.png',background:'#ffffff'}
]);
const script=typeof document!=='undefined'?document.currentScript?.src:null;
const base=script?new URL('../assets/stadium/classic/',script).href:
 typeof document!=='undefined'?new URL('assets/stadium/classic/',document.baseURI).href:'';
let pending=null,images=[],revision=0,settled=false;
function ensureLoaded(){
 if(pending)return pending;
 if(typeof root.Image!=='function'||!base)return Promise.resolve(false);
 pending=Promise.all(boards.map(board=>new Promise(resolve=>{
  const img=new root.Image();let done=false;
  const finish=value=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;resolve(value)};
  const timer=setTimeout(()=>finish(null),5000);
  img.decoding='async';
  img.onload=()=>finish(img.naturalWidth>0&&img.naturalHeight>0?img:null);
  img.onerror=()=>finish(null);
  img.src=base+board.file;
 }))).then(loaded=>{
  images=loaded;settled=true;
  // Commit the batch once; slow or failed images never trigger repeated turf redraws.
  if(images.some(Boolean))revision++;
  return images.some(Boolean);
 });
 return pending;
}
function paintBoard(ctx,index,x,y,width,height){
 if(!settled||!images.length||!(width>0&&height>0))return false;
 const first=((Math.trunc(index)||0)%boards.length+boards.length)%boards.length;
 let chosen=-1;
 for(let offset=0;offset<boards.length;offset++){
  const candidate=(first+offset)%boards.length;
  if(images[candidate]){chosen=candidate;break;}
 }
 if(chosen<0)return false;
 const image=images[chosen],scale=Math.min(width/image.naturalWidth,height/image.naturalHeight);
 const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
 ctx.save();ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();
 ctx.fillStyle=boards[chosen].background;ctx.fillRect(x,y,width,height);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(image,x+(width-w)/2,y+(height-h)/2,w,h);
 ctx.restore();return true;
}
root.ElevosStadiumR40=Object.freeze({ensureLoaded,paintBoard,
 get revision(){return revision},
 get ready(){return settled},
 get loadedCount(){return images.filter(Boolean).length},
 get totalCount(){return boards.length}
});
})(globalThis);
