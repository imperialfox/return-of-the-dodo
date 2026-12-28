#!/bin/sh
# Compile the Blood game to WebAssembly and gather the playable page in dist/.
set -e
cd "$(dirname "$0")/.."
command -v blood >/dev/null || PATH="$HOME/.local/blood:$PATH"
mkdir -p dist
blood build app.root -o dist/dodo.wasm --cdylib --target wasm32-unknown-unknown
