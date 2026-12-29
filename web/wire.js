// Carries a shared raid between up to four players over the relay (relay/hall.js), which puts everything in one order.
// A line that drops is taken up again; someone away for longer is told the whole raid from the start and walks back in.
import { Rough } from './rough.js';
import { rules, seen, tagged } from './post.js';
import { pace, settle, FRESH } from './pace.js';

const EVERY = 50, VERSION = 1, ALONE = 30000, FULL = 200, KEPT = 1200, STEP = 100;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // nothing that looks like something else

const squeeze = async (s) => btoa(String.fromCharCode(...new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())));
const swell = async (s) => {
  const out = new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = [];
  // A friend's dodo is about 3 KB. Anything far bigger is not one.
  for (let n = 0; ;) { const { value, done } = await out.read(); if (done) break; if ((n += value.length) > 200000) throw new Error('too long'); parts.push(value); }
  return new Blob(parts).text();
};
const pack = (turns) => btoa(String.fromCharCode(...new Uint8Array(Uint32Array.from(turns.flatMap((t) => Array.from(t))).buffer)));
const unpack = (s) => new Uint32Array(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
const count = (words) => { let n = 0; for (let i = 0; i < words.length; n++) i += 3 + (words[i] >>> 19); return n; };
const some = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (v) => LETTERS[v % 32]).join('');
const SLOT = 'together';

