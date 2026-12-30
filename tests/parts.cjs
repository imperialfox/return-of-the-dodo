// Gun parts by real browser events, and saves from before guns had them.
// node tests/parts.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, words, line } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const COB = 39, HORN = 40, GLASS = 41, BOX = 43, PACK = 1000, WORN = 1200, FIT = 34, PLACE = 35;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  parts ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const part = (it, k) => (it.fit >> (8 * k)) & 255;

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g;
  const save = () => page.evaluate(() => dodo.take(0)).then((t) => JSON.parse(t.slice(t.indexOf('{'))));
  const give = (t) => page.evaluate((t) => dodo.give(0, t), t);
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return { focus: d[0], c }; });
  const at = async (id) => { const p = (await controls()).c[id]; if (!p) throw new Error(`no control ${id}`); return p; };
  const press = async (i) => { const set = (b) => page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, b); await set([i]); await step(2); await set([]); await step(2); };
  const steer = async (id) => {
    for (let k = 0; k < 40; k++) {
      const { focus, c } = await controls(), a = c[focus] || [0, 0], b = c[id];
      if (!b) throw new Error(`no control ${id}`);
      if (focus === id) return;
      const dx = b[0] - a[0], dy = b[1] - a[1], axis = Math.abs(dy) < 8 ? true : Math.abs(dx) < 8 ? false : k % 5 === 4 ? Math.abs(dx) <= Math.abs(dy) : Math.abs(dx) > Math.abs(dy);
      await press(axis ? (dx > 0 ? 15 : 14) : dy > 0 ? 13 : 12);
    }
    throw new Error(`could not steer to ${id} ${JSON.stringify(await controls()).slice(0, 900)}`);
  };
  const hit = async (id) => { if (pad) { await steer(id); await press(0); } else if (touch) await g.tap(...await at(id)); else await g.click(...await at(id)); await step(3); };

  await step(10);
  for (const f of ['save_v1_home', 'save_v1_raid', 'save_v2_home', 'save_v2_raid', 'save_v3_home', 'save_v3_raid', 'save_v4_home', 'save_v4_raid', 'save_v5_home', 'save_v5_raid', 'save_v6_home', 'save_v6_raid', 'save_v10_home', 'save_v10_raid', 'save_v12_home', 'save_v12_raid', 'save_v14_home', 'save_v14_raid', 'save_v15_home']) {
    const text = fs.readFileSync(path.join(__dirname, 'data', `${f}.txt`), 'utf8').trim(), was = JSON.parse(text.slice(text.indexOf('{')));
    const ok = await give(text), now = ok && await save();
    // What later versions added: parts on a gun, a choice of places, seven more errands, a list of proofs, somewhere to hang a machete, and which ways out have been seen, and recipes read.
    const bare = (o) => JSON.stringify(o, (k, v) => ['fit', 'place', 'map', 'proofs', 'insured', 'jobs', 'aside', 'lent', 'chores', 'clothes', 'tweaks', 'look', 'ways', 'known', 'grand'].includes(k) ? undefined : k === 'errands' ? v.slice(0, 9) : k === 'worn' ? v.slice(0, 5) : v);
    if (ok) check(now.pro.place === 0 && now.pro.errands.length === 16 && now.pro.worn.length === 6 && now.pro.worn[5].id === 0 && now.pro.clothes === 0 && now.pro.tweaks === (f === 'save_v15_home' ? was.pro.tweaks : 0) && now.pro.look === 103494661 && now.pro.ways === null && now.pro.remains.every((r) => r.map === 0), `${f} belongs to the coast`, [now.pro.place, now.pro.errands.length]);
    check(ok && bare(now.pro) === bare(was.pro) && now.raid.length === was.raid.length, `${f} still loads, nothing lost`, ok && bare(now.pro).slice(0, 150));
  }

  // The same dodo with some parts in its pockets.
  await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v1_home.txt'), 'utf8').trim());
  const s0 = await save(), thing = (id) => ({ id, n: 1, cond: 1, load: 0, round: 0, fit: 0 });
  s0.pro.pack[3] = thing(COB); s0.pro.pack[4] = thing(BOX); s0.pro.pack[5] = thing(HORN); s0.pro.pack[6] = thing(GLASS);
  const body = JSON.stringify(s0, (k, v) => v).replace(/"(cond|t|x|z)":(\d+)([,}])/g, '"$1":$2.0$3');
  check(await give(`DODO 2 ${sum(body)} ${body}`), 'a save with parts in it loads'); await step(5);
  if (pad) await press(0);
  if ((await controls()).c[900]) await hit(900);
  await step(10);
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -6.6, -3.1, 0, 0)); await step(20);
  if (pad) await press(0); else if (touch) await hit(2064); else await g.key('f');
  await step(5);
  let s;
  const gun = async () => (s = (await save()).pro).worn[0];
  // One tap to choose, one on Fit. A controller needs only X.
  const fit = async (slot) => { if (pad) { await steer(PACK + slot); await press(2); } else { await hit(PACK + slot); await hit(FIT); } };
  await fit(3); check(part(await gun(), 0) === COB && s.pack[3].id === 0, 'fits a corn cob', s.worn[0]);
  if (how === 'mouse') {
    const a = await at(PACK + 4), b = await at(WORN);
    await page.mouse.move(...a); await step(1); await page.mouse.down(); await step(2); await page.mouse.move((a[0] + b[0]) / 2, a[1]); await step(2); await page.mouse.move(...b); await step(2); await page.mouse.up(); await step(3);
  } else await fit(4);
  check(part(await gun(), 2) === BOX, how === 'mouse' ? 'drags a biscuit tin on to the gun' : 'fits a biscuit tin', s.worn[0]);
  await fit(5); check(part(await gun(), 0) === HORN && s.pack[5].id === COB, 'a trumpet swaps places with the cob', [s.worn[0], s.pack[5]]);
  if (pad) await steer(WORN); else await hit(WORN);
  await g.shot(`${out}/parts_${how}_bag.jpg`);
  if (pad) { await fit(6); await steer(WORN); } else await hit(PLACE + 1);
  check(part(await gun(), 1) === GLASS, pad ? 'fits a monocle' : 'an empty place fills from the pockets', s.worn[0]);
  if (pad) await press(2); else await hit(PLACE);
  check(part(await gun(), 0) === 0 && s.pack.some((q) => q.id === HORN), pad ? 'X takes a part off' : 'a tap takes a part off', s.worn[0]);
  await (pad ? steer(PACK + s.pack.findIndex((q) => q.id === COB)).then(() => press(2)) : hit(PLACE));
  await g.shot(`${out}/parts_${how}_end.jpg`);

  // Out in the raid: the gun in hand wears its parts and holds more.
  if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape');
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -0.6, 3.4, 0, 0)); await step(20);
  if (pad) await press(0); else if (touch) await hit(2064); else await g.key('f');
  await step(5); await hit(410); if ((await controls()).c[800]) await hit(800);
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -20, 20, 0, 0)); await step(20);
  if (pad) await press(2); else if (touch) await hit(2002); else await g.key('r');
  await step(120); check((await gun()).load === 14, 'the pistol now holds 14', s.worn[0]);
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -12, 27, 0, 0)); await step(20); await g.shot(`${out}/parts_${how}_raid.jpg`);
  // The Limelight's switch, by each device's own way, in the try that has one lit.
  await page.goto('about:blank'); await page.goto(`http://localhost:${process.env.PORT || 8099}/dist/index.html?still&brief&unrehearsed&seed=5#try-limelight`); await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 });
  await page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); }); await step(20); if (touch) await g.tap(5, 5);
  const lit = () => page.evaluate(() => { dodo.frame(1 / 60, false); const q = dodo.g.floats('dust', 2, 8000), d = q.data; for (let k = 0; k + 13 < q.n; k += 14) { const v = Array.from(d.slice(k, k + 14)); if (d[k + 7] === 1 && v.some((e) => Math.abs(e - 2.6) < 0.01) && v.some((e) => Math.abs(e - 0.35) < 0.001)) return true; } return false; });
  const read = async () => { await step(1); return (await words(page)).map((w) => w.s).join(' | '); };
  const hold = (b) => page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, b);
  const flick = async () => { if (touch) await g.tap(874 - 292, 402 - 102); else if (pad) { await hold([6]); await step(3); await hold([6, 14]); await step(3); await hold([]); await step(3); } else await g.key('h'); };
  if (pad) { await hold([]); await step(2); }
  check(await lit(), 'the green line is there to begin with'); await g.shot(`${out}/parts_${how}_line_on.jpg`);
  await flick(); check(!await lit() && (await read()).search(line('limelight.off')) >= 0, 'the switch puts the green line out', await read()); await g.shot(`${out}/parts_${how}_line_off.jpg`);
  await flick(); check(await lit(), 'and lights it again');
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `parts ${how}: ${bad} FAILED` : `parts ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  parts ${how}: ${String(e.stack || e).slice(0, 1200)}`); process.exit(1); });
