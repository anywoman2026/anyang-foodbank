import {noticeId,noticeHref,selectPage,noticeAttachments} from './notice-model.mjs';
import {loadNoticeData,renderNoticeRows} from './notice-ui.js';
import {element,activityImage} from './activity-ui.js';
import {activityImages} from './activity-model.mjs';
import {renderPostContent} from './post-content.mjs?v=20261208-media-1';
const container=document.getElementById('notices-content'),status=document.getElementById('notice-status'),params=new URLSearchParams(location.search);
function link(text,href){const a=element('a',text);a.href=href;return a;}
function list(rows){
 const q=(params.get('q')||'').slice(0,200);document.getElementById('notice-query').value=q;
 const result=selectPage(rows,q,Number(params.get('page')||1),10);container.className='notice-list notice-full-list';
 if(result.total)renderNoticeRows(container,result.items);else container.append(element('p',q?'검색 결과가 없습니다. 다른 검색어를 입력해 주세요.':'등록된 공지사항이 없습니다.','news-empty'));
 status.textContent=q?`검색 결과 ${result.total}건`:`전체 ${result.total}건의 공지사항`;
 const pagination=document.getElementById('notice-pagination'),url=page=>'/notices/?'+new URLSearchParams({q,page:String(page)});
 if(result.pages>1){if(result.page>1)pagination.append(link('이전',url(result.page-1)));const current=element('span',`${result.page} / ${result.pages}`);current.setAttribute('aria-current','page');pagination.append(current);if(result.page<result.pages)pagination.append(link('다음',url(result.page+1)));}
}
function detail(rows){
 const index=rows.findIndex(row=>noticeId(row)===params.get('id'));
 if(index<0){status.textContent='찾으시는 공지사항이 없거나 삭제되었습니다. 전체 목록에서 확인해 주세요.';return;}
 const item=rows[index];document.title=item.title+' | 안양 푸드뱅크';status.textContent='';
 const article=element('article',undefined,'activity-article'),header=element('header',undefined,'activity-article-header');
 header.append(element('p','공지사항','section-label'),element('h1',item.title));const date=element('time',item.date);if(/^\d{4}-\d{2}-\d{2}$/.test(item.date))date.dateTime=item.date;header.append(date);
 article.append(header);
 activityImages(item).forEach((photo,index)=>{const figure=element('figure',undefined,'activity-photo'),image=activityImage({...item,imageUrl:photo.url,title:photo.alt||item.title},index>0);image.className='activity-detail-image';figure.append(image);if(photo.caption.trim())figure.append(element('figcaption',photo.caption));article.append(figure);});
 article.append(renderPostContent(item));
 const attachments=noticeAttachments(item);
 if(attachments.length){const files=element('section',undefined,'notice-attachments');files.append(element('h2','첨부파일'));
 attachments.forEach(file=>{const row=element('p'),a=link(file.name,file.url);a.className='button';a.rel='noopener noreferrer';if(file.legacy)a.target='_blank';else a.download=file.name;row.append(a);if(file.size)row.append(element('span',` · ${Math.ceil(file.size/1024).toLocaleString()}KB`));files.append(row);});
 if(attachments.some(f=>f.legacy))files.append(element('p','기존 외부 첨부파일은 원본 제공처에서 열립니다.','hint'));article.append(files);}
 container.append(article);const adjacent=element('nav',undefined,'activity-adjacent');adjacent.setAttribute('aria-label','다른 공지사항');if(index>0)adjacent.append(link('이전 공지: '+rows[index-1].title,noticeHref(rows[index-1])));if(index<rows.length-1)adjacent.append(link('다음 공지: '+rows[index+1].title,noticeHref(rows[index+1])));container.append(adjacent);
}
loadNoticeData().then(rows=>document.body.dataset.notices==='detail'?detail(rows):list(rows)).catch(()=>{status.textContent='공지사항을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';const retry=element('button','다시 불러오기','button button-primary');retry.type='button';retry.addEventListener('click',()=>location.reload());container.append(retry);});
