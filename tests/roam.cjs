// Walking about while the pockets, a crate or the map are open, on every device: what moves, what must not fire, and that every control still answers.
// node tests/roam.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  roam ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const json = () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); });
  const read = () => page.evaluate(() => { const d = dodo.g.floats('probe', 9, 256).data; return { x: d[0], z: d[1], hp: d[2], yaw: d[3], t: d[4], open: d[6], screen: dodo.state[0] }; });
  const load = async () => (await json()).pro.worn[0].load;
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await step(15); };
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const shot = async (n) => { if (out) await g.shot(`${out}/roam-${how}-${n}.jpg`); };
  const on = new Map();
  // Made on the page, because the debugging protocol cannot lift one finger of two.
  const send = async (type, id, last = [id, 0, 0]) => { await page.evaluate(([type, id, all, last]) => { const c = document.querySelector('canvas'), f = ([id, x, y]) => new Touch({ identifier: id, target: c, clientX: x, clientY: y }); const l = all.map(f); c.dispatchEvent(new TouchEvent(type, { changedTouches: [l.find((t) => t.identifier === id) || f(last)], touches: l, bubbles: true, cancelable: true })); }, [type, id, [...on].map(([id, [x, y]]) => [id, x, y]), last]); await step(1); };
  const finger = { down: (id, x, y) => { on.set(id, [x, y]); return send('touchstart', id); }, move: (id, x, y) => { on.set(id, [x, y]); return send('touchmove', id); }, up: (id) => { const last = [id, ...on.get(id)]; on.delete(id); return send('touchend', id, last); } };
  const con = (a = [0, 0, 0, 0], ...b) => page.evaluate(([a, b]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [a, b]);
  /** Push right, and stop. */
  const go = async () => { if (touch) { await finger.down(1, 100, 310); for (let i = 1; i <= 5; i++) await finger.move(1, 100 + i * 10, 310); } else if (pad) await con([1, 0, 0, 0]); else await page.keyboard.down('d'); };
  const stop = async () => { if (touch) await finger.up(1); else if (pad) await con(); else await page.keyboard.up('d'); await step(8); };
  const bag = async () => { if (touch) await h.hit(2128); else if (pad) await h.press(8); else await g.key('Tab'); await step(3); };
  const map = async () => { if (touch) await h.hit(2256); else if (pad) await h.press(13); else await g.key('m'); await step(3); };
  const shut = async () => { if (touch) await h.hit(1); else if (pad) await h.press(1); else await g.key('Escape'); await step(3); };

  await h.setOut(-20, 24); await step(10);
  await bag(); let a = await read(); check(a.screen === 2, 'the pockets open', a.screen); await step(10); await shot('pockets');
  await go(); await step(60); let b = await read(); check(b.screen === 2 && b.x > a.x + 2, 'the dodo walks behind them', [a, b]);
  const [right, down] = await g.way(Math.sin(b.yaw), Math.cos(b.yaw)); check(right > 0.98 && Math.abs(down) < 0.2, 'facing the way it goes', b.yaw);

  // Choosing things in mid-walk.
  const pack = async () => (await json()).pro.pack.map((q) => q.id);
  if (touch) {
    const p0 = await pack(), q = (await h.controls()).c[1001], x = q[0] + q[2] / 2, y = q[1] + q[3] / 2;
    for (let i = 0; i < 2; i++) { await finger.down(2, x, y); await finger.up(2); await step(2); }
    const c = await read(); check(JSON.stringify(await pack()) !== JSON.stringify(p0), 'the other thumb sends a thing across', p0);
    await step(20); const d = await read(); check(d.x > c.x + 0.7, 'and the walk goes on', [c.x, d.x]);
  } else if (pad) {
    await con([1, 0, 0, 0]); await step(2); const f0 = (await h.controls()).focus;
    await con([1, 0, 1, 0]); await step(4); const f1 = (await h.controls()).focus; check(f1 !== f0 && f1 > 0, 'the right stick chooses', [f0, f1]);
    await con([1, 0, 0, 0]); await step(3); await con([1, 0, 0, 0], 14); await step(3); const f2 = (await h.controls()).focus; check(f2 === f0, 'and so does the D-pad', [f0, f1, f2]);
    await con([1, 0, 0, 0]); await step(30); check((await h.controls()).focus === f2, 'the left stick chooses nothing', (await h.controls()).focus);
  } else {
    const c = (await h.controls()).c, p0 = await pack(); await page.mouse.move(c[1001][0] + 20, c[1001][1] + 20); await step(1); await page.mouse.down({ button: 'right' }); await step(1); await page.mouse.up({ button: 'right' }); await step(2);
    check(JSON.stringify(await pack()) !== JSON.stringify(p0), 'a right-click sends a thing across in mid-walk', p0);
    const f = (await h.controls()).focus, at = await read(); await page.mouse.move(640, 360); await page.keyboard.up('d'); await step(12); const still = await read();
    await page.keyboard.down('ArrowLeft'); await step(10); await page.keyboard.up('ArrowLeft'); const s = await read(); check(far(still, s) < 0.05 && (await h.controls()).focus !== f, 'the arrows choose and do not walk', [far(still, s), f]);
    const n = await load(); await page.mouse.down(); await step(20); await page.mouse.up(); await step(3); check(await load() === n && (await read()).screen === 2, 'a click on open ground does not shoot', n);
    const w0 = await read(); await page.keyboard.down('Shift'); await page.keyboard.down('a'); await step(60); const run = far(w0, await read()); await page.keyboard.up('Shift'); await step(8); const w1 = await read(); await step(60); const walk = far(w1, await read()); await page.keyboard.up('a'); check(run > walk * 1.2, 'Shift runs', [run, walk]);
    await step(20); const d0 = await read(); await g.key('Space', 20); check(far(d0, await read()) > 1, 'Space dodges', far(d0, await read())); await warp(-20, 24); await go();
  }
  await stop(); b = await read(); await step(20); check(far(b, await read()) < 0.05, 'letting go stops it', far(b, await read()));
  // Shutting it in mid-walk goes on walking, and a stick already pushed aims at nothing until let go.
  await warp(-20, 24); await go(); await step(5); if (pad) { await con([1, 0, 0, 0], 1); await step(2); await con([1, 0, 0, 0]); } else if (touch) { const q = (await h.controls()).c[1]; await finger.down(2, q[0] + 9, q[1] + 9); await finger.up(2); } else await g.key('Escape');
  await step(3); b = await read(); await step(20); let c = await read(); check(c.screen === 0 && c.x > b.x + 0.7, 'and it walks on when they are shut', [b, c]); await stop();

  // The map.
  await warp(-20, 24); await map(); a = await read(); check(a.screen === 8, 'the map opens', a.screen); await go(); await step(40); b = await read(); check(b.screen === 8 && b.x > a.x + 1.3, 'the dodo walks behind the map', [a.x, b.x]); await stop(); await shot('map'); await shut();

  // Searching, and walking off.
  const caches = (await json()).raid[0].caches, box = caches.filter((k) => k.kind !== 7).sort((p, q) => q.items.length - p.items.length)[0];
  for (const [dx, dz] of [[0, 1.2], [1.2, 0], [-1.2, 0], [0, -1.2]]) { await warp(box.x + dx, box.z + dz); const k = (await h.controls()).c; if (touch) { if (k[2064]) await h.hit(2064); } else if (pad) await h.press(0); else await g.key('f'); await step(140); if ((await read()).open >= 0) break; }
  a = await read(); check(a.screen === 2 && a.open >= 0, 'a crate is searched', a); await shot('search');
  const { c: ctl } = await h.controls(), W = page.viewportSize().width, H = page.viewportSize().height;
  const outside = Object.entries(ctl).filter(([, q]) => q[0] < 0 || q[1] < 0 || q[0] + q[2] > W + 1 || q[1] + q[3] > H + 1); check(outside.length === 0, 'every control is on the glass', outside);
  if (!pad && !touch) { const q = ctl[1400]; await page.mouse.move(q[0] + 20, q[1] + 20); await step(1); await page.mouse.down(); await step(1); await page.mouse.move(640, 400); await step(2); }
  const n = await load(); let left = false;
  for (const k of ['s', 'a', 'd', 'w']) {
    if (touch) { const [dx, dy] = { s: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1] }[k]; await finger.down(1, 100, 310); for (let i = 1; i <= 5; i++) await finger.move(1, 100 + dx * i * 10, 310 + dy * i * 10); await step(60); await finger.up(1); }
    else if (pad) { const [dx, dy] = { s: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1] }[k]; await con([dx, dy, 0, 0]); await step(60); await con(); }
    else { await page.keyboard.down(k); await step(60); await page.keyboard.up(k); }
    await step(2); if ((await read()).open < 0) { left = true; break; }
  }
  b = await read(); check(left && b.screen === 0, 'walking off shuts it', b);
  if (!pad && !touch) { await step(20); check(await load() === n, 'and the button still held from dragging does not fire', [n, await load()]); await page.mouse.up(); await step(2); }
  if (pad) {
    await warp(-20, 24); await con([1, 0, 0, 0]); await step(30); const w = await read(); await step(60); const walk = far(w, await read());
    await warp(-20, 24); await con([1, 0, 0, 0], 10); await step(3); await con([1, 0, 0, 0]); await step(27); const r = await read(); await step(60); const run = far(r, await read()); check(run > walk * 1.2, 'in play, one click of the left stick keeps running', [walk, run]);
    await con([1, 0, 0, 0], 8); await step(2); await con([1, 0, 0, 0]); await step(5); const s = await read(); await step(40); const on2 = far(s, await read()); check(s.screen === 2 && on2 > walk * 40 / 60 * 1.2, 'and goes on into the pockets', [walk, on2]);
  }
  check(g.errors.length === 0, 'no errors on the page', g.errors);
  await g.browser.close(); console.log(bad ? `roam ${how}: ${bad} FAILED` : `roam ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  roam ${how}: ${String(e.stack || e).slice(0, 600)}`); process.exit(1); });
