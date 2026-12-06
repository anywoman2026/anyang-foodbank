 'use strict';
(() => {
 const page=document.body.dataset.page,status=document.getElementById('detail-status'),container=document.getElementById('detail-content');
 const menu=document.getElementById('menuButton'),nav=document.getElementById('mobileNav');
 const close=()=>{nav.classList.remove('active');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','메뉴 열기');};
 menu.addEventListener('click',()=>{const open=nav.classList.toggle('active');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');});
 nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('active')){close();menu.focus();}});
 window.addEventListener('resize',()=>{if(innerWidth>950)close();});
 async function get(path){const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
 if(['guide','donation'].includes(page))get('/data/'+page+'.json').then(rows=>{
 if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.title!=='string'||typeof r.content!=='string'))throw Error('Invalid guide data');
 container.replaceChildren(...rows.map(row=>{const s=document.createElement('section');s.className='detail-section';const h=document.createElement('h2'),p=document.createElement('p');h.textContent=row.title;p.textContent=row.content;s.append(h,p);return s;}));status.textContent=rows.length?'':'안내 내용을 준비 중입니다. 자세한 사항은 문의해 주세요.';
 }).catch(()=>{status.textContent='안내 내용을 불러오지 못했습니다. 새로고침하거나 아래 연락처로 문의해 주세요.';});
 get('/data/site-settings.json').then(s=>{
 const set=(id,t)=>{if(typeof t==='string'&&document.getElementById(id))document.getElementById(id).textContent=t;};set('organizationName',s['기관명']);set('footerOrganizationName',s['기관명']);if(s['운영단체'])set('footerOperatingOrganization','운영단체 '+s['운영단체']);set('detail-hours',s['운영시간']);set('detail-address',s['주소']);const number=String(s['전화번호']||'').replace(/[^0-9+]/g,'');if(number&&document.getElementById('detail-phone')){const a=document.getElementById('detail-phone');a.textContent='전화 문의 '+s['전화번호'];a.href='tel:'+number;}
 }).catch(()=>{});
})();