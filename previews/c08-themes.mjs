import {createThemeController} from '../ui/theme-controller.mjs';import {bindGameDialog} from '../ui/game-dialog.mjs';
let storage;try{storage=window.localStorage}catch{}
const theme=createThemeController(document.body,{storage}),button=document.getElementById('theme');
function update(){const light=theme.theme==='light';button.textContent=light?'다크 모드':'라이트 모드';button.setAttribute('aria-pressed',String(light))}
button.addEventListener('click',()=>{theme.toggle();update()});update();
const dialog=bindGameDialog(document.getElementById('dialog'));document.getElementById('open').addEventListener('click',e=>dialog.open(e.currentTarget));document.getElementById('close').addEventListener('click',()=>dialog.close());
