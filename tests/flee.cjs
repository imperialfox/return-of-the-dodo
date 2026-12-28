// Shoot a lone clerk until it loses its nerve, then watch it fetch its colleagues. Real mouse, real page.
// node tests/flee.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const out = process.argv[2] || '/tmp'; let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  flee: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
(async () => {
  const g = await open(), { page, step } = g;
  const save = () => page.evaluate(() => dodo.take(0)).then((t) => JSON.parse(t.slice(t.indexOf('{'))));
  const ids = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return c; });
  await step(5);
  await page.evaluate((t) => dodo.give(0, t), fs.readFileSync(path.join(__dirname, 'data', 'save_v1_raid.txt'), 'utf8').trim());
  // The page's own save, with three clerks moved: text is edited, not re-encoded, because the seeds are bigger than JavaScript can count.
  const text = await page.evaluate(() => dodo.take(0)), body = text.slice(text.indexOf('{')), from = body.indexOf('"mobs":[') + 8;
  const parts = body.slice(from).split(/(?=\{"kind":)/);
  const put = (n, o) => { for (const [k, v] of Object.entries(o)) parts[n] = parts[n].replace(new RegExp(`"${k}":(-?[\\d.e-]+|"[^"]*"|true|false)`), `"${k}":${v}`); };
  const at = (n, x, z, more) => put(n, { kind: 0, x, z, px: x, pz: z, hx: x, hz: z, lx: x, lz: z, hr: 1.0, going: false, yaw: 0.0, notice: 0.0, ...more });
  at(0, -20.0, 32.0, { hp: 28.0 }); at(1, -20.0, 45.0, {}); at(2, -18.0, 46.0, {});
  await step(1); const [sx, sy] = await g.way(0, 1); let ran = null, tries = 0;
  for (; !ran && tries < 6; tries++) {
    const b = (body.slice(0, from) + parts.join('')).replace(/"rng":\{"(\w+)":\d+/, (m, k) => `"rng":{"${k}":${7919 * (tries + 1)}`);
    if (!await page.evaluate((t) => dodo.give(0, t), `DODO 2 ${sum(b)} ${b}`)) { check(false, 'the staged save loads'); break; }
    await step(5); let c = await ids(); if (c[900]) { await g.click(...c[900]); c = await ids(); } if (c[600]) await g.click(...c[600]);
    await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -20, 27, 0, 60)); await step(2);
    for (let i = 0; i < 25 && !ran; i++) {
      // The clerk is to the south.
      await page.mouse.move(640 + 200 * sx, 360 + 200 * sy); await step(2); await page.mouse.down(); await step(2); await page.mouse.up(); await step(10);
      const s = await save(); if (!s.raid.length) break;
      const m = s.raid[0].mobs[0]; if (m.mood === 'Flee') ran = s; else if (m.mood === 'Dead') break;
    }
  }
  check(!!ran, 'a hurt clerk runs', tries);
  if (ran) {
    check(ran.raid[0].caches.some((c) => c.kind === 7), 'and drops its change');
    await g.shot(`${out}/flee_run.jpg`);
    let met = null, z0 = ran.raid[0].mobs[0].z;
    for (let i = 0; i < 20 && !met; i++) { await step(30); const s = await save(); if (!s.raid.length) break; if (s.raid[0].mobs[0].mood !== 'Flee') met = s; }
    check(met && met.raid[0].mobs[0].z > z0 + 3, 'away from the dodo', met && met.raid[0].mobs[0].z);
    check(met && [1, 2].some((k) => ['Investigate', 'Combat'].includes(met.raid[0].mobs[k].mood)), 'and brings the others', met && met.raid[0].mobs.slice(0, 3).map((m) => m.mood));
    await g.shot(`${out}/flee_back.jpg`);
  }
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `flee: ${bad} FAILED` : 'flee: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  flee: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
