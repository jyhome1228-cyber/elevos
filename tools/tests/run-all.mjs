import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const dir=fileURLToPath(new URL('./',import.meta.url));
const tests=readdirSync(dir).filter(x=>x.endsWith('.test.mjs')).sort();
if(!tests.length)throw Error('No tests found');
let failed=0;
for(const name of tests){
 console.log('\n=== '+name+' ===');
 const r=spawnSync(process.execPath,[path.join(dir,name)],{stdio:'inherit',timeout:60000});
 if(r.error||r.status!==0){failed++;console.error('FAILED '+name,r.error?.message||'exit '+r.status)}
}
console.log('\n'+(tests.length-failed)+'/'+tests.length+' test files passed');
if(failed)process.exitCode=1;
