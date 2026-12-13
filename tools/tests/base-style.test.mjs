import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../../game/index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../../game-base.css',import.meta.url),'utf8');
// Cache-busting versions change with releases; validate the stylesheet itself.
const links=[...html.matchAll(/<link\b[^>]*\bhref=["']\.\/game-base\.css(?:\?v=[^"']+)?["'][^>]*>/gi)];
assert.equal(links.length,1,'base stylesheet must be linked exactly once');
assert(/\brel=["']stylesheet["']/i.test(links[0][0]),'base CSS must be a stylesheet');
assert(html.indexOf('<style')>=0&&links[0].index<html.indexOf('<style'),'base CSS must precede inline overrides');
assert(css.trimStart().startsWith(':root{'));
assert(!/url\s*\(|@import|@namespace/i.test(css));
console.log('5 stylesheet extraction checks passed');
