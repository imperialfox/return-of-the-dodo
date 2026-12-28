// "That felt wrong", crash reports, playing a recording back, and the live readout.
// node tests/tape.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright'), { open } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const W = touch ? 874 : 1280, H = touch ? 402 : 720, S = { Play: 0, Title: 1, Pause: 9, Settings: 10, Wrong: 18 };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  tape ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };

/** A page with a database like the real one. `mode`: owner, guest (every write refused) or none. Kept in localStorage, so it outlives a reload. */
const fake = (mode) => {
  if (mode === 'none') return;
  const all = () => JSON.parse(localStorage.getItem('db') || '{}'), put = (d) => localStorage.setItem('db', JSON.stringify(d));
  const doc = (p) => ({ set: async (v) => { window.writes = (window.writes || 0) + 1; if (mode === 'guest') throw Object.assign(new Error('no'), { code: 'invalid_argument' }); if (window.offline) throw Object.assign(new Error('away'), { code: 'unavailable' }); const t = JSON.stringify(v); if (t.length > 262144) throw new Error('too large'); put({ ...all(), [p]: JSON.parse(t) }); }, delete: async () => { const d = all(); delete d[p]; put(d); } });
  const list = (c) => Object.entries(all()).filter(([p]) => p.startsWith(c + '/')).map(([p, v]) => ({ id: p.split('/')[1], data: () => v })).sort((a, b) => (a.data().at < b.data().at ? 1 : -1));
  const db = { doc, collection: (c) => ({ orderBy: () => ({ limit: (n) => ({ get: async () => ({ docs: list(c).slice(0, n) }) }) }) }) };
  window.claude = { use: async (n) => (n === 'db' ? db : null) };
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const visit = async (mode) => { const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }); await ctx.addInitScript(fake, mode); const g = await open({ ctx, browser }); await g.page.waitForFunction(() => dodo.tape && (dodo.tape.can || !dodo.tape.on)); return g; };
  let g = await visit('owner');
  const controls = () => g.page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 2048), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = Array.from(d.slice(i + 1, i + 5)); return { focus: d[0], c }; });
  const mid = (q) => [q[0] + q[2] / 2, q[1] + q[3] / 2];
  const press = async (i, n = 2) => { const set = (b) => g.page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b === i, value: b === i ? 1 : 0 })) }]; }, b); await set(i); await g.step(2); await set(-1); await g.step(n); };
  const hit = async (id) => {
    if (!pad) { const q = (await controls()).c[id]; if (!q) { await shot('lost'); throw new Error(`no control ${id} on ${await state()}`); } return touch ? g.tap(...mid(q)) : g.click(...mid(q)); }
    for (let k = 0; k < 60; k++) {
      const { focus, c } = await controls(); if (!c[id]) throw new Error(`no control ${id}`);
      if (focus === id) return press(0);
      const b = mid(c[id]), a = c[focus] ? mid(c[focus]) : [0, 0], dx = b[0] - a[0], dy = b[1] - a[1];
      await press(Math.abs(dy) < 12 || k % 5 === 4 && Math.abs(dx) > 12 ? (dx > 0 ? 15 : 14) : dy > 0 ? 13 : 12, 1);
    }
    throw new Error(`could not steer to control ${id}`);
  };
  const state = () => g.page.evaluate(() => dodo.state);
  const reports = (page = g.page) => page.evaluate(async () => {
    const inflate = async (s) => new Response(new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).json();
    const d = JSON.parse(localStorage.getItem('db') || '{}'), out = [];
    for (const [p, v] of Object.entries(d)) if (p.startsWith('reports/') && p !== 'reports/owner') out.push({ ...v, size: JSON.stringify(v).length, tape: await inflate(v.tape) });
    return out.sort((a, b) => (a.at < b.at ? 1 : -1));
  });
  const stand = () => g.page.evaluate(() => { const n = dodo.g.x.dodo_stand(dodo.g.h); return new TextDecoder().decode(dodo.g.bytes('out', 0, n).data.slice(0, n)); });
  const shot = (n) => g.shot(`${out}/tape_${how}_${n}.jpg`);

  // Out on the island from a save, moving and shooting for longer than one stretch of the recording.
  const raid = require('fs').readFileSync(require('path').join(__dirname, 'data', 'save_v3_raid.txt'), 'utf8').trim(), body = raid.slice(raid.indexOf('{')).replace(/("me":\{[^}]*"hp":)[\d.]+/, '$199999');
  const tough = `DODO 3 ${sum(body)} ${body}`; // hard to kill, so that a long romp among the staff ends when the test says
  const setOut = async (x = -20, z = 20) => {
    await g.step(5); if (pad) await press(0); if (touch) await g.tap(5, 5);
    if (!await g.page.evaluate((t) => dodo.give(0, t), tough)) throw new Error('the save was refused'); await g.step(3);
    for (let i = 0; i < 6 && (await state())[0] !== S.Play; i++) { const { c } = await controls(); await hit(c[900] ? 900 : 600); await g.step(3); }
    await g.page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await g.step(1);
  };
  /** Push a direction and fire now and then, as this device would. */
  const romp = async (n) => {
    for (let k = 0; k < n; k++) {
      if (pad) await g.page.evaluate((k) => { navigator.getGamepads = () => [{ connected: true, axes: [Math.sin(k), Math.cos(k), Math.cos(k * 2), Math.sin(k * 2)], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 7 && k % 3 === 0, value: i === 7 && k % 3 === 0 ? 1 : 0 })) }]; }, k);
      else if (touch) await g.page.evaluate((k) => { const c = document.querySelector('canvas'), f = (id, x, y) => new Touch({ identifier: id, target: c, clientX: x, clientY: y }), go = (n, l) => c.dispatchEvent(new TouchEvent(n, { changedTouches: l, touches: l, bubbles: true, cancelable: true })); if (!k) go('touchstart', [f(901, 120, 300), f(902, 700, 250)]); go('touchmove', [f(901, 120 + 50 * Math.sin(k), 300 + 50 * Math.cos(k)), f(902, 700 + 55 * Math.cos(k), 250 + 55 * Math.sin(k))]); }, k);
      else { const key = 'wdsa'[k % 4]; await g.page.mouse.move(W / 2 + 260 * Math.sin(k), H / 2 + 200 * Math.cos(k)); await g.page.keyboard.down(key); if (k % 3 === 0) { await g.page.mouse.down(); await g.step(12); await g.page.mouse.up(); } await g.step(13); await g.page.keyboard.up(key); }
      if (pad || touch) await g.step(25);
    }
    // Let go of, not unplugged: the raid pauses by itself when a controller goes.
    if (pad) await g.page.evaluate(() => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; }); if (touch) await g.page.evaluate(() => { const c = document.querySelector('canvas'), l = [901, 902].map((i) => new Touch({ identifier: i, target: c, clientX: 5, clientY: 300 })); c.dispatchEvent(new TouchEvent('touchend', { changedTouches: l, touches: [], bubbles: true, cancelable: true })); });
    await g.step(2);
  };
  await setOut(); await romp(how === 'mouse' ? 72 : 45);
  const told = await g.page.evaluate(() => ({ n: dodo.tape.raid?.length, words: dodo.tape.raid?.map((p) => p.words.reduce((a, w) => a + w.length, 0)), still: dodo.tape.raid?.[0].still.length }));
  check(told.n >= 2 && told.words[0] > 900, 'a raid is recorded in stretches', told);
  const cost = await g.page.evaluate(() => { const t = performance.now(); for (let i = 0; i < 20; i++) dodo.g.x.dodo_stand(dodo.g.h); const a = (performance.now() - t) / 20, u = performance.now(); for (let i = 0; i < 20; i++) dodo.take(0); return [a, (performance.now() - u) / 20]; });
  console.log(`      a still takes ${cost[0].toFixed(1)} ms, a save ${cost[1].toFixed(1)} ms`);

  // "That felt wrong": from the key, or from the pause menu for a thumb or a controller.
  const before = await stand();
  if (how === 'mouse') { await g.key('p', 1); } else { if (pad) await press(9); else await hit(2512); await shot('pause'); await hit(609); }
  await g.step(2);
  check((await state())[0] === S.Wrong && (await state())[5] === 1, 'the report panel opens and the raid stands still', await state());
  await shot('wrong');
  if (how === 'mouse') {
    check(await g.page.evaluate(() => document.activeElement.id === 'ask' && !document.activeElement.value), 'the text box is ready and empty');
    await g.page.keyboard.type('keys went dead, p and w'); await g.step(2);
  }
  await hit(1400); await shot('wrong_filled');
  if (how === 'mouse') { await g.page.keyboard.press('Enter'); await g.step(2); }
  if ((await state())[0] === S.Wrong) await hit(1406);
  await g.page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('db') || '{}')).length > 1); await g.step(3); await shot('kept');
  check((await state())[0] === (how === 'mouse' ? S.Play : S.Pause), 'and closes to where it was', await state());
  let [r] = await reports();
  check(r.kind === 'wrong' && r.why === 'Controls stopped' && (how !== 'mouse' || r.note === 'keys went dead, p and w'), 'the report says what the player said', r);
  check(r.size < 120000 && r.build.length === 8 && r.run && r.commit && !r.commit.startsWith('__'), `it is small (${Math.round(r.size / 1000)} KB) and says which build`, [r.size, r.build, r.run, r.commit]);
  const kinds = new Set(r.tape.events.map((e) => e[1]));
  check(kinds.has('game') && kinds.has({ mouse: 'down', touch: 'touchstart', pad: 'game' }[how]), 'it has what was pressed and what the game was given', [...kinds]);
  check(!JSON.stringify(r.tape.events).includes('dead') && !r.tape.events.some((e) => e[1] === 'down' && e[2] === 'KeyY'), 'but not the letters typed in the box');

  // Played back, it ends exactly where the player stopped.
  const playBack = (tape) => g.page.evaluate((raid) => dodo.replay(raid.map((p) => { const b = Uint8Array.from(atob(p.words), (c) => c.charCodeAt(0)); return { still: p.still, words: new Uint32Array(b.buffer) }; })), tape.raid);
  const rest = await stand(), save = (await g.page.evaluate(() => dodo.take(0))).slice(0, 4000);
  check(await playBack(r.tape), 'the recording can be watched'); await g.step(30); await shot('watch');
  const mine = await g.page.evaluate(() => dodo.take(0));
  check(mine.slice(0, 4000) === save, 'what would be saved is still the real game');
  for (let i = 0; i < 80; i++) { await g.step(60); if (await g.page.evaluate(() => { const c = document.querySelector('canvas'); void c; return dodo.g.floats('probe', 9, 4).data[4] >= 0 && window.lastT === (window.lastT = dodo.g.floats('probe', 9, 4).data[4]); })) break; }
  await shot('watch_end');
  check(await stand() === before, 'and ends exactly as it was played, to the last bit', [(await stand()).slice(0, 200), before.slice(0, 200)]);
  await hit(1503); await g.step(3);
  check(await stand() === rest, 'leaving it brings the real raid back');

  // The live readout.
  if (how === 'mouse') {
    await g.page.evaluate(() => { const s = JSON.parse(dodo.take(1)); delete s.readout; delete s.tunes; dodo.give(1, JSON.stringify(s)); });
    check(await g.page.evaluate(() => JSON.parse(dodo.take(1)).readout === 0), 'settings from before the readout load, with it off');
  }
  await g.page.evaluate(() => { let t = 1000; for (let i = 0; i < 200; i++) dodo.meter.picture(t += i % 40 === 39 ? 70 : 8.333, i % 40 === 39 ? 70 : 8.333); });
  if ((await state())[0] === S.Play) { if (pad) await press(9); else if (touch) await hit(2512); else await g.key('Escape'); }
  await hit(601); await g.step(2); await hit(711); await shot('settings');
  check(await g.page.evaluate(() => JSON.parse(dodo.take(1)).readout === 1), 'the readout can be switched on');
  if (pad) { await press(1); await press(1); } else if (touch) { await hit(1); await hit(600); } else { await g.key('Escape'); await g.key('Escape'); }
  if ((await state())[0] === S.Pause) await hit(600);
  if (how === 'mouse') await g.page.keyboard.down('w'); await g.step(3); await shot('readout'); if (how === 'mouse') await g.page.keyboard.up('w');
  const m = await g.page.evaluate(() => dodo.meter.show);
  check(m[0] > 85 && m[0] < 121 && m[1] === 70, 'it shows the real rate and the longest wait', m);

  // The game breaks in the middle of a tick: the dodo is suddenly nowhere on the map.
  await romp(3);
  const n0 = (await reports()).length;
  await g.page.evaluate(() => { window.offline = true; dodo.g.x.dodo_debug_warp(dodo.g.h, 1e30, 1e30, 0, 60); const t = performance.now(); dodo.last = t - 40; dodo.loop(t); dodo.loop(t + 40); });
  await g.page.waitForTimeout(400);
  check(await g.page.evaluate(() => document.body.classList.contains('failed')), 'a broken game says so');
  check((await reports()).length === n0, 'with no connection the report waits');
  await g.page.screenshot({ path: `${out}/tape_${how}_broken.jpg` });
  await g.page.reload(); await g.page.waitForFunction(() => window.dodo?.tape?.can); await g.page.evaluate(() => { dodo.draw = () => {}; }); await g.page.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem('db'))).some((v) => v.kind === 'crash'), null, { timeout: 5000 }).catch(() => {});
  [r] = await reports();
  check(r?.kind === 'crash' && /stopped/.test(r.error) && /wasm/.test(r.stack) && r.last.length > 0 && r.tape.raid.length > 0, 'and is sent on the next visit, with the tick it broke on', r && [r.kind, r.error, r.stack, r.last, r.tape.raid.length]);
  check(await g.page.evaluate(async () => !(await dodo.store.get('report'))), 'once');
  check(!g.errors.filter((e) => !/The game stopped|unreachable/.test(e)).length, 'no other page errors', g.errors);

  // Somebody else's visit, and a copy with nowhere to keep anything.
  for (const mode of ['guest', 'none']) {
    g = await visit(mode); await setOut(); await romp(3);
    const q = await g.page.evaluate(async () => ({ on: dodo.tape.on, events: dodo.tape.events.length, raid: dodo.tape.raid, writes: window.writes || 0, kept: await dodo.store.get('report'), db: localStorage.getItem('db') }));
    check(!q.on && !q.events && !q.raid && q.writes <= 1 && !q.kept && !q.db, `${mode}: nothing is recorded or kept`, q);
    if (how === 'mouse') { await g.key('p'); check((await state())[0] === S.Play, `${mode}: the key only says why not`); await shot(mode); }
    check(!g.errors.length, `${mode}: no page errors`, g.errors);
  }
  await browser.close(); console.log(bad ? `tape ${how}: ${bad} FAILED` : `tape ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(String(e.stack || e).slice(0, 700)); process.exit(1); });
