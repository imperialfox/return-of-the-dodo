// The looking-glass by real browser events: trying clothes on, buying, earning, wearing, armour on and off, and what the save keeps.
// node tests/glass.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const PLAY = 0, SCREEN = 28, CARD = 3470, BUY = 3480, ARMOUR = 3481, JERSEY = 1, OILSKIN = 3, TAILS = 5, GOVERNOR = 7, TEN_TIMES = 1;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  glass ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, { controls, press, hit } = hands(g, how);
  const screen = () => page.evaluate(() => dodo.state[0]), save = () => page.evaluate(() => dodo.take(0)).then((t) => JSON.parse(t.slice(t.indexOf('{')))), shot = (n) => g.shot(`${out}/glass_${how}_${n}.jpg`);
  const act = async () => { if (pad) await press(0); else if (touch) await hit(2064); else await g.key('f'); await step(5); };
  const back = async () => { if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape'); await step(5); };
  const give = async (text) => { const ok = await page.evaluate((t) => dodo.give(0, t), text); await step(5); if (pad) await press(0); for (let i = 0; i < 5 && await screen() !== PLAY; i++) { const { c } = await controls(); await hit([900, 800, 600].find((k) => c[k])); await step(4); } return ok; };
  const has = async (id) => !!(await controls()).c[id], pro = async () => (await save()).pro;

  await step(10);
  check(await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v12_home.txt'), 'utf8').trim()), 'a dodo from before clothes comes home');
  const s = await save(); check(s.pro.clothes === 0, 'in its own feathers', s.pro.clothes);
  s.pro.cash = 300; s.pro.proofs = 1 << TEN_TIMES; s.pro.worn[2] = { ...s.pro.worn[0], id: 14, n: 1, load: 0, round: 0 };
  const body = JSON.stringify(s); check(await give(`DODO 14 ${sum(body)} ${body}`), 'and has some money');
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -7.6, -2.6, 0, 0)); await step(20); await act();
  check(await screen() === SCREEN, 'the looking-glass opens', await screen()); await step(60); await shot('open');

  await hit(CARD + JERSEY); check((await pro()).clothes === 0 && await has(BUY), 'trying the jersey on costs nothing'); await step(20); await shot('try');
  await hit(BUY); let p = await pro(); check((p.clothes & 255) === JERSEY && p.cash === 80, 'bought, it goes on', [p.clothes, p.cash]); check(!await has(BUY), 'and is not sold twice');
  await hit(CARD + OILSKIN); p = await pro(); check(!await has(BUY) && (p.clothes & 255) === JERSEY && p.cash === 80, 'the oilskin is too dear', [p.clothes, p.cash]);
  await hit(CARD + GOVERNOR); check(!await has(BUY) && ((await pro()).clothes & 255) === JERSEY, 'the coat is not for sale'); await step(20); await shot('earn');
  await hit(CARD + TAILS); p = await pro(); check((p.clothes & 255) === TAILS && p.cash === 80, 'white tie is there for whoever came home ten times', p.clothes); await step(20); await shot('tails');
  await hit(ARMOUR); await step(20); await shot('armour'); await hit(ARMOUR);
  await hit(CARD); check(((await pro()).clothes & 255) === 0, 'back to feathers'); await hit(CARD + JERSEY); check(((await pro()).clothes & 255) === JERSEY, 'and to the jersey again, for nothing');
  await back(); check(await screen() === PLAY, 'closed', await screen()); await step(60); await shot('after');
  const text = await page.evaluate(() => dodo.take(0)); check(await give(text) && (await pro()).clothes === (JERSEY | 1 << (8 + JERSEY)), 'the save keeps it', (await pro()).clothes);
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `glass ${how}: ${bad} FAILED` : `glass ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  glass ${how}: ${String(e.stack || e).slice(0, 900)}`); process.exit(1); });
