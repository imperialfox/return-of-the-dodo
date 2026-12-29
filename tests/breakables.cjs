// Wood that gives way, in the try made for it: a crate, a barrel, a stack and a fence are aimed at and shot to pieces, each through its two worse looks.
// node tests/breakables.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad', W = touch ? 874 : 1280, H = touch ? 402 : 720;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  breakables ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
// Where the try puts them (game/sim/trial.blood), the row of each among the models from 120 on (game/art/broken.blood), and where to stand.
const THINGS = [['crate', -24.6, 2, 132], ['barrel', -22.9, 1, 11], ['stack', -21, 3, 10], ['fence', -18.6, 0, 13]], Z = 38;
(async () => {
  const g = await open({ ...(touch ? { touch: true, size: { width: W, height: H } } : {}), dpr: +(process.env.DPR || (touch ? 2 : 1)) }), { page, step } = g;
  await page.goto('about:blank'); await page.goto(`http://localhost:${process.env.PORT || 8099}/dist/index.html?still&unrehearsed&brief&seed=5#try-breakables`); await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 });
  await page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); }); await step(30);
  const look = (x) => page.evaluate(([x, z]) => { dodo.frame(1 / 60, false); const r = dodo.g.words('runs', 0, 2048), i = dodo.g.floats('inst', 1, 400000).data; for (let k = 0; k + 3 < r.n; k += 4) { const m = r.data[k]; if (!(m >= 120 && m <= 132 || m === 10 || m === 11 || m === 13)) continue; for (let n = r.data[k + 1]; n < r.data[k + 1] + r.data[k + 2]; n++) if (Math.hypot(i[n * 20 + 3] - x, i[n * 20 + 11] - z) < 0.1) return m; } return 0; }, [x, Z]);
  const spot = (x, y, z) => page.evaluate(([x, y, z]) => { dodo.frame(1 / 60, false); const m = dodo.g.floats('frame', 0, 96).data, q = [0, 1, 3].map((r) => m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12]); return [(q[0] / q[2] + 1) * innerWidth / 2, (1 - q[1] / q[2]) * innerHeight / 2]; }, [x, y, z]);
  const floor = 0.6, me = () => page.evaluate(() => { const d = dodo.g.floats('probe', 9, 1024).data; return [d[0], d[1]]; });
  const con = async (b, a, n) => { await page.evaluate(([b, a]) => { navigator.getGamepads = () => [{ connected: true, axes: a, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [b, a]); await step(n); };
  let after; const cdp = touch ? await page.context().newCDPSession(page) : null, fingers = async (type, list, n) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: list.map(([id, x, y]) => ({ id, x, y })) }); await step(n); };
  /** Aim at a thing the way this kind of player does and hold the trigger until it looks different, or for ten seconds. */
  const shoot = async (x) => {
    const was = await look(x), [mx, mz] = await me(), far = Math.hypot(x - mx, Z - mz), [dx, dy] = await g.way((x - mx) / far, (Z - mz) / far); let now = was;
    if (pad) await con([], [0, 0, dx * 0.7, dy * 0.7], 16); else if (touch) { await fingers('touchStart', [[2, 740, 260]], 3); for (let i = 1; i <= 5; i++) await fingers('touchMove', [[2, 740 + dx * i * 9, 260 + dy * i * 9]], 3); }
    else { for (let i = 0; i < 3; i++) { await page.mouse.move(...await spot(x, floor, Z)); await step(10); } await page.mouse.down(); }
    for (let i = 0; i < 200 && now === was; i++) {
      if (pad) await con([7], [0, 0, dx * 0.7, dy * 0.7], 3); else if (!touch) await page.mouse.move(...await spot(x, floor, Z));
      await step(pad ? 0 : 3); now = await look(x);
    }
    if (pad) await con([], [0, 0, 0, 0], 3); else if (touch) await fingers('touchEnd', [], 3); else await page.mouse.up(); await step(10); after = await look(x);
    return now;
  };
  // On a slow machine the camera may still be on its way to them.
  for (let i = 0; i < 60; i++) { let all = true; for (const [, x] of THINGS) if (!await look(x)) all = false; if (all) break; await step(5); }
  for (const [name, x, , whole] of THINGS) check(await look(x) === whole, `the ${name} starts whole`, await look(x));
  await g.shot(`${out}/breakables_${how}_0.jpg`);
  const after_ = {}; // a round still in the air may take a thing a step further once the trigger is let go
  for (let stage = 1; stage <= 3; stage++) {
    for (const [name, x, row] of THINGS) {
      await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 100), [x + 0.1, Z + 4]); await step(20);
      const due = 120 + row * 3 + stage - 1; if (after_[name] === due) { check(true, `the ${name} was already there`); continue; }
      const now = await shoot(x); after_[name] = after; check(now === due, `the ${name} ${['splinters', 'is half gone', 'falls apart'][stage - 1]}`, now);
    }
    await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -22, 42, 0, 100)); await step(60); if (how === 'mouse') await page.mouse.move(...await spot(-22, 0, 39.6)); await step(60); await g.shot(`${out}/breakables_${how}_${stage}.jpg`);
  }
  // From the other side of where the barrel was, with nothing in the way any more.
  if (how === 'mouse') { await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -22.9, 39.2, 0, 100)); await step(5); await g.stride(0, -1, 60); const at = await me(); check(at[1] < 37.4, 'and there is nothing left to walk into', at); }
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `breakables ${how}: ${bad} FAILED` : `breakables ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  breakables ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
