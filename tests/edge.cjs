// The land must go on past everything the camera can see: stand all round the edge of every place, zoomed right out, and look for the empty colour behind the world.
// node tests/edge.cjs [coast|highlands|reef|swamp] [wide|phone]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const fs = require('fs'), path = require('path');
const { open } = require('./driver.cjs');
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  edge: ${what}  (${JSON.stringify(more)})`); if (!ok) bad++; };
const save = (n) => fs.readFileSync(path.join(__dirname, 'data', n), 'utf8').trim();

(async () => {
  for (const [name, file] of [['coast', 'save_v3_raid.txt'], ['highlands', 'save_v4_highlands.txt'], ['reef', '#try-wreck'], ['swamp', '#try-swamp']].filter(([n]) => !process.argv[2] || n === process.argv[2])) for (const [, size] of [['wide', { width: 640, height: 360 }], ['phone', { width: 656, height: 302 }]].filter(([n]) => !process.argv[3] || n === process.argv[3])) {
    // Half as sharp is a quarter of the work, and a gap in the land is no smaller for it.
    const g = await open({ size, dpr: 0.5, ...(file[0] === '#' ? { url: `http://localhost:8099/dist/index.html?still&brief&seed=5${file}` } : {}) }), { page, step } = g;
    const spot = (id) => page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
    await step(10); if (file[0] !== '#') check(await page.evaluate((t) => dodo.give(0, t), save(file)), `${name}: the save loads`); await step(5);
    for (let i = 0; i < 6 && await page.evaluate(() => dodo.state[0]) !== 0; i++) await g.click(...(await spot(900) || await spot(600)));
    // The plainest pictures: the land is the same at every level, and there is less scenery to hide a gap behind.
    await page.evaluate(() => { const s = JSON.parse(dodo.take(1)); s.quality = 3; dodo.give(1, JSON.stringify(s)); }); await step(2); check(await page.evaluate(() => dodo.level(dodo.state[4])[0]) === 0, `${name}: drawn at Saver`);
    await page.keyboard.down('Minus'); await step(120); await page.keyboard.up('Minus'); await page.mouse.move(size.width / 2, size.height / 2);
    // Zoomed right out it sees some 40 m across, so 20 m between places leaves no gap.
    const places = []; for (let q = -60; q <= 60; q += 20) places.push([q, -61], [q, 61], [-61, q], [61, q]);
    const seen = [];
    for (const [x, z] of places) {
      await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 20), [x, z]); await step(20);
      const part = await page.evaluate(() => {
        // Only the world is drawn, once as it is and once with another colour behind it: what differs is where there is no world.
        const d = dodo, gl = d.r.gl, w = innerWidth, h = innerHeight, real = gl.clearColor, take = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = c.getContext('2d'); t.drawImage(d.canvas, 0, 0, w, h); return t.getImageData(0, 0, w, h).data; };
        d.draw = d.realDraw; d.r.drawUi = () => {};
        d.frame(0, false); const a = take(); gl.clearColor = (r, g2, b, k) => real.call(gl, r + 0.5, g2, b + 0.5, k); d.frame(0, false); const b = take();
        delete gl.clearColor; delete d.r.drawUi; d.draw = () => {};
        let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 24) n++; return n / (w * h);
      });
      if (part > 0.0005) seen.push([x, z, +(part * 100).toFixed(1)]);
    }
    check(!seen.length, `${name}, ${size.width} by ${size.height}: no end to the land from ${places.length} places (x, z, per cent of the picture)`, seen);
    check(!g.errors.length, `${name}: no page errors`, g.errors); await g.browser.close();
  }
  console.log(bad ? `edge: ${bad} FAILED` : 'edge: all passed'); process.exit(bad ? 1 : 0);
})();
