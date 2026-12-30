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

# Blood hands its last step to clang and wasm-ld. Cloudflare's machine has neither and lets nobody install them, so
# Ubuntu's own packages are unpacked in the home folder. These versions stay in Ubuntu's archive for good.
llvm=$HOME/.local/llvm
if ! { command -v clang && command -v wasm-ld; } >/dev/null; then
  if [ ! -x "$llvm/clang" ]; then
    mkdir -p "$llvm/root"
    while read -r sum file; do
      fetch package.deb "http://archive.ubuntu.com/ubuntu/pool/$file" "$sum" >/dev/null
      dpkg -x "$work/package.deb" "$llvm/root"
    done <<END
3d028a3b4c0b3dc942e043db94e153baedf5c384283181d274a5e915da1b5135 universe/l/llvm-toolchain-18/clang-18_18.1.3-1_amd64.deb
3a57f9d283186f0779020104ae81db8138657d0ea36809cf06d9cc2bcbce387d universe/l/llvm-toolchain-18/lld-18_18.1.3-1_amd64.deb
91df14d6e3829652b837e2b368e35b076124277f2962a3f3daaea296bf86e4b0 universe/l/llvm-toolchain-18/libclang-common-18-dev_18.1.3-1_amd64.deb
826621c8e678dd27b4f5c3a9b26d10aae50d5de2d95575695a17c91014f5eaa5 main/l/llvm-toolchain-18/libllvm18_18.1.3-1_amd64.deb
899e354d4719c31eb7829517a3ed8d6b64173590fb5c7fe7371ede469fbbe05d main/l/llvm-toolchain-18/libclang-cpp18_18.1.3-1_amd64.deb
3afbc8ddf835049dd4d88275b9d13680e4c4cdd59e191cbd63424152cc08e00e main/libe/libedit/libedit2_3.1-20230828-1build1_amd64.deb
8e97b7d541416512a81e7845c5f21910344c9c5c610893cf265d3298e0caad6b main/libb/libbsd/libbsd0_0.12.1-1build1_amd64.deb
77f8cdbf03a43656bbf6604e18bd16834fc8bf2c949d4fbdf24ac297869b667a main/libm/libmd/libmd0_1.1.0-2build1_amd64.deb
8c4efd7abe155df3cf0f9b64d659f2d866215785f8e8c44234fbb341d58cc967 main/libx/libxml2/libxml2_2.9.14+dfsg-1.3ubuntu3_amd64.deb
d29c97a21a3e3254731cfac186e4d4e611e5e67d2c9a0430f6acfbd9acaefa2e main/i/icu/libicu74_74.2-1ubuntu3_amd64.deb
637e6a7744de08cd331a41f4efd0d24e6ea9064843dea9d1c6ca87bdb5f038a2 main/libf/libffi/libffi8_3.4.6-1build1_amd64.deb
END
    # Each tool gets its libraries by itself, so that nothing else on the machine picks them up. clang goes last: it says that all is there.
    for tool in wasm-ld clang; do
      printf '#!/bin/sh\nLD_LIBRARY_PATH=%s exec %s "$@"\n' "$llvm/root/usr/lib/x86_64-linux-gnu:$llvm/root/usr/lib/llvm-18/lib" "$llvm/root/usr/lib/llvm-18/bin/$tool" > "$llvm/$tool"
      chmod +x "$llvm/$tool"
    done
  fi
  export PATH="$llvm:$PATH" BLOOD_CC="$llvm/clang" BLOOD_WASM_LD="$llvm/wasm-ld"
fi

if [ -n "$HERE" ]; then src=$(cd .. && pwd); else
  src=$work/src; commit=$(grep -oE '^[0-9a-f]{40}$' release.txt)
  git init -q "$src"; git -C "$src" fetch -q --depth 1 "$repo" "$commit"; git -C "$src" checkout -q FETCH_HEAD
fi
sh "$src/scripts/build.sh"

rm -rf out; mkdir -p out/relay out/game
(cd "$src/dist" && cp -r *.js *.html *.webmanifest *.png dodo.wasm fonts "$site/out/game/")
# The music is free to pass on with credit (site/README.md).
cp -r "$src/site/music" out/game/music
# Ivan's own gun recordings are not free to pass on, so a build that has them stops here. Friends hear the free ones in guns/ instead.
# Those follow main and not the release, so the version the browser keeps is stamped with them too.
[ ! -e out/game/guns ]
cp -r guns out/game/guns
sed -i "s/const V = 'dodo-[0-9a-f]*/&-$(cat guns/*.mp3 | sha256sum | cut -c1-8)/" out/game/sw.js
grep -qE "const V = 'dodo-[0-9a-f]+-[0-9a-f]{8}'" out/game/sw.js
cp "$src/relay/worker.js" "$src/relay/hall.js" out/relay/
cp _headers out/game/
# The page that tells a friend how to join, at /friends. It is not part of the game, so it follows main and not the release.
mkdir -p out/game/friends; cp friends/friends.html out/game/; cp friends/*.jpg out/game/friends/
sed -i 's/<meta name="relay" content="">/<meta name="relay" content="here">/' out/game/index.html
grep -q 'name="relay" content="here"' out/game/index.html
echo "The public copy is ready: $(find out/game -type f | wc -l) files."
