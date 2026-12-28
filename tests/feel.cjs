// How the mouse and keyboard feel, measured: does the ring stay under the hand, is a press ever lost, does a swipe do one thing.
// node tests/feel.cjs   needs: scripts/build.sh && node scripts/serve.mjs 8099   (DIST=folder measures another build)
const { open } = require('./driver.cjs');
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  feel: ${what}  (${JSON.stringify(more)})`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const FAST = 1 / 120, PISTOL = 1, SMG = 2, CARB = 4, K = 0.9;

(async () => {
  const dir = process.env.DIST || 'dist', g = await open({ url: `http://localhost:8099/${dir}/index.html?still&brief&seed=5` }), { page } = g;
  // Always one picture at a time here, whatever RATE says.
  const step = (n = 1, dt = FAST) => page.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) dodo.frame(dt, false); }, [n, dt]);
  const save = () => page.evaluate(() => dodo.take(0)).then((t) => JSON.parse(t.slice(t.indexOf('{'))));
  const me = async () => (await save()).raid[0].me;
  const spot = (id) => page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
  const hit = async (id) => { await g.click(...await spot(id)); };
  // The ring's middle: the only square five units wide, black, at 0.7.
  const ring = () => page.evaluate((K) => { const v = dodo.g.floats('ui', 6, 16384), d = v.data; for (let i = 0; i + 15 <= v.n; i += 15) for (let o = 0; o < 15; o++) if (Math.abs(d[i + o + 2] - 5 * K) < 0.02 && Math.abs(d[i + o + 3] - 5 * K) < 0.02 && Math.abs(d[i + o + 7] - 0.7) < 0.01) return [d[i + o] + 2.5 * K, d[i + o + 1] + 2.5 * K]; return null; }, K);
  const face = () => page.evaluate(() => dodo.g.floats('frame', 0, 128).data[55]);
  const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  await g.step(20); await hit(901); await g.step(60);
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -0.6, 3.4, 0, 0)); await g.step(20); await g.key('f', 6); await hit(410); if (await spot(800)) await hit(800);
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -20, 20, 0, 0)); await g.step(30);
  const start = await page.evaluate(() => dodo.take(0));
  /** The same quiet spot every time, with these two guns. */
  const fresh = async (one, two = 0) => {
    const ver = start.split(' ')[1], s = JSON.parse(start.slice(start.indexOf('{')));
    const gun = (id) => ({ id, n: id ? 1 : 0, cond: 1, load: id ? 9 : 0, round: id ? (id < 3 ? 6 : 11) : 0, fit: 0 });
    s.pro.worn[0] = gun(one); s.pro.worn[1] = gun(two); s.raid[0].mobs = []; s.raid[0].caches = [];
    s.raid[0].rng = '@';
    // Whole numbers must keep their point where the game expects one, so only the changed parts are written anew.
    let t = start.slice(start.indexOf('{'));
    t = t.replace(/"worn":\[[^\]]*\]/, `"worn":${JSON.stringify(s.pro.worn)}`);
    if (!await page.evaluate((t) => dodo.give(0, t), `DODO ${ver} ${sum(t)} ${t}`)) throw new Error('save refused');
    await g.step(2); if ((await page.evaluate(() => dodo.state[0])) !== 0) await g.key('Escape'); await page.mouse.move(900, 300); await step(60);
  };

  // 1. Walking while the hand moves: how far is the ring from the pointer?
  await fresh(PISTOL); await page.keyboard.down('d');
  let far = 0, worst = 0, still = 0, was = null; const N = 90;
  for (let i = 0; i < N; i++) { const x = 760 + 260 * Math.sin(i / 9), y = 330 + 120 * Math.cos(i / 7); await page.mouse.move(x, y); await step(1); const r = await ring(), d = Math.hypot(r[0] - x, r[1] - y); far += d / N; worst = Math.max(worst, d); if (was && Math.hypot(r[0] - was[0], r[1] - was[1]) < 0.3) still++; was = r; }
  await page.keyboard.up('d');
  check(worst < 2, 'the ring stays under the hand while walking: average and worst distance in pixels, pictures in which it stood still', [+far.toFixed(1), +worst.toFixed(1), `${still}/${N}`]);

  // 2. Does the body turn on every picture of a fast screen?
  await fresh(PISTOL); let same = 0, last = await face(); await page.mouse.move(300, 500);
  // The first two pictures wait for the rules to hear of it.
  await step(3); last = await face(); for (let i = 0; i < 7; i++) { await step(1); const f = await face(); if (Math.abs(turn(f - last)) < 1e-4) same++; last = f; }
  check(same === 0, 'the dodo turns on every picture, not every other one: pictures without turning, of 7', same);

  // 3. One swipe on a trackpad with its glide.
  const swipe = (list, gap = 1) => page.evaluate(([list, gap]) => { const c = document.getElementById('game'); let swaps = 0; const slot = () => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))).raid[0].me.slot; }; let was = slot(); for (const d of list) { c.dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true, cancelable: true })); for (let i = 0; i < gap; i++) dodo.frame(1 / 120, false); const n = slot(); if (n !== was) swaps++; was = n; } return swaps; }, [list, gap]);
  const glide = [1, 4, 12, 26, 38, 41, 37, 33, 29, 26, 23, 20, 18, 16, 14, 12, 11, 10, 9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 1, 1];
  await fresh(PISTOL, CARB); let n = await swipe(glide); check(n === 1, 'one swipe with its glide swaps guns once: swaps', n);
  await step(60); n = await swipe(glide.map((d) => -d)); check(n === 1, 'and so does the next swipe', n);
  await step(60); n = await swipe([1, 1, 2, 1, 1]); check(n === 0, 'a finger resting on the pad swaps nothing', n);
  await step(60); n = await swipe([120, 120, 120], 40); check(n === 3, 'a mouse wheel still swaps on each of three unhurried clicks', n);

  // 4. Pressed a little too soon.
  const early = async (what, ready, press, done) => { let lost = 0; for (const ms of [30, 70, 110]) { await fresh(SMG, CARB); await ready(ms); await press(); await step(1); let ok = false; for (let i = 0; i < 40 && !ok; i++) { await step(1); ok = done(await me()); } if (!ok) lost++; } check(lost === 0, `${what}: lost, of 3`, lost); };
  const until = async (test) => { for (let i = 0; i < 200; i++) { if (test(await me())) return; await step(1); } throw new Error('never came'); };
  const tap = (k) => async () => { await page.keyboard.down(k); await page.keyboard.up(k); };
  const click = async () => { await page.mouse.down(); await page.mouse.up(); };
  await early('a dodge pressed just before the last one ends still comes', async (ms) => { await tap(' ')(); await step(2); await until((m) => m.dodge > 0 && m.dodge < ms / 1000); }, tap(' '), (m) => m.dodge > 0.3);
  await early('a peck pressed just before the beak is ready still comes', async (ms) => { await tap('v')(); await step(2); await until((m) => m.peck > 0 && m.peck < ms / 1000); }, tap('v'), (m) => m.peck > 0.4);
  await early('a click just before the gun is ready still fires', async (ms) => { await tap('2')(); await step(2); await until((m) => m.swap > 0 && m.swap < ms / 1000); }, click, (m) => m.shots > 0);
  await early('reload pressed at the end of a dodge still happens', async (ms) => { await tap(' ')(); await step(2); await until((m) => m.dodge > 0 && m.dodge < ms / 1000); }, tap('r'), (m) => m.reload > 0);
  // …but not one pressed long before.
  await fresh(SMG, CARB); await tap(' ')(); await step(4); await tap(' ')(); let twice = false; for (let i = 0; i < 70; i++) { await step(1); const m = await me(); if (i > 20 && m.dodge > 0.38) twice = true; }
  check(!twice, 'a dodge pressed far too soon is not saved up', twice);

  // 5. Changing direction by leaning on the other key before letting go of the first.
  await fresh(PISTOL); await page.keyboard.down('a'); await step(30); await page.keyboard.down('d'); await step(30); const right = (await me()).vx; await page.keyboard.up('d'); await step(30); const left = (await me()).vx; await page.keyboard.up('a');
  check(right > 2 && left < -2, 'with both held, the key pressed last wins, and letting go gives the first one back: speed', [+right.toFixed(1), +left.toFixed(1)]);

  // 6. Flick to a far spot and click at once.
  const off = [];
  for (const [x, y] of [[250, 330], [900, 640], [1000, 90]]) { await fresh(PISTOL); await page.mouse.move(x < 640 ? 1000 : 250, 330); await step(60); await page.mouse.move(x, y); await click(); let m = await me(); const shots = m.shots; let f = 0; for (let i = 0; i < 40; i++) { await step(1); m = await me(); if (m.shots > shots) { f = m; break; } } const aim = Math.atan2(f.aim_x - f.x, f.aim_z - f.z); /* soon after, before the camera has moved on */ await step(10); m = await me(); off.push(f ? +(Math.abs(turn(aim - Math.atan2(m.aim_x - m.x, m.aim_z - m.z))) * 57.3).toFixed(1) : 'no shot'); }
  check(off.every((o) => o < 6), 'a flick and a click sends the round where the click was: degrees off', off);

  check(!g.errors.length, 'no errors', g.errors.slice(0, 3));
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
