// The opening, mending the ship, both launches, the hen and the family, by real browser events.
// node tests/ship.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const PLAY = 0, HATCH = 6, HELP = 11, SHIP = 20, STORY = 21, TIN = 22, BRASS = 25, GEAR = 26, ROPE = 27, BAND = 11, PENDULUM = 62, ROPES = 31;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  ship ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

(async () => {
  const g = await open({ opening: true, ...(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}) }), { page, step } = g;
  const shot = (n) => g.shot(`${out}/ship_${how}_${n}.jpg`), screen = () => page.evaluate(() => dodo.state[0]);
  const save = () => page.evaluate(() => dodo.take(0)).then((t) => JSON.parse(t.slice(t.indexOf('{'))));
  const give = (t) => page.evaluate((t) => dodo.give(0, t), t);
  const warp = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]); await step(20); };
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return { focus: d[0], c }; });
  const press = async (i) => { const set = (b) => page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, b); await set([i]); await step(2); await set([]); await step(3); };
  const hit = async (id) => {
    if (pad) {
      for (let k = 0; k < 40; k++) {
        const { focus, c } = await controls(), a = c[focus] || [0, 0], b = c[id];
        if (!b) throw new Error(`no control ${id}`);
        if (focus === id) return press(0);
        const dx = b[0] - a[0], dy = b[1] - a[1], axis = k % 5 === 4 ? Math.abs(dx) <= Math.abs(dy) : Math.abs(dx) > Math.abs(dy);
        await press(axis ? (dx > 0 ? 15 : 14) : dy > 0 ? 13 : 12);
      }
      throw new Error(`could not steer to ${id}`);
    }
    const p = (await controls()).c[id]; if (!p) throw new Error(`no control ${id}`);
    if (touch) await g.tap(...p); else await g.click(...p); await step(3);
  };
  const act = async () => { if (pad) await press(0); else if (touch) await hit(2064); else await g.key('f'); await step(4); };

  // A new dodo is told how it got here, a page at a time.
  await step(20); if (pad) await press(0);
  await hit(901); check(await screen() === STORY, 'a new dodo begins with the story', await screen());
  await step(80); await shot('opening1');
  for (let i = 0; i < 3; i++) { await hit(820); check(await screen() === STORY, `page ${i + 2}`, await screen()); await shot(`opening${i + 2}`); }
  await hit(820); check(await screen() === ROPES, 'and is offered a first trip', await screen()); await hit(3801); check(await screen() === PLAY, 'and then the Nest', await screen());
  await step(80); await shot('nest');

  // The ship, before anything is mended.
  await warp(6.2, 2.0); await act(); check(await screen() === SHIP, 'opens the ship', await screen()); await shot('bare');
  await hit(851); check(await screen() === STORY, 'tells it again when asked');
  if (pad) await press(1); else if (touch) await hit(821); else await g.key('Escape');
  check(await screen() === SHIP, 'and leaving it early goes back to the ship', await screen());
  if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape');
  const c0 = await save(); check(c0.pro.errands.length === 16 && !c0.pro.errands.slice(11).some((e) => e.n), 'nothing is mended by looking');

  // An older dodo that has been outside, with the makings in its stash.
  const s0 = await save(), thing = (id, n) => ({ id, n, cond: 1, load: 0, round: 0, fit: 0 });
  s0.pro.errands = s0.pro.errands.slice(0, 11); s0.pro.errands[0] = { open: true, done: true, n: 1 }; s0.pro.raids = 3; s0.pro.escapes = 2;
  [[TIN, 8], [ROPE, 2], [GEAR, 3], [BRASS, 5]].forEach(([id, n], i) => { s0.pro.stash[10 + i] = thing(id, n); });
  const body = JSON.stringify(s0).replace(/"(cond|t|x|z)":(\d+)([,}])/g, '"$1":$2.0$3');
  check(await give(`DODO 4 ${sum(body)} ${body}`), 'a save from before the ship loads'); await step(5);
  const own = async (id) => { const p = (await save()).pro; return [...p.stash, ...p.pack].filter((q) => q.id === id).reduce((n, q) => n + q.n, 0); };
  let e = (await save()).pro.errands; check(e.length === 16 && e[11].open && !e[11].done && !e[12].open, 'and its first repair is on the board at once', e.slice(11));
  if ((await controls()).c[900]) await hit(900);
  await warp(1.0, 0.5); await shot('hint');

  await warp(6.2, 2.0); await act(); check(await screen() === SHIP, 'opens the ship again', await screen()); await shot('makings');
  await hit(840); e = (await save()).pro.errands; check(e[11].n === 1 && await own(TIN) === 2 && await own(ROPE) === 0, 'fits the hull for six tin and two rope', [e[11], await own(TIN)]);
  await hit(841); e = (await save()).pro.errands; check(e[12].n === 1 && await own(GEAR) === 0 && await own(BRASS) === 1, 'fits the gearbox for three gears and four brass', [e[12], await own(GEAR)]);
  await shot('mended');
  if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape');
  await step(40); await shot('fitted'); await act();
  await hit(850); check(await screen() === STORY, 'the bell launches her', await screen()); await step(20); await shot('hop');
  for (let i = 0; i < 3; i++) await hit(820);
  check(await screen() === PLAY && (await save()).pro.errands[13].n === 1, 'and she comes home', await screen());
  await step(80); await shot('home');
  await warp(-2.6, 4.4); await step(60); await shot('hen');
  await warp(6.2, 2.0); await act(); await shot('after'); check(!(await controls()).c[850], 'she cannot go twice'); if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape');

  // It is all still so after a reload, and the hen sees the dodo off.
  const kept = await page.evaluate(() => dodo.take(0)); check(/^DODO \d+ /.test(kept) && await give(kept), 'the new save loads again');
  if ((await controls()).c[900]) await hit(900);
  const count = (p) => p.pack.filter((q) => q.id === BAND).reduce((n, q) => n + q.n, 0), had = count((await save()).pro);
  await warp(-0.6, 3.4); await act(); check(await screen() === HATCH, 'the hatch', await screen()); await hit(410); if (await screen() === HELP) await hit(800);
  const up = await save(); check(up.raid.length === 1 && count(up.pro) === had + 1, 'one more bandage in the pocket', [had, count(up.pro)]);
  await step(30); await shot('outside');
  // Later: the Chief Bailiff's watch and another gearbox, and the second launch.
  const s1 = JSON.parse(kept.slice(kept.indexOf('{'))); for (const i of [0, 11, 12, 13]) s1.pro.errands[i] = { open: true, done: true, n: 1 }; s1.pro.errands[14].open = true;
  [[PENDULUM, 1], [GEAR, 4], [BRASS, 6]].forEach(([id, n], i) => { s1.pro.stash[20 + i] = thing(id, n); });
  const again = JSON.stringify(s1).replace(/"(cond|t|x|z)":(\d+)([,}])/g, '"$1":$2.0$3'), v = kept.split(' ')[1];
  check(await give(`DODO ${v} ${sum(again)} ${again}`), 'a dodo with the Pendulum loads'); await step(5); if ((await controls()).c[900]) await hit(900);
  await warp(6.2, 2.0); await act(); await shot('second'); check(!(await controls()).c[840] && (await controls()).c[842], 'the ship asks for the next two parts');
  await hit(842); e = (await save()).pro.errands; check(e[14].n === 1 && await own(PENDULUM) === 0, 'fits the Pendulum', e[14]);
  const spare = await own(BRASS); await hit(843); e = (await save()).pro.errands; check(e[15].n === 1 && await own(BRASS) === spare - 6, 'and the other gearbox', e[15]);
  if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape');
  await step(30); await shot('ticking'); await act();
  await hit(850); check(await screen() === STORY, 'the bell launches her again', await screen()); await step(20); await shot('far');
  for (let i = 0; i < 4; i++) await hit(820);
  check(await screen() === PLAY && (await save()).pro.errands[15].n === 2, 'and she comes home with the family', await screen());
  await warp(2.0, 2.2); await step(60); await shot('family');
  await warp(6.2, 2.0); await act(); await shot('all'); check(!(await controls()).c[850] && (await controls()).c[853], 'no third launch yet, and three tales to hear again');
  if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape');

  // The board is longer than a phone now: every errand can still be reached.
  const s2 = await save(); s2.pro.errands.forEach((e, i) => { e.open = true; e.done = i > 3; }); s2.pro.raids = 9;
  const full = JSON.stringify(s2).replace(/"(cond|t|x|z)":(\d+)([,}])/g, '"$1":$2.0$3');
  check(await give(`DODO ${v} ${sum(full)} ${full}`), 'a dodo with every errand loads'); await step(5); if ((await controls()).c[900]) await hit(900);
  await warp(1.4, -3.4); await act(); await shot('board');
  if ((await controls()).c[299]) {
    const seen = new Set(), look = async () => Object.keys((await controls()).c).map(Number).filter((k) => k >= 300 && k < 316).forEach((k) => seen.add(k));
    await look(); if (pad) { for (let i = 0; i < 12; i++) { await press(13); await look(); } } else for (let i = 0; i < 9 && (await controls()).c[299]; i++) { await hit(299); await look(); }
    check(seen.size === 16, 'every errand can be reached by scrolling', seen.size); await shot('board2');
  } else check((await controls()).c[315], 'every errand is on the board at once');
  if (touch) check((await controls()).c[298], 'and a phone has to scroll');
  if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape');

  // The family goes out when the dodo does, and says what it found.
  await warp(-0.6, 3.4); await act(); await hit(410); if (await screen() === HELP) await hit(800); await step(5);
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -20, 20, 0, 200)); await step(5);
  const goods = async () => (await save()).pro.stash.filter((q) => [22, 23, 24, 25, 27].includes(q.id)).reduce((n, q) => n + q.n, 0), before = await goods();
  if (pad) await press(9); else if (touch) await hit(2512); else await g.key('Escape');
  await step(4); await hit(604); await hit(604); await step(240); await hit(950); await step(10); await shot('foraged');
  check(await screen() === PLAY && await goods() > before, 'the family has left something in the stash', [before, await goods()]);
  for (const e of g.errors) { console.log('page:', e); bad++; }
  await g.browser.close();
  console.log(bad ? `${bad} failed` : 'all good'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
