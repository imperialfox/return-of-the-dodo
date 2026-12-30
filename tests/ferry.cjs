// Moving a save to another device: the codes, what is shown first, what is kept, and what goes wrong.
// node tests/ferry.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { open, fake, hands, words, line } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const W = touch ? 874 : 1280, H = touch ? 402 : 720, S = { Play: 0, Title: 1, Nest: 7, Pause: 9, Ferry: 31 }, LINK = 'https://claude.ai/artifact/AbCdEfGhJkLmNpQrStUvWx#no_universal_links';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  ferry ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
const data = (n) => fs.readFileSync(path.join(__dirname, 'data', n), 'utf8').trim();

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // Two devices with a database in common: what one writes is carried over by hand.
  const visit = async (ua, ctx) => {
    if (!ctx) { ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch, serviceWorkers: 'block', userAgent: ua }); await ctx.addInitScript(fake, 'owner'); }
    const g = await open({ ctx, browser }); await g.page.waitForFunction(() => dodo.ferry?.db); await g.page.waitForTimeout(100); await g.step(4); return Object.assign(g, hands(g, how));
  };
  const db = (g) => g.page.evaluate(() => localStorage.getItem('db')), share = (g, d) => g.page.evaluate((d) => localStorage.setItem('db', d), d);
  const state = (g) => g.page.evaluate(() => dodo.state), shot = (g, n) => out && g.shot(`${out}/ferry_${how}_${n}.jpg`), says = async (g) => { await g.step(1); return (await words(g.page)).map((w) => w.s).join(' | '); };
  const give = (g, n) => g.page.evaluate((t) => dodo.give(0, t), data(n)), text = (g) => g.page.evaluate(() => dodo.take(0)), has = (t, k) => +new RegExp(`"${k}":(\\d+)`).exec(t)[1];
  const until = async (g, f, a) => { for (let i = 0; i < 60; i++) { await g.step(1); if (await g.page.evaluate(f, a)) return true; await g.page.waitForTimeout(50); } return false; };
  const type = async (g, t) => { const f = g.page.locator('#ask'); if (touch) await f.tap(); await f.fill(t); await g.step(2); };
  const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15', PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';

  // The first device is halfway through a trip.
  const a = await visit(MAC); await share(a, JSON.stringify({ 'ferry/home': { at: '', link: LINK }, 'ferry/OLDOLD': { at: new Date(Date.now() - 2 * 864e5).toISOString(), by: 'x', from: 'Mac', text: '' } }));
  if (pad) await a.press(0); await give(a, 'save_v12_raid.txt'); await a.step(3); await a.hit(900); await a.step(3); const sent = await text(a);
  check((await state(a))[0] === S.Pause, 'a trip can be paused', await state(a));
  await a.hit(3824); check(await until(a, () => dodo.ferry.desk.sent === 2), 'a code is made at once'); await a.step(3); await shot(a, 'code');
  const code = await a.page.evaluate(() => dodo.ferry.desk.code), all = JSON.parse(await db(a));
  check(/^[A-HJ-NP-Z2-9]{6}$/.test(code) && (await says(a)).includes(`${code.slice(0, 3)} ${code.slice(3)}`), 'and shown to be typed', code);
  check(all[`ferry/${code}`]?.text.length < 6000 && !all['ferry/OLDOLD'] && all['ferry/home'], 'it is small, and old ones are cleared away', Object.keys(all));
  // The squares as drawn. That a reader makes the address of them was checked by eye and hand, with zxing on these pictures.
  const card = await a.page.evaluate(() => { const k = dodo.g.floats('ui', 6, 65536), d = k.data, r = []; let c = null; for (let q = 0; q < Math.min(k.n, d.length); q += 16) { if (d[q + 4] === 1 && d[q + 5] === 1 && d[q + 6] === 1 && d[q + 2] > 100 && d[q + 2] === d[q + 3]) c = Array.from(d.slice(q, q + 4)); else if (c && d[q + 4] < 0.05 && d[q + 7] === 1 && d[q + 12] === 0 && d[q] >= c[0] && d[q] < c[0] + c[2] && d[q + 1] >= c[1] && d[q + 1] < c[1] + c[3]) r.push(Array.from(d.slice(q, q + 4))); } return { c, r }; });
  const s = Math.min(...card.r.map((q) => q[2])), left = Math.min(...card.r.map((q) => q[0])), side = Math.round((Math.max(...card.r.map((q) => q[0] + q[2])) - left) / s);
  check(card.c && side === 37 && left - card.c[0] >= s * 3.9, 'the square code is drawn whole, with its clear edge', [side, s, card.c]);
  check(s >= (touch ? 4 : 5), 'and its squares are big enough to scan', s);

  // The second has a game of its own, and is asked before anything happens.
  const b = await visit(PHONE); check((await state(b))[0] === S.Title, 'with nothing sent the title stays the title');
  if (pad) await b.press(0); await give(b, 'save_v12_home.txt'); await b.step(3); if ((await state(b))[0] === S.Title) await b.hit(900); await b.step(40); await b.page.evaluate(() => dodo.store.busy); const mine = await text(b);
  await share(b, await db(a)); await b.page.close();
  let c = await visit(PHONE, b.ctx); await c.step(3);
  check((await state(c))[0] === S.Ferry, 'opened after scanning, it offers what was sent', await state(c)); const card2 = await says(c); await shot(c, 'offer');
  check(/From your Mac, just now/.test(card2) && /On a trip/.test(card2) && /On this iPhone now/.test(card2) && /At home in the Nest/.test(card2), 'both games are described', card2);
  check(has(await text(c), 'cash') === has(mine, 'cash') && !/"raid":\[\{/.test(await text(c)), 'and nothing has been replaced');
  await c.hit(3822); await c.step(3); check((await state(c))[0] === S.Title && !/"raid":\[\{/.test(await text(c)), 'it can be left', await state(c));
  await c.page.waitForTimeout(150); await c.page.close(); c = await visit(PHONE, b.ctx); await c.step(4);
  check((await state(c))[0] === S.Title, 'and is not offered twice', await state(c));

  // By hand: a wrong code, no connection, and the right one, typed carelessly.
  if (pad) await c.press(0); await c.hit(905); await c.step(3); check((await state(c))[0] === S.Ferry, 'the panel opens from the title', await state(c));
  if (!pad) {
    await type(c, 'zzz zzz'); check(await until(c, () => dodo.ferry.desk.look === 2) && /Nothing under that code/.test(await says(c)), 'a wrong code is said to be wrong'); await shot(c, 'wrong');
    await c.page.evaluate(() => { dodo.ferry.real = dodo.ferry.db; dodo.ferry.db = { collection: () => { throw new Error('away'); } }; }); await type(c, 'yyyyyy'); check(await until(c, () => dodo.ferry.desk.look === 3) && /could not be reached/.test(await says(c)), 'and no connection is called that');
    await c.page.evaluate(() => { dodo.ferry.db = dodo.ferry.real; }); await type(c, ` ${code.slice(0, 3).toLowerCase()}-${code.slice(3)}`);
  } else await c.hit(3823);
  check(await until(c, () => dodo.ferry.held), 'the save is found', await says(c));
  await c.step(2);
  // A device that cannot write down what it has must not lose it.
  await c.page.evaluate(() => { const s = dodo.store; s.realPut = s.put; s.put = async (k, v) => { if (k === 'moments') throw new Error('full'); return s.realPut(k, v); }; }); await c.hit(3821); await c.page.waitForTimeout(150); await c.step(2);
  check(/nothing was changed/.test(await says(c)) && has(await text(c), 'cash') === has(mine, 'cash') && (await c.page.evaluate(() => dodo.shelf.saves.length)) === 0, 'when the old game cannot be kept, it is not replaced');
  await c.page.evaluate(() => { dodo.store.put = dodo.store.realPut; });
  await c.hit(3821); check(await until(c, () => dodo.state[0] === 9), 'taken, the trip goes on where it was, paused', await state(c));
  const got = await text(c); check(has(got, 'cash') === has(sent, 'cash') && /"raid":\[\{/.test(got) && has(got, 'seed') === has(sent, 'seed'), 'it is the same trip'); await shot(c, 'there');
  const kept = await c.page.evaluate(async () => (await dodo.store.get('moments')).map((m) => [m.name, m.text])); check(kept.length === 1 && kept[0][0] === 'Before the move' && has(kept[0][1], 'cash') === has(mine, 'cash'), 'the old game is on the shelf', kept.map((k) => k[0]));
  await c.page.waitForTimeout(150); check(await c.page.evaluate(async () => /"raid":\[\{/.test((await dodo.store.saves())[0].text)), 'and the new one is written to this device');

  // The way back.
  await c.hit(610); await c.step(3); await c.hit(1601); await c.step(1); await c.hit(1620); await c.hit(1651); check(await until(c, () => dodo.state[6] === 0) && has(await text(c), 'cash') === has(mine, 'cash'), 'going back brings the old game back');
  check(line('saves.back').test(await says(c)), 'and says so', await says(c));

  // The Nest leads there as well.
  if ((await state(c))[0] === S.Pause) await c.hit(600); await c.page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -5, 1.4, 0, 0)); await c.step(20);
  if (pad) await c.press(0, 4); else if (touch) await c.hit(2064); else await c.key('f', 4);
  check((await state(c))[0] === S.Nest, 'the nest opens', await state(c)); await shot(c, 'nest'); await c.hit(3824); check(await until(c, () => dodo.ferry.desk.sent === 2), 'and makes a code too');

  // Every old save makes the trip too.
  const old = fs.readdirSync(path.join(__dirname, 'data')).filter((f) => /^save_v\d+_/.test(f)), lost = [];
  for (const f of old) {
    const ok = await c.page.evaluate(async (t) => { const { squeeze } = await import('./tape.js'); return dodo.ferry.show({ id: 'K7M2QP', at: new Date().toISOString(), from: 'Mac', text: await squeeze(t) }); }, data(f));
    if (!ok) lost.push(f);
  }
  check(!lost.length, `all ${old.length} old saves arrive`, lost);
  check(!await c.page.evaluate(() => dodo.ferry.show({ id: 'K7M2QP', at: '', from: 'Mac', text: 'q1YqSyxSsqoFAA' }).catch(() => false)), 'and rubbish does not');
  check(!a.errors.length && !c.errors.length, 'no errors', [...a.errors, ...c.errors]);
  await browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
