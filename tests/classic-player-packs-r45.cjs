'use strict';

// Isolated end-to-end check: dev server disables cloud, and every external request is blocked.
// Run: ELEVOS_CHROMIUM_PATH=/path/to/chromium node tests/classic-player-packs-r45.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {spawn} = require('node:child_process');
let chromium;
try { ({chromium} = require('playwright')); }
catch (error) {
  if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  ({chromium} = require(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright')));
}
const root = path.resolve(__dirname, '..');
const origin = 'http://127.0.0.1:4173';
const screenshotDir = process.env.ELEVOS_QA_SCREENSHOTS;
let cases = 0;
function passed(label) { cases++; console.log('PASS ' + label); }

(async () => {
  const server = spawn(process.execPath, ['tools/dev/server.mjs'], {cwd:root, stdio:['ignore','pipe','pipe']});
  let browser;
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Local server did not start')), 10000);
      server.stdout.once('data', () => { clearTimeout(timer); resolve(); });
      server.once('error', error => { clearTimeout(timer); reject(error); });
      server.once('exit', code => { clearTimeout(timer); reject(Error('Local server exited: ' + code)); });
    });
    browser = await chromium.launch({headless:true, executablePath:process.env.ELEVOS_CHROMIUM_PATH || undefined, args:['--no-sandbox','--disable-dev-shm-usage']});
    const page = await browser.newPage({viewport:{width:1440,height:1000}, reducedMotion:'reduce'});
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
    await page.goto(origin + '/game/index.html?ui=v2', {waitUntil:'load'});
    await page.evaluate(() => {
      document.querySelectorAll('#elevos-entry,#elevos-entry-splash,#guided-tour47,#elevos-manager-guide-modal').forEach(el => el.remove());
      document.body.classList.remove('entry-locked','onboarding-active');
      document.querySelectorAll('[inert]').forEach(el => el.removeAttribute('inert'));
      manager=0; selectedPlayer=myPlayers()[0].id; dashboardTourDone=true;
      if(rookieGuide39)rookieGuide39.dismissed=true;
      if(firstLossGuide38)firstLossGuide38.stage='done';
      ['squad','shop','market','cards','packs'].forEach(key=>tabHelpSeen36[key]=true);
      saveKey='elevos-r45-isolated-regression';
      coachCards=[]; coachPacks=[]; youthVault=[]; walletGBP=100000;
      page='squad'; render(); closeTabHelp36();
      document.querySelectorAll('[inert]').forEach(el=>el.removeAttribute('inert'));
      if(!save(true))throw Error('Fixture could not save locally');
    });
    if(screenshotDir)fs.mkdirSync(screenshotDir,{recursive:true});
    const shot=async name=>{if(screenshotDir)await page.screenshot({path:path.join(screenshotDir,name+'.png'),fullPage:true});};
    const wallet=()=>page.evaluate(()=>({wallet:walletGBP,cards:coachCards.map(p=>p.id),packs:coachPacks.map(p=>p.id)}));

    assert.deepEqual(await page.evaluate(()=>[formatGBP(1000),formatLP(.5),walletGBP]),['100,000 LP','50 LP',100000]);
    const totals=await page.evaluate(()=>{
      const p=myPlayers().find(q=>q.id===selectedPlayer),cap=99+classicEnhancementBonus(p);
      return {actual:[...document.querySelectorAll('.r45-player-info .r45-gauge')].map(el=>[+el.getAttribute('aria-valuenow'),+el.getAttribute('aria-valuemax')]),expected:tmStatGroups(p).map(g=>[g.attrs.reduce((sum,[key])=>sum+effectiveStat(p,key),0),g.attrs.length*cap]),shirt:+document.querySelector('.r45-total-kit>b').textContent,total:totalStatR26(p)};
    });
    assert.deepEqual(totals.actual,totals.expected);assert.equal(totals.shirt,totals.total);
    passed('LP conversion preserves balance; five gauges and shirt show real effective totals');
    const portraitQA=await page.evaluate(()=>{
      return ['.r45-player-info .r49-face','.r48-selected-heading .r49-face','.r48-secondary-card .opc-face .r49-face'].map(selector=>{
        const face=document.querySelector(selector),bounds=face?.getBoundingClientRect();
        return {selector,rendered:!!face,area:bounds?bounds.width*bounds.height:0,
          fallback:!!face?.querySelector('.face-fallback svg,.r49-face-fallback svg')};
      });
    });
    assert.ok(portraitQA.every(x=>x.rendered&&x.area>=400&&x.fallback),JSON.stringify(portraitQA));
    passed('left portrait, selected player portrait and original card all render visible fallback-safe faces');
    const seasonPhoto=await page.evaluate(()=>{
      const p={id:99901,club:0,name:'얼굴 검수',ballonSpecial:true,ballonFaceIndex:0};
      const node=document.createElement('div');node.style.cssText='width:96px;height:96px;position:fixed;left:0;top:0';
      node.innerHTML=ElevosFaceR49.render(p,96);document.body.appendChild(node);
      const face=node.querySelector('.r49-face'),image=face.querySelector('.r49-face-sheet'),svg=face.querySelector('svg');
      const good=!!image&&!!svg&&face.getBoundingClientRect().width>=90&&svg.getBoundingClientRect().height>=90;
      const valid=!!image?.getAttribute('src')?.startsWith('https://');
      node.remove();return {good,valid};
    });
    assert.deepEqual(seasonPhoto,{good:true,valid:true});
    passed('special-season atlas has a real image source plus an always-present SVG face fallback');
    await shot('r45-squad-final');
    // R52: actual layout track geometry, portrait overlay and palette at desktop widths.
    for (const width of [1366,1440,1920]) {
      await page.setViewportSize({width,height:930});
      const geometry=await page.evaluate(()=>{
        const host=document.querySelector('.r31-squad');
        const items=['.r31-squad-growth','.r31-squad-roster','.r31-squad-side']
          .map(selector=>host.querySelector(selector).getBoundingClientRect());
        const box=host.getBoundingClientRect();
        return {x:box.x,width:box.width,panels:items.map(item=>({x:item.x,width:item.width,right:item.right})),
          viewport:innerWidth, columns:getComputedStyle(host).gridTemplateColumns.split(' ').length};
      });
      assert.equal(geometry.columns,3,'three squad columns at '+width);
      assert.ok(geometry.width<=1443,'squad width should not expand beyond 1440 at '+width);
      assert.ok(geometry.panels.every((item,i)=>item.width>=280&&item.right<=width+2),
        'roster columns must fit at '+width+': '+JSON.stringify(geometry));
      assert.ok(geometry.panels[0].x<geometry.panels[1].x&&geometry.panels[1].x<geometry.panels[2].x,
        'ordered squad panels at '+width);
      assert.ok(geometry.panels[1].width<=geometry.panels[0].width*1.18,
        'center roster should not dominate the player info panel at '+width);
      await shot('r52-squad-'+width);
    }
    await page.setViewportSize({width:1440,height:1000});
    const overlay=await page.evaluate(()=>{
      const el=document.createElement('div');
      el.className='r48-portrait';el.innerHTML='<img class="r48-face-direct" data-state="loading">';
      el.style.cssText='position:fixed;top:0;left:0;width:80px;height:80px';
      document.body.appendChild(el);
      const image=el.firstElementChild;
      const loading=getComputedStyle(image).opacity;
      image.dataset.state='loaded';
      const loaded=getComputedStyle(image).opacity;
      image.dataset.state='failed';
      const failed=getComputedStyle(image).display;
      el.remove();
      return {loading,loaded,failed};
    });
    assert.deepEqual(overlay,{loading:'0',loaded:'1',failed:'none'});
    passed('R52 desktop widths, column balance, screenshots and no-white-flash portrait loading');

    const tierPalette=await page.evaluate(()=>{
      const tbody=document.querySelector('.r31-roster-table tbody');
      const row=document.createElement('tr');
      row.className='r31-roster-row';row.innerHTML='<td>TEST</td>';tbody.appendChild(row);
      row.dataset.statTier='high';
      const high=getComputedStyle(row.firstElementChild).backgroundImage;
      row.dataset.statTier='mid';
      const mid=getComputedStyle(row.firstElementChild).backgroundImage;
      row.remove();return {high,mid};
    });
    assert.match(tierPalette.high,/linear-gradient/);
    assert.notEqual(tierPalette.high,tierPalette.mid);
    passed('R52 high-stat roster uses stronger red/orange palette, distinct from mid tier');


    // R53: controls survive DOM re-render, keyboard selection and focus are preserved.
    await page.locator('.r31-roster-tabs [data-r53-group="ALL"]').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('.r31-roster-tabs button:focus').getAttribute('data-r53-group'),'선발');
    assert.equal(await page.locator('.r31-roster-tabs button[aria-pressed="true"]').getAttribute('data-r53-group'),'선발');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('.r31-roster-tabs button:focus').getAttribute('data-r53-group'),'후보 (최대 8명)');
    assert.equal(await page.locator('.r31-roster-table tbody .r31-roster-row').count(),8);
    await page.keyboard.press('Home');
    assert.equal(await page.locator('.r31-roster-tabs button:focus').getAttribute('data-r53-group'),'ALL');
    passed('R53 squad tabs support arrow keys, focus and category filtering');

    const selection=await page.locator('.r31-roster-row').nth(1).getAttribute('data-player-id');
    await page.locator('.r31-roster-row').first().focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator('.r31-roster-row:focus').getAttribute('data-player-id'),selection);
    assert.equal(await page.evaluate(()=>Number(selectedPlayer)),Number(selection));
    assert.equal(await page.locator('.r31-roster-row.selected').getAttribute('data-player-id'),selection);
    passed('R53 arrow-select keeps keyboard focus on the selected player');

    const selectedName=await page.evaluate(()=>myPlayers().find(p=>p.id===selectedPlayer).name);
    await page.locator('#squad-search').fill(selectedName);
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#squad-search').evaluate(el=>el===document.activeElement),true);
    assert.ok(await page.locator('.r31-roster-row').count()>=1);
    assert.equal(await page.evaluate(()=>squadFilterQuery),selectedName.trim().toLowerCase());
    await page.locator('.ps02-search-reset').click();
    assert.equal(await page.evaluate(()=>squadFilterQuery),'');
    assert.equal(await page.locator('#squad-search').evaluate(el=>el===document.activeElement),true);
    passed('R53 search and reset preserve input focus and restore complete roster');

    const navR53=await page.locator('#sticky-game-nav52 #nav.sidebar .nav.active')
      .first().evaluate(el=>({bg:getComputedStyle(el).backgroundImage,height:Math.round(el.getBoundingClientRect().height)}));
    assert.match(navR53.bg,/linear-gradient/i);
    assert.ok(navR53.height>=34&&navR53.height<=44,JSON.stringify(navR53));
    passed('R53 bottom navigation uses compact charcoal active styling');

    // R54: two-step placement keeps existing career swap/save/rollback semantics.
    const sourceR54=await page.evaluate(()=>{
      const starters=currentLineup(),list=squadGroups().bench;
      const p=list.find(q=>!playerUnavailable(q)&&!isBTeam213(q));
      if(!p)throw Error('R54 QA requires an eligible bench player');
      const slots=formationSlots103();
      let target=slots.findIndex((slot,i)=>slot.r===p.pos&&starters[i]!=null&&!playerUnavailable(players.find(q=>q.id===starters[i])));
      if(target<0)target=starters.findIndex(id=>id!=null&&!playerUnavailable(players.find(q=>q.id===id)));
      if(target<0)throw Error('R54 QA requires a filled healthy starter position');
      return {candidate:p.id,name:p.name,target,previous:starters[target],lineup:starters.slice()};
    });
    assert.equal(await page.locator('.r54-lineup .tm-pitch-dot[data-r54-slot]').count(),11);
    assert.equal(await page.locator('.r54-lineup').getAttribute('data-armed'),'false');
    await page.locator('.r31-roster-row[data-player-id="'+sourceR54.candidate+'"]').click();
    assert.equal(await page.evaluate(()=>Number(selectedPlayer)),sourceR54.candidate);
    await page.locator('.r54-place-player').click();
    assert.equal(await page.locator('.r54-lineup').getAttribute('data-armed'),'true');
    assert.equal(await page.locator('.r54-lineup .tm-pitch-dot[data-r54-slot]').count(),11);
    assert.ok((await page.locator('.r54-lineup-guide').innerText()).includes(sourceR54.name));
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.r54-lineup').getAttribute('data-armed'),'false');
    assert.deepEqual(await page.evaluate(()=>currentLineup().slice()),sourceR54.lineup);
    passed('R54 selection shows eleven candidate slots; Escape cancels without changing lineup');

    await page.locator('.r54-place-player').click();
    const armedR54=await page.evaluate(target=>({
      armed:tmSwapArmed,player:tmSwapPlayerId,selected:selectedPlayer,
      slot:currentLineup()[target],target,
      valid:!!myPlayers().find(p=>p.id===tmSwapPlayerId&&!playerUnavailable(p)&&!isBTeam213(p))
    }),sourceR54.target);
    assert.equal(armedR54.armed,true,'rearmed lineup: '+JSON.stringify(armedR54));
    assert.equal(armedR54.player,sourceR54.candidate,'placement source: '+JSON.stringify(armedR54));
    await page.locator('.r54-lineup .tm-pitch-dot[data-r54-slot="'+sourceR54.target+'"]').click();
    const promotedR54=await page.evaluate(target=>{
      const ids=currentLineup(),saved=JSON.parse(readGameCache(saveKey));
      const key=manager+':'+formation;
      return {id:ids[target],saved:saved.lineups[key]?.[target],
        selected:selectedPlayer,bench:squadGroups().bench.map(p=>p.id),
        armed:document.querySelector('.r54-lineup')?.dataset.armed,active:tmSwapArmed,source:tmSwapPlayerId,benchIds:squadBenchIds.slice()};
    },sourceR54.target);
    assert.equal(promotedR54.id,sourceR54.candidate,'R54 promotion mismatch: '+JSON.stringify({promotedR54,sourceR54}));
    assert.equal(promotedR54.saved,sourceR54.candidate);
    assert.equal(promotedR54.selected,sourceR54.candidate);
    assert.equal(promotedR54.armed,'false');
    assert.equal(promotedR54.active,false);
    assert.equal(promotedR54.source,null);
    assert.ok(promotedR54.bench.includes(sourceR54.previous),
      'the substituted starter must remain on the bench');
    passed('R54 bench-to-starter promotion saves once, updates selected card and retains outgoing bench player');

    const secondR54=await page.evaluate(start=>{
      const ids=currentLineup(),slots=formationSlots103(),first=slots[start];
      const same=ids.findIndex((id,i)=>i!==start&&id!=null&&ROLE_FAMILY[slots[i].r]===ROLE_FAMILY[first.r]);
      const next=same>=0?same:ids.findIndex((id,i)=>i!==start&&id!=null);
      return {next,id:ids[next]};
    },sourceR54.target);
    assert.ok(secondR54.next>=0);
    await page.locator('.r54-place-player').click();
    await page.locator('.r54-lineup .tm-pitch-dot[data-r54-slot="'+secondR54.next+'"]').click();
    const swappedR54=await page.evaluate(([first,second])=>{
      const ids=currentLineup(),saved=JSON.parse(readGameCache(saveKey));
      return {first:ids[first],second:ids[second],
        saved:saved.lineups[manager+':'+formation]?.slice()};
    },[sourceR54.target,secondR54.next]);
    assert.equal(swappedR54.first,secondR54.id);
    assert.equal(swappedR54.second,sourceR54.candidate);
    assert.equal(swappedR54.saved[sourceR54.target],secondR54.id);
    assert.equal(swappedR54.saved[secondR54.next],sourceR54.candidate);
    passed('R54 starter-to-starter swaps preserve both players and persist formation');

    const points=await page.evaluate(()=>myPlayers().find(q=>q.id===selectedPlayer).pts);
    await page.locator('.r45-player-info .r45-group-toggle').first().click();
    assert.equal(await page.locator('.r45-group-details').first().isVisible(),true);
    assert.equal(await page.evaluate(()=>myPlayers().find(q=>q.id===selectedPlayer).pts),points);
    passed('group + expands individual stats without spending growth points');

    await page.locator('.r31-selected-actions button').filter({hasText:'선수 카드'}).first().click();
    assert.equal(await page.locator('#r45-player-detail').evaluate(el=>el.open),true);
    assert.equal(await page.locator('#r45-player-detail .r45-detail-heading').evaluate(el=>Math.round(el.getBoundingClientRect().height)),28);
    assert.equal(await page.locator('#r45-player-detail .r45-player-info').getAttribute('data-editable'),'false');
    assert.equal(await page.locator('#r45-player-detail .r45-detail-notes').evaluate(el=>el.open),false);
    assert.equal(await page.locator('#r45-player-detail .r47-kit-bonus').count(),1);
    await shot('r45-player-final');
    await page.keyboard.press('Escape');
    await page.locator('#r45-player-detail').waitFor({state:'detached'});
    passed('read-only detail uses compact silver heading and closes with Escape');

    await page.evaluate(()=>{page='shop';shopTab='packs';render();closeTabHelp36();});
    assert.equal(await page.locator('.r45-shop-pack').count(),6);
    assert.equal(await page.locator('.r45-shop-pack-buy strong').first().textContent(),'13,000 LP');
    await page.locator('.r45-shop-pack-buy button').first().click();
    await page.locator('#shop-qty').fill('10');
    assert.equal(await page.locator('[data-total]').textContent(),'130,000 LP');
    await page.locator('[data-buy]').click();
    await page.locator('.shop-receipt').waitFor({state:'visible'});
    assert.deepEqual(await page.evaluate(()=>({balance:walletGBP,packs:coachPacks.length,stored:JSON.parse(readGameCache(saveKey)).walletGBP})),{balance:98700,packs:10,stored:98700});
    await page.locator('[data-receipt-close]').click();
    passed('buying 10 packs deducts exactly the displayed LP amount and persists once');

    await page.evaluate(()=>{
      const random=Math.random;Math.random=()=>.5;
      try{openPackBatch(coachPacks.slice(0,10));}finally{Math.random=random;}
    });
    await page.locator('.batch-done:not(:disabled)').waitFor({state:'visible'});
    assert.equal(await page.locator('.r45-result-card').count(),10);
    // R52: every revealed card uses the same fallback-safe portrait markup as player info.
    const revealFaces=await page.evaluate(()=>[...document.querySelectorAll('.r45-result-card .r45-card-portrait')].map(node=>{
      const face=node.querySelector('.r49-face'),rect=face?.getBoundingClientRect();
      return {present:!!face,fallback:!!face?.querySelector('svg'),width:rect?.width||0,height:rect?.height||0};
    }));
    assert.equal(revealFaces.length,10);
    assert.ok(revealFaces.every(f=>f.present&&f.fallback&&f.width>=35&&f.height>=35),JSON.stringify(revealFaces));
    passed('each of ten pack reveal portraits uses the same sized, fallback-safe face renderer');
    assert.equal(await page.locator('.r47-pack-summary').isVisible(),true);
    assert.match(await page.locator('.r47-pack-summary').innerText(),/개봉 완료/);
    assert.deepEqual(await page.evaluate(()=>({cards:coachCards.length,packs:coachPacks.length,stored:JSON.parse(readGameCache(saveKey)).coachCards.length})),{cards:10,packs:0,stored:10});
    const receiptGuard=await page.evaluate(async()=>{
      const el=document.createElement('div');
      el.className='r45-pack-opening';
      el.innerHTML='<div class="batch-grid"><button class="flip-card"><span class="flip-back"></span></button></div>';
      document.body.appendChild(el);
      ElevosClassicPacksR45.decorateReveal(el,[coachCards[0]],50);
      const before=el.querySelector('.r47-pack-summary').hidden;
      el.querySelector('.flip-card').classList.add('flipped');
      await Promise.resolve();
      const after=el.querySelector('.r47-pack-summary').hidden;
      el.remove();
      return {before,after};
    });
    assert.deepEqual(receiptGuard,{before:true,after:false});
    passed('pack receipt cannot spoil unrevealed cards');
    const afterDraw=await wallet();
    await page.locator('.batch-grid>.flip-card').first().click();
    assert.equal(await page.locator('#elevos-game-dialog').evaluate(el=>el.inert),true);
    await page.locator('#r45-player-detail .r45-group-toggle').last().click();
    assert.equal(await page.locator('#r45-player-detail .r45-group-details').last().isVisible(),true);
    await page.getByRole('button',{name:'개봉 결과로 돌아가기',exact:true}).click();
    assert.equal(await page.locator('#elevos-game-dialog').evaluate(el=>el.inert),false);
    assert.equal(await page.locator('.batch-grid>.flip-card').first().evaluate(el=>el===document.activeElement),true);
    assert.deepEqual(await wallet(),afterDraw);
    passed('10-pack opening saves cards; inspect and return preserve result, focus and economy');

    await page.evaluate(()=>{
      const ids=coachCards.slice(0,2).map(p=>p.id);
      ElevosClassicPlayerDetailR45.open(ids[0],'card',{origin:'pack'});
      ElevosClassicPlayerDetailR45.open(ids[1],'card',{origin:'pack'});
    });
    assert.equal(await page.locator('#r45-player-detail').count(),1);
    assert.equal(await page.locator('#elevos-game-dialog').evaluate(el=>el.inert),true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#r45-player-detail').count(),0);
    assert.equal(await page.locator('#elevos-game-dialog').evaluate(el=>el.inert),false);
    assert.deepEqual(await wallet(),afterDraw);
    passed('reopening a detail in one task cannot strand the result in an inert state');

    const metadata=await page.evaluate(()=>{
      const card=coachCards[0];delete card.height;delete card.weight;delete card.contractUntil;
      const before=JSON.stringify(card);ElevosClassicPlayerDetailR45.open(card.id,'card',{origin:'pack'});
      const same=JSON.stringify(card)===before;ElevosClassicPlayerDetailR45.close();return same;
    });
    assert.equal(metadata,true);
    passed('inspecting incomplete card metadata does not fill or rewrite the saved player');
    await shot('r45-pack-results-final');

    for(const width of [1024,820]){
      await page.setViewportSize({width,height:900});
      await page.locator('.batch-grid>.flip-card').first().click();
      assert.equal(await page.locator('#r45-player-detail').evaluate(el=>el.getBoundingClientRect().right<=innerWidth&&el.scrollWidth<=el.clientWidth),true);
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    }
    passed('pack result and player detail fit desktop and tablet widths without horizontal overflow');

    await page.evaluate(()=>{history.replaceState(null,'','?ui=legacy');document.body.classList.remove('elevos-d01');});
    await page.locator('.batch-grid>.flip-card').first().click();
    assert.equal(await page.locator('#r45-player-detail').evaluate(el=>el.open),true);
    assert.ok(await page.locator('#r45-player-detail .r45-player-info').evaluate(el=>getComputedStyle(el).borderTopStyle==='solid'));
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.batch-grid>.flip-card').count(),10);
    assert.equal(await page.locator('#elevos-game-dialog').evaluate(el=>el.inert),false);
    passed('legacy entry also preserves pack results when viewing a player');

    await page.evaluate(()=>{history.replaceState(null,'','?ui=v2');document.body.classList.add('elevos-d01');});
    await page.locator('.batch-done').click();
    await page.setViewportSize({width:1440,height:1000});
    const quote=await page.evaluate(()=>{
      page='market';render();closeTabHelp36();
      const p=players.find(q=>!q.redSpecial&&!q.legendSpecial&&q.club!==manager);
      ElevosClassicMarketR44.tab('auction');ElevosClassicMarketR44.search(p.name);ElevosClassicMarketR44.select(p.id);
      return {id:p.id,name:p.name,fee:ElevosClassicMarketR44.quote(p,5)};
    });
    assert.equal(await page.locator('.r44-detail-link').count(),8);
    assert.equal(await page.locator('#r44-profile .r44-profile').getAttribute('data-player-id'),String(quote.id));
    const beforeCatalog=await wallet();
    await page.locator('.r44-detail-link').nth(4).click();
    assert.equal(await page.locator('#r45-player-detail').getAttribute('data-catalog-id'),String(quote.id));
    assert.equal(await page.locator('#r45-player-detail').getAttribute('data-catalog-grade'),'5');
    await page.locator('#r45-player-detail .r47-notes-toggle').click();
    assert.ok((await page.locator('#r45-player-detail').innerText()).includes('원본 선수 ID\n#'+quote.id));
    assert.ok((await page.locator('#r45-player-detail').innerText()).includes('개인 강화\n+5'));
    await page.keyboard.press('Escape');
    assert.deepEqual(await wallet(),beforeCatalog);
    assert.equal(await page.evaluate(id=>ElevosClassicMarketR44.quote(players.find(p=>p.id===id),5),quote.id),quote.fee);
    passed('market previews show the selected enhancement grade without purchasing or changing quotes');
    const upgrade=await page.evaluate(()=>{
      const p=coachCards.find(q=>!q.rewardKind&&!q.locked&&enhancementLevel(q)<10);
      if(!p)throw Error('No upgrade candidate');
      openEnhanceCenter('card',p.id);closeTabHelp36();
      return {id:p.id,name:p.name,grade:enhancementLevel(p),cost:enhancementCost(p,enhancementLevel(p)+1),wallet:walletGBP};
    });
    assert.equal(await page.locator('.r58-original-card .official-player-card').count(),1);
    assert.equal(await page.locator('.r58-enhance-summary h3').innerText(),upgrade.name);
    assert.ok((await page.locator('.r58-enhance-compare').innerText()).includes('총 스탯'));
    assert.ok(!(await page.locator('.r37-enhance-panel').innerText()).includes('재료 선택'));
    if(upgrade.wallet>=upgrade.cost){
      const before=await wallet();
      await page.locator('.r37-enhance-select').click();
      assert.equal(await page.locator('#elevos-game-dialog .r58-enhance-confirm-card .official-player-card').count(),1);
      assert.equal(await page.locator('#elevos-game-dialog .material-list').count(),0);
      await page.locator('#elevos-game-dialog [data-cancel]').click();
      await page.waitForFunction(()=>!document.getElementById('elevos-game-dialog'));
      assert.deepEqual(await wallet(),before);
    }
    passed('LP-only enhancement displays original card and comparison without material selection or pre-confirmation spending');
    // R59: verify exact identity when selecting a second card and switching to the squad.
    const inspectOriginal=()=>page.evaluate(()=>{
      const host=document.querySelector('.r59-enhance-card-preview'),card=host?.querySelector('.official-player-card'),rect=card?.getBoundingClientRect(),face=card?.querySelector('.opc-face .r49-face'),fr=face?.getBoundingClientRect(),panel=host?.closest('.r37-enhance-panel'),pr=panel?.getBoundingClientRect();
      return {id:host?.dataset.cardPlayerId,name:card?.querySelector('.opc-name')?.textContent,visible:!!rect&&rect.width>=150&&rect.height>=180&&getComputedStyle(card).visibility==='visible'&&Number(getComputedStyle(card).opacity)>0,face:!!fr&&fr.width*fr.height>=400&&!!face.querySelector('.face-fallback svg,.r49-face-fallback svg'),inside:!!rect&&!!pr&&rect.left>=pr.left&&rect.right<=pr.right+1,release:document.querySelector('.r37-enhance')?.dataset.enhanceUi};
    });
    const beforePreview=await wallet();
    let preview=await inspectOriginal();
    assert.equal(preview.id,String(upgrade.id));assert.equal(preview.name,upgrade.name);assert.equal(preview.visible,true);assert.equal(preview.face,true);assert.equal(preview.inside,true);assert.equal(preview.release,'r59');
    const nextRow=page.locator('.r37-enhance-row:not(.selected)').first();
    if(await nextRow.count()){
      const nextId=await nextRow.getAttribute('data-enhance-id');
      const nextName=await nextRow.locator('.r37-enhance-player b').innerText();
      await nextRow.click();
      preview=await inspectOriginal();
      assert.equal(preview.id,nextId);assert.equal(preview.name,nextName);assert.equal(preview.visible,true);assert.equal(preview.face,true);
    }
    await page.locator('.r37-enhance-tabs button').first().click();
    const squadId=await page.locator('.r37-enhance-row.selected').getAttribute('data-enhance-id');
    preview=await inspectOriginal();assert.equal(preview.id,squadId);assert.equal(preview.visible,true);assert.equal(preview.inside,true);
    await shot('r59-enhance-original-card-desktop');
    await page.setViewportSize({width:1024,height:900});
    preview=await inspectOriginal();assert.equal(preview.visible,true);assert.equal(preview.inside,true);
    await shot('r59-enhance-original-card-tablet');
    assert.deepEqual(await wallet(),beforePreview);
    passed('original enhancement card is large, visible and follows selection in both squad and owned-card tabs');
    assert.deepEqual(errors,[]);
    passed('no uncaught browser errors across the complete collection flow');
    console.log(cases+' classic player/pack integration cases passed');
  } finally {
    if(browser)await browser.close();
    server.kill();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
