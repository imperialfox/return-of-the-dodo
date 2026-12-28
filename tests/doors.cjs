// Locked rooms by real browser events: turned away without the key, let in with it, and the door remembered.
// node tests/doors.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const KEYS = [45, 46, 47], FRONT = [[23, 33.2], [-17, -40.8], [47, 10.2]], VAULT = [[22.1, 29.6], [-19.2, -44.3], [47, 6.7]], ACT = 2064;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  doors ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g;
  const text = () => page.evaluate(() => dodo.take(0)), save = () => text().then((t) => JSON.parse(t.slice(t.indexOf('{'))));
  const give = (t) => page.evaluate((t) => dodo.give(0, t), t);
  const screen = () => page.evaluate(() => dodo.state[0]);
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return c; });
  const press = async (i) => { const set = (b) => page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, b); await set([i]); await step(2); await set([]); await step(2); };
  const act = async () => { if (pad) await press(0); else if (touch) await g.tap(...(await controls())[ACT]); else await g.key('f'); await step(5); };
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await step(10); };
  const play = async () => { await step(5); for (let i = 0; i < 6 && await screen() !== 0; i++) { const c = await controls(), id = [900, 600].find((k) => c[k]); if (touch) await g.tap(...c[id]); else await g.click(...c[id]); await step(4); } if (pad) { await press(5); } };

  await step(5);
  check(await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v1_raid.txt'), 'utf8').trim()), 'a raid from before there were rooms loads');
  let s = await save(); check(s.raid[0].doors === 0 && s.raid[0].caches.filter((c) => FRONT.some(([x, z]) => Math.abs(c.x - x) < 3 && c.z < z && c.z > z - 6 && c.items.some((i) => i.id))).length >= 8, 'with all three locked and filled', s.raid[0].caches.length);
  // Nobody about, so nothing interrupts.
  let t = await text(), b = t.slice(t.indexOf('{')).replace(/"mobs":\[.*\],"caches"/, '"mobs":[],"caches"').replace(/"breed":\d+/g, '"breed":0');
  const body = (keys) => b.replace(/"pack":\[(\{[^}]*\},){3}/, () => '"pack":[' + keys.map((id) => `{"id":${id},"n":${id ? 1 : 0},"cond":1.0,"load":0,"round":0,"fit":0},`).join(''));
  const load = async (keys) => { const q = body(keys); check(await give(`DODO 3 ${sum(q)} ${q}`), `loads with ${keys[0] ? 'all three keys' : 'no key'}`); await play(); };
  await load([0, 0, 0]);
  await warp(...FRONT[0]); await g.shot(`${out}/doors_${how}_shut.jpg`); await act();
  s = await save(); check(s.raid[0].doors === 0, 'without the key the door stays shut', s.raid[0].doors);
  await load(KEYS);
  for (let i = 0; i < 3; i++) {
    await warp(...FRONT[i]); await act(); s = await save();
    check(s.raid[0].doors === (2 << i) - 1 && !s.pro.pack.some((q) => q.id === KEYS[i]), `door ${i + 1} opens and keeps the key`, [s.raid[0].doors, s.pro.pack.slice(0, 3)]);
    await warp(...VAULT[i]); await step(40); await g.shot(`${out}/doors_${how}_${i}.jpg`);
    await act(); await step(150);
    const near = (await save()).raid[0].caches.filter((c) => Math.hypot(c.x - VAULT[i][0], c.z - VAULT[i][1]) < 1.3);
    check(await screen() === 2 && near.some((c) => c.known > 0), 'and what is inside can be searched', [await screen(), near.map((c) => c.known)]);
    if (pad) await press(1); else if (touch) await g.tap(...(await controls())[1]); else await g.key('Escape');
    await step(4);
  }
  t = await text(); check(await give(t) && (await save()).raid[0].doors === 7, 'all three are still open after loading again');
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `doors ${how}: ${bad} FAILED` : `doors ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  doors ${how}: ${String(e.stack || e).slice(0, 900)}`); process.exit(1); });
