// Less fuss between trips: buying the same again, the shopping list, change picked up underfoot, and what a trip came to.
// node tests/again.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const PISTOL = 1, BAND = 11, TIN = 22, GEAR = 26, CASH = 28, DUCAT = 31, AGAIN = 3400;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  again ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1, cond = 1] = [0, 0]) => ({ id, n, cond, load: 0, round: 0, fit: 0 });

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/again-${how}-${n}.jpg`); };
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
  const shut = async () => { if (pad) await h.press(1); else await h.hit(1); await step(5); };
  const bag = async () => { if (touch) await h.hit(2128); else if (pad) await h.press(8); else await g.key('Tab'); await step(5); };
  const has = async (id) => !!(await h.controls()).c[id];

  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  const old = await settings(); delete old.again; delete old.out; await page.evaluate((t) => dodo.give(1, t), JSON.stringify(old)); await step(1); check(JSON.stringify((await settings()).again) === '[]', 'settings from before this load', (await settings()).again);

  // The same again.
  await load('save_v5_home.txt', (s) => { s.pro.cash = 1000; s.pro.stash = s.pro.stash.map(() => thing()); }, 6, -0.9); await use();
  check(!await has(AGAIN), 'nothing to repeat before the first visit');
  const wares = Object.keys((await h.controls()).c).map(Number).filter((k) => k >= 100 && k < 130).slice(0, 2); for (const k of wares) await h.hit(k); await h.hit(wares[0]);
  let p = await pro(); const spent = 1000 - p.cash, first = p.stash.filter((q) => q.id); check(spent > 0 && !await has(AGAIN), 'three things bought', [spent, wares]);
  await shut(); await use(); check(await has(AGAIN) && new RegExp(`Same again, ${spent}`).test(await text()), 'the next visit offers them again at the same price', await text()); await shot('trader');
  await h.hit(AGAIN); p = await pro(); check(p.cash === 1000 - spent * 2 && first.every((q) => count(p.stash, q.id) >= 2 * first.filter((r) => r.id === q.id).reduce((n, r) => n + r.n, 0)), 'one press buys all three', [p.cash, spent]);
  await shut(); await load('save_v5_home.txt', (s) => { s.pro.cash = spent - 1; s.pro.worn[0] = thing([PISTOL]); }, 6, -0.9); await use(); await h.controls(); if (await has(AGAIN)) await h.hit(AGAIN); check((await pro()).cash === spent - 1, 'with too little money nothing is bought');
  await shut();

  // Underfoot, and what is still needed.
  const body = (kind, x, z, items, known = 8) => ({ kind, x, z, yaw: 0, items: Array.from({ length: 8 }, (_, i) => thing(items[i])), known, search: 0, breed: 0 });
  await load('save_v3_raid.txt', (s) => { s.pro.cash = 100; s.pro.pack = s.pro.pack.map(() => thing()); s.raid[0].caches = [body(7, -20, 30.3, [[CASH, 17], [TIN, 2], [BAND, 1]])]; }, -20, 30);
  p = await pro(); check(p.cash === 117 && count(p.pack, TIN) === 2 && count(p.pack, BAND) === 0, 'rupees and scrap are picked up underfoot', [p.cash, p.pack.map((q) => q.id)]); check(/17 rupees/.test(await text()), 'and said', await text()); await shot('underfoot');
  await bag(); check(/Still to find/.test(await text()), 'the pockets show what is still to find', await text()); await shot('list'); await shut();
  await load('save_v3_raid.txt', (s) => { s.raid[0].caches = [body(0, -20, 30.8, [[TIN, 2], [BAND, 1], [GEAR, 1]])]; }, -20, 30); await use(); await step(10); check(await has(1000 + 4 * 200), 'a crate is open'); await shot('crate'); await shut();

  // What it came to: out by the smuggler's culvert, then lost.
  await load('save_v3_raid.txt', (s) => { s.pro.pack = s.pro.pack.map((_, i) => thing([[TIN, 5], [DUCAT, 2], [BAND, 1]][i])); s.pro.worn = s.pro.worn.map((_, i) => thing(i ? [0, 0] : [PISTOL])); s.pro.errands[2] && (s.pro.errands[2].open = true); }, 55, -3);
  for (let i = 0; i < 12 && await state() !== 8 && !/Home, against/.test(await text()); i++) await step(60); await step(200);
  let t = await text(); check(/Home, against/.test(t) && /Brought home/.test(t) && /Pockets worth/.test(t) && /Rupees picked up/.test(t), 'coming home lists what was brought', t); await shot('home');
  await load('save_v3_raid.txt', (s) => { s.pro.pack = s.pro.pack.map((_, i) => thing([[TIN, 5], [DUCAT, 2]][i])); Object.assign(s.raid[0].me, { hp: 0.5, bleed: 1 }); }, -20, 30).catch(() => {});
  for (let i = 0; i < 20 && !/Extinct/.test(await text()); i++) await step(60); await step(260);
  t = await text(); check(/Left where you fell/.test(t) && /Left behind, worth/.test(t), 'dying lists what was left', t); await shot('lost');

  console.log(bad ? `again ${how}: ${bad} FAILED` : `again ${how}: all passed`); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FAIL ', e.stack); process.exit(1); });
