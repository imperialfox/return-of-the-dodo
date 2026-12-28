// Things to hit people with, by real browser events: worn from the pockets, swung, broken, and drawn in the hand and on the back.
// node tests/melee.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch', pad = how === 'pad';
const W = touch ? 874 : 1280, H = touch ? 402 : 720, PACK = 1000, LOOP = 5;
// The numbers come from the rules, so a new item elsewhere does not break this.
const rules = fs.readFileSync(path.join(__dirname, '..', 'game', 'sim', 'items.blood'), 'utf8'), id = (n) => +new RegExp(`const ${n}: u32 = (\\d+)`).exec(rules)[1];
const ARMS = { machete: id('C_MACHETE'), cutlass: id('C_CUTLASS'), bat: id('C_BAT'), oar: id('C_OAR'), bottle: id('C_BOTTLE') };
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  melee ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const NONE = { id: 0, n: 0, cond: 1, load: 0, round: 0, fit: 0 }, thing = (i, n = 1) => (i ? { ...NONE, id: i, n } : NONE);

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: W, height: H } } : {}), { page, step } = g, { controls, press, hit } = hands(g, how);
  const save = async () => { const t = await page.evaluate(() => dodo.take(0)); return JSON.parse(t.slice(t.indexOf('{'))); };
  const shot = (n) => g.shot(`${out}/melee_${how}_${n}.jpg`);
  const screen = () => page.evaluate(() => dodo.state[0]);
  const old = fs.readFileSync(path.join(__dirname, 'data', 'save_v5_raid.txt'), 'utf8').trim();
  await step(10); if (pad) await press(0); if (touch) await g.tap(5, 5);
  check(await page.evaluate((t) => dodo.give(0, t), old), 'a save from before melee weapons loads'); await step(5);
  const was = await save(); check(was.pro.worn.length === 6 && was.pro.worn[LOOP].id === 0 && was.pro.worn[0].id === 1, 'with an empty place for one, and its gun', was.pro.worn);

  /** A raid on an open piece of coast with one animal ahead, who has noticed. */
  const raid = async (worn, pack = [], far = 1.5) => {
    const s = await save(), m = structuredClone(was.raid[0].mobs.find((q) => q.kind === 0)), x = -20, z = 30;
    Object.assign(m, { x, z: z + far, px: x, pz: z + far, lx: x, lz: z, gx: x, gz: z + far, yaw: Math.PI, hp: 60, mood: 'Combat', t: 0, sees: true, held: 0, cool: 9, flinch: 0, path: [], step: 0, going: false });
    s.raid[0].mobs = far ? [m] : []; s.raid[0].caches = []; Object.assign(s.raid[0].me, { x, z, px: x, pz: z, vx: 0, vz: 0, yaw: 0, aim_x: x, aim_z: z + 6, hp: 100, wind: 100, bleed: 0, heal: 0, peck: 0, dodge: 0 });
    s.pro.worn[LOOP] = thing(worn); s.pro.pack = s.pro.pack.map((_, i) => thing(...(pack[i] || [0]))); s.pro.remains = [];
    const body = JSON.stringify(s), version = /^DODO (\d+)/.exec(await page.evaluate(() => dodo.take(0)))[1];
    if (!await page.evaluate((t) => dodo.give(0, t), `DODO ${version} ${sum(body)} ${body}`)) throw new Error('the raid was refused');
    await step(3); for (let i = 0; i < 6 && await screen() !== 0; i++) { const { c } = await controls(); await hit(c[900] ? 900 : 600); await step(1); }
    // Down the page is +z.
    if (how === 'mouse') { await page.mouse.move(W / 2, H * 0.8); }
  };
  const swing = async () => { if (pad) await press(4, 0); else if (touch) { const q = (await controls()).c[2064 - 48] || (await controls()).c[2000 + 16]; await page.touchscreen.tap(q[0] + q[2] / 2, q[1] + q[3] / 2); await step(1); } else { await page.keyboard.down('v'); await step(1); await page.keyboard.up('v'); } };
  const now = async () => { const s = await save(), m = s.raid[0].mobs[0]; return { me: s.raid[0].me, foe: m, worn: s.pro.worn[LOOP], n: (i) => s.pro.pack.filter((q) => q.id === i).reduce((a, q) => a + q.n, 0) }; };

  /** Nothing off the screen, and nothing too small for a thumb. */
  const fits = async (what) => {
    const c = (await controls()).c, off = Object.keys(c).filter((i) => c[i][0] < -1 || c[i][1] < -1 || c[i][0] + c[i][2] > W + 1 || c[i][1] + c[i][3] > H + 1), thin = Object.keys(c).filter((i) => +i < 3000 && Math.min(c[i][2], c[i][3]) < 38);
    check(!off.length && (!touch || !thin.length), what, { off, thin: thin.map((i) => [i, c[i]]) });
  };

  // Into its own place, straight from the pockets.
  await raid(0, [[ARMS.machete], [ARMS.bottle, 3]], 0);
  if (pad) await press(8); else if (touch) await hit(2128); else await g.key('Tab'); await step(5); await shot('bag');
  await fits('six things worn still fit on the screen, big enough to touch');
  if (pad) await hit(PACK, 2); else { await hit(PACK); await step(2); await hit(PACK); }
  await step(3); await shot('worn'); let s = await now(); check(s.worn.id === ARMS.machete && s.n(ARMS.machete) === 0, 'a machete goes to its own place', [s.worn, s.n(ARMS.machete)]);

  for (const [name, arm] of Object.entries(ARMS)) {
    await raid(arm, name === 'bottle' ? [[arm, 1]] : []); await step(2); await shot(`${name}_back`);
    const a = await now(); await swing(); await step(name === 'oar' ? 20 : 5); await shot(`${name}_swing`); await step(3); await shot(`${name}_land`); await step(name === 'oar' ? 20 : 12); const b = await now();
    check(b.foe.hp < a.foe.hp - 15, `the ${name} lands`, [a.foe.hp, b.foe.hp, b.me.yaw, b.me.peck]);
    if (name === 'oar' || name === 'bat') check(b.foe.z - a.foe.z > (name === 'oar' ? 2.5 : 1.2), `and the ${name} sends them back`, b.foe.z - a.foe.z);
    if (name === 'bottle') { check(b.worn.id === arm && b.worn.n === 1 && b.n(arm) === 0, 'a broken bottle is followed by the next', [b.worn, b.n(arm)]); await step(60); await swing(); await step(40); }
  }
  await raid(ARMS.bottle); await swing(); await step(40); s = await now(); check(s.worn.id === 0, 'and the last one leaves nothing', s.worn);

  // At home: for sale, on the counter, and in the list of what is going along.
  const home = JSON.parse((await (async () => fs.readFileSync(path.join(__dirname, 'data', 'save_v6_home.txt'), 'utf8').trim())()).replace(/^[^{]*/, '')), said = JSON.stringify(Object.assign(home, { pro: { ...home.pro, escapes: 9, cash: 2000, worn: [...home.pro.worn, thing(ARMS.cutlass)] } }));
  check(await page.evaluate((t) => dodo.give(0, t), `DODO 6 ${sum(said)} ${said}`), 'a dodo with a cutlass comes home'); await step(5);
  for (let i = 0; i < 6 && await screen() !== 0; i++) { const { c } = await controls(); await hit(c[900] ? 900 : c[901] ? 901 : 1); await step(3); }
  const go = async (x, z) => { await page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 0), [x, z]); await step(20); if (pad) await press(0); else if (touch) await hit(2064); else await g.key('f'); await step(4); };
  await go(6, -0.9); check(await screen() === 3, 'the trader is open', await screen()); await fits('everything for sale fits'); await shot('shop');
  const wares = [...fs.readFileSync(path.join(__dirname, '..', 'game', 'sim', 'profile.blood'), 'utf8').matchAll(/Ware \{ id: (\d+)/g)].map((m) => +m[1]);
  await hit(100 + wares.indexOf(ARMS.bat)); await shot('bought'); const own = (await save()).pro; check([...own.stash, ...own.pack].some((q) => q.id === ARMS.bat), 'a bat is bought', own.cash);
  if (pad) await press(5); else await hit(11); await step(4); await fits('and so does everything worn, on the counter'); await shot('counter');
  if (pad) await press(1); else await hit(1); await step(4);
  await go(-0.6, 3.4); check(await screen() === 6, 'the hatch', await screen()); await fits('and what goes along, at the hatch'); await shot('hatch');
  check(!g.errors.length, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `melee ${how}: ${bad} FAILED` : `melee ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  melee ${how}: ${String(e.stack || e).slice(0, 1200)}`); process.exit(1); });
