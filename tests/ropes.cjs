// The first trip a new dodo is offered: every step of it done, left and skipped, lost, and taken again by a dodo with a game of its own.
// node tests/ropes.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const PLAY = 0, BAG = 2, HATCH = 6, MAP = 8, PAUSE = 9, HELP = 11, OVER = 12, ROPES = 32, ACT = 2064, HOME = 950, VANILLA = 30;
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  ropes ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };

(async () => {
  const g = await open({ opening: true, ...(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}) }), { page, step } = g, h = hands(g, how);
  const text = async () => (await words(page)).map((w) => w.s).join(' '), shot = async (n) => { if (out) await g.shot(`${out}/ropes-${how}-${n}.jpg`); };
  const save = () => page.evaluate(() => { const t = dodo.take(0); return JSON.parse(t.slice(t.indexOf('{'))); }), raw = () => page.evaluate(() => dodo.take(0)), state = () => page.evaluate(() => dodo.state[0]);
  const at = async () => JSON.parse(await page.evaluate(() => dodo.take(1))).hints >> 8 & 0xFF;
  const warp = async (x, z, n = 20) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 5), [x, z]); await step(n); };
  const act = async () => { if (touch) await h.hit(ACT); else if (pad) await h.press(0); else await g.key('f'); await step(4); };
  const thumb = async (bit) => h.hit(2000 + bit), back = async () => { if (touch) await h.hit(1); else if (pad) await h.press(1); else await g.key('Escape'); await step(4); };
  const pause = async () => { if (touch) await thumb(512); else if (pad) await h.press(9); else await g.key('Escape'); await step(4); if (await state() !== PAUSE) throw new Error(`no pause: ${await state()}`); };
  const says = async (re, what) => { const t = await text(); check(re.test(t), what, t); };
  /** Up to the choice every new dodo gets. */
  const begin = async () => { const { c } = await h.controls(); if (c[900]) { await h.hit(901); await h.hit(903); } else await h.hit(901); if (pad) { for (let i = 0; i < 4 && await state() === 21; i++) await h.hit(820); } else await h.hit(821); await step(3); };
  const toTitle = async () => { await pause(); await h.hit(605); await step(3); };

  await step(20); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  await begin(); check(await state() === ROPES, 'a new dodo is asked whether to be shown', await state()); await shot('asked');
  { const { c } = await h.controls(); if (touch) check([3880, 3881].every((k) => c[k][2] >= 44 && c[k][3] >= 44), 'big enough for a thumb', c); }
  await h.hit(3881); check(await state() === PLAY && await at() === 0, 'and may say no', [await state(), await at()]);
  await step(20); await says(/The way out is the wooden hatch/, 'then the Nest is as it always was');
  await warp(-0.6, 3.4); await act(); check(await state() === HATCH, 'and the hatch asks where to', await state()); await back();

  await toTitle(); await begin(); await h.hit(3880); await step(30);
  check(await state() === PLAY && await at() === 1, 'or say yes', [await state(), await at()]); await says(/Your first trip/, 'and is told to go to the hatch'); await shot('nest');
  await warp(-0.6, 3.4); await says(/[Gg]o up the hatch/, 'and to go up'); await act(); await step(60);
  let s = await save(); check(s.raid.length === 1 && await at() === 2 && await state() === PLAY, 'up it goes, with no list of keys', [s.raid.length, await at(), await state()]);
  await says(/Find something/, 'to a crate'); await shot('beach');

  // A page that shuts goes on where it was.
  const kept = await raw(), prefs = await page.evaluate(() => dodo.take(1));
  await page.evaluate(([a, b]) => { dodo.give(1, b); dodo.give(0, a); }, [kept, prefs]); await step(3); if (await state() === PAUSE) await h.hit(600); await step(5);
  await says(/Find something/, 'and still, after the page has been shut');

  await warp(-26.6, 46.9); await act(); await step(100); check(await state() === BAG, 'the crate opens', await state()); await shot('crate');
  await back(); check(await at() === 3, 'and then the clerk', await at()); await step(60); await says(/looking the other way/, 'who has not noticed'); await shot('clerk');
  // Up behind him, facing him.
  const cdp = touch && await g.ctx.newCDPSession(page); let tries = 0;
  for (let i = 0; i < 12 && await at() === 3; i++) {
    const m = (await save()).raid[0].mobs[0], off = touch ? 2.4 : 1.1, x = m.x - Math.sin(m.yaw) * off, z = m.z - Math.cos(m.yaw) * off; await warp(x, z, 2);
    tries++; const [sx, sy] = await g.way(Math.sin(m.yaw), Math.cos(m.yaw));
    if (how === 'mouse') { await page.mouse.move(640 + sx * 60, 360 + sy * 60 - 10); await step(3); if (i === 0) await shot('behind'); await g.key('v', 25); }
    else if (pad) { await page.evaluate(([x, y]) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, x, y], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: false, value: 0 })) }]; }, [sx, sy]); await step(8); await h.press(4, 25); }
    else {
      // Walk up to him, or the dodo pecks the way it last looked and it takes a brawl to get this far.
      if (i === 0) await shot('behind');
      const finger = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.length ? [{ id: 1, x: p[0], y: p[1] }] : [] });
      await finger('touchStart', 150, 300); await step(2); for (let k = 1; k <= 5; k++) { await finger('touchMove', 150 + sx * k * 10, 300 + sy * k * 10); await step(1); } await step(10); await finger('touchEnd');
      await thumb(16); await step(25);
    }
  }
  check(await at() === 4, 'a peck in the back is enough', [await at(), tries]); await says(/not be needing it/, 'then what he had on him'); await shot('body');
  s = await save(); const body = s.raid[0].caches.find((c) => c.kind === 5); check(!!body, 'he leaves something');
  await warp(body.x + 0.6, body.z + 0.6); await act(); await step(60); check(await state() === BAG, 'which opens too', await state()); await back(); await step(3);
  check(await at() === 7, 'then nothing more is taught', await at());
  await step(30); await says(/Home again/, 'then home'); await shot('out');
  await warp(55, -3, 10); await shot('culvert'); for (let i = 0; i < 12 && await state() !== OVER; i++) await step(60); await step(200); check(await state() === OVER, 'by the culvert', await state());
  await h.hit(HOME); await step(20); s = await save(); check(s.pro.raids === 1 && s.pro.escapes === 1 && !s.pro.aside.length && await at() === 11, 'and it counted', [s.pro.raids, s.pro.escapes, await at()]);
  check(s.pro.pack.some((q) => q.id === VANILLA) || s.pro.pack.filter((q) => q.id).length > 2, 'what was found is kept', s.pro.pack.map((q) => q.id));
  await says(/Your ship wants mending/, 'and there is one thing to want'); await shot('home');
  await step(900); check(await at() === 0, 'the last card goes by itself', await at());

  // From here on the dodo is on its own: no list of keys, and a death is explained when asked, or when it happens twice running.
  const dies = async () => {
    await warp(-0.6, 3.4); await act(); check(await state() === HATCH, 'the hatch', await state()); await h.hit(410); await step(20); check(await state() === PLAY, 'up it goes, and nothing opens by itself', await state());
    // Bleeding, with hardly any blood left, far from anybody.
    const t = await raw(), v = t.split(' ')[1], b = JSON.parse(t.slice(t.indexOf('{'))); b.raid[0].me.hp = 0.5; b.raid[0].me.bleed = 9; const j = JSON.stringify(b);
    await page.evaluate((x) => dodo.give(0, x), `DODO ${v} ${sum(j)} ${j}`);
    await step(3); if (await state() === PAUSE) await h.hit(600); await step(240); check(await state() === OVER, 'extinct', await state()); await step(200);
  };
  const advised = async () => /Next time/.test(await text());
  await dies(); check(!await advised(), 'the first time, nobody says why'); await shot('died'); await h.hit(3884); await step(3); check(await advised(), 'unless asked'); await says(/bandage/, 'and then it fits'); await shot('advice');
  if (touch) { const { c } = await h.controls(); check([950, 3884].every((k) => c[k][2] >= 44 && c[k][3] >= 44), 'big enough for a thumb', c); }
  await h.hit(3884); await step(3); check(!await advised(), 'what was lost comes back'); await h.hit(HOME); await step(20);
  await dies(); check(await advised(), 'the same way again, and it is said unasked'); await h.hit(HOME); await step(20);
  await dies(); check(!await advised(), 'but not every time'); await h.hit(HOME); await step(20);

  // Taken again: the real game is not touched, whatever happens.
  const mine = await raw(); await pause(); await h.hit(602); check((await h.controls()).c[3882] !== undefined, 'How to play offers it again'); await shot('help'); await h.hit(3882); await step(20);
  check(await state() === PLAY && await raw() === mine, 'with the real game set aside'); await says(/Your first trip/, 'from the beginning');
  await warp(-0.6, 3.4); await act(); await step(60); await says(/Find something/, 'up it goes again'); await pause(); await shot('pause');
  { const { c } = await h.controls(); check(c[3883] && !c[606] && !c[605] && !c[613], 'and only the way back is offered', Object.keys(c)); }
  await h.hit(3883); await step(5); const now = await raw(); check(now === mine && await at() === 0, 'leaving it gives the real game back as it was', [now.length, mine.length]);

  // Lost, by a new dodo: nothing is.
  await step(5); if (await state() !== PLAY) await back(); await toTitle(); await begin(); await h.hit(3880); await step(10); const before = (await save()).pro;
  await warp(-0.6, 3.4); await act(); await step(30); await pause(); await shot('skip'); await h.hit(604); await h.hit(604); await step(300);
  check(await state() === OVER, 'given up', await state()); await says(/practice/, 'it was only practice'); await shot('lost'); await h.hit(HOME); await step(20);
  s = await save(); check(JSON.stringify([s.pro.worn, s.pro.pack, s.pro.cash, s.pro.deaths, s.pro.raids]) === JSON.stringify([before.worn, before.pack, before.cash, 0, 0]) && await at() === 1, 'and it can go again', [s.pro.raids, s.pro.deaths, await at()]);
  await pause(); await shot('skip-home'); await h.hit(3883); await step(5); check(await at() === 0 && await state() === PLAY, 'or skip the rest', await at());

  check(!g.errors.length, 'no errors', g.errors);
  console.log(bad ? `ropes ${how}: ${bad} FAILED` : `ropes ${how}: all passed`); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FAIL ', e.stack); process.exit(1); });
