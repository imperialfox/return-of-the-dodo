// Prices and marks on the squares, sorting two ways, and holding on to take a crate or only its valuables, on every device.
// node tests/loot.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words, line } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const PACK = 1000, CACHE = 1800, ALL = 40, PRIZES = 3998, TIDY = 3996, DROP = 32, KEEP = 3370;
const CLOTH = 23, BRASS = 25, VANILLA = 30, DUCAT = 31, FIGURE = 32, SPOON = 29, COCO = 50, CASH = 28, BAND = 11;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  loot ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };

(async () => {
  const url = `http://localhost:${process.env.PORT || 8099}/dist/index.html?still&brief&seed=5#try-looting`;
  const g = await open({ url, ...(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}) }), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/loot-${how}-${n}.jpg`); };
  const sim = () => page.evaluate(() => { const t = dodo.take(6); return JSON.parse(t.slice(t.indexOf('{'))); }), state = () => page.evaluate(() => dodo.state[0]);
  const pads = (l) => page.evaluate((l) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: l.includes(i), value: l.includes(i) ? 1 : 0 })) }]; }, l);
  const finger = (kind, x, y) => page.evaluate(([kind, x, y]) => { const c = document.querySelector('canvas'), f = new Touch({ identifier: 7, target: c, clientX: x, clientY: y }); c.dispatchEvent(new TouchEvent(kind, { changedTouches: [f], touches: kind === 'touchend' ? [] : [f], bubbles: true, cancelable: true })); }, [kind, x, y]);
  const pack = async () => (await controls()).pack, controls = async () => ({ c: (await h.controls()).c, pack: await page.evaluate(() => JSON.parse(dodo.take(4)).pack.map((q) => [q.id, q.n])) });
  const count = async (id) => (await pack()).filter((q) => q[0] === id).reduce((n, q) => n + q[1], 0);
  /** Hold the way this device takes everything (or the valuables) for so many ticks. */
  const hold = async (id, n) => {
    if (pad) { if (id === PRIZES) { for (let k = 0; k < 30 && (await h.controls()).focus !== PRIZES; k++) await h.press((await h.controls()).focus === ALL ? 15 : 13, 1); check((await h.controls()).focus === PRIZES, 'the valuables button can be reached'); } await pads([id === ALL ? 3 : 0]); await step(n); await pads([]); await step(3); return; }
    if (touch) { const q = (await h.controls()).c[id], x = q[0] + q[2] / 2, y = q[1] + q[3] / 2; await finger('touchstart', x, y); await step(n); await finger('touchend', x, y); await step(3); return; }
    if (id === ALL) { const q = (await h.controls()).c[id]; await page.mouse.move(q[0] + 20, q[1] + 15); await step(1); await page.mouse.down(); await step(n); await page.mouse.up(); await step(3); return; }
    await page.keyboard.down('v'); await step(n); await page.keyboard.up('v'); await step(3);
  };
  const search = async () => { if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5); };
  const shut = async () => { if (touch) await h.hit(1); else if (pad) await h.press(1); else await g.key('Escape'); await step(5); };
  const crate = async (k) => { await page.evaluate((z) => dodo.g.x.dodo_debug_warp(dodo.g.h, 1.5, z, 0, 60), 13.4 - k * 4); await step(5); };

  if (pad) await pads([]);
  await step(20); check(await state() === 0, 'the try opens on the road', await state());
  if (pad) { await pads([12]); await step(1); await pads([]); await step(2); } if (touch) { await g.tap(430, 60); }

  // The first crate: a tap opens and takes nothing; the valuables come one after another as they turn up.
  const before = await pack(); await crate(0); await search(); check(await state() === 2 && JSON.stringify(await pack()) === JSON.stringify(before), 'a tap opens the crate and takes nothing', await pack());
  if (pad) { await pads([7]); await step(60); await pads([]); await step(3); check(JSON.stringify(await pack()) === JSON.stringify(before) && await state() === 2, 'the trigger does nothing in a crate', await pack()); }
  await hold(PRIZES, 150); check(await count(VANILLA) === 2 && await count(COCO) === 0, 'holding for the valuables takes the vanilla', await pack()); check(!(await pack()).some((q) => q[0] === 52), 'and leaves the chilli cakes', await pack());
  const t = await text(); check(/worth \d+/.test(t), 'the pockets say what they are worth', t); if (!touch) check(/ kg/.test(t) && /154/.test(t), 'squares say what things fetch and weigh', t); else check(/154/.test(t), 'squares say what things fetch', t); await shot('valuables');
  const sizes = (await h.controls()).c; if (touch) check([ALL, PRIZES, TIDY].every((i) => sizes[i][3] >= 38), 'the buttons are big enough for a thumb', [ALL, PRIZES, TIDY].map((i) => sizes[i]));
  await shut();

  // The second: held from the start where there is a button for it.
  await crate(1);
  if (touch) { await search(); await hold(ALL, 200); await shut(); } else { if (pad) await pads([0]); else await page.keyboard.down('f'); await step(260); check(await state() === 0, 'emptied, it shuts by itself', await state()); if (pad) await pads([]); else await page.keyboard.up('f'); await step(5); check(await state() === 0, 'and stays shut'); }
  check(await count(DUCAT) === 1, 'holding on takes it all', await pack());

  // The third with no room left.
  await crate(2); await search(); await step(130); await shot('full'); await hold(ALL, 60); check(line('pockets.full', 'pockets.full-swap').test(await text()), 'with no room it says so', await text()); await shut();

  // Sorting, with one kind kept where it is.
  const bag = async () => { if (touch) await h.hit(2128); else if (pad) await h.press(8); else await g.key('Tab'); await step(8); };
  await bag(); const at = (await pack()).findIndex((q) => q[0] === BAND);
  if (pad) { for (let k = 0; k < 30 && (await h.controls()).focus !== PACK + at; k++) { const f = (await h.controls()).focus - PACK; await h.press(f < 0 || f > 13 ? 14 : Math.floor(f / 4) < Math.floor(at / 4) ? 13 : Math.floor(f / 4) > Math.floor(at / 4) ? 12 : f < at ? 15 : 14, 1); } await pads([11]); await step(2); await pads([]); await step(2); } else { await h.hit(PACK + at); await h.hit(KEEP); }
  await step(2); check(/Kept/.test(await text()), 'bandages are kept', await text());
  check(!(await h.controls()).c[DROP], 'and there is no dropping them'); const held = await pack();
  check(/Sort by type/.test(await text()), 'the button says what it will do', await text()); await h.hit(TIDY); await step(3); const one = await pack(); await shot('type');
  check(/Sort by value/.test(await text()), 'and then offers the other way', await text()); await h.hit(TIDY); await step(3); const two = await pack(); await shot('value');
  const sum = (l) => l.map((q) => q.join()).sort().join('|'); check(one[at][0] === BAND && two[at][0] === BAND && sum(one) === sum(held) && sum(two) === sum(held) && JSON.stringify(one) !== JSON.stringify(two), 'both ways leave them in place and lose nothing', [held, one, two]);
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `loot ${how}: ${bad} FAILED` : `loot ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  loot ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
