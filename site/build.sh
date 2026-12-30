#!/bin/sh
# Make the public copy in site/out/, from the commit named in site/release.txt and no other.
# Cloudflare runs this. It may start by itself after a large merge, and then it makes the same version again.
# HERE=1 sh site/build.sh   takes the files as they are here instead, to try a change before it is released.
# KEEP=1 leaves what is in site/out/ alone, for `wrangler dev` after that.
set -e
cd "$(dirname "$0")"
[ -z "$KEEP" ] || exit 0
site=$PWD; repo=https://github.com/imperialfox/return-of-the-dodo
BLOOD=0.0.25; BLOOD_SHA256=0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
fetch() { curl -fsSL --retry 3 -o "$work/$1" "$2"; echo "$3  $work/$1" | sha256sum -c -; }

if [ ! -x "$HOME/.local/blood/blood" ]; then
  fetch blood.tar.gz "https://github.com/anomalyco/blood/releases/download/v$BLOOD/blood-$BLOOD-linux-x86_64.tar.gz" "$BLOOD_SHA256"
  mkdir -p "$HOME/.local/blood"; tar xzf "$work/blood.tar.gz" -C "$HOME/.local/blood"
fi

if [ -n "$HERE" ]; then src=$(cd .. && pwd); else
  src=$work/src; commit=$(grep -oE '^[0-9a-f]{40}$' release.txt)
  git init -q "$src"; git -C "$src" fetch -q --depth 1 "$repo" "$commit"; git -C "$src" checkout -q FETCH_HEAD
fi
sh "$src/scripts/build.sh"

rm -rf out; mkdir -p out/relay out/game
(cd "$src/dist" && cp -r *.js *.html *.webmanifest *.png dodo.wasm fonts "$site/out/game/")
# The music is free to pass on with credit (site/README.md). The gun recordings are not, so they never come along.
cp -r "$src/site/music" out/game/music
cp "$src/relay/worker.js" "$src/relay/hall.js" out/relay/
cp _headers out/game/
sed -i 's/<meta name="relay" content="">/<meta name="relay" content="here">/' out/game/index.html
grep -q 'name="relay" content="here"' out/game/index.html
[ ! -e out/game/guns ]
echo "The public copy is ready: $(find out/game -type f | wc -l) files."
