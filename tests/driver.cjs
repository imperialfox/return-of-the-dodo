// Drives the built page in Chromium with its loop stopped, so a slow machine still sees every tick.
// Real keyboard, mouse, touch and storage events go through the browser; only time is stepped by hand.
const { chromium } = require('playwright');
/** How many actions have a key, as the game counts them. */
exports.ACTIONS = +/ACTIONS: u64 = (\d+)/.exec(require('fs').readFileSync(`${__dirname}/../game/app/bind.blood`, 'utf8'))[1];

exports.open = async (opts = {}) => {
  // Seed 5 has no animals near (-20, 20), where several suites leave the dodo standing. New loot or breeds change what a seed makes: if idle dodos start dying, pick another.
  const url = opts.url || `http://localhost:${process.env.PORT || 8099}/dist/index.html?still${opts.opening ? "" : "&brief"}&seed=${opts.seed || process.env.SEED || 5}`;
  const browser = opts.browser || await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = opts.ctx || await browser.newContext({ viewport: opts.size || { width: 1280, height: 720 }, deviceScaleFactor: opts.dpr || 1, hasTouch: !!opts.touch, isMobile: !!opts.touch, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(90000); // the page takes 4 s to load alone, but over 20 on a busy machine without a graphics card
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/(guns|music)\//.test(m.location().url)) errors.push(m.text()); });
  await page.goto(url.replace('?still', '?still&unrehearsed')); // tests/pace.cjs rehearses for itself
  await page.waitForFunction(() => document.body.classList.contains('ready') || document.body.classList.contains('failed'), null, { timeout: 90000 });
  if (await page.evaluate(() => document.body.classList.contains('failed'))) throw new Error('page failed: ' + await page.evaluate(() => document.getElementById('why').textContent));
  await page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); document.querySelector('canvas').style.transition = 'none'; });
  // RATE=120 draws as often as a fast screen does, so most pictures come with no tick before them.
  const fast = Math.max(1, Math.round((process.env.RATE || 60) / 60));
  const step = (n = 1, dt = 1 / 60 / fast) => page.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) window.dodo.frame(dt, false); return window.dodo.state; }, [dt === 1 / 60 / fast ? n * fast : n, dt]);
  // Without a graphics card a picture takes seconds. When nobody will look (PICTURES=few, from scripts/test.mjs), each page draws its first two, so that drawing still runs, and the rest only pass the frame.
  let drawn = 0;
  const shot = async (path) => { if (process.env.PICTURES === 'few' && ++drawn > 2) { await step(1, 1 / 60); return; } await page.evaluate(() => { const d = window.dodo; d.draw = d.realDraw; d.frame(1 / 60, false); d.r.gl.finish(); window.shotData = document.getElementById('game').toDataURL('image/jpeg', 0.88); d.draw = () => {}; }); require('fs').writeFileSync(path, Buffer.from((await page.evaluate(() => window.shotData)).split(',')[1], 'base64')); };
  const tap = async (x, y) => { await page.touchscreen.tap(x, y); await step(3); };
  const click = async (x, y, button = 'left') => { await page.mouse.move(x, y); await step(1); await page.mouse.down({ button }); await step(1); await page.mouse.up({ button }); await step(2); };
  const key = async (k, n = 2) => { await page.keyboard.down(k); await step(1); await page.keyboard.up(k); await step(n); };
  /** Which way a direction in the world runs on the screen (right, down), and so on a stick. A build from before the camera was turned says 0, 0. */
  const way = (dx, dz) => page.evaluate(([dx, dz]) => { if (!dodo.g.floats('frame', 0, 96).data[33]) dodo.frame(1 / 60, false); const d = dodo.g.floats('frame', 0, 96).data, s = d[76], c = d[77] || 1; return [dx * c - dz * s, dx * s + dz * c]; }, [dx, dz]);
  /** Walk a direction in the world with the keyboard: the two nearest of its eight ways, turn about. */
  const stride = async (dx, dz, n) => {
    const [x, y] = await way(dx, dz), KEYS = [['d'], ['d', 's'], ['s'], ['s', 'a'], ['a'], ['a', 'w'], ['w'], ['w', 'd']], at = (Math.atan2(y, x) / (Math.PI / 4) + 8) % 8, low = Math.floor(at + 1e-6), t = (at - low) * Math.PI / 4;
    const second = Math.sin(t) / (Math.sin(t) + Math.sin(Math.PI / 4 - t)); let down = [], owed = 0;
    for (let k = 0; k < n; k += 4) {
      owed += second; const now = KEYS[(low + (owed >= 0.5 ? 1 : 0)) % 8]; if (owed >= 0.5) owed--;
      for (const q of down) if (!now.includes(q)) await page.keyboard.up(q); for (const q of now) if (!down.includes(q)) await page.keyboard.down(q); down = now; await step(Math.min(4, n - k));
    }
    for (const q of down) await page.keyboard.up(q);
  };
  return { browser, ctx, page, errors, step, shot, tap, click, key, way, stride };
};

