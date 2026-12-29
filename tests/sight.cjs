// The page of things that make the game easier to see, on every device.
// node tests/sight.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const COLOURS = 3410, PRINT = 3411, CALM = 3412, TALLY = 3413, SIGNS = 3414, RIM = 3416, FOCUS = 3851, CIRCLE = 3418, DARK = 3417, DOOR = 3419;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  sight ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const settings = () => page.evaluate(() => JSON.parse(dodo.take(1))), state = () => page.evaluate(() => dodo.state[0]), shot = async (n) => { if (out) await g.shot(`${out}/sight-${how}-${n}.jpg`); };
  const word = async (s) => (await words(page)).find((w) => w.s === s);
  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  const old = await settings(); for (const k of ['eyes', 'print', 'calm', 'tally', 'halo', 'shade', 'rim', 'focus']) delete old[k];
  await page.evaluate((t) => dodo.give(1, t), JSON.stringify(old)); await step(1); const s0 = await settings();
  check(s0.eyes === 0 && s0.print === 0 && s0.calm === 0 && s0.tally === 1 && s0.halo > 0 && s0.halo < 1 && s0.shade === 0.5 && s0.rim === 1 && s0.focus === 1, 'settings from before this page load, with everything as it was', s0);

  await h.hit((await h.controls()).c[901] ? 901 : 900); await step(20);
  if (touch) await h.hit(2512); else if (pad) await h.press(9); else await g.key('Escape'); await step(4);
  await h.hit(601); await step(3); check(await state() === 10, 'Settings opens', await state());
  await h.hit(DOOR); await step(3); check(await state() === 24, 'its button leads to the page', await state());
  const { c } = await h.controls(); check([CIRCLE, DARK, COLOURS, PRINT, CALM, TALLY, SIGNS, RIM, FOCUS].every((id) => c[id] && c[id][3] >= 38), 'every row is big enough for a thumb', c);
  const fine = await word('On'), before = (await word('Fine')); check(!!fine && !!before, 'the colours are shown', [fine, before]);
  await shot('usual');
  for (const id of [COLOURS, PRINT, CALM, TALLY, SIGNS, RIM, FOCUS]) { await h.hit(id); await step(2); }
  const s1 = await settings(); check(s1.eyes === 1 && s1.print === 1 && s1.calm === 1 && s1.tally === 0 && s1.compass === 0 && s1.rim === 0 && s1.focus === 0, 'each row changes its own setting', s1);
  check((await word('Glow softly')).ink === 'f7c948', 'gold is drawn in its stand-in', await word('Glow softly'));
  // The circle: all the way up it is as wide as the dodo notices things, and the picture follows the slider.
  const lit = () => page.evaluate(() => dodo.g.floats('frame', 0, 100).data[57]);
  const small = await lit();
  if (pad) { await h.hit(CIRCLE); for (let i = 0; i < 14; i++) await h.press(15); }
  else { const q = c[CIRCLE]; await (touch ? g.tap : g.click)(q[0] + q[2] * 0.87, q[1] + q[3] / 2); await step(2); }
  const wide = await lit(), s2 = await settings();
  check(s2.halo > 0.9 && small < 2.5 && wide > 3.8, 'the circle round the dodo grows with its slider', [small, wide, s2.halo]);
  // And the darkness out of sight: usual in the middle, up to nearly black.
  const deep = () => page.evaluate(() => dodo.g.floats('frame', 0, 100).data[58]), usual = await page.evaluate(() => JSON.parse(dodo.take(1)).shade);
  if (pad) { await h.hit(DARK); for (let i = 0; i < 12; i++) await h.press(15); } else { const q = c[DARK]; await (touch ? g.tap : g.click)(q[0] + q[2] * 0.87, q[1] + q[3] / 2); await step(2); }
  const s3 = await settings(); check(usual === 0.5 && s3.shade > 0.9, 'the darkness has a slider of its own', [usual, s3.shade]);
  await shot('changed');
  if (pad) await h.press(1); else await h.hit(1); await step(3); check(await state() === 10, 'closing leads back to Settings', await state()); await shot('settings');
  await h.hit(1); await step(3); await h.hit(600); await step(10); await shot('nest');
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -20, 20, 0, 60)); await step(40); await shot('raid');
  if (touch) await h.hit(2128); else if (pad) await h.press(8); else await g.key('Tab'); await step(10); await shot('bag');
  await h.setOut(); await step(2); check(await deep() > 1.5, 'and out on the island it is darker', await deep()); await shot('dark');
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `sight ${how}: ${bad} FAILED` : `sight ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  sight ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
