// The row of barriers in the wood: the count that turns up, how it breaks, and the silly thing that gives easy legs.
// node tests/hurdles.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const W = touch ? 874 : 1280, H = touch ? 402 : 720; let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  hurdles ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
const sticks = touch || pad, src = require('fs').readFileSync(`${__dirname}/../game/sim/hurdles.blood`, 'utf8');
const ROW = [.../HURDLES: \[.*?\] = \[(.*)\]/.exec(src)[1].matchAll(/\((-?[\d.]+), (-?[\d.]+), (\w+)\)/g)].map((q) => ({ x: +q[1], z: +q[2], deep: q[3] === 'true' ? 0.4 : 0.12 }));
(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : { dpr: +process.env.DPR || 1 }), { page, step } = g, { press } = hands(g, how);
  const start = async () => {
    await page.goto('about:blank'); await page.goto(`http://localhost:${process.env.PORT || 8099}/dist/index.html?still&unrehearsed&brief&seed=5#try-hurdles`); await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 });
    await page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); window.heard = []; dodo.sound.tick = (v, n) => { for (let i = 0; i + 8 < n; i += 9) if (v[i] === 79) heard.push(v[i + 3]); }; });
    await step(20); if (pad) await press(0); if (touch) await g.tap(5, 5); await step(40);
  };
  const heard = () => page.evaluate(() => { const h = window.heard; window.heard = []; return h; });
  const me = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 64).data; return { x: v[0], z: v[1] }; }), says = async () => { await step(1); return (await words(page)).map((q) => q.s); };
  // Two thumbs at once, and one of them lifting while the other stays: the debugger's own touches cannot do that, so the page gets them straight.
  const finger = async (type, id, p, n = 1) => { await page.evaluate(([type, id, p]) => { const el = document.getElementById('game'), all = window.fingers ??= new Map(), [x, y] = p || all.get(id) || [0, 0], t = new Touch({ identifier: id, target: el, clientX: x, clientY: y }); if (type === 'touchend') all.delete(id); else all.set(id, [x, y]); el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, changedTouches: [t] })); }, [type.toLowerCase(), id, p]); await step(n); };
  let axes = [0, 0, 0, 0];
  const con = async (b, n = 1) => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [b, axes]); await step(n); };
  let stop = async () => {};
  // Right and up on the screen, or back: two keys, and the row lies along them.
  const walk = async (way) => {
    const x = way * Math.SQRT1_2, y = -way * Math.SQRT1_2;
    if (pad) { axes = [x * 0.9, y * 0.9, 0, 0]; await con([]); stop = async () => { axes = [0, 0, 0, 0]; await con([]); }; }
    else if (touch) { await finger('touchStart', 1, [150, 260]); await finger('touchMove', 1, [150 + x * 25, 260 + y * 25]); await finger('touchMove', 1, [150 + x * 38, 260 + y * 38]); stop = () => finger('touchEnd', 1, null); }
    else { const k = way > 0 ? ['d', 'w'] : ['a', 's']; for (const q of k) await page.keyboard.down(q); stop = async () => { for (const q of k) await page.keyboard.up(q); await step(1); }; }
  };
  const push = async () => {
    if (pad) { await con([1]); await con([]); }
    else if (touch) { await finger('touchStart', 2, [W - 46, H - 206]); await finger('touchEnd', 2, null); }
    else await g.key('Space', 1);
  };
  // Along the row this way, pressing before each of these, and the number over the dodo after each.
  const run = async (way, list, seen = []) => {
    for (const q of list) {
      for (let t = 0; t < 400; t++) { const m = await me(); if ((m.z - q.z) * way < 0.36 + q.deep + 0.42) break; await step(1); }
      await push(); await step(sticks ? 38 : 30); seen.push((await words(page)).filter((w) => /^\d+$/.test(w.s) && w.y > H * 0.2 && w.y < H * 0.65 && Math.abs(w.x - W / 2) < W * 0.25).map((w) => +w.s)[0] || 0);
    }
    return seen;
  };
  if (pad) await con([]);
  await start(); if (!touch && !pad) await page.mouse.move(W / 2 + 230, H / 2 - 230);
  let s = await says(); check(!s.some((q) => /hurdle.*row|combo|streak/i.test(q)) && (await heard()).length === 0, 'nothing says that anybody is counting', s);
  // Onto the line, then up it.
  for (let t = 0; t < 300; t++) { const m = await me(), off = 7 + (-17 - m.z) * 0.1875 - m.x; if (Math.abs(off) < 0.25) break; if (touch || pad) { const [x, y] = await g.way(Math.sign(off), 0); if (pad) { axes = [x * 0.6, y * 0.6, 0, 0]; await con([], 3); } else { await finger('touchStart', 1, [150, 260]); await finger('touchMove', 1, [150 + x * 38, 260 + y * 38], 3); await finger('touchEnd', 1, null); } } else await g.stride(Math.sign(off), 0, 4); }
  axes = [0, 0, 0, 0]; if (pad) await con([]);
  await walk(1); let n = await run(1, ROW.slice(0, 4)); check(n.every((q) => q === 0) && (await heard()).length === 0, 'four in a row, and still no word', n);
  n = await run(1, ROW.slice(4)); await g.shot(`${out}/hurdles_${how}.jpg`); let h = await heard();
  check(JSON.stringify(n) === '[5,6,7]' && JSON.stringify(h) === '[5,6,7]', 'at the fifth the count is there', { n, h });
  await step(20); await stop(); await walk(-1); n = await run(-1, ROW.slice(4).reverse()); check(JSON.stringify(n) === '[8,9,10]', 'and it goes on, back down the row', n);
  // Into the next one without the button.
  await heard(); await step(70); h = await heard(); check(h.length === 1 && h[0] === 0, 'running into one breaks it', h); await stop();

  // The silly thing, with whatever this device has for it.
  await step(120); await heard();
  const twirl = async () => { if (pad) { await con([10]); await con([]); } else if (touch) { await finger('touchStart', 1, [150, 260], 2); await finger('touchEnd', 1, null); } else await g.key('y', 1); };
  const creep = async () => { if (pad) { await con([11]); await con([]); } else if (touch) { await finger('touchStart', 2, [40, H - 206]); await finger('touchEnd', 2, null); } else await g.key('c', 1); };
  await twirl(); await step(50); await creep(); await step(12); await creep(); await step(12); await creep(); await step(12); await twirl(); await step(50);
  h = await heard(); s = await says(); check(h.includes(-1) && s.includes('Easy legs'), 'round, down twice and round again: easy legs', { h, s }); await g.shot(`${out}/hurdles_${how}_easy.jpg`);
  check(!g.errors.length, 'no errors', g.errors); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