/** A page with a database like the real one. `mode`: owner, guest (every write refused) or none. Kept in localStorage, so it outlives a reload. */
exports.fake = (mode) => {
  if (mode === 'none') return;
  const all = () => JSON.parse(localStorage.getItem('db') || '{}'), put = (d) => localStorage.setItem('db', JSON.stringify(d));
  const doc = (p) => ({ set: async (v) => { window.writes = (window.writes || 0) + 1; if (mode === 'guest') throw Object.assign(new Error('no'), { code: 'invalid_argument' }); if (window.offline) throw Object.assign(new Error('away'), { code: 'unavailable' }); const t = JSON.stringify(v); if (t.length > 262144) throw new Error('too large'); put({ ...all(), [p]: JSON.parse(t) }); }, delete: async () => { const d = all(); delete d[p]; put(d); } });
  const list = (c) => Object.entries(all()).filter(([p]) => p.startsWith(c + '/')).map(([p, v]) => ({ id: p.split('/')[1], data: () => v })).sort((a, b) => (a.data().at < b.data().at ? 1 : -1));
  const db = { doc, collection: (c) => ({ orderBy: () => ({ limit: (n) => ({ get: async () => ({ docs: list(c).slice(0, n) }) }) }) }) };
  window.claude = { use: async (n) => (n === 'db' ? db : null) };
};


/** What a line of game/words/lines.txt looks like on the glass, by its name ("piano.stuck", or "note.kitchen.d5" for one of several): whatever stands in its gaps, and however it is broken into rows.
    Suites look words up by name, so that changing them breaks nothing. Several names: any of them. A group with nothing but muted lines is found nowhere. */
