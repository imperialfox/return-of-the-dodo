// Shared raids by themselves, without a browser: the real game, the real relay rules and the real post between them, on a clock of its own.
// Two to four players press things at random while lines drop, phones fall asleep and pages are reloaded.
// Afterwards nobody may be stuck, and everybody must have had the same raid. Then they all go home, with the same mishaps,
// find each other in the Nest and go out again.
// node tests/wire.mjs [seed] [parties] [pictures]   needs: scripts/build.sh   Any seed can be played again.
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

const first = +process.argv[2] || 1, parties = +process.argv[3] || 12, LONG = +process.argv[4] || 4000, W = 1280, H = 720;
const natural = globalThis.setTimeout, nap = (ms) => new Promise((r) => natural(r, ms));

if (parties > 1) {
  let bad = 0;
  const queue = Array.from({ length: parties }, (_, i) => first + i);
  const one = (seed) => new Promise((done) => execFile(process.execPath, [fileURLToPath(import.meta.url), seed, 1, LONG], { timeout: 240000 }, (err, out) => { if (err) bad++; console.log(out.trim() || `FAIL  wire: seed ${seed} never ended`); done(); }));
  await Promise.all(Array.from({ length: availableParallelism() }, async () => { while (queue.length) await one(queue.shift()); }));
  console.log(bad ? `wire: ${bad} FAILED` : 'wire: all passed'); process.exit(bad ? 1 : 0);
}

// Dice and a clock that are the same every time.
let dice = first * 7919 + 13, clock = 1000, timers = [];
const rnd = () => { dice = (dice * 1664525 + 1013904223) >>> 0; return ((dice ^ (dice >>> 13)) >>> 0) / 4294967296; }, pick = (n) => Math.floor(rnd() * n);
performance.now = () => clock;
globalThis.setTimeout = (f, ms = 0) => { timers.push({ at: clock + ms, f }); return timers.length; };
const log = [], note = (m) => log.push(`${Math.round(clock)} ${m}`);

let slot = null, turn = null, opening = 0; // what the tab remembers, whose turn it is, and pictures for which the real clock is needed as well
globalThis.sessionStorage = { getItem: () => slot, setItem() {} };
globalThis.location = { hash: '#ABCDEF', origin: '', pathname: '/' };
globalThis.history = { replaceState() {} };

const { Hall } = await import('../relay/hall.js'), { Wire } = await import('../web/wire.js'), { Game } = await import('../web/bridge.js');
const hall = new Hall(() => clock, () => [first, 77]), late = () => 5 + rnd() * 120;

/** A line to the relay. Everything takes a while and keeps its order. */
globalThis.WebSocket = class {
  readyState = 0; up = 0; down = 0; inbox = [];
  constructor() {
    this.far = { send: (m) => { this.down = Math.max(this.down, clock + late()); setTimeout(() => this.inbox.push(m), this.down - clock); }, close: () => setTimeout(() => this.cut(), late()) };
    if (turn.offline > clock) setTimeout(() => this.cut(), 500);
    else setTimeout(() => { if (this.readyState) return; this.readyState = 1; opening = 6; this.onopen?.(); }, late());
  }
  send(m) { this.up = Math.max(this.up, clock + late()); setTimeout(() => { if (!this.gone) hall.hear(this.far, m); }, this.up - clock); }
  close() { this.readyState = 3; if (!this.gone) setTimeout(() => { this.gone = true; hall.gone(this.far); }, late()); }
  cut() { if (this.readyState === 3) return; this.readyState = 3; this.gone = true; hall.gone(this.far); this.onclose?.(); }
  read() { while (this.inbox.length && this.readyState === 1) this.onmessage?.({ data: this.inbox.shift() }); }
};

const mod = await WebAssembly.compile(readFileSync(new URL('../dist/dodo.wasm', import.meta.url)));
const FLOATS = 63, WORDS = 12;
/** Everybody brings something to swing, each something else. */
const armed = (text, i) => { const p = JSON.parse(text); p.worn[5] = { ...p.worn[5], id: 54 + (first + i) % 5, n: 1 }; return JSON.stringify(p); };

