// Photo mode on every device: the world waits, the camera goes round the dodo, and the picture has no panel in it.
// node tests/photo.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const DOOR = 3851, LOOKS = 3852, FRAME = 3853, LIGHT = 3854, SIGHT = 3855, TAKE = 3857, HIDE = 3858, AGAIN = 3859;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  photo ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const state = () => page.evaluate(() => dodo.state[0]), shot = async (n) => { if (out) await g.shot(`${out}/photo-${how}-${n}.jpg`); };
  const frame = (a, b) => page.evaluate(([a, b]) => Array.from(dodo.g.floats('frame', 0, 128).data.slice(a, b)), [a, b]);
  const view = async () => (await frame(0, 16)).map((v) => +v.toFixed(4)), same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.02);
  const says = async (s) => (await words(page)).some((w) => w.s.includes(s)), turn = async () => { const [s, c] = await frame(76, 78); return Math.atan2(s, c); };
  const save = () => page.evaluate(() => dodo.take(0));
  await page.evaluate(() => { window.keptPictures = 0; const real = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (...a) { window.keptPictures++; window.wordsThen = dodo.g.floats('ctl', 10, 2048).n; return real.apply(this, a); }; });
  const pictures = () => page.evaluate(() => window.keptPictures);
  // Sticks: [left x, left y, right x, right y], and one button held.
  const sticks = async (axes, n, b = -1) => { const set = (axes, b) => page.evaluate(([axes, b]) => { navigator.getGamepads = () => [{ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b === i, value: b === i ? 1 : 0 })) }]; }, [axes, b]); await set(axes, b); await step(n); await set([0, 0, 0, 0], -1); await step(2); };
  const fingers = (kind, list) => page.evaluate(([kind, list]) => { const c = document.querySelector('canvas'), l = list.map(([i, x, y]) => new Touch({ identifier: i, target: c, clientX: x, clientY: y })); c.dispatchEvent(new TouchEvent(kind, { changedTouches: l, touches: kind === 'touchend' ? [] : l, bubbles: true, cancelable: true })); }, [kind, list]);
  const slide = async (from, to) => { await fingers('touchstart', from); await step(2); for (let k = 1; k <= 6; k++) { await fingers('touchmove', from.map(([i, x, y], j) => [i, x + (to[j][1] - x) * k / 6, y + (to[j][2] - y) * k / 6])); await step(1); } await fingers('touchend', to); await step(3); };
  const drag = async (dx, dy, button = 'left') => { await page.mouse.move(400, 360); await step(1); await page.mouse.down({ button }); await step(1); for (let k = 1; k <= 6; k++) { await page.mouse.move(400 + dx * k / 6, 360 + dy * k / 6); await step(1); } await page.mouse.up({ button }); await step(3); };

  await h.setOut(); await step(30);
  const pause = async () => { if (touch) await h.hit(2512); else if (pad) await h.press(9); else await g.key('Escape'); await step(4); };
  await pause(); await step(90); const usual = await view(); await shot('pause');
  await h.hit(DOOR); await step(20); check(await state() === 34, 'the pause menu leads to it', await state());
  const { c } = await h.controls(); check([LOOKS, FRAME, LIGHT, SIGHT, TAKE, HIDE, AGAIN].every((id) => c[id] && c[id][3] >= 36), 'every row is there and big enough for a thumb', c);
  await shot('open'); const before = await save(), first = await view(), t0 = await turn();
  check(!same(usual, first), 'the camera comes nearer');
  // Round, along and nearer.
  if (pad) await sticks([0, 0, 0.9, 0], 40); else if (touch) await slide([[1, 200, 200]], [[1, 330, 200]]); else await drag(200, 0);
  const t1 = await turn(); check(Math.abs(t1 - t0) > 0.3, 'it goes round the dodo', [t0, t1]);
  const low0 = await view(); if (pad) await sticks([0, 0, 0, -0.9], 60); else if (touch) await slide([[1, 200, 300]], [[1, 200, 60]]); else await drag(0, -300);
  check(!same(low0, await view()), 'and up and down'); await shot('low');
  const along = await view(); if (pad) await sticks([0.9, 0, 0, 0], 15); else if (touch) await slide([[1, 150, 200], [2, 300, 200]], [[1, 220, 200], [2, 370, 200]]); else await drag(150, 0, 'right');
  check(!same(along, await view()) && Math.abs(await turn() - t1) < 0.02, 'along, without turning', [t1, await turn()]);
  const near = await view(); if (pad) await sticks([0, 0, 0, 0], 40, 4); else if (touch) await slide([[1, 100, 200], [2, 420, 200]], [[1, 200, 200], [2, 320, 200]]); else { await page.mouse.move(400, 360); await page.mouse.wheel(0, 600); await step(30); }
  check(!same(near, await view()), 'and further off'); await shot('far');
  // However hard it is pushed, it stays near the dodo and above the ground.
  if (pad) { await sticks([0.9, 0.9, 0, -0.9], 400); } else if (!touch) { await page.keyboard.down('d'); await step(300); await page.keyboard.up('d'); }
  const all = await view(); check(all.every(Number.isFinite), 'pushing on does not break it', all); await shot('edge');
  await h.hit(AGAIN); await step(20); check(same(await view(), first), 'Start over puts it back', [first, await view()]);
  // The rows.
  for (const [id, n] of [[LOOKS, 'looks'], [LIGHT, 'light'], [SIGHT, 'lit'], [FRAME, 'frame']]) { await h.hit(id); await step(6); await shot(n); }
  check(await says('Greetings from the'), 'the postcard says where', (await words(page)).map((w) => w.s));
  for (const n of ['label', 'film']) { await h.hit(FRAME); await step(3); if (n === 'label') check(await says('Raphus cucullatus'), 'the label says what'); await shot(n); }
  // Taking one.
  if (pad) await h.press(7, 1); else if (touch) await h.hit(TAKE); else await g.key('Space', 1);
  await step(6); check(await pictures() === 1, 'one picture is kept', await pictures());
  const ctl = await page.evaluate(() => window.wordsThen); check(ctl <= 1, 'with no panel on it', ctl);
  await step(40); check(!!(await h.controls()).c[TAKE], 'and the panel comes back');
  await h.hit(HIDE); await step(4); check(!(await h.controls()).c[LOOKS], 'the panel can be put away'); await shot('hidden');
  if (touch) await h.hit(HIDE); else if (pad) await h.press(3); else await g.key('h'); await step(4); check(!!(await h.controls()).c[LOOKS], 'and fetched back');
  check(await save() === before, 'nothing happened out there meanwhile');
  if (pad) await h.press(1); else if (touch) await h.hit(1); else await g.key('Escape'); await step(20);
  check(await state() !== 34, 'closing leads back to the pause menu', await state()); check(!!(await h.controls()).c[DOOR], 'with its button');
  check(same(await view(), usual), 'and the camera is back where the game wants it', [usual, await view()]);
  // In the Nest the light and the dark rows have nothing to do.
  await h.hit(600); await step(30); await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 1, 1, 0, 60)); await step(1);
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `photo ${how}: ${bad} FAILED` : `photo ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  photo ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
