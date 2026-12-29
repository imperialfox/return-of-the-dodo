// Going over low things with the button that rolls: the hint, the hop, its sounds, and a roll wherever there is nothing to go over.
// node tests/over.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const W = touch ? 874 : 1280, H = touch ? 402 : 720; let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  over ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const DODGE = 8, VAULT = 70, BUTTON = 2049;
(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : { dpr: +process.env.DPR || 1 }), { page, step } = g, { hit, press, controls } = hands(g, how);
  await step(5); if (pad) await press(0); if (touch) await g.tap(5, 5);
  // Nobody about, south of the Checkpoint's sandbags.
  const t = require('fs').readFileSync(`${__dirname}/data/save_v3_raid.txt`, 'utf8').trim(), j = JSON.parse(t.slice(t.indexOf('{'))), r = j.raid[0];
  r.mobs = []; r.caches = []; Object.assign(r.me, { x: 4.6, z: 9, px: 4.6, pz: 9 });
  const body = JSON.stringify(j).replace(/:1([,}])/g, ':1$1');
  if (!await page.evaluate((s) => dodo.give(0, s), `DODO 3 ${sum(body)} ${body}`)) throw new Error('the prepared save was refused');
  await step(3); await hit(900); await step(3); await hit(600); await step(5);
  await page.evaluate(() => { window.heard = []; dodo.sound.tick = (v, n) => { for (let i = 0; i + 8 < n; i += 9) if (v[i] === 8 || v[i] === 70) heard.push([v[i], v[i + 3]]); }; });
  const heard = () => page.evaluate(() => { const h = window.heard; window.heard = []; return h; });
  const me = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 64).data; return { x: v[0], z: v[1] }; }), says = async () => { await step(1); return (await words(page)).map((q) => q.s); };
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await step(70); await heard(); };
  const cdp = touch ? await page.context().newCDPSession(page) : null, down = new Map();
  const finger = async (type, id, p, n = 1) => { if (p) down.set(id, p); else down.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: type === 'touchEnd' && down.size ? 'touchMove' : type, touchPoints: [...down].map(([id, [x, y]]) => ({ id, x, y })) }); await step(n); };
  let axes = [0, 0, 0, 0];
  const con = async (b, n = 1) => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [b, axes]); await step(n); };
  // Walk a direction in the world until told to stop, and the one button, each as this device does it.
  let stop = async () => {};
  const walk = async (dx, dz) => {
    const [x, y] = await g.way(dx, dz), l = Math.hypot(x, y);
    if (pad) { axes = [x / l * 0.9, y / l * 0.9, 0, 0]; await con([]); stop = async () => { axes = [0, 0, 0, 0]; await con([]); }; }
    else if (touch) { await finger('touchStart', 1, [150, 260]); await finger('touchMove', 1, [150 + x / l * 25, 260 + y / l * 25]); await finger('touchMove', 1, [150 + x / l * 38, 260 + y / l * 38]); stop = () => finger('touchEnd', 1, null); }
    else { const k = []; if (x > 0.38) k.push('d'); if (x < -0.38) k.push('a'); if (y > 0.38) k.push('s'); if (y < -0.38) k.push('w'); for (const q of k) await page.keyboard.down(q); stop = async () => { for (const q of k) await page.keyboard.up(q); await step(1); }; }
  };
  const push = async () => {
    if (pad) { await con([1]); await con([]); }
    else if (touch) { const q = (await controls()).c[BUTTON]; const p = q ? [q[0] + q[2] / 2, q[1] + q[3] / 2] : [W - 46, H - 206]; await finger('touchStart', 2, p); await finger('touchEnd', 2, null); }
    else await g.key('Space', 1);
  };
  if (pad) await con([]); if (!touch && !pad) { const [x, y] = await g.way(0, -1); await page.mouse.move(W / 2 + x * 250, H / 2 + y * 250); }

  // In the open it is a roll, as ever.
  await warp(0, 12); await walk(0, -1); await step(20); let s = await says(); check(!s.includes('Vault'), 'nothing is offered in the open', s);
  await push(); await step(5); let h = await heard(); check(h.some((q) => q[0] === DODGE) && !h.some((q) => q[0] === VAULT), 'there the button rolls', h); await stop(); await step(60);

  // At the sandbags it goes over, and is down on the other side.
  await warp(4.6, 6.4); await walk(0, -1); await step(40); s = await says();
  if (touch) check(!s.includes('Vault'), 'the button shows it, not a sign', s); else check(s.includes('Vault'), 'the sandbags offer it', s);
  await g.shot(`${out}/over_${how}_offer.jpg`); const from = await me(); await push();
  for (const [i, n] of [[1, 5], [2, 6], [3, 6], [4, 6]]) { await step(n); if (process.env.FILM || i === 2) await g.shot(`${out}/over_${how}_${i}.jpg`); }
  await step(20); await stop(); const to = await me(); h = await heard();
  check(from.z > 5 && to.z < 3.9, 'the button goes over them', { from, to }); check(JSON.stringify(h.filter((q) => q[0] === VAULT)) === `[[${VAULT},0],[${VAULT},1]]` && !h.some((q) => q[0] === DODGE), 'once off the ground and once down, with no roll', h);
  // Known now, so no more signs.
  await warp(4.6, 6.4); await walk(0, -1); await step(40); s = await says(); check(!s.includes('Vault'), 'once done it is not offered again', s);

  // Along them it rolls and stays behind.
  await stop(); await warp(3.6, 5.5); await walk(1, 0); await step(12); await heard(); await push(); await step(30); await stop(); h = await heard(); const at = await me();
  check(h.some((q) => q[0] === DODGE) && !h.some((q) => q[0] === VAULT) && at.z > 5, 'along them it rolls', { h, at });
  check(!g.errors.length, 'no errors', g.errors); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
