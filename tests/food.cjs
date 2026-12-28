// Eating and drinking by real browser events.
// node tests/food.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const BAND = 11, TEA = 49, COCO = 50, PURI = 51, CAKE = 52, PACK = 1000, USE = 31;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  food ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g;
  const text = () => page.evaluate(() => dodo.take(0)), save = () => text().then((t) => JSON.parse(t.slice(t.indexOf('{'))));
  const give = (t) => page.evaluate((t) => dodo.give(0, t), t);
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return { focus: d[0], c }; });
  const press = async (i) => { const set = (b) => page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, b); await set([i]); await step(2); await set([]); await step(2); };
  const steer = async (id) => {
    for (let k = 0; k < 40; k++) {
      const { focus, c } = await controls(), a = c[focus] || [0, 0], b = c[id];
      if (!b) throw new Error(`no control ${id}`);
      if (focus === id) return;
      const dx = b[0] - a[0], dy = b[1] - a[1], axis = Math.abs(dy) < 8 ? true : Math.abs(dx) < 8 ? false : k % 5 === 4 ? Math.abs(dx) <= Math.abs(dy) : Math.abs(dx) > Math.abs(dy);
      await press(axis ? (dx > 0 ? 15 : 14) : dy > 0 ? 13 : 12);
    }
    throw new Error(`could not steer to ${id}`);
  };
  const hit = async (id) => { if (pad) { await steer(id); await press(0); } else { const p = (await controls()).c[id]; if (!p) throw new Error(`no control ${id}`); if (touch) await g.tap(...p); else await g.click(...p); } await step(3); };
  const away = async () => { for (const id of [900, 800, 1]) if ((await controls()).c[id]) { await hit(id); await step(3); return; } };
  const play = async () => { for (let i = 0; i < 4 && (await page.evaluate(() => dodo.state[0])) !== 0; i++) { if (pad) await press(1); else if (touch) await away(); else await g.key('Escape'); await step(3); } };
  const mend = async () => { if (pad) await press(14); else if (touch) await hit(2008); else await g.key('q'); };
  // A raid saved on the coast, with the staff sent home and chosen things in the pockets.
  const raid = async (pack, me) => {
    const s = await save(); s.raid[0].mobs = []; s.raid[0].caches = []; Object.assign(s.raid[0].me, { x: -20, z: 30, bleed: 0, heal: 0 }, me);
    s.pro.pack = s.pro.pack.map((_, i) => ({ id: pack[i]?.[0] || 0, n: pack[i]?.[1] || 0, cond: 1, load: 0, round: 0, fit: 0 })); s.pro.remains = [];
    const body = JSON.stringify(s); const ok = await give(`${/^DODO \d+/.exec(await text())[0]} ${sum(body)} ${body}`); await step(5); if (pad) await press(0); if ((await controls()).c[900]) await hit(900); await play(); await step(10); return ok;
  };
  const now = async () => { const s = await save(); return { me: s.raid[0].me, n: (id) => s.pro.pack.filter((q) => q.id === id).reduce((a, q) => a + q.n, 0) }; };

  await step(10); await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v5_raid.txt'), 'utf8').trim()); await step(5);
  let s = await now(); check(s.me.fed > 350 && s.me.brisk === 0, 'a raid from before food goes on, fed', s.me);
  check(await raid([[BAND, 2], [PURI, 1], [TEA, 2], [COCO, 1], [CAKE, 4]], { hp: 100, wind: 50 }), 'a raid with a picnic loads');
  check((await page.evaluate(() => dodo.state[0])) === 0, 'playing', await page.evaluate(() => dodo.state[0]));

  // From the pockets.
  if (pad) await press(8); else if (touch) await hit(2128); else await g.key('Tab'); await step(5);
  if (pad) await steer(PACK + 2); else await hit(PACK + 2);
  await g.shot(`${out}/food_${how}_bag.jpg`);
  if (pad) await press(2); else await hit(USE);
  await play(); await step(100); s = await now();
  check(s.n(TEA) === 1 && s.me.brisk > 100, 'tea is drunk from the pockets', [s.n(TEA), s.me.brisk]);
  await step(5); await g.shot(`${out}/food_${how}_brisk.jpg`);

  // With the mend button.
  await mend(); await step(30); await g.shot(`${out}/food_${how}_eating.jpg`); await step(130); s = await now();
  check(s.n(PURI) === 0 && s.n(TEA) === 1 && s.me.meal > 25, 'unhurt, the mend button eats, and has no second tea', [s.n(PURI), s.n(TEA), s.me.meal]);
  await mend(); await step(180); s = await now();
  check(s.n(BAND) === 2 && s.n(CAKE) === 4 && s.n(COCO) === 1, 'nothing more goes down while that lasts', [s.n(BAND), s.n(CAKE), s.n(COCO)]);
  await raid([[BAND, 2], [CAKE, 4]], { hp: 60, meal: 0, brisk: 0, fed: 0.5 }); await step(60); await g.shot(`${out}/food_${how}_peckish.jpg`); s = await now();
  check(s.me.fed === 0 && s.me.hp === 60, 'peckish, and no worse for it', [s.me.fed, s.me.hp]);
  await mend(); await step(130); s = await now(); check(s.n(BAND) === 1 && s.n(CAKE) === 4 && s.me.hp === 72, 'hurt, it still mends first', [s.n(BAND), s.n(CAKE), s.me.hp]);
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `food ${how}: ${bad} FAILED` : `food ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  food ${how}: ${String(e.stack || e).slice(0, 1200)}`); process.exit(1); });
