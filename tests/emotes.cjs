// The wheel of emotes, and a second dodo to try them on: a press, a pull, every emote, and the bump, in the try made for it.
// node tests/emotes.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  emotes ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
const SPOKES = [[9, 'Thumbs up'], [13, 'High five'], [8, 'Point'], [11, 'Big honk'], [7, 'Fly'], [10, 'Play dead'], [12, 'Proud'], [2, 'Bow'], [14, 'Hug'], [6, 'Dance']];
(async () => {
  const W = touch ? 874 : 1280, H = touch ? 402 : 720;
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : { dpr: 2 }), { page, step } = g;
  await page.goto('about:blank'); await page.goto(`http://localhost:${process.env.PORT || 8099}/dist/index.html?still&unrehearsed&brief&seed=5#try-friends`);
  await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 });
  await page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); window.heard = []; d.sound.tick = (v, n) => { for (let i = 0; i + 8 < n; i += 9) heard.push(Array.from(v.slice(i, i + 5))); }; });
  const heard = async () => (await page.evaluate(() => { const h = window.heard; window.heard = []; return h; })).filter((q) => q[0] === 71 || q[0] === 64 || q[0] === 61).map((q) => (q[0] === 71 ? Math.floor(q[3] + 0.01) : -q[0]));
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const finger = async (type, p, n = 1) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ id: 1, x: p[0], y: p[1] }] : [] }); await step(n); };
  const con = async (b, a = [0, 0, 0, 0], n = 1) => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [b, a]); await step(n); };
  if (pad) await con([], [0, 0, 0.5, 0], 3), await con([]); else if (touch) await finger('touchStart', [5, 5]), await finger('touchEnd', null); else await page.mouse.move(W / 2, H * 0.72);
  await step(30);
  const says = async (s) => (await words(page)).map((w) => w.s).join(' | ').includes(s);
  check(await says('Griff') && await says(pad ? 'Stand still and hold' : touch ? 'Tap to wave' : 'Hold it and move the mouse'), 'a friend is there, and the way to wave is on the glass', (await words(page)).map((w) => w.s));
  // The hint has a cap with the same word, higher up; the button is the lower one.
  const hi = touch ? (await words(page)).filter((w) => w.s === 'Hi').sort((a, b) => b.y - a.y).map((w) => [w.x + 8, w.y - 6])[0] : null;
  const down = () => pad ? con([10]) : touch ? finger('touchStart', hi) : page.keyboard.down('b').then(() => step(1));
  const pull = (i, n) => { const a = i / 10 * 2 * Math.PI, x = Math.sin(a), y = -Math.cos(a); return pad ? con([10], [0, 0, x * 0.95, y * 0.95], n) : touch ? finger('touchMove', [hi[0] + x * 60, hi[1] + y * 60], n) : page.mouse.move(W / 2 + x * 80, H * 0.72 + y * 80).then(() => step(n)); };
  const up = async (n = 1) => { if (pad) await con([], undefined, n); else if (touch) await finger('touchEnd', null, n); else { await page.keyboard.up('b'); await step(1); await page.mouse.move(W / 2, H * 0.72); await step(n); } };
  const roll = async () => { if (pad) { await con([1], undefined, 2); await con([], undefined, 60); } else if (touch) { const p = [W - 46, H - 206]; await finger('touchStart', p, 2); await finger('touchEnd', null, 60); } else await g.key('Space', 60); };
  await heard();

  // A press. With a controller a click of the stick is still the twirl, and a hold let go is the wave.
  await down(); if (pad) { await up(6); let h = await heard(); check(h.includes(-61) && !h.includes(1), 'a click is the twirl it always was', h); await step(60); await down(); await step(20); }
  await up(4); let h = await heard(); check(h.includes(1), 'a press waves', h); await step(24); await g.shot(`${out}/emotes_${how}_wave.jpg`); await step(60); await g.shot(`${out}/emotes_${how}_answer.jpg`); await step(150);
  // The wheel, and each emote on it.
  await down(); await step(20); await pull(3, 6); check(await says('Thumbs up') && await says('Play dead') && await says('Dance'), 'held, the wheel is there', (await words(page)).map((w) => w.s)); await g.shot(`${out}/emotes_${how}_wheel.jpg`); await up(1); await step(200);
  for (let i = 0; i < 10; i++) {
    const [no, name] = SPOKES[i]; await heard(); await down(); await step(16); await pull(i, 4); await up(2); await step(no === 11 ? 4 : no === 7 ? 46 : 34); await g.shot(`${out}/emotes_${how}_${name.replace(' ', '_')}.jpg`); await step(80); h = await heard();
    if ([9, 11, 7, 10, 12].includes(no)) check(h.includes(no === 11 ? -64 : no), `${name} is heard`, h);
    if (no === 6 || no === 10) { const s = await page.evaluate(() => dodo.state[0]); check(s === 0, `${name} opens nothing`, s); }
    // The two that take two: Griff comes over and holds out a wing as well.
    if (no === 13 || no === 14) { let met = false; for (let k = 0; k < 90 && !met; k++) { await step(3); met = h.push(...await heard()) && h.includes(no + 2); } check(met, `Griff takes the ${name}`, h); await step(6); await g.shot(`${out}/emotes_${how}_${name.replace(' ', '_')}_both.jpg`); await step(60); }
    // The others are over by themselves. Too many rolls and it is through the hedge.
    if (no === 6 || no === 10) await roll();
    await step(120);
  }
  // Two in a row are one, and only the button that rolls ends it: walking does not, and Griff keeps company at a dance until then.
  const dead = 5, bow = 7; await heard(); await down(); await step(14); await pull(bow, 3); await up(20); await down(); await step(14); await pull(dead, 3); await up(1); await step(50); h = await heard();
  check(h.includes(10) && h.includes(56) && h.includes(51), 'a bow into playing dead falls over', h); await g.shot(`${out}/emotes_${how}_bow_dead.jpg`);
  if (!touch) { if (pad) await con([], [0, 0.9, 0, 0], 60); else { await page.keyboard.down('s'); await step(60); await page.keyboard.up('s'); } h = await heard(); check(h.includes(52), 'on it goes on its back, when it walks', h); if (pad) await con([], undefined, 5); }
  await roll(); h = await heard(); if (!touch) { if (pad) await con([], [0, -0.9, 0, 0], 60); else { await page.keyboard.down('w'); await step(60); await page.keyboard.up('w'); } h = await heard(); check(!h.includes(52), 'a roll is the end of it', h); if (pad) await con([], undefined, 5); await step(60); }
  // Griff walks into the player by turns: heard now and then, never a racket.
  await heard(); let shot = false; const all = [];
  for (let t = 0; t < 60 * 24; t += 3) { await step(3); const q = await heard(); all.push(...q); if (!shot && q.includes(0)) { shot = true; await step(4); await g.shot(`${out}/emotes_${how}_bump.jpg`); } }
  const loud = all.filter((n) => n === 0).length; check(loud >= 2 && loud <= 5, 'they bump, with a squawk each time and no more', all);
  if (g.errors.length) check(false, 'no errors on the page', g.errors);
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
