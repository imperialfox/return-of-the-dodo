#!/bin/sh
# Compile the Blood game to WebAssembly and gather the playable page in dist/.
set -e
cd "$(dirname "$0")/.."
command -v blood >/dev/null || PATH="$HOME/.local/blood:$PATH"
mkdir -p dist/fonts
blood build app.root -o dist/dodo.wasm --cdylib --target wasm32-unknown-unknown
cp web/*.js web/*.html web/*.webmanifest dist/
cp web/fonts/* dist/fonts/
cp web/icons/*.png dist/ 2>/dev/null || true
build=$(cat dist/dodo.wasm web/*.js web/index.html | sha256sum | cut -c1-12)
sed "s/__BUILD__/$build/" web/sw.js > dist/sw.js
