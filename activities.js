import {activityId, activityHref, selectPage, activityImages} from './activity-model.mjs';
import {loadActivityData, renderActivityCards, element, activityImage} from './activity-ui.js';
import {renderPostContent} from './post-content.mjs?v=20261208-media-1';
const container=document.getElementById('activities-content'), status=document.getElementById('activity-status');
const params=new URLSearchParams(location.search);
function anchor(text, href) {const a=element('a',text);a.href=href;return a;}
function list(rows) {
  const q=(params.get('q') || '').slice(0,200);
  document.getElementById('activity-query').value=q;
  const result=selectPage(rows,q,Number(params.get('page') || 1));
  container.className='activity-grid activity-list-grid';
  if(result.total) renderActivityCards(container,result.items);
  else container.append(element('p',q?'검색 결과가 없습니다. 다른 검색어를 입력해 주세요.':'등록된 활동소식이 없습니다.','news-empty'));
  status.textContent=q ? `검색 결과 ${result.total}건` : `전체 ${result.total}건의 활동소식`;
  const pagination=document.getElementById('activity-pagination');
  const url=page=>'/activities/?'+new URLSearchParams({q,page:String(page)});
  if(result.pages>1) {
    if(result.page>1)pagination.append(anchor('이전',url(result.page-1)));
    const current=element('span',`${result.page} / ${result.pages}`);current.setAttribute('aria-current','page');pagination.append(current);
    if(result.page<result.pages)pagination.append(anchor('다음',url(result.page+1)));
  }
}
function detail(rows) {
  const index=rows.findIndex(row=>activityId(row)===params.get('id'));
  if(index<0){status.textContent='찾으시는 활동소식이 없거나 삭제되었습니다. 전체 목록에서 다른 소식을 확인해 주세요.';return;}
  const item=rows[index];document.title=item.title+' | 안양 푸드뱅크';status.textContent='';
  const article=element('article',undefined,'activity-article');
  const header=element('header',undefined,'activity-article-header');header.append(element('p','나눔의 기록','section-label'),element('h1',item.title));
  const date=element('time',item.activityDate);if(/^\d{4}-\d{2}-\d{2}$/.test(item.activityDate))date.dateTime=item.activityDate;header.append(date);
  article.append(header);
  const photos=activityImages(item);
  photos.forEach((photo,index)=>{
    const figure=element('figure',undefined,'activity-photo');
    const image=activityImage({...item,imageUrl:photo.url,title:photo.alt||item.title},index>0);image.className='activity-detail-image';
    figure.append(image);
    if(photo.caption.trim())figure.append(element('figcaption',photo.caption));
    article.append(figure);
  });
  article.append(renderPostContent(item));
  container.append(article);
  const adjacent=element('nav',undefined,'activity-adjacent');adjacent.setAttribute('aria-label','다른 활동소식');
  if(index>0)adjacent.append(anchor('이전 소식: '+rows[index-1].title,activityHref(rows[index-1])));
  if(index<rows.length-1)adjacent.append(anchor('다음 소식: '+rows[index+1].title,activityHref(rows[index+1])));
  container.append(adjacent);
}
loadActivityData().then(rows=>document.body.dataset.activities==='detail'?detail(rows):list(rows)).catch(()=>{
  status.textContent='활동소식을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
  const retry=element('button','다시 불러오기','button button-primary');retry.type='button';retry.addEventListener('click',()=>location.reload());container.append(retry);
});
