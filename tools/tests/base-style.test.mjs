import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../../game/index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../../game-base.css',import.meta.url),'utf8');
assert.equal((html.match(/href="\.\/game-base\.css\?v=b08-1"/g)||[]).length,1);
assert(html.indexOf('href="./game-base.css?v=b08-1"')<html.indexOf('<style'));
assert(css.trimStart().startsWith(':root{'));
assert(!/url\s*\(|@import|@namespace/i.test(css));
console.log('4 stylesheet extraction checks passed');
