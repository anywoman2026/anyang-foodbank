import {readFile} from 'node:fs/promises';

// Read-only review. A passing functional test suite does not authorize production.
const admin = await readFile('functions/admin/[[path]].js', 'utf8');
const settings = JSON.parse(await readFile('data/site-settings.json', 'utf8'));
const blockers = [];
if (/const branch\s*=\s*['"]v0\.3-development['"]/.test(admin)) {
  blockers.push('관리자 저장 대상이 개발 브랜치로 고정되어 있음. 운영용 저장 대상 검토 전 그대로 병합하지 마세요.');
}
for (const [key, value] of Object.entries(settings)) {
  if (typeof value === 'string' && /-테스트\s*$/.test(value)) {
    blockers.push(`${key}: 테스트 문구가 남아 있음.`);
  }
}
if (!settings['운영시간'] || /홈페이지에서 확인|준비 중|미정/.test(settings['운영시간'])) {
  blockers.push('운영시간: 실제 운영 요일·시간 확인 필요.');
}
console.log(`현재 등록 전화번호: ${settings['전화번호']} (사용자 확인 완료)`);
console.log(`운영 전 점검: ${blockers.length}개 미해결`);
for (const message of blockers) console.log(`BLOCK: ${message}`);
console.log('이 검사는 소스의 알려진 항목만 확인합니다. 운영 배포 승인·실제 운영 인증 검증을 대체하지 않습니다.');
if (blockers.length) process.exitCode = 1;
