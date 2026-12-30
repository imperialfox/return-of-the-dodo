// The Mangrove Swamp, by real browser events: chosen at the hatch among all four places, walked, drawn on the map, saved, and left by the hollow tree.
// node tests/swamp.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words, line } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const SWAMP = 423, MIRE = 6, HATCH = [-0.6, 3.4];
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  swamp ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/swamp-${how}-${n}.jpg`); };
  const state = () => page.evaluate(() => dodo.state[0]), chart = () => page.evaluate(() => dodo.state[9] & 15);
  const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256).data; return { x: v[0], z: v[1], hp: v[2], escapes: v[9], mobs: v[11], screen: dodo.state[0], phase: dodo.state[6] }; });
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]); await step(20); };
  const save = () => page.evaluate(() => dodo.take(0)), give = (t) => page.evaluate((t) => dodo.give(0, t), t);
  /** The game as it is now with something in it changed. */
  const change = async (t, f) => { const [, v] = t.split(' '), o = JSON.parse(t.slice(t.indexOf('{'))); f(o); const b = JSON.stringify(o); if (!await give(`DODO ${v} ${sum(b)} ${b}`)) throw new Error('the save was refused'); await step(5); if (pad) await h.press(0); for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : c[600] ? 600 : 1); await step(3); } };
  const has = async (id) => !!(await h.controls()).c[id];
  const hatch = async () => { await warp(...HATCH); if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5); if (await state() !== 6) throw new Error(`no hatch: ${await state()}`); };

  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  if (!await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v5_home.txt'), 'utf8').trim())) throw new Error('the save was refused'); await step(3);
  const home = await save();

  // All four places stand at the hatch once the reef is earned, and the swamp from the first day.
  await change(home, (o) => { o.pro.proofs = 0; o.pro.place = 0; }); await hatch();
  check(await has(SWAMP), 'the swamp is open from the first day'); await shot('three');
  await change(home, (o) => { o.pro.proofs = 2 ** 16; o.pro.place = 0; }); await hatch();
  const { c } = await h.controls(), four = [420, 421, 422, SWAMP].map((i) => c[i]); check(four.every(Boolean) && !four.some((a, i) => four.some((b, k) => i < k && a[0] < b[0] + b[2] - 1 && b[0] < a[0] + a[2] - 1 && a[1] < b[1] + b[3] - 1 && b[1] < a[1] + a[3] - 1)), 'and beside three others with none on another', four);
  await h.hit(SWAMP); check(await chart() === MIRE, 'and can be chosen', await chart()); await shot('hatch');
  await h.hit(410); if (await state() === 11) await h.hit(800); await step(10);
  let s = await read(); check(s.phase === 1 && s.mobs > 10, 'the trip starts', s); await shot('start');
  const start = await save(), alone = (o) => { o.raid.forEach((r) => { r.mobs = []; }); };

  // Out along the boards.
  await change(start, alone); await warp(9.2, -5);
  const [dx, dy] = await g.way(0, -1);
  const con = (a) => page.evaluate((a) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; }, a);
  if (pad) { await con([dx, dy, 0, 0]); await step(200); await con([0, 0, 0, 0]); } else if (touch) {
    const cdp = await page.context().newCDPSession(page), send = (type, x, y = 300) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }] });
    await send('touchStart', 150); await step(2); for (let i = 1; i <= 6; i++) { await send('touchMove', 150 + dx * i * 9, 300 + dy * i * 9); await step(1); } await step(200); await send('touchEnd');
  } else await g.stride(0, -1, 200);
  s = await read(); check(s.z < -14 && s.x > 7.8 && s.x < 10.6, 'the boards carry a dodo over the creek', s); await shot('boards');
  for (const [n, x, z] of [['village', 5, 9], ['inside', 10, 4.4], ['roots', 16, 30]]) { await warp(x, z); await shot(n); }

  // The map is a picture of its own.
  if (pad) await h.press(13); else if (touch) await h.hit(2256); else await g.key('m'); await step(4); check(await state() === 8 && await chart() === MIRE && /stilt/i.test(await text()), 'the map shows the swamp', await text()); await shot('map'); for (const n of ['painted', 'survey']) { await h.hit(3840); await step(4); await shot(`map-${n}`); } check(await state() === 8 && /stilt/i.test(await text()), 'in every style', await text()); await h.hit(3840); if (pad) await h.press(1); else if (touch) await h.hit(1); else await g.key('Escape'); await step(3);

  // The puzzle: a map off the table, a wheel turned, and whatever is under the stones. The rules have tests of their own; this is the buttons and the pictures.
  const use = async (n = 5) => { if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(n); }, water = async () => +(await save()).match(/"doors":(\d+)/)[1];
  await change(start, alone); await warp(-28, -41.8); check(/old map/i.test(await text()), 'the old map can be taken', await text()); await use();
  check(await state() === 8 && line('swamp-map.found').test(await text()) && !/stilt/i.test(await text()), 'and is looked at straight away', await text()); await shot('old-map');
  await h.hit(4250); await step(4); check(/stilt/i.test(await text()), 'with today\'s behind it', await text()); if (pad) await h.press(1); else if (touch) await h.hit(1); else await g.key('Escape'); await step(3);
  await warp(-7.6, -14.8); check(/red wheel/i.test(await text()), 'a wheel can be turned', await text()); await use(200); check(await water() === 5, 'and drains its channel', await water()); await shot('drained');
  await warp(-3.4, -18.1); s = await read(); check(Math.abs(s.x + 3.4) < 1 && Math.abs(s.z + 18.1) < 1 && /dig/i.test(await text()), 'so that one can stand and dig in the bed of it', [s, await text()]); await use(30); await shot('dug');
  await change(await save(), () => {}); check(await water() === 5 && Math.abs((await read()).z + 18.1) < 1, 'and it is still dry when the trip is taken up again', [await water(), await read()]);

  // Closed in the swamp and opened again.
  await warp(4, 9); const kept = await save(); check(/"map":6/.test(kept), 'a trip there can be kept'); await change(kept, () => {});
  s = await read(); check(s.phase === 1 && Math.abs(s.x - 4) < 1 && Math.abs(s.z - 9) < 1 && await chart() === MIRE, 'and taken up in the same spot', s);

  // Home from the hollow tree.
  await change(start, (o) => { alone(o); o.raid.forEach((r) => { r.rig.barred = 0; }); }); await warp(48, -49.6); await shot('tree'); await step(500); s = await read();
  check(s.phase === 2 && s.escapes >= 1, 'the hollow tree leads home', s);
  check(!g.errors.length, 'no errors on the page', g.errors);
  console.log(bad ? `swamp: ${bad} FAILED` : 'swamp: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.stack); process.exit(1); });
