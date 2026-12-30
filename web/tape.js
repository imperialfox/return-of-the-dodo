// The last stretch of play, kept in memory so that what went wrong can be looked at again, and the reports made from it.
// A report goes to the page's own database, which lets nobody but the page's owner read or write. For anyone else nothing is recorded.
// It leaves this page only when the player presses "That felt wrong" or the game breaks. What is recorded of a raid is decided in game/app/tape.blood.
// Nothing here may stop the game: every call from the loop goes through `Host.tell`.
const REPORTS = 40, PAST = 45000; // reports kept, and how far back one looks, in ms
const EVENTS = 1500, ERRORS = 3; // happenings remembered, and errors reported in one visit
const LIMIT = 240000; // a document may be 256 KB
export const COMMIT = '__COMMIT__';

const base64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); };
const bytesOf = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const squeeze = async (text) => base64(new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()));
export const unsqueeze = (s) => new Response(new Blob([bytesOf(s)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
export const wordsOf = (list) => { const all = new Uint32Array(list.reduce((n, w) => n + w.length, 0)); let at = 0; for (const w of list) { all.set(w, at); at += w.length; } return base64(new Uint8Array(all.buffer)); };

/** And back. */
export const wordsIn = (s) => new Uint32Array(bytesOf(s).buffer);

export class Tape {
  constructor(host) {
    this.host = host; this.on = true; this.can = false; this.t0 = performance.now(); this.events = []; this.raid = null; this.errors = 0; this.seen = '';
    this.last = host.g.x.dodo_tape(host.g.h);
    this.settle();
  }

  now() { return Math.round(performance.now() - this.t0); }

  /** May this visitor keep reports? A database that answers a question only its owner may ask says yes. */
  async settle() {
    try {
      const db = await this.link();
      if (!db) { this.on = false; this.drop(); return; }
      // Reading what is not yours to read looks like an empty shelf, so ask by writing.
      await db.doc('reports/owner').set({ at: '' });
      this.db = db; this.can = true;
      await this.late();
      await this.host.shelf?.open(db).catch((e) => console.warn('shelf', e));
      await this.host.ferry?.open(db).catch((e) => console.warn('ferry', e));
      await this.host.pins?.open(db).catch((e) => console.warn('pins', e));
    } catch (e) {
      if (['unavailable', 'resource_exhausted'].includes(e?.code) && !this.tries) { this.tries = 1; setTimeout(() => this.settle(), 20000); return; }
      this.on = false; this.drop();
    }
  }
  async link() { return (this.host.gauge ? await this.host.gauge.link() : null) || await window.claude?.use?.('db'); }
  /** Not the owner, or nowhere to keep anything: forget what there is, on this device too. */
  drop() { this.host.shelf?.shut(); this.events = []; this.raid = null; this.held = null; this.host.store.put('report', null).catch(() => {}); }

  // ── what the browser says happened ──
  note(kind, ...what) {
    if (!this.on) return;
    this.events.push([this.now(), kind, ...what]);
    if (this.events.length > EVENTS) this.events.splice(0, EVENTS / 5);
  }
  listen(canvas, field) {
    const on = (t, n, f) => t.addEventListener(n, (e) => this.host.tell(() => f(e)), { capture: true, passive: true });
    // What is typed in a text box is nobody's business: only that something was.
    on(window, 'keydown', (e) => { if (!e.repeat) this.note('down', document.activeElement === field ? 'typing' : e.code); });
    on(window, 'keyup', (e) => { if (document.activeElement !== field) this.note('up', e.code); });
    for (const n of ['mousedown', 'mouseup']) on(window, n, (e) => this.note(n, e.button, e.clientX, e.clientY, e.target === canvas ? 1 : 0));
    for (const n of ['touchstart', 'touchend', 'touchcancel']) on(window, n, (e) => { for (const t of e.changedTouches) this.note(n, t.identifier % 1000, Math.round(t.clientX), Math.round(t.clientY)); });
    for (const n of ['blur', 'focus']) window.addEventListener(n, () => this.host.tell(() => this.note(n)));
    on(document, 'visibilitychange', () => this.note(document.hidden ? 'hidden' : 'shown'));
    for (const n of ['gamepadconnected', 'gamepaddisconnected', 'resize']) on(window, n, () => this.note(n));
    for (const n of ['webglcontextlost', 'webglcontextrestored']) on(canvas, n, () => this.note(n));
    window.addEventListener('error', (e) => this.odd(e.error || e.message));
    window.addEventListener('unhandledrejection', (e) => this.odd(e.reason));
  }
  mark(name) { this.note('mark', name); }

  // ── what the game made of it ──
  /** After every picture: collect what the rules recorded, and note anything that changed. */
  frame() {
    if (!this.on) return;
    const h = this.host, g = h.g, s = h.state, i = h.input, t = this.now();
    if (s[0] === 18 && this.screen !== 18) this.held = this.copy(); // as it was when the button was pressed
    this.screen = s[0];
    // What the game was given. Beside what the browser said, this shows a press that got lost between the two.
    const given = [s[0], s[3], s[6], document.hasFocus() ? 1 : 0, i.w[0], i.w[1], i.w[4], i.w[6], i.w[7]].join(' ');
    if (given !== this.seen) { this.seen = given; this.note('game', given); }
    if (t - (this.looked || 0) > 200) { this.looked = t; const at = `${Math.round(i.mx)} ${Math.round(i.my)}`; if (at !== this.at) { this.at = at; this.note('mouse', at); } }
    const w = g.words('tape', 5, 4096);
    if (w.n) { const words = w.data.slice(0, w.n); this.raid?.at(-1)?.words.push(words); h.shelf?.words(words); }
    if (s[10] === 4) return; // watching: this is an old raid, not the one being played
    if (s[6] > 1 && this.phase === 1) h.shelf?.end().catch((e) => console.warn('trip not kept', e));
    this.phase = s[6];
    if (s[10] < 2) return;
    if (s[10] === 3) this.raid = [];
    const still = h.take(6);
    if (!still) return;
    this.raid.push({ t, still, words: [] }); h.shelf?.still(still, s[10] === 3);
    while (this.raid.length > 2 && t - this.raid[1].t > PAST) this.raid.shift();
  }

  copy() {
    const from = this.now() - PAST;
    return { t: this.now(), events: this.events.filter((e) => e[0] >= from), raid: this.raid?.map((p) => ({ t: p.t, still: p.still, words: [...p.words] })) || [] };
  }

  // ── reports ──
  async make(kind, more, held = this.copy()) {
    const h = this.host, { size, scale } = h.r, now = new Date();
    const doc = {
      v: 1, kind, at: now.toISOString(), run: h.gauge?.id || null, commit: COMMIT, build: await h.g.build, ...more, t: held.t,
      browser: navigator.userAgent.slice(0, 200), window: [innerWidth, innerHeight, devicePixelRatio], picture: [...size, scale], rung: h.rung, state: h.state || null, meter: h.meter?.show || null,
    };
    // Oldest stretches go first if it is too much for one document; the events are what a report cannot do without.
    for (let raid = held.raid; ; raid = raid.slice(1)) {
      doc.tape = await squeeze(JSON.stringify({ events: held.events, raid: raid.map((p) => ({ t: p.t, still: p.still, words: wordsOf(p.words) })) }));
      if (doc.tape.length < LIMIT || !raid.length) break;
    }
    return { id: now.getTime().toString(36) + Math.random().toString(36).slice(2, 5), doc };
  }

  async keep({ id, doc }) {
    await this.db.doc(`reports/${id}`).set(doc);
    const all = (await this.db.collection('reports').orderBy('at', 'desc').limit(200).get()).docs;
    for (const d of all.slice(REPORTS)) if (d.id !== 'owner') await this.db.doc(`reports/${d.id}`).delete();
  }

  /** The player pressed "Keep it". */
  async wrong(says) {
    const held = this.held; this.held = null;
    try { await this.keep(await this.make('wrong', { why: says.why, note: says.note.slice(0, 200) }, held || undefined)); return true; } catch (e) { console.warn('report not kept', e); return false; }
  }

  /** The game broke. Written to this device first, because the page may be gone before the database answers. */
  async broke(e) {
    if (!this.on || this.over) return false;
    this.over = true;
    const h = this.host, tick = new Uint32Array(300);
    let n = 0;
    // The tick it broke on never reached the recording, but was put aside before it began.
    try { const p = h.g.x.blood_alloc(1200, 16) >>> 0; n = h.g.x.dodo_last_tick(this.last, p, 300); tick.set(new Uint32Array(h.g.x.memory.buffer, p, 300)); } catch { n = 0; }
    const report = await this.make('crash', { error: String(e?.message || e).slice(0, 500), stack: String(e?.cause?.stack || e?.stack || '').slice(0, 1500), last: Array.from(tick.subarray(0, Math.min(n, 300))), input: { f: Array.from(h.input.f), w: Array.from(h.input.w) } });
    await h.store.put('report', report).catch(() => {});
    if (!this.can) return false;
    await this.keep(report);
    await h.store.put('report', null).catch(() => {});
    return true;
  }

  /** A report from a visit that ended before it could be sent. */
  async late() {
    const r = await this.host.store.get('report').catch(() => null);
    if (!r?.doc) return;
    await this.keep(r); await this.host.store.put('report', null);
    this.host.say(8);
  }

  /** Something failed beside the game, which goes on. */
  async odd(e) {
    const text = String(e?.message || e).slice(0, 500);
    if (!this.on || this.over || this.errors >= ERRORS || text === this.was) return;
    this.was = text; this.errors++; this.note('error', text);
    try { const r = await this.make('error', { error: text, stack: String(e?.stack || '').slice(0, 1500) }); if (this.can) await this.keep(r); } catch { /* no report, then */ }
  }
}

/** The numbers for the live readout: pictures a second, the longest wait, and how long a press takes to reach the picture. */
export class Meter {
  constructor() {
    this.show = [0, 0, -1]; this.n = 0; this.from = 0; this.worst = 0; this.press = -1; this.age = 0;
    for (const n of ['keydown', 'mousedown', 'touchstart']) window.addEventListener(n, (e) => { if (!e.repeat) this.pressed ??= e.timeStamp; }, { capture: true, passive: true });
  }
  /** `gap` since the picture before. Half a second is summed up at a time, so that the figures can be read. */
  picture(now, gap) {
    if (this.pressed !== undefined) { const ms = performance.now() - this.pressed; this.pressed = undefined; if (ms >= 0 && ms < 5000) { this.press = Math.max(this.press, ms); } }
    if (gap > 1000 || !this.from) { this.from = now; this.n = 0; this.worst = 0; return; }
    this.n++; this.worst = Math.max(this.worst, gap);
    if (now - this.from < 500) return;
    // The last press stays on show until there is another.
    this.show = [1000 * this.n / (now - this.from), this.worst, this.press < 0 ? this.show[2] : this.press];
    this.from = now; this.n = 0; this.worst = 0; this.press = -1;
  }
}
