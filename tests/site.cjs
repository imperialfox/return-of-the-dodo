// The public copy (site/): the game and its relay at one address. Two players meet by link, set out and stay in step.
// node tests/site.cjs [address]   without one: needs `HERE=1 sh site/build.sh` and `npm install` in relay/, and runs it on this machine
const { open } = require('./driver.cjs');
const { chromium } = require('playwright');
const { spawn } = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  site: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  let at = process.argv[2]?.replace(/\/$/, '');
  if (!at) {
    const port = 8900 + Math.floor(Math.random() * 90); at = `http://localhost:${port}`;
    const cf = spawn('node', ['relay/node_modules/wrangler/bin/wrangler.js', 'dev', '--port', port], { cwd: path.join(__dirname, '..'), stdio: 'pipe', env: { ...process.env, KEEP: '1', WRANGLER_SEND_METRICS: 'false', CI: '1' } });
    process.on('exit', () => cf.kill());
    let said = ''; for (const s of [cf.stdout, cf.stderr]) s.on('data', (d) => { said += d; });
    for (let i = 0; !/Ready on/.test(said); i++) { if (i > 150) throw new Error('it did not start: ' + said.slice(-500)); await nap(200); }
  }
  const get = (p, headers) => fetch(at + p, { headers });
  check((await get('/')).headers.get('x-robots-tag') === 'noindex', 'search engines are asked to leave it out');
  const guns = await Promise.all(['pistol', 'smg', 'shotgun', 'carbine', 'rifle', 'revolver'].map(async (n) => { const r = await get(`/guns/${n}.mp3`); return r.ok && fs.readFileSync(path.join(__dirname, '../site/guns', `${n}.mp3`)).equals(Buffer.from(await r.arrayBuffer())); }));
  check(guns.every(Boolean), 'the gunfire is the free six and no other', guns);
  check((await get('/music/list.json')).ok, 'the music is there');
  check(/Joining a friend/.test(await (await get('/friends')).text()), 'the page for friends is there');
  check((await get('/party/ABCDEF')).status === 426, 'the relay answers at the same address');

  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const asked = new Set();
  const make = async (hash = '') => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
    ctx.on('request', (q) => { if (/^http/.test(q.url())) asked.add(new URL(q.url()).origin); });
    return open({ browser, ctx, url: `${at}/?still&brief&seed=5${hash}` });
  };
  const all = [await make()];
  const ready = await all[0].page.evaluate(async () => { for (let i = 0; i < 50 && !dodo.sound.tapes; i++) await new Promise((r) => setTimeout(r, 100)); return dodo.sound.tapes?.map((t) => t && +t.from.toFixed(3)); });
  check(ready?.length === 7 && ready.slice(1).every((t) => t !== null && t < 0.05), 'the game can play all six, with no wait before the shot', ready);
  const pass = async (n) => { for (let i = 0; i < n; i += 3) { const t = Date.now(); await Promise.all(all.map((g) => g.step(3))); await nap(Math.max(0, 50 - (Date.now() - t))); } };
  const spot = (g, id) => g.page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
  const press = async (g, id) => { for (let i = 0; i < 60 && !await spot(g, id); i++) await pass(6); const c = await spot(g, id); if (!c) throw new Error(`no control ${id}`); await g.click(...c); };
  const read = (g) => g.page.evaluate(() => ({ phase: dodo.state[6], shared: dodo.g.shared() }));

  await pass(6); await press(all[0], 908); await press(all[0], 1202); await pass(6);
  const link = await all[0].page.evaluate(() => navigator.clipboard.readText());
  check(new RegExp(`^${at}/#[A-Z2-9]{6}$`).test(link), 'the link leads here', link);
  all.push(await make(new URL(link).hash)); await pass(60);
  await press(all[0], 1200); await pass(60);
  const off = await Promise.all(all.map(read));
  check(off.every((q, i) => q.phase === 1 && q.shared?.crew === 2 && q.shared.home === i), 'two set out together', off);
  await all[0].page.keyboard.down('w'); await all[1].page.keyboard.down('a');
  const marks = new Map(); let same = 0, differs = 0;
  for (let i = 0; i < 30; i++) { await pass(6); for (const g of all) { const s = (await read(g)).shared; if (!s?.markAt) continue; const was = marks.get(s.markAt); if (!was) marks.set(s.markAt, { mark: s.mark, by: g }); else if (was.by !== g) was.mark === s.mark ? same++ : differs++; } }
  check(same > 4 && !differs, 'both copies agree', { same, differs });
  check([...asked].every((o) => o === new URL(at).origin), 'nothing is sent anywhere else', [...asked]);
  await browser.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
