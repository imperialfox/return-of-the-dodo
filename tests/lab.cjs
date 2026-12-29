// The test room: in from the title and from a paused raid, everything spawned and used, nothing carried out, the real save untouched.
// node tests/lab.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const S = { Play: 0, Title: 1, Bag: 2, Pause: 9, Lab: 13 }, W = touch ? 874 : 1280, H = touch ? 402 : 720;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  lab ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
(async () => {
  let g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : {});
  const { romp, controls, press, hit } = hands(g, how);
  const read = () => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 512), d = Array.from(v.data.slice(0, v.n)); return { x: d[0], z: d[1], hp: d[2], t: d[4], cash: d[5], kills: d[8], mobs: d[11], alive: Array.from({ length: d[11] }, (_, i) => d[14 + i * 6]).filter((h) => h > 0).length, screen: dodo.state[0], phase: dodo.state[6], text: dodo.take(0) }; });
  /** Hold, wear, load or take it: a button beside it, or X on a controller. */
  const use = async (id) => { if (pad) return hit(id, 2); await hit(id); await hit(3101); };
  // Drawing is three quarters of this test's time, so unless a folder is named it draws each kind of page once, to see that nothing breaks.
  const DRAWN = ['room', 'menu', 'foes', 'range_page', 'building', 'places', 'highlands'], shot = async (n) => { if (process.argv[3] || DRAWN.includes(n)) await g.shot(`${out}/lab_${how}_${n}.jpg`); };
  const settle = () => g.page.evaluate(async () => { while (dodo.store.busy) await dodo.store.busy; });
  const menu = async () => { if (pad) await press(13); else if (touch) await hit(2256); else await g.key('m'); };
  const pause = async () => { if (pad) await press(9); else if (touch) await hit(2512); else await g.key('Escape'); };
  const body = (t) => t.slice(t.indexOf('{')).replace(/"latch":\w+/, '');

  await g.step(20); if (pad) await press(0); if (touch) await g.tap(5, 5);
  // Straight in, with no dodo of one's own yet.
  await shot('first_title');
  await hit(906); let s = await read();
  check(s.phase === 1 && s.screen === S.Play && s.mobs === 5, 'opens from a title with no save', [s.phase, s.screen, s.mobs]);
  await g.step(30); await shot('room');
  await pause(); s = await read(); check(s.screen === S.Pause, 'pauses', s.screen); await shot('pause');
  await hit(607); s = await read(); check(s.screen === S.Title && s.phase === 0, 'leaves to the title', [s.screen, s.phase]);
  check(!(await g.page.evaluate(() => dodo.store.saves())).length, 'and writes no save of its own');

  // From the middle of a real raid.
  await hit(901); await g.page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -0.6, 3.4, 0, 0)); await g.step(20);
  if (pad) await press(0, 6); else if (touch) await hit(2064); else await g.key('f', 6);
  await hit(410); await hit(800); await g.step(60); await pause();
  const real = (await read()).text; await hit(606); s = await read();
  check(s.phase === 1 && s.screen === S.Play && Math.abs(s.x) < 1 && Math.abs(s.z - 7) < 1, 'opens from a paused raid', [s.phase, s.screen, s.x, s.z]);
  const full = s.hp; let low = full;
  for (let i = 0; i < 40; i++) { await g.step(45); low = Math.min(low, (await read()).hp); }
  await shot('fight'); s = await read(); check(low === full && s.phase === 1, 'thirty seconds under fire costs nothing', [low, s.phase]);

  await menu(); s = await read(); check(s.screen === S.Lab, 'the map control opens the spawn menu', s.screen);
  const c = (await controls()).c, ids = Object.keys(c).map(Number), items = ids.filter((i) => i > 3000 && i < 3100);
  const count = +/ITEM_COUNT: u32 = (\d+)/.exec(require('fs').readFileSync(`${__dirname}/../game/sim/items.blood`, 'utf8'))[1] - 1;
  check(items.length === count, `offers all ${count} items`, items.length);
  const off = ids.filter((i) => c[i][0] < -1 || c[i][1] < -1 || c[i][0] + c[i][2] > W + 1 || c[i][1] + c[i][3] > H + 1), thin = ids.filter((i) => Math.min(c[i][2], c[i][3]) < 38);
  check(!off.length && (!touch || !thin.length), 'every control is on the screen and big enough', { off, thin });
  await shot('menu');
  const t0 = s.t; await g.step(60); check((await read()).t === t0, 'time waits while choosing');

  await hit(3121); for (const i of items) { await hit(i); if (!pad) await hit(3100); if (i % 12 === 0) await hit(3121); }
  check(!g.errors.length, 'every item spawns without a fault', g.errors);
  await hit(3121); await use(3005); await use(3016); await use(3038); await use(3043); await shot('used');
  await hit(3120); s = await read(); check(s.mobs === 0, 'clears the room', s.mobs);
  for (let k = 0; k < 8; k++) await hit(3110 + (k === 7 ? 8 : k));
  s = await read(); check(s.alive === 8, 'lets in one of each enemy', s.alive); await shot('company');
  await use(3011); s = await read(); check(s.screen === S.Play, 'taking a bandage goes back to the room', s.screen);
  await g.step(150); await shot('back');
  if (pad) await press(8); else if (touch) await hit(2128); else await g.key('Tab');
  await shot('bag'); await hit(43); s = await read(); check(s.screen === S.Lab, 'the pockets lead to the menu too', s.screen);
  if (pad) await press(1); else await hit(1);

  // Finding things, and what is liked best.
  const shown = async () => Object.keys((await controls()).c).map(Number).filter((i) => i > 3000 && i < 3100).map((i) => i - 3000), many = async () => (await read()).alive;
  const shut = async () => { if ((await read()).screen === S.Lab) { if (pad) await press(1); else await hit(1); } await g.step(2); };
  await shut(); await menu(); await hit(3650);
  if (!pad) {
    const before = await many(); await hit(3660); await g.step(2);
    if (touch) await g.page.fill('#ask', 'juju'); else await g.page.keyboard.type('juju'); await g.step(2);
    check(!(await shown()).length && await many() === before, 'a word nobody uses finds nothing, and typing sets off no shortcut', [await shown(), before, await many()]);
    await g.page.fill('#ask', 'sniper'); await g.step(2); check((await shown())[0] === 5, 'the search knows other names for things', await shown()); await shot('search');
    await hit(3660); await g.step(2); check((await shown()).length === count, 'shutting the search shows everything', (await shown()).length);
  }
  await hit(3656); const guns = await shown(); check(guns.includes(1) && guns.length < count / 2, 'weapons by themselves', guns);
  await (pad ? hit(3005, 11) : hit(3005).then(() => hit(3661))); await hit(3651); check((await shown()).join() === '5', 'a favourite is kept in a list of its own', await shown());
  await hit(3652); check((await shown()).length > 3, 'and what was used last in another', await shown()); await hit(3650);

  // Undo, the same again, and enemies made to order.
  await hit(3641); await hit(3705); check(await many() === 0, 'an empty room to begin with', await many()); await shot('foes');
  const c3 = (await controls()).c, ids3 = Object.keys(c3).map(Number), off3 = ids3.filter((i) => c3[i][0] < -1 || c3[i][1] < -1 || c3[i][0] + c3[i][2] > W + 1 || c3[i][1] + c3[i][3] > H + 1), thin3 = ids3.filter((i) => Math.min(c3[i][2], c3[i][3]) < 34);
  check(!off3.length && !thin3.length, 'the page of enemies fits', { off3, thin3 });
  await hit(3670); await hit(3681); await hit(3689); await hit(3695); await hit(3699); await hit(3702);
  const still = () => g.page.evaluate(() => { const n = dodo.g.x.dodo_stand(dodo.g.h); return JSON.parse(new TextDecoder().decode(dodo.g.bytes('out', 0, n).data.slice(0, n))).mobs; });
  let who = await still(); check(who.length === 3 && who.every((m) => m.arm === 4 && m.stout === 5 && m.post === 9999), 'three clerks with another gun and five times the health', who.map((m) => [m.arm, m.stout, m.post]));
  if (!(await controls()).c[3641]) await menu(); await hit(3641).catch(() => {}); await hit(3703); check(await many() === 6, 'the same again', await many());
  await hit(3645); check(await many() === 3, 'undo takes back the last of it', await many());

  // Placed by hand: everybody waits, and Done or B ends it.
  await hit(3705); await hit(3680); await hit(3698); await hit(3685); await hit(3702); s = await read(); check(s.screen === S.Play, 'placing happens in the room', s.screen);
  if (pad) { await press(7); await press(7); } else if (touch) { await g.tap(300, 200); await g.tap(560, 150); } else { await g.click(500, 300); await g.click(800, 400); }
  who = await still(); check(who.length === 2, 'two placed by hand', who.length); await g.step(60); const later = await still();
  check(who.every((m, i) => m.x === later[i].x && m.z === later[i].z), 'and they wait'); await shot('placing');
  if (pad) await press(1); else await hit(3706); await g.step(90); check((await still()).some((m, i) => m.x !== who[i].x || m.yaw !== who[i].yaw || m.t !== who[i].t), 'until it is done');
  await menu(); await hit(3120).catch(async () => { await hit(3640); await hit(3120); }); await shut(); check(await many() === 0, 'gone', await many());
  await menu(); await hit(3645); await shut(); await menu(); await hit(3646); s = await read(); check(s.screen === S.Play && s.alive === 2, 'reset has them back in place', [s.screen, s.alive]);
  if (how === 'mouse') { await g.key('u'); await g.key('u'); await g.key('u'); const n = await many(); await g.key('j'); check(await many() === n + 1, 'U undoes and J repeats without the menu', [n, await many()]); await g.key('Backspace'); check(await many() === n + 1, 'and Backspace resets', await many()); }
  await menu(); await hit(3640); await hit(1).catch(() => press(1)); await g.step(2);

  // The shooting range: four targets, and readings that fill in.
  await menu(); await hit(3642); const c4 = (await controls()).c, ids4 = Object.keys(c4).map(Number), bad4 = ids4.filter((i) => c4[i][0] < -1 || c4[i][1] < -1 || c4[i][0] + c4[i][2] > W + 1 || c4[i][1] + c4[i][3] > H + 1 || Math.min(c4[i][2], c4[i][3]) < 34);
  check(!bad4.length, 'the page of the range fits', bad4); await hit(3720);
  await hit(3710); s = await read(); check(s.screen === S.Play && s.alive === 4, 'four targets', [s.screen, s.alive]); await g.step(10);
  if (how === 'mouse') {
    const at = () => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 512), d = v.data; return [d[22], d[23]]; });
    for (let k = 0; k < 8; k++) { const [x, y] = await at(); await g.page.mouse.move((x + 1) * W / 2, (1 - y) * H / 2 - 12); if (k === 3) await g.page.mouse.down(); await g.step(12); } await shot('range'); await g.page.mouse.up(); await g.step(20);
  } else await romp(12);
  await menu(); const said = (await words(g.page)).map((w) => w.s).join(' | '); check(how === 'mouse' ? /[1-9]\d* hits?/.test(said) : /\d+ hits?/.test(said), 'every hit is written down', said.slice(0, 300)); await shot('range_page');
  await hit(3723); await hit(3714); await hit(3713); await shut();

  // A room of one's own: built, kept, passed on, loaded with one press, and a fight made up from a number.
  await menu(); await hit(3643); const c5 = (await controls()).c, ids5 = Object.keys(c5).map(Number), bad5 = ids5.filter((i) => c5[i][0] < -1 || c5[i][1] < -1 || c5[i][0] + c5[i][2] > W + 1 || c5[i][1] + c5[i][3] > H + 1 || Math.min(c5[i][2], c5[i][3]) < 34);
  check(!bad5.length, 'the page of rooms fits', bad5); await hit(3646); await menu(); await hit(3640); await hit(3120); await hit(3643); await hit(3740);
  const things = () => g.page.evaluate(() => { const n = dodo.g.x.dodo_stand(dodo.g.h); return (JSON.parse(new TextDecoder().decode(dodo.g.bytes('out', 0, n).data.slice(0, n))).puts || []).length; });
  await g.step(30); if (pad) { await g.page.evaluate(() => { navigator.getGamepads = () => [{ connected: true, axes: [-1, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; }); await g.step(40); await press(15); await press(15); await press(7); } else { await (touch ? g.tap(300, 220) : g.click(420, 330)); await hit(3784); await (touch ? g.tap(600, 200) : g.click(850, 420)); }
  const stood = await things(); check(stood === (pad ? 1 : 2), 'what is pointed at is built', stood); await shot('building'); if (pad) await press(1); else await hit(3706);
  await menu(); await hit(3744); await hit(3752); const code = await g.page.evaluate(() => dodo.take(13)); check(/^[0-9a-z]{12,}$/.test(code), 'a kept room has a code to share', code);
  if (!pad) { await g.page.fill('#ask', 'nonsense'); await g.step(2); check(!(await controls()).c[3765], 'half a code loads nothing'); await g.page.fill('#ask', code.toUpperCase()); await g.step(2); await hit(3743); }
  await hit(3742); s = await read(); check(s.screen === S.Play && s.alive > 1, 'a challenge has somebody in it', [s.screen, s.alive]); await g.step(20); await shot('challenge');
  await menu(); await hit(3744); s = await read(); check(s.screen === S.Play && await things() === stood && s.alive === 0, 'one press brings the room back', [s.screen, await things(), s.alive]);
  if (how === 'mouse') { await menu(); await hit(3773); await menu(); await hit(3779); await g.key('h'); await hit(1); await hit(3744).catch(() => {}); await g.key('h'); check((await read()).alive === 4, 'a key of its own opens the range', (await read()).alive); }
  await menu(); await hit(3758); await hit(3758); await shut();

  // The page of places: anywhere, any weather, any speed.
  const go = async (id) => { s = await read(); if (s.screen === S.Play) await menu(); if (!(await controls()).c[3140]) await hit(3130); await hit(id); await g.step(3); return read(); };
  if ((await read()).screen !== S.Play) { if (pad) await press(1); else await hit(1); }
  await menu(); await hit(3130); await shot('places');
  const c2 = (await controls()).c, ids2 = Object.keys(c2).map(Number), off2 = ids2.filter((i) => c2[i][0] < -1 || c2[i][1] < -1 || c2[i][0] + c2[i][2] > W + 1 || c2[i][1] + c2[i][3] > H + 1), thin2 = ids2.filter((i) => Math.min(c2[i][2], c2[i][3]) < 34);
  check(!off2.length && !thin2.length, 'the page of places fits', { off2, thin2, h: ids2.map((i) => Math.round(c2[i][3])).join() });
  const spots = ids2.filter((i) => i >= 3150 && i < 3180); check(spots.length > 8 && !c2[3180], 'it offers places, and no weather indoors', spots);
  s = await go(spots.at(-1)); check(s.screen === S.Play && s.phase === 1, 'and goes to the Chief Bailiff', [s.screen, s.phase]); await g.step(30); await shot('chief');
  await go(3181); await go(3192); await menu().catch(() => {}); s = await read(); if (s.screen === S.Lab) { if (pad) await press(1); else await hit(1); } await g.step(20); await shot('showers');
  await go(3202); if ((await read()).screen === S.Lab) { if (pad) await press(1); else await hit(1); }
  const t1 = (await read()).t; await g.step(120); const slow = (await read()).t - t1; check(slow > 0.1 && slow < 0.35, 'a tenth of the speed is a tenth', slow);
  await go(3203); if ((await read()).screen === S.Lab) { if (pad) await press(1); else await hit(1); }
  const t2 = (await read()).t; await g.step(60); check((await read()).t === t2, 'stopped is stopped'); await shot('stopped');
  await go(3200); await go(3141); s = await go(3150); check(s.phase === 1 && s.screen === S.Play, 'the highlands too', s.phase); await g.step(20); await shot('highlands');
  s = await go(3142); check(s.mobs === 5 && Math.abs(s.z - 7) < 1, 'and back to the room', [s.mobs, s.z]);

  // Start again: the same place, everybody back, the same things in hand.
  await go(3141); await go(spots[1]); await g.step(90); const t5 = await read(); await pause(); await shot('again'); await hit(3415); s = await read();
  check(s.screen === S.Play && s.phase === 1 && s.t < t5.t && Math.abs(s.z - t5.z) < 3, 'start again begins the same place anew', [t5.t, s.t, t5.z, s.z]);
  s = await go(3142);

  // Unlimited ammo, from the top of either page: longer in a fight than the pockets would last.
  const back = async () => { if ((await read()).screen === S.Lab) { if (pad) await press(1); else await hit(1); } };
  const held = () => g.page.evaluate(() => { const n = dodo.g.x.dodo_stand(dodo.g.h), v = JSON.parse(new TextDecoder().decode(dodo.g.bytes('out', 0, n).data.slice(0, n))), gun = v.pro.worn[v.me.slot]; return { endless: v.endless, load: gun.load, cond: gun.cond, spare: v.pro.pack.reduce((n, q) => n + (q.id === gun.round ? q.n : 0), 0) }; });
  await menu(); await hit(3640); await hit(3131); check((await read()).screen === S.Lab, 'unlimited ammo is a switch on the menu'); await shot('endless_menu'); await back();
  const full1 = await held(); await romp(40); const full2 = await held(); await shot('endless');
  check(full1.endless && full2.load === full1.load && full2.spare === full1.spare && full2.cond === full1.cond, 'with it on, guns stay full', [full1, full2]);
  await menu(); await hit(3640); await hit(3131); await back(); await romp(40); const spent = await held();
  check(!spent.endless && spent.load + spent.spare < full2.load + full2.spare, 'with it off, they run down', [full2, spent]);

  // Whatever is stored from in here is the real dodo.
  s = await read(); check(body(s.text) === body(real), 'the text to store is the real game');
  await g.page.evaluate(() => dodo.frame(0.001, true)); await settle();
  const n = await open({ ctx: g.ctx, browser: g.browser }), stored = await n.page.evaluate(() => dodo.take(0)); await n.page.close();
  check(body(stored) === body(real), 'closing the page in the test room loses nothing real');
  s = await read(); if (s.screen === S.Play) await pause();
  await hit(607); s = await read();
  check(s.screen === S.Pause && body(s.text) === body(real), 'leaving puts the raid back exactly', [s.screen, s.phase]);
  check(!g.errors.length, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `lab ${how}: ${bad} FAILED` : `lab ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  lab ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
