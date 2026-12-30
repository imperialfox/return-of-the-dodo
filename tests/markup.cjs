// Dev mode's pencil on every device: an area, an arrow, a distance, what enemies see, where trips went, and setting a pin aside.
// node tests/markup.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright'), { open, hands, words, fake } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const LIST = 4101, KEEP = 4106, STATE = 4119, ROW = 4120, TOOL = 4140, EYES = 4144, HEAT = 4145, PLAN = 4146, BECAME = 4147, DEV = 36;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  markup ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };

(async () => {
  const size = touch ? { width: 874, height: 402 } : { width: 1280, height: 720 };
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }); await ctx.addInitScript(fake, 'owner');
  const g = await open({ browser, ctx }), h = hands(g, how), { page, step } = g;
  const state = () => page.evaluate(() => dodo.state[0]), shot = async (n) => { if (out) await g.shot(`${out}/markup-${how}-${n}.jpg`); };
  const says = async () => (await words(page)).map((w) => w.s), glass = () => page.evaluate(() => dodo.g.floats('ui', 6, 65536).n);
  const book = async () => { await step(40); await page.evaluate(() => dodo.pins.last); return (await page.evaluate(() => dodo.store.get('pins')))?.pins || []; };
  const last = async () => { const b = await book(); return b[b.length - 1]; };
  const set = (axes, b) => page.evaluate(([axes, b]) => { navigator.getGamepads = () => [{ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b === i, value: b === i ? 1 : 0 })) }]; }, [axes, b]);
  const finger = (kind, x, y) => page.evaluate(([kind, x, y]) => { const c = document.querySelector('canvas'), t = [new Touch({ identifier: 1, target: c, clientX: x, clientY: y })]; c.dispatchEvent(new TouchEvent(kind, { changedTouches: t, touches: kind === 'touchend' ? [] : t, bubbles: true, cancelable: true })); }, [kind, x, y]);
  /** Draw through these spots of the screen. A controller holds the button and flies instead, one push of the stick for each. */
  const draw = async (spots) => {
    if (pad) { await set([0, 0, 0, 0], 0); await step(2); for (const [x, y] of spots) { await set([x, y, 0, 0], 0); await step(16); } await set([0, 0, 0, 0], 0); await step(1); await set([0, 0, 0, 0], -1); await step(3); return; }
    const put = async (kind, x, y) => { if (touch) await finger({ down: 'touchstart', move: 'touchmove', up: 'touchend' }[kind], x, y); else if (kind === 'move') await page.mouse.move(x, y); else await page.mouse[kind](); };
    let [x, y] = spots[0]; if (!touch) { await page.mouse.move(x, y); await step(1); } await put('down', x, y); await step(1);
    for (const [u, v] of spots.slice(1)) { for (let k = 1; k <= 5; k++) { await put('move', x + (u - x) * k / 5, y + (v - y) * k / 5); await step(1); } [x, y] = [u, v]; }
    await put('up', x, y); await step(4);
  };
  const tool = async (n) => { if (pad) { await h.press(2); } else if (touch) await h.hit(TOOL + n); else await g.key(`Digit${n + 1}`); await step(2); };

  await h.setOut(); await step(60);
  // Some walking first, so that there is something to show.
  if (pad) { await set([0.7, 0.7, 0, 0], -1); await step(90); await set([0, 0, 0, 0], -1); } else if (!touch) { await page.keyboard.down('s'); await step(90); await page.keyboard.up('s'); }
  if (pad) await h.press(9); else if (touch) await h.hit(2512); await step(4); await g.key('/'); await step(3);
  await page.evaluate(() => { const q = document.getElementById('ask'); q.value = '/dev'; q.dispatchEvent(new Event('input')); }); await step(2); await g.key('Enter'); await step(25);
  if (pad) await set([0, 0, 0, 0], -1), await step(2);
  check(await state() === DEV, 'dev mode is open', await state());
  const { width: W, height: H } = size, at = (x, y) => [W * x, H * y];

  await tool(1); await draw(pad ? [[1, 0], [0, 1], [-1, 0], [0, -0.6]] : [at(0.35, 0.4), at(0.6, 0.35), at(0.65, 0.7), at(0.4, 0.75), at(0.34, 0.5)]);
  let p = await last(); check(p?.shape === 1 && p.pts.length >= 6 && /^Area of \d+ square metres/.test(p.what) && /^area: /.test(p.kind), 'an area, with what stands in it', p); await shot('area');
  await h.hit(KEEP); await step(3);
  await tool(2); await draw(pad ? [[0.8, 0]] : [at(0.4, 0.6), at(0.6, 0.45)]);
  p = await last(); check(p?.shape === 2 && p.pts.length === 4 && /^Arrow from .+ to .+/.test(p.what), 'an arrow, from what to what', p); await h.hit(KEEP); await step(3);
  await tool(3); await draw(pad ? [[0, 0.9]] : [at(0.7, 0.35), at(0.75, 0.75)]);
  p = await last(); check(p?.shape === 3 && /^[\d.]+ m, /.test(p.what), 'a distance in metres', p); await shot('distance'); await h.hit(KEEP); await step(4);
  check((await book()).length === 3, 'all three are kept without a word', (await book()).length); check((await says()).some((s) => /^[\d.]+ m$/.test(s)), 'and the distance is written on the ground', await says()); await shot('all');

  const n0 = await glass(); if (pad) await h.press(12); else if (touch) await h.hit(EYES); else await g.key('Digit5'); await step(3); await shot('eyes'); check(await glass() >= n0, 'enemy eyes can be switched on');
  if (pad) await h.press(13); else if (touch) await h.hit(HEAT); else await g.key('Digit6'); await step(3); await shot('walked');
  check((await says()).some((s) => /\d+ min, 1 trip/.test(s)), 'where trips went', await says());
  const kept = async () => page.evaluate(() => dodo.store.get('heat')); await page.evaluate(() => dodo.frame(1 / 60, true)); await step(2); await page.evaluate(() => dodo.pins.last);
  check((await kept())?.grounds?.length === 1, 'and it is written down', await kept());
  for (let i = 0; i < 3; i++) { if (pad) await h.press(13); else if (touch) await h.hit(HEAT); else await g.key('Digit6'); await step(2); } await shot('falls'); check((await says()).some((s) => /ended here/.test(s)), 'and where they ended', await says());

  // Set the newest aside: it leaves the picture and stays in the list.
  if (pad) await h.press(3); else await h.hit(LIST); await step(3); await h.hit(ROW); await step(4); await shot('old'); await h.hit(BECAME); if ((await last()).state !== 3) await h.hit(BECAME); await step(3); check((await last()).state === 3, 'a pin can be set aside', await last());
  await h.hit(KEEP); await step(3); check(!(await says()).some((s) => /^[\d.]+ m$/.test(s)), 'and leaves the picture', await says());
  if (pad) await h.press(3); else await h.hit(LIST); await step(3); for (let i = 0; i < 3; i++) await h.hit(STATE); await step(3); check((await says()).some((s) => /^3\. /.test(s)), 'but not the list', await says()); await shot('aside');
  check(g.errors.length === 0, 'no errors', g.errors); await browser.close();
  console.log(bad ? `markup ${how}: ${bad} FAILED` : `markup ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  markup ${how}: ${String(e.stack || e).slice(0, 700)}`); process.exit(1); });
