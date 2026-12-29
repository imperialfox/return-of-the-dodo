// The Cartographer by real browser events: flags, rockets, no rockets under a roof, and what he leaves behind.
// node tests/cartographer.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  cartographer ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

// One finger, by the browser's own touch events.
const fingers = async (page) => { const c = await page.context().newCDPSession(page); return (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 2 }] }); };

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
  const text = () => page.evaluate(() => dodo.take(0)), save = () => text().then((t) => JSON.parse(t.slice(t.indexOf('{'))));

  // Up to the highlands by the hatch, once. Every scene below starts from that trip, with nobody there but him.
  await step(20); if (pad) { await con([]); await press(0); }
  await hit(901); await step(5); await warp(-0.6, 3.4); await act(); await hit(421); await hit(410); if ((await read()).screen === 11) await hit(800);
  await step(10); const start = await text(), body = start.slice(start.indexOf('{')), one = body.match(/"mobs":\[(\{[^}]*\})/)[1], v = start.split(' ')[1];
  const begin = async (x, z, me, more = {}) => {
    const who = JSON.stringify({ ...JSON.parse(one), arm: null, kind: 7, x, z, px: x, pz: z, hx: x, hz: z, gx: x, gz: z, lx: x, lz: z, hr: 2, hp: 300, yaw: 0, notice: 0, cool: 0, held: 0, side: 1, load: 0, going: false, path: [], step: 0, mood: 'Idle', ...more }).replace(/"(x|z|px|pz|hx|hz|gx|gz|lx|lz|hr|hp|yaw|notice|cool|held|side|t)":(-?\d+)(?=[,}])/g, '"$1":$2.0');
    const q = body.replace(/"mobs":\[.*\],"caches"/, () => `"mobs":[${who}],"caches"`).replace(/"breed":\d+/g, '"breed":0');
    check(await page.evaluate((t) => dodo.give(0, t), `DODO ${v} ${sum(q)} ${q}`), 'a trip with him in it loads');
    await step(5); for (let i = 0; i < 6 && (await read()).screen !== 0; i++) { const c = (await controls()).c; await hit([900, 600].find((k) => c[k])); await step(4); }
    await warp(...me);
  };
  const it = async () => (await save()).raid[0].mobs[0];
  const until = async (f, n = 90) => { for (let i = 0; i < n; i++) { await step(3); if (f(await it())) return true; } return false; };

  // On the path to the station, where nothing grows between them.
  const YOU = [25.7, -19], HIM = [25.2, -25.3], fight = { notice: 1, mood: 'Combat', lx: YOU[0], lz: YOU[1], yaw: 0, load: 9 };
  // Nobody throws anything in the first twenty seconds after a raid begins or loads, so they are spent somewhere else.
  await begin(...HIM, [-20, 50], { yaw: 0, hr: 0.1 }); await step(1260); await warp(...YOU); const full = (await read()).hp;
  check(await until((m) => m.mood === 'Windup', 500), 'he raises his flags', await it()); await step(24); await g.shot(`${out}/survey_${how}_flags.jpg`);
  await until((m) => m.mood !== 'Windup'); await step(50); await g.shot(`${out}/survey_${how}_rockets.jpg`);
  let low = full; for (let i = 0; i < 40; i++) { await step(4); low = Math.min(low, (await read()).hp); if (i === 12) await g.shot(`${out}/survey_${how}_bang.jpg`); }
  check(low < full - 15, 'and it hurts to wait for what comes down', [full, low]); check((await read()).phase === 1, 'but one salvo is not the end');

  await begin(40.5, 28, [40, 19], { ...fight, lx: 40, lz: 19, yaw: 3.1 });
  // It ends early once his staff, which hurts twice as much since 2026-12-29, has all but beaten somebody who only stands there.
  let flags = false, hp = 100;
  for (let i = 0; i < 420 && !flags && hp > 35; i++) { await step(3); flags = (await it()).mood === 'Windup'; hp = (await read()).hp; }
  check(hp < 100, 'he finds somebody under a roof', hp); check(!flags, 'nobody is shelled under a roof'); await g.shot(`${out}/survey_${how}_roof.jpg`);

  // Aims at him and shoots, a round at a time, until `f` is so.
  const size = page.viewportSize(), finger = touch ? await fingers(page) : null;
  const shoot = async (f) => {
    const look = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 512), d = v.data; return { x: d[0], z: d[1], mx: d[12], mz: d[13], sx: d[16], sy: d[17] }; });
    // Seen where it lands before it moves, or the stick's middle is wherever it went first.
    if (touch) { await finger('touchStart', size.width - 92, size.height - 88); await step(2); }
    let done = false;
    for (let k = 0; k < 60 && !done; k++) {
      const q = await look(), [dx, dz] = await g.way(q.mx - q.x, q.mz - q.z), l = Math.hypot(dx, dz) || 1, on = k % 3 > 0;
      if (touch) await finger('touchMove', size.width - 92 + dx / l * 44, size.height - 88 + dz / l * 44);
      else if (pad) await hold([0, 0, dx / l, dz / l], on ? [7] : []);
      // The probe tells where his feet are; a player points at his coat.
      else { await page.mouse.move((q.sx + 1) * size.width / 2, (1 - q.sy) * size.height / 2 - 55); await page.mouse[on ? 'down' : 'up'](); }
      await step(5); const r = (await save()).raid[0]; done = f(r);
    }
    if (touch) await finger('touchEnd'); else if (pad) await hold([0, 0, 0, 0], []); else await page.mouse.up();
    return done;
  };
  const hold = (axes, b) => page.evaluate(([axes, b]) => { navigator.getGamepads = () => [{ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [axes, b]);

  await begin(28.6, -23.1, YOU, { ...fight, hp: 14, mood: 'Dazed', t: -30 });
  check(await shoot((r) => r.mobs[0].mood === 'Dead'), 'and he can be shot'); await step(60); await g.shot(`${out}/survey_${how}_dead.jpg`);
  const end = (await save()).raid[0], { x, z } = end.mobs[0], left = end.caches.filter((c) => Math.hypot(c.x - x, c.z - z) < 3);
  check(left.some((c) => c.items.some((i) => i.id === 48)), 'leaving his key', left.map((c) => c.items.map((i) => i.id)));
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `cartographer ${how}: ${bad} FAILED` : `cartographer ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  cartographer ${how}: ${String(e.stack || e).slice(0, 900)}`); process.exit(1); });
