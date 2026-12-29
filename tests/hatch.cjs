// Up the hatch: kits, one-press cures for what is forgotten, the small map and the errands, on every device.
// node tests/hatch.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const PISTOL = 1, CARB = 4, LIGHT = 6, HEAVY = 9, BAND = 11, CANE = 14, TIN = 22, ARM = 3380, FEED = 3381, DRESS = 3382, UNPACK = 3383, SET = 3374, KIT = 3371, MAP = 3390;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  hatch ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1, cond = 1] = [0, 0]) => ({ id, n, cond, load: 0, round: 0, fit: 0 });

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/hatch-${how}-${n}.jpg`); };
  const pro = async () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))).pro; }), settings = () => page.evaluate(() => JSON.parse(dodo.take(1)));
  const give = async (t) => { if (!await page.evaluate((t) => dodo.give(0, t), t)) throw new Error('the save was refused'); }, state = () => page.evaluate(() => dodo.state[0]);
  const count = (list, id) => list.filter((q) => q.id === id).reduce((n, q) => n + q.n, 0);
  /** At the hatch with these things: worn, pockets, stash. */
  const at = async (worn, pack, stash, more = {}) => {
    await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v5_home.txt'), 'utf8').trim()); await step(3); const s = await page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); });
    s.pro.worn = s.pro.worn.map((_, i) => thing(worn[i])); s.pro.pack = Array.from({ length: 8 }, (_, i) => thing(pack[i])); s.pro.stash = s.pro.stash.map((_, i) => thing(stash[i])); s.pro.cash = 500; s.pro.place = 0; s.pro.remains = []; Object.assign(s.pro, more);
    const body = JSON.stringify(s); await give(`DODO 6 ${sum(body)} ${body}`); await step(5); if (pad) await h.press(0);
    for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : c[600] ? 600 : 1); await step(3); }
    const [x, z] = HATCH; await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await step(20);
    if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5); if (await state() !== 6) throw new Error(`no hatch: ${await state()}`);
  };
  const HATCH = [-0.6, 3.4];
  const has = async (id) => !!(await h.controls()).c[id];

  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  const old = await settings(); delete old.kits; delete old.met; await page.evaluate((t) => dodo.give(1, t), JSON.stringify(old)); await step(1); check(JSON.stringify((await settings()).kits) === '[[],[],[]]', 'settings from before kits load', (await settings()).kits);

  await at([], [[TIN, 3]], [[LIGHT, 50], [CANE], [PISTOL, 1, 0.9], [BAND, 4], [CARB, 1, 0.9]]); await shot('bare');
  check(/No gun/.test(await text()) && await has(ARM) && await has(DRESS), 'no gun and no bandage are said, with something to press', await text());
  await h.hit(ARM); let p = await pro(); check(p.worn[0].id === PISTOL, 'it takes the gun there are rounds for', p.worn.map((q) => q.id));
  await h.hit(FEED); p = await pro(); check(count(p.pack, LIGHT) === 40 && count(p.stash, LIGHT) === 10, 'rounds come out of the stash', [count(p.pack, LIGHT), count(p.stash, LIGHT)]);
  await h.hit(DRESS); p = await pro(); check(count(p.pack, BAND) === 2 && count(p.stash, BAND) === 2, 'and two bandages', count(p.pack, BAND));
  check(!await has(FEED) && !await has(DRESS) && /Ready as/.test(await text()), 'then nothing is left to say', await text());

  // Kits.
  await h.hit(SET); await h.hit(KIT + 1); p = await pro(); let kit = (await settings()).kits[1]; check(kit[1] === PISTOL && kit.includes(LIGHT) && kit.includes(BAND), 'what the dodo has on is set aside', kit); await shot('kits');
  await h.hit(KIT); check(/Nothing set aside/.test(await text()), 'an empty kit says so', await text());
  await at([[CARB, 1, 1]], [[HEAVY, 30], [TIN, 5]], [[PISTOL, 1, 0.5], [PISTOL, 1, 0.9], [LIGHT, 60], [BAND, 1], [TIN, 3]]);
  await h.hit(KIT + 1); p = await pro();
  check(p.worn[0].id === PISTOL && p.worn[0].cond > 0.8 && count(p.pack, LIGHT) === 40 && count(p.stash, CARB) === 1 && count(p.stash, HEAVY) === 30, 'a kit is put on and the rest put away', [p.worn[0], count(p.pack, LIGHT)]);
  check(/short of/.test(await text()), 'and it says what is short', await text()); await shot('worn');

  // Buying, unpacking, and where the remains are.
  await at([[PISTOL, 1, 0.9], [CARB, 1, 1]], [[TIN, 10], [TIN, 10], [TIN, 10], [TIN, 10]], [], { remains: [{ map: 3, x: 0, z: 0, items: [thing([TIN, 1])] }] });
  await shot('heavy'); { const { c } = await h.controls(), up = c[410], low = c[3384]; check(low && low[1] + low[3] <= up[1] + 1, 'with every warning up, none is under Go up', [low, up]); }
  check(/Buy, 25/.test(await text()), 'with none at home it offers to buy', await text());
  await h.hit(DRESS); p = await pro(); check(count(p.pack, BAND) === 1 && p.cash === 475, 'and buys one', [count(p.pack, BAND), p.cash]);
  await h.hit(UNPACK); p = await pro(); check(count(p.pack, TIN) === 0 && count(p.pack, BAND) === 1, 'unpacking leaves what a trip needs', p.pack.map((q) => q.id));
  await h.hit(3384); p = await pro(); check(p.place === 3, 'one press goes to where the remains are', p.place); await shot('highlands');

  // Insurance: a switch with a price, paid on the way up.
  const INSURE = 3420; await h.hit(INSURE); p = await pro(); const paid = parseInt((await text()).match(/(\d+) rupees/)?.[1], 10);
  check(p.insured === 1 && paid > 5 && p.cash === 475 && /Insured/.test(await text()), 'insurance is a switch, with its price and nothing taken yet', [p.insured, paid, p.cash]); await shot('insured');
  await h.hit(INSURE); check((await pro()).insured === 0, 'and can be left again'); await h.hit(INSURE);

  // The small map opens the large one, and that goes back to the hatch.
  check(/To do there/.test(await text()), 'errands are listed'); await h.hit(MAP); check(await state() === 8, 'the map opens', await state());
  if (touch) await h.hit(1); else if (pad) await h.press(1); else await g.key('Escape'); await step(3); check(await state() === 6, 'and shuts to the hatch', await state());
  await h.hit(420); await h.hit(401); p = await pro(); check(p.place === 0 && p.level === 1, 'place and roughness are still chosen', [p.place, p.level]);
  // The ship has to be earned and the swamp is only named so far: a press says so, and the trip stays where it was.
  check(/Wrecked Ship/.test(await text()) && /Mangrove Swamp/.test(await text()) && /Not yet/.test(await text()), 'the places to come are named', await text());
  for (const [id, says] of [[3845, /only chart of the reef/], [3846, /water up to the knees/]]) { await h.hit(id); p = await pro(); check(says.test(await text()) && p.place === 0 && await state() === 6, 'one that is not open says so and is not chosen', [await text(), p.place]); if (id === 3845) { await step(15); await shot('unopened'); }; }
  // Tweaks, on top of the level. The last check of all controls is made with their cards open.
  const TWEAK = 3800, OPEN = 3806; await h.hit(OPEN); check(await has(TWEAK) && await has(TWEAK + 3) && !await has(MAP) && !await has(TWEAK + 4), 'the tweaks stand where the map was, all as usual', Object.keys((await h.controls()).c));
  await h.hit(TWEAK); for (let i = 0; i < 4; i++) await h.hit(TWEAK + 1); p = await pro(); check(p.tweaks === (1 | 4 << 3) && p.level === 1, 'each is changed by itself and kept', [p.tweaks, p.level]);
  check(/enemy health 125 %, damage to you 75 %/.test(await text()), 'and the hatch says so', await text()); await shot('tweaks');
  await h.hit(TWEAK + 4); check((await pro()).tweaks === 0 && /As intended/.test(await text()), 'one press puts all back'); await h.hit(TWEAK + 2);
  const { c } = await h.controls(), v = page.viewportSize(), over = Object.entries(c).filter(([, q]) => q[0] < 0 || q[1] < 0 || q[0] + q[2] > v.width + 1 || q[1] + q[3] > v.height + 1); check(!over.length, 'every control is on the glass', over);
  const list = Object.entries(c), hits = []; for (const [a, q] of list) for (const [b, r] of list) if (+a < +b && q[0] < r[0] + r[2] - 1 && r[0] < q[0] + q[2] - 1 && q[1] < r[1] + r[3] - 1 && r[1] < q[1] + q[3] - 1) hits.push([a, b]); check(!hits.length, 'and none lies on another', hits);
  const due = parseInt((await text()).match(/(\d+) rupees/)[1], 10), had = (await pro()).cash;
  await h.hit(OPEN); check(await has(MAP) && !await has(TWEAK), 'and the map comes back');
  await h.hit(410); check(await state() !== 6, 'and off it goes', await state()); p = await pro(); check(p.insured === 2 && p.cash === had - due, 'the insurance is paid on the way', [p.insured, had, due, p.cash]);
  if (await state() === 11) await h.hit(800);
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -20, 20, 0, 800)); for (let i = 0; i < 60 && await state() !== 12; i++) await step(120);
  await step(200); check(await state() === 12 && /by post/.test(await text()), 'going extinct says what comes back', await text()); await shot('posted');
  await h.hit(950); await step(5); p = await pro(); check(p.worn[0].id === PISTOL && p.worn[0].cond < 0.6 && p.insured === 1 && p.pack.every((q) => q.id === 0), 'the dodo wakes in what it wore, with empty pockets', [p.worn, p.insured]);
  check(g.errors.length === 0, 'no errors on the page', g.errors);
  await g.browser.close(); console.log(bad ? `hatch ${how}: ${bad} FAILED` : `hatch ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  hatch ${how}: ${String(e.stack || e).slice(0, 700)}`); process.exit(1); });
