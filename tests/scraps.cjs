// Short writing during trips, by real browser events: a note on a wall, what a clerk mumbles, and neither of them in a fight.
// node tests/scraps.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  scraps ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  const g = await open({ url: `http://localhost:${process.env.PORT || 8099}/dist/index.html?still&brief&seed=5#try-writing`, ...(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}) }), { page, step } = g;
  const text = async () => (await words(page)).map((w) => w.s).join(' '), shot = async (n) => { if (out) await g.shot(`${out}/scraps-${how}-${n}.jpg`); };
  const warp = async (x, z, n = 40) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]); await step(n); };
  const con = (axes, down = []) => page.evaluate(([axes, down]) => { navigator.getGamepads = () => [{ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })) }]; }, [axes, down]);
  if (pad) { await con([0.3, 0, 0, 0]); await step(2); await con([0, 0, 0, 0]); } if (touch) await g.tap(5, 5);
  await step(60);
  const NOTE = /Fish soup|Do not feed the clerks/;
  check(NOTE.test(await text()), 'standing before a note is enough to read it', await text()); await shot('note');
  const [dx, dy] = await g.way(0, 1), at = () => page.evaluate(() => dodo.g.floats('probe', 9, 256).data[1]), z0 = await at();
  if (pad) { await con([dx, dy, 0, 0]); await step(80); await con([0, 0, 0, 0]); } else if (touch) {
    const cdp = await page.context().newCDPSession(page), send = (type, x, y = 300) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }] });
    await send('touchStart', 150); await step(2); for (let i = 1; i <= 6; i++) { await send('touchMove', 150 + dx * i * 9, 300 + dy * i * 9); await step(1); } await step(80); await send('touchEnd');
  } else await g.stride(0, 1, 80);
  await step(20); check(await at() > z0 + 1.5, 'and the dodo can walk while it is up', [z0, await at()]); check(!NOTE.test(await text()), 'and it goes when the dodo does', await text());
  // Beside a clerk, who takes no notice.
  await warp(11, 32.6, 5); let said = '';
  for (let i = 0; i < 60 && !said; i++) { await step(15); const t = await text(); said = (/Forty sacks|sea air|Tuesday|My cousin|empty|boat home|extinct|this much sugar|in the cane|a captain|the shade|a chair|the mill up|nice island|had a wood|I stand here|smells of feathers|say rain|bent another|I guard/.exec(t) || [''])[0]; }
  check(said, 'staff with nothing to do talk to themselves', await text()); await step(20); await shot('clerk');
  check(!g.errors.length, 'no errors on the page', g.errors);
  await g.browser.close(); console.log(bad ? `scraps: ${bad} FAILED` : 'scraps: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.stack); process.exit(1); });
