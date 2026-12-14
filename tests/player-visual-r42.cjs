'use strict';

// Exercise the public renderer on a real Canvas. No private rig functions,
// production source rewriting, network access, or career save data are used.
// Run: ELEVOS_CHROMIUM_PATH=/path/to/chromium node tests/player-visual-r42.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');

async function run() {
  const executablePath = process.env.ELEVOS_CHROMIUM_PATH ||
    (fs.existsSync('/tmp/chromium') ? '/tmp/chromium' : undefined);
  const browser = await chromium.launch({headless:true,executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.abort());
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addScriptTag({path:path.join(root, 'engine/direct-match-d07.js')});
    await page.addScriptTag({path:path.join(root, 'engine/direct-pitch-d0801.js')});

    const result = await page.evaluate(() => {
      const api = window.ElevosPitchD0801;
      const canvas = document.createElement('canvas');
      canvas.width = 1536;
      canvas.height = 900;
      const actual = canvas.getContext('2d', {willReadFrequently:true});
      let label = 'setup';
      let operations = {calls:0,gradients:0,drawImage:0};
      const finite = (value, where) => {
        if (typeof value === 'number' && !Number.isFinite(value)) {
          throw new Error(label+': non-finite Canvas value in '+where+': '+value);
        }
      };
      const checked = new Proxy(actual, {
        get(target, key) {
          const value = Reflect.get(target, key, target);
          if (typeof value !== 'function') return value;
          return (...args) => {
            for (const arg of args) finite(arg, String(key));
            if (key === 'setTransform' && args.length === 1 && args[0]) {
              for (const field of ['a','b','c','d','e','f']) finite(args[0][field], 'setTransform.'+field);
            }
            operations.calls++;
            if (key === 'createLinearGradient' || key === 'createRadialGradient') operations.gradients++;
            if (key === 'drawImage') operations.drawImage++;
            return value.apply(target, args);
          };
        },
        set(target, key, value) {
          finite(value, String(key));
          Reflect.set(target, key, value, target);
          return true;
        }
      });
      const freeze = value => {
        if (value && typeof value === 'object' && !Object.isFrozen(value)) {
          for (const child of Object.values(value)) freeze(child);
          Object.freeze(value);
        }
        return value;
      };
      const pawn = (angle, scenario, phase = 0) => {
        const speed = scenario.speed || 0;
        const p = {
          id:4201,teamId:0,teamIndex:0,side:0,own:true,
          name:'',number:42,position:scenario.keeper?'GK':'CM',
          x:52.5,y:34,facing:angle,moving:speed>0,
          motionX:Math.cos(angle)*speed,motionY:Math.sin(angle)*speed,
          visualBlend:speed>0?1:0,visualPhase:phase*Math.PI*2,
          hasBall:!!scenario.dribble,visualDribble:scenario.dribble?1:0,
          statScale:99,ovr:88,positionFit:1,fitness:90,
          effectiveStats:{strength:84},
          diveDirection:Math.cos(angle)>=0?1:-1,diveHeight:1
        };
        if (scenario.action) {
          if (!api.triggerMotion(p, scenario.action, angle, .8)) {
            throw new Error('Fixture action was not accepted: '+scenario.action);
          }
          // The public motion updater caps one step at 50 ms. Advance the
          // entire target interval so early/middle/late action poses differ.
          let remaining = p.visualTime*phase;
          while (remaining > 1e-9) {
            const step = Math.min(.05, remaining);
            api.advanceMotion(p, step);
            remaining -= step;
          }
        }
        return p;
      };
      const render = (name, players, ball, quality = 0, zoom = 2.2) => {
        label = name;
        const focus = freeze({x:52.5,y:34,mode:'broadcast',renderLevel:quality});
        freeze(players);
        freeze(ball);
        const before = JSON.stringify({players,ball,focus});
        operations = {calls:0,gradients:0,drawImage:0};
        api.draw(checked, canvas.width, canvas.height, zoom, players, ball, focus, .37);
        if (JSON.stringify({players,ball,focus}) !== before) {
          throw new Error(name+': drawing mutated its player, ball, or camera input');
        }
        if (operations.calls < 20) throw new Error(name+': renderer did not draw the fixture');
        return {...operations};
      };

      // Frozen inputs catch even temporary mutations. Real Canvas methods may
      // silently ignore NaN, so the proxy checks every numeric draw argument.
      const scenarios = [
        {name:'idle'}, {name:'run',speed:5}, {name:'sprint',speed:9},
        {name:'dribble',speed:6,dribble:true},
        {name:'shot',speed:4,action:'shot'},
        {name:'slide',speed:6,action:'slide'},
        {name:'keeper-ready',keeper:true},
        {name:'keeper-dive',keeper:true,action:'dive'},
        {name:'keeper-catch',keeper:true,action:'catch'},
        {name:'keeper-punch',keeper:true,action:'punch'}
      ];
      let cases = 0, checkedCalls = 0;
      for (let direction = 0; direction < 8; direction++) {
        const angle = direction*Math.PI/4;
        for (const scenario of scenarios) {
          for (const phase of [.08,.42,.78]) {
            const p = pawn(angle, scenario, phase);
            const ball = api.createBall(p);
            Object.assign(ball, {x:p.x+4,y:p.y+1.5,z:phase>.4?1.2:0,ownerId:null});
            const count = render(scenario.name+' direction '+direction+' phase '+phase, [p], ball);
            checkedCalls += count.calls;
            cases++;
          }
        }
      }

      // Measure the actual blue jersey, not the rig's width constant. The
      // default white shorts separate it from blue socks; the central crop
      // excludes the blue stands. A connected component removes stray pixels.
      const jersey = angle => {
        const p = pawn(angle, {name:'idle'});
        p.number = null;
        render('jersey silhouette '+angle, [p], null, 0, 2.6);
        const left = Math.floor(canvas.width/2)-150;
        const top = Math.floor(canvas.height/2)-170;
        const width = 300, height = 220;
        const data = actual.getImageData(left, top, width, height).data;
        const mask = new Uint8Array(width*height);
        for (let i = 0; i < mask.length; i++) {
          const r=data[i*4],g=data[i*4+1],b=data[i*4+2];
          mask[i] = Number(b>65 && b>r*1.5 && b>g*1.18 && data[i*4+3]>200);
        }
        const seen = new Uint8Array(mask.length);
        let largest = [];
        for (let start = 0; start < mask.length; start++) {
          if (!mask[start] || seen[start]) continue;
          const component = [start];
          seen[start] = 1;
          for (let cursor = 0; cursor < component.length; cursor++) {
            const index=component[cursor],x=index%width,y=Math.floor(index/width);
            const adjacent=[];
            if(x>0)adjacent.push(index-1);
            if(x+1<width)adjacent.push(index+1);
            if(y>0)adjacent.push(index-width);
            if(y+1<height)adjacent.push(index+width);
            for(const next of adjacent){
              if(mask[next]&&!seen[next]){seen[next]=1;component.push(next);}
            }
          }
          if (component.length > largest.length) largest = component;
        }
        if (largest.length < 50) throw new Error('No measurable blue jersey at angle '+angle);
        let minY=height,maxY=0;
        const rows = new Map();
        for (const index of largest) {
          const x=index%width,y=Math.floor(index/width);
          minY=Math.min(minY,y);maxY=Math.max(maxY,y);
          if(!rows.has(y))rows.set(y,[]);
          rows.get(y).push(x);
        }
        // The middle of the shirt excludes the shoulder/sleeve flare. Use the
        // longest filled run so a detached arm cannot inflate the torso width.
        // The upper quartile tolerates the near arm covering some torso rows;
        // a median can mistake that correct overlap for a paper-thin jersey.
        const rowWidths=[];
        for (let y=Math.ceil(minY+(maxY-minY)*.40);y<=Math.floor(minY+(maxY-minY)*.68);y++) {
          const xs=(rows.get(y)||[]).sort((a,b)=>a-b);
          let run=0,best=0,previous=-2;
          for(const x of xs){run=x===previous+1?run+1:1;best=Math.max(best,run);previous=x;}
          if(best)rowWidths.push(best);
        }
        rowWidths.sort((a,b)=>a-b);
        if(!rowWidths.length)throw new Error('Jersey has no middle silhouette at angle '+angle);
        return {pixels:largest.length,width:rowWidths[Math.floor(rowWidths.length*.75)],height:maxY-minY+1};
      };
      const silhouettes = {
        front:jersey(Math.PI/2),back:jersey(-Math.PI/2),
        right:jersey(0),left:jersey(Math.PI)
      };
      const frontalWidth = (silhouettes.front.width+silhouettes.back.width)/2;
      const sideRatios = {right:silhouettes.right.width/frontalWidth,left:silhouettes.left.width/frontalWidth};

      // This checks actual rendering cost, not a quality flag or copied rig
      // formula. Every pawn is unselected so the normal detail override is off.
      const squad = Array.from({length:12},(_,i) => {
        const p=pawn((i%8)*Math.PI/4,{name:'run',speed:6},i/12);
        Object.assign(p,{id:4300+i,x:37+(i%4)*10,y:23+Math.floor(i/4)*11,number:i+1});
        return p;
      });
      const normal = render('normal quality squad', squad, null, 0, 1.5);
      const low = render('low quality squad', squad, null, 2, 1.5);
      return {cases,checkedCalls,silhouettes,sideRatios,normal,low};
    });

    assert.deepEqual(errors, [], 'No browser errors during public draw() calls');
    assert.equal(result.cases, 240, 'All eight directions and ten movement/action states were drawn at three phases');
    assert.ok(result.checkedCalls > 10000, 'Finite-value checks covered real rendering operations');
    for (const side of ['left','right']) {
      assert.ok(result.sideRatios[side] >= .52,
        side+' jersey collapsed in profile: '+JSON.stringify(result.silhouettes)+' ratios='+JSON.stringify(result.sideRatios));
    }
    assert.ok(result.normal.gradients > 0, 'Normal quality draws lit surfaces');
    assert.ok(result.low.gradients < result.normal.gradients, 'Low quality allocates fewer gradients');
    assert.ok(result.low.drawImage < result.normal.drawImage, 'Low quality draws fewer cached pitch strips');
    console.log('PASS 240 public-render poses: finite Canvas coordinates and deeply frozen player/ball/camera inputs');
    console.log('PASS profile jersey pixel widths '+JSON.stringify({silhouettes:result.silhouettes,sideRatios:result.sideRatios}));
    console.log('PASS lower render budget '+JSON.stringify({normal:result.normal,low:result.low}));
  } finally {
    await browser.close();
  }
}

run().catch(error => {console.error(error);process.exitCode=1;});
