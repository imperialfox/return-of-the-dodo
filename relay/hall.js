// One party of up to four: who is waiting, and every turn of the raid they are on, in one order for everybody.
// It passes messages on and knows nothing of the game. No network calls here, so it can be tested by itself.
export const SEATS = 4, VERSION = 1;
const GONE = 6000;        // silent this long, and the others go on without them
const AHEAD = 120;        // ticks between hearing that somebody is back and their first turn, so that no copy has got there yet
const BIG = 60000, LONG = 4000, KEEP = 24e6, FAST = 80;
const NEAR = 12; // numbers in where a dodo stands and what it wears
const LIVE = 0, AWAY = 1, HOME = 2;

const text = (v, max) => typeof v === 'string' && v.length <= max;
/** What the one in charge has chosen: see `rules` in web/post.js. */
const ruled = (v) => Number.isInteger(v) && v >= 0 && v < 6;
const count = (v) => Number.isInteger(v) && v >= 0 && v < 1e8;

/** How many turns are in a packed list: three words each, and one more for every order. Or -1 if it is not one. */
export const turns = (packed) => {
  let raw; try { raw = atob(packed); } catch { return -1; }
  if (raw.length % 4) return -1;
  const word = (i) => (raw.charCodeAt(i * 4) | raw.charCodeAt(i * 4 + 1) << 8 | raw.charCodeAt(i * 4 + 2) << 16 | raw.charCodeAt(i * 4 + 3) << 24) >>> 0;
  let n = 0, i = 0;
  for (; i < raw.length / 4; n++) i += 3 + (word(i) >>> 19);
  return i === raw.length / 4 ? n : -1;
};

export class Hall {
  constructor(now = Date.now, dice = () => Array.from(crypto.getRandomValues(new Uint32Array(2)))) {
    this.now = now; this.dice = dice;
    this.here = new Map(); // socket → who is on it
    this.raid = null;
    this.no = new Set(); // sent out by whoever was in charge
    this.shut = false; // nobody new comes in
    this.first = new Map(); // who came first, for as long as the party lasts: it does not change when somebody's line drops
  }

  /** Something a player sent. `sock` offers `send(text)` and `close()`. */
  hear(sock, data) {
    const t = this.now(), p = this.here.get(sock);
    if (typeof data !== 'string' || data.length > (p && !data.startsWith('{"k":"set"') ? LONG : BIG)) return this.drop(sock);
    let m; try { m = JSON.parse(data); } catch { return this.drop(sock); }
    if (!m || typeof m !== 'object') return this.drop(sock);
    if (!p) return m.k === 'hi' ? this.enter(sock, m, t) : this.drop(sock);
    // Twenty a second is normal; a burst after a pause is fine; a flood is not.
    p.spare = Math.min(FAST * 5, p.spare + (t - p.at) * FAST / 1000) - 1; p.at = t;
    if (p.spare < 0) return this.drop(sock);
    if (m.k === 't') this.turn(p, m);
    else if (m.k === 'go') this.go(p);
    else if (m.k === 'set') this.set(p, m);
    else if (m.k === 'at') this.stand(p, m);
    else if (m.k === 'kick' || m.k === 'host' || m.k === 'lock') this.rule(p, m);
    else if (m.k === 'home') this.leave(p.id, HOME);
    this.sweep(t);
  }

  enter(sock, m, t) {
    if (m.v !== VERSION || !text(m.id, 40) || m.id.length < 16 || !text(m.b, 16) || !text(m.n, 40) || !text(m.p, 50000) || !ruled(m.f)) return this.drop(sock);
    // The same player again: the new line replaces the old one.
    for (const [s, q] of this.here) if (q.id === m.id) { this.here.delete(s); s.close(); }
    const p = { id: m.id, b: m.b, n: m.n, p: m.p, f: m.f, r: m.at === undefined && m.r !== 0, w: null, j: this.first.get(m.id) ?? t, at: t, spare: FAST * 5, sock };
    const r = this.raid, seat = r ? r.who.indexOf(m.id) : -1;
    if (seat < 0 && this.here.size && (this.no.has(m.id) || this.shut && !this.first.has(m.id))) { sock.send('{"k":"out"}'); return sock.close(); }
    if (seat < 0 && this.here.size >= SEATS) { sock.send('{"k":"full"}'); return sock.close(); }
    this.here.set(sock, p); this.first.set(m.id, p.j);
    // Done with the raid, though word of it may have been lost with the line.
    if (m.h === 1) this.leave(m.id, HOME);
    if (seat >= 0 && r.state[seat] !== HOME && r.b === m.b) this.back(p, seat, m.at);
    else { if (m.at !== undefined) p.sock.send('{"k":"over"}'); this.tell(); }
  }

  /** Back into a raid. With `at`, the number of messages they already have, a short gap is simply filled. */
  back(p, seat, at) {
    const r = this.raid, say = (m) => p.sock.send(JSON.stringify(m));
    if (!r.log) { say({ k: 'over' }); return this.tell(); }
    const short = r.state[seat] === LIVE && count(at) && at <= r.log.length;
    if (!short) {
      this.leave(p.id, AWAY);
      const from = Math.max(...r.count) + AHEAD;
      r.state[seat] = LIVE; r.count[seat] = from;
      this.note({ k: 'back', s: seat, at: from }, p);
      say({ k: 'go', s: r.s, home: seat, crew: r.crew, pvp: r.pvp, again: true });
    }
    for (const line of short ? r.log.slice(at) : r.log) p.sock.send(line);
    say({ k: 'live', next: r.count[seat] });
  }

