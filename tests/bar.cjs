// The hotbar by real browser events: using, throwing, choosing and arranging.
// node tests/bar.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, ACTIONS } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const PISTOL = 1, SHOT = 3, BAND = 11, POULT = 12, SCRAP = 22, TEA = 49, CAKE = 52, TIN = 36, FLAME = 38, HARD = 7, PACK = 1000, CELL = 3340;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  bar ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, { controls, press, hit } = hands(g, how);
  const save = () => page.evaluate(() => dodo.take(0)).then((t) => JSON.parse(t.slice(t.indexOf('{'))));
  const bar = () => page.evaluate(() => JSON.parse(dodo.take(1)).bar), screen = () => page.evaluate(() => dodo.state[0]);
  const box = async (id) => { const q = (await controls()).c[id]; if (!q) throw new Error(`no control ${id}`); return [q[0] + q[2] / 2, q[1] + q[3] / 2]; };
  const raid = async (pack, me) => {
    const s = await save(); s.raid[0].mobs = []; s.raid[0].caches = []; Object.assign(s.raid[0].me, { x: -20, z: 30, bleed: 0, heal: 0, slot: 0, brisk: 0, meal: 0 }, me);
    const it = (q) => ({ id: q?.[0] || 0, n: q?.[1] || 0, cond: 1, load: q && q[0] < 6 ? 2 : 0, round: q?.[2] || 0, fit: 0 });
    s.pro.worn[0] = it([PISTOL, 1, 6]); s.pro.worn[1] = it([SHOT, 1, 8]); s.pro.pack = s.pro.pack.map((_, i) => it(pack[i])); s.pro.remains = [];
    const body = JSON.stringify(s); if (!await page.evaluate((t) => dodo.give(0, t), `DODO 6 ${sum(body)} ${body}`)) throw new Error('the save was refused');
    await step(5); if (pad) await press(0); for (let i = 0; i < 4 && await screen() !== 0; i++) { const { c } = await controls(); await hit(c[900] ? 900 : 600); await step(3); } await step(10);
  };
  const now = async () => { const s = await save(); return { me: s.raid[0].me, worn: s.pro.worn.map((q) => q.id), n: (id) => s.pro.pack.filter((q) => q.id === id).reduce((a, q) => a + q.n, 0) }; };
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const finger = async (type, p, n = 2) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ id: 1, x: p[0], y: p[1] }] : [] }); await step(n); };
  const drag = async (a, b, pic) => {
    if (touch) { await finger('touchStart', a); await finger('touchMove', [a[0] + 12, a[1] + 12]); await finger('touchMove', b); if (pic) await g.shot(pic); await finger('touchEnd', null, 4); }
    else { await page.mouse.move(...a); await step(1); await page.mouse.down(); await step(2); await page.mouse.move(a[0] + 12, a[1] + 12); await step(2); await page.mouse.move(...b); await step(2); if (pic) await g.shot(pic); await page.mouse.up(); await step(4); }
  };
  const bag = async () => { if (pad) await press(8); else if (touch) await hit(2128); else await g.key('Tab'); await step(5); };

  await step(10); await page.evaluate((t) => dodo.give(0, t), fs.readFileSync(path.join(__dirname, 'data', 'save_v5_raid.txt'), 'utf8').trim()); await step(5);
  // Settings as they were before there was a hotbar.
  await page.evaluate(() => { const s = JSON.parse(dodo.take(1)); delete s.bar; s.keys = s.keys.slice(0, 21); s.sfx = 0.25; dodo.give(1, JSON.stringify(s)); });
  let set = await page.evaluate(() => JSON.parse(dodo.take(1)));
  check(set.sfx === 0.25 && set.keys.length === ACTIONS && set.bar.join() === '11,12,49,50,36,37,38', 'older settings keep every choice and gain the usual bar', set);

  await raid([[TIN, 2], [BAND, 3], [TEA, 2], [CAKE, 2], [SCRAP, 3], [FLAME, 1], [POULT, 1]], { hp: 60 });
  await g.shot(`${out}/bar_${how}.jpg`);
  let s = await now();
  if (!touch) {
    if (pad) await press(3); else await g.key('2'); await step(5); s = await now(); check(s.me.slot === 1, 'the second gun', s.me.slot);
    if (pad) await press(3); else await g.key('1'); await step(5); s = await now(); check(s.me.slot === 0, 'and the first', s.me.slot);
  }

  // The guns' places show their rounds. By touch the gun in hand changes them, the other one is taken up.
  if (touch) {
    const { c } = await controls(); check([0, 1].every((k) => c[CELL + k] && c[CELL + k][2] > 80), 'both guns are on the bar, wide enough for their rounds', c);
    await hit(CELL + 1); s = await now(); check(s.me.slot === 1, 'a tap takes up the other gun', s.me.slot);
    await hit(CELL); s = await now(); check(s.me.slot === 0, 'and back', s.me.slot);
  }
  const had = [[TIN, 2], [BAND, 3], [TEA, 2], [CAKE, 2], [SCRAP, 3], [FLAME, 1], [POULT, 1]];
  await raid([[6, 24], [HARD, 9], [8, 5]], { hp: 60 }); await step(3); await g.shot(`${out}/bar_${how}_rounds.jpg`);
  if (pad) await press(12); else if (touch) await hit(CELL); else await g.key('t');
  await step(20); await g.shot(`${out}/bar_${how}_change.jpg`); await step(200);
  { const w = (await save()).pro.worn[0]; check(w.round === HARD && w.load > 0, 'the gun in hand changes to the other rounds', w); }
  await g.shot(`${out}/bar_${how}_hard.jpg`);
  if (!touch) for (const [w, h] of [[1000, 640], [1000, 500], [1600, 900]]) { await page.setViewportSize({ width: w, height: h }); await step(3); await g.shot(`${out}/bar_${how}_${w}.jpg`); const { c } = await controls(), a = c[CELL], z = c[CELL + 8]; check(a && z && a[0] - a[3] - 13 >= 0 && z[0] + z[2] <= w, `the bar fits ${w} by ${h}`, [a, z]); }
  if (!touch) { await page.setViewportSize({ width: 1280, height: 720 }); await step(3); }
  await raid(had, { hp: 60 }); s = await now();

  // A bandage: 3, or its square, or chosen with the D-pad and used with RB.
  if (pad) { await press(15); await g.shot(`${out}/bar_${how}_next.jpg`); await press(15); await press(15); await press(5); } // past the last place lies the pebble
  else if (touch) await hit(CELL + 2); else await g.key('3');
  await step(20); await g.shot(`${out}/bar_${how}_mending.jpg`); await step(110); s = await now();
  check(s.n(BAND) === 2 && s.me.hp === 72 && s.n(TIN) === 2, 'a bandage from the bar', [s.n(BAND), s.me.hp, s.n(TIN)]);
  if (pad) { await press(15); await press(15); await press(5); } else if (touch) await hit(CELL + 4); else await g.key('5');
  await step(110); s = await now(); check(s.n(TEA) === 1 && s.me.brisk > 90 && s.n(BAND) === 2, 'tea from the bar', [s.n(TEA), s.me.brisk]);

  // The burning one, with a tin carried first: held, aimed and let go.
  if (pad) {
    await press(15); await press(15);
    const con = async (b, a, n) => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === b, value: i === b ? 1 : 0 })) }]; }, [b, a]); await step(n); };
    await con(5, [0, 0, 0.6, 0], 18); await g.shot(`${out}/bar_${how}_aim.jpg`); s = await now(); check(s.n(FLAME) === 1, 'held, it is not thrown yet'); await con(-1, [0, 0, 0, 0], 30);
  } else if (touch) { const p = await box(CELL + 8); await finger('touchStart', p); await finger('touchMove', [p[0] + 40, p[1] - 10], 18); await g.shot(`${out}/bar_${how}_aim.jpg`); await finger('touchEnd', null, 30); }
  else { await page.mouse.move(820, 300); await page.keyboard.down('9'); await step(18); await g.shot(`${out}/bar_${how}_aim.jpg`); s = await now(); check(s.n(FLAME) === 1, 'held, it is not thrown yet'); await page.keyboard.up('9'); await step(30); }
  s = await now(); check(s.n(FLAME) === 0 && s.n(TIN) === 2, 'the one asked for is thrown, not the first in the pockets', [s.n(FLAME), s.n(TIN)]);

  // The last bandage, with the button held on: it must not go on to a throw.
  await raid([[BAND, 1], [TIN, 2]], { hp: 40 });
  if (pad) { await press(15); await press(15); } // from the tin past the pebble to the bandage
  if (pad) { await page.evaluate(() => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 5, value: i === 5 ? 1 : 0 })) }]; }); await step(200); s = await now(); check(s.n(BAND) === 0 && s.n(TIN) === 2, 'the last bandage goes on, and the button held on throws nothing', [s.n(BAND), s.n(TIN)]); await g.shot(`${out}/bar_${how}_palm.jpg`); }
  if (!pad) { if (touch) await hit(CELL + 2); else await g.key('3'); await step(130); s = await now(); check(s.n(BAND) === 0, 'the last bandage', s.n(BAND)); if (!touch) { await g.key('3'); await step(20); s = await now(); check(s.me.heal <= 0, 'and then there is none'); } else check(!(await controls()).c[CELL + 2], 'its square goes away'); }
  if (pad) { await press(-1, 40); s = await now(); check(s.n(TIN) === 2, 'nor when it is let go', s.n(TIN)); }

  // Arranging it.
  await raid([[CAKE, 2], [SHOT, 1, 8], [SCRAP, 2], [BAND, 1]], { hp: 100 }); await bag(); await g.shot(`${out}/bar_${how}_bag.jpg`);
  if (pad) {
    await raid([[CAKE, 2], [BAND, 1]], { hp: 100 }); await bag(); for (let k = 0; k < 20 && (await controls()).focus !== PACK; k++) await press((await controls()).focus > PACK + 3 ? 14 : 12);
    await press(5); let b = await bar(); check(b[0] === CAKE, 'RB puts the cakes in slot 3', b); await press(5); b = await bar(); check(b[1] === CAKE && b[0] === POULT, 'and moves them along', b); await press(4); b = await bar(); check(b[0] === CAKE, 'LB moves them back', b);
    await g.shot(`${out}/bar_${how}_sorted.jpg`);
  } else {
    await drag(await box(PACK), touch ? [437, 370] : await box(CELL + 4), `${out}/bar_${how}_drag.jpg`);
    if (touch) { const b = await bar(); check(b.includes(CAKE), 'cakes dragged on to the bar', b); } else { const b = await bar(); check(b[2] === CAKE, 'cakes dragged on to slot 5', b); }
    const kept = (await bar()).join(); s = await now(); check(s.n(CAKE) === 2, 'and still in the pockets');
    if (!touch) {
      await drag(await box(PACK), await box(CELL)); s = await now(); check(s.worn[0] === PISTOL && s.n(CAKE) === 2, 'slot 1 refuses cakes', s.worn);
      await drag(await box(PACK + 1), await box(CELL + 3)); check((await bar()).join() === kept, 'slot 4 refuses a gun', await bar());
      await drag(await box(PACK + 2), await box(CELL + 3)); check((await bar()).join() === kept, 'slot 4 refuses scrap', await bar());
      await drag(await box(PACK + 1), await box(CELL)); s = await now(); check(s.worn[0] === SHOT, 'slot 1 takes a gun', s.worn);
      await page.mouse.move(...await box(PACK)); await step(2); await g.key('8'); let b = await bar(); check(b[5] === CAKE, 'pointed at, 8 puts it in slot 8', b); await g.shot(`${out}/bar_${how}_sorted.jpg`);
      await g.key('Tab'); await step(5); await raid([[CAKE, 2]], { hp: 100 }); await g.key('8'); await step(160); s = await now(); check(s.n(CAKE) === 1, 'and 8 eats it', s.n(CAKE));
    }
  }
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `bar ${how}: ${bad} FAILED` : `bar ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  bar ${how}: ${String(e.stack || e).slice(0, 1200)}`); process.exit(1); });
