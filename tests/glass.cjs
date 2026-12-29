// The looking-glass by real browser events: trying clothes on, buying, earning, wearing, armour on and off, colours, shape, the look outside, and what the save keeps.
// node tests/glass.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const PLAY = 0, SCREEN = 28, CARD = 3470, BUY = 3480, ARMOUR = 3481, TAB = 10, TINT = 3970, LESS = 3981, MORE = 3984, READY = 3987, OUTSIDE = 3991, FULL = 3992, USUAL = 3993, ANY = 3994, VANILLA = 103494661, JERSEY = 1, OILSKIN = 3, TAILS = 5, GOVERNOR = 7, TEN_TIMES = 1;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  glass ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, { controls, press, hit } = hands(g, how);
  const screen = () => page.evaluate(() => dodo.state[0]), save = () => page.evaluate(() => dodo.take(0)).then((t) => JSON.parse(t.slice(t.indexOf('{')))), shot = (n) => g.shot(`${out}/glass_${how}_${n}.jpg`);
  const act = async () => { if (pad) await press(0); else if (touch) await hit(2064); else await g.key('f'); await step(5); };
  const back = async () => { if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape'); await step(5); };
  const give = async (text) => { const ok = await page.evaluate((t) => dodo.give(0, t), text); await step(5); if (pad) await press(0); for (let i = 0; i < 5 && await screen() !== PLAY; i++) { const { c } = await controls(); await hit([900, 800, 600].find((k) => c[k])); await step(4); } return ok; };
  /** Parts drawn grey all over: art.BLANK where the flash goes. */
  const blank = () => page.evaluate(() => { const v = dodo.g.floats('inst', 1, 400000), d = v.data; let n = 0; for (let k = 0; k < v.n; k += 20) if (d[k + 15] === -9) n++; return n; });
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
  check(await blank() > 5, 'and the dodo in it is grey and blank', await blank());
  await hit(CARD + TAILS); p = await pro(); check((p.clothes & 255) === TAILS && p.cash === 80, 'white tie is there for whoever came home ten times', p.clothes); await step(20); check(await blank() === 0, 'in its own colours'); await shot('tails');
  await hit(ARMOUR); await step(20); await shot('armour'); await hit(ARMOUR);
  await hit(CARD); check(((await pro()).clothes & 255) === 0, 'back to feathers'); await hit(CARD + JERSEY); check(((await pro()).clothes & 255) === JERSEY, 'and to the jersey again, for nothing');

  const look = async () => (await pro()).look, parts = (v) => [v >>> 24, v >> 16 & 255, v >> 8 & 255, v & 255];
  await hit(TAB + 1); check(await look() === VANILLA, 'an old save has the usual look', await look()); await step(20); await shot('colour');
  await hit(TINT + 5); check((await look() >>> 24) === 4, 'another colour goes on', parts(await look())); check((await look() & 0xffffff) === (VANILLA & 0xffffff), 'on the same shape', parts(await look()));
  const wore = (await pro()).clothes; await hit(FULL); await step(20); await shot('dressed'); await hit(FULL); check((await pro()).clothes === wore, 'looking at it with clothes on changes no clothes');
  await hit(TAB + 2); await hit(READY + 3); check(parts(await look()).join() === '4,100,100,100', 'very cute, in the same colour', parts(await look())); await step(30); await shot('shape');
  if (!pad) { await hit(LESS); await hit(LESS + 1); await hit(LESS + 1); check(parts(await look()).join() === '4,99,98,100', 'one step at a time', parts(await look())); await hit(MORE + 2); check((await look() & 255) === 100, 'and no further than the end', parts(await look())); }
  await hit(OUTSIDE); await step(30); await shot('outside'); check(await screen() === SCREEN && (await save()).raid.length === 0, 'seen outside without leaving home'); await hit(OUTSIDE);
  await hit(USUAL); check(parts(await look()).join() === '4,43,52,5', 'back to the usual shape, not the usual colour', parts(await look()));
  await hit(ANY); const made = await look(); check(made >>> 24 === 4 && parts(made).slice(1).every((v) => v <= 100), 'a surprise stays inside the sliders', parts(made));
  await back(); check(await screen() === PLAY, 'closed', await screen()); await step(60); await shot('after');
  const text = await page.evaluate(() => dodo.take(0)); check(await give(text) && (await pro()).clothes === (JERSEY | 1 << (8 + JERSEY)), 'the save keeps it', (await pro()).clothes); check(await look() === made, 'and the look', parts(await look()));
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `glass ${how}: ${bad} FAILED` : `glass ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  glass ${how}: ${String(e.stack || e).slice(0, 900)}`); process.exit(1); });
