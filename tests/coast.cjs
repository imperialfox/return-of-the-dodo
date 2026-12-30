// The three things tests/raid.cjs leaves out: the boat, the cyclone and the Factor. Real mouse and key events, time stepped by hand.
// node tests/coast.cjs [boat|cyclone|boss]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const what = process.argv[2] || 'boat';
// The question about the Factor is whether he can be beaten. This player wins about three fights in four (25 of 32, on two builds, 2026-12-29), so it gets three, each from other sides.
const FIGHTS = 3, fight = +(process.env.FIGHT || 1);
let bad = 0;
const check = (ok, name, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  ${what}: ${name}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
(async () => {
  const g = await open(), { page, step } = g;
  // Start with a better-dressed dodo, from a save signed the way the game signs it.
  await step(5);
  await page.evaluate((boss) => {
    const t = dodo.take(0), j = JSON.parse(t.slice(t.indexOf('{'))), it = (id, n, load = 0, round = 0) => ({ id, n, cond: 1, load, round });
    if (boss) { j.pro.worn[0] = it(4, 1, 20, 10); j.pro.worn[2] = it(16, 1); j.pro.pack[0] = it(10, 60); j.pro.pack[1] = it(11, 10); j.pro.pack[2] = it(10, 60); j.pro.pack[3] = it(12, 6); j.pro.pack[4] = it(12, 6);
      // The Factor has had six times the health he began with since 2026-12-29, and with 140 rounds this player mostly ran dry first: that is no answer to whether he can be beaten.
      j.pro.worn[4] = it(20, 1); while (j.pro.pack.length < 14) j.pro.pack.push(it(0, 0)); for (let i = 5; i < 11; i++) j.pro.pack[i] = it(10, 120); }
    const b = JSON.stringify(j); let h = 0xcbf29ce484222325n;
    for (let i = 0; i < b.length; i++) h = ((h ^ BigInt(b.charCodeAt(i))) * 0x100000001b3n) & 0xffffffffffffffffn;
    if (!dodo.give(0, `DODO 1 ${h} ${b}`)) throw new Error('the prepared save was refused');
  }, what === 'boss');
  const read = () => page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = Array.from(v.data.slice(0, v.n)); return { x: d[0], z: d[1], hp: d[2], t: d[4], kills: d[8], escapes: d[9], screen: dodo.state[0], phase: dodo.state[6], mobs: Array.from({ length: d[11] }, (_, i) => { const q = 12 + i * 6; return { i, x: d[q], z: d[q + 1], hp: d[q + 2], kind: d[q + 3], sx: d[q + 4], sy: d[q + 5] }; }) }; });
  const hit = async (id) => { const p = await page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id); if (!p) throw new Error(`no control ${id}`); await g.click(...p); };
  const warp = async (x, z, t = 0) => { await page.evaluate(([x, z, t]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, t), [x, z, t]); await step(10); };
  await step(3); await hit(900); await warp(-0.6, 3.4); await g.key('f', 6); await hit(400); await hit(410);

  if (what === 'boat') {
    await warp(-56.5, -14.3); await g.key('f', 6);
    await g.shot('/tmp/c_bell.jpg');
    // Everyone in earshot comes to look, so wait up the coast and step aboard at the last moment.
    let s, waited = 0; await warp(-30, 52);
    for (; waited < 45; waited++) { await step(60); s = await read(); if (s.phase !== 1) break; if (waited === 19) { await warp(-57.4, -14.3); await step(30); await g.shot('/tmp/c_boat.jpg'); } }
    check(s.phase === 2 && s.escapes === 1, 'rung for, waited for, and home', { phase: s.phase, seconds: waited, hp: s.hp });
    check(waited >= 20, 'and it took its time', waited);
  }
  if (what === 'cyclone') {
    await warp(-20, 20, 350); await step(900); let s = await read();
    check(s.t > 360 && s.phase === 1, 'the wind turns', s.t);
    await g.shot('/tmp/c_turn.jpg');
    await warp(-20, 20, 539); const h0 = (await read()).hp; await step(300); s = await read();
    check(s.hp < h0 - 3 || s.phase === 3, 'the full cyclone hurts outdoors', [h0, s.hp]);
    await g.shot('/tmp/c_full.jpg');
    for (let k = 0; k < 90 && s.phase === 1; k++) { await step(60); s = await read(); }
    check(s.phase === 3 && s.screen === 12, 'and ends the trip of anyone who stays', [s.phase, s.hp]);
    await step(200); await g.shot('/tmp/c_lost.jpg');
  }
  if (what === 'boss') {
    let s = await read(), b = s.mobs.find((m) => m.kind === 4);
    check(!!b, 'the Factor is on the island');
    let mends = 0, shots = 0, down = false, seen = 0, had = 1e9, dull = 0;
    for (let k = 0; k < 1400 && b; k++) {
      s = await read(); b = s.mobs[b.i];
      if (b.hp <= 0 || s.phase !== 1) break;
      // Badly hurt: break off, mend out of sight, come back. What a careful player does, though this one never steps out of his wedge.
      if (s.hp < 70) { if (down) { await page.mouse.up(); down = false; } await warp(-30, 52, 5); mends++; for (let q = 0; q < 2; q++) { await g.key('q', 4); await step(200); } continue; }
      const d = Math.hypot(b.x - s.x, b.z - s.z);
      // Keep a carbine's distance and a clear line: nobody goes on firing into a wall. The walk between is skipped.
      if (b.hp < had) { had = b.hp; dull = 0; } else dull++;
      if (d < 6 || d > 16 || dull > 6) { dull = 0; if (down) { await page.mouse.up(); down = false; } const a = k * 0.7 + (fight - 1) * 0.52, r = [9, 6.5, 7.5][k % 3]; await warp(b.x + Math.cos(a) * r, b.z + Math.sin(a) * r, 5); s = await read(); b = s.mobs[b.i]; }
      await page.mouse.move((b.sx + 1) * 640, (1 - b.sy) * 360);
      if (!down) { await step(8); await page.mouse.down(); down = true; } // a heavy gun takes a moment to come round
      await step(8); shots++;
      if (k % 12 === 11) { await page.mouse.up(); down = false; await step(4); }
      if (k === 20 || k === 60) await g.shot(`/tmp/c_boss${seen++}.jpg`);
    }
    if (down) await page.mouse.up();
    if (b && b.hp > 0 && fight < FIGHTS && !bad && !g.errors.length) {
      console.log(`      fight ${fight} of ${FIGHTS} lost: he had`, Math.round(b.hp), 'left, the dodo', Math.round(s.hp), 'after', shots, 'bursts');
      await g.browser.close();
      process.exit(require('node:child_process').spawnSync(process.execPath, [__filename, 'boss'], { stdio: 'inherit', env: { ...process.env, FIGHT: fight + 1 } }).status ?? 1);
    }
    check(b && b.hp <= 0, 'can be beaten with hard rounds and plate', { boss: b && b.hp, me: s.hp, phase: s.phase, shots });
    console.log('      health left', Math.round(s.hp), 'after', shots, 'bursts and', mends, 'retreats');
    if (s.phase === 1 && b.hp <= 0) { await warp(b.x, b.z + 0.7, 5); await g.key('f', 6); await step(200); check((await read()).screen === 2, 'and searched'); await g.shot('/tmp/c_bossloot.jpg'); }
  }
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `${what}: ${bad} FAILED` : `${what}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  ${what}: ${String(e.stack || e).slice(0, 400)}`); process.exit(1); });
