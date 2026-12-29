// A friend who is down, pulled along and shot over: the try made for it. A press helps up, holding the same button drags.
// node tests/drag.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  drag ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
(async () => {
  const W = touch ? 874 : 1280, H = touch ? 402 : 720;
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : { dpr: 2 }), { page, step } = g;
  await page.goto('about:blank'); await page.goto(`http://localhost:${process.env.PORT || 8099}/dist/index.html?still&unrehearsed&brief&seed=5#try-drag`);
  await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 });
  await page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); window.heard = []; d.sound.tick = (v, n) => { for (let i = 0; i + 8 < n; i += 9) heard.push([v[i], v[i + 3]]); }; });
  const says = async (s) => (await words(page)).map((w) => w.s).join(' | ').includes(s), all = async () => (await words(page)).map((w) => w.s);
  const heard = async (f) => (await page.evaluate(() => { const h = window.heard; window.heard = []; return h; })).filter(f).length;
  const scrape = (q) => q[0] === 71 && Math.floor(q[1] + 0.01) === 52;
  const cdp = touch ? await page.context().newCDPSession(page) : null, fingers = new Map();
  const put = async (id, p) => { const fresh = !fingers.has(id); if (p) fingers.set(id, p); else fingers.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: p ? (fresh ? 'touchStart' : 'touchMove') : fingers.size ? 'touchMove' : 'touchEnd', touchPoints: [...fingers].map(([id, [x, y]]) => ({ id, x, y })) }); await step(1); };
  const con = { b: [], a: [0, 0, 0, 0] }, wire = async () => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [con.b, con.a]); await step(1); };
  const hand = [W - 222, H - 121];
  const act = async (on) => { if (pad) { con.b = on ? [...con.b, 0] : con.b.filter((b) => b !== 0); await wire(); } else if (touch) await put(1, on ? hand : null); else { await page.keyboard[on ? 'down' : 'up']('f'); await step(1); } };
  const walk = async (on) => { if (pad) { con.a = [0, on ? 1 : 0, con.a[2], con.a[3]]; await wire(); } else if (touch) { if (on) { await put(2, [110, 300]); await put(2, [110, 350]); } else await put(2, null); } else { await page.keyboard[on ? 'down' : 'up']('s'); await step(1); } };
  const shoot = async (on) => { if (pad) { con.a = [con.a[0], con.a[1], 0, on ? -1 : 0]; con.b = on ? [...con.b, 7] : con.b.filter((b) => b !== 7); await wire(); } else if (touch) { if (on) { await put(3, [780, 300]); await put(3, [780, 245]); } else await put(3, null); } else { await page.mouse[on ? 'down' : 'up'](); await step(1); } };
  if (pad) { con.a = [0, 0, 0, -0.5]; await wire(); await step(3); con.a = [0, 0, 0, 0]; await wire(); } else if (touch) { await put(9, [437, 60]); await put(9, null); } else await page.mouse.move(W / 2, 120);
  await step(10);
  check(await says('Help Griff up. Hold to drag'), 'the button says both things it does', await all());
  await act(true); await step(24); await act(false);
  check(await says('Let go and help Griff up'), 'held, it takes hold', await all());
  await heard(() => 0); await walk(true); await step(60);
  check(await heard(scrape) >= 2, 'pulling is heard'); await g.shot(`${out}/drag_${how}.jpg`);
  await shoot(true); await step(40); await shoot(false); check(await heard((q) => q[0] === 0) >= 1 && await says('Let go and help'), 'it shoots with the friend in tow', await all()); await g.shot(`${out}/drag_${how}_shot.jpg`);
  await walk(false); await act(true); await step(3); await act(false); await step(6); check(!(await says('Let go and help')), 'a press lets go', await all());
  await page.keyboard.press('Backspace'); await step(10); if (!touch && !pad) check(await says('Try 2') && await says('Hold to drag'), 'and it can be had again', await all());
  if (g.errors.length) check(false, 'no errors on the page', g.errors);
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
