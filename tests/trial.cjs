// Opening straight into something to try out, by the end of the address, and that the player's own game is neither touched nor written over by it.
// node tests/trial.cjs [mouse|touch] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words, line, has } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch';
const S = { Play: 0, Title: 1, Pause: 9, Place: 38 };
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  trial ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
(async () => {
  const base = `http://localhost:${process.env.PORT || 8099}/dist/index.html?still&brief&seed=5`, size = touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {};
  const g = await open(size), { page, step } = g, { hit, controls } = hands(g, how);
  const stored = () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('return-of-the-dodo', 1); r.onsuccess = () => { const s = r.result.transaction('text').objectStore('text'), out = {}; s.openCursor().onsuccess = (e) => { const c = e.target.result; if (!c) { r.result.close(); ok(out); return; } if (/^(save-|night$|trip|moments$)/.test(c.key)) out[c.key] = JSON.stringify(c.value); c.continue(); }; }; }));
  const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 1024), d = Array.from(v.data.slice(0, 12)); return { x: d[0], z: d[1], hp: d[2], cash: d[5], screen: dodo.state[0], phase: dodo.state[6], on: dodo.state[23], held: !!dodo.store.held, own: dodo.take(0).replace(/"latch":\w+/, '') }; });
  const says = async (s) => { await step(1); const all = (await words(page)).map((w) => w.s); return has(all.join(' | '), s) || has(all.join(' '), s); };
  const go = async (hash) => {
    await page.goto('about:blank'); await page.goto(`${base.replace('?still', '?still&unrehearsed')}${hash}`); await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 });
    await page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); }); await step(20); if (touch) await g.tap(5, 5);
  };
  const pause = async () => { if (touch) await hit(2512); else await g.key('Escape'); };

  // A game of the player's own, and a night left in the mill, both written down.
  await step(20); if (touch) await g.tap(5, 5); await hit(901); await step(30); await pause(); await hit(613); await hit(3461); await step(60 * 9); await page.evaluate(() => dodo.frame(0.001, true)); await page.waitForTimeout(500);
  const before = await stored(); check(before.night && (before['save-a'] || before['save-b']), 'there is a game and a night to lose', Object.keys(before));
  await go(''); const own = (await read()).own; let s = await read(); check(s.screen === S.Title && !s.held, 'an ordinary address opens the title', s.screen);
  await go('#try-nothing-like-it'); s = await read(); check(s.screen === S.Title && !s.held, 'and so does one that names nothing', [s.screen, s.held]);

  const LOOK = { 'tall-grass': line('try.tall-grass'), 'gun-tuning': line('try.gun-tuning'), friends: line('try.friends'), 'rum-still': '% damage, ', engine: 'light the fire', 'motion-blur': line('try.motion-blur'), sneaking: line('try.sneaking'), 'sneak-coat': line('try.coat'), 'sneak-lantern': line('try.lantern'), 'sneak-barrel': line('try.barrel'), 'sneak-pebble': line('try.pebble'), cartographer: line('try.cartographer'), factor: line('try.factor'), 'sticky-tins': line('try.sticky'), limelight: line('try.limelight'), moving: line('try.moving'), vaulting: line('try.vault'), 'new-island': line('try.new-island'), looting: line('try.loot'), sprint: line('try.sprint'), heavy: line('try.heavy'), breakables: line('try.breakables'), lights: line('try.lights'), drops: line('try.drops'), drag: line('try.drag'), piano: line('try.piano'), 'clerks-coast': line('try.clerks-coast'), 'clerks-hills': line('try.clerks-highlands'), 'clerks-ship': line('try.clerks-wreck'), ground: line('try.ground'), steps: line('try.mud'), idle: line('try.idle'), 'gun-feel': line('try.weight'), 'close-calls': line('try.close-calls'), reloading: line('try.reload'), hurt: line('try.drawn-hits'), writing: line('try.writing'), 'low-health': line('try.low-health'), hurdles: line('try.hurdles'), 'home-piano': line('try.home-piano'), 'home-edit': 'Arrange the Nest' };
  for (const [name, word] of Object.entries(LOOK)) {
    await go(`#try-${name}`); s = await read(); check(s.screen === (name === 'home-edit' ? S.Place : S.Play) && s.phase === (name.startsWith('home-') ? 0 : 1) && s.on === 1 && s.held, `${name} opens at once`, s);
    check(await says(word), `${name} says what there is to do`, (await words(page)).map((w) => w.s));
    const corner = (await words(page)).filter((w) => w.x < (touch ? 230 : 320) && w.y < 230).map((w) => w.s).join(' ');
    if (name !== 'home-edit') check(corner.includes('?'), `${name} pins its question to the top left`, corner); await g.shot(`${out}/trial_${how}_${name}.jpg`);
    if (name.startsWith('clerks-')) check(await page.evaluate((k) => [0, 10].every((twin) => [0, 1, 2, 3, 4, 5, 6, 7, 8].every((part) => dodo.r.meshes.has(5000 + k * 30 + twin + part))), ['coast', 'hills', 'ship'].indexOf(name.slice(7))), `${name}: every part of him is on the card, or he would be invisible`);
    await step(60 * 10); await page.evaluate(() => dodo.frame(0.001, true)); await page.waitForTimeout(400);
    check(JSON.stringify(await stored()) === JSON.stringify(before), `${name} writes nothing over the player's own`);
    check((await read()).own === own, `${name} leaves the player's own game alone`);
  }

  // Had again as often as anyone likes: by key, by button and from the pause menu, always from the same place.
  await go('#try-sneaking'); const start = await read();
  const same = async (n, how) => { s = await read(); check(s.phase === 1 && s.on === 1 && s.held && Math.hypot(s.x - start.x, s.z - start.z) < 0.6 && await says(new RegExp(line('try.again').source.replace('.*?', n))), `${how} gives try ${n} from the same place`, [s, (await words(page)).map((w) => w.s)]); };
  const wander = async () => { if (!touch) await page.keyboard.down('s'); await step(90); if (!touch) { await page.keyboard.up('s'); s = await read(); check(Math.hypot(s.x - start.x, s.z - start.z) > 1, 'the dodo walks off', s); } };
  await wander(); if (touch) { await g.tap(size.size.width - 98, 92); await step(5); } else await g.key('Backspace'); await same(2, touch ? 'the button' : 'Backspace');
  await g.shot(`${out}/trial_${how}_again.jpg`);
  await wander(); await pause(); await g.shot(`${out}/trial_${how}_pause.jpg`); await hit(3415); await step(5); await same(3, 'the pause menu');
  await pause(); await hit(607); await step(5); await page.waitForTimeout(500); await step(5); s = await read(); check(s.screen === S.Title && !s.held && s.own === own, 'and leaving it gives the real game back', s);

  // Lost, tried again, and left: back at the title with everything as it was, and from then on it is written down as usual.
  await go('#try-engine'); await page.evaluate(() => dodo.g.x.dodo_debug_night(dodo.g.h, 25, 0, 2, 9));
  for (let i = 0; i < 200 && (await read()).phase === 1; i++) await step(60);
  await step(700); if (touch) await g.tap(40, 200); else await g.click(40, 200); await step(40); check(await says('Try again'), 'a lost try can be had again'); await hit(3462); s = await read(); check(s.phase === 1 && s.on === 1 && await says('light the fire'), 'from the same place', s);
  // Meanwhile the player's own game went on in another tab.
  await page.evaluate(async () => { const all = await dodo.store.saves(); dodo.store.held = false; await dodo.store.put(all[0].slot === 'save-a' ? 'save-b' : 'save-a', { n: dodo.store.n + 5, at: Date.now(), text: all[0].text }); dodo.store.held = true; });
  await pause(); await hit(612); await hit(612); await step(5); await page.waitForTimeout(500); await step(5); s = await read();
  check(s.screen === S.Title && s.on === 0 && !s.held && s.own === own, 'leaving it gives the title and the real game back', [s.screen, s.on, s.held, s.own === own]);
  check((await stored()).night === before.night && await page.evaluate(() => dodo.store.n) >= 5, 'the newest copy was read again');
  await hit(910); check(await says('Carry on with'), 'the night still waits');
  const lost = await page.evaluate(() => JSON.parse(dodo.take(1)).best); check(lost.every((n) => n === 0), 'no shift reached in a try is a record', lost);
  if (g.errors.length) check(false, 'no errors on the page', g.errors);
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
