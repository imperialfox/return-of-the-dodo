// Does this version take longer to draw than an older one? Both draw the same places by turns in one browser, so a busy machine slows both alike.
// node tests/cost.cjs <older commit, or a folder with its dist> [--limit 10] [--rounds 9] [--level High]   needs: scripts/build.sh for this version
// Fails if a place takes more than `limit` per cent longer. It draws in software, which makes pixels dearer and triangles cheaper than a graphics card does,
// so triangles have a limit of their own. A change that is worth its cost says so in its pull request, with the label "heavier".
const { execFileSync, spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright'), { open } = require(process.cwd()+'/tests/driver.cjs');
const root = process.cwd(), args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const limit = +opt('limit', 10), rounds = +opt('rounds', 9), level = ['Saver', 'Low', 'Balanced', 'High', 'Ultra', 'Max'].indexOf(opt('level', 'High')), older = args[0];
if (!older || level < 0) { console.log('Say which commit to compare with, such as origin/main.'); process.exit(2); }
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim(), made = [], servers = [];
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
/** A stored trip with nobody about, in fair weather. */
const trip = (f) => { const t = fs.readFileSync(path.join(path.join(process.cwd(),'tests'), 'data', f), 'utf8').trim(), b = t.slice(t.indexOf('{')).replace(/"mobs":\[.*\],"caches"/, '"mobs":[],"caches"').replace(/"breed":\d+/g, '"breed":0').replace(/"raids":\d+/, '"raids":1'); return `DODO ${t.split(' ')[1]} ${sum(b)} ${b}`; };
const PLACES = [['save_v3_raid.txt', [['village', 0, 36], ['cane', -20, 20], ['house', -10, 29], ['mill', 28, -38], ['garden', 40, 27]]], ['save_v4_highlands.txt', [['forest', 26, -2], ['tea house', 40, 19.6]]]];

async function serve(dir, port) {
  servers.push(spawn(process.execPath, [path.join(root, 'scripts/serve.mjs'), String(port), dir], { stdio: 'ignore' }));
  const url = `http://localhost:${port}/dist/index.html?still&brief&seed=5`;
  for (let i = 0; ; i++) { try { if ((await fetch(url)).ok) return url; } catch { if (i > 50) throw new Error('the server did not start'); } await new Promise((r) => setTimeout(r, 100)); }
}
const tidy = () => { for (const s of servers) s.kill(); for (const d of made) try { git('worktree', 'remove', '--force', d); } catch { /* left for the system to clear */ } };

/** One version with a picture of every place laid by, ready to be drawn again and again. */
async function lay(browser, url) {
  const g = await open({ browser, url, size: { width: 960, height: 540 } }), { page } = g; await g.step(5); await page.evaluate(() => { window.kept = []; });
  for (const [f, spots] of PLACES) {
    if (!await page.evaluate((t) => dodo.give(0, t), trip(f))) throw new Error(`${f} was refused`);
    await g.step(3);
    for (let i = 0; i < 6 && await page.evaluate(() => dodo.state[0]) !== 0; i++) {
      const c = await page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 2048), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return c; });
      await g.click(...(c[900] || c[600])); await g.step(3);
    }
    for (const [name, x, z] of spots) {
      // Versions from before there were levels know one way to draw a place.
      await page.evaluate(([x, z, level]) => { dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 20); dodo.g.x.dodo_detail?.(dodo.g.h, level); }, [x, z, level]); await g.step(60);
      await page.evaluate(([name, level]) => { dodo.g.x.dodo_detail?.(dodo.g.h, level); dodo.frame(1 / 60, false); const p = dodo.g.picture(), q = {}; for (const k in p) q[k] = p[k]?.slice ? p[k].slice() : p[k]; window.kept.push(q); }, [name, level]);
    }
  }
  return g;
}

(async () => {
  let dir = path.resolve(older);
  if (!fs.existsSync(path.join(dir, 'dist/dodo.wasm'))) {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dodo-cost-')); made.push(dir); git('worktree', 'add', '--detach', '--force', dir, git('rev-parse', older));
    execFileSync('sh', ['scripts/build.sh'], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] });
  }
  if (!fs.existsSync(path.join(root, 'dist/dodo.wasm'))) throw new Error('build this version first: scripts/build.sh');
  const port = 8900 + process.pid % 600, browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const both = [await lay(browser, await serve(dir, port)), await lay(browser, await serve(root, port + 1))], names = PLACES.flatMap((p) => p[1].map((q) => q[0]));
  const draw = (g, i) => g.page.evaluate(([i, level]) => {
    const r = dodo.r, gl = r.gl, b = new Uint8Array(4); if (dodo.g.x.dodo_detail) r.quality = level; r.scale = 1;
    const t = performance.now(); r.draw(window.kept[i], 960, 540); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return [performance.now() - t, r.stats.draws, r.stats.tris];
  }, [i, level]);
  let bad = 0; const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1], pc = (a, b) => (b / a - 1) * 100, all = [];
  const measure = async (i, n) => { const got = [[], []], what = []; for (let r = -1; r < n; r++) for (const k of r % 2 ? [0, 1] : [1, 0]) { const [ms, ...w] = await draw(both[k], i); if (r >= 0) got[k].push(ms); what[k] = w; } return { ms: got.map(mid), what }; };
  for (const [i, name] of names.entries()) {
    let q = await measure(i, rounds), slower = pc(...q.ms);
    // Once more before calling it slow: machines have hiccups.
    if (slower > limit) { q = await measure(i, rounds * 2); slower = Math.min(slower, pc(...q.ms)); }
    const more = pc(q.what[0][1], q.what[1][1]), ok = slower <= limit && more <= limit * 2; if (!ok) bad++; all.push(slower);
    console.log(`${ok ? 'pass' : 'FAIL'}  ${name.padEnd(10)} ${q.ms.map((t) => t.toFixed(0)).join(' to ')} ms (${slower.toFixed(0)}%), ${q.what.map((w) => w[0]).join(' to ')} draws, ${q.what.map((w) => Math.round(w[1] / 1000)).join(' to ')} thousand triangles (${more.toFixed(0)}%)`);
  }
  const errors = both[1].errors; if (errors.length) { bad++; console.log('FAIL  page errors', errors.slice(0, 3)); }
  console.log(bad ? `cost: ${bad} of ${names.length} places are more than ${limit}% slower or ${limit * 2}% fuller than ${older}. Make it cheaper, or leave it out below High (LEVELS in web/gl.js, share in game/art/part.blood).` : `cost: all within ${limit}% of ${older}, ${(all.reduce((a, b) => a + b, 0) / all.length).toFixed(0)}% on average`);
  await browser.close(); tidy(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  cost: ${String(e.stack || e).slice(0, 500)}`); tidy(); process.exit(1); });