exports.line = (...names) => {
  const text = require('fs').readFileSync(`${__dirname}/../game/words/lines.txt`, 'utf8').split('\n'), all = [];
  for (const name of names) {
    const [who, when, code] = name.split('.'), at = text.indexOf(`[${who}.${when}]`); if (at < 0) throw new Error(`no [${who}.${when}] in game/words/lines.txt`);
    for (let i = at + 1; i < text.length && text[i].trim(); i++) { const m = /^([a-z][2-9])(?: \(([^)]*)\))?: (.*)$/.exec(text[i]); if (m && (code ? m[1] === code : !/\boff\b/.test(m[2] || ''))) all.push(m[3]); }
  }
  return new RegExp(all.map((s) => s.split(/\{\w+\}/).map((q) => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[ |]+')).join('.*?')).join('|') || '(?!)');
};

/** Whether some text has a word in it, or a line as `line` describes it. */
/** The words themselves, of something with one line and no gaps: a name, mostly. */
exports.word = (group) => { const text = require('fs').readFileSync(`${__dirname}/../game/words/lines.txt`, 'utf8'), at = text.indexOf(`\n[${group}]\n`); if (at < 0) throw new Error(`no [${group}] in game/words/lines.txt`); return /^[a-z][2-9](?: \([^)]*\))?: (.*)$/m.exec(text.slice(at))[1]; };
exports.has = (text, what) => typeof what === 'string' ? text.includes(what) : what.test(text);

/** The words on the glass, read back from the letters drawn last: [{ s, x, y, ink }], y at the foot of the line, ink as 'rrggbb'. */
exports.words = (page) => page.evaluate(() => {
  const g = dodo.g, T = g.buf('font', 1, Float32Array).view, k = g.floats('ui', 6, 65536), d = k.data, n = Math.min(k.n, d.length), G = 224, key = (u, v) => `${Math.round(u * 4096)},${Math.round(v * 4096)}`;
  if (!dodo.letters) { dodo.letters = new Map(); for (let i = 0; i < G * 5; i++) if ((i < G * 2 || i >= G * 3) && T[i * 9 + 3] > T[i * 9 + 1]) dodo.letters.set(key(T[i * 9 + 5], T[i * 9 + 6]), i); }
  const out = []; let pen = 0, base = 0, size = 0, face = -1, run = null;
  for (let q = 0; q + 15 < n; q += 16) {
    if (d[q + 12] !== 1) { run = null; continue; }
    const i = dodo.letters.get(key(d[q + 8], d[q + 9])); if (i === undefined) { run = null; continue; }
    const t = i * 9, em = d[q + 2] / (T[t + 3] - T[t + 1]), x = d[q] - T[t + 1] * em, y = d[q + 1] - T[t + 2] * em, f = Math.floor(i / G), ink = [4, 5, 6].map((c) => Math.round(d[q + c] * 255).toString(16).padStart(2, '0')).join(''), gap = (x - pen) / em, sp = T[f * G * 9];
    if (!run || f !== face || Math.abs(em - size) > 0.2 || Math.abs(y - base) > 0.3 || ink !== run.ink || gap < -0.05 || gap > sp * 1.5) { run = { s: '', x, y, ink }; out.push(run); } else if (gap > sp * 0.5) run.s += ' ';
    run.s += String.fromCharCode(32 + (i % G)); face = f; size = em; base = y; pen = x + T[t] * em;
  }
  return out;
});

/** The first D-pad button on the shortest way from one control to another, by the same rule as Ui.end in game/app/kit.blood: of two as near, the one drawn first. */
const route = (c, from, to, ids, dials) => {
  const WAYS = [[12, 0, -1], [13, 0, 1], [14, -1, 0], [15, 1, 0]]; if (!c[from]) return 13;
  const next = (at, nx, ny) => {
    const a = c[at]; let best = 1e6, go = at;
    for (const i of ids) {
      if (i === at) continue; const b = c[i], dx = b[0] + b[2] / 2 - a[0] - a[2] / 2, dy = b[1] + b[3] / 2 - a[1] - a[3] / 2, along = dx * nx + dy * ny, across = Math.abs(dx * ny) + Math.abs(dy * nx);
      const slack = (nx ? a[3] + b[3] : a[2] + b[2]) * 0.4, clear = (nx ? a[2] + b[2] : a[3] + b[3]) * 0.25; if (along <= Math.max(clear, 3)) continue;
      const d = along + Math.max(across - slack, 0) * 3; if (d < best) { best = d; go = i; }
    }
    return go;
  };
  const first = new Map([[from, 0]]), queue = [from];
  while (queue.length) { const at = queue.shift(); for (const [b, x, y] of WAYS) { if (x && dials(at)) continue; const go = next(at, x, y); if (first.has(go)) continue; first.set(go, first.get(at) || b); if (go === to) return first.get(go); queue.push(go); } }
  throw new Error(`a controller cannot reach control ${to} from ${from}`);
};

/** The groups of Settings, in their order, and what is in each. `part(id)` is the button of the group a row is in, or 0. */
exports.PARTS = [[700, 701, 702, 709, 710, 3863], [706, 3628, 3629, 3630, 3901, 3902, 3900], [705, 3411, 3850, 3416, 3413, 3414, 711], [3410, 3418, 3417, 3415, 703, 3412, 3870], [3864, 3865, 708, 704, 707, 1090, 1091, 1093, 1094], [3866, 712]];
exports.part = (id) => { const n = exports.PARTS.findIndex((p) => p.includes(id)); return n < 0 ? 0 : 4210 + n; };
/** Rows are pressed at their right end, where the arrow on is; further in one long name has the arrow back in the middle of its row.
    Sideways turns these in Settings: amounts, and one of several. */
exports.TURNS = [700, 701, 702, 703, 704, 705, 707, 709, 710, 1090, 1091, 1094, 3410, 3411, 3412, 3417, 3418, 3628, 3629, 3630, 3850, 3864, 3865, 3866, 3902];

/** Press a control by its number, the way this device would. `more` says which controls sideways turns instead of leaving, besides those in Settings. */
exports.hands = (g, how, more = () => false) => {
  const dials = (id) => more(id) || exports.TURNS.includes(id);
  const touch = how === 'touch', pad = how === 'pad';
  const controls = () => g.page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 2048), d = v.data, c = {}, order = []; for (let i = 1; i < v.n; i += 5) { c[d[i]] = Array.from(d.slice(i + 1, i + 5)); order.push(d[i]); } return { focus: d[0], c, order }; });
  const mid = (q) => [q[0] + q[2] / 2, q[1] + q[3] / 2];
  const press = async (i, n = 2) => { const set = (b) => g.page.evaluate((b) => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b === i, value: b === i ? 1 : 0 })) }]; }, b); await set(i); await g.step(2); await set(-1); await g.step(n); };
  /** In Settings, go to the group with this row, if another is open. */
  const seek = async (id) => { const { c } = await controls(), to = exports.part(id); if (!c[id] && to && c[to]) await hit(to); };
  /** Only go to a control, with a controller. */
  const reach = async (id) => hit(id, null);
  const hit = async (id, act = 0) => {
    await seek(id);
    if (!pad) { const q = (await controls()).c[id]; if (!q) throw new Error(`no control ${id} on ${await g.page.evaluate(() => dodo.state)}`); const at = exports.part(id) ? [q[0] + q[2] * 0.93, q[1] + q[3] / 2] : mid(q); return touch ? g.tap(...at) : g.click(...at); }
    for (let k = 0; k < 40; k++) {
      const { focus, c, order } = await controls(); if (!c[id]) throw new Error(`no control ${id}`);
      if (focus === id) return act === null ? undefined : press(act);
      await press(route(c, focus, id, order, dials), 1);
    }
    throw new Error(`could not steer to control ${id}`);
  };
  const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
  // Out on the island from a save, moving and shooting for longer than one stretch of the recording.
  const raid = require('fs').readFileSync(require('path').join(__dirname, 'data', 'save_v3_raid.txt'), 'utf8').trim(), body = raid.slice(raid.indexOf('{')).replace(/("me":\{[^}]*"hp":)[\d.]+/, '$199999');
  const tough = `DODO 3 ${sum(body)} ${body}`; // hard to kill, so that a long romp among the staff ends when the test says
  const setOut = async (x = -20, z = 20) => {
    await g.step(5); if (pad) await press(0); if (touch) await g.tap(5, 5);
    if (!await g.page.evaluate((t) => dodo.give(0, t), tough)) throw new Error('the save was refused'); await g.step(3);
    for (let i = 0; i < 6 && (await g.page.evaluate(() => dodo.state))[0] !== 0; i++) { const { c } = await controls(); await hit(c[900] ? 900 : 600); await g.step(3); }
    await g.page.evaluate(([x, z]) => dodo.g.x.dodo_debug_warp(dodo.g.h, x, z, 0, 60), [x, z]); await g.step(1);
  };
  /** Push a direction and fire now and then, as this device would. */
  const romp = async (n) => {
    for (let k = 0; k < n; k++) {
      if (pad) await g.page.evaluate((k) => { navigator.getGamepads = () => [{ connected: true, axes: [Math.sin(k), Math.cos(k), Math.cos(k * 2), Math.sin(k * 2)], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 7 && k % 3 === 0, value: i === 7 && k % 3 === 0 ? 1 : 0 })) }]; }, k);
      else if (touch) await g.page.evaluate((k) => { const c = document.querySelector('canvas'), f = (id, x, y) => new Touch({ identifier: id, target: c, clientX: x, clientY: y }), go = (n, l) => c.dispatchEvent(new TouchEvent(n, { changedTouches: l, touches: l, bubbles: true, cancelable: true })); if (!k) go('touchstart', [f(901, 120, 300), f(902, 700, 250)]); go('touchmove', [f(901, 120 + 50 * Math.sin(k), 300 + 50 * Math.cos(k)), f(902, 700 + 55 * Math.cos(k), 250 + 55 * Math.sin(k))]); }, k);
      else { const key = 'wdsa'[k % 4]; await g.page.mouse.move(640 + 260 * Math.sin(k), 360 + 200 * Math.cos(k)); await g.page.keyboard.down(key); if (k % 3 === 0) { await g.page.mouse.down(); await g.step(12); await g.page.mouse.up(); } await g.step(13); await g.page.keyboard.up(key); }
      if (pad || touch) await g.step(25);
    }
    if (pad) await g.page.evaluate(() => { navigator.getGamepads = () => [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; }); // put down, not unplugged: that would pause the game
    if (touch) await g.page.evaluate(() => { const c = document.querySelector('canvas'), l = [901, 902].map((i) => new Touch({ identifier: i, target: c, clientX: 5, clientY: 300 })); c.dispatchEvent(new TouchEvent('touchend', { changedTouches: l, touches: [], bubbles: true, cancelable: true })); });
    await g.step(2);
  };
  return { controls, press, hit, reach, seek, setOut, romp };
};
