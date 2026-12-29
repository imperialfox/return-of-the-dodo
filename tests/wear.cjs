// How worn an enemy is: the slider in the test room, and a sheet of the four levels, made anew at every run. Look at it after any change to an enemy.
// node tests/wear.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  wear ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {});
  const controls = () => g.page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 2048), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = Array.from(d.slice(i + 1, i + 5)); return { focus: d[0], c }; });
  const press = async (i, n = 2) => { const set = (b) => g.page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b === i, value: b === i ? 1 : 0 })) }]; }, b); await set(i); await g.step(1); await set(-1); await g.step(n); };
  const at = async (id) => { const q = (await controls()).c[id]; if (!q) throw new Error(`no control ${id}`); return q; };
  const hit = async (id) => {
    if (!pad) { const q = await at(id), p = [q[0] + q[2] / 2, q[1] + q[3] / 2]; return touch ? g.tap(...p) : g.click(...p); }
    for (let k = 0; k < 60; k++) {
      const { focus, c } = await controls(), b = c[id], a = c[focus] || [0, 0, 0, 0]; if (!b) throw new Error(`no control ${id}`);
      if (focus === id) return press(0);
      const dx = b[0] + b[2] / 2 - a[0] - a[2] / 2, dy = b[1] + b[3] / 2 - a[1] - a[3] / 2;
      await press(Math.abs(dy) < 12 ? (dx > 0 ? 15 : 14) : dy > 0 ? 13 : 12, 1);
    }
    throw new Error(`could not steer to control ${id}`);
  };
  /** Red, green and blue of the instances that say they are worn: how much, and whose. */
  const worn = () => g.page.evaluate(() => { const v = dodo.g.floats('inst', 1, 400000), d = v.data, s = new Map(); for (let k = 0; k < v.n; k += 20) if (d[k + 14] < -0.5) s.set(d[k + 13].toFixed(4), +d[k + 12].toFixed(2)); return [...s]; });
  const menu = async () => { if (pad) await press(13); else if (touch) await hit(2256); else await g.key('m'); };
  const back = async () => { if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape'); };

  await g.step(20); if (pad) await press(0); if (touch) await g.tap(5, 5);
  await hit(906); await g.step(5); await menu(); await hit(3120);
  for (let i = 0; i < 4; i++) await hit(3110);
  // Go and stand by one of them.
  await back(); await g.step(1);
  const [x, z] = await g.page.evaluate(() => { const d = dodo.g.floats('probe', 9, 512).data; return [d[12], d[13]]; });
  await g.page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x + (x > 0 ? -2 : 2), z + (z > 0 ? -1 : 1), 0, 0), [x, z]); await g.step(5);
  await menu(); await hit(3130);
  const box = await at(3210); check(!touch || box[3] >= 36, 'the slider is big enough for a finger', box);
  await g.shot(`${out}/wear_${how}_panel.jpg`);
  const drag = async (v) => { const x = box[0] + box[2] * (0.46 + 0.42 * v), y = box[1] + box[3] / 2; if (touch) return g.tap(x, y); await g.click(x, y); };
  const levels = [['clean', 0.02], ['standard', 0.33], ['worn', 0.67], ['scruffy', 1]];
  if (pad) {
    for (let k = 0; k < 40 && (await controls()).focus !== 3210; k++) { const { focus, c } = await controls(), a = c[focus], b = c[3210]; await press(Math.abs(a[1] - b[1]) < 12 ? 15 : 13, 1); }
    const was = (await controls()).focus; for (let i = 0; i < 6; i++) await press(15, 1);
    await back(); await g.step(2); const w = await worn(); check(was === 3210 && w.length && w.every(([, v]) => v > 0.25 && v < 0.35), 'right on the controller wears them', w);
  } else for (const [name, v] of levels) {
    await drag(v); await back(); await g.step(3); await g.shot(`${out}/wear_${how}_${name}.jpg`);
    const w = await worn(); check(w.length >= 1 && w.every(([, q]) => Math.abs(q - v) < 0.04), `${name}: everybody in sight is that worn`, w);
    await menu(); if (!(await controls()).c[3210]) await hit(3130);
  }
  check(!g.errors.length, 'no errors on the page', g.errors);
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
