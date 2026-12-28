// Choosing keys and controller buttons by real browser events, and settings from before that was possible.
// node tests/keys.cjs [mouse|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, ACTIONS } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', pad = how === 'pad';
const KEYS = 708, ROW = 1100, RESET = 1099, BAG = 2, PAUSE = 9, SETTINGS = 10, LIST = 14;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  keys ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };

(async () => {
  const g = await open({}), { page, step } = g;
  const set = () => page.evaluate(() => JSON.parse(dodo.take(1)));
  const screen = () => page.evaluate(() => { const v = dodo.g.words('st', 2, 16); return (v.data || v)[0]; });
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return { focus: d[0], c }; });
  const press = async (i) => { const put = (b) => page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, b); await put([i]); await step(2); await put([]); await step(3); };
  const steer = async (id) => {
    for (let k = 0; k < 60; k++) {
      const { focus, c } = await controls(), a = c[focus] || [0, 0], b = c[id];
      if (!b) throw new Error(`no control ${id}`);
      if (focus === id) return;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      await press(Math.abs(dy) > 8 ? (dy > 0 ? 13 : 12) : dx > 0 ? 15 : 14);
    }
    throw new Error(`could not steer to ${id}`);
  };
  const hit = async (id) => { if (pad) { await steer(id); await press(0); } else { const p = (await controls()).c[id]; if (!p) throw new Error(`no control ${id}`); await g.click(...p); } await step(3); };
  const go = async (k) => { if (pad) await press(k); else await g.key(k); await step(3); };
  const menu = pad ? 9 : 'Escape', close = pad ? 1 : 'Escape';

  await step(10);
  // Settings as they were stored before keys could be chosen.
  await page.evaluate(() => dodo.give(1, '{"sfx":0.25,"music":0.5,"ambience":0.5,"shake":0.5,"assist":0.5,"size":0.5,"quality":2,"lefty":true,"hints":1}'));
  let s = await set();
  check(s.sfx === 0.25 && s.quality === 2 && s.lefty && s.keys.length === ACTIONS && s.buttons.length === 15, 'older settings keep every choice and gain the usual keys', s);
  await page.evaluate(() => dodo.give(1, dodo.take(1).replace(/"keys":\[[^\]]*\]/, '"keys":[5,5]')));
  s = await set();
  check(s.sfx === 0.25 && s.keys.length === ACTIONS, 'a damaged list of keys is replaced, the rest is kept', s);

  // Eighteen keys, from before the wiki had one, with K already given to something.
  await page.evaluate(() => { const d = JSON.parse(dodo.take(1)); d.keys = d.keys.slice(0, 18); d.keys[5] = 10; dodo.give(1, JSON.stringify(d)); });
  s = await set();
  check(s.keys.length === ACTIONS && s.keys[5] === 10 && new Set(s.keys).size === ACTIONS, 'keys chosen before the wiki had one are kept', s.keys);
  await page.evaluate(() => dodo.give(1, dodo.take(1).replace(/"keys":\[[^\]]*\]/, '"keys":[]')));

  if (pad) await press(0);
  if ((await controls()).c[901]) await hit(901);
  await step(20);
  for (let i = 0; i < 4 && await screen() !== 0; i++) await go(close);
  check(await screen() === 0, 'in the Nest', await screen());
  await go(menu); check(await screen() === PAUSE, 'pause opens', await screen());
  const c = (await controls()).c, setId = [600, 601, 602, 603, 604, 605].filter((i) => c[i]);
  for (const i of setId) { if (await screen() !== PAUSE) break; await hit(i); if (await screen() === SETTINGS) break; if (await screen() !== PAUSE) { await go(close); if (await screen() === 0) await go(menu); } }
  check(await screen() === SETTINGS, 'settings open', await screen());
  await hit(KEYS); check(await screen() === LIST, 'the list of keys opens', await screen());
  check((await page.evaluate(() => dodo.state[5])) === 1, 'the world waits meanwhile');
  await g.shot(`${out}/keys_${how}.jpg`);

  // Pockets: row 14 on a keyboard, 13 on a controller. Swap it with the map.
  const [row, list, mapKey, old, fresh] = pad ? [13, 'buttons', 13, 8, 14] : [14, 'keys', 12, 37, 9];
  await hit(ROW + row); await g.shot(`${out}/keys_wait_${how}.jpg`);
  await go(close === 1 ? 9 : close);
  check(await screen() === LIST && (await set())[list][row] === old, pad ? 'Menu leaves it as it was' : 'Escape leaves it as it was', await screen());
  await hit(ROW + row); await go(pad ? 14 : 'j');
  s = await set(); check(s[list][row] === fresh && await screen() === LIST, 'a press gives the row its new key', s[list]);
  if (pad) check(s.buttons[9] === 8, 'the action that had it takes the old one', s.buttons);
  await hit(ROW + row); await go(pad ? 13 : 'm');
  s = await set(); check(s[list][row] === mapKey && s[list][row + 1] === fresh, 'two that clash trade places', s[list]);
  for (let i = 0; i < 5 && await screen() !== 0; i++) await go(close);
  await go(pad ? 13 : 'm'); check(await screen() === BAG, 'the new key opens the pockets', await screen());
  await go(close);
  await go(pad ? 8 : 'Tab'); check(await screen() === 0, 'the old key does not', await screen());
  await go(pad ? 14 : 'j'); check(await screen() === 8, 'the map answers to the key it was given', await screen());
  await go(close);

  await page.waitForTimeout(400); await page.reload(); await page.waitForFunction(() => window.dodo && dodo.g); await page.waitForTimeout(500);
  s = await set(); check(s[list][row] === mapKey && s.sfx === 0.25, 'still so after closing and opening the page', s);
  check(!g.errors || !g.errors.length, 'no errors', g.errors);
  await g.browser?.close?.();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
