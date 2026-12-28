// The small touches: a twirl standing still, a burst out of a roll, kills in a row, rupees and pick-ups.
// node tests/fidget.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const W = touch ? 874 : 1280, H = touch ? 402 : 720; let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  fidget ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : { dpr: 2 }), { page, step } = g, { hit } = hands(g, how);
  await step(5); if (pad) await hands(g, how).press(0); if (touch) await g.tap(5, 5);
  // An empty field, with three heaps of what bodies leave behind.
  const t = require('fs').readFileSync(`${__dirname}/data/save_v3_raid.txt`, 'utf8').trim(), j = JSON.parse(t.slice(t.indexOf('{'))), r = j.raid[0];
  const it = (id, n) => ({ id, n, cond: 1, load: 0, round: 0, fit: 0 }), heap = (x, items) => ({ kind: 7, x, z: 42, yaw: 0, items: [...items, ...Array(8 - items.length).fill(it(0, 0))], known: 8, search: 0, breed: 0 });
  r.mobs = []; r.caches = [heap(-24, [it(28, 90)]), heap(-28, [it(28, 5)])]; Object.assign(r.me, { x: -20, z: 30, px: -20, pz: 30 });
  const body = JSON.stringify(j).replace(/:1([,}])/g, ':1$1');
  if (!await page.evaluate((s) => dodo.give(0, s), `DODO 3 ${sum(body)} ${body}`)) throw new Error('the prepared save was refused');
  await step(3); await hit(900); await step(3); await hit(600); await step(5);
  // What is heard, as the page is told it.
  await page.evaluate(() => { window.heard = []; dodo.sound.tick = (v, n) => { for (let i = 0; i + 4 < n; i += 5) heard.push(Array.from(v.slice(i, i + 5))); }; });
  const heard = async (k) => { const a = await page.evaluate(() => { const h = window.heard; window.heard = []; return h; }); return k === undefined ? a : a.filter((q) => q[0] === k); };
  const me = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 64).data; return { x: v[0], z: v[1] }; }), away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await step(20); };
  const cdp = touch ? await page.context().newCDPSession(page) : null, held = new Map();
  // A finger that lifts while another stays down is a move without it, in this protocol.
  const finger = async (type, id, p, n = 1) => { if (p) held.set(id, p); else held.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: type === 'touchEnd' && held.size ? 'touchMove' : type, touchPoints: [...held].map(([id, [x, y]]) => ({ id, x, y })) }); await step(n); };
  const con = async (b, a = [0, 0, 0, 0], n = 1) => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [b, a]); await step(n); };
  const twirl = async (n = 2) => { if (pad) { await con([10]); await con([], undefined, n); } else if (touch) { await finger('touchStart', 1, [150, 260], 3); await finger('touchEnd', 1, null, n); } else await g.key('y', n); };
  const [ux, uy] = await g.way(0, -1);
  if (pad) await con([]); if (!touch && !pad) await page.mouse.move(640, 200); await step(90);

  // The twirl.
  await heard(); const a = await me(); await twirl(); let h = await heard(61);
  check(h.length === 1, 'a twirl starts, and is heard once', h); await step(8); await g.shot(`${out}/fidget_${how}_twirl.jpg`); await step(50);
  for (let i = 0; i < 2; i++) { await twirl(); await step(45); } h = await heard(61); check(h.length === 2 && away(a, await me()) < 0.05, 'two more, and the dodo has not left its spot', h);
  await twirl(1); await twirl(1); await twirl(1); await step(90); h = await heard(61); check(h.length >= 1 && h.length <= 2, 'pressed in a hurry they do not pile up', h.length);
  // Not on the move.
  const walk = async (n, far = 0.8) => { if (pad) await con([], [ux * far, uy * far, 0, 0], n); else if (touch) { await finger('touchStart', 1, [150, 260]); await finger('touchMove', 1, [150 + ux * 40 * far, 260 + uy * 40 * far], n); } else await page.keyboard.down('w'), await step(n); };
  const stop = async () => { if (pad) await con([], undefined, 40); else if (touch) await finger('touchEnd', 1, null, 40); else { await page.keyboard.up('w'); await step(40); } };
  await walk(20); await heard(); if (pad) { await con([10], [ux * 0.8, uy * 0.8, 0, 0]); await con([], [ux * 0.8, uy * 0.8, 0, 0], 4); } else if (!touch) await g.key('y', 4); else await step(4);
  await stop(); h = await heard(61); check(!h.length, 'none on the move, nor when a walk ends', h);
  if (touch) { await finger('touchStart', 1, [150, 260], 30); await finger('touchEnd', 1, null, 20); h = await heard(61); check(!h.length, 'a thumb that only rests asks for nothing', h); }

  // Out of a roll and on.
  const roll = async (run) => {
    await warp(-20, 34); await heard(); const far = run ? 3 : 0.8;
    if (pad) { await con([], [ux, uy, 0, 0], 3); if (run) await con([10], [ux, uy, 0, 0]); await con([], [ux, uy, 0, 0], 20); await con([1], [ux, uy, 0, 0], 2); await con([], [ux, uy, 0, 0], 50); }
    else if (touch) { await walk(23, far); const q = (await hands(g, how).controls()).c[2000 + DODGE]; await finger('touchStart', 2, [q[0] + q[2] / 2, q[1] + q[3] / 2], 2); await finger('touchEnd', 2, null, 50); }
    else { if (run) await page.keyboard.down('Shift'); await page.keyboard.down('w'); await step(23); await g.key(' ', 50); }
    await stop(); if (!touch && !pad) await page.keyboard.up('Shift'); return heard(8);
  };
  const DODGE = +(/T_DODGE[^=]*= *(\d+)/.exec(require('child_process').execSync(`grep -rhE "T_DODGE: " ${__dirname}/../game/app`).toString()) || [])[1];
  const slow = await roll(false), fast = await roll(true); const kinds = (l) => l.map((q) => q[3]);
  check(slow.length === 1 && kinds(slow)[0] === 0, 'a roll out of a walk is only a roll', slow); check(fast.length === 2 && kinds(fast)[1] === 1, 'a roll into a run ends in a burst', fast);

  // Rupees off the ground.
  await warp(-22, 42); await heard(); await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -23.6, 42, 0, 60)); await step(16); h = await heard(29);
  check(h.length === 1 && h[0][3] === 90 && h[0][4] === 1, 'rupees come in with a sum', h); await g.shot(`${out}/fidget_${how}_rupees.jpg`); await step(60);

  // Kills in a row, on a night where one hit is enough.
  if (how === 'mouse') {
    const g = await open({ dpr: 2 }), { page, step } = g, { hit } = hands(g, how); await step(20); await hit(901); await step(30); await g.key('Escape'); await hit(613); await hit(3461); await step(30);
    const night = (...a) => page.evaluate((a) => dodo.g.x.dodo_debug_night(dodo.g.h, ...a), a);
    await night(4, 3000, 1, 0); let top = 0, first = null, low = [];
    for (let i = 0; i < 260 && top < 3; i++) {
      const m = await page.evaluate(() => { const v = dodo.g.floats('probe', 9, 1024), d = v.data, l = []; for (let i = 0; i < d[11]; i++) { const q = d.slice(12 + i * 6, 18 + i * 6); if (q[2] > 0) l.push({ d: Math.hypot(q[0] - d[0], q[1] - d[1]), sx: q[4], sy: q[5] }); } return l.sort((a, b) => a.d - b.d)[0]; });
      if (m && m.d < 9) { await page.mouse.move((m.sx + 1) * 640, (1 - m.sy) * 360 - 25); await page.mouse.down(); await step(3); await page.mouse.up(); } await step(4);
      const w = (await words(page)).filter((q) => /^x\d+$/.test(q.s)); if (new Set(w.map((q) => q.s)).size > 1) low.push(w);
      if (w.length && +w[0].s.slice(1) > top) { top = +w[0].s.slice(1); if (!first) first = w[0]; if (top >= 3) await g.shot(`${out}/fidget_row.jpg`); }
    }
    check(top >= 2 && !low.length, 'kills in a row are counted, on one line', { top, low });
    await night(0, 3000, 1, 2); await step(14); const up = (await words(page)).map((q) => q.s);
    check(up.some((q) => q.includes('EXTINCT')) && !up.some((q) => /^x\d+$/.test(q)), 'a certificate for everybody is not a row', { state: await page.evaluate(() => dodo.state), up });
    check(!g.errors.length, 'no faults at night', g.errors); await g.browser.close();
  }
  check(!g.errors.length, 'no faults', g.errors);
  await g.browser.close(); console.log(bad ? `${how}: ${bad} FAILED` : `${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  fidget ${how}: ${String(e.stack || e).slice(0, 400)}`); process.exit(1); });
