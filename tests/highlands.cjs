// The second place to raid, by real browser events: chosen at the hatch, drawn on the map, walked, left and saved.
// node tests/highlands.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  highlands ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g;
  const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256).data; return { x: v[0], z: v[1], hp: v[2], cash: v[5], escapes: v[9], mobs: v[11], screen: dodo.state[0], phase: dodo.state[6], chart: (dodo.state[9] & 15) }; });
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return { focus: d[0], c }; });
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]); await step(20); };
  const con = (b, a = [0, 0, 0, 0]) => page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [b, a]);
  const press = async (i) => { await con([i]); await step(2); await con([]); await step(3); };
  const hit = async (id) => {
    if (pad) {
      for (let k = 0; k < 40; k++) {
        const { focus, c } = await controls(), a = c[focus] || [0, 0], b = c[id];
        if (!b) throw new Error(`no control ${id}`);
        if (focus === id) return press(0);
        const dx = b[0] - a[0], dy = b[1] - a[1], axis = k % 5 === 4 ? Math.abs(dx) <= Math.abs(dy) : Math.abs(dx) > Math.abs(dy);
        await press(axis ? (dx > 0 ? 15 : 14) : dy > 0 ? 13 : 12);
      }
      throw new Error(`could not steer to ${id}`);
    }
    const p = (await controls()).c[id];
    if (!p) throw new Error(`no control ${id}`);
    if (touch) await g.tap(...p); else await g.click(...p);
    await step(3);
  };
  const act = async () => { if (pad) await press(0); else if (touch) await hit(2064); else await g.key('f'); await step(4); };
  const walk = async (east, n) => {
    const [dx, dy] = await g.way(east, 0);
    if (pad) { await con([], [dx, dy, 0, 0]); await step(n); await con([]); } else if (touch) {
      const cdp = await page.context().newCDPSession(page), send = (type, x, y = 300) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }] });
      await send('touchStart', 150); await step(2); for (let i = 1; i <= 6; i++) { await send('touchMove', 150 + dx * i * 9, 300 + dy * i * 9); await step(1); } await step(n); await send('touchEnd');
    } else await g.stride(east, 0, n);
    await step(3);
  };
  const save = () => page.evaluate(() => dodo.take(0));
  const hatch = async () => { await warp(-0.6, 3.4); await act(); };

  await step(20); if (pad) { await con([]); await press(0); }
  await hit(901); await step(5);
  check((await read()).chart === 0, 'the map starts on the coast');
  await hatch();
  check((await read()).screen === 6, 'the hatch opens', await read());
  await hit(421); let s = await read();
  check(s.chart === 3, 'the highlands can be chosen', s.chart);
  await g.shot(`${out}/high_${how}_hatch.jpg`);
  await hit(410); if ((await read()).screen === 11) await hit(800);
  await step(10); s = await read();
  check(s.phase === 1 && s.mobs > 10 && s.z > 40, 'and gone up to', s);
  await g.shot(`${out}/high_${how}_start.jpg`);

  const unhurt = await save();

  await warp(6.2, 4); await walk(-1, 240); s = await read();
  check(s.x < -8 && s.phase === 1, 'the bridge carries a dodo across', s);
  await g.shot(`${out}/high_${how}_bridge.jpg`);
  // The map is a picture of its own.
  if (pad) await press(13); else if (touch) await hit(2256); else await g.key('m');
  await step(4); s = await read();
  check(s.screen === 8 && s.chart === 3, 'the map shows the highlands', s);
  await g.shot(`${out}/high_${how}_map.jpg`);
  if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape');
  await step(3);

  // Closed half way and opened again.
  await warp(-26, 50); const kept = await save();
  check(/"map":3/.test(kept) && await page.evaluate((t) => dodo.give(0, t), kept), 'a trip there can be kept and taken up again');
  await step(10); s = await read();
  if (s.screen === 9) await hit(600);
  await step(10); s = await read();
  check(s.phase === 1 && Math.abs(s.x + 26) < 1 && Math.abs(s.z - 50) < 1 && s.chart === 3, 'in the same spot', s);

  // Home by the goat track, for a dodo that carries little.
  // The guards at the bridge may have hurt it by now, so it starts again from the first minute.
  // Shut on a trip that starts beside it, and open on any other.
  const bar = (k) => page.evaluate(([t, k]) => { const [, v] = t.split(' '), o = JSON.parse(t.slice(t.indexOf('{'))); o.raid.forEach((r) => { r.mobs = []; r.rig.barred = k; }); const b = JSON.stringify(o); let h = 0xcbf29ce484222325n; for (const c of new TextEncoder().encode(b)) h = ((h ^ BigInt(c)) * 0x100000001b3n) & 0xffffffffffffffffn; if (!dodo.give(0, `DODO ${v} ${h} ${b}`)) throw new Error('refused'); }, [unhurt, k]);
  await bar(1); await step(10); if ((await read()).screen === 9) await hit(600);
  await warp(55.4, 6); await step(400); s = await read(); await g.shot(`${out}/high_${how}_shut.jpg`);
  check(s.phase === 1, 'the way out that is shut stays shut', s);
  await bar(0); await step(10); if ((await read()).screen === 9) await hit(600);
  await warp(55.4, 6); await step(200); await g.shot(`${out}/high_${how}_goat.jpg`); await step(200); s = await read();
  check(s.phase === 2 && s.escapes === 1, 'the goat track leads home', s);

  // Home by the flume, which is dry until somebody starts the sawmill's engine. Nobody about, so that this is only about the engine.
  await page.evaluate((t) => { const [, v] = t.split(' '), o = JSON.parse(t.slice(t.indexOf('{'))); o.raid.forEach((r) => { r.mobs = []; }); const b = JSON.stringify(o); let h = 0xcbf29ce484222325n; for (const c of new TextEncoder().encode(b)) h = ((h ^ BigInt(c)) * 0x100000001b3n) & 0xffffffffffffffffn; if (!dodo.give(0, `DODO ${v} ${h} ${b}`)) throw new Error('the save was refused'); }, unhurt);
  await step(10); if ((await read()).screen === 9) await hit(600);
  await warp(-2.6, 53.6); await step(300); s = await read(); check(s.phase === 1, 'a dry flume goes nowhere', s); await g.shot(`${out}/high_${how}_dry.jpg`);
  await warp(-49.8, 2.4); await g.shot(`${out}/high_${how}_engine.jpg`); await act(); await warp(-2.6, 48); await step(60 * 15); await g.shot(`${out}/high_${how}_flume.jpg`);
  await warp(-2.6, 53.6); await step(300); s = await read(); check(s.phase === 2 && s.escapes === 1, 'a full one leads home', s);
  check(!g.errors.length, 'no errors on the page', g.errors);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.stack); process.exit(1); });
