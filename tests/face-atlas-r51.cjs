'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const legacy=fs.readFileSync(path.join(root,'game-legacy.js'),'utf8');
const source=fs.readFileSync(path.join(root,'ui/classic-faces-r49.js'),'utf8');
const css=fs.readFileSync(path.join(root,'styles/r49-classic-squad.css'),'utf8');
const squad=fs.readFileSync(path.join(root,'ui/classic-squad-r31.js'),'utf8');
const page=fs.readFileSync(path.join(root,'game/index.html'),'utf8');
const table=(key)=>{const from=legacy.indexOf('const '+key+'=');assert.ok(from>=0,key);const a=from+('const '+key+'=').length;const b=legacy.indexOf(';',a);assert.ok(b>a);return vm.runInNewContext('('+legacy.slice(a,b)+')',Object.create(null),{timeout:1000});};
const B=table('BALLON_SHEETS54'),M=table('MOMENT_SHEETS56'),
      P=table('PIONEERS_ROSTER'),L=table('LN_ROSTER173'),LS=table('LN_SHEETS173');
const win={},ctx={window:win,BALLON_SHEETS54:B,MOMENT_SHEETS56:M,PIONEERS_ROSTER:P,LN_ROSTER173:L,LN_SHEETS173:LS,
  svgAvatarFallback:()=>'<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="20"/></svg>',
  avatar:()=>'<span class="face-tile"><svg viewBox="0 0 80 80"></svg></span>'};
vm.createContext(ctx);vm.runInContext(source,ctx);
const render=win.ElevosFaceR49.render;
function valid(p,url,cols,rows,col,row,label){
 const html=render(p);
 assert.ok(html.includes('src="'+url+'"'),label+' source');
 assert.ok(html.includes('width:'+(cols*100)+'%;height:'+(rows*100)+'%;left:-'+(col*100)+'%;top:-'+(row*100)+'%;'),label+' coordinates');
 assert.match(html,/r49-face-fallback/,label+' backup');assert.match(html,/data-image="loading"/);
}
for(let i=0;i<18;i++)valid({ballonSpecial:true,ballonFaceIndex:i},B[Math.floor(i/6)],3,2,i%3,Math.floor((i%6)/3),'Ballon '+i);
for(let i=0;i<24;i++)valid({momentSpecial:true,momentFaceIndex:i},M[Math.floor(i/6)],3,2,i%3,Math.floor((i%6)/3),'Moment '+i);
for(let i=0;i<P.length;i++){const f=P[i].face;valid({pioneersSpecial:true,pioneersFaceIndex:i},f.url,f.cols,f.rows,f.x*(f.cols-1)/100,f.y*(f.rows-1)/100,'Pioneers '+i);}
for(let i=0;i<L.length;i++){const f=L[i];valid({lnSpecial:true,lnFaceIndex:i},LS[f.sheet],2,2,f.tile%2,Math.floor(f.tile/2),'LN '+i);}
for(const [kind,index] of [['ballonSpecial','ballonFaceIndex'],['momentSpecial','momentFaceIndex'],['pioneersSpecial','pioneersFaceIndex'],['lnSpecial','lnFaceIndex']]){
 for(const invalid of [null,'',undefined,false,true,-1,999,'1.5',{},'no']){
  const out=render({name:'가상 선수',[kind]:true,[index]:invalid});
  assert.match(out,/data-image="fallback"/,kind+' invalid '+String(invalid));
  assert.doesNotMatch(out,/r49-face-sheet/,kind+' must not display face 0');
  assert.match(out,/<svg/,kind+' fallback');
 }
}
const regular=render({id:1,name:'일반 선수'});
assert.match(regular,/face-tile/);
const direct=render({id:2,name:'선수<사진>',faceImage:'https:\/\/example.com\/headshot.jpg'});
assert.match(direct,/class="r51-face-direct"/);assert.match(direct,/data-photo="loading"/);
assert.match(direct,/onerror="this.style.display='none'/);assert.match(direct,/선수&lt;사진&gt;/);
assert.doesNotMatch(render({id:2,faceImage:'javascript:alert(1)'}),/r51-face-direct/);
assert.doesNotMatch(render({id:2,faceImage:'https:\/\/example.com\/headshot.jpg'},94,{direct:false}),/r51-face-direct/);
assert.match(squad,/render\(p, size, \{ direct: false \}\)/);
assert.match(legacy,/window\.ElevosFaceR49\?\.render\(p,128\)/);
assert.match(css,/\[data-photo="loaded"\]/);
assert.ok(page.indexOf('classic-faces-r49.js')<page.indexOf('classic-squad-r31.js'));
console.log('PASS R51 source atlas mapping for '+(18+24+P.length+L.length)+' season faces; invalid indices, JPG and fallback behavior verified');
