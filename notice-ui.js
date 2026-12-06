import {noticeHref, summary, validateNotices} from './notice-model.mjs';
import {element} from './activity-ui.js';
export async function loadNoticeData(){
 const response=await fetch('/data/notices.json',{cache:'no-cache',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('HTTP '+response.status);return validateNotices(await response.json());
}
export function renderNoticeRows(container,rows){
 container.replaceChildren();
 if(!rows.length){container.append(element('p','등록된 공지사항이 없습니다.','news-empty'));return;}
 rows.forEach(item=>{
  const link=element('a',undefined,'notice-item');link.href=noticeHref(item);
  const date=element('time',item.date,'notice-date');if(/^\d{4}-\d{2}-\d{2}$/.test(item.date))date.dateTime=item.date;
  link.append(date,element('strong',item.title,'notice-title'),element('p',summary(item),'notice-content'));container.append(link);
 });
}
