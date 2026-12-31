// Recorded or home-made gunfire: the default, the switch, what is remembered, and a copy of the game without recordings.
// node tests/guns.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
// The recordings are not in the repository, so the page is handed a made-up one for each gun.
const { chromium } = require('playwright');
const { open, part } = require('./driver.cjs');
const out = process.argv[2] || '/tmp';
let bad = 0;
const check = (ok, name, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  guns: ${name}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };

// 50 ms of silence, then a short fading tone.
const wav = (() => {
  const r = 22050, n = r * 0.3, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(r, 24); b.writeUInt32LE(r * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = Math.round(r * 0.05); i < n; i++) b.writeInt16LE(Math.round(20000 * Math.cos(i * 0.2) * (1 - i / n)), 44 + i * 2);
  return b;
})();

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const place = async (size, touch, have) => {
    const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
    await ctx.route('**/guns/*.mp3', (r) => have ? r.fulfill({ body: wav, contentType: 'audio/mpeg' }) : r.fulfill({ status: 404, body: '' }));
    return ctx;
  };
  const enter = async (ctx) => {
    const g = await open({ browser, ctx }), { page } = g;
    // Count what is played, and let sound run without waiting for a speaker.
    await page.evaluate(async () => {
      const s = dodo.sound; window.heard = { tape: 0, made: 0 };
      const tape = s.tape, shot = s.shot;
      s.tape = function (...a) { heard.tape++; return tape.apply(this, a); };
      s.shot = function (...a) { const n = heard.tape; shot.apply(this, a); if (heard.tape === n) heard.made++; };
      Object.defineProperty(s.c, 'state', { value: 'running' });
      await new Promise((r) => setTimeout(r, 300));
    });
    await g.step(5);
    g.controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = Array.from(v.data.slice(0, v.n)), c = []; for (let i = 1; i < d.length; i += 5) c.push({ id: d[i], x: d[i + 1], y: d[i + 2], w: d[i + 3], h: d[i + 4] }); return c; });
    /** In Settings, the group with this row in it first. */
    g.seek = async (id) => { if (!(await g.controls()).some((q) => q.id === id) && (await g.controls()).some((q) => q.id === part(id))) await g.hit(part(id)); };
    g.hit = async (id) => { if (part(id)) await g.seek(id); const c = (await g.controls()).find((q) => q.id === id); if (!c) throw new Error(`no control ${id}`); const x = c.x + c.w / 2, y = c.y + c.h / 2; if (ctx.touch) await g.tap(x, y); else await g.click(x, y); await g.step(4); };
    g.heard = () => page.evaluate(() => { const h = window.heard; window.heard = { tape: 0, made: 0 }; return h; });
    g.set = () => page.evaluate(() => JSON.parse(dodo.take(1)));
    return g;
  };

  const ctx = await place({ width: 1280, height: 720 }, false, true);
  let g = await enter(ctx);
  check((await g.set()).guns === 0, 'recordings are the default');
  const from = await g.page.evaluate(() => dodo.sound.tapes.slice(1).map((t) => t.from));
  check(from.length === 6 && from.every((t) => t > 0.04 && t < 0.055), 'the silence before each shot is skipped', from);
  await g.hit(902); await g.shot(`${out}/guns_desk.jpg`);
  check((await g.controls()).some((c) => c.id === 709), 'Settings offers the choice');
  await g.heard(); await g.hit(709);
  let h = await g.heard(); check(h.made === 1 && !h.tape, 'switching plays one made by the game', h);
  await g.shot(`${out}/guns_desk_made.jpg`);
  await g.hit(709); h = await g.heard(); check(h.tape === 1 && !h.made, 'switching back plays a recording', h);
  await g.hit(709); await g.hit(1); await g.heard();
  // Real shots on the island, both ways.
  await g.hit(901); await g.page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -0.6, 3.4, 0, 0)); await g.step(20); await g.key('f', 6); await g.hit(410);
  await g.page.mouse.move(800, 300); await g.step(60); await g.heard();
  const fire = async () => { for (let i = 0; i < 3; i++) { await g.page.mouse.down(); await g.step(3); await g.page.mouse.up(); await g.step(25); } return g.heard(); };
  h = await fire(); check(h.made >= 3 && !h.tape, 'shots in a raid are made by the game when chosen', h);
  await g.key('Escape', 5); await g.hit(601); await g.hit(709); await g.hit(1); await g.hit(600); await g.step(5); await g.heard();
  h = await fire(); check(h.tape >= 3 && !h.made, 'and recorded when switched back mid-raid', h);
  await g.key('Escape', 5); await g.hit(601); await g.hit(709); await g.hit(1); await g.page.waitForTimeout(300);
  check(!g.errors.length, 'no page errors', g.errors); await g.page.close();
  g = await enter(ctx); check((await g.set()).guns === 1, 'the choice is remembered');
  // Settings as stored before this choice, and before keys could be chosen.
  for (const [name, cut] of [['before this choice', ['guns']], ['before keys could be chosen', ['guns', 'keys', 'buttons']]]) {
    const s = await g.page.evaluate((cut) => { const d = JSON.parse(dodo.take(1)); d.music = 0.25; d.lefty = true; for (const k of cut) delete d[k]; dodo.give(1, JSON.stringify(d)); return JSON.parse(dodo.take(1)); }, cut);
    check(s.guns === 0 && s.music === 0.25 && s.lefty === true && s.keys.length > 10, `settings from ${name} keep everything else`, s);
  }
  await g.page.close();

  for (const [w, h2] of [[874, 402], [667, 375]]) {
    const c = await place({ width: w, height: h2 }, true, true); c.touch = true;
    g = await enter(c); await g.tap(5, 5); await g.hit(902); await g.shot(`${out}/guns_${w}.jpg`);
    const all = []; for (let k = 0; k < 6; k++) { await g.hit(4210 + k); all.push(...await g.controls()); } const small = all.filter((q) => Math.min(q.w, q.h) < 38), off = all.filter((q) => q.x < -1 || q.y < -1 || q.x + q.w > w + 1 || q.y + q.h > h2 + 1);
    check(all.some((q) => q.id === 709) && all.some((q) => q.id === 707) && (w < 874 || !small.length) && !off.length, `every setting fits a ${w} by ${h2} phone`, { small, off });
    await g.hit(709); check((await g.set()).guns === 1, 'a thumb can switch it'); await c.close();
  }

  // One recording missing: that gun is made by the game, and the others keep theirs.
  const some = await place({ width: 1280, height: 720 }, false, true);
  await some.route('**/guns/revolver.mp3', (r) => r.fulfill({ status: 404, body: '' }));
  for (const [c, name, want] of [[ctx, 'the revolver has its recording', [1, 0]], [some, 'without its file the revolver is made by the game', [0, 1]]]) {
    g = await enter(c); await g.page.evaluate(() => { dodo.sound.taped = true; dodo.sound.play(0, 1, 0, 6, 0); }); h = await g.heard();
    check(h.tape === want[0] && h.made === want[1], name, h);
    await g.page.evaluate(() => { dodo.sound.taped = true; dodo.sound.play(0, 1, 0, 1, 0); }); h = await g.heard(); check(h.tape === 1, 'and the pistol keeps its own', h);
    await g.page.close();
  }

  g = await enter(await place({ width: 1280, height: 720 }, false, false)); await g.hit(902);
  check(!(await g.controls()).some((c) => c.id === 709), 'without recordings there is nothing to choose');
  await g.page.evaluate(() => dodo.sound.play(0, 1, 0, 1, 0)); h = await g.heard(); check(h.made === 1 && !h.tape, 'and the game makes its own', h);
  check(!g.errors.length, 'and no page errors', g.errors);
  await browser.close(); console.log(bad ? `guns: ${bad} FAILED` : 'guns: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  guns: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
