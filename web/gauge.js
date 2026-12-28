// How the game runs while it is really played: how evenly pictures come, what made one late, how hard the graphics card works.
// Speed only. It goes to the page's own database, where the page lets nobody but its owner write, so other players are never recorded.
// Nothing here may slow the game or stop it: counting is a few sums a picture, and any failure to save is the end of the matter.
const MINUTE = 60000, STEP = 0.5, BINS = 200; // times are sorted into half-millisecond bins up to 100 ms
const LINES = 300, LATES = 40, RUNS = 80; // lines and stumbles in a session's record, and records kept

class Tally {
  constructor() { this.bins = new Uint32Array(BINS + 1); this.n = 0; this.sum = 0; this.max = 0; }
  add(ms) { this.bins[Math.min(BINS, Math.floor(ms / STEP))]++; this.n++; this.sum += ms; if (ms > this.max) this.max = ms; }
  /** The time that this share of pictures came within. */
  at(share) { let left = Math.ceil(this.n * share); for (let i = 0; i < BINS; i++) if ((left -= this.bins[i]) <= 0) return Math.min((i + 1) * STEP, this.max); return this.max; }
}
const r1 = (v) => Math.round(v * 10) / 10;

export class Gauge {
  constructor(host, open = () => window.claude?.use?.('db')) {
    this.host = host; this.open = open; this.last = 0; this.spent = 0; this.places = {}; this.begin();
  }

  begin() {
    this.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    this.doc = { v: 1, at: new Date().toISOString(), device: null, lines: [], late: [] };
    this.t0 = performance.now();
  }

  /** What it runs on. Asked once, after the first picture. */
  device() {
    const h = this.host, gl = h.r.gl, x = gl.getExtension('WEBGL_debug_renderer_info');
    return { browser: navigator.userAgent.slice(0, 200), touch: navigator.maxTouchPoints, card: String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 120), screen: [screen.width, screen.height], dpr: devicePixelRatio, quick: h.quick, loaded: Math.round(h.last) };
  }

  /** The page was away, so the wait since the last picture says nothing. */
  rest() { this.last = 0; }

  /** One picture: when the browser asked for it, and how long the page worked on it. */
  picture(now, busy) {
    const h = this.host, s = h.state;
    if (!s) return;
    this.doc.device ||= this.device();
    const gap = this.last ? now - this.last : 0;
    this.last = now;
    if (gap <= 0) return;
    const place = s[0] !== 0 ? 'panel' : s[6] ? 'raid' : 'nest';
    const p = this.places[place] ||= { gap: new Tally(), busy: new Tally(), card: new Tally(), draws: 0, tris: 0, low: 0 };
    p.gap.add(gap); p.busy.add(busy); p.draws += h.r.stats?.draws || 0; p.tris += h.r.stats?.tris || 0; p.low = Math.max(p.low, h.rung);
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
    const h = this.host, at = Math.round((performance.now() - this.t0) / 1000);
    for (const [place, p] of Object.entries(this.places)) {
      if (p.gap.n < 120) continue;
      const g = p.gap, mid = g.at(0.5);
      let late = 0; for (let i = Math.ceil(mid * 1.5 / STEP); i <= BINS; i++) late += g.bins[i];
      this.doc.lines.push({ t: at, place, n: g.n, fps: r1(1000 * g.n / g.sum), mid: r1(mid), p95: r1(g.at(0.95)), p99: r1(g.at(0.99)), max: Math.round(g.max), late,
        busy: [r1(p.busy.at(0.5)), r1(p.busy.at(0.99))], card: p.card.n ? [r1(p.card.at(0.5)), r1(p.card.max)] : null, draws: Math.round(p.draws / g.n), ktris: Math.round(p.tris / g.n / 1000),
        rung: h.rung, low: p.low, setting: h.state[4], size: [...h.r.size], window: [innerWidth, innerHeight] });
    }
    this.places = {}; this.place = null; this.spent = 0;
    if (this.doc.lines.length) this.send();
    if (this.doc.lines.length >= LINES) this.begin();
  }

  /** One write at a time; a write asked for meanwhile goes after it. A passing fault waits for the next minute; a refusal is final. */
  async send() {
    if (this.shut) return;
    this.next = [this.id, structuredClone(this.doc)];
    if (this.sending) return;
    this.sending = true;
    try {
      this.db ||= await this.open();
      if (!this.db) { this.shut = true; return; }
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
