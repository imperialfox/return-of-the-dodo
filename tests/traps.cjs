// Powder barrels, boobytraps and engines, by real browser events: a barrel shot, a rope laid from the hand and from the pockets, taken up,
// saved and walked into, the strongroom on the coast and the flume in the highlands.
// node tests/traps.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words, line, has } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad', W = touch ? 874 : 1280, H = touch ? 402 : 720;
const ROPE = 27, POWDER = 36, CHILLI = 37;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  traps ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
(async () => {
  const g = await open({ ...(touch ? { touch: true, size: { width: W, height: H } } : {}), dpr: +(process.env.DPR || (touch ? 2 : 1)) }), { page, step } = g;
  const { controls, press, hit, setOut } = hands(g, how);
  const save = async () => { const t = await page.evaluate(() => dodo.take(0)); return { v: t.split(' ')[1], o: JSON.parse(t.slice(t.indexOf('{'))) }; };
  const trip = async () => { const { o } = await save(), r = o.raid; return Array.isArray(r) ? r[0] : r; };
  const rig = async () => (await trip()).rig;
  const held = async (id) => (await save()).o.pro.pack.filter((q) => q.id === id).reduce((a, q) => a + q.n, 0);
  const state = () => page.evaluate(() => ({ screen: dodo.state[0], phase: dodo.state[6], chart: (dodo.state[9] & 15) }));
  const says = async (s) => (await words(page)).some((w) => has(w.s, s));
  const warp = async (x, z, n = 10) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 30), [x, z]); await step(n); };
  const act = async () => { if (pad) await press(0, 3); else if (touch) await hit(2064); else await g.key('f', 3); };
  const con = async (b, a = [0, 0, 0, 0], n = 3) => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [b, a]); await step(n); };
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const fingers = async (type, list, n = 2) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: list.map(([id, x, y]) => ({ id, x, y })) }); await step(n); };
  const shot = (n) => g.shot(`${out}/traps_${how}_${n}.jpg`);
  const back = async () => { await step(3); for (let i = 0; i < 6 && (await state()).screen !== 0; i++) { const { c } = await controls(); await hit(c[900] ? 900 : 600); await step(3); } };
  const load = async (change) => { const { v, o } = await save(); change(o); const b = JSON.stringify(o); if (!await page.evaluate((t) => dodo.give(0, t), `DODO ${v} ${sum(b)} ${b}`)) throw new Error('the save was refused'); await back(); };
  // Point at a spot on the ground and fire once.
  const spot = (x, y, z) => page.evaluate(([x, y, z]) => { dodo.frame(1 / 60, false); const m = dodo.g.floats('frame', 0, 96).data, q = [0, 1, 3].map((r) => m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12]); return [(q[0] / q[2] + 1) * innerWidth / 2, (1 - q[1] / q[2]) * innerHeight / 2]; }, [x, y, z]);
  const hissing = () => page.evaluate(() => { const t = dodo.take(6); return JSON.parse(t.slice(t.indexOf('{'))).pots.some((q) => q.what === 3); });
  // A thumb stays down for longer than a barrel hisses, so `see` looks in the meantime.
  const aim = async (dx, dz, at, see = async () => {}) => {
    const [x, y] = await g.way(dx, dz);
    if (pad) { await con([], [0, 0, x, y], 16); await con([7], [0, 0, x, y], 4); await con([]); } else if (touch) {
      await fingers('touchStart', [[2, 781, 314]]); for (let i = 1; i <= 5; i++) await fingers('touchMove', [[2, 781 + x * i * 12, 314 + y * i * 12]], 3); for (let i = 0; i < 8; i++) { await step(2); await see(); } await fingers('touchEnd', []);
    } else { for (let i = 0; i < 3; i++) { await page.mouse.move(...await spot(...at)); await step(12); } await page.mouse.down(); await step(3); await page.mouse.up(); await step(1); }
  };

  // Alone with a pistol, a rope and two kinds of pot. The staff are sent home, so that nobody else goes off.
  await setOut();
  const it = (id, n) => ({ id, n, cond: 1, load: 0, round: 0, fit: 0 });
  await load((o) => { const r = Array.isArray(o.raid) ? o.raid[0] : o.raid; r.mobs = []; o.pro.pack[1] = it(ROPE, 3); o.pro.pack[2] = it(POWDER, 3); o.pro.pack[3] = it(CHILLI, 3); });

  // A barrel behind the checkpoint.
  await warp(11, -11.4); check((await rig()).kegs === 0, 'every barrel is standing at first', await rig());
  await shot('barrel'); let lit = false; await aim(0, 1, [11, 0.5, -6.6], async () => { lit = lit || await hissing(); });
  for (let i = 0; i < 12 && !lit; i++) { await step(3); lit = await hissing(); }
  check(lit, 'a shot sets one hissing'); await shot('hiss');
  for (let i = 0; i < 60 && !(await rig()).kegs; i++) await step(1);
  await step(3); await shot('bang'); check((await rig()).kegs === 1, 'and it goes off', await rig()); await step(60); await shot('gone');

  // From the hand: wind up a throw, then tie it to a rope instead.
  await warp(-20, 27, 20); if (!touch) { await page.mouse.move(700, 250); await step(3); }
  if (touch) {
    const c = (await controls()).c, m = (i) => [c[i][0] + c[i][2] / 2, c[i][1] + c[i][3] / 2], t = m(4048);
    await fingers('touchStart', [[1, ...t]]); await fingers('touchMove', [[1, t[0] - 20, t[1] - 20]], 15); check(await says('Lay it on a rope'), 'a pot in the hand offers the rope'); await shot('offer');
    const a = (await controls()).c[2064]; check(!!a, 'and the hand button is there for it');
    if (a) { await fingers('touchStart', [[1, t[0] - 20, t[1] - 20], [2, a[0] + a[2] / 2, a[1] + a[3] / 2]], 3); await fingers('touchEnd', [[1, t[0] - 20, t[1] - 20]], 3); } await step(20); await shot('laying'); await fingers('touchEnd', [], 90);
  } else if (pad) {
    await con([5], [0, 0, 0.3, 0.2], 15); check(await says('Lay it on a rope'), 'a pot in the hand offers the rope'); await con([5, 0], [0, 0, 0.3, 0.2], 3); await con([5], [0, 0, 0.3, 0.2], 25); await shot('laying'); await con([], [0, 0, 0, 0], 90);
  } else {
    await page.keyboard.down('g'); await step(15); check(await says('Lay it on a rope'), 'a pot in the hand offers the rope'); await shot('offer'); await g.key('f', 25); await shot('laying'); await page.keyboard.up('g'); await step(90);
  }
  let r = await rig(); check(r.traps.length === 1 && await held(ROPE) === 2 && await held(POWDER) === 2, 'the rope is laid, for one rope and one pot', [r, await held(ROPE), await held(POWDER)]); await shot('laid');
  check(await says('Take up the trap'), 'and can be taken up'); await act(); check((await rig()).traps.length === 0 && await held(ROPE) === 3 && await held(POWDER) === 3, 'which gives both back', await rig());

  // From the pockets.
  if (pad) await press(8); else if (touch) await hit((await controls()).c[2128] ? 2128 : 2256); else await g.key('Tab');
  await step(5); let c = (await controls()).c; const pocket = Object.keys(c).map(Number).filter((i) => i >= 1000 && i < 2000);
  // A controller only has to stand on a square: RB goes to what can be done with it.
  if (pad) { for (let i = 0; i < 20 && (await controls()).focus !== pocket[3]; i++) await press(i < 2 ? 14 : 15, 1); await press(5); } else await hit(pocket[3]);
  await step(4); await shot('pocket'); c = (await controls()).c; check(!!c[3510], 'the pockets offer to lay one', Object.keys(c));
  if (c[3510]) await hit(3510); await step(100); r = await rig(); check(r.traps.length === 1 && await held(CHILLI) === 2, 'and do', [r, await held(CHILLI), (await state()).screen]);

  // Saved, loaded, and walked into.
  await load((o) => { const q = Array.isArray(o.raid) ? o.raid[0] : o.raid; q.rig.traps[0].owner = -1; }); check((await rig()).traps.length === 1, 'a rope outlives a reload');

  // The mill's engine.
  await warp(47.4, -43.4, 20); check(await says('Start the engine'), 'the engine offers itself'); await shot('engine'); await act(); await step(30); check(await says(line('works.mill')), 'and wakes everyone'); await shot('running');
  await warp(50.5, -28.2, 30); check(await says('strongroom') || await says('engine'), 'the strongroom says what it wants', (await words(page)).map((w) => w.s)); await shot('shut');
  await step(60 * 15); check((((await trip()).doors >> 3) & 1) === 1, 'its door opens by itself', (await trip()).doors); await shot('open');

  check(!g.errors.length, 'no faults', g.errors);
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
