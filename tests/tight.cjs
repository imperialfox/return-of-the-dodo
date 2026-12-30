const { open, hands } = require('./driver.cjs');
const crowd = +process.argv[2], n = +process.argv[3], out = process.argv[4];
(async () => {
  const g = await open({ size: { width: 1280, height: 720 } }); const { hit } = hands(g, 'mouse');
  await g.step(20); await hit(901); await g.step(30); await g.key('Escape'); await hit(613); await hit(3461); await g.step(30);
  const call = (f, ...a) => g.page.evaluate(([f, a]) => dodo.g.x[f](dodo.g.h, ...a), [f, a]);
  await call('dodo_debug_night', 11, 0, 1, 9); await call('dodo_debug_crowd', 1000 + crowd);
  await call('dodo_debug_warp', -6.4, -3.4, 2, 30);
  const at = () => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 1024); return [v.data[0], v.data[1], v.data[11]]; });
  for (let k = 0; k < 110; k++) {
    if (k % 3 === 0) await call('dodo_debug_crowd', n);
    const [x, z] = await at(), a = Math.atan2(x + 12, z + 3.4) + 0.42, tx = -12 + Math.sin(a) * 5.6 - x, tz = -3.4 + Math.cos(a) * 5.6 - z, l = Math.hypot(tx, tz) || 1;
    await g.stride(tx / l, tz / l, 12);
    if ([70, 90, 109].includes(k)) await g.shot(out + '_' + k + '.jpg');
  }
  console.log(await at(), g.errors.slice(0, 3)); await g.browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
