// Keeping things and holding a button before something dear goes, on every device.
// node tests/keep.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words, line } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const CARB = 4, BAND = 11, CANE = 14, DUCAT = 31, PACK = 1000, STASH = 1600, KEEP = 3370, SELL = 131, DROP = 32;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  keep ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1, cond = 1] = [0, 0]) => ({ id, n, cond, load: 0, round: 0, fit: 0 });

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/keep-${how}-${n}.jpg`); };
  const save = () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); });
  const settings = () => page.evaluate(() => JSON.parse(dodo.take(1)));
  const give = async (t) => { if (!await page.evaluate((t) => dodo.give(0, t), t)) throw new Error('the save was refused'); };
  const down = (b) => page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b === i, value: b === i ? 1 : 0 })) }]; }, b);
  const state = () => page.evaluate(() => dodo.state[0]);
  const load = async (file, pack, stash) => {
    await give(fs.readFileSync(path.join(__dirname, 'data', file), 'utf8').trim()); await step(3); const s = await save();
    if (s.raid[0]) { s.raid[0].mobs = []; s.raid[0].caches = []; Object.assign(s.raid[0].me, { x: -20, z: 30, bleed: 0, heal: 0, hp: 100 }); }
    s.pro.pack = s.pro.pack.map((_, i) => thing(pack[i])); s.pro.stash = s.pro.stash.map((_, i) => thing(stash[i])); s.pro.cash = 500; s.pro.errands.forEach((e) => { e.open = false; });
    const body = JSON.stringify(s); await give(`DODO 6 ${sum(body)} ${body}`); await step(5); if (pad) await h.press(0);
    for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : c[600] ? 600 : 1); await step(3); }
    await step(5);
  };
  const steer = async (id) => { for (let k = 0; k < 80; k++) { const { focus, c } = await h.controls(); if (!c[id]) throw new Error(`no control ${id}`); if (focus === id) return; const b = c[id], a = c[focus] || [0, 0, 0, 0], dx = b[0] + b[2] / 2 - a[0] - a[2] / 2, dy = b[1] + b[3] / 2 - a[1] - a[3] / 2; await h.press(Math.abs(dy) < 12 || k % 5 === 4 && Math.abs(dx) > 12 ? (dx > 0 ? 15 : 14) : dy > 0 ? 13 : 12, 1); } throw new Error(`could not steer to ${id}`); };
  const choose = async (id) => { if (pad) await steer(id); else await h.hit(id); await step(2); };
  const finger = (kind, x, y) => page.evaluate(([kind, x, y]) => { const c = document.querySelector('canvas'), f = new Touch({ identifier: 7, target: c, clientX: x, clientY: y }); c.dispatchEvent(new TouchEvent(kind, { changedTouches: [f], touches: kind === 'touchend' ? [] : [f], bubbles: true, cancelable: true })); }, [kind, x, y]);
  /** Walk a controller down a column to a button at the foot of it. */
  const under = async (id, from) => { await steer(from); for (let i = 0; i < 20 && (await h.controls()).focus !== id; i++) await h.press(13, 1); };
  /** Hold a control for so many ticks. */
  const hold = async (id, n) => {
    if (pad) { if (id === DROP) { await h.press(5); for (let i = 0; i < 4 && (await h.controls()).focus !== DROP; i++) await h.press(14); } else await steer(id); await down(0); await step(n); await down(-1); await step(3); return; }
    const q = (await h.controls()).c[id]; if (!q) throw new Error(`no control ${id}`); const x = q[0] + q[2] / 2, y = q[1] + q[3] / 2;
    if (touch) { await finger('touchstart', x, y); await step(n); await finger('touchend', x, y); } else { await page.mouse.move(x, y); await step(1); await page.mouse.down(); await step(n); await page.mouse.up(); }
    await step(3);
  };
  const mark = async () => { if (pad) { await down(11); await step(2); await down(-1); await step(2); } else await h.hit(KEEP); await step(2); };
  const bag = async () => { if (touch) await h.hit(2128); else if (pad) await h.press(8); else await g.key('Tab'); await step(5); };
  const shut = async () => { if (touch) await h.hit(1); else if (pad) await h.press(1); else await g.key('Escape'); await step(3); };

  await step(5); if (pad) await down(-1); if (touch) await g.tap(5, 5);
  // Settings from before this, then keeping, then a reload of them.
  const old = await settings(); delete old.keep; await page.evaluate((t) => dodo.give(1, t), JSON.stringify(old)); await step(1); check(JSON.stringify((await settings()).keep) === '[]', 'old settings load, with nothing kept', (await settings()).keep);
  await load('save_v5_home.txt', [[BAND, 2], [CANE], [CARB, 1, 0.9]], [[BAND, 1], [CANE]]);
  await bag(); await choose(PACK + 1); await mark(); check((await settings()).keep.join() === `${CANE}`, 'the vest is kept', (await settings()).keep); await shot('kept');
  check(/Kept/.test(await text()), 'and says so', await text());
  if (pad) await under(41, STASH); await h.hit(41); let s = await save(); check(s.pro.pack[1].id === CANE && s.pro.pack[0].id === 0, 'storing the pockets leaves it there', s.pro.pack.map((q) => q.id));
  if (pad) await under(42, STASH + 6); await h.hit(42); s = await save(); check(s.pro.stash[1].id === CANE, 'sorting leaves its kind where it is', s.pro.stash.slice(0, 4).map((q) => q.id));
  await shut();

  // At the counter.
  await load('save_v5_home.txt', [[BAND, 2], [CANE], [CARB, 1, 0.9], [DUCAT, 1]], []);
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 6, -0.9, 0, 60)); await step(20); if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5);
  await (pad ? h.press(5) : h.hit(11)); await step(3);
  const pack = async () => (await save()).pro.pack.map((q) => q.id), cash = async () => (await save()).pro.cash;
  await choose(PACK + 1); if (pad) await hold(PACK + 1, 60); else if (touch) { check(!(await h.controls()).c[SELL], 'no button to sell what is kept'); } else { const q = (await h.controls()).c[PACK + 1]; await g.click(q[0] + 20, q[1] + 20, 'right'); }
  check((await pack())[1] === CANE, 'what is kept cannot be sold', await pack());
  await choose(PACK + 2); await shot('dear');
  const sell = pad ? PACK + 2 : SELL, had = await cash();
  await hold(sell, 4); check((await pack())[2] === CARB && await cash() === had, 'a quick press does not sell a carbine', await pack()); check(line('keeping.hold', 'keeping.hold-sell').test(await text()), 'and says why', await text());
  if (!pad && !touch) { const q = (await h.controls()).c[PACK + 2]; await g.click(q[0] + 20, q[1] + 20, 'right'); check((await pack())[2] === CARB, 'nor does a right-click', await pack()); }
  await hold(sell, 60); check((await pack())[2] === 0 && await cash() > had, 'holding it does', [await pack(), had, await cash()]);
  await choose(PACK + 3); if (pad) await h.press(0); else await h.hit(SELL); check((await pack())[3] === 0, 'treasure is sold at once', await pack());
  await choose(PACK); if (pad) await h.press(0); else await h.hit(SELL); check((await pack())[0] === 0, 'and so is a bandage', await pack());
  await shut();

  // Out on the island.
  await load('save_v5_raid.txt', [undefined, undefined, undefined, undefined, undefined, [BAND, 2], undefined, [CANE]], []); await bag();
  await choose(PACK + 7); check(!(await h.controls()).c[DROP], 'what is kept has no button to drop it');
  if (!pad) { const q = (await h.controls()).c[PACK + 7], x = q[0] + 20, y = q[1] + 20; if (touch) { await finger('touchstart', x, y); await step(1); await finger('touchmove', 440, 250); await step(2); await finger('touchend', 440, 250); } else { await page.mouse.move(x, y); await step(1); await page.mouse.down(); await step(1); await page.mouse.move(600, 500); await step(2); await page.mouse.up(); } await step(3); check((await pack())[7] === CANE, 'nor dragged on to the ground', await pack()); }
  if (pad) await choose(PACK + 7); await mark();
  if (pad) { await h.press(5); for (let i = 0; i < 4 && (await h.controls()).focus !== DROP; i++) await h.press(14); check((await h.controls()).focus === DROP, 'one button goes down to what can be done with it', (await h.controls()).focus); await steer(PACK + 7); }
  await hold(DROP, 4); check((await pack())[7] === 0, 'kept no longer, it can be dropped', await pack());
  await choose(PACK + 5); await hold(DROP, 3); check((await pack())[5] === 0, 'a bandage drops at once', await pack());
  check(g.errors.length === 0, 'no errors on the page', g.errors);
  await g.browser.close(); console.log(bad ? `keep ${how}: ${bad} FAILED` : `keep ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  keep ${how}: ${String(e.stack || e).slice(0, 700)}`); process.exit(1); });
