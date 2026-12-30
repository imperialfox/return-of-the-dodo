// The piano in the Nest, with Griff at the low end: every press of the button is the next note of Swan Lake.
// node tests/encore.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, words, line, has } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  encore ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
(async () => {
  const W = touch ? 874 : 1280, H = touch ? 402 : 720;
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : { dpr: 2 }), { page, step } = g;
  await page.goto('about:blank'); await page.goto(`http://localhost:${process.env.PORT || 8099}/dist/index.html?still&unrehearsed&brief&seed=5#try-home-piano`);
  await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 });
  await page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); window.heard = []; d.sound.tick = (v, n) => { for (let i = 0; i + 8 < n; i += 9) heard.push([v[i], v[i + 3], v[i + 4]]); }; });
  const says = async (s) => has((await words(page)).map((w) => w.s).join(' | '), s), all = async () => (await words(page)).map((w) => w.s);
  const heard = async () => (await page.evaluate(() => { const h = window.heard; window.heard = []; return h; })).filter((q) => q[0] === 78 || q[0] === 0);
  const cdp = touch ? await page.context().newCDPSession(page) : null, fingers = new Map();
  const put = async (id, p) => { const fresh = !fingers.has(id); if (p) fingers.set(id, p); else fingers.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: p ? (fresh ? 'touchStart' : 'touchMove') : fingers.size ? 'touchMove' : 'touchEnd', touchPoints: [...fingers].map(([id, [x, y]]) => ({ id, x, y })) }); await step(1); };
  const con = { b: [], a: [0, 0, 0, 0] }, wire = async () => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [con.b, con.a]); await step(1); };
  const hand = [W - 222, H - 121];
  const act = async (on) => { if (pad) { con.b = on ? [...con.b, 0] : con.b.filter((b) => b !== 0); await wire(); } else if (touch) await put(1, on ? hand : null); else { await page.keyboard[on ? 'down' : 'up']('f'); await step(1); } };
  // The jetty lies a little above straight left on the screen, between two of the keys.
  await step(10);
  const press = async () => { await act(true); await step(3); await act(false); await step(17); };
  const notes = async () => (await heard()).filter((q) => q[0] === 78).map((q) => q[1]);
  check(await says('Play the piano') && await says('Is it fun to play?'), 'the keys are offered', await all()); await g.shot(`${out}/encore_${how}_before.jpg`);
  await notes(); for (let i = 0; i < 3; i++) await press();
  const two = await notes(); check([78, 71, 73].every((n) => two.includes(n)) && two.filter((n) => n < 60).length === 3, 'each press is the next note, with Griff under it', two);
  await act(true); await step(3); await act(false); await step(4); await g.shot(`${out}/encore_${how}.jpg`); await step(13);
  for (let i = 4; i < 21; i++) await press();
  check(await says(line('piano.swan-lake')), 'and the last of them is noticed', await all());
  await step(60 * 7); await notes(); await press(); check((await notes())[0] === 78, 'after a rest it begins again');
  if (g.errors.length) check(false, 'no errors on the page', g.errors);
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
