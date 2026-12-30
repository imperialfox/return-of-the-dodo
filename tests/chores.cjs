// Small jobs on Madame Rale's board: three to begin with, seen on a trip, finished by it, paid for, taken down and replaced, on every device.
// node tests/chores.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words, word } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const TAB = 11, CLAIM = 3450, DOWN = 3455, TIN = 22, PEST = 1, LEAK = 7, LIGHT = 20, MAGPIE = 23;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  chores ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const thing = ([id, n = 1] = [0, 0]) => ({ id, n, cond: 1, load: 0, round: 0, fit: 0 }), data = (n) => fs.readFileSync(path.join(__dirname, 'data', n), 'utf8').trim();

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' | '), shot = async (n) => { if (out) await g.shot(`${out}/chores-${how}-${n}.jpg`); }, state = () => page.evaluate(() => dodo.state[0]);
  const save = () => page.evaluate(() => { const t = dodo.take(0); return { v: +t.split(' ')[1], ...JSON.parse(t.slice(t.indexOf('{'))) }; });
  const give = async ({ v, ...s }) => { const body = JSON.stringify(s); if (!await page.evaluate((t) => dodo.give(0, t), `DODO ${v} ${sum(body)} ${body}`)) throw new Error('the save was refused'); await step(5); };
  const enter = async () => { for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[950] ? 950 : c[900] ? 900 : c[600] ? 600 : 1); await step(3); } };
  const board = async () => { await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 1.4, -3.4, Math.PI, 60)); await step(20); if (touch) await h.hit(2064); else if (pad) await h.press(0); else await g.key('f'); await step(5); };
  const small = async () => { if (pad) await h.press(5); else await h.hit(TAB); await step(4); };
  const shut = async () => { if (pad) await h.press(1); else await h.hit(1); await step(3); };
  const whole = async (what) => { const { c } = await h.controls(), [W, H] = touch ? [874, 402] : [1280, 720]; check(Object.values(c).every((q) => q[0] >= 0 && q[1] >= 0 && q[0] + q[2] <= W + 0.5 && q[1] + q[3] <= H + 0.5 && q[3] >= 37), `${what}: everything on the glass and big enough for a thumb`, c); };
  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);

  // Somebody new has none, somebody who has been home before finds three.
  await page.evaluate((t) => dodo.give(0, t), data('save_v12_home.txt')); await step(3); let s = await save(); s.pro.escapes = 0; s.pro.chores = []; await give(s); await enter();
  s = await save(); check(s.v >= 13 && s.pro.chores.length === 0, 'a dodo that never came home has no small jobs', s.pro.chores);
  await board(); await small(); check(/Come home once/.test((await text()).replaceAll(' | ', ' ')), 'and is told how to get them', await text()); await shot('none'); await shut();
  s = await save(); delete s.pro.chores; s.v = 12; s.pro.escapes = 9; await give(s); await enter();
  s = await save(); check(s.pro.chores.length === 3 && s.pro.chores.every((c) => c.row > 0 && c.n === 0), 'an older dodo that did finds three at once', s.pro.chores);

  // The longest words there are, for the look of it.
  s.pro.chores = [{ row: PEST, n: 0 }, { row: LEAK, n: 0 }, { row: MAGPIE, n: 0 }]; s.pro.errands.forEach((e, i) => { e.open = true; e.done = i > 5; e.n = 0; });
  s.pro.stash = s.pro.stash.map((_, i) => thing([[TIN, 3]][i])); s.pro.pack = s.pro.pack.map(() => thing()); await give(s); await enter();
  await board(); check(!(await text()).includes(word('chore.pest-control')), 'the errands come first'); await whole('errands'); await small(); await whole('small jobs'); await shot('board');
  let t = await text(); check(t.includes(word('chore.pest-control')) && t.includes(word('chore.another-leak')) && /3\/5/.test(t) && t.includes(word('chore.magpie')), 'three papers, and tin counted as it is owned', t); await shut();
  if (!pad) { // every paper there is, three at a time: nothing may run out of its own. By touch, with an iPhone's margins too
    const margins = (m) => page.evaluate((x) => { document.querySelector('#safe').style.padding = x; window.dispatchEvent(new Event('resize')); }, m);
    if (touch) await margins('0 59px 21px 59px');
    for (let r = 1; r <= 24; r += 3) {
      const q = await save(); q.pro.chores = [r, r + 1, r + 2].map((row) => ({ row, n: 0 })); await give(q); await enter(); await board(); await small(); await shot(`all${r}`); await shut();
    }
    if (touch) await margins(''); await give(s); await enter();
  }

  // Out on the island: the list says what there is to do, and the trip finishes one.
  await page.evaluate((x) => dodo.give(0, x), data('save_v5_raid.txt')); await step(3); const r = await save(); r.pro = s.pro; r.pro.chores[0].n = 2; r.raid[0].t = 200; r.raid[0].mobs = []; r.raid[0].tally.found = 12; await give(r); await enter(); await step(5);
  if (how === 'mouse') { t = await text(); check(t.includes(word('chore.pest-control')) && t.includes(word('chore.magpie')) && /12\/12/.test(t), 'the small jobs are listed on the trip', t); await shot('trip'); }
  if (touch) await h.hit(2512); else if (pad) await h.press(9); else await g.key('Escape'); await step(4); await h.hit(604); await step(2); await h.hit(604); await step(240);
  check(await state() === 12, 'the trip ends', await state()); await h.hit(950); await step(10);
  s = await save(); check(s.pro.chores[0].row === PEST && s.pro.chores[0].n === 2 && s.pro.chores[1].row === LEAK, 'what was begun is still up after a death', s.pro.chores); check(s.pro.chores[2].row > 0 && s.pro.chores[2].row !== MAGPIE, 'and what was not is something fresh', s.pro.chores);

  // Paid, taken down, and nothing new until the next trip.
  s.pro.chores = [{ row: PEST, n: 3 }, { row: LEAK, n: 0 }, { row: LIGHT, n: 0 }]; s.pro.errands.forEach((e) => { e.done = true; }); s.pro.stash = s.pro.stash.map((_, i) => thing([[TIN, 6]][i])); await give(s); await enter();
  await board(); check((await text()).includes(word('chore.pest-control')), 'the board opens on them when one can be claimed', await text()); await shot('ready'); const cash = (await save()).pro.cash;
  await h.hit(CLAIM); await step(3); await h.hit(CLAIM + 1); await step(3); s = await save();
  check(s.pro.cash === cash + 70 + 85 && s.pro.stash.concat(s.pro.pack).reduce((n, i) => n + (i.id === TIN ? i.n : 0), 0) === 1, 'two are paid for, and the tin is handed over', [s.pro.cash - cash, s.pro.stash.slice(0, 3)]);
  await h.hit(DOWN + 2); await step(3); s = await save(); check(s.pro.chores.every((c) => c.row === 0), 'the third is taken down', s.pro.chores); check(/Go for a walk/.test((await text()).replaceAll(' | ', ' ')), 'and she says what to do', await text()); await shot('bare');
  await give(s); check((await save()).pro.chores.every((c) => c.row === 0), 'opening the game again brings nothing new');
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `chores ${how}: ${bad} FAILED` : `chores ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  chores ${how}: ${String(e.stack || e).slice(0, 700)}`); process.exit(1); });
