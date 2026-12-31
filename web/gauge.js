// How the game runs while it is really played: how evenly pictures come, what made one late, how hard the graphics card works,
// and whether the player keeps control: see `watch`. Never what is typed or saved. It goes to the page's own database, where the page lets nobody but its owner write, so other players are never recorded.
// Nothing here may slow the game or stop it: counting is a few sums a picture, and any failure to save is the end of the matter.
const MINUTE = 60000, STEP = 0.5, BINS = 200; // times are sorted into half-millisecond bins up to 100 ms
const LINES = 300, LATES = 40, ODDS = 60, RUNS = 80; // lines, stumbles and troubles in a session's record, and records kept
const GONE = 5000; // a wait this long is the page being put aside
const LOOK = 250; // how often control is checked

class Tally {
  constructor() { this.bins = new Uint32Array(BINS + 1); this.n = 0; this.sum = 0; this.max = 0; }
  add(ms) { this.bins[Math.min(BINS, Math.floor(ms / STEP))]++; this.n++; this.sum += ms; if (ms > this.max) this.max = ms; }
  /** The time that this share of pictures came within. */
  at(share) { let left = Math.ceil(this.n * share); for (let i = 0; i < BINS; i++) if ((left -= this.bins[i]) <= 0) return Math.min((i + 1) * STEP, this.max); return this.max; }
}
const r1 = (v) => Math.round(v * 10) / 10;

export class Gauge {
  constructor(host, open = () => window.claude?.use?.('db')) {
    this.host = host; this.open = open; this.last = 0; this.spent = 0; this.places = {}; this.on = {}; this.friend = null; this.keys = this.clicks = this.moves = this.off = this.went = this.looked = 0; this.begin();
  }

  begin() {
    this.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    this.doc = { v: 2, at: new Date().toISOString(), device: null, lines: [], late: [], odd: [] };
    this.t0 = performance.now(); this.on = {};
  }

