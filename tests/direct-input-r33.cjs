'use strict';

// Focused browser regressions for direct-play input. All fixture hooks are
// inserted into a memory-only copy; no production debug API or save is used.
// Run: ELEVOS_CHROMIUM_PATH=/path/to/chromium node tests/direct-input-r33.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'engine/direct-pitch-d0801.js'), 'utf8');
const anchor = ' document.body.append(dialog);try{dialog.showModal();';
assert.equal(source.split(anchor).length, 2, 'The isolated fixture anchor must be unique');
const instrumented = source.replace(anchor, `
 window.__r33Fixture = {
  ball, match, pawns,
  ready() {
   introRemaining=0;match.phase='play';manage.disabled=false;toggle.disabled=false;
   cameraMode='full';view.mode='full';
   const p=selected;
   for(const player of pawns){
    player.x=player.own?22:82;
    player.y=6+(player.id%11)*5;
    player.motionX=0;player.motionY=0;player.aiCooldown=99;
   }
   p.x=50;p.y=34;p.facing=0;
   this.takeBall();
  },
  takeBall() {
   const p=selected;
   Object.assign(ball,{x:p.x+.9,y:p.y,z:0,vz:0,vx:0,vy:0,
    ownerId:p.id,targetId:null,pendingPass:null,ruleEvent:null,
    challengeCooldown:5,touchCooldown:0,kickKind:null,
    landingX:null,landingY:null,dribbleOwner:null,dribbleTimer:0});
   p.hasBall=true;p.slideRemaining=0;p.slideRecovery=0;
  },
  loseBall() {
   const p=selected,enemy=pawns.find(player=>!player.own&&player.position==='CM');
   enemy.x=p.x+5.5;enemy.y=p.y;enemy.facing=Math.PI;enemy.aiCooldown=99;
   Object.assign(ball,{ownerId:enemy.id,x:enemy.x-.9,y:enemy.y,z:0,vz:0,vx:0,vy:0,
    targetId:null,pendingPass:null,ruleEvent:null,challengeCooldown:5,
    dribbleOwner:null,dribbleTimer:0});
   p.hasBall=false;
  },
  incomingBall() {
   const p=selected,passer=pawns.find(player=>player.own&&player!==p&&player.position!=='GK');
   Object.assign(ball,{ownerId:null,targetId:p.id,x:p.x-6,y:p.y,z:0,vz:0,vx:0,vy:0,
    kickKind:'pass',touchCooldown:5,ruleEvent:null,challengeCooldown:5,
    pendingPass:{playerId:passer.id,team:passer.teamIndex},
    landingX:p.x,landingY:p.y});
   p.hasBall=false;
  },
  state() {
   return {
    selected:selected?.id,owner:ball.ownerId,phase:match.phase,
    charges:chargeStart.size,keys:[...keys],defensiveKeys:[...defensiveKeys],
    buffered:bufferedKick?{code:bufferedKick.code,released:bufferedKick.released}:null,
    paused:managementOpen,
    actions:match.actions.filter(event=>event.type==='shot'||event.type==='pass')
   };
  }
 };
` + anchor);

