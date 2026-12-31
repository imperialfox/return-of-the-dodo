// The Graphics page: the levels, the scenery slider and the limit on pictures a second, on every device, and that each level draws what it should.
// node tests/graphics.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const DOOR = 706, FIRST = 3620, SCENERY = 3628, LIMIT = 3629, BLUR = 3630, NAMES = ['Automatic', 'Saver', 'Low', 'Balanced', 'High', 'Ultra', 'Max', 'Steam Deck'], SAVED = [0, 3, 2, 4, 1, 5, 6, 7], LEVEL = [3, 0, 1, 2, 3, 4, 5, 3];
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  graphics ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 400)}`); if (!ok) bad++; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g, h = hands(g, how);
  const settings = () => page.evaluate(() => JSON.parse(dodo.take(1))), state = () => page.evaluate(() => dodo.state[0]), shot = async (n) => { if (out) await g.shot(`${out}/graphics-${how}-${n}.jpg`); };
  const said = async (s) => (await words(page)).some((w) => w.s.includes(s));
  await step(5); if (pad) await h.press(1); if (touch) await g.tap(5, 5);
  const old = await settings(); delete old.scenery; delete old.cap; delete old.decked; delete old.blur; old.quality = 2;
  await page.evaluate((t) => dodo.give(1, t), JSON.stringify(old)); await step(1); const s0 = await settings();
  check(s0.scenery === 1 && s0.quality === 2 && s0.cap === 0 && s0.decked === false && s0.blur === 0, 'settings from before this page load, and Low is still Low', s0);
  // A trip with nobody about, in the village.
  const sum = (t) => { let n = 0xcbf29ce484222325n; for (const b of Buffer.from(t)) n = ((n ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return n; };
  const file = require('fs').readFileSync(`${__dirname}/data/save_v3_raid.txt`, 'utf8').trim(), body = file.slice(file.indexOf('{')).replace(/"mobs":\[.*\],"caches"/, '"mobs":[],"caches"').replace(/"breed":\d+/g, '"breed":0');
  check(await page.evaluate((t) => dodo.give(0, t), `DODO ${file.split(' ')[1]} ${sum(body)} ${body}`), 'a trip loads'); await step(5);
  for (let i = 0; i < 6 && await state() !== 0; i++) { const { c } = await h.controls(); await h.hit(c[900] ? 900 : 600); await step(5); }
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, 0, 36, 0, 20)); await step(60);
  if (touch) await h.hit(2512); else if (pad) await h.press(9); else await g.key('Escape'); await step(4);
  await h.hit(601); await step(3); await h.seek(DOOR); check(await said('Low'), 'Settings says which level is chosen');
  await h.hit(DOOR); await step(3); check(await state() === 30, 'its row leads to the page', await state());
  const { c } = await h.controls(); check([...NAMES.keys()].every((i) => c[FIRST + i]?.[3] >= 38), 'every level is big enough for a thumb', c);
  const back = async () => { if (pad) await h.press(1); else await h.hit(1); await step(3); };

  // Buildings and plants are kept nearest part first, so that a card need not paint what is hidden. No triangle may be lost on the way.
  const sorted = await page.evaluate(async () => {
    const { nearest, make } = await import(new URL('bridge.js', document.baseURI)), g = dodo.g, m = g.mesh(1020), was = m.i.slice(), v = m.v.slice(), way = [0, -1, 0], now = nearest(v, was, way, 0.2), kept = make(g, 1020).idx;
    const all = (i) => { const o = []; for (let t = 0; t < i.length; t += 3) o.push(`${i[t]} ${i[t + 1]} ${i[t + 2]}`); return o.sort().join(); };
    const deep = (t) => Math.floor(Math.max(...[0, 1, 2].map((k) => -v[now[t + k] * 14 + 1])) / 0.2); let back = 0; for (let t = 3; t < now.length; t += 3) if (deep(t) < deep(t - 3)) back++;
    return { same: all(was) === all(now) && all(was) === all(kept), moved: kept.some((x, i) => x !== was[i]), back };
  });
  check(sorted.same && sorted.moved && sorted.back <= 2, 'the mill is drawn nearest part first, with nothing lost', sorted);

  // What a level draws, as the page would draw it on a large screen.
  const drawn = () => page.evaluate(() => { const d = dodo, r = d.r; d.frame(1 / 60, false); d.frame(1 / 60, false); while (r.gl.getError()); r.quality = d.level(d.state[4])[0]; r.scale = 0.25; const p = d.g.picture(); r.draw(p, 640, 360); return { level: r.quality, tris: r.stats.tris, map: r.shadowSide, error: r.gl.getError() }; });
  const seen = [];
  for (const [i, name] of NAMES.entries()) {
    await h.hit(FIRST + i); await step(2); const s = await settings(), d = await drawn(); seen[i] = d;
    check(s.quality === SAVED[i] && d.level === LEVEL[i] && !d.error, `${name} is chosen, drawn and kept`, [s.quality, d]);
    if (i === 1 || i === 6) await shot(name.toLowerCase());
  }
  // An animal that walks into the picture between two levels is about one per cent of it.
  check(seen[1].tris < seen[2].tris && seen[2].tris < seen[3].tris && seen[3].tris < seen[4].tris && Math.abs(seen[6].tris / seen[4].tris - 1) < 0.025, 'from Saver to High there is more to see at each level', seen.map((d) => d.tris));
  check(seen[1].map < seen[4].map && seen[4].map < seen[5].map, 'and the shadows get finer', seen.map((d) => d.map));
  const s2 = await settings(); check(s2.cap === 45 && s2.print === 1, 'the Deck level brings its limit and bigger print', [s2.cap, s2.print]);
  await back(); check(await state() === 10 && await said('Steam Deck'), 'back leads to Settings, which says Steam Deck', await state());
  await h.hit(LIMIT); await step(2); check((await settings()).cap === 30 && await page.evaluate(() => dodo.state[16]) === 30 && Math.abs(await page.evaluate(() => dodo.every()) - 1000 / 30) < 0.01, 'the limit moves on, and the page hears of it');
  await h.hit(LIMIT); await step(2); check((await settings()).cap === 0 && await page.evaluate(() => dodo.every()) === 0, 'and round to none');
  await h.hit(BLUR); await step(2); check((await settings()).blur === 1, 'motion blur can be always on'); await h.hit(BLUR); await step(2); check((await settings()).blur === 2, 'or off'); await h.hit(BLUR); await step(2); check((await settings()).blur === 0, 'and round to High and up');
  await h.hit(DOOR); await step(2); await h.hit(FIRST + 6); await step(2); await back();
  if (pad) { await h.hit(SCENERY); for (let i = 0; i < 24; i++) await h.press(14); } else { const q = (await h.controls()).c[SCENERY]; await (touch ? g.tap : g.click)(q[0] + q[2] * 0.502, q[1] + q[3] / 2); await step(2); }
  const s1 = await settings(), bare = await drawn();
  // A third of what High adds to Saver is not undergrowth: writing, clutter, finer walls.
  check(s1.scenery < 0.1 && bare.tris < seen[1].tris + (seen[4].tris - seen[1].tris) * 0.4, 'the slider thins the undergrowth at any level', [s1.scenery, bare.tris]);
  await shot('bare');
  check(await state() === 10 && await said('Max'), 'and Settings says Max', await state());
  // Motion blur: a dodo that rolls is smeared from High up, or always, or never. The keys say the same on every device, so once is enough.
  if (how === 'mouse') {
    for (let i = 0; i < 6 && await state() !== 0; i++) { await g.key('Escape'); await step(5); }
    const roll = async (blur, quality) => {
      await page.evaluate(([blur, quality]) => { const s = JSON.parse(dodo.take(1)); dodo.give(1, JSON.stringify({ ...s, blur, quality })); dodo.g.x.dodo_debug_warp(dodo.g.h, 0, 36, 0, 20); }, [blur, quality]); await step(90);
      const still = await page.evaluate(() => dodo.g.picture().trailRunCount);
      await page.keyboard.down('d'); await step(2); await page.keyboard.down(' '); await step(8);
      const got = await page.evaluate(() => { const r = dodo.r, gl = r.gl, p = dodo.g.picture(), n = p.trailRunCount / 4; if (!n) return { n };
        r.quality = 3; r.scale = 1; while (gl.getError()); const take = (q) => { r.draw({ ...p, trailRunCount: q }, 640, 360); const b = new Uint8Array(640 * 360 * 4); gl.readPixels(0, 0, 640, 360, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
        const a = take(0), b = take(n * 4); let k = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) k++;
        return { n, part: k / (640 * 360), error: gl.getError() }; });
      await page.keyboard.up(' '); await page.keyboard.up('d'); await step(5); return { still, ...got };
    };
    const high = await roll(0, 1), low = await roll(0, 2), always = await roll(1, 2), never = await roll(2, 1);
    check(high.still === 0 && high.n > 5 && !high.error, 'a dodo that stands is sharp, one that rolls is smeared', high);
    check(high.part > 0.0002 && high.part < 0.03, 'and nothing else in the picture changes', high.part);
    check(low.n === 0 && always.n > 5 && never.n === 0, 'below High only if asked for, and never if not wanted', [low, always, never]);
  }
  check(g.errors.length === 0, 'no errors', g.errors);
  await g.browser.close(); console.log(bad ? `graphics ${how}: ${bad} FAILED` : `graphics ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  graphics ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
