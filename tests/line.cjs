// The command line: opened, typed into, chosen from and shut again with each device.
// node tests/line.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words, word } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const S = { Play: 0, Title: 1, Pause: 9, Lab: 13, Line: 29 }, W = touch ? 874 : 1280, H = touch ? 402 : 720;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  line ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : {}), { hit, press, controls } = hands(g, how);
  const state = () => g.page.evaluate(() => dodo.state[0]);
  const probe = () => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 512), d = Array.from(v.data.slice(0, v.n)); return { x: d[0], z: d[1], hp: d[2], cash: d[5], mobs: d[11] }; });
  const said = async () => (await words(g.page)).map((q) => q.s.trim()).join(' | ');
  const pause = async () => { if (pad) await press(9); else if (touch) await hit(2512); else await g.key('Escape'); };
  const shot = (n) => g.shot(`${out}/line_${how}_${n}.jpg`);
  /** Type into the box and press Enter, as this device's keyboard would. */
  const type = async (s, enter = true) => { if (touch) await g.page.focus('#ask'); await g.page.keyboard.type(s); await g.step(2); if (enter) { await g.page.keyboard.press('Enter'); await g.step(3); } };
  const bring = async () => { if (touch) await hit(34768); else if (pad) { await pause(); await hit(3520); } else await g.key('/'); await g.step(2); };

  await g.step(20); if (pad) await press(0); if (touch) await g.tap(5, 5);
  await hit(906); await g.step(30);
  check(await state() === S.Play, 'in the test room');
  await bring(); check(await state() === S.Line, 'opens', await state());
  const c = (await controls()).c, ids = Object.keys(c).map(Number), off = ids.filter((i) => c[i][0] < -1 || c[i][1] < -1 || c[i][0] + c[i][2] > W + 1 || c[i][1] + c[i][3] > H + 1);
  const thin = ids.filter((i) => i < 3540 && Math.min(c[i][2], c[i][3]) < 38);
  check(!off.length && (!touch || !thin.length), 'every control is on the screen and big enough', { off, thin });
  check(/godmode/.test(await said()), 'shows what there is before anything is typed', await said()); await shot('open');

  if (pad) {
    // Down the list with the stick's cross, along the groups with the shoulders.
    await press(5); check(/\/give /.test(await said()), 'RB goes to the next group', await said());
    await press(0); check((await said()).includes(word('item.ti-kreol')), 'A on a command that needs more goes on to what may follow it', await said()); await shot('items');
    await press(13); await press(0); await g.step(3); check(await state() === S.Play && (await said()).includes(word('item.triplicate')), 'A gives the item and shuts the box', [await state(), await said()]);
    await bring(); await press(5); await press(5); await press(0); await press(13); await press(13); const was = (await probe()).mobs; await press(0); await g.step(3);
    check((await probe()).mobs === was + 1, 'an enemy is let in', [was, (await probe()).mobs]);
    await bring(); await press(5); await press(0); await press(1); check(await state() === S.Line, 'B goes back one step first'); await press(1); check(await state() === S.Pause, 'and then out', await state());
    await press(1); check(await state() === S.Play, 'and on');
  } else {
    const focused = () => g.page.evaluate(() => document.activeElement?.id === 'ask');
    if (touch) { check(!await focused(), 'the keyboard waits to be asked for'); await hit(3523); check(/\/give /.test(await said()), 'a group is a tap away', await said()); await hit(3540); check((await said()).includes(word('item.ti-kreol')), 'a command that needs more offers what may follow it', await said()); await shot('items'); await hit(3541); await g.step(3); check(await state() === S.Play && (await said()).includes(word('item.triplicate')), 'and a tap on it is enough', [await state(), await said()]); await bring(); }
    else check(await focused(), 'the box is ready to be typed in');
    await type('spawn mon', false); check(/Macaque/.test(await said()), 'suggests while you type', await said()); await shot('suggest');
    const was = (await probe()).mobs; await type('key 3'); await g.step(2);
    check(await state() === S.Play && (await probe()).mobs === was + 3, 'Enter runs what was typed', [await state(), was, (await probe()).mobs]);
    await bring(); await type('/rupees 5000'); check((await probe()).cash >= 5000, 'a slash in front is no trouble', (await probe()).cash);
    await bring(); await type('flibber'); check(await state() === S.Line && /flibber/.test(await said()), 'something it does not know stays put, and is said', await said()); await shot('unknown');
    await hit(3521); await type('help tp'); check(/Be somewhere else/.test(await said()), 'help about one command', await said()); await shot('help');
    if (!touch) {
      await g.key('Escape'); check(await state() === S.Play, 'Escape shuts it');
      await bring(); await g.key('ArrowUp'); check(await g.page.inputValue('#ask') === 'help tp', 'up brings back the last one', await g.page.inputValue('#ask'));
      await g.key('ArrowUp'); await g.key('ArrowUp'); check(await g.page.inputValue('#ask') === 'rupees 5000', 'and the ones before', await g.page.inputValue('#ask'));
      for (let i = 0; i < 3; i++) await g.key('ArrowDown'); check(await g.page.inputValue('#ask') === '', 'down comes back to nothing');
      await type('giv', false); await g.key('Tab'); check(await g.page.inputValue('#ask') === 'give ', 'Tab fills it in', await g.page.inputValue('#ask'));
      await type('sni', false); await g.key('ArrowDown'); await g.key('Enter'); await g.step(3); check(await state() === S.Play && (await said()).includes(word('item.long-sunday')), 'the arrows choose from the list', [await state(), await said()]);
      await bring(); await type('tp boss'); await g.step(10); check(/The Factor/.test(await said()) && await state() === S.Play, 'and off to see the Factor', await said()); await shot('boss');
    } else await hit(3521);
  }

  // Tools.
  if (!pad) {
    if (await state() !== S.Play) { if (touch) await hit(3521); await g.key('Escape'); }
    const run = async (q) => { await bring(); await type(q); };
    await run('reset'); await run('hitboxes'); check(await state() === S.Play, 'a tool is switched on', await said());
    await run('savepoint here'); const spot = await probe(); await run('tp 5 5'); const gone = await probe(); await run('load here'); const back = await probe();
    check(Math.hypot(gone.x - spot.x, gone.z - spot.z) > 1 && Math.hypot(back.x - spot.x, back.z - spot.z) < 0.2, 'a kept moment is come back to', [spot, gone, back]);
    if (!touch) {
      await run('freecam'); const a = await probe(); await g.page.keyboard.down('d'); await g.step(30); await g.page.keyboard.up('d'); const b = await probe();
      check(Math.hypot(a.x - b.x, a.z - b.z) < 0.05 && /Free camera/.test(await said()), 'the camera goes without the dodo', [a, b, await said()]); await shot('freecam'); await run('freecam off');
      await run('bind j rupees 777'); const m = (await probe()).cash; await g.key('j'); await g.step(2); check((await probe()).cash !== m, 'a bound key runs its command', [m, (await probe()).cash]); await run('bind j off');
      const file = g.page.waitForEvent('download', { timeout: 15000 }).catch(() => null); await run('screenshot'); await g.step(4); const d = await file; check(d && /^dodo.*\.png$/.test(d.suggestedFilename()), 'a picture is saved', d && d.suggestedFilename());
    }
    await run('hideui'); await g.step(200); check(!/Test room/.test(await said()), 'the interface is out of the picture', await said());
    if (touch) { await g.tap(W / 2, H / 2); await g.step(2); } else await run('hideui'); check(/Test room/.test(await said()), 'and comes back', await said());
  }

  // Whose side they are on, being one of them, and the silly ones. On a controller they are picked from the list.
  {
    if (await state() !== S.Play) { if (pad) await press(1); else await g.key('Escape'); }
    const names = 'honk party disco dance parade rainrupees bighead tinyrats moonwalk lowgravity bouncy upsidedown'.split(' ');
    const run = async (q) => { await bring(); if (!pad) return type(q); await press(4); for (let i = names.indexOf(q); i > 0; i--) await press(13); await press(0); await g.step(3); if (await state() === S.Line) { await press(1); await press(1); await press(1); } };
    if (!pad) {
      await run('reset'); await run('killall'); if (!touch) await run('tp 0 0'); const none = (await probe()).mobs;
      await run('fight rats monkeys 4'); check((await probe()).mobs === none + 8, 'two crowds are let in', [none, (await probe()).mobs]); await g.step(150); await shot('fight'); await run('status'); check(/fight|side/i.test(await said()), 'and neither has gone home', await said()); if (touch) await hit(3521); else await g.key('Escape');
      await run('killall'); await run('possess boar'); await g.step(5); const a = await probe(); check(/Fire to charge/.test(await said()) && /Unnoticed/.test(await said()), 'you are a boar, and are told what a boar does', await said());
      if (!touch) { await g.page.keyboard.down('d'); await g.step(40); await g.page.keyboard.up('d'); const b = await probe(); check(Math.hypot(a.x - b.x, a.z - b.z) > 0.5, 'and it goes where you go', [a, b]); }
      await shot('boar'); await run('possess'); check(!/Fire to charge/.test(await said()), 'and then yourself', await said()); await run('spawn monkey 4');
    }
    for (const q of ['party', 'disco', 'bighead', 'dance', 'rainrupees']) await run(q);
    check(await state() === S.Play, 'the silly ones are switched on', await state()); await g.step(50); await shot('party');
    await run('upsidedown'); await g.step(5); await shot('flip'); if (pad) for (const q of ['upsidedown', 'party', 'disco', 'bighead', 'dance']) await run(q); else { await run('status'); check(/Upside down/.test(await said()), 'status owns up to it', await said()); if (touch) await hit(3521); else await g.key('Escape'); await run('reset'); }
  }

  // Outside the test room.
  if (await state() !== S.Play) { if (pad) await press(1); else await g.key('Escape'); }
  await pause(); await hit(607); await g.step(3); check(await state() === S.Title, 'out of the test room', await state());
  const { setOut } = hands(g, how); await setOut(); const before = await probe();
  if (pad) { await pause(); await hit(3520); await press(0); } else { if (touch) { await pause(); await hit(3520); } else await bring(); await type('godmode'); }
  await g.step(2); check(await state() === S.Line && /only works in the test room/.test(await said()), 'on a real trip a cheat is refused, with the way to one that is not', await said()); await shot('refused');
  const after = await probe(); check(after.x === before.x && after.z === before.z && after.hp === before.hp, 'and the trip waits meanwhile', [before, after]);
  if (!pad) { await hit(3521); await type('test'); await g.step(3); check(await state() === S.Play && /test room/i.test(await said()), '/test goes there', await said()); }
  check(!g.errors.length, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `line ${how}: ${bad} FAILED` : `line ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  line ${how}: ${String(e.stack || e).slice(0, 600)}`); process.exit(1); });
