// Random hands on the real page: presses, drags, clicks and thumbs with no plan, watching for traps, broken numbers and saves that will not load.
// With "night" at the end it is horde mode that is played, and the player's own game must come out of it unchanged.
// node tests/monkey.cjs [mouse|touch|pad] [seed] [rounds] [night]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', seed = +(process.argv[3] || 1), rounds = +(process.argv[4] || 1500), night = process.argv[5] === 'night';
let r = seed * 2654435761 >>> 0; const rnd = () => { r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0; return r / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
(async () => {
  const touch = how === 'touch', size = touch ? { width: 874, height: 402 } : pick([{ width: 1280, height: 720 }, { width: 1024, height: 600 }, { width: 1920, height: 900 }]);
  const g = await open({ size, touch, seed }), { page, step } = g, log = [], seen = new Set();
  const say = (s) => { log.push(s); if (log.length > 30) log.shift(); };
  if (how === 'pad') await page.evaluate(() => { const b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.pad = { connected: true, buttons: b, axes: [0, 0, 0, 0] }; navigator.getGamepads = () => [window.pad]; });
  // Files and full screen belong to the browser, not to this test.
  await page.evaluate(() => { const f = dodo.obey.bind(dodo); dodo.obey = (a) => f(a & ~(4 | 8 | 16)); });
  const cdp = touch ? await g.ctx.newCDPSession(page) : null; let fingers = [];
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: fingers });
  const spots = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, o = []; for (let i = 1; i < v.n; i += 5) o.push([d[i], d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]); return o; });
  const look = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 1024), d = v.data; for (let i = 0; i < v.n; i++) if (!Number.isFinite(d[i])) return { broken: i }; const p = dodo.g.picture(); for (let i = 0; i < 96; i++) if (!Number.isFinite(p.frame[i])) return { frame: i }; const u = dodo.g.floats('ui', 6, 16384); for (let i = 0; i < u.n; i++) if (!Number.isFinite(u.data[i])) return { ui: i }; return { screen: dodo.state[0], phase: dodo.state[6], x: d[0], z: d[1], hp: d[2] }; });
  const fail = async (why) => { console.log(`FAIL  monkey ${how} ${seed}: ${why}\n  ${log.join('\n  ')}`); await g.browser.close(); process.exit(1); };
  const point = async () => { const s = await spots(); if (s.length && rnd() < 0.75) { const p = pick(s); return [p[0], p[1] + (rnd() - 0.5) * 6, p[2] + (rnd() - 0.5) * 6]; } return ['open', rnd() * size.width, rnd() * size.height]; };
  await step(10);
  // Every other seed starts with full pockets: something to swing, to throw, to eat and to mend with.
  if (seed % 2) {
    const j = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'data', 'save_v6_home.txt'), 'utf8').replace(/^[^{]*/, '')), thing = (id, n) => ({ id, n, cond: 1, load: 0, round: 0, fit: 0 });
    j.pro.worn.push(thing(54 + (seed >> 1) % 5, 1)); [36, 37, 38, 14, 11, 58].forEach((id, i) => { j.pro.pack[i] = thing(id, 3); });
    const b = JSON.stringify(j); let h = 0xcbf29ce484222325n; for (const c of Buffer.from(b)) h = ((h ^ BigInt(c)) * 0x100000001b3n) & 0xffffffffffffffffn;
    if (!await page.evaluate((t) => dodo.give(0, t), `DODO 6 ${h} ${b}`)) { console.log('FAIL  monkey: the prepared save was refused'); process.exit(1); }
    await step(3);
  }
  // Horde mode is reached by its own buttons, and begun again whenever a hand has found the way out of it.
  const press = async (id) => { const c = (await spots()).find((q) => q[0] === id); if (c) await g.click(c[1], c[2]); return !!c; };
  const real = () => page.evaluate(() => { const t = dodo.take(0); return t.slice(t.indexOf('{')).replace(/"latch":\w+/, ''); });
  const into = async (s) => {
    if (fingers.length) { fingers = []; await send('touchEnd'); }
    say('into the night');
    for (let i = 0; i < 6 && s.screen !== 1 && !(await spots()).some((q) => q[0] === 613); i++) { await g.key('Escape', 3); s = await look(); }
    if (await press(613) || await press(910)) await press(rnd() < 0.5 ? 3460 : 3461);
  };
  let own = '', nights = 0;
  try {
    for (let n = 0; n < rounds; n++) {
      if (how === 'mouse') {
        const k = rnd();
        if (k < 0.35) { const [id, x, y] = await point(), b = rnd() < 0.8 ? 'left' : 'right'; say(`${b} ${id}`); await g.click(x, y, b); }
        else if (k < 0.5) { const a = await point(), b = await point(); say(`drag ${a[0]} to ${b[0]}`); await page.mouse.move(a[1], a[2]); await step(1); await page.mouse.down(); await step(1); await page.mouse.move((a[1] + b[1]) / 2, (a[2] + b[2]) / 2); await step(1); await page.mouse.move(b[1], b[2]); await step(1); await page.mouse.up(); await step(2); }
        else { const c = pick(['w', 'a', 's', 'd', 'w', 'a', 's', 'd', 'f', 'f', 'e', 'r', 'q', 't', 'v', 'c', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'g', 'x', ' ', 'Tab', 'm', 'Escape', 'Enter', 'ArrowUp', 'ArrowDown', 'Shift', 'Control']); say(`key ${c}`); await page.keyboard.down(c); await step(1 + Math.floor(rnd() * 40)); await page.keyboard.up(c); }
        if (rnd() < 0.1) { await page.mouse.wheel(0, rnd() < 0.5 ? 100 : -100); await step(1); }
      } else if (touch) {
        const k = rnd();
        if (fingers.length < 3 && k < 0.45) { const [id, x, y] = await point(); say(`touch ${id}`); fingers.push({ x, y, id: fingers.length }); await send('touchStart'); }
        else if (fingers.length && k < 0.75) { const f = pick(fingers); say('slide'); f.x += (rnd() - 0.5) * 160; f.y += (rnd() - 0.5) * 160; await send('touchMove'); }
        else if (fingers.length) { say('lift'); fingers = []; await send('touchEnd'); }
        await step(1 + Math.floor(rnd() * 12));
      } else {
        const b = rnd() < 0.7 ? Math.floor(rnd() * 17) : -1, ax = [0, 0, 0, 0].map(() => rnd() < 0.5 ? 0 : rnd() * 2 - 1); say(`button ${b} sticks ${ax.map((v) => v.toFixed(1))}`);
        await page.evaluate(([b, ax]) => { pad.axes = ax; if (b >= 0) pad.buttons[b] = { pressed: true, value: 1 }; }, [b, ax]); await step(1 + Math.floor(rnd() * 25));
        await page.evaluate((b) => { if (b >= 0) pad.buttons[b] = { pressed: false, value: 0 }; }, b); await step(1);
      }
      const s = await look();
      if (g.errors.length) await fail(g.errors[0]);
      if (s.screen === undefined) await fail(`a number that is not one: ${JSON.stringify(s)}`);
      seen.add(`${s.phase}/${s.screen}`);
      if (night) {
        // Phase 0 is the player's own game, which nothing here may change once it has been left.
        if (n % 40 === 0) {
          if (s.phase === 0) { own = await real(); await into(s); if ((await look()).phase === 1) nights++; }
          else if (s.screen === 12) { if (fingers.length) { fingers = []; await send('touchEnd'); } say('another night'); if (await press(rnd() < 0.7 ? 3462 : 3463)) nights++; }
          else {
            if (await real() !== own) await fail('a night changed the player\'s own game');
            const at = pick([[-24.5, -8.8], [-21.2, -8.9], [0.5, -19.7], [-2.9, 10.5], [7, -28.9], [15.8, -0.5], [23.5, 9.2], [-25.6, 14], [-5.55, -7.1], [2, 26]]), gift = [Math.floor(rnd() * 13), 5000, rnd() < 0.5 ? 1 : 0, Math.floor(rnd() * 4)];
            say(`warp ${at}, night ${gift}`); await page.evaluate(([at, a]) => { dodo.g.x.dodo_debug_warp(dodo.g.h, at[0], at[1], 2, 30); dodo.g.x.dodo_debug_night(dodo.g.h, ...a); }, [at, gift]);
          }
          await step(20);
        }
        continue;
      }
      if (n % 90 === 45 && s.phase === 0 && s.screen === 0) {
        // Go up the hatch by keyboard and mouse, whichever device is being tested, because a blind hand rarely manages it.
        say('up the hatch'); if (fingers.length) { fingers = []; await send('touchEnd'); }
        await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -0.6, 3.4, 0, 0)); await step(20); await g.key('f', 6);
        const go = (await spots()).find((q) => q[0] === 410); if (go) { await g.click(go[1], go[2]); const ok = (await spots()).find((q) => q[0] === 800); if (ok) await g.click(ok[1], ok[2]); }
      }
      if (n % 40 === 0) {
        // Get out and about: a blind hand rarely finds the hatch or the loot.
        if (s.phase === 0 && s.screen === 0) { const at = pick([[-0.6, 3.4], [-6.6, -3.2], [6, -1], [-1.6, -3.3], [1.4, -3.4], [-4.4, 2.2]]); say(`warp ${at}`); await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), at); }
        else if (s.phase === 1 && s.screen === 0) { const at = pick([[-20, 20], [55, -3], [-57, -14], [0, 0], [30, 30], [-40, 5]]), t = pick([10, 300, 500, 800]); say(`warp ${at} at ${t}`); await page.evaluate(([x, z, t]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 1, t), [...at, t]); }
        await step(20);
        const ok = await page.evaluate(() => { const t = dodo.take(0), o = dodo.state[0]; const back = dodo.give(0, t); return back ? 1 : t.slice(0, 300); });
        if (ok !== 1) await fail(`its own save would not load: ${ok}`);
      }
    }
  } catch (e) { await fail(String(e.message || e).slice(0, 400)); }
  console.log(`pass  monkey ${how} ${seed}: ${rounds} rounds, ${night ? `${nights} nights, ` : ''}${seen.size} situations: ${[...seen].sort().join(' ')}`);
  await g.browser.close();
})();
