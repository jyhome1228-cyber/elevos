'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const legacy=read('game-legacy.js'), presentation=read('ui/enhancement-presentation-r34.js');
new vm.Script(legacy);new vm.Script(presentation);new vm.Script(read('ui/classic-packs-r45.js'));
const at=legacy.indexOf('function enhancementEmblemR61('),end=legacy.indexOf('function classicEffectPanel(',at);
assert.ok(at>=0&&end>at);
const ctx=vm.createContext({
 enhancementLevel:p=>p.grade,enhancementTier:p=>p.grade>=8?'gold':p.grade>=5?'silver':'bronze',
 classicTeamEffect:p=>p.team,classicEnhancementBonus:p=>p.grade+p.team
});
vm.runInContext(legacy.slice(at,end),ctx);
for(let n=1;n<=10;n++){
 const name='grade-'+String(n).padStart(2,'0')+'.svg',tier=n>=8?'gold':n>=5?'silver':'bronze';
 const svg=read('assets/gui/enhancement/'+name);
 assert.match(svg,/viewBox="0 0 128 72"/);
 assert.ok(svg.includes('aria-label="+'+n+' '+tier+' enhancement emblem"'));
 assert.doesNotMatch(svg,/<(?:text|image)\b/);
 assert.ok(ctx.enhancementLabel({grade:n,team:0}).includes(name));
 assert.ok(ctx.enhancementLabel({grade:n,team:0}).includes('alt="+'+n+'"'));
 const markup=ctx.retroUniformBadgeR16({grade:n,team:0});
 assert.ok(markup.includes(name));assert.ok(!markup.includes('emblem-final-r61'));
}
const max=ctx.retroUniformBadgeR16({grade:10,team:2});
assert.ok(max.includes('grade-10.svg')&&max.includes('>+12</span>')&&max.includes('개인 강화 +10 · 팀 효과 +2 · 최종 +12'));
assert.ok(ctx.enhancementEmblemR61(11).includes('grade-10.svg'));
assert.ok(ctx.enhancementEmblemR61(0).includes('grade-01.svg'));
assert.ok(presentation.includes('paintEmblem(before)')&&presentation.includes('paintEmblem(after)'));
const html=read('game/index.html');assert.ok(html.includes('styles/r61-enhancement-emblems.css')&&html.includes('game-legacy.js?v=r61-emblems-20261224-1'));
console.log('PASS all 10 vector grades, tier grouping, personal/final bonus separation, and result wiring');
