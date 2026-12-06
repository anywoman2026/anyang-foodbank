# 안양 푸드뱅크 관리자 v0.2 — GitHub OAuth 설치

Zero Trust 가입 및 결제수단 등록을 사용하지 않습니다. 기존 Pages 프로젝트와 cloudflare-migration 브랜치를 유지합니다. 기존 홈페이지와 데이터는 덮어쓰지 않습니다. 실제 계정 연동 전 테스트용입니다.

## 1. OAuth 앱 만들기
GitHub의 anywoman2026 계정으로 로그인 후 https://github.com/settings/developers 에서 OAuth Apps > New OAuth App 선택.
- Application name: Anyang Foodbank Admin
- Homepage URL: https://anyang-foodbank.pages.dev/
- Authorization callback URL: https://anyang-foodbank.pages.dev/admin/callback
- Device Flow: 선택하지 않음
Register application 후 Client ID를 기록하고 Generate a new client secret 클릭. Secret은 Cloudflare에만 등록. 채팅이나 GitHub 파일에 넣지 않음.
https://api.github.com/users/anywoman2026 에서 숫자 id 확인 (node_id 아님). 실제 로그인할 관리자의 ID 사용. 복수 관리자 ID는 쉼표로 구분. GitHub 2단계 인증 권장.

## 2. 별도 저장용 GitHub 토큰
https://github.com/settings/personal-access-tokens/new 에서 Fine-grained token 생성. Resource owner anywoman2026, Only select repositories > anyang-foodbank, Contents: Read and write, 나머지 불필요 권한 없음. 만료 기간 지정. 토큰은 Cloudflare Secret에만 저장. OAuth 로그인 토큰은 신원 확인에만 사용하고 저장하지 않음. 저장용 토큰은 저장소 전체 콘텐츠 권한이므로 유출에 특히 주의. 서버에서 허용 파일 경로 및 브랜치 제한.

## 3. Cloudflare Pages 환경 변수
Workers & Pages > anyang-foodbank > Settings > Variables and Secrets > Production:
- OAUTH_CLIENT_ID: Text, OAuth 앱 Client ID
- OAUTH_CLIENT_SECRET: Secret, OAuth 앱 Client secret
- SESSION_SECRET: Secret, 암호학적으로 무작위 생성한 32바이트 이상 비밀값 (예: PowerShell에서 아래 명령으로 64자리 hex 생성)
- ADMIN_GITHUB_IDS: Text, 숫자 ID 목록
- GITHUB_TOKEN: Secret, Fine-grained token
- ADMIN_HOST: Text, anyang-foodbank.pages.dev
- GITHUB_BRANCH: Text, cloudflare-migration
PowerShell: `$b = New-Object byte[] 32; $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create(); $rng.GetBytes($b); [BitConverter]::ToString($b).Replace('-',''); $rng.Dispose()`
생성값을 외부에 공유하지 마세요. Preview 환경에는 비밀값을 등록하지 않습니다. Functions 무료 한도 초과 시 Fail closed 선택. 이전 Access 변수는 필요 없음.

## 4. 업로드 및 빌드 설정
cloudflare-migration 브랜치 최상위에 admin/ 및 functions/ 폴더, _routes.json, build-admin.sh 추가. 기존 파일은 그대로 유지. ADMIN-SETUP.md는 로컬 설명서입니다. 폴더 경로가 유지되는지 확인. Cloudflare Pages 빌드 설정에서 Framework None, Build command `sh build-admin.sh`, Build output directory `dist`, Root directory 기본값. 이 스크립트는 기존 정적 파일만 dist로 복사하여 서버 소스와 설치 설명서를 공개 산출물에 넣지 않습니다. 현재 원본 ZIP 구조 기준이며 추후 새 정적 파일/폴더를 추가하면 복사 목록을 갱신해야 합니다. 설정 변경 후 최신 커밋 재배포. 이전 버전 배포 중에는 관리자 API가 정상 동작하지 않을 수 있으므로 설정 완료 후 검증.

## 5. 필수 테스트
- 시크릿 창에서 / 및 /data/site-settings.json 공개, /admin/ 로그인 안내, /admin/api/me 및 /admin/api/notices 401.
- GitHub 로그인 후 지정 ID만 접근. 허용되지 않은 계정 거부. Preview 도메인은 거부. 로그아웃 후 기존 브라우저에서 API 접근 불가.
- 대표 문구 변경 및 GitHub 커밋/Cloudflare 배포 확인 후 복구.
- 공지/활동/배너/사업 CRUD, 사진 업로드, 기관 정보/봉사 실적, 충돌 테스트, 모바일 점검.
- 실패하면 새 커밋을 되돌리고 기존 빌드 설정(명령 공란, 출력 루트)으로 복원.

## 보안 및 제한
OAuth state와 PKCE S256 적용, 서명된 HttpOnly/Secure/SameSite=Lax 쿠키(1시간), 매 API 요청 관리자 ID 확인, 쓰기 Origin 및 사용자 지정 헤더 검증. 로그아웃은 현재 브라우저 쿠키 제거 방식이며 탈취된 세션은 만료까지 유효할 수 있음. 강제 전체 세션 폐기는 SESSION_SECRET 교체 후 재배포, 개별 사용자 차단은 ID 목록 제거 후 재배포. GitHub OAuth 토큰은 신원 확인 후 서버에서 폐기(별도 GitHub 권한 철회는 GitHub 설정에서). 실제 계정/배포 및 브라우저 테스트 미완료. 로컬 모의 테스트와 문법 검사는 완료.
기존 공지/활동 최근 3개 표시 유지, 종류당 200개 제한. 사진 JPG/PNG/WebP 최대 2MB, 시그니처 검사만 수행하며 완전한 파일 분석/EXIF 제거 미지원. 공개 전 초상권·개인정보 확인. 사진은 별도 커밋이며 게시물 삭제로 원본 자동 삭제되지 않음. PDF 첨부는 링크 입력. 공개 저장소에 이용자 명단·개인정보·비공개 문서·토큰 저장 금지. Git 기록에 남을 수 있음. 무료 플랜 사용량 제한 적용.

2026-12-06 공식 도메인 ayfoodbank.kr 적용
