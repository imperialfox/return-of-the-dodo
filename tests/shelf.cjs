// Whole trips watched again, moments to go back to, and what trips add up to.
// node tests/shelf.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright'), fs = require('fs'), { open, fake, hands } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const W = touch ? 874 : 1280, H = touch ? 402 : 720, S = { Play: 0, Title: 1, Pause: 9, Over: 12, Shelf: 19 };
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  shelf ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const visit = async (mode, ctx) => { if (!ctx) { ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block', acceptDownloads: true }); await ctx.addInitScript(fake, mode); } const g = await open({ ctx, browser }); await g.page.waitForFunction(() => dodo.tape && (dodo.shelf.db || !dodo.tape.on)); return g; };
  let g = await visit('owner'), { controls, press, hit, setOut, romp } = hands(g, how);
  const state = () => g.page.evaluate(() => dodo.state), shot = (n) => g.shot(`${out}/shelf_${how}_${n}.jpg`);
  const stand = () => g.page.evaluate(() => { const n = dodo.g.x.dodo_stand(dodo.g.h); return new TextDecoder().decode(dodo.g.bytes('out', 0, n).data.slice(0, n)); });
  const pause = async () => { if ((await state())[0] !== S.Play) return; if (pad) await press(9); else if (touch) await hit(2512); else await g.key('Escape'); await g.step(2); };
  const toShelf = async () => { await pause(); await hit(610); await g.step(3); };
  const settled = () => g.page.evaluate(() => dodo.shelf.busy).then(() => g.page.waitForTimeout(150));
  const watching = async () => { await g.page.waitForFunction(() => { dodo.frame(1 / 60, false); return dodo.state[10] === 4; }, null, { timeout: 8000 }); };
  const toEnd = async () => { let was = -1; for (let i = 0; i < 200; i++) { await g.step(30); const t = await g.page.evaluate(() => dodo.g.floats('probe', 9, 4).data[4]); if (t === was) return; was = t; } throw new Error('the recording does not end'); };

  // A trip long enough to have a place to jump to, with a visit to the test room and a closed page on the way.
  await setOut(); await romp(60);
  await pause(); const mid = await stand();
  await hit(606); await g.step(10); check(await stand() !== mid, 'in the test room'); await g.page.evaluate(() => {}); if (pad) await press(13); else if (touch) await hit(2256); else await g.key('m'); await hit(3130); await hit(3151); await g.step(90); await pause(); await hit(607); await g.step(3);
  check(await stand() === mid, 'and back');
  await hit(600); await romp(110); await pause();
  await toShelf(); check((await state())[0] === S.Shelf && (await state())[5] === 1, 'the shelf opens from a pause, and the raid stands still', await state()); await shot('empty');

  // Keep this moment, play on, go back, and take that back too.
  await hit(1601); await g.step(2);
  if (how === 'mouse') { await g.page.keyboard.type('pkf before the boss'); await g.step(2); check((await state())[0] === S.Shelf, 'letters in the name stay in the name'); }
  await hit(1650); await g.page.waitForFunction(() => dodo.shelf.saves.length === 1); await g.step(3); await shot('kept');
  const moments = () => g.page.evaluate(() => dodo.shelf.saves.map((s) => s.name));
  check(/^(pkf before the boss|.+, \d+:\d\d)$/.test((await moments())[0]) && (how !== 'mouse' || (await moments())[0].startsWith('pkf')), 'a moment is kept under a name', await moments());
  const where = async () => g.page.evaluate(() => Array.from(dodo.g.floats('probe', 9, 16).data.slice(0, 5)));
  const then = await where();
  if (pad) await press(1); else await hit(1); if ((await state())[0] === S.Pause) await hit(600);
  await romp(8); const later = await where(); check(later[4] > then[4] + 2, 'play goes on', [then, later]);
  await toShelf(); await hit(1601); await g.step(1); await hit(1620); await hit(1651);
  await g.page.waitForFunction(() => dodo.shelf.saves.length === 2);
  // The present is put away first and the past fetched after that, so give it a moment.
  for (let i = 0; i < 40 && (await where())[4] >= later[4]; i++) { await g.step(1); await g.page.waitForTimeout(50); }
  const back = await where(); check(Math.abs(back[0] - then[0]) < 0.02 && Math.abs(back[4] - then[4]) < 0.05, 'going back puts the dodo where it was', [then, back]);
  check((await moments())[0] === 'Before going back', 'and keeps where it came from', await moments());
  check(await g.page.evaluate(async () => (await dodo.store.get('moments')).length === 2 && (await dodo.store.get('moments')).every((m) => m.text.startsWith('DODO'))), 'both are on this device');
  if ((await state())[0] === S.Pause) await hit(600);

  // The page closes halfway and the trip is carried on in the next visit.
  await romp(4); await g.page.evaluate(() => { dodo.frame(0.001, true); dodo.shelf.rest(); }); await settled();
  await g.page.close(); g = await visit('owner', g.ctx); ({ controls, press, hit, setOut, romp } = hands(g, how)); await g.step(3);
  for (let i = 0; i < 6 && (await state())[0] !== S.Play; i++) { const { c } = await controls(); await hit(c[900] ? 900 : 600); await g.step(3); }
  await romp(12); const final = await stand();
  const seeds = await g.page.evaluate(() => [dodo.shelf.now.raid.length, dodo.shelf.now.raid.filter((p) => p.still).length]);
  check(seeds[0] > 5 && seeds[1] >= 4, 'the recording is one, from both visits', seeds);

  // Give up, and watch it.
  await pause(); await hit(604); await hit(604); await g.step(130); await settled(); await g.step(2);
  check((await state())[0] === S.Over, 'the trip is over', await state()); await shot('over');
  const rec = await g.page.evaluate(() => { const t = dodo.shelf.trips[0], d = JSON.parse(localStorage.getItem('db')); return { t, db: Object.entries(d).filter(([k]) => k.startsWith('trips/')).map(([, v]) => v) }; });
  check(rec.db.length === 1 && rec.db[0].tale.cause === 'Second thoughts' && !rec.db[0].tale.won && rec.db[0].tale.time > 60 && rec.db[0].tale.guns.some((u) => u.shots > 0) && rec.db[0].tale.back === 1, 'what it came to is written down, with the guns used', rec);
  const size = await g.page.evaluate(async () => JSON.stringify(await dodo.store.get(`trip:${dodo.shelf.last}`)).length);
  check(size < 1500000, `the whole trip takes ${Math.round(size / 1000)} KB for ${Math.round(rec.t.tale.time)} seconds`, size);
  const purse = async () => /"pro":.*?"me":/s.exec(await stand())[0], over = await purse(); // time goes on over a fallen dodo, its things do not
  await hit(951); await watching(); await g.step(20); await shot('watch');
  await hit(1505); await g.step(3); const on = await where(); check(on[4] > 30, 'it can jump ahead', on);
  await hit(1504); await g.step(3); const less = await where(); check(less[4] < on[4], 'and back', [on[4], less[4]]);
  await hit(1500); await g.step(5); const a = await where(); await g.step(30); check((await where())[4] === a[4], 'and stand still', [a[4]]); await hit(1500);
  await hit(1502); await toEnd();
  check(await stand() === final, 'it ends exactly where the trip did', [(await stand()).slice(0, 200), final.slice(0, 200)]);
  await hit(1503); await g.step(3); check(await purse() === over && (await state())[0] === S.Over, 'leaving it comes back to the end of the trip', await state());

  // Home, and the same from the shelf and from a file.
  await hit(950); await g.step(5); await toShelf(); await shot('trips');
  await hit(1641).catch((e) => check(false, String(e)));
  const file = pad || touch ? null : await g.page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  if (file) { const p = `${out}/shelf_trip.txt`; await file.saveAs(p); const f = JSON.parse(fs.readFileSync(p, 'utf8')); check(f.dodo === 'trip' && f.tale.cause === 'Second thoughts', 'a trip can be saved as a file');
    // From a file, as if recorded by an older game that went another way: it wanders, and is put right at the next mark.
    const [chooser] = await Promise.all([g.page.waitForEvent('filechooser'), hit(1642)]); await chooser.setFiles(p); await watching(); check(true, 'and watched from one'); await toEnd(); check(await stand() === final, 'to the same end'); await hit(1503); await g.step(2);
    fs.writeFileSync(p, 'not a dodo'); const [again] = await Promise.all([g.page.waitForEvent('filechooser'), hit(1642)]); await again.setFiles(p); await g.page.waitForTimeout(300); await g.step(2); check((await state())[10] !== 4 && (await state())[0] === S.Shelf, 'another file is turned away', await state()); }
  else check(how !== 'mouse', 'a trip can be saved as a file');
  await hit(1602); await g.step(2); await shot('sums');
  await hit(1601); await g.step(1); await hit(1620); await hit(1652); check((await moments()).length === 2, 'throwing away asks first'); await hit(1652); await g.page.waitForFunction(() => dodo.shelf.saves.length === 1); check(true, 'and then does');
  if (pad) await press(1); else await hit(1); await g.step(2); check((await state())[0] === S.Pause, 'the shelf closes to where it was', await state());

  // A recording whose rules have changed.
  const strays = await g.page.evaluate(() => { const film = dodo.shelf; return film.film('last').then(async (f) => { const { unsqueeze, wordsIn } = await import('./tape.js'); const raid = JSON.parse(await unsqueeze(f.raid)).map((p) => ({ still: p.still, words: wordsIn(p.words) })); raid[0].still = raid[0].still.replace(/"t":([\d.]+)/, (_, t) => `"t":${+t + 3}`); dodo.replay(raid); for (let i = 0; i < 4000 && !dodo.state[12]; i++) dodo.frame(1 / 60, false); return dodo.state[12]; }); });
  check(strays === 1, 'one that goes another way is put right at the next mark', strays);

  // Back to a moment in a trip that is already over: played again, it is not an ordinary trip, so it must not count as one.
  if ((await controls()).c[1503]) await hit(1503); await g.step(2);
  await toShelf(); await hit(1601); await g.step(1); await hit(1620); await hit(1651); await g.page.waitForFunction(() => dodo.frame(1 / 60, false) || dodo.state[6] === 1, null, { timeout: 5000 }); await g.step(3);
  await hit(600); await romp(3); await pause(); await hit(604); await hit(604); await g.step(130); await settled();
  const twice = await g.page.evaluate(() => dodo.shelf.trips.map((t) => [t.tale.seed, t.tale.back]));
  check(twice.length === 2 && twice[0][0] === twice[1][0] && twice[0][1] === 1, 'a trip gone back to after its end is written down as such', twice);
  check(!g.errors.length, 'no page errors', g.errors);

  g = await visit('guest'); ({ controls, press, hit, setOut, romp } = hands(g, how)); await setOut(); await romp(3); await pause();
  const c = (await controls()).c; check(!c[610] && c[606], 'a guest has no shelf', Object.keys(c));
  await hit(604); await hit(604); await g.step(130); check(!(await controls()).c[951] && await g.page.evaluate(async () => !dodo.shelf.now && !(await dodo.store.get('trips'))), 'and nothing is kept of a guest');
  await browser.close(); console.log(bad ? `shelf ${how}: ${bad} FAILED` : `shelf ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(String(e.stack || e).slice(0, 700)); process.exit(1); });
