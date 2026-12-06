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
 if(!Array.isArray(rows)||rows.some(row=>!row||typeof row!=='object'||['date','title','content','attachmentUrl'].some(k=>typeof row[k]!=='string')||(row.id!==undefined&&(typeof row.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(row.id)))))throw Error('Invalid notices');
 if(new Set(rows.map(noticeId)).size!==rows.length)throw Error('Duplicate notice IDs');return rows;
}
