import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {activityImages,validateRows} from './activity-model.mjs';
const rows=JSON.parse(readFileSync('data/activities.json','utf8'));
const baseline=JSON.parse(readFileSync('stage3-baseline.json','utf8'));
const server=readFileSync('functions/admin/[[path]].js','utf8');
const {validate}=await import('data:text/javascript;base64,'+Buffer.from(server).toString('base64'));
let checks=0;function check(fn){fn();checks++;}
const photo=(url='images/admin/test.jpg')=>({url,alt:'봉사 현장',caption:'함께하는 이웃'});
const row={...rows[0],imageUrl:'images/admin/test.jpg',images:[photo()]};
check(()=>validate('activities',rows));check(()=>validate('activities',[row]));
check(()=>validate('activities',[{...row,imageUrl:'',images:[]}]))
check(()=>assert.deepEqual(activityImages(rows[0]),[{url:rows[0].imageUrl,alt:rows[0].title,caption:''}]));
check(()=>assert.equal(activityImages({...row,images:[]}).length,0));
check(()=>assert.deepEqual(activityImages(row),row.images));
for(const images of [null,'x',Array.from({length:11},(_,i)=>photo('images/a'+i+'.jpg')),[photo(),photo()],[{...photo(),url:'javascript:alert(1)'}],[{...photo(),url:'images/../secret.jpg'}],[{...photo(),alt:'a'.repeat(301)}],[{...photo(),caption:3}],[{...photo(),secret:'x'}]])check(()=>assert.throws(()=>validate('activities',[{...row,images}])));
check(()=>assert.throws(()=>validate('activities',[{...row,imageUrl:'images/wrong.jpg'}])));
check(()=>validate('activities',[{...row,imageUrl:'images/a0.jpg',images:Array.from({length:10},(_,i)=>photo('images/a'+i+'.jpg'))}]));
check(()=>assert.equal(validateRows([row])[0],row));
check(()=>assert.throws(()=>validateRows([{...row,images:[{url:'x'}]}])));
check(()=>assert.equal(readFileSync('data/activities.json','utf8'),baseline['data/activities.json']));
const auth=s=>s.slice(s.indexOf('export async function identity'),s.indexOf('function validURL'));
check(()=>assert.equal(auth(server),auth(baseline['functions/admin/[[path]].js'])));
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.events={};this.attributes={};this._text='';this.value='';this.files=[];}
 set textContent(s){this._text=String(s);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 append(...children){children.forEach(c=>{c.parent=this;this.children.push(c);});}
 prepend(child){child.parent=this;this.children.unshift(child);}
 replaceChildren(...children){this.children=[];this._text='';this.append(...children);}
 setAttribute(k,v){this.attributes[k]=v;}addEventListener(type,fn){(this.events[type]??=[]).push(fn);}
 dispatchEvent(e){for(const fn of this.events[e.type]||[])fn(e);return true;}
 querySelectorAll(selector){const tags=selector.split(',');return all(this).filter(x=>tags.includes(x.tagName));}
 showModal(){this.open=true;}close(){this.open=false;}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
 focus(){this.focused=true;}
}
function all(root){return root.children.flatMap(child=>[child,...all(child)]);}
const body=new Element('body');
const ids=Object.fromEntries(['panel','nav','status','title','email','logout'].map(id=>[id,new Element('div')]));body.append(...Object.values(ids));
const document={body,createElement:t=>new Element(t),getElementById:id=>ids[id]||all(body).find(e=>e.id===id),querySelectorAll:selector=>body.querySelectorAll(selector)};
let requests=0,failAt=Infinity;
const fetch=async(url,options={})=>{
 if(url.endsWith('/me'))return Response.json({email:'local-editor-test'});
 if(url.endsWith('/image')){requests++;if(requests===failAt)return Response.json({error:'Upload unavailable'},{status:502});return Response.json({path:'images/admin/upload-'+requests+'.jpg'});}
 return Response.json({data:JSON.parse(JSON.stringify(rows)),sha:'a'.repeat(40)});
};
const context=vm.createContext({document,window:{addEventListener(){}},confirm:()=>true,fetch,URL,Event,console,crypto,navigator:{clipboard:{writeText:async()=>{}}},location:{replace(){}},Date,Number,Map,Array});
vm.runInContext(readFileSync('admin/app.js','utf8'),context);
await new Promise(resolve=>setImmediate(resolve));
await vm.runInContext("openMenu('activities')",context);
check(()=>assert.equal(ids.title.textContent,'활동 소식'));
check(()=>assert.ok(all(ids.panel).some(e=>e.textContent==='크게 작성')));
check(()=>assert.ok(all(ids.panel).some(e=>e.textContent==='선택한 사진 업로드')));
context.subject=JSON.parse(JSON.stringify(rows[0]));
const legacy=JSON.stringify(context.subject);
const gallery=vm.runInContext('galleryControl(subject)',context);body.append(gallery);
check(()=>assert.equal(JSON.stringify(context.subject),legacy));
context.subject={...rows[0],images:[photo('images/first.jpg'),photo('images/second.jpg')],imageUrl:'images/first.jpg'};
const sortable=vm.runInContext('galleryControl(subject)',context);body.append(sortable);
all(sortable).find(x=>x.tagName==='button'&&x.textContent==='뒤로').dispatchEvent({type:'click'});
check(()=>assert.equal(context.subject.imageUrl,'images/second.jpg'));
check(()=>assert.equal(context.subject.images[0].url,'images/second.jpg'));
all(sortable).find(x=>x.tagName==='button'&&x.textContent==='게시물에서 제외').dispatchEvent({type:'click'});
check(()=>assert.equal(context.subject.images.length,1));check(()=>assert.equal(context.subject.imageUrl,'images/first.jpg'));
// The large writer buffers changes until Apply; cancellation leaves the original intact.
context.subject={content:'원문'};context.source=new Element('textarea');context.source.value='원문';
vm.runInContext("openWriter(subject,'content',source,'본문',10000)",context);
let dialog=all(body).find(x=>x.tagName==='dialog');let textarea=all(dialog).find(x=>x.tagName==='textarea');
textarea.value='작성 중';textarea.dispatchEvent({type:'input'});
check(()=>assert.equal(context.subject.content,'원문'));check(()=>assert.equal(vm.runInContext('writerDirty',context),true));
all(dialog).find(x=>x.tagName==='button'&&x.textContent==='취소').dispatchEvent({type:'click'});
check(()=>assert.equal(context.subject.content,'원문'));check(()=>assert.equal(vm.runInContext('writerDirty',context),false));
vm.runInContext("openWriter(subject,'content',source,'본문',10000)",context);dialog=all(body).find(x=>x.tagName==='dialog');textarea=all(dialog).find(x=>x.tagName==='textarea');textarea.value='적용한 본문';
all(dialog).find(x=>x.tagName==='button'&&x.textContent==='본문 적용').dispatchEvent({type:'click'});
check(()=>assert.equal(context.subject.content,'적용한 본문'));
const makeFile=()=>new File(['test bytes'],'photo.jpg',{type:'image/jpeg'});
async function uploadTest(fail=Infinity,files=[makeFile(),makeFile()]){
 context.subject={...rows[0],imageUrl:'',images:[]};requests=0;failAt=fail;
 const section=vm.runInContext('galleryControl(subject)',context);body.append(section);
 const input=all(section).find(x=>x.tagName==='input'&&x.type==='file');input.files=files;input.value='selected';
 const b=all(section).find(x=>x.tagName==='button'&&x.textContent==='선택한 사진 업로드');await b.events.click[0]();return input;
}
await uploadTest();check(()=>assert.equal(context.subject.images.length,2));check(()=>assert.equal(context.subject.imageUrl,'images/admin/upload-1.jpg'));check(()=>assert.equal(requests,2));
const fileInput=await uploadTest(2);check(()=>assert.equal(context.subject.images.length,1));check(()=>assert.equal(fileInput.value,''));check(()=>assert.match(ids.status.textContent,/2장 중 1장 업로드 완료/));
await uploadTest(Infinity,Array.from({length:11},makeFile));check(()=>assert.equal(requests,0));check(()=>assert.match(ids.status.textContent,/최대 10장/));
await uploadTest(Infinity,[new File(['x'],'fake.gif',{type:'image/gif'})]);check(()=>assert.equal(requests,0));
check(()=>assert.equal(vm.runInContext('busy',context),false));
check(()=>assert.equal(vm.runInContext('dirty',context),true));
vm.runInContext('clearPreviewUrls()',context);check(()=>assert.equal(vm.runInContext('previewUrls.size',context),0));
const publicNodes=Object.fromEntries(['activities-content','activity-status','activity-pagination'].map(id=>[id,new Element('div')]));
globalThis.document={createElement:t=>new Element(t),getElementById:id=>publicNodes[id],body:{dataset:{activities:'detail'}}};
globalThis.location={search:'?id='+rows[0].id};
globalThis.fetch=async()=>Response.json([{...row,images:[photo('images/first.jpg'),photo('images/second.jpg')],imageUrl:'images/first.jpg'}]);
await import('./activities.js?stage3-gallery');await new Promise(resolve=>setImmediate(resolve));
const figures=all(publicNodes['activities-content']).filter(x=>x.tagName==='figure');
check(()=>assert.equal(figures.length,2));
check(()=>assert.equal(all(figures[0]).find(x=>x.tagName==='img').src,'/images/first.jpg'));
check(()=>assert.equal(all(figures[1]).find(x=>x.tagName==='img').alt,'봉사 현장'));
check(()=>assert.equal(all(figures[1]).find(x=>x.tagName==='figcaption').textContent,'함께하는 이웃'));
check(()=>assert.ok(publicNodes['activities-content'].textContent.includes(rows[0].content)));
console.log(`PASS: ${checks} multi-image validation, backward compatibility, editor interactions, upload/partial-failure and preservation checks.`);
