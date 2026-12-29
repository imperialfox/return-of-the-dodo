// A night in the mill for two: choosing it together, one screen each, a purse each, one leaving, one out for a shift, the end of it, and nobody's own game the worse.
// The post between the two is this script, as in tests/together.cjs.
// node tests/nightcrew.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, words, hands } = require('./driver.cjs');
const out = process.argv[2] || '/tmp', S = { Play: 0, Title: 1, Pause: 9, Over: 12, Crew: 17 };
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  nightcrew: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };

(async () => {
  const one = await open(), two = await open({ browser: one.browser }), both = [one, two];
  let post, marks, now;
  const read = (g) => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 1024), d = v.data; return { x: d[0], z: d[1], hp: d[2], cash: d[5], kills: d[8], mobs: d[11], screen: dodo.state[0], phase: dodo.state[6], shared: dodo.g.shared(), own: dodo.take(0) }; });
  const says = async (g, s) => (await words(g.page)).some((w) => w.s.includes(s)), body = (t) => t.slice(t.indexOf('{')).replace(/"latch":\w+/, '');
  /** Three ticks each at a time, with letters a little late. */
  const pass = async (ticks, talk = [true, true]) => {
    for (let k = 0; k < ticks; k += 3, now += 3) {
      const news = await Promise.all(both.map((g, i) => {
        const due = post.filter((p) => p.to === i && p.at <= now); post = post.filter((p) => !due.includes(p));
        return g.page.evaluate(([due, seat, send]) => {
          for (const d of due) if (!dodo.g.heard(seat, new Uint32Array(d))) throw new Error('a letter was refused');
          for (let i = 0; i < 3; i++) dodo.frame(1 / 60, false);
          const n = send ? dodo.g.news() : null, s = dodo.g.shared(); return { n: n && Array.from(n), at: s?.markAt, mark: s?.mark };
        }, [due.map((d) => d.news), 1 - i, talk[i]]);
      }));
      news.forEach((n, i) => { if (n.n) post.push({ to: 1 - i, at: now + 9, news: n.n }); if (n.at) marks[i].set(n.at, n.mark); });
    }
  };
  const agree = () => { let n = 0; for (const [t, m] of marks[0]) if (marks[1].has(t)) { if (marks[1].get(t) !== m) return { differs: t }; n++; } return n; };
  const begin = async (night) => {
    post = []; marks = [new Map(), new Map()]; now = 0;
    const crew = []; for (const [i, g] of both.entries()) crew.push({ name: ['Raphus', 'Cucullatus'][i], profile: await g.page.evaluate(() => dodo.g.profile()) });
    return Promise.all(both.map((g, i) => g.page.evaluate(([c, i, night]) => dodo.g.setOut([5, 0], i, c, true, false, night), [crew, i, night])));
  };
  for (const g of both) { await g.step(20); await hands(g, 'mouse').hit(901); await g.step(30); }
  const own = await Promise.all(both.map(async (g) => body((await read(g)).own)));

  check((await begin(1)).every(Boolean), 'both start the night');
  await pass(60 * 7);
  let a = await read(one), b = await read(two);
  check(a.phase === 1 && b.phase === 1 && a.cash === 0 && b.cash === 0 && Math.hypot(a.x - b.x, a.z - b.z) > 0.8 && Math.hypot(a.x - b.x, a.z - b.z) < 6, 'side by side in the mill with nothing in either purse', [a.phase, b.phase, a.cash, b.cash, a.x, a.z, b.x, b.z]);
  check(await says(one, 'SHIFT 1') && await says(two, 'SHIFT 1'), 'the shift is announced to both');
  await pass(60 * 6); await one.shot(`${out}/nightcrew_mill.jpg`); a = await read(one); check(a.mobs > 0, 'and the staff come', a.mobs);
  // One stands still, goes down, is not helped and is out until the shift is over. The other runs in circles.
  let sat = false, turn = 0, held = [], was = null, bump = -1; const over = async () => (await Promise.all(both.map(read))).every((r) => r.screen === S.Over);
  const KEYS = [['d'], ['d', 's'], ['s'], ['s', 'a'], ['a'], ['a', 'w'], ['w'], ['w', 'd']], [ex, ey] = await two.way(1, 0), lean = Math.atan2(ey, ex), start = await read(two);
  await two.page.keyboard.down('Shift');
  for (; turn < 320 && !sat; turn++) {
    // The way that keeps the nearest of the staff furthest off, near where the night began, and not into the wall it has just met.
    const m = await two.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 1024), d = v.data, o = []; for (let i = 0; i < d[11]; i++) if (d[14 + i * 6] > 0) o.push([d[12 + i * 6], d[13 + i * 6]]); return { x: d[0], z: d[1], o }; });
    if (was && Math.hypot(m.x - was.x, m.z - was.z) < 0.25) bump = was.k; else if (turn % 6 === 0) bump = -1;
    let best = -1e9, k = 0;
    for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4 - lean, x = m.x + Math.cos(w) * 1.6, z = m.z + Math.sin(w) * 1.6, near = Math.min(6, ...m.o.map(([a, b]) => Math.hypot(a - x, b - z))), v = near - 0.25 * Math.hypot(x - start.x, z - start.z) - (bump >= 0 && Math.min((i - bump + 8) % 8, (bump - i + 8) % 8) < 2 ? 5 : 0); if (v > best) { best = v; k = i; } }
    for (const q of held) if (!KEYS[k].includes(q)) await two.page.keyboard.up(q); for (const q of KEYS[k]) if (!held.includes(q)) await two.page.keyboard.down(q); held = KEYS[k];
    was = { ...m, k }; await pass(12); if (turn % 5 === 0) sat = await says(one, 'Out until the shift is over');
  }
  for (const q of held) await two.page.keyboard.up(q); await two.page.keyboard.up('Shift'); b = await read(two);
  await pass(30); check(sat && b.phase === 1 && await says(one, 'You are watching Cucullatus'), 'whoever is not helped in time is out for the shift, and watches the other', [sat, turn, b.phase, b.hp]); await one.shot(`${out}/nightcrew_out.jpg`);
  for (let i = 0; i < 90 && !await over(); i++) await pass(60);
  let n = agree(); check(n > 10, 'both copies have the same night at every full second', n);
  await pass(60 * 8); check(await over(), 'with nobody left standing the night ends for both', [(await read(one)).screen, (await read(two)).screen]);
  for (const g of both) { await g.page.mouse.click(40, 200); await pass(3); } await pass(60);
  check(await says(one, 'Retired by all of you') && !(await says(one, 'Your best')), 'the last panel counts for everybody'); await one.shot(`${out}/nightcrew_over.jpg`);
  for (const g of both) { await hands(g, 'mouse').hit(3463); await g.step(10); }
  const after = await Promise.all(both.map(read));
  check(after.every((r, i) => r.phase === 0 && body(r.own) === own[i]), 'and each is back in a Nest that never noticed', after.map((r) => [r.phase, r.screen]));

  // One leaves, the other plays on.
  check((await begin(2)).every(Boolean), 'both start an endless one'); await pass(30);
  await two.page.keyboard.press('Escape'); await pass(6); await hands(two, 'mouse').hit(612); await pass(3); await hands(two, 'mouse').hit(612); await pass(60);
  a = await read(one); b = await read(two); check(a.phase === 1 && a.screen === S.Play && b.phase !== 1, 'one can leave without ending it for the other', [a.phase, a.screen, b.phase, b.screen]);
  const from = a.shared.markAt; await pass(60 * 4); a = await read(one); check(a.shared.markAt > from + 60 && a.phase === 1, 'who plays on', [from, a.shared]);

  // Choosing it: whoever is in charge has the say.
  const three = await open({ browser: one.browser });await three.page.evaluate(() => { dodo.input.linked = true; }); await three.step(20); const h = hands(three, 'mouse'); await h.hit(901); await three.step(20);
  await three.page.keyboard.press('Escape'); await three.step(4); await h.hit(613); await three.step(4); await h.hit(4000); await three.step(4);
  const seat = (name) => ({ name, state: 0, at: [], tag: '' }), lobby = (me, night) => three.page.evaluate((l) => dodo.give(3, JSON.stringify(l)), { state: 1, me, code: 'ABCDE', pvp: true, night, locked: false, seats: ['Raphus', 'Cucullatus', 'Walghvogel', 'Late Edition'].map(seat) });
  check((await read(three)).screen === S.Crew, 'the choice of nights has a way to friends', (await read(three)).screen); await lobby(0, 1); await three.step(4);
  check(await three.page.evaluate(() => dodo.take(17)) === '1' && await says(three, 'You cannot hurt each other'), 'the night is chosen in Play together', await three.page.evaluate(() => dodo.take(17)));
  await three.shot(`${out}/nightcrew_choice.jpg`);
  await lobby(1, 2); await three.step(4); check(await says(three, 'endless') && !(await h.controls()).c[3999], 'and the others are told, without a say');
  // The same with no code, so with one row more, and on a phone.
  const phone = await open({ browser: one.browser, touch: true, size: { width: 874, height: 402 } }); await phone.page.evaluate(() => { dodo.input.linked = true; }); await phone.step(20);
  for (const [g, w, tall, name] of [[three, 1280, 720, 'desk'], [phone, 874, 402, 'phone']]) for (const code of ['', 'ABCDE']) {
    const p = hands(g, g === phone ? 'touch' : 'mouse'); if ((await read(g)).screen !== S.Crew) { await g.tap(5, 5); await p.hit(908); await g.step(3); }
    await g.page.evaluate((l) => dodo.give(3, JSON.stringify(l)), { state: 1, me: 0, code, pvp: true, night: 2, locked: false, seats: ['Raphus', 'Cucullatus', 'Walghvogel', 'Late Edition'].map(seat) }); await g.step(4);
    const { c } = await p.controls(), top = c[3999], last = (await words(g.page)).find((q) => q.s.startsWith('Late Edition')), all = Object.values(c), clash = all.some((q, i) => all.some((r, j) => i < j && q[0] < r[0] + r[2] - 1 && r[0] < q[0] + q[2] - 1 && q[1] < r[1] + r[3] - 1 && r[1] < q[1] + q[3] - 1));
    check(top && last && last.y + 8 < top[1] && !clash && all.every((q) => q[0] >= 0 && q[1] >= 0 && q[0] + q[2] <= w && q[1] + q[3] <= tall), `four names and every button fit, ${name}${code && ' with a code'}`, { top, last, clash });
    await g.shot(`${out}/nightcrew_${name}${code && '_code'}.jpg`);
  }
  const faults = [...one.errors, ...two.errors, ...three.errors, ...phone.errors]; check(!faults.length, 'no errors in any page', faults);
  await one.browser.close();
  console.log(bad ? `nightcrew: ${bad} FAILED` : 'nightcrew: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
