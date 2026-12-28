// The Nest is drawn as far as it has been improved, and changes round you when you improve it, on every device.
// node tests/home.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const SACKING = 23, ROPE = 27, ALOE = 12, TAB = 11, BUILD = 223, HOME = 1060;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  home ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1] = [0, 0]) => ({ id, n, cond: 1, load: 0, round: 0, fit: 0 });

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const shot = async (n) => { if (out) await g.shot(`${out}/home-${how}-${n}.jpg`); }, state = () => page.evaluate(() => dodo.state[0]);
  const save = () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); });
  // Which stages the last picture was made of.
  const seen = () => page.evaluate((base) => { const r = dodo.r, real = r.meshes.get, got = new Set(); r.meshes.get = function (k) { if (k >= base && k < base + 10) got.add(k - base); return real.call(this, k); }; const was = dodo.draw; dodo.draw = dodo.realDraw; dodo.frame(1 / 60, false); dodo.draw = was; delete r.meshes.get; return [...got].sort(); }, HOME);
  const enter = async () => { for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[950] ? 950 : c[900] ? 900 : c[600] ? 600 : 1); await step(3); } };
  const bench = async () => { await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -1.6, -3.8, Math.PI, 60)); await step(20); if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5); check(await state() === 4, 'the workbench opens', await state()); if (pad) await h.press(4), await h.press(4); else await h.hit(TAB); await step(4); };
  const shut = async () => { if (pad) await h.press(1); else await h.hit(1); await step(6); };
  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);

  if (!await page.evaluate((t) => dodo.give(0, t), fs.readFileSync(path.join(__dirname, 'data', 'save_v5_home.txt'), 'utf8').trim())) throw new Error('the save was refused'); await step(3);
  const s = await save(); s.pro.levels = [0, 0, 0, 0]; s.pro.cash = 2000; s.pro.pack = s.pro.pack.map(() => thing()); s.pro.stash = s.pro.stash.map((_, i) => thing([[SACKING, 15], [ROPE, 2], [ALOE, 2]][i]));
  const body = JSON.stringify(s); if (!await page.evaluate((t) => dodo.give(0, t), `DODO 6 ${sum(body)} ${body}`)) throw new Error('the save was refused'); await step(5);
  check(String(await seen()) === '0', 'the title shows bare earth', await seen()); await shot('title');
  await enter(); check(String(await seen()) === '0', 'and so does the Nest', await seen()); await shot('earth');
  for (const n of [1, 2]) {
    await bench(); await shot(`bench${n}`); const { c } = await h.controls(); check(!!c[BUILD], 'the Nest can be improved', Object.keys(c));
    await h.hit(BUILD); await step(6); check((await save()).pro.levels[3] === n, `level ${n} is built`, (await save()).pro);
    await shut(); check(String(await seen()) === String(n), `and stands there at once`, await seen()); await shot(`level${n}`);
  }
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `home ${how}: ${bad} FAILED` : `home ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  home ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
