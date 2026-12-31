// The three health bars: older settings, the switch in the middle of a trip, and what each of them says when the dodo is well, hurt, loaded and fed.
// node tests/vitals.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const PULSE = 3850, NAMES = ['Tail plume', 'Long dodo', 'Quiet one'], CELL = 3340, CARB = 4, W = touch ? 874 : 1280;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  vitals ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const settings = () => page.evaluate(() => JSON.parse(dodo.take(1))), screen = () => page.evaluate(() => dodo.state[0]), shot = async (n) => { if (out) await g.shot(`${out}/vitals-${how}-${n}.jpg`); };
  const choose = async (n) => { await page.evaluate((n) => { const s = JSON.parse(dodo.take(1)); s.pulse = n; dodo.give(1, JSON.stringify(s)); }, n); await step(2); };
  // The corner the health is in: bottom left, or top left on a phone.
  const corner = async () => (await words(page)).filter((w) => (touch ? w.y < 130 : w.y > 600) && w.x < W * 0.36);
  // The drawings (6) are told from letters and boxes by their kind: how many, and how far right they reach.
  const drawn = () => page.evaluate(() => { const v = dodo.g.floats('ui', 6, 65536), d = v.data, n = Math.min(v.n, d.length); let many = 0, far = 0; for (let q = 0; q + 15 < n; q += 16) if (d[q + 12] === 6) { many++; far = Math.max(far, d[q] + d[q + 2]); } return { many, far }; });
  const raid = async (me, guns, level = 0, look) => {
    const s = JSON.parse(await page.evaluate(() => dodo.take(0)).then((t) => t.slice(t.indexOf('{')))); s.raid[0].mobs = []; s.raid[0].caches = [];
    Object.assign(s.raid[0].me, { x: -20, z: 30, bleed: 0, heal: 0, slot: 0, brisk: 0, meal: 0 }, me);
    const it = (id) => ({ id, n: id ? 1 : 0, cond: 1, load: 0, round: 0, fit: 0 }); s.pro.pack = s.pro.pack.map((_, i) => it(i < guns ? CARB : 0)); s.pro.remains = []; s.pro.levels[3] = level; if (look !== undefined) s.pro.look = look;
    const body = JSON.stringify(s); if (!await page.evaluate((t) => dodo.give(0, t), `DODO 6 ${sum(body)} ${body}`)) throw new Error('the save was refused');
    await step(5); if (pad) await h.press(0); for (let i = 0; i < 4 && await screen() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : 600); await step(3); } await step(5);
  };

  await step(10); await page.evaluate((t) => dodo.give(0, t), fs.readFileSync(path.join(__dirname, 'data', 'save_v5_raid.txt'), 'utf8').trim()); await step(5);
  await page.evaluate(() => { const s = JSON.parse(dodo.take(1)); delete s.pulse; s.sfx = 0.25; dodo.give(1, JSON.stringify(s)); });
  let s = await settings(); check(s.pulse === 0 && s.sfx === 0.25, 'settings from before there was a choice load with the tail plume', s);

  await raid({ hp: 100 }, 0);
  // Through Settings, in the middle of the trip, all the way round.
  if (touch) await h.hit(2512); else if (pad) await h.press(9); else await g.key('Escape'); await step(4); await h.hit(601); await step(3);
  await h.seek(PULSE); const { c } = await h.controls(); check(c[PULSE] && c[PULSE][3] >= 38 && c[PULSE][0] + c[PULSE][2] <= W, 'the switch is in Settings and big enough for a thumb', c[PULSE]); await shot('settings');
  for (const n of [1, 2, 0]) { await h.hit(PULSE); await step(2); s = await settings(); check(s.pulse === n && (await words(page)).some((w) => w.s === NAMES[n]), `it turns to the ${NAMES[n]}`, s.pulse); }
  if (!touch) check((await words(page)).some((w) => w.s === '100' && w.x < W * 0.2 && w.y > 400), 'the chosen one shows at the left, to judge by', await corner());
  await h.hit(PULSE); await h.hit(1); await step(3); await h.hit(600); await step(5); check(await screen() === 0 && (await drawn()).many > 5, 'and is there when the trip goes on');

  const cases = [['well', { hp: 100 }, 0, [/^100$/, /kg, light/], /Bleeding|Easy wind/], ['hurt', { hp: 58, bleed: 9 }, 3, [/^5\d$/, /kg, (steady|heavy)/, /Bleeding/], null], ['dying', { hp: 17, bleed: 9, brisk: 30 }, 8, [/^1\d$/, /kg, overloaded/, /Bleeding/, /Easy wind/], null],
    // The most health a trip allows makes a wider bar, and everything that can be beside it is.
    ['padded', { hp: 123, bleed: 9, brisk: 30 }, 8, [/^12\d$/, /kg, overloaded/, /Bleeding/, /Easy wind/], null, 2]];
  for (const [name, me, guns, want, not, level] of cases) {
    await raid(me, guns, level);
    for (const n of [0, 1, 2]) {
      await choose(n); const t = await corner(), d = await drawn(), bar = (await h.controls()).c[CELL], edge = touch ? W * 0.45 : bar ? bar[0] : W * 0.27;
      check(want.every((re) => t.some((w) => re.test(w.s))) && !(not && t.some((w) => not.test(w.s))), `the ${NAMES[n]} says it all when ${name}`, t.map((w) => w.s));
      check(d.many > 5 && d.far < edge, `the ${NAMES[n]} keeps clear of what is beside it when ${name}`, [d, edge]);
      await shot(`${name}-${n}`);
    }
  }
  // The feathers are the dodo's own, in each of its coats, until red takes over.
  const inks = () => page.evaluate(() => { const v = dodo.g.floats('ui', 6, 65536), d = v.data, n = Math.min(v.n, d.length), out = new Set(); for (let q = 0; q + 15 < n; q += 16) if (d[q + 12] === 6) out.add([4, 5, 6].map((k) => Math.round(d[q + k] * 255)).join()); return [...out].sort().join(' '); });
  const coat = async (k, hp) => { await raid({ hp }, 0, 0, k * 2 ** 24 + 43 * 65536 + 52 * 256 + 5); const seen = []; for (const n of [0, 1]) { await choose(n); await step(120); seen.push(await inks()); } return seen; };
  const well = [], dying = []; for (let k = 0; k < 8; k++) { well.push(await coat(k, 100)); if (k < 2) dying.push(await coat(k, 20)); }
  for (const n of [0, 1]) check(new Set(well.map((w) => w[n])).size === 8, `the ${NAMES[n]} has other colours for each of the eight coats`, well.map((w) => w[n].slice(0, 40)));
  check(dying[0][0] === dying[1][0], 'and the same red for all when the dodo is dying', dying.map((d) => d[0].slice(0, 80)));
  check(!g.errors.length, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `vitals ${how}: ${bad} FAILED` : `vitals ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  vitals ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
