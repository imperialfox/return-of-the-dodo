// Faults found in the running page, one check each, so that they stay fixed.
// node tests/faults.cjs   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  faults: ${what}${ok ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const read = (g) => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 512), d = v.data; return { x: d[0], z: d[1], hp: d[2], t: d[4], cash: d[5], open: d[6], screen: dodo.state[0], phase: dodo.state[6], pointer: dodo.state[8], text: dodo.take(0) }; });
const body = (s) => JSON.parse(s.text.slice(s.text.indexOf('{')));
const spot = (g, id) => g.page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
const hit = async (g, id) => { const p = await spot(g, id); if (!p) throw new Error(`no control ${id}`); await g.click(...p); };
const warp = async (g, x, z, t = 0) => { await g.page.evaluate(([x, z, t]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, t), [x, z, t]); await g.step(20); };
const settle = (g) => g.page.evaluate(async () => { while (dodo.store.busy) await dodo.store.busy; });
const begin = async () => { const g = await open(); await g.step(20); await hit(g, 901); await g.step(60); return g; };
const raid = async (g) => { await warp(g, -0.6, 3.4); await g.key('f', 6); await hit(g, 410); if (await spot(g, 800)) await hit(g, 800); await g.step(5); };

const cases = {
  async 'the raid waits while the title is up'() {
    let g = await begin(); await raid(g); await g.step(120);
    await g.page.evaluate(() => dodo.frame(0.001, true)); await settle(g);
    const n = await open({ ctx: g.ctx, browser: g.browser }); await n.step(5);
    const a = await read(n); await n.step(300); const b = await read(n);
    check(a.phase === 1 && a.screen === 1 && b.t === a.t, 'the raid waits while the title is up', [a.t, b.t]);
    return n;
  },
  async 'copies'() {
    const g = await begin(); const home = (await read(g)).text;
    await raid(g); await g.step(60); const out = (await read(g)).text;
    await g.page.evaluate((t) => dodo.give(0, t), home); await g.step(2); let s = await read(g);
    check(s.phase === 0 && s.screen === 0, 'a copy made at home opens at home', [s.phase, s.screen]);
    await warp(g, -5, 2.4); await g.key('f', 6); s = await read(g);
    check(s.screen === 7, 'the nest panel opens', s.screen);
    await g.page.evaluate((t) => dodo.give(0, t), out); await g.step(2); s = await read(g);
    check(s.phase === 1 && s.screen === 9, 'a copy made in a raid opens paused, not behind the nest panel', [s.phase, s.screen]);
    return g;
  },
  async 'hiding with the bag open'() {
    const g = await begin(); await raid(g); await g.step(30); await g.key('Tab'); await g.step(30); await settle(g);
    const a = await read(g); const n0 = await g.page.evaluate(() => dodo.store.n);
    await g.page.evaluate(() => dodo.frame(0.001, true)); await settle(g); await g.step(1);
    const n1 = await g.page.evaluate(() => dodo.store.n), b = await read(g);
    check(a.screen === 2 && n1 > n0 && b.screen === 9, 'hiding the page with the bag open saves and pauses', [a.screen, n0, n1, b.screen]);
    return g;
  },
  async 'a fault never reaches the save'() {
    const g = await begin(); await settle(g); const n0 = await g.page.evaluate(() => dodo.store.n);
    const n1 = await g.page.evaluate(async () => { dodo.g.broken = true; let calls = 0; const f = dodo.frame; dodo.frame = (...a) => { calls++; return f.apply(dodo, a); }; window.dispatchEvent(new Event('pagehide')); dodo.frame = f; return calls; });
    check(n1 === 0, 'a game that has stopped is never run again to save', [n0, n1]);
    return g;
  },
  async 'ctrl'() {
    const g = await begin(); const a = await read(g);
    await g.page.keyboard.down('Control'); await g.step(2); await g.page.keyboard.down('d'); await g.step(40); const b = await read(g);
    await g.page.keyboard.up('d'); await g.page.keyboard.up('Control'); await g.step(2);
    check(b.x - a.x > 0.5, 'walking works while Ctrl is held to creep', b.x - a.x);
    return g;
  },
  async 'dragging at the trader'() {
    const g = await begin(); await warp(g, 6, -1.2); await g.key('f', 6); await hit(g, 11); await g.step(2);
    const p = await spot(g, 1600); await g.page.mouse.move(...p); await g.step(1); await g.page.mouse.down(); await g.step(1);
    await g.page.mouse.move(p[0] + 60, p[1] + 5); await g.step(2); await g.page.mouse.move(5, 5); await g.step(1); await g.page.mouse.up(); await g.step(3);
    const s = await read(g); check(s.screen === 3 && s.pointer !== 3, 'a drag at the trader does not leave the hand closed', [s.screen, s.pointer]);
    return g;
  },
  async 'storage that hangs up'() {
    const g = await begin(); await settle(g);
    const r = await g.page.evaluate(async () => { const n = dodo.store.n; dodo.store.db.close(); try { await dodo.store.save(dodo.take(0)); } catch (e) { return [String(e)]; } const all = await dodo.store.saves(); return [all.length, dodo.store.n > n]; });
    check(r[1] === true, 'saving goes on after the browser drops its storage connection', r);
    return g;
  },
  async 'a click between ticks'() {
    const g = await begin(); await raid(g); await g.page.mouse.move(900, 300); await g.step(30);
    const load = async () => body(await read(g)).pro.worn[0].load; const a = await load(); let lost = 0;
    for (let i = 0; i < 6; i++) { const was = await load(); await g.page.mouse.down(); await g.page.mouse.up(); await g.step(1, 1 / 240); await g.step(9, 1 / 240); if (await load() === was) lost++; await g.step(30); }
    check(lost === 0, 'a very short click always fires on a fast screen', [a, lost]);
    return g;
  },
  async 'winding up and opening something'() {
    const g = await begin(); await raid(g); await g.page.mouse.move(900, 300); await g.step(30);
    const tins = async () => body(await read(g)).pro.pack.filter((q) => q.id === 36).reduce((a, q) => a + q.n, 0); const had = await tins();
    for (const [k, back] of [['Tab', 'Tab'], ['m', 'm'], ['Escape', 'Escape']]) { await g.page.keyboard.down('g'); await g.step(30); await g.key(k, 3); await g.page.keyboard.up('g'); await g.step(30); await g.key(back, 30); }
    const now = await tins(); check(had > 0 && now === had, 'opening the bag, map or menu puts a raised tin away instead of throwing it', [had, now]);
    return g;
  },
  async 'a throw between ticks'() {
    const g = await begin(); await raid(g); await g.page.mouse.move(900, 300); await g.step(30);
    const tins = async () => body(await read(g)).pro.pack.filter((q) => q.id === 36).reduce((a, q) => a + q.n, 0); const had = await tins();
    await g.step(1); await g.page.keyboard.down('g'); await g.page.keyboard.up('g'); await g.step(12, 1 / 240); await g.step(40);
    const now = await tins(); check(now === had - 1, 'a very short tap still throws on a fast screen', [had, now]);
    return g;
  },
  async 'arrows'() {
    // An arrow is heavier at its blunt end, so its middle lies on the far side of the spot from where it points.
    const lean = async (g, at, r, light) => { await g.shot('/tmp/arrow.jpg'); return g.page.evaluate(async ([at, r, light]) => {
      const i = new Image(); i.src = window.shotData; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
      const x = c.getContext('2d'); x.drawImage(i, 0, 0); const k = i.width / innerWidth, n = Math.ceil(r * k), d = x.getImageData(at[0] * k - n, at[1] * k - n, 2 * n, 2 * n).data; let q = 0, sx = 0, sy = 0;
      for (let b = 0; b < 2 * n; b++) for (let a = 0; a < 2 * n; a++) { const p = (b * 2 * n + a) * 4; if (Math.hypot(a - n, b - n) < n && d[p] > 200 && d[p + 1] > 130 && (light ? d[p + 2] > 170 : d[p + 2] < 110)) { q++; sx += a - n + 0.5; sy += b - n + 0.5; } }
      return [q, sx / q / k, sy / q / k]; }, [at, r, light]); };
    let g = await begin(); await raid(g); await warp(g, -20, 20);
    const [mx, my] = await g.way(-20, 20), face = async (x) => { await g.page.mouse.move(x, 360); await g.step(60); await g.key('m'); await g.step(3); const v = await lean(g, [977.8 + mx * 550.4 / 150, 341.8 + my * 550.4 / 150], 11, false); await g.key('m'); await g.step(3); return v; };
    const right = await face(1000), left = await face(200);
    check(right[0] > 40 && right[1] < -0.6 && left[1] > 0.6, 'the arrow on the map points the way the dodo faces', [right, left]);
    await g.browser.close();
    g = await open({ touch: true, dpr: 2, size: { width: 700, height: 402 } }); await g.step(20); await g.tap(...await spot(g, 901)); await g.step(60); await warp(g, -6.6, -3.1); await g.tap(...await spot(g, 2064)); await g.step(5);
    const down = await lean(g, await spot(g, 21).then((p) => [p[0], p[1] + 5]), 9, true); await g.tap(...await spot(g, 21)); await g.step(30);
    // The first square on show is no longer the stash's first, and the pockets beside it must not send it back.
    check(!await spot(g, 1600) && !!await spot(g, 20), 'the stash stays where it was scrolled to'); if (!await spot(g, 20)) return g;
    const up = await lean(g, await spot(g, 20).then((p) => [p[0], p[1] + 5]), 9, true);
    check(down[0] > 40 && down[2] < -0.5 && up[2] > 0.5, 'the arrows that scroll the stash point the way they scroll', [down, up]);
    return g;
  },
  async 'clearing the test room'() {
    const g = await open(); await g.step(20); await hit(g, 906); await g.step(5);
    await g.key('Tab'); await hit(g, 1000); await hit(g, 32); await g.key('Tab'); await g.step(5);
    await g.key('m'); await hit(g, 3120);
    // On a fast screen a picture is drawn before the next tick has looked round for what is in reach.
    await g.page.keyboard.down('m'); await g.step(1, 1 / 1000); await g.page.keyboard.up('m'); await g.step(3, 1 / 1000); await g.step(20);
    const s = await read(g); check(s.screen === 0 && s.phase === 1, 'clearing the test room beside something dropped does no harm', [s.screen, s.phase]);
    return g;
  },
  async 'going out on a fast screen'() {
    const g = await begin(), slow = g.step; await warp(g, -0.6, 3.4); await g.key('f', 6);
    // 240 pictures a second: most are drawn with no tick before them.
    const tap = async (id) => { const p = await spot(g, id); await g.page.mouse.move(...p); await slow(1, 1 / 1000); await g.page.mouse.down(); await slow(1, 1 / 1000); await g.page.mouse.up(); await slow(6, 1 / 1000); };
    await tap(410); if (await spot(g, 800)) await tap(800); await slow(60, 1 / 240);
    const s = await read(g); check(s.phase === 1 && s.screen === 0, 'the hatch opens on a fast screen', [s.phase, s.screen]);
    return g;
  },
  async 'damaged settings'() {
    const g = await open(); await g.step(20);
    const got = await g.page.evaluate(() => { dodo.give(1, dodo.take(1).replace(/"quality":\d+/, '"quality":9').replace(/"guns":\d+/, '"guns":9').replace(/"tunes":\d+/, '"tunes":9').replace(/"size":[\d.]+/, '"size":50.5').replace(/"music":[\d.]+/, '"music":0.25')); return JSON.parse(dodo.take(1)); });
    await g.step(3); await hit(g, 902); await g.step(3); const s = await read(g);
    check(s.screen === 10 && got.quality === 0 && got.guns === 0 && got.tunes === 0 && got.size === 1 && got.music === 0.25, 'settings with impossible choices are put right and still open', [s.screen, got.quality, got.guns, got.size, got.music]);
    return g;
  },
  async 'chosen buttons'() {
    const g = await begin(); await raid(g); await warp(g, -20, 20);
    const pads = async (...b) => { await g.page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, b); };
    const put = (row, k) => g.page.evaluate(([row, k]) => { const s = JSON.parse(dodo.take(1)), b = [6, 7, 10, 1, 11, 4, 2, 3, 12, 14, 5, 15, 0, 8, 13], o = b[row], j = b.indexOf(k); b[row] = k; b[j] = o; dodo.give(1, dodo.take(1).replace(/"buttons":\[[^\]]*\]/, `"buttons":[${b}]`)); return s; }, [row, k]);
    const now = async () => { const p = body(await read(g)).pro; return [p.worn[0].load, p.pack.filter((q) => q.id === 36).reduce((a, q) => a + q.n, 0)]; };
    const had = await now();
    await put(1, 0); await pads(9); await g.step(2); await pads(); await g.step(2);
    const shut = await read(g); await pads(0); await g.step(15); await pads(); await g.step(5); const shot = await now(), after = await read(g);
    check(shut.screen === 9 && after.screen === 0 && shot[0] === had[0], 'with Fire on A, choosing Carry on does not fire', [shut.screen, after.screen, had, shot]);
    await pads(0); await g.step(5); await pads(); await g.step(5); const fired = await now(); check(fired[0] < had[0], 'and the next press does', [had, fired]);
    await put(10, 1); await pads(8); await g.step(2); await pads(); await g.step(2); await pads(1); await g.step(15); await pads(); await g.step(40);
    const kept = await now(), last = await read(g); check(last.screen === 0 && kept[1] === had[1], 'with Throw on B, closing the pockets does not throw', [last.screen, had, kept]);
    return g;
  },
  async 'changing hands while a row waits'() {
    const g = await begin(); await g.key('Escape'); await hit(g, 601); await hit(g, 708); await hit(g, 1114);
    const pads = async (...b) => { await g.page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, b); await g.step(3); };
    const a = await read(g); await pads(13); await pads(); await pads(1); await pads(); const b = await read(g);
    check(a.screen === 14 && b.screen === 10, 'picking up a controller while a key is awaited does not lock its buttons out', [a.screen, b.screen]);
    return g;
  },
  async 'the keyboard in another page'() {
    // The playable page shows the game in a frame. Keys go to the page outside until the game is clicked.
    const http = require('http'), { chromium } = require('playwright');
    const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<body style="margin:0"><textarea style="display:block;height:40px"></textarea><iframe src="http://127.0.0.1:8099/dist/index.html?still&brief&seed=5" sandbox="allow-scripts allow-same-origin" style="width:1200px;height:600px;border:0"></iframe>'); });
    await new Promise((r) => srv.listen(0, r));
    const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage(), errors = [];
    await page.goto(`http://localhost:${srv.address().port}/`);
    const f = page.frames()[1]; await f.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 });
    await f.evaluate(() => document.querySelector('#load').remove());
    const held = () => f.evaluate(() => dodo.input.held[0]), got = [];
    for (let i = 0; i < 2; i++) { await page.mouse.click(30, 15); await page.mouse.click(600, 400); await page.keyboard.down('w'); got.push(await held()); await page.keyboard.up('w'); }
    check(got.every((k) => k === 1 << 22), 'a click in the game brings the keys back to it', got);
    srv.close(); return { browser, errors };
  },
  async 'a release nobody told us about'() {
    const g = await begin(); await g.page.mouse.move(600, 300); await g.page.mouse.down();
    await g.page.evaluate(() => window.dispatchEvent(new MouseEvent('mousemove', { clientX: 610, clientY: 300, buttons: 0 })));
    const down = await g.page.evaluate(() => dodo.input.mouse); check(down === 0, 'a mouse button let go elsewhere does not stay down', down); await g.page.mouse.up();
    return g;
  },
  async 'a controller lying about'() {
    const g = await begin();
    const pad = (x, ...b) => g.page.evaluate(([x, b]) => { navigator.getGamepads = () => [{ connected: true, axes: [x, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [x, b]);
    const device = async () => (await g.step(3))[3];
    await pad(-0.4); await g.step(3); const a = await read(g);
    await g.page.keyboard.down('d'); await g.step(40); const with_keys = await device(), b = await read(g); await g.page.keyboard.up('d');
    check(with_keys === 0 && b.x > a.x + 0.5, 'a stick that never centres does not take the keys away', [with_keys, a.x, b.x]);
    await pad(-0.42); let d = await device(); check(d === 0, 'nor when it trembles', d);
    await pad(-1); d = await device(); check(d === 1, 'but really moving it does change hands', d);
    await pad(0); await g.key('d'); await pad(0, 0); d = await device(); check(d === 1, 'and so does a button', d);
    return g;
  },
  async 'a key held while the game was left'() {
    const g = await begin(); await g.page.keyboard.down('w'); await g.step(2);
    await g.page.evaluate(() => window.dispatchEvent(new Event('blur'))); const off = await g.page.evaluate(() => dodo.input.held[0]);
    // A key still down goes on repeating once the keys come here again.
    await g.page.keyboard.down('w'); const [on, hits] = await g.page.evaluate(() => [dodo.input.held[0], dodo.input.hits[0]]); await g.page.keyboard.up('w');
    const up = await g.page.evaluate(() => dodo.input.held[0]);
    check(off === 0 && on === 1 << 22 && hits === 0 && up === 0, 'a key that never came up works again, without a new press', [off, on, hits, up]);
    return g;
  },
  async 'two controllers and a sleeping one'() {
    const g = await begin();
    const pads = (...all) => g.page.evaluate((all) => { navigator.getGamepads = () => all.map((p) => p && { connected: true, axes: [p[0], 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === p[1], value: i === p[1] ? 1 : 0 })) }); }, all);
    await pads([0], [0]); await g.step(3); const a = await read(g);
    await pads([0], [1]); await g.step(40); const b = await read(g);
    check(b.x > a.x + 0.5, 'the controller being used is heard, though another is listed before it', [a.x, b.x]);
    await pads([0], [0]); await g.step(3); await raid(g); await pads([0], [0.9]); await g.step(20); const c = await read(g);
    await pads(null, null); await g.step(30); const d = await read(g); await g.step(60); const e = await read(g);
    check(c.phase === 1 && c.screen !== d.screen && d.t === e.t, 'the raid waits when the controller drops out', [c.phase, c.screen, d.screen, d.t, e.t]);
    await pads(null, null, [0]); await g.step(3); await pads(null, null, [0, 1]); await g.step(2); await pads(null, null, [0]); await g.step(3); await pads(null, null, [-1]); await g.step(30); const f = await read(g);
    check(f.screen === c.screen && Math.abs(f.x - e.x) > 0.3, 'and goes on when it comes back in another place', [f.screen, e.x, f.x]);
    return g;
  },
  async 'a worn stick after the pockets'() {
    // It rests a little off centre, just past the smallest dead zone, and so never comes back to nothing.
    const g = await begin(); await g.page.evaluate(() => { const d = JSON.parse(dodo.take(1)); d.zone = 0; dodo.give(1, JSON.stringify(d)); }); await raid(g); await g.step(60);
    const pad = (x, b = -1) => g.page.evaluate(([x, b]) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, x, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === b, value: i === b ? 1 : 0 })) }]; }, [x, b]);
    const yaw = async () => body(await read(g)).raid[0].me.yaw, press = async (b) => { await pad(0.12, b); await g.step(3); await pad(0.12); await g.step(5); };
    await pad(0.12); await g.step(20); await press(8); const open = (await read(g)).screen; await press(1); const shut = (await read(g)).screen;
    await pad(-1); await g.step(60); const left = await yaw(); await pad(1); await g.step(60); const right = await yaw();
    check(open === 2 && shut === 0 && Math.cos(left - right) < -0.5, 'aiming comes back when the pockets are shut, with a stick that never quite centres', [open, shut, left, right]);
    return g;
  },
  async 'meeting others'() {
    const g = await open(); await g.step(3);
    const r = await g.page.evaluate(async () => {
      const { Post } = await import('./post.js'), nap = () => new Promise((r) => setTimeout(r, 30)), wall = {}, out = {};
      // Packing and unpacking a dodo takes as long as the machine needs, so wait for it to be done, not for a time.
      const until = async (done) => { for (let i = 0; i < 200 && !done(); i++) await nap(); };
      const join = (id) => {
        const q = { id, seen: null, up: false, turn: 0 };
        q.g = { shared: () => (q.up ? { next: [q.turn, 0] } : null), news: () => null, heard() {}, left() {} };
        q.post = new Post({ onPeers: (fn) => { q.see = fn; }, presence: async (p) => { wall[id] = JSON.parse(JSON.stringify(p)); } }, { g: q.g, name: () => id, profile: () => '{}', pvp: () => 1, here: () => [0, 0, 0, 0, 0, 0, 0, 0, 0], show: (l) => { q.seen = l; }, begin: () => (q.up = true) }, 'x');
        return q;
      };
      const all = ['a', 'b', 'c'].map(join), look = () => all.forEach((q) => q.see({ peers: all.map((o) => ({ peer: o.id, kind: 'viewer', sameTab: o === q, presence: wall[o.id] ?? {} })) }));
      look(); for (const q of all) { await q.post.open(); await nap(); look(); }
      out.seen = all.map((q) => [q.seen.me, q.seen.state, q.seen.seats.length]);
      // The first two go, come home at the same moment, and the first looks for company again at once.
      const [a, b] = all; a.post.go(); await nap(); look(); await until(() => a.up && b.up); out.began = [a.up, b.up];
      let t = performance.now(); const pass = (ms) => { for (const end = t + ms; t < end; t += 60) { a.post.tick(t); b.post.tick(t); } look(); };
      pass(300); a.up = b.up = false; pass(120); a.seen = null; await a.post.open(); await nap(); pass(9000); await until(() => a.post.note?.p); pass(120);
      out.again = [!!wall.a.note?.p, a.seen?.state, a.post.raid === null];
      // Closing the panel before the dodo is packed.
      const p = all[2].post; p.close(); const slow = p.open(); p.close(); await slow; await nap(); out.gone = p.note === null;
      return out;
    });
    check(r.seen[0][0] === 0 && r.seen[1][0] === 1 && r.seen[2][0] > 1 && r.seen[2][1] === 5, 'a third player is told there is no room, not that they are in charge', r.seen);
    check(r.began[0] && r.began[1] && r.again[0] && r.again[1] === 1 && r.again[2], 'looking for company again right after coming home works', [r.began, r.again]);
    check(r.gone, 'closing the panel at once leaves nobody waiting', r.gone);
    await g.page.evaluate(() => { dodo.input.linked = true; }); await g.step(2); await hit(g, 908); await g.step(2);
    await g.page.evaluate(() => dodo.give(3, JSON.stringify({ state: 4, me: 9, seats: [{ name: 'One' }, { name: 'Two' }] }))); await g.step(3);
    check((await read(g)).screen === 17 && await hit(g, 1200).then(() => g.page.evaluate(() => !(dodo.state[1] & 128)), () => true), 'and cannot set out for the others');
    await g.shot('/tmp/full.jpg');
    return g;
  },
  async 'a controller left on the table'() {
    const g = await begin(); await raid(g);
    const felt = await g.page.evaluate(() => {
      window.felt = 0; const act = { playEffect: () => { window.felt++; return Promise.resolve('complete'); } };
      navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], vibrationActuator: act, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }];
      return dodo.state[3];
    });
    check(felt === 0, 'the mouse is in use', felt);
    await g.page.mouse.move(900, 300); await g.step(20);
    const gun = () => g.page.evaluate(() => dodo.take(0).match(/"worn":\[\{[^}]*"load":(\d+)/)[1]);
    const was = await gun();
    await g.page.mouse.down(); await g.step(6); await g.page.mouse.up(); await g.step(20);
    const [now, shakes] = [await gun(), await g.page.evaluate(() => window.felt)];
    check(now !== was && shakes === 0, 'does not shake when the mouse fires', [was, now, shakes]);
    return g;
  },
  async 'losing the graphics card'() {
    const g = await begin();
    await g.page.evaluate(() => { const x = dodo.r.gl.getExtension('WEBGL_lose_context'); window.x = x; x.loseContext(); });
    await g.page.waitForFunction(() => dodo.lost === true, null, { timeout: 5000 });
    await g.page.evaluate(() => window.x.restoreContext());
    await g.page.waitForFunction(() => dodo.lost === false, null, { timeout: 90000 });
    await g.step(5); await g.shot('/tmp/restored.jpg');
    const e = await g.page.evaluate(() => dodo.r.gl.getError()); check(e === 0, 'the picture comes back after the graphics card is lost', e);
    return g;
  },
};
(async () => {
  const only = process.argv[2];
  // A name that fits no case would check nothing and still end well.
  if (only && !Object.keys(cases).some((n) => n.includes(only))) { console.log(`faults: no case is called ${only}. FAILED`); process.exit(1); }
  for (const [name, f] of Object.entries(cases)) {
    if (only && !name.includes(only)) continue;
    try { const g = await f(); check(g.errors.length === 0, `${name}: no page errors`, g.errors); await g.browser.close(); } catch (e) { check(false, name, String(e.stack || e)); }
  }
  console.log(bad ? `faults: ${bad} FAILED` : 'faults: all passed'); process.exit(bad ? 1 : 0);
})();
