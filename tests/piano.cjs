// The piano that takes two, with Griff at the other end: taken up, carried to the boat to the tune of Swan Lake, and dropped to shoot.
// node tests/piano.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, words, line, has } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  piano ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
(async () => {
  const W = touch ? 874 : 1280, H = touch ? 402 : 720;
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : { dpr: 2 }), { page, step } = g;
  await page.goto('about:blank'); await page.goto(`http://localhost:${process.env.PORT || 8099}/dist/index.html?still&unrehearsed&brief&seed=5#try-piano`);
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
  const walk = async (on) => { if (pad) { con.a = on ? [-0.87, -0.5, 0, 0] : [0, 0, 0, 0]; await wire(); } else if (touch) { if (on) { await put(2, [130, 300]); await put(2, [86, 275]); } else await put(2, null); } else { await page.keyboard[on ? 'down' : 'up']('a'); await step(1); } };
  const go = async (n) => { for (let i = 0; i < n; i += 30) { if (!touch && !pad) { await page.keyboard.down('w'); await step(20); await page.keyboard.up('w'); await step(10); } else await step(30); } };
  const shoot = async (on) => { if (pad) { con.a = [con.a[0], con.a[1], 0, on ? -1 : 0]; con.b = on ? [...con.b, 7] : con.b.filter((b) => b !== 7); await wire(); } else if (touch) { if (on) { await put(3, [780, 300]); await put(3, [780, 245]); } else await put(3, null); } else { await page.mouse[on ? 'down' : 'up'](); await step(1); } };
  await step(10);
  check(await says('Take one end of the piano'), 'the button offers an end', await all());
  await act(true); await step(4); await act(false); await step(70);
  check(await says('Put it down gently'), 'Griff takes the other end', await all());
  await walk(true); await go(150); await g.shot(`${out}/piano_${how}.jpg`);
  const tune = (await heard()).filter((q) => q[0] === 78 && q[1] > 0);
  check(tune.length >= 5 && [78, 71, 73, 74, 76].every((n, i) => tune[i][1] === n && tune[i][2] === 0), 'it plays Swan Lake as it goes', tune);
  let away = false; for (let i = 0; i < 12 && !away; i++) { await go(60); away = await says(line('piano.sold', 'piano.home')); }
  check(away, 'it leaves with the boat, and both are paid', await all()); await walk(false); await g.shot(`${out}/piano_${how}_away.jpg`);
  await step(60 * 5 + 20); check(await says('Try 2') && await says('Take one end'), 'and the try begins afresh', await all());
  await act(true); await step(4); await act(false); await step(70); await heard(); await shoot(true); await step(20); await shoot(false);
  const crash = await heard(); check(crash.some((q) => q[0] === 78 && q[1] === 0 && q[2] === 1) && crash.some((q) => q[0] === 0), 'a shot drops it, and goes off', crash);
  check(!(await says('Put it down')), 'and it is out of hand', await all()); await g.shot(`${out}/piano_${how}_drop.jpg`);
  if (g.errors.length) check(false, 'no errors on the page', g.errors);
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
