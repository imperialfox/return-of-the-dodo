// The dodo and the ground: a roll ends in one soft thud on whatever is underfoot, water splashes, and the picture runs on ahead.
// node tests/footing.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands } = require('./driver.cjs');
// Kinds of ground on the coast, by World.surface: a place with room to roll on it.
const SPOTS = [['road', 2, 17, 1], ['sand', -42, -4, 2], ['grass', -34, -28, 0], ['planks', -50, -14.2, 6], ['water', -48.6, 1, 5], ['leaves', -38, 16, 7]];
const out = process.argv[2] || '/tmp'; let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  footing: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
(async () => {
  const base = `http://localhost:${process.env.PORT || 8099}/dist/index.html?still&brief&seed=5`;
  const g = await open({ url: `${base}#try-moving` }), { page, step } = g; await step(30);
  await page.evaluate(() => { window.heard = []; const was = dodo.sound.tick; dodo.sound.tick = (v, n) => { for (let i = 0; i + 8 < n; i += 9) if (v[i] === 69 || v[i] === 7) heard.push({ kind: v[i], ground: v[i + 3], hard: v[i + 4] }); }; });
  const heard = (kind) => page.evaluate((k) => { const h = window.heard.filter((q) => q.kind === k); window.heard = []; return h; }, kind);
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await step(40); await heard(0); };
  /** The dodo, and how far the middle of the picture is from it. */
  const eye = () => page.evaluate(() => { const d = dodo.g.floats('frame', 0, 128).data, back = d[67], x = d[32] - d[81] * back * d[76], z = d[34] - d[81] * back * d[77]; return { x: d[52], z: d[54], lead: Math.hypot(x - d[52], z - d[54]) }; });
  const lying = () => page.evaluate(() => { const k = dodo.g.floats('dust', 2, 65536), c = {}; for (let i = 0; i + 13 < Math.min(k.n, k.data.length); i += 14) c[k.data[i + 7]] = (c[k.data[i + 7]] || 0) + 1; return c; });
  await page.mouse.move(640, 360);
  /** A roll along the road or the shore, which run north and south, by the nearest of the keyboard's eight ways. */
  const roll = async () => {
    const [x, y] = await g.way(0, -1), k = []; if (x > 0.38) k.push('d'); if (x < -0.38) k.push('a'); if (y > 0.38) k.push('s'); if (y < -0.38) k.push('w');
    for (const q of k) await page.keyboard.down(q); await step(4); await g.key('Space', 1); for (const q of k) await page.keyboard.up(q);
  };

  // One of each.
  for (const [name, x, z, ground] of SPOTS) {
    await warp(x, z); await roll(); await step(28); const q = await lying(); await g.shot(`${out}/footing_${name}.jpg`); await step(40);
    const l = await heard(69); check(l.length === 1 && l[0].ground === ground && l[0].hard > 0.5, `one landing on ${name}`, l);
    if (name === 'water') check((q[16] || 0) + (q[3] || 0) > 0 && (q[0] || 0) > 3, 'water splashes', q); else check((q[0] || 0) >= 3, `${name} gives off dust`, q);
  }
  // A run: ahead, smoothly, and back again.
  await warp(...SPOTS[0].slice(1, 3)); const still = (await eye()).lead; await page.keyboard.down('Shift'); await page.keyboard.down('s'); let was = still, jump = 0, most = 0;
  for (let i = 0; i < 80; i++) { await step(1); const { lead } = await eye(); jump = Math.max(jump, Math.abs(lead - was)); most = Math.max(most, lead); was = lead; }
  await g.shot(`${out}/footing_run.jpg`); check(most > 0.9 && most < 2.2 && jump < 0.12, 'the picture runs on ahead of a run, without a jerk', { still, most, jump });
  await page.keyboard.up('s'); await page.keyboard.up('Shift'); await step(150); const end = (await eye()).lead; check(Math.abs(end - still) < 0.1, 'and is back over the dodo after it', { still, end });
  check(!g.errors.length, 'no errors', g.errors); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
