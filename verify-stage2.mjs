import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {activityId,activityHref,summary,imageUrl,validateRows,selectPage} from './activity-model.mjs';
import {renderActivityCards} from './activity-ui.js';
const rows=JSON.parse(readFileSync('data/activities.json','utf8'));
const baseline=JSON.parse(readFileSync('stage2-baseline.json','utf8'));
let checks=0;
function check(fn){fn();checks++;}
const old=JSON.parse(baseline['data/activities.json']);
check(()=>assert.deepEqual(rows.map(({id,...rest})=>rest),old));
check(()=>assert.equal(new Set(rows.map(activityId)).size,rows.length));
check(()=>assert.equal(activityId(rows[0]),activityId([...rows].reverse().find(x=>x.title===rows[0].title))));
check(()=>assert.match(activityHref(rows[0]),/^\/activities\/detail\/\?id=/));
check(()=>assert.equal(summary({summary:' Custom ',content:'Body'}),'Custom'));
check(()=>assert.equal(summary({content:'a\n\nb  c'}),'a b c'));
check(()=>assert.equal(summary({content:'😀'.repeat(5)},3),'😀😀😀…'));
for(const url of ['javascript:alert(1)','data:image/png;base64,abc','//evil.example/x.png','images/../a.png'])check(()=>assert.equal(imageUrl(url),'/images/common/main-banner.png'));
check(()=>assert.equal(imageUrl('images/admin/a.jpg'),'/images/admin/a.jpg'));
check(()=>assert.equal(imageUrl('https://example.com/a.jpg'),'https://example.com/a.jpg'));
check(()=>assert.equal(validateRows(rows),rows));
check(()=>assert.throws(()=>validateRows([{...rows[0],content:5}])));
check(()=>assert.throws(()=>validateRows([rows[0],rows[0]])));
const many=Array.from({length:22},(_,i)=>({...rows[0],id:'item-'+i,title:'이웃 '+i}));
check(()=>assert.equal(selectPage(many,'',2).items[0].id,'item-9'));
check(()=>assert.equal(selectPage(many,'',99).page,3));
check(()=>assert.equal(selectPage(many,'',-3).page,1));
check(()=>assert.equal(selectPage(many,'',NaN).page,1));
check(()=>assert.equal(selectPage(many,'없는검색어').total,0));
check(()=>assert.equal(selectPage(many,'이웃 21').total,1));
const source=readFileSync('functions/admin/[[path]].js','utf8');
const {validate}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
check(()=>validate('activities',rows));check(()=>validate('activities',old));
check(()=>validate('activities',[{...rows[0],summary:'수정한 요약'}]));
for(const bad of [[{...rows[0],id:'../escape'}],[{...rows[0],summary:'x'.repeat(301)}],[rows[0],rows[0]]])check(()=>assert.throws(()=>validate('activities',bad)));
const auth=s=>s.slice(s.indexOf('export async function identity'),s.indexOf('function validURL'));
check(()=>assert.equal(auth(source),auth(baseline['functions/admin/[[path]].js'])));
class Node {
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.events={};this._text='';}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...items){this.children.push(...items);}replaceChildren(...items){this._text='';this.children=items;}
 setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,v){this.events[k]=v;}
}
globalThis.document={createElement:t=>new Node(t)};
const cards=new Node('div');renderActivityCards(cards,rows.slice(0,3));
check(()=>assert.equal(cards.children.length,3));
check(()=>assert.ok(cards.textContent.length<1500));
const malicious={...rows[0],title:'<img src=x onerror=alert(1)>',content:'<script>bad()</script>'};
renderActivityCards(cards,[malicious]);check(()=>assert.ok(cards.textContent.includes(malicious.title)));
async function screen(mode,query,data=rows,fail=false){
 const nodes=Object.fromEntries(['activities-content','activity-status','activity-query','activity-pagination'].map(id=>[id,new Node('div')]));
 globalThis.document={createElement:t=>new Node(t),getElementById:id=>nodes[id],body:{dataset:{activities:mode}}};
 globalThis.location={search:query,reload(){}};
 globalThis.fetch=async()=>fail?new Response('',{status:500}):Response.json(data);
 await import('./activities.js?test='+checks);
 await new Promise(resolve=>setImmediate(resolve));return nodes;
}
let screenNodes=await screen('list','?page=2',many);
check(()=>assert.equal(screenNodes['activities-content'].children.length,9));
check(()=>assert.match(screenNodes['activity-pagination'].textContent,/2 \/ 3/));
screenNodes=await screen('list','?q=없는검색어');check(()=>assert.match(screenNodes['activities-content'].textContent,/검색 결과가 없습니다/));
screenNodes=await screen('detail','?id='+rows[0].id);check(()=>assert.ok(screenNodes['activities-content'].textContent.includes(rows[0].content)));
screenNodes=await screen('detail','?id=not-found');check(()=>assert.match(screenNodes['activity-status'].textContent,/없거나 삭제/));
screenNodes=await screen('list','',[],true);check(()=>assert.match(screenNodes['activity-status'].textContent,/불러오지 못했습니다/));
check(()=>assert.equal(screenNodes['activities-content'].children[0].tagName,'button'));
console.log('PASS: '+checks+' activity model, DOM rendering, search/pagination, legacy compatibility, data preservation and authentication checks.');
