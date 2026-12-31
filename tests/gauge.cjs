// Measuring play: what is saved, what it costs, and that no failure of it reaches the game. node tests/gauge.cjs
const { open } = require('./driver.cjs');
(async () => {
  const g = await open(); let bad = 0; const is = (ok, what, more) => { if (!ok) bad++; console.log(ok ? 'pass ' : 'FAIL ', `gauge: ${what}`, ok ? '' : JSON.stringify(more)); };
  await g.step(3);
  const r = await g.page.evaluate(async () => {
    const { Gauge } = await import('./gauge.js'), d = dodo, nap = () => new Promise((r) => setTimeout(r, 5)), out = {};
    // A minute and a bit at 120 a second, with a stall of 80 ms after a save every ten seconds.
    const run = (q, seconds) => { let t = 1000; for (let i = 0; i < seconds * 120; i++) { const stall = i && i % 1200 === 0; t += stall ? 80 : 8.333; q.picture(t, 2); q.did = i % 1200 === 1199 ? 1 : 0; } };
    const kept = []; let most = 0, now = 0;
    let gone = 0; const db = { collection: () => ({ orderBy: () => ({ limit: () => ({ get: async () => ({ docs: Array.from({ length: 83 }, (_, i) => ({ id: 'r' + i })) }) }) }) }), doc: (p) => ({ set: async (v) => { most = Math.max(most, ++now); await nap(); now--; kept.push([p, v]); }, delete: async () => { gone++; } }) };
    const q = new Gauge(d, async () => db); run(q, 65); await nap(); await nap(); await nap();
    out.kept = kept; for (let i = 0; i < 5; i++) { run(q, 61); } for (let i = 0; i < 20; i++) await nap(); out.most = most; out.after = kept.at(-1)[1].lines.length; out.same = new Set(kept.map((k) => k[0])).size;
    q.rest(); q.picture(9e9, 2); out.rested = q.doc.late.every((l) => l.gap < 1000);
    const t = performance.now(); let u = 1; q.shut = true; q.last = 0; for (let i = 0; i < 100000; i++) q.picture(u += 8.333, 2); out.cost = (performance.now() - t) / 100000;
    let tries = 0; const no = new Gauge(d, async () => ({ doc: () => ({ set: async () => { tries++; throw new Error('refused'); } }) })); run(no, 61); await nap(); run(no, 122); await nap(); out.refused = [tries, no.shut, no.why];
    let goes = 0; const blip = new Gauge(d, async () => ({ ...db, doc: () => ({ set: async () => { if (!goes++) throw { code: 'unavailable', message: 'x' }; }, delete: async () => {} }) })); run(blip, 61); await nap(); run(blip, 61); await nap(); out.blip = [goes, !!blip.shut]; out.gone = gone;
    const none = new Gauge(d, async () => null); run(none, 61); await nap(); out.none = none.shut;
    const long = new Gauge(d, async () => db); out.size = 0; for (let i = 0; i < 301; i++) { long.places = {}; const was = long.doc; run(long, 60.2); out.size = Math.max(out.size, JSON.stringify(was).length); } out.long = long.doc.lines.length;
    // The card's clock: one question at a time, answered later.
    const calls = [], fake = { getExtension: () => ({ TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 }), createQuery: () => ({}), beginQuery: () => calls.push('b'), endQuery: () => calls.push('e'), deleteQuery: () => calls.push('d'), getQueryParameter: (x, w) => w === 'a' ? true : 6e6, getParameter: () => false, QUERY_RESULT_AVAILABLE: 'a', QUERY_RESULT: 'r' };
    const c = new Gauge(d, async () => null); c.picture(1, 2); c.picture(9, 2); for (let i = 0; i < 241; i++) if (c.start(fake)) c.stop(fake); out.card = [calls.join(''), c.place.card.n, c.place.card.max];
    // In the game itself: a gauge that breaks is dropped and the loop goes on.
    d.gauge.picture = () => { throw new Error('broken gauge'); }; const f = performance.now(); d.last = f - 16; d.loop(f); d.loop(f + 16); out.dropped = d.gauge === null && !document.body.classList.contains('failed');
    return out;
  });
  const [path, doc] = r.kept[0] || [], l = doc?.lines[0];
  is(/^runs\/[a-z0-9]+$/.test(path), 'a minute of play is saved', path);
  is(l && Math.abs(l.mid - 8.5) < 0.6 && l.fps > 110 && l.fps < 121 && l.max === 80, 'the line has the right rate and the worst wait', l);
  is(doc?.late.length >= 5 && doc.late.every((e) => e.gap === 80 && e.did === 1), 'each stumble is kept with what came before it', doc?.late);
  is(doc?.device?.card && doc.device.dpr === 1, 'it says what it ran on', doc?.device);
  is(r.most === 1, 'one write at a time', r.most); is(r.after >= 6 && r.same === 1, 'a session stays one record', [r.after, r.same]);
  is(r.rested, 'time away is not a stumble', r.rested);
  is(r.cost < 0.02, `counting a picture costs next to nothing (${(r.cost * 1000).toFixed(1)} millionths of a second)`, r.cost);
  is(r.refused[0] === 1 && r.refused[1], 'a refused write is not tried again', r.refused); is(r.blip[0] === 2 && !r.blip[1], 'a passing fault is tried again a minute later', r.blip); is(r.gone === 3, 'only the newest 80 records are kept', r.gone); is(r.none === true, 'no database, no trouble');
  is(r.long < 300 && r.size < 200000, `a very long session starts a new record (largest ${Math.round(r.size / 1000)} KB)`, [r.long, r.size]);
  is(r.card[0] === 'bedbe' && r.card[1] === 1 && r.card[2] === 6, 'the card is asked one question at a time', r.card);
  // Is the player in control? Real keys in the real game, with the gauge's clock run by hand.
  const c = await open(), pg = c.page;
  await c.step(20); await c.click(...await pg.evaluate(() => { const d = dodo.g.floats('ctl', 10, 1024).data; let i = 1; while (d[i] !== 901) i += 5; return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; })); await c.step(60);
  const st0 = await pg.evaluate(async () => {
    const { Gauge } = await import('./gauge.js'); const q = window.q = new Gauge(dodo, async () => null); dodo.gauge = q; q.shut = true; window.marks = []; dodo.tape = { mark: (k) => marks.push(k), frame() {} };
    window.lost = false; document.hasFocus = () => !lost; q.listen(document.getElementById('game')); window.clockT = 1000;
    window.play = (secs, freeze) => { for (let i = 0; i < secs * 60; i++) { if (!freeze) dodo.frame(1 / 60, false); q.picture(clockT += 1000 / 60, 1); } return JSON.parse(JSON.stringify(q.doc.odd)); };
    play(1); return dodo.state;
  });
  is(st0[0] === 0, 'the game is in play for the control checks', st0);
  const play = (s, f) => pg.evaluate(([s, f]) => play(s, f), [s, f]), sense = () => pg.evaluate(() => Array.from(dodo.g.floats('sense', 12, 16).data.slice(0, 8)));
  const clear = () => pg.evaluate(() => { q.doc.odd = []; q.on = {}; q.seen = null; });
  const [st, ct] = await pg.evaluate(() => Array.from(dodo.g.floats('frame', 0, 96).data.slice(76, 78))), way = (x, z) => [x * ct - z * st, x * st + z * ct]; // the world's directions, on the screen
  const a = await sense(); await pg.keyboard.down('s'); let odd = await play(0.6); const b = await sense(); await pg.keyboard.up('s'); await play(0.5);
  is(Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5 && Math.abs(way(b[4], b[5])[1] - 1) < 0.01 && !odd.length, 'plain walking is no trouble', [a, b, odd]);
  await pg.keyboard.down('w'); odd = await play(12); is(odd.length === 1 && odd[0].k === 'stuck' && odd[0].for > 2.4 && way(...odd[0].to)[1] < -0.9, 'pushing at a wall is written down as stuck, with the place', odd);
  odd = await play(24); is(odd.some((o) => o.k === 'held' && o.held[0] === 1 << 22), 'a key down for half a minute is written down', odd); await pg.keyboard.up('w'); await play(0.5); await clear();
  await pg.evaluate(() => { lost = true; }); odd = await play(1); await pg.mouse.move(600, 300); await pg.mouse.down(); await pg.mouse.up(); await pg.mouse.down(); await pg.mouse.up(); odd = await play(2);
  is(odd.length === 1 && odd[0].k === 'away' && odd[0].clicks === 2 && odd[0].for >= 2.5, 'keys going elsewhere are written down, with the clicks that did not bring them back', odd);
  await pg.evaluate(() => { lost = false; }); const over = (await play(2))[0].for; is(over < 3.6, 'and it ends when they come back', over); await clear();
  odd = await play(3, true); is(odd.length === 1 && odd[0].k === 'frozen', 'play that stops without a panel open is written down', odd); await play(1); await clear();
  const far = await pg.evaluate(() => { q.places = {}; play(3); q.picture(clockT += 70000, 1); play(3); q.save(); return { odd: q.doc.odd, fps: q.doc.lines.at(-1).fps, line: q.doc.lines[0], late: q.doc.late.filter((l) => l.gap > 5000).length }; });
  is(far.odd.length === 1 && far.odd[0].k === 'gone' && far.odd[0].for === 70 && far.fps > 55 && !far.late, 'a page put aside is written down as that, not as a slow picture', far); await clear();
  await c.key('Escape'); await play(1); await clear(); odd = await play(5); is(!odd.length, 'a pause is no trouble', odd); await c.key('Escape'); await play(1); await clear();
  await pg.evaluate(() => { window.real = navigator.getGamepads; navigator.getGamepads = () => [{ connected: true, axes: [0, 1, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; });
  odd = await play(1); is(!odd.length, 'a controller at work is no trouble', odd); await pg.evaluate(() => { navigator.getGamepads = () => [null]; });
  odd = await play(1); is(odd.length === 1 && odd[0].k === 'unplugged', 'a controller that drops out is written down', odd); await pg.mouse.down(); await pg.mouse.up(); await play(1); await clear();
  const pal = await pg.evaluate(() => {
    const was = dodo.g.shared, n = [40, 60, 900]; let i = 0; q.places = {}; q.friend = null; dodo.g.shared = () => ({}); dodo.post = { delay: () => n[i++ % 3], pace: 0.9, rough: { kind: 0 }, tick() {} };
    play(4); q.save(); const a = q.doc.lines.at(-1).friend; dodo.post = { rough: { kind: 0 }, tick() {} }; play(4); q.save(); const b = q.doc.lines.at(-1).friend; dodo.g.shared = was; dodo.post = null; play(4); q.save(); return [a, b, q.doc.lines.at(-1).friend || null];
  });
  is(pal[0]?.news[0] === 60 && pal[0].news[2] === 900 && pal[0].slow === 100 && !pal[0].rough && pal[1]?.news[0] === null && !pal[2], 'a shared raid says how late the news was, one without figures has none, and a raid alone says nothing', pal); await clear();
  await pg.evaluate(() => { window.snd = dodo.sound; dodo.sound = { trouble: 'slow', alive: [], tick() {} }; }); odd = await play(2); await pg.evaluate(() => { dodo.sound = snd; });
  is(odd.length === 1 && odd[0].k === 'silent' && odd[0].how === 'slow', 'sound that stops or cannot keep up is written down', odd); await play(1); await clear();
  // A game that hears the key but does not act on it.
  await pg.evaluate(() => { const f = dodo.g.floats.bind(dodo.g); dodo.g.floats = (n, w, k) => { const r = f(n, w, k); if (w === 12) { r.data[2] = r.data[3] = 0; r.data[4] = 1; } return r; }; });
  odd = await play(2); is(odd.length === 1 && odd[0].k === 'deaf', 'a direction held with no answer is written down', odd);
  const m = await pg.evaluate(() => { for (let i = 0; i < 90; i++) q.odd('x', true, 0, 1, () => ({})), delete q.on.x; const n = [q.doc.odd.length, q.doc.more]; q.broke(new Error('trap')); return { n, marks: [...new Set(marks)], broke: q.doc.broke, keys: q.keys + q.doc.lines.reduce((a, l) => a + l.keys, 0), text: JSON.stringify(q.doc).length }; });
  is(m.n[0] === 60 && m.n[1] === 31, 'troubles kept are capped', m.n); is(m.broke === 'trap', 'a game that breaks says why', m); is(m.keys >= 4, 'presses are counted', m.keys); is(far.line.went >= 2 && far.line.dev === 0 && far.line.pad === false && far.line.moves > 0, 'a line says how far the dodo went and with what', far.line); is(['stuck', 'held', 'away', 'frozen', 'deaf'].every((k) => m.marks.includes(k)), 'each trouble is marked for whoever records', m.marks);
  is(await pg.evaluate(() => !!dodo.gauge) && !c.errors.length, 'no page errors while checking control', c.errors); await c.browser.close();
  is(r.dropped, 'a broken gauge is dropped and the game goes on');
  is(!g.errors.length, 'no page errors', g.errors);
  console.log(bad ? `gauge: ${bad} failed` : 'gauge: all passed'); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(String(e.stack || e).slice(0, 500)); process.exit(1); });
