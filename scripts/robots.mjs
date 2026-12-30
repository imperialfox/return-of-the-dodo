// Robot playtesters: build them, send them on hundreds of raids, and write down where they die, get stuck or come home poor.
// node scripts/robots.mjs [--dodos 60] [--trips 8] [--seed 1] [--out dist/robots] [--before older/summary.json]
// Leaves raids.jsonl (every raid), summary.json (the numbers) and index.html (the report) in the out folder.
// Any raid can be played again exactly: the summary gives the command for each fault.
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { availableParallelism, homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const opt = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]; };
const dodos = +opt('dodos', 60), trips = +opt('trips', 8), seed = +opt('seed', 1);
const out = resolve(opt('out', join(root, 'dist/robots'))), before = opt('before', '');
const env = { ...process.env, PATH: `${homedir()}/.local/blood:${process.env.PATH}` };
const bin = join(root, 'dist/dodobots');
const HANDS = ['new', 'steady', 'sharp'], PLACES = [0, 3, 5, 6], LEVELS = ['Gentle', 'Fair', 'Harsh'];

mkdirSync(out, { recursive: true });
execFileSync('blood', ['build', 'bots.main', '-o', bin], { cwd: root, env, stdio: ['ignore', 'ignore', 'inherit'] });
const maps = Object.fromEntries(PLACES.map((p) => [p, JSON.parse(execFileSync(bin, ['map', String(p)], { maxBuffer: 1 << 24 }))]));

// ── play ──
const jobs = [];
for (let k = 0; k < dodos; k++) for (const place of PLACES) {
  for (let h = 0; h < 3; h++) jobs.push({ seed: seed + k, hands: h, place, level: 1 });
  // The other two difficulties, with one kind of player and half as many dodos.
  if (k % 2 === 0) for (const level of [0, 2]) jobs.push({ seed: seed + k, hands: 1, place, level });
}
const raids = [], crashes = [];
const play = (j) => new Promise((done) => {
  const args = ['play', j.seed, j.hands, j.place, trips, j.level].map(String), again = `dist/dodobots ${args.join(' ')}`;
  execFile(bin, args, { timeout: 120000, maxBuffer: 1 << 26 }, (err, text, errs) => {
    const lines = text.split('\n').filter((l) => l.startsWith('{') && l.endsWith('}'));
    for (const l of lines) raids.push({ ...JSON.parse(l), level: j.level, dodo: j.seed, again });
    if (err) crashes.push({ again, trip: lines.length, says: (errs || err.message).trim().split('\n').slice(0, 4).join(' ') });
    done();
  });
});
const queue = [...jobs];
await Promise.all(Array.from({ length: Math.max(1, availableParallelism()) }, async () => { while (queue.length) await play(queue.shift()); }));
// The order they finish in is luck; the files should not be.
raids.sort((a, b) => a.map - b.map || a.level - b.level || a.hands.localeCompare(b.hands) || a.dodo - b.dodo || a.trip - b.trip);
crashes.sort((a, b) => a.again.localeCompare(b.again));

