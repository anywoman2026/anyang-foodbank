import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {publicPostUrl,postSource,embedSource,renderPostContent} from './post-content.mjs';
import {validateNotices} from './notice-model.mjs';
const server=readFileSync('functions/admin/[[path]].js','utf8');
const {validate,validPostURL,onRequest}=await import('data:text/javascript;base64,'+Buffer.from(server).toString('base64'));
let checks=0;const check=fn=>{fn();checks++;};
const notice={id:'test-notice',date:'2026-12-08',title:'사진 공지',content:'',attachmentUrl:''};
const activity={id:'test-activity',activityDate:'2026-12-08',title:'외부 소식',content:'',imageUrl:''};
const photo={url:'images/admin/test.jpg',alt:'기부 전달 현장',caption:'함께하는 나눔'};
for(const [type,item] of [['notices',notice],['activities',activity]]){
 check(()=>validate(type,[{...item,sourceUrl:'https://example.com/article'}]));
 check(()=>validate(type,[{...item,imageUrl:photo.url,images:[photo]}]));
 check(()=>validate(type,[{...item,sourceUrl:'',images:[],imageUrl:''}]));
 for(const sourceUrl of ['javascript:alert(1)','data:text/html,x','http://example.com','https://user:pass@example.com','https://localhost/','https://127.0.0.1/','https://192.168.1.1/','https://[::1]/','https://example.local/','https://example.com:8443/','https://a.com/'+ 'x'.repeat(2048),3])check(()=>assert.throws(()=>validate(type,[{...item,sourceUrl}])));
 for(const images of [Array(11).fill(photo),[{...photo,url:'javascript:alert(1)'}],[{...photo,caption:'x'.repeat(301)}],[photo,photo]])check(()=>assert.throws(()=>validate(type,[{...item,imageUrl:photo.url,images}])));
}
check(()=>validateNotices([notice,{...notice,id:'new',imageUrl:photo.url,images:[photo],sourceUrl:'https://example.com'}]));
for(const url of ['https://example.com/a?x=1','https://blog.naver.com/wcmania/123'])check(()=>assert.equal(!!publicPostUrl(url),validPostURL(url)));
check(()=>assert.deepEqual(postSource({content:'https://example.com/a'}),{url:'https://example.com/a',embed:true}));
check(()=>assert.equal(postSource({content:'설명',sourceUrl:'https://example.com/a'}).embed,false));
check(()=>assert.equal(embedSource('https://youtu.be/dQw4w9WgXcQ'),'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'));
check(()=>assert.equal(embedSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'));
check(()=>assert.equal(embedSource('https://ayfoodbank.kr/notices/'),''));
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.events={};this.attrs={};this._text='';this.value='';this.files=[];}
 set textContent(value){this._text=String(value);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...children){this.children.push(...children);}replaceChildren(...children){this.children=[];this._text='';this.append(...children);}
 setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,f){(this.events[k]??=[]).push(f);}
 querySelectorAll(selector){return walk(this).filter(x=>selector.split(',').includes(x.tagName));}
}
const walk=node=>[node,...node.children.flatMap(walk)];
const doc={createElement:t=>new Element(t)};
let rendered=renderPostContent({...notice,sourceUrl:'https://example.com/article'},doc);
let frame=walk(rendered).find(x=>x.tagName==='iframe');
check(()=>assert.equal(frame.src,'https://example.com/article'));
check(()=>assert.equal(frame.referrerPolicy,'no-referrer'));
check(()=>assert.ok(!frame.attrs.sandbox.includes('allow-top-navigation')));
check(()=>assert.ok(walk(rendered).some(x=>x.tagName==='a'&&x.href==='https://example.com/article'&&x.rel==='noopener noreferrer')));
check(()=>assert.match(rendered.textContent,/차단하면/));
rendered=renderPostContent({...notice,content:'<script>alert(1)</script> https://example.com',sourceUrl:'https://example.org'},doc);
check(()=>assert.equal(walk(rendered).filter(x=>x.tagName==='iframe').length,0));
check(()=>assert.match(rendered.textContent,/<script>/));
check(()=>assert.equal(walk(rendered).filter(x=>x.tagName==='script').length,0));
rendered=renderPostContent({...notice,content:'https://example.com'},doc);
check(()=>assert.equal(walk(rendered).filter(x=>x.tagName==='iframe').length,1));
rendered=renderPostContent({...notice,sourceUrl:'javascript:alert(1)'},doc);
check(()=>assert.equal(rendered.children.length,0));
// Admin form and notice gallery use the real editor code and upload handler.
const ids=Object.fromEntries(['panel','nav','status','title','email','logout'].map(id=>[id,new Element('div')]));
const document={...doc,body:new Element('body'),getElementById:id=>ids[id],querySelectorAll:()=>[]};
let saved,uploads=0;const fetch=async(url,options={})=>{
 if(url.endsWith('/me'))return Response.json({email:'tester',branch:'v0.3-development'});
 if(url.endsWith('/image')){uploads++;return Response.json({path:'images/admin/upload.jpg'});}
 if(options.method==='POST'){saved=JSON.parse(options.body).data;return Response.json({sha:'b'.repeat(40),commit:'c'.repeat(40)});}
 return Response.json({data:[{...notice}],sha:'a'.repeat(40)});
};
const context=vm.createContext({document,window:{addEventListener(){}},fetch,confirm:()=>true,URL,Event,crypto,navigator:{},location:{},console});
vm.runInContext(readFileSync('admin/app.js','utf8'),context);await new Promise(r=>setImmediate(r));
await vm.runInContext("openMenu('notices')",context);
check(()=>assert.ok(walk(ids.panel).some(x=>x.textContent==='공지 사진')));
check(()=>assert.ok(walk(ids.panel).some(x=>x.tagName==='input'&&x.type==='url')));
const input=walk(ids.panel).find(x=>x.tagName==='input'&&x.type==='file'&&x.accept==='image/jpeg,image/png,image/webp');
input.files=[new File(['test'],'photo.jpg',{type:'image/jpeg'})];
await walk(ids.panel).find(x=>x.tagName==='button'&&x.textContent==='선택한 사진 업로드').events.click[0]();
check(()=>assert.equal(uploads,1));
const urlInput=walk(ids.panel).find(x=>x.tagName==='input'&&x.type==='url');urlInput.value='https://example.com/article';urlInput.events.input[0]();
await walk(ids.panel).find(x=>x.tagName==='button'&&x.textContent==='v0.3-development에 저장').events.click[0]();
check(()=>assert.equal(saved[0].images[0].url,'images/admin/upload.jpg'));
check(()=>assert.equal(saved[0].imageUrl,'images/admin/upload.jpg'));
check(()=>assert.equal(saved[0].sourceUrl,'https://example.com/article'));
check(()=>validate('notices',saved));
// Detail module renders notice photos, captions, source iframe and attachments together.
const nodes=Object.fromEntries(['notices-content','notice-status'].map(id=>[id,new Element('div')]));
globalThis.document={...doc,getElementById:id=>nodes[id],body:{dataset:{notices:'detail'}}};globalThis.location={search:'?id='+notice.id};
globalThis.fetch=async()=>Response.json([{...notice,imageUrl:photo.url,images:[photo],sourceUrl:'https://example.com/article',attachments:[{url:'attachments/file.pdf',name:'자료.pdf',size:100}]}]);
await import('./notices.js?media-test');await new Promise(r=>setImmediate(r));
const all=walk(nodes['notices-content']);
check(()=>assert.ok(all.some(x=>x.tagName==='img'&&x.alt===photo.alt)));
check(()=>assert.ok(all.some(x=>x.tagName==='figcaption'&&x.textContent===photo.caption)));
check(()=>assert.ok(all.some(x=>x.tagName==='iframe'&&x.src==='https://example.com/article')));
check(()=>assert.ok(all.some(x=>x.tagName==='a'&&x.download==='자료.pdf')));
console.log(`PASS: ${checks} notice photos, editor upload/save, URL validation, iframe safety, body/link modes and detail compatibility checks.`);
