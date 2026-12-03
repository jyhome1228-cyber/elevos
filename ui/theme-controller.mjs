// C08: independent v2 preference; no gameplay or legacy setting mutation.
export const THEME_KEY='elevos-v2-theme';
export function normalizeTheme(value){return value==='light'?'light':'dark'}
export function createThemeController(root,{storage}={}){
 if(!root?.dataset)throw new TypeError('Theme root required');
 let saved;try{saved=storage?.getItem(THEME_KEY)}catch{}
 let current=normalizeTheme(saved??root.dataset.e2Theme);
 root.dataset.e2Theme=current;
 return Object.freeze({get theme(){return current},set(value){if(value!=='light'&&value!=='dark')return false;current=value;root.dataset.e2Theme=value;try{storage?.setItem(THEME_KEY,value)}catch{}return true},toggle(){return this.set(current==='dark'?'light':'dark')}});
}
