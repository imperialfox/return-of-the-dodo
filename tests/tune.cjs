// The tuning area on every device: the sliders beside the game, that turning one is not also a shot, that looks go with the player and the rules do not, and copying it all.
// node tests/tune.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad', mouse = !touch && !pad;
const DOOR = 4005, TAB = 4010, HIDE = 4015, COPY = 4016, PAGE = 4017, ALL = 4018, MORE = 4019, ROW = 4020, CURVE = 24, HIP = 20, LINE = 2, RING = 60, GLOW = 64, WIDE = 40, DEPTH = 28, LANDS = 32;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  tune ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  const base = `http://localhost:${process.env.PORT || 8099}/dist/index.html?still&brief&seed=5#try-gun-tuning`;
  const g = await open({ url: base, ...(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}) }), { page, step } = g, h = hands(g, how, (id) => id >= ROW && id < 4100);
  const feel = () => page.evaluate(() => { const f = JSON.parse(dodo.take(1)).feel, o = {}; for (let i = 0; i < f.length; i += 2) o[f[i]] = f[i + 1]; return o; }), state = () => page.evaluate(() => dodo.state[0]);
  const shot = async (n) => { if (out) await g.shot(`${out}/tune-${how}-${n}.jpg`); }, said = async (s) => (await words(page)).map((w) => w.s).join(' | ').includes(s);
  const load = () => page.evaluate(() => JSON.parse(dodo.take(4)).worn[0].load), spare = async () => { const { c } = await h.controls(); return Object.entries(c).filter(([id, q]) => +id >= 4000 && +id < 4100 && (q[3] < 25 || q[2] < 30)).map(([id, q]) => [id, q]); };
  await step(20); if (touch) await g.tap(5, 5);
  check(await state() === 0 && await said('The tuning area'), 'the address opens it', (await words(page)).map((w) => w.s));
  if (!mouse) { if (touch) await h.hit(2512); else await h.press(9); await step(4); await h.hit(DOOR); await step(4); check(await state() === 37, 'the pause menu leads to the sliders', await state()); }
  await shot('crosshair');
  for (let i = 0; i < 5; i++) { await h.hit(TAB + i); await step(3); check((await spare()).length === 0, `page ${i + 1} is all there and big enough to press`, await spare()); await shot(`page${i + 1}`); }
  if (mouse) {
    // A press on a slider is not a shot, not even when it is dragged off the panel, and neither is the turn of the wheel there.
    await h.hit(TAB); await step(2); const before = await load(), q = (await h.controls()).c[ROW + LINE], y = q[1] + q[3] / 2;
    await page.mouse.move(q[0] + q[2] * 0.5, y); await step(1); await page.mouse.down(); await step(3); await page.mouse.move(q[0] + q[2] * 0.7, y); await step(5); const far = (await feel())[LINE]; await page.mouse.move(200, 400); await step(10); await page.mouse.up(); await step(5);
    check(far > 20 && await load() === before, 'a slider is dragged and nothing is fired', [far, before, await load()]); check((await feel())[LINE] === 0, 'and it follows the mouse to its end', await feel());
    await page.mouse.move(560, 330); await step(5); await page.mouse.down(); await step(30); await page.mouse.up(); await step(3); check(await load() < before, 'away from it the gun fires as ever', await load()); await shot('firing');
    await g.key('r'); await step(40); await shot('reload'); await step(150);
    // Aimed too short a shot comes down before it gets there. The mouse goes a share of the way from the dodo to the target ten metres off, along the ground.
    const probe = () => page.evaluate(() => Array.from(dodo.g.floats('probe', 9, 1024).data.slice(0, 80)));
    const shoot = async (share) => {
      await page.mouse.down({ button: 'right' }); // Taking aim moves the picture, so it comes first.
      let bend = 0; // What the picture's depth puts it out by, taken off again.
      for (let k = 0; k < 14; k++) {
        const v = await probe(), p = [0, 1, 4].map((n) => v.slice(12 + n * 6, 18 + n * 6)).map((q) => [q[0], q[1], (q[4] + 1) * 640, (1 - q[5]) * 360]), [a, b, c] = p;
        const yaw = Math.atan2(b[0] - v[0], b[1] - v[1]), far = Math.hypot(b[0] - v[0], b[1] - v[1]) * share; if (k > 3) bend += Math.atan2(Math.sin(yaw - v[3]), Math.cos(yaw - v[3])) * 0.8;
        const x = v[0] + Math.sin(yaw + bend) * far, z = v[1] + Math.cos(yaw + bend) * far, det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        const i = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / det, j = ((b[0] - a[0]) * (z - a[1]) - (x - a[0]) * (b[1] - a[1])) / det;
        await page.mouse.move(a[2] + (b[2] - a[2]) * i + (c[2] - a[2]) * j, a[3] + (b[3] - a[3]) * i + (c[3] - a[3]) * j); await step(12);
      }
      let low = 999; await page.mouse.down(); await step(1); await page.mouse.up();
      for (let k = 0; k < 24; k++) { await step(1); low = Math.min(low, (await probe())[20]); if (k === 8) await shot(`aimed${share * 100}`); }
      await page.mouse.up({ button: 'right' }); await step(120); return low;
    };
    const whole = (await probe())[20], hits = []; for (const q of [1, 0.6, 1.25]) hits.push(await shoot(q) < whole);
    check(hits.join() === 'true,false,true', 'aimed at it or beyond it hits, aimed short of it misses', hits);
    await page.evaluate((D) => { const s = JSON.parse(dodo.take(1)); s.feel.push(D, 0); dodo.give(1, JSON.stringify(s)); }, DEPTH); await step(3); check(await shoot(0.6) < whole, 'with distance switched off it hits as before');
    await page.evaluate(([D, L]) => { const s = JSON.parse(dodo.take(1)); s.feel = s.feel.slice(0, -2).concat([L, 1]); dodo.give(1, JSON.stringify(s)); }, [DEPTH, LANDS]); await step(3); await h.hit(TAB + 2); await step(3); await shoot(0.8); await shot('distance');
    await h.hit(HIDE); await step(2); check(!(await h.controls()).c[TAB], 'it can be put away'); await h.hit(HIDE); await step(2); check((await h.controls()).c[TAB], 'and fetched');
  } else {
    await h.hit(TAB + 4); await step(2); if (pad) { await h.hit(ROW + RING); await h.press(15); await h.press(15); } else await h.hit(ROW + RING); await step(3);
    check((await feel())[RING] !== undefined, 'a slider is turned', await feel());
  }
  // The switch, and a page put back while the others keep theirs.
  await h.hit(TAB + 4); await step(2); if (!(await h.controls()).c[ROW + GLOW]) { await h.hit(MORE); await step(2); } await h.hit(ROW + GLOW); await step(2); check((await feel())[GLOW] === 1, 'the glow is switched on', await feel()); await shot('glow');
  await page.evaluate(([H, C, W]) => { const s = JSON.parse(dodo.take(1)); s.feel.push(H, 200, C, 150, W, 300); dodo.give(1, JSON.stringify(s)); }, [HIP, CURVE, WIDE]); await step(3);
  await h.hit(PAGE); await step(2); const f = await feel(); check(f[GLOW] === undefined && f[HIP] === 200 && f[CURVE] === 150 && f[WIDE] === 300, 'resetting a page leaves the others', f);
  await h.hit(TAB + 1); await step(3); await shot('growth');
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copied = t; } }, configurable: true }); });
  await h.hit(COPY); await step(8); const text = await page.evaluate(() => window.copied || ''); check(/^Gun tuning\nCrosshair: /.test(text) && text.includes('Growth after that 150% (was 60)') && text.includes('Spread, from the hip 200% (was 100)') && text.includes('Glow off'), 'everything can be copied in words', text);
  // Written down, by itself: the store has it.
  await page.waitForTimeout(300); const kept = await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('return-of-the-dodo', 1); r.onsuccess = () => { const q = r.result.transaction('text').objectStore('text').get('settings'); q.onsuccess = () => ok(q.result); }; }));
  check(JSON.stringify(kept || '').includes('feel'), 'the numbers are kept', kept);
  await h.hit(ALL); await step(1); check(Object.keys(await feel()).length > 0, 'resetting everything asks first'); await h.hit(ALL); await step(2); check(Object.keys(await feel()).length === 0, 'and does it', await feel());
  if (!mouse) { await h.hit(1); await step(4); check(await state() === 0, 'closing goes back to the game', await state()); }
  // Settings from before, and nonsense in them.
  await page.evaluate(() => { const s = JSON.parse(dodo.take(1)); s.feel = [2, 9000, 77, 4, 60, 40, 5]; dodo.give(1, JSON.stringify(s)); }); await step(2); check(JSON.stringify(await feel()) === '{"60":40}', 'only what a slider can say is taken from the settings', await feel());
  await page.evaluate(() => { const s = JSON.parse(dodo.take(1)); delete s.feel; s.music = 0.25; dodo.give(1, JSON.stringify(s)); }); await step(2); check(await page.evaluate(() => JSON.parse(dodo.take(1)).music) === 0.25, 'settings from before it load');
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `tune ${how}: ${bad} FAILED` : `tune ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  tune ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
