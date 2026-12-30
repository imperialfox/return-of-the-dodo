// Horde mode: in from the Nest and from the title, a gate, a gun, the engine put together and started, a cup of tea bought, eggs picked up, a night lost,
// another begun, one won, and the player's own game untouched by any of it.
// node tests/horde.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const SHIFT_TEN = 27; // its place in PROOFS
const { open, hands, words, line, has, word } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const S = { Play: 0, Title: 1, Pause: 9, Over: 12, Shift: 27 }, W = touch ? 874 : 1280, H = touch ? 402 : 720;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  horde ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : {});
  const { hit, press, controls, romp } = hands(g, how);
  const read = () => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 1024), d = Array.from(v.data.slice(0, v.n)); return { x: d[0], z: d[1], hp: d[2], cash: d[5], kills: d[8], mobs: d[11], screen: dodo.state[0], phase: dodo.state[6], own: dodo.take(0), set: JSON.parse(dodo.take(1)) }; });
  const night = (shift, cash, on, egg) => g.page.evaluate((a) => dodo.g.x.dodo_debug_night(dodo.g.h, ...a), [shift, cash, on, egg]);
  const stand = async (x, z) => { await g.page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 2, 30), [x, z]); await g.step(3); };
  /** Two steps from a thing that lies about, on the side of an open bit of floor. */
  const near = (x, z, mx, mz) => { const l = Math.hypot(mx - x, mz - z), k = Math.min(2 / l, 1); return stand(x + (mx - x) * k, z + (mz - z) * k); };
  const act = async () => { if (pad) await press(0, 3); else if (touch) await hit(2064); else await g.key('f', 3); };
  const pause = async () => { if (pad) await press(9); else if (touch) await hit(2512); else await g.key('Escape'); };
  // One press shows the whole of the last panel, and a moment later its buttons.
  const skip = async () => { if (pad) await press(0); else if (touch) await g.tap(40, 200); else { await g.page.mouse.click(40, 200); await g.step(2); } await g.step(30); };
  // The driver's own way of drawing is lost with the page.
  const again = async () => {
    await g.page.waitForTimeout(400); await g.page.reload(); await g.page.waitForFunction(() => document.body.classList.contains('ready'));
    await g.page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); });
    await g.step(20); if (pad) await press(0); if (touch) await g.tap(5, 5);
  };
  const says = async (s) => (await words(g.page)).some((w) => has(w.s, s));
  const inked = async (s, ink) => (await words(g.page)).some((w) => w.s.trim() === s && w.ink === ink);
  const shot = (n) => g.shot(`${out}/horde_${how}_${n}.jpg`);
  const body = (t) => t.slice(t.indexOf('{')).replace(/"latch":\w+/, '');
  const fits = async (what) => {
    const { c } = await controls(), ids = Object.keys(c).map(Number), off = ids.filter((i) => c[i][0] < -1 || c[i][1] < -1 || c[i][0] + c[i][2] > W + 1 || c[i][1] + c[i][3] > H + 1), thin = ids.filter((i) => Math.min(c[i][2], c[i][3]) < 38);
    check(!off.length && (!touch || !thin.length), `every control on ${what} is on the screen and big enough`, { off, thin });
  };

  await g.step(20); if (pad) await press(0); if (touch) await g.tap(5, 5);
  await fits('the first title');
  await hit(901); await g.step(30);
  const own = body((await read()).own);
  await pause(); await fits('the pause menu'); await hit(613); let s = await read();
  check(s.screen === S.Shift, 'opens from the pause menu in the Nest', s.screen); await fits('the choice of nights'); await shot('choice');
  await hit(1); s = await read(); check(s.screen === S.Pause, 'and shuts again', s.screen); await hit(613);
  await hit(3461); s = await read(); check(s.phase === 1 && s.screen === S.Play && s.cash === 0, 'the night begins with nothing in the purse', [s.phase, s.screen, s.cash]);
  await g.step(60 * 7); check(await says('SHIFT 1'), 'a shift is announced in big letters'); await shot('cry'); await g.step(60 * 5); check(!(await says('SHIFT 1')), 'briefly'); s = await read(); check(s.mobs > 0 && await says('Shift 1'), 'the first shift comes up', s.mobs); await shot('first');
  if (!touch) { if (pad) await press(13); else await g.key('m'); s = await read(); check(s.screen === S.Play, 'the map stays shut: there is none', s.screen); }

  // The bar holds what the mill has and nothing pale besides: the pistol, a bandage and the tins, side by side.
  const bar = async () => { const { c } = await controls(); return Object.keys(c).map(Number).filter((i) => i >= 3340 && i < 3349).sort((a, b) => a - b).map((i) => [i - 3339, ...c[i]]); };
  { const b = await bar(); check(b.map((q) => q[0]).join() === '1,3,7', 'only what the mill has is on the hotbar', b); if (!touch) check(b.every((q, i) => !i || Math.abs(q[1] - b[i - 1][1] - b[i - 1][3]) < 8), 'with no gaps', b); await shot('hotbar'); }
  await night(0, 0, 0, 22); await stand(-16.6, 1.7); await shot('bandage'); await stand(-16.6, 4.2); check(await says(line('horde.bandage')), 'a bandage is found by walking over it');

  // Shopping, by standing in front of things.
  await night(0, 499, 0, 9); await stand(-24.5, -8.8); check(await inked('500', 'ff7a62'), 'a price out of reach is red', (await words(g.page)).slice(-6)); await shot('dear');
  await night(0, 0, 0, 2); await g.step(90); await night(0, 5000, 0, 9); await stand(-24.5, -8.8); check(await says('Clear the way') && await says('500'), 'the gate says its price'); await act();
  s = await read(); check(s.cash === 4500, 'a gate is bought', s.cash);
  await stand(-21.2, -8.9); await act(); s = await read(); check(s.cash === 4000, 'a gun comes off the wall', s.cash); await shot('gun'); { const b = await bar(); check(b.map((q) => q[0]).join() === '1,2,3,7', 'and takes its place on the hotbar', b); }
  await night(0, 4000, 0, 1); await g.step(6); await stand(-29.9, -1.5); s = await read(); check(await says('3 parts to find') && s.hp === 80, 'the boiler wants its parts, and the dodo is hungry', s.hp); await shot('cold');
  const alone = async (n) => { for (let i = 0; i < n; i++) { await night(0, 4000, 0, 2); await g.step(120); } };
  // Every place a part can lie: one of each three has one.
  let signs = 0;
  for (const [n, spots] of [[-22.4, 5, -17.2, 3, -14, 1.4], [-15.6, -4.6, -20, -4.6, -23.2, -8.2], [-27.2, 1.4, -26.4, -4.2, -28, -1.4]].entries()) {
    await near(spots[0], spots[1], -19, 2.6); if (n < 2) await shot('part' + n);
    for (let i = 0; i < 6; i += 2) { await near(spots[i], spots[i + 1], -19, 2.6); if (await says(n + '/3')) signs++; await stand(spots[i], spots[i + 1]); }
  }
  check(signs >= 3, 'a sign shows over each boiler part from close by', signs);
  await stand(-19, 3); check(!(await says('/3')), 'and no sign says where to take them'); await shot('all');
  await stand(-29.9, -1.5); check(await says('Build the syrup boiler'), 'then it can be built'); await act(); await g.step(30); check(await says('Heating,'), 'and has to be held, briefly'); await alone(4); await stand(-29.9, -1.5); await night(0, 4000, 0, 9); s = await read(); check(s.cash === 4000 && s.hp <= 80, 'for nothing, and no health comes of it yet', [s.cash, s.hp]);
  await g.step(30); check(await says('+80 health') && await says('600'), 'it sells syrup, engine or no engine'); await shot('built'); check(await inked('+80 health', '9ccc5a') && await inked('600', 'f0b13e'), 'health in green and its price in yellow', (await words(g.page)).slice(-6)); await act(); s = await read(); check(s.cash === 3400 && s.hp === 160, 'and syrup is padding', [s.cash, s.hp]); await g.step(90); await shot('plump');
  await stand(15.8, -0.5); check(await says(`${word('item.limelight')}, 10 seconds`), 'the bench works by hand without the engine'); await shot('bench'); await stand(-5.55, -7.1); check(await says('Still is cold'), 'and the Rum Still does not');
  await night(0, 4000, 0, 9);
  await stand(19.4, 5.5); check(await says('Sticky tins'), 'the molasses offers itself'); await shot('dip');
  await stand(-0.5, 10.4); check(await says('Opens when the engine runs'), 'the packing hall waits for the engine');
  await stand(-2.9, 10.5); check(await says('The urn is cold'), 'no tea before the engine runs'); await act(); check((await read()).cash === 4000, 'and none is charged for');
  // The engine: three parts, one to a room, then a fire, steam and the lever. Nobody is let near while it is tried.
  await stand(0.5, -19.7); check(await says('Engine: 3 parts to find'), 'the engine wants its parts'); await shot('bare');
  await night(0, 4000, 2, 9); await stand(14, -20.4); check(!(await says('/3')), 'nothing points to parts that are not close');
  for (const [n, spots] of [[-24, 0.2, -23.6, -3, -16.4, -1.8, -20, 3], [9.8, -9.4, 25.8, -8.6, 17, -5.4, 20, -5], [-3.8, -23, 12.4, -25, 11, -17.6, 5, -18]].entries()) {
    let seen = false;
    for (let i = 0; i < 6; i += 2) { await near(spots[i], spots[i + 1], spots[6], spots[7]); if (!seen && await says(n + '/3')) { seen = true; await shot('gear' + n); } await stand(spots[i], spots[i + 1]); }
    check(seen, `a sign shows over engine part ${n + 1} from close by`);
  }
  await stand(0.5, -19.7); check(await says('Fit the parts and light the fire'), 'with all three it can be put together'); await shot('fitted'); await act(); await g.step(40);
  check(await says('Keep them off it'), 'then it has to be held'); await alone(1); await stand(3, -17.6); check(await says('%') && await says('Engine'), 'and a sign counts'); await shot('steam');
  // Left to them, it jams.
  await stand(-21, 2); for (let i = 0; i < 40 && !(await says('Engine jammed')); i++) { await night(i % 8 ? 0 : 4, 4000, 0, 1); await g.step(60); await stand(22, -5); if (i === 4) { await stand(1, -17.4); await g.step(50); await shot('wreckers'); } }
  check(await says('Engine jammed'), 'the temps jam it if nobody stops them'); await shot('jammed');
  await night(0, 4000, 0, 2); await g.step(20); await stand(0.5, -19.7); check(await says('Get it going again'), 'and it wants restarting by hand'); await act(); await g.step(20); check(await says('Keep them off it'), 'which works');
  for (let i = 0; i < 30 && !(await says('Throw the lever')); i++) { await alone(1); await stand(0.5, -19.7); }
  check(await says('Throw the lever'), 'and at full steam the lever'); await shot('lever'); await act(); await g.step(60); check(await says('The engine is running'), 'starts it'); await shot('engine'); await night(1, 4000, 0, 2); await g.step(30); await night(0, 4000, 0, 9);
  await stand(-0.5, 6.6); await shot('hall'); await stand(-2.9, 10.5); await act(); s = await read(); check(s.cash === 3000, 'then tea is served', s.cash); await g.step(2); check(await says('Feet'), 'and shows under the wind');

  await stand(19.4, 5.5); await act(); s = await read(); check(s.cash === 2600 && await says('sticky already'), 'and tins are dipped once', s.cash);

  // The Overseer has a gate of its own.
  await night(0, 4000, 0, 9); await stand(7, -25.8); check(await says('Clear the way') && await says('700'), 'the strong room has a gate'); await shot('strong'); await act(); await stand(7, -28.9); check(await says(word('item.overseer')) && await says('2800'), 'and one thing in it'); await shot('overseer'); await act(); s = await read(); check(s.cash === 500, 'which takes some saving', s.cash);

  // The bench and the Rum Still each keep the gun until it is fetched.
  await alone(1); await night(0, 9000, 1, 9); await stand(15.8, -0.5); check(await says(`${word('item.limelight')}, 2 seconds`), 'with power the bench is quick'); await act(); s = await read(); check(s.cash === 8100 && await says(`${word('item.overseer')}: `), 'and keeps the gun'); await shot('vice');
  await g.step(150); check(await says('Take your'), 'until it is taken'); await act(); await stand(17, 1); await shot('lamp');
  await stand(-5.55, -7.1); check(await says('+50% damage') && await says('4000'), 'the still offers a flavour'); await shot('still'); await act(); s = await read(); check(s.cash === 4100, 'for a price', s.cash); await g.step(280); await shot('distilled');
  check(await says('Take your'), 'and that waits as well'); await act(); await g.step(3); check(await says('had enough'), 'once a gun'); await night(1, 4000, 0, 2); await g.step(30); await night(0, 4000, 0, 9);

  // A full bar, spent on the button that mends out on the island.
  await stand(20, -5); check(!(await says('Double entry')), 'the bar starts empty'); await night(0, 500, 0, 21); await g.step(2);
  check(await says('Double entry'), 'a full bar says so'); if (touch) await fits('a full bar'); await shot('bar');
  if (pad) await press(14); else if (touch) await hit(2008); else await g.key('q'); await g.step(3); check(await says('every shot counts twice'), 'and is spent on the mending button'); await shot('double');
  await g.step(60 * 4.3); check(!(await says('Double entry')), 'for a few seconds');

  // A louder night, with an egg of each kind.
  await stand(20, -5); await night(6, 3000, 1, 0); await g.step(150); check(await says('Glass jaws'), 'the first egg makes one hit enough'); await shot('fight');
  const k0 = (await read()).kills; await romp(8); await night(0, 3000, 1, 2); await g.step(14);
  check(await says('EXTINCT'), 'the last egg stamps the lot of them'); await shot('extinct'); s = await read(); check(s.kills > k0, 'and they are gone', [k0, s.kills]);
  if ((await read()).screen === S.Over) check(false, 'the dodo is still up');
  await pause(); await fits('the pause menu of a night'); await hit(612); await hit(612); s = await read();
  check(s.phase === 0 && s.screen === S.Pause && body(s.own) === own, 'leaving gives the real game back as it was', [s.phase, s.screen]);

  // The page shuts in the middle of a night, as it does when the game is updated.
  await hit(613); await hit(3461); await night(3, 4000, 1, 9); await stand(-24.6, -15); await g.step(500); s = await read(); const before = s; check(s.phase === 1 && s.hp > 0, 'the dodo is up when the page shuts', [s.phase, s.hp]);
  await again();
  await fits('the title with a night waiting'); await shot('waiting'); check(body((await read()).own) === own, 'a page that shut has the real game as it was');
  await hit(910); await fits('the choice with a night waiting'); await shot('carry'); check(await says('Carry on with shift 3'), 'the night waits'); await hit(3464); s = await read();
  check(s.phase === 1 && s.screen === S.Pause && s.cash >= 4000 && Math.abs(s.x - before.x) < 3, 'and goes on where it stood', [s.phase, s.screen, s.cash, s.x, before.x]);
  await hit(612); await hit(612); await again();
  await hit(910); check(!(await says('Carry on with')), 'a night that was ended is not offered again'); await hit(1); await hit(900); await pause();

  // A boss is announced differently, everyone is on show, and every fifth break in endless is long.
  await hit(613); await hit(3461); await night(3, 0, 1, 9); await g.step(40); check(await says('SHIFT 3') && await says('Chief Bailiff'), 'a boss is announced by name'); await shot('boss');
  await night(5, 0, 1, 9); for (let i = 0; i < 90 && !(await says('Long break')); i++) { await night(0, 0, 1, 2); await g.step(40); await stand(i % 2 ? 20 : -19, i % 2 ? -5 : 3); }
  await stand(-19, 3); check(await says('Long break'), 'the fifth shift earns a long break'); await g.step(100); check(await says('Start shift 6 now'), 'which can be cut short'); await shot('break');
  await act(); await g.step(60 * 4); check(await says('Shift 6'), 'and is');
  await pause(); await hit(612); await hit(612);

  // Lost, and again, and won.
  await hit(605); await fits('the title'); await hit(910); await hit(3460); await night(9, 0, 0, 9);
  for (let i = 0; i < 400 && (await read()).screen !== S.Over; i++) await g.step(12);
  await g.step(60); check(!(await says('Extinct, again')), 'time drags before the word comes down'); await shot('falling');
  await g.step(100); check(await says('Extinct, again') && !(await says('Shift reached')), 'then it lands, and the numbers wait'); await shot('word');
  await g.step(240); check(await says('Company staff retired') && !(await says('Your best')), 'they come one line at a time'); await shot('counting');
  await skip(); s = await read(); check(s.phase === 3 && s.screen === S.Over && await says('9 of 10') && s.set.best[1] === 8, 'a lost night says how far it went, and it is written down', [s.phase, s.screen, s.set.best]); await fits('the last panel'); await shot('lost');
  check(body(s.own) === own, 'the real game has still not noticed');
  // Dying on the last shift is not finishing it.
  await hit(3462); await night(10, 0, 0, 9);
  for (let i = 0; i < 40 && (await read()).screen !== S.Over; i++) await g.step(120);
  await g.step(200); await skip(); s = await read(); check(s.phase === 3 && await says('10 of 10') && s.set.best[1] === 9, 'dying on the tenth shift is not reaching the end of it', [s.phase, s.set.best]);
  await hit(3462); s = await read(); check(s.phase === 1 && s.screen === S.Play && s.cash === 0, 'another night starts from nothing', [s.phase, s.screen]);
  await night(10, 0, 1, 9);
  // The boss outlives one certificate, and the rest arrive a few at a time.
  for (let i = 0; i < 60 && (await read()).phase === 1; i++) { await night(0, 0, 1, 2); await g.step(60); await stand(i % 2 ? 20 : -19, i % 2 ? -5 : 3); }
  await g.step(560); s = await read(); check(s.phase === 2 && await says('Clocked off') && s.set.best[1] === 10, 'the tenth shift ends it', [s.phase, s.screen, s.set.best]); await shot('won');
  await hit(3463); s = await read(); const earned = JSON.parse(body(s.own)), was = JSON.parse(own), proven = earned.pro.proofs ^ was.pro.proofs; earned.pro.proofs = was.pro.proofs;
  check(s.screen === S.Title && s.phase === 0, 'and the title is where it was left', [s.screen, s.phase]);
  check(proven === 1 << SHIFT_TEN && JSON.stringify(earned) === JSON.stringify(was), 'the real game gains the proof of a tenth shift and nothing else', proven);

  // Preferences from before there was a horde mode.
  const old = { ...s.set, sfx: 0.3 }; delete old.best;
  const back = await g.page.evaluate((t) => { dodo.give(1, t); return JSON.parse(dodo.take(1)); }, JSON.stringify(old)); check(back.sfx === 0.3 && back.best.join() === '0,0', 'older preferences are still read', [back.sfx, back.best]);
  check(!g.errors.length, 'no faults', g.errors);
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
