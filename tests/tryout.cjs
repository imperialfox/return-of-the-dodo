// Robots try a draft out, on every device: something is put down, a dozen go, the bar moves, each leaves a line, and the panel says how the draft compares.
// node tests/tryout.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright'), { open, hands, words, fake } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const STAMPS = 4156, ROW = 4174, ROBOTS = 4200, SEND = 4192;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  tryout ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 700)}`); if (!ok) bad++; };

(async () => {
  const size = touch ? { width: 874, height: 402 } : { width: 1280, height: 720 };
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }); await ctx.addInitScript(fake, 'owner');
  const g = await open({ browser, ctx }), h = hands(g, how, () => false), { page, step } = g;
  const shot = async (n) => { if (out) await g.shot(`${out}/tryout-${how}-${n}.jpg`); }, says = async () => (await words(page)).map((w) => w.s);
  await h.setOut(); await step(20);
  if (pad) await h.press(9); else if (touch) await h.hit(2512); await step(4); await g.key('/'); await step(3);
  await page.evaluate(() => { const q = document.getElementById('ask'); q.value = '/dev build coast'; q.dispatchEvent(new Event('input')); }); await step(2); await g.key('Enter'); await step(25);
  if (pad) await page.evaluate(() => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; }), await step(2);
  // The checkpoint, in the middle of the picture.
  if (pad) await h.press(13); else await h.hit(STAMPS); await step(4); await h.hit(ROW); await step(4);
  if (pad) await h.press(0); else if (touch) await page.touchscreen.tap(size.width * 0.5, size.height * 0.6); else { await page.mouse.move(size.width * 0.5, size.height * 0.6); await step(1); await page.mouse.click(size.width * 0.5, size.height * 0.6); } await step(4);
  if (pad) { await h.press(1); await step(2); await h.press(2); await step(3); } else if (!touch) { await g.key('Escape'); await step(2); }
  if (how === 'mouse') await g.key('Digit8'); else await h.hit(ROBOTS); await step(4); await shot('before');
  check((await says()).includes('Send 12 robots'), 'the panel', await says()); await h.hit(SEND); await step(20);
  let s = await says(); check(s.some((q) => /^Robot 1 of 12 is out/.test(q)), 'the first is out', s);
  const from = Date.now(); let n = 0, half = false; while ((await says()).includes('That is enough') && n++ < 400) { await step(20); if (!half && (await says()).some((q) => /^Robot [5-9] of 12/.test(q))) { half = true; await shot('halfway'); } }
  s = await says(); console.log(`${n * 20} pictures, ${((Date.now() - from) / 1000).toFixed(0)} s`);
  check(s.includes('Send 12 more') && s.some((q) => /of 12 came home, \d+ on the map as it is/.test(q)), 'how they did', s);
  check(s.some((q) => /^(Harder|Easier|Perhaps|About)/.test(q)), 'and what it means', s); check(touch || s.some((q) => /^Robot 12, your draft: /.test(q)), 'with a line for each', s); await shot('after');
  check(g.errors.length === 0, 'no errors', g.errors);
  console.log(`tryout ${how}: ${bad ? bad + ' FAILED' : 'all passed'}`); await browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  tryout ${how}: ${e.stack}`); process.exit(1); });
