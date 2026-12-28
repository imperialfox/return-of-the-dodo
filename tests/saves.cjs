// Saves in a real browser: resume mid-raid, one damaged slot, two damaged slots, a refused copy, a good copy, hiding the tab, dying and the trip back.
// node tests/saves.cjs   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  saves: ${what}${ok ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const read = (g) => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = v.data; return { x: d[0], z: d[1], hp: d[2], t: d[4], cash: d[5], escapes: d[9], deaths: d[10], screen: dodo.state[0], phase: dodo.state[6], text: dodo.take(0) }; });
const hit = async (g, id) => { const p = await g.page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id); if (!p) throw new Error(`no control ${id}`); await g.click(...p); };
const warp = async (g, x, z, t = 0) => { await g.page.evaluate(([x, z, t]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, t), [x, z, t]); await g.step(20); };
const settle = (g) => g.page.evaluate(async () => { while (dodo.store.busy) await dodo.store.busy; });
const slots = (g, edit) => g.page.evaluate(async (edit) => { const o = {}; for (const k of ['save-a', 'save-b']) { const v = await dodo.store.get(k); if (v && edit[k]) { v.text = edit[k] === 'cut' ? v.text.slice(0, v.text.length >> 1) : v.text.replace(/"cash":\d+/, '"cash":999999'); await dodo.store.put(k, v); } o[k] = v && v.n; } return o; }, edit);
const again = async (g) => { await settle(g); const n = await open({ ctx: g.ctx, browser: g.browser }); await g.page.close(); await n.step(5); return n; };

(async () => {
  let g = await open();
  await g.step(20); await hit(g, 901); await g.step(60); await warp(g, -0.6, 3.4); await g.key('f', 6); await hit(g, 410); await hit(g, 800);
  // Half of it where the trip starts: on some islands ten seconds in the open are enough to be shot dead.
  await g.step(300); await warp(g, -20, 20); await g.step(300);
  let a = await read(g);
  // Hiding the tab writes at once.
  await g.page.evaluate(() => dodo.frame(0.001, true)); await settle(g);
  a = await read(g);
  g = await again(g);
  let b = await read(g);
  check(b.phase === 1 && Math.abs(b.t - a.t) < 0.1 && Math.hypot(b.x - a.x, b.z - a.z) < 0.5, 'a raid survives closing the page', { a: [a.t, a.x, a.z, a.phase], b: [b.t, b.x, b.z, b.phase] });
  check(b.screen === 1, 'and waits on the title', b.screen);
  await hit(g, 900); b = await read(g); check(b.screen === 9, 'and resumes paused', b.screen);

  // Damage the newer slot.
  await hit(g, 600); await g.step(520); await settle(g);
  let n = await slots(g, {}); const newer = n['save-a'] > n['save-b'] ? 'save-a' : 'save-b';
  await slots(g, { [newer]: 'edit' });
  g = await again(g); b = await read(g);
  check(b.phase === 1 && b.cash === 120, 'an edited save is rejected and the older one used', [b.phase, b.cash]);
  await g.shot('/tmp/save_fallback.jpg');
  // Damage both.
  await slots(g, { 'save-a': 'cut', 'save-b': 'cut' });
  g = await again(g); b = await read(g);
  check(b.phase === 0 && b.screen === 1, 'two damaged saves still open the game', [b.phase, b.screen]);
  check(typeof (await g.page.evaluate(() => dodo.store.get('damaged'))) === 'string', 'the damaged text is kept aside');

  // Copies.
  const before = (await read(g)).text;
  check(!(await g.page.evaluate(() => dodo.give(0, 'not a dodo'))) && (await read(g)).text === before, 'a file that is not a save changes nothing');
  check(await g.page.evaluate((t) => dodo.give(0, t), a.text), 'a kept copy loads'); b = await read(g);
  // Loading holds the trigger back until it is let go, so that one flag may differ, and the checksum with it.
  const same = (t) => t.slice(t.indexOf('{')).replace(/"latch":\w+/, '');
  check(same(b.text) === same(a.text), 'and is exactly the dodo that was kept', 'another body');
  await g.step(2);

  // Dying: everything carried stays behind, once.
  await hit(g, 900); await hit(g, 600); await g.step(2);
  await g.key('Escape'); await hit(g, 604); await hit(g, 604); await g.step(200);
  b = await read(g); check(b.phase === 3 && b.screen === 12, 'giving up ends the trip', [b.phase, b.screen]);
  await g.shot('/tmp/save_lost.jpg');
  await hit(g, 950); await g.step(70); b = await read(g);
  const pro = JSON.parse(b.text.slice(b.text.indexOf('{'))).pro;
  check(b.phase === 0 && pro.remains.length === 1, 'remains wait where the dodo fell', pro.remains.length);
  g = await again(g); b = await read(g); check(b.deaths === 1, 'the death is saved', b.deaths);
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `saves: ${bad} FAILED` : 'saves: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL  saves:', String(e.stack || e).slice(0, 500)); process.exit(1); });
