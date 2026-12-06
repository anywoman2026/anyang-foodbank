#!/bin/sh
set -eu
rm -rf dist
mkdir dist
cp index.html style.css main.js _routes.json dist/
cp -R data images admin guide donation dist/
cp detail.js detail.css dist/
for p in attachments favicon.ico robots.txt sitemap.xml _headers _redirects; do
  if [ -e "$p" ]; then cp -R "$p" dist/; fi
done
