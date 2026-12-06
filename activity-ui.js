import {activityHref, summary, imageUrl, validateRows, activityImages} from './activity-model.mjs';
export async function loadActivityData() {
  const response = await fetch('/data/activities.json', {cache:'no-cache', signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw Error('HTTP '+response.status);
  return validateRows(await response.json());
}
export function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
export function activityImage(item, lazy = true) {
  const image = element('img', undefined, 'activity-image');
  image.src = imageUrl(item.imageUrl); image.alt = item.title || '안양 푸드뱅크 활동사진';
  image.loading = lazy ? 'lazy' : 'eager'; image.decoding = 'async';
  image.addEventListener('error', () => {image.src='/images/common/main-banner.png';}, {once:true});
  return image;
}
export function renderActivityCards(container, items) {
  if (!items.length) {container.replaceChildren(element('p','등록된 활동소식이 없습니다.','news-empty')); return;}
  container.replaceChildren(...items.map(item => {
    const card=element('article',undefined,'activity-card');
    const imageLink=element('a',undefined,'activity-image-wrap'); imageLink.href=activityHref(item);
    imageLink.tabIndex=-1; imageLink.setAttribute('aria-hidden','true');
    const cover=activityImages(item)[0];imageLink.append(activityImage({...item,imageUrl:cover?.url||'',title:cover?.alt||item.title}));
    const body=element('div',undefined,'activity-body');
    const date=element('time',item.activityDate,'activity-date');
    if (/^\d{4}-\d{2}-\d{2}$/.test(item.activityDate)) date.dateTime=item.activityDate;
    const title=element('h3',undefined,'activity-title'), link=element('a',item.title);
    link.href=activityHref(item);title.append(link);
    const more=element('a','자세히 읽기 →','activity-read-more');more.href=activityHref(item);more.setAttribute('aria-label',item.title+' 자세히 읽기');
    body.append(date,title,element('p',summary(item),'activity-content'),more);
    card.append(imageLink,body);return card;
  }));
}
