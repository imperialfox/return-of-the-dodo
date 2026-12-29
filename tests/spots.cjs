// Before and after pictures. Photographs the same spots in an older version of the game and in this one, and says which differ.
// node tests/spots.cjs <older commit> [--expect "highlands, screen hatch"] [--only prefix] [--new commit] [--all] [--out folder]
// --all keeps a picture of every spot, not only of those that differ.
// --expect names what was meant to change, by the start of a spot's name; "all" means everything. A spot that changed without being named
// is a failure. Look at the pictures: each one shows before, after, and boxes round what moved. Needs nothing running; it builds and serves both.
const { execFileSync, spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const { open } = require('./driver.cjs');
const root = path.join(__dirname, '..'), args = process.argv.slice(2).filter((a) => a !== '--all'), all = process.argv.includes('--all'), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const list = (s) => s.split(',').map((q) => q.trim().toLowerCase()).filter(Boolean);
const expect = list(opt('expect', '')), only = list(opt('only', '')), newer = opt('new', ''), out = path.resolve(opt('out', path.join(root, 'tests/out/spots'))), older = args[0];
if (!older) { console.log('Say which commit to compare with, such as the one on the playable page.'); process.exit(2); }
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const data = (n) => fs.readFileSync(path.join(__dirname, 'data', n), 'utf8').trim();
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };

