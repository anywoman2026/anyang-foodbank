import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync('functions/admin/[[path]].js','utf8');
const {storageBranch}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
let checks=0;
for(const [host,branch] of [
 ['v0-3-development.anyang-foodbank.pages.dev','v0.3-development'],
 ['ayfoodbank.kr','cloudflare-migration'],
 ['www.ayfoodbank.kr','cloudflare-migration'],
 ['anyang-foodbank.pages.dev','cloudflare-migration']
]){
 assert.equal(storageBranch({ADMIN_HOST:host,GITHUB_BRANCH:branch}),branch);checks++;
 for(const wrong of ['',undefined,branch==='cloudflare-migration'?'v0.3-development':'cloudflare-migration']){
  assert.throws(()=>storageBranch({ADMIN_HOST:host,GITHUB_BRANCH:wrong}),e=>e.status===503);checks++;
 }
}
for(const host of ['evil.example','toString','ayfoodbank.kr.evil.example']){
 assert.throws(()=>storageBranch({ADMIN_HOST:host,GITHUB_BRANCH:'cloudflare-migration'}),e=>e.status===503);checks++;
}
console.log(`PASS: ${checks} storage target and cross-environment rejection checks.`);