  /** The party, the first to come first. That one is in charge. Those still out keep their place. */
  circle() {
    const all = [...this.here.values()].sort((a, b) => a.j - b.j);
    return all.filter((p) => p.b === all[0].b).slice(0, SEATS);
  }

  /** Ready to go, with this dodo, or not. */
  set(p, m) {
    if (this.seated(p) || m.p !== undefined && !text(m.p, 50000)) return;
    if (m.p !== undefined) p.p = m.p;
    if (text(m.n, 40)) p.n = m.n;
    if (ruled(m.f)) p.f = m.f;
    p.r = m.r === 1; this.tell();
  }

  /** Where a dodo stands in the Nest, for the others there. */
  stand(p, m) {
    if (this.seated(p) || !Array.isArray(m.w) || m.w.length > NEAR || !m.w.every(Number.isInteger)) return;
    p.w = m.w; p.g = text(m.g, 160) ? m.g : '';
    const i = this.circle().indexOf(p), line = JSON.stringify({ k: 'at', i, w: m.w, g: p.g });
    if (i >= 0) for (const q of this.here.values()) if (q !== p && !this.seated(q)) q.sock.send(line);
  }

  /** What only the one in charge may ask, and only between raids: on a raid the game has its own way of saying it. */
  rule(p, m) {
    const all = this.circle(), q = all[m.i];
    if (all[0] !== p || this.seated(p)) return;
    if (m.k === 'lock') this.shut = m.i === 1;
    else if (!q || q === p || this.seated(q)) return;
    else if (m.k === 'host') { q.j = p.j - 1; this.first.set(q.id, q.j); }
    else { this.no.add(q.id); q.sock.send('{"k":"out"}'); this.here.delete(q.sock); q.sock.close(); }
    this.tell();
  }

  seated(p) { const r = this.raid, i = r ? r.who.indexOf(p.id) : -1; return i >= 0 && r.state[i] === LIVE; }

  tell() {
    const all = this.circle(), out = !!this.raid && this.raid.state.includes(LIVE);
    for (const p of this.here.values()) if (!this.seated(p)) p.sock.send(JSON.stringify({ k: 'lobby', me: all.indexOf(p), seats: all.map((q) => q.n), s: all.map((q) => (this.seated(q) ? 2 : q.r ? 1 : 0)), w: all.map((q) => q.w ?? []), g: all.map((q) => q.g ?? ''), shut: this.shut, pvp: all[0]?.f, odd: all.length < this.here.size, out }));
  }

  go(p) {
    const all = this.circle();
    if (all.length < 2 || all[0] !== p || all.some((q) => !q.r) || this.raid?.state.includes(LIVE)) return;
    const crew = all.map((q) => ({ n: q.n, p: q.p }));
    this.raid = { s: this.dice(), b: p.b, who: all.map((q) => q.id), crew, pvp: p.f, log: [], size: 0, count: all.map(() => 0), state: all.map(() => LIVE) };
    for (const q of all) { q.r = false; q.w = null; }
    all.forEach((q, home) => q.sock.send(JSON.stringify({ k: 'go', s: this.raid.s, home, crew, pvp: p.f })));
    this.tell();
  }

  turn(p, m) {
    if (!this.seated(p) || !count(m.f) || !text(m.w, LONG)) return;
    const r = this.raid, seat = r.who.indexOf(p.id), n = turns(m.w);
    // Said twice after a gap, or out of order: only what follows on counts.
    if (n < 1 || m.f !== r.count[seat]) return;
    r.count[seat] += n;
    this.note({ k: 't', s: seat, f: m.f, w: m.w });
  }

  /** Put it in the raid's one order and pass it on. The sender gets it too, as proof that it arrived. */
  note(m, but) {
    const r = this.raid, line = JSON.stringify(m);
    if (r.log) { r.log.push(line); if ((r.size += line.length) > KEEP) r.log = null; } // too long to come back into
    for (const q of this.here.values()) if (q !== but && this.seated(q)) q.sock.send(line);
  }

  leave(id, how) {
    const r = this.raid, seat = r ? r.who.indexOf(id) : -1;
    if (seat < 0 || r.state[seat] === HOME) return;
    const was = r.state[seat];
    r.state[seat] = how;
    if (was === LIVE) this.note({ k: 'left', s: seat });
    this.tell();
  }

  /** Those who have gone quiet. Only those still playing care, so it is enough to look when one of them speaks. */
  sweep(t) {
    const r = this.raid;
    if (!r) return;
    r.seen ??= r.who.map(() => t);
    for (const p of this.here.values()) { const i = r.who.indexOf(p.id); if (i >= 0) r.seen[i] = Math.max(r.seen[i], p.at); }
    r.who.forEach((id, i) => { if (r.state[i] !== LIVE || t - r.seen[i] <= GONE) return;
      this.leave(id, AWAY);
      // Their line may be open still, on a phone that is asleep. They read this when it wakes, and come back.
      for (const p of this.here.values()) if (p.id === id) p.sock.send('{"k":"away"}');
    });
  }

  drop(sock) { this.here.delete(sock); sock.close(); this.tell(); }

  /** The line is closed. In a raid their seat is kept a while. */
  gone(sock) {
    if (!this.here.delete(sock)) return;
    // Nobody left to play it: forget it.
    if (!this.here.size && this.raid && !this.raid.state.includes(LIVE)) this.raid = null;
    if (!this.here.size && !this.raid) { this.first.clear(); this.no.clear(); this.shut = false; }
    this.tell();
  }
}
