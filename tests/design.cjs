// Promises the design documents make that a playthrough would not notice breaking.
// Phone panels: every control is big enough for a thumb, and none runs off the screen.
// BIG=1 does the same with the smallest print made bigger.
// node tests/design.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const out = process.argv[2] || '/tmp', W = 874, H = 402, LEAST = 38;
let bad = 0;
const check = (ok, name, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  design: ${name}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
(async () => {
  const g = await open({ touch: true, dpr: 2, size: { width: W, height: H } }), { page, step } = g;
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = Array.from(v.data.slice(0, v.n)), c = []; for (let i = 1; i < d.length; i += 5) c.push({ id: d[i], x: d[i + 1], y: d[i + 2], w: d[i + 3], h: d[i + 4] }); return c; });
  const hit = async (id) => { const c = (await controls()).find((q) => q.id === id); if (!c) throw new Error(`no control ${id}`); await g.tap(c.x + c.w / 2, c.y + c.h / 2); await step(4); };
  const screen = () => page.evaluate(() => dodo.state[0]);
  const hp = () => page.evaluate(() => dodo.g.floats('probe', 9, 256).data[2]);
  const warp = async (x, z, t = 0) => { await page.evaluate(([x, z, t]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, t), [x, z, t]); await step(20); };
  const fits = async (name) => {
    const c = await controls();
    const small = c.filter((q) => Math.min(q.w, q.h) < LEAST), off = c.filter((q) => q.x < -1 || q.y < -1 || q.x + q.w > W + 1 || q.y + q.h > H + 1);
    check(c.length > 0 && !small.length, `${name}: thumb-sized controls`, small.map((q) => [q.id, Math.round(q.w), Math.round(q.h)]));
    check(!off.length, `${name}: nothing off the edge`, off);
    await g.shot(`${out}/design_${name}.jpg`);
  };
  await step(20); if (process.env.BIG) await page.evaluate(() => { const d = JSON.parse(dodo.take(1)); d.print = 1; d.eyes = 1; dodo.give(1, JSON.stringify(d)); });
  await g.tap(5, 5); await fits('title');
  await hit(901);
  const T = { act: 2064, bag: 2128, map: 2256, pause: 2512, wiki: 2000 + 8192 };
  for (const [x, z, name] of [[6, -0.9, 'trader'], [-6.6, -3.1, 'stash'], [1.4, -3.4, 'errands'], [-1.6, -3.2, 'workbench'], [-5, 1.4, 'nest']]) {
    await warp(x, z); await hit(T.act); await fits(name);
    if (name === 'trader') { await hit(12); await fits('trader_gear'); }
    if (name === 'trader' || name === 'workbench') { await hit(11); await fits(`${name}_2`); }
    await hit(1); check(await screen() === 0, `${name}: closes`);
  }
  await warp(-0.6, 3.4); await hit(T.act); await fits('hatch'); await hit(410);
  await step(5); await hit(T.pause); await hit(602); await fits('help'); await hit(800); await hit(600);
  // Outdoors in the cyclone until about half the health is gone: the panels that do not stop time must show it.
  // Whichever of these is furthest from everybody, or an animal ends the trip before the weather does.
  const mobs = await page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = v.data; return Array.from({ length: d[11] }, (_, i) => [d[12 + i * 6], d[13 + i * 6]]); });
  const lone = ([x, z]) => Math.min(...mobs.map((m) => Math.hypot(m[0] - x, m[1] - z)));
  const [cx, cz] = [[-20, 20], [-20, 30], [-30, 25], [10, 30], [-45, 10], [30, 25]].sort((a, b) => lone(b) - lone(a))[0];
  await warp(cx, cz, 790); const h0 = await hp();
  await step(780); const h1 = await hp();
  check(h1 < h0 - 40, 'the cyclone has hurt', [h0, h1]);
  await fits('raid');
  await hit(T.wiki); await fits('wiki'); await hit(1304); await fits('wiki_page'); await hit(1);
  await hit(T.map); await fits('map'); const h2 = await hp(); await step(60); check(await hp() < h2, 'the map does not stop the raid'); await hit(1);
  await hit(T.bag); await fits('bag'); await hit(1);
  await hit(T.pause); await fits('pause'); await hit(601); for (let k = 0; k < 6; k++) { await hit(4210 + k); await fits(`settings_${k + 1}`); } await hit(4211); await hit(706); await fits('graphics'); await hit(1);
  // The cyclone finishes what it started; the last page has to fit too.
  await hit(1); if ((await controls()).some((q) => q.id === 600)) await hit(600);
  for (let i = 0; i < 60 && await screen() !== 12; i++) await step(120);
  check(await screen() === 12, 'the trip ends'); await step(240); await fits('over');
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `design: ${bad} FAILED` : 'design: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  design: ${String(e.stack || e).slice(0, 400)}`); process.exit(1); });
