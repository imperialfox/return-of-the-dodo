// How aiming with a controller feels, measured with a stick that trembles, drifts and springs back as a real one does.
// node tests/stick.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099   (DIST=folder measures another build)
const { open, ACTIONS } = require('./driver.cjs');
let bad = 0; const out = process.argv[2] || '/tmp';
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  stick: ${what}  (${JSON.stringify(more)})`); if (!ok) bad++; };
const DEG = 180 / Math.PI, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;

(async () => {
  const g = await open({ url: `http://localhost:8099/${process.env.DIST || 'dist'}/index.html?still&brief&seed=5` }), { page } = g;
  await page.evaluate(() => { window.con = { a: [0, 0, 0, 0], b: [] }; navigator.getGamepads = () => [{ connected: true, axes: con.a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: con.b.includes(i), value: con.b.includes(i) ? 1 : 0 })) }]; });
  /** One picture for each stick position; answers where the dodo faced on each. */
  const run = (list) => page.evaluate((list) => list.map(([lx, ly, rx, ry, ...b]) => { con.a = [lx, ly, rx, ry]; con.b = b; dodo.frame(1 / 120, false); return dodo.g.floats('probe', 9, 256).data[3]; }), list);
  // Degrees are the world's; the stick is pushed the way that runs on the screen.
  const [right, down] = await g.way(1, 0), at = (deg, tilt, noise = 0) => { const a = deg / DEG, x = Math.sin(a), z = Math.cos(a); return [0, 0, (x * right - z * down) * tilt + rnd() * noise, (x * down + z * right) * tilt + rnd() * noise]; };
  const hold = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const press = async (b) => { await run(hold(4, () => [0, 0, 0, 0, b])); await run(hold(6, () => [0, 0, 0, 0])); };
  const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 512), d = Array.from(v.data.slice(0, v.n)); return { x: d[0], z: d[1], screen: dodo.state[0], phase: dodo.state[6], mobs: Array.from({ length: d[11] }, (_, i) => { const [x, z, hp, kind] = d.slice(12 + i * 6); return { i, x, z, hp, kind }; }) }; });
  const warp = (x, z) => page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]);
  const spot = (id) => page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);

  await page.evaluate(() => { con.b = []; });
  await g.step(20); await g.click(...await spot(901)); await g.step(60); await warp(-0.6, 3.4); await g.step(20); await g.key('f', 6); await g.click(...await spot(410)); if (await spot(800)) await g.click(...await spot(800));
  await g.step(10); await warp(-20, 20); await g.step(30);
  if ((await read()).phase !== 1) throw new Error('not in a raid');

  // 1. A thumb holding still, half pushed: a real one trembles by a hundredth or two.
  const spread = (v) => { const m = v[0], d = v.map((x) => turn(x - m) * DEG); return +(Math.max(...d) - Math.min(...d)).toFixed(2); };
  await run(hold(120, () => at(40, 0.45))); const s1 = spread(await run(hold(120, () => at(40, 0.45, 0.05))));
  check(s1 < 2, 'a trembling thumb, half pushed: degrees the aim wanders', s1);
  // 2. A small adjustment arrives smoothly: 8 degrees in a tenth of a second.
  await run(hold(120, () => at(40, 0.9))); const v2 = await run([...hold(12, (i) => at(40 + 8 * (i + 1) / 12, 0.9, 0.03)), ...hold(60, () => at(48, 0.9, 0.03))]);
  const jump = Math.max(...v2.slice(1).map((x, i) => Math.abs(turn(x - v2[i])) * DEG)), end = turn(v2.at(-1) - 48 / DEG) * DEG;
  check(jump < 1.3 && Math.abs(end) < 1.5, 'an adjustment of 8 degrees: biggest step between pictures, and how far off it ends', [+jump.toFixed(2), +end.toFixed(2)]);
  // 3. A big swing is still quick.
  await run(hold(120, () => at(0, 0.95))); const v3 = await run(hold(80, () => at(150, 0.95))), n3 = v3.findIndex((x) => Math.abs(turn(x - 150 / DEG)) * DEG < 8);
  check(n3 > 0 && n3 / 120 < 0.24, 'a swing of 150 degrees: seconds until within 8', +(n3 / 120).toFixed(3));
  // 4. Letting go: down in 30 ms, past the middle, and back.
  await run(hold(120, () => at(90, 0.95))); const before = (await run([at(90, 0.95)]))[0], v4 = await run([...[0.7, 0.4, 0.15, -0.12, -0.24, -0.2, -0.1, 0.05, 0.02].map((t) => at(90, t, 0.03)), ...hold(60, () => at(90, 0, 0.03))]), off4 = Math.max(...v4.map((x) => Math.abs(turn(x - before)) * DEG));
  check(off4 < 2, 'letting the stick go: degrees the aim is thrown', +off4.toFixed(1));
  // 5. A worn stick that rests a little to one side.
  await run(hold(120, () => at(90, 0.95))); await run(hold(30, () => [0, 0, 0, 0])); const w0 = await read(), v5 = await run(hold(240, () => [0.12, -0.06, 0.13, -0.09])), w1 = await read();
  check(spread(v5) < 1 && Math.hypot(w1.x - w0.x, w1.z - w0.z) < 0.05, 'a worn stick at rest neither turns nor walks the dodo: degrees, metres', [spread(v5), +Math.hypot(w1.x - w0.x, w1.z - w0.z).toFixed(2)]);

  // 6. Help, in the test room with one clerk who is told to stand still, since a clerk who runs round the dodo or behind a wall measures the clerk: sweep slowly across it. The aim should linger, never jump, and leave again.
  await run([[0, 0, 0, 0]]); await g.key('Escape'); await g.step(3); await g.click(...await spot(606)); await g.step(10); 
  // On the open side of the room, as below, since nobody is helped to aim at a clerk behind a wall.
  const still = async () => { await g.key('m'); for (const id of [3641, 3704, 3640]) { await g.click(...await spot(id)); await g.step(3); } await g.key('Escape'); }; let post;
  do { await warp(0, 3); await g.step(2); await g.key('m'); await g.click(...await spot(3120)); await g.click(...await spot(3110)); await g.key('Escape'); post = (await read()).mobs[0]; } while (post.z < 2);
  await still(); await g.step(60); const l0 = 4 / Math.hypot(post.x, post.z - 3), from6 = [post.x * (1 - l0), 3 + (post.z - 3) * (1 - l0)];
  const aimed = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 512).data, d = Math.hypot(v[12] - v[0], v[13] - v[1]); return { to: Math.atan2(v[12] - v[0], v[13] - v[1]) * 180 / Math.PI, d, hp: v[14] }; });
  const sweeps = [], rough = [], shots = []; const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
  for (let k = 0; k < 6; k++) {
    const side = k % 2 ? -1 : 1; await warp(...from6); await g.step(20); const t0 = await aimed(); await run(hold(60, () => at(t0.to - 40 * side, 0.9)));
    const from = (await aimed()).to - 40 * side; let on = 0, step = 0, last = null, err = 0;
    for (let i = 0; i < 160; i++) { const [f] = await run([at(from + side * i / 2, 0.9, 0.02)]), t = await aimed(); err = Math.abs(turn(f - t.to / DEG)) * DEG; if (err < 3) on++; if (last !== null) step = Math.max(step, Math.abs(turn(f - last)) * DEG); last = f; }
    sweeps.push([on, +step.toFixed(2), Math.round(err)]);
    // Held seven degrees to one side of the clerk.
    let sum = 0; for (let i = 0; i < 90; i++) { const t = await aimed(), [f] = await run([at(t.to + 7 * side, 0.9, 0.02)]); if (i >= 60) sum += Math.abs(turn(f - t.to / DEG)) * DEG / 30; } rough.push(+sum.toFixed(1));
  }
  const on = med(sweeps.map((q) => q[0])), step = Math.max(...sweeps.map((q) => q[1])), past = med(sweeps.map((q) => q[2]));
  check(on >= 16 && step < 2.5 && past > 10, 'sweeping across a clerk at 60 degrees a second: pictures within 3 degrees of it (12 with no help), biggest step, degrees past it at the end', [on, step, past, sweeps.map((q) => q[0])]);
  check(med(rough) < 4, 'a thumb 7 degrees off is brought to: degrees', [med(rough), rough]);
  await still();
  // Holding LT, thumb off the stick, facing 45 degrees away: the aim goes to the clerk and stays with it. Then the same with that turned off.
  const seek = async (on) => {
    await page.evaluate((on) => dodo.give(1, dodo.take(1).replace(/"seek":\w+/, `"seek":${on}`)), on); const res = [];
    for (let k = 0; k < 4; k++) {
      // A new clerk each time, let in on the open side of the room: they wander, and one behind a wall is rightly left alone.
      const side = k % 2 ? -1 : 1; let c; do { await warp(0, 3); await g.step(2); await g.key('m'); await g.click(...await spot(3120)); await g.click(...await spot(3110)); await g.key('Escape'); c = (await read()).mobs[0]; } while (c.z < 2);
      const l = 4 / Math.hypot(c.x, c.z - 3); await warp(c.x * (1 - l), 3 + (c.z - 3) * (1 - l)); await g.step(20); const t0 = await aimed();
      await run(hold(50, () => at(t0.to - 45 * side, 0.9))); await run(hold(10, () => [0, 0, 0, 0]));
      let step = 0, near = -1, last = null, err = 0; for (let i = 0; i < 100; i++) { const [f] = await run([[0, 0, 0, 0, 6]]), t = await aimed(); err = Math.abs(turn(f - t.to / DEG)) * DEG; if (near < 0 && err < 5) near = i; if (last !== null) step = Math.max(step, Math.abs(turn(f - last)) * DEG); last = f; }
      await run(hold(20, () => [0, 0, 0, 0])); res.push([near < 0 ? null : +(near / 120).toFixed(2), +step.toFixed(1), +err.toFixed(1)]);
    }
    return res;
  };
  const found = await seek(true), alone = await seek(false); await page.evaluate(() => dodo.give(1, dodo.take(1).replace(/"seek":\w+/, '"seek":true')));
  check(found.every(([t, s, e]) => t !== null && t > 0.05 && t < 0.4 && s < 6 && e < 6), 'holding LT turns to a clerk 45 degrees away: seconds, biggest step, degrees off after', found);
  check(alone.every(([, , e]) => e > 20), 'and does not when that is turned off', alone);
  await g.shot(`${out}/stick_raid.jpg`);

  // 7. The sliders, by controller.
  if (await page.evaluate(() => dodo.state[0]) !== 14 && await page.evaluate(() => 'stick' in JSON.parse(dodo.take(1)))) {
    await g.key('Escape'); await press(1); if (await page.evaluate(() => dodo.state[0]) === 0) await press(9); const go = async (id) => { for (let k = 0; k < 40; k++) { const d = await page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return { f: d[0], c }; }); if (d.f === id) return true; const a = d.c[d.f] || [0, 0], b = d.c[id]; if (!b) return false; const dy = b[1] - a[1]; await press(Math.abs(dy) > 8 ? (dy > 0 ? 13 : 12) : b[0] > a[0] ? 15 : 14); } return false; };
    for (const id of [600, 601, 602, 603, 604, 605]) { if (await go(id)) { await press(0); const sc = await page.evaluate(() => dodo.state[0]); if (sc === 10) break; if (sc !== 9) await press(1); if (await page.evaluate(() => dodo.state[0]) === 0) await press(9); } }
    const was = await page.evaluate(() => JSON.parse(dodo.take(1))); await go(708); await press(0); const sc = await page.evaluate(() => dodo.state[0]);
    const got = await go(1090); await press(14); await go(1091); await press(15); await go(1093); await press(0); await go(1094); await page.evaluate(() => { const i = dodo.input, was = i.shake; window.shook = 0; i.shake = function (l, ms) { if (l && ms) shook++; return was.call(this, l, ms); }; }); await press(0); const felt = await page.evaluate(() => shook), now = await page.evaluate(() => JSON.parse(dodo.take(1)));
    await g.shot(`${out}/stick_panel.jpg`);
    check(sc === 14 && got && was.seek && !now.seek && now.stick < was.stick && now.zone > was.zone, 'aiming speed, dead zone and LT aiming can be set with the controller itself', [sc, got, was.stick, now.stick, was.zone, now.zone]);
    check(Math.abs(was.rumble - 0.8) < 0.01 && now.rumble === 1 && felt > 0, 'the rumble goes from Medium to High, and is felt as it is chosen', [was.rumble, now.rumble, felt]);
    await page.evaluate(() => dodo.give(1, dodo.take(1).replace(/,"stick":[^}]*/, ''))); const old = await page.evaluate(() => JSON.parse(dodo.take(1)));
    check(old.seek && old.stick === 0.5 && old.keys.length === ACTIONS && old.sfx === now.sfx, 'settings from before the sliders still load', [old.stick, old.zone, old.keys.length]);
  }
  check(!g.errors.length, 'no errors', g.errors.slice(0, 3));
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