// ── count ──
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const mid = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const share = (a, f) => (a.length ? a.filter(f).length / a.length : 0);
const tally = (a, key) => { const t = {}; for (const r of a) t[key(r)] = (t[key(r)] || 0) + 1; return Object.entries(t).sort((x, y) => y[1] - x[1]); };
const won = (r) => r.end === 'won';
const round = (x, d = 3) => +x.toFixed(d);
// How far the true rate may be from the one seen. Raids of one dodo hang together, so dodos are the sample, not raids.
const rate = (a) => {
  const by = Object.values(Object.groupBy(a, (r) => r.again)).map((g) => share(g, won)), m = share(a, won);
  const sd = Math.sqrt(mean(by.map((x) => (x - mean(by)) ** 2)));
  return { raids: a.length, home: round(m), give: round(by.length > 1 ? 1.96 * sd / Math.sqrt(by.length - 1) : 1) };
};
const zoneOf = (map, x, z) => maps[map].zones.find((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1)?.name
  || `Open country near ${maps[map].zones.map((q) => [q.name, Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1))]).sort((a, b) => a[1] - b[1])[0][0].replace(/^The /, 'the ')}`;
// Points within reach of each other are one spot. `raids` counts raids, so one unlucky dodo is not ten faults.
const spots = (pts, reach, least) => {
  const left = [...pts], res = [];
  while (left.length) {
    let best = null;
    const cells = {};
    for (const p of left) (cells[`${Math.round(p.x)},${Math.round(p.z)}`] ||= []).push(p);
    for (const c of Object.values(cells)) if (!best || c.length > best.length) best = c;
    const cx = mean(best.map((p) => p.x)), cz = mean(best.map((p) => p.z));
    const near = left.filter((p) => Math.hypot(p.x - cx, p.z - cz) <= reach);
    const n = new Set(near.map((p) => p.id)).size;
    if (n < least) { if (best.length < least) break; }
    if (n >= least) res.push({ x: round(cx, 1), z: round(cz, 1), raids: n, times: near.length, again: near[0].again, trip: near[0].trip, t: near[0].t, near });
    for (const p of near) left.splice(left.indexOf(p), 1);
    if (!near.length) break;
  }
  return res.sort((a, b) => b.raids - a.raids);
};

const BREEDS = ['clerk', 'auditor', 'macaque', 'bailiff', 'Factor', 'Chief Bailiff', 'Tracker', 'Cartographer', 'temp'];
const summary = { seed, dodos, trips, raids: raids.length, crashes, broken: raids.filter((r) => r.broken || r.end === 'stalled').map((r) => ({ again: r.again, trip: r.trip, what: r.broken || 'still out after 25 minutes' })), places: {} };
for (const p of PLACES) {
  const all = raids.filter((r) => r.map === p), fair = all.filter((r) => r.level === 1), lost = fair.filter((r) => !won(r));
  // A raid may walk on and end in another place. It counts for the one it began in, but where it ended is not on this map.
  const stayed = (r) => r.ended === r.map, fell = lost.filter(stayed);
  const id = (r) => `${r.again}#${r.trip}`;
  const pts = (key) => all.flatMap((r) => r[key].map((q) => ({ ...q, id: id(r), again: r.again, trip: r.trip })));
  const strip = ({ near, ...s }) => s;
  const s = summary.places[p] = {
    name: maps[p].name,
    hands: Object.fromEntries(HANDS.map((h) => { const a = fair.filter((r) => r.hands === h); return [h, { ...rate(a), first: rate(a.filter((r) => r.trip === 0)) }]; })),
    levels: Object.fromEntries(LEVELS.map((l, i) => [l, rate(all.filter((r) => r.level === i && r.hands === 'steady'))])),
    // Half of them take what is nearest and leave. The other half come for one of the good containers.
    style: { near: rate(fair.filter((r) => !r.deep)), deep: rate(fair.filter((r) => r.deep)) },
    trip: Array.from({ length: trips }, (_, t) => round(share(fair.filter((r) => r.trip === t), won))),
    minutes: round(mean(fair.map((r) => r.time)) / 60, 1),
    causes: tally(lost, (r) => r.cause).map(([k, n]) => [k, round(n / lost.length)]),
    where: tally(fell, (r) => zoneOf(p, r.x, r.z)).map(([k, n]) => [k, round(n / fell.length)]),
    starts: tally(fair, (r) => `${r.sx},${r.sz}`).map(([k]) => { const a = fair.filter((r) => `${r.sx},${r.sz}` === k); return { at: k, near: zoneOf(p, a[0].sx, a[0].sz), ...rate(a) }; }),
    early: round(share(lost, (r) => r.time < 30)),
    exits: maps[p].exits.map((e, i) => [e.name, round(share(fair.filter((r) => won(r) && stayed(r)), (r) => r.exit === i))]),
    // Loot: what came home against what went out, and dodos with nothing left.
    gain: Object.fromEntries(HANDS.map((h) => { const a = fair.filter((r) => r.hands === h); return [h, { home: mid(a.filter(won).map((r) => r.gain)), all: Math.round(mean(a.map((r) => r.gain))) }]; })),
    poor: round(share(fair.filter(won), (r) => r.gain <= 0)),
    bare: round(fair.reduce((n, r) => n + r.bare, 0) / fair.reduce((n, r) => n + r.opened, 0)),
    begged: round(share(fair, (r) => r.begged)),
    moved: fair.filter((r) => !stayed(r)).length,
    deaths: spots(fell.map((r) => ({ x: r.x, z: r.z, id: id(r), again: r.again, trip: r.trip, t: r.time })), 4, 4).slice(0, 8).map((q) => ({ ...strip(q), place: zoneOf(p, q.x, q.z) })),
    stuck: spots(pts('snags'), 2, 2).slice(0, 12).map((q) => ({ ...strip(q), what: tally(q.near, (n) => n.kind)[0][0], place: zoneOf(p, q.x, q.z) })),
    pinned: spots(pts('pinned'), 2, 3).slice(0, 12).map((q) => ({ ...strip(q), who: tally(q.near, (n) => BREEDS[n.breed]).map(([k]) => k), long: mid(q.near.map((n) => n.long)), wet: round(share(q.near, (n) => n.wet), 2), place: zoneOf(p, q.x, q.z) })),
    pins: round(share(all, (r) => r.pins > 0)),
  };
  // What each container is worth when somebody gets to it. The better ones should pay for the walk.
  const loot = maps[p].spots.map(() => []);
  for (const r of fair) for (const [i, v] of r.held) loot[i].push(v);
  s.loot = maps[p].spots.map(([x, z, kind, tier], i) => ({ x, z, kind, tier, opened: loot[i].length, worth: Math.round(mean(loot[i])), place: zoneOf(p, x, z) }));
  const zones = Object.groupBy(s.loot.filter((q) => q.opened), (q) => q.place);
  s.zones = Object.entries(zones).map(([name, q]) => ({ name, containers: q.length, each: Math.round(mean(q.map((c) => c.worth))), opened: q.reduce((n, c) => n + c.opened, 0), died: fell.filter((r) => zoneOf(p, r.x, r.z) === name).length })).sort((a, b) => b.each - a.each);
  s.never = s.loot.filter((q) => !q.opened).length;
}

// ── compare with an earlier run ──
summary.changes = [];
if (before && existsSync(before)) {
  const old = JSON.parse(readFileSync(before, 'utf8'));
  for (const p of PLACES) for (const h of HANDS) {
    const a = old.places[p]?.hands[h], b = summary.places[p].hands[h];
    // Only what luck does not explain.
    if (a && Math.abs(a.home - b.home) > Math.hypot(a.give, b.give)) summary.changes.push({ place: summary.places[p].name, hands: h, was: a.home, now: b.home });
  }
  for (const p of PLACES) for (const key of ['stuck', 'pinned']) {
    const far = (q, list) => !list.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 4);
    for (const q of summary.places[p][key]) if (old.places[p] && q.raids >= 5 && far(q, old.places[p][key])) summary.changes.push({ place: summary.places[p].name, fresh: key, x: q.x, z: q.z, raids: q.raids });
  }
}

