import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {noticeId,noticeHref,attachmentHref,validateNotices,selectPage} from './notice-model.mjs';
import {renderNoticeRows} from './notice-ui.js';
const rows=JSON.parse(readFileSync('data/notices.json','utf8')),old=JSON.parse(readFileSync('notice-baseline.json','utf8'));
let checks=0;const check=fn=>{fn();checks++;};
check(()=>assert.deepEqual(rows.map(({id,...rest})=>rest),old));
check(()=>assert.equal(validateNotices(rows),rows));
check(()=>assert.equal(validateNotices(old),old));
check(()=>assert.equal(new Set(rows.map(noticeId)).size,rows.length));
check(()=>assert.equal(noticeHref(rows[0]),noticeHref({...rows[0],title:'수정된 제목'})));
for(const value of ['javascript:alert(1)','data:text/html,test','//evil.example/a','http://example.com/a','attachments/../a.pdf','https://user:pass@example.com/a'])check(()=>assert.equal(attachmentHref(value),''));
check(()=>assert.equal(attachmentHref('attachments/a.pdf'),'/attachments/a.pdf'));
check(()=>assert.equal(attachmentHref(rows[0].attachmentUrl),rows[0].attachmentUrl));
check(()=>assert.throws(()=>validateNotices([rows[0],rows[0]])));
check(()=>assert.throws(()=>validateNotices([{...rows[0],id:'../bad'}])));
const many=Array.from({length:23},(_,i)=>({...rows[0],id:'notice-'+i,title:'공지 '+i}));
check(()=>assert.equal(selectPage(many,'',2,10).items[0].id,'notice-10'));
check(()=>assert.equal(selectPage(many,'',999,10).page,3));
const source=readFileSync('functions/admin/[[path]].js','utf8');
const {validate}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
check(()=>validate('notices',rows));check(()=>validate('notices',old));
for(const bad of [[rows[0],rows[0]],[{...rows[0],id:'bad/path'}],[{...rows[0],attachmentUrl:'javascript:alert(1)'}]])check(()=>assert.throws(()=>validate('notices',bad)));
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.events={};this._text='';}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...items){this.children.push(...items);}replaceChildren(...items){this._text='';this.children=items;}
 setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,v){this.events[k]=v;}
}
globalThis.document={createElement:t=>new Node(t)};
const cards=new Node('div');renderNoticeRows(cards,rows);
check(()=>assert.equal(cards.children.length,3));
check(()=>assert.equal(cards.children[0].href,noticeHref(rows[0])));
renderNoticeRows(cards,[{...rows[0],title:'<script>alert(1)</script>'}]);check(()=>assert.ok(cards.textContent.includes('<script>')));
async function screen(mode,query,data=rows,fail=false){
 const nodes=Object.fromEntries(['notices-content','notice-status','notice-query','notice-pagination'].map(id=>[id,new Node('div')]));
 globalThis.document={createElement:t=>new Node(t),getElementById:id=>nodes[id],body:{dataset:{notices:mode}}};
 globalThis.location={search:query,reload(){}};globalThis.fetch=async()=>fail?new Response('',{status:500}):Response.json(data);
 await import('./notices.js?test='+checks);await new Promise(resolve=>setImmediate(resolve));return nodes;
}
let s=await screen('list','?page=2',many);check(()=>assert.equal(s['notices-content'].children.length,10));check(()=>assert.match(s['notice-pagination'].textContent,/2 \/ 3/));
s=await screen('list','?q=공지+22',many);check(()=>assert.match(s['notice-status'].textContent,/1건/));
s=await screen('list','?q=없는검색어');check(()=>assert.match(s['notices-content'].textContent,/검색 결과가 없습니다/));
s=await screen('detail','?id='+rows[0].id);check(()=>assert.ok(s['notices-content'].textContent.includes(rows[0].content)));
check(()=>assert.ok(s['notices-content'].textContent.includes('첨부파일 열기')));
s=await screen('detail','?id=missing');check(()=>assert.match(s['notice-status'].textContent,/없거나 삭제/));
s=await screen('list','',[],true);check(()=>assert.match(s['notice-status'].textContent,/불러오지 못했습니다/));
check(()=>assert.equal(s['notices-content'].children[0].tagName,'button'));
check(()=>assert.ok(readFileSync('build-admin.sh','utf8').includes('activities notices dist/')));
console.log('PASS: '+checks+' notice data preservation, stable links, URL safety, admin validation, rendering, search, pagination and error-state checks.');
