'use strict';

// Real entry-point assets with an isolated, deterministic match clock.
// Fixture hooks exist only in the response served to this test browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const origin = 'https://elevos-r41.test';
const source = fs.readFileSync(path.join(root, 'engine/direct-pitch-d0801.js'), 'utf8');
const anchor = ' document.body.append(dialog);try{dialog.showModal();';
assert.equal(source.split(anchor).length, 2);
const instrumented = source.replace(anchor, `
 window.__r41Fixture = {
  ready() {introRemaining=0;manage.disabled=false;toggle.disabled=false;match.phase='play';match.restart=null;match.setPiece=null;match.message='';setPanel.hidden=true;},
  card() {
   const player=pawns.find(p=>p.own&&p.position==='LB');
   ball.ruleEvent={kind:'freeKick',team:1-player.teamIndex,offender:player.id,card:'yellow',x:45,y:30};
   return {name:player.name,team:context.teams[player.teamIndex].name};
  },
  goal() {
   const scorer=pawns.find(p=>p.own&&p.position==='ST');
   Object.assign(ball,{x:106,y:34,z:0,vz:0,vx:0,vy:0,ownerId:null,targetId:null,lastTouchTeam:0,lastTouchPlayer:scorer.id,touchCooldown:1,ruleEvent:null});
   return scorer.name;
  },
  state() {return {phase:match.phase,substitutions:match.substitutions.map(e=>({...e})),replaying:audio?.replaying,paused:managementOpen,score:match.score.slice(),active:pawns.map(p=>p.id)};}
 };
` + anchor);

const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.json':'application/json'};
async function screenshot(page,name) {
  if(!process.env.ELEVOS_R41_SCREENSHOTS)return;
  const directory=path.resolve(process.env.ELEVOS_R41_SCREENSHOTS);
  fs.mkdirSync(directory,{recursive:true});
  await page.screenshot({path:path.join(directory,name+'.png')});
}
async function fixture(browser, theme='light', viewport={width:1440,height:900}, failIcons=false) {
  const page = await browser.newPage({viewport});
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('elevos-pack-sound','off');
    localStorage.setItem('elevos-direct-audio','off');
    let now=1000, sequence=0;
    const callbacks=new Map();
    Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
    window.requestAnimationFrame=callback=>{callbacks.set(++sequence,callback);return sequence;};
    window.cancelAnimationFrame=id=>callbacks.delete(id);
    window.__r41Clock={frames(count=1){for(let i=0;i<count;i++){now+=1000/60;const pending=[...callbacks.values()];callbacks.clear();for(const callback of pending)callback(now);}}};
  });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    requests.push(url.pathname);
    if(failIcons&&url.pathname.startsWith('/assets/gui/'))return route.abort();
    const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:'Not found'});
    await route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:url.pathname==='/engine/direct-pitch-d0801.js'?instrumented:fs.readFileSync(file)});
  });
  await page.goto(origin+'/previews/direct-play-test.html');
  await page.evaluate(value=>document.documentElement.dataset.elevosTheme=value,theme);
  assert.equal(requests.filter(p=>p.startsWith('/assets/audio/')).length,0,'Idle entry must not fetch audio');
  assert.equal(requests.filter(p=>p.includes('classic-match-r41.css')).length,0,'Match CSS is deferred until the match opens');
  await page.locator('#start').click({force:true});
  await page.waitForFunction(()=>window.__r41Fixture&&document.querySelector('link[data-elevos-classic-match-r41]')?.sheet, null, {polling:50});
  await page.evaluate(()=>{window.__r41Fixture.ready();window.__r41Clock.frames(3);});
  const scoreContrast=await page.locator('.d09-score').evaluate(node=>{
    const luminance=color=>{const c=color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
    const foreground=luminance(getComputedStyle(node).color),background=luminance(getComputedStyle(node.closest('.d09-score-center')).backgroundColor);
    return (Math.max(foreground,background)+.05)/(Math.min(foreground,background)+.05);
  });
  assert.ok(scoreContrast>=4.5,theme+' score contrast must use the actual score box, not the header behind it');
  return {page,errors,requests};
}

async function closeMatch(page) {
  await page.getByRole('button',{name:'경기 준비로 돌아가기',exact:true}).click({force:true});
  await page.getByRole('button',{name:'경기 종료',exact:true}).click({force:true});
  await page.waitForFunction(()=>!document.querySelector('dialog.d0801-preview'),null,{polling:50});
  assert.equal(await page.locator('dialog.d0801-preview').count(),0);
  assert.equal(await page.locator('.r41-match-notice').count(),0,'Closing removes the presentation instance');
}