async function createFixture(browser) {
  const page = await browser.newPage({viewport:{width:1000,height:720}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.abort());
  await page.setContent('<html data-elevos-theme="light"><body></body></html>');
  await page.addStyleTag({path:path.join(root, 'game-base.css')});
  await page.addStyleTag({path:path.join(root, 'styles/legacy-d01.css')});
  // A deterministic animation clock lets the real loop observe loss of the
  // ball without relying on CPU timing or AI winning a probabilistic tackle.
  await page.evaluate(() => {
    let now = 1000, sequence = 0;
    const callbacks = new Map();
    Object.defineProperty(performance, 'now', {configurable:true,value:() => now});
    window.requestAnimationFrame = callback => {callbacks.set(++sequence, callback);return sequence;};
    window.cancelAnimationFrame = id => callbacks.delete(id);
    window.__r33Clock = {
      elapse(ms) {now += ms;},
      frames(count = 3) {
        for (let i = 0; i < count; i++) {
          now += 1000 / 60;
          const pending = [...callbacks.values()];
          callbacks.clear();
          for (const callback of pending) callback(now);
        }
      }
    };
  });
  await page.addScriptTag({path:path.join(root, 'engine/direct-match-d07.js')});
  await page.addScriptTag({content:instrumented});
  await page.evaluate(() => {
    const positions = ['GK','LB','CB','CB','RB','CM','CM','CAM','LW','ST','RW'];
    const teams = [1,2].map(id => ({
      id,name:'Input Fixture '+id,formation:'433',
      players:positions.map((position,i) => ({
        id:id*100+i,name:'Player '+i,number:i+1,position,ovr:75,fitness:100,
        x:10+(i%5)*20,y:i===0?100:i<5?75:i<8?50:20
      }))
    }));
    const context = window.ElevosDirectD07.prepare({
      manager:1,season:2026,round:0,competition:'league',difficulty:1,statScale:99,teams
    });
    if (!window.ElevosPitchD0801.open(context)) throw Error('Fixture match did not open');
    window.__r33Fixture.ready();
  });
  return {
    page,
    state:() => page.evaluate(() => window.__r33Fixture.state()),
    elapse:ms => page.evaluate(ms => window.__r33Clock.elapse(ms), ms),
    frames:count => page.evaluate(count => window.__r33Clock.frames(count), count),
    async close() {await page.close();assert.deepEqual(errors, [], 'No browser errors');}
  };
}

async function run() {
  const executablePath = process.env.ELEVOS_CHROMIUM_PATH ||
    (fs.existsSync('/tmp/chromium') ? '/tmp/chromium' : undefined);
  const browser = await chromium.launch({headless:true,executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
  let passed = 0;
  async function test(name, body) {
    const fixture = await createFixture(browser);
    try {await body(fixture);passed++;console.log('PASS '+name);}
    finally {await fixture.close();}
  }
  try {
    await test('possession loss cancels held D; reacquiring requires a fresh press', async f => {
      const original = await f.state();
      await f.page.keyboard.down('d');
      assert.equal((await f.state()).charges, 1);
      await f.page.evaluate(() => window.__r33Fixture.loseBall());
      await f.frames(3);
      const lost = await f.state();
      assert.equal(lost.selected, original.selected, 'Keep the same selected player for this regression');
      assert.notEqual(lost.owner, original.selected);
      assert.equal(lost.charges, 0, 'A hidden charge must not survive possession loss');
      await f.page.evaluate(() => window.__r33Fixture.takeBall());
      await f.elapse(700);
      await f.page.keyboard.up('d');
      assert.equal((await f.state()).actions.length, 0, 'Old key release must not fire after reacquisition');
      await f.page.keyboard.down('d');
      await f.elapse(275);
      await f.page.keyboard.up('d');
      const fresh = (await f.state()).actions;
      assert.equal(fresh.length, 1);
      assert.equal(fresh[0].type, 'shot');
      assert.equal(fresh[0].playerId, original.selected);
      assert.ok(Math.abs(fresh[0].power-.5)<.01, 'Fresh D uses only the new hold duration');
    });

    await test('defensive A slides; its release cannot become an attacking lob', async f => {
      const original = await f.state();
      await f.page.evaluate(() => window.__r33Fixture.loseBall());
      const initialX = await f.page.evaluate(id => window.__r33Fixture.pawns.find(player => player.id === id).x, original.selected);
      await f.page.keyboard.down('a');
      const defending = await f.state();
      assert.equal(defending.selected, original.selected);
      assert.equal(defending.charges, 0);
      assert.ok(defending.defensiveKeys.includes('KeyA'));
      assert.ok(await f.page.evaluate(id => window.__r33Fixture.pawns.find(player => player.id === id).slideRemaining > 0, original.selected));
      await f.frames(3);
      const slidingX = await f.page.evaluate(id => window.__r33Fixture.pawns.find(player => player.id === id).x, original.selected);
      assert.ok(slidingX > initialX, 'The real simulation advances the defensive slide');
      // The fixture supplies a completed recovery independently of tackle RNG.
      await f.page.evaluate(() => window.__r33Fixture.takeBall());
      await f.page.keyboard.up('a');
      const recovered = await f.state();
      assert.equal(recovered.owner, original.selected);
      assert.equal(recovered.actions.length, 0, 'Defensive A release must not lob after recovery');
      assert.ok(!recovered.defensiveKeys.includes('KeyA'));
      await f.page.keyboard.down('a');
      assert.equal((await f.state()).charges, 1, 'A fresh attacking A starts charging');
      await f.elapse(275);
      await f.page.keyboard.up('a');
      const attack = (await f.state()).actions;
      assert.equal(attack.length, 1);
      assert.equal(attack[0].type, 'pass');
      assert.equal(attack[0].kickKind, 'lob');
      assert.equal(attack[0].playerId, original.selected);
      assert.ok(Math.abs(attack[0].power-.5)<.01);
    });

    await test('window blur clears held movement and kick input', async f => {
      await f.page.keyboard.down('ArrowRight');
      await f.page.keyboard.down('d');
      await f.elapse(250);
      await f.page.evaluate(() => window.dispatchEvent(new Event('blur')));
      const cleared = await f.state();
      assert.equal(cleared.charges, 0);
      assert.deepEqual(cleared.keys, []);
      assert.deepEqual(cleared.defensiveKeys, []);
      assert.equal(cleared.buffered, null);
      await f.page.keyboard.up('d');
      await f.page.keyboard.up('ArrowRight');
      assert.equal((await f.state()).actions.length, 0);
    });

    await test('opening and resuming tactics cancels the pending shot', async f => {
      await f.page.keyboard.down('d');
      await f.elapse(250);
      await f.page.getByRole('button', {name:'전술 · 선수 교체'}).evaluate(button => button.click());
      const paused = await f.state();
      assert.equal(paused.paused, true);
      assert.equal(paused.charges, 0);
      assert.deepEqual(paused.keys, []);
      await f.page.getByRole('button', {name:'경기 재개',exact:true}).evaluate(button => button.click());
      assert.equal((await f.state()).paused, false);
      await f.page.keyboard.up('d');
      assert.equal((await f.state()).actions.length, 0);
    });

    for (const entry of [{key:'s',code:'KeyS',released:true,type:'pass'}, {key:'d',code:'KeyD',released:false,type:'shot'}]) {
      await test('incoming-ball buffer survives until receipt: '+entry.code, async f => {
        const original = await f.state();
        await f.page.evaluate(() => window.__r33Fixture.incomingBall());
        await f.page.keyboard.down(entry.key);
        await f.elapse(200);
        if (entry.released) await f.page.keyboard.up(entry.key);
        await f.frames(3);
        const pending = await f.state();
        assert.deepEqual(pending.buffered, {code:entry.code,released:entry.released});
        assert.equal(pending.actions.length, 0, 'A queued action must wait for receipt');
        await f.page.evaluate(() => window.__r33Fixture.takeBall());
        await f.frames(3);
        if (!entry.released) {
          assert.equal((await f.state()).charges, 1, 'Held buffered D becomes a live charge on receipt');
          await f.elapse(100);
          await f.page.keyboard.up(entry.key);
        }
        const received = await f.state();
        assert.equal(received.buffered, null);
        assert.equal(received.actions.length, 1);
        assert.equal(received.actions[0].type, entry.type);
        assert.equal(received.actions[0].playerId, original.selected);
      });
    }

    await test('low render budget reduces gradients without changing the fixture', async f => {
      const counts = await f.page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width=1280;canvas.height=650;
        const actual=canvas.getContext('2d'),api=window.ElevosPitchD0801;
        const {pawns,ball}=window.__r33Fixture;
        const view={x:52.5,y:34,zoom:1.5,mode:'broadcast',renderLevel:0};
        api.draw(actual,canvas.width,canvas.height,view.zoom,pawns,ball,view,0);
        const measure = level => {
          const operations={gradients:0,drawImage:0};view.renderLevel=level;
          const proxy=new Proxy(actual,{
            get(target,key) {
              const value=Reflect.get(target,key,target);
              if(typeof value!=='function') return value;
              return (...args) => {
                if(key==='createLinearGradient'||key==='createRadialGradient') operations.gradients++;
                if(key==='drawImage') operations.drawImage++;
                return value.apply(target,args);
              };
            },
            set(target,key,value) {Reflect.set(target,key,value,target);return true;}
          });
          api.draw(proxy,canvas.width,canvas.height,view.zoom,pawns,ball,view,0);
          return operations;
        };
        return {normal:measure(0),low:measure(2)};
      });
      assert.ok(counts.normal.gradients>0);
      assert.ok(counts.low.gradients<counts.normal.gradients, 'Low budget must reduce actual gradient creation');
      assert.ok(counts.low.drawImage<counts.normal.drawImage, 'Low budget uses fewer cached-pitch strips');
      console.log('Canvas operation counts '+JSON.stringify(counts));
    });

    await test('short-screen tactics and help stay inside the match dialog', async f => {
      for (const viewport of [{width:800,height:480},{width:900,height:650}]) {
        await f.page.setViewportSize(viewport);
        await f.page.getByRole('button', {name:'전술 · 선수 교체'}).evaluate(button => button.click());
        assert.equal((await f.state()).paused, true);
        await f.page.getByRole('button', {name:'경기 재개',exact:true}).evaluate(button => button.click());
        assert.equal((await f.state()).paused, false);
        const geometry = await f.page.locator('dialog.d0801-preview').evaluate(dialog => {
          const box=dialog.getBoundingClientRect();
          return {clientHeight:dialog.clientHeight,scrollHeight:dialog.scrollHeight,
            top:box.top,bottom:box.bottom,
            headerTop:dialog.querySelector('header').getBoundingClientRect().top,
            footerBottom:dialog.querySelector('footer').getBoundingClientRect().bottom};
        });
        const label=viewport.width+'×'+viewport.height;
        assert.ok(geometry.scrollHeight<=geometry.clientHeight+1, label+' must not overflow the dialog vertically');
        assert.ok(geometry.headerTop>=geometry.top, label+' header stays inside the dialog');
        assert.ok(geometry.footerBottom<=geometry.bottom+1, label+' footer stays inside the dialog');
        await f.page.locator('.d13-controls-help summary').evaluate(summary => summary.click());
        const controls = await f.page.locator('.d13-controls-help').evaluate(help => ({
          open:help.open,
          rows:[...help.querySelectorAll('.d11-control,.d11-control > span')].map(node => ({
            text:node.textContent,client:node.clientWidth,scroll:node.scrollWidth
          }))
        }));
        assert.equal(controls.open, true);
        assert.ok(controls.rows.length>0);
        for (const row of controls.rows) assert.ok(row.scroll<=row.client+1, label+' help text overflows: '+row.text);
        await f.page.locator('.d13-controls-help summary').evaluate(summary => summary.click());
      }
    });
    console.log(passed+' focused direct-input/browser checks passed');
  } finally {await browser.close();}
}

run().catch(error => {console.error(error);process.exitCode=1;});
