# The Return of the Dodo

An original single-player extraction survival game for the browser. You are a dodo. Officially this is impossible.

The game is written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly. A small JavaScript host passes it input and time, and draws and plays what it asks for.

```sh
scripts/build.sh                  # needs Blood 0.0.25, clang and wasm-ld; writes dist/
node scripts/serve.mjs 8080 dist  # then open http://localhost:8080/
```

Start with [AGENTS.md](AGENTS.md) to work on it, [GAME_DESIGN_DOCUMENT.md](GAME_DESIGN_DOCUMENT.md) for what it is, and [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) for what changed, why, and who decided.
