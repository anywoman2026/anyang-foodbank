#!/bin/sh
set -eu
rm -rf dist
mkdir dist
cp index.html style.css main.js _routes.json dist/
cp -R data images admin guide donation activities notices dist/
cp detail.js detail.css activity-model.mjs activity-ui.js activities.js notice-model.mjs notice-ui.js notices.js dist/
for p in attachments favicon.ico robots.txt sitemap.xml _headers _redirects; do
  if [ -e "$p" ]; then cp -R "$p" dist/; fi
done
for f in naver*.html google*.html; do
  if [ -e "$f" ]; then cp "$f" dist/; fi
done
node build-seo.mjs
cp activity-links.mjs post-content.mjs dist/
node build-icons.mjs
