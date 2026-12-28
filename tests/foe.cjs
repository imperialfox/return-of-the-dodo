// An enemy's throw, seen in the page: a clerk who loses the dodo behind low ground posts a tin after them. node tests/foe.cjs [folder for pictures]
const { open } = require('./driver.cjs');
const out = process.argv[2] || '/tmp';
(async () => {
  for (let seed = 5; seed < 13; seed++) {
    const g = await open({ seed }), { page, step } = g;
    const at = (id) => page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
    const hit = async (id) => { const p = await at(id); if (p) await g.click(...p); };
    const warp = async (x, z, n = 1) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 5), [x, z]); await step(n); };
    const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 512), d = Array.from(v.data.slice(0, v.n)); return { x: d[0], z: d[1], hp: d[2], phase: dodo.state[6], mobs: Array.from({ length: d[11] }, (_, i) => ({ i, x: d[12 + i * 6], z: d[13 + i * 6], hp: d[14 + i * 6], kind: d[15 + i * 6] })) }; });
    // Every enemy throw makes sound 37 with the detail 10.
    await page.evaluate(() => { window.foe = 0; const f = dodo.frame.bind(dodo); dodo.frame = (...a) => { f(...a); const s = dodo.g.floats('snd', 7, 256); for (let i = 0; i < s.n; i += 5) { if (s.data[i] === 37 && s.data[i + 3] === 10) window.foe = 1; } }; });
    await step(20); await hit(901); await step(60); await warp(-0.6, 3.4, 20); await g.key('f', 6); await hit(410); await hit(800);
    await step(1300); // nobody throws in the first twenty seconds
    let seen = false; const s0 = await read();
    for (const m of s0.mobs.filter((q) => q.kind === 0).slice(0, 5)) {
      if (seen || (await read()).phase !== 1) break;
      await warp(m.x + 5, m.z + 4, 70); // be noticed
      for (let k = 0; k < 14 && !seen; k++) { const q = (await read()).mobs[m.i], a = k * 0.9; await warp(q.x + Math.sin(a) * 7.5, q.z + Math.cos(a) * 7.5, 1); for (let j = 0; j < 12 && !seen; j++) { await step(3); seen = await page.evaluate(() => window.foe === 1); } }
    }
    if (seen) {
      const a = await read(); await g.shot(`${out}/foe_air.jpg`); await step(70); await g.shot(`${out}/foe_down.jpg`); await step(75); await g.shot(`${out}/foe_bang.jpg`); const b = await read();
      const ok = g.errors.length === 0; console.log(`${ok ? 'pass' : 'FAIL'}  foe: a clerk threw a tin on island ${seed}, health ${a.hp.toFixed(0)} to ${b.hp.toFixed(0)}`, g.errors); await g.browser.close(); process.exit(ok ? 0 : 1);
    }
    await g.browser.close();
  }
  console.log('FAIL  foe: nobody threw anything'); process.exit(1);
})().catch((e) => { console.log('FAIL  foe:', String(e.stack || e).slice(0, 400)); process.exit(1); });
