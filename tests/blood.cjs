// Blood: a real shot leaves some on the floor, a body gathers a pool that spreads, a trip keeps it and horde mode mops it up.
// node tests/blood.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', W = touch ? 874 : 1280, H = touch ? 402 : 720;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  blood ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const foe = (kind, x, z, hp) => `{"kind":${kind},"x":${x},"z":${z},"px":${x},"pz":${z},"yaw":0.8,"hp":${hp},"mood":"Idle","t":0.0,"notice":0.0,"lx":0.0,"lz":39.4,"hx":${x},"hz":${z},"hr":0.1,"gx":${x},"gz":${z},"going":false,"path":[],"step":0,"think":50.0,"repath":0.0,"sees":false,"held":0.0,"cool":5.0,"burst":0,"load":9,"reload":0.0,"aim":0.0,"side":1.0,"post":0,"flinch":0.0,"flash":0.0,"walked":0.0,"speed":0.0,"shown":0.0,"fall":0.0,"hop":0.0}`;
(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : { dpr: +process.env.DPR || 1 }), { hit, press, controls } = hands(g, how);
  const marks = () => g.page.evaluate(() => { const v = dodo.g.floats('look', 15, 4096), d = Array.from(v.data.slice(0, v.n)), q = []; for (let i = 0; i < d.length; i += 14) if (d[i + 7] < 5.5 /* not the shade of a room */) q.push({ x: d[i], z: d[i + 2], size: d[i + 3], up: d[i + 5], pool: d[i + 7] === 1 }); return q; });
  const probe = () => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 1024), d = Array.from(v.data.slice(0, v.n)); return { x: d[0], z: d[1], hp: d[2], kills: d[8], phase: dodo.state[6], screen: dodo.state[0], mobs: Array.from({ length: d[11] }, (_, i) => d.slice(12 + i * 6, 18 + i * 6)) }; });
  const text = fs.readFileSync(path.join(__dirname, 'data', 'save_v3_raid.txt'), 'utf8').trim();
  const crowd = [foe(0, 0.0, 39.4, 60.0), foe(0, 2.2, 38.4, 60.0), foe(2, -2.2, 38.6, 48.0), foe(3, 0.8, 32.6, 165.0)].join();
  const body = text.slice(text.indexOf('{')).replace(/"mobs":\[.*\],"caches"/, `"mobs":[${crowd}],"caches"`).replace(/("me":\{[^}]*"hp":)[\d.]+/, '$199999');
  await g.step(5); if (how === 'pad') await press(0); if (touch) await g.tap(5, 5);
  if (!await g.page.evaluate((t) => dodo.give(0, t), `DODO 3 ${sum(body)} ${body}`)) throw new Error('the save was refused');
  await g.step(3); for (let i = 0; i < 6 && (await probe()).screen !== 0; i++) { const { c } = await controls(); await hit(c[900] ? 900 : 600); await g.step(3); }
  await g.page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 0, 36, 0, 60)); await g.step(20);
  check(!(await marks()).length, 'the floor starts clean', await marks());
  // Aim at each in turn, a little above its feet, until it stays down.
  const kill = async (i, looked) => {
    for (let k = 0; k < 90; k++) {
      const m = (await probe()).mobs[i]; if (m[2] <= 0) return true;
      await g.page.mouse.move((m[4] + 1) / 2 * W, (1 - m[5]) / 2 * H); await g.step(6);
      await g.page.mouse.down(); await g.step(4); await g.page.mouse.up(); await g.step(6);
      if (looked && (await probe()).mobs[i][2] < m[2]) { await looked(); looked = null; }
      if (k % 12 === 11) { await g.key('r'); await g.step(150); }
    }
    return false;
  };
  check(await kill(0, async () => { await g.step(3); await g.shot(`${out}/blood_hit.jpg`); await g.step(12); check((await marks()).some((m) => !m.pool), 'a shot that lands leaves blood', await marks()); }), 'the clerk goes down');
  await g.step(50); const young = (await marks()).filter((m) => m.pool);
  check(young.length === 1, 'a pool begins under the body', young);
  for (const i of [1, 2, 3]) await kill(i);
  await g.step(60 * 10); const old = (await marks()).filter((m) => m.pool && Math.hypot(m.x - young[0].x, m.z - young[0].z) < 0.1);
  check(old.length === 1 && old[0].size > young[0].size * 1.8, 'and spreads slowly', [young, old]);
  await g.shot(`${out}/blood_pools.jpg`);
  const count = (await marks()).length; await g.step(60 * 25); check((await marks()).length === count, 'out on a trip it stays', [count, (await marks()).length]);

  // The mill: a whole shift goes at once, and a while later nobody would know.
  await g.page.reload(); await g.page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 });
  await g.page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); document.querySelector('canvas').style.transition = 'none'; });
  await g.step(20); await hit(910); await hit(3460); await g.step(10);
  check(!(await marks()).length, 'horde mode starts with a clean floor of its own');
  const night = (...a) => g.page.evaluate((a) => dodo.g.x.dodo_debug_night(dodo.g.h, ...a), a);
  await night(6, 3000, 1, 9); let up = 0;
  const near = async () => { const p = await probe(); return p.mobs.filter((m) => m[2] > 0 && Math.hypot(m[0] - p.x, m[1] - p.z) < 5).length; };
  for (let i = 0; i < 100 && up < 3; i++) { await g.step(6); up = await near(); }
  // Then everybody who comes up goes at once, so the dodo lives to see the floor.
  const wipe = async (n) => { for (let i = 0; i < n; i++) { await night(0, 3000, 1, 2); await g.step(60); } };
  await wipe(6); const pools = (await marks()).filter((m) => m.pool); check(pools.length > 1, 'a shift that goes at once leaves its pools', [up, pools.length]); await g.shot(`${out}/blood_horde.jpg`);
  // Somebody new who dies in an old pool keeps it, as it should, so only those left alone are watched.
  // The egg leaves the health of those it fells as it was, so everybody lying or standing there counts.
  const about = async () => (await probe()).mobs.map((m, i) => ({ who: `${i} ${m[0]} ${m[1]}`, x: m[0], z: m[1] }));
  const known = new Set((await about()).map((m) => m.who)); let alone = pools;
  for (let i = 0; i < 20; i++) { await wipe(1); for (const m of await about()) if (!known.has(m.who)) { known.add(m.who); alone = alone.filter((p) => Math.hypot(p.x - m.x, p.z - m.z) > 0.6); } }
  const left = (await marks()).filter((m) => m.pool && alone.some((p) => Math.hypot(p.x - m.x, p.z - m.z) < 0.02)); check((await probe()).phase === 1 && alone.length > 0 && !left.length, 'and they are mopped up', [alone.length, left]);
  check(!g.errors.length, 'no faults', g.errors);
  await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
