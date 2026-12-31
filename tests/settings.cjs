// Settings: six groups, every setting in one of them, room for a thumb, the dodo in sight, and what each kind of row does under a mouse, a thumb and a controller.
// node tests/settings.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright');
const { open, hands, words, PARTS } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad', S = { Play: 0, Title: 1, Pause: 9, Settings: 10, Keys: 14, Graphics: 30, Colour: 35 };
const [W, H] = touch ? [874, 402] : [1280, 800], GO = 600, BACK = 1, PART = 4210, NAMES = ['sound', 'picture', 'on screen', 'comfort', 'controls', 'game'];
const RAIL = PARTS.map((_, i) => PART + i), HAND = { mouse: [3864, 3865, 708], touch: [704, 707], pad: [1090, 1091, 704, 1093, 3865, 1094, 708] }[how];
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  settings ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  const g = await open({ ctx, browser }), { page, step } = g, h = hands(g, how);
  // As in Ivan's copy, with recordings, and with a relay for friends: that is when there is most to show.
  await page.evaluate(() => { const I = dodo.input, was = I.read.bind(I); I.linked = true; I.read = (a, b, c, d, e, f, ...more) => was(a, b, c, d, true, true, ...more); });
  if (touch) { await page.evaluate(() => { document.querySelector('#safe').style.padding = '0 59px 21px 59px'; window.dispatchEvent(new Event('resize')); }); await g.tap(5, 5); } if (pad) await h.press(-1);
  const state = async () => (await page.evaluate(() => dodo.state))[0], settings = () => page.evaluate(() => JSON.parse(dodo.take(1))), said = async (s) => (await words(page)).some((w) => w.s.includes(s)), shot = async (n) => { if (out) await g.shot(`${out}/settings-${how}-${n}.jpg`); };
  const set = async (more) => { await page.evaluate((m) => dodo.give(1, JSON.stringify({ ...JSON.parse(dodo.take(1)), ...m })), more); await step(3); };
  const back = async () => { if (pad) await h.press(1); else if (touch) await h.hit(BACK); else await g.key('Escape'); await step(3); };
  const at = async (id, x, y = 0.5) => { const q = (await h.controls()).c[id]; await (touch ? g.tap : g.click)(q[0] + q[2] * x, q[1] + q[3] * y); await step(2); };

  // From the title there is nothing to carry on with, and back leads there.
  await step(20); if ((await h.controls()).c[902]) { await h.hit(902); await step(3); const { c } = await h.controls(); check(await state() === S.Settings && !c[GO] && c[BACK], 'from the title there is a way back and none on'); await back(); check(await state() === S.Title, 'and back is the title'); }
  await h.setOut(); await step(30);
  if (pad) await h.press(9); else if (touch) await h.hit(2512); else await g.key('Escape'); await step(4); await h.hit(601); await step(3);
  check(await state() === S.Settings, 'the pause menu leads here', await state());

  for (const size of [0.5, 1]) {
    await set({ size });
    for (const [i, name] of NAMES.entries()) {
      await h.hit(PART + i); await step(2); const { c } = await h.controls(), ids = Object.keys(c).map(Number), full = `${name}${size === 1 ? ', at the biggest size' : ''}`, there = i === 4 ? HAND : PARTS[i];
      check(JSON.stringify([...ids].sort()) === JSON.stringify([...there, ...RAIL, GO, BACK].sort()), `${full}: what can be pressed`, ids);
      check(!ids.some((k) => c[k][0] < 0 || c[k][1] < 0 || c[k][0] + c[k][2] > W || c[k][1] + c[k][3] > H), `${full}: nothing off the edge`, c);
      // Under a thumb a control reaches a little past what is drawn, so there the middle of each has to be its own.
      const over = ids.flatMap((k) => ids.filter((j) => { const [p, q] = [c[k], c[j]], x = p[0] + p[2] / 2, y = p[1] + p[3] / 2, m = touch ? 14 : 0; return k !== j && (touch ? x > q[0] && x < q[0] + q[2] && y + m > q[1] && y - m < q[1] + q[3] : p[0] < q[0] + q[2] - 0.1 && q[0] < p[0] + p[2] - 0.1 && p[1] < q[1] + q[3] - 0.1 && q[1] < p[1] + p[3] - 0.1); }).map((j) => [k, j]));
      check(!over.length, `${full}: no control on another`, over); if (touch) check(ids.every((k) => Math.min(c[k][2], c[k][3]) >= 38), `${full}: thumb-sized`, c);
      check(ids.every((k) => k === GO || c[k][0] + c[k][2] < W * 0.4 || c[k][0] > W * (touch ? 0.46 : 0.55)) && c[GO][1] > H * 0.7, `${full}: the dodo is in sight between the panes`, c);
      await shot(`${name.replace(' ', '-')}${size === 1 ? '-big' : ''}`);
    }
  }
  await set({ size: 0.5 });

  // An amount, one of several, on or off: what each does, and that asking about a setting does not change it.
  await h.hit(PART); await h.seek(700); const s0 = await settings();
  if (pad) { for (let i = 0; i < 9 && (await h.controls()).focus !== 700; i++) await h.press(i ? 12 : 15); check((await h.controls()).focus === 700, 'right leads from the groups to their settings', await h.controls()); check((await settings()).sfx === s0.sfx, 'and changes nothing on the way'); await h.press(14); check((await settings()).sfx < s0.sfx, 'left turns an amount down'); }
  else { await at(700, 0.1); check((await settings()).sfx === s0.sfx && await said('Everything you hear'), 'touching the name says what it does and changes nothing', [s0.sfx, (await settings()).sfx]); await shot('told'); await at(700, 0.68); check(Math.abs((await settings()).sfx - 0.5) < 0.02, 'the middle of the bar is 50', (await settings()).sfx); }
  await h.hit(709); check((await settings()).guns === 1, 'a choice moves on'); if (pad) { await h.press(14); } else { const w = (await words(page)).find((q) => q.s === 'Made by the game'), q = (await h.controls()).c[709]; await at(709, (w.x - 12 - q[0]) / q[2]); } check((await settings()).guns === 0, 'and back by its left arrow', (await settings()).guns);
  await h.hit(3863); check((await settings()).words === 1, 'a switch goes on'); await h.hit(3863); check((await settings()).words === 0, 'and off');
  await h.hit(3901); await h.hit(3902); check((await settings()).grade === 0 && (await settings()).grain === 0 && await said('Off with the grade'), 'the grain is off with the grade and cannot be changed then'); await h.hit(3901);
  await h.hit(3410); check((await settings()).eyes === 1 && await said('Look here'), 'choosing colours shows them'); await shot('colours'); await set({ eyes: 0 });

  // The size of everything, by hand: nothing moves until it is let go.
  await h.seek(705);
  if (how === 'mouse') { const q = (await h.controls()).c[705], y = q[1] + q[3] / 2; await page.mouse.move(q[0] + q[2] * 0.68, y); await step(1); await page.mouse.down(); await step(1); await page.mouse.move(q[0] + q[2] * 0.86, y); await step(3); const held = (await h.controls()).c[705]; check(Math.abs(held[0] - q[0]) < 0.01 && (await settings()).size === 0.5, 'while the size is dragged the menu keeps still', [q, held]); await page.mouse.up(); await step(3); check((await settings()).size > 0.98 && (await h.controls()).c[705][3] > q[3] * 1.05, 'and grows when it is let go', (await settings()).size); await set({ size: 0.5 }); }

  // The shoulder buttons go round the groups.
  if (pad) { const on = async () => { const { c } = await h.controls(); return PARTS.findIndex((p) => p.some((k) => c[k] && k !== 3865)); }; await h.hit(PART + 5); await h.press(5); const one = await on(); await h.press(4); const two = await on(); check(one === 0 && two === 5, 'the shoulder buttons go round the groups', [one, two]); }

  // What leads further, and that back leads to where it was.
  for (const [door, to] of [[706, S.Graphics], [3900, S.Colour], ...(touch ? [] : [[708, S.Keys]])]) {
    await h.hit(door); await step(3); const there = await state(); await shot(`door-${door}`); await back(); const { c, focus } = await h.controls();
    check(there === to && await state() === S.Settings && c[door] && (!pad || focus === door), `${door} opens its page and back leads to its row`, [there, await state(), focus]);
  }
  await h.hit(706); await step(3); await h.hit(PART); await step(3); check(await state() === S.Settings && (await h.controls()).c[700], 'the groups work from the graphics levels too');
  await back(); check(await state() === S.Pause, 'back is the pause menu', await state()); await h.hit(601); await step(3); check((await h.controls()).c[700], 'and the group is still the one last open');
  await h.hit(GO); await step(3); check(await state() === S.Play, 'Carry on is straight back to the trip', await state());
  check(!g.errors.length, 'no errors', g.errors);
  await browser.close(); console.log(bad ? `settings ${how}: ${bad} FAILED` : `settings ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  settings ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
