// What is kept of play on this device: whole trips that can be watched again, what every trip came to, and moments to go back to.
// Only for the page's owner, like the reports in tape.js, which hands over what it records. The panel is game/app/shelf.blood.
// What a trip came to also goes to the page's own database, so that balance can be judged by it. The recordings stay here.
import { squeeze, unsqueeze, wordsOf, wordsIn, COMMIT } from './tape.js';
import { download, pickFile } from './store.js';

const FILMS = 12, TALES = 300, SAVES = 8, EVERY = 4; // recordings, trips and moments kept; a still to jump to for every so many stretches
const LAB = 2; // the test room's place number
const UNDO = 'Before going back';
/** What was on this device before a save came from another one. The last few of these are kept. */
export const MOVED = 'Before the move';
const MOVES = 3;
const day = (at) => new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const fresh = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const BLANK = { map: 0, seed: '', place: '', level: 1, sky: 0, trip: 0, won: false, cause: '', x: 0, z: 0, time: 0, kills: 0, found: 0, worth: 0, guns: [] };

export class Shelf {
  constructor(host) { this.host = host; this.trips = []; this.saves = []; this.now = null; this.aside = false; }

  /** The page turned out to be its owner's. */
  async open(db) {
    const get = (k) => this.host.store.get(k).catch(() => null);
    const [trips, saves, half] = await Promise.all([get('trips'), get('moments'), get('trip-half')]);
    this.trips = [...this.trips, ...(Array.isArray(trips) ? trips : [])]; this.saves = Array.isArray(saves) ? saves : [];
    this.half = half?.seed ? half : null; this.join(); this.db = db;
    // Trips made on another device. Their recordings are there, not here.
    const there = (await db.collection('trips').orderBy('at', 'desc').limit(TALES).get()).docs, have = new Set(this.trips.map((t) => t.id));
    for (const d of there) if (!have.has(d.id)) this.trips.push({ id: d.id, at: d.data().at, tale: d.data().tale });
    this.trips.sort((a, b) => (a.at < b.at ? 1 : -1));
  }
  /** Not the owner. */
  shut() { this.off = true; this.now = null; this.half = null; }

  // ── recording ──
  /** The first stretch of a raid, or the next. `anew`: it does not follow on from what came before. */
  still(text, anew) {
    const map = +/"map":(\d+)/.exec(text)?.[1], seed = /"seed":"?(\d+)/.exec(text)?.[1];
    this.aside = this.off || this.host.store.held || map === LAB || !seed || /"god":true/.test(text); // the test room can be anywhere
    if (this.aside) return;
    if (this.now?.seed !== seed) { this.now = { seed, at: new Date().toISOString(), since: 0, raid: [], back: this.went === seed ? 1 : 0 }; this.went = null; this.join(); }
    const n = this.now, keep = anew || !n.raid.length || ++n.since >= EVERY;
    if (keep) n.since = 0;
    n.raid.push({ still: keep ? text : null, words: [] });
  }
  words(w) { if (!this.aside) this.now?.raid.at(-1)?.words.push(w); }

  /** The page was closed halfway through this raid: what was recorded then comes first. */
  join() {
    if (!this.half || this.half.seed !== this.now?.seed) return;
    this.now.raid.unshift(...this.half.raid.map((p) => ({ still: p.still, words: [wordsIn(p.words)] }))); this.now.at = this.half.at; this.now.back = this.half.back;
    if (this.half.tools) this.host.give(7, this.half.tools);
    this.half = null;
  }
  flat(raid) { return raid.map((p) => ({ still: p.still, words: wordsOf(p.words) })); }
  /** The page is being put away and may not come back. */
  rest() { if (this.now?.raid.length && !this.off) this.host.store.put('trip-half', { seed: this.now.seed, at: this.now.at, back: this.now.back, tools: this.host.take(10), raid: this.flat(this.now.raid) }).catch(() => {}); }

