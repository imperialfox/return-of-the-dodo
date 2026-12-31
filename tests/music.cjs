// Recorded or home-made music: which piece plays when, the joins between parts, the switch, a part that will not load, and a copy without recordings.
// node tests/music.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
// The recordings are not in the repository, so the page is handed made-up ones.
const { chromium } = require('playwright');
const { open, part } = require('./driver.cjs');
const out = process.argv[2] || '/tmp';
let bad = 0;
const check = (ok, name, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  music: ${name}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };

// Part `i` of a steady 200 Hz tone, 50 seconds long in all, cut the way scripts/cut-music.sh cuts.
const LEN = 50, list = JSON.stringify(Object.fromEntries(['choclo', 'symphony', 'concerto', 'swan', 'cygnets'].map((n) => [n, [3, LEN]])));
const wav = (i) => {
  const r = 8000, n = Math.round(r * Math.min(20.4, LEN - i * 20)), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(r, 24); b.writeUInt32LE(r * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let k = 0; k < n; k++) b.writeInt16LE(Math.round(16000 * Math.sin((k + i * 20 * r) * 2 * Math.PI * 200 / r)), 44 + k * 2);
  return b;
};
const parts = [0, 1, 2].map(wav);

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const place = async (size, touch, have) => {
    const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
    ctx.touch = touch; ctx.gone = '';
    await ctx.route('**/music/*', (r) => {
      const u = r.request().url(), m = u.match(/(\w+)-(\d)\.mp3/);
      if (!have || m && m[1] === ctx.gone) return r.fulfill({ status: 404, body: '' });
      return m ? r.fulfill({ body: parts[+m[2]], contentType: 'audio/mpeg' }) : r.fulfill({ body: list, contentType: 'application/json' });
    });
    return ctx;
  };
  const enter = async (ctx) => {
    const g = await open({ browser, ctx }), { page } = g;
    await page.waitForTimeout(200); await g.step(5);
    g.controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = Array.from(v.data.slice(0, v.n)), c = []; for (let i = 1; i < d.length; i += 5) c.push({ id: d[i], x: d[i + 1], y: d[i + 2], w: d[i + 3], h: d[i + 4] }); return c; });
    /** In Settings, the group with this row in it first. */
    g.seek = async (id) => { if (!(await g.controls()).some((q) => q.id === id) && (await g.controls()).some((q) => q.id === part(id))) await g.hit(part(id)); };
    g.hit = async (id) => { if (part(id)) await g.seek(id); const c = (await g.controls()).find((q) => q.id === id); if (!c) throw new Error(`no control ${id}`); const x = c.x + c.w / 2, y = c.y + c.h / 2; if (ctx.touch) await g.tap(x, y); else await g.click(x, y); await g.step(4); };
    g.set = () => page.evaluate(() => JSON.parse(dodo.take(1)));
    g.asked = () => page.evaluate(() => dodo.g.floats('air', 8, 16).data[13]);
    g.warp = async (x, z, t) => { await page.evaluate(([x, z, t]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, t), [x, z, t]); await g.step(5); };
    // What is heard: the piece, how many parts of it sound now (the next is booked up to 9 s ahead, which a slow machine gets to), and whether the tune made by the game is let through.
    g.heard = async () => { await page.waitForTimeout(350); await g.step(2); return page.evaluate(() => { const s = dodo.sound; return { n: s.tunes.n, on: s.tunes.seat ? s.tunes.seat.on.filter((q) => s.tunes.when(s.tunes.seat, s.tunes.begins(s.tunes.seat, q.k)) < s.c.currentTime + 0.5).length : 0, sega: s.next > 0, state: s.c.state }; }); };
    // The same, once piece `n` sounds: its first part has to be fetched and unpacked, and between two rounds of a piece there are 2.5 s of rest. After ten seconds it is given as it is.
    g.sounds = async (n) => { const t = Date.now(); let h = await g.heard(); while (!(h.n === n && h.on === 1) && Date.now() - t < 10000) h = await g.heard(); return h; };
    return g;
  };

  // ── the player itself, against a clock that does not wait ──
  const ctx = await place({ width: 1280, height: 720 }, false, true);
  let g = await enter(ctx);
  const join = await g.page.evaluate(async () => {
    const { Tunes } = await import(new URL('tunes.js', document.baseURI)), r = 8000, c = new OfflineAudioContext(1, r * 110, r), t = new Tunes(c, c.destination);
    while (!t.list) await new Promise((k) => setTimeout(k, 10));
    for (let s = 0; s < 110; s += 0.5) c.suspend(s).then(async () => { t.tick(s < 75 ? 1 : s < 90 ? 0 : 1); while (t.seat?.wait) await new Promise((k) => setTimeout(k, 2)); c.resume(); });
    const d = (await c.startRendering()).getChannelData(0), level = [];
    for (let i = 0; i + 400 <= d.length; i += 400) { let e = 0; for (let k = 0; k < 400; k++) e += d[i + k] ** 2; level.push(Math.sqrt(e / 400)); }
    return level; // twenty a second
  });
  const span = (a, b) => join.slice(a * 20, b * 20), flat = (v) => Math.max(...v) / Math.min(...v);
  check(flat(span(1, 49)) < 1.03 && span(1, 2)[0] > 0.1, 'parts join without a dip or a bump', flat(span(1, 49)));
  check(Math.max(...span(51, 52)) < 0.001 && flat(span(54, 74)) < 1.03, 'the piece rests, then comes round again');
  check(Math.max(...span(80, 89)) < 0.001, 'it stops when it is not wanted');
  check(flat(span(93, 109)) < 1.03 && span(100, 101)[0] > 0.1, 'and takes up where it left off', span(93, 94));
  // Hurried on and let go again, over the joins: no gap, no bump, and the pitch says it went faster.
  const hurry = await g.page.evaluate(async () => {
    const { Tunes } = await import(new URL('tunes.js', document.baseURI)), r = 8000, c = new OfflineAudioContext(1, r * 42, r), t = new Tunes(c, c.destination);
    while (!t.list) await new Promise((k) => setTimeout(k, 10));
    for (let s = 0; s < 42; s += 0.25) c.suspend(s).then(async () => { t.tick(1, s > 8 && s < 28 ? 1 : 0); while (t.seat?.wait) await new Promise((k) => setTimeout(k, 2)); c.resume(); });
    const d = (await c.startRendering()).getChannelData(0), level = [], pitch = [];
    for (let i = 0; i + 800 <= d.length; i += 800) { let e = 0, n = 0; for (let k = 0; k < 800; k++) { e += d[i + k] ** 2; if (i + k && d[i + k - 1] < 0 && d[i + k] >= 0) n++; } level.push(Math.sqrt(e / 800)); pitch.push(n * 10); }
    return { level, pitch };
  });
  const mean = (v) => v.reduce((x, y) => x + y, 0) / v.length;
  check(flat(hurry.level.slice(10, 410)) < 1.06, 'a piece that is hurried has no gap in it', flat(hurry.level.slice(10, 410)));
  const [slow, fast, back] = [[20, 70], [200, 270], [370, 410]].map(([x, y]) => mean(hurry.pitch.slice(x, y)));
  check(Math.abs(slow - 200) < 3 && Math.abs(fast - 232) < 4 && Math.abs(back - 200) < 3, 'it goes a sixth faster and comes back', [slow, fast, back]);

  // Drawn back while somebody is near, and let forward again: never louder than the recording, and no jump on the way.
  const drawn = await g.page.evaluate(async () => {
    const { Tunes } = await import(new URL('tunes.js', document.baseURI)), r = 8000, c = new OfflineAudioContext(1, r * 30, r), t = new Tunes(c, c.destination);
    while (!t.list) await new Promise((k) => setTimeout(k, 10));
    for (let s = 0; s < 30; s += 0.25) c.suspend(s).then(async () => { t.tick(1, 0, s < 8 ? 1 : s < 13 ? 1 - (s - 8) / 5 : s < 18 ? 0 : 1); while (t.seat?.wait) await new Promise((k) => setTimeout(k, 2)); c.resume(); });
    const d = (await c.startRendering()).getChannelData(0), level = [];
    for (let i = 0; i + 800 <= d.length; i += 800) { let e = 0; for (let k = 0; k < 800; k++) e += d[i + k] ** 2; level.push(Math.sqrt(e / 800)); }
    return level; // ten a second
  });
  const full = mean(drawn.slice(20, 80)), step = Math.max(...drawn.slice(11).map((v, i) => Math.abs(v - drawn[i + 10]))) / full;
  check(mean(drawn.slice(165, 179)) < full * 0.45 && Math.max(...drawn) < full * 1.03 && Math.abs(mean(drawn.slice(220, 290)) / full - 1) < 0.03 && step < 0.2, 'a piece draws back, comes forward again and is never louder than recorded', [full, mean(drawn.slice(165, 179)), step]);

  // Out of a fight: the loudness goes down and up again without a jump, and the fight can still be heard two seconds on.
  const after = await g.page.evaluate(async () => {
    const { Tunes } = await import(new URL('tunes.js', document.baseURI)), r = 8000, c = new OfflineAudioContext(1, r * 40, r), t = new Tunes(c, c.destination);
    while (!t.list) await new Promise((k) => setTimeout(k, 10));
    for (let s = 0; s < 40; s += 0.25) c.suspend(s).then(async () => { t.tick(s < 10 ? 3 : s < 25 ? 2 : s < 32 ? 3 : 1); while (t.seat?.wait) await new Promise((k) => setTimeout(k, 2)); c.resume(); });
    const d = (await c.startRendering()).getChannelData(0), level = [];
    for (let i = 0; i + 800 <= d.length; i += 800) { let e = 0; for (let k = 0; k < 800; k++) e += d[i + k] ** 2; level.push(Math.sqrt(e / 800)); }
    return level; // ten a second
  });
  const loud = mean(after.slice(50, 95)), jump = (a, b) => Math.max(...after.slice(a, b).map((v, i) => Math.abs(v - after[a + i - 1]))) / loud;
  check(after[120] > loud * 0.2 && after[120] < loud * 0.5 && jump(95, 200) < 0.12 && jump(315, 395) < 0.12, 'a fight dies away slowly, to a quiet island or to the Nest', [loud, after[120], jump(95, 200), jump(315, 395)]);

  // ── in the game ──
  check((await g.set()).tunes === 0 && await g.asked() === 1, 'recordings are the default, and El Choclo is on the title');
  await g.shot(`${out}/music_title.jpg`);
  await g.hit(902); await g.shot(`${out}/music_desk.jpg`);
  let h = await g.sounds(1); check(h.state === 'running' && h.n === 1 && h.on === 1 && !h.sega, 'the theme is playing, and the game holds its own tune back', h);
  await g.hit(710); h = await g.heard(); check(h.n === 0 && h.sega && (await g.set()).tunes === 1, 'switching gives the tune made by the game', h);
  await g.hit(710); h = await g.sounds(1); check(h.n === 1 && h.on === 1 && !h.sega, 'switching back gives the recording', h);
  await g.hit(1); await g.hit(901); check(await g.asked() === 1, 'the Nest has the theme too');
  await g.warp(-0.6, 3.4, 0); await g.step(20); await g.key('f', 6); await g.hit(410);
  await g.step(5); await g.key('Escape'); await g.hit(602); await g.shot(`${out}/music_help.jpg`); await g.hit(801); await g.shot(`${out}/music_credits.jpg`);
  check(await g.page.evaluate(() => dodo.state[0]) === 15, 'How to play leads to the credits'); await g.hit(802); await g.hit(800); await g.hit(600);
  await g.warp(-20, 20, 5); check(await g.asked() === 2, 'a quiet island has the symphony', await g.asked());
  h = await g.sounds(2); check(h.n === 2 && h.on === 1, 'and it is playing', h);
  await g.warp(-20, 20, 790); check(await g.asked() === 4, 'the cyclone has Swan Lake', await g.asked());
  ctx.gone = 'swan'; await g.heard(); await g.page.evaluate(() => { const t = dodo.sound.tunes; t.stop(0); t.n = 0; }); await g.step(2); await g.page.waitForTimeout(2200); h = await g.heard();
  check(h.n === 0, 'a part that will not load gives way to the music made by the game', h); ctx.gone = '';
  // Stand in the cyclone to the end.
  for (let i = 0; i < 40 && await g.page.evaluate(() => dodo.state[0]) !== 12; i++) await g.step(300);
  check(await g.page.evaluate(() => dodo.state[0]) === 12 && await g.asked() === 4, 'a lost dodo has the lake');
  const old = await g.page.evaluate(() => { const d = JSON.parse(dodo.take(1)); d.music = 0.25; d.guns = 1; delete d.tunes; dodo.give(1, JSON.stringify(d)); return JSON.parse(dodo.take(1)); });
  check(old.tunes === 0 && old.music === 0.25 && old.guns === 1 && old.keys.length > 10, 'settings from before this choice keep everything else', old);
  check(!g.errors.length, 'no page errors', g.errors); await g.page.close();

  // Walk up to the nearest animal that fights, and see the music turn.
  g = await enter(await place({ width: 1280, height: 720 }, false, true)); await g.hit(901); await g.warp(-0.6, 3.4, 0); await g.step(20); await g.key('f', 6); await g.hit(410);
  let turned = false;
  for (let i = 0; i < 8 && !turned; i++) {
    const at = await g.page.evaluate((i) => { const d = dodo.g.floats('probe', 9, 256).data; return i < d[11] ? [d[12 + i * 6], d[13 + i * 6]] : null; }, i); if (!at) break;
    await g.warp(at[0] + 2.5, at[1], 5);
    for (let k = 0; k < 8 && !turned && await g.page.evaluate(() => dodo.state[0]) === 0; k++) { await g.step(30); turned = await g.asked() === 3; }
  }
  const [danger, near, beat] = await g.page.evaluate(() => { const d = dodo.g.floats('air', 8, 32).data; return [d[5], d[19], d[20]]; }); check(danger > 0.15 && near > 0.1 && beat === 0, 'which comes forward with the danger, without the drum', [danger, near, beat]);
  h = await g.heard(); check(turned && h.n === 3, 'a fight has the concerto', h); await g.page.close();

  for (const [w, h2] of [[874, 402], [667, 375]]) {
    const c = await place({ width: w, height: h2 }, true, true);
    g = await enter(c); await g.tap(5, 5); await g.shot(`${out}/music_title_${w}.jpg`); await g.hit(902); await g.shot(`${out}/music_${w}.jpg`);
    const all = []; for (let k = 0; k < 6; k++) { await g.hit(4210 + k); all.push(...await g.controls()); } const small = all.filter((q) => Math.min(q.w, q.h) < 38), off = all.filter((q) => q.x < -1 || q.y < -1 || q.x + q.w > w + 1 || q.y + q.h > h2 + 1);
    check(all.some((q) => q.id === 710) && all.some((q) => q.id === 707) && (w < 874 || !small.length) && !off.length, `every setting fits a ${w} by ${h2} phone`, { small, off });
    await g.hit(710); check((await g.set()).tunes === 1, 'a thumb can switch it'); await g.hit(1);
    await g.hit(901); await g.warp(-0.6, 3.4, 0); await g.step(20); await g.hit(2064); await g.hit(410); await g.step(5); await g.hit(2512); await g.hit(602); await g.shot(`${out}/music_help_${w}.jpg`); await g.hit(801); await g.shot(`${out}/music_credits_${w}.jpg`); await g.hit(802);
    check(!g.errors.length, 'no page errors', g.errors); await c.close();
  }

  g = await enter(await place({ width: 1280, height: 720 }, false, false)); await g.hit(902);
  check(!(await g.controls()).some((c) => c.id === 710) && await g.asked() === 0, 'without recordings there is nothing to choose');
  h = await g.heard(); check(h.n === 0 && h.sega && !g.errors.length, 'and the game plays its own', [h, g.errors]);
  await browser.close(); console.log(bad ? `music: ${bad} FAILED` : 'music: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  music: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
