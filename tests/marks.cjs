// Marks and the compass on every device.
// node tests/marks.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const PISTOL = 1, BAND = 11, TIN = 22, GEAR = 26, CASH = 28, DUCAT = 31, AGAIN = 3400;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  marks ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1, cond = 1] = [0, 0]) => ({ id, n, cond, load: 0, round: 0, fit: 0 });

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/marks-${how}-${n}.jpg`); };
  const pro = async () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))).pro; }), settings = () => page.evaluate(() => JSON.parse(dodo.take(1)));
  const give = async (t) => { if (!await page.evaluate((t) => dodo.give(0, t), t)) throw new Error('the save was refused'); }, state = () => page.evaluate(() => dodo.state[0]);
  const count = (list, id) => list.filter((q) => q.id === id).reduce((n, q) => n + q.n, 0);
  /** Load a save after changing it, and stand where the test wants. */
  const load = async (file, change, x, z) => {
    await give(fs.readFileSync(path.join(__dirname, 'data', file), 'utf8').trim()); await step(3); const s = await page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); });
    if (s.raid[0]) { s.raid[0].mobs = []; s.raid[0].caches = []; Object.assign(s.raid[0].me, { x, z, bleed: 0, heal: 0, hp: 100 }); } s.pro.remains = []; s.pro.gizzard = s.pro.gizzard.map(() => thing()); change(s);
    const body = JSON.stringify(s); await give(`DODO 6 ${sum(body)} ${body}`); await step(5); if (pad) await h.press(0);
    for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : c[600] ? 600 : 1); await step(3); }
    if (!s.raid[0]) await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await step(20);
  };
  const use = async () => { if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5); };
  const MAP = 3401, dist = async () => [...new Set((await words(page)).filter((w) => /^\d+ m$/.test(w.s)).map((w) => parseInt(w.s, 10)))];
  const hold = (list) => page.evaluate((list) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, -0.9], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: list.includes(i), value: list.includes(i) ? 1 : 0 })) }]; }, list);

  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  const old = await settings(); delete old.compass; delete old.eyes; delete old.print; delete old.calm; delete old.tally; delete old.chart; await page.evaluate((t) => dodo.give(1, t), JSON.stringify(old)); await step(1); check((await settings()).compass === 1, 'settings from before the compass load, with it on', (await settings()).compass);
  await load('save_v3_raid.txt', (s) => { s.pro.level = 1; s.raid[0].caches = [{ kind: 6, x: 30, z: 30, yaw: 0, items: [thing([TIN])], known: 1, search: 0, breed: 0 }]; }, -20, 30);
  check((await dist()).length === 0, 'no marks to begin with', await dist()); await shot('compass');

  // On the map: a press puts one down, another there takes it away.
  const map = async () => { if (touch) await h.hit(2256); else if (pad) await h.press(13); else await g.key('m'); await step(5); };
  await map(); const m = (await h.controls()).c[MAP]; check(!!m, 'the map can be pressed');
  if (pad) await h.hit(MAP); else { const p = [m[0] + m[2] * 0.62, m[1] + m[3] * 0.3]; if (touch) await g.tap(...p); else await g.click(...p); } await step(8); await shot('map');
  const been = await page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))).raid[0].visited.filter((v) => v).length; }), says = (await text()).match(/SCAN (?:(\d+)% )?COMPLETE/);
  check(!!says && Number(says[1] ?? 100) === Math.floor(been * 100 / 8), 'the scanner says how much of the place this trip has seen', { been, says: says && says[0] });
  // The button beside its name takes up the next map, and the choice is kept. Only one style is held at a time.
  const drawn = () => page.evaluate(() => ({ hand: dodo.state[9] >> 4, kept: JSON.parse(dodo.take(1)).chart, sheets: Object.keys(dodo.r.maps).map((k) => k >> 4) })), seen = [await drawn()];
  for (let i = 0; i < 3; i++) { await h.hit(3840); await step(3); seen.push(await drawn()); if (i < 2) await shot(`map${i + 1}`); }
  check(seen.map((q) => q.hand).join() === '0,1,2,0' && seen.every((q) => q.kept === q.hand && q.sheets.every((k) => k === q.hand)), 'the map comes in three styles, the scanner first', seen);
  if (pad) await h.press(1); else await h.hit(1); await step(10); await shot('far');
  if (!pad) check((await dist()).some((d) => d > 40), 'a mark far away is at the rim, with how far', await dist());
  await map(); if (pad) await h.hit(MAP); else { const p = [m[0] + m[2] * 0.62, m[1] + m[3] * 0.3]; if (touch) await g.tap(...p); else await g.click(...p); } await step(8); if (pad) await h.press(1); else await h.hit(1); await step(10);
  check((await dist()).length === 0, 'and the same press takes it away', await dist());

  // In play, where the aim is.
  if (how === 'mouse') { await page.mouse.move(640, 200); await step(5); await g.key('n'); await step(8); }
  if (pad) { await hold([6]); await step(20); await hold([6, 15]); await step(3); await hold([6]); await step(3); await hold([]); await step(8); }
  if (!touch) { const d = await dist(); check(d.length === 1 && d[0] > 2 && d[0] < 30, 'a mark goes where the dodo aims', d); await shot('near'); }
  check(g.errors.length === 0, 'no errors on the page', g.errors);
  console.log(bad ? `marks ${how}: ${bad} FAILED` : `marks ${how}: all passed`); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FAIL ', e.stack); process.exit(1); });
