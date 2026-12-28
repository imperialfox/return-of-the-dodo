// "That felt wrong", crash reports, playing a recording back, and the live readout.
// node tests/tape.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright'), { open, fake, hands } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const W = touch ? 874 : 1280, H = touch ? 402 : 720, S = { Play: 0, Title: 1, Pause: 9, Settings: 10, Wrong: 18 };
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  tape ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const visit = async (mode) => { const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }); await ctx.addInitScript(fake, mode); const g = await open({ ctx, browser }); await g.page.waitForFunction(() => dodo.tape && (dodo.tape.can || !dodo.tape.on)); return g; };
  let g = await visit('owner');
  let { controls, press, hit, setOut, romp } = hands(g, how);
  const state = () => g.page.evaluate(() => dodo.state);
  const reports = (page = g.page) => page.evaluate(async () => {
    const inflate = async (s) => new Response(new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).json();
    const d = JSON.parse(localStorage.getItem('db') || '{}'), out = [];
    for (const [p, v] of Object.entries(d)) if (p.startsWith('reports/') && p !== 'reports/owner') out.push({ ...v, size: JSON.stringify(v).length, tape: await inflate(v.tape) });
    return out.sort((a, b) => (a.at < b.at ? 1 : -1));
  });
  const stand = () => g.page.evaluate(() => { const n = dodo.g.x.dodo_stand(dodo.g.h); return new TextDecoder().decode(dodo.g.bytes('out', 0, n).data.slice(0, n)); });
  const shot = (n) => g.shot(`${out}/tape_${how}_${n}.jpg`);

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
    g = await visit(mode); ({ controls, press, hit, setOut, romp } = hands(g, how)); await setOut(); await romp(3);
    const q = await g.page.evaluate(async () => ({ on: dodo.tape.on, events: dodo.tape.events.length, raid: dodo.tape.raid, writes: window.writes || 0, kept: await dodo.store.get('report'), db: localStorage.getItem('db') }));
    check(!q.on && !q.events && !q.raid && q.writes <= 1 && !q.kept && !q.db, `${mode}: nothing is recorded or kept`, q);
    if (how === 'mouse') { await g.key('p'); check((await state())[0] === S.Play, `${mode}: the key only says why not`); await shot(mode); }
    check(!g.errors.length, `${mode}: no page errors`, g.errors);
  }
  await browser.close(); console.log(bad ? `tape ${how}: ${bad} FAILED` : `tape ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(String(e.stack || e).slice(0, 700)); process.exit(1); });
