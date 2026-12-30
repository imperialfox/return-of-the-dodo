// Work left at the bench: started, taken back, finished by a trip and collected, on every device.
// node tests/jobs.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words, word } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const LIGHT = 6, SCRAP = 22, POWDER = 24, BRASS = 25, TAB = 12, PLACE = 3430, JOB = 3440;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  jobs ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1] = [0, 0]) => ({ id, n, cond: 1, load: 0, round: 0, fit: 0 });

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/jobs-${how}-${n}.jpg`); }, state = () => page.evaluate(() => dodo.state[0]);
  const save = () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); });
  const give = async (s) => { const body = JSON.stringify(s); if (!await page.evaluate((t) => dodo.give(0, t), `DODO 6 ${sum(body)} ${body}`)) throw new Error('the save was refused'); await step(5); };
  const enter = async () => { for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[950] ? 950 : c[900] ? 900 : c[600] ? 600 : 1); await step(3); } };
  const count = (s, id) => [...s.pro.stash, ...s.pro.pack].reduce((n, i) => n + (i.id === id ? i.n : 0), 0);
  const bench = async () => { await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -1.6, -3.8, Math.PI, 60)); await step(20); if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5); check(await state() === 4, 'the workbench opens', await state()); if (pad) await h.press(4); else await h.hit(TAB); await step(4); };
  const shut = async () => { if (pad) await h.press(1); else await h.hit(1); await step(3); };
  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  if (!await page.evaluate((t) => dodo.give(0, t), fs.readFileSync(path.join(__dirname, 'data', 'save_v5_home.txt'), 'utf8').trim())) throw new Error('the save was refused'); await step(3);
  let s = await save(); check(s.pro.jobs === 0, 'a save from before this has an empty bench', s.pro.jobs);
  s.pro.stash = s.pro.stash.map((_, i) => thing([[BRASS, 10], [POWDER, 10], [SCRAP, 10], [23, 10]][i])); s.pro.levels[0] = 1; s.pro.pack = s.pro.pack.map(() => thing()); await give(s); await enter();

  await bench(); await shot('empty'); let { c } = await h.controls(); const small = Array.from({ length: 8 }, (_, i) => c[JOB + i]).filter((q) => !q || q[3] < 38); check(!small.length, 'every job is big enough for a thumb', small);
  const [W, H] = touch ? [874, 402] : [1280, 720]; check(Object.values(c).every((q) => q[0] >= 0 && q[1] >= 0 && q[0] + q[2] <= W + 0.5 && q[1] + q[3] <= H + 0.5), 'nothing runs off the glass', c);
  await h.hit(JOB); await step(3); await h.hit(JOB + 1); await step(3); s = await save(); check(count(s, BRASS) === 8 && count(s, POWDER) === 6 && count(s, SCRAP) === 8, 'two jobs take what they need', s.pro.stash.slice(0, 5));
  await h.hit(JOB + 2); await step(3); check((await save()).pro.jobs === s.pro.jobs, 'a third has no room'); await shot('busy');
  await h.hit(PLACE + 1); await step(3); s = await save(); check(count(s, SCRAP) === 10 && count(s, POWDER) === 8, 'and one can be taken back', s.pro.stash.slice(0, 5)); await shut();

  // A trip, long enough and no longer: a save out on the island with the bench as it was.
  await page.evaluate((t) => dodo.give(0, t), fs.readFileSync(path.join(__dirname, 'data', 'save_v5_raid.txt'), 'utf8').trim()); await step(3); const r = await save(); r.pro = s.pro; r.raid[0].t = 200; r.raid[0].mobs = []; await give(r); await enter();
  if (touch) await h.hit(2512); else if (pad) await h.press(9); else await g.key('Escape'); await step(4); await h.hit(604); await step(2); await h.hit(604); await step(240);
  check(await state() === 12, 'the trip ends', [await state(), Object.keys((await h.controls()).c)]); check((await text()).includes(`At the workbench: ${word('item.light-rounds')} x90`), 'and says what is waiting', await text()); await shot('over');
  await h.hit(950); await step(10); await bench(); check(/Ready/.test(await text()), 'it is ready', await text()); await shot('ready');
  await h.hit(PLACE); await step(3); s = await save(); check(count(s, LIGHT) === 90 && s.pro.jobs === 0, 'and collected', [count(s, LIGHT), s.pro.jobs]);
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `jobs ${how}: ${bad} FAILED` : `jobs ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  jobs ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