async function run() {
  const browser=await chromium.launch({headless:true,...(process.env.ELEVOS_CHROMIUM_PATH?{executablePath:process.env.ELEVOS_CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    const {page,errors,requests}=await fixture(browser);
    const expected=await page.evaluate(()=>{const value=window.__r41Fixture.card();window.__r41Clock.frames(4);return value;});
    const notice=page.locator('.r41-match-notice');
    assert.equal(await notice.isVisible(),true);
    assert.match(await notice.innerText(),new RegExp(expected.name));
    assert.match(await notice.innerText(),new RegExp(expected.team),'Card names the offender team, not the free-kick recipient');
    await page.waitForFunction(()=>[...document.querySelectorAll('.r41-match-notice img')].every(img=>img.complete&&img.naturalWidth===32), null, {polling:50});
    // The referee has recorded the real card; isolate the presentation from the later free-kick mini-game.
    await page.evaluate(()=>window.__r41Fixture.ready());
    await page.getByRole('button',{name:'전술 · 선수 교체',exact:true}).click({force:true});
    const management=page.locator('.d10-management');
    assert.equal(await management.isVisible(),true);
    assert.equal(await notice.isVisible(),false,'Match notices stay behind management');
    await page.evaluate(()=>window.__r41Clock.frames(600));
    assert.equal(await page.locator('.r41-sub-player').count(),2);
    const before=await page.locator('[aria-label="교체할 선수"]').inputValue();
    await screenshot(page,'management-desktop-light');
    await page.getByRole('button',{name:'선수 교체',exact:true}).click({force:true});
    const swapped=await page.evaluate(()=>window.__r41Fixture.state());
    assert.equal(swapped.substitutions.length,1);
    assert.equal(swapped.active.includes(Number(before)),false);
    assert.equal(swapped.paused,true);
    await page.getByRole('button',{name:'경기 재개',exact:true}).click({force:true});
    assert.equal(await notice.isVisible(),true,'Paused notices retain their visible interval');
    assert.match(await notice.innerText(),/경고/);
    await page.evaluate(()=>window.__r41Clock.frames(300));
    assert.equal(await notice.getAttribute('data-kind'),'substitution');
    assert.match(await notice.innerText(),/Reserve 1/);
    await page.waitForFunction(()=>[...document.querySelectorAll('.r41-match-notice img')].every(img=>img.complete&&img.naturalWidth===32), null, {polling:50});
    await page.evaluate(()=>window.__r41Clock.frames(380));
    assert.equal(await notice.isVisible(),false,'Processed events do not repeat on HUD refresh');
    assert.equal(requests.filter(p=>p.startsWith('/assets/audio/')).length,0,'Muted gameplay never fetches the audio files');

    await page.getByRole('button',{name:'소리 꺼짐',exact:true}).click({force:true});
    await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('crowd-loop.mp3')), null, {polling:50});
    const scorer=await page.evaluate(()=>{const name=window.__r41Fixture.goal();window.__r41Clock.frames(4);return name;});
    const goal=page.locator('.s0413-goal-visual');
    assert.equal(await goal.isVisible(),true);
    assert.match(await goal.innerText(),new RegExp(scorer));
    assert.equal(await goal.locator('.s0508-goal-score').innerText(),'1 : 0');
    assert.equal(await goal.locator(':scope > img').count(),0,'No remote background image is needed for a goal');
    const goalBox=await goal.boundingBox(),stageBox=await page.locator('.d0801-stage').boundingBox();
    assert.ok(goalBox.width<=441&&goalBox.height<=115,'The event stays in a compact two-row panel');
    assert.ok(goalBox.x>=stageBox.x&&goalBox.y+goalBox.height<=stageBox.y+stageBox.height);
    await screenshot(page,'goal-desktop');
    await page.evaluate(()=>window.__r41Clock.frames(90));
    assert.equal(await page.evaluate(()=>window.__r41Fixture.state().replaying),true,'Music begins with replay, after the goal celebration');
    await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('replay-music.mp3')), null, {polling:50});
    await page.locator('.d11-replay-skip').click({force:true});
    assert.equal(await page.evaluate(()=>window.__r41Fixture.state().replaying),false,'Skipping replay stops its music');
    const fetchedAudio=requests.filter(p=>p.startsWith('/assets/audio/')).length;
    assert.equal(fetchedAudio,2);
    await closeMatch(page);
    await page.locator('#start').click({force:true});
    await page.evaluate(()=>{window.__r41Fixture.ready();window.__r41Clock.frames(3);});
    await page.waitForTimeout(100);
    assert.equal(requests.filter(p=>p.startsWith('/assets/audio/')).length,2,'Next match reuses loaded samples');
    assert.equal(await page.locator('link[data-elevos-classic-match-r41]').count(),1);
    assert.equal(await page.locator('.r41-match-notice').count(),1);
    await closeMatch(page);
    assert.deepEqual(errors,[]);
    await page.close();

    for(const [theme,viewport] of [['light',{width:820,height:1180}],['dark',{width:1180,height:820}],['soft',{width:390,height:844}]]){
      const state=await fixture(browser,theme,viewport,true),p=state.page;
      await p.getByRole('button',{name:'전술 · 선수 교체',exact:true}).click({force:true});
      const layout=await p.locator('.d10-management').evaluate(node=>({width:node.clientWidth,scroll:node.scrollWidth,color:getComputedStyle(node).color,background:getComputedStyle(node).backgroundColor}));
      assert.ok(layout.scroll<=layout.width+1,theme+' management must not overflow horizontally');
      assert.equal(layout.color,theme==='dark'?'rgb(240, 245, 251)':'rgb(17, 24, 32)');
      await screenshot(p,'management-'+theme+'-'+viewport.width);
      await p.getByRole('button',{name:'경기 재개',exact:true}).click({force:true});
      await p.evaluate(()=>{window.__r41Fixture.card();window.__r41Clock.frames(4);});
      assert.equal(await p.locator('.r41-match-notice').isVisible(),true);
      assert.match(await p.locator('.r41-match-notice').innerText(),/경고/,'Text remains available when icon loading fails');
      await closeMatch(p);assert.deepEqual(state.errors,[]);await p.close();
    }
    console.log('R41 event ownership, pause queue, actual substitution, goal, replay audio, cache and responsive theme checks passed');
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
