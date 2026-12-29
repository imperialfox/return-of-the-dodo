// What a shot looks and feels like: a flame of its own for each gun, no two alike, spent cases, a kick in the controller, holes in walls, birds leaving the trees, a ring indoors, reloads heard step by step, and all of it softened on request.
// node tests/shots.cjs [picture folder]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands } = require('./driver.cjs');
const fs = require('fs'), path = require('path'), out = process.argv[2];
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  shots: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const raw = fs.readFileSync(path.join(__dirname, 'data', 'save_v3_raid.txt'), 'utf8').trim(), old = raw.slice(raw.indexOf('{'));
const GUNS = { pistol: [1, 6, 9], smg: [2, 6, 24], shotgun: [3, 7, 2], carbine: [4, 8, 20], rifle: [5, 8, 5], revolver: [53, 8, 6] }, FLAME = 7, BIRD = 10, ROOF = [-7.5, 46];

/** A dodo in the open at dusk with this gun. */
const arm = async (g, h, [id, round, load], calm, fit = 0) => {
  const { page, step } = g, body = old.replace(/"worn":\[\{[^}]*\}/, `"worn":[{"id":${id},"n":1,"cond":0.95,"load":${load},"round":${round},"fit":${fit}}`).replace(/"pack":\[\{[^}]*\}/, `"pack":[{"id":${round},"n":20,"cond":1.0,"load":0,"round":0,"fit":0}`).replace(/("me":\{[^}]*"hp":)[\d.]+/, '$199999');
  if (!await page.evaluate((t) => dodo.give(0, t), `DODO 3 ${sum(body)} ${body}`)) throw new Error('the save was refused');
  await step(3);
  for (let i = 0; i < 6 && (await page.evaluate(() => dodo.state))[0] !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : 600); await step(3); }
  await page.evaluate((c) => { const s = JSON.parse(dodo.take(1)); s.calm = c; dodo.give(1, JSON.stringify(s)); }, calm);
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 0, 45, 2, 60)); await page.mouse.move(900, 300); await step(50);
};
/** Hold the trigger for n pictures; what is in the air and which lamps burn, picture by picture. */
const fire = async (g, n) => {
  await g.page.mouse.down();
  // Lamps that burned before the trigger was pulled are lamps; whatever burns besides is the flash.
  const seen = await g.page.evaluate(([n, FLAME, BIRD]) => { const all = [], burning = () => { const l = dodo.g.floats('lamps', 4, 96), out = []; for (let k = 0; k < l.n; k += 12) out.push({ at: `${l.data[k]},${l.data[k + 2]}`, r: l.data[k + 4] }); return out; }, old = new Set(burning().map((l) => l.at)); for (let i = 0; i < n; i++) { dodo.frame(1 / 60, false); const q = dodo.g.floats('dust', 2, 8000), d = q.data, fl = []; let birds = 0; for (let k = 0; k + 13 < q.n; k += 14) { if (d[k + 7] === BIRD) birds++; if (d[k + 7] === FLAME) fl.push({ long: Math.hypot(d[k + 4] - d[k], d[k + 6] - d[k + 2]), hot: d[k + 8] * d[k + 11] }); } const l = burning(); all.push({ fl, birds, bits: q.n / 14, lamps: l.length, glare: Math.max(0, ...l.filter((q) => !old.has(q.at)).map((q) => q.r)) }); } return all; }, [n, FLAME, BIRD]);
  await g.page.mouse.up(); await g.step(2); return seen;
};
const longest = (a) => Math.max(0, ...a.flatMap((f) => f.fl.map((q) => q.long))), hottest = (a) => Math.max(0, ...a.flatMap((f) => f.fl.map((q) => q.hot))), most = (a) => Math.max(...a.map((f) => f.fl.length));

