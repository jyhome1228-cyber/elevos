'use strict';
const {test,expect}=require('@playwright/test');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
async function installMatchUI(page,theme){
 // Match modules resolve relative assets from document.baseURI; every request remains blocked below.
 await page.setContent('<html data-elevos-theme="'+theme+'"><head><base href="https://elevos.test/"></head><body></body></html>');
 await page.addStyleTag({path:path.join(root,'game-base.css')});
 await page.addStyleTag({path:path.join(root,'styles/legacy-d01.css')});
 await page.addStyleTag({path:path.join(root,'styles/classic-match-r41.css')});
 await page.addScriptTag({path:path.join(root,'engine/direct-match-d07.js')});
 await page.addScriptTag({path:path.join(root,'ui/classic-match-r41.js')});
}
async function expectReadableScore(dialog,theme){
 const score=dialog.locator('.d09-score');
 await expect(score).toBeVisible();
 // The score box can have its own opaque background inside the header.
 // Resolve the nearest painted background rather than skipping it for the outer header.
 const colors=await score.evaluate(node=>{
  const rgb=value=>{
   const components=value.match(/[\d.]+/g).map(Number);
   return {channels:components.slice(0,3),alpha:components[3]??1};
  };
  const luminance=color=>{
   const linear=color.channels.map(channel=>{const c=channel/255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)});
   return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];
  };
  const layers=[];let background=null,backgroundElement=null;
  for(let element=node;element;element=element.parentElement){
   const layer=rgb(getComputedStyle(element).backgroundColor);
   if(layer.alpha===1){background=layer;backgroundElement=element.className||element.tagName;break}
   if(layer.alpha>0)layers.push(layer);
  }
  if(!background)return {background:null};
  // Preserve any translucent paint between the text and its nearest opaque ancestor.
  for(const layer of layers.reverse())background.channels=layer.channels.map((channel,i)=>channel*layer.alpha+background.channels[i]*(1-layer.alpha));
  const foreground=rgb(getComputedStyle(node).color);
  foreground.luminance=luminance(foreground);background.luminance=luminance(background);
  return {foreground,background,backgroundElement,contrast:(Math.max(foreground.luminance,background.luminance)+.05)/(Math.min(foreground.luminance,background.luminance)+.05)};
 });
 expect(colors.background,'Score needs an opaque rendered background for a reliable contrast check').not.toBeNull();
 expect(colors.foreground.alpha).toBe(1);expect(colors.background.alpha).toBe(1);
 expect(colors.contrast,'Score must remain legible against its rendered background: '+colors.backgroundElement).toBeGreaterThanOrEqual(4.5);
 if(theme==='light')expect(colors.foreground.luminance).toBeLessThan(colors.background.luminance);
 else expect(colors.foreground.luminance).toBeGreaterThan(colors.background.luminance);
}
for(const variant of [{name:'desktop light',width:1280,height:800,theme:'light'},{name:'desktop dark',width:1280,height:800,theme:'dark'},{name:'tablet light',width:820,height:1180,theme:'light'},{name:'tablet landscape dark',width:1180,height:820,theme:'dark'}]){
 test('direct match opens and closes cleanly: '+variant.name,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>route.abort());
 await page.setViewportSize({width:variant.width,height:variant.height});
 await installMatchUI(page,variant.theme);
 await page.addScriptTag({path:path.join(root,'engine/direct-pitch-d0801.js')});
 await page.evaluate(()=>{
  const positions=['GK','LB','CB','CB','RB','CM','CM','CAM','LW','ST','RW'];
  const teams=[1,2].map(id=>({id,name:'QA Team '+id,formation:'433',players:positions.map((position,i)=>({id:id*100+i,name:'Player '+i,number:i+1,position,ovr:75,fitness:100,x:10+(i%5)*20,y:i===0?100:i<5?75:i<8?50:20}))}));
  const context=window.ElevosDirectD07.prepare({manager:1,season:2026,round:0,competition:'league',difficulty:1,statScale:99,teams});
  if(!window.ElevosPitchD0801.open(context))throw Error('Match did not open');
 });
 const dialog=page.getByRole('dialog',{name:'직접 플레이 경기장'});
 await expect(dialog).toBeVisible();
 await expect(dialog.locator('.r41-match-stage')).toHaveCount(1);
 await expect(dialog.locator('.d09-score')).toHaveText('0 : 0');
 await expect(dialog.locator('.d0801-stage canvas').first()).toBeVisible();
 const bounds=await dialog.boundingBox();expect(bounds).not.toBeNull();expect(bounds.x).toBeGreaterThanOrEqual(-1);expect(bounds.y).toBeGreaterThanOrEqual(-1);expect(bounds.x+bounds.width).toBeLessThanOrEqual(variant.width+1);expect(bounds.y+bounds.height).toBeLessThanOrEqual(variant.height+1);
 const hud=dialog.locator('.d09-player-hud');await expect(hud).toBeVisible();await expectReadableScore(dialog,variant.theme);
 await expect(dialog.getByRole('button',{name:'전술 · 선수 교체'})).toBeEnabled({timeout:10000});
 await dialog.getByText('조작 안내',{exact:true}).click();
 await expect(dialog.locator('.d13-controls-help')).toHaveJSProperty('open',true);
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(350);await page.keyboard.up('ArrowRight');
 await expect(dialog.locator('.d13-controls-help')).toHaveJSProperty('open',false);
 await page.keyboard.press('KeyS');await page.keyboard.press('KeyD');
 await dialog.getByRole('button',{name:'경기 준비로 돌아가기'}).click();
 await dialog.getByRole('button',{name:'경기 종료',exact:true}).click();
 await expect(page.locator('dialog.d0801-preview')).toHaveCount(0);
 await expect.poll(()=>page.evaluate(()=>window.ElevosPitchD0801.isActive()),{timeout:5000}).toBe(false);
 expect(errors).toEqual([]);
});
}

