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
  is(r.dropped, 'a broken gauge is dropped and the game goes on');
  is(!g.errors.length, 'no page errors', g.errors);
  console.log(bad ? `gauge: ${bad} failed` : 'gauge: all passed'); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(String(e.stack || e).slice(0, 500)); process.exit(1); });
