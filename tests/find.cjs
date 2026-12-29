// Finding things in the stash, the mark on what came home, what the trader is short of, and the list of ways out, on every device.
// node tests/find.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const LIGHT = 6, BAND = 11, SHED = 45, BRASS = 25, STASH = 1600, KIND = 3427, GLASS = 3428;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  find ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1] = [0, 0]) => ({ id, n, cond: 1, load: 0, round: 0, fit: 0 });

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/find-${how}-${n}.jpg`); }, state = () => page.evaluate(() => dodo.state[0]);
  const save = () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); }), settings = () => page.evaluate(() => JSON.parse(dodo.take(1)));
  const give = async (s) => { const body = JSON.stringify(s); if (!await page.evaluate((t) => dodo.give(0, t), `DODO 6 ${sum(body)} ${body}`)) throw new Error('the save was refused'); await step(5); };
  const file = async (f) => { if (!await page.evaluate((t) => dodo.give(0, t), fs.readFileSync(path.join(__dirname, 'data', f), 'utf8').trim())) throw new Error('the save was refused'); await step(3); return save(); };
  const enter = async () => { for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[800] ? 800 : c[950] ? 950 : c[900] ? 900 : c[600] ? 600 : 1); await step(3); } };
  const shut = async () => { if (pad) await h.press(1); else await h.hit(1); await step(3); }, bag = async () => { if (touch) await h.hit(2128); else if (pad) await h.press(8); else await g.key('Tab'); await step(8); };
  const shown = async () => Object.keys((await h.controls()).c).map(Number).filter((i) => i >= STASH && i < STASH + 60).map((i) => i - STASH);
  const down = (l) => page.evaluate((l) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: l.includes(i), value: l.includes(i) ? 1 : 0 })) }]; }, l);
  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  const old = await settings(); delete old.fresh; await page.evaluate((t) => dodo.give(1, t), JSON.stringify(old)); await step(1); check(JSON.stringify((await settings()).fresh) === '[]', 'old settings load, with nothing marked', (await settings()).fresh);

  // Out on the island: the list of ways out.
  let r = await file('save_v5_raid.txt'); r.raid[0].mobs = []; r.raid[0].caches = []; r.raid[0].t = 100; Object.assign(r.raid[0].me, { x: -20, z: 30, bleed: 0, hp: 100 }); r.pro.pack = r.pro.pack.map(() => thing()); r.pro.raids = 4; r.pro.ways = 15; await give(r); await enter(); await step(90); await enter(); await step(3);
  const list = async () => { if (touch) await g.tap(437, 22); else if (pad) { await down([6]); await step(3); await down([6, 8]); await step(3); await down([6]); await step(2); await down([]); await step(2); } else await g.key('l'); await step(10); };
  await list(); let t = await text(); check(await state() === 0 && /open/.test(t) && /not called yet/.test(t) && /150 rupees/.test(t) && /\d+ m/.test(t), 'the ways out are listed, with what each wants', [await state(), t]); await shot('ways');
  check(!/more to find/.test(t), 'none is missing for a dodo that has seen them all', t);
  await list(); await step(40); check(!/not called yet/.test(await text()), 'and put away again', await text());

  delete r.pro.ways; await give(r); await enter(); await step(90); await enter(); await step(3); await list(); t = await text(); check(/3 more to find/.test(t) && !/not called yet/.test(t), 'and one that has seen none is told how many', t); await list();

  // Home, with the stash full of this and that.
  let s = await file('save_v5_home.txt'); const stash = [[LIGHT, 60], [BAND, 5], [SHED], [BRASS, 4], [1], [14], [7, 30]]; s.pro.stash = s.pro.stash.map((_, i) => thing(stash[i])); s.pro.pack = s.pro.pack.map(() => thing()); await give(s);
  await page.evaluate((t) => dodo.give(1, t), JSON.stringify({ ...await settings(), fresh: [BRASS] })); await enter();
  await bag(); check((await shown()).length === 30, 'the whole stash to begin with', await shown()); await shot('all');
  const q = (await h.controls()).c; if (touch) check(q[KIND][3] >= 38 && q[GLASS][3] >= 38 && q[GLASS][2] >= 38, 'the buttons are big enough for a thumb', [q[KIND], q[GLASS]]);
  await h.hit(KIND); await step(3); check((await shown()).join() === '0,6', 'first rounds', await shown()); await shot('rounds');
  await h.hit(KIND); await step(3); check((await shown()).join() === '1', 'then medicine', await shown()); await h.hit(KIND); await step(3); check((await shown()).join() === '2', 'then keys', await shown());
  if (!pad) {
    for (let i = 0; i < 4; i++) { await h.hit(KIND); await step(2); } check((await shown()).length === 30, 'round to everything', await shown());
    await h.hit(GLASS); await step(3); await page.fill('#ask', 'light r'); await step(3); check((await shown()).join() === '0,6', 'a name finds what has it', await shown()); await shot('typed');
    await page.fill('#ask', 'zzz'); await step(3); check(/Nothing like that/.test(await text()), 'and says when nothing does', await text()); await h.hit(GLASS); await step(3); check((await shown()).length === 30, 'shutting the box shows the rest', await shown());
  } else check(!(await h.controls()).c[GLASS], 'no box to type in without keys');
  await shut();

  // The trader.
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 6, -0.9, 0, 60)); await step(20); if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5);
  await (pad ? h.press(5) : h.hit(11)); await step(3); if (!pad) check(/Until your next trip he pays more for .+, .+ and /.test(await text()), 'the trader says what he is short of', await text()); await shot('short');
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `find ${how}: ${bad} FAILED` : `find ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  find ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