// Trips come from stored saves with nobody about, so new enemies, loot and dice move nothing. Every spot loads its own.
const resave = (t, ...edits) => { let b = t.slice(t.indexOf('{')); for (const [a, c] of edits) b = b.replace(a, c); return `DODO ${t.split(' ')[1]} ${sum(b)} ${b}`; };
const EMPTY = [[/"mobs":\[.*\],"caches"/, '"mobs":[],"caches"'], [/"breed":\d+/g, '"breed":0']];
const ONE = (k) => `"mobs":[{"kind":${k},"x":0.0,"z":39.4,"px":0.0,"pz":39.4,"yaw":0.8,"hp":60.0,"mood":"Idle","t":0.0,"notice":0.0,"lx":0.0,"lz":39.4,"hx":0.0,"hz":39.4,"hr":1.0,"gx":0.0,"gz":39.4,"going":false,"path":[],"step":0,"think":5.0,"repath":0.0,"sees":false,"held":0.0,"cool":5.0,"burst":0,"load":9,"reload":0.0,"aim":0.0,"side":1.0,"post":0,"flinch":0.0,"flash":0.0,"walked":0.0,"speed":0.0,"shown":0.0,"fall":0.0,"hop":0.0}],"caches"`;
const trip = (file, day, doors, foe = -1) => resave(data(file), ...EMPTY, ...(foe < 0 ? [] : [['"mobs":[],"caches"', ONE(foe)]]), [/"raids":\d+/, `"raids":${day}`], ...(doors ? [[/"doors":\d+/, '"doors":7']] : []));
const HOME = data('save_v3_home.txt'), COAST = 'save_v3_raid.txt', HIGH = 'save_v4_highlands.txt';
/** A place out of doors: name, x, z, then the hour, the clock, the day (which sets the weather), and open doors. */
const place = (file, name, x, z, { hour = 0, t = 20, day = 1, doors = false } = {}) => ({ name, world: true, load: trip(file, day, doors), go: async (h) => { await h.warp(x, z, hour, t); await h.step(45); } });
const screen = (name, load, go, phone) => [{ name: `screen ${name}`, load, go }, ...(phone ? [{ name: `phone ${name}`, load, go, phone: true }] : [])];
// Somebody who has come home often: everything for sale, and every errand on the board.
const LATE = resave(HOME, [/"escapes":\d+/, '"escapes":9'], [/"cash":\d+/, '"cash":4321'], [/"errands":\[.*?\]/, `"errands":[${Array(14).fill(0).map((_, i) => `{"open":true,"done":${i > 3},"n":1}`).join()}]`]);
const RAID = trip(COAST, 1), UP = trip(HIGH, 1);
const at = (x, z, then = () => {}) => async (h) => { await h.warp(x, z); await h.step(20); await h.act(); await then(h); };
const FOES = ['clerk', 'auditor', 'macaque', 'bailiff', 'factor', 'chief bailiff', 'tracker', 'cartographer', 'temp'];
const SPOTS = [
  // The title comes first: a save read later goes straight on with the game.
  ...screen('title', '', async () => {}, true),
  ...[['beach', -37, 43.6], ['village', 0, 36], ['village house', -10, 29], ['village shop', 13, 45], ['village boats', -30, 48], ['checkpoint', 0, 0], ['checkpoint hut', 7.6, -5], ['depot yard', -28, -27], ['depot inside', -30, -38],
    ['mill yard', 32, -25], ['mill inside', 28, -38], ['mill office', 39, -44], ['chimney', 48, -35], ['overseer house', 46, 19], ['overseer garden', 40, 27], ['cane', -20, 20], ['jetty', -54, -14.2], ['culvert', 53, -3], ['smuggler', 5, -52], ['cliffs', 56, -30]].map((q) => place(COAST, `coast ${q[0]}`, q[1], q[2])),
  ...[['shed', 23, 33.2], ['pay office', -17, -40.8], ['museum', 47, 10.2]].map((q) => place(COAST, `coast ${q[0]} shut`, q[1], q[2])),
  ...[['shed', 23.5, 30.4], ['pay office', -17, -43.4], ['museum', 47, 7.6]].map((q) => place(COAST, `coast ${q[0]} open`, q[1], q[2], { doors: true })),
  ...[['rain', { day: 2, t: 60 }], ['mist', { day: 3 }], ['wind', { day: 5 }], ['afternoon', { hour: 1 }], ['dusk', { hour: 2 }], ['cyclone', { t: 800 }]].map(([n, o]) => place(COAST, `weather ${n}`, 0, 36, o)),
  ...[['start', -26, 50], ['sawmill yard', -40, 2.6], ['sawmill inside', -36, -4], ['bunkhouse', -42, 19.5], ['hermit hut', -45, 45], ['nesting ground', -41, -42], ['stone house', -43, -46], ['signal station', 39, -41], ['signal office', 46, -45], ['signal yard', 40, -35],
    ['tea house', 40, 19.6], ['tea bedroom', 46, 19], ['drying shed', 42, 36], ['lake', 5, -30], ['bridge', 6.2, 4], ['north bridge', 7, -17], ['ford', -13, 38], ['falls', -5, 54], ['log hoist', -54.6, -19], ['goat track', 53, 6], ['tea porter', 14, -52], ['cane', 15, 23], ['forest', 26, -2]].map((q) => place(HIGH, `highlands ${q[0]}`, q[1], q[2])),
  place(HIGH, 'highlands cloud', -26, 50, { t: 75 }), place(HIGH, 'highlands cyclone', -26, 50, { t: 800 }),
  ...[['trader', 5, 1], ['stash', -5, -2], ['bed', -4, 2.6]].map(([n, x, z]) => ({ name: `nest ${n}`, world: true, load: HOME, go: async (h) => { await h.warp(x, z); await h.step(45); } })),
  { name: 'dodo', world: true, whole: true, load: RAID, go: async (h) => { await h.warp(-37, 43.6); await h.step(45); } },
  ...screen('trader', HOME, at(6, -0.9), true), ...screen('selling', HOME, at(6, -0.9, (h) => h.hit(11)), true), ...screen('stash', HOME, at(-6.6, -3.1), true), ...screen('errands', HOME, at(1.4, -3.4), true),
  ...screen('workbench', HOME, at(-1.6, -3.2), true), ...screen('improve', HOME, at(-1.6, -3.2, (h) => h.hit(11)), true), ...screen('while out', HOME, at(-1.6, -3.2, (h) => h.hit(12)), true), ...screen('nest', HOME, at(-5, 1.4)), ...screen('hatch', HOME, at(-0.6, 3.4), true),
  ...screen('ship', HOME, at(6.2, 2.0), true), ...screen('late trader', LATE, at(6, -0.9), true), { name: 'phone late gear', load: LATE, go: at(6, -0.9, (h) => h.hit(12)), phone: true }, ...screen('late errands', LATE, at(1.4, -3.4), true), ...screen('small jobs', LATE, at(1.4, -3.4, (h) => h.hit(11)), true),
  ...screen('trip', RAID, async (h) => { await h.warp(-37, 43.6); await h.step(30); }, true),
  ...screen('pockets', RAID, async (h) => { await h.step(20); await h.menu('bag'); }, true),
  ...screen('coast map', RAID, async (h) => { await h.step(20); await h.menu('map'); }, true), ...screen('highlands map', UP, async (h) => { await h.step(20); await h.menu('map'); }, true),
  ...screen('pause', RAID, async (h) => { await h.step(20); await h.menu('pause'); }, true),
  ...screen('settings', RAID, async (h) => { await h.step(20); await h.menu('pause'); await h.hit(601); }, true),
  ...screen('help', RAID, async (h) => { await h.step(20); await h.menu('pause'); await h.hit(602); }, true),
  ...screen('wiki', RAID, async (h) => { await h.step(20); await h.menu('pause'); await h.hit(608); }, true),
  ...screen('log', RAID, async (h) => { await h.step(20); await h.menu('pause'); await h.hit(3847); }, true),
  ...screen('last page', RAID, async (h) => { await h.step(20); await h.menu('pause'); await h.hit(604); await h.hit(604); await h.step(240); }, true),
  ...screen('items', RAID, async (h) => { await h.step(20); await h.menu('pause'); await h.hit(606); await h.step(10); await h.menu('map'); }),
  // One of each, side on, in front of the dodo and too new to have noticed. A kind this version has never heard of is refused with its save.
  ...FOES.map((n, k) => ({ name: `enemy ${n}`, world: true, whole: true, load: trip(COAST, 1, false, k), go: async (h) => { await h.look(640, 560); await h.warp(0, 36); await h.step(24); } })),
  // Last, because the camera is still drawing back from it when the next one is taken.
  ...screen('looking-glass', HOME, at(-7.6, -2.6), true),
].filter((s) => !only.length || only.some((o) => s.name.startsWith(o)));