test('goal overlay shows scorer, team, score and jersey fallback without images and resumes play',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const imageRequests=[];page.on('request',request=>{if(request.resourceType()==='image')imageRequests.push(request.url())});
 await page.route('**/*',route=>route.abort());
 await page.setViewportSize({width:1280,height:800});
 await installMatchUI(page,'light');
 // Instrument the isolated test copy only; no production debug hook or career mutation.
 const fs=require('node:fs');
 const source=fs.readFileSync(path.join(root,'engine/direct-pitch-d0801.js'),'utf8');
 const anchor='const first=kickoff(pawns,ball,0);';
 expect(source.split(anchor).length).toBe(2);
 await page.addScriptTag({content:source.replace(anchor,anchor+'window.__matchQA={ball,match,pawns};')});
 await page.evaluate(()=>{
  const positions=['GK','LB','CB','CB','RB','CM','CM','CAM','LW','ST','RW'];
  const teams=[1,2].map(id=>({id,name:'QA Team '+id,formation:'433',players:positions.map((position,i)=>({id:id*100+i,name:'Player '+i,number:i+1,position,ovr:75,fitness:100,x:10+(i%5)*20,y:i===0?100:i<5?75:i<8?50:20}))}));
  const context=window.ElevosDirectD07.prepare({manager:1,season:2026,round:0,competition:'league',difficulty:1,statScale:99,teams});
  window.ElevosPitchD0801.open(context);
 });
 const dialog=page.getByRole('dialog',{name:'직접 플레이 경기장'});
 await expect(dialog.getByRole('button',{name:'전술 · 선수 교체'})).toBeEnabled({timeout:10000});
 await page.waitForTimeout(300);
 const imagesBeforeGoal=imageRequests.slice();
 await page.evaluate(()=>{const {ball,pawns}=window.__matchQA;Object.assign(ball,{x:106,y:34,z:0,vz:0,vx:0,vy:0,ownerId:null,targetId:null,lastTouchTeam:0,lastTouchPlayer:pawns.find(p=>p.own&&p.position==='ST').id,touchCooldown:1})});
 const overlay=dialog.locator('.s0413-goal-visual');
 await expect(overlay).toBeVisible();
 await expect(dialog.locator('.r41-match-stage')).toHaveCount(1);
 await expect(overlay.locator('.s0508-goal-score')).toHaveText('1 : 0');
 await expect(overlay.locator('.s0508-goal-team')).toHaveText('QA Team 1');
 await expect(overlay.locator(':scope > span')).toHaveText('Player 9');
 await expect(overlay.locator('.ig23-goal-portrait')).toHaveText('10');
 await expect(overlay.locator('img')).toHaveCount(0);
 await expectReadableScore(dialog,'light');
 await page.waitForTimeout(800);await expect(overlay).toBeVisible();
 expect(imageRequests).toEqual(imagesBeforeGoal);
 await expect(overlay).toBeHidden({timeout:10000});
 await expect.poll(()=>page.evaluate(()=>window.__matchQA.match.phase),{timeout:15000}).toBe('play');
 expect(await page.evaluate(()=>window.__matchQA.pawns.filter(p=>p.own).every(p=>p.side===0))).toBe(true);
 await expect(dialog.locator('.d09-score')).toHaveText('1 : 0');
 await dialog.getByRole('button',{name:'경기 준비로 돌아가기'}).click();
 await dialog.getByRole('button',{name:'경기 종료',exact:true}).click();
 await expect(page.locator('dialog.d0801-preview')).toHaveCount(0);
 expect(errors).toEqual([]);
});
