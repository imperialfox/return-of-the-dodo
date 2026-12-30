// What a thing is when the mouse rests on it, what a find is worth beside what you have, which rounds go with a gun, the load turning amber, and the last steps to a way out.
// node tests/compare.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words, word, has } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const PISTOL = 1, SMG = 2, CARB = 4, LIGHT = 6, HEAVY = 9, BAND = 11, PACK = 1000, AMBER = 'ffa733';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  compare ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1, cond = 1] = [0, 0]) => ({ id, n, cond, load: 0, round: 0, fit: 0 });

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const say = async () => (await words(page)).filter((w) => w.ink !== '07100f'), text = async () => (await say()).map((w) => w.s).join(' | ');
  const shot = async (n) => { if (out) await g.shot(`${out}/compare-${how}-${n}.jpg`); };
  const save = () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); });
  const con = (b) => page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b === i, value: b === i ? 1 : 0 })) }]; }, b);
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await step(20); };
  const give = async (t) => { if (!await page.evaluate((t) => dodo.give(0, t), t)) throw new Error('the save was refused'); };
  const seal = (s) => { const body = JSON.stringify(s); return give(`DODO 6 ${sum(body)} ${body}`); };
  const raid = async (pack, x, z) => {
    await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v5_raid.txt'), 'utf8').trim());
    await step(3); const s = await save(); s.raid[0].mobs = []; s.raid[0].caches = []; Object.assign(s.raid[0].me, { x, z, bleed: 0, heal: 0, hp: 100 });
    s.pro.worn[0] = thing([PISTOL, 1, 0.9]); s.pro.worn[1] = thing(); s.pro.pack = s.pro.pack.map((_, i) => thing(pack[i])); s.pro.remains = [];
    await seal(s); await step(5); if (pad) await h.press(0); for (let i = 0; i < 6 && (await page.evaluate(() => dodo.state))[0] !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : 600); await step(3); }
    await step(10);
  };
  const bag = async () => { if (touch) await h.hit(2128); else if (pad) await h.press(8); else await g.key('Tab'); await step(5); };
  /** Point at a square, the way this device does. */
  const point = async (id) => {
    const q = (await h.controls()).c[id]; if (!q) throw new Error(`no square ${id}`); const x = q[0] + q[2] / 2, y = q[1] + q[3] / 2;
    if (touch) await g.tap(x, y);
    else if (pad) { for (let k = 0; k < 60; k++) { const { focus, c } = await h.controls(); if (focus === id) break; const b = c[id], a = c[focus] || [0, 0, 0, 0], dx = b[0] + b[2] / 2 - a[0] - a[2] / 2, dy = b[1] + b[3] / 2 - a[1] - a[3] / 2; await h.press(Math.abs(dy) < 20 || k % 5 === 4 && Math.abs(dx) > 12 ? (dx > 0 ? 15 : 14) : dy > 0 ? 13 : 12, 1); } if ((await h.controls()).focus !== id) throw new Error(`could not steer to ${id}`); }
    else await page.mouse.move(x, y);
    // The card waits for the mouse to rest.
    await step(touch || pad ? 4 : 14);
  };
  /** Is there a glow behind this square, in the colour of its rounds? It is a soft shape of the same size. */
  const lit = async (id) => page.evaluate((q) => { const v = dodo.g.floats('ui', 6, 65536), d = v.data; for (let i = 0; i + 15 < v.n; i += 16) if (d[i + 12] !== 1 && d[i + 15] > 2 && Math.abs(d[i + 2] - q[2]) < 2 && Math.abs(d[i] + d[i + 2] / 2 - q[0] - q[2] / 2) < 2 && Math.abs(d[i + 1] + d[i + 3] / 2 - q[1] - q[3] / 2) < 2 && d[i + 7] > 0.4 && d[i + 7] < 0.7) return [4, 5, 6].map((c) => Math.round(d[i + c] * 255)); return null; }, (await h.controls()).c[id]);

  await step(5); if (pad) await con(-1); if (touch) await g.tap(5, 5);
  await raid([[CARB, 1, 0.9], [HEAVY, 30], [LIGHT, 30], [BAND, 2], [SMG, 1, 0.9]], -20, 30);
  await bag(); check((await page.evaluate(() => dodo.state[0])) === 2, 'the pockets open');
  if (!pad) check(!await lit(PACK + 1), 'nothing is lit before anything is pointed at');
  await point(PACK); let t = await text(); await shot('gun');
  check(/Better than/.test(t) && t.includes(`your ${word('item.ti-kreol')}`), 'a carbine is set against the pistol in hand', t);
  if (!touch && !pad) check(/Damage a second/.test(t) && /Heard at/.test(t), 'with the figures', t); else check(/damage/.test(t) && /\+\d/.test(t), 'with the differences', t);
  const which = async (list) => { const r = []; for (const i of list) if (await lit(PACK + i)) r.push(i); return r; };
  let on = await which([1, 2, 3, 4]); check(on.join() === '1', 'its rounds light up, the others do not', on);
  await point(PACK + 1); on = await which([0, 2, 3, 4]); check(on.join() === '0', 'and rounds light up their gun', on); await shot('rounds');
  t = await text(); check(!t.includes(`your ${word('item.ti-kreol')}`), 'rounds are compared with nothing', t);

  // What a mouse is told about anything it rests on.
  if (!touch && !pad) {
    await raid([[CARB, 1, 0.9], [HEAVY, 30], [BAND, 2], [24, 4], [45], [28, 50]], -20, 30); await bag();
    for (const [i, name, want] of [[1, 'rounds', [`${word('item.heavy-rounds')} x30`, /Goes through/, `Fits: ${word('item.overseer')}, ${word('item.long-sunday')}`, /Sells for/]], [2, 'a bandage', [/Medicine/, word('item-text.bandage'), /Heals/, /Stops bleeding/]], [3, 'black powder', [/Material for the workbench/, `Makes: ${word('item.light-rounds')}`]], [4, 'a key', [/Opens the .* once/]], [5, 'money', [/Money/]]]) {
      await point(PACK + i); t = await text(); check(want.every((w) => has(t, w)), `resting on ${name} says what it is`, t); if (i === 3) await shot('card');
    }
    await point(1200); t = await text(); check(/Loaded/.test(t) && /Damage a shot/.test(t) && !/than/.test(t), 'the gun in the belt has its figures and nothing to be set against', t);
    const q = (await h.controls()).c[PACK + 2]; await page.mouse.move(q[0] + 9, q[1] + 9); await step(1); await page.mouse.move(700, 400); await step(30); t = await text(); check(!/Sells for/.test(t), 'and it goes when the mouse does', t);
    await page.mouse.move(q[0] + 9, q[1] + 9); await step(3); t = await text(); check(!/Heals/.test(t), 'crossing a square is not resting on it', t);
  }

  // The load. A frame of weights: light, heavy, overloaded.
  const load = async () => (await say()).find((w) => /kg, /.test(w.s));
  for (const [n, name, ink] of [[1, 'steady|light', null], [5, 'heavy', AMBER], [8, 'overloaded', 'ffb09e']]) {
    await raid(Array.from({ length: 8 }, (_, i) => i < n ? [CARB, 1, 1] : undefined), -20, 30); const w = await load();
    check(w && new RegExp(name).test(w.s) && (ink ? w.ink === ink : w.ink !== AMBER && w.ink !== 'ffb09e'), `a load called ${name} has its colour`, w); if (n === 5) await shot('heavy');
  }

  // The way out.
  await raid([], 20, -3); t = await text(); check(!/, \d+ m( |$)/.test(t), 'far from every way out, nothing points', t);
  await raid([], 40, -3); t = await text(); check(/Culvert, 1\d m/i.test(t), 'near one, an arrow says which and how far', t); await shot('near');
  await raid([], -40, -14.3); t = await text(); check(/not called yet/.test(t), 'the boat is not there until called', t); await shot('jetty');
  await raid([], 5, -36); t = await text(); await shot('cart'); check(/ m/.test(t) && /(Cut|cart)/i.test(t), 'the cart is pointed at', t);
  await raid(Array.from({ length: 5 }, () => [CARB, 1, 1]), 40, -3); t = await text(); check(/pockets 19.5 of 8.0 kg/.test(t), 'and it says when the pockets are too heavy for it', t);
  await raid([], 55, -3); await step(60); const a = parseFloat((await say()).find((w) => /^\d\.\d$/.test(w.s))?.s); await shot('leaving'); await step(60); const b = parseFloat((await say()).find((w) => /^\d\.\d$/.test(w.s))?.s);
  check(a > b && Math.abs(a - b - 1) < 0.25, 'standing in it, the seconds count down', [a, b]);

  // The shop.
  await step(400); await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v5_home.txt'), 'utf8').trim()); await step(3);
  { const s = await save(); s.pro.worn[0] = thing([CARB, 1, 0.9]); s.pro.worn[1] = thing(); await seal(s); } await step(5); if (pad) await h.press(0);
  for (let i = 0; i < 6 && (await page.evaluate(() => dodo.state))[0] !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : c[600] ? 600 : 1); await step(3); }
  await warp(6, -0.9); if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5);
  check((await page.evaluate(() => dodo.state[0])) === 3, 'the shop opens', await page.evaluate(() => dodo.state[0]));
  const { c } = await h.controls(), wares = Object.keys(c).map(Number).filter((i) => i >= 100 && i < 130); let seen = '';
  for (const id of wares.slice(0, 12)) { if (!touch) await point(id); else { const q = c[id]; await page.evaluate(([x, y]) => { const k = document.querySelector('canvas'), f = new Touch({ identifier: 7, target: k, clientX: x, clientY: y }); k.dispatchEvent(new TouchEvent('touchstart', { changedTouches: [f], touches: [f], bubbles: true, cancelable: true })); }, [q[0] + q[2] / 2, q[1] + q[3] / 2]); await step(3); }
    const s = await text(); if (touch) { await page.evaluate(() => { const k = document.querySelector('canvas'), f = new Touch({ identifier: 7, target: k, clientX: 5, clientY: 5 }); k.dispatchEvent(new TouchEvent('touchcancel', { changedTouches: [f], touches: [], bubbles: true, cancelable: true })); }); await step(2); }
    if (/Worse than/.test(s) && s.includes(`your ${word('item.overseer')}`)) { seen = s; if (touch) break; await shot('shop'); break; } }
  check(seen !== '', 'a pistol on sale is set against the carbine in the belt', await text());
  check(g.errors.length === 0, 'no errors on the page', g.errors);
  await g.browser.close(); console.log(bad ? `compare ${how}: ${bad} FAILED` : `compare ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  compare ${how}: ${String(e.stack || e).slice(0, 700)}`); process.exit(1); });
