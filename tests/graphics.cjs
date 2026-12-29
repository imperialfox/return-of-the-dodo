// The Graphics page: the levels, the scenery slider and the limit on pictures a second, on every device, and that each level draws what it should.
// node tests/graphics.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const DOOR = 706, FIRST = 3620, SCENERY = 3628, LIMIT = 3629, NAMES = ['Automatic', 'Saver', 'Low', 'Balanced', 'High', 'Ultra', 'Max', 'Steam Deck'], SAVED = [0, 3, 2, 4, 1, 5, 6, 7], LEVEL = [3, 0, 1, 2, 3, 4, 5, 2];
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  graphics ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const settings = () => page.evaluate(() => JSON.parse(dodo.take(1))), state = () => page.evaluate(() => dodo.state[0]), shot = async (n) => { if (out) await g.shot(`${out}/graphics-${how}-${n}.jpg`); };
  const said = async (s) => (await words(page)).some((w) => w.s.includes(s));
  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  const old = await settings(); delete old.scenery; delete old.cap; delete old.decked; old.quality = 2;
  await page.evaluate((t) => dodo.give(1, t), JSON.stringify(old)); await step(1); const s0 = await settings();
  check(s0.scenery === 1 && s0.quality === 2 && s0.cap === 0 && s0.decked === false, 'settings from before this page load, and Low is still Low', s0);
  // A trip with nobody about, in the village.
  const sum = (t) => { let n = 0xcbf29ce484222325n; for (const b of Buffer.from(t)) n = ((n ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return n; };
  const file = require('fs').readFileSync(`${__dirname}/data/save_v3_raid.txt`, 'utf8').trim(), body = file.slice(file.indexOf('{')).replace(/"mobs":\[.*\],"caches"/, '"mobs":[],"caches"').replace(/"breed":\d+/g, '"breed":0');
  check(await page.evaluate((t) => dodo.give(0, t), `DODO ${file.split(' ')[1]} ${sum(body)} ${body}`), 'a trip loads'); await step(5);
  for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : 600); await step(5); }
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 0, 36, 0, 20)); await step(60);
  if (touch) await h.hit(2512); else if (pad) await h.press(9); else await g.key('Escape'); await step(4);
  await h.hit(601); await step(3); check(await said('Low'), 'Settings says which level is chosen');
  await h.hit(DOOR); await step(3); check(await state() === 30, 'its row leads to the page', await state());
  const { c } = await h.controls(); check([...NAMES.keys()].every((i) => c[FIRST + i]?.[3] >= 38) && c[SCENERY]?.[3] >= 38, 'everything is big enough for a thumb', c);

  // What a level draws, as the page would draw it on a large screen.
  const drawn = () => page.evaluate(() => { const d = dodo, r = d.r; d.frame(1 / 60, false); d.frame(1 / 60, false); while (r.gl.getError()); r.quality = d.level(d.state[4])[0]; r.scale = 0.25; const p = d.g.picture(); r.draw(p, 640, 360); return { level: r.quality, tris: r.stats.tris, map: r.shadowSide, error: r.gl.getError() }; });
  const seen = [];
  for (const [i, name] of NAMES.entries()) {
    await h.hit(FIRST + i); await step(2); const s = await settings(), d = await drawn(); seen[i] = d;
    check(s.quality === SAVED[i] && d.level === LEVEL[i] && !d.error, `${name} is chosen, drawn and kept`, [s.quality, d]);
    if (i === 1 || i === 6) await shot(name.toLowerCase());
  }
  check(seen[1].tris < seen[2].tris && seen[2].tris < seen[3].tris && seen[3].tris < seen[4].tris && Math.abs(seen[6].tris / seen[4].tris - 1) < 0.01, 'from Saver to High there is more to see at each level', seen.map((d) => d.tris));
  check(seen[1].map < seen[4].map && seen[4].map < seen[5].map, 'and the shadows get finer', seen.map((d) => d.map));
  const s2 = await settings(); check(s2.cap === 45 && s2.print === 1, 'the Deck level brings its limit and bigger print', [s2.cap, s2.print]);
  await h.hit(LIMIT); await step(2); check((await settings()).cap === 30 && await page.evaluate(() => dodo.state[16]) === 30 && Math.abs(await page.evaluate(() => dodo.every()) - 1000 / 30) < 0.01, 'the limit moves on, and the page hears of it');
  await h.hit(LIMIT); await step(2); check((await settings()).cap === 0 && await page.evaluate(() => dodo.every()) === 0, 'and round to none');
  await h.hit(FIRST + 6); await step(2);
  if (pad) { await h.hit(SCENERY); for (let i = 0; i < 24; i++) await h.press(14); } else { const q = c[SCENERY]; await (touch ? g.tap : g.click)(q[0] + q[2] * 0.462, q[1] + q[3] / 2); await step(2); }
  const s1 = await settings(), bare = await drawn();
  check(s1.scenery < 0.1 && bare.tris < seen[1].tris + (seen[4].tris - seen[1].tris) * 0.3, 'the slider thins the undergrowth at any level', [s1.scenery, bare.tris]);
  await shot('bare');
  if (pad) await h.press(1); else await h.hit(1); await step(3); check(await state() === 10 && await said('Max'), 'closing leads back to Settings, which says Max', await state());
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `graphics ${how}: ${bad} FAILED` : `graphics ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  graphics ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
