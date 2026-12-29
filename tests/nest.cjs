// Two friends after a shared trip: they land in one Nest, see each other walk about, keep their things apart, and go again.
// The page's live room is a stand-in, as in lobby.cjs.
// node tests/nest.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp', ACT = 2064, nap = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  nest: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  const wall = new Map(), pages = [];
  let lost = 0;
  const hang = async (page, id) => {
    await page.exposeFunction('wallPut', (note) => { if (++lost % 6 === 0) return; setTimeout(() => { wall.set(id, note); pages.forEach((p) => p.look()); }, 70); });
    await page.addInitScript(() => { window.claude = { use: async (what) => what === 'room' ? { presence: async (p) => { window.wallPut(JSON.parse(JSON.stringify(p))); }, onPeers: (fn) => { window.wallSee = fn; } } : null }; });
    pages.push({ id, look: () => page.evaluate((peers) => window.wallSee?.({ peers, left: [] }), [...wall].map(([k, presence]) => ({ peer: k, kind: 'viewer', sameTab: k === id, presence }))).catch(() => {}) });
    wall.set(id, {});
  };
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const make = async (id, touch) => { const ctx = await browser.newContext({ viewport: touch ? { width: 874, height: 402 } : { width: 1280, height: 720 }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1, serviceWorkers: 'block' }), real = ctx.newPage.bind(ctx); ctx.newPage = async () => { const p = await real(); await hang(p, id); return p; }; return { ...await open({ browser, ctx }), touch }; };
  const one = await make('a', false), two = await make('b', true), both = [one, two];
  const pass = async (n) => { for (let i = 0; i < n; i += 3) { const t = Date.now(); await Promise.all(both.map((g) => g.step(3))); await nap(Math.max(0, 50 - (Date.now() - t))); } };
  const spot = (g, id) => g.page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
  // The other's news may be late on a busy machine, so a button gets a few seconds to appear.
  const press = async (g, id) => { let c = await spot(g, id); for (let i = 0; !c && i < 40; i++) { await pass(6); c = await spot(g, id); } if (!c) throw new Error(`no control ${id}`); await (g.touch ? g.tap(...c) : g.click(...c)); };
  const read = (g) => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = v.data, m = dodo.g.floats('mates', 13, 64); return { x: d[0], z: d[1], cash: d[5], screen: dodo.state[0], phase: dodo.state[6], shared: dodo.g.shared(), mates: Array.from(m.data.slice(0, m.n)) }; });
  const warp = (g, x, z) => g.page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]);
  const stash = (g) => g.page.evaluate(() => JSON.parse(dodo.g.profile()).stash.map((q) => `${q.id}x${q.n}`).join());
  const giveUp = async (g) => { await g.page.keyboard.press('Escape'); await pass(6); await press(g, 604); await pass(3); await press(g, 604); await pass(150); };

  for (const p of pages) await p.look();
  await pass(12); await press(one, 908); await pass(12); await press(two, 908); await pass(24);
  await press(one, 1200); await pass(45);
  check((await Promise.all(both.map(read))).every((q) => q.phase === 1 && q.shared?.crew === 2), 'they set out');

  // One falls and goes home first; the other is still out.
  await giveUp(one); await one.shot(`${out}/nest_over.jpg`);
  check(await spot(one, 952), 'a shared trip ends with a way to go again');
  await press(one, 950); await pass(90);
  await one.shot(`${out}/nest_early.jpg`);
  check((await read(one)).phase === 0 && (await read(two)).phase === 1, 'the first home does not end it for the other');
  await giveUp(two); await two.shot(`${out}/nest_over_phone.jpg`); await press(two, 950); await pass(120);
  await warp(one, 1, 0.5); await warp(two, -4.5, -1.5); await pass(60);
  const a = await read(one), b = await read(two);
  const near = (m, seat, x, z) => Math.hypot(m[seat * 3] - x, m[seat * 3 + 1] - z) < 0.3;
  check(a.phase === 0 && b.phase === 0 && near(a.mates, 1, b.x, b.z) && near(b.mates, 0, a.x, a.z), 'both stand in one Nest and see where the other is', [a, b]);
  await one.shot(`${out}/nest_one.jpg`); await two.shot(`${out}/nest_two.jpg`);

  // Walking is seen, and is even.
  await one.page.keyboard.down('d'); const seen = [];
  for (let i = 0; i < 12; i++) { await pass(3); seen.push((await read(two)).mates[0]); }
  await one.page.keyboard.up('d');
  check(seen.at(-1) - seen[0] > 0.8 && seen.every((x, i) => !i || x >= seen[i - 1] - 0.02), 'and sees them walk', seen);

  // Chests. The second's stands beside the first's; each opens only its own.
  const own = await Promise.all(both.map(stash));
  await warp(two, -4.9, -3.6); await pass(12); await two.shot(`${out}/nest_chest.jpg`);
  await two.page.keyboard.press('f'); await pass(6);
  await warp(one, -4.9, -3.6); await pass(12); await one.shot(`${out}/nest_theirs.jpg`); await one.key('f'); await pass(6);
  check((await read(one)).screen === 0, 'a friend\'s chest does not open', await read(one));
  await warp(one, -6.6, -3.6); await pass(12); await one.key('f'); await pass(6);
  check((await read(one)).screen === 2, 'their own does', await read(one));
  await one.shot(`${out}/nest_stash.jpg`); await one.key('Escape'); await pass(6);
  check(JSON.stringify(own) === JSON.stringify(await Promise.all(both.map(stash))), 'and nobody\'s things have moved');
  if ((await read(two)).screen !== 0) { await two.page.keyboard.press('Escape'); await pass(6); }

  // A wave from one is seen and heard by the other, in the Nest and out on a trip.
  const listen = (g) => g.page.evaluate(() => { window.waved = 0; const t = dodo.sound.tick; dodo.sound.tick = function (v, n, ...more) { for (let i = 0; i + 8 < n; i += 9) if (v[i] === 71 && Math.floor(v[i + 3] + 0.01) === 1) window.waved++; return t.call(this, v, n, ...more); }; });
  const waves = async (g) => { await one.key('b'); let n = 0; for (let i = 0; !n && i < 12; i++) { await pass(12); n = await g.page.evaluate(() => { const n = window.waved; window.waved = 0; return n; }); } return n; };
  await listen(two); await warp(one, -2, 1); await warp(two, 0, 1); await pass(20);
  check(await waves(two) === 1, 'a wave in the Nest reaches the other, once'); await two.shot(`${out}/nest_wave.jpg`);

  // Again, from the hatch. The one in charge waits until the other is ready.
  const together = async (g) => {
    await warp(g, -0.6, 3.4); if (g.touch) await g.tap(437, 60); await pass(9);
    if (g.touch) await press(g, ACT); else await g.key('f');
    await pass(9); await press(g, 411); await pass(12);
  };
  await together(one); await one.shot(`${out}/nest_wait.jpg`); await two.shot(`${out}/nest_ready.jpg`);
  check(!await spot(one, 1200), 'nobody is left behind');
  await together(two); await two.shot(`${out}/nest_party_phone.jpg`);
  await press(one, 1200); await pass(60);
  check((await Promise.all(both.map(read))).every((q) => q.phase === 1 && q.shared?.crew === 2), 'and they go again', await Promise.all(both.map(read)));
  await pass(30); check(await waves(two) === 1, 'and so does one out there');

  // Straight from the end of one trip into the next, and then one of them leaves.
  await giveUp(one); await giveUp(two); await press(one, 952); await press(two, 952); await pass(150);
  await one.shot(`${out}/nest_again.jpg`);
  check((await Promise.all(both.map(read))).every((q) => q.screen === 17), 'Go again leads straight to the others');
  await press(one, 1200); await pass(60);
  check((await Promise.all(both.map(read))).every((q) => q.phase === 1 && q.shared?.crew === 2), 'and out', await Promise.all(both.map(read)));
  await giveUp(one); await giveUp(two); await press(one, 952); await press(two, 950); await pass(150);
  await press(one, 1204); await pass(60);
  // The end of the last raid may still be on its way to the others, which takes six seconds at most.
  const count = () => two.page.evaluate(() => dodo.post.circle().length);
  let gone = await count(); for (let i = 0; gone > 1 && i < 16; i++) { await pass(30); gone = await count(); }
  check(gone === 1 && (await read(one)).phase === 0, 'and one can leave', gone);
  await two.shot(`${out}/nest_alone.jpg`);
  check(both.every((g) => !g.errors.length), 'no errors in either page', both.flatMap((g) => g.errors));
  await browser.close();
  console.log(bad ? `nest: ${bad} FAILED` : 'nest: all passed');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
