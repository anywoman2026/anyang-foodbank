import assert from 'node:assert/strict';
import {linkParts,renderActivityText} from './activity-links.mjs';
let checks=0;
for(const [text,links] of [
 ['일반 본문\n줄바꿈',[]],
 ['자세히 https://blog.naver.com/foodbank/123 확인',['https://blog.naver.com/foodbank/123']],
 ['http://example.org/a?q=1&b=2',['http://example.org/a?q=1&b=2']],
 ['www.example.com 안내',['https://www.example.com/']],
 ['(https://example.com/test).',['https://example.com/test']],
 ['https://example.com/a_(b)',['https://example.com/a_(b)']],
 ['https://example.com/a, https://example.org/b!',['https://example.com/a','https://example.org/b']],
 ['javascript:alert(1) data:text/html,test',[]],
 ['https://user:password@example.com/private',[]],
 ['메일 user@www.example.com',[]],
 ['<script>alert(1)</script> https://example.com/',['https://example.com/']],
 ['https://example.com/한글',['https://example.com/%ED%95%9C%EA%B8%80']]
]){
 const parts=linkParts(text);assert.equal(parts.map(p=>p.text).join(''),text);checks++;
 assert.deepEqual(parts.filter(p=>p.href).map(p=>p.href),links);checks++;
}
class Node {constructor(tag){this.tagName=tag;this.children=[];}append(node){this.children.push(node);}}
const doc={createElement:tag=>new Node(tag)};
const dom=renderActivityText('<img onerror=alert(1)> https://example.com/',doc);
assert.equal(dom.children[0].textContent,'<img onerror=alert(1)> ');checks++;
assert.equal(dom.children[1].tagName,'a');checks++;
assert.equal(dom.children[1].target,'_blank');checks++;
assert.equal(dom.children[1].rel,'noopener noreferrer');checks++;
console.log(`PASS: ${checks} automatic URL linking and safe text rendering checks.`);
