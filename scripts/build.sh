#!/bin/sh
# Compile the Blood game to WebAssembly and gather the playable page in dist/.
set -e
cd "$(dirname "$0")/.."
command -v blood >/dev/null || PATH="$HOME/.local/blood:$PATH"
mkdir -p dist/fonts
node scripts/words.mjs
node scripts/wiki.mjs
blood build app.root -o dist/dodo.wasm --cdylib --target wasm32-unknown-unknown
cp web/*.js web/*.html web/*.webmanifest dist/
# Reports say which commit they came from, so that a recording can be played on the same build. A plus means it had changes of its own.
commit=$(git rev-parse --short=10 HEAD 2>/dev/null || echo unknown)
[ -z "$(git status --porcelain -- game web 2>/dev/null)" ] || commit="$commit+"
sed "s/__COMMIT__/$commit/" web/tape.js > dist/tape.js
cp web/fonts/* dist/fonts/
cp web/icons/*.png dist/ 2>/dev/null || true
# Gun recordings are licensed for playing, not for passing on, so they stay out of this public repository.
# Put them in recordings/guns/ (ignored by git). Without them the game makes its own gunfire.
rm -rf dist/guns
[ ! -d recordings/guns ] || { mkdir -p dist/guns && cp recordings/guns/*.mp3 dist/guns/; }
# Recorded music, as scripts/cut-music.sh leaves it in recordings/music/. Without it the game makes its own.
rm -rf dist/music
[ ! -f recordings/music/list.json ] || { mkdir -p dist/music && cp recordings/music/* dist/music/; }
build=$(cat dist/dodo.wasm web/*.js web/index.html $(ls dist/guns/*.mp3 dist/music/list.json 2>/dev/null) | sha256sum | cut -c1-12)
sed "s/__BUILD__/$build/" web/sw.js > dist/sw.js
