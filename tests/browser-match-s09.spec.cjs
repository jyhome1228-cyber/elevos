'use strict';
const {test,expect}=require('@playwright/test');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
for(const variant of [{name:'desktop light',width:1280,height:800,theme:'light'},{name:'desktop dark',width:1280,height:800,theme:'dark'},{name:'tablet light',width:820,height:1180,theme:'light'},{name:'tablet landscape dark',width:1180,height:820,theme:'dark'}]){
 test('direct match opens and closes cleanly: '+variant.name,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>route.abort());
 await page.setViewportSize({width:variant.width,height:variant.height});
 await page.setContent('<html data-elevos-theme="'+variant.theme+'"><body></body></html>');
 await page.addStyleTag({path:path.join(root,'game-base.css')});
 await page.addStyleTag({path:path.join(root,'styles/legacy-d01.css')});
 await page.addScriptTag({path:path.join(root,'engine/direct-match-d07.js')});
 await page.addScriptTag({path:path.join(root,'engine/direct-pitch-d0801.js')});
 await page.evaluate(()=>{
  const positions=['GK','LB','CB','CB','RB','CM','CM','CAM','LW','ST','RW'];
  const teams=[1,2].map(id=>({id,name:'QA Team '+id,formation:'433',players:positions.map((position,i)=>({id:id*100+i,name:'Player '+i,number:i+1,position,ovr:75,fitness:100,x:10+(i%5)*20,y:i===0?100:i<5?75:i<8?50:20}))}));
  const context=window.ElevosDirectD07.prepare({manager:1,season:2026,round:0,competition:'league',difficulty:1,statScale:99,teams});
  if(!window.ElevosPitchD0801.open(context))throw Error('Match did not open');
 });
 const dialog=page.getByRole('dialog',{name:'직접 플레이 경기장'});
 await expect(dialog).toBeVisible();
 await expect(dialog.locator('.d09-score')).toHaveText('0 : 0');
 await expect(dialog.locator('.d0801-stage canvas').first()).toBeVisible();
 const bounds=await dialog.boundingBox();expect(bounds).not.toBeNull();expect(bounds.x).toBeGreaterThanOrEqual(-1);expect(bounds.y).toBeGreaterThanOrEqual(-1);expect(bounds.x+bounds.width).toBeLessThanOrEqual(variant.width+1);expect(bounds.y+bounds.height).toBeLessThanOrEqual(variant.height+1);
 const hud=dialog.locator('.d09-player-hud');await expect(hud).toBeVisible();await expect(dialog.locator('.d09-score')).toHaveCSS('color','rgb(255, 255, 255)');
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