writeFileSync(join(out, 'raids.jsonl'), raids.map((r) => JSON.stringify(r)).join('\n') + '\n');
writeFileSync(join(out, 'summary.json'), JSON.stringify(summary, null, 1));
const page = readFileSync(join(root, 'scripts/robots.html'), 'utf8');
const dots = Object.fromEntries(PLACES.map((p) => [p, raids.filter((r) => r.map === p && r.level === 1 && !won(r) && r.ended === p).map((r) => [r.x, r.z])]));
const data = JSON.stringify({ day: new Date().toISOString().slice(0, 10), summary, maps, dots }).replace(/</g, '\\u003c');
writeFileSync(join(out, 'index.html'), page.replace('/*DATA*/null', () => data));

// ── say it in the terminal too ──
const pc = (x) => `${Math.round(x * 100)}%`;
console.log(`${raids.length} raids, ${crashes.length} crashes, ${summary.broken.length} broken`);
for (const c of [...crashes, ...summary.broken].slice(0, 10)) console.log('  ', c.again, 'trip', c.trip, c.says || c.what);
for (const p of PLACES) {
  const s = summary.places[p];
  console.log(`\n${s.name}: home ${HANDS.map((h) => `${h} ${pc(s.hands[h].home)} ±${Math.round(s.hands[h].give * 100)} (first raid ${pc(s.hands[h].first.home)})`).join(', ')}; ${Object.entries(s.levels).map(([l, r]) => `${l} ${pc(r.home)}`).join(', ')}; ${s.minutes} min`);
  console.log(`  nearest first ${pc(s.style.near.home)}, came for the good loot ${pc(s.style.deep.home)}`);
  console.log(`  trips ${s.trip.map(pc).join(' ')}; lost within 30 s ${pc(s.early)}`);
  console.log(`  killed by ${s.causes.slice(0, 7).map(([k, n]) => `${k} ${pc(n)}`).join(', ')}`);
  console.log(`  died at ${s.where.slice(0, 6).map(([k, n]) => `${k} ${pc(n)}`).join(', ')}`);
  console.log(`  starts ${s.starts.map((q) => `${q.at} (${q.near}) ${pc(q.home)}`).join(', ')}`);
  console.log(`  exits ${s.exits.map(([k, n]) => `${k} ${pc(n)}`).join(', ')}; gain ${HANDS.map((h) => `${h} ${s.gain[h].home}/${s.gain[h].all}`).join(', ')}; home for nothing ${pc(s.poor)}; empty ${pc(s.bare)}; begged ${pc(s.begged)}; never opened ${s.never}`);
  console.log(`  zones ${s.zones.map((z) => `${z.name} ${z.each}x${z.containers} died ${z.died}`).join('; ')}`);
  for (const q of s.stuck.slice(0, 8)) console.log(`  stuck: ${q.what} at ${q.x}, ${q.z} (${q.place}) in ${q.raids} raids; ${q.again} trip ${q.trip} at ${q.t} s`);
  for (const q of s.pinned.slice(0, 8)) console.log(`  staff walking on the spot: ${q.who.join(', ')} at ${q.x}, ${q.z} (${q.place}) in ${q.raids} raids, for ${q.long} s, ${pc(q.wet)} bound for the water; ${q.again} trip ${q.trip}`);
}
for (const c of summary.changes) console.log('changed:', JSON.stringify(c));
