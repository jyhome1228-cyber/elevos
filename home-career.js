import{initializeApp,getApps,getApp}from'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import{getAuth,setPersistence,browserSessionPersistence,onAuthStateChanged,signOut}from'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
const $=id=>document.getElementById(id);let app,auth;
try{app=getApps().some(a=>a.name==='[DEFAULT]')?getApp():initializeApp(window.ELEVOS_FIREBASE_CONFIG);auth=getAuth(app)}catch(e){console.warn('ELEVOS account preview unavailable',e?.code||'initialization');}

const sheets=['https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261124-104828-2d64153f-cdc4-46f3-bc0a-f7d282e2f8d8-d3ea9514.webp','https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261124-104829-07ff4418-6736-417f-b248-213438a23ab6-36fcd7a7.webp','https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261124-104829-b920dd73-85ad-4f75-bd9a-9c9652dc65cf-f6f939eb.webp'];
let generation=0;
function unpack(raw){if(!raw?.startsWith('LZ1:'))return raw;const src=raw.slice(4),dict=[];let next=256,prev=null;const out=[];for(let i=0;i<src.length;i++){const n=src.charCodeAt(i)-32;let entry;if(n>=0&&n<256)entry=String.fromCharCode(n);else if(n<next&&dict[n]!==undefined)entry=dict[n];else if(n===next&&prev!==null)entry=prev+prev[0];else throw Error('cache');out.push(entry);if(prev!==null){if(next<32768)dict[next++]=prev+entry[0];else{dict.length=0;next=256}}prev=entry}const binary=out.join(''),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
function valid(s){return s&&s.manager!=null&&Array.isArray(s.clubs)&&s.clubs.some(c=>c.id===s.manager)}
function localCareer(uid){try{const key='elevos-v1-save:uid:'+uid;const s=JSON.parse(unpack(sessionStorage.getItem('elevos-cache:'+key)??localStorage.getItem(key))||'null');return valid(s)?s:null}catch{return null}}
async function remoteCareer(uid,cached){const {getFirestore,doc,getDocFromServer}=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js');if(auth.currentUser?.uid!==uid)throw Error('계정 변경');const db=getFirestore(app);
// The homepage only needs a display summary, never an authoritative save.
try{
 const summary=await getDocFromServer(doc(db,'users',uid,'summary','current'));
 if(auth.currentUser?.uid!==uid)throw Error('계정 변경');
 if(summary.exists()){
  const v=summary.data();
  if(typeof v.coachName==='string'&&typeof v.clubName==='string'&&Number.isInteger(v.level)&&v.level>=1&&Number.isInteger(v.portraitId)&&v.portraitId>=-1&&v.portraitId<=35&&typeof v.season==='string'&&Number.isInteger(v.round)&&v.round>=0&&typeof v.updatedAt?.toMillis==='function'){
   const s={manager:'summary',clubs:[{id:'summary',nameKo:v.clubName}],coachName:v.coachName,coachProgress:{level:v.level},coachPortraitId52:v.portraitId,season:v.season,round:v.round};
   return {state:s,source:'클라우드 감독 요약 · '+new Intl.DateTimeFormat('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'}).format(v.updatedAt.toMillis())};
  }
 }
}catch(e){if(auth.currentUser?.uid!==uid)throw e}
if(auth.currentUser?.uid!==uid)throw Error('계정 변경');
// B06: display-only homepage must not download a full career just to replace an available local preview.
if(valid(cached))return {state:cached,source:'현재 기기 저장 기록 · 서버 요약 확인 불가'};
const ref=doc(db,'users',uid,'career','main'),p=await getDocFromServer(ref);if(!p.exists())return null;const v=p.data(),n=v.counts?.core,rev=v.schema===2?v.partRevisions?.core:v.revision;if(![1,2].includes(v.schema)||typeof v.revision!=='string'||typeof rev!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(rev)||!Number.isInteger(n)||n<1||n>200)throw Error('저장 형식 오류');const parts=[];for(let i=0;i<n;i+=10){if(auth.currentUser?.uid!==uid)throw Error('계정 변경');const results=await Promise.all(Array.from({length:Math.min(10,n-i)},(_,j)=>getDocFromServer(doc(db,'users',uid,'career','main','revisions',rev,'parts','core-'+(i+j)))));for(const d of results){if(!d.exists()||typeof d.data().data!=='string')throw Error('저장 데이터 누락');parts.push(d.data().data)}}const s=JSON.parse(parts.join(''));if(!valid(s))throw Error('커리어 형식 오류');return {state:s,source:'클라우드 저장 기준'}}
function display(s,status){const face=$('hc-face');face.style.backgroundImage='none';face.textContent='';const id=s?.coachPortraitId52;if(Number.isInteger(id)&&id>=0&&id<36){const i=id%12;face.style.backgroundImage='url("'+sheets[Math.floor(id/12)]+'")';face.style.backgroundPosition=((i%4)*100/3)+'% '+Math.floor(i/4)*50+'%'}else{face.textContent='감독';face.style.display='grid';face.style.placeItems='center'}const team=s?.clubs?.find(c=>c.id===s.manager);$('hc-name').textContent=s?.coachName||'감독명 미설정';$('hc-level').textContent=Number.isInteger(s?.coachProgress?.level)?'Lv. '+s.coachProgress.level:'';$('hc-team').textContent=team?.nameKo||team?.name||'진행 중인 팀 없음';$('hc-season').textContent=s?[s.season!=null?'시즌 '+s.season:'',Number.isInteger(s.round)?s.round+'R':''].filter(Boolean).join(' · '):'';$('hc-status').textContent=status}
if(!auth){if($('home-login')){$('home-login').href='./login.html';$('home-login').hidden=false}if($('home-logout'))$('home-logout').hidden=true;if($('home-career'))$('home-career').hidden=true;}
else {
$('home-login').href='./login.html';$('home-logout').onclick=async e=>{e.preventDefault();try{await signOut(auth);sessionStorage.removeItem('elevos-active-uid')}catch{$('hc-status').textContent='로그아웃 실패. 다시 시도하세요.'}};
try{await setPersistence(auth,browserSessionPersistence);onAuthStateChanged(auth,async u=>{const run=++generation;display(null,'');$('home-career').hidden=!u;$('home-login').hidden=!!u;$('home-logout').hidden=!u;if(!u)return;const cached=localCareer(u.uid);display(cached,cached?'현재 기기 저장 기록':'커리어 확인 중...');try{const remote=await remoteCareer(u.uid,cached);if(run!==generation||auth.currentUser?.uid!==u.uid)return;display(remote?.state||cached,remote?remote.source:cached?'현재 기기 저장 기록':'게임에서 첫 커리어를 생성하세요.')}catch{if(run===generation&&auth.currentUser?.uid===u.uid)display(cached,cached?'현재 기기 저장 기록 · 서버 조회 실패':'저장 기록을 불러오지 못했습니다. 게임에서 확인하세요.')}})}catch{$('home-login').href='./login.html'}

}
