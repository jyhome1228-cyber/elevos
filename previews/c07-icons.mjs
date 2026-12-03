import {createGameIcon} from '../ui/game-icons.mjs';
const labels={"lobby":"로비","team":"팀 관리","match":"경기","collection":"선수 보관함","shop":"상점","records":"기록실","gift":"선물함","settings":"설정","ball":"득점","whistle":"파울","yellow":"경고","red":"퇴장","injury":"부상","substitution":"선수 교체","var":"VAR","enhance":"강화","lock":"잠금","check":"완료","warning":"주의","clock":"시간","coin":"게임머니","pack":"선수팩","energy":"경험치","close":"닫기"};
for(const [target,keys] of Object.entries({menus:['lobby','team','match','collection','shop','records','gift','settings','close'],events:['ball','whistle','yellow','red','injury','substitution','var','clock'],rewards:['enhance','lock','check','warning','coin','pack','energy']})){
 const parent=document.getElementById(target);
 for(const key of keys){const tile=document.createElement('div'),text=document.createElement('span');tile.className='tile';text.textContent=labels[key];tile.append(createGameIcon(key,{sprite:'../assets/v2/game-icons.svg'}),text);parent.append(tile)}
}
