// Walking from one place to the next on one trip, by real browser events: the map, the path, the dark, the other side, the way back, the locked wreck and the way home.
// node tests/paths.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const COAST = 0, HIGH = 3, REEF = 5, SWAMP = 6;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  paths ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/paths-${how}-${n}.jpg`); };
  const state = () => page.evaluate(() => dodo.state[0]), chart = () => page.evaluate(() => dodo.state[9] & 15);
  const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256).data; return { x: v[0], z: v[1], hp: v[2], escapes: v[9], mobs: v[11], phase: dodo.state[6] }; });
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]); await step(20); };
  const save = () => page.evaluate(() => dodo.take(0)), body = (t) => JSON.parse(t.slice(t.indexOf('{'))), give = (t) => page.evaluate((t) => dodo.give(0, t), t);
  /** The game as it is now with something in it changed, taken up again. */
  const change = async (t, f) => { const [, v] = t.split(' '), o = body(t); f(o); const b = JSON.stringify(o); if (!await give(`DODO ${v} ${sum(b)} ${b}`)) throw new Error('the save was refused'); await step(5); if (pad) await h.press(0); for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : c[600] ? 600 : 1); await step(3); } };
  const alone = (o) => o.raid.forEach((r) => { r.mobs = []; (r.left || []).forEach((q) => { q.mobs = []; }); });
  const con = (a) => page.evaluate((a) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; }, a);
  /** Walk a direction in the world for some ticks, by whichever hands these are. */
  const walk = async (x, z, n) => {
    const [dx, dy] = await g.way(x, z);
    if (pad) { await con([dx, dy, 0, 0]); await step(n); await con([0, 0, 0, 0]); await step(2); } else if (touch) {
      const cdp = await page.context().newCDPSession(page), send = (type, x, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }] });
      await send('touchStart', 150, 280); await step(2); for (let i = 1; i <= 6; i++) { await send('touchMove', 150 + dx * i * 9, 280 + dy * i * 9); await step(1); } await step(n); await send('touchEnd'); await step(2);
    } else await g.stride(x, z, n);
  };
  const map = async () => { if (pad) await h.press(13); else if (touch) await h.hit(2256); else await g.key('m'); await step(4); };
  const shut = async () => { if (pad) await h.press(1); else if (touch) await h.hit(1); else await g.key('Escape'); await step(3); };

  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  if (!await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v5_home.txt'), 'utf8').trim())) throw new Error('the save was refused'); await step(3);
  await change(await save(), (o) => { o.pro.proofs = 0; o.pro.place = COAST; });
  await warp(-0.6, 3.4); if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5);
  await h.hit(420); await h.hit(410); if (await state() === 11) await h.hit(800); await step(10);
  let s = await read(); check(s.phase === 1 && await chart() === COAST, 'a trip starts on the coast', s);
  await change(await save(), alone);

  // The map says where one can walk to.
  await map(); let t = await text(); check(/Ebony Highlands, on foot/.test(t) && /Mangrove Swamp, on foot/.test(t), 'the map names both paths', t); await shot('map-coast');
  await h.hit(3840); await step(3); await shot('map-painted'); await h.hit(3840); await step(3); await shot('map-company'); await h.hit(3840); await shut();

  // On foot into the path: an arrow first, then the words, then the other side.
  await warp(16.5, -55); t = await text(); check(/To the Ebony Highlands, \d+ m/.test(t), 'an arrow points at it', t); await shot('near');
  const before = body(await save()).raid[0];
  await walk(7.5, -1.5, touch ? 75 : 105); t = await text(); check(/Walking on to the Ebony Highlands/.test(t) || await chart() === HIGH, 'standing in it says where it goes', t); await shot('standing');
  await step(120); s = await read(); check(await chart() === HIGH && s.phase === 1, 'and it leads to the highlands', [await chart(), s]);
  check(Math.hypot(s.x - 27, s.z - 49.5) < 4 && s.mobs > 5, 'by the way in there, where others are', s); await step(30); await shot('highlands');
  const over = await save(), o = body(over).raid[0]; check(o.t > before.t && o.t < before.t + 20 && o.map === HIGH && o.left.length === 1 && o.left[0].map === COAST, 'on the same clock, with the coast kept', [before.t, o.t, o.map]);
  check(JSON.stringify(body(over).pro.pack) === JSON.stringify(body(await save()).pro.pack), 'with the same pockets');

  // Shut there, opened again, and back.
  await change(over, alone); s = await read(); check(await chart() === HIGH && s.phase === 1, 'the trip is taken up again there', s);
  await map(); t = await text(); check(/Cane Coast, on foot/.test(t), 'whose map names the way back', t); await shot('map-highlands'); await shut();
  await warp(27, 54.2); await step(130); s = await read(); check(await chart() === COAST && Math.hypot(s.x - 21, s.z + 52.5) < 4, 'the way back leads to the same spot', [await chart(), s]);
  const back = body(await save()).raid[0]; check(back.caches.length === before.caches.length && back.left.length === 1 && back.left[0].map === HIGH, 'where everything is as it was', [back.caches.length, before.caches.length]);

  // The swamp, and the locked way to the wreck.
  await warp(54, 30); await step(130); check(await chart() === SWAMP, 'the other path leads to the swamp', await chart()); await change(await save(), alone);
  await map(); t = await text(); check(/Wrecked Ship, with the chart/.test(t), 'whose map says the wreck is locked', t); await shot('map-swamp'); await shut();
  await warp(24, -60); await step(200); t = await text(); check(await chart() === SWAMP && /Cartographer's chart/.test(t), 'and it stays shut until it is earned', t); await shot('locked');
  await change(await save(), (q) => { q.pro.proofs = 2 ** 16; alone(q); }); await step(200); check(await chart() === REEF, 'then it opens', await chart()); await shot('reef');
  await change(await save(), alone); await map(); await shot('map-reef'); await shut();
  await warp(30, 60.2); await step(130); check(await chart() === SWAMP, 'and leads back', await chart()); await change(await save(), alone);

  // Home from another place than the one the trip began in.
  await warp(48, -49.6); await step(500); s = await read(); check(s.phase === 2 && s.escapes >= 1, 'home by a way out of the swamp', s);
  check(!g.errors.length, 'no errors on the page', g.errors);
  console.log(bad ? `paths: ${bad} FAILED` : 'paths: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.stack); process.exit(1); });
