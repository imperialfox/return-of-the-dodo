// Hiding, lanterns, pebbles and the eye that says how sure they are, by real browser events.
// node tests/sneak.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0, clerk = null;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  sneak ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const BARREL = [30, 0], LAMP = [4.2, -1.6], TIN = 36, COCO = 50;

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : { dpr: +process.env.DPR || 1 }), { page, step } = g, { controls, press, hit } = hands(g, how);
  const save = () => page.evaluate(() => dodo.take(0)).then((t) => JSON.parse(t.slice(t.indexOf('{')))), raid = () => page.evaluate(() => dodo.take(6)).then((t) => JSON.parse(t.slice(t.indexOf('{')))), screen = () => page.evaluate(() => dodo.state[0]);
  const said = async () => { await step(1); return (await words(page)).map((q) => q.s).join(' | '); };
  /** The kept trip again, standing at (x, z) with `pack`, and of the staff only one clerk, at `foe` and looking at the dodo. */
  const stand = async (x, z, pack = [], foe = null, hour = 0) => {
    const s = await save(), r = s.raid[0]; clerk ||= r.mobs.find((q) => q.kind === 0);
    r.mobs = foe ? [{ ...clerk, x: foe[0], z: foe[1], hx: foe[0], hz: foe[1], yaw: Math.atan2(x - foe[0], z - foe[1]) }] : []; r.hour = hour; if (r.rig) r.rig.snuffed = 0;
    Object.assign(r.me, { x, z, hp: 100, bleed: 0, heal: 0, slot: 0, hid: null, sneak: false }); s.pro.pack = s.pro.pack.map((_, i) => ({ id: pack[i] || 0, n: pack[i] ? 2 : 0, cond: 1, load: 0, round: 0, fit: 0 })); s.pro.remains = [];
    const body = JSON.stringify(s); if (!await page.evaluate((t) => dodo.give(0, t), `DODO 6 ${sum(body)} ${body}`)) throw new Error('the save was refused');
    await step(5); if (pad) await press(0); for (let i = 0; i < 4 && await screen() !== 0; i++) { const { c } = await controls(); await hit(c[900] ? 900 : 600); await step(3); } await step(10);
  };
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const finger = async (type, p, n = 2) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ id: 1, x: p[0], y: p[1] }] : [] }); await step(n); };
  const con = async (b, a, n) => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === b, value: i === b ? 1 : 0 })) }]; }, [b, a]); await step(n); };
  const use = async () => { if (touch) await hit(2064); else if (pad) await press(0); else await g.key('f'); await step(4); };
  const next = async () => { if (touch) await hit(6096); else if (pad) await press(15); else await g.key('x'); await step(3); };
  const throwAt = async (x, z, pic) => {
    const r = await raid(), [dx, dz] = await g.way(x - r.me.x, z - r.me.z), l = Math.hypot(dx, dz), k = 0.25 + 0.9 * (l - 2) / 10;
    if (touch) { const q = (await controls()).c[4048], p = [q[0] + q[2] / 2, q[1] + q[3] / 2], d = 58 * k * 0.95; await finger('touchStart', p); await finger('touchMove', [p[0] + dx / l * d / 2, p[1] + dz / l * d / 2]); await finger('touchMove', [p[0] + dx / l * d, p[1] + dz / l * d], 16); if (pic) await g.shot(pic); await finger('touchEnd', null, 2); }
    else if (pad) { await con(5, [0, 0, dx / l * k / 1.15, dz / l * k / 1.15], 18); if (pic) await g.shot(pic); await con(-1, [0, 0, 0, 0], 2); }
    else { await page.mouse.move(640 + dx * 40, 360 + dz * 28); await page.keyboard.down('g'); await step(18); if (pic) await g.shot(pic); await page.keyboard.up('g'); await step(2); }
  };

  await step(10); await page.evaluate((t) => dodo.give(0, t), fs.readFileSync(path.join(__dirname, 'data', 'save_v5_raid.txt'), 'utf8').trim()); await step(5);

  // A barrel: in, unseen by a clerk who looks straight at it, and out again.
  await stand(BARREL[0], BARREL[1] + 1.1);
  check((await said()).includes('Hide in the barrel'), 'the barrel offers itself', await said());
  await use(); let r = await raid();
  check(r.me.hid && !r.me.hid.known, 'in the barrel', r.me.hid); check((await said()).includes('Get out'), 'which offers the way out', await said());
  await g.shot(`${out}/sneak_${how}_barrel.jpg`);
  await use(); r = await raid(); check(r.me.hid === null, 'and out', r.me.hid);

  // The eye over a clerk's head opens.
  await stand(BARREL[0], BARREL[1] + 1.1); await use();
  { const s = await save(); check(s.raid[0].me.hid !== null, 'which a save remembers', s.raid[0].me.hid); }
  await stand(LAMP[0] - 1, LAMP[1] + 0.8, [], [LAMP[0] - 8, LAMP[1] + 1]); { const [dx, dz] = await g.way(-1, 0); if (!touch && !pad) await page.mouse.move(640 + dx * 200, 330 + dz * 200); } for (let i = 0; i < 40; i++) { await step(4); r = await raid(); if (r.mobs[0].notice > 0.4) break; }
  check(r.mobs[0].notice > 0.3, 'a clerk begins to notice', [r.mobs[0].notice, r.mobs[0].mood, r.mobs[0].sees, r.t]); await g.shot(`${out}/sneak_${how}_eye.jpg`);

  // A lantern, by hand and by pebble.
  await stand(LAMP[0], LAMP[1] + 0.8, [], null, 2); await g.shot(`${out}/sneak_${how}_lit.jpg`);
  check((await said()).includes('Blow out the lantern'), 'the lantern offers itself', await said());
  await use(); r = await raid(); check(r.rig.snuffed > 0, 'and goes out', r.rig); await step(60); await g.shot(`${out}/sneak_${how}_dark.jpg`);

  // Pebbles need no pockets. With tins in them the pebble comes after the tins, and the coconut after that.
  await stand(BARREL[0], BARREL[1] + 3); await throwAt(BARREL[0] + 5, BARREL[1] + 6, `${out}/sneak_${how}_pebble.jpg`);
  r = await raid(); check(r.pots.length === 1 && r.pots[0].what === 4, 'a pebble flies with empty pockets', r.pots); await step(90); r = await raid(); check(r.pots.length === 0 && r.patches.length === 0, 'and lands', [r.pots, r.patches]);
  await stand(BARREL[0], BARREL[1] + 3, [TIN, COCO]); await next(); r = await raid(); check(r.pot === 120, 'past the tins comes the pebble', r.pot); await g.shot(`${out}/sneak_${how}_card.jpg`);
  await next(); r = await raid(); check(r.pot === COCO, 'and past the pebble the coconut', r.pot);
  await throwAt(BARREL[0] + 5, BARREL[1] + 6); await step(90); r = await raid(); check(r.patches.length === 1 && r.patches[0].what === 5, 'which lies there', r.patches);
  if (!pad) { await next(); r = await raid(); check(r.pot === TIN, 'and round to the tins again', r.pot); }

  // A dead clerk's coat, from its pockets.
  await stand(LAMP[0] - 3, LAMP[1] + 2, [], [LAMP[0] - 3, LAMP[1] + 2.8]);
  { const s = await save(), q = s.raid[0]; const m = { ...q.mobs[0], hp: 0, mood: 'Dead', fall: 1, notice: 0, sees: false };
    q.mobs = [m, { ...clerk, x: LAMP[0] - 9, z: LAMP[1] + 1, hx: LAMP[0] - 9, hz: LAMP[1] + 1, yaw: Math.PI }]; q.caches = [{ ...q.caches[0], kind: 5, x: m.x, z: m.z, items: q.caches[0].items.map((i) => ({ ...i, id: 0, n: 0 })), known: 0, search: 0, breed: 0 }];
    const body = JSON.stringify(s); if (!await page.evaluate((t) => dodo.give(0, t), `DODO 6 ${sum(body)} ${body}`)) throw new Error('the save was refused');
    await step(5); if (pad) await press(0); for (let i = 0; i < 4 && await screen() !== 0; i++) { const { c } = await controls(); await hit(c[900] ? 900 : 600); await step(3); } await step(10); }
  await use(); await step(10); check((await controls()).c[44], 'a clerk has a coat to lend', Object.keys((await controls()).c)); await g.shot(`${out}/sneak_${how}_body.jpg`);
  await hit(44); await step(5); r = await raid(); check(r.me.guise && r.mobs[0].coatless, 'and lends it', [r.me.guise, r.mobs[0].coatless]);
  check(await screen() === 0, 'and the pockets close'); await step(30); await g.shot(`${out}/sneak_${how}_coat.jpg`);

  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `sneak ${how}: ${bad} FAILED` : `sneak ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  sneak ${how}: ${String(e.stack || e).slice(0, 1200)}`); process.exit(1); });
