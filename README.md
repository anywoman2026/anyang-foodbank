# 안양 푸드뱅크 홈페이지 – GitHub JSON 전환

## 배포
기존 저장소에서 작업용 브랜치를 만들고 main.js를 교체하고 data 폴더를 추가합니다. index.html, style.css, images는 원본 그대로입니다. Cloudflare Pages에서 GitHub 저장소를 연결하고 Framework preset None, Build command 없음, Build output directory /, Production branch는 검증 후 main을 사용합니다. 브라우저에서 HTML을 파일로 직접 열면 fetch가 차단될 수 있으므로 HTTP 서버 또는 Pages 미리보기에서 테스트하세요.

## 데이터 관리
- data/site-settings.json: 기관명, 대표문구, 연혁, 실적, 연락처. 원본 HTML에서 옮긴 값이며 최신성은 기관에서 확인해야 합니다.
- data/businesses.json: 주요 사업 3개. number, title, description, mainVisible (false이면 숨김).
- data/banners.json: 배열. 각 항목 title, activityDate, imageUrl. 빈 배열이면 원본 메인 배너가 표시됩니다.
- data/notices.json: 배열. 각 항목 date, title, content, attachmentUrl.
- data/activities.json: 배열. 각 항목 activityDate, title, content, imageUrl.
- 공지와 활동은 배열 앞쪽 3개 표시. 새 글은 앞에 추가하세요.
- 이미지 및 첨부는 저장소 상대 경로를 입력합니다. 기존 활동 이미지 2개는 보존했지만 제목과 날짜가 확인되지 않아 게시하지 않았습니다.
- 모든 JSON은 공개 데이터입니다. 개인정보, 비밀번호, 내부 문서는 넣지 마세요.

## 검증
Node.js 문법 검사, JSON 파싱, 원본 HTML/CSS/이미지 동일성 확인. Chromium HTTP 접속은 실행 환경 정책으로 차단되어 실제 브라우저 테스트는 미완료입니다. Google Sheets의 기존 게시 데이터는 제공되지 않아 이전하지 않았습니다. 배포나 GitHub 커밋은 수행하지 않았습니다.
