// The quality ladder, fed made-up screens: how long each picture takes at each rung, shown on the next refresh. node tests/pace.cjs
const { open } = require('./driver.cjs');
(async () => {
  const g = await open(); let bad = 0; await g.step(2);
  const run = (cost, hz, windows = 30) => g.page.evaluate(([cost, hz, windows]) => {
    const d = window.dodo, tick = 1000 / hz; d.state[4] = 0; d.quick = hz > 60 ? 9 : 0; d.obey(32);
    const seen = [];
    for (let i = 0; i < windows * 75; i++) {
      const c = cost[d.rung] * (0.94 + 0.12 * ((i * 7) % 10) / 10); // pictures vary a little
      d.pace(Math.max(1, Math.ceil(c / tick)) * tick / 1000);
      if (seen[seen.length - 1] !== d.rung) seen.push(d.rung);
    }
    return { rung: d.rung, seen };
  }, [cost, hz, windows]);
  const is = async (name, cost, hz, want) => { const r = await run(cost, hz), ok = r.rung === want; if (!ok) bad++; console.log(ok ? 'pass ' : 'FAIL ', `pace: ${name}`, `(settles at ${r.rung}, by way of ${r.seen})`); };
  await is('a quick card on a 60 screen keeps the best picture', [6, 5, 4, 4, 3, 2], 60, 0);
  await is('a quick card on a 120 screen keeps the best picture', [6, 5, 4, 4, 3, 2], 120, 0);
  await is('just missing 120 costs one step', [8.6, 6.6, 5, 5, 3, 2], 120, 1);
  await is('120 out of reach gives the picture back', [15, 14, 13, 13, 12, 11], 120, 0);
  await is('a slow card on a 60 screen goes as far as it must', [40, 33, 26, 22, 15, 10], 60, 4);
  await is('a slow card on a 120 screen still gets its 60', [40, 33, 26, 22, 15, 10], 120, 4);
  await is('a phone held to 30 keeps the best picture it can', [33, 33, 33, 33, 33, 33], 30, 0);
  await is('a 144 screen counts as fast', [8, 6.5, 5, 5, 3, 2], 144, 1);
  if (g.errors.length) { bad++; console.log('FAIL  pace: page errors', g.errors); }
  console.log(bad ? `pace: ${bad} failed` : 'pace: all passed'); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(String(e.stack || e).slice(0, 500)); process.exit(1); });
