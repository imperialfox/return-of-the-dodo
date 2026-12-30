// Two copies of the game in one raid, each played with real keys and mouse, with slow post between them.
// The post here is this script. What carries it between real players is not tested.
// node tests/together.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, words } = require('./driver.cjs');
const out = process.argv.slice(2).find((a) => !['highlands', 'crossing'].includes(a)) || '/tmp', LATE = 9;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  together: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };

(async () => {
  const one = await open(), two = await open({ browser: one.browser });
  const both = [one, two], post = [], marks = [new Map(), new Map()];
  let now = 0;
  const read = (g) => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = v.data; return { x: d[0], z: d[1], hp: d[2], t: d[4], open: d[6], kills: d[8], mobs: d[11], screen: dodo.state[0], phase: dodo.state[6], shared: dodo.g.shared() }; });
  /** Both play on, a tick at a time, with their letters arriving late and unevenly. */
  const pass = async (ticks, talk = [true, true]) => {
    for (let k = 0; k < ticks; k++, now++) {
      for (const i of [0, 1]) {
        const due = []; for (let j = 0; j < post.length;) if (post[j].to === i && post[j].at <= now && !due.stop) due.push(...post.splice(j, 1)); else { if (post[j].to === i) due.stop = true; j++; }
        const got = await both[i].page.evaluate(([due, seat, send]) => {
          for (const d of due) if (!dodo.g.heard(seat, new Uint32Array(d))) throw new Error('a letter was refused');
          dodo.frame(1 / 60, false);
          const news = send ? dodo.g.news() : null;
          return { news: news && Array.from(news), shared: dodo.g.shared() };
        }, [due.map((d) => d.news), 1 - i, talk[i] && now % 3 === 2]);
        if (got.news) post.push({ to: 1 - i, at: now + LATE + (now * 7 + i) % 4, news: got.news });
        if (got.shared?.markAt) marks[i].set(got.shared.markAt, got.shared.mark);
      }
    }
  };
  /** Walk one of them to a spot with the keyboard, the two nearest of its eight ways, while both play on. */
  const walk = async (g, x, z, near) => {
    let down = [];
    const KEYS = [['d'], ['d', 's'], ['s'], ['s', 'a'], ['a'], ['a', 'w'], ['w'], ['w', 'd']];
    for (let k = 0; k < 120; k++) {
      const p = await read(g), d = Math.hypot(x - p.x, z - p.z); if (d < near || d > 60) break;
      const [sx, sy] = await g.way((x - p.x) / d, (z - p.z) / d), keys = KEYS[(Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) + 8) % 8];
      for (const q of down) if (!keys.includes(q)) await g.page.keyboard.up(q); for (const q of keys) if (!down.includes(q)) await g.page.keyboard.down(q); down = keys; await pass(6);
    }
    for (const q of down) await g.page.keyboard.up(q);
  };
  const said = async (g) => (await words(g.page)).map((w) => w.s).join(' | '), place = (g) => g.page.evaluate(() => dodo.state[9] & 15);
  /** From the highlands to the coast on foot: one alone has to wait, and both arrive together. */
  const cross = async () => {
    await walk(one, 27, 54.2, 0.8); await pass(140);
    const lone = [await place(one), await place(two), await said(one)]; check(lone[0] === 3 && lone[1] === 3 && /Waiting for the others/.test(lone[2]), 'one alone waits at the path', lone); await one.shot(`${out}/crossing_waits.jpg`);
    await walk(two, 26, 54.2, 0.8); await pass(150);
    const at = [await place(one), await place(two)], [a, b] = [await read(one), await read(two)];
    check(at[0] === 0 && at[1] === 0, 'both walk over to the coast', [at, a, b]);
    check(Math.hypot(a.x - 21, a.z + 52.5) < 5 && Math.hypot(a.x - b.x, a.z - b.z) < 4, 'and come out side by side', [a, b]); await one.shot(`${out}/crossing_one.jpg`); await two.shot(`${out}/crossing_two.jpg`);
    marks.forEach((m) => m.clear()); await one.page.keyboard.down('a'); await pass(60); await one.page.keyboard.up('a'); await pass(240);
    const c = await read(one), n = agree(); check(Math.hypot(c.x - a.x, c.z - a.z) > 0.5, 'where they can walk on', [a, c]); check(n > 3, 'and both copies have the same raid at every full second', n);
  };
  const finish = async () => {
    check(one.errors.length + two.errors.length === 0, 'no errors in either page', [...one.errors, ...two.errors]);
    await one.browser.close();
    console.log(bad ? `together: ${bad} FAILED` : 'together: all passed');
    process.exit(bad ? 1 : 0);
  };
  const agree = () => { let n = 0; for (const [t, m] of marks[0]) if (marks[1].has(t)) { if (marks[1].get(t) !== m) return { differs: t }; n++; } return n; };

  await one.step(5); await two.step(5);
  const crew = [{ name: 'Raphus', profile: await one.page.evaluate(() => dodo.g.profile()) }, { name: 'Cucullatus the Second', profile: await two.page.evaluate(() => dodo.g.profile()) }];
  // `node tests/together.cjs highlands` goes to the other place the leader can choose, and `crossing` only walks from there to the coast.
  const crossing = process.argv.includes('crossing'), seed = crossing ? 7 : 5; // On island 7 they surface near the path.
 
  if (crossing || process.argv.includes('highlands')) crew[0].profile = crew[0].profile.replace('"place":0', '"place":3');
  check(!(await two.page.evaluate((c) => dodo.g.setOut([5, 0], 1, [c, { name: 'x', profile: '{}' }]), crew[0])), 'a profile that makes no sense is refused');
  const began = [await one.page.evaluate(([c, s]) => dodo.g.setOut([s, 0], 0, c, true), [crew, seed]), await two.page.evaluate(([c, s]) => dodo.g.setOut([s, 0], 1, c, true), [crew, seed])];
  check(began[0] && began[1], 'both set out', began);
  await pass(30);
  if (crossing) { await cross(); return finish(); }
  // One plays zoomed all the way out and the other all the way in, throughout: what a player sees must never reach the rules.
  for (const [g, way] of [[one, 60], [two, -60]]) for (let i = 0; i < 6; i++) { await g.page.evaluate((way) => document.getElementById('game').dispatchEvent(new WheelEvent('wheel', { deltaY: way * 3, bubbles: true, cancelable: true })), way); await pass(1); }
  const seen = await Promise.all(both.map((g) => g.page.evaluate(() => JSON.parse(dodo.take(1)).zoom)));
  check(seen[0] === 1 && seen[1] === -1, 'one is zoomed out and the other in', seen);
  const a = await read(one), b = await read(two);
  check(a.phase === 1 && b.phase === 1 && Math.hypot(a.x - b.x, a.z - b.z) < 3 && Math.hypot(a.x - b.x, a.z - b.z) > 0.8, 'they start side by side', [a, b]);

  await one.page.keyboard.down('d'); await pass(5);
  const quick = await read(one);
  check(Math.hypot(quick.x - a.x, quick.z - a.z) > 0.05, 'your own dodo moves before the post comes', [a, quick]);
  await two.page.keyboard.down('s'); await pass(35);
  await one.page.keyboard.up('d'); await two.page.keyboard.up('s'); await pass(30);
  await one.shot(`${out}/together_one.jpg`); await two.shot(`${out}/together_two.jpg`);

  await one.page.mouse.move(900, 200); await one.page.mouse.down(); await pass(40); await one.page.mouse.up();
  await one.page.keyboard.press('Tab'); await pass(6);
  const bag = await read(one);
  await pass(30);
  const later = await read(one);
  check(bag.screen === 2 && later.t > bag.t + 0.3, 'the raid does not stop for an open bag', [bag, later]);
  await one.page.keyboard.press('Tab'); await pass(4);
  await one.page.keyboard.press('Escape'); await pass(30);
  const held = await read(one);
  check(held.screen === 9 && held.t > later.t + 0.3, 'nor for the pause menu', held);
  await one.page.keyboard.press('Escape'); await pass(120);
  // A flag one of them puts down, and takes away again.
  const flags = async (g) => new Set((await words(g.page)).filter((w) => /^\d+ m$/.test(w.s)).map((w) => w.s)).size, before = await flags(two);
  await one.page.mouse.move(900, 360); await pass(20); await one.page.keyboard.press('n'); await pass(40);
  check(await flags(two) > before, 'a flag is seen by the other player', [before, await flags(two)]); await two.shot(`${out}/together_flag.jpg`);
  await one.page.keyboard.press('n'); await pass(40);
  check(await flags(two) === before, 'and is gone when it is taken away', [before, await flags(two)]);
  const n = agree();
  check(n > 3, 'both copies have the same raid at every full second', n);

  // Nothing from the second player: the first waits, and carries on when told they have left.
  await pass(140, [true, false]);
  const stuck = await read(one);
  await one.shot(`${out}/together_waiting.jpg`);
  check(stuck.shared.slow === 1, 'it says who it is waiting for', stuck);
  await one.page.evaluate(() => dodo.g.left(1)); post.length = 0;
  for (let i = 0; i < 40; i++) await one.step(1);
  const alone = await read(one);
  check(alone.t > stuck.t + 0.5 && alone.shared.slow === -1, 'and carries on when they are gone', [stuck, alone]);
  await finish();
})().catch((e) => { console.error(e); process.exit(1); });
