// Two copies of the game in one raid, each played with real keys and mouse, with slow post between them.
// The post here is this script. What carries it between real players is not tested.
// node tests/together.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, words } = require('./driver.cjs');
const out = process.argv.slice(2).find((a) => a !== 'highlands') || '/tmp', LATE = 9;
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
  const agree = () => { let n = 0; for (const [t, m] of marks[0]) if (marks[1].has(t)) { if (marks[1].get(t) !== m) return { differs: t }; n++; } return n; };

  await one.step(5); await two.step(5);
  const crew = [{ name: 'Raphus', profile: await one.page.evaluate(() => dodo.g.profile()) }, { name: 'Cucullatus the Second', profile: await two.page.evaluate(() => dodo.g.profile()) }];
  // `node tests/together.cjs highlands` goes to the other place the leader can choose.
  if (process.argv.includes('highlands')) crew[0].profile = crew[0].profile.replace('"place":0', '"place":3');
  check(!(await two.page.evaluate((c) => dodo.g.setOut([5, 0], 1, [c, { name: 'x', profile: '{}' }]), crew[0])), 'a profile that makes no sense is refused');
  const began = [await one.page.evaluate((c) => dodo.g.setOut([5, 0], 0, c, true), crew), await two.page.evaluate((c) => dodo.g.setOut([5, 0], 1, c, true), crew)];
  check(began[0] && began[1], 'both set out', began);
  await pass(30);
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
  check(one.errors.length + two.errors.length === 0, 'no errors in either page', [...one.errors, ...two.errors]);
  await one.browser.close();
  console.log(bad ? `together: ${bad} FAILED` : 'together: all passed');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
