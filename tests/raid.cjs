// Whole trips in a real browser, made only of real key, mouse, touch and controller events.
// The long walks are skipped by moving the dodo (dodo_debug_warp); everything done on arrival is played.
// node tests/raid.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const S = { Play: 0, Title: 1, Bag: 2, Trade: 3, Bench: 4, Board: 5, Hatch: 6, Nest: 7, Map: 8, Pause: 9, Settings: 10, Help: 11, Over: 12 };
const T = { dodge: 2001, reload: 2002, swap: 2004, heal: 2008, peck: 2016, sneak: 2032, act: 2064, bag: 2128, map: 2256, pause: 2512 };
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 160)}`); if (!ok) bad++; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {});
  const { page, step } = g, { width: W, height: H } = page.viewportSize();
  const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = Array.from(v.data.slice(0, v.n)); const [x, z, hp, yaw, t, cash, open, burden, kills, escapes, deaths, n] = d; return { x, z, hp, yaw, t, cash, open, burden, kills, escapes, deaths, screen: dodo.state[0], device: dodo.state[3], phase: dodo.state[6], mobs: Array.from({ length: n }, (_, i) => { const [x, z, hp, kind, sx, sy] = d.slice(12 + i * 6, 18 + i * 6); return { i, x, z, hp, kind, sx, sy }; }) }; });
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return { focus: d[0], c }; });
  const warp = async (x, z, t = 0) => { await page.evaluate(([x, z, t]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, t), [x, z, t]); await step(20); };
  const shot = (n) => g.shot(`${out}/${how}_${n}.jpg`);

  // Fingers, several at once.
  const cdp = touch ? await page.context().newCDPSession(page) : null, fingers = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, [x, y]]) => ({ id, x, y })) });
  const finger = { down: async (id, x, y) => { fingers.set(id, [x, y]); await send('touchStart'); await step(2); }, move: async (id, x, y) => { fingers.set(id, [x, y]); await send('touchMove'); await step(1); }, up: async (id) => { fingers.delete(id); await send('touchEnd'); await step(2); } };
  // A controller as the browser would report it.
  const con = { b: new Set(), a: [0, 0, 0, 0] };
  const setPad = () => page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [[...con.b], con.a]);
  const press = async (i, n = 3) => { con.b.add(i); await setPad(); await step(2); con.b.delete(i); await setPad(); await step(n); };

  /** Use a control by its number, the way this device would. */
  const hit = async (id) => {
    if (pad) {
      for (let k = 0; k < 40; k++) {
        const { focus, c } = await controls(), a = c[focus], b = c[id];
        if (!b) throw new Error(`no control ${id}`);
        if (focus === id) return press(0);
        const dx = b[0] - (a?.[0] ?? 0), dy = b[1] - (a?.[1] ?? 0);
        const axis = Math.abs(dy) < 12 || k % 5 === 4 && Math.abs(dx) > 12; // rows first: a small link between two rows would else send it back and forth
        await press(axis ? (dx > 0 ? 15 : 14) : dy > 0 ? 13 : 12, 1);
      }
      throw new Error(`could not steer to control ${id}`);
    }
    const p = (await controls()).c[id];
    if (!p) throw new Error(`no control ${id}`);
    if (touch) { await finger.down(1, ...p); await finger.up(1); await step(3); } else await g.click(...p);
  };
  const act = async () => { if (pad) await press(0); else if (touch) await hit(T.act); else await g.key('f'); await step(4); };
  const back = async () => { if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape'); await step(3); };
  const goto = async (x, z, screen, name) => { await warp(x, z); await act(); const s = await read(); check(s.screen === screen, `opens ${name}`, s.screen); };

  await step(20);
  let s = await read();
  check(s.screen === S.Title, 'starts on the title', s.screen);
  if (pad) { await setPad(); await press(0); }
  await hit(901);
  s = await read();
  check(s.screen === S.Play && s.phase === 0, 'New dodo begins in the Nest', [s.screen, s.phase]);

  const x0 = s.x;
  if (pad) { con.a = [1, 0, 0, 0]; await setPad(); await step(40); con.a = [0, 0, 0, 0]; await setPad(); await step(5); }
  else if (touch) { await finger.down(1, 130, 300); for (let i = 1; i <= 6; i++) await finger.move(1, 130 + i * 9, 300); await step(40); await finger.up(1); }
  else { await page.keyboard.down('d'); await step(40); await page.keyboard.up('d'); }
  s = await read();
  check(s.x > x0 + 1, 'walks right', s.x - x0);

  // The shop: a bandage is the second thing on sale.
  await goto(6, -0.9, S.Trade, 'the shop');
  if (touch) await hit(12); const cash = s.cash; await hit(101); s = await read();
  check(s.cash === cash - 25, 'buys a bandage for 25', s.cash);
  await shot('shop'); await back();
  await goto(-6.6, -3.1, S.Bag, 'the stash');
  await shot('stash'); await back();
  await goto(1.4, -3.4, S.Board, 'the errands'); await shot('errands'); await back();
  await goto(-1.6, -3.2, S.Bench, 'the workbench');
  await hit(200); await shot('bench'); await back();

  await goto(-0.6, 3.4, S.Hatch, 'the hatch'); await shot('hatch');
  await hit(400); await hit(410);
  s = await read();
  check(s.phase === 1 && s.screen === S.Play, 'going up starts a raid, with no page in the way', [s.phase, s.screen]);

  // One clerk, a few metres off.
  s = await read();
  const m = s.mobs.filter((q) => q.kind === 0)[0];
  await warp(m.x - 4, m.z + 3);
  if (touch) await finger.down(2, W - 130, H - 100);
  if (!touch && !pad) await page.mouse.down();
  let q;
  for (let k = 0; k < 300; k++) {
    s = await read(); q = s.mobs[m.i];
    // The seed is random, so some clerks run for cover: go after them.
    if (k % 60 === 59 && q.hp > 0) { await warp(q.x - 3, q.z + 2); s = await read(); q = s.mobs[m.i]; }
    if (q.hp <= 0 || s.phase !== 1) break;
    const [dx, dz] = await g.way(q.x - s.x, q.z - s.z), l = Math.hypot(dx, dz) || 1;
    if (touch) await finger.move(2, W - 130 + dx / l * 60, H - 100 + dz / l * 60);
    else if (pad) { con.a = [0, 0, dx / l, dz / l]; con.b[k % 4 === 3 ? 'delete' : 'add'](7); await setPad(); }
    else { await page.mouse.move((q.sx + 1) * W / 2, (1 - q.sy) * H / 2); if (k % 4 === 3) { await page.mouse.up(); await step(1); await page.mouse.down(); } }
    await step(6);
    if (k === 5) await shot('fight');
  }
  if (touch) await finger.up(2); else if (pad) { con.a = [0, 0, 0, 0]; con.b.clear(); await setPad(); } else await page.mouse.up();
  s = await read();
  check(s.mobs[m.i].hp <= 0 && s.kills > 0, 'shoots a clerk dead', { hp: q.hp, me: s.hp, phase: s.phase });

  if (s.phase === 1) {
    // Counted, not weighed: a clerk may carry nothing but coins. From before the walk over: coins come along by themselves.
    const count = () => page.evaluate(() => { const t = dodo.take(0), p = JSON.parse(t.slice(t.indexOf("{"))).pro; return p.pack.reduce((a, q) => a + q.n, p.cash); });
    const b0 = await count();
    await warp(q.x, q.z + 0.5); await act(); await step(150);
    s = await read();
    check(s.screen === S.Bag && s.open >= 0, 'searches the body', [s.screen, s.open]);
    await shot('loot');
    await hit(40); await step(4); s = await read(); const b1 = await count();
    check(b1 > b0, 'takes everything', [b0, b1]);
    if (s.screen === S.Bag) await back();
    if (pad) await press(8); else if (touch) await hit(T.bag); else await g.key('Tab');
    s = await read(); check(s.screen === S.Bag, 'opens the bag', s.screen);
    await shot('bag'); await back();
    if (pad) await press(13); else if (touch) await hit(T.map); else await g.key('m');
    s = await read(); check(s.screen === S.Map, 'opens the map', s.screen);
    await shot('map'); await back();
    if (pad) await press(9); else if (touch) await hit(T.pause); else await g.key('Escape');
    s = await read(); check(s.screen === S.Pause, 'pauses', s.screen);
    const t0 = s.t; await step(60); s = await read(); check(s.t === t0, 'time stands still while paused', s.t - t0);
    await shot('pause'); await hit(600);
    await shot('raid');
    await warp(55, -3); await step(330); s = await read();
    check(s.phase === 2 && s.screen === S.Over && s.escapes === 1, 'gets out through the culvert', [s.phase, s.screen, s.escapes]);
    await step(170); await shot('won'); await hit(950); await step(20); s = await read();
    check(s.phase === 0 && s.screen === S.Play, 'comes home', [s.phase, s.screen]);
    await goto(1.4, -3.4, S.Board, 'the errands again');
    const c0 = s.cash; await hit(330); s = await read(); check(s.cash === c0 + 120, 'claims the first errand', s.cash - c0);
  }
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close();
  console.log(bad ? `${how}: ${bad} FAILED` : `${how}: all passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