/** Photograph every spot in one version. A spot this version does not have is left out. */
async function visit(url) {
  const got = {}, why = {}, errors = [];
  for (const phone of [false, true]) {
    const spots = SPOTS.filter((s) => !!s.phone === phone); if (!spots.length) continue;
    const g = await open({ url, ...(phone ? { touch: true, size: { width: 874, height: 402 } } : {}) }), { page } = g;
    const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return c; });
    const h = { step: g.step, warp: (x, z, hour = 0, t = 20) => page.evaluate((q) => dodo.g.x.dodo_debug_warp(dodo.g.h, ...q), [x, z, hour, t]) };
    h.look = (x, y) => page.mouse.move(x, y);
    h.hit = async (id) => { const p = (await controls())[id]; if (!p) throw new Error(`no control ${id}`); await (phone ? g.tap(...p) : g.click(...p)); await g.step(3); };
    h.act = async () => { await (phone ? h.hit(2064) : g.key('f')); await g.step(4); };
    h.menu = async (m) => { await (phone ? h.hit({ bag: 2128, map: 2256, pause: 2512 }[m]) : g.key({ bag: 'Tab', map: 'm', pause: 'Escape' }[m])); await g.step(4); };
    await g.step(10); if (phone) await g.tap(5, 5); else await page.mouse.move(640, 400);
    const fresh = await page.evaluate(() => dodo.take(0));
    for (const s of spots) {
      try {
        if (!await page.evaluate((t) => dodo.give(0, t), s.load || fresh)) throw new Error('its save is from a later version');
        await g.step(5);
        if (s.load) for (let i = 0; i < 6; i++) { if (await page.evaluate(() => dodo.state[0]) === 0) break; const c = await controls(), id = [900, 600].find((k) => c[k]); if (!id) throw new Error('could not get past the title'); await h.hit(id); }
        if (!phone) await page.mouse.move(640, 400);
        await s.go(h);
        got[s.name] = await page.evaluate((world) => {
          const d = window.dodo, r = d.r; d.draw = d.realDraw; if (world) r.drawUi = () => {};
          d.frame(1 / 60, false); r.gl.finish(); const u = d.canvas.toDataURL('image/png'); delete r.drawUi; d.draw = () => {}; return u;
        }, !!s.world);
      } catch (e) { why[s.name] = String(e.message || e).split('\n')[0]; }
    }
    errors.push(...g.errors); await g.browser.close();
  }
  return { got, why, errors };
}

/** Compare two pictures in the browser: how much moved, and one picture that shows it. */
const compare = (page, a, b, centre) => page.evaluate(async ([a, b, centre]) => {
  const load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; }, A = a && await load(a), B = b && await load(b), one = A || B, W = one.width, H = one.height, N = 8;
  const read = (i) => { const c = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); c.drawImage(i, 0, 0); return c.getImageData(0, 0, W, H).data; };
  const hits = []; let seen = 0;
  if (A && B) {
    const p = read(A), q = read(B);
    for (let y = 0; y + N <= H; y += N) for (let x = 0; x + N <= W; x += N) {
      // The dodo has a spot of its own, so a new hat for it is not a change to every place.
      if (centre && Math.hypot(x - W / 2, y - H / 2) < 90) continue;
      seen++; const m = [0, 0, 0, 0, 0, 0];
      for (let j = y; j < y + N; j++) for (let i = x; i < x + N; i++) for (let k = 0; k < 3; k++) { m[k] += p[(j * W + i) * 4 + k]; m[k + 3] += q[(j * W + i) * 4 + k]; }
      if (Math.max(...[0, 1, 2].map((k) => Math.abs(m[k] - m[k + 3]))) / (N * N) > 9) hits.push([x, y]);
    }
  }
  const c = document.createElement('canvas'); c.width = W * 2 + 8; c.height = H; const t = c.getContext('2d');
  if (A) t.drawImage(A, 0, 0); if (B) t.drawImage(B, W + 8, 0);
  t.strokeStyle = '#ff2bd6'; t.lineWidth = 2; const on = new Set(hits.map(([x, y]) => `${x},${y}`));
  for (const off of [0, W + 8]) for (const [x, y] of hits) { t.beginPath(); for (const [dx, dy, l] of [[-N, 0, [0, 0, 0, N]], [N, 0, [N, 0, N, N]], [0, -N, [0, 0, N, 0]], [0, N, [0, N, N, N]]]) if (!on.has(`${x + dx},${y + dy}`)) { t.moveTo(off + x + l[0], y + l[1]); t.lineTo(off + x + l[2], y + l[3]); } t.stroke(); }
  return { share: seen ? hits.length / seen : 1, blocks: hits.length, picture: c.toDataURL('image/jpeg', 0.85) };
}, [a, b, centre]);

