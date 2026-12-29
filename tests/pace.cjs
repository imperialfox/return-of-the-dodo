// The quality ladder and the practice drawing. The ladder is fed made-up screens: how long each picture takes at each rung, shown on the next refresh. node tests/pace.cjs
const { open } = require('./driver.cjs');
(async () => {
  const g = await open(); let bad = 0; await g.step(2);
  // `cost` is the milliseconds a picture takes at each rung, or a function of rung and seconds; `extra` may add to a picture, and say how much was our own work.
  const run = (cost, hz, seconds = 60, extra = '() => [0, 0]', drift = false, untouched = false, level = 0, from = 0) => g.page.evaluate(([cost, hz, seconds, extra, drift, untouched, level, from]) => {
    const d = window.dodo, tick = 1000 / hz, more = eval(extra), of = typeof cost === 'string' ? eval(cost) : (r) => cost[r];
    d.state[4] = level; d.greeted = () => !untouched; d.quick = hz > 60 ? 9 : 0; d.known = from; d.obey(32);
    const seen = [d.rung], when = [0], spent = [];
    for (let i = 0, t = 0; t < seconds; i++) {
      const [add, ours] = more(i, d.rung), c = of(d.rung, t) * (0.94 + 0.12 * ((i * 7) % 10) / 10) + add; // pictures vary a little
      const dt = (drift ? Math.max(tick, c) : Math.max(1, Math.ceil(c / tick)) * tick) / 1000; t += dt; // Safari does not wait for the next refresh
      d.pace(dt, ours);
      if (t > seconds / 2) spent[d.rung] = (spent[d.rung] || 0) + dt;
      if (seen[seen.length - 1] !== d.rung) { seen.push(d.rung); when.push(Math.round(t)); }
    }
    let rung = 0; spent.forEach((v, k) => { if (v > (spent[rung] || 0)) rung = k; });
    return { rung, seen, when, end: d.rung }; // rung: where it spent most of the second half
  }, [typeof cost === 'function' ? String(cost) : cost, hz, seconds, String(extra), drift, untouched, level, from]);
  const check = (ok, name, r) => { if (!ok) bad++; console.log(ok ? 'pass ' : 'FAIL ', `pace: ${name}`, `(settles at ${r.rung}, by way of ${r.seen} at ${r.when} s)`); };
  const is = async (name, cost, hz, want) => { const r = await run(cost, hz); check(r.rung === want, name, r); };
  const quick = [6, 5.5, 5, 4.5, 4, 4, 3, 2], heavy = [40, 36, 33, 29, 26, 22, 15, 10];
  await is('a quick card on a 60 screen keeps the best picture', quick, 60, 0);
  await is('a quick card on a 120 screen keeps the best picture', quick, 120, 0);
  await is('just missing 120 costs one step', [8.6, 7.5, 6.6, 5.8, 5, 5, 3, 2], 120, 1);
  await is('120 out of reach gives the picture back', [15, 14.5, 14, 13.5, 13, 13, 12, 11], 120, 0);
  await is('a slow card on a 60 screen goes as far as it must', heavy, 60, 6);
  await is('a slow card on a 120 screen still gets its 60', heavy, 120, 6);
  await is('a phone held to 30 keeps the best picture it can', Array(8).fill(33), 30, 0);
  await is('a 144 screen counts as fast', [8, 6.4, 6, 5.5, 5, 5, 3, 2], 144, 1);
  let r = await run((k, t) => (t > 10 && t < 20 ? [40, 36, 33, 29, 26, 22, 15, 10][k] : 6), 60, 120);
  check(Math.max(...r.seen) === 6 && r.end === 0, 'after a heavy stretch the full picture comes back', r);
  const safari = [26, 23, 20.5, 18.5, 16, 15, 13, 11];
  r = await run(safari, 60, 60, undefined, true);
  check(r.rung === 4, 'Safari on the Mac, as recorded, gets its 60', r);
  r = await run((k, t) => (t < 8 ? 30 : [26, 23, 20.5, 18.5, 16, 15, 13, 11][k]), 60, 120, undefined, true);
  check(r.rung === 4, 'a wrong first impression, made while loading, is put right', r);
  r = await run(Array(8).fill(34.5), 60, 60, undefined, true, true);
  check(r.seen.length === 1, 'the 30 a second Safari allows before the first tap is not held against the card', r);
  r = await run([34, 29, 26, 23.5, 21.5, 21, 20.5, 16.5], 60, 120, undefined, true);
  check(r.rung === 7 && r.when.length < 20, 'an iPhone, as recorded, goes past the steps that help little to the one that helps', r);
  // Automatic goes on from where it ended last time.
  const phone = [54, 48, 42, 36, 30, 28, 24, 16];
  r = await run(phone, 60, 60, undefined, true, false, 0, 4);
  check(r.rung === 7 && r.when.find((t, i) => r.seen[i] === 7) <= 6, 'a phone that begins at half the dots is where it must be within seconds', r);
  r = await run(phone, 60, 60, undefined, true, false, 0, 7);
  check(r.rung === 7 && r.seen[0] === 7 && Math.min(...r.seen) === 6, 'a phone played on before begins where it ended', r);
  r = await run(quick, 60, 60, undefined, false, false, 0, 4);
  check(r.end === 0 && r.when[r.when.length - 1] < 30, 'a quick card that begins too low is back at the best picture in half a minute', r);
  r = await run(heavy, 60, 60, undefined, false, false, 1, 4);
  check(r.seen[0] === 0, 'a level somebody chose still begins at its best', r);
  await run(phone, 60, 60, undefined, true);
  const kept = await g.page.evaluate(async () => { await new Promise((ok) => setTimeout(ok, 200)); return [window.dodo.known, await window.dodo.store.get('rung')]; });
  if (kept.join() !== '7,7') bad++; console.log(kept.join() === '7,7' ? 'pass ' : 'FAIL ', 'pace: the step that lasted is remembered', JSON.stringify(kept));
  r = await run([20, 18, 15, 13, 11, 11, 9, 8], 60, 600);
  check(r.rung === 2 && r.when.length < 30 && r.when.filter((t) => t > 300).length <= 8, 'tries at sharper that fail grow rare', r);
  r = await run(quick, 60, 60, (i, k) => [k === 0 && i % 6 === 0 ? 20 : 0, 2]);
  check(r.rung === 1 && Math.max(...r.seen) === 1, 'a few late pictures cost one small step', r);
  r = await run(quick, 60, 60, (i) => [i % 6 === 0 ? 20 : 0, 2]);
  check(Math.max(...r.seen) <= 2, 'late pictures that softening cannot cure never soften it visibly', r);
  r = await run(quick, 60, 60, (i) => (i % 6 === 0 ? [20, 20] : [0, 2]));
  check(r.seen.length === 1, 'late pictures of our own making soften nothing', r);

  // No wait is longer than the refreshes that 60 a second needs.
  // Saver draws 60 a second whatever the screen shows, and every other level each picture the screen asks for. The screens' clocks wobble a little.
  const drawnAt = (quality, hz) => g.page.evaluate(([quality, hz]) => {
    const d = window.dodo, ask = window.requestAnimationFrame, start = performance.now() + 1000; let n = 0, longest = 0, was = start;
    window.requestAnimationFrame = () => 0; d.frame = () => {}; d.pace = () => {}; d.meter.picture = (t) => { n++; longest = Math.max(longest, t - was); was = t; };
    d.state[4] = quality; d.last = start; d.due = 0;
    for (let i = 1; i <= hz * 20; i++) d.loop(start + i * 1000 / hz + ((i * 7) % 10 - 4.5) * 0.08);
    window.requestAnimationFrame = ask; delete d.frame; delete d.pace; delete d.meter.picture; d.last = performance.now(); d.due = 0;
    return { rate: n / 20, longest };
  }, [quality, hz]);
  for (const hz of [60, 60.5, 75, 90, 100, 120, 144]) {
    const s = await drawnAt(3, hz), full = await drawnAt(1, hz), ok = s.rate > 58.8 && s.rate < 62 && s.longest < Math.ceil(hz / 60 - 0.05) * 1000 / hz + 1 && Math.abs(full.rate - hz) < 0.1;
    if (!ok) bad++; console.log(ok ? 'pass ' : 'FAIL ', `pace: Saver on a ${hz} screen draws 60 a second, High all of it`, JSON.stringify([s, full]));
  }

  // On a level somebody chose, only the dots give way, and only while pictures come late.
  r = await run(quick, 60, 60, undefined, false, false, 1);
  check(r.seen.length === 1, 'a chosen level the card can manage is never touched', r);
  r = await run(quick, 120, 60, undefined, false, false, 1);
  check(r.seen.length === 1, 'a chosen level gives nothing up for more than 60 a second', r);
  r = await run((k, t) => (t > 10 && t < 20 ? [22, 19, 15.5, 13, 11][k] : 12), 60, 60, undefined, false, false, 1);
  check(Math.max(...r.seen) === 2 && r.end === 0, 'a chosen level softens in a busy fight and comes all the way back', r);
  r = await run(heavy, 60, 60, undefined, false, false, 5);
  check(Math.max(...r.seen) <= 4, 'a chosen level never goes below half the dots', r);
  const held = await g.page.evaluate(() => { const d = window.dodo, was = [d.state[4], d.rung], out = []; for (const s of [1, 5, 6]) for (const k of [0, 4]) { d.state[4] = s; d.rung = k; out.push(d.level(s)[0]); } [d.state[4], d.rung] = was; return out.join(); });
  if (held !== '3,3,4,4,5,5') bad++; console.log(held === '3,3,4,4,5,5' ? 'pass ' : 'FAIL ', 'pace: a chosen level keeps all its effects, however few the dots', held);

  // A limit the player set. The Deck's screen shows 90 a second. `limited` runs the real loop on a made-up screen where a picture takes `cost` ms at each rung, and says how many are drawn and how far the picture eased.
  const limited = (cap, hz, cost, quality = 7) => g.page.evaluate(([cap, hz, cost, quality]) => {
    const d = window.dodo, ask = window.requestAnimationFrame, start = performance.now() + 1000, tick = 1000 / hz; let n = 0, worst = 0, was = 0; const gaps = [];
    window.requestAnimationFrame = () => 0; d.frame = () => { n++; }; d.meter.picture = (t) => { if (was) gaps.push(t - was); was = t; };
    const pace = d.pace; d.pace = function (dt) { pace.call(this, dt, 0); worst = Math.max(worst, this.rung); };
    d.state[4] = quality; d.state[16] = cap; d.quick = hz > 60 ? 9 : 0; d.known = 0; d.obey(32); d.last = start; d.due = 0;
    let t = start; while (t < start + 30000) { const before = n; t += tick; d.loop(t); if (n > before) t += Math.max(0, Math.ceil(cost[Math.min(d.rung, cost.length - 1)] / tick) - 1) * tick; }
    window.requestAnimationFrame = ask; delete d.frame; delete d.pace; delete d.meter.picture; d.state[16] = 0; d.state[4] = 0; d.last = performance.now(); d.due = 0; d.obey(32);
    return { rate: Math.round(n / 3) / 10, worst, even: gaps.slice(5).every((v) => Math.abs(v - gaps[9]) < 1) };
  }, [cap, hz, cost, quality]);
  const limit = async (name, args, ok) => { const s = await limited(...args), fine = ok(s); if (!fine) bad++; console.log(fine ? 'pass ' : 'FAIL ', `pace: ${name}`, JSON.stringify(s)); };
  await limit('45 on a screen of 90 comes evenly and gives nothing up', [45, 90, [15]], (s) => Math.abs(s.rate - 45) < 0.5 && s.even && !s.worst);
  await limit('60 on a screen of 90 averages 60 and gives nothing up', [60, 90, [9]], (s) => Math.abs(s.rate - 60) < 1 && !s.worst);
  await limit('Saver on a screen of 90 gives nothing up either', [0, 90, [6], 3], (s) => Math.abs(s.rate - 60) < 1 && !s.worst);
  await limit('30 on a screen of 60 is not taken for a slow card', [30, 60, [12], 0], (s) => Math.abs(s.rate - 30) < 0.5 && !s.worst);
  await limit('no limit on a screen of 90 is not taken for missing 120', [0, 90, [9], 7], (s) => Math.abs(s.rate - 90) < 0.5 && !s.worst);
  await limit('a card too slow for 45 gives up dots to get there, where it would draw 30', [45, 90, [30, 28, 26, 20, 18]], (s) => s.worst >= 3 && s.rate > 40);
  // Asleep for a while without a word, as a Steam Deck is, and awake again.
  const woke = await g.page.evaluate(() => { const d = window.dodo, ask = window.requestAnimationFrame, seen = [], t = performance.now(); window.requestAnimationFrame = () => 0; d.frame = (dt, hidden) => { seen.push(hidden); }; d.last = t; d.due = 0; for (const s of [17, 34, 60034, 60051]) d.loop(t + s); window.requestAnimationFrame = ask; delete d.frame; d.last = performance.now(); return seen.join(); });
  if (woke !== 'false,false,true,false') bad++; console.log(woke === 'false,false,true,false' ? 'pass ' : 'FAIL ', 'pace: a machine that slept wakes to a paused game', woke);

  // The practice drawing: everything the card holds, with every effect, before anyone sees a picture.
  const drawn = await g.page.evaluate(() => {
    const r = window.dodo.r, gl = r.gl, models = new Set(), used = new Set(), use = r.use, bind = gl.bindVertexArray, was = [r.quality, r.scale];
    gl.getError();
    r.use = function (n) { const u = use.call(this, n); used.add(Object.keys(this.prog).find((k) => this.prog[k].u === u)); return u; };
    gl.bindVertexArray = function (v) { models.add(v); return bind.call(this, v); };
    const t = performance.now(); r.rehearse(); const ms = Math.round(performance.now() - t);
    delete r.use; delete gl.bindVertexArray;
    return { missed: [...r.meshes].filter(([, m]) => !models.has(m.vao)).map(([id]) => id), unused: Object.keys(r.prog).filter((n) => !used.has(n)), error: gl.getError(), kept: r.quality === was[0] && r.scale === was[1], total: r.meshes.size, ms };
  });
  const ok = !drawn.missed.length && drawn.unused.join() === 'icon' && !drawn.error && drawn.kept; // the icons have been drawn by then
  if (!ok) bad++; console.log(ok ? 'pass ' : 'FAIL ', 'rehearse: every model and effect is drawn once while loading', JSON.stringify(drawn));
  // Helpers beside the program: the same models and textures come out whoever makes them, and one that never answers holds nothing up.
  const crews = await g.page.evaluate(async () => {
    const { furnish, hire } = await import('./bridge.js'), real = window.Worker, out = {};
    const run = async (n) => {
      const got = new Map(), sum = (b) => { let h = 7; for (const v of new Uint8Array(b.buffer || b, b.byteOffset || 0, b.byteLength)) h = Math.imul(h ^ v, 16777619) >>> 0; return h; };
      const r = { gl: { texParameteri() {} }, recolour() {}, addMesh: (id, m) => got.set(id, [sum(m.buf), sum(m.idx), ...m.lo, ...m.hi].join()), image: (d) => sum(d), texture: (...a) => sum(a[6]), bakeIcons() {} };
      const helped = await furnish(window.dodo.g, r, () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); }), hire(n));
      return { helped, all: JSON.stringify([[...got].sort((a, b) => a[0] - b[0]), r.noise, r.soil, r.turf, r.lands, r.maps, r.covers]), n: got.size };
    };
    out.alone = await run(0); out.two = await run(2);
    window.Worker = class { postMessage() {} terminate() {} }; out.deaf = await run(2);
    window.Worker = class { constructor() { throw new Error('not allowed'); } }; out.none = await run(2);
    window.Worker = real;
    return { n: out.alone.n, helped: out.two.helped, same: ['two', 'deaf', 'none'].map((k) => out[k].all === out.alone.all) };
  });
  const fine = crews.n > 500 && crews.helped > 0 && crews.same.every(Boolean);
  if (!fine) bad++; console.log(fine ? 'pass ' : 'FAIL ', 'loading: helpers make the same things, and are not needed', JSON.stringify(crews));
  if (g.errors.length) { bad++; console.log('FAIL  pace: page errors', g.errors); }
  console.log(bad ? `pace: ${bad} failed` : 'pace: all passed'); await g.browser.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(String(e.stack || e).slice(0, 500)); process.exit(1); });
