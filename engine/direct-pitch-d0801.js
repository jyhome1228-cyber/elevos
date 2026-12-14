/* D08-01: isolated canvas pitch preview. No career writes. */
(function(root){'use strict';
const W=105,H=68,M=6;
/* D09-09: smooth ball-follow camera, constrained to the pitch margins. */
function camera(width,height,zoom=1,focus=null){
 const scale=Math.min(width/(W+2*M),height/(H+2*M))*zoom;
 const axis=(size,length,value)=>{const half=size/(2*scale);return half>=length/2+M?length/2:Math.max(half-M,Math.min(length+M-half,value))};
 const cx=focus?axis(width,W,focus.x):W/2,cy=focus?axis(height,H,focus.y):H/2;
 return {scale,x:width/2-cx*scale,y:height/2-cy*scale};
}
function followCamera(view,ball,dt,tracking=true){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),blend=1-Math.exp(-6*clamp(Number(dt)||0,0,.1));
 const tx=tracking?clamp(ball.x+(ball.vx||0)*.16,0,W):W/2,ty=tracking?clamp(ball.y+(ball.vy||0)*.12,0,H):H/2;
 view.x+=(tx-view.x)*blend;view.y+=(ty-view.y)*blend;view.zoom+=((tracking?1.65:1)-view.zoom)*blend;
 return view;
}
/* D11-04: broadcast, ball, controlled player and tactical camera modes. */
const CAMERA_MODES=Object.freeze(['broadcast','ball','player','full']);
function cameraTarget(mode,ball,selected,match,pawns=[]){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),bx=clamp(ball.x,0,W),by=clamp(ball.y,0,H);
 const owner=pawns.find(p=>p.id===ball.ownerId&&!p.sentOff);
 const direction=owner?(owner.side===0?1:-1):Math.max(-1,Math.min(1,(ball.vx||0)/8));
 if(mode==='full')return {x:W/2,y:H/2,zoom:1};
 if(mode==='player'&&selected&&!selected.sentOff)return {x:clamp(selected.x*.72+bx*.28,0,W),y:clamp(selected.y*.72+by*.28,0,H),zoom:1.8};
 if(mode==='ball')return {x:clamp(bx+(ball.vx||0)*.16,0,W),y:clamp(by+(ball.vy||0)*.12,0,H),zoom:1.65};
 const goalDistance=Math.min(bx,W-bx),goalEvent=match?.restart?.kind==='goal';
 const proximity=clamp((28-goalDistance)/12,0,1)*clamp((27-Math.abs(by-H/2))/8,0,1),pace=clamp((Math.hypot(ball.vx||0,ball.vy||0)-16)/12,0,1);
 const zoom=goalEvent?1.48:1.34+.12*proximity-.06*pace*(1-proximity);
 return {x:clamp(bx+direction*(5-3*proximity)+clamp((ball.vx||0)*.16,-7,7),0,W),y:clamp(H/2+(by-H/2)*.78+clamp((ball.vy||0)*.10,-4,4),0,H),zoom};
}
// PL08: acceleration-limited camera with predictive framing, no instantaneous direction reversal.
function updateCameraMode(view,mode,ball,selected,match,pawns,dt){
 const target=cameraTarget(mode,ball,selected,match,pawns),step=Math.max(0,Math.min(.1,Number(dt)||0));
 if(!step)return view;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const dx=target.x-view.x,dy=target.y-view.y,d=Math.hypot(dx,dy),rate=mode==='broadcast'?5:6;
 const speed=Math.min(48,Math.max(0,d-.35)*rate),wx=d?dx/d*speed:0,wy=d?dy/d*speed:0;
 let vx=view.panVX||0,vy=view.panVY||0;
 const dvx=wx-vx,dvy=wy-vy,dv=Math.hypot(dvx,dvy),accel=mode==='broadcast'?150:180,blend=Math.min(1,1-Math.exp(-step*12),accel*step/Math.max(.001,dv));
 vx+=dvx*blend;vy+=dvy*blend;
 const nextX=clamp(view.x+vx*step,0,W),nextY=clamp(view.y+vy*step,0,H);
 view.panVX=nextX===0||nextX===W?0:vx;view.panVY=nextY===0||nextY===H?0:vy;
 view.x=nextX;view.y=nextY;
 const wantedZoom=clamp((target.zoom-view.zoom)*3,-.75,.75),vz=view.zoomVelocity||0;
 view.zoomVelocity=vz+clamp((wantedZoom-vz)*(1-Math.exp(-step*8)),-2*step,2*step);
 view.zoom=clamp(view.zoom+view.zoomVelocity*step,1,1.8);
 view.mode=mode;return view;
}
/* D11-03: deterministic stadium art; cached independently of gameplay. */
function stadiumTexture(seed=2026,count=1800){
 let state=seed>>>0;const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 return Array.from({length:count},()=>[next(),next(),next()]);
}
/* L27-02: home venue crowd palette and density, visual only. */
const VENUE_CAPACITY_L27=Object.freeze([62000,44800,51000,46500,38200,27400,34200,30500,24800,29000,23600,35500,21300,12800,29500,17600,18400,26800,14200,19000,15600,16500,17800,15800,58000,39000,32000,42000,36500,23000,35000,48000,27000,22000,32500,38500,15800,18400,21000,26500,16000,19500,13700,17500,19200,15200,16400,18200,54500,49000,36000,28500,31000,42000,34000,46500,30000,37500,24500,26000,23500,16500,18400,21000,15200,13800,22400,16800,20600,13200,14900,17500,61000,50500,39000,47500,35000,39500,27800,32800,44000,25000,31800,29000,20800,19500,14800,18300,23500,26400,17500,21200,15000,18700,16300,19200,43000,49000,46500,29500,72000,56000,35000,31000,28500,34000,24800,27000,51000,34000,29000,32000,36500,31000,18200,27000,19500,22500,25800,27500,52000,48500,31000,33000,37000,23500,27000,24500,32000,28500,19800,22000,49500,42000,32000,23500,36000,35000,38500,34000,24500,26500,20500,19500]);
/* L27-03: fictional supporter slogans and home crowd reaction, presentation only. */
const SUPPORTER_NAMES_L27=Object.freeze(["BRIDGEBUILDERS","WEAVERS","MARINERS","CITIZENS","MINERS","ASH TREES","RAILWAYMEN","WHITE WALLS","HERONS","DOCKERS","OAKS","GREY TIDE","FERNS","LARKS","KEEPERS","RIVER STONES","THORNS","COPPERS","SPRINGS","CLIFFMEN","SCHOLARS","BELLMEN","CEDARS","MOORLANDERS","GLI AUREI","I VENTI","I MONTANARI","LE ONDE","I BASTIONI","I LUCENTI","I CORVI","LE AQUILE D'ORO","I SCALPELLINI","LE ROSE","I FERROVIERI","GLI AZZURRI DEL CIELO","I PESCATORI","I BORGHIGIANI","I TORRIERI","I CASTELLANI","I LUNARI","I GABBIANI","I FESTIVI","GLI ARCIERI","I TESSITORI","LE FONTANE","I GRIGI","I LACUSTRI","LES RAMEURS","LES OLYMPIENS","LES CHEMINOTS","LES ÉCOLIERS","LES GARDIENS","LES AZURÉENS","LES UNIS","LES GÉANTS","LES MOUETTES","LES CHÊNES","LES ESPOIRS","LES LUNAIRES","LES ARTISANS","LES MARCHANDS","LES ROCHERS","LES RIVERAINS","LES CADETS","LES FLEURISTES","LES COURRIERS","LES PHÉNIX","LES BLEUS DU SUD","LES MOISSONNEURS","LES APPRENTIS","LES CHALUTIERS","DIE EISENWÖLFE","DIE FELSEN","DIE HAFENKRÄNE","DIE BLAUEN","DIE ROSEN","DIE SILBERMINEN","DIE WALDHÜTER","DIE TALWACHT","DIE KRONEN","DIE GÄRTNER","DIE FALKEN","DIE HOCHLÄNDER","DIE BERGBAUERN","DIE BRÜCKENBAUER","DIE FÖRSTER","DIE BERGFÜCHSE","DIE STAHLARBEITER","DIE HOFLEUTE","DIE BIRKEN","DIE SCHIFFER","DIE TALSTÜRMER","DIE SONNEN","DIE SEEADLER","DIE JUNGBLAUEN","LOS ACANTILADOS","LOS LUCEROS","LOS DORADOS","LOS CANTERANOS","LOS REALES","LOS OBREROS","LOS RISCOS","LOS MARINEROS AZULES","LOS TORRENTES","LOS DELFINES","LOS MERCADERES","LOS ESTELARES","OS NAVEGANTES","OS ESTRELADOS","OS MARINHEIROS","OS ARTESÃOS","OS SURFISTAS","OS ALTOS","OS SERENOS","OS BARQUEIROS","OS MONTESES","OS ALVORENSES","OS GUARDIÕES DO LAGO","OS UNIDOS DO NORTE","DE KANAALBOUWERS","DE HAVENMANNEN","DE MEERKOETEN","DE VELDLOPERS","DE SCHEEPSBOUWERS","DE VEENWERKERS","DE SLUISWACHTERS","DE TULPEN","DE GROENEN","DE DIJKBOUWERS","DE HEUVELS","DE DUINLOPERS","LES COURONNÉS","DE HANDELAARS","DE NOORDZEILERS","LES MARENNAIS","DE TORENS","LES MINEURS","LES ANCIENS","LES CITADINS","LES BATELIERS","DE AKKERMANNEN","LES MONTAGNARDS","DE ZILVERREIGERS"]);
function supporterNameL27(id){return SUPPORTER_NAMES_L27[id]||'ELEVOS'}
function crowdLevelL27(ball,match,pawns,rivalry){
 const proximity=Math.max(0,1-Math.min(Math.abs(ball.x),Math.abs(W-ball.x))/35);
 const pace=Math.min(1,Math.hypot(ball.vx||0,ball.vy||0)/45);
 const owner=pawns.find(p=>p.id===ball.ownerId),homeAttack=owner?.teamIndex===0?1:owner?.teamIndex===1?.55:.75;
 const lead=Math.sign((match.score?.[0]||0)-(match.score?.[1]||0));
 return Math.max(0,Math.min(1,.12+proximity*.50*homeAttack+pace*.20+lead*.07+(rivalry?.intensity||0)*.025));
}
function stadiumProfileL27(pawns=[]){
 const home=pawns.find(p=>p.teamIndex===0),away=pawns.find(p=>p.teamIndex===1);
 const color=(p,fallback)=>/^#[0-9a-f]{6}$/i.test(p?.clubKit?.fill||'')?p.clubKit.fill:fallback;
 const capacity=VENUE_CAPACITY_L27[home?.teamId]||35000;
 return {home:color(home,'#536d85'),away:color(away,'#b2766e'),homeSlogan:supporterNameL27(home?.teamId),awaySlogan:supporterNameL27(away?.teamId),capacity,seed:811+(home?.teamId||0)*31,density:Math.round(1450+Math.min(1,capacity/75000)*1250)};
}
function drawPitch(ctx,width,height,zoom,focus=null,venue=stadiumProfileL27()){
 const c=camera(width,height,zoom,focus);
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#142c24';ctx.fillRect(0,0,width,height);
 ctx.translate(c.x,c.y);ctx.scale(c.scale,c.scale);
 // Narrow top-view stadium perimeter, within the existing six-metre camera margin.
 ctx.fillStyle='#202c35';ctx.fillRect(-M,-M,W+2*M,H+2*M);
 ctx.fillStyle='#39454d';ctx.fillRect(-M,-5.9,W+2*M,2.1);ctx.fillRect(-M,H+3.8,W+2*M,2.1);
 const crowd=['#83939c','#617079','#d8d9d4','#a5b5b9'];
 for(let row=0;row<4;row++){const yy=4.05+row*.46;ctx.fillStyle=row%2?'#27343b':'#465158';ctx.fillRect(-M,-yy-.12,W+2*M,.32);ctx.fillRect(-M,H+yy-.12,W+2*M,.32);}
 for(const [x,y,t] of stadiumTexture(venue.seed,venue.density)){const xx=-5+x*(W+10),yy=4.05+Math.floor(t*4)*.46;const supporter=(position)=>position>W*.78&&position<W*.96?venue.away:venue.home;ctx.fillStyle=y<.68?supporter(xx):crowd[Math.min(3,Math.floor((y-.68)/.32*4))];ctx.fillRect(xx,-yy,.19,.24);ctx.fillStyle=y<.68?supporter(W-xx):crowd[Math.min(3,Math.floor((y-.68)/.32*4))];ctx.fillRect(W-xx,H+yy,.19,.24);ctx.fillStyle='#d5b99a88';ctx.fillRect(xx+.045,-yy-.08,.09,.09);ctx.fillRect(W-xx+.045,H+yy-.08,.09,.09)}
 ctx.fillStyle='#315d40';ctx.fillRect(-3.6,-3.6,W+7.2,H+7.2);
 ctx.fillStyle='#183128';ctx.fillRect(-3.6,-3.6,W+7.2,.48);ctx.fillRect(-3.6,H+3.12,W+7.2,.48);
 // V01: deterministic multi-scale turf, rendered once into the existing pitch cache.
 ctx.fillStyle='#536b32';ctx.fillRect(0,0,W,H);
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
 for(let i=0;i<12;i++)for(let j=0;j<8;j++){
  const x=i*W/12,y=j*H/8,w=W/12,h=H/8,base=(i+j)%2;
  ctx.fillStyle=base?'#607a39':'#4c652e';ctx.fillRect(x,y,w+.015,h+.015);
  const grain=ctx.createLinearGradient(x,y,x+w,y+h);grain.addColorStop(0,'#b8c77513');grain.addColorStop(.52,'#263b1708');grain.addColorStop(1,'#18290e20');ctx.fillStyle=grain;ctx.fillRect(x,y,w,h);
 }
 const illumination=ctx.createLinearGradient(0,0,W,H);illumination.addColorStop(0,'#e3e4aa12');illumination.addColorStop(.5,'#ffffff00');illumination.addColorStop(1,'#17281514');ctx.fillStyle=illumination;ctx.fillRect(0,0,W,H);
 for(const [x,y,t] of stadiumTexture(3171,210)){
  const px=x*W,py=y*H,r=1.2+t*5,g=ctx.createRadialGradient(px,py,0,px,py,r);
  g.addColorStop(0,t>.48?'#b5b56a18':'#20350d1b');g.addColorStop(1,'#00000000');ctx.fillStyle=g;ctx.fillRect(px-r,py-r,2*r,2*r);
 }
 for(const [x,y,t] of stadiumTexture(2026,92000)){
  ctx.fillStyle=t>.77?'#e0d99442':t>.48?'#a7ba6236':t>.22?'#233b1640':'#14260e37';
  ctx.fillRect(x*W,y*H,.025+t*.065,.045+t*.13);
 }
 const worn=[[W/2,H/2,5,.12],[11,H/2,3.4,.10],[W-11,H/2,3.4,.10],[2.5,H/2,6,.21],[W-2.5,H/2,6,.21]];
 for(const [x,y,r,a] of worn){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(165,145,83,'+a+')');g.addColorStop(1,'rgba(165,145,83,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
 const light=ctx.createLinearGradient(0,0,W*.6,H);light.addColorStop(0,'#172a1424');light.addColorStop(.5,'#f5e6aa12');light.addColorStop(1,'#18290e2a');ctx.fillStyle=light;ctx.fillRect(0,0,W,H);
 ctx.restore();
 // R40: adboards share the existing static pitch cache.
 drawStadiumBoardsR40(ctx,venue);
 ctx.strokeStyle='#f1f6e9';ctx.lineWidth=.15;ctx.strokeRect(0,0,W,H);
 ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.stroke();
 const circle=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke()};
 const dot=(x,y)=>{ctx.beginPath();ctx.fillStyle='#e6f0df';ctx.arc(x,y,.20,0,Math.PI*2);ctx.fill()};
 circle(W/2,H/2,9.15);dot(W/2,H/2);
 for(const right of [false,true]){
  const x=right?W:0,sign=right?-1:1;
  ctx.strokeStyle='#e6f0df';ctx.lineWidth=.18;
  ctx.strokeRect(right?W-16.5:0,(H-40.32)/2,16.5,40.32);
  ctx.strokeRect(right?W-5.5:0,(H-18.32)/2,5.5,18.32);
  dot(x+sign*11,H/2);
  const angle=Math.acos(5.5/9.15);ctx.beginPath();ctx.arc(x+sign*11,H/2,9.15,right?Math.PI-angle:-angle,right?Math.PI+angle:angle);ctx.stroke();
  const back=x-sign*2.2,left=Math.min(x,back),top=(H-7.32)/2;
  ctx.fillStyle='#071a1240';ctx.fillRect(left,top+.25,2.2,7.32);
  ctx.strokeStyle='#dae8e377';ctx.lineWidth=.075;
  for(let k=1;k<5;k++){const xx=x-sign*2.2*k/5;ctx.beginPath();ctx.moveTo(xx,top);ctx.lineTo(xx,top+7.32);ctx.stroke()}
  for(let k=1;k<12;k++){const yy=top+7.32*k/12;ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(back,yy);ctx.stroke()}
  ctx.strokeStyle='#f0f4f6';ctx.lineWidth=.17;ctx.strokeRect(left,top,2.2,7.32);
  ctx.fillStyle='#fff';ctx.fillRect(x-.12,top-.12,.24,.24);ctx.fillRect(x-.12,top+7.20,.24,.24);
 }
 ctx.strokeStyle='#e6f0df';ctx.lineWidth=.18;
 for(const [x,y,start] of [[0,0,0],[W,0,Math.PI/2],[W,H,Math.PI],[0,H,Math.PI*1.5]]){ctx.beginPath();ctx.arc(x,y,1,start,start+Math.PI/2);ctx.stroke()}
 for(const [x,y] of [[0,0],[W,0],[W,H],[0,H]]){ctx.fillStyle='#f2c95b';ctx.fillRect(x-.12,y-.12,.24,.24)}
}
// R40: perimeter-only artwork; source proportions and pitch geometry stay independent.
function drawStadiumBoardsR40(ctx,venue){
 const adboards=root.ElevosStadiumR40;
 const panel=(index,x,y,w,h,slogan=null,color=null)=>{
  ctx.fillStyle='#18242c';ctx.fillRect(x-.07,y-.09,w+.14,h+.18);
  const drawn=!slogan&&adboards?.paintBoard(ctx,index,x,y,w,h);
  if(!drawn){
   ctx.fillStyle=color||'#243f58';ctx.fillRect(x,y,w,h);
   if(slogan){ctx.fillStyle='#10182070';ctx.fillRect(x,y,w,h)}
   ctx.fillStyle='#f5f7fa';ctx.font='bold .54px Arial,sans-serif';
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(slogan||'ELEVOS',x+w/2,y+h/2,w-.25);
  }
  ctx.fillStyle='#ffffff42';ctx.fillRect(x-.04,y-.07,w+.08,.05);
  ctx.fillStyle='#0a111b66';ctx.fillRect(x-.04,y+h+.01,w+.08,.07);
 };
 ctx.save();
 for(let i=0;i<12;i++){
  const x=i*W/12+.12,w=W/12-.24,slogan=i===2?venue.homeSlogan:i===9?venue.awaySlogan:null;
  const color=i===9?venue.away:venue.home;
  for(const y of [-3.1,H+2.05])panel(i,x,y,w,1.05,slogan,color);
 }
 // Goal-line panels sit beyond the net; the gap keeps each goal mouth clear.
 for(const right of [false,true])for(const [i,center] of [7,17,26,42,51,61].entries()){
  ctx.save();ctx.translate(right?W+4.7:-4.7,center);ctx.rotate(right?-Math.PI/2:Math.PI/2);
  panel(i+(right?3:1),-3.8,-.5,7.6,1);ctx.restore();
 }
 ctx.restore();
}
const pitchCache=new WeakMap(),labelCache=new WeakMap();
// GQ01: keep the entire ball silhouette clear of player nameplates.
// GQ11: one charge calculation for both the kick and its visual feedback.
// QA02: preserve directional intent when direction keys are released first.
function releaseAimQA02(initial,current,finesse=false){const directions=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];const aim=new Set(current);if(!directions.some(k=>current.has(k)))for(const k of directions)if(initial?.has(k))aim.add(k);if(finesse)aim.add('KeyZ');return aim;}
function kickCharge(start,now){return Math.max(0,Math.min(1,(now-start)/550));}
function drawKickGauge(ctx,p,x,y,width,height,ball,reserved=[]){
 if(!p.selected||!p.kickGauge)return;
 const v=p.kickGauge.power,w=54,h=6,box=safeNameplate(x,y,w,h,width,height,ball,y-28,true,reserved);
 if(!box)return;
 ctx.save();ctx.fillStyle='#101923dc';ctx.fillRect(box.x-1,box.y-1,w+2,h+2);ctx.fillStyle='#d5dce34a';ctx.fillRect(box.x,box.y,w,h);
 const g=ctx.createLinearGradient(box.x,0,box.x+w,0);g.addColorStop(0,'#64c75c');g.addColorStop(.5,'#d6db4b');g.addColorStop(.78,'#f5ae37');g.addColorStop(1,'#ed5142');ctx.fillStyle=g;ctx.fillRect(box.x,box.y,w*v,h);
 ctx.strokeStyle='#ffffff55';ctx.lineWidth=1;for(const t of [.25,.5,.75]){ctx.beginPath();ctx.moveTo(box.x+w*t,box.y);ctx.lineTo(box.x+w*t,box.y+h);ctx.stroke();}
 ctx.restore();reserved.push(box);
}
function safeNameplate(x,y,w,h,width,height,ball,headY,selected,reserved=[]){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 if(w>width-4||h>height-4)return null;
 const left=clamp(x-w/2,2,width-w-2);
 const candidates=[{x:left,y:y-h/2},{x:left,y:headY-h},{x:x+w*.08+12,y:y-h/2},{x:x-w-w*.08-12,y:y-h/2}];
 for(const q of candidates){const rx=clamp(q.x,2,width-w-2),ry=q.y;if(ry<2||ry+h>height-2)continue;
  if(ball){const nx=clamp(ball.x,rx,rx+w),ny=clamp(ball.y,ry,ry+h);if(Math.hypot(nx-ball.x,ny-ball.y)<=ball.r+6)continue;}
  if(reserved.some(b=>rx<b.x+b.w+3&&rx+w+3>b.x&&ry<b.y+b.h+3&&ry+h+3>b.y))continue;
  return {x:rx,y:ry,w,h};
 }
 return null;
}
/* IG12: visual-only oblique projection. Simulation and radar remain in pitch metres. */
/* IG17: perspective ground projection, independent of world physics. */
function broadcastProjection(width,height,zoom,focus){
 // V04: lower camera angle and constrain horizontal framing at the narrowest visible strip.
 const tilt=.61,perspective=.0042;
 const depth=y=>1/(1+(H/2-y)*perspective);
 const groundY=y=>(y-H/2)*tilt*depth(y);
 const near=groundY(H+M),far=groundY(-M),span=near-far;
 const fit=Math.min(width/((W+2*M)*1.15),height/span);
 const cover=Math.max(width/((W+2*M)*depth(-M)),height/span);
 const s=Math.max(fit*zoom,Math.min(cover,fit*1.85));
 const axis=(v,lo,hi)=>lo>hi?(lo+hi)/2:Math.max(lo,Math.min(hi,v));
 const halfY=height/(2*s),gy=axis(groundY(focus?.y??H/2),far+halfY,near-halfY);
 const topGround=Math.max(far,gy-halfY),topY=H/2+topGround/(tilt+topGround*perspective);
 const halfX=width/(2*s*depth(topY));
 let cx=axis(focus?.x??W/2,halfX-M,W+M-halfX);
 // V05: prioritise keeping the tracked target inside the viewport over edge coverage.
 const fx=focus?.x??W/2,fy=focus?.y??H/2,margin=Math.min(24,width*.04),reach=(width/2-margin)/(s*depth(fy));cx=axis(cx,fx-reach,fx+reach);
 const safeY=Math.min(32,height*.05),verticalReach=(height/2-safeY)/s,finalGy=axis(gy,groundY(fy)-verticalReach,groundY(fy)+verticalReach);
 return {s,depth,point:(x,y)=>({x:width/2+(x-cx)*s*depth(y),y:height/2+(groundY(y)-finalGy)*s})};
}
// QL01: compact athletic proportions; visual only, never changes collision or pace.
function playerBodyQL01(p){
 const seed=Math.abs(Number(p.id)||0),strength=Math.max(0,Math.min(1,attributeSkill(p,['strength'])));
 const base=p.position==='GK'?1.07:/^(CB|CDM)$/.test(p.position)?1.04:/^(LW|RW|LM|RM)$/.test(p.position)?.94:1;
 return {build:base*(.96+.08*strength),stature:.97+(seed%7)/6*.06,head:.96+(seed%3)*.018,boot:seed%5===0?'#e8e6de':seed%5===1?'#c6ad36':'#222831'};
}
// QL02: continuous directional projection of local forward/lateral limb coordinates.
function directionalBodyQL02(angle){
 const side=Math.cos(angle),front=Math.sin(angle),width=Math.hypot(front,side*.68);
 return {side,front,width,depth:.34,order:side>=0?[-1,1]:[1,-1],
 project:(lateral,forward)=>({x:-front*lateral+side*forward,y:.34*(side*lateral+front*forward)})};
}
// QL09 early: bounded color cache; avoid repeated hex parsing in every limb draw.
const pitchTintCache=new Map();
function pitchTintQL09(hex,t){
 const key=hex+':'+t;if(pitchTintCache.has(key))return pitchTintCache.get(key);
 if(!/^#[0-9a-f]{6}$/i.test(hex))return hex;
 const value='#'+[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16);return Math.round(t>0?v+(255-v)*t:v*(1+t)).toString(16).padStart(2,'0')}).join('');
 if(pitchTintCache.size>=1024)pitchTintCache.clear();pitchTintCache.set(key,value);return value;
}
// QL08: adaptive shadow detail based on projected size, not simulation state.
function shadowDetailQL08(scale,selected=false){return selected||scale>=12?2:scale>=6?1:0;}
// R42: local lateral / forward / height joints. This rig is only a drawing model.
// Feet stay in the pitch plane; upper-body lean never rotates the support foot.
function athleteJointsR42(p,pose,clock=0){
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),point=(l,f,z)=>({l,f,z});
 const body=playerBodyQL01(p),direction=directionalBodyQL02(pose.angle??p.facing??0);
 const speed=Math.hypot(p.motionX||0,p.motionY||0),run=clamp((speed-2.4)/5.8),move=clamp(pose.footBlend*1.7),state=pose.state;
 const progress=clamp(1-(p.visualTime||0)/(MOTION_DURATION[state]||1)),envelope=Math.sin(progress*Math.PI);
 const skill=state==='stepover'||state==='feint'||state==='cut',slide=state==='slide',sp=pose.slidePose;
 const bounce=pose.bob+(state==='header'?envelope*.12:0),hipHeight=1.42-.11*run-.15*pose.keeperReady+bounce;
 const lean=.035+.27*run+pose.follow*.13-pose.windup*.09-pose.receive*.10+(skill?envelope*.11:0);
 const roll=clamp((p.turnLean||0)*.18+(p.contactLean||0)*.12,-.20,.20)+(1-move)*Math.sin(clock*1.2+(p.id||0))*.018;
 const upper=(l,f,z)=>point(l+roll*(z-hipHeight),f+lean*(z-hipHeight),z);
 const project=q=>{const a=direction.project(q.l,q.f);return {x:a.x,y:a.y-q.z,depth:(direction.side*q.l+direction.front*q.f)*.94+q.z*.34};};
 const cadence=Math.min(19,5+speed*1.15),stance=.60-.17*run,stepLength=clamp(speed*Math.PI*stance/cadence,0,.80)*move;
 const legs=[-1,1].map((n,i)=>{
  const cycle=pose.feet[i],lateral=n*(.22+.13*pose.keeperReady+pose.keeperSet.spread*.25);
  const skillStep=skill?Math.sin(progress*Math.PI*2+n*Math.PI*.5)*envelope*.34:0;
  let travel=(cycle.stride*stepLength*(1-.18*pose.dribbleBlend)+skillStep)*(1-pose.plant*.85)*(1-sp.ground);
  let lift=cycle.lift*move*(.21+.39*run)*(1-pose.plant*.9)*(1-sp.ground);
  if(slide){travel+=n===1?sp.extend*1.15:-sp.bend;lift+=n===-1?sp.bend*.8:sp.extend*.06;}
  else if(n===1){travel+=pose.kick*.85-pose.windup*.46+pose.follow*.24+pose.tackle*.54+pose.receive*.34;lift+=pose.kick*.27+pose.windup*.18+pose.kickHeight+pose.receive*.15;}
  const hip=point(n*.20,-.025,hipHeight),foot=point(lateral+(n===1?pose.finesse*.14:0),travel+.06,.105+lift+(state==='header'?pose.bob:0)+(skill?Math.abs(skillStep)*.20:0));
  if(n===1&&pose.kick>0&&Number.isFinite(p.visualBallX)&&Number.isFinite(p.visualBallY)){
   const w=pose.contactWeight*.85,dx=clamp(p.visualBallX,-1.65,1.65)/body.build,dy=clamp(p.visualBallY,-1.65,1.65)/body.stature;
   const targetL=-direction.front*dx+direction.side*dy,targetF=direction.side*dx+direction.front*dy;
   foot.l+=(targetL-foot.l)*w;foot.f+=(targetF-foot.f)*w;
  }
  // Two-bone bend, forward at the knee; recovery lift folds the heel underneath.
  const df=foot.f-hip.f,dz=foot.z-hip.z,d=Math.max(.001,Math.hypot(df,dz)),upperLength=.71,lowerLength=.69;
  const along=clamp((upperLength*upperLength-lowerLength*lowerLength+d*d)/(2*d),0,upperLength),bend=Math.sqrt(Math.max(0,upperLength*upperLength-along*along));
  const knee=point(hip.l+(foot.l-hip.l)*.48+n*.035,hip.f+df*along/d-dz*bend/d,hip.z+dz*along/d+df*bend/d);
  return {n,hip,knee,foot,contact:(move<.02||cycle.contact)&&lift<.025&&!pose.dive&&!slide,depth:project(knee).depth};
 });
 const arms=[-1,1].map((n,i)=>{
  const swing=-pose.feet[i].stride*move*(1-pose.plant*.6),shoulder=upper(n*.48,0,hipHeight+.80);
  let elbow=upper(n*(.57+.045*run),swing*(.10+.26*run),hipHeight+.35+run*.02+swing*.065);
  let hand=upper(n*(.57-.075*run),swing*(.15+.30*run)+run*.23,hipHeight+.05+run*.42+swing*run*.14);
  const hold=Math.max(pose.keeperHold,pose.keeperCatch),reach=pose.celebrate*.70+pose.dive*(n===-(p.diveDirection||1)?1.12:.78)+pose.keeperPunch*.67;
  if(p.position==='GK'){
   elbow.l+=n*pose.keeperReady*.07;elbow.f+=pose.keeperReady*.12;
   hand.l*=1-hold*.48;hand.f+=.20*pose.keeperReady+.35*hold;hand.z+=.15*pose.keeperReady+.47*hold;
  }
  elbow.z+=reach*.48;hand.z+=reach;hand.f+=pose.keeperPunch*.20;
  if(pose.plant){elbow.l+=n*pose.plant*.15;hand.l+=n*pose.plant*.22;hand.z+=pose.plant*.16;hand.f-=n*pose.follow*.17;}
  if(pose.receive){elbow.l+=n*pose.receive*.12;hand.l+=n*pose.receive*.17;hand.f-=pose.receive*.12;}
  return {n,shoulder,elbow,hand,depth:project(shoulder).depth};
 });
 return {body,direction,project,upper,hipHeight,lean,roll,legs,arms,run,move,state};
}
function drawAthleteR42(ctx,p,pose,rig,kit,quality,scale){
 const {body,direction,project:pr,upper,hipHeight}=rig,{side,front}=direction;
 const low=!p.selected&&(quality>=2||quality>=1&&scale<12),detail=!low&&(p.selected||scale>=18),skin=['#c99470','#996442','#e0b08c','#76503b'][Math.abs(Number(p.id)||0)%4];
 const tint=pitchTintQL09,blend=(a,b,t)=>({l:a.l+(b.l-a.l)*t,f:a.f+(b.f-a.f)*t,z:a.z+(b.z-a.z)*t});
 const oval=(x,y,rx,ry,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();};
 const polygon=(points,color)=>{ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<points.length;i++){const q=points[i];if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}ctx.closePath();ctx.fill();};
 // Broad, tapered muscles with a small lit face; no per-limb gradient allocation.
 const segment=(a,b,w0,w1,color,shade=0)=>{
  const s=pr(a),e=pr(b),d=Math.hypot(e.x-s.x,e.y-s.y)||1,nx=-(e.y-s.y)/d,ny=(e.x-s.x)/d;
  const edge=(q,w,v)=>({x:q.x+nx*w*v,y:q.y+ny*w*v});
  polygon([edge(s,w0,.5),edge(e,w1,.5),edge(e,w1,-.5),edge(s,w0,-.5)],tint(color,shade));
  if(detail)polygon([edge(s,w0,.5),edge(e,w1,.5),edge(e,w1,.10),edge(s,w0,.06)],tint(color,Math.min(.3,shade+.16)));
 };
 const seam=(a,b,width,color)=>{const s=pr(a),e=pr(b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(e.x,e.y);ctx.stroke();};
 const arm=(j,far)=>{
  const shade=far?-.17:0,sleeve=blend(j.shoulder,j.elbow,p.position==='GK'?1:.50);
  segment(j.shoulder,sleeve,.35,.28,kit.shirt,shade);
  if(p.position!=='GK')segment(sleeve,j.elbow,.235,.205,skin,shade);
  if(!low){const e=pr(j.elbow);oval(e.x,e.y,.095,.095,tint(p.position==='GK'?kit.shirt:skin,shade));}
  segment(j.elbow,j.hand,.205,.15,p.position==='GK'?kit.shirt:skin,shade);
  const h=pr(j.hand);if(p.position==='GK'){oval(h.x,h.y,.15,.17,'#202a2d');oval(h.x-.018,h.y-.025,.12,.14,'#e3e7dc');}
  else oval(h.x,h.y,.095,.115,tint(skin,shade));
 };
 const arms=rig.arms.slice().sort((a,b)=>a.depth-b.depth),legs=rig.legs.slice().sort((a,b)=>a.depth-b.depth);
 arm(arms[0],true);
 for(let i=0;i<legs.length;i++){
  const j=legs[i],far=i===0,shade=far?-.13:0,hem=blend(j.hip,j.knee,.57),sock=blend(j.knee,j.foot,.23);
  segment(j.hip,hem,.43,.34,kit.shorts,shade);segment(hem,j.knee,.29,.245,skin,shade);
  if(!low){const knee=pr(j.knee);oval(knee.x,knee.y,.115,.115,tint(skin,shade));}
  segment(j.knee,sock,.25,.255,skin,shade);segment(sock,j.foot,.275,.17,kit.socks,shade);
  if(detail){const trimA={...sock,l:sock.l-.10},trimB={...sock,l:sock.l+.10};seam(trimA,trimB,.043,kit.trim);}
  // Boot has separate heel, instep and toe planes and follows the player's facing.
  const b=j.foot,boot=(l,f,z)=>pr({l:b.l+l,f:b.f+f,z:b.z+z});
  polygon([boot(-.105,-.10,-.07),boot(.105,-.10,-.07),boot(.115,.27,-.08),boot(-.115,.27,-.08)],'#171e23');
  polygon([boot(-.09,-.09,.015),boot(.09,-.09,.015),boot(.105,.24,-.035),boot(-.105,.24,-.035)],tint(body.boot,far?-.1:.06));
  if(detail)seam({l:b.l-.07,f:b.f+.10,z:b.z+.01},{l:b.l+.07,f:b.f+.10,z:b.z+.01},.032,'#cbd0ca');
 }
 // Elliptical torso rings retain depth in profile. Only the four visible faces draw.
 const rings=[[0,.37,.235],[.18,.355,.24],[.63,.46,.28],[.82,.50,.255],[.90,.19,.16]];
 const faces=[];for(let i=0;i<8;i++){
  const a=Math.PI*2*i/8,b=Math.PI*2*(i+1)/8,m=(a+b)/2;
  const worldY=side*Math.cos(m)+front*Math.sin(m);if(worldY<-.01)continue;
  const vertices=[];for(const r of rings)vertices.push(pr(upper(Math.cos(a)*r[1],Math.sin(a)*r[2],hipHeight+r[0])));
  for(let j=rings.length-1;j>=0;j--){const r=rings[j];vertices.push(pr(upper(Math.cos(b)*r[1],Math.sin(b)*r[2],hipHeight+r[0])));}
  const normalX=-front*Math.cos(m)+side*Math.sin(m),shade=Math.round((-.11+normalX*.20+worldY*.07)*25)/25;
  faces.push({vertices,shade,depth:worldY});
 }
 faces.sort((a,b)=>a.depth-b.depth);for(const face of faces)polygon(face.vertices,tint(kit.shirt,face.shade));
 // Shoulder/collar plane adds depth at the top without a painted outline.
 polygon([pr(upper(-.48,0,hipHeight+.82)),pr(upper(-.17,-.15,hipHeight+.90)),pr(upper(.17,-.15,hipHeight+.90)),pr(upper(.48,0,hipHeight+.82)),pr(upper(.17,.15,hipHeight+.90)),pr(upper(-.17,.15,hipHeight+.90))],tint(kit.shirt,.12));
 if(detail){seam(upper(-.24,front>=0?.24:-.24,hipHeight+.07),upper(.24,front>=0?.24:-.24,hipHeight+.07),.035,kit.dark);}
 // Text is mapped onto the back of the shirt and clipped to the fabric width.
 if(front<-.30&&p.number!=null){
  const q=pr(upper(0,-.265,hipHeight+.53));ctx.save();ctx.translate(q.x,q.y);
  ctx.transform(-front,.34*side,front*rig.roll-side*rig.lean,1-.34*(side*rig.roll+front*rig.lean),0,0);
  ctx.beginPath();ctx.rect(-.295,-.26,.59,.52);ctx.clip();ctx.font='bold .395px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=kit.trim;ctx.fillText(String(p.number),0,0,.57);ctx.restore();
 }else if(front>.24){const badge=pr(upper(-.18,.27,hipHeight+.65));oval(badge.x,badge.y,.048,.060,kit.trim);}
 arm(arms[1],false);
 segment(upper(0,0,hipHeight+.84),upper(0,.015,hipHeight+1.02),.24,.22,skin);
 const head=pr(upper(0,.015,hipHeight+1.16)),hair=['#30251f','#221c19','#62452e','#211b18'][Math.abs(Number(p.id)||0)%4];
 let face=skin;if(!low){face=ctx.createRadialGradient(head.x+.07,head.y-.09,.02,head.x,head.y,.30);face.addColorStop(0,tint(skin,.19));face.addColorStop(.62,skin);face.addColorStop(1,tint(skin,-.27));}
 // A tapered jaw, brow and hair cap read as a head at match scale.
 ctx.fillStyle=face;ctx.beginPath();ctx.moveTo(head.x-.18,head.y-.13);ctx.quadraticCurveTo(head.x,head.y-.27,head.x+.18,head.y-.13);ctx.lineTo(head.x+.17,head.y+.10);ctx.quadraticCurveTo(head.x+.10,head.y+.235,head.x,head.y+.24);ctx.quadraticCurveTo(head.x-.13,head.y+.20,head.x-.17,head.y+.09);ctx.closePath();ctx.fill();
 const back=Math.max(0,-front);oval(head.x-side*.025,head.y-.14+back*.055,.188*body.head,(.105+back*.09)*body.head,hair);
 if(Math.abs(side)>.40)oval(head.x+side*.175,head.y+.015,.038,.055,skin);
 if(front>.10&&detail){const eye=head.x+side*.055;oval(eye-.062,head.y-.015,.016,.019,'#443128');if(front>.65)oval(eye+.062,head.y-.015,.016,.019,'#443128');}
}
// QL09: adaptive render budget; never alters fixed-step simulation.
// QA01: bounded one-second diagnostic window, no per-frame DOM writes.
function sampleFrameQA01(stats,ms){
 if(!Number.isFinite(ms)||ms<=0)return false;
 stats.count++;stats.sum+=ms;stats.peak=Math.max(stats.peak,ms);if(ms>33.34)stats.slow++;
 if(stats.sum<1000)return false;
 stats.fps=Math.round(stats.count*1000/stats.sum);stats.meanMs=+(stats.sum/stats.count).toFixed(1);stats.peakMs=+stats.peak.toFixed(1);stats.slowFrames=stats.slow;
 stats.count=0;stats.sum=0;stats.peak=0;stats.slow=0;return true;
}
function renderBudgetQL09(state,frame){
 if(!(frame>0&&frame<.25))return false;
 state.avg=(state.avg||1/60)*.94+frame*.06;
 state.time=(state.time||0)+frame;
 if(state.time<1.5)return false;
 state.time=0;const old=state.level??0;
 if(state.avg>.026)state.level=Math.min(2,old+1);
 else if(state.avg<.018){state.good=(state.good||0)+1;if(state.good>=3){state.level=Math.max(0,old-1);state.good=0;}}
 if(state.avg>=.018)state.good=0;
 return old!==state.level;
}
function drawBroadcast(ctx,width,height,zoom,pawns,ball,focus,clock,cache){
 const pr=broadcastProjection(width,height,zoom,focus);
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#142c24';ctx.fillRect(0,0,width,height);
 // Horizontal strips retain cached grass, lines and stadium art while adding depth.
 const quality=focus?.renderLevel??0,layer=cache.layer,base=cache.base,step=[8,12,16][quality]||8;
 for(let sy=0;sy<layer.height;sy+=step){
  const sh=Math.min(step,layer.height-sy),wy=(sy-base.y)/base.scale,wy2=(sy+sh-base.y)/base.scale;
  const l=pr.point(-base.x/base.scale,(wy+wy2)/2),rr=pr.point((layer.width-base.x)/base.scale,(wy+wy2)/2);
  const top=pr.point(0,wy).y,bottom=pr.point(0,wy2).y;
  if(bottom<0||top>height||rr.x<0||l.x>width)continue;
  ctx.drawImage(layer,0,sy,layer.width,sh,l.x,top,rr.x-l.x,bottom-top+.65);
 }
 const oval=(x,y,rx,ry,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
 const line=(x,y,a,b,w,color)=>{ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()};
 // IG18: project real goal frame height separately from the cached ground net.
 const goalPoint=(x,y,z)=>{const q=pr.point(x,y);return {x:q.x,y:q.y-z*pr.s*pr.depth(y)*.78}};
 const goalLine=(a,b,w,color)=>{ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()};
 for(const x of [0,W]){
  const back=x===0?-2.2:W+2.2,lo=(H-7.32)/2,hi=lo+7.32,z=2.44;
  const p=(xx,yy,zz)=>goalPoint(xx,yy,zz),unit=pr.s*pr.depth(H/2);
  const corners=[p(x,lo,z),p(x,hi,z),p(back,hi,z*.82),p(back,lo,z*.82)];
  if(Math.max(...corners.map(q=>q.x))<-50||Math.min(...corners.map(q=>q.x))>width+50)continue;
  ctx.fillStyle='#dce8e018';ctx.beginPath();corners.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.closePath();ctx.fill();
  for(let i=0;i<=14;i++){const y=lo+(hi-lo)*i/14;goalLine(p(x,y,z),p(back,y,z*.82),Math.max(.45,unit*.035),'#e6efdf87');goalLine(p(back,y,z*.82),p(back,y,0),Math.max(.45,unit*.035),'#e6efdf87');}
  for(let i=1;i<5;i++){const t=i/5,xx=x+(back-x)*t;goalLine(p(xx,lo,z*(1-.18*t)),p(xx,hi,z*(1-.18*t)),Math.max(.45,unit*.035),'#e6efdf78');goalLine(p(back,lo,z*.82*t),p(back,hi,z*.82*t),Math.max(.45,unit*.035),'#e6efdf78');}
  for(const y of [lo,hi]){for(let i=1;i<5;i++){const t=i/5;goalLine(p(x+(back-x)*t,y,0),p(x+(back-x)*t,y,z*(1-.18*t)),Math.max(.45,unit*.035),'#e6efdf66');}goalLine(p(x,y,z),p(back,y,z*.82),unit*.075,'#d6ddd5');goalLine(p(back,y,0),p(back,y,z*.82),unit*.065,'#b8c5bd');}
  for(const [a,b] of [[p(x,lo,0),p(x,lo,z)],[p(x,hi,0),p(x,hi,z)],[p(x,lo,z),p(x,hi,z)]]){goalLine(a,b,unit*.15,'#526457');goalLine(a,b,unit*.105,'#f5f7ef');}
 }
 for(const [x,y] of [[0,0],[W,0],[W,H],[0,H]]){const base=goalPoint(x,y,0),tip=goalPoint(x,y,1.5),u=pr.s*pr.depth(y);goalLine(base,tip,Math.max(.65,u*.055),'#e8ece0');ctx.fillStyle='#e5bd39';ctx.beginPath();ctx.moveTo(tip.x,tip.y);ctx.lineTo(tip.x+u*.43,tip.y+u*.12);ctx.lineTo(tip.x,tip.y+u*.29);ctx.closePath();ctx.fill();}
 // V03: cast all shadows onto the ground before drawing any upright actors.
 const actors=pawns.filter(p=>!p.sentOff).map(p=>({y:p.y,p}));if(ball)actors.push({y:ball.y,ball});for(const actor of actors){const p=actor.p||actor.ball;actor.point=pr.point(p.x,p.y);actor.scale=pr.s*pr.depth(p.y);}actors.sort((a,b)=>a.y-b.y);const framePoses=new Map();const poseFor=p=>{let pose=framePoses.get(p);if(!pose){pose=motionPose(p,clock);framePoses.set(p,pose);}return pose;};const frameRigs=new Map();const rigFor=p=>{let rig=frameRigs.get(p);if(!rig){rig=athleteJointsR42(p,poseFor(p),clock);frameRigs.set(p,rig);}return rig;};
 for(const actor of actors){
  const p=actor.p||actor.ball,q=actor.point;
  if(q.x<-100||q.x>width+100||q.y<-100||q.y>height+100)continue;
  ctx.save();ctx.translate(q.x,q.y);ctx.scale(actor.scale,actor.scale);
  if(actor.ball){drawBallShadowIG19(ctx,p);}
  else{
   const pose=poseFor(p),rig=rigFor(p),heightFactor=1-Math.min(.6,(pose.dive||0)*.4+(pose.tackle||0)*.23);
   const shadow=q=>{const v=rig.direction.project(q.l,q.f);return {x:v.x-q.z*.84*heightFactor,y:v.y-q.z*.44*heightFactor};};
   const detail=p.selected?2:Math.max(0,shadowDetailQL08(actor.scale)-quality);ctx.globalAlpha=.29;ctx.lineCap='round';
   const stroke=(a,b,w)=>{const u=shadow(a),v=shadow(b);line(u.x,u.y,v.x,v.y,w,'#111d0d');};
   if(detail===2){for(const j of rig.legs){stroke(j.foot,j.knee,.26);stroke(j.knee,j.hip,.32);}stroke(rig.upper(0,0,rig.hipHeight),rig.upper(0,0,rig.hipHeight+.82),.65);for(const j of rig.arms){stroke(j.shoulder,j.elbow,.23);stroke(j.elbow,j.hand,.19);}const h=shadow(rig.upper(0,0,rig.hipHeight+1.16));oval(h.x,h.y,.22,.18,'#111d0d');}
   else {const hip={l:0,f:0,z:0},top=rig.upper(0,0,rig.hipHeight+1.05);stroke(hip,top,detail===1?.39:.31);const h=shadow(top);oval(h.x,h.y,.23,.18,'#111d0d');}
   // Dense, small contact patches only beneath planted feet; lifted heels stay light.
   for(const j of rig.legs){const foot=rig.direction.project(j.foot.l,j.foot.f);ctx.globalAlpha=j.contact?.44:.10;oval(foot.x,foot.y+.025,.19,.065,'#071009');}
   ctx.globalAlpha=1;
  }
  ctx.restore();
 }
 for(const actor of actors){
  const p=actor.p||actor.ball,pos=actor.point,scale=actor.scale;
  const actorMargin=actor.ball?Math.max(70,((p.z||0)*.72+.5)*scale):Math.max(70,4*scale);if(pos.x<-actorMargin||pos.x>width+actorMargin||pos.y<-actorMargin||pos.y>height+actorMargin)continue;
  ctx.save();ctx.translate(pos.x,pos.y);ctx.scale(scale,scale);
  if(actor.ball){drawBallSurfaceIG19(ctx,p,-.35-Math.max(0,p.z||0)*.72);ctx.restore();continue;}
  const k=clubPitchKitL11(p),pose=poseFor(p),rig=rigFor(p),state=pose.state;
  if(p.selected){ctx.strokeStyle='#ffe36b';ctx.lineWidth=.14;ctx.beginPath();ctx.ellipse(0,0,1.0,.43,0,0,Math.PI*2);ctx.stroke();}
  ctx.save();const dp=pose.divePose,ds=p.diveDirection||1,sp=pose.slidePose,side=rig.direction.side;
  ctx.translate(-ds*(dp.extend*.42+dp.ground*.22),-dp.lift+dp.drop);
  const fall=state==='slide'?side*sp.tilt:state==='dive'?ds*dp.tilt:side*pose.tackle*.13;
  ctx.rotate(fall);if(state==='slide'){ctx.translate(0,sp.drop);ctx.scale(1,1-sp.ground*.22);}if(state==='dive')ctx.scale(1+.06*dp.extend,1-.12*dp.crouch);
  ctx.scale(rig.body.build,rig.body.stature);drawAthleteR42(ctx,p,pose,rig,k,quality,scale);ctx.restore();
  if(p.selected){ctx.fillStyle='#ffe36b';ctx.beginPath();ctx.moveTo(0,-3.23);ctx.lineTo(-.21,-3.49);ctx.lineTo(.21,-3.49);ctx.closePath();ctx.fill();}
  ctx.restore();
 }
 ctx.setTransform(1,0,0,1,0,0);ctx.font='600 '+Math.round(Math.max(10,Math.min(14,pr.s*.72)))+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
 const bp=ball?pr.point(ball.x,ball.y):null,bs=ball?pr.s*pr.depth(ball.y):0,ballScreen=bp?{x:bp.x,y:bp.y-(.35+Math.max(0,ball.z||0)*.72)*bs,r:.36*bs}:null;
 const reserved=[];for(const p of pawns.slice().sort((a,b)=>Number(!!b.selected)-Number(!!a.selected))){if(p.sentOff||(!p.selected&&p.id!==ball?.ownerId)||!p.name)continue;const q=pr.point(p.x,p.y),ps=pr.s*pr.depth(p.y);if(q.x<0||q.x>width||q.y<0||q.y>height)continue;const label=String(p.name).slice(0,25),w=ctx.measureText(label).width+8,h=14;
 if(p.kickGauge){drawKickGauge(ctx,p,q.x,q.y+12,width,height,ballScreen,reserved);continue;}const box=safeNameplate(q.x,q.y+11,w,h,width,height,ballScreen,q.y-3.7*ps,p.selected,reserved);if(!box)continue;reserved.push(box);
 ctx.fillStyle=p.selected?'#101b28b8':'#101b2888';ctx.fillRect(box.x,box.y,w,h);ctx.fillStyle=p.selected?'#ffe36b':'#fff';ctx.fillText(label,box.x+w/2,box.y+h/2);}

}
function draw(ctx,width,height,zoom,pawns=[],ball=null,focus=null,clock=0){
 const adboards=root.ElevosStadiumR40;adboards?.ensureLoaded();
 const artRevision=adboards?.revision||0;
 const canvas=ctx.canvas;let cache=canvas&&pitchCache.get(canvas);
 // Cache the entire pitch at a fixed resolution; camera moves never rebuild it.
 if(canvas&&typeof document!=='undefined'&&!cache){
  const layer=document.createElement('canvas');layer.width=1755;layer.height=1200;
  const bg=layer.getContext('2d');if(bg){drawPitch(bg,layer.width,layer.height,1,null,stadiumProfileL27(pawns));cache={layer,base:camera(layer.width,layer.height,1),artRevision};pitchCache.set(canvas,cache)}
 }
 // Late image loads repaint only the small boards, never the 92,000 grass details.
 if(cache&&cache.artRevision!==artRevision){
  const bg=cache.layer.getContext('2d'),c=cache.base;
  if(bg){bg.save();bg.setTransform(c.scale,0,0,c.scale,c.x,c.y);drawStadiumBoardsR40(bg,stadiumProfileL27(pawns));bg.restore();cache.artRevision=artRevision;}
 }
 if(cache&&focus?.mode==='broadcast'){drawBroadcast(ctx,width,height,zoom,pawns,ball,focus,clock,cache);return;}
 const c=camera(width,height,zoom,focus);
 if(cache){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#142c24';ctx.fillRect(0,0,width,height);const ratio=c.scale/cache.base.scale;ctx.drawImage(cache.layer,c.x-cache.base.x*ratio,c.y-cache.base.y*ratio,cache.layer.width*ratio,cache.layer.height*ratio);ctx.translate(c.x,c.y);ctx.scale(c.scale,c.scale)}else drawPitch(ctx,width,height,zoom,focus,stadiumProfileL27(pawns));
 const visible={left:-c.x/c.scale-4,right:(width-c.x)/c.scale+4,top:-c.y/c.scale-4,bottom:(height-c.y)/c.scale+4};
 drawPlayers(ctx,pawns,clock,visible);drawBall(ctx,ball);
 // G08: identify only the controlled player and ball carrier to avoid clutter.
 ctx.setTransform(1,0,0,1,0,0);const size=Math.round(Math.max(11,Math.min(19,c.scale*.88)));ctx.font='600 '+size+'px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const ballScreen=ball?{x:c.x+ball.x*c.scale,y:c.y+(ball.y-Math.max(0,ball.z||0)*.6)*c.scale,r:.36*c.scale}:null;
 const reserved=[];for(const p of pawns.filter(p=>!p.sentOff&&(p.selected||p.id===ball?.ownerId)).sort((a,b)=>Number(!!b.selected)-Number(!!a.selected))){if(!p.name)continue;const x=c.x+p.x*c.scale,py=c.y+p.y*c.scale,y=py+Math.max(18,c.scale*2);if(py<0||py>height||x<0||x>width)continue;const label=String(p.name).slice(0,25);let cached=labelCache.get(p);if(!cached||cached.label!==label||cached.size!==size){cached={label,size,width:ctx.measureText(label).width};labelCache.set(p,cached)}if(p.kickGauge){drawKickGauge(ctx,p,x,y,width,height,ballScreen,reserved);continue;}const w=cached.width+size*.9,h=size*1.4,box=safeNameplate(x,y,w,h,width,height,ballScreen,py-c.scale*2.9,p.selected,reserved);if(!box)continue;reserved.push(box);ctx.fillStyle=p.selected?'#101b28b8':'#101b2888';ctx.fillRect(box.x,box.y,w,h);ctx.fillStyle=p.selected?'#ffe36b':'#fff';ctx.fillText(label,box.x+w/2,box.y+h/2);}


}
/* D08-02: convert vertical formation coordinates into opposing kickoff halves.
 * Mutable practice pawns are separate from the frozen career roster snapshot. */
/* L23: rivalry changes decision tempo and coordinated pressure only. */
function rivalDifficultyL23(base,rivalry){
 const intensity=Number(rivalry?.intensity);
 if(!Number.isInteger(intensity)||intensity<1||intensity>5)return base;
 const t=intensity/5;
 return Object.freeze({...base,decisionDelay:base.decisionDelay*(1-.10*t),pressRadius:Math.min(16,base.pressRadius+1.8*t),pressCount:Math.max(base.pressCount,Math.min(2,base.pressCount+(intensity>=4?1:0))),tempo:Math.min(90,base.tempo+8*t),pressure:Math.min(95,base.pressure+9*t)});
}
/* L27-01: bounded AI tendencies from fictional club history. */
const CLUB_STYLE_L27=Object.freeze(["balanced","balanced","wide","balanced","counter","possession","balanced","compact","balanced","wide","possession","balanced","balanced","balanced","balanced","possession","press","balanced","balanced","balanced","possession","wide","possession","direct","possession","wide","possession","balanced","compact","balanced","compact","balanced","direct","possession","balanced","balanced","balanced","balanced","balanced","balanced","compact","wide","balanced","possession","possession","balanced","counter","balanced","possession","balanced","press","possession","compact","wide","balanced","balanced","counter","balanced","possession","possession","balanced","balanced","compact","balanced","possession","balanced","balanced","balanced","possession","balanced","possession","wide","press","compact","wide","possession","balanced","direct","balanced","counter","balanced","possession","balanced","balanced","balanced","compact","balanced","possession","balanced","balanced","balanced","balanced","balanced","counter","possession","balanced","wide","possession","wide","possession","balanced","balanced","compact","wide","counter","balanced","balanced","possession","possession","possession","wide","press","balanced","balanced","balanced","counter","possession","balanced","compact","balanced","possession","possession","possession","balanced","press","balanced","counter","possession","possession","balanced","balanced","wide","possession","balanced","counter","possession","balanced","press","balanced","balanced","balanced","balanced","balanced","balanced"]);
const CLUB_STYLE_OFFSETS_L27=Object.freeze({"balanced":[0,0,0,0,0],"possession":[-8,-4,5,0,-18],"wide":[5,0,0,18,8],"counter":[7,-7,-12,-3,16],"press":[8,12,12,0,0],"compact":[-8,-10,-16,-12,-5],"direct":[4,0,-4,5,20]});
function clubStyleL27(id){return Number.isInteger(id)?CLUB_STYLE_L27[id]||'balanced':'balanced'}
function clubTacticsL27(team,base){
 const [tempo,pressure,line,width,passing]=CLUB_STYLE_OFFSETS_L27[clubStyleL27(team.id)];
 const t=root.ElevosDirectD07.normalizeTactics(team.tactics),clamp=v=>Math.max(0,Math.min(100,v));
 return {tactics:Object.freeze({...t,line:clamp(t.line+line),width:clamp(t.width+width),passing:clamp(t.passing+passing)}),difficulty:Object.freeze({...base,tempo:clamp(base.tempo+tempo),pressure:clamp(base.pressure+pressure)})};
}
function createPlayers(context){
 const rivalry=typeof root.rivalryMatchL22==='function'?root.rivalryMatchL22(context.teams.map(t=>t.id)):null;
 const baseDifficulty=root.ElevosDirectD07.difficultyProfile(context.competition==='league'?context.difficulty:4);
 const opponentDifficulty=rivalDifficultyL23(baseDifficulty,rivalry);
 return context.teams.flatMap((team,side)=>{const own=team.id===context.manager,style=own?{tactics:team.tactics,difficulty:null}:clubTacticsL27(team,opponentDifficulty);return team.players.map(p=>{
  const depth=4+(100-p.y)/100*(W/2-8),width=4+p.x/100*(H-8);
  return {id:p.id,teamId:team.id,teamIndex:side,clubKit:team.kit,side,own:team.id===context.manager,name:p.name,number:p.number,position:p.position,ovr:p.ovr,fitness:p.fitness,enhancement:p.enhancement,positionFit:p.positionFit,statScale:p.statScale===99?99:200,effectiveStats:p.effectiveStats,tactics:style.tactics,difficulty:style.difficulty,x:side===0?depth:W-depth,y:side===0?width:H-width,baseX:side===0?depth:W-depth,baseY:side===0?width:H-width,facing:side===0?0:Math.PI};
 });});
}
/* D11-01: layered, original top-view footballer silhouettes. */
const KITS=Object.freeze([
 Object.freeze({shirt:'#245cb1',light:'#4d8be3',dark:'#15366d',shorts:'#eef2f6',socks:'#2867c7',trim:'#e8f1ff'}),
 Object.freeze({shirt:'#bb303d',light:'#e55c66',dark:'#721e29',shorts:'#26303f',socks:'#c83d48',trim:'#f9e5e5'}),
 Object.freeze({shirt:'#e3b541',light:'#ffda76',dark:'#99721b',shorts:'#343b46',socks:'#e9ba45',trim:'#fff3c7'}),
 Object.freeze({shirt:'#72b98e',light:'#a6e5b9',dark:'#36694c',shorts:'#293b34',socks:'#93d9a5',trim:'#e6faec'})
]);
/* L11: club kit palette is visual only; goalkeepers retain dedicated colors. */
function clubPitchKitL11(p){
 const keeper=p.position==='GK',base=KITS[(p.teamIndex===1?1:0)+(keeper?2:0)],fill=p.clubKit?.fill;
 if(keeper||!/^#[0-9a-f]{6}$/i.test(fill||''))return base;
 const mix=(amount,target)=>'#'+[1,3,5].map(i=>Math.round(parseInt(fill.slice(i,i+2),16)*(1-amount)+target*amount).toString(16).padStart(2,'0')).join('');
 return {shirt:fill,light:mix(.26,255),dark:mix(.32,0),shorts:mix(.55,0),socks:fill,trim:p.clubKit.edge||p.clubKit.text||'#ffffff'};
}
function playerVisual(p){
 const keeper=p.position==='GK',index=(p.teamIndex===1?1:0)+(keeper?2:0);
 return {kit:clubPitchKitL11(p),keeper,number:p.number==null?'–':String(p.number).slice(0,3),selected:!!p.selected};
}
/* D11-02: animation state is visual only; the ball and collision rules remain authoritative. */
const MOTION_DURATION=Object.freeze({receive:.26,pass:.28,through:.32,lob:.42,shot:.44,finesse:.48,feint:.36,stepover:.44,cut:.30,header:.38,volley:.42,cross:.42,tackle:.38,slide:.52,dive:.86,catch:.44,punch:.38,parry:.36,celebrate:1.3});
function triggerMotion(p,kind,angle=p.facing,power=.5,contact=false){
 if(!MOTION_DURATION[kind])return false;
 p.visualAction=kind;p.visualTime=MOTION_DURATION[kind]*(contact?.78:1);p.visualContact=contact;p.visualBallX=null;p.visualBallY=null;p.visualAngle=Number.isFinite(angle)?angle:0;p.visualPower=Math.max(0,Math.min(1,Number.isFinite(power)?power:.5));return true;
}
function advanceMotion(p,dt){
 dt=Math.max(0,Math.min(.05,Number(dt)||0));
 const speed=Math.hypot(p.motionX||0,p.motionY||0),target=p.moving?Math.min(1,speed/10):0;
 const previous=p.visualBlend||0;
 p.visualBlend=previous+(target-previous)*(1-Math.exp(-(target>previous?17:13)*dt));
 // R43: ease animation cadence separately from physics so feet do not snap on start/stop.
 const desiredCadence=speed>.10&&p.moving?Math.min(19,5+speed*1.15):0;
 const previousCadence=Number.isFinite(p.visualCadence)?Math.max(0,Math.min(19,p.visualCadence)):0;
 p.visualCadence=previousCadence+(desiredCadence-previousCadence)*(1-Math.exp(-10*dt));
 p.visualPhase=((p.visualPhase??((p.id||0)*.7))+p.visualCadence*dt)%(Math.PI*2);
 p.visualTime=Math.max(0,(p.visualTime||0)-dt);
 if(!p.visualTime){p.visualAction=null;p.visualContact=false;p.visualBallX=null;p.visualBallY=null;}
 const dribble=p.hasBall?1:0,previousDribble=p.visualDribble??dribble;p.visualDribble=previousDribble+(dribble-previousDribble)*(1-Math.exp(-dt*12));
}
// GQ05: continuous keeper pose from push-off to landing and recovery.
function keeperDivePose(progress,height=1){
 const t=Math.max(0,Math.min(1,progress)),smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 const extend=smooth((t-.08)/.25)*(1-smooth((t-.64)/.36));
 const airborne=t>.10&&t<.55?Math.sin(Math.PI*(t-.10)/.45):0;
 const ground=smooth((t-.38)/.18)*(1-smooth((t-.68)/.32));
 const crouch=(1-smooth(t/.10))*smooth(t/.045)+smooth((t-.68)/.12)*(1-smooth((t-.82)/.18));
 return {extend,airborne,ground,crouch,tilt:extend*(height<.7?1.38:1.20)+ground*.16,lift:airborne*(height<.7?.18:.55),drop:ground*.52};
}
// PL01: each leg has a longer ground-contact phase and a smooth recovery swing.
function footCycle(phase,run=0){
 const t=((phase/(Math.PI*2))%1+1)%1,stance=.60-.17*Math.max(0,Math.min(1,run));
 if(t<stance){const u=t/stance,s=u*u*(3-2*u);return {stride:1-2*s,lift:0,contact:true};}
 const u=(t-stance)/(1-stance),s=u*u*(3-2*u);
 return {stride:-1+2*s,lift:Math.sin(Math.PI*u)**2,contact:false};
}
// QL03: staged slide pose, independent of the challenge decision.
function slidePoseQL03(progress){
 const t=Math.max(0,Math.min(1,progress)),s=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 const extend=s(t/.26)*(1-s((t-.56)/.44)),ground=s(t/.22)*(1-s((t-.64)/.36));
 return {extend,ground,tilt:extend*.72,drop:ground*.68,bend:ground*.34};
}
// QL04: distinguish goalkeeper set, catch, punch and dive arm/leg shapes.
function keeperSetQL04(ready,hold,punch,dive){
 const clamp=v=>Math.max(0,Math.min(1,v));
 ready=clamp(ready);hold=clamp(hold);punch=clamp(punch);dive=clamp(dive);
 return {crouch:ready*.18+hold*.05,spread:ready*.14+dive*.16,handLift:hold*.48+punch*.65,handIn:hold*.28,reach:dive*.24+punch*.18};
}
function motionPose(p,clock=0){
 const speed=Math.hypot(p.motionX||0,p.motionY||0),blend=p.visualBlend??(p.moving?Math.min(1,speed/8):0);
 const phase=p.visualPhase??(clock*(7+Math.min(speed,10)*.85)+(p.id||0)*.7);
 const kind=p.visualAction,duration=MOTION_DURATION[kind]||1,progress=Math.max(0,Math.min(1,1-(p.visualTime||0)/duration));
 const envelope=kind?Math.sin(Math.PI*Math.pow(progress,.75)):0;
 const strike=kind?Math.sin(Math.PI*Math.min(1,progress/.86)):0;
 const power=Math.max(0,Math.min(1,p.visualPower??.5)),kickGain=.65+.60*power,highKick=kind==='lob'||kind==='cross';
 // PL05: ball release is immediate; start the visual swing at contact, not at the start of a backswing.
 const impact=p.visualContact?Math.max(0,Math.min(1,(1-progress)/.78)):0,contactSwing=p.visualContact?Math.pow(impact,.85):strike;
 const contactWeight=p.visualContact?Math.pow(impact,4):0;
 const gait=Math.sin(phase),lift=Math.cos(phase),dribbling=p.visualDribble??Number(!!p.hasBall);
 const speedMix=Math.max(0,Math.min(1,(speed-3)/6)),runCycle=Math.max(0,Math.min(1,(speed-2.4)/5.8));
 const feet=[footCycle(phase,runCycle),footCycle(phase+Math.PI,runCycle)],strideScale=.70+.34*speedMix;
 const facing=Number.isFinite(p.facing)?p.facing:0,actionAngle=Number.isFinite(p.visualAngle)?p.visualAngle:facing;
 const turn=Math.atan2(Math.sin(actionAngle-facing),Math.cos(actionAngle-facing));
 const receiving=kind==='receive',kick=['pass','through','lob','shot','finesse','cross','volley'].includes(kind),tackle=kind==='tackle'||kind==='slide',dive=kind==='dive'||(p.diveTimer||0)>0;
 const divePose=dive?keeperDivePose(kind==='dive'?progress:Math.max(0,1-(p.diveTimer||0)/.86),p.diveHeight??1):keeperDivePose(1);const keeperReady=p.position==='GK'&&!p.hasBall&&!dive&&!kick?Math.max(.15,1-blend*.65):0,keeperHold=p.position==='GK'&&p.hasBall&&!kick?1:0,keeperCatch=kind==='catch'?envelope:0,keeperPunch=kind==='punch'||kind==='parry'?envelope:0;const keeperSet=keeperSetQL04(keeperReady,Math.max(keeperHold,keeperCatch),keeperPunch,divePose.extend);
 return {receive:receiving?Math.sin(Math.PI*progress):0,dribbleBlend:dribbling,contactWeight,keeperSet,slidePose:slidePoseQL03(kind==='slide'?progress:1),feet,footBlend:blend,divePose,keeperReady:p.position==='GK'&&!p.hasBall&&!dive&&!kick?Math.max(.15,1-blend*.65):0,keeperHold:p.position==='GK'&&p.hasBall&&!kick?1:0,keeperCatch:kind==='catch'?envelope:0,keeperPunch:kind==='punch'||kind==='parry'?envelope:0,plant:kick?Math.sin(Math.PI*progress)*(.75+.25*power):0,windup:kick&&!p.visualContact?Math.sin(Math.PI*Math.min(1,progress/.34))*kickGain:0,follow:kick?Math.max(0,Math.sin(Math.PI*Math.max(0,(progress-.32)/.68)))*kickGain:0,kickHeight:kind==='volley'?(.45+.35*power)*contactSwing:highKick?(.15+.45*power)*contactSwing:0,finesse:kind==='finesse'?envelope:0,state:kind||(speed<.15?'idle':p.hasBall?'dribble':speed>7?'sprint':speed>3.5?'run':'walk'),stride:gait*blend*(strideScale+(.69-strideScale)*dribbling),arm:-gait*blend*((.32+.26*speedMix)+(.28-(.32+.26*speedMix))*dribbling),lift:lift*blend,bob:(feet[0].lift+feet[1].lift)*blend*.055+(1-blend)*Math.sin(clock*3)*.018+(kind==='header'?contactSwing*.55:0),kick:kick?contactSwing*kickGain*(kind==='finesse'?.92:kind==='shot'?1.15:kind==='lob'||kind==='cross'?.94:kind==='through'?.78:.60):0,tackle:tackle?envelope*(kind==='slide'?1.5:1):0,celebrate:kind==='celebrate'?envelope:0,dive:dive?divePose.extend:0,angle:kind&&Number.isFinite(p.visualAngle)?facing+turn*Math.max(envelope,kick?contactWeight:0)+(kind==='feint'||kind==='cut'?envelope*.65:kind==='stepover'?Math.sin(progress*Math.PI*2)*.42:0):null};
}
function drawPlayers(ctx,pawns,clock=0,visible=null){
 const ellipse=(x,y,rx,ry,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
 const limb=(x1,y1,x2,y2,width,color)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()};
 for(const p of pawns.slice().sort((a,b)=>a.y-b.y||a.id-b.id)){
  if(p.sentOff||(visible&&(p.x<visible.left||p.x>visible.right||p.y<visible.top||p.y>visible.bottom)))continue;
  const keeper=p.position==='GK',k=clubPitchKitL11(p),number=p.number==null?'–':String(p.number).slice(0,3);
  const pose=motionPose(p,clock),stride=pose.stride;
  const skin=['#c99470','#996442','#e0b08c','#76503b'][Math.abs(Number(p.id)||0)%4];
  ctx.save();ctx.translate(p.x,p.y);
  ellipse(.48,.54,1.72+pose.bob*.25,.92,'#09150d22');ellipse(.24,.35,1.39,.73,'#09150d35');ellipse(.04,.12,1.05,.56,'#09150d55');
  if(p.selected){ctx.strokeStyle='#ffe36b';ctx.lineWidth=.24;ctx.beginPath();ctx.ellipse(0,0,1.63,1.32,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ffe36b';ctx.beginPath();ctx.moveTo(0,-1.95);ctx.lineTo(-.43,-2.65);ctx.lineTo(.43,-2.65);ctx.closePath();ctx.fill()}
  if(p.saveFlash>0){ctx.strokeStyle='#ffffffbb';ctx.lineWidth=.22;ctx.beginPath();ctx.arc(0,0,2,0,Math.PI*2);ctx.stroke()}
  ctx.save();ctx.translate(0,-pose.bob-.18);ctx.rotate(pose.angle??(Number.isFinite(p.facing)?p.facing:0));ctx.scale(1.08,1.02);
  if(keeper&&pose.dive){ctx.translate(0,(p.diveDirection||1)*.35*pose.dive);ctx.rotate((p.diveDirection||1)*.95*pose.dive);ctx.scale(1+.32*pose.dive,1-.24*pose.dive)}else if(pose.tackle){ctx.translate(.12*pose.tackle,0);ctx.scale(1+.25*pose.tackle,1-.12*pose.tackle)}
  // Head faces +X. Feet, shorts, arms, jersey and head are distinct layers.
  for(const side of [-1,1]){
   const swing=stride*side*(1-Math.min(.8,pose.kick*.65+pose.tackle*.45))+(side===1?pose.kick*1.35+pose.tackle*.65:0),y=side*.38;
   const armSwing=pose.arm*side-pose.kick*.22-pose.celebrate*.65;
   const bend=Math.max(0,pose.lift*side)*.16+pose.kick*.07;
   const knee=-.82+swing*.56+bend,ankle=-1.30+swing;
   const kneeY=y+side*bend*.42;
   limb(-.36,y,knee,kneeY,.49,k.dark);limb(-.36,y-.045,knee,kneeY-.045,.36,k.shorts);
   limb(knee,kneeY,knee-.16,y,.30,skin);
   limb(knee-.16,y,ankle,y,.30,k.dark);limb(knee-.16,y-.025,ankle,y-.025,.23,k.socks);ellipse(knee-.19,y,.055,.13,k.trim);
   ellipse(-1.35+swing,y+.035,.35,.21,'#101923');ellipse(-1.32+swing,y-.035,.29,.15,'#354352');limb(-1.49+swing,y-.03,-1.23+swing,y-.03,.07,k.trim);
   const elbowX=.02-armSwing*.5,elbowY=side*(.91+pose.dive*.18+pose.celebrate*.25),handX=-.30-armSwing,handY=side*(1.04+pose.dive*.32+pose.celebrate*.48);
   limb(.22,side*.56,elbowX,elbowY,.36,k.dark);
   limb(.22,side*.56,elbowX,elbowY,.27,k.shirt);
   ellipse(elbowX,elbowY,.13,.13,k.trim);limb(elbowX,elbowY,handX,handY,.23,keeper?k.socks:skin);limb(elbowX,elbowY-.035,handX,handY-.035,.065,keeper?k.light:'#ffffff32');
   ellipse(handX,handY,.19,.17,keeper?'#f0f3f5':skin);if(keeper){limb(handX+.09,handY-.10,handX+.09,handY+.10,.055,k.dark)}
  }
  ctx.fillStyle=k.dark;ctx.beginPath();ctx.moveTo(-.70,-.46);ctx.quadraticCurveTo(-.84,0,-.70,.46);ctx.lineTo(.34,.72);ctx.quadraticCurveTo(.68,.62,.65,0);ctx.quadraticCurveTo(.68,-.62,.34,-.72);ctx.closePath();ctx.fill();
  const jersey=ctx.createLinearGradient(0,-.7,0,.7);jersey.addColorStop(0,k.light);jersey.addColorStop(.48,k.shirt);jersey.addColorStop(1,k.dark);ctx.fillStyle=jersey;ctx.beginPath();ctx.moveTo(-.60,-.39);ctx.lineTo(.31,-.64);ctx.quadraticCurveTo(.57,-.51,.56,0);ctx.quadraticCurveTo(.57,.51,.31,.64);ctx.lineTo(-.60,.39);ctx.closePath();ctx.fill();limb(-.53,.35,-.27,.49,.12,k.dark);
  limb(-.38,-.49,.28,-.49,.15,k.light);limb(-.38,.49,.28,.49,.13,k.dark);
  limb(.39,-.47,.39,.47,.10,k.light);limb(-.51,-.33,-.51,.33,.09,k.dark);
  limb(.16,-.57,-.12,-.48,.08,k.trim);limb(.16,.57,-.12,.48,.08,k.trim);
  limb(-.36,-.37,-.14,-.42,.055,'#ffffff35');ellipse(.22,-.30,.095,.075,k.trim);
  ellipse(.65,0,.24,.25,k.dark);
  ellipse(.86,0,.43,.36,'#422f26');ellipse(.91,-.025,.38,.32,skin);ellipse(.76,-.035,.29,.31,'#302923');ellipse(.71,-.12,.17,.13,'#ffffff20');ellipse(1.01,-.13,.09,.07,'#ffffff24');ellipse(1.18,0,.10,.11,skin);ellipse(.91,-.33,.10,.085,skin);ellipse(.91,.33,.10,.085,skin);
  ctx.restore();
  ctx.font='700 '+(number.length>2?.85:1.02)+'px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=keeper?'#15212d':'#fff';ctx.strokeStyle=keeper?'#e9f2e9':'#14212c';ctx.lineWidth=.20;ctx.lineJoin='round';ctx.strokeText(number,0,-.18);ctx.fillText(number,0,-.18);
  ctx.restore();
 }
}
/* D08-03: frame-rate independent practice movement. */
/* D09-02: smooth velocity and shortest-arc heading at fixed simulation steps. */
function steerPlayer(p,vx,vy,dt,rate=14){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));dt=clamp(Number(dt)||0,0,.05);if(!dt)return false;
 if(p.slideRemaining>0||p.slideRecovery>0)return false;
 const velocity=Math.hypot(p.motionX||0,p.motionY||0),desired=Math.hypot(vx,vy),turn=velocity>.1&&desired>.1?((p.motionX||0)*vx+(p.motionY||0)*vy)/(velocity*desired):1;
 // GQ07: normalized directional steering with a short, bounded change-of-heading arc.
 const agility=Math.min(1,attributeSkill(p,['acceleration','dribble'])),oldAngle=velocity>.1?Math.atan2(p.motionY,p.motionX):(p.facing||0);
 const targetAngle=desired>.1?Math.atan2(vy,vx):oldAngle,delta=Math.atan2(Math.sin(targetAngle-oldAngle),Math.cos(targetAngle-oldAngle));
 const turnRate=(p.skillRemaining>0?32:23+agility*9),angle=oldAngle+delta*(1-Math.exp(-turnRate*dt));
 const blend=1-Math.exp(-Math.min(rate,22+agility*8)*(desired<.1?1.5:1)*dt);
 const cornerBrake=desired>.1&&velocity>.1?1-Math.min(.24,Math.abs(delta)/Math.PI*.24):1;
 const wanted=desired*cornerBrake,accel=24+agility*15,brake=38+agility*16;
 const nextSpeed=velocity+clamp((wanted-velocity)*blend,-brake*dt,accel*dt);
 if(desired>.1){p.motionX=Math.cos(angle)*nextSpeed;p.motionY=Math.sin(angle)*nextSpeed;}
 else{const ratio=velocity>.035?nextSpeed/velocity:0;p.motionX=(p.motionX||0)*ratio;p.motionY=(p.motionY||0)*ratio;}
 p.turnLean=(p.turnLean||0)+(Math.max(-1,Math.min(1,delta/.95))*(desired>.1?Math.min(1,velocity/5):0)-(p.turnLean||0))*(1-Math.exp(-12*dt));
 if(Math.hypot(p.motionX,p.motionY)<.035){p.motionX=0;p.motionY=0}
 const oldX=p.x,oldY=p.y;
 p.x=clamp(p.x+p.motionX*dt,1.5,W-1.5);p.y=clamp(p.y+p.motionY*dt,1.5,H-1.5);
 if((p.x===1.5&&p.motionX<0)||(p.x===W-1.5&&p.motionX>0))p.motionX=0;
 if((p.y===1.5&&p.motionY<0)||(p.y===H-1.5&&p.motionY>0))p.motionY=0;
 p.moving=Math.hypot(p.x-oldX,p.y-oldY)>.0001;
 if(p.moving){const angle=Math.atan2(p.motionY,p.motionX),delta=Math.atan2(Math.sin(angle-p.facing),Math.cos(angle-p.facing));p.facing+=delta*(1-Math.exp(-19*dt))}
 return p.moving;
}
function attributeSkill(p,keys){
 let total=0;for(const k of keys){const value=p.effectiveStats?.[k];if(!Number.isFinite(value))return Math.max(0,Math.min(p.statScale===99?111/99:1,(p.ovr||0)/(p.statScale===99?99:300)));total+=value;}
 const fit=Number.isFinite(p.positionFit)?p.positionFit:1;
 return Math.max(0,Math.min(p.statScale===99?111/99:1,total/keys.length/(p.statScale===99?99:200)*fit));
}
/* D10-02: use effective card stats once, never add enhancement again. */
function actionProfile(p){
 const skill=(...keys)=>attributeSkill(p,keys);
 return {shot:skill('shotPower'),finish:skill('finishing'),pass:skill('shortPass','vision'),longPass:skill('longPass','vision'),control:skill('firstTouch','dribble'),strength:skill('strength'),tackle:skill('tackle','interception'),marking:skill('marking','positioning')};
}
// GQ04: shared locomotion limits for human and AI players, independent of club ownership.
function movementSpeed(p,sprint=false,withBall=false){
 const pace=attributeSkill(p,['sprint']),fitness=Math.max(0,Math.min(100,p.fitness??100)),control=attributeSkill(p,['firstTouch','dribble']);
 return (6.4+pace*3.9)*(.78+.22*fitness/100)*(sprint&&fitness>5?1.28:1)*(withBall?.88+.12*control:1);
}
function movePlayer(p,keys,dt){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));dt=clamp(Number(dt)||0,0,.05);
 let dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
 const length=Math.hypot(dx,dy),sprint=length>0&&keys.has('KeyE')&&p.fitness>5;
 const acceleration=attributeSkill(p,['acceleration']),pace=attributeSkill(p,['sprint']),control=p.hasBall?attributeSkill(p,['firstTouch','dribble']):0;
 const speed=movementSpeed(p,sprint,p.hasBall);
 const skillActive=p.hasBall&&p.skillRemaining>0&&Number.isFinite(p.skillAngle);
 const inputAngle=length?Math.atan2(dy,dx):p.skillAngle;
 const skillAngle=skillActive?p.skillAngle+Math.atan2(Math.sin(inputAngle-p.skillAngle),Math.cos(inputAngle-p.skillAngle))*.35:inputAngle;
 const moveSpeed=skillActive?speed*(length?.90:.48):length?speed:0;
 const moved=steerPlayer(p,moveSpeed?Math.cos(skillAngle)*moveSpeed:0,moveSpeed?Math.sin(skillAngle)*moveSpeed:0,dt,length?24+20*acceleration+(p.hasBall?4*control:0):35);
 if(length&&moved)p.fitness=clamp(p.fitness-dt*(sprint?.48:.08)*(1.48-.9*attributeSkill(p,['stamina'])),0,100);
 return moved;
}
/* D08-04: independent ball physics, practice only. */
/* D10-07: match-local action journal, never persisted by the pitch engine. */
function recordAction(ball,type,p,extra={}){
 if(typeof ball.recordAction==='function')ball.recordAction({type,team:p.teamIndex,playerId:p.id,...extra});
}
function createBall(p){
 const facing=p?.facing||0;
 return {x:p?Math.max(.45,Math.min(W-.45,p.x+Math.cos(facing)*1.6)):W/2,y:p?Math.max(.45,Math.min(H-.45,p.y+Math.sin(facing)*1.6)):H/2,vx:0,vy:0,ownerId:p?.id??null,lastTouchTeam:p?.teamIndex??null,lastTouchPlayer:p?.id??null,touchCooldown:0,z:0,vz:0,curve:0,kickKind:null,targetId:null,landingX:null,landingY:null};
}
function ballDrag(ball){return ball.z>0||ball.vz>0?.22:ball.kickKind==='shot'?.32:ball.kickKind==='pass'?.88:ball.kickKind?.62:1.8;}
// GQ08-09: attainable interception along the actual rolling trajectory.
function receptionPoint(p,ball){
 const speed=Math.hypot(ball.vx||0,ball.vy||0),drag=ballDrag(ball),pace=movementSpeed(p,true,false);
 if(ball.z>.6||ball.vz>.2){
  const z=ball.z||0,vz=ball.vz||0,t=Math.max(0,(vz+Math.sqrt(Math.max(0,vz*vz+36*(z-.9))))/18),travel=(1-Math.exp(-.22*t))/.22;
  return {x:Math.max(1.5,Math.min(W-1.5,ball.x+ball.vx*travel)),y:Math.max(1.5,Math.min(H-1.5,ball.y+ball.vy*travel))};
 }
 // A through receiver keeps the forward run until the ball passes the lead point.
 // Earliest-intercept pursuit makes a powerful pass pull its receiver backwards.
 if(ball.kickKind==='through'&&ball.targetId===p.id&&Number.isFinite(ball.landingX)&&Number.isFinite(ball.landingY)&&((ball.landingX-ball.x)*ball.vx+(ball.landingY-ball.y)*ball.vy)>0&&((ball.landingX-p.x)*ball.vx+(ball.landingY-p.y)*ball.vy)>=0)return {x:ball.landingX,y:ball.landingY};
 if(speed<.5||Math.hypot(p.x-ball.x,p.y-ball.y)<2.2&&speed<5)return {x:ball.x,y:ball.y};
 let best={x:ball.x,y:ball.y};
 for(let t=.08;t<=1.201;t+=.08){
  const travel=(1-Math.exp(-drag*t))/drag,x=ball.x+ball.vx*travel,y=ball.y+ball.vy*travel;
  if(x<.3||x>W-.3||y<.3||y>H-.3)break;
  best={x,y};if(Math.hypot(x-p.x,y-p.y)<=pace*Math.max(0,t-.07)+.85)return best;
 }
 return best;
}
// R45: preserve a bounded portion of incoming ball roll without relocating it.
function firstTouchVelocityR45(vx,vy,control){
 const skill=Math.max(0,Math.min(1,Number.isFinite(control)?control:0));
 const x=Number.isFinite(vx)?vx:0,y=Number.isFinite(vy)?vy:0;
 const retention=.10+.08*skill,cap=2.6+1.4*skill;
 const rawSpeed=Math.hypot(x,y)*retention;
 const factor=rawSpeed>cap?cap/Math.max(.001,rawSpeed):1;
 return {vx:x*retention*factor,vy:y*retention*factor};
}
function keeperBackPass(p,ball){
 return p.position==='GK'&&ball.ownerId==null&&ball.targetId===p.id&&ball.kickKind==='pass'&&ball.pendingPass?.team===p.teamIndex&&ball.pendingPass.playerId!==p.id&&(ball.z||0)<.6&&Math.abs(ball.vz||0)<.2;
}
function stepBall(ball,pawns,dt,keys,live=false){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 dt=clamp(Number(dt)||0,0,.05);
 if(!dt)return false;
 ball.touchCooldown=Math.max(0,ball.touchCooldown-dt);
 const owner=pawns.find(p=>!p.sentOff&&p.id===ball.ownerId);
 const oldX=ball.x,oldY=ball.y,oldZ=ball.z,oldOwner=ball.ownerId;ball.prevX=oldX;ball.prevY=oldY;ball.prevZ=oldZ;
 if(owner){
  ball.lastTouchTeam=owner.teamIndex;ball.lastTouchPlayer=owner.id;
  ball.z=0;ball.vz=0;ball.kickKind=null;ball.targetId=null;ball.curve=0;
  // GQ10: controlled touches separated by short rolling intervals, with bounded correction.
  const control=Math.min(1,attributeSkill(owner,['firstTouch','dribble'])),pace=Math.hypot(owner.motionX||0,owner.motionY||0);
  const sprint=pace>movementSpeed(owner,false,true)*1.08,receiving=(owner.receiveRemaining||0)>0;
  owner.receiveRemaining=Math.max(0,(owner.receiveRemaining||0)-dt);
  if(owner.position==='GK'){
   const tx=clamp(owner.x+Math.cos(owner.facing)*.8,.45,W-.45),ty=clamp(owner.y+Math.sin(owner.facing)*.8,.45,H-.45);
   const blend=1-Math.exp(-dt*22);ball.x+=(tx-ball.x)*blend;ball.y+=(ty-ball.y)*blend;ball.vx=(ball.x-oldX)/dt;ball.vy=(ball.y-oldY)/dt;
  }else{
   if(ball.dribbleOwner!==owner.id){ball.dribbleOwner=owner.id;ball.dribbleTimer=0;}
   const heading=receiving&&pace<1.4&&Number.isFinite(owner.receiveAngle)?owner.receiveAngle:pace>.6?Math.atan2(owner.motionY,owner.motionX):owner.facing||0;
   const lead=(pace<.35?.75:sprint?1.45+pace*.045:1.0+pace*.025)*(1.12-.18*control);
   const interval=pace<.35?.12:sprint?.24-control*.055:.19-control*.06;
   ball.dribbleTimer=Math.max(0,(ball.dribbleTimer||0)-dt);
   const gap=Math.hypot(ball.x-owner.x,ball.y-owner.y),turn=Math.abs(owner.turnLean||0);
   const touch=ball.dribbleTimer<=0||gap>lead+pace*.12+.45||turn>.55;
   if(touch||receiving){
    const ahead=receiving?.035:interval*.70,tx=clamp(owner.x+(owner.motionX||0)*ahead+Math.cos(heading)*lead,.45,W-.45),ty=clamp(owner.y+(owner.motionY||0)*ahead+Math.sin(heading)*lead,.45,H-.45);
    const horizon=receiving?.12:Math.max(.085,interval*.85),vx=(tx-ball.x)/horizon,vy=(ty-ball.y)/horizon;
    const maxSpeed=Math.max(5,pace+5+control*3),factor=Math.min(1,maxSpeed/Math.max(.001,Math.hypot(vx,vy)));
    const blend=receiving?1-Math.exp(-dt*(7+control*6)):.78;
    ball.vx=(ball.vx||0)+(vx*factor-(ball.vx||0))*blend;ball.vy=(ball.vy||0)+(vy*factor-(ball.vy||0))*blend;
    ball.dribbleTimer=interval;
   }
   const drag=Math.exp(-dt*(pace<.35?7:1.8)),nx=clamp(ball.x+ball.vx*dt,.45,W-.45),ny=clamp(ball.y+ball.vy*dt,.45,H-.45);
   ball.x=nx;ball.y=ny;ball.vx*=drag;ball.vy*=drag;
   if(Math.hypot(ball.x-owner.x,ball.y-owner.y)>2.9+control*1.1){ball.ownerId=null;ball.touchCooldown=.12;ball.dribbleOwner=null;}
  }
 }else{
  ball.ownerId=null;ball.dribbleOwner=null;ball.dribbleTimer=0;
  const airborne=ball.z>0||ball.vz>0,friction=ballDrag(ball);
  if(ball.kickKind==='shot'&&ball.curve){const angle=ball.curve*dt,vx=ball.vx,vy=ball.vy;ball.vx=vx*Math.cos(angle)-vy*Math.sin(angle);ball.vy=vx*Math.sin(angle)+vy*Math.cos(angle);}
  const drag=Math.exp(-friction*dt),travel=(1-drag)/friction;
  ball.x+=ball.vx*travel;ball.y+=ball.vy*travel;ball.vx*=drag;ball.vy*=drag;
  if(airborne){ball.z=Math.max(0,ball.z+ball.vz*dt-9*dt*dt);ball.vz-=18*dt;if(ball.z===0){const impact=Math.abs(ball.vz);ball.vz=impact>4?Math.min(2.2,impact*.18):0;ball.vx*=.78;ball.vy*=.78;if(ball.targetId==null){ball.landingX=null;ball.landingY=null}}}
  const rollingSpeed=Math.hypot(ball.vx,ball.vy);
  if(!airborne&&ball.targetId!=null){const receiver=pawns.find(p=>p.id===ball.targetId&&!p.sentOff);const lx=ball.landingX,ly=ball.landingY;const passed=Number.isFinite(lx)&&Number.isFinite(ly)&&((ball.x-lx)*ball.vx+(ball.y-ly)*ball.vy)>0&&Math.hypot(ball.x-lx,ball.y-ly)>4; if(!receiver||(passed&&Math.hypot(receiver.x-ball.x,receiver.y-ball.y)>12)||rollingSpeed<.35){ball.targetId=null;ball.landingX=null;ball.landingY=null;}else if(passed){ball.landingX=null;ball.landingY=null;}}
  if(!airborne&&rollingSpeed<.35){ball.vx=0;ball.vy=0;ball.kickKind=null;ball.targetId=null;ball.landingX=null;ball.landingY=null;}
  if(!ball.touchCooldown&&ball.z<.6&&(!live||(ball.x>-BALL_RADIUS&&ball.x<W+BALL_RADIUS&&ball.y>-BALL_RADIUS&&ball.y<H+BALL_RADIUS))){
   let nearest=null,distance=Infinity;
   const sx=ball.x-oldX,sy=ball.y-oldY,len=sx*sx+sy*sy,speed=Math.hypot(ball.vx,ball.vy);
   for(const p of pawns){if(p.sentOff||(p.position==='GK'&&!keeperBackPass(p,ball))||(ball.pendingPass&&p.id===ball.pendingPass.playerId&&ball.targetId!=null&&Math.hypot(p.x-ball.x,p.y-ball.y)<3))continue;const t=len?clamp(((p.x-oldX)*sx+(p.y-oldY)*sy)/len,0,1):0,d=Math.hypot(p.x-oldX-sx*t,p.y-oldY-sy*t);const receiving=p.id===ball.targetId;if(d>=distance||d>2.0)continue;const profile={control:attributeSkill(p,['firstTouch','dribble']),tackle:attributeSkill(p,['tackle','interception'])},limit=receiving?25+profile.control*13:ball.kickKind==='shot'?6+profile.tackle*6:12+profile.control*6+profile.tackle*6;if(d<distance&&d<(receiving?1.28:speed<5?1.22:.92)+profile.control*.48&&speed<limit){nearest=p;distance=d}}
   if(nearest){if((ball.offsideIds||[]).includes(nearest.id)){ball.ruleEvent={kind:'offside',team:1-nearest.teamIndex,x:nearest.x,y:nearest.y};ball.offsideIds=[];return true}ball.offsideIds=[];ball.restartKind=null;ball.landingX=null;ball.landingY=null;if(ball.pendingPass&&ball.pendingPass.team===nearest.teamIndex&&ball.pendingPass.playerId!==nearest.id){recordAction(ball,'passComplete',{id:ball.pendingPass.playerId,teamIndex:nearest.teamIndex},{receiverId:nearest.id});ball.assistCandidate={...ball.pendingPass,receiverId:nearest.id}}else if(ball.pendingPass||ball.lastTouchTeam!==nearest.teamIndex)ball.assistCandidate=null;ball.pendingPass=null;ball.lastTouchTeam=nearest.teamIndex;ball.lastTouchPlayer=nearest.id;ball.ownerId=nearest.id;nearest.hasBall=true;const touchRoll=nearest.position==='GK'?{vx:0,vy:0}:firstTouchVelocityR45(ball.vx,ball.vy,attributeSkill(nearest,['firstTouch','dribble']));ball.vx=touchRoll.vx;ball.vy=touchRoll.vy;ball.z=0;ball.vz=0;ball.kickKind=null;ball.targetId=null;nearest.receiveRemaining=.18;nearest.receiveAngle=Math.atan2(oldY-nearest.y,oldX-nearest.x);if(nearest.position!=='GK')triggerMotion(nearest,'receive',nearest.receiveAngle,.4,true);}
  }
 }
 // Keep legacy preview bounds unless match rules handle the boundary.
 if(!live){if(ball.x<.25||ball.x>W-.25){ball.x=clamp(ball.x,.25,W-.25);ball.vx=0}
 if(ball.y<.25||ball.y>H-.25){ball.y=clamp(ball.y,.25,H-.25);ball.vy=0}}
 return oldOwner!==ball.ownerId||Math.hypot(ball.x-oldX,ball.y-oldY)>.001||Math.abs(ball.z-oldZ)>.001;
}
/* IG19: procedural spherical panel texture; purely visual, no ball state writes. */
function drawBallSurfaceIG19(ctx,b,y=0){
 const radius=.36, tau=Math.PI*2;
 const vx=Number(b.vx)||0,vy=Number(b.vy)||0,speed=Math.hypot(vx,vy);
 const phase=((Number(b.x)||0)*2.7+(Number(b.y)||0)*1.9+(Number(b.z)||0)*.75)%tau;
 const heading=speed>.2?Math.atan2(vy,vx):0;
 ctx.save();ctx.translate(0,y);
 const shade=ctx.createRadialGradient(-.11,-.14,.015,0,0,radius);
 shade.addColorStop(0,'#fff');shade.addColorStop(.55,'#f4f3e9');shade.addColorStop(.84,'#c6cfc4');shade.addColorStop(1,'#65736a');
 ctx.fillStyle=shade;ctx.beginPath();ctx.arc(0,0,radius,0,tau);ctx.fill();ctx.clip();
 ctx.rotate(heading);
 const project=(lat,lon)=>{const a=lon+phase,cl=Math.cos(lat);return {x:radius*cl*Math.sin(a),y:radius*Math.sin(lat),z:cl*Math.cos(a)}};
 const pentagon=(lat,lon,size)=>{const center=project(lat,lon);if(center.z<.20)return;ctx.beginPath();for(let k=0;k<5;k++){const t=k*tau/5-Math.PI/2,q=project(lat+Math.sin(t)*size,lon+Math.cos(t)*size/Math.max(.45,Math.cos(lat)));if(k)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}ctx.closePath();ctx.fillStyle='#273139';ctx.fill();ctx.strokeStyle='#46504d';ctx.lineWidth=.012;ctx.stroke();};
 for(let i=0;i<5;i++)pentagon(0,i*tau/5,.28);
 for(let i=0;i<3;i++){pentagon(.88,i*tau/3+.4,.25);pentagon(-.88,i*tau/3+1.4,.25);}
 ctx.strokeStyle='#54625b70';ctx.lineWidth=.012;
 for(const lat of [-.48,.48]){ctx.beginPath();for(let i=0;i<=20;i++){const q=project(lat,-Math.PI/2-phase+i*Math.PI/20);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}ctx.stroke();}
 ctx.rotate(-heading);const gloss=ctx.createRadialGradient(-.13,-.14,0,-.13,-.14,.22);gloss.addColorStop(0,'#ffffff70');gloss.addColorStop(1,'#ffffff00');ctx.fillStyle=gloss;ctx.fillRect(-radius,-radius,radius*2,radius*2);ctx.restore();
}
function drawBallShadowIG19(ctx,b){
 const h=Math.max(0,Number(b.z)||0),spread=Math.min(.95,h*.085);
 ctx.save();ctx.translate(-h*.75,-h*.38);ctx.scale(.43+spread,.20+spread*.48);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(12,22,10,'+Math.max(.15,.58-h*.035)+')');g.addColorStop(.68,'rgba(12,22,10,.19)');g.addColorStop(1,'rgba(12,22,10,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
}
function drawBall(ctx,b){
 if(!b)return;
 ctx.save();ctx.translate(b.x,b.y);drawBallShadowIG19(ctx,b);drawBallSurfaceIG19(ctx,b,-Math.max(0,b.z||0)*.6);ctx.restore();
}
/* D08-05: directional kicks and assisted passing. */
function offsideCandidates(p,pawns,ball){
 const dir=p.side===0?1:-1,progress=x=>dir*(x-W/2),opponents=pawns.filter(q=>!q.sentOff&&q.teamIndex!==p.teamIndex).map(q=>progress(q.x)).sort((a,b)=>b-a);
 if(opponents.length<2)return [];
 return pawns.filter(q=>!q.sentOff&&q.teamIndex===p.teamIndex&&q.id!==p.id&&progress(q.x)>Math.max(0,progress(ball.x),opponents[1])+.1).map(q=>q.id);
}
function kickBall(ball,p,pawns,kind,charge,keys,preferredTarget=null,random=Math.random,shotOptions=null){
 if(!p||p.sentOff||ball.ownerId!==p.id||ball.ruleEvent||p.slideRemaining>0||p.slideRecovery>0)return false;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
 const directional=!!Math.hypot(dx,dy),aim=directional?Math.atan2(dy,dx):p.facing,ax=Math.cos(aim),ay=Math.sin(aim);
 const profile=actionProfile(p),finesse=kind==='shot'&&keys.has('KeyZ');
 // A is a cross when the carrier is wide and in the attacking third.
 const attackDir=p.side===0?1:-1;if(kind==='lob'&&Math.abs(p.y-H/2)>17&&(p.x-W/2)*attackDir>17)kind='cross';let tx=p.x+ax*24,ty=p.y+ay*24,target=null;
 if(kind==='shot'){tx=p.side===0?W+1:-1;ty=clamp(H/2+(shotOptions?clamp(shotOptions.aim,-1,1)*2.9:(directional?dy/Math.max(1,Math.hypot(dx,dy)):0)*(2.55+clamp(charge||0,0,1)*.55)),0,H)}
 else{
  const passStyle=tacticalProfile(p).passing;
  const desired=kind==='lob'?7+Math.max(0,Math.min(1,charge||0))*(30+12*passStyle):kind==='through'?12+12*passStyle:5+5*passStyle+Math.max(0,Math.min(1,charge||0))*9;
  const candidates=pawns.filter(q=>!q.sentOff&&q.teamId===p.teamId&&q.id!==p.id).map(q=>{const x=q.x-p.x,y=q.y-p.y,d=Math.hypot(x,y),align=(x*ax+y*ay)/Math.max(d,.1);return {q,d,align,score:align*(directional?12:5)-Math.abs(d-desired)/(kind==='pass'?8:22)-(q.position==='GK'&&kind==='through'?2:0)}}).filter(q=>q.align>(directional?.25:-.45)&&q.d>1.6&&q.d<65).sort((a,b)=>b.score-a.score||a.q.id-b.q.id);
  target=(preferredTarget&&!preferredTarget.sentOff&&kind!=='shot'&&pawns.includes(preferredTarget)&&preferredTarget.teamId===p.teamId&&preferredTarget.id!==p.id?preferredTarget:null)||candidates[0]?.q||(kind==='pass'&&!directional?pawns.filter(q=>!q.sentOff&&q.teamId===p.teamId&&q.id!==p.id&&q.position!=='GK'&&Math.hypot(q.x-p.x,q.y-p.y)<24).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]:null)||null;
  if(kind==='cross'&&!preferredTarget){
   const goal=p.side===0?W:0,power=clamp(charge||0,0,1),range=12+power*28;
   const boxTargets=pawns.filter(q=>!q.sentOff&&q.teamId===p.teamId&&q!==p&&q.position!=='GK'&&Math.abs(q.x-goal)<28&&Math.abs(q.y-H/2)<19).map(q=>{const x=q.x-p.x,y=q.y-p.y,d=Math.hypot(x,y),align=(x*ax+y*ay)/Math.max(.1,d);return {q,align,score:(directional?align*12:0)-Math.abs(d-range)*.12-Math.abs(q.x-goal)*.035}}).filter(v=>!directional||v.align>.25).sort((a,b)=>b.score-a.score||a.q.id-b.q.id);
   target=boxTargets[0]?.q||target;if(!target){tx=goal+(p.side===0?-12:12);ty=H/2;}
  }
  if(target){const lead=kind==='pass'?Math.min(.58,Math.hypot(target.x-p.x,target.y-p.y)/38):Math.min(.85,Math.hypot(target.x-p.x,target.y-p.y)/32);tx=target.x+(target.motionX||0)*lead;ty=target.y+(target.motionY||0)*lead;}
  if(kind==='through'){
   const power=Math.max(0,Math.min(1,charge||0)),dir=attackDir,enemies=pawns.filter(q=>!q.sentOff&&q.teamIndex!==p.teamIndex);
   const options=pawns.filter(q=>!q.sentOff&&q.teamId===p.teamId&&q.id!==p.id&&q.position!=='GK').flatMap(q=>{
    const progress=(q.x-p.x)*dir;if(progress<-3)return [];
    return [-4,0,4].map(offset=>{const x=Math.max(.8,Math.min(W-.8,q.x+dir*(5+power*9))),y=Math.max(.8,Math.min(H-.8,q.y+offset+(q.motionY||0)*.3)),dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy),align=(dx*ax+dy*ay)/Math.max(.1,d);const space=enemies.reduce((m,e)=>Math.min(m,Math.hypot(e.x-x,e.y-y)),12);const lane=enemies.reduce((m,e)=>{const t=((e.x-p.x)*dx+(e.y-p.y)*dy)/Math.max(.1,d*d);return t>.12&&t<.9?Math.min(m,Math.hypot(e.x-p.x-t*dx,e.y-p.y-t*dy)):m},8);return {q,x,y,align,d,score:align*10+space*.55+lane*.65-Math.abs(d-(13+power*24))*.13-Math.abs(offset)*.15};});
   }).filter(v=>v.align>(directional?.35:-.15)&&v.d<55&&(!preferredTarget||v.q===preferredTarget)).sort((a,b)=>b.score-a.score||a.q.id-b.q.id);
   if(options.length){target=options[0].q;tx=options[0].x;ty=options[0].y;}else{target=null;tx=p.x+ax*(12+power*22);ty=p.y+ay*(12+power*22);}
  }
  if(kind==='cross'&&target){tx=target.x+attackDir*Math.min(3,Math.max(0,(target.motionX||0)*attackDir*.3));ty=target.y+(target.motionY||0)*.35;}

 }
 // Preserve a deterministic legacy fallback for old snapshots without detailed stats.
 if(p.effectiveStats){
  const precision=kind==='shot'?profile.finish:kind==='pass'?profile.pass:profile.longPass;
  const distance=Math.hypot(tx-p.x,ty-p.y),spread=(1-precision)*(kind==='shot'? .85+distance*.047+Math.max(0,distance-25)*.025:kind==='pass'&&target?.id!=null?.08+distance*.007:.20+distance*.014);
  const angle=Math.atan2(ty-p.y,tx-p.x),error=(random()*2-1)*spread*(p.difficulty?.precisionScale??1);
  ty+=Math.cos(angle)*error;if(kind!=='shot')tx-=Math.sin(angle)*error;
 }
 tx=kind==='shot'?tx:clamp(tx,.3,W-.3);ty=clamp(ty,.3,H-.3);
 if(kind==='lob'&&!target){const range=8+clamp(charge||0,0,1)*42;tx=clamp(ball.x+ax*range,.3,W-.3);ty=clamp(ball.y+ay*range,.3,H-.3);}
 const x=tx-ball.x,y=ty-ball.y,d=Math.hypot(x,y);if(d<.1)return false;
 const power=clamp(charge||0,0,1),flight=kind==='cross'?(.7+power*.8+Math.min(d,45)*.009):kind==='lob'?(.55+power*1.15+Math.min(d,55)*.007):0;
 const groundPace=kind==='pass'?10+power*7+Math.min(d,32)*.20:kind==='through'?15+power*9:23+power*12;
 const arrival=flight?flight:clamp(d/groundPace,.20,2.2);
 const friction=flight?.22:kind==='pass'?.88:.62;
 const speed=kind==='shot'?(25+power*35)*(p.effectiveStats?.shotPower!=null ? .78+.44*profile.shot : 1):flight?clamp(d*friction/(1-Math.exp(-friction*arrival)),4,60):Math.min(60,Math.max(7,d*friction/(1-Math.exp(-friction*arrival))));
 // GQ03: shot elevation increases with charge; maximum power risks clearing the crossbar.
 const shotLift=kind==='shot'?(power<.20?.35+power*10.8:1.35+power*5.8+Math.max(0,power-.82)*18)*(finesse?1.10:1):0;
 const bend=finesse?(ty>=H/2?1:-1)*(p.side===0?1:-1)*(.22+.14*profile.finish):0;
 const launchAngle=Math.atan2(y,x)-bend*.5*Math.min(1.6,d/Math.max(1,speed*.8));
 triggerMotion(p,finesse?'finesse':kind,launchAngle,power,true);p.visualBallX=ball.x-p.x;p.visualBallY=ball.y-p.y;recordAction(ball,kind==='shot'?'shot':'pass',p,{power,kickKind:kind});
 if(kind!=='shot'){ball.pendingPass={team:p.teamIndex,playerId:p.id};ball.assistCandidate=null;if(target&&p.position!=='GK'&&(kind==='pass'||kind==='through'))p.passSupport={receiverId:target.id,remaining:1.8};}else{ball.pendingPass=null;p.passSupport=null;}
 ball.offsideIds=ball.restartKind==='throw'||ball.restartKind==='corner'||ball.restartKind==='goalKick'?[]:offsideCandidates(p,pawns,ball);ball.restartKind=null;ball.lastTouchTeam=p.teamIndex;ball.lastTouchPlayer=p.id;ball.ownerId=null;p.hasBall=false;ball.reboundRemaining=0;ball.dribbleOwner=null;ball.dribbleTimer=0;ball.curve=bend;ball.vx=Math.cos(launchAngle)*speed*(finesse?.86:1);ball.vy=Math.sin(launchAngle)*speed*(finesse?.86:1);ball.touchCooldown=kind==='shot'?.22:kind==='pass'?.055:.12;ball.kickKind=kind;ball.targetId=target?.id??null;ball.z=0;ball.vz=kind==='shot'?shotLift:flight?9*flight:0;ball.landingX=target||flight?tx:null;ball.landingY=target||flight?ty:null;
 return true;
}
/* D08-06: control selection is independent of career roster and ball ownership. */
function aerialFinish(ball,p,pawns,keys,power=.5){
 if(!p||p.sentOff||p.position==='GK'||ball.ownerId!=null||ball.ruleEvent||ball.z<.45||ball.z>2.7||ball.vz>.35||p.slideRemaining>0||p.slideRecovery>0||Math.hypot(p.x-ball.x,p.y-ball.y)>1.25+attributeSkill(p,['finishing','strength'])*.40)return false;
 if((ball.offsideIds||[]).includes(p.id)){ball.ruleEvent={kind:'offside',team:1-p.teamIndex,x:p.x,y:p.y};return true}
 const header=ball.z>=1.35,pass=ball.pendingPass,kind=header?'header':'volley',goal=p.side===0?W+1:-1,aim=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')),dx=goal-ball.x,dy=H/2+aim*2.5-ball.y,d=Math.hypot(dx,dy);if(d<.1)return false;
 if(pass&&pass.team===p.teamIndex&&pass.playerId!==p.id){recordAction(ball,'passComplete',{id:pass.playerId,teamIndex:p.teamIndex},{receiverId:p.id});ball.assistCandidate={...pass,receiverId:p.id}}else ball.assistCandidate=null;
 const skill=attributeSkill(p,header?['finishing','strength']:['finishing','shotPower']),speed=(header?19+skill*10:29+skill*16)*(.8+.4*Math.max(0,Math.min(1,power)));recordAction(ball,'shot',p,{power,kickKind:kind});triggerMotion(p,kind,Math.atan2(dy,dx),power,true);Object.assign(ball,{ownerId:null,lastTouchTeam:p.teamIndex,lastTouchPlayer:p.id,kickKind:'shot',curve:0,targetId:null,pendingPass:null,offsideIds:[],landingX:null,landingY:null,vx:dx/d*speed,vy:dy/d*speed,vz:header?-.8:1,touchCooldown:.2});return true;
}
// GQ06: skill classification uses the shortest turn from the player's facing.
function skillDirection(p,keys,doubleTap=false){
 const dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')),directional=!!Math.hypot(dx,dy),facing=p.facing||0;
 const angle=directional?Math.atan2(dy,dx):facing;
 const turn=Math.abs(Math.atan2(Math.sin(angle-facing),Math.cos(angle-facing)));
 return {angle,action:doubleTap?(directional&&turn>.45?'feint':'stepover'):directional?(turn>1.0?'cut':'feint'):'stepover'};
}
function feintDribble(ball,p,keys,doubleTap=false){
 if(!p||p.sentOff||ball.ownerId!==p.id||p.feintCooldown>0||p.fitness<5||p.slideRemaining>0||p.slideRecovery>0)return false;
 const {angle,action}=skillDirection(p,keys,doubleTap),skill=actionProfile(p).control;
 p.feintCooldown=.78-.25*skill;p.fitness=Math.max(0,p.fitness-(.85-.35*skill));
 p.skillRemaining=.14+skill*.06;p.skillAngle=angle;
 triggerMotion(p,action,angle);
 const speed=movementSpeed(p,false,true)*(action==='stepover'?.56:.84);
 p.motionX=Math.cos(angle)*speed;p.motionY=Math.sin(angle)*speed;return true;
}
function oneTwoPass(ball,p,pawns,keys){if(!p||!p.own||p.position==='GK'||ball.ownerId!==p.id)return false;if(!kickBall(ball,p,pawns,'pass',.45,keys))return false;if(ball.targetId!=null){p.oneTwo={receiverId:ball.targetId,remaining:3.2};}return true;}
function chooseControl(pawns,ball,current,manual=false,assist=false,autoLoose=false){
 const own=pawns.filter(p=>p.own&&!p.sentOff);
 const owner=own.find(p=>p.id===ball.ownerId);
 if(owner)return owner;
 if(!manual){
  const field=own.filter(p=>p.position!=='GK');
  const valid=field.includes(current);
  const fallback=field[0]||own[0]||null;
  if(!assist)return own.includes(current)?current:fallback;
  if(ball.ownerId==null&&ball.pendingPass&&own.some(p=>p.id===ball.pendingPass.playerId)){
   const target=field.find(p=>p.id===ball.targetId);if(target)return target;
  }
  if(!valid||autoLoose){
   const next=defensiveControl(pawns,ball,current);
   if(!valid)return field.includes(next)?next:fallback;
   const tx=ball.ownerId==null?(ball.landingX??ball.x+(ball.vx||0)*.18):ball.x;
   const ty=ball.ownerId==null?(ball.landingY??ball.y+(ball.vy||0)*.18):ball.y;
   const d=p=>Math.hypot(p.x-tx,p.y-ty);
   const enemyOwner=ball.ownerId!=null&&pawns.some(p=>p.id===ball.ownerId&&!p.own);
   if(next&&next!==current&&(enemyOwner||(ball.ownerId==null&&!ball.pendingPass&&ball.kickKind!=='shot'))&&d(current)>7&&d(current)-d(next)>4)return next;
  }
  return valid?current:fallback;
 }
 const targetX=ball.landingX??ball.x+(ball.vx||0)*.18,targetY=ball.landingY??ball.y+(ball.vy||0)*.18;
 const ranked=own.slice().sort((a,b)=>Math.hypot(a.x-targetX,a.y-targetY)-Math.hypot(b.x-targetX,b.y-targetY)||a.id-b.id);
 return ranked.find(p=>p!==current&&p.position!=='GK')||ranked.find(p=>p!==current)||current;
}
/* S07-01: stable defensive selection, favoring the current player in close contests. */
function defensiveControl(pawns,ball,current){
 const tx=ball.ownerId==null?(ball.landingX??ball.x+(ball.vx||0)*.18):ball.x;
 const ty=ball.ownerId==null?(ball.landingY??ball.y+(ball.vy||0)*.18):ball.y;
 const candidates=pawns.filter(p=>p.own&&!p.sentOff&&p.position!=='GK');
 const distance=p=>{const d=Math.hypot(p.x-tx,p.y-ty),pace=attributeSkill(p,['sprint','acceleration']);return d/(.85+.3*pace)* (1+.25*(1-Math.max(0,Math.min(100,p.fitness??100))/100));};
 const best=candidates.reduce((a,p)=>!a||distance(p)<distance(a)||(distance(p)===distance(a)&&p.id<a.id)?p:a,null);
 return candidates.includes(current)&&(!best||distance(current)<=distance(best)+2)?current:best||current;
}
/* D09-05: role-aware team shape and deterministic opponent decisions. */
function tacticalRole(p){
 const pos=String(p.position||'').toUpperCase();
 if(/^(CB|LB|RB|LWB|RWB|SW|DF|LCB|RCB)$/.test(pos))return 'defense';
 if(/^(ST|CF|LW|RW|LF|RF|FW|LS|RS)$/.test(pos))return 'attack';
 return 'midfield';
}
const DEFAULT_TACTICS=Object.freeze({mentality:'balanced',width:50,line:50,tempo:50,passing:50,pressure:50});
function tacticalProfile(p){
 const t=p?.tactics||DEFAULT_TACTICS,d=p?.difficulty,scale=k=>{const v=d&&(k==='tempo'||k==='pressure')?d[k]:t[k];return Number.isFinite(v)?Math.max(0,Math.min(100,v))/100:.5;};
 return {mentality:t.mentality==='attack'?1:t.mentality==='defend'?-1:0,width:scale('width'),line:scale('line'),tempo:scale('tempo'),passing:scale('passing'),pressure:scale('pressure')};
}
function tacticalShape(p,ball,attack,t=tacticalProfile(p),role=tacticalRole(p)){
 const dir=p.side===0?1:-1;
 const shift=Math.max(-24,Math.min(24,(ball.x-W/2)*(attack?.52:.39)));
 const advance=(attack?(role==='attack'?9:role==='midfield'?8:5):(role==='defense'?2:0));
 const depth=(t.line-.5)*(role==='defense'?16:role==='midfield'?8:3)+t.mentality*(attack?5:3);
 return {x:Math.max(9,Math.min(W-9,p.baseX+shift+dir*(advance+depth))),y:H/2+(p.baseY-H/2)*(.75+t.width*.5)+Math.max(-8,Math.min(8,(ball.y-H/2)*(attack?.15:.24))),pressCount:p.difficulty?.pressCount??(t.pressure<.3?1:t.pressure>.7?3:2)};
}
function planAIAction(owner,pawns,transition=false){
 const dir=owner.side===0?1:-1,goalX=dir>0?W:0,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const tactics=tacticalProfile(owner),opponents=pawns.filter(p=>!p.sentOff&&p.teamIndex!==owner.teamIndex);
 const nearest=point=>Math.sqrt(opponents.reduce((d,p)=>Math.min(d,(p.x-point.x)**2+(p.y-point.y)**2),1600));
 const pressure=nearest(owner),goalDistance=Math.hypot(goalX-owner.x,H/2-owner.y),level=owner.difficulty?.level??4;
 const offside=new Set(offsideCandidates(owner,pawns,owner));
 const laneClear=target=>{
  const dx=target.x-owner.x,dy=target.y-owner.y,len=dx*dx+dy*dy;
  if(len<1)return 0;
  return opponents.reduce((min,p)=>{
   const t=((p.x-owner.x)*dx+(p.y-owner.y)*dy)/len;
   return t>.12&&t<.88?Math.min(min,Math.hypot(p.x-owner.x-t*dx,p.y-owner.y-t*dy)):min;
  },8);
 };
 const candidates=pawns.filter(p=>!p.sentOff&&p.teamIndex===owner.teamIndex&&p.id!==owner.id&&p.position!=='GK').map(p=>{
  const d=dist(owner,p),progress=(p.x-owner.x)*dir;if(d<3.5||d>40||offside.has(p.id))return null;const predicted={x:p.x+(p.motionX||0)*.25,y:p.y+(p.motionY||0)*.25};const space=Math.min(nearest(p),nearest(predicted)+1);if(space<=1.5)return null;const lane=Math.min(laneClear(p),laneClear(predicted)+.5);
  return {p,d,progress,space,lane,score:progress*(.10+.14*tactics.passing+(transition?.14:0))+Math.min(space,10)*.68+Math.min(lane,6)*.85-Math.abs(d-(8+16*tactics.passing))*.15};
 }).filter(c=>c&&c.lane>1.25).sort((a,b)=>b.score-a.score||a.p.id-b.p.id);
 const best=candidates[0],shotLane=Math.max(...[-2,0,2].map(offset=>laneClear({x:goalX,y:H/2+offset}))),finish=actionProfile(owner).finish;
 const wideAttack=Math.abs(owner.y-H/2)>19&&Math.abs(goalX-owner.x)<30;
 const crossTarget=wideAttack?pawns.filter(p=>!p.sentOff&&p.teamIndex===owner.teamIndex&&p.id!==owner.id&&p.position!=='GK'&&!offside.has(p.id)&&Math.abs(goalX-p.x)<24&&Math.abs(p.y-H/2)<13&&dist(owner,p)>9&&dist(owner,p)<42).map(p=>({p,space:nearest(p)})).filter(c=>c.space>2.2).sort((a,b)=>b.space-a.space||a.p.id-b.p.id)[0]:null;
 if(crossTarget)return {kind:'cross',target:crossTarget.p,power:Math.min(.85,.35+dist(owner,crossTarget.p)/65)};
 const shotRange=(owner.difficulty?.shotRange??25)+level*.35+finish*3+3;
 if(goalDistance<shotRange&&Math.abs(owner.y-H/2)<17&&shotLane>Math.max(.65,(owner.difficulty?.shotLane??1.4)*.78))return {kind:'shot',target:null,power:Math.min(.74,.32+goalDistance/65)};
 if(best&&(pressure<6.2||(transition&&best.progress>6&&best.lane>1.6)||(best.progress>7&&best.space>2.8&&best.score>6.5))){const through=best.progress>(transition?7:10)&&best.space>3.8;return {kind:through?'through':'pass',target:best.p,power:Math.min(.85,.18+best.d/55)};}
 const switchTarget=candidates.find(c=>Math.abs(c.p.y-owner.y)>22&&c.d>24&&c.space>5&&c.progress>=-4);
 if(switchTarget&&(tactics.passing>=.55||pressure<5))return {kind:'lob',target:switchTarget.p,power:Math.min(.95,.4+switchTarget.d/90)};
 return {kind:null,target:null};
}
function reboundPoint(p,ball){
 const speed=Math.hypot(ball.vx||0,ball.vy||0),pace=movementSpeed(p,true,false),drag=ballDrag(ball);
 let best={x:ball.x,y:ball.y};
 for(let t=.08;t<=1.601;t+=.08){
  const travel=(1-Math.exp(-drag*t))/drag,x=Math.max(1.5,Math.min(W-1.5,ball.x+ball.vx*travel)),y=Math.max(1.5,Math.min(H-1.5,ball.y+ball.vy*travel));
  const z=Math.max(0,(ball.z||0)+(ball.vz||0)*t-9*t*t);
  best={x,y};
  if(z<.6&&Math.hypot(x-p.x,y-p.y)<=pace*t+.7)break;
  if(speed<.5)break;
 }
 return best;
}
function stepTeams(pawns,ball,selected,dt,clock){
 dt=Math.max(0,Math.min(.05,Number(dt)||0));if(!dt)return false;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const owner=pawns.find(p=>!p.sentOff&&p.id===ball.ownerId),target=pawns.find(p=>!p.sentOff&&p.id===ball.targetId);
 const possession=owner?.teamIndex??target?.teamIndex??(ball.pendingPass&&ball.kickKind!=='shot'?ball.pendingPass.team:undefined);
 const shapeState=ball.aiShapeState||(ball.aiShapeState={x:ball.x,y:ball.y,teams:[.5,.5]});
 const blend=1-Math.exp(-dt*4.5);shapeState.x+=(ball.x-shapeState.x)*blend;shapeState.y+=(ball.y-shapeState.y)*blend;
 for(let i=0;i<2;i++){const desired=possession==null?.5:possession===i?1:0;shapeState.teams[i]+=(desired-shapeState.teams[i])*blend;}
 const transition=possession!=null&&ball.aiLastPossession!=null&&ball.aiLastPossession!==possession;if(transition)ball.aiTransitionRemaining=1.8;ball.aiTransitionRemaining=Math.max(0,(ball.aiTransitionRemaining||0)-dt);if(possession!=null)ball.aiLastPossession=possession;
 const ranked=[[],[]];for(const p of pawns){if(p.sentOff||p.position==='GK'||p===selected||p===target)continue;ranked[p.teamIndex]?.push({p,d:dist(p,ball)});}for(const team of ranked)team.sort((a,b)=>a.d-b.d||a.p.id-b.p.id);
 // PL03: assign one rebound chaser per side, with a second player covering the danger zone.
 ball.reboundRemaining=owner?0:Math.max(0,(ball.reboundRemaining||0)-dt);
 const loose=!owner&&!target,rebound=loose&&ball.reboundRemaining>0;
 const intercepts=new Map(),previousChasers=shapeState.looseChasers||[];
 const nearestLoose=ranked.map((team,i)=>{
  if(!loose)return null;
  if(!rebound)return team[0]?.p||null;
  const choices=team.filter(({p})=>!p.sentOff).map(({p})=>{const q=reboundPoint(p,ball);intercepts.set(p.id,q);return {p,cost:dist(p,q)/Math.max(1,movementSpeed(p,true,false))-(previousChasers[i]===p.id?.16:0)};}).sort((a,b)=>a.cost-b.cost||a.p.id-b.p.id);
  return choices[0]?.p||null;
 });shapeState.looseChasers=nearestLoose.map(p=>p?.id??null);
 const reboundCover=rebound?ranked.map((team,i)=>team.find(({p})=>p!==nearestLoose[i]&&!p.sentOff&&tacticalRole(p)===(i===ball.reboundTeam?'defense':'attack'))?.p||null):[null,null];
 const previousPress=shapeState.press||[[],[]];
 const pressed=ranked.map((team,i)=>{if(possession==null||possession===i)return [];const shape=tacticalShape(pawns.find(p=>p.teamIndex===i)||{side:i,baseX:W/2,baseY:H/2},ball,false);const manualNear=selected?.teamIndex===i&&dist(selected,ball)<7;return [...team].sort((a,b)=>(a.d-(previousPress[i][0]===a.p.id?3:0))-(b.d-(previousPress[i][0]===b.p.id?3:0))||a.p.id-b.p.id).slice(0,Math.max(0,Math.min(2,shape.pressCount)-(manualNear?1:0))).map(x=>x.p)});shapeState.press=pressed.map(t=>t.map(p=>p.id));
 // IG05: retain forward-run assignments and choose one ball-side overlapping fullback.
 const priorRuns=shapeState.runs||[[],[]],reference=owner||target;
 const runners=ranked.map((team,i)=>{if(i!==possession||!reference)return [];const dir=reference.side===0?1:-1;return team.filter(({p,d})=>tacticalRole(p)==='attack'&&p!==owner&&d<46&&(p.x-reference.x)*dir>-19).sort((a,b)=>(a.d-(priorRuns[i].includes(a.p.id)?7:0))-(b.d-(priorRuns[i].includes(b.p.id)?7:0))||a.p.id-b.p.id).slice(0,2).map(x=>x.p)});shapeState.runs=runners.map(t=>t.map(p=>p.id));
 const overlap=ranked.map((team,i)=>{if(i!==possession||!reference||Math.abs(reference.y-H/2)<9)return null;const dir=reference.side===0?1:-1;if((reference.x-W/2)*dir<-8)return null;return team.filter(({p,d})=>p!==owner&&/^(LB|RB|LWB|RWB)$/.test(p.position)&&(p.baseY-H/2)*(reference.y-H/2)>0&&d<38).sort((a,b)=>a.d-b.d||a.p.id-b.p.id)[0]?.p||null});
 const priorSupport=shapeState.support||[[],[]];
 const support=ranked.map((team,i)=>team.filter(({p})=>tacticalRole(p)==='midfield'&&p!==owner).sort((a,b)=>(a.d-(priorSupport[i].includes(a.p.id)?5:0))-(b.d-(priorSupport[i].includes(b.p.id)?5:0))||a.p.id-b.p.id).slice(0,2).map(x=>x.p));shapeState.support=support.map(team=>team.map(p=>p.id));
 const opponents=[pawns.filter(p=>p.teamIndex===1&&!p.sentOff),pawns.filter(p=>p.teamIndex===0&&!p.sentOff)];
 // IG04: assign each defender a distinct threat, retaining close previous assignments.
 const previousMarks=shapeState.marks||{},marks=new Map();
 const markKey=possession+':'+(owner?.id??target?.id??'-')+':'+(selected?.id??'-')+':'+pressed.map(t=>t.map(p=>p.id).join(',')).join('/')+':'+pawns.filter(p=>!p.sentOff).map(p=>p.id).join(',');
 shapeState.markAge=(shapeState.markAge||0)+dt;
 const refreshMarks=shapeState.markKey!==markKey||shapeState.markAge>=.10;
 if(!refreshMarks){const byId=new Map(pawns.filter(p=>!p.sentOff).map(p=>[String(p.id),p]));for(const [id,qid] of Object.entries(previousMarks)){const p=byId.get(id),q=byId.get(String(qid));if(p&&q&&p.teamIndex!==q.teamIndex)marks.set(p.id,q);}}
 else{shapeState.markKey=markKey;shapeState.markAge=0;
 for(let i=0;i<2;i++){if(possession==null||possession===i)continue;const defenders=pawns.filter(p=>!p.sentOff&&p.teamIndex===i&&p!==selected&&p.position!=='GK'&&tacticalRole(p)==='defense'&&!pressed[i].includes(p));const used=new Set();const pairs=[];for(const p of defenders){const dir=p.side===0?1:-1;for(const q of opponents[i]){if(q===owner||q.position==='GK'||(q.x-ball.x)*dir>13)continue;const distance=dist(p,q);if(distance>29)continue;const cost=distance+Math.abs(p.baseY-q.y)*.22+Math.max(0,(q.x-ball.x)*dir)*.45-(previousMarks[p.id]===q.id?4:0);pairs.push({p,q,cost})}}pairs.sort((a,b)=>a.cost-b.cost||a.p.id-b.p.id||a.q.id-b.q.id);for(const {p,q} of pairs){if(marks.has(p.id)||used.has(q.id))continue;marks.set(p.id,q);used.add(q.id)}}shapeState.marks=Object.fromEntries([...marks].map(([id,q])=>[id,q.id]));}
 const lines=opponents.map(team=>{let high=-Infinity,second=-Infinity,low=Infinity,secondLow=Infinity;for(const p of team){if(p.x>high){second=high;high=p.x}else if(p.x>second)second=p.x;if(p.x<low){secondLow=low;low=p.x}else if(p.x<secondLow)secondLow=p.x}return [second,-secondLow]});
 let changed=false;
 for(const p of pawns){
  p.aiCooldown=Math.max(0,(p.aiCooldown||0)-dt);
  if(p.oneTwo){p.oneTwo.remaining-=dt;if(p.oneTwo.remaining<=0||possession!==p.teamIndex||!pawns.some(q=>q.id===p.oneTwo.receiverId&&!q.sentOff))p.oneTwo=null;}
  if(p.passSupport){p.passSupport.remaining-=dt;if(p.passSupport.remaining<=0||possession!==p.teamIndex||!pawns.some(q=>q.id===p.passSupport.receiverId&&!q.sentOff))p.passSupport=null;}
  if(p===selected||p.position==='GK'||p.sentOff)continue;
  const dir=p.side===0?1:-1,attack=possession===p.teamIndex,role=tacticalRole(p),phase=(clock||0)*.65+p.id*.73;
  const tactics=tacticalProfile(p),shapeBall={x:shapeState.x,y:shapeState.y},attackingShape=tacticalShape(p,shapeBall,true,tactics,role),defendingShape=tacticalShape(p,shapeBall,false,tactics,role),mix=shapeState.teams[p.teamIndex]??.5,shape={x:defendingShape.x+(attackingShape.x-defendingShape.x)*mix,y:defendingShape.y+(attackingShape.y-defendingShape.y)*mix},wide=Math.abs(p.baseY-H/2)>15;
  let tx=shape.x,ty=shape.y;
  // IG03: small positional adjustments, not independent wandering.
  tx+=Math.sin(phase)*.18;ty+=Math.cos(phase*.8)*.24;
  if(owner===p){
   let ahead=null,aheadDistance=10;for(const q of pawns){if(q.teamIndex===p.teamIndex||(q.x-p.x)*dir<=0||Math.abs(q.y-p.y)>=6)continue;const distance=dist(p,q);if(distance<aheadDistance){ahead=q;aheadDistance=distance}}
   tx=p.x+dir*(ahead&&aheadDistance<4?5:12);ty=ahead?p.y+(ahead.y>=p.y?-5:5):H/2+(p.y-H/2)*.55;
  }else if(p===target&&!owner){
   const receive=receptionPoint(p,ball);tx=receive.x;ty=receive.y;
  }else if(loose&&nearestLoose[p.teamIndex]===p){const point=intercepts.get(p.id);tx=point?.x??ball.x+(ball.vx||0)*.18;ty=point?.y??ball.y+(ball.vy||0)*.18;
  }else if(rebound&&reboundCover[p.teamIndex]===p){const defender=p.teamIndex===ball.reboundTeam;tx=ball.x+dir*(defender?-5:3);ty=clamp(ball.y+(p.baseY<ball.y?-5:5),5,H-5);
  }else if(!attack&&pressed[p.teamIndex].includes(p)&&(pressed[p.teamIndex][0]===p||!p.difficulty||dist(p,ball)<=p.difficulty.pressRadius+5)){
   if(pressed[p.teamIndex][0]===p){tx=ball.x+(owner?.motionX??ball.vx??0)*.22-dir*1.2;ty=ball.y+(owner?.motionY??ball.vy??0)*.22}
   else{const outlet=opponents[p.teamIndex].filter(q=>q!==owner&&q.position!=='GK'&&dist(q,ball)<24).sort((a,b)=>dist(a,p)-dist(b,p)||a.id-b.id)[0];tx=outlet?ball.x*.55+outlet.x*.45-dir*2:ball.x-dir*6;ty=clamp(outlet?ball.y*.55+outlet.y*.45:ball.y+(p.baseY<H/2?-7:7),5,H-5)}
  }else if(p.oneTwo&&attack&&p.own){
   const partner=pawns.find(q=>q.id===p.oneTwo.receiverId),line=lines[p.teamIndex][p.side];
   const limit=Math.max(dir*W/2,dir*ball.x,Number.isFinite(line)?line:dir*ball.x)-1;
   tx=dir*Math.min(dir*p.x+12,Math.max(dir*ball.x,limit));ty=clamp((partner?.y??ball.y)+(p.baseY<H/2?-9:9),4,H-4);
  }else if(p.passSupport&&attack&&role!=='defense'){
   const partner=pawns.find(q=>q.id===p.passSupport.receiverId),ref=owner||target||partner,flank=p.baseY===ref.y?(p.id%2?1:-1):Math.sign(p.baseY-ref.y);
   const line=lines[p.teamIndex][p.side],limit=Math.max(dir*W/2,dir*ball.x,Number.isFinite(line)?line:dir*ball.x)-1.8;
   tx=dir*Math.min(dir*ref.x+(role==='attack'?5:-5),limit);ty=clamp(ref.y+flank*8,5,H-5);
  }else if(attack&&role==='defense'){
   const depth=dir*(ball.x-W/2),fullback=/^(LB|RB|LWB|RWB)$/.test(p.position),flank=p.baseY<H/2?-1:1;
   const ownGoal=dir>0?0:W;
   if(fullback&&overlap[p.teamIndex]===p&&reference){const line=lines[p.teamIndex][p.side],limit=Math.max(dir*W/2,dir*reference.x,Number.isFinite(line)?line:dir*reference.x)-1.8;tx=dir*Math.min(dir*reference.x+7,Math.max(dir*reference.x-5,limit));ty=H/2+flank*(H/2-5);}
   else{tx=ownGoal+dir*clamp((tx-ownGoal)*dir,8,Math.max(8,(ball.x-ownGoal)*dir-19));}
  }else if(attack&&role!=='defense'){
   tx+=dir*(role==='attack'?4:2);
   if(wide)ty=H/2+(p.baseY-H/2)*(.85+tactics.width*.5)+(p.baseY<H/2?-3:3);
   const reference=owner||target;
   if(reference&&reference!==p){
    const owner=reference;
    const defenders=opponents[p.teamIndex],line=lines[p.teamIndex][p.side];
    const progress=dir*(p.x-owner.x),near=dist(p,owner);
    if(role==='attack'&&runners[p.teamIndex].includes(p)&&near<42&&progress>-16){
     const run=dir*owner.x+12+12*tactics.tempo;
     const limit=Math.max(dir*W/2,dir*owner.x,Number.isFinite(line)?line:dir*owner.x)-1.5;
     tx=dir*Math.min(Math.max(dir*tx,run),Math.max(dir*owner.x,limit));
     const slot=runners[p.teamIndex].indexOf(p),partner=runners[p.teamIndex][1-slot];const flank=partner?(p.baseY===partner.baseY?(slot===0?-1:1):Math.sign(p.baseY-partner.baseY)):(p.baseY<H/2?-1:1);
     const lane=clamp(owner.y+flank*(slot===0?12:19),5,H-5);ty=clamp(ty*(wide?.65:.35)+lane*(wide?.35:.65),5,H-5);
    }else if(role==='midfield'&&support[p.teamIndex].includes(p)){
     const slot=support[p.teamIndex].indexOf(p),flank=slot===0?(owner.y>H/2?-1:1):(owner.y>H/2?1:-1);
     const sx=owner.x+dir*(slot===0?7:-9),sy=owner.y+flank*(slot===0?11:14);
     tx=tx*.25+sx*.75;ty=clamp(ty*.22+sy*.78,5,H-5);
    }else if(role==='midfield'&&near<38){tx=tx*.65+(owner.x-dir*10)*.35;ty=clamp(ty*.85+(owner.y+(p.baseY<H/2?-15:15))*.15,5,H-5);}
    let marker=null,markerDistance=8;for(const q of defenders){const distance=dist(q,p);if(distance<markerDistance){marker=q;markerDistance=distance}}
    if(marker)ty+=(marker.y>=p.y?-1:1)*(3+3*tactics.width);
   }
  }else if(!attack&&role==='defense'){
   const ownGoal=dir>0?0:W,depth=(ball.x-ownGoal)*dir;const hold=depth<18?6:11;if(depth>28)tx+=dir*Math.min(10,(depth-28)*.30);const anchor=(tx-ownGoal)*dir,cover=depth-4;const lineDepth=depth<30?Math.min(anchor,cover):Math.max(Math.min(anchor,Math.max(cover,22)),Math.min(depth-13,18+depth*.22));tx=ownGoal+dir*clamp(lineDepth,hold,W-11);ty=clamp(ty,5,H-5);
   const mark=marks.get(p.id);if(mark){const weight=.42+.24*attributeSkill(p,['marking','positioning']);tx=tx*(1-weight)+(mark.x+(mark.motionX||0)*.18-dir*2.1)*weight;ty=ty*(1-weight)+(mark.y+(mark.motionY||0)*.18)*weight;}
  }else if(!attack&&role==='midfield'&&owner){const lanes=opponents[p.teamIndex].filter(q=>q!==owner&&q.position!=='GK'&&Math.abs(q.y-p.baseY)<16&&dist(q,owner)<30).sort((a,b)=>Math.abs(a.y-p.baseY)-Math.abs(b.y-p.baseY));const outlet=lanes[0];if(outlet){tx=tx*.55+(owner.x*.48+outlet.x*.52-dir*1.5)*.45;ty=ty*.55+(owner.y*.48+outlet.y*.52)*.45;}
  }
  if(!attack&&role==='attack'&&p!==target&&!pressed[p.teamIndex].includes(p)&&!(loose&&nearestLoose[p.teamIndex]===p)&&!(rebound&&reboundCover[p.teamIndex]===p)){tx-=dir*(5+3*(1-tactics.pressure));ty=ty*.80+(H/2+(p.baseY-H/2)*.75)*.20;}
  if(p!==owner&&p!==target&&!pressed[p.teamIndex].includes(p)&&!(loose&&nearestLoose[p.teamIndex]===p)){
   let spreadX=0,spreadY=0;for(const q of pawns){if(q===p||q.sentOff||q.teamIndex!==p.teamIndex||q.position==='GK')continue;const dx=p.x-q.x,dy=p.y-q.y,d2=dx*dx+dy*dy;if(d2>.0001&&d2<100){const d=Math.sqrt(d2),w=(10-d)*.48;spreadX+=dx/d*w;spreadY+=dy/d*w;}}
   tx+=clamp(spreadX,-3,3);ty+=clamp(spreadY,-4,4);
  }
  // Preserve connected lines around the possession point without overriding press or receiving runs.
  if(p!==owner&&p!==target&&!pressed[p.teamIndex].includes(p)&&!(loose&&nearestLoose[p.teamIndex]===p)&&!p.oneTwo&&!p.passSupport){
   const ref=owner||target;
   if(ref&&attack&&role==='midfield'){const progress=(tx-ref.x)*dir;tx=ref.x+dir*clamp(progress,-24,20);}
   if(ref&&!attack&&role==='midfield'){const progress=(tx-ref.x)*dir;tx=ref.x+dir*clamp(progress,-32,8);}
  }
  tx=clamp(tx,2,W-2);ty=clamp(ty,2,H-2);
  let vx=tx-p.x,vy=ty-p.y,d=Math.hypot(vx,vy);
  if(d>.25){vx/=d;vy/=d}else{vx=0;vy=0;d=0}
  for(const q of pawns){if(q===p||q.sentOff)continue;const dx=p.x-q.x,dy=p.y-q.y;if(Math.abs(dx)>=2.8||Math.abs(dy)>=2.8)continue;const len=Math.hypot(dx,dy);if(len>.001&&len<2.8){const repel=(2.8-len)/2.8*1.5;vx+=dx/len*repel;vy+=dy/len*repel}}
  if(!owner&&(p===target||nearestLoose[p.teamIndex]===p)&&Math.hypot(p.x-ball.x,p.y-ball.y)<3.2){const aim=p===target?receptionPoint(p,ball):ball;vx=aim.x-p.x;vy=aim.y-p.y;d=Math.hypot(vx,vy);if(d>.08){vx/=d;vy/=d}else{vx=0;vy=0;d=0}}
  const norm=Math.max(1,Math.hypot(vx,vy)),speed=movementSpeed(p,false,owner===p);
  const pressing=!attack&&pressed[p.teamIndex].includes(p),intensity=attack?tactics.tempo:pressing?tactics.pressure:.5;
  const pursuit=p===target&&!owner?1.25:attack&&overlap[p.teamIndex]===p?1.28:attack&&runners[p.teamIndex].includes(p)?1.26:!attack&&marks.has(p.id)?1.15:attack&&support[p.teamIndex].includes(p)?1.20:pressing&&pressed[p.teamIndex][0]===p?1.26:loose&&nearestLoose[p.teamIndex]===p?(rebound?1.45:1.12):attack&&role==='attack'?1.18:1;
  const transitionBoost=ball.aiTransitionRemaining>0?(!attack&&role!=='attack'?1.30:attack&&runners[p.teamIndex].includes(p)?1.23:role==='midfield'||pressing?1.18:1.08):1;
  const urgent=rebound&&(nearestLoose[p.teamIndex]===p||reboundCover[p.teamIndex]===p)||owner===p&&d>4||attack&&!!(p.oneTwo||p.passSupport)&&role!=='defense'||p===target||pressing||loose&&nearestLoose[p.teamIndex]===p||attack&&(runners[p.teamIndex].includes(p)||overlap[p.teamIndex]===p)||ball.aiTransitionRemaining>0&&!attack&&role!=='attack';
  const targetSpeed=Math.min(movementSpeed(p,urgent,owner===p),speed*(.88+.3*intensity)*pursuit*transitionBoost*(owner===p?1.16:attack&&(p.oneTwo||p.passSupport)&&role!=='defense'?1.20:1),Math.max(0,d*5.5));
  if(steerPlayer(p,vx/norm*targetSpeed,vy/norm*targetSpeed,dt,15+12*attributeSkill(p,['acceleration'])+(ball.aiTransitionRemaining>0?5:0))){changed=true;p.fitness=clamp(p.fitness-dt*(.035+.11*intensity)*(1.25-.5*attributeSkill(p,['stamina'])),0,100)}
 }
 if(owner&&(!owner.own||selected===null)&&owner!==selected&&owner.position!=='GK'&&!owner.aiCooldown){
  const action=planAIAction(owner,pawns,ball.aiTransitionRemaining>0);
  if(action.kind){
   if(action.target)owner.facing=Math.atan2(action.target.y-owner.y,action.target.x-owner.x);
   else owner.facing=Math.atan2(H/2-owner.y,(owner.side===0?W:0)-owner.x);
   if(kickBall(ball,owner,pawns,action.kind,action.power??.55,new Set(),action.target))changed=true;
   owner.aiCooldown=(owner.difficulty?.decisionDelay??(1.5-.7*tacticalProfile(owner).tempo))*(ball.aiTransitionRemaining>0?.40:.52);
  }else owner.aiCooldown=owner.difficulty?Math.max(.18,owner.difficulty.decisionDelay*.35):.32;
 }
 return changed;
}
/* D09-04: bounded body separation and deliberate defensive challenge. */
// PL04: compliant body contact, bounded correction per player and no rebound impulse.
function resolveContacts(pawns,dt){
 dt=Math.max(0,Math.min(.05,Number(dt)||0));if(!dt)return false;
 let changed=false;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),corrections=new Map();
 for(const p of pawns){p.contactLean=(p.contactLean||0)*Math.exp(-dt*10);corrections.set(p,{x:0,y:0});}
 for(let i=0;i<pawns.length;i++)for(let j=i+1;j<pawns.length;j++){
  const a=pawns[i],b=pawns[j];if(a.sentOff||b.sentOff)continue;
  const allied=a.teamIndex===b.teamIndex,radius=allied?1.50:1.72;
  let dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)>=radius||Math.abs(dy)>=radius||dx*dx+dy*dy>=radius*radius)continue;let d=Math.hypot(dx,dy);
  const overlap=radius-d;if(d<.0001){dx=a.id<b.id?1:-1;dy=0;d=1;}
  const nx=dx/d,ny=dy/d,weight=p=>.65+Math.min(1.15,attributeSkill(p,['strength']))*.95;
  const wa=weight(a),wb=weight(b),sa=wb/(wa+wb),sb=wa/(wa+wb);
  const push=Math.min(overlap*(1-Math.exp(-dt*12)),dt*4.5);
  const ca=corrections.get(a),cb=corrections.get(b);ca.x-=nx*push*sa;ca.y-=ny*push*sa;cb.x+=nx*push*sb;cb.y+=ny*push*sb;
  const closing=((a.motionX||0)-(b.motionX||0))*nx+((a.motionY||0)-(b.motionY||0))*ny;
  if(closing>0){
   const impulse=Math.min(closing,closing*(1-Math.exp(-dt*(allied?9:16))));
   a.motionX=(a.motionX||0)-nx*impulse*sa;a.motionY=(a.motionY||0)-ny*impulse*sa;b.motionX=(b.motionX||0)+nx*impulse*sb;b.motionY=(b.motionY||0)+ny*impulse*sb;
   if(!allied){a.contactLean=clamp(a.contactLean-nx*impulse*sa*.18,-1,1);b.contactLean=clamp(b.contactLean+nx*impulse*sb*.18,-1,1);}
  }
  changed=true;
 }
 for(const [p,q] of corrections){const d=Math.hypot(q.x,q.y),factor=d?Math.min(1,dt*4.5/d):0;p.x=clamp(p.x+q.x*factor,1.5,W-1.5);p.y=clamp(p.y+q.y*factor,1.5,H-1.5);}
 return changed;
}
function rearTackle(rival,carrier){return (rival.x-carrier.x)*Math.cos(carrier.facing||0)+(rival.y-carrier.y)*Math.sin(carrier.facing||0)<-.5;}
// GQ02: a slide is a timed movement, not a single teleport/contact check.
function beginSlide(p,ball,keys){
 if(!p||p.sentOff||p.position==='GK'||p.tackleCooldown>0||p.slideRemaining>0||ball.ownerId===p.id)return false;
 const dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
 const angle=Math.hypot(dx,dy)?Math.atan2(dy,dx):Math.atan2(ball.y-p.y,ball.x-p.x);
 p.slideRemaining=.38;p.slideRecovery=.22;p.slideAngle=angle;p.slideContact=false;p.tackleCooldown=1.15;p.facing=angle;triggerMotion(p,'slide',angle);return true;
}
function advanceSlide(p,dt){
 if(p.slideRemaining>0){
  const step=Math.min(dt,p.slideRemaining),speed=3+10*p.slideRemaining/.38;
  p.motionX=Math.cos(p.slideAngle)*speed;p.motionY=Math.sin(p.slideAngle)*speed;
  p.x=Math.max(1.5,Math.min(W-1.5,p.x+p.motionX*step));p.y=Math.max(1.5,Math.min(H-1.5,p.y+p.motionY*step));p.moving=true;p.slideRemaining=Math.max(0,p.slideRemaining-step);return true;
 }
 if(p.slideRecovery>0){p.slideRecovery=Math.max(0,p.slideRecovery-dt);p.motionX=0;p.motionY=0;p.moving=false;return true}
 return false;
}
function stepDefense(pawns,ball,selected,dt,manual=false,random=Math.random){
 dt=Math.max(0,Math.min(.05,Number(dt)||0));if(!dt)return false;
 ball.challengeCooldown=Math.max(0,(ball.challengeCooldown||0)-dt);
 for(const p of pawns){p.tackleCooldown=Math.max(0,(p.tackleCooldown||0)-dt);advanceSlide(p,dt);}
 const carrier=pawns.find(p=>!p.sentOff&&p.id===ball.ownerId);
 if(!carrier||carrier.position==='GK'||ball.challengeCooldown||ball.z>.4)return false;
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const eligible=p=>p&&!p.sentOff&&p.teamIndex!==carrier.teamIndex&&p.position!=='GK'&&!p.tackleCooldown;
 const activeSlide=selected&&!selected.sentOff&&selected.position!=='GK'&&selected.slideRemaining>0&&!selected.slideContact&&selected.teamIndex!==carrier.teamIndex;
 const sliding=manual==='slide'||!!activeSlide,standing=!sliding&&manual==='stand';
 if(activeSlide){if(dist(selected,ball)>1.65+actionProfile(selected).tackle*.35&&dist(selected,carrier)>1.95)return false;manual='slide';}
 let rival=activeSlide?selected:manual&&eligible(selected)?selected:null;
 if(manual&&!rival)return false;
 if(manual&&rival){
  if(standing&&dist(rival,ball)>4.05+actionProfile(rival).tackle*.95&&dist(rival,carrier)>2.8)return false;
  if(dist(rival,carrier)>(sliding?5.2:standing?5.6:4.3))return false;
  rival.tackleCooldown=sliding?1.15:standing?.20:.40;
  const angle=Math.atan2(ball.y-rival.y,ball.x-rival.x);
  if(!activeSlide)triggerMotion(rival,sliding?'slide':'tackle',angle);
  if(sliding&&dist(rival,ball)<1.65+actionProfile(rival).tackle*.35)rival.slideContact=true;
  const distance=dist(rival,ball),body=dist(rival,carrier),skill=Math.min(1,actionProfile(rival).tackle);
  const rear=(rival.x-carrier.x)*Math.cos(carrier.facing)+(rival.y-carrier.y)*Math.sin(carrier.facing)<-.5;
  if(!standing&&body<(sliding?2.15:2.5)&&distance>(sliding?1.85:1.7)&&(rear||distance>2.25)){
   const goal=carrier.side===0?W:0,penalty=Math.abs(carrier.x-goal)<16.5&&Math.abs(carrier.y-H/2)<20.16;
   const speed=Math.hypot(rival.motionX||0,rival.motionY||0);
   ball.ruleEvent={kind:penalty?'penalty':'freeKick',team:carrier.teamIndex,x:penalty?goal+(carrier.side===0?-11:11):carrier.x,y:penalty?H/2:carrier.y,offender:rival.id,card:rear&&(sliding||speed>7)?'red':rear||sliding||speed>4?'yellow':null};
   return false;
  }
  // QA04: a tackle may start outside contact range, but possession only changes at actual reach.
  const reach=sliding?1.65+.35*skill:standing?1.65+.50*skill:1.45+.40*skill;
  if(distance>reach){if(standing)rival.tackleCooldown=.045;return false;}
 }else{
  let nearest=1.75;for(const p of pawns){if(!eligible(p)||p===selected)continue;const distance=dist(p,ball),reach=1.35+actionProfile(p).tackle*.40;if(distance>=reach||dist(p,carrier)>=2.9)continue;if(distance<nearest||(distance===nearest&&rival&&p.id<rival.id)){nearest=distance;rival=p}}
  if(!rival)return false;
  rival.tackleCooldown=1.1;triggerMotion(rival,'tackle',Math.atan2(ball.y-rival.y,ball.x-rival.x));
 }
 if(rival.effectiveStats&&carrier.effectiveStats){
  const defender=actionProfile(rival),attack=actionProfile(carrier),distance=dist(rival,ball);
  const chance=Math.max(.2,Math.min(.95, .78+(sliding?.16:standing?.28:manual?.1:0)+(defender.tackle-attack.control)*.38+(defender.strength-attack.strength)*.13-distance*(standing?.065:.08)+(rival.difficulty?.challengeBias??0)));
  const cleanContact=standing&&dist(rival,carrier)<=2.8&&distance<=2.1&&!rearTackle(rival,carrier);const cleanSlide=sliding&&distance<=1.65&&!rearTackle(rival,carrier);const success=cleanContact?Math.max(chance,.97):cleanSlide?Math.max(chance,.92):chance;
  if(random()>=success){ball.challengeCooldown=standing?.12:.25;return false}
 }
 if(sliding){rival.slideRemaining=0;rival.slideRecovery=.18;rival.slideContact=true;}rival.receiveRemaining=.18;recordAction(ball,'tackle',rival);rival.facing=Math.atan2(ball.y-rival.y,ball.x-rival.x);rival.hasBall=true;carrier.hasBall=false;rival.oneTwo=null;carrier.oneTwo=null;ball.pendingPass=null;ball.assistCandidate=null;ball.offsideIds=[];ball.restartKind=null;Object.assign(ball,{lastTouchTeam:rival.teamIndex,lastTouchPlayer:rival.id,ownerId:rival.id,vx:(ball.vx||0)*.25,vy:(ball.vy||0)*.25,z:0,vz:0,targetId:null,kickKind:null,landingX:null,landingY:null,touchCooldown:0,challengeCooldown:.45,dribbleOwner:null,dribbleTimer:0,reboundRemaining:0});
 return true;
}
/* D08-08: goalkeeper positioning, interception and distribution. */
/* D09-06: predictive goalkeeper reaction, saves and second balls. */
function keeperIntercept(ball,goalX){
 if(ball.kickKind==='shot'&&(ball.curve||ball.z>0||ball.vz>0)){let x=ball.x,y=ball.y,z=ball.z||0,vz=ball.vz||0,vx=ball.vx,vy=ball.vy;const dt=1/60,angle=(ball.curve||0)*dt,ca=Math.cos(angle),sa=Math.sin(angle);for(let i=1;i<=180;i++){const ox=x,oy=y,oz=z,airborne=z>0||vz>0,friction=airborne?.22:.32,drag=Math.exp(-friction*dt),travel=(1-drag)/friction,nx=vx*ca-vy*sa;vy=vx*sa+vy*ca;vx=nx;x+=vx*travel;y+=vy*travel;vx*=drag;vy*=drag;if(airborne){z=Math.max(0,z+vz*dt-9*dt*dt);vz-=18*dt;if(z===0){const impact=Math.abs(vz);vz=impact>4?Math.min(2.2,impact*.18):0;vx*=.78;vy*=.78;}}if((goalX-ox)*(goalX-x)<=0&&x!==ox){const f=(goalX-ox)/(x-ox);return {time:(i-1+f)*dt,y:oy+(y-oy)*f,z:oz+(z-oz)*f}}}return null;}
 const dx=goalX-ball.x,vx=ball.vx||0;
 if(Math.abs(vx)<.01||dx*vx<=0)return null;
 const friction=ballDrag(ball);
 const ratio=1-friction*dx/vx;
 if(ratio<=0||ratio>1)return null;
 const time=-Math.log(ratio)/friction;
 return {time,y:ball.y+(ball.vy||0)*dx/vx,z:Math.max(0,(ball.z||0)+(ball.vz||0)*time-9*time*time)};
}
function keeperSaveProfile(p,velocity,distance,height){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const reflex=attributeSkill(p,['reflex']),handling=attributeSkill(p,['handling']),positioning=attributeSkill(p,['gkPosition']),fitness=clamp(p.fitness/100,0,1);
 return {reach:1.35+reflex*.85+positioning*.20+fitness*.20,chance:clamp(.73+reflex*.19+positioning*.10+fitness*.06-velocity*.0075-distance*.075-height*.085+(p.difficulty?.keeperBias??0),.12,.96),catchChance:clamp(.79+handling*.21-velocity*.017-distance*.065-height*.10,.06,.96),handling};
}
function stepKeepers(pawns,ball,selected,dt,random=Math.random){
 dt=Math.max(0,Math.min(.05,Number(dt)||0));if(!dt)return false;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 let changed=false;
 for(const p of pawns){
  if(p.position!=='GK'||p.sentOff)continue;
  p.saveCooldown=Math.max(0,(p.saveCooldown||0)-dt);
  p.saveFlash=Math.max(0,(p.saveFlash||0)-dt);
  p.diveTimer=Math.max(0,(p.diveTimer||0)-dt);
  const dir=p.side===0?1:-1,goal=p.side===0?0:W,depth=(ball.x-goal)*dir,skill=attributeSkill(p,['reflex','handling','gkPosition']);
  const owner=pawns.find(q=>q.id===ball.ownerId),backPass=keeperBackPass(p,ball);
  if(owner===p){
   p.heldFor=(p.heldFor||0)+dt;p.reactionFor=0;
   if(p!==selected&&p.heldFor>1.05&&p.diveTimer<=0){
    p.facing=dir===1?0:Math.PI;
    if(kickBall(ball,p,pawns,'pass',.6,new Set())){p.heldFor=0;changed=true}
   }
   continue;
  }
  p.heldFor=0;
  const incoming=!owner&&ball.vx*dir<-2&&depth>0&&depth<30;
  const threat=incoming&&keeperIntercept(ball,goal);
  const onTarget=threat&&threat.time<1.8&&Math.abs(threat.y-H/2)<5&&threat.z<2.8;
  p.reactionFor=onTarget?(p.reactionFor||0)+dt:0;
  const ready=p.reactionFor>=clamp((.25-skill*.14)*(p.difficulty?.keeperReactionScale??1),.09,.35);
  // IG09: align the keeper with the shooting angle while keeping the goal covered.
  const hostile=owner&&owner.teamIndex!==p.teamIndex;
  let tx=goal+dir*clamp(1.6+depth*.035,1.6,3.8),ty=H/2+clamp((ball.y-H/2)*.16,-3.6,3.6);
  if(hostile&&depth>0&&depth<32){const central=1-Math.min(1,Math.abs(ball.y-H/2)/24);tx=goal+dir*clamp(2.2+central*2.2-depth*.035,1.7,4.4);ty=H/2+clamp((ball.y-H/2)*Math.min(.48,Math.abs(tx-goal)/Math.max(3,depth)),-3.8,3.8);}
  if(onTarget&&ready){const intercept=keeperIntercept(ball,tx);if(intercept)ty=clamp(intercept.y,H/2-4.8,H/2+4.8)}
  if(!owner&&!incoming&&depth>0&&depth<8&&Math.abs(ball.y-H/2)<8&&Math.hypot(ball.vx||0,ball.vy||0)<6){const rival=pawns.filter(q=>!q.sentOff&&q.teamIndex!==p.teamIndex).reduce((d,q)=>Math.min(d,Math.hypot(q.x-ball.x,q.y-ball.y)),Infinity);if(Math.hypot(p.x-ball.x,p.y-ball.y)<rival+1){tx=goal+dir*clamp(depth,1.2,7);ty=clamp(ball.y,H/2-6,H/2+6);}}
  if(depth>0&&depth<10&&(!owner||owner.side!==p.side)&&Math.abs(ball.y-H/2)<9&&!incoming){tx=goal+dir*clamp(depth*(owner&&owner.side!==p.side ? .55 : .65),1.6,6);ty=clamp(ball.y,H/2-5.5,H/2+5.5)}
  if(!owner&&!incoming&&ball.reboundRemaining>0&&ball.reboundTeam===p.teamIndex&&depth>0&&depth<7&&ball.z<.6&&Math.hypot(ball.vx||0,ball.vy||0)<4){
   const rival=pawns.filter(q=>!q.sentOff&&q.teamIndex!==p.teamIndex).reduce((d,q)=>Math.min(d,Math.hypot(q.x-ball.x,q.y-ball.y)),Infinity);
   if(p.diveTimer<=0&&Math.hypot(p.x-ball.x,p.y-ball.y)+.7<rival){tx=ball.x;ty=ball.y;}
  }
  // Intended ground back-passes use foot control, never a save/catch lottery.
  if(backPass){tx=clamp(ball.landingX??p.x,1.5,W-1.5);ty=clamp(ball.landingY??p.y,1.5,H-1.5);}
  if(p!==selected){
   const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy),speed=(3.2+skill*2.6)*(.65+.35*clamp(p.fitness/100,0,1));
   const limit=p.diveTimer>0?0:Math.min(speed*(onTarget&&ready?1.18:1),d*4.5);
   if(steerPlayer(p,d?dx/d*limit:0,d?dy/d*limit:0,dt, p.diveTimer>0?24:13+skill*4))changed=true;
  }
  if(backPass)continue;
  const sx=(ball.vx||0)*dt,sy=(ball.vy||0)*dt,len=sx*sx+sy*sy;
  const t=len?clamp(((p.x-ball.x)*sx+(p.y-ball.y)*sy)/len,0,1):0;
  const distance=Math.hypot(p.x-ball.x-sx*t,p.y-ball.y-sy*t),velocity=Math.hypot(ball.vx||0,ball.vy||0);
  const profile=keeperSaveProfile(p,velocity,distance,ball.z||0);
  const diving=onTarget&&ready&&distance>1.15;
  const reactingShot=!owner&&ball.kickKind==='shot'&&incoming;
  const imminent=reactingShot&&onTarget&&threat.time<.18&&distance<1.25;
  const canReact=p.diveTimer<=0&&(!reactingShot||ready||imminent||distance<=.75);
  if(canReact&&depth>=0&&depth<17&&Math.abs(ball.y-H/2)<20.16&&ball.z<2.2&&!p.saveCooldown&&(!owner||owner.side!==p.side)&&distance<profile.reach+(diving?.65:0)){
   p.saveCooldown=diving?.95:.68;
   if(diving){p.diveTimer=.86;p.diveHeight=ball.z||threat?.z||0;p.diveDirection=(threat?.y??ball.y)>=p.y?1:-1;triggerMotion(p,'dive',p.facing)}
   if(random()<profile.chance){
    if(ball.kickKind==='shot'&&ball.lastTouchTeam!==p.teamIndex)recordAction(ball,'save',p);ball.pendingPass=null;ball.assistCandidate=null;const caught=(velocity<5&&distance<1.1&&(ball.z||0)<.8)||random()<profile.catchChance*(diving?.72:1);
    if(owner)owner.hasBall=false;p.motionX=0;p.motionY=0;p.moving=false;p.reactionFor=0;p.heldFor=0;p.hasBall=caught;
    if(caught){
     if(!diving)triggerMotion(p,'catch',p.facing);
     p.facing=dir===1?0:Math.PI;
     Object.assign(ball,{x:p.x+dir*.8,y:p.y,vx:0,vy:0,z:0,vz:0,ownerId:p.id,targetId:null,kickKind:null,landingX:null,landingY:null,touchCooldown:.2,challengeCooldown:1.4});
    }else{
     const lateral=ball.y>=H/2?1:-1,high=(ball.z||0)>.85,clean=clamp(.22+profile.handling*.42-distance*.07,0,.85),punch=high||random()<clean;
     if(!diving)triggerMotion(p,punch?'punch':'parry',p.facing);
     const forward=punch?5+velocity*.22:2+velocity*.09,sideways=punch?6+velocity*.20:2+velocity*.10;
     Object.assign(ball,{ownerId:null,x:clamp(p.x+dir*.9,.25,W-.25),y:clamp(p.y+lateral*.65,.25,H-.25),vx:dir*forward,vy:lateral*sideways,z:punch?.45:.12,vz:punch?3.4:.7,targetId:null,kickKind:null,landingX:null,landingY:null,touchCooldown:.08,challengeCooldown:.15});
    }
    ball.reboundRemaining=caught?0:2.0;ball.reboundTeam=caught?null:p.teamIndex;if(!caught)p.saveCooldown=Math.max(p.diveTimer||0,.32);ball.curve=0;ball.offsideIds=[];ball.restartKind=null;ball.lastTouchTeam=p.teamIndex;ball.lastTouchPlayer=p.id;p.saveFlash=.45;changed=true;
   }
  }
 }
 return changed;
}
/* D08-09: practice match rules. Team identity survives a half-time end swap. */
const BALL_RADIUS=.36,HALF_SECONDS=150;
function createMatch(){return {score:[0,0],elapsed:0,half:1,phase:'play',pause:0,message:'',events:[],actions:[],discipline:[],substitutions:[],fitnessExited:{}}}
/* D10-04: match-local management. No changes to the frozen club snapshot. */
function substitutePlayer(context,match,pawns,ball,outId,inId){
 if(match.phase==='finished'||match.substitutions.length>=5)return null;
 const index=pawns.findIndex(p=>p.id===outId&&p.own&&!p.sentOff);
 const out=pawns[index],team=context.teams.find(t=>t.id===context.manager);
 const incoming=team?.bench?.find(p=>p.id===inId);
 if(!out||!incoming||pawns.some(p=>p.id===inId)||match.substitutions.some(e=>e.in===inId||e.out===inId)||(out.position==='GK')!==(incoming.position==='GK'))return null;
 const next={...out,id:incoming.id,name:incoming.name,number:incoming.number,ovr:incoming.ovr,fitness:incoming.fitness,enhancement:incoming.enhancement,statScale:incoming.statScale===99?99:200,effectiveStats:incoming.effectiveStats,positionFit:incoming.fits?.[out.position]??(incoming.position===out.position?incoming.positionFit:.65),selected:false,motionX:0,motionY:0,moving:false,heldFor:0,saveCooldown:0,saveFlash:0,diveTimer:0,reactionFor:0,tackleCooldown:0,aiCooldown:0,yellowCards:0,sentOff:false,visualAction:null,visualTime:0,visualBlend:0,visualPhase:incoming.id*.7,hasBall:false};
 pawns[index]=next;
 if(ball.ownerId===outId){ball.ownerId=null;ball.vx=ball.vy=0;ball.touchCooldown=.15}
 if(ball.targetId===outId){ball.targetId=null;ball.landingX=ball.landingY=null}
 ball.offsideIds=(ball.offsideIds||[]).filter(id=>id!==outId);
 match.fitnessExited[outId]=out.fitness;match.substitutions.push({out:outId,in:inId,second:matchClock(match)});
 return next;
}
/* P08-01: conservative fatigue substitutions at safe stoppages. */
function autoFatigueSubstitution(context,match,pawns,ball){
 if(match.substitutions.length>=5||!['halftime','restart'].includes(match.phase))return null;
 const team=context.teams.find(t=>t.id===context.manager),used=new Set([...pawns.map(p=>p.id),...match.substitutions.flatMap(e=>[e.in,e.out])]);
 const threshold=match.phase==='halftime'?38:25;
 const exhausted=pawns.filter(p=>p.own&&!p.sentOff&&p.position!=='GK'&&p.fitness<=threshold&&!match.substitutions.some(e=>e.in===p.id||e.out===p.id)).sort((a,b)=>a.fitness-b.fitness||a.id-b.id);
 for(const out of exhausted){const options=(team?.bench||[]).filter(p=>!used.has(p.id)&&p.position!=='GK'&&p.fitness>=Math.max(55,out.fitness+20)).map(p=>({p,fit:p.fits?.[out.position]??(p.position===out.position?1:.65)})).filter(x=>x.fit>=.85).sort((a,b)=>(b.fit-a.fit)*100+(b.p.fitness-a.p.fitness)*.35+(b.p.ovr-a.p.ovr)*.25);if(options.length){const next=substitutePlayer(context,match,pawns,ball,out.id,options[0].p.id);if(next)return {out,next};}}
 return null;
}
function applyMatchTactics(pawns,raw){
 const t=root.ElevosDirectD07.normalizeTactics(raw);
 for(const p of pawns)if(p.own)p.tactics=t;
 return t;
}
function kickoff(pawns,ball,teamIndex,swap=false){
 for(const p of pawns){
  if(swap){p.side=1-p.side;p.baseX=W-p.baseX;p.baseY=H-p.baseY}
  p.x=p.baseX;p.y=p.baseY;p.facing=p.side===0?0:Math.PI;p.moving=false;p.motionX=0;p.motionY=0;p.heldFor=0;p.saveCooldown=0;p.saveFlash=0;p.diveTimer=0;p.diveHeight=0;p.reactionFor=0;p.tackleCooldown=0;p.feintCooldown=0;p.skillRemaining=0;p.turnLean=0;p.contactLean=0;p.slideRemaining=0;p.slideRecovery=0;p.slideContact=false;p.aiCooldown=0;p.visualAction=null;p.visualTime=0;p.visualBlend=0;p.receiveRemaining=0;p.visualContact=false;p.hasBall=false;
 }
 const candidates=pawns.filter(p=>!p.sentOff&&p.teamIndex===teamIndex&&p.position!=='GK').sort((a,b)=>Math.hypot(a.x-W/2,a.y-H/2)-Math.hypot(b.x-W/2,b.y-H/2));
 for(const q of pawns){q.oneTwo=null;q.passSupport=null;}
 const p=candidates[0];if(p){p.x=W/2-(p.side===0?1:-1)*1.45;p.y=H/2}
 if(p)p.hasBall=true;
 Object.assign(ball,createBall(p),{x:W/2,y:H/2,challengeCooldown:1.2,ruleEvent:null,offsideIds:[],restartKind:null,pendingPass:null,assistCandidate:null,aiLastPossession:teamIndex,aiTransitionRemaining:0,aiShapeState:null,reboundRemaining:0,reboundTeam:null,dribbleOwner:null,dribbleTimer:0});
 return p;
}
function boundaryEvent(ball,pawns){
 if(ball.x<=-BALL_RADIUS||ball.x>=W+BALL_RADIUS){
  const right=ball.x>=W+BALL_RADIUS,defender=pawns.find(p=>p.side===(right?1:0)),attacker=pawns.find(p=>p.side===(right?0:1));
  if(!defender||!attacker)return null;
  // QA05: evaluate the whole-ball crossing at the boundary, not the later frame position.
  const edge=right?W+BALL_RADIUS:-BALL_RADIUS,px=ball.prevX,valid=Number.isFinite(px)&&Number.isFinite(ball.prevY)&&Number.isFinite(ball.prevZ)&&(right?px<edge:px>edge)&&Math.abs(ball.x-px)>1e-8;
  const f=valid?Math.max(0,Math.min(1,(edge-px)/(ball.x-px))):1,y=valid?ball.prevY+(ball.y-ball.prevY)*f:ball.y,z=valid?ball.prevZ+(ball.z-ball.prevZ)*f:ball.z;
  if(Math.abs(y-H/2)<=3.66-BALL_RADIUS&&z+BALL_RADIUS<=2.44)return {kind:'goal',team:attacker.teamIndex,restart:defender.teamIndex};
  const corner=ball.lastTouchTeam===defender.teamIndex;
  return {kind:corner?'corner':'goalKick',team:corner?attacker.teamIndex:defender.teamIndex,x:right?(corner?W-1:W-5.5):(corner?1:5.5),y:corner?(ball.y<H/2?1:H-1):H/2};
 }
 if(ball.y<=-BALL_RADIUS||ball.y>=H+BALL_RADIUS)return {kind:'throw',team:ball.lastTouchTeam===0?1:0,x:Math.max(1,Math.min(W-1,ball.x)),y:ball.y<0?1:H-1};
 return null;
}
/* D11-06: set-piece setup and aim. Decisions remain in the normal ball engine. */
function setPieceSetup(pawns,ball,kind){
 const kicker=pawns.find(p=>p.id===ball.ownerId&&!p.sentOff);if(!kicker)return null;
 const dir=kicker.side===0?1:-1,goal=dir===1?W:0;
 const keeper=pawns.find(p=>p.teamIndex!==kicker.teamIndex&&p.position==='GK'&&!p.sentOff);
 const distance=Math.hypot(goal-ball.x,H/2-ball.y),wall=[];
 if(keeper){keeper.x=goal-dir*1.5;keeper.y=H/2;keeper.motionX=keeper.motionY=0;keeper.facing=dir===1?Math.PI:0}
 if(kind==='freeKick'&&distance<=35&&distance>=9.5){
  const vx=(goal-ball.x)/distance,vy=(H/2-ball.y)/distance;
  const defenders=pawns.filter(p=>p.teamIndex!==kicker.teamIndex&&p.position!=='GK'&&!p.sentOff).sort((a,b)=>Math.hypot(a.x-ball.x,a.y-ball.y)-Math.hypot(b.x-ball.x,b.y-ball.y)).slice(0,3);
  defenders.forEach((p,i)=>{const offset=(i-(defenders.length-1)/2)*1.7;p.x=Math.max(1.5,Math.min(W-1.5,ball.x+vx*9.15-vy*offset));p.y=Math.max(1.5,Math.min(H-1.5,ball.y+vy*9.15+vx*offset));p.motionX=p.motionY=0;p.facing=Math.atan2(ball.y-p.y,ball.x-p.x);wall.push(p.id)});
 }
 return {kind,kickerId:kicker.id,keeperId:keeper?.id??null,attacking:kicker.own,aim:0,power:.6,remaining:8,wall};
}
function setPieceShot(ball,p,pawns,aim,power,random=Math.random){
 const keys=new Set(aim<0?['ArrowUp']:aim>0?['ArrowDown']:[]);
 return kickBall(ball,p,pawns,'shot',power,keys,null,random,{aim});
}
function restartAt(pawns,ball,event){
 const eligible=pawns.filter(p=>!p.sentOff&&p.teamIndex===event.team),preferred=eligible.filter(p=>event.kind==='goalKick'?p.position==='GK':p.position!=='GK'),pool=preferred.length?preferred:eligible;
 const p=pool.sort((a,b)=>Math.hypot(a.x-event.x,a.y-event.y)-Math.hypot(b.x-event.x,b.y-event.y))[0];
 for(const q of pawns){q.hasBall=false;q.oneTwo=null;q.passSupport=null;q.motionX=0;q.motionY=0;q.moving=false;q.slideRemaining=0;q.slideRecovery=0;q.slideContact=false;q.diveTimer=0;q.saveCooldown=0;q.receiveRemaining=0;q.skillRemaining=0;q.visualAction=null;q.visualTime=0;q.visualContact=false;q.contactLean=0;q.turnLean=0;}
 if(p){p.x=Math.max(1.5,Math.min(W-1.5,event.x));p.y=Math.max(1.5,Math.min(H-1.5,event.y));p.facing=Math.atan2(H/2-p.y,W/2-p.x);p.moving=false;p.motionX=0;p.motionY=0}
 if(p)p.hasBall=true;
 Object.assign(ball,createBall(p),{x:event.x,y:event.y,challengeCooldown:1.2,ruleEvent:null,offsideIds:[],restartKind:event.kind,pendingPass:null,assistCandidate:null,aiLastPossession:event.team,aiTransitionRemaining:0,aiShapeState:null,reboundRemaining:0,reboundTeam:null,dribbleOwner:null,dribbleTimer:0});
 if(p&&event.kind==='penalty'){p.facing=p.side===0?0:Math.PI;for(const q of pawns){if(q!==p&&q.position!=='GK'&&!q.sentOff){q.x=q.side===p.side?(p.side===0?Math.min(q.x,W-20):Math.max(q.x,20)):(p.side===0?Math.min(q.x,W-20):Math.max(q.x,20));q.motionX=q.motionY=0}}}

 return p;
}
function goalMomentLabel(m,e){if(!e)return 'GOAL!';const own=m.score[e.team],other=m.score[1-e.team];if(own===other)return '동점골';if(own===other+1){const wasBehind=m.events.slice(0,-1).reduce((v,g)=>{v[g.team]++;if(v[e.team]<v[1-e.team])v.behind=true;return v},Object.assign([0,0],{behind:false})).behind;return wasBehind?'역전골':e.second>=4800?'후반 막판 리드':'선제 리드';}return 'GOAL!';}
function matchClock(m){return Math.min(5400,Math.floor(m.elapsed/HALF_SECONDS*2700))}
function advanceRules(m,pawns,ball,dt){
 if(m.phase==='finished'||m.phase==='setPiece')return null;
 if(m.phase!=='play'){
  m.pause=Math.max(0,m.pause-dt);if(m.pause>0)return null;
  const e=m.restart;m.phase='play';m.message='';m.restart=null;
  const p=e.kind==='goal'?kickoff(pawns,ball,e.restart):e.kind==='half'?kickoff(pawns,ball,1,true):restartAt(pawns,ball,e);
  if(p&&['penalty','freeKick'].includes(e.kind)){m.setPiece=setPieceSetup(pawns,ball,e.kind);if(m.setPiece){m.phase='setPiece';m.message=e.kind==='penalty'?'페널티킥':'프리킥'}}return p;
 }
 const e=ball.ruleEvent||boundaryEvent(ball,pawns.filter(p=>!p.sentOff));
 ball.ruleEvent=null;
 if(e?.offender!=null){
  const p=pawns.find(q=>q.id===e.offender);
  if(p&&e.card){if(e.card==='yellow'){p.yellowCards=(p.yellowCards||0)+1;if(p.yellowCards>=2)e.card='red'}if(e.card==='red')p.sentOff=true}
  m.discipline.push({kind:e.kind,team:e.team,second:matchClock(m),playerId:e.offender,card:e.card});
 }
 if(e){
  if(e.kind==='goal'){m.score[e.team]++;m.events.push({kind:'goal',team:e.team,second:matchClock(m),playerId:ball.lastTouchPlayer??null,ownGoal:ball.lastTouchTeam!==e.team,assistId:ball.lastTouchTeam===e.team&&ball.assistCandidate?.team===e.team&&ball.assistCandidate.receiverId===ball.lastTouchPlayer?ball.assistCandidate.playerId:null});}
  m.phase='restart';m.pause=e.kind==='goal'?1.8:0.8;m.message=({goal:'GOAL!',corner:'코너킥',goalKick:'골킥',throw:'스로인',offside:'오프사이드',freeKick:'파울 · 프리킥',penalty:'파울 · 페널티킥'})[e.kind]+(e.card==='red'?' · 퇴장':e.card==='yellow'?' · 경고':'');m.restart=e;return null;
 }
 m.elapsed=Math.min(m.half*HALF_SECONDS,m.elapsed+dt);
 if(m.half===1&&m.elapsed>=HALF_SECONDS-1e-8){m.elapsed=HALF_SECONDS;m.half=2;m.phase='halftime';m.pause=3;m.message='HALF TIME';m.restart={kind:'half'};}
 else if(m.half===2&&m.elapsed>=2*HALF_SECONDS-1e-8){m.elapsed=2*HALF_SECONDS;m.phase='finished';m.message='FULL TIME';}
 return null;
}
/* D08-10: result validation, no persistent career mutation. */
function practiceResult(context,match,session,pawns=[]){
 if(session.state!=='finished'||session.context!==context||match.phase!=='finished'||matchClock(match)!==5400)throw Error('종료된 경기만 확정할 수 있습니다.');
 if(!Array.isArray(match.score)||match.score.length!==2||!match.score.every(n=>Number.isSafeInteger(n)&&n>=0)||!Array.isArray(match.events))throw Error('경기 결과가 올바르지 않습니다.');
 const counts=[0,0],events=[];let previous=0;
 for(const e of match.events){
  if(e.kind!=='goal'||![0,1].includes(e.team)||!Number.isInteger(e.second)||e.second<previous||e.second>5400)throw Error('득점 기록을 확인하세요.');
  previous=e.second;counts[e.team]++;
  const playerTeam=context.teams[e.ownGoal?1-e.team:e.team];
  const p=[...playerTeam.players,...(playerTeam.bench||[])].find(p=>p.id===e.playerId);
  events.push(Object.freeze({team:e.team,second:e.second,playerId:p?.id??null,name:p?.name??'기록 없음',ownGoal:!!e.ownGoal,assistId:e.assistId??null}));
 }
 if(counts.some((n,i)=>n!==match.score[i]))throw Error('스코어와 득점 기록이 일치하지 않습니다.');
 const own=context.teams.findIndex(t=>t.id===context.manager),diff=match.score[own]-match.score[1-own];
 return Object.freeze({practice:true,manager:context.manager,season:context.season,round:context.round,competition:context.competition,teams:Object.freeze(context.teams.map(t=>t.name)),score:Object.freeze(match.score.slice()),events:Object.freeze(events),actions:Object.freeze((match.actions||[]).map(e=>Object.freeze({...e}))),playerSummary:Object.freeze(buildPlayerSummary(context,match).map(e=>Object.freeze(e))),discipline:Object.freeze((match.discipline||[]).map(e=>Object.freeze({...e}))),fitness:Object.freeze({...match.fitnessExited,...Object.fromEntries(pawns.filter(p=>p.own).map(p=>[p.id,p.fitness]))}),substitutions:Object.freeze((match.substitutions||[]).map(e=>Object.freeze({...e}))),outcome:diff>0?'승리':diff<0?'패배':'무승부',careerApplied:false});
}
function buildPlayerSummary(context,match){
 const own=context.teams.findIndex(t=>t.id===context.manager),team=context.teams[own],ids=new Set([...team.players.map(p=>p.id),...(match.substitutions||[]).map(e=>e.in)]);
 const diff=match.score[own]-match.score[1-own];
 return [...team.players,...(team.bench||[])].filter(p=>ids.has(p.id)).map(p=>{
  const actions=(match.actions||[]).filter(e=>e.playerId===p.id),count=t=>actions.filter(e=>e.type===t).length;
  const goals=match.events.filter(e=>e.playerId===p.id&&!e.ownGoal).length,assists=match.events.filter(e=>e.assistId===p.id&&!e.ownGoal).length;
  const cards=(match.discipline||[]).filter(e=>e.playerId===p.id),yellow=cards.filter(e=>e.card==='yellow').length,red=cards.filter(e=>e.card==='red').length;
  const shots=count('shot'),passes=count('pass'),completed=count('passComplete'),saves=count('save'),tackles=count('tackle');
  const rating=Math.round(Math.max(4,Math.min(10,6.1+(diff>0?.3:diff<0?-.25:0)+goals*1.15+assists*.85+(shots+goals)*.08+passes*.025+saves*.4-cards.length*.12-yellow*.4-red*1.4))*10)/10;
  return {id:p.id,name:p.name,position:p.position,goals,assists,shots,passes,completed,saves,tackles,yellow,red,rating};
 }).sort((a,b)=>b.rating-a.rating||b.goals-a.goals||b.assists-a.assists||a.id-b.id);
}
function renderPracticeResult(stage,result,onSettlement,onState=()=>{},onReturn=()=>{}){
 const panel=document.createElement('section');panel.className='d0810-result';
 const add=(tag,text,parent=panel)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
 const hero=add('div','');hero.className='s0803-result-hero';add('h2',result.outcome,hero);const scores=add('div','',hero);scores.className='s0803-result-score';add('span',result.teams[0],scores);add('strong',result.score.join(' : '),scores);add('span',result.teams[1],scores);
 const best=result.playerSummary?.[0];if(best){const mvp=add('div','');mvp.className='d10-result-mvp';add('strong','MVP · '+best.name,mvp);add('span','평점 '+best.rating.toFixed(1),mvp)}
 add('h3','득점 기록');
 const list=add('div','');list.className='d0810-events';
 if(!result.events.length)add('p','득점 없음',list);
 for(const e of result.events)add('p',Math.floor(e.second/60)+"′ · "+result.teams[e.team]+' · '+e.name+(e.ownGoal?' (자책골)':''),list);
 if(result.playerSummary?.length){
  add('h3','선수별 경기 기록');const wrap=add('div','');wrap.className='d10-result-table';
  const table=add('table','',wrap),head=add('thead','',table),hr=add('tr','',head);
  for(const label of ['선수','평점','득점','도움','슈팅','패스 성공/시도','선방','태클','경고/퇴장'])add('th',label,hr);
  const body=add('tbody','',table);
  for(const p of result.playerSummary){const row=add('tr','',body);for(const value of [p.name+' · '+p.position,p.rating.toFixed(1),p.goals,p.assists,p.shots,p.completed+'/'+p.passes,p.saves,p.tackles,p.yellow+'/'+p.red])add('td',String(value),row)}
 }
 if(typeof onSettlement==='function'){
  const rewards=add('div','');rewards.className='s0803-rewards';add('h3','경기 보상',rewards);add('p','경기 결과 확정 후 경험치 및 보상이 정산됩니다.',rewards);
  const confirm=add('button','경기 결과 확정');confirm.className='s0803-primary';confirm.type='button';
  const notice=add('p','');notice.setAttribute('role','status');let submitted=false;
  const back=add('button','경기 준비로 돌아가기');back.type='button';back.disabled=true;back.onclick=onReturn;
  confirm.onclick=async()=>{if(submitted)return;submitted=true;confirm.disabled=true;onState('saving');notice.textContent='경기 결과와 저장 상태를 확인하고 있습니다.';try{const receipt=await onSettlement(result);onState('saved');back.disabled=false;if(receipt){const lines=[];if(Number.isFinite(receipt.totalXP))lines.push('출전 선수 경험치 '+receipt.totalXP.toLocaleString('ko-KR')+' XP');if(Number.isFinite(receipt.money))lines.push('경기 게임머니 '+receipt.money.toLocaleString('ko-KR'));if(receipt.pendingBonus)lines.push('추가 보상은 구단 화면에서 선택하세요.');if(lines.length){rewards.replaceChildren();add('h3','경기 보상',rewards);for(const line of lines)add('p',line,rewards)}}notice.textContent='기기 저장 확인 완료 · 클라우드 자동 저장 상태는 구단 화면에서 확인하세요.'}catch(e){onState('failed');back.disabled=false;notice.textContent=String(e?.message||e)+' · 중복 방지를 위해 재확정하지 않습니다.'}};
 }else{add('p','연습 경기 결과입니다. 리그 승점, 경험치, 게임머니 및 보상은 지급되지 않습니다.');const back=add('button','경기 준비로 돌아가기');back.type='button';back.onclick=onReturn;}
 const style=document.createElement('style');style.textContent=".d0801-stage>.d0810-result{box-sizing:border-box;width:100%;height:100%;max-height:100%;overflow:auto;padding:clamp(12px,3vw,28px);background:#f3f5f8;color:#253244;font-size:13px;line-height:1.5}.d0810-result .s0803-result-hero{background:#243951;color:white;padding:18px 12px;text-align:center;border-radius:3px}.d0810-result .s0803-result-hero h2{font-size:17px;margin:0 0 10px;color:white}.d0810-result .s0803-result-score{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:12px}.d0810-result .s0803-result-score strong{font-size:30px;white-space:nowrap;font-variant-numeric:tabular-nums;color:white}.d0810-result .s0803-result-score span{overflow-wrap:anywhere;color:white}.d0810-result h3{font-size:15px;color:#253244;margin:16px 0 8px}.d0810-result .d10-result-mvp,.d0810-result .s0803-rewards{background:white;border:1px solid #d6dee7;padding:12px;margin:10px 0;color:#253244}.d0810-result .d10-result-mvp{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.d0810-result .s0803-rewards h3{margin:0 0 6px}.d0810-result .s0803-rewards p{margin:0}.d0810-result .d0810-events{max-height:140px;overflow:auto;background:white;border:1px solid #d6dee7;padding:8px 12px}.d0810-result .d0810-events p{margin:4px 0;color:#253244}.d0810-result .d10-result-table{overflow:auto;max-height:260px;background:white;border:1px solid #d6dee7}.d0810-result table{border-collapse:collapse;width:100%;font-size:12px;color:#253244;font-variant-numeric:tabular-nums}.d0810-result th,.d0810-result td{padding:8px;text-align:center;white-space:nowrap;border-bottom:1px solid #e2e7ec}.d0810-result th{position:sticky;top:0;background:#e7edf4;color:#253244}.d0810-result td:first-child,.d0810-result th:first-child{text-align:left}.d0810-result>button{min-height:38px;padding:8px 14px;margin:6px 8px 6px 0;border:1px solid #aab8c6;border-radius:3px;background:white;color:#253244}.d0810-result>button.s0803-primary{background:#243951;color:white;border-color:#243951}.d0810-result>button:disabled{opacity:.5}.d0810-result [role=status]{overflow-wrap:anywhere;color:#253244}.d0801-preview .d0801-stage>.d0810-result{background:#f4f4f4!important;color:#242424!important;font-family:Pretendard,Arial,sans-serif!important}.d0801-preview .d0810-result .d10-result-table{max-height:min(42vh,390px);background:#fff!important;border-color:#bfc3c6!important}.d0801-preview .d0810-result .d10-result-table table{background:#fff!important;color:#222!important}.d0801-preview .d0810-result .d10-result-table thead th{background:linear-gradient(#fafafa,#dce0e3)!important;color:#222!important;border-bottom:1px solid #afb5ba!important}.d0801-preview .d0810-result .d10-result-table tbody tr,.d0801-preview .d0810-result .d10-result-table tbody tr>td{background:#fff!important;color:#222!important;border-bottom:1px solid #d8dbdd!important;box-shadow:none!important;text-shadow:none!important}.d0801-preview .d0810-result .d10-result-table tbody tr:nth-child(even),.d0801-preview .d0810-result .d10-result-table tbody tr:nth-child(even)>td{background:#f0f1f2!important;color:#222!important}.d0801-preview .d0810-result .d10-result-table tbody tr:hover>td{background:#e5ebf0!important;color:#222!important}.d0801-preview .d0810-result .d10-result-table td:first-child{font-weight:650;text-align:left}.d0801-preview .d0810-result .s0803-rewards{background:#fff!important;color:#222!important;border-color:#c6c9cc!important}.d0801-preview .d0810-result .s0803-rewards p{color:#222!important;line-height:1.7}.d0801-preview .d0810-result>button{display:block;margin:10px auto!important;min-width:190px;background:#41464a!important;border-color:#333!important;color:#fff!important}.d0801-preview .d0810-result>button:disabled{background:#a0a4a8!important;color:#fff!important;opacity:1!important}.d0801-preview:has(.d0810-result)>footer{display:none!important}";stage.replaceChildren(style,panel);panel.querySelector('button:not(:disabled)')?.focus();
}
/* D09-08: match HUD and lightweight tactical radar. */
/* IG22: clean tactical radar, with ownership and controlled-player hierarchy. */
function drawRadar(ctx,pawns,ball,width=180,height=112){
 ctx.clearRect(0,0,width,height);ctx.fillStyle='#15271fee';ctx.fillRect(0,0,width,height);
 const pad=6,w=width-2*pad,h=height-2*pad,X=x=>pad+x/W*w,Y=y=>pad+y/H*h;
 ctx.fillStyle='#355a3c';ctx.fillRect(pad,pad,w,h);
 for(let i=0;i<8;i+=2){ctx.fillStyle='#ffffff08';ctx.fillRect(pad+i*w/8,pad,w/8,h)}
 ctx.strokeStyle='#c4d8bda0';ctx.lineWidth=.8;ctx.strokeRect(pad,pad,w,h);ctx.beginPath();ctx.moveTo(X(W/2),pad);ctx.lineTo(X(W/2),height-pad);ctx.stroke();ctx.beginPath();ctx.ellipse(X(W/2),Y(H/2),w*9.15/W,h*9.15/H,0,0,Math.PI*2);ctx.stroke();
 for(const x of [0,W-16.5])ctx.strokeRect(X(x),Y((H-40.32)/2),w*16.5/W,h*40.32/H);
 for(const x of [0,W-5.5])ctx.strokeRect(X(x),Y((H-18.32)/2),w*5.5/W,h*18.32/H);
 for(const p of pawns){if(p.sentOff)continue;const x=X(p.x),y=Y(p.y),r=p.selected?3:2.1;ctx.fillStyle=p.own?'#9dc8ff':'#ff8a85';ctx.strokeStyle='#10221d';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();if(p.selected||p.id===ball?.ownerId){ctx.strokeStyle=p.selected?'#ffe36b':'#fff';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x,y,r+1.5,0,Math.PI*2);ctx.stroke()}}
 if(ball){ctx.fillStyle='#fff';ctx.strokeStyle='#18241c';ctx.lineWidth=.9;ctx.beginPath();ctx.arc(X(Math.max(0,Math.min(W,ball.x))),Y(Math.max(0,Math.min(H,ball.y))),2,0,Math.PI*2);ctx.fill();ctx.stroke()}
}
function hudSnapshot(match,pawns,ball,selected,charge=0){
 const t=matchClock(match),owner=pawns.find(p=>!p.sentOff&&p.id===ball.ownerId);
 return {time:String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'),half:match.half===1?'전반':'후반',score:match.score.join(' : '),reds:[0,1].map(i=>pawns.filter(p=>p.teamIndex===i&&p.sentOff).length),name:selected?.name||'—',meta:selected?selected.position+' · OVR '+selected.ovr:'',fitness:Math.round(Math.max(0,Math.min(100,selected?.fitness||0))),power:Math.round(Math.max(0,Math.min(100,charge))),possession:owner?owner.own?'우리 팀 공격':'상대 팀 공격':'볼 경합',message:match.message||''};
}
/* D11-05: bounded visual-only replay buffer, sampled at 20 Hz. */
function replayFrame(pawns,ball,clock){
 const fields=['id','teamIndex','clubKit','own','position','number','name','x','y','facing','sentOff','selected','moving','motionX','motionY','visualPhase','visualCadence','visualBlend','visualDribble','visualTime','visualAction','visualAngle','visualPower','visualContact','visualBallX','visualBallY','turnLean','contactLean','diveTimer','diveDirection','diveHeight','saveFlash','hasBall'];
 return {clock,pawns:pawns.map(p=>Object.fromEntries(fields.map(k=>[k,p[k]]))),ball:{x:ball.x,y:ball.y,z:ball.z,vx:ball.vx,vy:ball.vy,ownerId:ball.ownerId}};
}
function pushReplayFrame(buffer,frame,max=61){buffer.push(frame);while(buffer.length>max)buffer.shift();return buffer}
function sampleReplay(frames,time){
 if(!frames.length)return null;
 const target=frames[0].clock+Math.max(0,time);let i=0;while(i<frames.length-1&&frames[i+1].clock<=target)i++;const a=frames[i],b=frames[Math.min(i+1,frames.length-1)],f=b.clock>a.clock?Math.max(0,Math.min(1,(target-a.clock)/(b.clock-a.clock))):0,lerp=(x,y)=>x+(y-x)*f;
 const nextPawns=new Map(b.pawns.map(p=>[p.id,p]));
 return {clock:lerp(a.clock,b.clock),ball:{...a.ball,x:lerp(a.ball.x,b.ball.x),y:lerp(a.ball.y,b.ball.y),z:lerp(a.ball.z||0,b.ball.z||0)},pawns:a.pawns.map(p=>{const q=nextPawns.get(p.id);return q?{...p,x:lerp(p.x,q.x),y:lerp(p.y,q.y),facing:(p.facing||0)+Math.atan2(Math.sin((q.facing||0)-(p.facing||0)),Math.cos((q.facing||0)-(p.facing||0)))*f,visualBlend:lerp(p.visualBlend||0,q.visualBlend||0),visualCadence:lerp(p.visualCadence||0,q.visualCadence||0),visualDribble:lerp(p.visualDribble??Number(!!p.hasBall),q.visualDribble??Number(!!q.hasBall)),motionX:lerp(p.motionX||0,q.motionX||0),motionY:lerp(p.motionY||0,q.motionY||0),turnLean:lerp(p.turnLean||0,q.turnLean||0),contactLean:lerp(p.contactLean||0,q.contactLean||0),diveTimer:lerp(p.diveTimer||0,q.diveTimer||0),visualTime:p.visualAction===q.visualAction?lerp(p.visualTime||0,q.visualTime||0):p.visualTime,visualPhase:(p.visualPhase||0)+Math.atan2(Math.sin((q.visualPhase||0)-(p.visualPhase||0)),Math.cos((q.visualPhase||0)-(p.visualPhase||0)))*f}:{...p}})};
}
let active=null;
function isActive(){return active!==null}
/* L27-04: historical derby introduction, presentation only. */
const RIVAL_HISTORY_L27=Object.freeze({"0:1":"두 노동자 구단의 초기 지역 대회 우승 경쟁이 왕관 더비의 전통으로 이어졌다.","2:9":"두 항구의 선원과 부두 노동자들이 매년 열던 친선대회에서 경쟁이 시작됐다.","3:11":"동부 신도시의 성장과 해안 전통 구단의 재건이 맞물려 지역 대표 자리를 다투게 됐다.","4:7":"광산과 채석장 노동자들의 산업지대 축구 대회가 오랜 경쟁의 기원이 됐다.","5:10":"두 구단의 유소년 팀이 지역 학교 대회 결승에서 반복적으로 맞붙었다.","6:8":"남부 철도 도시와 습지 공동체가 공동 지역 리그에서 경쟁했다.","12:16":"인접한 숲 지역의 두 구단이 공동 체육대회에서 경쟁하기 시작했다.","13:18":"장터와 온천 마을의 연례 축제가 축구 대항전으로 발전했다.","14:23":"고성과 고원 마을의 초기 아마추어 대회 경쟁에서 비롯됐다.","15:20":"강변과 계곡 학교의 선수 육성 방식이 오랫동안 비교됐다.","17:22":"두 신도시가 지역 후원과 신인 영입을 놓고 경쟁했다.","19:21":"동부 해안의 어촌과 복구 항만이 지역 컵에서 맞붙으며 경쟁이 형성됐다.","24:31":"금빛 계곡과 아우렐리아의 전통 강호가 전국 대회에서 명성을 다퉜다.","25:32":"선박 수리 항구와 석재 수출 항구의 교류 대회에서 시작됐다.","26:33":"산악 학교와 전후 육성 기관의 선수들이 청소년 결승에서 경쟁했다.","27:35":"해안 도시 강호와 현대식 신도시 구단이 공격 축구의 주도권을 겨뤘다.","28:30":"강변 요새와 검은 성곽의 대표팀이 수비 축구의 명성을 다퉜다.","29:34":"청년 체육회와 제철소 팀이 지역 친선 리그에서 만나 경쟁했다.","36:41":"어촌 구단과 항만 구단의 해안 대항전에서 비롯됐다.","37:38":"옛 시가지와 탑 주변 장인들이 개최한 체육축제에서 출발했다.","39:40":"흰 성곽과 달빛 요새의 지역 방어 전통이 축구 경쟁으로 이어졌다.","42:45":"여름 축제와 샘터 신도시의 주민 대회가 경쟁의 계기가 됐다.","43:47":"산악 학교와 호수 마을이 공동 체육대회에서 경쟁했다.","44:46":"직물과 철도 작업장 팀들의 노동자 리그에서 경쟁이 시작됐다.","48:49":"호숫가 명문과 도시 체육 명문이 전국 대회 우승을 놓고 경쟁했다.","50:54":"철도 도시와 세 지역 연합 구단이 교통권 대표 대회에서 맞붙었다.","51:58":"두 학교 기반 구단이 청소년 선수 육성 성과를 겨루었다.","52:57":"수도원 인근 구단과 오래된 시민 체육회의 초기 대회에서 시작됐다.","53:56":"푸른 해안과 항만 구단이 해안 지역 대회에서 경쟁했다.","55:59":"성장하는 도시 강호와 정원 마을 시민 구단이 지역 팬의 관심을 놓고 경쟁했다.","60:62":"장인 마을과 채석장 마을의 지역 대항전에서 비롯됐다.","61:69":"시장 상인과 농경지 주민의 수확기 축구대회가 기원이 됐다.","63:66":"강 양쪽의 연합 구단과 종합체육회 팀이 강변 대회에서 경쟁했다.","64:70":"방과 후 스포츠 사업과 교사 체육회의 육성 팀들이 정기적으로 맞붙었다.","65:67":"목재 마을과 전후 복구 마을이 공동 운동장 대회에서 경쟁했다.","68:71":"해안 신도시와 오래된 어항 구단이 해안 지역의 대표 자리를 다퉜다.","72:77":"제철과 은광 노동자들의 산업 리그 경쟁에서 비롯됐다.","73:75":"두 오래된 체육회 구단이 전국 규모 대회에서 우승을 다퉜다.","74:79":"항만 운송팀과 철도 작업장 팀이 운송 산업 대항전에서 경쟁했다.","76:81":"장미 정원 도시와 동부 정원 도시가 학교 대회에서 맞붙었다.","78:83":"숲 마을과 고지대 마을의 공동 체육회 대회에서 시작됐다.","80:82":"산업 신도시와 회원 중심 시민 구단이 서로 다른 운영 방식으로 경쟁했다.","84:87":"농촌 산기슭과 암벽 지역의 체육회가 산악 대회에서 맞붙었다.","85:93":"두 교량 마을이 공동 교통권 축구 대회에서 경쟁했다.","86:90":"숲 마을과 자작나무 지역 연합 팀의 주민 대회에서 비롯됐다.","88:89":"전후 제철 공장 구단과 오래된 농장 연합이 지역 리그에서 경쟁했다.","91:92":"강변 운송팀과 계곡 주민 팀이 공동 체육대회에서 만났다.","94:95":"스포츠 학교와 신도시 축구 교실이 젊은 선수의 성장을 놓고 경쟁했다.","96:105":"전통 어업 해안과 신흥 관광 해안이 지역 대표 구단을 놓고 다퉜다.","97:99":"산악 학생 팀과 계곡 학교 팀이 청소년 대회에서 경쟁했다.","98:103":"무역항과 어촌 연합의 해양 체육대회에서 경쟁이 시작됐다.","100:101":"왕실 후원 전통의 명문과 노동자 시민 구단의 서로 다른 정체성이 경쟁의 중심이 됐다.","102:104":"채석 노동자와 수운 노동자들의 지역 산업 대회에서 비롯됐다.","106:107":"시장 상인 구단과 체육학교 구단이 지역 대회에서 경쟁했다.","108:110":"무역항과 선박 정비 항구의 해양 대항전이 전통으로 자리잡았다.","109:113":"계곡 학교와 언덕 마을의 공동 축구대회에서 시작됐다.","111:119":"장인 체육회와 북부 마을 연합이 지역 대회에서 대표 자리를 다퉜다.","112:117":"두 신도시 구단이 현대식 훈련과 공격 축구를 앞세워 경쟁했다.","114:118":"주민 체육축제와 호수 마을의 전통 대회가 경쟁의 기원이 됐다.","115:116":"강변 운송 구단과 남부 산악 육성 구단이 지역 컵에서 경쟁했다.","120:121":"운하 상인 명문과 항만 명문이 전국 대회에서 우위를 다퉜다.","122:127":"호수 학교와 튤립 농가 축구 교실의 유소년 대회에서 경쟁이 시작됐다.","123:128":"농경지 신도시와 녹색 계획도시가 공간 활용 축구로 경쟁했다.","124:131":"조선소와 해안 어업 마을의 친선대항전에서 유래했다.","125:130":"이탄지와 언덕 마을의 공동 체육대회에서 경쟁이 시작됐다.","126:129":"수문 관리 노동자와 제방 건설 노동자의 산업 대회가 기원이 됐다.","132:138":"두 전통 왕실 명칭 구단이 초기 전국 대회에서 명성을 경쟁했다.","133:134":"무역 도시 상인 팀과 북부 항만 노동자 팀의 교류 대회에서 비롯됐다.","135:143":"학교 중심 구단과 전후 유소년 지원 구단이 청소년 대회에서 경쟁했다.","136:141":"고지대 장인 구단과 동부 농촌 연맹이 지역 체육대회에서 맞붙었다.","137:139":"광산 산업 구단과 현대 신도시 구단의 지역 대표 경쟁에서 시작됐다.","140:142":"강변 상인 팀과 언덕 마을 연합이 공동 대회에서 경쟁했다.","0:14":"잉글랜드의 두 초기 창단 구단이 리그가 달라져도 컵대회에서 경쟁을 이어갔다.","2:21":"오래된 무역항과 전후 복구 항만이 해안 컵에서 경쟁했다.","24:39":"두 오래된 구단의 초기 지역 대회 경쟁이 승강 이후에도 이어졌다.","30:39":"검은 성곽과 흰 성곽의 상징을 내세운 구단들이 성곽 지역 대회에서 경쟁했다.","53:68":"전통 해안 강호와 신도시 해안 구단이 지역 대표 자리를 경쟁했다.","49:66":"두 종합체육회 출신 구단이 축구와 지역 체육의 명성을 겨뤘다.","72:88":"오래된 제철 명문과 전후 제철소 구단이 산업 축구의 전통을 다퉜다.","75:95":"전통 도시 구단과 신도시 구단이 푸른색 정체성을 두고 경쟁했다.","97:100":"왕실 후원 명문과 기술 축구 명문이 국내 대회에서 우승을 겨뤘다.","108:112":"전통 항구 명문과 신흥 해안 강호가 공격 축구의 우위를 다퉜다.","120:129":"운하 도시와 제방 건설 마을의 수리 산업 대회에서 경쟁이 시작됐다.","132:137":"왕실 전통 구단과 산업 노동자 구단의 다른 문화가 전국 대회의 경쟁으로 이어졌다."});
function derbyHistoryL27(pair){return RIVAL_HISTORY_L27[pair.slice().sort((a,b)=>a-b).join(':')]||''}
function open(context,options={}){
 if(active)return false;
 const autoPlay=options.autoPlay===true;let autoSpeed=1,autoPaused=false;
 const session=root.ElevosDirectD07.createSession(context),pawns=createPlayers(context);
 const rivalry=typeof root.rivalryMatchL22==='function'?root.rivalryMatchL22(context.teams.map(t=>t.id)):null;
 let selected=pawns.find(p=>p.own&&p.position==='ST')||pawns.find(p=>p.own&&p.position!=='GK')||pawns.find(p=>p.own);if(selected)selected.selected=true;
 const audio=root.ElevosMatchAudio?.create?.();let settlementState='unconfirmed';const ball=createBall(selected),match=createMatch();ball.recordAction=e=>{if(match.phase==='play'&&match.actions.length<10000)match.actions.push({...e,second:matchClock(match)});if(['shot','pass'].includes(e.type))audio?.cue('kick',e.power);else if(e.type==='save')audio?.cue('save')};const first=kickoff(pawns,ball,0);if(first?.own){if(selected)selected.selected=false;selected=first;selected.selected=true}
 const dialog=document.createElement('dialog');dialog.className='d0801-preview';dialog.setAttribute('aria-label',autoPlay?'자동 플레이 경기장':'직접 플레이 경기장');dialog.dataset.playMode=autoPlay?'auto':'manual';
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
 const header=el('header','d09-match-header'),scoreboard=el('div','d09-scoreboard'),home=el('div','d09-team d09-home'),away=el('div','d09-team d09-away'),homeName=el('strong','',context.teams[0].name),awayName=el('strong','',context.teams[1].name),homeRed=el('span','d09-red'),awayRed=el('span','d09-red'),center=el('div','d09-score-center'),score=el('strong','d09-score','0 : 0'),time=el('span','d09-time');
 const teamMark=(team)=>{const mark=el('span','d11-team-mark',team.name.trim().split(/\s+/).map(s=>s[0]).join('').slice(0,3).toUpperCase());mark.setAttribute('aria-hidden','true');try{if(typeof window.shield==='function'&&Number.isInteger(team.id)){const template=document.createElement('template');template.innerHTML=window.shield({id:team.id,name:team.name});const crest=template.content.querySelector('.crest-identity');if(crest){mark.replaceChildren(crest);mark.classList.add('l14-has-crest');}}}catch(_){/* Keep initials in standalone previews. */}return mark;};home.append(teamMark(context.teams[0]),homeName,homeRed);away.append(awayRed,awayName,teamMark(context.teams[1]));center.append(time,score);if(rivalry){const label=el('small','l22-live-rival',rivalry.name);label.title='라이벌전 · '+rivalry.since+'년부터';center.append(label);}if(context.competition==='league')scoreboard.title='난이도 '+context.difficulty+'/8';scoreboard.append(home,center,away);header.append(scoreboard);
 const exit=document.createElement('button');exit.type='button';exit.textContent='경기 종료';exit.setAttribute('aria-label','경기 준비로 돌아가기');const fullscreen=el('button','d12-fullscreen','전체 화면');fullscreen.type='button';fullscreen.hidden=typeof dialog.requestFullscreen!=='function';fullscreen.setAttribute('aria-pressed','false');header.append(fullscreen,exit);
 const stage=document.createElement('div');stage.className='d0801-stage';const canvas=document.createElement('canvas');const pitchCtx=canvas.getContext('2d');canvas.setAttribute('aria-label','축구 경기장');stage.append(canvas);const banner=document.createElement('div');banner.className='d0809-banner';banner.hidden=true;banner.setAttribute('role','status');stage.append(banner);const goalVisual=el('div','s0413-goal-visual');goalVisual.hidden=true;const goalTitle=el('strong','','GOAL!'),goalInfo=el('span'),goalScore=el('b','s0508-goal-score'),goalTeam=el('small','s0508-goal-team');const goalPortrait=el('div','ig23-goal-portrait');goalVisual.setAttribute('role','status');goalVisual.setAttribute('aria-live','polite');goalVisual.append(goalPortrait,goalTeam,goalTitle,goalScore,goalInfo);stage.append(goalVisual);stage.style.position='relative';const goalStyle=el('style');goalStyle.textContent='.d0801-preview .s0413-goal-visual[hidden]{display:none!important}.d0801-preview .s0413-goal-visual:not([hidden]){position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(360px,75%);display:flex;flex-direction:column;align-items:center;gap:5px;padding:12px;background:#172b35f5;color:#fff;border:1px solid #a4b8c4;border-radius:4px;z-index:25;pointer-events:none;text-align:center;box-sizing:border-box}.d0801-preview .s0413-goal-visual img{display:block;width:100%;height:clamp(65px,18vh,140px);object-fit:contain}.d0801-preview .s0413-goal-visual strong{font-size:24px;color:#fff}.d0801-preview .s0413-goal-visual b{font-size:20px;color:#fff}.d0801-preview .s0413-goal-visual small,.d0801-preview .s0413-goal-visual span{font-size:13px;color:#fff}';goalStyle.textContent+='.d0801-preview .ig23-goal-portrait{width:64px;height:64px;background:#fff;color:#25354a;display:grid;place-items:center;overflow:hidden;border-radius:3px;font-weight:700}.d0801-preview .ig23-goal-portrait img{width:100%;height:100%;object-fit:contain}.d0801-preview .ig23-goal-portrait:empty{display:none}.d0801-preview .s0413-goal-visual:not([hidden]){width:min(300px,75%);gap:4px}.d0801-preview .s0413-goal-visual>img{height:clamp(40px,10vh,78px)}';dialog.append(goalStyle);const radar=el('canvas','d09-radar');radar.width=180;radar.height=112;radar.setAttribute('aria-label','선수 위치 미니맵');stage.append(radar);const replaySkip=el('button','d11-replay-skip','S · 건너뛰기');replaySkip.type='button';replaySkip.hidden=true;stage.append(replaySkip);const setPanel=el('section','d11-set-piece');setPanel.hidden=true;stage.append(setPanel);const derbyIntro=el('section','l27-derby-intro');derbyIntro.hidden=true; if(rivalry){
 const pair=context.teams.map(t=>t.id),teams=el('div','l27-derby-teams');
 for(const team of context.teams){const item=el('div','l27-derby-team');item.append(teamMark(team),el('strong','',team.name));teams.append(item)}
 derbyIntro.append(el('small','','RIVAL MATCH · '+rivalry.since+'년부터'),el('h3','',rivalry.name),teams,el('p','',derbyHistoryL27(pair)));
 try{if(typeof headToHeadL24==='function'&&typeof careerArchive!=='undefined'){const opponent=pair.find(id=>id!==context.manager),h=headToHeadL24(careerArchive.matches,context.manager,opponent);derbyIntro.append(el('small','',h.count?'내 커리어 상대 전적 · '+h.w+'승 '+h.d+'무 '+h.l+'패':'내 커리어 상대 전적 없음'));}}catch(_){}
 const skip=el('button','','건너뛰기');skip.type='button';skip.onclick=()=>{introRemaining=Math.min(introRemaining,.15);skip.blur()};derbyIntro.append(skip);stage.append(derbyIntro);
 const style=el('style');style.textContent='.d0801-preview .l27-derby-intro[hidden]{display:none!important}.d0801-preview .l27-derby-intro:not([hidden]){position:absolute;z-index:26;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,85%);box-sizing:border-box;padding:14px 18px;background:#172736f5;color:#fff;border:1px solid #b49a60;border-radius:4px;text-align:center;display:grid;gap:8px}.d0801-preview .l27-derby-intro :is(h3,p,small,strong){margin:0;color:#fff;overflow-wrap:anywhere}.d0801-preview .l27-derby-intro h3{font-size:19px}.d0801-preview .l27-derby-intro p{font-size:12px;line-height:1.5}.d0801-preview .l27-derby-intro small{font-size:11px;color:#f0d598}.d0801-preview .l27-derby-teams{display:grid;grid-template-columns:1fr 1fr;gap:12px}.d0801-preview .l27-derby-team{display:grid;justify-items:center;gap:4px;font-size:12px}.d0801-preview .l27-derby-intro button{justify-self:center;font-size:12px;padding:4px 12px}';dialog.append(style);
 }
 const footer=document.createElement('footer');const help=el('details','d13-controls-help'),summary=el('summary','','조작 안내');help.append(summary);const status=el('div','d11-controls');for(const [key,label] of [['↑↓←→','이동'],['E','달리기'],['S','패스 / 공 탈취'],['D','슈팅 · 헤딩 · 발리 / 태클'],['A','로빙 · 측면 크로스 / 슬라이딩'],['W','공간 스루패스'],['Q','압박 수비'],['Shift ×2','헛다리 / 바디 페인팅'],['Shift+방향키','컷인 / 턴'],['Z','개인기 (떼기)'],['Z+D','감아차기'],['C','크로스'],['X','원투 패스']]){const item=el('span','d11-control');item.append(el('kbd','',key),el('span','',label));status.append(item)}help.open=false;help.append(status);footer.append(help);const helpStyle=el('style');helpStyle.textContent=".d0801-preview>footer{position:relative}.d0801-preview .d13-controls-help{position:relative;flex:none}.d0801-preview .d13-controls-help summary{padding:6px 10px;border:1px solid #637689;border-radius:3px;white-space:nowrap;line-height:1.4}.d0801-preview .d13-controls-help:not([open]) .d11-controls{display:none!important}.d0801-preview .d13-controls-help[open] .d11-controls{position:absolute;bottom:calc(100% + 8px);right:0;z-index:35;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;width:min(440px,calc(96vw - 24px));max-height:45vh;overflow:auto;padding:12px;background:#172736;color:#fff;border:1px solid #637689;border-radius:4px;box-sizing:border-box}.d0801-preview .d11-control{display:flex;align-items:center;gap:8px;font-size:12px;line-height:1.4;min-width:0;white-space:normal}.d0801-preview .d11-control kbd{flex:none;min-width:24px;padding:3px 5px;text-align:center;background:#e8eef4;color:#172736;border-radius:3px;font:600 11px inherit}.d0801-preview .d11-control>span{color:#fff;overflow-wrap:anywhere;white-space:normal;min-width:0;flex:1}";dialog.append(helpStyle);const settings=el('div','d11-match-settings');footer.append(settings);
 if(autoPlay){help.hidden=true;const mode=el('span','d11-auto-label','AUTO PLAY');const speed=document.createElement('select');speed.setAttribute('aria-label','자동 경기 배속');for(const v of [1,2,4]){const o=document.createElement('option');o.value=String(v);o.textContent=v+'×';speed.append(o)}speed.onchange=()=>{autoSpeed=Number(speed.value)||1;speed.blur()};const pause=el('button','','일시정지');pause.type='button';pause.setAttribute('aria-pressed','false');pause.onclick=()=>{autoPaused=!autoPaused;pause.textContent=autoPaused?'재개':'일시정지';pause.setAttribute('aria-pressed',String(autoPaused))};settings.append(mode,speed,pause);}

 let cameraMode='broadcast';const view={x:W/2,y:H/2,zoom:1.5,mode:'broadcast'};const toggle=document.createElement('select');toggle.setAttribute('aria-label','카메라 시점');for(const [value,label] of [['broadcast','중계형 카메라'],['ball','공 추적'],['player','선수 중심'],['full','전체 경기장']]){const opt=document.createElement('option');opt.value=value;opt.textContent=label;toggle.append(opt)}toggle.value=cameraMode;settings.append(toggle);const manage=el('button','','전술 · 선수 교체');manage.type='button';settings.append(manage);const sound=el('div','d11-sound'),soundToggle=el('button','',audio?.enabled?'소리 켜짐':'소리 꺼짐'),soundVolume=el('input');soundToggle.type='button';soundToggle.setAttribute('aria-pressed',String(!!audio?.enabled));soundToggle.disabled=!audio;soundToggle.onclick=()=>{audio.setEnabled(!audio.enabled);soundToggle.textContent=audio.enabled?'소리 켜짐':'소리 꺼짐';soundToggle.setAttribute('aria-pressed',String(audio.enabled))};soundVolume.type='range';soundVolume.min=0;soundVolume.max=100;soundVolume.value=Math.round((audio?.volume??.55)*100);soundVolume.setAttribute('aria-label','경기 음량');soundVolume.disabled=!audio;soundVolume.oninput=()=>audio?.setVolume(Number(soundVolume.value)/100);sound.append(soundToggle,soundVolume);settings.append(sound);dialog.append(header,stage,footer);const hudStyle=el('style');const rivalStyle=el('style');rivalStyle.textContent='.d0801-preview .l22-live-rival{font-size:10px;line-height:1.25;color:#f0d598;text-align:center;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}html[data-elevos-theme=light] .d0801-preview .l22-live-rival,html[data-elevos-theme=soft] .d0801-preview .l22-live-rival{color:#75551b!important}';dialog.append(rivalStyle);hudStyle.textContent="\n.d0801-preview .d09-match-header{display:flex;align-items:center;gap:8px;padding:8px 12px;min-width:0;background:#172736;color:#fff}\n.d0801-preview .d09-scoreboard{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:12px;flex:1;min-width:0}\n.d0801-preview .d09-team{display:flex;align-items:center;gap:8px;min-width:0}\n.d0801-preview .d09-away{justify-content:flex-end;text-align:right}\n.d0801-preview .d09-team strong{font-size:13px;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;color:#fff}\n.d0801-preview .d11-team-mark{flex:none;font-size:11px}.d0801-preview .d11-team-mark.l14-has-crest{display:grid;place-items:center;width:30px;height:34px;background:#fff;border:1px solid #c8d0d8;border-radius:3px;box-sizing:border-box}.d0801-preview .d11-team-mark.l14-has-crest .crest-identity{display:block;width:23px!important;height:27px!important;min-width:0!important}.d0801-preview .d11-team-mark.l14-has-crest svg{display:block;width:100%;height:100%;object-fit:contain}.d0801-preview .d09-score-center{width:88px;flex:none}.d0801-preview .d09-team strong{font-weight:650}.d0801-preview .d09-team .d09-red:empty{display:none}\n.d0801-preview .d09-score-center{display:flex;flex-direction:column;align-items:center;min-width:88px;gap:2px}\n.d0801-preview .d09-score{font-size:24px;line-height:1.1;font-variant-numeric:tabular-nums;color:#fff;white-space:nowrap}\n.d0801-preview .d09-time{font-size:11px;color:#dbe5ee;white-space:nowrap;font-variant-numeric:tabular-nums}\n.d0801-preview .d09-match-header>button{font-size:12px;min-height:32px;white-space:nowrap}\n.d0801-preview>footer{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:8px 12px;background:#172736;color:#fff;min-width:0}\n.d0801-preview .d09-player-hud{display:grid;grid-template-columns:minmax(112px,1.4fr) minmax(72px,1fr) minmax(72px,1fr);align-items:center;gap:12px;flex:1 1 300px;min-width:0}\n.d0801-preview .d09-player-identity{display:flex;align-items:center;gap:8px;min-width:0}\n.d0801-preview .d11-player-detail{display:flex;flex-direction:column;gap:2px;min-width:0}\n.d0801-preview .d11-player-detail strong{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}\n.d0801-preview .d11-player-detail span,.d0801-preview .d09-meter-label{font-size:11px;color:#dbe5ee}\n.d0801-preview .d09-meter{min-width:0}\n.d0801-preview .d09-meter-label{display:flex;justify-content:space-between;gap:4px;font-variant-numeric:tabular-nums}\n.d0801-preview .d09-meter progress{display:block;width:100%;height:5px;accent-color:#78ad8c}\n.d0801-preview .d09-power progress{accent-color:#e6bd73}\n.d0801-preview .d11-match-settings{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}\n.d0801-preview .d11-match-settings :is(button,select){font-size:12px;min-height:30px;max-width:100%}\n.d0801-preview .d13-controls-help summary{font-size:12px;cursor:pointer;color:#fff}\n.d0801-preview .d09-red{color:#ffb2b2;font-size:11px;white-space:nowrap}\n@media(max-width:760px){.d0801-preview .d09-match-header{flex-wrap:wrap;gap:6px}.d0801-preview .d09-scoreboard{flex-basis:100%;gap:6px}.d0801-preview .d09-score-center{min-width:64px}.d0801-preview .d09-team strong{font-size:12px}.d0801-preview .d09-player-hud{flex-basis:100%;gap:8px}.d0801-preview>footer{gap:6px 10px}}\n";hudStyle.textContent+=`\nhtml[data-elevos-theme="light"] body dialog.d0801-preview :is(.d09-match-header,footer){background:#f2f5f9!important;color:#24364c!important;padding:6px 12px!important;}\nhtml[data-elevos-theme="light"] body dialog.d0801-preview .d09-score-center{background:#fff!important;border-color:#aab6c4!important;}\nhtml[data-elevos-theme="light"] body dialog.d0801-preview :is(.d09-team strong,.d09-score,.d11-player-detail strong,.d13-controls-help summary){color:#24364c!important;}\nhtml[data-elevos-theme="light"] body dialog.d0801-preview :is(.d09-time,.d11-player-detail span,.d09-meter-label,.d09-meter-label span){color:#475569!important;}\nhtml[data-elevos-theme="light"] body dialog.d0801-preview .d09-red{color:#a61b32!important;}\nhtml[data-elevos-theme="light"] body dialog.d0801-preview .d11-match-settings :is(button,select),html[data-elevos-theme="light"] body dialog.d0801-preview .d13-controls-help summary{background:#fff!important;color:#24364c!important;border:1px solid #aab6c4!important;min-height:32px;box-sizing:border-box;}\nhtml[data-elevos-theme="light"] body dialog.d0801-preview .d09-meter progress{background:#d8e0e8!important;}\nhtml[data-elevos-theme="light"] body dialog.d0801-preview .d09-meter progress::-webkit-progress-bar{background:#d8e0e8!important;}\nhtml[data-elevos-theme="light"] body dialog.d0801-preview .d09-home{justify-content:flex-end;}\nhtml[data-elevos-theme="light"] body dialog.d0801-preview .d09-away{justify-content:flex-start;}\n`;dialog.append(hudStyle);
 const classicUI=root.ElevosClassicMatchR41?.create?.(stage);
 const eventPlayers=new Map();
 context.teams.forEach((team,teamIndex)=>{for(const p of [...(team.players||[]),...(team.bench||[])])eventPlayers.set(p.id,{...p,teamIndex});});
 for(const p of pawns)eventPlayers.set(p.id,{...p});
 let seenDiscipline=0,seenSubstitutions=0;
 const notifyMatchEvents=()=>{
  if(!classicUI)return;
  for(;seenDiscipline<match.discipline.length;seenDiscipline++){
   const event=match.discipline[seenDiscipline];if(!event.card)continue;
   const p=pawns.find(player=>player.id===event.playerId)||eventPlayers.get(event.playerId);
   classicUI.showCard({card:event.card,name:p?.name||'선수',team:context.teams[p?.teamIndex]?.name||'',minute:Math.floor(event.second/60),secondYellow:event.card==='red'&&(p?.yellowCards||0)>=2});
  }
  for(;seenSubstitutions<match.substitutions.length;seenSubstitutions++){
   const event=match.substitutions[seenSubstitutions],incoming=pawns.find(p=>p.id===event.in)||eventPlayers.get(event.in),outgoing=eventPlayers.get(event.out);
   classicUI.showSubstitution({inName:incoming?.name||'투입 선수',outName:outgoing?.name||'교체 선수',team:context.teams.find(t=>t.id===context.manager)?.name||'',minute:Math.floor(event.second/60)});
  }
 };
 const replayBuffer=[];let replay=null,replaySampleAt=-Infinity,goalDisplayRemaining=0;let observer=null,closed=false,raf=0,last=0,clock=0,accumulator=0,lastHUD=-Infinity,lastRadar=-Infinity,managementOpen=false;const FIXED_STEP=1/60;const introDuration=rivalry?4.8:2.4;let introRemaining=introDuration,outroRemaining=1.5,tackleRequested=false,standingUntil=-Infinity;const keys=new Set(),defensiveKeys=new Set();let bufferedKick=null,zUsed=false,finesseCharge=false,skipHeld=false,lastShiftTap=-Infinity,shiftUsed=false,shiftPlayer=null;const controls=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyS','KeyW','KeyA','KeyD','KeyQ','KeyZ','KeyC','KeyX','ShiftLeft','ShiftRight']);const kickKeys={KeyS:'pass',KeyW:'through',KeyA:'lob',KeyD:'shot',KeyC:'cross'},chargeStart=new Map(),chargeAim=new Map();
 const hud=el('div','d09-player-hud'),identity=el('div','d09-player-identity'),playerName=el('strong'),playerMeta=el('span'),possession=el('span','d09-possession');
 const playerNumber=el('span','d11-player-number','–'),playerDetail=el('div','d11-player-detail');playerDetail.append(playerName,playerMeta,possession);const portrait=el('div','ig10-portrait'),portraitFrame=el('div','ig10-portrait-frame');portraitFrame.append(portrait,playerNumber);identity.append(portraitFrame,playerDetail);hud.append(identity);
 const meter=(label,cls)=>{const group=el('div','d09-meter '+cls),row=el('div','d09-meter-label'),value=el('span'),bar=el('progress');bar.max=100;bar.value=0;bar.setAttribute('aria-label',label);row.append(el('span','',label),value);group.append(row,bar);hud.append(group);return {bar,value}};
 const stamina=meter('체력','d09-stamina'),powerMeter=meter('킥 강도','d09-power');footer.prepend(hud);
 const portraitStyle=el('style');portraitStyle.textContent=`.d0801-preview .ig10-portrait-frame{position:relative;flex:0 0 64px;width:64px;height:64px;overflow:hidden;background:linear-gradient(145deg,#e4e9ef,#aab6c3);border:1px solid #8797a7;border-radius:3px}.d0801-preview .ig10-portrait{width:100%;height:100%;display:grid;place-items:center;overflow:hidden;color:#34465a;font-size:15px;font-weight:700}.d0801-preview .ig10-portrait>span{position:relative;display:block;flex:none;overflow:hidden;border-radius:0!important}.d0801-preview .ig10-portrait .face-fallback{position:absolute;inset:0}.d0801-preview .ig10-portrait-frame .d11-player-number{position:absolute;bottom:0;left:0;z-index:2;background:#203246;color:white;padding:2px 5px;font-size:10px;line-height:1.3}.d0801-preview .d09-player-identity{gap:10px}.d0801-preview .d09-player-hud{grid-template-columns:minmax(150px,1.5fr) minmax(65px,1fr) minmax(65px,1fr)}.d0801-preview .d11-player-detail strong{font-size:14px}.d0801-preview .d09-possession{display:none}@media(max-width:480px){.d0801-preview .ig10-portrait-frame{width:48px;height:50px;flex-basis:48px}.d0801-preview .ig10-portrait>span{transform:scale(.75)}.d0801-preview .d09-player-hud{grid-template-columns:minmax(125px,1.5fr) minmax(45px,1fr) minmax(45px,1fr);gap:6px}}`;dialog.append(portraitStyle);const v05Style=el('style');v05Style.textContent=`.d0801-preview .d09-match-header{padding:5px 10px;gap:8px}.d0801-preview .d09-score-center{gap:0;min-width:72px;width:72px}.d0801-preview .d09-score{font-size:21px}.d0801-preview .d09-team strong{font-size:12px}.d0801-preview .d11-team-mark.l14-has-crest{width:26px;height:29px}.d0801-preview>footer{padding:5px 10px;gap:6px 12px}.d0801-preview .d09-meter progress{height:5px;border-radius:0;overflow:hidden}.d0801-preview .d09-meter-label{font-size:10px}.d0801-preview .d11-player-detail strong{font-size:13px}.d0801-preview .d09-radar{width:clamp(112px,15vw,170px);height:auto;border:1px solid #ffffff42;border-radius:2px;opacity:.9;pointer-events:none}.d0801-preview .d11-match-settings :is(button,select){font-size:11px;min-height:27px}.d0801-preview .ig10-portrait-frame{background:#f5f6f7;border-radius:2px}@media(max-width:760px){.d0801-preview .d09-score-center{min-width:58px;width:58px}.d0801-preview .d09-team strong{font-size:11px}}`;dialog.append(v05Style);
 const ig22Style=el('style');ig22Style.textContent=`
 body dialog.d0801-preview[open]{display:flex;flex-direction:column;overflow:hidden}
 body dialog.d0801-preview:not(:fullscreen)[open]{height:97dvh;max-height:97dvh}
 body dialog.d0801-preview[open]>header,body dialog.d0801-preview[open]>footer{flex:0 0 auto}
 body dialog.d0801-preview[open] .d0801-stage{flex:1 1 0;height:auto;min-height:0;max-height:none}
 body dialog.d0801-preview .d09-match-header{gap:8px!important;padding:4px 10px!important;min-height:38px;box-sizing:border-box}
 body dialog.d0801-preview .d09-scoreboard{max-width:650px;margin-inline:auto;gap:10px}
 body dialog.d0801-preview .d09-home{justify-content:flex-end}
 body dialog.d0801-preview .d09-away{justify-content:flex-start}
 body dialog.d0801-preview .d09-score-center{min-width:74px;width:74px;gap:1px}
 body dialog.d0801-preview .d09-score{font-size:20px;letter-spacing:1px}
 body dialog.d0801-preview>footer{padding:4px 10px!important;gap:6px 12px;justify-content:space-between}
 body dialog.d0801-preview .d09-player-hud{flex:0 1 420px;grid-template-columns:minmax(130px,1.55fr) minmax(55px,1fr) minmax(55px,1fr);gap:9px}
 body dialog.d0801-preview .ig10-portrait-frame{width:52px;height:54px;flex-basis:52px;background:#fff}
 body dialog.d0801-preview .ig10-portrait>span{transform:scale(.82)}
 body dialog.d0801-preview .d09-meter progress{appearance:none;-webkit-appearance:none;height:6px;border:0;border-radius:1px;background:#35434a;overflow:hidden}
 body dialog.d0801-preview .d09-meter progress::-webkit-progress-bar{background:#35434a}
 body dialog.d0801-preview .d09-stamina progress::-webkit-progress-value{background:linear-gradient(90deg,#4c9559,#a3d17d)}
 body dialog.d0801-preview .d09-power progress::-webkit-progress-value{background:linear-gradient(90deg,#e8bd4a,#e96a39)}
 body dialog.d0801-preview .d09-stamina progress::-moz-progress-bar{background:#76b66b}
 body dialog.d0801-preview .d09-power progress::-moz-progress-bar{background:#e5b349}
 body dialog.d0801-preview .d09-radar{position:absolute;left:auto!important;right:10px!important;bottom:10px!important;top:auto!important;width:clamp(115px,14vw,164px);height:auto;opacity:.96;pointer-events:none}
 body dialog.d0801-preview .d11-match-settings{margin-left:auto;gap:5px}
 body dialog.d0801-preview .d11-sound input{width:52px;max-width:12vw}
 @media(max-width:760px){body dialog.d0801-preview .d09-scoreboard{max-width:none;flex-basis:100%}body dialog.d0801-preview .d09-player-hud{flex:1 1 100%}body dialog.d0801-preview .d11-match-settings{margin-left:0}body dialog.d0801-preview .d09-radar{width:105px;right:6px!important;bottom:6px!important}}
 @media(max-width:420px){body dialog.d0801-preview .d09-player-hud{grid-template-columns:minmax(110px,1.4fr) minmax(42px,1fr) minmax(42px,1fr);gap:5px}body dialog.d0801-preview .ig10-portrait-frame{width:42px;height:46px;flex-basis:42px}body dialog.d0801-preview .ig10-portrait>span{transform:scale(.66)}}
 `;dialog.append(ig22Style);

 const setText=(n,v)=>{if(n.textContent!==v)n.textContent=v};
 let portraitId=null;
 const refreshHUD=(power=0)=>{if(portraitId!==selected?.id){portraitId=selected?.id;portrait.replaceChildren();try{const original=typeof players!=='undefined'&&Array.isArray(players)?players.find(p=>p.id===portraitId):null;if(original&&typeof avatar==='function'){const template=document.createElement('template');template.innerHTML=avatar(original,64);portrait.append(template.content);}else{portrait.textContent=selected?.position||'–';}}catch(e){portrait.textContent=selected?.position||'–';}portrait.setAttribute('aria-label',selected?.name||'선수 미선택');}const v=hudSnapshot(match,pawns,ball,selected,power);setText(playerNumber,String(selected?.number??'–'));setText(playerName,v.name);setText(playerMeta,v.meta);setText(possession,v.possession);setText(stamina.value,v.fitness+'%');setText(powerMeter.value,v.power+'%');stamina.bar.dataset.low=String(v.fitness<25);powerMeter.bar.dataset.high=String(v.power>90);if(stamina.bar.value!==v.fitness)stamina.bar.value=v.fitness;if(powerMeter.bar.value!==v.power)powerMeter.bar.value=v.power};
 let lastControlSwitch=-Infinity;
 const selectPlayer=p=>{if(!p||!p.own||p.sentOff||p===selected)return false;lastControlSwitch=clock;if(selected){selected.selected=false;selected.moving=false;selected.kickGauge=null}if(bufferedKick?.id!==p.id)bufferedKick=null;selected=p;p.selected=true;chargeStart.clear();chargeAim.clear();tackleRequested=false;refreshHUD();return true};
 const cancelLostCharge=()=>{if(!chargeStart.size||selected&&!selected.sentOff&&ball.ownerId===selected.id&&!ball.ruleEvent)return;chargeStart.clear();chargeAim.clear();finesseCharge=false;if(selected)selected.kickGauge=null;};
 const keydown=e=>{if(autoPlay||managementOpen)return;if(!controls.has(e.code)||e.ctrlKey||e.metaKey||e.altKey||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;e.preventDefault();if(help.open)help.open=false;if(e.code==='KeyS'&&skipHeld){if(e.repeat)return;skipHeld=false;}if(e.code==='KeyS'&&(replay||goalDisplayRemaining>0)){if(!e.repeat){skipHeld=true;stopReplay();}return}if(introRemaining>0||replay||goalDisplayRemaining>0||match.phase!=='play')return;if(e.repeat){if(e.code.startsWith('Arrow')||e.code==='KeyE')keys.add(e.code);return;}audio?.start();if(e.code==='ShiftLeft'||e.code==='ShiftRight'){if(keys.has('ShiftLeft')||keys.has('ShiftRight')){keys.add(e.code);return}keys.add(e.code);const now=performance.now(),same=shiftPlayer===selected?.id;shiftUsed=false;if(same&&now-lastShiftTap<=280){shiftUsed=feintDribble(ball,selected,keys,true);lastShiftTap=-Infinity;}else{lastShiftTap=now;shiftPlayer=selected?.id;}return}if(e.code.startsWith('Arrow')&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&!shiftUsed){keys.add(e.code);if(feintDribble(ball,selected,keys,false)){shiftUsed=true;lastShiftTap=-Infinity;}return}if(e.code==='KeyQ'){if(ball.ownerId!==selected?.id&&ball.targetId!==selected?.id)selectPlayer(defensiveControl(pawns,ball,selected));keys.add(e.code);return}if(e.code==='KeyX'){if(!e.repeat&&oneTwoPass(ball,selected,pawns.filter(p=>!p.sentOff),keys))selectPlayer(chooseControl(pawns,ball,selected,false,true));return}if(e.code==='KeyZ'){keys.add('KeyZ');zUsed=chargeStart.has('KeyD')||bufferedKick?.code==='KeyD';if(zUsed){finesseCharge=true;bufferedKick?.aim.add('KeyZ')}return}if(e.code==='KeyD'&&keys.has('KeyZ')){zUsed=true;finesseCharge=true}else if(e.code==='KeyD'){finesseCharge=false}if(!e.repeat&&e.code==='KeyD'&&!keys.has('KeyZ')&&aerialFinish(ball,selected,pawns,keys))return;if(!e.repeat&&e.code==='KeyA'&&ball.ownerId!==selected?.id&&!(ball.ownerId==null&&ball.targetId===selected?.id)){if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(k=>keys.has(k)))selectPlayer(defensiveControl(pawns,ball,selected));beginSlide(selected,ball,keys);defensiveKeys.add(e.code);return}if(!e.repeat&&e.code==='KeyS'&&ball.ownerId!==selected?.id&&!(ball.ownerId==null&&ball.targetId===selected?.id)){selectPlayer(defensiveControl(pawns,ball,selected));tackleRequested='stand';standingUntil=clock+.55;defensiveKeys.add(e.code);keys.add(e.code);return}if(!e.repeat&&ball.ownerId==null&&ball.targetId===selected?.id&&['KeyS','KeyW','KeyD','KeyA','KeyC'].includes(e.code)){bufferedKick={code:e.code,id:selected.id,at:performance.now(),released:false,aim:new Set(keys)};keys.add(e.code);return}if(!e.repeat&&e.code==='KeyD'&&ball.ownerId!==selected?.id){tackleRequested=true;defensiveKeys.add(e.code);return}if(kickKeys[e.code]&&!e.repeat&&ball.ownerId===selected?.id&&!chargeStart.size){chargeStart.set(e.code,performance.now());chargeAim.set(e.code,new Set(keys));}keys.add(e.code)};
 const keyup=e=>{if(autoPlay)return;if(e.code==='KeyS'&&skipHeld){skipHeld=false;keys.delete(e.code);chargeStart.delete(e.code);chargeAim.delete(e.code);return}if(defensiveKeys.delete(e.code)){keys.delete(e.code);chargeStart.delete(e.code);chargeAim.delete(e.code);return}if(managementOpen||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')){keys.delete(e.code);chargeStart.delete(e.code);chargeAim.delete(e.code);return}if(controls.has(e.code)){e.preventDefault();if(e.code==='KeyZ'){const wasHeld=keys.delete('KeyZ');if(wasHeld&&!zUsed&&match.phase==='play'&&!replay)feintDribble(ball,selected,keys);return}if(bufferedKick?.code===e.code){bufferedKick.released=true;bufferedKick.power=Math.max(.15,kickCharge(bufferedKick.at,performance.now()));bufferedKick.aim=releaseAimQA02(bufferedKick.aim,keys,e.code==='KeyD'&&finesseCharge);}if(match.phase==='play'&&chargeStart.has(e.code)){const power=kickCharge(chargeStart.get(e.code),performance.now()),aim=releaseAimQA02(chargeAim.get(e.code),keys,e.code==='KeyD'&&finesseCharge);chargeStart.delete(e.code);chargeAim.delete(e.code);if(kickBall(ball,selected,pawns.filter(p=>!p.sentOff),kickKeys[e.code],power,aim))selectPlayer(chooseControl(pawns,ball,selected,false,true))}keys.delete(e.code)}};
 const clearKeys=()=>{for(const p of pawns)p.kickGauge=null;lastShiftTap=-Infinity;shiftUsed=false;shiftPlayer=null;zUsed=false;finesseCharge=false;audio?.refresh();tackleRequested=false;standingUntil=-Infinity;bufferedKick=null;defensiveKeys.clear();keys.clear();chargeStart.clear();chargeAim.clear();last=0;accumulator=0};
 const stopReplay=()=>{audio?.setReplay?.(false);if(!replay&&goalDisplayRemaining<=0)return;goalVisual.hidden=true;goalDisplayRemaining=0;replay=null;replayBuffer.length=0;replaySampleAt=-Infinity;replaySkip.hidden=true;manage.disabled=false;toggle.disabled=false;clearKeys();if(match.phase==='restart'&&match.restart?.kind==='goal')match.pause=Math.min(match.pause,.15);updateCameraMode(view,cameraMode,ball,selected,match,pawns,.1);const ctx=pitchCtx;if(ctx)draw(ctx,canvas.width,canvas.height,view.zoom,pawns,ball,view,clock);updateScore()};replaySkip.onclick=()=>{stopReplay();replaySkip.blur();};
 let shownPiece=null,manualKeeper=null;
 const finishPiece=()=>{
  const piece=match.setPiece;if(match.phase!=='setPiece'||!piece)return;
  const kicker=pawns.find(p=>p.id===piece.kickerId),keeper=pawns.find(p=>p.id===piece.keeperId);
  if(!kicker){match.phase='play';match.setPiece=null;match.message='';setPanel.hidden=true;shownPiece=null;manage.disabled=false;toggle.disabled=false;clearKeys();return}
  const aim=autoPlay?[-1,0,1][Math.floor(Math.random()*3)]:piece.attacking?piece.aim:[-1,0,1][Math.floor(Math.random()*3)];
  if(!autoPlay&&!piece.attacking&&keeper){keeper.y=H/2+piece.aim*2.35;keeper.saveCooldown=0;triggerMotion(keeper,'dive',keeper.facing);keeper.diveDirection=piece.aim||1;keeper.diveTimer=.86;keeper.diveHeight=1;manualKeeper={id:keeper.id,remaining:1.25};selectPlayer(keeper)}
  match.phase='play';match.message='';match.setPiece=null;
  if(!setPieceShot(ball,kicker,pawns,aim,autoPlay?.62:piece.attacking?piece.power:.62)){ball.ownerId=kicker.id}
  ball.challengeCooldown=1.1;setPanel.hidden=true;shownPiece=null;manage.disabled=false;toggle.disabled=false;clearKeys();
 };
 const renderPiece=()=>{
  const piece=match.setPiece;if(!piece)return;
  if(autoPlay){if(shownPiece!==piece){shownPiece=piece;piece.remaining=Math.min(piece.remaining,1.2);setPanel.replaceChildren(el('strong','','AI · '+(piece.kind==='penalty'?'페널티킥':'프리킥')));setPanel.hidden=false;manage.disabled=true;toggle.disabled=true;}return;}
  if(shownPiece!==piece){shownPiece=piece;setPanel.replaceChildren();setPanel.hidden=false;manage.disabled=true;toggle.disabled=true;
   setPanel.append(el('strong','', (piece.kind==='penalty'?'페널티킥':'프리킥')+' · '+(piece.attacking?'슈팅 방향 선택':'선방 방향 선택')));
   const directions=el('div','d11-piece-directions');
   for(const [v,label] of [[-1,'위쪽'],[0,'중앙'],[1,'아래쪽']]){const button=el('button','',label);button.type='button';button.setAttribute('aria-pressed',String(piece.aim===v));button.onclick=()=>{piece.aim=v;for(const b of directions.children)b.setAttribute('aria-pressed',String(b===button))};directions.append(button)}
   setPanel.append(directions);
   if(piece.attacking){const label=el('label','','슈팅 파워'),range=el('input');range.type='range';range.min=10;range.max=100;range.value=60;range.setAttribute('aria-label','슈팅 파워');range.oninput=()=>piece.power=Number(range.value)/100;label.append(range);setPanel.append(label)}
   const confirm=el('button','',piece.attacking?'슈팅':'선방');confirm.type='button';confirm.onclick=finishPiece;setPanel.append(confirm,el('small','d11-piece-timer'));
  }
  setText(setPanel.querySelector('.d11-piece-timer'),Math.ceil(piece.remaining)+'초 후 자동 진행');
 };
 const management=el('section','d10-management');management.hidden=true;management.setAttribute('aria-label','전술 및 선수 교체');stage.append(management);
 const closeManagement=()=>{managementOpen=false;management.hidden=true;classicUI?.setObscured(false);clearKeys();manage.focus()};
 const openManagement=()=>{
  if(introRemaining>0||match.phase==='finished'||replay||match.phase==='setPiece')return;
  managementOpen=true;clearKeys();classicUI?.setObscured(true);notifyMatchEvents();management.hidden=false;management.replaceChildren();
  const heading=el('header','r41-management-heading'),headingText=el('div'),close=el('button','','경기 재개');
  headingText.append(el('h3','',match.phase==='halftime'?'하프타임':'전술 · 선수 교체'),el('p','',context.teams[0].name+'  '+match.score.join(' : ')+'  '+context.teams[1].name));
  close.type='button';close.onclick=closeManagement;heading.append(headingText,close);management.append(heading);
  const body=el('div','r41-management-body'),subs=el('section','r41-substitution-panel'),tactics=el('section','r41-tactics-panel');body.append(subs,tactics);management.append(body);
  const ownTeam=context.teams.find(t=>t.id===context.manager),current=pawns.find(p=>p.own)?.tactics||ownTeam.tactics,draft={...current};
  tactics.append(el('h3','','전술 설정'));
  const mentalityLabel=el('label','','공격 · 수비 성향'),mentality=el('select');mentality.setAttribute('aria-label','공격 수비 성향');
  for(const [v,label] of [['defend','수비적'],['balanced','균형'],['attack','공격적']]){const o=el('option','',label);o.value=v;mentality.append(o)}mentality.value=draft.mentality;mentality.onchange=()=>draft.mentality=mentality.value;mentalityLabel.append(mentality);tactics.append(mentalityLabel);
  for(const [k,label] of [['width','공격 폭'],['line','수비 라인'],['tempo','공격 템포'],['passing','패스 방식'],['pressure','압박 강도']]){
   const row=el('label','d10-tactic-row'),output=el('span','',label+' '+draft[k]),input=el('input');input.type='range';input.min=0;input.max=100;input.step=5;input.value=draft[k];input.setAttribute('aria-label',label);input.oninput=()=>{draft[k]=Number(input.value);output.textContent=label+' '+draft[k]};row.append(output,input);tactics.append(row);
  }
  const apply=el('button','','전술 적용');apply.type='button';apply.onclick=()=>{applyMatchTactics(pawns,draft);apply.textContent='적용 완료'};tactics.append(apply);
  const subTitle=el('h3','','선수 교체 · '+match.substitutions.length+'/5'),outSelect=el('select'),inSelect=el('select'),feedback=el('p','r41-sub-feedback');feedback.setAttribute('role','status');
  const outLabel=el('label','','나갈 선수'),inLabel=el('label','','들어올 선수'),comparison=el('div','r41-sub-comparison');
  outSelect.setAttribute('aria-label','교체할 선수');inSelect.setAttribute('aria-label','투입할 선수');outLabel.append(outSelect);inLabel.append(inSelect);
  const addOption=(select,p)=>{const option=el('option','',p.position+' · '+p.name);option.value=String(p.id);select.append(option)};
  const used=new Set([...pawns.map(p=>p.id),...match.substitutions.flatMap(e=>[e.in,e.out])]);
  for(const p of pawns.filter(p=>p.own&&!p.sentOff))addOption(outSelect,p);
  const swap=el('button','','선수 교체');swap.type='button';
  const playerSummary=(p,label)=>{
   const card=el('section','r41-sub-player');card.append(el('small','',label));
   if(!p){card.append(el('strong','','교체 가능한 선수 없음'));return card;}
   const name=el('strong','',p.name),position=el('span','r41-sub-position',p.position),rating=el('b','r41-sub-rating',String(Math.round(p.ovr||0))),ratingLabel=el('span','','능력치');
   const top=el('div','r41-sub-player-name');top.append(position,name);const stats=el('div','r41-sub-player-stats');stats.append(ratingLabel,rating);
   const stamina=el('label','r41-sub-stamina','체력 '+Math.round(p.fitness||0)),bar=el('progress');bar.max=100;bar.value=Math.max(0,Math.min(100,p.fitness||0));bar.setAttribute('aria-label',p.name+' 체력');bar.dataset.low=String(bar.value<35);stamina.append(bar);card.append(top,stats,stamina);
   if(p.yellowCards)card.append(el('small','r41-sub-caution','경고 '+p.yellowCards+'회'));
   return card;
  };
  const refreshComparison=()=>{
   const out=outSelect.value!==''?pawns.find(p=>p.id===Number(outSelect.value)&&p.own&&!p.sentOff):null,incoming=inSelect.value!==''?ownTeam.bench?.find(p=>p.id===Number(inSelect.value)):null;
   comparison.replaceChildren(playerSummary(out,'OUT · 나갈 선수'),playerSummary(incoming,'IN · 들어올 선수'));
   swap.disabled=match.substitutions.length>=5||!out||!incoming;
   feedback.textContent=match.substitutions.length>=5?'교체 횟수를 모두 사용했습니다.':!incoming?'해당 포지션에 교체할 수 있는 후보가 없습니다.':'';
  };
  const refreshBench=()=>{inSelect.replaceChildren();const out=outSelect.value!==''?pawns.find(p=>p.id===Number(outSelect.value)&&p.own&&!p.sentOff):null;for(const p of ownTeam.bench||[])if(!used.has(p.id)&&out&&(out.position==='GK')===(p.position==='GK'))addOption(inSelect,p);inSelect.disabled=!inSelect.options.length;refreshComparison()};
  outSelect.onchange=refreshBench;inSelect.onchange=refreshComparison;refreshBench();
  swap.onclick=()=>{
   if(!outSelect.value||!inSelect.value){feedback.textContent='교체 가능한 후보 선수를 확인하세요.';return}
   const outId=Number(outSelect.value),next=substitutePlayer(context,match,pawns,ball,outId,Number(inSelect.value));if(!next){feedback.textContent='교체할 수 없습니다.';return}
   if(selected?.id===outId)selectPlayer(next);openManagement();
  };
  subs.append(subTitle,outLabel,inLabel,comparison,swap,feedback);close.focus();
 };
 manage.onclick=()=>{if(!exitPrompt.hidden)return;managementOpen?closeManagement():openManagement()};
 const updateScore=()=>{notifyMatchEvents();const v=hudSnapshot(match,pawns,ball,selected);setText(score,v.score);setText(time,v.half+' · '+v.time);setText(homeRed,v.reds[0]?'퇴장 '+v.reds[0]:'');setText(awayRed,v.reds[1]?'퇴장 '+v.reds[1]:'');let message=v.message;if(match.restart?.kind==='goal'){const e=match.events[match.events.length-1],scorer=pawns.find(p=>p.id===e?.playerId);const assist=pawns.find(p=>p.id===e?.assistId);message=goalMomentLabel(match,e)+' · '+match.score.join(' : ')+(scorer?' · '+scorer.name:'')+(e?.ownGoal?' (자책골)':assist?' · 도움 '+assist.name:'')}setText(banner,message);banner.hidden=!message;banner.dataset.kind=match.restart?.kind||match.phase};
 const renderBudget={level:0,avg:1/60,time:0};const frameStats={fps:0,meanMs:0,peakMs:0,slowFrames:0,count:0,sum:0,peak:0,slow:0};
 const tick=now=>{
  if(closed)return;
  if(document.hidden||managementOpen||autoPaused){last=0;accumulator=0;raf=root.requestAnimationFrame(tick);return}
  const rawFrame=last?Math.max(0,now-last):0,frame=Math.min(.15,rawFrame/1000);last=now;
  classicUI?.setObscured(introRemaining>0||goalDisplayRemaining>0||!!replay||managementOpen||match.phase==='setPiece'||match.phase==='finished');classicUI?.tick(frame);
  if(sampleFrameQA01(frameStats,rawFrame)){canvas.dataset.fps=String(frameStats.fps);canvas.dataset.frameMs=String(frameStats.meanMs);canvas.dataset.peakMs=String(frameStats.peakMs);canvas.dataset.slowFrames=String(frameStats.slowFrames);canvas.dataset.renderLevel=String(renderBudget.level);}
  if(match.phase==='play'&&!replay&&introRemaining<=0&&renderBudgetQL09(renderBudget,frame)){view.renderLevel=renderBudget.level;resize(false);}
  if(introRemaining>0){
   introRemaining=Math.max(0,introRemaining-frame);accumulator=0;
   const ctx=pitchCtx;view.zoom=1.05+(1-introRemaining/introDuration)*.45;
   if(ctx)draw(ctx,canvas.width,canvas.height,view.zoom,pawns,ball,view,clock);
   setText(banner,introRemaining>1.6?'선수 배치 완료':introRemaining>.6?'경기 시작 준비':'KICK OFF');banner.hidden=!!rivalry&&introRemaining>.6;banner.dataset.kind='intro';derbyIntro.hidden=!rivalry||introRemaining<=.6;
   if(introRemaining===0){keys.clear();chargeStart.clear();chargeAim.clear();manage.disabled=false;toggle.disabled=false;audio?.cue('whistle');banner.hidden=true}
   raf=root.requestAnimationFrame(tick);return;
  }
  if(goalDisplayRemaining>0){goalDisplayRemaining=Math.max(0,goalDisplayRemaining-frame);goalVisual.hidden=goalDisplayRemaining===0;if(goalDisplayRemaining>0)banner.hidden=true;else if(!replay){replaySkip.hidden=true;manage.disabled=false;toggle.disabled=false;clearKeys();}}
  if(goalDisplayRemaining>0){accumulator=0;for(const p of pawns)if(p.visualAction==='celebrate'){let left=frame;while(left>0){const dt=Math.min(.05,left);advanceMotion(p,dt);left-=dt;}}const scorer=pawns.find(p=>p.id===replay?.scorerId);if(scorer){const blend=1-Math.exp(-4*frame);view.x+=(scorer.x-view.x)*blend;view.y+=(scorer.y-view.y)*blend;view.zoom+=(1.65-view.zoom)*blend;view.mode='broadcast';}const ctx=pitchCtx;if(ctx)draw(ctx,canvas.width,canvas.height,view.zoom,pawns,ball,view,clock);raf=root.requestAnimationFrame(tick);return}
  if(replay){if(!replay.audioStarted){replay.audioStarted=true;audio?.setReplay?.(true);}const speed=.72;replay.elapsed+=frame;const snap=sampleReplay(replay.frames,replay.elapsed*speed);if(snap&&replay.elapsed<(replay.frames.at(-1).clock-replay.frames[0].clock)/speed+.20){setText(banner,'REPLAY · '+replay.name+' · S 건너뛰기');banner.hidden=false;banner.dataset.kind='goal';updateCameraMode(view,'broadcast',snap.ball,null,{restart:{kind:'goal'}},snap.pawns,frame);const ctx=pitchCtx;if(ctx)draw(ctx,canvas.width,canvas.height,view.zoom,snap.pawns,snap.ball,view,snap.clock);raf=root.requestAnimationFrame(tick);return}stopReplay();raf=root.requestAnimationFrame(tick);return}
  if(match.phase==='setPiece'){match.setPiece.remaining-=frame;renderPiece();if(match.setPiece.remaining<=0)finishPiece();const target={x:ball.x+(ball.x>W/2?5:-5),y:ball.y,zoom:2.1};view.x+=(target.x-view.x)*Math.min(1,frame*5);view.y+=(target.y-view.y)*Math.min(1,frame*5);view.zoom+=(target.zoom-view.zoom)*Math.min(1,frame*4);const ctx=pitchCtx;if(ctx)draw(ctx,canvas.width,canvas.height,view.zoom,pawns,ball,view,clock);updateScore();raf=root.requestAnimationFrame(tick);return}
  // IG01: scale live simulation time only; UI and input retain wall-clock timing.
  const simulationRate = (match.phase === 'play' ? 1.12 : 1)*(autoPlay?autoSpeed:1);
  const stepLimit=autoPlay?Math.min(24,8*autoSpeed):8;
  accumulator += frame * simulationRate;
  let steps=0;
  while(accumulator>=FIXED_STEP&&steps<stepLimit&&match.phase!=='finished'){
   const dt=FIXED_STEP;accumulator-=dt;steps++;clock+=dt;
   if(match.phase==='play'){
    if(manualKeeper){manualKeeper.remaining-=dt;if(manualKeeper.remaining<=0){const keeperId=manualKeeper.id;manualKeeper=null;if(selected?.id===keeperId&&ball.ownerId!==keeperId){const next=pawns.filter(p=>p.own&&!p.sentOff&&p.position!=='GK').sort((a,b)=>Math.hypot(a.x-ball.x,a.y-ball.y)-Math.hypot(b.x-ball.x,b.y-ball.y))[0];if(next)selectPlayer(next)}}}
    const activePawns=pawns.filter(p=>!p.sentOff);if(selected?.sentOff)selectPlayer(activePawns.find(p=>p.own&&p.position!=='GK')||activePawns.find(p=>p.own));cancelLostCharge();
    if(!autoPlay&&selected&&!(manualKeeper&&manualKeeper.id===selected.id)){const receiving=ball.ownerId===null&&ball.targetId===selected.id&&!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(k=>keys.has(k));if((keys.has('KeyQ')||keys.has('KeyS'))&&(ball.ownerId==null?ball.targetId!==selected.id:activePawns.some(p=>p.id===ball.ownerId&&!p.own))&&selected.position!=='GK'&&!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(k=>keys.has(k))){const tx=ball.ownerId==null?(ball.landingX??ball.x+(ball.vx||0)*.15):ball.x,ty=ball.ownerId==null?(ball.landingY??ball.y+(ball.vy||0)*.15):ball.y;const dx=tx-selected.x,dy=ty-selected.y,d=Math.hypot(dx,dy),speed=Math.min(movementSpeed(selected,true,false),Math.max(0,(d-(ball.ownerId==null?.25:1))*7));steerPlayer(selected,d?dx/d*speed:0,d?dy/d*speed:0,dt,42)}else if(receiving){const receive=receptionPoint(selected,ball),tx=receive.x,ty=receive.y,dx=tx-selected.x,dy=ty-selected.y,d=Math.hypot(dx,dy),speed=Math.min(movementSpeed(selected,true,false),d*9);steerPlayer(selected,d?dx/d*speed:0,d?dy/d*speed:0,dt,42)}else movePlayer(selected,keys,dt)}
    stepDefense(activePawns,ball,autoPlay?null:selected,dt,!autoPlay&&(tackleRequested||((standingUntil>clock||(keys.has('KeyS')&&defensiveKeys.has('KeyS')))&&selected&&ball.ownerId!==selected.id&&Math.hypot(selected.x-ball.x,selected.y-ball.y)<=4.05+actionProfile(selected).tackle*.95?'stand':false)||(keys.has('KeyQ')&&selected&&ball.ownerId!==selected.id&&Math.hypot(selected.x-ball.x,selected.y-ball.y)<2.3)));if(!ball.ruleEvent){stepTeams(activePawns,ball,autoPlay?null:selected,dt,clock);stepKeepers(activePawns,ball,autoPlay?null:selected,dt);}tackleRequested=false;if(!ball.ruleEvent){resolveContacts(activePawns,dt);stepBall(ball,activePawns,dt,keys,true);}cancelLostCharge();if(!autoPlay&&!ball.ruleEvent&&!manualKeeper){const ownPass=ball.ownerId==null&&ball.pendingPass&&activePawns.some(p=>p.own&&p.id===ball.pendingPass.playerId);const ownOwner=activePawns.some(p=>p.own&&p.id===ball.ownerId);const next=chooseControl(activePawns,ball,selected,false,true,!chargeStart.size&&clock-lastControlSwitch>=.48);if(ownPass||ownOwner||!selected||selected.sentOff||clock-lastControlSwitch>=.48)selectPlayer(next);}if(!autoPlay&&bufferedKick){const b=bufferedKick;if(performance.now()-b.at>(b.code==='KeyD'&&['cross','lob'].includes(ball.kickKind)?2400:1100)||selected?.id!==b.id||ball.ruleEvent||(ball.ownerId!=null&&ball.ownerId!==b.id))bufferedKick=null;else if(b.code==='KeyD'&&b.released&&ball.ownerId==null&&aerialFinish(ball,selected,activePawns,b.aim,b.power)){bufferedKick=null;}else if(ball.ownerId===b.id){bufferedKick=null;if(b.released){if(kickBall(ball,selected,activePawns,kickKeys[b.code],b.power,b.aim))selectPlayer(chooseControl(activePawns,ball,selected,false,true));}else if(!chargeStart.size){chargeStart.set(b.code,b.at);chargeAim.set(b.code,b.aim);}}}
   }
   for(const p of pawns){p.feintCooldown=Math.max(0,(p.feintCooldown||0)-dt);p.skillRemaining=Math.max(0,(p.skillRemaining||0)-dt);p.hasBall=ball.ownerId===p.id;advanceMotion(p,dt)}
   if(match.phase==='play'&&clock-replaySampleAt>=.05-1e-8){pushReplayFrame(replayBuffer,replayFrame(pawns,ball,clock));replaySampleAt=clock}
   const prior=match.phase,restarted=advanceRules(match,pawns,ball,dt);
   if(prior==='play'&&match.phase==='restart'&&['throw','goalKick','corner'].includes(match.restart?.kind)){const auto=autoFatigueSubstitution(context,match,pawns,ball);if(auto&&selected?.id===auto.out.id)selectPlayer(auto.next);if(auto)match.message+=' · '+auto.out.name+' → '+auto.next.name;}
   if(restarted?.own)selectPlayer(restarted);
   if(prior!==match.phase){if(match.phase==='play'){goalVisual.hidden=true;goalDisplayRemaining=0;}if(match.phase!=='play')manualKeeper=null;if(match.restart?.kind==='goal'){audio?.cue('goal');audio?.crowd(match.events.at(-1)?.team===0?1:.40);}else if(match.phase==='finished')audio?.cue('end');else if(match.phase==='halftime'||match.phase==='restart'&&['freeKick','penalty','offside'].includes(match.restart?.kind))audio?.cue('whistle');else if(match.phase==='restart'&&match.restart?.kind==='goalKick'&&ball.kickKind==='shot')audio?.cue('miss');tackleRequested=false;standingUntil=-Infinity;bufferedKick=null;defensiveKeys.clear();keys.clear();chargeStart.clear();chargeAim.clear();if(match.phase==='setPiece'){accumulator=0;break}if(match.restart?.kind==='goal'){const e=match.events.at(-1),scorer=pawns.find(p=>p.id===e?.playerId);if(scorer&&!e.ownGoal)triggerMotion(scorer,'celebrate',scorer.facing);pushReplayFrame(replayBuffer,replayFrame(pawns,ball,clock));goalTitle.textContent='GOAL!';goalTeam.textContent=context.teams[e.team].name;goalScore.textContent=match.score.join(' : ');const assister=pawns.find(p=>p.id===e.assistId);goalInfo.textContent=(scorer?.name||'득점')+(e.ownGoal?' · 자책골':assister?' · 도움 '+assister.name:'');goalPortrait.replaceChildren();if(scorer){try{const original=typeof players!=='undefined'&&Array.isArray(players)?players.find(p=>p.id===scorer.id):null;if(original&&typeof avatar==='function'){const template=document.createElement('template');template.innerHTML=avatar(original,64);goalPortrait.append(template.content);}else goalPortrait.textContent=String(scorer.number??scorer.position??'');}catch(_){goalPortrait.textContent=String(scorer.number??'');}}goalDisplayRemaining=1.25;goalVisual.hidden=false;classicUI?.setObscured(true);replaySkip.hidden=false;manage.disabled=true;toggle.disabled=true;banner.hidden=true;updateScore();if(replayBuffer.length>1){replay={frames:replayBuffer.slice(),elapsed:0,scorerId:scorer?.id,name:goalMomentLabel(match,e)+' · '+(scorer?.name||'득점')};replaySkip.hidden=false;manage.disabled=true;toggle.disabled=true;}accumulator=0;break}else if(match.phase!=='play'){replayBuffer.length=0;replaySampleAt=-Infinity}if(match.phase==='halftime'){const auto=autoFatigueSubstitution(context,match,pawns,ball);if(auto&&selected?.id===auto.out.id)selectPlayer(auto.next);if(!autoPlay){openManagement();break}}if(match.phase==='finished')session.finish()}
  }
  if(steps===stepLimit)accumulator=Math.min(accumulator,4*FIXED_STEP);
  const charging=match.phase==='play'&&!replay&&!managementOpen&&selected&&ball.ownerId===selected.id&&chargeStart.size;const queued=match.phase==='play'&&!replay&&!managementOpen&&selected&&bufferedKick?.id===selected.id&&ball.ownerId==null&&ball.targetId===selected.id;const charge=charging?kickCharge(Math.min(...chargeStart.values()),now):queued?(bufferedKick.released?bufferedKick.power:kickCharge(bufferedKick.at,now)):0;
  for(const p of pawns)p.kickGauge=(charging||queued)&&p===selected?{power:charge}:null;
  if(now-lastHUD>=100||match.phase!=='play'){lastHUD=now;updateScore();refreshHUD(Math.round(charge*100));}else{const power=Math.round(charge*100);setText(powerMeter.value,power+'%');if(powerMeter.bar.value!==power)powerMeter.bar.value=power;powerMeter.bar.dataset.high=String(power>90);}
  if(now-lastRadar>=(renderBudget.level===2?200:125)){lastRadar=now;const radarCtx=radar.getContext('2d');if(radarCtx)drawRadar(radarCtx,pawns,ball,radar.width,radar.height);if(match.phase==='play')audio?.crowd(crowdLevelL27(ball,match,pawns,rivalry));}
  updateCameraMode(view,cameraMode,ball,selected,match,pawns,frame);
  const ctx=pitchCtx;if(ctx)draw(ctx,canvas.width,canvas.height,view.zoom,pawns,ball,view,clock);
  if(match.phase!=='finished')raf=root.requestAnimationFrame(tick);else if(outroRemaining>0){outroRemaining=Math.max(0,outroRemaining-frame);audio?.crowd(0);manage.disabled=true;toggle.disabled=true;setText(banner,'FULL TIME · '+(match.score[context.teams.findIndex(t=>t.id===context.manager)]>match.score[1-context.teams.findIndex(t=>t.id===context.manager)]?'승리':match.score[0]===match.score[1]?'무승부':'패배')+' · '+match.score.join(' : '));banner.hidden=false;banner.dataset.kind='finished';raf=root.requestAnimationFrame(tick)}else{try{renderPracticeResult(stage,practiceResult(context,match,session,pawns),options.onSettlement,state=>{settlementState=state;exit.disabled=state==='saving'},()=>{if(confirmExit())dialog.close()});audio?.crowd(0);exit.textContent='경기 준비로 돌아가기';toggle.disabled=true;manage.disabled=true;observer?.disconnect()}catch(e){audio?.crowd(0);toggle.disabled=true;manage.disabled=true;observer?.disconnect();banner.textContent='결과 검증 실패 · 경기 기록 미반영';banner.hidden=false;settlementState='failed'}}
 };
 const resize=(redraw=true)=>{if(closed||!canvas.isConnected)return;const rect=stage.getBoundingClientRect(),dpr=Math.min(2,root.devicePixelRatio||1,Math.sqrt(([2200000,1450000,900000][renderBudget.level]||2200000)/Math.max(1,rect.width*rect.height)));if(rect.width<1||rect.height<1)return;const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;if(redraw===false)return;const ctx=pitchCtx;if(ctx){const snap=replay&&goalDisplayRemaining<=0?sampleReplay(replay.frames,replay.elapsed*.72):null;draw(ctx,canvas.width,canvas.height,view.zoom,snap?.pawns||pawns,snap?.ball||ball,view,snap?.clock??clock)}};
 const syncFullscreen=()=>{const expanded=document.fullscreenElement===dialog;fullscreen.textContent=expanded?'전체 화면 종료':'전체 화면';fullscreen.setAttribute('aria-pressed',String(expanded));clearKeys();resize()};
 fullscreen.onclick=async()=>{try{if(document.fullscreenElement===dialog)await document.exitFullscreen();else await dialog.requestFullscreen()}catch(e){fullscreen.textContent='전체 화면 전환 불가';fullscreen.title='브라우저가 전체 화면 전환을 허용하지 않습니다.'}finally{fullscreen.blur()}};
 const cleanup=()=>{if(closed)return;closed=true;document.removeEventListener('fullscreenchange',syncFullscreen);if(document.fullscreenElement===dialog)document.exitFullscreen?.().catch(()=>{});audio?.close();classicUI?.dispose();observer?.disconnect();root.cancelAnimationFrame(raf);root.removeEventListener('resize',resize);root.removeEventListener('keydown',keydown,true);root.removeEventListener('keyup',keyup,true);root.removeEventListener('blur',clearKeys);document.removeEventListener('visibilitychange',clearKeys);keys.clear();chargeStart.clear();chargeAim.clear();replayBuffer.length=0;replay=null;pitchCache.delete(canvas);session.cancel();dialog.remove();active=null;options.onClose?.()};
 const exitPrompt=el('section','s0413-exit');exitPrompt.setAttribute('role','alertdialog');exitPrompt.setAttribute('aria-label','경기 종료 확인');exitPrompt.hidden=true;stage.append(exitPrompt);
 const cancelExit=()=>{exitPrompt.hidden=true;managementOpen=false;classicUI?.setObscured(introRemaining>0||goalDisplayRemaining>0||!!replay||match.phase==='setPiece'||match.phase==='finished');clearKeys();exit.focus()};
 const confirmExit=()=>{if(settlementState==='saving')return false;if(match.phase==='finished'&&(!options.onSettlement||settlementState==='saved'||settlementState==='failed'))return true;if(!exitPrompt.hidden)return false;management.hidden=true;managementOpen=true;classicUI?.setObscured(true);clearKeys();if(!exitPrompt.isConnected)stage.append(exitPrompt);exitPrompt.hidden=false;exitPrompt.replaceChildren(el('h3','','경기를 종료할까요?'),el('p','',options.onSettlement?'확정하지 않은 경기 결과와 보상은 반영되지 않습니다.':'연습 경기 기록은 저장되지 않습니다.'));const row=el('div','s0413-exit-actions'),resume=el('button','','경기 계속'),leave=el('button','','경기 종료');resume.type=leave.type='button';resume.onclick=cancelExit;leave.onclick=()=>dialog.close();row.append(resume,leave);exitPrompt.append(row);resume.focus();return false};exit.addEventListener('click',()=>{if(confirmExit())dialog.close()});dialog.addEventListener('cancel',e=>{e.preventDefault();if(!exitPrompt.hidden){cancelExit();return}if(confirmExit())dialog.close()});dialog.addEventListener('close',cleanup);toggle.addEventListener('change',()=>{if(CAMERA_MODES.includes(toggle.value))cameraMode=toggle.value;toggle.blur()});
 document.body.append(dialog);try{dialog.showModal();document.addEventListener('fullscreenchange',syncFullscreen);active=dialog;audio?.start();dialog.addEventListener('pointerdown',()=>audio?.start(),{passive:true});if(typeof ResizeObserver==='function'){observer=new ResizeObserver(resize);observer.observe(stage)}root.addEventListener('resize',resize);root.addEventListener('keydown',keydown,true);root.addEventListener('keyup',keyup,true);root.addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',clearKeys);session.start();view.zoom=1.05;manage.disabled=true;toggle.disabled=true;resize();updateScore();refreshHUD();setText(banner,rivalry?'라이벌전 · '+rivalry.name:'경기장 준비 완료');banner.hidden=!!rivalry;derbyIntro.hidden=!rivalry;banner.dataset.kind='intro';raf=root.requestAnimationFrame(tick);return true}catch(e){cleanup();throw e}
}
root.ElevosPitchD0801=Object.freeze({open,isActive,rivalDifficultyL23,clubStyleL27,clubTacticsL27,camera,followCamera,cameraTarget,updateCameraMode,stadiumTexture,draw,createPlayers,drawPlayers,playerVisual,triggerMotion,advanceMotion,motionPose,steerPlayer,movePlayer,attributeSkill,actionProfile,feintDribble,aerialFinish,oneTwoPass,createBall,stepBall,drawBall,kickBall,offsideCandidates,chooseControl,defensiveControl,tacticalRole,tacticalProfile,tacticalShape,planAIAction,stepTeams,resolveContacts,stepDefense,keeperIntercept,keeperSaveProfile,stepKeepers,createMatch,substitutePlayer,applyMatchTactics,kickoff,boundaryEvent,advanceRules,matchClock,practiceResult,buildPlayerSummary,hudSnapshot,drawRadar,replayFrame,pushReplayFrame,sampleReplay,setPieceSetup,setPieceShot});
})(globalThis);
