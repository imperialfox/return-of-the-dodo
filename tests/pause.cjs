// The pause menu wherever the game can be paused: every button has room of its own, big enough for a thumb, leaves the dodo in sight, and leads where it says.
// node tests/pause.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright');
const { open, hands, words, fake } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad', S = { Play: 0, Title: 1, Pause: 9 };
const [W, H] = touch ? [874, 402] : [1280, 800], GO = 600, LOG = 3847, PHOTO = 3851;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  pause ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), base = `http://localhost:${process.env.PORT || 8099}/dist/index.html?still&brief&seed=5`;
  const visit = async (mode, hash = '') => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }); await ctx.addInitScript(fake, mode);
    const g = await open({ ctx, browser, url: base + hash }), { page, step } = g; await page.waitForFunction(() => dodo.tape && (dodo.shelf.db || !dodo.tape.on)); await step(20);
    if (touch) { await page.evaluate(() => { document.querySelector('#safe').style.padding = '0 59px 21px 59px'; window.dispatchEvent(new Event('resize')); }); await g.tap(5, 5); } if (pad) await hands(g, how).press(-1);
    const h = hands(g, how), state = async () => (await page.evaluate(() => dodo.state))[0];
    const pause = async () => { if (await state() !== S.Pause) { if (pad) await h.press(9); else if (touch) await h.hit(2512); else await g.key('Escape'); await step(4); } if (await state() !== S.Pause) throw new Error(`no pause but ${await state()}`); };
    const set = async (more) => { await page.evaluate((m) => dodo.give(1, JSON.stringify({ ...JSON.parse(dodo.take(1)), ...m })), more); await step(3); };
    /** Everything that must hold wherever it is opened; `there` are the numbers of what can be pressed. */
    const look = async (name, there) => {
      for (const size of [0.5, 1]) {
        await set({ size }); const { focus, c } = await h.controls(), ids = Object.keys(c).map(Number), full = size === 1 ? `${name}, at the biggest size` : name;
        check(JSON.stringify([...ids].sort((a, b) => a - b)) === JSON.stringify([...there, GO, 1, 603].sort((a, b) => a - b)), `${full}: what can be pressed`, ids);
        check(!ids.some((i) => c[i][0] < 0 || c[i][1] < 0 || c[i][0] + c[i][2] > W || c[i][1] + c[i][3] > H), `${full}: nothing off the edge`, c);
        // Under a thumb a control reaches a little past what is drawn, so there the middle of each has to be its own.
        const over = ids.flatMap((i) => ids.filter((j) => { const [p, q] = [c[i], c[j]], x = p[0] + p[2] / 2, y = p[1] + p[3] / 2, m = touch ? 14 : 0; return i !== j && (touch ? x > q[0] && x < q[0] + q[2] && y + m > q[1] && y - m < q[1] + q[3] : p[0] < q[0] + q[2] && q[0] < p[0] + p[2] && p[1] < q[1] + q[3] && q[1] < p[1] + p[3]); }).map((j) => [i, j]));
        check(!over.length, `${full}: no button on another`, over); if (touch) check(ids.every((i) => Math.min(c[i][2], c[i][3]) >= 38), `${full}: thumb-sized`, c);
        check(ids.every((i) => i === GO || c[i][0] + c[i][2] < W * 0.38 || c[i][0] > W * 0.62) && c[GO][1] > H * 0.7, `${full}: the dodo is in sight in the middle`, c);
        if (pad) check(focus === GO || size === 1, `${full}: a controller starts on Carry on`, focus);
        if (out) await g.shot(`${out}/pause-${how}-${name.replace(/ /g, '-')}${size === 1 ? '-big' : ''}.jpg`);
      }
      await set({ size: 0.5 });
    };
    return { g, page, step, ...h, state, pause, set, look };
  };
  const always = [601, LOG, 602, 608, 3520];

  // Ivan's own copy: at home, and from there the test room, the mill and the lesson.
  let v = await visit('owner'); await v.hit(901); await v.step(30); await v.pause(); const home = [...always, PHOTO, 609, 610, 611, 3824, 606, 613, 605]; await v.look('nest', home);
  await v.hit(606); await v.step(30); await v.pause(); await v.look('test room', [...always, PHOTO, 609, 3415, 607]); await v.hit(607); await v.step(5); check((await v.controls()).c[613], 'leaving the test room leads back to the pause menu it was opened from', await v.state()); await v.pause(); await v.hit(613); await v.hit(3461); await v.step(20); await v.pause(); await v.look('mill', [...always, PHOTO, 609, 612]);
  await v.hit(612); check(await v.state() === S.Pause, 'the mill asks before it is left'); await v.hit(612); await v.step(5);
  if (await v.state() !== S.Play) { const { c } = await v.controls(); if (c[900]) await v.hit(900); await v.step(5); }
  await v.pause(); await v.hit(602); await v.hit(3882); await v.step(20); await v.pause(); await v.look('lesson', [...always, PHOTO, 609, 3883]); await v.hit(3883);

  // On a trip: each one opens, and shutting it leads back.
  await v.setOut(); await v.pause(); const out1 = [...always, PHOTO, 609, 610, 611, 3824, 606, 604];
  await v.set({ log: 1 }); check((await words(v.page)).some((w) => w.s === 'New'), 'something unread in the log is marked'); await v.look('trip', out1);
  for (const id of [601, 602, 608, LOG, 611, 610, 3824, 609, PHOTO]) {
    await v.pause(); await v.hit(id); await v.step(3); const there = await v.state(); for (let i = 0; i < 3 && await v.state() !== S.Pause; i++) { if (pad) await v.press(1); else if (touch && (await v.controls()).c[1]) await v.hit(1); else await v.g.key('Escape'); await v.step(3); }
    check(there !== S.Pause && await v.state() === S.Pause, `${id} opens and leads back`, [there, await v.state()]);
  }
  check(!(await words(v.page)).some((w) => w.s === 'New'), 'and read, it is not marked any more');
  await v.hit(604); check(await v.state() === S.Pause && (await words(v.page)).some((w) => w.s === 'Lose what you carry?'), 'giving up asks first'); if (out) await v.g.shot(`${out}/pause-${how}-sure.jpg`);
  await v.hit(GO); check(await v.state() === S.Play, 'and Carry on carries on', await v.state()); check(!v.g.errors.length, 'no errors', v.g.errors); await v.g.ctx.close();

  // Friends' copy, which keeps no trips and takes no reports; then a try, with its sliders.
  v = await visit('none'); await v.hit(901); await v.step(30); await v.pause(); await v.look('friends', [...always, PHOTO, 611, 606, 613, 605]); await v.g.ctx.close();
  v = await visit('owner', '#try-gun-tuning'); await v.pause(); await v.look('try', [...always, 609, 3415, 4005, 607]); check(!v.g.errors.length, 'no errors', v.g.errors);
  await browser.close(); console.log(bad ? `pause ${how}: ${bad} FAILED` : `pause ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  pause ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