class Player {
  asleep = 0; offline = 0; due = Infinity; alone = false;
  constructor(i) { this.i = i; this.load(); }
  /** Open the page, or load it again. */
  load() {
    const g = this.g = new Game(new WebAssembly.Instance(mod, {}).exports, [5 + this.i, 0]), id = `player-number-${this.i}-secret`;
    const give = (what, text) => { const d = new TextEncoder().encode(text), b = g.buf('text', d.length + 1, Uint8Array); b.view.set(d); g.guard(() => g.x.dodo_read(g.h, what, b.ptr, d.length)); };
    slot = this.slot ?? JSON.stringify({ id, code: 'ABCDEF' });
    const begin = (...a) => { if (!a[4]) this.alone = false; this.marks = new Map(); note(`${this.i} ${a[4] ? 'comes back' : 'sets out'}`); return g.setOut(...a); };
    const w = this.w = new Wire('ws://relay', { g, begin, name: () => `D${this.i}`, profile: () => armed(g.profile(), this.i), rules: () => 1, here: () => { g.guard(() => g.x.dodo_write(g.h, 11)); const b = g.bytes('out', 0); return JSON.parse(new TextDecoder().decode(b.data.slice(0, b.n))); }, show: (l) => give(3, JSON.stringify(l)) }, 'aa');
    w.keep = (raid) => { this.slot = JSON.stringify({ id, code: 'ABCDEF', raid }); };
    const alone = w.alone.bind(w); w.alone = () => { note(`${this.i} goes on alone`); this.alone = true; alone(); };
    this.aim = null; this.tap = 0;
    this.keys = this.mouse = this.was = 0; this.mx = W / 2; this.my = H / 2; this.marks = new Map();
  }
  reload() { const s = this.w.sock; this.w.sock = null; if (s) { s.onclose = null; s.close(); } this.load(); this.w.find(); }
  status() { const w = this.g.words('state', 2, 16).data; return { screen: w[0], asks: w[1], phase: w[6] }; }
  /** Put the mouse on a control and press it, if it is there. */
  press(id) { const v = this.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) { this.aim = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2, 4]; return true; } return false; }
  /** On the way home, and back to the others. `go`: may whoever is in charge set out? */
  homeward(go) {
    if (this.asleep > clock || this.aim || rnd() > 0.12) return;
    const { screen, phase } = this.status();
    if (screen === 12) { if (this.press(rnd() < 0.5 ? 950 : 952) || this.press(3463)) note(`${this.i} goes home`); }
    // A press meant for a panel that has just shut can land in the test room or in horde mode, which end by buttons of their own.
    else if (phase === 1) { if (!this.press(604) && !this.press(607) && !this.press(612)) this.tap = 38; }
    // It ended behind an open panel.
    else if (phase > 1) this.tap = 38;
    else if (screen !== 17) { turn = this; if (this.g.guard(() => this.g.x.dodo_say(this.g.h, 15)) === 1) this.w.open();
      // In the first trip once more, which starts in the Nest and has a way out of its own.
      else if (!this.press(3883)) this.tap = 38; }
    else if (go) this.press(1200);
    // Shutting the panel is not leaving.
    else if (rnd() < 0.1) this.tap = 38;
  }
  /** One picture, with something pressed or not. */
  step(still) {
    turn = this;
    if (this.asleep > clock) return;
    if (this.due <= clock) { this.due = Infinity; if (!this.alone) { note(`${this.i} reloads`); this.reload(); } }
    this.w.sock?.read();
    let hit = 0, more = 0;
    if (!still) {
      if (rnd() < 0.04) { this.keys = 0; for (const c of 'WASD') if (rnd() < 0.35) this.keys |= 1 << (c.charCodeAt(0) - 65); }
      if (rnd() < 0.05) { this.mx = rnd() * W; this.my = rnd() * H; }
      if (rnd() < 0.05) this.mouse = rnd() < 0.4 ? 1 : 0;
      if (rnd() < 0.05) hit = 1 << pick(32);
      if (rnd() < 0.02) more = 1 << pick(20);
    }
    const g = this.g, f = g.buf('in', FLOATS, Float32Array), k = g.buf('wd', WORDS, Uint32Array);
    f.view.fill(0, 0, FLOATS); f.view.set([W, H, 0, 0, 0, 0, this.mx, this.my]);
    k.view.fill(0, 0, WORDS); k.view.set([(this.keys | hit) >>> 0, more, hit >>> 0, more, this.mouse, this.mouse && !this.was ? 1 : 0, 0, 0, 1 | 16 | 64]);
    this.was = this.mouse;
    if (this.tap) { const n = this.tap, q = n >> 5; k.view[q] |= 1 << (n & 31); k.view[q + 2] |= 1 << (n & 31); this.tap = 0; }
    // The pointer arrives, the button goes down, and it comes up.
    if (this.aim) { const [x, y, n] = this.aim; f.view.set([x, y], 6); k.view[4] = n === 2 ? 1 : 0; k.view[5] = n === 2 ? 1 : 0; this.aim = n > 0 ? [x, y, n - 1] : null; }
    g.guard(() => g.x.dodo_frame(g.h, this.w.pace / 60, f.ptr, FLOATS, k.ptr, WORDS));
    const { asks } = this.status();
    if (asks & 64) this.w.open(); if (asks & 128) this.w.go(); if (asks & 256) this.w.close(); if (asks & 32768) this.w.stay();
    this.w.tick(clock);
    const how = g.shared();
    if (how?.markAt && this.w.raid && !this.w.raid.again) this.marks.set(how.markAt, how.mark);
  }
}

