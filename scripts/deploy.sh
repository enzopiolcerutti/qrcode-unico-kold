#!/bin/sh
# Publica dist/ na branch gh-pages (GitHub Pages). Uso: npm run deploy
set -e
cd "$(dirname "$0")/.."
npm run build
cd dist
git init -q -b gh-pages
git add -A
git commit -q -m "deploy $(date '+%Y-%m-%d %H:%M')"
git push -f -q https://github.com/enzopiolcerutti/qrcode-unico-kold.git gh-pages
rm -rf .git
echo "Publicado: https://enzopiolcerutti.github.io/qrcode-unico-kold/t/DEMO"
