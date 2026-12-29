// Zooming in and out, on every device: what does it, what must not, and what it must never change.
// node tests/zoom.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const mode = process.argv[2] || 'mouse', out = process.argv[3];
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  zoom ${mode}: ${what}  (${JSON.stringify(more)})`); if (!ok) bad++; };

(async () => {
  const touch = mode === 'touch', size = touch ? { width: 874, height: 402 } : { width: 1280, height: 720 };
  const g = await open({ size, touch }), { page, step } = g;
  if (mode === 'pad') await page.evaluate(() => { window.con = { a: [0, 0, 0, 0], b: [] }; navigator.getGamepads = () => [{ connected: true, axes: con.a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: con.b.includes(i), value: con.b.includes(i) ? 1 : 0 })) }]; });
  const spot = (id) => page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
  const hit = async (id) => { const p = await spot(id); await (touch ? g.tap(...p) : g.click(...p)); };
  const json = (n) => page.evaluate((n) => { const t = dodo.take(n); return JSON.parse(t.slice(t.indexOf('{'))); }, n);
  const zoom = async () => +(await json(1)).zoom.toFixed(3);
  const slot = async () => (await json(0)).raid[0].me.slot;
  const back = () => page.evaluate(() => dodo.g.floats('frame', 0, 128).data[33]);
  const screen = () => page.evaluate(() => dodo.state[0]);
  const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = v.data; return { x: d[0], z: d[1] }; });
  const warp = (x, z) => page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]);
  /** Wheel movement as the browser sends it. Answers whether the page was kept from using it. */
  const wheel = (list, ctrlKey = false) => page.evaluate(([list, ctrlKey]) => list.map((deltaY) => { const e = new WheelEvent('wheel', { deltaY, ctrlKey, bubbles: true, cancelable: true }); document.getElementById('game').dispatchEvent(e); dodo.frame(1 / 60, false); return e.defaultPrevented; }).every(Boolean), [list, ctrlKey]);
  const many = (n, v) => Array(n).fill(v);

  await step(20); await hit(901); await step(60);
  await warp(-0.6, 3.4); await step(20); await page.keyboard.down('f'); await step(1); await page.keyboard.up('f'); await step(6); await hit(410); if (await spot(800)) await hit(800);
  await step(10); await warp(-20, 20); await step(40);
  const home = await zoom(), high = await back(), gun = await slot();
  check(home === 0, 'the picture starts as it always was', home);

  if (mode === 'mouse') {
    const kept = await wheel(many(8, 12)), a = await zoom(); check(kept && a > 0.2, 'two fingers dragged one way zoom out', a);
    await step(10); await wheel(many(8, -12)); check(Math.abs(await zoom()) < 0.02, 'and back the other way', await zoom());
    await step(10); await wheel([4]); const b = await zoom(); check(b >= 0.06 && b < 0.2, 'one slow click of a wheel is seen', b);
    const z0 = await zoom(), k2 = await wheel(many(6, -4), true), z1 = await zoom(); check(k2 && z1 < z0 - 0.25, 'spreading two fingers zooms in, and the page itself does not', [z0, z1]);
    await page.keyboard.down('Minus'); await step(20); await page.keyboard.up('Minus'); const z2 = await zoom(); await page.keyboard.down('Equal'); await step(20); await page.keyboard.up('Equal'); const z3 = await zoom();
    check(z2 > z1 + 0.25 && z3 < z2 - 0.25, 'the - and = keys', [z1, z2, z3]);
    check(await slot() === gun, 'no gun was swapped', await slot());
    await page.mouse.down(); await step(2); const z4 = await zoom(); await wheel(many(8, 3)); const z5 = await zoom(); await page.mouse.up(); await step(2); check(z4 === z5, 'fingers sliding as they press do not zoom', [z4, z5]);
  }
  if (mode === 'touch') {
    const cdp = await g.ctx.newCDPSession(page);
    const fingers = async (type, ...p) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) }); await step(1); };
    const pair = async (from, to, late = 0) => { await fingers('touchStart', from[0]); await step(late); await fingers('touchStart', ...from); for (let i = 1; i <= 10; i++) await fingers('touchMove', ...from.map(([x, y], k) => [x + (to[k][0] - x) * i / 10, y + (to[k][1] - y) * i / 10])); await fingers('touchEnd'); await step(3); };
    const p0 = await read();
    await pair([[400, 200], [470, 200]], [[390, 200], [480, 200]]); const a = await zoom(); check(a < -0.2, 'spreading two fingers zooms in', a);
    await pair([[390, 200], [480, 200]], [[400, 200], [470, 200]]); const b = await zoom(); check(Math.abs(b) < 0.1, 'and pinching zooms out again', b);
    await pair([[400, 260], [460, 260]], [[400, 180], [460, 180]]); const c = await zoom(); check(Math.abs(c - b) > 0.3, 'two fingers dragged up together zoom too', c); await pair([[400, 180], [460, 180]], [[400, 260], [460, 260]]);
    const p1 = await read(); check(Math.hypot(p1.x - p0.x, p1.z - p0.z) < 0.3, 'the dodo stays put meanwhile', p1);
    const z0 = await zoom(); await pair([[150, 280], [560, 250]], [[150, 200], [640, 200]]); const p2 = await read(); check(await zoom() === z0 && Math.hypot(p2.x - p1.x, p2.z - p1.z) > 0.1, 'two thumbs landing together walk and aim, and do not zoom', [z0, await zoom()]);
    await pair([[380, 280], [600, 250]], [[340, 200], [640, 200]], 30); check(await zoom() === z0, 'nor do two that land one after the other', await zoom());
  }
  if (mode === 'pad') {
    const hold = async (n, ...b) => { await page.evaluate((b) => { con.b = b; }, b); await step(n); };
    await hold(5, 6); await hold(20, 6, 13); const a = await zoom(); check(a > 0.25, 'LT with down on the D-pad zooms out', a);
    await hold(5, 6); await hold(20, 6, 12); const b = await zoom(); await hold(5, 6); check(Math.abs(b) < 0.1, 'and with up, in', b);
    await hold(20, 6, 12); await hold(20, 12); await hold(6); check(await screen() === 0, 'letting LT go first opens nothing', await screen());
    const z = await zoom(); await hold(3, 13); await hold(3); await hold(3, 12); await hold(6); check(await zoom() === z, 'without LT the D-pad keeps its jobs', await zoom()); if (await screen() !== 0) { await hold(3, 1); await hold(6); }
    check(await screen() === 0, 'back in play', await screen());
  }

  // The limits, reached with this browser's wheel whatever the device, since the page listens to it on all three.
  await wheel(many(60, 60)); await step(60); const far = await back(), o = await zoom(); if (out) await g.shot(`${out}/zoom-${mode}-out.jpg`);
  const drawn = await page.evaluate(() => dodo.g.floats('frame', 0, 128).data[33]);
  await wheel(many(60, -60)); await step(60); const near = await back(), i = await zoom(); if (out) await g.shot(`${out}/zoom-${mode}-in.jpg`);
  check(o === 1 && i === -1 && far > high * 1.7 && far < high * 2.1 && near < high * 0.45 && near > high * 0.28, 'close enough to look the dodo in the face, far enough to see a street: camera height in, at rest, out', [near, high, far, drawn].map((x) => +x.toFixed(1)));

  // Remembered, and an older save of the settings still loads.
  await step(60); await page.waitForTimeout(200); await page.reload(); await page.waitForFunction(() => document.body.classList.contains('ready')); check(await zoom() === -1, 'remembered after a reload', await zoom());
  const old = await page.evaluate(() => { const t = dodo.take(1).replace(/"assist":[^,}]*/, '"assist":0.25').replace(/,"zoom":[^,}]*/, ''); return [!t.includes('zoom'), dodo.give(1, t), JSON.parse(dodo.take(1)).assist, JSON.parse(dodo.take(1)).zoom]; });
  check(old[0] && old[2] === 0.25 && old[3] === 0, 'settings from before there was a zoom load with the rest kept', old);
  if (g.errors.length) check(false, 'no errors on the page', g.errors);
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
