// The Ship's Log: its button turns gold for something new, it opens from the title and the pause menu, scrolls, and remembers what was read.
// node tests/log.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad', DOOR = 3847, S = { Play: 0, Title: 1, Pause: 9, Log: 33 };
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  log ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const settings = () => page.evaluate(() => JSON.parse(dodo.take(1))), screen = () => page.evaluate(() => dodo.state[0]), says = async () => (await words(page)).map((w) => w.s), shot = async (n) => { if (out) await g.shot(`${out}/log-${how}-${n}.jpg`); };
  const leave = async () => { if (pad) await h.press(1); else await h.hit(1); await step(3); };
  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  const s0 = await settings(), all = s0.log; check(all > 5, 'a new dodo has nothing to catch up on', all);
  const { log, ...old } = s0; await page.evaluate((t) => dodo.give(1, t), JSON.stringify(old)); await step(2);
  check((await settings()).log === all - 1, 'settings from before the log load, with the newest entry unread', (await settings()).log); await shot('title');
  // Nothing on the title may lie over it.
  const { c } = await h.controls(), q = c[DOOR], over = Object.entries(c).filter(([i, r]) => +i !== DOOR && r[0] < q[0] + q[2] && q[0] < r[0] + r[2] && r[1] < q[1] + q[3] && q[1] < r[1] + r[3]);
  check(q && q[0] >= 0 && q[3] >= 38 && !over.length, 'the button on the title has room of its own', [q, over]);
  await h.hit(DOOR); await step(3); check(await screen() === S.Log, 'it opens from the title', await screen());
  let w = await says(); check(w.includes("Ship's Log") && w.filter((t) => t === 'New').length === 1, 'and marks what is new', w.slice(0, 20)); await shot('open');
  check((await settings()).log === all, 'which now counts as read');
  // The log grows with every update, so the way down is as long as it is.
  if (pad) await page.evaluate(() => { navigator.getGamepads = () => [{ connected: true, axes: [0, 1, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; });
  else if (touch) await page.evaluate((n) => { const c = document.querySelector('canvas'), f = (y) => new Touch({ identifier: 1, target: c, clientX: 400, clientY: y }), go = (n, y) => { const l = [f(y)]; c.dispatchEvent(new TouchEvent(n, { changedTouches: l, touches: n === 'touchend' ? [] : l, bubbles: true, cancelable: true })); }; for (let k = 0; k < n; k++) { go('touchstart', 330); dodo.frame(1 / 60, false); for (let y = 330; y > 90; y -= 40) { go('touchmove', y); dodo.frame(1 / 60, false); } go('touchend', 90); dodo.frame(1 / 60, false); } }, all * 3);
  else { await page.mouse.move(640, 400); for (let i = 0; i < all * 5; i++) { await page.mouse.wheel(0, 300); await step(1); } }
  await step(all * 30); w = await says(); check(w.some((t) => t.includes('The first day')) && w.some((t) => t.includes('a wiki that answers')), 'it scrolls to the very first day', w); await shot('end');
  if (pad) await h.press(-1); check(await screen() === S.Log, 'scrolling closes nothing', await screen());
  await leave(); check(await screen() === S.Title, 'closing leads back to the title', await screen());
  // From a trip.
  await h.setOut(); if (touch) await h.hit(2512); else if (pad) await h.press(9); else await g.key('Escape'); await step(4);
  check(await screen() === S.Pause, 'the trip is paused', await screen()); await shot('pause');
  await h.hit(DOOR); await step(3); check(await screen() === S.Log && !(await says()).includes('New'), 'it opens from the pause menu with nothing new', await screen()); await shot('trip');
  const t0 = await page.evaluate(() => dodo.take(0)); await step(60); check(await page.evaluate(() => dodo.take(0)) === t0, 'the trip waits meanwhile');
  await leave(); check(await screen() === S.Pause, 'and it leads back there', await screen());
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `log ${how}: ${bad} FAILED` : `log ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  log ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
