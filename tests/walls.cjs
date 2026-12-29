// A dodo and a wall: it bumps once, pushes with slipping feet, slides along at a slant, is heard doing it, and looks round the end.
// node tests/walls.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands } = require('./driver.cjs');
const out = process.argv[2] || '/tmp'; let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  walls: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
(async () => {
  const g = await open({ dpr: 2 }), { page, step } = g, { hit } = hands(g, 'mouse'); await step(5);
  // Nobody about, east of the plastered house.
  const t = require('fs').readFileSync(`${__dirname}/data/save_v3_raid.txt`, 'utf8').trim(), j = JSON.parse(t.slice(t.indexOf('{'))), r = j.raid[0];
  r.mobs = []; r.caches = []; Object.assign(r.me, { x: 20, z: 47, px: 20, pz: 47 });
  const body = JSON.stringify(j).replace(/:1([,}])/g, ':1$1');
  if (!await page.evaluate((s) => dodo.give(0, s), `DODO 3 ${sum(body)} ${body}`)) throw new Error('the prepared save was refused');
  await step(3); await hit(900); await step(3); await hit(600); await step(5);
  await page.evaluate(() => { window.heard = []; dodo.sound.tick = (v, n) => { for (let i = 0; i + 8 < n; i += 9) if (v[i] === 68) heard.push({ stuff: v[i + 3], hard: v[i + 4] }); }; });
  const heard = async () => { const l = await page.evaluate(() => { const h = window.heard; window.heard = []; return h; }); return { bumps: l.filter((q) => q.stuff < 10), feet: l.filter((q) => q.stuff >= 10) }; };
  const me = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 64).data; return { x: v[0], z: v[1] }; });
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await step(30); };
  const face = async (dx, dz) => { const [x, y] = await g.way(dx, dz); await page.mouse.move(640 + x * 250, 360 + y * 250); };
  const keys = async (dx, dz) => { const [x, y] = await g.way(dx, dz), k = []; if (x > 0.38) k.push('d'); if (x < -0.38) k.push('a'); if (y > 0.38) k.push('s'); if (y < -0.38) k.push('w'); for (const q of k) await page.keyboard.down(q); return async () => { for (const q of k) await page.keyboard.up(q); }; };

  await face(-1, 0); await warp(20, 47); await heard();
  let up = await keys(-1, 0); await step(28); await g.shot(`${out}/walls_bump.jpg`); await step(70); let h = await heard();
  check(h.bumps.length === 1 && h.bumps[0].stuff === 2 && h.bumps[0].hard > 0.3, 'one bump, on plaster', h.bumps);
  check(h.feet.length >= 2, 'then its feet slip', h.feet.length); await g.shot(`${out}/walls_push.jpg`);
  const a = await me(); check(Math.abs(a.x - 18.51) < 0.05, 'it stands at the wall', a);
  await step(200); await heard(); await step(120); h = await heard(); check(!h.bumps.length && !h.feet.length, 'whoever holds the key down is not nagged', h); await up();

  // Harder on the run.
  await warp(21.5, 47.3); await heard(); await page.keyboard.down('Shift'); up = await keys(-1, 0); await step(45); await up(); await page.keyboard.up('Shift'); h = await heard();
  check(h.bumps.length === 1 && h.bumps[0].hard > 0.6, 'harder at a run', h.bumps);

  // Along the wall at a slant: on its way, and with no bump to speak of.
  await warp(18.6, 47); await heard(); const from = await me(); up = await keys(-0.35, -1); await step(40); await up(); const to = await me(); h = await heard();
  check(from.z - to.z > 1.2 && !h.bumps.length, 'at a slant it goes along the wall', { from, to, h });

  // Back to the wall, with nothing to do.
  await warp(18.55, 46.8); await face(1, 0.2); await step(240); await g.shot(`${out}/walls_lean.jpg`); h = await heard(); check(!h.bumps.length && !h.feet.length, 'leaning is quiet', h);
  // Round the south-east corner: only while it aims, steadily, and with its feet where they were.
  const west = () => page.evaluate(() => dodo.g.floats('rays', 5, 1024).data[192 * 4]);
  await face(-1, 0.05); await warp(18.62, 47.75); const feet = await me(), shut = await west();
  await page.mouse.down({ button: 'right' }); await step(25); let least = 99; for (let i = 0; i < 40; i++) { await step(2); least = Math.min(least, await west()); }
  await g.shot(`${out}/walls_peek.jpg`); const at = await me(); check(shut < 1 && least > 4, 'aiming at the end of a wall sees past it, without a flicker', { shut, least });
  check(Math.hypot(at.x - feet.x, at.z - feet.z) < 0.02, 'and only the head goes', { feet, at });
  await page.mouse.up({ button: 'right' }); await step(30); check(await west() < 1, 'letting go brings the head back', await west());
  check(!g.errors.length, 'no errors', g.errors); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
