/* D08-01: isolated canvas pitch preview. No career writes. */
(function(root){'use strict';
const W=105,H=68,M=6;
function camera(width,height,zoom=1){
 const scale=Math.min(width/(W+2*M),height/(H+2*M))*zoom;
 return {scale,x:(width-W*scale)/2,y:(height-H*scale)/2};
}
function draw(ctx,width,height,zoom){
 const c=camera(width,height,zoom);
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#142c24';ctx.fillRect(0,0,width,height);
 ctx.translate(c.x,c.y);ctx.scale(c.scale,c.scale);
 ctx.fillStyle='#347c49';ctx.fillRect(0,0,W,H);
 for(let i=0;i<10;i++){ctx.fillStyle=i%2?'#ffffff08':'#00000008';ctx.fillRect(i*W/10,0,W/10,H)}
 ctx.strokeStyle='#e0eee0';ctx.lineWidth=.22;ctx.strokeRect(0,0,W,H);
 ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.stroke();
 const circle=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke()};
 const dot=(x,y)=>{ctx.beginPath();ctx.fillStyle='#e0eee0';ctx.arc(x,y,.24,0,Math.PI*2);ctx.fill()};
 circle(W/2,H/2,9.15);dot(W/2,H/2);
 for(const right of [false,true]){
 const x=right?W:0,sign=right?-1:1;
 ctx.strokeRect(right?W-16.5:0,(H-40.32)/2,16.5,40.32);
 ctx.strokeRect(right?W-5.5:0,(H-18.32)/2,5.5,18.32);
 dot(x+sign*11,H/2);
 const angle=Math.acos(5.5/9.15);ctx.beginPath();ctx.arc(x+sign*11,H/2,9.15,right?Math.PI-angle:-angle,right?Math.PI+angle:angle);ctx.stroke();
 ctx.strokeRect(right?W:-2.2,(H-7.32)/2,2.2,7.32);
 for(let k=1;k<5;k++){const yy=(H-7.32)/2+k*7.32/5;ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x-sign*2.2,yy);ctx.stroke()}
 }
 for(const [x,y,start] of [[0,0,0],[W,0,Math.PI/2],[W,H,Math.PI],[0,H,Math.PI*1.5]]){ctx.beginPath();ctx.arc(x,y,1,start,start+Math.PI/2);ctx.stroke()}
}
let active=null;
function open(context){
 if(active)return false;
 const session=root.ElevosDirectD07.createSession(context);
 const dialog=document.createElement('dialog');dialog.className='d0801-preview';dialog.setAttribute('aria-label','직접 플레이 경기장 미리보기');
 const header=document.createElement('header');const title=document.createElement('strong');title.textContent=context.teams.map(t=>t.name).join('  VS  ');header.append(title);
 const exit=document.createElement('button');exit.type='button';exit.textContent='경기 준비로 돌아가기';header.append(exit);
 const stage=document.createElement('div');stage.className='d0801-stage';const canvas=document.createElement('canvas');canvas.setAttribute('aria-label','축구 경기장 탑뷰');stage.append(canvas);
 const footer=document.createElement('footer');const status=document.createElement('span');status.textContent='연습용 경기장 미리보기 · 선수 조작은 준비 중';footer.append(status);
 let zoom=1;const toggle=document.createElement('button');toggle.type='button';toggle.textContent='카메라 확대';footer.append(toggle);dialog.append(header,stage,footer);
 let observer=null,closed=false;
 const resize=()=>{const rect=stage.getBoundingClientRect(),dpr=Math.min(2,root.devicePixelRatio||1);if(rect.width<1||rect.height<1)return;canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);const ctx=canvas.getContext('2d');if(ctx)draw(ctx,canvas.width,canvas.height,zoom)};
 const cleanup=()=>{if(closed)return;closed=true;observer?.disconnect();root.removeEventListener('resize',resize);session.cancel();dialog.remove();active=null};
 exit.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',cleanup);toggle.addEventListener('click',()=>{zoom=zoom===1?1.25:1;toggle.textContent=zoom===1?'카메라 확대':'전체 경기장';resize()});
 document.body.append(dialog);try{dialog.showModal();active=dialog;if(typeof ResizeObserver==='function'){observer=new ResizeObserver(resize);observer.observe(stage)}root.addEventListener('resize',resize);resize();return true}catch(e){cleanup();throw e}
}
root.ElevosPitchD0801=Object.freeze({open,camera,draw});
})(globalThis);
