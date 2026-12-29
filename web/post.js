// Carries a shared raid between players over the page's live room, where there is one.
// Everyone keeps one small note on the wall and rewrites it many times a second. A note holds everything the others
// have not confirmed yet, so one that goes missing costs nothing.
import { Rough } from './rough.js';
import { pace, settle, FRESH } from './pace.js';

const EVERY = 33, GONE = 6000, DOZE = 15000, VERSION = 1;
const SEATS = 2; // three or more need somebody to settle what a leaver did last; see TECHNICAL_ARCHITECTURE.md

const squeeze = async (s) => btoa(String.fromCharCode(...new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())));
const swell = async (s) => {
  const out = new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = [];
  // A friend's dodo is about 3 KB. Anything far bigger is not one.
  for (let n = 0; ;) { const { value, done } = await out.read(); if (done) break; if ((n += value.length) > 200000) throw new Error('too long'); parts.push(value); }
  return new Blob(parts).text();
};
const pack = (words) => btoa(String.fromCharCode(...new Uint8Array(Uint32Array.from(words).buffer)));
const unpack = (s) => new Uint32Array(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
const count = (words) => { let n = 0; for (let i = 0; i < words.length; n++) i += 3 + (words[i] >>> 19); return n; };
const stamp = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** A place and a look, as `Sim.looks` gives them (`LOOKS` numbers, in game/sim/company.blood), from somebody else's machine. */
export const seen = (w) => (Array.isArray(w) && w.length === 12 && w.every((v) => Number.isInteger(v) && Math.abs(v) < 1e6) ? w : []);

/** Colour, vote and what is being said, as `App.badge` gives it (game/app/friends.blood). The game reads it; here it only has to be short. */
export const tagged = (t) => (typeof t === 'string' && t.length <= 160 ? t : '');

/** What the one in charge has chosen, from one number: 1 if friends can hurt each other, and twice which of `OUTINGS` (game/app/crew.blood) it is. */
export const rules = (f) => (Number.isInteger(f) && f >= 0 && f < 6 ? { pvp: (f & 1) === 1, night: f >> 1 } : { pvp: false, night: 0 });

export class Post {
  /** `room` as `claude.use('room')` gives it. `host` offers `name()`, `profile()`, `rules()`, `here()`, `tag()`, `show(lobby)`, `begin(seed, home, crew, pvp, again, night)`, and the game as `g`. */
  constructor(room, host, build) {
    this.room = room; this.host = host; this.build = build;
    this.peers = new Map(); this.me = ''; this.state = 0; this.note = null; this.raid = null; this.queue = [];
    this.last = 0; this.rough = new Rough(); this.rule = null;
    room.onPeers(({ peers }) => this.rough.pass(1, false, () => this.look(peers)), () => { this.state = 2; this.tell(); });
  }

  /** Come in and be seen, ready to go. */
  open() { return this.join(2); }
  /** Stay with the others in the Nest, without being ready. */
  stay() { return this.join(1); }

  async join(how) {
    this.want = how;
    // The last raid is still being told to the others. Come in when that is done.
    if (this.raid) return;
    const turn = this.turn = (this.turn || 0) + 1, p = how === 2 ? await squeeze(this.host.profile()) : null;
    if (turn !== this.turn || this.raid) return;
    this.pro = p; this.j ??= Date.now();
    this.note = { v: VERSION, b: this.build, n: this.host.name(), j: this.j, ...(p ? { p, h: stamp(p) } : {}), ...(this.rule ? { r: this.rule } : {}), f: this.host.rules(), ...this.about() };
    this.started = null;
    this.put(); this.tell();
  }

  /** Where this dodo stands in the Nest. The seconds show that somebody is still there. */
  about() { return { w: this.host.here(), g: (this.host.tag?.() ?? ''), c: Math.floor(performance.now() / 1000) }; }

  close() { this.want = 0; this.rule = null; if (this.raid) return; this.j = null; this.turn = (this.turn || 0) + 1; this.note = null; this.bye = 8; this.put(); }

  /** What the one in charge asked for: `kick 1`, `host 1`, `lock 1` or `lock 0`. It goes on their note, and everybody goes by it. */
  act(what) {
    const [how, n] = what.split(' '), all = this.circle(), who = all[Number(n)];
    if (!this.note || all[0]?.id !== this.me) return;
    const r = this.rule ?? { no: [], only: null, up: null, n: 0 };
    if (how === 'kick' && who && who.id !== this.me) r.no = [...r.no, who.id].slice(-20);
    else if (how === 'lock') r.only = n === '1' ? all.map((q) => q.id) : null;
    else if (how === 'host' && who) r.up = who.id;
    else return;
    // Whoever was put in charge last is in charge, so each change counts one further than any before it.
    r.n = Math.max(r.n, ...[...this.peers.values()].map((q) => Number(q.note?.r?.n) || 0)) + 1;
    this.rule = r; this.note.r = { ...r };
    this.put(); this.tell();
  }

  /** Who is in charge: the first to come, or whoever they, or the one after them, put in their place. */
  lead(all) {
    let head = all[0], n = 0;
    for (const q of all) { const r = q.r; if (!r?.up || !(Number(r.n) > n)) continue; const to = all.find((p) => p.id === r.up); if (to) { head = to; n = Number(r.n); } }
    return head;
  }

  /** Everyone in the party: the one in charge, then the rest as they came. Those still out keep their place. */
  circle() {
    const now = performance.now();
    const all = [...this.peers].filter(([, q]) => q.note && q.note.b === this.build && (q.note.p || q.note.w || q.note.t) && now - q.at < DOZE).map(([id, q]) => ({ id, ...q.note }));
    if (this.note && this.me) all.push({ id: this.me, ...this.note });
    all.sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1));
    if (!all.length) return all;
    const head = this.lead(all), r = head.r ?? {}, no = Array.isArray(r.no) ? r.no : [], only = Array.isArray(r.only) ? r.only : null;
    this.shut = head.id !== this.me && (no.includes(this.me) || !!only && !only.includes(this.me));
    return [head, ...all.filter((q) => q !== head && !no.includes(q.id) && (!only || only.includes(q.id)))].slice(0, SEATS);
  }

  tell() {
    if (this.raid || !this.note) return;
    const all = this.circle(), me = all.findIndex((q) => q.id === this.me);
    const odd = [...this.peers.values()].some((q) => q.note?.j && q.note.b !== this.build);
    this.host.show({ state: this.state === 2 ? 2 : !this.me ? 0 : me < 0 ? (this.shut ? 6 : 5) : odd ? 3 : 1, me: me < 0 ? 9 : me, code: '', ...rules(all[0]?.f), locked: !!all[0]?.r?.only, seats: all.map((q) => ({ name: String(q.n).slice(0, 40), state: q.t ? 2 : q.p ? 1 : 0, at: seen(q.w), tag: tagged(q.g) })) });
  }

  look(peers) {
    const now = performance.now(), here = new Set();
    this.me = peers.find((p) => p.sameTab)?.peer ?? this.me;
    for (const p of peers) {
      if (p.sameTab || p.kind !== 'viewer') continue;
      here.add(p.peer);
      const q = this.peers.get(p.peer) ?? {}, note = p.presence?.note ?? null;
      // Once the raid has begun for somebody, only news of it counts: a dodo walking about at home is not in it any more.
      const text = JSON.stringify(note), out = this.raid && q.took !== undefined && note?.t?.[0] !== this.raid.id;
      if (text !== q.text) { q.text = text; if (!out) q.at = now; }
      q.note = note && note.v === VERSION ? note : null;
      this.peers.set(p.peer, q);
    }
    for (const id of this.peers.keys()) if (!here.has(id)) this.peers.delete(id);
    if (this.state !== 1) this.state = 1;
    try { this.take(now); } catch (e) { console.warn('A note made no sense.', e); }
    this.tell();
  }

  /** The one in charge says who goes, and with what. */
  go() {
    const all = this.circle();
    if (this.raid || all.length < 2 || all[0].id !== this.me || all.some((q) => !q.p || q.t)) return;
    this.note.go = { s: Array.from(crypto.getRandomValues(new Uint32Array(2))), who: all.map((q) => q.id), h: all.map((q) => q.h), f: this.note.f };
    this.put();
    this.begin(this.note.go);
  }

  async begin(go) {
    const id = `${go.s}`, home = go.who.indexOf(this.me);
    if (this.started === id || home < 0) return;
    const notes = go.who.map((w) => (w === this.me ? this.note : this.peers.get(w)?.note));
    // Start only when everybody would start from the same thing.
    if (notes.some((q, i) => !q?.p || stamp(q.p) !== go.h[i])) return;
    this.started = id;
    let crew;
    try { crew = await Promise.all(notes.map(async (q) => ({ name: String(q.n).slice(0, 40), profile: await swell(q.p) }))); } catch { crew = null; }
    if (!crew || !this.host.begin(go.s, home, crew, rules(go.f).pvp, false, rules(go.f).night)) { this.started = null; return; }
    this.raid = { id, home, who: go.who, from: 0, left: new Set() };
    this.queue = []; this.want = 0;
    // What they had confirmed belongs to the raid before. Their silence counts from here: a note does not change while its owner waits to set out.
    const now = performance.now();
    for (const q of this.peers.values()) { q.wants = q.took = q.ahead = q.said = undefined; q.at = now; }
  }

  /** What is on the others' notes for this raid. */
  take(now) {
    if (!this.raid) {
      if (this.note) for (const [id, q] of this.peers) if (q.note?.go && Array.isArray(q.note.go.who) && q.note.go.who[0] === id && q.note.go.who.length <= SEATS) this.begin(q.note.go);
      return;
    }
    const r = this.raid, g = this.host.g;
    r.who.forEach((id, seat) => {
      if (seat === r.home || r.left.has(seat)) return;
      const q = this.peers.get(id), t = q?.note?.t;
      if (!t || t[0] !== r.id) return;
      if (t[2] && q.took !== t[2] + t[1]) { q.took = t[2] + t[1]; const w = unpack(t[2]), news = new Uint32Array(w.length + 1); news[0] = t[1]; news.set(w, 1); g.heard(seat, news); }
      if (q.wants !== q.note.a && Array.isArray(q.note.a)) {
        // How far this copy runs ahead of what it has heard, against the same for them: half the difference is the gap between the clocks.
        const mine = r.from + this.queue.length, theirs = t[1] + (t[2] ? count(unpack(t[2])) : 0);
        if (q.said !== theirs) { q.said = theirs; q.spoke = now; }
        q.ahead = settle(q.ahead, ((mine - theirs) - (theirs - (Number(q.note.a[r.home]) || 0))) / 2);
      }
      q.wants = q.note.a;
      // They went home, and everything they did before that is here.
      if (q.note.out !== undefined && (g.shared()?.next[seat] ?? 0) >= q.note.out) { r.left.add(seat); g.left(seat); }
    });
  }

  /** Once a frame: gather what this player did, and rewrite the note if it is time. */
  tick(now) {
    if (this.raid) this.send(now);
    // A farewell is said several times, since one that goes missing would leave a ghost in the Nest.
    if (now - this.last < EVERY || !this.note && !(this.bye-- > 0)) return;
    this.last = now;
    if (!this.raid && this.note) { this.note = { ...this.note, ...this.about() }; this.tell(); }
    this.put();
  }

  send(now) {
    const r = this.raid, g = this.host.g, how = g.shared();
    if (how) {
      const news = g.news();
      // Three words to a turn, and one more for each order; the count is in the first.
      if (news) for (let i = 1; i < news.length;) { const n = 3 + (news[i] >>> 19); this.queue.push(news.slice(i, i + n)); i += n; }
      r.next = how.next;
      for (const [seat, id] of r.who.entries()) {
        if (seat === r.home || r.left.has(seat)) continue;
        const q = this.peers.get(id);
        // Gone from the page, or here but silent, as a phone in a pocket is. Or they have already gone on without us.
        if (!q) { r.lost ??= now; } else r.lost = null;
        if (r.lost ? now - r.lost > GONE : now - q.at > GONE || q.note?.t?.[0] === r.id && q.note.x?.includes(r.home)) { r.left.add(seat); g.left(seat); }
      }
      this.how = how;
    } else if (r.out === undefined) { r.out = r.from + this.queue.length; r.bye = now; }
    // Whatever everyone has confirmed need not be said again.
    let sure = Infinity;
    r.who.forEach((id, seat) => { if (seat !== r.home && !r.left.has(seat)) { const w = this.peers.get(id)?.wants; sure = Math.min(sure, Array.isArray(w) ? Number(w[r.home]) || 0 : 0); } });
    if (sure === Infinity) sure = r.from + this.queue.length;
    const drop = Math.max(0, Math.min(this.queue.length, sure - r.from));
    this.queue.splice(0, drop); r.from += drop;
    const words = this.queue.flatMap((t) => Array.from(t));
    // The profile stays up until the others have it: they cannot begin without it.
    const begun = r.who.every((id, seat) => seat === r.home || r.left.has(seat) || Array.isArray(this.peers.get(id)?.wants));
    this.note = { v: VERSION, b: this.build, n: this.note.n, j: this.note.j, t: [r.id, r.from, words.length ? pack(words) : ''], a: r.next, x: [...r.left], c: Math.floor(now / 1000), ...(this.note.r ? { r: this.note.r } : {}), ...(begun ? {} : { p: this.pro, h: this.note.h, go: this.note.go }), ...(r.out === undefined ? {} : { out: r.out }) };
    // Home again: stay long enough for the last of it to be heard.
    if (r.out !== undefined && (!this.queue.length && now - r.bye > 1000 || now - r.bye > GONE)) { this.raid = null; if (this.want) { this.note = null; this.put(); this.join(this.want); } else this.close(); }
  }

  /** How fast this copy should run, 1 being normal. */
  get pace() {
    const r = this.raid;
    return r ? pace(Math.max(0, ...r.who.map((id, seat) => { const q = this.peers.get(id); return seat === r.home || r.left.has(seat) || !q || !(performance.now() - q.spoke < FRESH) ? 0 : q.ahead ?? 0; }))) : 1;
  }

  /** How old the latest news is, in milliseconds, from whoever is furthest behind. Null when not out together. */
  delay() {
    const r = this.raid, n = r && this.how?.next;
    if (!n || r.out !== undefined) return null;
    const others = n.filter((_, seat) => seat !== r.home && !r.left.has(seat));
    return others.length ? Math.max(0, r.from + this.queue.length - Math.min(...others)) * 1000 / 60 : null;
  }

  put() { const note = this.note; this.rough.pass(0, !note?.t, () => this.room.presence({ note }).catch(() => {})); }
}
