import {selectPage, summary} from './activity-model.mjs';
export {selectPage, summary};
export function noticeId(item){
 if(typeof item.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(item.id))return item.id;
 let hash=2166136261;for(const ch of [item.date,item.title,item.content].join('|'))hash=Math.imul(hash^ch.codePointAt(0),16777619)>>>0;
 return 'legacy-'+hash.toString(16);
}
export const noticeHref=item=>'/notices/detail/?id='+encodeURIComponent(noticeId(item));
export function attachmentHref(value){
 if(typeof value!=='string')return '';
 if(/^attachments\/[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(value)&&!value.includes('..'))return '/'+value;
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
}
export function validateNotices(rows){
 if(!Array.isArray(rows)||rows.some(row=>!row||typeof row!=='object'||['date','title','content','attachmentUrl'].some(k=>typeof row[k]!=='string')||(row.sourceUrl!==undefined&&typeof row.sourceUrl!=='string')||(row.images!==undefined&&(!Array.isArray(row.images)||row.images.length>10||row.images.some(x=>!x||typeof x.url!=='string'||typeof x.alt!=='string'||typeof x.caption!=='string')))||(row.id!==undefined&&(typeof row.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(row.id)))))throw Error('Invalid notices');
 if(new Set(rows.map(noticeId)).size!==rows.length)throw Error('Duplicate notice IDs');return rows;
}

export function noticeAttachments(item){
 const files=[];const legacy=attachmentHref(item.attachmentUrl);if(legacy)files.push({url:legacy,name:'첨부파일 열기 · 다운로드 (새 창)',size:0,legacy:true});
 if(Array.isArray(item.attachments))for(const f of item.attachments){if(!f||typeof f.name!=='string'||!Number.isSafeInteger(f.size))continue;const url=attachmentHref(f.url);if(url&&!files.some(x=>x.url===url))files.push({url,name:f.name,size:f.size,legacy:false});}
 return files.slice(0,5);
}
