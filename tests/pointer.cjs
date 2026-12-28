// Is there always something to point with? node tests/pointer.cjs
const { open } = require('./driver.cjs');
let bad = 0;
const check = (got, want, name) => { console.log(`${got === want ? 'pass' : 'FAIL'}  ${name}${got === want ? '' : `  got ${got}, wanted ${want}`}`); if (got !== want) bad++; };
(async () => {
  const g = await open(), { page, step } = g;
  const cursor = () => page.evaluate(() => getComputedStyle(document.querySelector('canvas')).cursor);
  const at = (id) => page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; throw new Error('no control ' + id); }, id);
  const press = async (id) => { await g.click(...await at(id)); await page.mouse.move(3, 3); await step(2); };
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]); await step(10); };
  await page.mouse.move(3, 3); await step(5); check(await cursor(), 'default', 'title: arrow');
  await page.mouse.move(...await at(901)); await step(2); check(await cursor(), 'pointer', 'title: hand over a button');
  await press(901); if ((await page.evaluate(() => dodo.state[0])) === 1) await press(901);
  check(await cursor(), 'default', 'the Nest: arrow');
  await g.key('Tab', 5); await page.mouse.move(3, 3); await step(2); check(await cursor(), 'default', 'pockets: arrow');
  await page.mouse.move(...await at(1000)); await step(2); check(await cursor(), 'pointer', 'pockets: hand over a slot');
  await page.mouse.down(); await step(2); await page.mouse.move(400, 300); await step(3); check(await cursor(), 'grabbing', 'pockets: closed hand while dragging'); await page.mouse.up(); await step(3);
  await g.key('Tab', 5); await warp(-0.6, 3.4); await g.key('f', 6); await page.mouse.move(640, 700); await step(2); check(await cursor(), 'default', 'the hatch: arrow between its panels');
  await press(410); await press(800); check(await cursor(), 'none', 'raid: the reticle takes over');
  await g.key('Escape', 5); check(await cursor(), 'default', 'paused: arrow');
  check(g.errors.length, 0, 'no page errors');
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL ', String(e.stack || e).slice(0, 400)); process.exit(1); });
