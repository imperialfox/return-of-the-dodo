// Four players, two with a mouse and two on phones, meet over the real relay running on this machine, and raid together.
// One reloads the page in the middle and comes back. One loses the line and comes back. One goes home early.
// node tests/party.cjs [folder for pictures]   needs: scripts/build.sh, node scripts/serve.mjs 8099, and `npm install` in relay/
const { open } = require('./driver.cjs');
const { chromium } = require('playwright');
const { spawn } = require('node:child_process'), path = require('node:path');
const out = process.argv[2] || '/tmp', nap = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 8787 + Math.floor(Math.random() * 500);
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  party: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  const relay = spawn('node', ['node_modules/wrangler/bin/wrangler.js', 'dev', '--port', PORT, '--var', 'PAGES:http://localhost:8099'], { cwd: path.join(__dirname, '../relay'), stdio: 'pipe', env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } });
  process.on('exit', () => relay.kill());
  let said = ''; for (const s of [relay.stdout, relay.stderr]) s.on('data', (d) => { said += d; });
  for (let i = 0; !/Ready on/.test(said); i++) { if (i > 150) throw new Error('the relay did not start: ' + said.slice(-500)); await nap(200); }
  const strange = await fetch(`http://localhost:${PORT}/party/ABCDEF`, { headers: { Upgrade: 'websocket', Origin: 'https://elsewhere.example' } }).then((r) => r.status, () => 403);
  check(strange !== 101, 'the relay serves only our own page', strange);

  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const make = async (touch, hash = '') => {
    const ctx = await browser.newContext({ viewport: touch ? { width: 874, height: 402 } : { width: 1280, height: 720 }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
    await ctx.addInitScript((p) => { window.dodoRelay = `ws://localhost:${p}`; }, PORT);
    return { ...await open({ browser, ctx, url: `http://localhost:8099/dist/index.html?still&brief&seed=5${hash}` }), touch };
  };
  const all = [await make(false)];
  const pass = async (n, who = all) => { for (let i = 0; i < n; i += 3) { const t = Date.now(); await Promise.all(who.map((g) => g.step(3))); await nap(Math.max(0, 50 - (Date.now() - t))); } };
  const spot = (g, id) => g.page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
  const press = async (g, id) => { let c = await spot(g, id); for (let i = 0; !c && i < 60; i++) { await pass(6); c = await spot(g, id); } /* the relay answers when it can: the link's button waits for it */ if (!c) throw new Error(`no control ${id}: ${JSON.stringify(await read(g))}`); await (g.touch ? g.tap(...c) : g.click(...c)); };
  const read = (g) => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = v.data; return { x: d[0], z: d[1], t: d[4], screen: dodo.state[0], phase: dodo.state[6], shared: dodo.g.shared() }; });
  const agree = async (rounds, who = all) => { const marks = new Map(); let same = 0, differs = 0; for (let i = 0; i < rounds; i++) { await pass(6, who); for (const g of who) { const s = (await read(g)).shared; if (!s?.markAt) continue; const was = marks.get(s.markAt); if (!was) marks.set(s.markAt, { mark: s.mark, by: new Set([g]) }); else if (!was.by.has(g)) { was.by.add(g); was.mark === s.mark ? same++ : differs++; } } } return { same, differs }; };

  await pass(6); await press(all[0], 908); await pass(30); await press(all[0], 1202); await pass(6);
  const link = await all[0].page.evaluate(() => navigator.clipboard.readText()), hash = new URL(link).hash;
  check(/^#[A-Z2-9]{6}$/.test(hash), 'the first gets a link to send', link);
  for (const touch of [true, false, true]) all.push(await make(touch, hash));
  await pass(60);
  const met = await Promise.all(all.map((g) => read(g)));
  check(met.every((q) => q.screen === 17), 'the link leads straight to the others', met);
  await all[0].shot(`${out}/party_lobby.jpg`); await all[1].shot(`${out}/party_lobby_phone.jpg`);
  await press(all[0], 1200); await pass(60);
  const off = await Promise.all(all.map((g) => read(g)));
  check(off.every((q, i) => q.phase === 1 && q.shared?.crew === 4 && q.shared.home === i), 'four set out together', off);
  await all[0].page.keyboard.down('w'); await all[2].page.keyboard.down('a');
  const a = await agree(30);
  check(a.same > 6 && !a.differs, 'four copies agree', a);
  await all[0].shot(`${out}/party_raid.jpg`); await all[1].shot(`${out}/party_raid_phone.jpg`);

  // The third reloads the page.
  const before = await read(all[2]);
  await all[2].page.keyboard.up('a');
  const rest = [all[0], all[1], all[3]], old = all[2];
  const again = open({ browser, ctx: { newPage: async () => { await old.page.reload(); return old.page; } }, url: old.page.url() });
  let ready = false; again.then(() => { ready = true; }, () => { ready = true; });
  while (!ready) await pass(6, rest);
  all[2] = { ...await again, touch: false };
  await pass(150);
  const back = await read(all[2]);
  check(back.phase === 1 && back.shared?.crew === 4 && back.shared.home === 2 && back.shared.ticks > before.shared.ticks, 'a reload comes back to the same raid', [before, back]);
  const b = await agree(30);
  check(b.same > 6 && !b.differs, 'and agrees with the rest', b);
  await all[2].page.keyboard.down('d'); const p0 = await read(all[2]); await pass(60); const p1 = await read(all[2]); await all[2].page.keyboard.up('d');
  check(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 1, 'and can walk again', [p0, p1]);

  // The second loses the line for a moment, then the fourth for longer than the others will wait.
  await all[1].page.evaluate(() => dodo.post.sock.close());
  const c = await agree(30);
  check(c.same > 6 && !c.differs && (await read(all[1])).shared?.crew === 4, 'a short gap in the line is not noticed', c);
  const three = [all[0], all[1], all[2]], t0 = (await read(all[0])).t;
  await pass(660, three);
  const on = await read(all[0]);
  check(on.t > t0 + 3, 'a phone asleep does not hold the others up for long', [t0, on]);
  await pass(240);
  const woke = await Promise.all(all.map((g) => read(g))), d = await agree(30);
  check(woke[3].shared?.home === 3 && woke[3].shared.slow === -1 && d.same > 6 && !d.differs, 'and when it wakes it is back with them', [woke[3], d]);

  await all[1].page.evaluate(() => 0);
  await all[0].page.keyboard.up('w');
  await all[2].page.keyboard.press('Escape'); await pass(6); await press(all[2], 604); await pass(3); await press(all[2], 604); await pass(150);
  // Their page may even be closed or asleep: nobody has to wait for somebody who is finished.
  const from = (await read(all[0])).shared.ticks;
  const lone = await agree(30, [all[0], all[1], all[3]]);
  lone.ticks = (await read(all[0])).shared.ticks - from;
  check((await read(all[2])).phase === 3 && lone.ticks > 130 && lone.same > 1 && !lone.differs, 'one gives up and three carry on without a pause', lone);

  // Then the rest give up too. All four are in one Nest, and out again together.
  // The staff may have finished somebody already, and then there is nothing left to give up.
  for (const g of [all[0], all[1], all[3]]) { if ((await read(g)).phase === 3) continue; await g.page.keyboard.press('Escape'); await pass(6); await press(g, 604); await pass(3); await press(g, 604); await pass(150); }
  // Whoever fell only just now sees the picture go dark first; the button comes with the summary.
  await pass(150);
  for (const g of all) { await press(g, 950); await pass(9); }
  await pass(60);
  const spots = [[1, 0.5], [-4.5, -1.5], [-3, 1.8], [4, 0.5]];
  for (const [i, g] of all.entries()) await g.page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), spots[i]);
  await pass(90);
  const about = await Promise.all(all.map((g) => g.page.evaluate(() => { const v = dodo.g.floats('mates', 13, 64), d = v.data, o = []; for (let i = 0; i < v.n; i += 3) o.push([d[i], d[i + 1]]); return { o, w: dodo.post.host.here() }; })));
  await all[0].shot(`${out}/party_nest.jpg`); await all[1].shot(`${out}/party_nest_phone.jpg`);
  check(about.every((q, i) => about.every((p, k) => k === i || Math.hypot(q.o[k][0] - p.w[0] / 100, q.o[k][1] - p.w[1] / 100) < 0.3)), 'four stand in one Nest', about);
  for (const g of all) { await g.page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -0.6, 3.4, 0, 0)); await pass(9); await g.page.keyboard.press('f'); await pass(6); await press(g, 411); await pass(6); }
  await pass(30); await all[1].shot(`${out}/party_again_phone.jpg`); await press(all[0], 1200); await pass(60);
  const more = await Promise.all(all.map((g) => read(g)));
  check(more.every((q, i) => q.phase === 1 && q.shared?.crew === 4 && q.shared.home === i), 'and all go again, in the same order', more);
  const e = await agree(20);
  check(e.same > 3 && !e.differs, 'and agree', e);
  check(all.every((g) => !g.errors.length), 'no errors in any page', all.flatMap((g) => g.errors));
  await browser.close();
  console.log(bad ? `party: ${bad} FAILED` : 'party: all passed');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
