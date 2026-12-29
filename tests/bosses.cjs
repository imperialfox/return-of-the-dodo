// What all three bosses share, by real browser events: they swing at a dodo that is much too close, their health bar is a big one,
// and a controller shakes as hard as it can the first time each of them sees the dodo.
// node tests/bosses.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  bosses ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g;
  const text = () => page.evaluate(() => dodo.take(0)), save = () => text().then((t) => JSON.parse(t.slice(t.indexOf('{'))));
  const give = (t) => page.evaluate((t) => dodo.give(0, t), t), screen = () => page.evaluate(() => dodo.state[0]);
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return c; });
  // A controller that writes down how hard it was told to shake.
  const hold = (b) => page.evaluate((b) => {
    window.felt ??= [];
    const vibrationActuator = { type: 'dual-rumble', effects: ['dual-rumble', 'trigger-rumble'], playEffect: (_, q) => { felt.push([q.strongMagnitude, q.weakMagnitude]); return Promise.resolve('complete'); }, reset: () => Promise.resolve('complete') };
    navigator.getGamepads = () => [{ connected: true, id: 'Xbox One', mapping: 'standard', index: 0, axes: [0, 0, 0, 0], vibrationActuator, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }];
  }, b);
  const press = async (i) => { await hold([i]); await step(2); await hold([]); await step(2); };
  // The mouse begins the raid. The controller is put down first and picked up after, because changing over stops its motors, as it should.
  const play = async () => { await page.evaluate(() => { navigator.getGamepads = () => []; }); if (!touch) await page.mouse.move(640, 700); await step(5); for (let i = 0; i < 6 && await screen() !== 0; i++) { const c = await controls(), id = [900, 600].find((k) => c[k]); if (touch) await g.tap(...c[id]); else await g.click(...c[id]); await step(4); } if (pad) await press(5); };
  const warp = (x, z) => page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]);

  await step(5); await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v1_raid.txt'), 'utf8').trim());
  const t = await text(), body = t.slice(t.indexOf('{')), one = body.match(/"mobs":\[(\{[^}]*\})/)[1], AT = [-13, -32];
  for (const [name, kind, hp, load] of [['factor', 4, 900, 2], ['chief', 5, 300, 0], ['cartographer', 7, 700, 9]]) {
    const who = JSON.stringify({ ...JSON.parse(one), kind, x: AT[0], z: AT[1], px: AT[0], pz: AT[1], hx: AT[0], hz: AT[1], gx: AT[0], gz: AT[1], lx: AT[0], lz: AT[1] + 3, hr: 5, hp, load, yaw: 0, notice: 1, reload: 0, mood: 'Combat', edition: 3 }).replace(/"(x|z|px|pz|hx|hz|gx|gz|lx|lz|hr|hp|yaw|notice|reload)":(-?\d+)(?=[,}])/g, '"$1":$2.0');
    const q = body.replace(/"mobs":\[.*\],"caches"/, () => `"mobs":[${who}],"caches"`).replace(/"breed":\d+/g, '"breed":0');
    check(await give(`DODO 3 ${sum(q)} ${q}`), `a raid with the ${name} in it loads`);
    if (pad) await page.evaluate(() => { window.felt = []; });
    await play();
    await warp(AT[0], AT[1] + 1.2);
    const at = async () => (await save()).raid[0], until = async (f, n = 90) => { for (let i = 0; i < n; i++) { await step(1); const r = await at(); if (f(r)) return r; } return null; };
    const up = await until((r) => r.mobs[0].swipe > 0.25 && r.mobs[0].swipe < 0.45);
    check(up, 'he draws back for a swing'); if (up) await g.shot(`${out}/boss_${name}_${how}_up.jpg`);
    const down = up && await until((r) => r.mobs[0].swipe >= 0.45); await step(2); await g.shot(`${out}/boss_${name}_${how}_hit.jpg`);
    check(down && down.me.hp < up.me.hp && down.me.hp > up.me.hp - 20, 'it lands and hurts a little', down && [up.me.hp, down.me.hp]);
    await step(16); const after = await at(), far = Math.hypot(after.me.x - down.me.x, after.me.z - down.me.z);
    check(far > 0.4 && far < 1.4, 'and throws the dodo back a step', far); await g.shot(`${out}/boss_${name}_${how}_after.jpg`);
    if (pad) { const top = await page.evaluate(() => Math.max(0, ...felt.map(([a, b]) => Math.min(a, b)))); check(top > 0.7, 'and the controller shook as hard as the setting lets it', top); }
  }
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `bosses ${how}: ${bad} FAILED` : `bosses ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  bosses ${how}: ${String(e.stack || e).slice(0, 900)}`); process.exit(1); });
