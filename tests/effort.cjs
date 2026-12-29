// What going about costs the dodo: one push into a sprint, panting when the wind is gone, puffing under a full pack, and hard breath when badly hurt.
// node tests/effort.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const out = process.argv[2] || '/tmp'; let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  effort: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
const [IN, OUT, HEAVE, KICK, DRAW, RASP] = [0, 1, 2, 3, 4, 5];
(async () => {
  const start = async (name) => {
    const g = await open({ url: `http://localhost:${process.env.PORT || 8099}/dist/index.html?still&brief&seed=5#try-${name}` }), { page, step } = g; await step(30);
    await page.evaluate(() => { window.heard = []; const was = dodo.sound.tick; dodo.sound.tick = (v, n) => { for (let i = 0; i + 8 < n; i += 9) if (v[i] === 74) heard.push(v[i + 3]); }; });
    g.heard = () => page.evaluate(() => { const h = window.heard; window.heard = []; return h; });
    g.back = () => page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 2, 8, 0, 60));
    // Down the road, by the nearest of the keyboard's eight ways.
    const [x, y] = await g.way(0, 1), k = []; if (x > 0.38) k.push('d'); if (x < -0.38) k.push('a'); if (y > 0.38) k.push('s'); if (y < -0.38) k.push('w');
    g.walk = async (n) => { for (const q of k) await page.keyboard.down(q); await step(n); }; g.stop = async (n) => { for (const q of k) await page.keyboard.up(q); await step(n); };
    await g.back(); await step(30); await g.heard(); return g;
  };
  const count = (h, ...kinds) => h.filter((q) => kinds.includes(q)).length;
  const light = async () => {
    const g = await start('sprint'), { page, step } = g; let h;
    await g.walk(60); h = await g.heard(); check(h.length === 0, 'a rested dodo walks without a sound from its throat', h);
    await page.keyboard.down('Shift'); await step(8); await g.shot(`${out}/effort_kick.jpg`); await step(60); h = await g.heard(); check(count(h, KICK) === 1, 'one push into a sprint', h);
    for (let i = 0; i < 2; i++) { await g.back(); await step(260); } h = await g.heard(); check(count(h, OUT) > 2 && count(h, IN) > 2 && count(h, HEAVE) === 0, 'it pants when its wind is gone', h);
    await page.keyboard.up('Shift'); await g.back(); await step(30); await g.shot(`${out}/effort_tired.jpg`); await g.stop(420); await g.heard(); await step(120); h = await g.heard(); check(h.length === 0, 'and stops once it has rested', h);
    check(!g.errors.length, 'no errors', g.errors); await g.browser.close();
  };
  const heavy = async () => {
    const g = await start('heavy'); await g.walk(180); await g.shot(`${out}/effort_heavy.jpg`); let h = await g.heard(); check(count(h, HEAVE) > 1 && count(h, OUT, KICK) === 0, 'it puffs under a full pack', h);
    await g.stop(240); await g.heard(); await g.step(120); h = await g.heard(); check(h.length === 0, 'and not while it stands', h); check(!g.errors.length, 'no errors with the pack', g.errors); await g.browser.close();
  };
  const hurt = async () => {
    const g = await start('low-health'); await g.step(500); const h = await g.heard(); check(count(h, DRAW) > 1 && count(h, RASP) > 1 && count(h, IN, OUT, HEAVE, KICK) === 0, 'badly hurt, it breathes hard even when it stands, and that is not panting', h);
    await g.walk(40); await g.shot(`${out}/effort_hurt.jpg`); await g.stop(1); check(!g.errors.length, 'no errors when hurt', g.errors); await g.browser.close();
  };
  await Promise.all([light(), heavy(), hurt()]); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