  /** What it runs on. Asked once, after the first picture. */
  device() {
    const h = this.host, gl = h.r.gl, x = gl.getExtension('WEBGL_debug_renderer_info');
    return { browser: navigator.userAgent.slice(0, 200), touch: navigator.maxTouchPoints, card: String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 120), screen: [screen.width, screen.height], dpr: devicePixelRatio, quick: h.quick, deck: h.deck, loaded: Math.round(h.loaded), steps: h.steps, helped: Math.round((h.helped || 0) * 100) / 100 };
  }

  /** The page was away, so the wait since the last picture says nothing. */
  rest() { this.last = 0; this.on = {}; this.seen = null; this.looked = 0; }

  /** One picture: when the browser asked for it, and how long the page worked on it. */
  picture(now, busy) {
    const h = this.host, s = h.state;
    if (!s) return;
    this.doc.device ||= this.device();
    const gap = this.last ? now - this.last : 0;
    this.last = now;
    if (gap <= 0) return;
    // The browser stopped asking for pictures without saying the page was hidden, as when another panel covers it. That is time away, not a slow picture.
    if (gap > GONE) { this.gone(now, gap); return; }
    if (now - this.looked >= LOOK) { this.watch(now, this.looked ? now - this.looked : 0); this.looked = now; }
    const place = s[0] !== 0 ? 'panel' : s[6] ? 'raid' : 'nest';
    const p = this.places[place] ||= { gap: new Tally(), busy: new Tally(), card: new Tally(), draws: 0, tris: 0, low: 0, rungs: {} };
    p.gap.add(gap); p.busy.add(busy); p.draws += h.r.stats?.draws || 0; p.tris += h.r.stats?.tris || 0; p.low = Math.max(p.low, h.rung); (p.rungs[h.rung] ||= new Tally()).add(gap);
    this.place = p;
    if (gap > 45) this.trip(now, gap, busy, place);
    this.spent += Math.min(gap, 1000);
    if (this.spent >= MINUTE) this.save();
  }

  /** A stumble anyone would see. What was going on is worth more than the number. */
  trip(now, gap, busy, place) {
    const s = this.host.state, l = this.doc.late;
    // `did` holds what the last picture asked of the page: 1 is a save.
    const e = { t: Math.round((now - this.t0) / 1000), gap: Math.round(gap), busy: r1(busy), before: r1(this.was || 0), place, screen: s[0], did: this.did || 0, rung: this.host.rung };
    if (l.length < LATES) l.push(e);
    else { let k = 0; for (let i = 1; i < l.length; i++) if (l[i].gap < l[k].gap) k = i; if (l[k].gap < e.gap) l[k] = e; }
  }

  /** Put aside, and whether the game had the keyboard when it came back. */
  gone(now, gap) {
    this.rest(); this.last = now;
    const s = this.host.state, odd = this.doc.odd;
    if (odd.length < ODDS) odd.push({ k: 'gone', t: Math.round((now - gap - this.t0) / 1000), for: r1(gap / 1000), screen: s[0], phase: s[6], focus: document.hasFocus() }); else this.doc.more = (this.doc.more || 0) + 1;
    this.hurry();
  }

  // ── is the player in control? ──
  /** Presses and clicks are counted, never which key. A click that leaves the page without the keyboard is the one to catch. */
  listen(canvas) {
    const on = (t, n, f) => t.addEventListener(n, (e) => this.host.note(() => f(e)), { capture: true, passive: true });
    on(window, 'keydown', (e) => { if (!e.repeat) this.keys++; });
    on(window, 'mousemove', () => { this.moves++; });
    on(canvas, 'mousedown', () => { this.clicks++; if (this.on.away) this.on.away.clicks++; });
  }

  /**
   * Four times a second, look for trouble. Each entry in `odd` has a kind, when it began and how long it lasted:
   * away: the page is showing but the keyboard goes elsewhere; `clicks` counts tries to get it back by clicking the game.
   * deaf: a direction is held and the dodo does not even try to move. stuck: it tries and stays put.
   * unplugged: a controller was in use and the browser no longer shows one.
   * held: one set of keys and buttons down for 30 seconds, as when a release was never heard. frozen: play is on but its clock is not.
   */
  watch(now, dt) {
    const h = this.host, s = h.state, v = h.g.floats('sense', 12, 16).data, [x, z, vx, vz, ax, az, hp, down] = v, was = this.seen, i = h.input;
    const play = s[0] === 0 && !s[5], able = play && hp > 0 && !(down > 0), ticking = !!was && s[7] !== was.ticks, going = Math.hypot(vx, vz), asked = Math.hypot(ax, az) > 0.3;
    const held = [i.held[0] >>> 0, i.held[1] >>> 0, i.mouse], same = !!was && held.some(Boolean) && held.every((k, n) => k === was.held[n]);
    // Staying put is measured from where it began, so creeping along a wall does not count.
    const spot = was && able && asked && going > 0.8 && Math.hypot(x - was.spot[0], z - was.spot[1]) < 0.3 ? was.spot : [x, z];
    // A longer hop is a new place, not a walk.
    if (was) { const step = Math.hypot(x - was.at[0], z - was.at[1]); if (step < 5) this.went += step; }
    this.seen = { ticks: s[7], held, spot, at: [x, z] };
    if (!dt) return;
    const mouse = s[3] === 0, off = mouse && !document.hasFocus(), at = { x: r1(x), z: r1(z), phase: s[6], area: s[9] };
    if (play && h.g.shared?.()) this.together(h.post);
    if (off) this.off += dt;
    this.odd('away', off, 500, dt, () => ({ screen: s[0], phase: s[6], clicks: 0 }));
    this.odd('deaf', able && ticking && asked && going < 0.1, 750, dt, () => ({ ...at, dev: s[3] }));
    this.odd('stuck', able && ticking && spot === was.spot, 2500, dt, () => ({ ...at, to: [r1(ax), r1(az)], dev: s[3] }));
    this.odd('held', same, 30000, dt, () => ({ ...at, held, screen: s[0] }));
    this.odd('unplugged', s[3] === 1 && !i.pad, 250, dt, () => ({ ...at, screen: s[0], focus: document.hasFocus() }));
    this.odd('silent', !!h.sound?.trouble, 1000, dt, () => ({ ...at, how: h.sound.trouble, alive: h.sound.alive.length })); // the sound stopped, or comes too slowly
    this.odd('frozen', play && !ticking, 1000, dt, () => ({ ...at, shared: !!h.g.shared?.() }));
  }

  /** In a shared raid: how old the news from the furthest behind player is, and how often this machine slows down for another. */
  together(post) {
    const f = this.friend ||= { n: 0, slow: 0, rough: 0, news: [] }, old = post?.delay?.();
    f.n++; if (post?.pace < 1) f.slow++; if (post?.rough?.kind > 0) f.rough++;
    if (Number.isFinite(old)) f.news.push(old);
  }
  friends() {
    const f = this.friend; this.friend = null;
    if (!f) return null;
    const l = f.news.sort((a, b) => a - b), at = (k) => l.length ? Math.round(l[Math.min(l.length - 1, Math.floor(l.length * k))]) : null;
    return { news: [at(0.5), at(0.95), at(1)], slow: r1(100 * f.slow / f.n), rough: f.rough > 0 };
  }

  /** Follow one kind of trouble. It is written down once it has lasted `least`, and its length is kept up to date until it ends. */
  odd(kind, is, least, dt, what) {
    let e = this.on[kind];
    if (!is) { if (e?.told) this.hurry(); delete this.on[kind]; return; }
    e ||= this.on[kind] = Object.defineProperties({ k: kind, t: Math.round((performance.now() - this.t0) / 1000), for: 0, ...what() }, { ms: { value: 0, writable: true }, told: { value: false, writable: true } });
    e.ms += dt; e.for = r1(e.ms / 1000);
    if (!e.told && e.ms >= least) { e.told = true; if (this.doc.odd.length < ODDS) this.doc.odd.push(e); else this.doc.more = (this.doc.more || 0) + 1; this.host.tape?.mark?.(kind); this.hurry(); }
  }

  /** The game itself broke. There will be no next minute, so this goes at once. */
  broke(e) { this.doc.broke = String(e?.message || e).slice(0, 300); this.save(); this.send(); }

  /** Trouble is worth sending before the minute is up, in case the player gives up and leaves. */
  hurry() { const t = performance.now(); if (t - (this.sent ?? -1e9) > 10000) { this.sent = t; this.send(); } }

  /** Remember this picture for the next one: a wait is usually the doing of the picture before it. */
  after(busy) { this.was = busy; this.did = this.host.state?.[1] || 0; }

  // ── the graphics card's own clock, where the browser has one, for one picture in 120 ──
  fresh() { this.clock = undefined; this.asked = null; }
  start(gl) {
    if (this.clock === undefined) this.clock = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const c = this.clock;
    if (!c) return false;
    if (this.asked) {
      if (gl.getQueryParameter(this.asked, gl.QUERY_RESULT_AVAILABLE)) {
        const ms = gl.getQueryParameter(this.asked, gl.QUERY_RESULT) / 1e6;
        if (!gl.getParameter(c.GPU_DISJOINT_EXT) && ms > 0 && ms < 1000) this.place?.card.add(ms);
        gl.deleteQuery(this.asked); this.asked = null;
      }
      return false;
    }
    this.turn = (this.turn || 0) + 1;
    if (this.turn % 120) return false;
    this.asked = gl.createQuery(); gl.beginQuery(c.TIME_ELAPSED_EXT, this.asked);
    return true;
  }
  stop(gl) { gl.endQuery(this.clock.TIME_ELAPSED_EXT); }

  /** Boil the last stretch down to a line for each place, and send the whole session so far. */
  save() {
    const h = this.host, at = Math.round((performance.now() - this.t0) / 1000), friend = this.friends();
    for (const [place, p] of Object.entries(this.places)) {
      if (p.gap.n < 120) continue;
      const g = p.gap, mid = g.at(0.5);
      let late = 0; for (let i = Math.ceil(mid * 1.5 / STEP); i <= BINS; i++) late += g.bins[i];
      this.doc.lines.push({ t: at, place, n: g.n, fps: r1(1000 * g.n / g.sum), mid: r1(mid), p95: r1(g.at(0.95)), p99: r1(g.at(0.99)), max: Math.round(g.max), late,
        busy: [r1(p.busy.at(0.5)), r1(p.busy.at(0.99))], card: p.card.n ? [r1(p.card.at(0.5)), r1(p.card.max)] : null, draws: Math.round(p.draws / g.n), ktris: Math.round(p.tris / g.n / 1000),
        rung: h.rung, low: p.low, rungs: Object.entries(p.rungs).map(([k, v]) => [+k, v.n, r1(v.at(0.5))]), greeted: h.greeted(), setting: h.state[4], cap: h.state[16], size: [...h.r.size], window: [innerWidth, innerHeight], keys: this.keys, clicks: this.clicks, moves: this.moves, off: Math.round(this.off / 1000), went: Math.round(this.went), dev: h.state[3], pad: !!h.input.pad, ...(friend ? { friend } : {}) });
      this.keys = this.clicks = this.moves = this.off = this.went = 0;
    }
    this.places = {}; this.place = null; this.spent = 0;
    if (this.doc.lines.length) this.send();
    if (this.doc.lines.length >= LINES) this.begin();
  }

  /** The page's database, opened once and shared with anything else that saves for the owner. Nothing where the page has none. */
  async link() { return this.db ||= await this.open(); }

  /** One write at a time; a write asked for meanwhile goes after it. A passing fault waits for the next minute; a refusal is final. */
  async send() {
    if (this.shut) return;
    this.next = [this.id, structuredClone(this.doc)];
    if (this.sending) return;
    this.sending = true;
    try {
      if (!await this.link()) { this.shut = true; return; }
      while (this.next) { const [id, doc] = this.next; this.next = null; await this.db.doc(`runs/${id}`).set(doc); this.missed = 0; }
      if (!this.tidied) { this.tidied = true; await this.tidy(); }
    } catch (e) {
      this.why = String(e?.message || e); this.missed = (this.missed || 0) + 1;
      if (!['unavailable', 'resource_exhausted'].includes(e?.code) || this.missed > 4) this.shut = true;
    } finally { this.sending = false; }
  }

  /** Drop the oldest records, once a session. */
  async tidy() {
    const all = (await this.db.collection('runs').orderBy('at', 'desc').limit(200).get()).docs;
    for (const d of all.slice(RUNS)) await this.db.doc(`runs/${d.id}`).delete();
  }
}
