// Lost property: a trip in borrowed things, lost and won, with the dodo's own things left at home.
// node tests/loan.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const CARB = 4, BAND = 11, DUCAT = 31, OWN = 3435, BOX = 3436, UP = 410, INSURE = 3420, HOME = 950, HATCH = [-0.6, 3.4];
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  loan ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1, cond = 1] = [0, 0]) => ({ id, n, cond, load: 0, round: 0, fit: 0 });

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/loan-${how}-${n}.jpg`); };
  const save = () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); }), state = () => page.evaluate(() => dodo.state[0]);
  const give = async (s) => { const b = JSON.stringify(s), v = 11; if (!await page.evaluate((t) => dodo.give(0, t), `DODO ${v} ${sum(b)} ${b}`)) throw new Error('the save was refused'); await step(5); if (pad) await h.press(0); };
  const enter = async () => { for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : c[800] ? 800 : c[600] ? 600 : 1); await step(3); } };
  const hatch = async () => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), HATCH); await step(20); if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5); if (await state() !== 6) throw new Error(`no hatch: ${await state()}`); };
  const has = async (id) => !!(await h.controls()).c[id], ids = (b) => b.map((q) => q.id);
  /** Change the trip being made, by way of a save. */
  const bend = async (f) => { const s = await save(); f(s); await give(s); await enter(); };

  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  if (!await page.evaluate((t) => dodo.give(0, t), fs.readFileSync(path.join(__dirname, 'data', 'save_v5_home.txt'), 'utf8').trim())) throw new Error('the old save was refused');
  await step(3); let s = await save(); check(s.pro.lent === false && s.pro.aside.length === 0, 'a save from before loads, with the box full', [s.pro.lent, s.pro.aside]);
  s.pro.worn = s.pro.worn.map((_, i) => thing(i ? [0, 0] : [CARB])); s.pro.pack = Array.from({ length: 8 }, (_, i) => thing([[BAND, 2]][i])); s.pro.stash = s.pro.stash.map(() => thing()); s.pro.remains = []; s.pro.place = 0; s.pro.deaths = 0; s.pro.escapes = 3;
  await give(s); await enter(); await hatch();
  check(await has(OWN) && await has(BOX) && await has(INSURE), 'the hatch offers both', await text()); await shot('own');
  await h.hit(BOX); check(/nobody came back for/.test((await text()).replaceAll(' | ', ' ')) && !await has(INSURE) && await has(UP), 'lost property says what it is, and needs no insurance', await text()); check(/Errands wait/.test((await text()).replaceAll(' | ', ' ')), 'no errand is promised for it', await text()); await shot('box');
  const { c } = await h.controls(); if (touch) check([OWN, BOX, UP].every((k) => c[k][2] >= 38 && c[k][3] >= 38), 'big enough for a thumb', [c[OWN], c[BOX], c[UP]]);
  await h.hit(UP); await step(90); await enter(); s = await save();
  check(s.raid.length === 1 && s.pro.aside.length === 1 && ids(s.pro.aside[0].worn)[0] === CARB && s.pro.worn[0].id > 0 && s.pro.worn[4].id > 0, 'out it goes in other things', [ids(s.pro.worn), s.pro.aside]); await shot('out');

  // Lost, after a reload on the way.
  await bend((s) => { s.raid[0].mobs = []; s.raid[0].t = 200; Object.assign(s.raid[0].me, { hp: 0.5, bleed: 1 }); });
  for (let i = 0; i < 20 && !/Extinct/.test(await text()); i++) await step(60); await step(260);
  check(/never left the Nest/.test((await text()).replaceAll(' | ', ' ')), 'going extinct says nothing of its own is lost', await text()); await shot('lost');
  await h.hit(HOME); await step(5); s = await save();
  check(ids(s.pro.worn)[0] === CARB && s.pro.pack[0].id === BAND && !s.pro.aside.length && !s.pro.remains.length && s.pro.deaths === 0, 'and it wakes in its own things', [ids(s.pro.worn), s.pro.remains.length, s.pro.deaths]);
  await hatch(); await h.hit(BOX); check(/box is empty/.test(await text()) && !await has(UP), 'the box is empty until a trip of its own', await text()); await shot('empty');
  await h.hit(OWN); check(await has(UP) && await has(INSURE), 'its own things can still go up', await text()); await h.hit(UP); await step(90); await enter();
  s = await save(); check(!s.pro.aside.length && s.pro.worn[0].id === CARB, 'and do');

  // Won: home with something, by the culvert.
  await bend((s) => { s.raid = []; s.pro.lent = false; s.pro.worn = s.pro.worn.map((_, i) => thing(i ? [0, 0] : [CARB])); }); await hatch(); await h.hit(BOX); await h.hit(UP); await step(90); await enter();
  await bend((s) => { s.raid[0].mobs = []; s.raid[0].t = 200; s.pro.pack[6] = thing([DUCAT, 2]); });
  await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 200), [55, -3]);
  for (let i = 0; i < 14 && !/Home, against/.test(await text()); i++) await step(60); await step(200);
  check(/yours now/.test(await text()) && /not counting/.test(await text()), 'coming home says it is all yours', await text()); await shot('home');
  await h.hit(HOME); await step(5); s = await save(); check(s.pro.stash.some((q) => q.id === DUCAT) && s.pro.stash.some((q) => q.id > 0 && q.id !== DUCAT) && s.pro.worn[0].id === CARB && s.pro.escapes === 3, 'and it is in the stash', [ids(s.pro.stash).filter(Boolean), ids(s.pro.worn), s.pro.escapes]);

  console.log(bad ? `loan ${how}: ${bad} FAILED` : `loan ${how}: all passed`); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FAIL ', e.stack); process.exit(1); });
