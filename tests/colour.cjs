// The colour panel on every device: nodes switched, turned, moved, added and taken away, the line that compares, and that the picture on the glass follows.
// node tests/colour.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const EVERYWHERE = 3903, HERE = 3904, DOOR = 3900, GRADED = 3901, GRAINED = 3902, WHOLE = 3905, AB = 3906, COPY = 3907, START = 3908, CLEAR = 3909, ADD = 3910, NODE_ON = 3911, EARLIER = 3912, REMOVE = 3915, STRENGTH = 3916, DIAL = 3920, CHIP = 3930, NODE = 3940, SWITCH = 3950, KIND = 3960, FILM = 3939;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  colour ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how, (id) => id >= STRENGTH && id < CHIP);
  const settings = () => page.evaluate(() => JSON.parse(dodo.take(1))), state = () => page.evaluate(() => dodo.state[0]), shot = async (n) => { if (out) await g.shot(`${out}/colour-${how}-${n}.jpg`); };
  const said = async (s) => (await words(page)).some((w) => w.s.includes(s)), tint = () => page.evaluate(() => Array.from(dodo.g.floats('tint', 16, 10).data.slice(0, 10)));
  // Small, and read back: the average colour of the left and of the right of the picture, with nothing of the interface on it.
  const looks = () => page.evaluate(() => { const r = dodo.r, gl = r.gl; dodo.level = () => [0, 1]; const real = r.drawUi; r.drawUi = () => {}; dodo.realDraw(320, 180, 3); r.drawUi = real; delete dodo.level; const W = r.canvas.width, H = r.canvas.height, p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); const side = (from, to) => { const s = [0, 0, 0]; let n = 0; for (let y = 0; y < H; y += 2) for (let x = from; x < to; x += 2) { for (let c = 0; c < 3; c++) s[c] += p[(y * W + x) * 4 + c]; n++; } return s.map((v) => v / n); }; return { left: side(0, W * 0.4 | 0), right: side(W * 0.6 | 0, W), error: gl.getError() }; });
  const apart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  // Settings kept from before there was a grade.
  const old = await settings(); for (const k of ['grade', 'nodes', 'places', 'grain']) delete old[k]; old.music = 0.25;
  await page.evaluate((t) => dodo.give(1, t), JSON.stringify(old)); await step(1); const s0 = await settings();
  check(s0.music === 0.25 && s0.grade === 1 && s0.grain === 0 && s0.nodes.map((n) => n[0]).join() === '10,7,4,8,9' && s0.places.length === 5 && s0.places.every((p) => p.length > 1), 'settings from before it load, with the first grade and one for each place', [s0.nodes, s0.places]);
  // A grade somebody made for themselves before places had their own stays the only one.
  const own = await settings(); own.nodes = [[7, 1, 100, 40, 0]]; delete own.places; await page.evaluate((t) => dodo.give(1, t), JSON.stringify(own)); await step(1); const kept = await settings();
  check(JSON.stringify(kept.nodes) === '[[7,1,100,40,0]]' && kept.places.every((p) => p.length === 0), 'a grade of the player\'s own is left as it was', [kept.nodes, kept.places]); await page.evaluate((t) => dodo.give(1, t), JSON.stringify(s0)); await step(1);
  await h.setOut(); await step(40);
  const pause = async () => { if (touch) await h.hit(2512); else if (pad) await h.press(9); else await g.key('Escape'); await step(4); };
  await pause(); await h.hit(601); await step(3);
  // The switches in Settings.
  const first = await tint(); check(first[0] > 0 && first[4] > 0, 'the grade and its grain are there from the beginning', first);
  await h.hit(GRAINED); await step(2); check((await settings()).grain === 1, 'the grain can be always on'); await h.hit(GRAINED); await step(2); check((await tint())[4] === 0, 'or off'); await h.hit(GRAINED);
  await h.hit(GRADED); await step(2); check((await tint())[0] === 0 && await said('Off with the grade'), 'and so can the whole grade'); const bare = await looks(); check(!bare.error, 'and the picture is drawn without it', bare.error);
  await h.hit(GRADED); await step(2); await shot('settings');
  await h.hit(DOOR); await step(4); check(await state() === 35, 'Colour leads to the panel', await state());
  const with0 = await looks(); check(!with0.error && apart(with0.right, bare.right) > 4, 'where the picture is graded', [bare, with0]);
  const small = async (ids) => { const { c } = await h.controls(); return ids.filter((id) => !c[id] || c[id][3] < 27 || c[id][2] < 40); };
  check((await small([EVERYWHERE, HERE, WHOLE, AB, COPY, START, CLEAR, ADD, NODE_ON, ...Array.from({ length: 5 }, (_, i) => NODE + i), ...Array.from({ length: 5 }, (_, i) => SWITCH + i)])).length === 0, 'everything is there and big enough to press', (await h.controls()).c);
  await shot('open');
  // The line that compares.
  await h.hit(AB); await step(2); check(Math.abs((await tint())[9] - 0.5) < 0.01, 'the line starts in the middle', await tint());
  const cut = await looks(); check(apart(cut.left, bare.left) < 1.5 && apart(cut.right, with0.right) < 1.5, 'with the game at its left and the grade at its right', [cut, bare, with0]);
  const size = touch ? [874, 402] : [1280, 720], y = size[1] * 0.4;
  if (pad) { await page.evaluate(() => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, -1, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; }); await step(20); await page.evaluate(() => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; }); await step(2); } else if (touch) await g.tap(size[0] * 0.2, y);
  else { await page.mouse.move(size[0] * 0.5, y); await step(1); await page.mouse.down(); await step(1); for (let k = 1; k <= 5; k++) { await page.mouse.move(size[0] * (0.5 - 0.06 * k), y); await step(1); } await page.mouse.up(); await step(2); }
  const at = (await tint())[9]; check(at > 0.1 && at < 0.42, 'and slides', at); await shot('line');
  await h.hit(AB); await step(1); check((await tint())[9] < 0, 'and goes');
  // One node: off and on again, from the row and from its own panel.
  await h.hit(SWITCH); await step(2); check((await settings()).nodes[0][1] === 0 && await said('1. Film colour'), 'a switch in the row turns its node off and shows it'); check(apart((await looks()).right, with0.right) > 0.8, 'and the picture shows it', [await looks(), with0]);
  if (pad) await h.press(3); else await h.hit(NODE_ON); await step(2); check((await settings()).nodes[0][1] === 1, 'and on again');
  // The dials.
  await h.hit(NODE + 1); await step(2); check(await said('2. Fade'), 'a node is chosen');
  const fade = async () => (await settings()).nodes[1];
  if (pad) { // sideways turns the dial and never leaves it
    check((await h.controls()).focus === DIAL, 'the pad is taken to its first dial', (await h.controls()).focus);
    const v = await fade(); await h.press(15); await h.press(15); check((await fade())[3] === v[3] + 2, 'which it turns step by step', await fade()); await h.press(2); check((await fade())[3] === 0, 'and puts back', await fade());
    await h.press(5); await step(2); check(await said('3. Shadow tint') && (await h.controls()).focus === DIAL, 'the shoulder buttons go from node to node'); await h.press(4); await step(2);
  } else {
    await h.hit(DIAL); await step(2); const v = (await fade())[3]; check(v > 10 && v < 35, 'a dial goes where it is pressed', v); check(apart((await looks()).right, with0.right) > 0.4, 'and the picture with it', [v, await looks(), with0]);
    const q = (await h.controls()).c[DIAL], name = [q[0] + 20, q[1] + q[3] / 2]; await (touch ? g.tap : g.click)(...name); check((await fade())[3] === v, 'its name alone does nothing'); await (touch ? g.tap : g.click)(...name); await step(1); check((await fade())[3] === 0, 'twice puts it back', await fade());
    if (!touch) { await g.key('ArrowRight'); check((await fade())[3] === 1, 'the arrows turn what the mouse is on', await fade()); }
  }
  // The place's own nodes: other ones, turned apart from those for everywhere. Chips are another colour with the same dials.
  const before = await settings(), there = 2; await h.hit(HERE); await step(3); check(await said('Only Inland') && await said('1. Exposure') && (await small([DIAL, STRENGTH])).length === 0, 'the place has nodes of its own', (await words(page)).map((w) => w.s)); await shot('exposure');
  if (touch) { await h.hit(CHIP + 1); await step(2); check(await said('Colour density'), 'in two halves on a phone'); }
  await h.hit(NODE + 2); await step(2); await h.hit(CHIP + 5); await step(2); check(await said('3. HSL') && await said('Blues'), 'with a chip for each colour'); await shot('blues');
  await h.hit(SWITCH + 1); await step(2); const mine = await settings(); check(mine.places[there][1][1] === 0 && JSON.stringify(mine.nodes) === JSON.stringify(before.nodes) && mine.places.every((p, i) => i === there || JSON.stringify(p) === JSON.stringify(before.places[i])), 'and only that place changes', mine.places.map((p) => p.map((n) => n[1])));
  await h.hit(CLEAR); await step(1); await h.hit(CLEAR); await step(2); check((await settings()).places[there].length === 0 && (await settings()).nodes.length === 5, 'its nodes can be cleared alone', (await settings()).places[there]);
  await h.hit(EVERYWHERE); await step(3); check(await said('1. Film colour'), 'and back to the look for everywhere');
  // The chain.
  await h.hit(NODE + 2); await step(1); await h.hit(EARLIER); await step(2); check((await settings()).nodes.map((n) => n[0]).join() === '10,4,7,8,9', 'a node moves along', (await settings()).nodes.map((n) => n[0]));
  await h.hit(ADD); await step(2); check((await small([FILM, ...Array.from({ length: 10 }, (_, i) => KIND + i)])).length === 0, 'every kind can be added'); await shot('add'); await h.hit(KIND + 6); await step(2); check((await settings()).nodes.map((n) => n[0]).join() === '10,4,6,7,8,9' && await said('3. RGB mixer'), 'one more goes in after it', (await settings()).nodes.map((n) => n[0]));
  await h.hit(REMOVE); await step(2); check((await settings()).nodes.length === 5, 'and out');
  await h.hit(CLEAR); await step(1); check((await settings()).nodes[0][0] === 10, 'clearing asks first'); await h.hit(CLEAR); await step(2); check((await tint())[0] === 0, 'and leaves the game as it was', await tint());
  check(apart((await looks()).right, bare.right) < 1.5, 'on the glass too');
  await h.hit(START); await step(1); await h.hit(START); await step(2); check(JSON.stringify((await settings()).nodes) === JSON.stringify(s0.nodes), 'starting over brings back the first grade');
  await h.hit(HERE); await step(3); await h.hit(START); await step(1); await h.hit(START); await step(2); check(JSON.stringify((await settings()).places) === JSON.stringify(s0.places), 'and the place gets its own back'); await h.hit(EVERYWHERE); await step(2);
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copied = t; } }, configurable: true }); });
  await h.hit(COPY); await step(8); check(/^Whole grade: on\nEverywhere\n1\. Film colour \(on, strength 100\): Dye in the light 6.*\n[^]*\nOnly Mill\n1\. Exposure/.test(await page.evaluate(() => window.copied || '')) && await said('Copied'), 'the grade can be copied in words', await page.evaluate(() => window.copied));
  await h.hit(1); await step(4); check(await state() === 10, 'closing leads back to Settings', await state()); check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `colour ${how}: ${bad} FAILED` : `colour ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  colour ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