/** Build a commit in a folder of its own, or this folder as it stands, and serve it. */
const made = [], servers = [];
async function serve(commit, port) {
  let dir = root;
  if (commit) {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dodo-spots-')); made.push(dir); git('worktree', 'add', '--detach', '--force', dir, commit);
    // Settings show different rows where there are recordings, so both sides get the same ones.
    if (fs.existsSync(path.join(root, 'recordings'))) fs.symlinkSync(path.join(root, 'recordings'), path.join(dir, 'recordings'));
  }
  execFileSync('sh', ['scripts/build.sh'], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] });
  servers.push(spawn(process.execPath, [path.join(root, 'scripts/serve.mjs'), String(port), dir], { stdio: 'ignore' }));
  const url = `http://localhost:${port}/dist/index.html?still&seed=5`;
  for (let i = 0; ; i++) { try { if ((await fetch(url)).ok) return url; } catch { if (i > 50) throw new Error('the server did not start'); } await new Promise((r) => setTimeout(r, 100)); }
}
const tidy = () => { for (const s of servers) s.kill(); for (const d of made) try { git('worktree', 'remove', '--force', d); } catch { /* left for the system to clear */ } };

(async () => {
  const from = git('rev-parse', '--short', older), port = 8300 + process.pid % 600, t0 = Date.now();
  const oldUrl = await serve(from, port), newUrl = await serve(newer, port + 1);
  const [a, b] = await Promise.all([visit(oldUrl), visit(newUrl)]);
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const { browser, page } = await open({ url: newUrl }), wanted = (n) => expect.some((e) => e === 'all' || n.startsWith(e));
  const say = { same: 0, meant: [], accident: [], added: [], gone: [], nowhere: [] }, used = new Set();
  for (const s of SPOTS) {
    const p = a.got[s.name], q = b.got[s.name];
    if (!p && !q) { say.nowhere.push(`${s.name} (${b.why[s.name]})`); continue; }
    const c = await compare(page, p, q, s.world && !s.whole);
    const keep = (kind) => fs.writeFileSync(path.join(out, `${kind}-${s.name.replace(/\W+/g, '-')}.jpg`), Buffer.from(c.picture.split(',')[1], 'base64'));
    if (p && q && c.blocks < 6) { say.same++; if (all) keep('same'); continue; }
    for (const e of expect) if (s.name.startsWith(e)) used.add(e);
    const kind = !p ? 'added' : !q ? 'gone' : wanted(s.name) ? 'meant' : 'accident', line = `${s.name}${p && q ? `, ${(c.share * 100).toFixed(1)} % of the picture` : !q ? ` (${b.why[s.name]})` : ''}`;
    say[kind].push(line); keep(kind);
  }
  await browser.close(); tidy();
  const lost = say.gone.filter((n) => !wanted(n)), idle = expect.filter((e) => e !== 'all' && !used.has(e)), tell = (t, l) => { if (l.length) console.log(`${t}:\n  ${l.join('\n  ')}`); };
  console.log(`${SPOTS.length} spots, ${from} against ${newer || 'this folder'}, ${Math.round((Date.now() - t0) / 1000)} s. ${say.same} the same.`);
  tell('Changed as expected', say.meant); tell('New', say.added); tell('In neither version', say.nowhere); tell('Expected to change, and did not', idle); tell('CHANGED WITHOUT BEING EXPECTED', say.accident); tell('GONE', say.gone);
  for (const e of new Set(b.errors)) console.log(`FAIL  page error: ${e}`);
  const bad = say.accident.length + lost.length + b.errors.length;
  console.log(`${bad ? 'FAIL' : 'pass'}  spots: ${bad ? `${bad} to look at` : 'nothing changed by accident'}. Pictures in ${out}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { tidy(); console.log(`FAIL  spots: ${String(e.stack || e).slice(0, 700)}`); process.exit(1); });
