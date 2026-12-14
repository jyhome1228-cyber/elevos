'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'ui/classic-squad-r31.js'),'utf8');
const css=fs.readFileSync(path.join(root,'styles/r48-squad-faces.css'),'utf8');
const html=fs.readFileSync(path.join(root,'game/index.html'),'utf8');
const context={
 window:{viewSquad(){return ''}},manager:null,
 avatar(p,size){return '<span class="face-tile" style="width:'+size+'px;height:'+size+'px"><span class="face-fallback"><svg viewBox="0 0 8 8"><circle cx="4" cy="4" r="3"/></svg></span></span>'},
 svgAvatarFallback(){return '<svg viewBox="0 0 8 8"><circle cx="4" cy="4" r="3"/></svg>';},
 escapeAttr(v){return String(v).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'",'&#39;')},
 shield(c){return '<svg class="crest" aria-label="'+c.name+'"></svg>';},
};
vm.createContext(context);vm.runInContext(source,context);
const render=context.window.ElevosClassicSquadR31.portraitHTML;
assert.equal(typeof render,'function');
const basic=render({id:1,name:'테스트 선수'},94);
assert.match(basic,/r48-face-atlas/);assert.match(basic,/face-tile/);
assert.doesNotMatch(basic,/r48-club-mark|crest/);
const good=render({id:2,name:'선수',faceImage:'https:\/\/example.com\/person.jpg'},108);
assert.match(good,/r48-face-direct/);assert.match(good,/person.jpg/);
assert.match(good,/data-state="loading"/);
assert.match(good,/onload="this.dataset.state='loaded'"/);
assert.match(good,/onerror="this.dataset.state='failed';this.style.display='none'"/);
const bad=render({id:3,name:'선수',faceImage:'javascript:alert(1)'},108);
assert.doesNotMatch(bad,/r48-face-direct|javascript:/);
assert.match(source,/class="r48-identity-club"/);
assert.match(source,/r48-selected-heading/);
assert.match(source,/r48-secondary-card/);
assert.ok(source.indexOf('portraitR48(p, 108)')<source.indexOf('officialPlayerCard(p)'),'portrait precedes original card');
assert.ok(!source.includes('r45-player-crest" aria-hidden="true"'),'old logo-on-face overlay removed');
assert.match(css,/\.r48-face-direct/);
assert.match(css,/\.r48-selected-club/);
assert.ok(html.indexOf('styles/r48-squad-faces.css')>html.indexOf('styles/r47-classic-complete.css'),'R48 overrides late R47 styles');
console.log('PASS R48 faces: separate atlas/JPG source, visible fallback, logo isolation, original card, safe URL and stylesheet order');