export class Wire {
  /** `host` offers `name()`, `profile()`, `rules()`, `here()`, `tag()`, `show(lobby)`, `begin(seed, home, crew, pvp, again, night)`, and the game as `g`. */
  constructor(address, host, build) {
    this.address = address; this.host = host; this.build = build;
    this.sock = null; this.raid = null; this.lobby = null; this.wanted = false; this.last = 0; this.tried = 0; this.down = 0; this.rough = new Rough();
    let was; try { was = JSON.parse(sessionStorage.getItem(SLOT)); } catch { /* none */ }
    this.id = was?.id ?? some(24);
    this.code = location.hash.match(/^#([A-Z2-9]{6})$/)?.[1] ?? was?.code ?? null;
    // This page was in a raid when it was closed or reloaded.
    this.lost = !!was?.raid && was.code === this.code;
  }

  get invited() { return /^#[A-Z2-9]{6}$/.test(location.hash) && !this.lost; }
  keep(raid) { try { sessionStorage.setItem(SLOT, JSON.stringify({ id: this.id, code: this.code, raid })); } catch { /* then a reload does not come back */ } }

  /** Look for the raid this page was in. Answers when it is known whether there is one, or after three seconds. */
  find() { if (this.lost) { this.wanted = true; this.call(-1); this.until = performance.now() + 3000; } }

  /** Come in and be seen, ready to go. */
  open() { this.join(2); }
  /** Stay with the others in the Nest, without being ready. */
  stay() { this.join(1); }

  join(how) {
    this.want = how;
    if (this.raid) return; // when that is over
    this.code ??= some(6);
    history.replaceState(null, '', `#${this.code}`);
    this.wanted = true;
    if (this.sock?.readyState === 1 && this.lobby) { this.ready(); return; }
    this.lobby = null; this.tell(0);
    this.call();
  }

  /** Ready or not. Whoever is has to say what they bring. */
  async ready() {
    const r = this.want === 2 ? 1 : 0, s = this.sock, turn = this.turn = (this.turn || 0) + 1, p = r ? await squeeze(this.host.profile()) : undefined;
    if (s === this.sock && turn === this.turn) this.say({ k: 'set', r, f: this.host.rules(), n: this.host.name(), p });
  }

  close() { this.want = 0; if (this.raid) return; this.wanted = false; this.hang(); }
  hang() { const s = this.sock; this.sock = null; s?.close(); }
  go() { this.say({ k: 'go' }); }
  /** `join ABCDEF` goes to another party. The rest is for the relay, which does it only for whoever is in charge: `kick 1`, `host 1`, `lock 1` or `lock 0`. */
  act(what) {
    const [how, n] = what.split(' ');
    if (how === 'join') { const code = n.toUpperCase(); if (!/^[A-Z2-9]{6}$/.test(code) || this.raid) return; this.hang(); this.lobby = null; this.code = code; this.lost = false; this.keep(false); return; }
    this.say({ k: how, i: Number(n) });
  }
  link() { return `${location.origin}${location.pathname}#${this.code}`; }
  say(m) { if (this.sock?.readyState !== 1) return false; const s = this.sock; this.rough.pass(0, true, () => { if (s.readyState === 1) s.send(JSON.stringify(m)); }); return true; }

  /** Ring the relay. `at` is how much of the raid is known here, or -1 for nothing. */
  async call(at) {
    this.hang();
    this.tried = performance.now();
    const s = this.sock = new WebSocket(`${this.address}/party/${this.code}`), n = this.host.name(), f = this.host.rules(), p = squeeze(this.host.profile());
    s.onopen = async () => { const pro = await p; if (s === this.sock) this.say({ k: 'hi', v: VERSION, id: this.id, b: this.build, n, f, p: pro, at, ...(at === undefined ? { r: this.want === 2 ? 1 : 0, h: 1 } : {}) }); };
    // One at a time: beginning a raid takes a moment, and what follows must wait for it.
    let line = Promise.resolve();
    s.onmessage = (e) => this.rough.pass(1, true, () => { line = line.then(() => (s === this.sock ? this.hear(JSON.parse(e.data)) : null)).catch((err) => console.warn('The relay said something odd.', err)); });
    s.onclose = s.onerror = () => { if (s !== this.sock) return; this.sock = null; if (!this.raid && !(this.lobby?.state >= 5)) this.tell(2); };
  }

  tell(state, m) {
    this.lobby = { state, me: m && m.me < 0 || state >= 5 ? 9 : m?.me ?? 0, code: this.code ?? '', ...rules(m?.pvp), locked: !!m?.shut, seats: (m?.seats ?? []).map((name, i) => ({ name: String(name).slice(0, 40), state: Number(m.s?.[i]) || 0, at: seen(m.w?.[i]), tag: tagged(m.g?.[i]) })) };
    if (this.wanted && !this.raid) this.host.show(this.lobby);
  }

  async hear(m) {
    const r = this.raid;
    if (m.k === 'lobby') { if (!r) this.tell(m.odd ? 3 : m.out ? 4 : 1, m); return; }
    if (m.k === 'at') { const q = !r && this.lobby?.seats[m.i]; if (q) { q.at = seen(m.w); q.tag = tagged(m.g); if (this.wanted) this.host.show(this.lobby); } return; }
    if (m.k === 'full') { this.tell(5); return; }
    if (m.k === 'out') { this.tell(6); return; }
    if (m.k === 'over') { this.lost = false; if (r) this.alone(); else { this.keep(false); this.close(); } return; }
    if (m.k === 'go') {
      const crew = await Promise.all(m.crew.map(async (q) => ({ name: String(q.n).slice(0, 40), profile: await swell(q.p) })));
      this.lost = false;
      if (!this.host.begin(m.s, m.home, crew, rules(m.pvp).pvp, !!m.again, rules(m.pvp).night)) { this.close(); return; }
      this.raid = { home: m.home, heard: 0, post: [], mine: [], at: [], ahead: [], spoke: [], from: 0, live: !m.again, again: !!m.again, sent: 0 };
      this.down = 0; this.want = 0; this.keep(true);
      return;
    }
    if (!r) return;
    if (m.k === 'away') { this.call(-1); return; }
    if (m.k === 'live' && !r.again) { r.live = true; r.sent = m.next; this.down = 0; return; }
    if (m.k !== 'live') r.heard++;
    // The relay's order shows who is ahead of whom, the same for everybody.
    if (m.k === 't') { r.spoke[m.s] = performance.now(); r.at[m.s] = m.f + count(unpack(m.w)); if (m.s === r.home) r.at.forEach((n, i) => { if (i !== r.home) r.ahead[i] = settle(r.ahead[i], r.at[r.home] - n); }); }
    if (m.k === 'left') { delete r.at[m.s]; delete r.ahead[m.s]; }
    r.post.push(m);
  }

  /** Give the game what has come, as much as it can take before its next picture. */
  deliver() {
    const r = this.raid, g = this.host.g;
    let how = g.shared();
    while (r.post.length && how) {
      const m = r.post[0];
      if (m.k === 't') {
        if (m.s === r.home && !r.again) { r.post.shift(); r.from = Math.max(r.from, m.f); this.trim(); continue; }
        const words = unpack(m.w), news = new Uint32Array(words.length + 1);
        // Let the game work through what it has before giving it more. If it got nowhere since the last picture, it is waiting for something further down the post.
        if (how.next[m.s] - how.ticks > FULL && r.stood !== how.ticks) { r.stood = how.ticks; return; }
        news[0] = m.f; news.set(words, 1);
        if (!g.heard(m.s, news)) return this.afresh();
        how = g.shared();
      } else if (m.k === 'left') { if (m.s === r.home && !r.again) return this.afresh(); g.left(m.s); }
      else if (m.k === 'back') { if (!g.back(m.s, m.at)) return this.afresh(); how = g.shared(); }
      else if (m.k === 'live') { r.again = false; r.live = true; r.from = r.sent = m.next; g.release(); }
      r.post.shift();
    }
  }

  /** This copy can no longer agree with the others: take the whole raid from the relay. */
  afresh() { this.raid.post = []; this.raid.live = false; this.call(-1); }

  /** What the relay has confirmed need not be kept. */
  trim() { const r = this.raid, n = Math.min(r.mine.length, Math.max(0, r.from - (r.first ?? 0))); if (n) { r.mine.splice(0, n); r.first = (r.first ?? 0) + n; } }

  /** Out of reach for too long: play on without the others. */
  alone() {
    const r = this.raid, how = this.host.g.shared();
    if (how) { if (r.again) this.host.g.release(); for (let i = 0; i < how.crew; i++) if (i !== r.home) this.host.g.left(i); }
    this.raid = null; this.wanted = false; this.keep(false); this.hang();
  }

  /** How fast this copy should run, 1 being normal. */
  get pace() { return this.raid?.live ? pace(Math.max(0, ...this.raid.ahead.filter((n, i) => n !== undefined && performance.now() - this.raid.spoke[i] < FRESH))) : 1; }

  /** How old the latest news is, in milliseconds, from whoever is furthest behind. Null when not out together. */
  delay() {
    const r = this.raid, how = r?.live ? this.host.g.shared() : null;
    if (!how) return null;
    const others = how.next.filter((_, seat) => seat !== r.home && r.at[seat] !== undefined);
    return others.length ? Math.max(0, how.next[r.home] - Math.min(...others)) * 1000 / 60 : null;
  }

  /** Once a frame. */
  tick(now) {
    if (this.lost && now > this.until) { this.lost = false; this.wanted = false; this.hang(); }
    const r = this.raid;
    if (!r) return this.about(now);
    this.deliver();
    if (this.raid !== r) return;
    const how = this.host.g.shared(), news = how && this.host.g.news();
    if (news) {
      let at = news[0];
      if (!r.mine.length) r.first = at;
      // Three words to a turn, and one more for each order; the count is in the first.
      for (let i = 1; i < news.length;) { const n = 3 + (news[i] >>> 19); r.mine.push(news.slice(i, i + n)); i += n; at++; }
      if (r.mine.length > KEPT) { r.first += r.mine.length - KEPT; r.mine.splice(0, r.mine.length - KEPT); }
    }
    if (!this.sock) {
      this.down ||= now;
      if (now - this.down > ALONE) return this.alone();
      if (now - this.tried > 1500) { r.live = false; this.call(r.again ? -1 : r.heard); }
    }
    if (!r.live || now - this.last < EVERY) return;
    this.last = now;
    const first = r.first ?? 0, some = r.mine.slice(Math.max(0, r.sent - first), Math.max(0, r.sent - first) + 60);
    if (some.length && r.sent >= first && this.say({ k: 't', f: r.sent, w: pack(some) })) r.sent += some.length;
    else if (now - (r.beat ?? 0) > 1000) { r.beat = now; this.say({ k: '.' }); }
    // Home, one way or another, and everything before that has been said.
    if (!how && r.sent >= first + r.mine.length && this.say({ k: 'home' })) {
      this.raid = null; this.keep(false);
      if (this.want) { this.wanted = true; this.tell(0); this.ready(); return; }
      this.wanted = false; const s = this.sock; this.sock = null; setTimeout(() => s?.close(), 1000);
    }
  }

  /** Between raids: say where this dodo stands when it moves, and now and then when it does not. A line that drops is taken up again. */
  about(now) {
    if (!this.wanted || !this.want || this.lost || now - this.last < STEP) return;
    this.last = now;
    if (!this.sock) { if (!(this.lobby?.state >= 5) && now - this.tried > 3000) this.call(); return; }
    if (this.lobby?.state !== 1) return;
    const w = this.host.here?.(), g = this.host.tag?.() ?? '', text = JSON.stringify([w, g]);
    if (w && (text !== this.stood || now - (this.told ?? 0) > 2000) && this.say({ k: 'at', w, g })) { this.stood = text; this.told = now; }
  }
}
