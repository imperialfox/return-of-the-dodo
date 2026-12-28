// Whole trips in a real browser, made only of real key, mouse, touch and controller events.
// Walking the length of the island is skipped by moving the dodo; everything done on arrival is played.
// node tests/raid.cjs [mouse|touch|pad]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const SCREEN = { Play: 0, Title: 1, Bag: 2, Trade: 3, Bench: 4, Board: 5, Hatch: 6, Nest: 7, Map: 8, Pause: 9, Settings: 10, Help: 11, Over: 12 };
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp';
let bad = 0;
const check = (ok, what, more = '') => { console.log(`${ok ? 'pass' : 'FAIL'}  ${what}${ok ? '' : '  ' + more}`); if (!ok) bad++; };

(async () => {
  const touch = how === 'touch';
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {});
  const { page, step } = g, W = page.viewportSize().width, H = page.viewportSize().height;
  const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = Array.from(v.data.slice(0, v.n)); const [x, z, hp, yaw, t, cash, open, burden, kills, escapes, deaths, n] = d; return { x, z, hp, yaw, t, cash, open, burden, kills, escapes, deaths, screen: dodo.state[0], phase: dodo.state[6], mobs: Array.from({ length: n }, (_, i) => { const [x, z, hp, kind, sx, sy] = d.slice(12 + i * 6, 18 + i * 6); return { x, z, hp, kind, sx, sy }; }) }; });
  const warp = async (x, z, t = 0) => { await page.evaluate(([x, z, t]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, t), [x, z, t]); await step(30); };
  // The button label's place on screen comes from the quads themselves: find a control by its text.
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const fingers = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, [x, y]]) => ({ id, x, y })) });
  const finger = { down: async (id, x, y) => { fingers.set(id, [x, y]); await send('touchStart'); await step(2); }, move: async (id, x, y) => { fingers.set(id, [x, y]); await send('touchMove'); await step(1); }, up: async (id) => { fingers.delete(id); await send('touchEnd'); await step(2); } };
  const pad = { b: new Set(), a: [0, 0, 0, 0] };
  const setPad = () => page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [[...pad.b], pad.a]);
  const press = async (i) => { pad.b.add(i); await setPad(); await step(2); pad.b.delete(i); await setPad(); await step(3); };
  // Press at a place given in shares of the window.
  const at = async (x, y) => { if (touch) { await finger.down(1, x * W, y * H); await finger.up(1); await step(3); } else await g.click(x * W, y * H); };
  const act = async () => { if (how === 'pad') await press(0); else if (touch) { const p = await page.evaluate(() => window.spotAct); await finger.down(1, ...p); await finger.up(1); } else await g.key('f'); await step(4); };
  if (touch) await page.evaluate(() => { window.spotAct = [0, 0]; });
  const shot = (n) => g.shot(`${out}/${how}_${n}.jpg`);
  module.exports = { g, read };

  await step(20);
  check((await read()).screen === SCREEN.Title, 'opens on the title');
  if (how === 'pad') { await setPad(); await step(3); await press(0); } else await at(touch ? 0.2 : 0.175, touch ? 0.57 : 0.55);
  let s = await read();
  check(s.screen === SCREEN.Play && s.phase === 0, 'New dodo starts in the Nest', JSON.stringify([s.screen, s.phase]));

  // Walk with the device.
  const from = s;
  if (how === 'pad') { pad.a = [1, 0, 0, 0]; await setPad(); await step(40); pad.a = [0, 0, 0, 0]; await setPad(); await step(5); }
  else if (touch) { await finger.down(1, 130, 300); for (let i = 1; i <= 8; i++) await finger.move(1, 130 + i * 8, 300); await step(40); await shot('stick'); await finger.up(1); }
  else { await page.keyboard.down('d'); await step(40); await page.keyboard.up('d'); }
  s = await read();
  check(s.x > from.x + 1.0, 'walks right', `${from.x} to ${s.x}`);
  if (touch) { console.log('touch act button:', JSON.stringify(await page.evaluate(() => dodo.state))); }

  module.quit = async () => { check(g.errors.length === 0, 'no page errors', g.errors.join(' | ').slice(0, 300)); await g.browser.close(); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0); };
  await module.quit();
})().catch((e) => { console.log('FAIL ', String(e.stack || e).slice(0, 700)); process.exit(1); });
