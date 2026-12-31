// Two players, one with a mouse and one on a phone, find each other, set out, play, and go home, with real clicks and a stand-in for the page's live room.
// The stand-in passes notes 70 ms late and loses one in six. The real room is not tested here.
// node tests/lobby.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp', nap = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  lobby: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };

(async () => {
  const wall = new Map(), pages = [];
  let lost = 0, biggest = 0, cut = false;
  const hang = async (page, id) => {
    await page.exposeFunction('wallPut', (note) => { biggest = Math.max(biggest, JSON.stringify(note).length); if (++lost % 6 === 0) return; setTimeout(() => { wall.set(id, note); pages.forEach((p) => p.look()); }, 70); });
    await page.addInitScript(() => { window.claude = { use: async (what) => what === 'room' ? { presence: async (p) => { window.wallPut(JSON.parse(JSON.stringify(p))); }, onPeers: (fn) => { window.wallSee = fn; } } : null }; });
    pages.push({ id, look: () => page.evaluate((peers) => window.wallSee?.({ peers, left: [] }), [...wall].filter(([k]) => !cut || k === id).map(([k, presence]) => ({ peer: k, kind: 'viewer', sameTab: k === id, presence }))).catch(() => {}) });
    wall.set(id, {});
  };
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const make = async (id, touch) => { const ctx = await browser.newContext({ viewport: touch ? { width: 874, height: 402 } : { width: 1280, height: 720 }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1, serviceWorkers: 'block' }), real = ctx.newPage.bind(ctx); ctx.newPage = async () => { const p = await real(); await hang(p, id); return p; }; return { ...await open({ browser, ctx }), touch }; };
  const one = await make('a', false), two = await make('b', true), both = [one, two];
  const pass = async (n) => { for (let i = 0; i < n; i += 3) { const t = Date.now(); await Promise.all(both.map((g) => g.step(3))); await nap(Math.max(0, 50 - (Date.now() - t))); } };
  const press = async (g, id) => { const c = await g.page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id); if (!c) throw new Error(`no control ${id}`); await (g.touch ? g.tap(...c) : g.click(...c)); };
  const read = (g) => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = v.data; return { x: d[0], z: d[1], t: d[4], screen: dodo.state[0], phase: dodo.state[6], shared: dodo.g.shared() }; });

  for (const p of pages) await p.look();
  await pass(12);
  await press(one, 908); await pass(12); await press(two, 908); await pass(24);
  await one.shot(`${out}/lobby_one.jpg`); await two.shot(`${out}/lobby_two.jpg`);
  check(await press(two, 1200).then(() => false, () => true), 'only the one in charge can set out');
  await pass(12); // the pictures can take a slow machine several seconds, and 15 without a word counts as asleep
  await nap(7000); // people talk before they go: longer than the silence that counts as gone
  await press(one, 1200); await pass(45);
  const a = await read(one), b = await read(two);
  check(a.phase === 1 && b.phase === 1 && a.shared?.home === 0 && b.shared?.home === 1, 'they set out together', [a, b]);
  await one.page.keyboard.down('w'); await two.page.keyboard.down('a');
  const marks = new Map(); let same = 0, differs = 0;
  for (let i = 0; i < 40; i++) { await pass(6); for (const g of both) { const s = (await read(g)).shared; if (!s?.markAt) continue; const was = marks.get(s.markAt); if (was && was.g !== g) was.mark === s.mark ? same++ : differs++; else marks.set(s.markAt, { g, mark: s.mark }); } }
  await one.page.keyboard.up('w'); await two.page.keyboard.up('a');
  check(same > 2 && differs === 0, 'both copies agree although notes go missing', { same, differs });
  await one.shot(`${out}/lobby_raid.jpg`);
  check(biggest < 4096, 'a note fits on the wall', biggest);

  // The second gives up and goes home. The first carries on.
  await two.page.keyboard.press('Escape'); await pass(6); await press(two, 604); await pass(3); await press(two, 604); await pass(150);
  await two.shot(`${out}/lobby_over.jpg`);
  check((await read(two)).phase === 3 && (await read(one)).phase === 1, 'one gives up and the other does not', [await read(one), await read(two)]);
  await press(two, 950); await pass(60);
  const home = await read(two), on = await read(one);
  await pass(60);
  const later = await read(one);
  check(home.phase === 0 && !home.shared && later.phase === 1 && later.t > on.t + 0.8, 'and carries on after they have gone home', [home, on, later]);

  // A lost connection, in a second raid.
  await one.page.keyboard.press('Escape'); await pass(6); await press(one, 604); await pass(3); await press(one, 604); await pass(150); await press(one, 950); await pass(90);
  const pvp = (g) => g.page.evaluate(() => JSON.parse(dodo.take(1)).pvp);
  await one.page.evaluate(() => { const s = JSON.parse(dodo.take(1)); delete s.pvp; dodo.give(1, JSON.stringify(s)); });
  check(await pvp(one) && await pvp(two), 'PvP is on unless somebody turns it off, in old settings too');
  for (const g of both) { await g.page.keyboard.press('Escape'); await pass(3); await press(g, 601); await pass(6); }
  await one.shot(`${out}/lobby_settings.jpg`); await two.shot(`${out}/lobby_settings_phone.jpg`);
  await press(one, 4215); await press(one, 712); await pass(3);
  check(!await pvp(one) && await pvp(two), 'and Settings turns it off');
  for (const g of both) { await g.page.keyboard.press('Escape'); await pass(3); await g.page.keyboard.press('Escape'); await pass(3); }
  for (const g of both) { await g.page.keyboard.press('Escape'); await pass(3); await press(g, 605); await pass(6); await press(g, 908); await pass(12); }
  await two.page.evaluate(() => { const was = dodo.g.setOut; dodo.g.setOut = function (...a) { window.pvpWas = a[3]; window.nightWas = a[5]; return was.apply(this, a); }; });
  await pass(12); await press(one, 3999); await pass(24); await two.shot(`${out}/lobby_off.jpg`); await press(one, 1200); await pass(45);
  check(await two.page.evaluate(() => window.pvpWas) === false, 'whoever is in charge decides about PvP for both', await two.page.evaluate(() => window.pvpWas));
  check(await two.page.evaluate(() => window.nightWas) === 1 && await one.page.evaluate(() => dodo.take(17)) === '1', 'and that it is a night in the mill', await two.page.evaluate(() => window.nightWas));
  const again = [await read(one), await read(two)];
  check(again[0].phase === 1 && again[1].phase === 1 && again[0].shared?.crew === 2, 'they can set out again', again);
  cut = true; for (const p of pages) await p.look();
  await pass(90);
  const wait = [await read(one), await read(two)];
  await one.shot(`${out}/lobby_waiting.jpg`);
  await pass(420);
  const alone = [await read(one), await read(two)];
  check(wait[0].shared.slow === 1 && alone.every((q, i) => q.t > wait[i].t + 0.5), 'cut off, each waits a while and then carries on alone', [wait, alone]);
  check(both.every((g) => !g.errors.length), 'no errors in either page', both.flatMap((g) => g.errors));
  await browser.close();
  console.log(bad ? `lobby: ${bad} FAILED` : 'lobby: all passed');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
