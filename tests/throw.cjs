// Throwing with a real mouse and keyboard, thumbs, or a controller. node tests/throw.cjs [mouse|touch|pad] [folder for pictures]
const { open } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, name, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  ${how}: ${name}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g;
  await step(5);
  await page.evaluate(() => {
    const t = dodo.take(0), j = JSON.parse(t.slice(t.indexOf('{'))), it = (id, n) => ({ id, n, cond: 1, load: 0, round: 0 });
    [2, 3, 4].forEach((k, i) => { j.pro.pack[k] = it(36 + i, 3); });
    const b = JSON.stringify(j); let h = 0xcbf29ce484222325n;
    for (let i = 0; i < b.length; i++) h = ((h ^ BigInt(b.charCodeAt(i))) * 0x100000001b3n) & 0xffffffffffffffffn;
    if (!dodo.give(0, `DODO 1 ${h} ${b}`)) throw new Error('the prepared save was refused');
  });
  const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = Array.from(v.data.slice(0, v.n)); return { x: d[0], z: d[1], hp: d[2], kills: d[8], screen: dodo.state[0], phase: dodo.state[6], mobs: Array.from({ length: d[11] }, (_, i) => { const q = 12 + i * 6; return { i, x: d[q], z: d[q + 1], hp: d[q + 2], kind: d[q + 3], sx: d[q + 4], sy: d[q + 5] }; }) }; });
  const pack = () => page.evaluate(() => { const t = dodo.take(0), p = JSON.parse(t.slice(t.indexOf('{'))).pro.pack; return [36, 37, 38].map((id) => p.filter((q) => q.id === id).reduce((a, q) => a + q.n, 0)); });
  const at = (id) => page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
  // How many drawn puffs of one kind sit near a spot. The rules and the picture must agree on where a cloud is.
  await page.evaluate(() => { const d = dodo.r, draw = d.draw.bind(d); d.draw = (f, w, h) => { window.puffs = Array.from(f.dust.subarray(0, f.dustCount)); draw(f, w, h); }; });
  const puffs = (kind, x, z, r) => page.evaluate(([kind, x, z, r]) => { let n = 0; for (let i = 0; i < window.puffs.length; i += 14) { const b = window.puffs; if (b[i + 7] === kind && Math.hypot(b[i] - x, b[i + 2] - z) < r) n++; } return n; }, [kind, x, z, r]);
  // Where the rules say it lies: a throw at somebody behind a wall ends at the wall.
  const lies = () => page.evaluate(() => { const t = dodo.take(6), q = JSON.parse(t.slice(t.indexOf('{'))).patches.at(-1); return q ?? { x: 1e6, z: 1e6 }; });
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const finger = async (type, p, n = 2) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ id: 1, x: p[0], y: p[1] }] : [] }); await step(n); };
  const con = async (b, a = [0, 0, 0, 0], n = 3) => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [b, a]); await step(n); };
  const hit = async (id) => { const p = await at(id); if (!p) throw new Error(`no control ${id}`); if (touch) { await finger('touchStart', p); await finger('touchEnd', null, 4); } else await g.click(...p); };
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 5), [x, z]); await step(20); };
  await step(3); await hit(900); await warp(-0.6, 3.4);
  if (touch) await hit(2064); else await g.key('f', 6);
  await hit(400); await hit(410); await hit(800);
  if (pad) await con([]);

  // A post of clerks, from throwing distance and a clear side.
  let s = await read();
  const m = s.mobs.filter((q) => q.kind === 0).map((q) => ({ ...q, near: s.mobs.filter((o) => Math.hypot(o.x - q.x, o.z - q.z) < 5).length })).sort((a, b) => b.near - a.near)[0];
  const next = async () => { if (touch) await hit(6096); else if (pad) { await con([15]); await con([]); } else await g.key('x'); };
  const toss = async (name) => {
    s = await read(); const q = s.mobs[m.i], [dx, dz] = await g.way(q.x - s.x, q.z - s.z), l = Math.hypot(dx, dz);
    if (touch) {
      const p = await at(4048); if (!p) throw new Error('no throw button');
      const k = 58 * (0.25 + 0.9 * (l - 2) / 10) * 0.95; await finger('touchStart', p); await finger('touchMove', [p[0] + dx / l * k * 0.5, p[1] + dz / l * k * 0.5]); await finger('touchMove', [p[0] + dx / l * k, p[1] + dz / l * k], 16);
      if (name) await g.shot(`${out}/throw_${how}_${name}_aim.jpg`); await finger('touchEnd', null, 1);
    } else if (pad) {
      const k = (0.25 + 0.9 * (l - 2) / 10) / 1.15, a = [0, 0, dx / l * k, dz / l * k]; await con([5], a, 18);
      if (name) await g.shot(`${out}/throw_${how}_${name}_aim.jpg`); await con([], a, 1);
    } else {
      await page.mouse.move((q.sx + 1) * 640, (1 - q.sy) * 360); await page.keyboard.down('g'); await step(18);
      if (name) await g.shot(`${out}/throw_${how}_${name}_aim.jpg`); await page.keyboard.up('g'); await step(1);
    }
  };
  await warp(m.x - 5, m.z + 5);
  const p0 = await pack(), k0 = (await read()).kills, hurt0 = (await read()).mobs.reduce((a, q) => a + Math.max(q.hp, 0), 0);
  await toss('powder'); await step(60); await g.shot(`${out}/throw_${how}_ring.jpg`); await step(31); await g.shot(`${out}/throw_${how}_bang.jpg`); await step(20);
  s = await read(); let p1 = await pack();
  check(p1[0] === p0[0] - 1, 'one tin leaves the pack', [p0, p1]);
  // On some islands the post stands behind a wall from there, and the tin rightly stops at it. Then once more from the other side.
  if (s.phase === 1 && s.mobs.reduce((a, q) => a + Math.max(q.hp, 0), 0) >= hurt0 - 20) { await warp(m.x + 5, m.z + 5); await toss(); await step(111); s = await read(); p1 = await pack(); }
  check(s.mobs.reduce((a, q) => a + Math.max(q.hp, 0), 0) < hurt0 - 20, 'and hurts somebody', { kills: s.kills - k0 });
  if (s.phase !== 1) throw new Error('died too early to go on');
  await next(); await warp(m.x + 5, m.z + 5); await toss('chilli'); await step(75); await g.shot(`${out}/throw_${how}_cloud.jpg`);
  const there = await lies(), smoke = await puffs(0, there.x, there.z, 4); check(smoke >= 30, 'the cloud is drawn where it lies', smoke);
  p1 = await pack(); check(p1[1] === p0[1] - 1, 'the next one is chilli', p1);
  await next(); await warp(m.x, m.z + 7); await toss(); await step(75); await g.shot(`${out}/throw_${how}_fire.jpg`);
  const hot = await lies(), flame = await puffs(5, hot.x, hot.z, 4); check(flame >= 20, 'the fire is drawn where it burns', flame);
  p1 = await pack(); check(p1[2] === p0[2] - 1, 'and then burning rum', p1);
  if (touch) { const q0 = await pack(); await hit(4048); await step(40); const q1 = await pack(); check(q1.reduce((a, b) => a + b) === q0.reduce((a, b) => a + b) - 1, 'a plain tap throws too', [q0, q1]); }
  if (touch) {
    // Things to throw and something in reach: the most buttons a thumb ever has. Each answers 5 units past its edge, and no touch may press two.
    await warp(-56.5, -14.3); const c = await page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = Array.from(v.data.slice(0, v.n)), c = []; for (let i = 1; i < d.length; i += 5) if (d[i] > 2000 && !(d[i] >= 3340 && d[i] < 3370)) c.push({ id: d[i] - 2000, x: d[i + 1] + d[i + 3] / 2, y: d[i + 2] + d[i + 4] / 2, r: d[i + 3] / 2 }); return c; });
    check([64, 2048, 4096].every((id) => c.some((q) => q.id === id)), 'use, throw and swap are all up', c.map((q) => q.id));
    const clash = []; c.forEach((p, i) => c.slice(i + 1).forEach((q) => { const gap = Math.hypot(p.x - q.x, p.y - q.y) - p.r - q.r - 10; if (gap < -0.5) clash.push([p.id, q.id, Math.round(gap)]); }));
    const bar = await page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = Array.from(v.data.slice(0, v.n)), c = []; for (let i = 1; i < d.length; i += 5) if (d[i] >= 3340 && d[i] < 3370) c.push(d.slice(i, i + 5)); return c; });
    bar.forEach(([id, x, y, w, h]) => c.forEach((p) => { const gap = Math.hypot(Math.max(x - p.x, 0, p.x - x - w), Math.max(y - p.y, 0, p.y - y - h)) - p.r - 5; if (gap < 0) clash.push([id, p.id, Math.round(gap)]); }));
    check(bar.length >= 3, 'the hotbar is up as well', bar.length);
    check(!clash.length, 'no touch presses two buttons', clash); await g.shot(`${out}/throw_${how}_buttons.jpg`);
  }
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `${how}: ${bad} FAILED` : `${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  ${how}: ${String(e.stack || e).slice(0, 400)}`); process.exit(1); });
