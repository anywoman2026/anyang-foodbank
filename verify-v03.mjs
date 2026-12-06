import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const root=process.cwd();
const src=readFileSync('functions/admin/[[path]].js','utf8');
const {validate,onRequest}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
let checks=0;const check=(fn)=>{fn();checks++};
for(const name of ['guide','donation']){
 const rows=JSON.parse(readFileSync('data/'+name+'.json','utf8'));check(()=>validate(name,rows));
 for(const bad of [[{title:'',content:'x'}],[{title:'x',content:42}],[{title:'x',content:'x',extra:'x'}]])check(()=>assert.throws(()=>validate(name,bad)));
}
const env={OAUTH_CLIENT_ID:'test',OAUTH_CLIENT_SECRET:'test',SESSION_SECRET:'x'.repeat(50),ADMIN_GITHUB_IDS:'123',ADMIN_HOST:'v0-3-development.anyang-foodbank.pages.dev',GITHUB_TOKEN:'test',GITHUB_BRANCH:'v0.3-development'};
const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
const b=Buffer.from(JSON.stringify({kind:'session',id:123,login:'tester',exp:Math.floor(Date.now()/1000)+600})).toString('base64url');
const sig=Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(b))).toString('base64url');
const headers={Cookie:'__Host-fb_session='+b+'.'+sig,Origin:'https://v0-3-development.anyang-foodbank.pages.dev','X-Admin-Request':'1','Content-Type':'application/json'};
let calls=[];
globalThis.fetch=async(url,opts)=>{calls.push({url,opts});return Response.json(opts.method==='PUT'?{content:{sha:'b'.repeat(40)},commit:{sha:'c'.repeat(40)}}:{content:Buffer.from('[{"title":"Test","content":"Body"}]').toString('base64'),sha:'a'.repeat(40)});};
for(const name of ['guide','donation']){
 const ctx={env,request:new Request('https://v0-3-development.anyang-foodbank.pages.dev/admin/api/'+name,{headers})};
 let res=await onRequest(ctx);check(()=>assert.equal(res.status,200));check(()=>assert.match(calls.at(-1).url,/ref=v0.3-development/));
 ctx.request=new Request('https://v0-3-development.anyang-foodbank.pages.dev/admin/api/'+name,{method:'POST',headers,body:JSON.stringify({data:[{title:'Test',content:'Body'}],sha:'a'.repeat(40)})});
 res=await onRequest(ctx);check(()=>assert.equal(res.status,200));check(()=>assert.equal(JSON.parse(calls.at(-1).opts.body).branch,'v0.3-development'));
}
let res=await onRequest({env,request:new Request('https://v0-3-development.anyang-foodbank.pages.dev/admin/api/guide')});check(()=>assert.equal(res.status,401));
res=await onRequest({env,request:new Request('https://v0-3-development.anyang-foodbank.pages.dev/admin/api/guide',{method:'POST',headers:{...headers,Origin:'https://evil.example'},body:'{}'})});check(()=>assert.equal(res.status,403));
res=await onRequest({env,request:new Request('https://wrong.example/admin/api/guide',{headers})});check(()=>assert.equal(res.status,403));
for(const target of ['me','guide']){
 const before=calls.length;
 const response=await onRequest({env:{...env,GITHUB_BRANCH:'cloudflare-migration'},request:new Request('https://v0-3-development.anyang-foodbank.pages.dev/admin/api/'+target,{headers})});
 check(()=>assert.equal(response.status,503));
 check(()=>assert.equal(calls.length,before));
}
const before=calls.length;
const blocked=await onRequest({env:{...env,GITHUB_BRANCH:'cloudflare-migration'},request:new Request('https://v0-3-development.anyang-foodbank.pages.dev/admin/api/guide',{method:'POST',headers,body:JSON.stringify({data:[{title:'Test',content:'Body'}],sha:'a'.repeat(40)})})});
check(()=>assert.equal(blocked.status,503));check(()=>assert.equal(calls.length,before));
console.log('PASS: '+checks+' validation, authenticated read/write, development branch isolation and access control checks.');