(async () => {
  const g = await open(), h = hands(g, 'mouse'), look = {}; await g.step(5);
  for (const [name, gun] of Object.entries(GUNS)) {
    await arm(g, h, gun, 0); const a = await fire(g, 8); look[name] = { long: longest(a), most: most(a) };
    check(look[name].most > 0, `the ${name} spits a flame`, look[name]);
    if (out) { await g.step(80); await g.page.mouse.down(); await g.step(2); await g.shot(`${out}/shots-${name}.jpg`); await g.page.mouse.up(); }
  }
  check(look.rifle.long > look.pistol.long && look.rifle.long > look.smg.long && look.shotgun.most > look.carbine.most && look.carbine.most > look.pistol.most, 'each gun has its own', look);
  await arm(g, h, GUNS.rifle, 0, 39); const cob = longest(await fire(g, 8)); check(cob < look.rifle.long * 0.6, 'a corn cob swallows most of it', cob);

  await arm(g, h, GUNS.carbine, 0); const burst = await fire(g, 70), shots = burst.filter((f, i) => f.fl.length && !(burst[i - 1] || { fl: [] }).fl.length).map((f) => Math.max(...f.fl.map((q) => q.long)));
  check(new Set(shots.map((l) => l.toFixed(2))).size > shots.length / 2 && shots.length > 5, 'no two alike in a burst', shots);
  check(Math.max(...burst.map((f) => f.lamps)) <= 8 && Math.max(...burst.map((f) => f.bits)) < 200, 'a long burst stays cheap', [Math.max(...burst.map((f) => f.lamps)), Math.max(...burst.map((f) => f.bits))]);
  await arm(g, h, GUNS.carbine, 1); const soft = await fire(g, 70), peak = (a) => Math.max(...a.map((f) => f.glare));
  check(hottest(soft) < hottest(burst) * 0.5 && peak(soft) < peak(burst) * 0.4, 'glowing softly is much dimmer', [hottest(soft), hottest(burst), peak(soft), peak(burst)]);
  // Spent cases fall, come to rest and stay, all in one draw.
  await arm(g, h, GUNS.carbine, 0); await fire(g, 90); await g.step(120);
  const cases = await g.page.evaluate((CASE) => { const q = dodo.g.words('runs', 0, 2048), got = []; for (let i = 0; i + 3 < q.n; i += 4) if (q.data[i] === CASE) got.push(q.data[i + 2]); return got; }, 220);
  check(cases.length === 1 && cases[0] >= 6, 'spent cases lie where they fell, in one draw', cases);

  // A controller feels each gun as a strike and a tail, more of it for a heavier one, in the trigger too where there is a motor there, and not at all when turned off.
  const feel = async (gun, effects, rumble = 0.8) => {
    await arm(g, h, gun, 0); await g.page.evaluate((r) => { const s = JSON.parse(dodo.take(1)); s.rumble = r; dodo.give(1, JSON.stringify(s)); }, rumble);
    return g.page.evaluate((effects) => {
      const felt = []; let at = 0; const act = { playEffect: (type, o) => { felt.push({ type, at, ...o }); return Promise.resolve('complete'); }, reset: () => { felt.push({ type: 'stop', at }); return Promise.resolve('complete'); } }; if (effects) act.effects = effects;
      const hold = (v) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 1, 0], vibrationActuator: act, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 7 && v > 0, value: i === 7 ? v : 0 })) }]; };
      const run = (n) => { for (let i = 0; i < n; i++) { at++; dodo.frame(1 / 60, false); } };
      hold(0); run(30); felt.length = 0; at = 0; hold(1); run(3); hold(0); run(50); return felt;
    }, effects);
  };
  const strike = (a) => Math.max(...a.map((q) => q.strongMagnitude || 0)), over = (a) => a.find((q) => q.type === 'stop')?.at;
  const both = ['dual-rumble', 'trigger-rumble'], light = await feel(GUNS.pistol), heavy = await feel(GUNS.rifle), trig = await feel(GUNS.rifle, both), low = await feel(GUNS.rifle, null, 0.4), high = await feel(GUNS.rifle, null, 1), none = await feel(GUNS.rifle, null, 0);
  check(heavy[0]?.type === 'dual-rumble' && strike(heavy) > strike(light) * 1.5 && over(heavy) > over(light) * 1.8, 'a heavy gun shakes the controller harder and longer', [light, heavy]);
  check(heavy.filter((q) => q.type === 'stop').length === 1 && heavy.at(-1).type === 'stop' && heavy.length > 3 && heavy.at(-2).strongMagnitude < heavy[0].strongMagnitude * 0.5, 'a strike dies away and then stops', heavy);
  check(trig[0]?.type === 'trigger-rumble' && trig[0].rightTrigger > 0.7 && trig[0].leftTrigger === 0, 'the trigger kicks where it can', trig);
  check(strike(low) > 0.2 && strike(low) < strike(heavy) && strike(heavy) < strike(high) && none.length === 0, 'Low, Medium and High each shake harder, and Off not at all', [strike(low), strike(heavy), strike(high), none]);

  // A round that meets a wall leaves a hole there, and it is still there a minute later.
  const holes = () => g.page.evaluate(() => { const v = dodo.g.floats('look', 15, 4096), d = v.data, q = []; for (let i = 0; i + 13 < v.n; i += 14) if (d[i + 7] === 2) q.push({ x: d[i], z: d[i + 2], nx: d[i + 4], nz: d[i + 6] }); return q; });
  await arm(g, h, GUNS.carbine, 0); await g.page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 21.8, -26.6, 2, 60)); await g.page.mouse.move(809, 150); await g.step(50);
  check(!(await holes()).length, 'the wall starts whole'); await fire(g, 40); await g.step(30); const made = await holes(); await g.step(60 * 30);
  check(made.length > 2 && made.every((q) => q.nz === 1 && Math.abs(q.z + 29.85) < 0.05), 'rounds leave holes in the face they hit', made); const later = await holes(); check(made.every((q) => later.some((p) => p.x === q.x && p.z === q.z)), 'and the holes stay', later);

  // Birds leave a tree close to a shot, once, and are heard doing it; none for a gun through a corn cob. A shot under a roof is heard as one.
  await g.page.evaluate(() => { const s = dodo.sound, was = s.play; window.heard = []; s.was = was; s.play = function (kind, gain, pan, a, b) { if (kind === 0 || kind === 48) heard.push([kind, Math.round(b * 100) / 100]); return was.call(this, kind, gain, pan, a, b); }; });
  const birds = (a) => Math.max(...a.map((f) => f.birds)), at = async (fit, x, z) => { await arm(g, h, GUNS.rifle, 0, fit); await g.page.evaluate(([x, z]) => { dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 2, 60); heard.length = 0; }, [x, z]); await g.step(50); };
  await at(39, -3.5, 44); const quiet = birds(await fire(g, 20)); await at(0, -3.5, 44); const flew = birds(await fire(g, 20)), open_ = await g.page.evaluate(() => heard.slice());
  await g.step(60 * 5); const again = birds(await fire(g, 20)); await at(0, ROOF[0], ROOF[1]); await fire(g, 20); const roof = await g.page.evaluate(() => heard.slice());
  check(quiet === 0 && flew >= 3 && again === 0, 'birds leave the tree once, and only for a loud gun', [quiet, flew, again]);
  check(open_.some((q) => q[0] === 48) && open_.some((q) => q[0] === 0 && q[1] < 1.01) && roof.some((q) => q[0] === 0 && q[1] >= 2), 'wings are heard, and a shot indoors is told from one outside', [open_, roof]);
  await g.page.evaluate(() => { dodo.sound.play = dodo.sound.was; });

  // Every reload is heard step by step, in order, from the start of it to the end.
  await g.page.evaluate(() => { const s = dodo.sound; window.work = []; s.play = (kind, gain, pan, a, b) => { if (kind === 55) work.push([Math.round(a), Math.round(b), window.tick]); if (kind === 9 || kind === 10) work.push([kind, 0, window.tick]); }; });
  const load = async (gun, less, frames, stop) => {
    await arm(g, h, [gun[0], gun[1], gun[2] - less], 0); await g.page.evaluate(() => { work.length = 0; window.tick = 0; });
    const run = (n) => g.page.evaluate((n) => { for (let i = 0; i < n; i++) { window.tick++; dodo.frame(1 / 60, false); } }, n);
    await g.page.keyboard.down('r'); await run(2); await g.page.keyboard.up('r'); await run(frames); if (stop) { await g.page.keyboard.press('Space'); await run(150); } return g.page.evaluate(() => work);
  };
  const steps = (w) => w.map((q) => q[0] > 8 ? { 9: 'start', 10: 'done' }[q[0]] : q[1]).join(' ');
  const mag = await load(GUNS.pistol, 9, 120), kept = await load(GUNS.pistol, 4, 120), shells = await load(GUNS.shotgun, 1, 160), wheel = await load(GUNS.revolver, 3, 200), quit = await load(GUNS.rifle, 3, 50, true);
  const soft_ = (s) => s.replace(/\b7\b/g, '6'), took = (w) => w.at(-1)[2] - w[0][2];
  check(soft_(steps(mag)) === 'start 0 6 1 2 3 done', 'an empty magazine out and on the ground, a full one in, tapped, and the slide', mag);
  check(soft_(steps(kept)) === 'start 0 6 1 2 done' && Math.abs(took(kept) / took(mag) - 0.8) < 0.03, 'with rounds left the magazine falls too, there is no slide, and it is a fifth quicker', [took(kept), took(mag), kept]);
  check(soft_(steps(shells)) === 'start 0 6 4 done' && soft_(steps(wheel)) === 'start 0 6 4 4 4 done', 'loose rounds one by one, as many as are missing', [shells, wheel]);
  check(steps(quit).startsWith('start 0') && !steps(quit).includes('done') && quit.length < 5, 'a reload given up falls silent', quit);
  // The gun comes apart while it is loaded, in the same time, and is whole again after it, or as soon as it is given up.
  const parts = () => g.page.evaluate(() => { dodo.frame(1 / 60, false); const q = dodo.g.words('runs', 0, 2048), got = []; for (let i = 0; i + 3 < q.n; i += 4) if (q.data[i] >= 221 && q.data[i] < 233) got.push(q.data[i]); return got.sort().join(' '); });
  await arm(g, h, [4, 8, 3], 0); const whole = await parts(); await g.page.keyboard.down('r'); await g.step(4); await g.page.keyboard.up('r'); const out_ = await parts(); await g.step(38); const belt = await parts(); await g.step(110); const shut = await parts();
  check(whole === '' && out_ === '224 230' && belt === '224' && shut === '', 'a magazine leaves the gun, and another comes from the belt', [whole, out_, belt, shut]);
  await arm(g, h, [3, 7, 0], 0); await g.page.keyboard.down('r'); await g.step(30); await g.page.keyboard.up('r'); const broke = await parts(); await g.page.keyboard.press('Space'); await g.step(30); const gone = await parts();
  check(broke === '223 229' && gone === '', 'a shotgun breaks open, and is whole when the reload is given up', [broke, gone]);
  // The old magazine is let go of, empty or not, and lies where it fell. How long, and how many at most, is tested in game/art/spent.blood.
  const lying = () => g.page.evaluate(() => { dodo.frame(1 / 60, false); const q = dodo.g.words('runs', 0, 2048); let n = 0; for (let i = 0; i + 3 < q.n; i += 4) if (q.data[i] === 695) n += q.data[i + 2]; return n; });
  const after = async (left) => { await arm(g, h, [4, 8, left], 0); const n = await lying(); await g.page.keyboard.down('r'); await g.step(4); await g.page.keyboard.up('r'); await g.step(200); return [n, await lying()]; };
  const dry = await after(0), some = await after(3); await g.step(60 * 46); const still = await lying();
  check(dry[1] === dry[0] + 1 && some[1] === dry[1] + 1 && still === some[1], 'a magazine lies there after every reload, with rounds in it or without, and stays', [dry, some, still]);
  // A Limelight's line shows where the next shot goes, so it goes out while the gun points at the belt.
  const beam = () => g.page.evaluate(() => { dodo.frame(1 / 60, false); const q = dodo.g.floats('dust', 2, 8000), d = q.data; let n = 0; for (let k = 0; k + 13 < q.n; k += 14) if (d[k + 7] === 1 && Array.from(d.slice(k, k + 14)).some((v) => Math.abs(v - 2.6) < 0.01) && Array.from(d.slice(k, k + 14)).some((v) => Math.abs(v - 0.35) < 0.001)) n++; return n; });
  await arm(g, h, [4, 8, 3], 0, 63 << 8); const lit = await beam(); await g.page.keyboard.down('r'); await g.step(20); await g.page.keyboard.up('r'); const dark = await beam(); await g.step(150); const back = await beam();
  check(lit > 0 && dark === 0 && back === lit, 'the green line goes out for a reload and comes back', [lit, dark, back]);
  const before = await g.page.evaluate(() => { dodo.give(1, dodo.take(1).replace(/,"rumble":[^}]*/, '')); return JSON.parse(dodo.take(1)); });
  check(before.rumble > 0.79 && before.rumble < 0.81 && before.bar.length > 0, 'settings from before the rumble still load', before.rumble);
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `shots: ${bad} FAILED` : 'shots: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  shots: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
