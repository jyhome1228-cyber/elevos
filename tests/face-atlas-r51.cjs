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
// R52: pack reveal must use the exact same image pipeline as the selected squad player.
const packSource=fs.readFileSync(path.join(root,'ui/classic-packs-r45.js'),'utf8');
const packWin={ElevosFaceR49:win.ElevosFaceR49};
const packCtx={window:packWin,enhancementLevel:()=>0,totalStatR26:()=>1450,specialLabel:()=>'시즌 카드',
  avatar:()=>'<span class="face-tile">legacy-only</span>',svgAvatarFallback:()=>'<svg viewBox="0 0 80 80"></svg>',
  coachCards:[],myPlayers:()=>[],youthVault:[],collectionKey:p=>p.name,collectionTier:()=>0};
vm.createContext(packCtx);vm.runInContext(packSource,packCtx);
const packFace=packWin.ElevosClassicPacksR45.face({id:7,name:'팩 선수',pos:'MF',ballonSpecial:true,ballonFaceIndex:2});
assert.match(packFace,/class="r49-face"/);assert.match(packFace,/class="r49-face-sheet"/);
assert.ok(packFace.includes('src="'+B[0]+'"'),'pack uses the identical season atlas as squad');
assert.doesNotMatch(packFace,/legacy-only/,'pack does not fall back to the old face renderer');
const packDirect=packWin.ElevosClassicPacksR45.face({id:8,name:'실사 선수',pos:'FW',faceImage:'https://example.com/real.jpg'});
assert.match(packDirect,/class="r51-face-direct"/);
const packInvalid=packWin.ElevosClassicPacksR45.face({id:9,name:'인덱스 오류',pos:'DF',ballonSpecial:true,ballonFaceIndex:null});
assert.match(packInvalid,/data-image="fallback"/);assert.doesNotMatch(packInvalid,/r49-face-sheet/);
assert.ok(page.indexOf('classic-faces-r49.js')<page.indexOf('classic-packs-r45.js'),'face renderer loads before pack views');
assert.match(css,/r45-card-portrait>\.r49-face/);

console.log('PASS R52 shared squad, original-card and pack portraits; R51 source atlas mapping for '+(18+24+P.length+L.length)+' season faces; invalid indices, JPG and fallback behavior verified');

// R53: match portraits use shared rendering without changing match data.
const matchHelper=legacy.match(/function matchFaceR53\(p,size\)\{[^\n]+\}/)?.[0];
assert.ok(matchHelper,'match portrait helper');
const matchCtx={window:win,avatar:()=>'<span>legacy</span>'};vm.createContext(matchCtx);vm.runInContext(matchHelper,matchCtx);
const fixture={id:8,name:'경기 선수',ballonSpecial:true,ballonFaceIndex:2,faceImage:'https://example.com/real.jpg'};
const matchFace=matchCtx.matchFaceR53(fixture,30);
assert.ok(matchFace.includes(render(fixture,30)));assert.match(matchFace,/r53-match-face/);assert.match(matchFace,/r51-face-direct/);
assert.match(legacy,/matchFaceR53\(p,30\)/);assert.match(legacy,/matchFaceR53\(p,68\)/);assert.match(legacy,/portrait\.innerHTML=matchFaceR53\(p,84\)/);assert.match(legacy,/matchFaceR53\(portrait,36\)/);
console.log('PASS R53 match lineup, goal, MVP and log portrait parity');
