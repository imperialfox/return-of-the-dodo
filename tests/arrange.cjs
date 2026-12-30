// The Nest's edit mode, on every device: something is moved and turned on squares and freely, what cannot be is refused, and every room can be stood in.
// node tests/arrange.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const DONE = 4210, WAY = 4211, TURN = 4212, UNDO = 4213, AFRESH = 4214, ROOM = 4215, WALLS = 4216, OPEN = 4217, EDIT = 38, EARTH = 24;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  arrange ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };

(async () => {
  const size = touch ? { width: 874, height: 402 } : { width: 1400, height: 840 }, W = size.width, H = size.height;
  const g = await open({ url: `http://localhost:${process.env.PORT || 8099}/dist/index.html?still&brief&seed=5#try-home-edit`, size, touch, dpr: touch ? 2 : 1 }), h = hands(g, how, () => false), { page, step } = g;
  const shot = async (n) => { if (out) await g.shot(`${out}/arrange-${how}-${n}.jpg`); }, st = (i) => page.evaluate((i) => dodo.state[i], i), says = async () => (await words(page)).map((w) => w.s);
  await step(20); if (pad) await h.press(6);
  check(await st(0) === EDIT, 'the try opens in it', await st(0));
  const on = async (id) => !!(await h.controls()).c[id];
  // Where a place in the room is on the screen, and back at it: the camera hangs still, so a picture's own numbers say it.
  const spot = async (x, y, z) => { await g.shot(`/tmp/arrange-${how}.jpg`); return page.evaluate(([x, y, z, W, H]) => { const f = dodo.g.floats('frame', 0, 100).data, m = Array.from(f.slice(0, 16)), c = [0, 1, 2, 3].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]); return [(c[0] / c[3] * 0.5 + 0.5) * W, (0.5 - c[1] / c[3] * 0.5) * H]; }, [x, y, z, W, H]); };
  const stick = (x, y) => page.evaluate(([x, y]) => { navigator.getGamepads = () => [{ connected: true, id: 'test', mapping: 'standard', axes: [x, y, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; }, [x, y]);
  const drag = async (a, b, mid) => {
    if (touch) { const c = await page.context().newCDPSession(page), t = (type, p) => c.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1], id: 1 }] : [] }); await t('touchStart', a); await step(2); for (let i = 1; i <= 6; i++) { await t('touchMove', [a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6]); await step(2); } if (mid) await mid(); await t('touchEnd'); await step(4); return; }
    await page.mouse.move(...a); await step(2); await page.mouse.down(); await step(2); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 3 }); await step(2); await page.mouse.move(...b); await step(3); if (mid) await mid(); await page.mouse.up(); await step(4);
  };
  if (pad) {
    // The stick moves a ring; A lifts whatever is under it and puts it down.
    check((await says()).some((s) => /^A picks up/.test(s)), 'it says what the buttons do', await says());
    const n = await st(EARTH); await stick(-1, -0.1); await step(15); await stick(0, 0); await step(2);
    check((await says()).includes('The table'), 'the ring finds the table', await says());
    await h.press(0); await stick(0, -1); await step(10); await stick(0, 0); await step(2); await shot('lifted'); check((await says()).some((s) => /^A puts it down/.test(s)), 'A lifts it', await says());
    await h.press(2); await h.press(0); await step(3); check(await st(EARTH) === n + 1, 'and puts it down', await st(EARTH)); await h.press(14); await step(2);
    await h.press(12); await step(3); check((await says()).includes('Room: Burrow'), 'up on the cross changes the room', await says());
    await h.press(14); await step(3); check((await says()).includes('Room: Box'), 'and left takes it back', await says());
    await h.press(3); await step(3); check((await says()).includes('Placing: free'), 'Y changes how things are placed', await says());
    check(await st(EARTH) > n, 'the floor is laid again', await st(EARTH)); await shot('pad');
    await h.press(1); await step(4); check(await st(0) === 0, 'B leaves it', await st(0)); await h.press(3); await step(4); check(await st(0) === EDIT, 'and Y goes back in', await st(0));
  } else {
    const chest = await spot(-6.6, 0.5, -4.9), open1 = await spot(0.5, 0.5, -1.0), open2 = await spot(-5.0, 0.5, -2.2);
    check(!await on(UNDO), 'nothing to undo yet'); await shot('box');
    await drag(chest, open1, async () => { check((await says()).includes('The stash'), 'it says what is carried', await says()); await shot('carried'); });
    check(await on(UNDO), 'the stash is moved on squares'); const n = await st(EARTH);
    await h.hit(TURN); await step(3); check(await st(EARTH) === n + 1, 'and turned', [n, await st(EARTH)]); await shot('squares');
    await h.hit(WAY); await step(3); check((await says()).includes('Placing: free'), 'free placing', await says());
    await drag(await spot(0.5, 0.4, -1.0), open2); check(await st(EARTH) === n + 2, 'the stash is moved freely', await st(EARTH));
    await h.hit(TURN); await step(3); await shot('free'); check(await st(EARTH) === n + 3, 'and turned a little', await st(EARTH));
    // Over the hatch, and into the ship.
    await drag(await spot(-2.6, 0.5, 0.4), await spot(-0.6, 0.5, 4.6)); check(await st(EARTH) === n + 3 && (await says()).some((s) => /hatch|standing there/.test(s)), 'nothing goes over the hatch', await says());
    await drag(await spot(-2.6, 0.5, 0.4), await spot(6.2, 0.5, 3.9)); check(await st(EARTH) === n + 3 && (await says()).some((s) => /standing there/.test(s)), 'nor into the ship', await says());
    for (let i = 0; i < 4; i++) { await h.hit(UNDO); await step(2); } check(!await on(UNDO), 'four steps back, and it is as it was');
    for (const name of ['Burrow', 'Hollows', 'Horseshoe', 'Box']) { await h.hit(ROOM); await step(4); check((await says()).includes(`Room: ${name}`), `the ${name}`, await says()); await shot(name); }
    await h.hit(ROOM); await step(2); await h.hit(WALLS); await step(4); check((await says()).includes('Walls: hut'), 'the same as a hut', await says()); await shot('hut');
    await h.hit(DONE); await step(8); check(await st(0) === 0, 'done, and the dodo walks about in it', await st(0)); await shot('done');
    await h.hit(OPEN); await step(4); check(await st(0) === EDIT, 'and back into it', await st(0));
  }
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `arrange ${how}: ${bad} FAILED` : `arrange ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  arrange ${how}: ${String(e.stack || e).slice(0, 700)}`); process.exit(1); });
