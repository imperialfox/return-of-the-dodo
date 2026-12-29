// The list of proofs by real browser events: opened from a pause and from the Nest, earned on the island, kept in the save.
// node tests/proofs.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const PLAY = 0, NEST = 7, PAUSE = 9, OVER = 12, PROOFS = 22;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  proofs ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, { controls, press, hit } = hands(g, how);
  const screen = () => page.evaluate(() => dodo.state[0]), save = () => page.evaluate(() => dodo.take(0)).then((t) => JSON.parse(t.slice(t.indexOf('{')))), shot = (n) => g.shot(`${out}/proofs_${how}_${n}.jpg`);
  const clock = () => page.evaluate(() => dodo.g.floats('probe', 9, 8).data[4]), warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]); await step(20); };
  const act = async () => { if (pad) await press(0); else if (touch) await hit(2064); else await g.key('f'); await step(4); };
  const back = async () => { if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape'); await step(3); };
  const load = async (s, v = 7) => { const b = typeof s === 'string' ? s : JSON.stringify(s), t = typeof s === 'string' ? s : `DODO ${v} ${sum(b)} ${b}`; const ok = await page.evaluate((t) => dodo.give(0, t), t); await step(5); if (pad) await press(0); for (let i = 0; i < 5 && await screen() !== PLAY; i++) { const { c } = await controls(); await hit([900, 800, 600].find((k) => c[k])); await step(4); } return ok; };
  const old = (n) => fs.readFileSync(path.join(__dirname, 'data', n), 'utf8').trim();

  await step(10);
  check(await load(old('save_v6_raid.txt')), 'a trip from before the list goes on');
  if (pad) await press(9); else if (touch) await hit(2512); else await g.key('Escape'); await step(3);
  check(await screen() === PAUSE, 'paused', await screen()); await hit(611); await step(3);
  const t = await clock(); check(await screen() === PROOFS, 'the list opens from there', await screen()); await step(60); check(await clock() === t, 'and the trip waits'); await shot('trips');
  await hit(12); await step(3); await shot('show'); await hit(11); await step(3); await shot('staff'); await back(); check(await screen() === PAUSE, 'back goes to the pause', await screen()); await back(); check(await screen() === PLAY, 'and back to the trip');

  // Everything a trip needs to end well: a dodo at the Culvert with light pockets.
  const s = await save(); s.raid[0].mobs = []; s.raid[0].tally = { ...s.raid[0].tally, found: 9, kills: 0 }; Object.assign(s.raid[0].me, { hp: 100, bleed: 0 }); s.pro.pack = s.pro.pack.map(() => ({ id: 0, n: 0, cond: 1, load: 0, round: 0, fit: 0 })); s.pro.proofs = 0;
  check(await load(s), 'a trip about to end loads'); await warp(57.2, -3);
  for (let i = 0; i < 40 && await screen() !== OVER; i++) await step(15);
  check(await screen() === OVER, 'home by the Culvert', [await screen(), await page.evaluate(() => Array.from(dodo.g.floats('probe', 9, 8).data.slice(0, 8)))]); await step(100); await shot('over');
  const won = (await save()).pro.proofs; check((won & 0b10100001) === 0b10100001, 'home, travelling light and just browsing are proven', won.toString(2));
  await hit(950); await step(10);
  await warp(-5, 1.4); await act(); check(await screen() === NEST, 'the Nest', await screen()); await shot('nest'); await hit(503); await step(3); check(await screen() === PROOFS, 'the list opens there too', await screen()); await shot('mine');
  await back(); check(await screen() === NEST, 'and closes to it', await screen()); await back();

  // All of them.
  const all = await save(); all.pro.proofs = 0x3fffffff; check(await load(all), 'a dodo beyond doubt loads'); check((await save()).pro.proofs === 0x3fffffff, 'and stays so'); await warp(-5, 1.4); await act(); await hit(503); await step(3); await shot('all');
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `proofs ${how}: ${bad} FAILED` : `proofs ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  proofs ${how}: ${String(e.stack || e).slice(0, 900)}`); process.exit(1); });