  /** The raid is over. */
  async end() {
    const n = this.now, h = this.host, tale = JSON.parse(h.take(8));
    if (!n || n.seed !== tale.seed || this.off) return;
    this.now = null;
    const id = fresh(), at = new Date().toISOString(), trip = { id, at, tale: { ...tale, back: n.back || 0 }, film: true, commit: COMMIT };
    this.last = id; this.trips.unshift(trip);
    this.busy = (async () => {
      const raid = await squeeze(JSON.stringify(this.flat(n.raid)));
      await h.store.put(`trip:${id}`, { v: 1, dodo: 'trip', commit: COMMIT, at, tale, raid });
      for (const old of this.trips.filter((t) => t.film).slice(FILMS)) { old.film = false; await h.store.put(`trip:${old.id}`, null); }
      this.trips.length = Math.min(this.trips.length, TALES);
      await h.store.put('trips', this.trips); await h.store.put('trip-half', null);
    })().catch((e) => { console.warn('trip not kept', e); trip.film = false; });
    await this.busy;
    await this.db?.doc(`trips/${id}`).set({ v: 1, at, commit: COMMIT, tale: trip.tale }).catch(() => {});
  }

  // ── the panel ──
  tell() {
    this.host.give(5, JSON.stringify({
      trips: this.trips.map((t) => ({ id: t.id, when: day(t.at), kept: !!t.film, tale: { ...BLANK, ...t.tale } })),
      saves: this.saves.map((s) => ({ id: s.id, name: s.name, when: day(s.at) })),
    }));
  }
  async film(id) { await this.busy; return this.host.store.get(`trip:${id === 'last' ? this.last : id}`); }

  async show(film) {
    if (film?.dodo !== 'trip' || typeof film.raid !== 'string') return false;
    const raid = JSON.parse(await unsqueeze(film.raid));
    if (!Array.isArray(raid) || !this.host.replay(raid.map((p) => ({ still: p.still, words: wordsIn(p.words) })))) return false;
    if (film.commit !== COMMIT) this.host.say(13);
    return true;
  }
  keep(name) {
    const text = this.host.take(0);
    // Going back can itself be taken back, but only the last time.
    if (name === UNDO) this.saves = this.saves.filter((s) => s.name !== UNDO);
    this.saves.unshift({ id: fresh(), at: new Date().toISOString(), name: String(name).slice(0, 60), text });
  }

  /** Put the game as it is now on the shelf, under this name. False if it could not be written down. */
  async putBy(name) {
    const was = [...this.saves];
    try {
      this.keep(name);
      let n = 0; this.saves = this.saves.filter((s) => s.name !== name || ++n <= MOVES);
      await this.host.store.put('moments', this.saves);
      return true;
    } catch (e) { console.warn('shelf', e); this.saves = was; return false; }
  }

  async obey({ act, id, name }) {
    const h = this.host;
    try {
      if (act === 'watch') { if (!await this.show(await this.film(id))) h.say(12); return; }
      if (act === 'file') { const f = await this.film(id); if (f) await download(JSON.stringify(f), 'dodo-trip'); else h.say(11); return; }
      if (act === 'open') { const t = await pickFile(); if (t !== null) { let f = null; try { f = JSON.parse(t); } catch { /* some other file */ } if (!await this.show(f).catch(() => false)) h.say(12); } return; }
      if (act === 'keep') { if (this.saves.filter((s) => s.name !== UNDO && s.name !== MOVED).length >= SAVES) { h.say(14); return; } this.keep(name); await h.store.put('moments', this.saves); h.say(9); }
      if (act === 'drop') { this.saves = this.saves.filter((s) => s.id !== id); await h.store.put('moments', this.saves); }
      if (act === 'back') {
        const s = this.saves.find((q) => q.id === id);
        if (!s) return;
        this.keep(UNDO); await h.store.put('moments', this.saves);
        if (!h.give(0, s.text)) { h.say(11); return; }
        // The moment may belong to a trip that is already over, or to another one: then that one is recorded anew, as one gone back to.
        const seed = /"raid":\[\{.*?"seed":"?(\d+)/.exec(s.text)?.[1];
        if (this.now && this.now.seed === seed) this.now.back = (this.now.back || 0) + 1; else this.went = seed;
        h.say(10); h.store.save(h.take(0)).catch(() => {});
        return;
      }
      this.tell();
    } catch (e) { console.warn('shelf', e); h.say(11); }
  }
}
