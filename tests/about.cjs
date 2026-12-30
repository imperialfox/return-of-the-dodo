// What a thing is for, filling the guns, and the cases that make room in the stash, on every device.
// node tests/about.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words, word } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const PISTOL = 1, LIGHT = 6, SCRAP = 22, TIN = 43, SHED = 45, CRATE = 59, HOOKS = 61, PACK = 1000, STASH = 1600, ABOUT = 3425, FILL = 3426, SORT = 42;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  about ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1, more = {}] = [0, 0]) => ({ id, n, cond: 1, load: 0, round: 0, fit: 0, ...more });

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/about-${how}-${n}.jpg`); }, state = () => page.evaluate(() => dodo.state[0]);
  const save = () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); });
  const give = async (t) => { if (!await page.evaluate((t) => dodo.give(0, t), t)) throw new Error('the save was refused'); };
  /** Nothing to press may lie over anything else to press, or off the glass. */
  const tidy = async (what) => {
    const { c } = await h.controls(), at = Object.entries(c), [W, H] = touch ? [874, 402] : [1280, 720], wrong = [];
    for (const [i, a] of at) { if (a[0] < 0 || a[1] < 0 || a[0] + a[2] > W || a[1] + a[3] > H) wrong.push(`${i} is off the glass`); for (const [j, b] of at) if (+i < +j && Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > 2 && Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) > 2) wrong.push(`${i} over ${j}`); }
    check(!wrong.length, `${what}: nothing overlaps`, wrong);
  };
  /** Choose a square without moving what is in it, and open the page about it. */
  const steer = async (id) => { for (let k = 0; k < 80; k++) { const { focus, c } = await h.controls(); if (!c[id]) throw new Error(`no control ${id}`); if (focus === id) return; const b = c[id], a = c[focus] || [0, 0, 0, 0], dx = b[0] + b[2] / 2 - a[0] - a[2] / 2, dy = b[1] + b[3] / 2 - a[1] - a[3] / 2; await h.press(Math.abs(dy) < 12 || k % 5 === 4 && Math.abs(dx) > 12 ? (dx > 0 ? 15 : 14) : dy > 0 ? 13 : 12, 1); } throw new Error(`could not steer to ${id}`); };
  const choose = async (id) => { if (pad) await steer(id); else await h.hit(id); await step(3); }, ask = async () => { if (pad) await h.press(6); else await h.hit(ABOUT); await step(4); };
  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v5_home.txt'), 'utf8').trim()); await step(3); const s = await save();
  const pack = [[SCRAP, 4], [PISTOL, 1, { load: 9, round: LIGHT }], [LIGHT, 60]], stash = [[LIGHT, 250], [TIN], [CRATE], [SHED, 3], [HOOKS]];
  s.pro.pack = s.pro.pack.map((_, i) => thing(pack[i])); s.pro.stash = s.pro.stash.map((_, i) => thing(stash[i])); s.pro.worn[0] = thing([PISTOL, 1, { load: 2, round: LIGHT }]); s.pro.cash = 500;
  const body = JSON.stringify(s); await give(`DODO 6 ${sum(body)} ${body}`); await step(5);
  for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : c[600] ? 600 : 1); await step(3); }
  if (touch) await h.hit(2128); else if (pad) await h.press(8); else await g.key('Tab'); await step(8);

  // The page about a gun, and back to the same square.
  await choose(PACK + 1); await step(3); await tidy('the pockets'); await shot('pockets');
  const door = (await h.controls()).c[ABOUT]; if (pad) check(/What is it for\?/.test(await text()) && /\bLT\b/.test(await text()), 'a card says which button opens it', await text()); else check(door && door[3] >= 38 && door[2] >= 100, 'a card has a way in, wide enough for a thumb', door);
  await ask(); check(await state() === 25, 'it opens the page', await state()); await shot('gun');
  let t = await text(); check(/Rounds that fit/.test(t) && t.includes(word('item.light-rounds-hard')) && t.includes(word('item.biscuit-tin')) && !t.includes(word('item.shells')), 'a gun lists its rounds and parts, and no others', t); check(/you have 310/.test(t), 'and how many there are', t); await tidy('the page');
  if (pad) await h.press(1); else await h.hit(1); await step(3); check(await state() === 2 && /What is it for/.test(await text()), 'closing leads back to the same thing', await state());
  await choose(PACK); await step(3); await ask(); t = await text(); check(/Wanted for/.test(t) && /Goes into, at the workbench/.test(t) && t.includes(word('item.roof-tin-cuirass')), 'scrap says who wants it and what it makes', t); await shot('scrap');
  if (pad) await h.press(1); else await h.hit(1); await step(3);

  // Rounds from the stash into the gun in hand.
  await h.hit(FILL); await step(3); let q = await save(); check(q.pro.worn[0].load === 9 && q.pro.stash[0].n === 243, 'the gun is filled from the stash', [q.pro.worn[0], q.pro.stash[0]]);
  await step(5); check(!(await text()).includes('undefined'), 'and it says so');

  // Deep piles: sorted whole, taken out by the squareful.
  await h.hit(SORT); await step(3); q = await save(); const deep = q.pro.stash.findIndex((i) => i.id === LIGHT), keys = q.pro.stash.find((i) => i.id === SHED);
  check(q.pro.stash[deep].n === 243 && keys.n === 3, 'sorting keeps piles deep beside their cases', q.pro.stash.filter((i) => i.id)); await shot('cases');
  await choose(STASH + deep); await step(2);
  if (touch) { const { c } = await h.controls(), a = c[STASH + deep], b = c[PACK + 6]; check(!!a && !!b, 'both squares are there'); const f = (kind, x, y) => page.evaluate(([kind, x, y]) => { const c = document.querySelector('canvas'), f = new Touch({ identifier: 7, target: c, clientX: x, clientY: y }); c.dispatchEvent(new TouchEvent(kind, { changedTouches: [f], touches: kind === 'touchend' ? [] : [f], bubbles: true, cancelable: true })); }, [kind, x, y]); await f('touchstart', a[0] + 20, a[1] + 20); await step(2); for (let i = 1; i <= 8; i++) { await f('touchmove', a[0] + 20 + (b[0] - a[0]) * i / 8, a[1] + 20 + (b[1] - a[1]) * i / 8); await step(1); } await f('touchend', b[0] + 20, b[1] + 20); }
  else if (pad) await h.press(0); else { const a = (await h.controls()).c[STASH + deep]; await g.click(a[0] + 20, a[1] + 20, 'right'); }
  await step(3); q = await save(); const carried = q.pro.pack.filter((i) => i.id === LIGHT); check(carried.length === 2 && carried.every((i) => i.n === 60) && q.pro.stash[deep].n === 183, 'one squareful goes to the pockets', [carried, q.pro.stash[deep]]);
  await choose(STASH + q.pro.stash.findIndex((i) => i.id === CRATE)); await step(3); await ask(); t = await text(); check(/Piles deeper beside it/.test(t) && /300 a square/.test(t), 'a case says what it keeps', t); await shot('case');
  if (pad) await h.press(1); else await h.hit(1); await step(3); if (pad) await h.press(1); else if (touch) await h.hit(1); else await g.key('Escape'); await step(3);

  // The trader sells them, and his counter has the same way in.
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 6, -0.9, 0, 60)); await step(20); if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5); check(await state() === 3, 'the trader', await state()); await tidy('his shelves'); await shot('wares');
  await (pad ? h.press(5) : h.hit(11)); await step(3); await choose(PACK + 1); await step(3); await tidy('his counter'); await shot('counter'); await ask(); check(await state() === 25, 'his counter leads to the page', await state());
  if (pad) await h.press(1); else await h.hit(1); await step(3); check(await state() === 3 && !!(await h.controls()).c[PACK + 1], 'and the page back to his counter', await state());
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `about ${how}: ${bad} FAILED` : `about ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  about ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