const all = Array.from({ length: 2 + pick(3) }, (_, i) => new Player(i));
const trouble = () => {
  const p = all[pick(all.length)], k = pick(6);
  if (p.asleep > clock) return;
  if (k === 0) { note(`${p.i} loses the line`); p.w.sock?.cut(); }
  if (k === 1) { p.offline = clock + rnd() * 12000; note(`${p.i} has no line until ${Math.round(p.offline)}`); p.w.sock?.cut(); }
  if (k === 2 || k === 3) { p.asleep = clock + rnd() * (k === 2 ? 3000 : 14000); note(`${p.i} sleeps until ${Math.round(p.asleep)}`); }
  if (k === 4) p.due = clock;
  if (k === 5) for (const q of all) if (rnd() < 0.8) q.due = clock + rnd() * 2500; // whatever it was, it happened to everybody
};
const pass = async (n, rough, still) => {
  for (let i = 0; i < n; i++) {
    clock += 1000 / 60;
    const due = timers.filter((t) => t.at <= clock).sort((a, b) => a.at - b.at);
    timers = timers.filter((t) => t.at > clock);
    for (const t of due) t.f();
    await new Promise((r) => setImmediate(r));
    for (const p of all) p.step(still);
    // Unpacking a friend's dodo happens elsewhere in the machine, on the real clock.
    if (opening > 0 || all.some((p) => p.w.lost || p.w.raid?.again || p.w.sock && p.w.sock.readyState !== 1)) { opening--; await nap(1); }
    if (rough && rnd() < 0.006) trouble();
  }
};

let bad = 0, why = '';
const fail = (m) => { bad++; why ||= m; note(`FAIL ${m}`); };
try {
  for (const p of all) { turn = p; p.w.open(); await pass(12, false, true); }
  await pass(60, false, true); turn = all[0]; all[0].w.go(); await pass(60, false, true);
  // Packing a dodo takes real time, which on a busy machine is more than this clock allows for.
  const together = () => all.every((p) => p.g.shared()?.crew === all.length);
  for (let i = 0; i < 300 && !together(); i++) { await nap(5); await pass(1, false, true); }
  if (!together()) fail('they did not all set out');
  let seconds = 0;
  const calm = () => { for (const p of all) { p.asleep = p.offline = 0; p.due = Infinity; } };
  const raid = async (long) => {
    await pass(long, true); calm(); await pass(1500);
    const was = all.map((p) => p.g.shared()?.ticks); await pass(300);
    all.forEach((p, i) => { const how = p.g.shared(); if (how && was[i] !== undefined && how.ticks - was[i] < 200) fail(`${i} is stuck at ${how.ticks}, having heard to ${how.next}`); if (how && !p.w.raid && !p.alone) fail(`${i} has lost the others`); });
    const marks = new Map();
    for (const p of all) if (!p.alone) for (const [at, m] of p.marks) { if (!marks.has(at)) marks.set(at, m); else if (marks.get(at) !== m) { fail(`${p.i} had another raid at ${at}`); break; } }
    seconds += marks.size;
  };
  await raid(LONG);
  for (let lap = 0; lap < 2 && !bad; lap++) {
    note('home');
    for (const p of all) p.keys = p.mouse = 0;
    for (let i = 0; i < 1500; i++) { for (const p of all) p.homeward(false); await pass(1, true, true); }
    calm(); let out = false;
    for (let i = 0; i < 6000 && !out; i++) { for (const p of all) p.homeward(i > 1200); await pass(1, false, true); out = all.every((p) => p.w.raid && p.g.shared()?.crew === all.length); }
    if (!out) { fail(`they do not find each other again: ${JSON.stringify(all.map((p) => ({ ...p.status(), raid: !!p.w.raid, crew: p.g.shared()?.crew, want: p.w.want, sock: p.w.sock?.readyState, lobby: p.w.lobby })))}`); break; }
    note('out again');
    await raid(LONG / 2);
  }
  console.log(`${bad ? 'FAIL' : 'pass'}  wire: seed ${first}, ${all.length} players, ${log.length} mishaps, ${seconds} seconds compared${why ? `: ${why}` : ''}`);
} catch (e) { bad++; console.log(`FAIL  wire: seed ${first}: ${e.stack.slice(0, 600)}`); }
if (bad) console.log(log.slice(-(+process.env.LINES || 40)).join('\n'));
process.exit(bad ? 1 : 0);
