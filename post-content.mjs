import {renderActivityText} from './activity-links.mjs';

// Never fetch a supplied address on the server or accept raw embed HTML.
export function publicPostUrl(value){
 if(typeof value!=='string'||value.length>2048||/[\s\\]/.test(value.trim()))return '';
 try{
  const u=new URL(value.trim()),host=u.hostname.toLowerCase();
  if(u.protocol!=='https:'||u.username||u.password||u.port&&u.port!=='443')return '';
  if(!host.includes('.')||host.endsWith('.local')||host.endsWith('.localhost')||host.includes(':')||/^\d+(\.\d+){3}$/.test(host))return '';
  return u.href;
 }catch{return '';}
}
export function postSource(item){
 const body=(item.content||'').trim(),explicit=publicPostUrl(item.sourceUrl);
 const bodyUrl=publicPostUrl(body);
 return {url:explicit||bodyUrl,embed:!body||!!bodyUrl};
}
export function embedSource(value){
 const safe=publicPostUrl(value);if(!safe)return '';
 const u=new URL(safe),host=u.hostname.toLowerCase();
 if(['ayfoodbank.kr','www.ayfoodbank.kr','anyang-foodbank.pages.dev'].includes(host)||host.endsWith('.anyang-foodbank.pages.dev'))return '';
 if(['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(host)){
  const id=host==='youtu.be'?u.pathname.slice(1):u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|embed)\/([^/]+)$/)?.[1];
  return /^[A-Za-z0-9_-]{11}$/.test(id||'')?'https://www.youtube-nocookie.com/embed/'+id:'';
 }
 return safe;
}
export function renderPostContent(item,documentObject=document){
 const root=documentObject.createElement('div');root.className='post-body';
 const {url,embed}=postSource(item);
 if(item.content?.trim()&&!(url&&embed))root.append(renderActivityText(item.content,documentObject));
 if(!url)return root;
 const section=documentObject.createElement('section');section.className='post-source';
 const label=documentObject.createElement('p');label.className='post-source-label';label.textContent='관련 링크 · '+new URL(url).hostname;
 const link=documentObject.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.className='button post-source-link';link.textContent='원문 새 창에서 보기 ↗';
 section.append(label,link);
 const src=embed?embedSource(url):'';
 if(src){
  const hint=documentObject.createElement('p');hint.className='hint';hint.textContent='외부 사이트가 미리보기를 차단하면 위의 원문 보기 버튼을 이용해 주세요.';
  const frame=documentObject.createElement('iframe');frame.src=src;frame.title=(item.title||'게시글')+' 외부 콘텐츠 미리보기';frame.className='post-embed';frame.loading='lazy';frame.referrerPolicy='no-referrer';
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups');frame.setAttribute('allow','fullscreen');frame.setAttribute('allowfullscreen','');section.append(hint,frame);
 }
 root.append(section);return root;
}
