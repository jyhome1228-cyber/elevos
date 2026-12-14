'use strict';

// Run: ELEVOS_CHROMIUM_PATH=/path/to/chromium node tests/classic-enhancement-r34.cjs
// The presentation runs unchanged in Chromium. Its controllable timer and
// callback recorder exist only in this fixture; no production debug API is used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const legacySource = fs.readFileSync(path.join(root, 'game-legacy.js'), 'utf8');
function extractFunction(name) {
  const at = legacySource.indexOf('function ' + name + '(');
  assert.ok(at >= 0, name + ' must exist');
  const rest = legacySource.slice(at);
  const boundary = rest.slice(1).search(/\n(?:function |const |let |window\.|Object\.assign)/);
  assert.ok(boundary >= 0, name + ' must have a declaration boundary');
  return rest.slice(0, boundary + 1);
}

function transactionFixture({saveOK = true, roll = .1, grade = 4} = {}) {
  const target = {id:1, name:'강화 검증 선수', club:1, key:'same-player', tier:80, enhancementLevel:grade};
  const material = {id:2, key:'same-player', tier:80, enhancementLevel:1};
  const other = {id:3, key:'other-player', tier:80, enhancementLevel:2};
  const callbacks = [], events = [], presentations = [], counts = {random:0};
  const missionData = () => missionData.state;
  missionData.state = {enhance:2, enhanceWin:1};
  const testMath = Object.create(Math);
  testMath.random = () => {counts.random++; return roll;};
  const ctx = vm.createContext({
    Math:testMath, manager:1, simState:null, enhancementBusy:false,
    materialEnhancement:{id:1, source:'squad', level:grade, ids:[]},
    players:[target], coachCards:[material, other], walletGBP:1000,
    recycleIds:[2,3], economyLog:[{kind:'existing', amount:20}], missionData,
    materialTarget:() => target, collectionKey:p => p.key, collectionTier:p => p.tier,
    overall:p => 80 + p.enhancementLevel, formatGBP:amount => '£' + amount,
    economyConfirm:(_title, _rows, action) => callbacks.push(action),
    missionAdd:(key, amount) => {missionData.state[key] += amount;},
    logEconomy:(kind, amount, name) => ctx.economyLog.push({kind, amount, name}),
    save:verify => {
      assert.equal(verify, true, 'The transaction requires verified persistence');
      events.push({kind:'save', wallet:ctx.walletGBP, cards:ctx.coachCards.map(p => p.id), level:target.enhancementLevel});
      return saveOK;
    },
    render:() => events.push({kind:'render'}),
    showAdvancedEnhancement:(p, result) => {
      events.push({kind:'presentation'});
      presentations.push({player:p.id, result});
    },
    showGameDialog:title => events.push({kind:'dialog', title})
  });
  const constants = ['ENHANCE_COST', 'ENHANCE_CHANCE'].map(name => {
    const match = legacySource.match(new RegExp('const ' + name + '=\\{[^}]+\\};'));
    assert.ok(match, name + ' must exist');
    return match[0];
  });
  const functions = ['enhancementCost', 'enhancementLevel', 'resolveEnhancementLevel',
    'enhancementOutcome', 'classicMaterialEligible', 'confirmMaterialEnhancement'];
  vm.runInContext(constants.join('\n') + '\n' + functions.map(extractFunction).join('\n'), ctx);
  const snapshot = () => JSON.parse(JSON.stringify({
    wallet:ctx.walletGBP, cards:ctx.coachCards, recycle:ctx.recycleIds,
    level:target.enhancementLevel, missions:missionData.state, log:ctx.economyLog
  }));
  return {ctx, target, material, callbacks, events, presentations, counts, snapshot};
}

function chromiumRuntime() {
  try {return require('playwright').chromium;}
  catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND' || !process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
    return require(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright')).chromium;
  }
}

