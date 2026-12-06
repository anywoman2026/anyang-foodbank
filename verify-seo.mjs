import assert from 'node:assert/strict';
import {mkdtemp, mkdir, copyFile, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildSeo} from './build-seo.mjs';

const directory = await mkdtemp(join(tmpdir(), 'foodbank-seo-'));
let checks = 0;
const check = (value, message) => {assert.ok(value, message); checks++;};
try {
  const routes = ['', 'guide/', 'donation/', 'activities/', 'notices/'];
  for (const route of routes) {
    await mkdir(join(directory, route), {recursive:true});
    await copyFile(join(route, 'index.html'), join(directory, route, 'index.html'));
  }
  await copyFile('_headers', join(directory, '_headers'));
  for (const branch of ['v0.3-development', 'cloudflare-migration', '']) {
    const production = branch === 'cloudflare-migration';
    await buildSeo(directory, branch);
    for (const route of routes) {
      const html = await readFile(join(directory, route, 'index.html'), 'utf8');
      check(html.includes(`content="${production ? 'index,follow' : 'noindex,nofollow'}"`), 'Environment robots meta');
      check((html.match(/rel="canonical"/g) || []).length === 1, 'Single canonical');
      check(html.includes(`href="https://ayfoodbank.kr/${route}"`), 'Canonical path');
      check((html.match(/property="og:title"/g) || []).length === 1, 'Single Open Graph title');
      check(html.includes('property="og:description"'), 'Open Graph description');
    }
    const robots = await readFile(join(directory, 'robots.txt'), 'utf8');
    const sitemap = await readFile(join(directory, 'sitemap.xml'), 'utf8');
    const headers = await readFile(join(directory, '_headers'), 'utf8');
    check(production ? robots.includes('Allow: /') && robots.includes('Disallow: /admin') : robots.includes('Disallow: /\n'), 'Crawler policy');
    check((sitemap.match(/<loc>/g)||[]).length === (production ? 5 : 0), 'Sitemap route count');
    check(headers.includes('Content-Disposition: attachment') && headers.includes('Content-Security-Policy: sandbox'), 'Attachment headers preserved');
    check(headers.includes('X-Robots-Tag: noindex, nofollow') === !production, 'Preview response header');
  }
  console.log(`SEO: ${checks} checks passed`);
} finally {
  await rm(directory, {recursive:true, force:true});
}
