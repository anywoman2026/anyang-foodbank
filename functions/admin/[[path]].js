const files = ['site-settings','businesses','banners','notices','activities','guide','donation'];
const settings = ['기관명','운영단체','대표문구','설립목적','연혁1984','연혁2000','연혁푸드뱅크','실적기준연도','연간봉사회수','연간봉사인원','연간봉사시간','누계기준기간','누계봉사회수','누계봉사인원','누계봉사시간','주소','전화번호','팩스번호','이메일','운영시간','네이버지도URL','지도주소'];
const numbers = settings.filter(k=> /봉사(회수|인원|시간)$/.test(k));
const fields = {guide:['title','content'],donation:['title','content'],businesses:['number','title','description','mainVisible'],banners:['title','activityDate','imageUrl'],notices:['date','title','content','attachmentUrl','id','attachments','imageUrl','images','sourceUrl'],activities:['activityDate','title','content','imageUrl','id','summary','images','sourceUrl']};
const H={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
function json(x,status=200){return new Response(JSON.stringify(x),{status,headers:{...H,'Content-Type':'application/json; charset=utf-8'}})}
function fail(s,m){throw Object.assign(new Error(m),{status:s})}
function decode(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}
const utf=new TextDecoder();
function b64(a){let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
const enc=new TextEncoder();
const url64=a=>b64(a).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const random=()=>url64(crypto.getRandomValues(new Uint8Array(32)));
const now=()=>Math.floor(Date.now()/1000);
const SESSION='__Host-fb_session', FLOW='__Host-fb_flow';
function config(env){if(!env.OAUTH_CLIENT_ID||!env.OAUTH_CLIENT_SECRET||!env.SESSION_SECRET||env.SESSION_SECRET.length<43||!/^\d+(,\s*\d+)*$/.test(env.ADMIN_GITHUB_IDS||''))fail(503,'관리자 로그인 설정이 필요합니다.');}
const allowed=(env,id)=>env.ADMIN_GITHUB_IDS.split(',').map(x=>x.trim()).includes(String(id));
async function keyFor(env){return crypto.subtle.importKey('raw',enc.encode(env.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
async function seal(env,p){const b=url64(enc.encode(JSON.stringify(p)));return b+'.'+url64(new Uint8Array(await crypto.subtle.sign('HMAC',await keyFor(env),enc.encode(b))));}
async function unseal(env,t,kind){try{if(!t||t.length>4096)throw 0;const [b,s,...rest]=t.split('.');if(!s||rest.length||!await crypto.subtle.verify('HMAC',await keyFor(env),decode(s),enc.encode(b)))throw 0;const p=JSON.parse(utf.decode(decode(b)));if(p.kind!==kind||!Number.isSafeInteger(p.exp)||p.exp<=now())throw 0;return p;}catch{return null;}}
function cookie(req,n){return (req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(n+'='))?.slice(n.length+1);}
const setCookie=(n,v,age)=>`${n}=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`;
function go(url,cookies=[]){const h=new Headers({...H,Location:url});for(const c of cookies)h.append('Set-Cookie',c);return new Response(null,{status:303,headers:h});}
export async function identity(request,env){config(env);const p=await unseal(env,cookie(request,SESSION),'session');if(!p||!allowed(env,p.id)||typeof p.login!=='string')fail(401,'관리자 로그인이 필요합니다.');return p.login;}
function loginPage(){return new Response('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>안양 푸드뱅크 관리자 로그인</title><main><h1>안양 푸드뱅크 관리자</h1><p>허용된 GitHub 계정으로 로그인하세요.</p><a href="/admin/login">GitHub로 로그인</a><p><a href="/">홈페이지로 돌아가기</a></p></main></html>',{headers:{...H,'Content-Type':'text/html; charset=utf-8'}});}
async function oauth(request,env,u){config(env);const p=u.pathname, callback=u.origin+'/admin/callback';
 if(p==='/admin/login'&&request.method==='GET'){
 const state=random(), verifier=random(), challenge=url64(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(verifier))));
 const q=new URLSearchParams({client_id:env.OAUTH_CLIENT_ID,redirect_uri:callback,state,code_challenge:challenge,code_challenge_method:'S256',scope:''});
 return go('https://github.com/login/oauth/authorize?'+q,[setCookie(FLOW,await seal(env,{kind:'flow',state,verifier,exp:now()+600}),600)]);
 }
 if(p==='/admin/callback'&&request.method==='GET'){
 const flow=await unseal(env,cookie(request,FLOW),'flow');const code=u.searchParams.get('code');
 if(!flow||!code||code.length>1024||u.searchParams.get('state')!==flow.state)return new Response('로그인 요청이 만료되었거나 잘못되었습니다. /admin/ 에서 다시 로그인하세요.',{status:403,headers:{...H,'Set-Cookie':setCookie(FLOW,'',0)}});
 const r=await fetch('https://github.com/login/oauth/access_token',{method:'POST',redirect:'manual',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({client_id:env.OAUTH_CLIENT_ID,client_secret:env.OAUTH_CLIENT_SECRET,code,redirect_uri:callback,code_verifier:flow.verifier})});
 const t=await r.json();if(!r.ok||typeof t.access_token!=='string')fail(403,'GitHub 인증 실패');
 const user=await fetch('https://api.github.com/user',{redirect:'manual',headers:{Authorization:'Bearer '+t.access_token,Accept:'application/vnd.github+json','User-Agent':'AnyangFoodbankAdmin','X-GitHub-Api-Version':'2022-11-28'}});
 const profile=await user.json();if(!user.ok||!Number.isSafeInteger(profile.id)||!allowed(env,profile.id)||typeof profile.login!=='string')return new Response('허용되지 않은 관리자 계정입니다.',{status:403,headers:{...H,'Set-Cookie':setCookie(FLOW,'',0)}});
 // OAuth token is used only for identity and is never stored or returned.
 return go('/admin/',[setCookie(FLOW,'',0),setCookie(SESSION,await seal(env,{kind:'session',id:profile.id,login:profile.login,exp:now()+3600}),3600)]);
 }
 if(p==='/admin/logout'&&request.method==='POST'&&request.headers.get('Origin')===u.origin&&request.headers.get('X-Admin-Request')==='1')return go('/admin/',[setCookie(SESSION,'',0),setCookie(FLOW,'',0)]);
 fail(405,'허용되지 않은 인증 요청');
}
function validURL(v){return v===''||(/^https:\/\/[^\s]+$/i.test(v))||(/^(images|attachments)\/[a-zA-Z0-9_/-]+\.[a-zA-Z0-9]+$/.test(v)&&!v.includes('..'))}
export function validPostURL(value){
 if(typeof value!=='string'||value.length>2048||/[\s\\]/.test(value.trim()))return false;
 try{const u=new URL(value.trim()),h=u.hostname.toLowerCase();return u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&h.includes('.')&&!h.endsWith('.local')&&!h.endsWith('.localhost')&&!h.includes(':')&&!/^\d+(\.\d+){3}$/.test(h);}catch{return false;}
}
export function validateImages(row){
 const images=row.images;
 if(!Array.isArray(images)||images.length>10)fail(400,'사진은 최대 10장까지 등록할 수 있습니다.');
 for(const image of images){
  if(!image||typeof image!=='object'||Array.isArray(image)||Object.keys(image).some(k=>!['url','alt','caption'].includes(k)))fail(400,'사진 정보 형식 오류');
  if(typeof image.url!=='string'||!image.url||image.url.length>2000||!validURL(image.url))fail(400,'사진 경로 형식 오류');
  for(const key of ['alt','caption'])if(typeof image[key]!=='string'||image[key].length>300)fail(400,'사진 설명은 300자 이하로 입력하세요.');
 }
 if(new Set(images.map(x=>x.url)).size!==images.length)fail(400,'동일한 사진 경로가 중복됩니다.');
 if(row.imageUrl!==(images[0]?.url||''))fail(400,'첫 번째 사진과 대표 사진이 일치하지 않습니다.');
}

export function attachmentType(name,a){
 if(typeof name!=='string'||name.length>180||/[\x00-\x1f\x7f/\\]/.test(name))fail(400,'파일 이름 형식 오류');
 const ext=name.split('.').pop().toLowerCase(),sig=Array.from(a.slice(0,12));
 const starts=bytes=>bytes.every((b,i)=>sig[i]===b);
 const allowed={pdf:()=>starts([37,80,68,70,45]),hwp:()=>starts([208,207,17,224,161,177,26,225]),doc:()=>starts([208,207,17,224,161,177,26,225]),xls:()=>starts([208,207,17,224,161,177,26,225]),ppt:()=>starts([208,207,17,224,161,177,26,225]),hwpx:()=>starts([80,75,3,4]),docx:()=>starts([80,75,3,4]),xlsx:()=>starts([80,75,3,4]),pptx:()=>starts([80,75,3,4]),jpg:()=>starts([255,216,255]),jpeg:()=>starts([255,216,255]),png:()=>starts([137,80,78,71,13,10,26,10]),webp:()=>starts([82,73,70,70])&&sig.slice(8,12).join(',')==='87,69,66,80'};
 if(!a.length||a.length>5*1024*1024)fail(400,'첨부파일은 5MB 이하로 등록하세요.');
 if(!allowed[ext]||!Object.hasOwn(allowed,ext)||!allowed[ext]())fail(400,'허용된 문서·이미지 파일 형식과 확장자가 일치하지 않습니다.');return ext;
}
export function validateAttachments(row){
 if(row.attachments===undefined)return;
 if(!Array.isArray(row.attachments)||row.attachments.length+(row.attachmentUrl?1:0)>5)fail(400,'첨부파일은 기존 링크를 포함해 최대 5개입니다.');
 const urls=[];for(const file of row.attachments){
  if(!file||typeof file!=='object'||Array.isArray(file)||Object.keys(file).some(k=>!['url','name','size'].includes(k)))fail(400,'첨부파일 정보 형식 오류');
  if(typeof file.url!=='string'||!/^attachments\/[a-f0-9-]{36}\.(pdf|hwp|hwpx|doc|docx|xls|xlsx|ppt|pptx|jpg|jpeg|png|webp)$/.test(file.url))fail(400,'첨부파일 경로 오류');
  if(typeof file.name!=='string'||!file.name.trim()||file.name.length>180||/[\x00-\x1f\x7f/\\]/.test(file.name))fail(400,'첨부파일 이름 오류');
  if(!Number.isSafeInteger(file.size)||file.size<1||file.size>5*1024*1024)fail(400,'첨부파일 크기 오류');urls.push(file.url);
 }if(new Set(urls).size!==urls.length)fail(400,'첨부파일 경로가 중복됩니다.');
}

export function validate(name,v){
 const str=(x,k)=>{if(typeof x!=='string'||x.length>10000)fail(400,`잘못된 항목: ${k}`);if(/Url$|URL$/.test(k)&&!validURL(x))fail(400,'HTTPS 또는 허용된 내부 파일 경로를 사용하세요.');};
 if(name==='site-settings'){
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!settings.includes(k)))fail(400,'기관 정보 형식 오류');
 for(const k of settings){if(numbers.includes(k)){if(!Number.isSafeInteger(v[k])||v[k]<0)fail(400,`숫자 오류: ${k}`)}else str(v[k],k)}
 }else{
 if(!Array.isArray(v)||v.length>200)fail(400,'최대 200개 항목');if(['activities','notices'].includes(name)){const ids=v.map(x=>x?.id).filter(x=>x!==undefined);if(new Set(ids).size!==ids.length)fail(400,'게시물 주소가 중복됩니다.');}
 for(const row of v){if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!fields[name].includes(k)))fail(400,'항목 형식 오류');for(const k of fields[name]){if(((name==='activities'&&['id','summary','images','sourceUrl'].includes(k))||(name==='notices'&&['id','attachments','imageUrl','images','sourceUrl'].includes(k)))&&row[k]===undefined)continue;if(name==='notices'&&k==='attachments'){validateAttachments(row);continue;}if(['activities','notices'].includes(name)&&k==='sourceUrl'){if(row[k]!==''&&!validPostURL(row[k]))fail(400,'게시글 URL은 공개 HTTPS 주소를 입력하세요.');continue;}if(['activities','notices'].includes(name)&&k==='images'){validateImages(row);continue;}if(k==='mainVisible'){if(typeof row[k]!=='boolean')fail(400,'노출 여부 오류')}else str(row[k],k)}if(name==='notices'&&row.id!==undefined&&!/^[a-zA-Z0-9_-]{1,80}$/.test(row.id))fail(400,'게시물 주소 형식 오류');if(name==='activities'){if(row.id!==undefined&&!/^[a-zA-Z0-9_-]{1,80}$/.test(row.id))fail(400,'게시물 주소 형식 오류');if(row.summary!==undefined&&row.summary.length>300)fail(400,'요약은 300자 이하로 입력하세요.');}if(!row.title.trim())fail(400,'제목을 입력하세요.');if(row.date!==undefined&&!/^\d{4}-\d{2}-\d{2}$/.test(row.date))fail(400,'날짜 형식 오류');if(row.activityDate&& !/^\d{4}-\d{2}-\d{2}$/.test(row.activityDate))fail(400,'날짜 형식 오류');if(name==='banners'&&!row.imageUrl)fail(400,'배너 사진을 등록하세요.');}
 }
}
export function storageBranch(env){
 const branches={'v0-3-development.anyang-foodbank.pages.dev':'v0.3-development','ayfoodbank.kr':'cloudflare-migration','www.ayfoodbank.kr':'cloudflare-migration','anyang-foodbank.pages.dev':'cloudflare-migration'};
 const expected=Object.hasOwn(branches,env.ADMIN_HOST)?branches[env.ADMIN_HOST]:null;
 if(!expected||env.GITHUB_BRANCH!==expected)fail(503,'관리자 주소와 저장 브랜치 설정이 일치하지 않습니다.');
 return expected;
}
async function gh(env,path,body){if(!env.GITHUB_TOKEN)fail(503,'GitHub 저장 권한 설정 필요');const branch=storageBranch(env);
const url=`https://api.github.com/repos/anywoman2026/anyang-foodbank/contents/${path}${body?'':`?ref=${encodeURIComponent(branch)}`}`;const r=await fetch(url,{method:body?'PUT':'GET',redirect:'manual',headers:{Authorization:`Bearer ${env.GITHUB_TOKEN}`,Accept:'application/vnd.github+json','User-Agent':'AnyangFoodbankAdmin','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},...(body?{body:JSON.stringify({...body,branch})}:{})});if(!r.ok)fail(r.status===409||r.status===422?409:502,r.status===409||r.status===422?'다른 변경사항과 충돌했습니다. 다시 불러오세요.':`GitHub 요청 실패 (${r.status})`);return r.json()}
async function bounded(req,max){const reader=req.body?.getReader();if(!reader)fail(400,'본문 없음');let total=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max){await reader.cancel();fail(413,'파일 또는 데이터 크기 초과');}parts.push(value)}const all=new Uint8Array(total);let pos=0;for(const a of parts){all.set(a,pos);pos+=a.length}return all}
export function imageType(a){if(a.length<16)return '';if(a[0]===255&&a[1]===216&&a[2]===255&&a.at(-2)===255&&a.at(-1)===217)return 'jpg';if([137,80,78,71,13,10,26,10].every((x,i)=>a[i]===x)&&utf.decode(a.subarray(12,16))==='IHDR')return 'png';if(utf.decode(a.subarray(0,4))==='RIFF'&&utf.decode(a.subarray(8,12))==='WEBP'&&new DataView(a.buffer,a.byteOffset,a.byteLength).getUint32(4,true)+8===a.length)return 'webp';return ''}
export async function onRequest(ctx){const {request,env}=ctx;try{
 const u=new URL(request.url);if(u.hostname!==(env.ADMIN_HOST||'anyang-foodbank.pages.dev'))fail(403,'허용된 관리자 주소가 아닙니다.');
 const p=u.pathname;
 if(['/admin/login','/admin/callback','/admin/logout'].includes(p))return await oauth(request,env,u);
 let email;try{email=await identity(request,env)}catch(e){if(e.status===401&&['/admin','/admin/','/admin/index.html'].includes(p)&&request.method==='GET')return loginPage();throw e;} 
 if(!p.startsWith('/admin/api/')){if(request.method!=='GET'&&request.method!=='HEAD')fail(405,'허용하지 않는 요청');if(p==='/admin')return Response.redirect(u.origin+'/admin/',302);if(!['/admin/','/admin/index.html','/admin/app.js','/admin/style.css'].includes(p))fail(404,'찾을 수 없음');const r=await ctx.next();return new Response(r.body,{status:r.status,headers:{...Object.fromEntries(r.headers),...H}})}
 if(request.method!=='GET'&&(request.method!=='POST'||request.headers.get('Origin')!==u.origin||request.headers.get('X-Admin-Request')!=='1'))fail(403,'잘못된 요청');
 const name=p.slice('/admin/api/'.length);
 if(name==='me'&&request.method==='GET')return json({email,branch:storageBranch(env)});
 if(name==='logout'&&request.method==='POST')return new Response(JSON.stringify({ok:true}),{headers:{...H,'Content-Type':'application/json','Set-Cookie':setCookie(SESSION,'',0)}});
 if(name==='image'&&request.method==='POST'){const a=await bounded(request,2*1024*1024);const ext=imageType(a);if(!ext)fail(400,'JPG, PNG, WebP 이미지만 허용됩니다.');const path=`images/admin/${crypto.randomUUID()}.${ext}`;const out=await gh(env,path,{message:'Admin: upload image',content:b64(a)});return json({path,commit:out.commit.sha});}
 if(name==='attachment'&&request.method==='POST'){
 if(request.headers.get('Content-Type')!=='application/octet-stream')fail(415,'파일 바이너리 요청 필요');
 const filename=u.searchParams.get('filename'),a=await bounded(request,5*1024*1024),ext=attachmentType(filename,a);
 const path=`attachments/${crypto.randomUUID()}.${ext}`,out=await gh(env,path,{message:'Admin: upload attachment',content:b64(a)});
 return json({path,name:filename,size:a.length,commit:out.commit.sha});
 }
 if(!files.includes(name))fail(404,'허용되지 않은 데이터');const path=`data/${name}.json`;
 if(request.method==='GET'){const out=await gh(env,path);return json({data:JSON.parse(utf.decode(decode(out.content.replace(/\s/g,'')))),sha:out.sha});}
 if(request.method==='POST'){if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail(415,'JSON 요청 필요');let body;try{body=JSON.parse(utf.decode(await bounded(request,750000)))}catch(e){if(e.status)throw e;fail(400,'JSON 오류')};if(!body||!/^[a-f0-9]{40}$/i.test(body.sha||''))fail(400,'파일 버전 오류');validate(name,body.data);const out=await gh(env,path,{message:`Admin: update ${name}`,sha:body.sha,content:b64(new TextEncoder().encode(JSON.stringify(body.data,null,2)+'\n'))});return json({sha:out.content.sha,commit:out.commit.sha});}
 fail(405,'허용하지 않는 요청');
 }catch(e){return json({error:e.status?e.message:'서버 오류'},e.status||500)}}