function fullGameCSS() {
  const html = fs.readFileSync(path.join(root, 'game/index.html'), 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const documentURL = new URL('https://elevos-fixture.invalid/game/index.html');
  const base = new URL(html.match(/<base\b[^>]*href=["']([^"']+)/i)?.[1] || '.', documentURL);
  const css = [];
  for (const tag of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>|<link\b[^>]*>/gi)) {
    if (tag[1] !== undefined) {css.push(tag[1]); continue;}
    if (!/rel=["']stylesheet["']/i.test(tag[0])) continue;
    const href = tag[0].match(/href=["']([^"']+)/i)?.[1];
    if (!href) continue;
    const url = new URL(href, base);
    if (url.origin !== documentURL.origin) continue;
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    assert.ok(file.startsWith(root + path.sep), 'Stylesheet stays inside the repository');
    css.push(fs.readFileSync(file, 'utf8'));
  }
  return css.join('\n');
}

async function browserFixture(browser, {clock = true, reduced = false, allCSS = false} = {}) {
  const page = await browser.newPage({viewport:{width:1100, height:800}, reducedMotion:reduced ? 'reduce' : 'no-preference'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.abort());
  await page.setContent('<html data-elevos-theme="light"><body class="elevos-d01"><main><button id="r34-trigger">강화 시작</button><button id="r34-background">배경 동작</button></main></body></html>');
  if (allCSS) await page.addStyleTag({content:fullGameCSS()});
  else {
    await page.addStyleTag({path:path.join(root, 'game-base.css')});
    await page.addStyleTag({path:path.join(root, 'styles/r34-enhancement.css')});
  }
  await page.evaluate(useClock => {
    window.__r34Test = {events:[], audio:[], busy:false};
    window.ElevosPackAudio = {
      click:() => __r34Test.audio.push('click'),
      upgradeResult:success => __r34Test.audio.push(success ? 'success' : 'failure')
    };
    if (!useClock) return;
    let now = 0, serial = 0;
    const timers = new Map();
    window.setTimeout = (callback, delay = 0, ...args) => {
      const id = ++serial;
      timers.set(id, {id, at:now + Math.max(0, Number(delay) || 0), callback, args});
      return id;
    };
    window.clearTimeout = id => timers.delete(id);
    window.__r34Clock = {
      lastDue() {return Math.max(now, ...[...timers.values()].map(timer => timer.at));},
      now() {return now;},
      advance(ms) {
        const end = now + ms;
        let steps = 0;
        while (true) {
          const next = [...timers.values()].filter(timer => timer.at <= end).sort((a,b) => a.at-b.at || a.id-b.id)[0];
          if (!next) break;
          if (++steps > 1000) throw Error('Unexpected repeating presentation timer');
          now = next.at;
          timers.delete(next.id);
          next.callback(...next.args);
        }
        now = end;
      }
    };
  }, clock);
  await page.addScriptTag({path:path.join(root, 'ui/enhancement-presentation-r34.js')});
  await page.evaluate(() => {
    window.__r34Open = (label, overrides = {}) => {
      __r34Test.busy = true;
      ElevosEnhancementUI.open({
        name:'검증 선수', position:'ST', season:'기본 시즌', sourceLabel:'선수단',
        beforeLevel:4, targetLevel:5, afterLevel:5, beforeOVR:84, afterOVR:85,
        costLabel:'£110', materialCount:1, success:true,
        portraitHTML:'<span class="fixture-portrait" aria-hidden="true">9</span>',
        ...overrides,
        onReveal:() => __r34Test.events.push({kind:'reveal', label}),
        onClose:() => {__r34Test.events.push({kind:'close', label}); __r34Test.busy = false;}
      });
    };
    window.__r34Read = () => {
      const dialog = document.querySelector('dialog#enhancement-animation.r34-enhance-dialog');
      return {
        active:ElevosEnhancementUI.isActive(), phase:dialog?.dataset.phase ?? null,
        modal:!!dialog?.matches(':modal'), dialogs:document.querySelectorAll('dialog.r34-enhance-dialog[open]').length,
        action:dialog?.querySelector('.r34-enhance-action')?.textContent.trim() ?? null,
        text:dialog?.textContent ?? '', events:__r34Test.events.slice(), busy:__r34Test.busy,
        activeElement:document.activeElement.id || document.activeElement.className || document.activeElement.tagName
      };
    };
    document.getElementById('r34-trigger').focus();
  });
  return {
    page,
    open:(label, overrides = {}) => page.evaluate(({label, overrides}) => __r34Open(label, overrides), {label, overrides}),
    state:() => page.evaluate(() => __r34Read()),
    advance:ms => page.evaluate(ms => __r34Clock.advance(ms), ms),
    settle:() => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve()))),
    async close() {await page.close(); assert.deepEqual(errors, [], 'No browser errors');}
  };
}

const countEvent = (state, kind, label) => state.events.filter(event => event.kind === kind && event.label === label).length;

async function run() {
  let passed = 0;
  function check(name, body) {body(); passed++; console.log('PASS ' + name);}

  check('successful persistence applies once before presentation, including replayed submissions', () => {
    const f = transactionFixture();
    f.ctx.confirmMaterialEnhancement(); f.ctx.confirmMaterialEnhancement();
    assert.equal(f.callbacks.length, 2);
    f.callbacks[0](); f.callbacks[0](); f.callbacks[1]();
    // A stale confirmation must also remain harmless after the result is closed.
    f.ctx.enhancementBusy = false;
    f.callbacks[1]();
    assert.equal(f.counts.random, 1);
    assert.equal(f.ctx.walletGBP, 890);
    assert.deepEqual(Array.from(f.ctx.coachCards, p => p.id), [2,3]);
    assert.equal(f.target.enhancementLevel, 5);
    assert.equal(f.ctx.missionData.state.enhance, 3);
    assert.equal(f.ctx.missionData.state.enhanceWin, 2);
    assert.equal(f.ctx.economyLog.length, 2);
    assert.deepEqual(f.events.map(event => event.kind), ['save','render','presentation']);
    assert.deepEqual(f.events[0], {kind:'save', wallet:890, cards:[2,3], level:5});
    assert.equal(f.presentations.length, 1);
    assert.equal(f.presentations[0].result.before, 84, 'The saved before value is OVR');
    assert.equal(f.presentations[0].result.materials.length, 0);
    assert.equal(f.ctx.materialEnhancement, null);
  });

  check('a failed low-grade upgrade keeps its grade and all cards', () => {
    const f = transactionFixture({roll:.99});
    f.ctx.confirmMaterialEnhancement(); f.callbacks[0](); f.callbacks[0]();
    assert.equal(f.target.enhancementLevel, 4);
    assert.equal(f.ctx.walletGBP, 890);
    assert.deepEqual(Array.from(f.ctx.coachCards, p => p.id), [2,3]);
    assert.equal(f.counts.random, 1);
    assert.equal(f.ctx.missionData.state.enhance, 3);
    assert.equal(f.ctx.missionData.state.enhanceWin, 1);
    assert.deepEqual(f.events.map(event => event.kind), ['save','render','presentation']);
    assert.equal(f.events[0].level, 4);
    assert.equal(f.presentations[0].result.success, false);
    assert.equal(f.presentations[0].result.level, 4);
    assert.equal(f.presentations[0].result.target, 5);
  });

  check('save failure restores wallet, grade, missions and log without opening a result', () => {
    const f = transactionFixture({saveOK:false});
    const before = f.snapshot();
    f.ctx.confirmMaterialEnhancement(); f.callbacks[0]();
    assert.deepEqual(f.snapshot(), before);
    assert.equal(f.ctx.enhancementBusy, false);
    assert.ok(f.ctx.materialEnhancement, 'The selection remains available after rollback');
    assert.equal(f.presentations.length, 0);
    assert.deepEqual(f.events.map(event => event.kind), ['save','dialog']);
    assert.match(f.events[1].title, /저장 실패/);
  });

  check('high grade failures deduct only LP and drop one grade', () => {
    for (const grade of [8,9]){
      const f=transactionFixture({grade,roll:.99});
      f.ctx.confirmMaterialEnhancement();f.callbacks[0]();f.callbacks[0]();
      assert.equal(f.target.enhancementLevel,grade-1);
      assert.equal(f.ctx.walletGBP,1000-(grade===8?470:650));
      assert.deepEqual(Array.from(f.ctx.coachCards,p=>p.id),[2,3]);
      assert.deepEqual(Array.from(f.ctx.recycleIds),[2,3]);
      assert.equal(f.counts.random,1);
    }
  });
  check('insufficient LP and locked target prevent a transaction', () => {
    const f=transactionFixture();f.ctx.walletGBP=0;f.ctx.confirmMaterialEnhancement();assert.equal(f.callbacks.length,0);
    f.ctx.walletGBP=1000;f.target.locked=true;f.ctx.confirmMaterialEnhancement();assert.equal(f.callbacks.length,0);
  });
  const chromium = chromiumRuntime();
  const executablePath = process.env.ELEVOS_CHROMIUM_PATH || (fs.existsSync('/tmp/chromium') ? '/tmp/chromium' : undefined);
  const browser = await chromium.launch({headless:true, executablePath, args:['--no-sandbox','--disable-dev-shm-usage']});
  async function browserCheck(name, body, options) {
    const f = await browserFixture(browser, options);
    try {await body(f); passed++; console.log('PASS ' + name);}
    finally {await f.close();}
  }
  try {
    await browserCheck('normal browser time reveals the result without user input', async f => {
      await f.open('automatic');
      assert.equal((await f.state()).phase, 'charging');
      await f.page.waitForFunction(() => document.querySelector('#enhancement-animation')?.dataset.phase === 'success', null, {timeout:7000});
      const result = await f.state();
      assert.equal(result.active, true);
      assert.equal(result.action, '확인');
      assert.match(result.text, /OVR\s+84\s*→\s*85/);
      assert.equal(countEvent(result, 'reveal', 'automatic'), 1);
      assert.equal(countEvent(result, 'close', 'automatic'), 0);
    }, {clock:false});

    await browserCheck('skip and repeated reveal share one result; confirmation closes once', async f => {
      await f.open('skip');
      const initial = await f.state();
      assert.equal(initial.action, '결과 바로 보기');
      assert.equal(initial.modal, true);
      await f.page.locator('.r34-enhance-action').click();
      await f.page.evaluate(() => {ElevosEnhancementUI.reveal(); ElevosEnhancementUI.reveal();});
      await f.advance(10000);
      const result = await f.state();
      assert.equal(result.phase, 'success');
      assert.equal(result.action, '확인');
      assert.equal(countEvent(result, 'reveal', 'skip'), 1);
      assert.equal(countEvent(result, 'close', 'skip'), 0);
      await f.page.locator('.r34-enhance-action').click();
      await f.page.evaluate(() => {ElevosEnhancementUI.close(); ElevosEnhancementUI.close();});
      await f.settle();
      const closed = await f.state();
      assert.equal(closed.active, false);
      assert.equal(closed.busy, false);
      assert.equal(countEvent(closed, 'close', 'skip'), 1);
    });

    await browserCheck('Escape reveals the actual failed grade before closing the result', async f => {
      await f.open('failure', {success:false, afterLevel:3, afterOVR:83});
      await f.page.keyboard.press('Escape');
      const result = await f.state();
      assert.equal(result.active, true);
      assert.equal(result.modal, true);
      assert.equal(result.phase, 'failure');
      assert.match(result.text, /\+\s*3/);
      assert.match(result.text, /£110/);
      assert.match(result.text, /재료\s+1장/);
      assert.equal(countEvent(result, 'reveal', 'failure'), 1);
      assert.equal(countEvent(result, 'close', 'failure'), 0);
      await f.page.keyboard.press('Escape');
      await f.settle();
      const closed = await f.state();
      assert.equal(closed.active, false);
      assert.equal(countEvent(closed, 'close', 'failure'), 1);
      await f.advance(10000);
      assert.equal(countEvent(await f.state(), 'reveal', 'failure'), 1);
    });

    await browserCheck('replacement cancels the old session without invoking its close callback', async f => {
      await f.open('old');
      const deadline = await f.page.evaluate(() => __r34Clock.lastDue());
      assert.ok(deadline > 0, 'Non-reduced presentation has a finite reveal delay');
      await f.advance(Math.max(0, deadline - 1));
      await f.open('replacement');
      await f.settle();
      await f.advance(2);
      const current = await f.state();
      assert.equal(current.dialogs, 1);
      assert.equal(current.active, true);
      assert.equal(current.phase, 'charging');
      assert.equal(current.busy, true, 'An old session must not release the new transaction UI lock');
      assert.equal(countEvent(current, 'close', 'old'), 0);
      assert.equal(countEvent(current, 'reveal', 'old'), 0);
      await f.advance(10000);
      const result = await f.state();
      assert.equal(countEvent(result, 'reveal', 'replacement'), 1);
      assert.equal(countEvent(result, 'close', 'old'), 0);
    });

    await browserCheck('closing a charging session cannot release a later session through a pending timer', async f => {
      await f.open('closed-early');
      const deadline = await f.page.evaluate(() => __r34Clock.lastDue());
      await f.advance(Math.max(0, deadline - 1));
      await f.page.evaluate(() => ElevosEnhancementUI.close());
      await f.open('new');
      await f.settle();
      await f.advance(2);
      const current = await f.state();
      assert.equal(current.phase, 'charging');
      assert.equal(current.busy, true);
      assert.equal(countEvent(current, 'close', 'closed-early'), 1);
      assert.equal(countEvent(current, 'reveal', 'closed-early'), 0);
      await f.advance(10000);
      assert.equal(countEvent(await f.state(), 'reveal', 'new'), 1);
    });

    await browserCheck('native modal focus blocks background controls and restores the trigger', async f => {
      await f.open('focus');
      assert.equal((await f.state()).modal, true);
      assert.equal(await f.page.evaluate(() => document.activeElement.classList.contains('r34-enhance-action')), true);
      assert.equal(await f.page.evaluate(() => {
        document.getElementById('r34-background').focus();
        return document.querySelector('#enhancement-animation').contains(document.activeElement);
      }), true, 'The modal must reject programmatic background focus');
      for (const key of ['Tab','Tab','Shift+Tab','Shift+Tab']) {
        await f.page.keyboard.press(key);
        assert.ok(!['r34-trigger','r34-background'].includes((await f.state()).activeElement), 'Tab must not reach background controls');
      }
      await f.page.evaluate(() => {ElevosEnhancementUI.reveal(); ElevosEnhancementUI.close();});
      await f.settle();
      assert.equal(await f.page.evaluate(() => document.activeElement.id), 'r34-trigger');
    });

    await browserCheck('reduced motion reveals both outcomes immediately with no active animation', async f => {
      for (const success of [true,false]) {
        const label = success ? 'reduced-success' : 'reduced-failure';
        await f.open(label, {success, afterLevel:success ? 5 : 3, afterOVR:success ? 85 : 83});
        const result = await f.state();
        assert.equal(result.phase, success ? 'success' : 'failure');
        assert.equal(result.action, '확인');
        assert.equal(countEvent(result, 'reveal', label), 1);
        await f.settle();
        const running = await f.page.evaluate(() => document.querySelector('#enhancement-animation').getAnimations({subtree:true}).filter(animation => animation.playState === 'running' || animation.pending).length);
        assert.equal(running, 0);
        await f.page.evaluate(() => ElevosEnhancementUI.close());
        await f.advance(10000);
        assert.equal(countEvent(await f.state(), 'close', label), 1);
      }
    }, {reduced:true});

    await browserCheck('the full game CSS preserves readable enhancement text in light, soft and dark themes', async f => {
      async function verifyContrast(theme, phase) {
        const metrics = await f.page.evaluate(() => {
          const rgba = value => {
            if (!/^rgba?\(/.test(value)) throw Error('Unexpected computed color: ' + value);
            const values = value.match(/[\d.]+/g).map(Number);
            return [...values.slice(0,3), values[3] ?? 1];
          };
          const blend = (front, back) => front.slice(0,3).map((value,index) => value*front[3] + back[index]*(1-front[3])).concat(1);
          const background = node => {
            if (!node) return [[255,255,255,1]];
            const style = getComputedStyle(node), color = rgba(style.backgroundColor);
            const base = color[3] === 1 ? [color] : background(node.parentElement).map(back => blend(color, back));
            if (style.backgroundImage === 'none') return base;
            assertGradient(style.backgroundImage);
            const stops = [...style.backgroundImage.matchAll(/rgba?\([^)]*\)/g)].map(match => rgba(match[0]));
            if (stops.length < 2) throw Error('Expected computed gradient colors');
            const samples = [];
            for (let index = 1; index < stops.length; index++) {
              for (const t of [0,.25,.5,.75,1]) {
                const sample = stops[index-1].map((value, channel) => value + (stops[index][channel]-value)*t);
                for (const back of base) samples.push(blend(sample, back));
              }
            }
            return samples;
          };
          function assertGradient(image) {
            if (!image.startsWith('linear-gradient(')) throw Error('Unexpected text background: ' + image);
          }
          const luminance = color => color.slice(0,3).map(value => {
            const normalized = value/255;
            return normalized <= .04045 ? normalized/12.92 : ((normalized+.055)/1.055)**2.4;
          }).reduce((sum, value, index) => sum + value*[.2126,.7152,.0722][index], 0);
          return ['.r34-enhance-header h2','.r34-enhance-header>span','.r34-enhance-status h3','.r34-enhance-status p'].map(selector => {
            const node = document.querySelector(selector), text = rgba(getComputedStyle(node).color);
            const contrast = Math.min(...background(node).map(back => {
              const a = luminance(blend(text, back)), b = luminance(back);
              return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
            }));
            return {selector, color:getComputedStyle(node).color, contrast};
          });
        });
        for (const metric of metrics) assert.ok(metric.contrast >= 4.5,
          theme + '/' + phase + ' ' + metric.selector + ' contrast ' + metric.contrast.toFixed(2) + ' (' + metric.color + ')');
      }
      for (const theme of ['light','soft','dark']) {
        await f.page.evaluate(theme => {document.documentElement.dataset.elevosTheme = theme;}, theme);
        await f.open('contrast-' + theme);
        await verifyContrast(theme, 'charging');
        await f.page.evaluate(() => ElevosEnhancementUI.reveal());
        await verifyContrast(theme, 'success');
        await f.open('contrast-failure-' + theme, {success:false, afterLevel:3, afterOVR:83});
        await f.page.evaluate(() => ElevosEnhancementUI.reveal());
        await verifyContrast(theme, 'failure');
        await f.page.evaluate(() => ElevosEnhancementUI.close());
      }
    }, {allCSS:true});

    await browserCheck('missing or failed presentation refreshes the unlocked fallback screen', async f => {
      await f.page.evaluate(() => {
        window.__r34Fallback = {renders:[], dialogs:[]};
        window.enhancementBusy = false;
        window.overall = player => player.ovr;
        window.specialLabel = () => '기본 시즌';
        window.avatar = () => '';
        window.formatGBP = value => '£' + value;
        window.dismissGameDialog = () => document.getElementById('elevos-game-dialog')?.remove();
        window.render = () => {
          __r34Fallback.renders.push(enhancementBusy);
          document.getElementById('r34-trigger').disabled = enhancementBusy;
        };
        window.showGameDialog = (title, rows) => {
          __r34Fallback.dialogs.push({title, rows});
          const dialog = document.createElement('div');
          dialog.id = 'elevos-game-dialog';
          const button = document.createElement('button');
          button.dataset.fallbackOk = '';
          button.textContent = '확인';
          button.onclick = () => dialog.remove();
          dialog.append(button);
          document.body.append(dialog);
        };
      });
      await f.page.addScriptTag({content:extractFunction('enhancementLevel') + '\n' + extractFunction('showUnifiedEnhancement')});
      for (const missing of [true,false]) {
        const state = await f.page.evaluate(missing => {
          __r34Fallback.renders.length = 0;
          window.ElevosEnhancementUI = missing ? undefined : {open() {throw Error('Presentation fixture failure');}};
          enhancementBusy = true;
          render();
          const player = {id:1, name:'검증 선수', pos:'ST', enhancementLevel:5, ovr:85};
          showUnifiedEnhancement(player, {level:4, target:5, before:84, success:true, cost:110, materials:[{id:2}]});
          return {busy:enhancementBusy, disabled:document.getElementById('r34-trigger').disabled,
            renders:__r34Fallback.renders.slice(), result:__r34Fallback.dialogs.at(-1), grade:player.enhancementLevel};
        }, missing);
        assert.equal(state.busy, false);
        assert.equal(state.disabled, false, 'Fallback must refresh controls rendered while the transaction was busy');
        assert.deepEqual(state.renders, [true,false]);
        assert.equal(state.grade, 5);
        assert.equal(state.result.title, '강화 성공');
        assert.equal(state.result.rows.find(row => row[0] === '강화')[1], '+4 → +5');
        await f.page.locator('[data-fallback-ok]').click();
        assert.equal(await f.page.locator('#r34-trigger').isEnabled(), true);
      }
    });
  } finally {await browser.close();}
  console.log(passed + ' classic enhancement regression cases passed');
}

run().catch(error => {console.error(error); process.exitCode = 1;});
