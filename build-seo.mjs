import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Only the existing production branch may produce indexable public pages.
export async function buildSeo(directory, branch) {
  const production = branch === 'cloudflare-migration';
  const origin = 'https://ayfoodbank.kr';
  const routes = ['', 'guide/', 'donation/', 'activities/', 'notices/'];
  const escape = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  for (const route of routes) {
    const file = resolve(directory, route, 'index.html');
    let html = await readFile(file, 'utf8');
    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1];
    const description = html.match(/<meta\s+name="description"\s+content="([^"]*)"\s*\/?\s*>/i)?.[1];
    if (!title || !description) throw new Error(`SEO metadata missing: ${route || '/'}`);
    html = html.replace(/<meta\s+name="robots"[^>]*>/gi, '')
      .replace(/<link\s+rel="canonical"[^>]*>/gi, '')
      .replace(/<meta\s+property="og:(?:type|locale|site_name|title|description|url|image|image:alt)"[^>]*>/gi, '');
    const tags = [
      `<meta name="robots" content="${production ? 'index,follow' : 'noindex,nofollow'}">`,
      `<link rel="canonical" href="${origin}/${route}">`,
      '<meta property="og:type" content="website">',
      '<meta property="og:locale" content="ko_KR">',
      '<meta property="og:site_name" content="안양 푸드뱅크">',
      `<meta property="og:title" content="${escape(title)}">`,
      `<meta property="og:description" content="${description}">`,
      `<meta property="og:url" content="${origin}/${route}">`,
      `<meta property="og:image" content="${origin}/images/common/logo.png">`,
      '<meta property="og:image:alt" content="안양 푸드뱅크 로고">'
    ].join('\n');
    if (!/<\/head>/i.test(html)) throw new Error(`Missing head: ${route}`);
    await writeFile(file, html.replace(/<\/head>/i, `${tags}\n</head>`));
  }
  await writeFile(resolve(directory, 'robots.txt'), production
    ? `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${origin}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n');
  const urls = production ? routes.map(route => `  <url><loc>${origin}/${route}</loc></url>`).join('\n') : '';
  await writeFile(resolve(directory, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  // Preserve attachment response headers. Preview protection covers every route.
  const headersPath = resolve(directory, '_headers');
  let headers = await readFile(headersPath, 'utf8');
  headers = headers.replace(/\n# BEGIN PREVIEW SEO[\s\S]*?# END PREVIEW SEO\n?/g, '');
  if (!production) headers += '\n# BEGIN PREVIEW SEO\n/*\n  X-Robots-Tag: noindex, nofollow\n# END PREVIEW SEO\n';
  await writeFile(headersPath, headers);
  return {production, pages: routes.length};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await buildSeo(resolve('dist'), process.env.CF_PAGES_BRANCH || '');
  console.log(`SEO build: ${result.production ? 'production' : 'preview'}, ${result.pages} pages`);
}
