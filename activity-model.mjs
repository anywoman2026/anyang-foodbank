export function activityImages(item){
 return Array.isArray(item.images)?item.images.map(image=>({...image})):item.imageUrl?[{url:item.imageUrl,alt:item.title||'',caption:''}]:[];
}
// Shared by homepage, full list and detail view. Existing array order is intentional.
export function activityId(item) {
  if (typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(item.id)) return item.id;
  let hash = 2166136261;
  for (const char of [item.title, item.activityDate, item.imageUrl].join('|')) {
    hash = Math.imul(hash ^ char.codePointAt(0), 16777619) >>> 0;
  }
  return 'legacy-' + hash.toString(16);
}
export const activityHref = item => '/activities/detail/?id=' + encodeURIComponent(activityId(item));
export function summary(item, limit = 140) {
  const text = (item.summary?.trim() || item.content || '').replace(/\s+/g, ' ').trim();
  const chars = Array.from(text);
  return chars.length > limit ? chars.slice(0, limit).join('') + '…' : text;
}
export function imageUrl(value) {
  if (typeof value !== 'string') return '/images/common/main-banner.png';
  if (/^https:\/\/[^\s]+$/i.test(value)) return value;
  if (/^\/?images\/[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(value) && !value.includes('..')) return '/' + value.replace(/^\//, '');
  return '/images/common/main-banner.png';
}
export function validateRows(rows) {
  if (!Array.isArray(rows) || rows.some(row => !row || typeof row !== 'object' ||
    ['title','content','imageUrl','activityDate'].some(key => typeof row[key] !== 'string') ||
    (row.images !== undefined && (!Array.isArray(row.images)||row.images.length>10||row.images.some(image=>!image||typeof image.url!=='string'||!image.url||typeof image.alt!=='string'||typeof image.caption!=='string'))) ||
    (row.sourceUrl !== undefined && typeof row.sourceUrl !== 'string') ||
    (row.summary !== undefined && typeof row.summary !== 'string') ||
    (row.id !== undefined && (typeof row.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(row.id))))) throw Error('Invalid activities');
  const ids = rows.map(activityId);
  if (new Set(ids).size !== ids.length) throw Error('Duplicate activity IDs');
  return rows;
}
export function selectPage(rows, query = '', requestedPage = 1, pageSize = 9) {
  const q = query.trim().toLocaleLowerCase('ko-KR');
  const matches = rows.filter(row => !q || [row.title, row.content, row.summary || ''].join(' ').toLocaleLowerCase('ko-KR').includes(q));
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.max(1, Math.min(pages, Number.isSafeInteger(requestedPage) ? requestedPage : 1));
  return {items: matches.slice((page-1)*pageSize, page*pageSize), total: matches.length, page, pages};
}
