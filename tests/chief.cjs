// The second boss by real browser events: his stamp, his charge, his whistle, and what he leaves behind.
// node tests/chief.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  chief ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

// One finger, by the browser's own touch events.
const fingers = async (page) => { const c = await page.context().newCDPSession(page); return (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 2 }] }); };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g;
  const text = () => page.evaluate(() => dodo.take(0)), save = () => text().then((t) => JSON.parse(t.slice(t.indexOf('{'))));
  const give = (t) => page.evaluate((t) => dodo.give(0, t), t), screen = () => page.evaluate(() => dodo.state[0]);
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return c; });
  const press = async (i) => { const set = (b) => page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, b); await set([i]); await step(2); await set([]); await step(2); };
  const play = async () => { await step(5); for (let i = 0; i < 6 && await screen() !== 0; i++) { const c = await controls(), id = [900, 600].find((k) => c[k]); if (touch) await g.tap(...c[id]); else await g.click(...c[id]); await step(4); } if (pad) await press(5); };
  const warp = (x, z) => page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]);

  await step(5); await give(fs.readFileSync(path.join(__dirname, 'data', 'save_v1_raid.txt'), 'utf8').trim());
  const t = await text(), body = t.slice(t.indexOf('{')), one = body.match(/"mobs":\[(\{[^}]*\})/)[1];
  // Him alone, outside the pay office, with the dodo in front of him.
  const AT = [-13, -32], who = (hp, more = {}) => JSON.stringify({ ...JSON.parse(one), arm: null, kind: 5, x: AT[0], z: AT[1], px: AT[0], pz: AT[1], hx: AT[0], hz: AT[1], gx: AT[0], gz: AT[1], lx: AT[0], lz: AT[1] + 3, hr: 5, hp, yaw: 0, notice: 1, mood: 'Combat', ...more }).replace(/"(x|z|px|pz|hx|hz|gx|gz|lx|lz|hr|hp|yaw|notice)":(-?\d+)(?=[,}])/g, '"$1":$2.0');
  const begin = async (hp, gap, more) => {
    const q = body.replace(/"mobs":\[.*\],"caches"/, () => `"mobs":[${who(hp, more)}],"caches"`).replace(/"breed":\d+/g, '"breed":0');
    check(await give(`DODO 3 ${sum(q)} ${q}`), 'a raid with him in it loads');
    await play(); await warp(AT[0], AT[1] + gap);
  };
  const him = async () => (await save()).raid[0].mobs[0];
  const until = async (f, n = 90) => { for (let i = 0; i < n; i++) { await step(3); if (f(await him())) return true; } return false; };

  await begin(760, 2.3);
  check(await until((m) => m.mood === 'Windup' && m.aim > 0), 'close by he rears up to stamp');
  await step(24); await g.shot(`${out}/chief_${how}_stamp.jpg`);
  const before = (await save()).raid[0].me.hp; await until((m) => m.mood !== 'Windup'); await g.shot(`${out}/chief_${how}_down.jpg`);
  check((await save()).raid[0].me.hp < before - 5, 'and it hurts to stay');
  await begin(760, 7.5);
  check(await until((m) => m.mood === 'Windup' && m.aim === 0), 'further off he winds up to run'); await g.shot(`${out}/chief_${how}_wind.jpg`);
  check(await until((m) => m.mood === 'Charge'), 'and runs'); await step(12); await g.shot(`${out}/chief_${how}_charge.jpg`);
  // Aims at him and shoots, a round at a time, until `f` is so.
  const size = page.viewportSize(), finger = touch ? await fingers(page) : null;
  const shoot = async (f) => {
    const look = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 512), d = v.data; return { x: d[0], z: d[1], mx: d[12], mz: d[13], sx: d[16], sy: d[17] }; });
    if (touch) await finger('touchStart', size.width - 130, size.height - 100);
    let done = false;
    for (let k = 0; k < 60 && !done; k++) {
      const q = await look(), [dx, dz] = await g.way(q.mx - q.x, q.mz - q.z), l = Math.hypot(dx, dz) || 1, on = k % 3 > 0;
      if (touch) await finger('touchMove', size.width - 130 + dx / l * 60, size.height - 100 + dz / l * 60);
      else if (pad) await hold([0, 0, dx / l, dz / l], on ? [7] : []);
      else { await page.mouse.move((q.sx + 1) * size.width / 2, (1 - q.sy) * size.height / 2); await page.mouse[on ? 'down' : 'up'](); }
      await step(5); done = f((await save()).raid[0]);
    }
    if (touch) await finger('touchEnd'); else if (pad) await hold([0, 0, 0, 0], []); else await page.mouse.up();
    return done;
  };
  const hold = (axes, b) => page.evaluate(([axes, b]) => { navigator.getGamepads = () => [{ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [axes, b]);

  await begin(381, 5, { mood: 'Dazed' });
  check(await shoot((r) => r.mobs.length === 3), 'shot to half his health he whistles for two bailiffs'); await g.shot(`${out}/chief_${how}_whistle.jpg`);
  check((await save()).raid[0].mobs.slice(1).every((m) => m.kind === 3), 'and both are bailiffs');
  await begin(3, 5, { mood: 'Dazed' });
  check(await shoot((r) => r.mobs[0].mood === 'Dead'), 'and he can be shot dead'); await step(60); await g.shot(`${out}/chief_${how}_dead.jpg`);
  const end = (await save()).raid[0], { x, z } = end.mobs[0], left = end.caches.filter((c) => Math.hypot(c.x - x, c.z - z) < 3);
  check(left.some((c) => c.items.some((i) => i.id === 46)), "leaving the paymaster's key", [[x, z], left.map((c) => c.items.map((i) => i.id))]);
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `chief ${how}: ${bad} FAILED` : `chief ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  chief ${how}: ${String(e.stack || e).slice(0, 900)}`); process.exit(1); });
