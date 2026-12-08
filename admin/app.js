'use strict';
const $=id=>document.getElementById(id), panel=$('panel');
const menus=[['home','대시보드'],['site','기관 정보'],['banners','메인 배너'],['businesses','주요 사업'],['notices','공지사항'],['activities','활동 소식'],['guide','이용 안내'],['donation','기부 안내'],['stats','봉사 실적'],['images','이미지 관리']];
const stats=['실적기준연도','연간봉사회수','연간봉사인원','연간봉사시간','누계기준기간','누계봉사회수','누계봉사인원','누계봉사시간'];
const schemas={guide:[['title','안내 제목'],['content','안내 내용','textarea']],donation:[['title','안내 제목'],['content','안내 내용','textarea']],businesses:[['number','번호'],['title','사업명'],['description','사업 설명','textarea'],['mainVisible','메인 화면 노출','checkbox']],banners:[['title','배너 제목'],['activityDate','활동 날짜','date'],['imageUrl','배너 이미지 경로','image']],notices:[['date','작성일','date'],['title','제목'],['content','본문','textarea'],['sourceUrl','게시글 URL (선택)','url'],['attachmentUrl','첨부파일 링크']],activities:[['activityDate','활동 날짜','date'],['title','제목'],['summary','목록 요약 (선택, 비우면 본문에서 자동 표시)','textarea'],['content','활동 내용','textarea'],['sourceUrl','게시글 URL (선택)','url'],['imageUrl','활동 사진 경로','image']]};
const previewUrls=new Map();
function clearPreviewUrls(){for(const url of previewUrls.values())URL.revokeObjectURL(url);previewUrls.clear();}
let storageTarget='v0.3-development';
let current='home', data=null, sha='', dirty=false,busy=false;
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b}
function status(text,error=false){$('status').textContent=text;$('status').className=error?'error':''}
async function api(name,body,raw=false){const options=body===undefined?{}:{method:'POST',headers:{'X-Admin-Request':'1','Content-Type':raw?'application/octet-stream':'application/json'},body:raw?body:JSON.stringify(body)};const r=await fetch('/admin/api/'+name,{...options,cache:'no-store',redirect:'error'});let v;try{v=await r.json()}catch{throw Error('서버 응답 오류: 로그인 또는 배포 상태를 확인하세요.')}if(!r.ok)throw Error(v.error||'요청 실패');return v}
function mark(){dirty=true;status('저장되지 않은 변경사항이 있습니다.')}
window.addEventListener('beforeunload',e=>{if(dirty||writerDirty){e.preventDefault();e.returnValue=''}});
function setBusy(v){busy=v;document.querySelectorAll('button,input,textarea').forEach(e=>e.disabled=v)}
async function run(fn){if(busy)return;setBusy(true);try{await fn()}catch(e){status(e.message,true)}finally{setBusy(false)}}
function key(){return ['site','stats'].includes(current)?'site-settings':current}
async function openMenu(id){if(busy)return;if(dirty&&!confirm('저장하지 않은 변경을 버리시겠습니까?'))return;await run(async()=>{clearPreviewUrls();dirty=false;data=null;sha='';current=id;renderNav();$('title').textContent=menus.find(x=>x[0]===id)[1];panel.replaceChildren();status('');if(id==='home'||id==='images'){render();return}status('GitHub에서 최신 데이터를 불러오는 중…');const v=await api(key());data=v.data;sha=v.sha;render();status('최신 데이터를 불러왔습니다.')})}
function renderNav(){$('nav').replaceChildren(...menus.map(([id,t])=>button(t,()=>openMenu(id),id===current?'active':'')))}
let inputSequence=0,writerDirty=false;
function inputRow(obj,k,title,type='text'){
 const wrap=el('div',undefined,'field'),label=el('label',title),i=el(type==='textarea'?'textarea':'input');
 i.id='field-'+(++inputSequence);label.htmlFor=i.id;
 if(type!=='textarea')i.type=type==='image'?'text':type;
 if(type==='checkbox')i.checked=obj[k]===true;else i.value=obj[k]??'';
 if(type==='number'){i.min='0';i.step='1';}
 const limit=k==='summary'?300:10000;
 if(type==='textarea'){i.maxLength=limit;i.className=k==='content'?'content-editor':'text-editor';}
 const count=el('span',undefined,'character-count');count.id=i.id+'-count';if(type==='textarea')i.setAttribute('aria-describedby',count.id);
 const updateCount=()=>{count.textContent=`${i.value.length.toLocaleString()} / ${limit.toLocaleString()}자`;};
 i.addEventListener('input',()=>{obj[k]=type==='checkbox'?i.checked:type==='number'?(i.value===''?null:Number(i.value)):i.value;if(type==='textarea')updateCount();mark();});
 wrap.append(label,i);
 if(type==='textarea'){
  updateCount();const tools=el('div',undefined,'editor-tools');tools.append(count,button('크게 작성',()=>openWriter(obj,k,i,title,limit),'secondary'));wrap.append(tools);
 }
 if(k==='sourceUrl'){i.maxLength=2048;i.placeholder='https://';wrap.append(el('p','본문을 비우고 URL을 입력하면 상세 페이지에서 외부 콘텐츠를 미리 봅니다. 외부 사이트가 차단하는 경우 원문 보기로 연결됩니다. HTTPS 주소만 입력하세요.','hint'));}
 if(type==='image')wrap.append(uploadControl(path=>{obj[k]=path;i.value=path;mark();}));
 return wrap;
}
function openWriter(obj,k,source,title,limit){
 const dialog=el('dialog',undefined,'writing-dialog'),heading=el('h2',title+' 크게 작성'),hint=el('p','줄바꿈을 유지합니다. 작성 후 본문 적용을 눌러 주세요.','hint');
 heading.id='writer-title';dialog.setAttribute('aria-labelledby',heading.id);
 const area=el('textarea');area.value=source.value;area.maxLength=limit;area.setAttribute('aria-label',title);
 const count=el('span',undefined,'character-count');const update=()=>{count.textContent=`${area.value.length.toLocaleString()} / ${limit.toLocaleString()}자`;};update();area.addEventListener('input',()=>{writerDirty=area.value!==source.value;update();});
 const dismiss=()=>{if(area.value!==source.value&&!confirm('큰 작성 창에서 변경한 내용을 버리시겠습니까?'))return;writerDirty=false;dialog.close();dialog.remove();source.focus();};
 dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
 const actions=el('div',undefined,'actions');actions.append(button('본문 적용',()=>{if(area.value.length>limit){status('입력 가능한 글자 수를 초과했습니다.',true);return;}source.value=area.value;obj[k]=area.value;source.dispatchEvent(new Event('input',{bubbles:true}));writerDirty=false;dialog.close();dialog.remove();source.focus();}),button('취소',dismiss,'secondary'),count);
 dialog.append(heading,hint,area,actions);document.body.append(dialog);dialog.showModal();area.focus();
}
function galleryItems(obj){return Array.isArray(obj.images)?obj.images.map(x=>({...x})):obj.imageUrl?[{url:obj.imageUrl,alt:(obj.title||'').slice(0,300),caption:''}]:[];}
function syncGallery(obj,images){obj.images=images.map(x=>({...x}));obj.imageUrl=images[0]?.url||'';}
function validateImageFiles(files,existingCount){
 if(!files.length)throw Error('사진을 먼저 선택하세요.');
 if(existingCount+files.length>10)throw Error('사진은 최대 10장까지 등록할 수 있습니다.');
 for(const f of files){if(f.size>2*1024*1024)throw Error(f.name+': 2MB 이하 사진만 가능합니다.');if(!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error(f.name+': JPG, PNG, WebP만 가능합니다.');}
}
function galleryControl(obj){
 const photoLabel=current==='notices'?'공지 사진':'활동 사진';
 const wrap=el('section',undefined,'gallery-editor'),list=el('div',undefined,'gallery-list');let images=galleryItems(obj);
 wrap.append(el('h3',photoLabel),el('p','첫 번째 사진이 목록의 대표 사진입니다. 최대 10장, 사진 한 장당 2MB까지 등록할 수 있습니다.','hint'),list);
 function changed(){syncGallery(obj,images);mark();}
 function draw(){
  list.replaceChildren();if(!images.length)list.append(el('p','등록된 사진이 없습니다.','hint'));
  images.forEach((item,index)=>{
   const card=el('div',undefined,'gallery-item'),head=el('div',undefined,'gallery-item-head');head.append(el('strong',index===0?'대표 사진':`사진 ${index+1}`));
   const safe=/^\/?images\/[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(item.url)&&!item.url.includes('..');
   if(previewUrls.has(item.url)||safe){const img=el('img');img.src=previewUrls.get(item.url)||'/'+item.url.replace(/^\//,'');img.alt=item.alt||'활동 사진 미리보기';img.loading='lazy';head.append(img);}else head.append(el('p','외부 사진은 공개 화면에서 확인해 주세요.','hint'));
   card.append(head);
   for(const [key,label] of [['alt','사진 설명 (대체 텍스트)'],['caption','사진 아래 표시할 설명 (선택)']]){
    const field=el('label',label),input=el('input');input.type='text';input.value=item[key]||'';input.maxLength=300;input.addEventListener('input',()=>{item[key]=input.value;changed();});field.append(input);card.append(field);
   }
   const actions=el('div',undefined,'actions');
   if(index>0)actions.append(button('앞으로',()=>{[images[index-1],images[index]]=[images[index],images[index-1]];changed();draw();},'secondary'));
   if(index<images.length-1)actions.append(button('뒤로',()=>{[images[index+1],images[index]]=[images[index],images[index+1]];changed();draw();},'secondary'));
   actions.append(button('게시물에서 제외',()=>{if(!confirm('이 게시물에서 사진을 제외하시겠습니까? 원본 파일은 유지됩니다.'))return;const removed=images.splice(index,1)[0];if(previewUrls.has(removed.url)){URL.revokeObjectURL(previewUrls.get(removed.url));previewUrls.delete(removed.url);}changed();draw();},'danger'));card.append(actions);list.append(card);
  });
  if(busy)list.querySelectorAll('button,input').forEach(node=>node.disabled=true);
 }
 const file=el('input');file.type='file';file.multiple=true;file.accept='image/jpeg,image/png,image/webp';file.setAttribute('aria-label',photoLabel+' 여러 장 선택');
 const upload=button('선택한 사진 업로드',()=>run(async()=>{
  const selected=Array.from(file.files||[]);validateImageFiles(selected,images.length);
  if(!confirm('선택한 사진이 공개 GitHub 저장소에 등록됩니다. 개인정보 및 초상권을 확인했습니까?'))return;
  let completed=0;
  try{for(const f of selected){status(`사진 업로드 중: ${completed+1} / ${selected.length}`);const result=await api('image',f,true);images.push({url:result.path,alt:(obj.title||'').slice(0,300),caption:''});previewUrls.set(result.path,URL.createObjectURL(f));completed++;changed();draw();}}
  catch(error){throw Error(`${selected.length}장 중 ${completed}장 업로드 완료. ${error.message} 나머지 사진을 다시 선택해 주세요.`);}
  finally{file.value='';}
  status(`${completed}장 업로드 완료. 게시물 저장 후 개발 미리보기를 배포하면 공개 화면에 표시됩니다.`);
 }),'secondary');wrap.append(file,upload);draw();return wrap;
}

function attachmentControl(obj){
 const wrap=el('section',undefined,'attachment-editor'),list=el('div'),hint=el('p','기존 링크를 포함해 최대 5개, 파일당 5MB. PDF, 한글, Word, Excel, PowerPoint, JPG, PNG, WebP를 등록할 수 있습니다.','hint');
 let items=Array.isArray(obj.attachments)?obj.attachments.map(x=>({...x})):[];
 function changed(){obj.attachments=items.map(x=>({...x}));mark();}
 function draw(){list.replaceChildren();items.forEach((item,index)=>{
  const card=el('div',undefined,'attachment-item');card.append(el('strong',item.name),el('span',` · ${Math.ceil(item.size/1024).toLocaleString()}KB`));
  const actions=el('div',undefined,'actions');
  if(index>0)actions.append(button('첨부 앞으로',()=>{[items[index-1],items[index]]=[items[index],items[index-1]];changed();draw();},'secondary'));
  if(index<items.length-1)actions.append(button('첨부 뒤로',()=>{[items[index+1],items[index]]=[items[index],items[index+1]];changed();draw();},'secondary'));
  actions.append(button('첨부 제외',()=>{if(!confirm('게시물에서만 제외합니다. 원본 파일은 유지됩니다.'))return;items.splice(index,1);changed();draw();},'danger'));card.append(actions);list.append(card);
 });if(busy)list.querySelectorAll('button').forEach(x=>x.disabled=true);}
 const file=el('input');file.type='file';file.multiple=true;file.accept='.pdf,.hwp,.hwpx,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp';file.setAttribute('aria-label','공지 첨부파일 여러 개 선택');
 const upload=button('선택한 첨부파일 업로드',()=>run(async()=>{
  const selected=Array.from(file.files||[]);if(!selected.length)throw Error('첨부파일을 먼저 선택하세요.');
  if(items.length+selected.length+(obj.attachmentUrl?1:0)>5)throw Error('기존 링크를 포함해 첨부파일은 최대 5개입니다.');
  for(const f of selected){if(!f.size||f.size>5*1024*1024)throw Error(f.name+': 5MB 이하 파일만 등록 가능합니다.');if(f.name.length>180||!/^.+\.(pdf|hwp|hwpx|doc|docx|xls|xlsx|ppt|pptx|jpg|jpeg|png|webp)$/i.test(f.name))throw Error(f.name+': 허용되지 않은 파일 형식입니다.');}
  if(!confirm('파일이 공개 저장소와 홈페이지에 등록됩니다. 개인정보와 공개 가능 여부를 확인했습니까?'))return;
  let completed=0;try{for(const f of selected){status(`첨부파일 업로드 중: ${completed+1} / ${selected.length}`);const result=await api('attachment?filename='+encodeURIComponent(f.name),f,true);items.push({url:result.path,name:result.name,size:result.size});completed++;changed();draw();}}
  catch(e){throw Error(`${selected.length}개 중 ${completed}개 업로드 완료. ${e.message} 나머지 파일을 다시 선택해 주세요.`);}
  finally{file.value='';}
  status(`${completed}개 업로드 완료. 게시물을 저장하고 개발 미리보기를 배포하면 다운로드할 수 있습니다.`);
 }),'secondary');wrap.append(el('h3','첨부파일'),hint,list,file,upload);draw();return wrap;
}

function uploadControl(onDone){const wrap=el('div',undefined,'actions'), f=el('input');f.type='file';f.accept='image/jpeg,image/png,image/webp';const b=button('사진 업로드',()=>run(async()=>{const file=f.files[0];if(!file)throw Error('사진을 선택하세요.');if(file.size>2*1024*1024)throw Error('2MB 이하 사진만 등록 가능합니다.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('JPG, PNG, WebP만 가능합니다.');if(!confirm('사진이 공개 GitHub 저장소에 등록됩니다. 개인정보 및 초상권을 확인했습니까?'))return;const v=await api('image',file,true);onDone(v.path);status('사진이 GitHub에 저장되었습니다. 홈페이지 배포 완료 후 표시됩니다.') }),'secondary');wrap.append(f,b);return wrap}
function saveControls(){const row=el('div',undefined,'actions');row.append(button(storageTarget+'에 저장',()=>run(async()=>{if(!dirty){status('변경사항이 없습니다.');return}if(!confirm(storageTarget+' 브랜치에 저장하시겠습니까?'+(storageTarget==='v0.3-development'?' 운영에는 반영되지 않습니다.':' 운영 홈페이지 배포 대상입니다.')))return;const v=await api(key(),{data,sha});sha=v.sha;dirty=false;status(storageTarget+' 저장 완료. 배포 상태를 확인해 주세요.\n커밋: '+v.commit)})),button('다시 불러오기',()=>openMenu(current),'secondary'));return row}
function render(){panel.replaceChildren();if(current==='home'){const intro=el('div',undefined,'card');intro.append(el('h2','홈페이지 콘텐츠 관리'),el('p','메뉴를 선택하여 공개 콘텐츠를 수정하세요. 저장 대상은 '+storageTarget+' 브랜치입니다.'),el('p','개인정보, 이용자 명단, 비공개 문서 및 인증 정보를 등록하지 마세요.','hint'));const grid=el('div',undefined,'dash');menus.slice(1).forEach(([id,t])=>grid.append(button(t,()=>openMenu(id),'secondary')));panel.append(intro,grid);return}if(current==='images'){const c=el('div',undefined,'card'), out=el('input');out.readOnly=true;out.placeholder='업로드된 이미지 경로';c.append(el('p','공개 사진을 업로드한 후 생성된 경로를 배너 또는 활동 소식에 붙여넣으세요.'),uploadControl(path=>{out.value=path}),out,button('경로 복사',()=>run(async()=>{if(!out.value)throw Error('사진을 먼저 업로드하세요.');await navigator.clipboard.writeText(out.value);status('복사 완료')}),'secondary'));panel.append(c);return}if(data===null)return;
 if(['site','stats'].includes(current)){const c=el('div',undefined,'card');Object.keys(data).filter(k=>current==='stats'?stats.includes(k):!stats.includes(k)).forEach(k=>c.append(inputRow(data,k,k,/봉사(회수|인원|시간)$/.test(k)?'number':/설립목적|연혁/.test(k)?'textarea':'text')));panel.append(c,saveControls());return}
 const schema=schemas[current];panel.append(el('p','위에 있는 항목부터 홈페이지에 표시됩니다. 공지사항과 활동 소식은 기존 홈페이지에서 최근 3개만 표시합니다.','hint'),button('새 항목 추가',()=>{const obj={};schema.forEach(([k,t,type])=>obj[k]=type==='checkbox'?true:type==='date'?new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'}):'');if(['activities','notices'].includes(current))obj.id=crypto.randomUUID();data.unshift(obj);mark();render()}));data.forEach((obj,index)=>{const c=el('div',undefined,'card');c.append(el('h2',`${index+1}. ${obj.title||'새 항목'}`));schema.filter(([k])=>!(current==='activities'&&k==='imageUrl')).forEach(([k,t,type])=>c.append(inputRow(obj,k,t,type)));if(['activities','notices'].includes(current))c.append(galleryControl(obj));if(current==='notices')c.append(attachmentControl(obj));const a=el('div',undefined,'actions');if(index>0)a.append(button('위로 이동',()=>{[data[index-1],data[index]]=[data[index],data[index-1]];mark();render()},'secondary'));if(index<data.length-1)a.append(button('아래로 이동',()=>{[data[index+1],data[index]]=[data[index],data[index+1]];mark();render()},'secondary'));a.append(button('삭제',()=>{if(confirm('이 항목을 삭제하시겠습니까? 저장 후 반영됩니다.')){data.splice(index,1);mark();render()}},'danger'));c.append(a);panel.append(c)});panel.append(saveControls())}
(async()=>{try{const me=await api('me');if(!['v0.3-development','cloudflare-migration'].includes(me.branch))throw Error('저장 브랜치를 확인할 수 없습니다.');storageTarget=me.branch;$('email').textContent=me.email;renderNav();render()}catch(e){status(e.message,true)}})();

$('logout').addEventListener('click',()=>run(async()=>{if(dirty&&!confirm('저장하지 않은 변경을 버리시겠습니까?'))return;await api('logout',{});dirty=false;clearPreviewUrls();location.replace('/admin/');}));
