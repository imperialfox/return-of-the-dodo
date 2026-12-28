// Plays recorded music, where the build has it. Blood says which piece; this fetches it a piece at a time and joins the pieces.
// The files are cut by scripts/cut-music.sh: 20 seconds each, with a little of the next one on the end to join them by.
const PART = 20, LAP = [0.2, 0.3], REST = 2.5;
// By number, as in App.tune (game/app/state.blood): file name, loudness, and how many seconds away before it starts over.
const TUNES = [null, ['choclo', 0.75, 60], ['symphony', 0.46, Infinity], ['concerto', 0.85, 45], ['swan', 0.55, 90], ['cygnets', 0.5, 0]];

export class Tunes {
  constructor(c, to) { this.c = c; this.to = to; this.list = null; this.n = 0; this.seat = null; this.left = []; this.bad = []; this.kept = new Map(); this.find(); }

  /** Which pieces came with this copy? Without the whole list there are none, and the game makes its own music. */
  async find() {
    try {
      const r = await fetch(new URL('music/list.json', document.baseURI)); if (!r.ok) return;
      const list = await r.json();
      if (TUNES.every((t) => !t || list[t[0]]?.[0] > 0 && list[t[0]]?.[1] > 0)) this.list = list;
    } catch { /* no recordings */ }
  }

  /** One part, unpacked. Only the parts in use are kept: each is about eight megabytes. */
  part(n, i) {
    const key = `${n}-${i}`;
    if (!this.kept.has(key)) {
      const get = async () => {
        const r = await fetch(new URL(`music/${TUNES[n][0]}-${i}.mp3`, document.baseURI)); if (!r.ok) throw new Error(`music ${r.status}`);
        const d = await r.arrayBuffer(); return new Promise((yes, no) => this.c.decodeAudioData(d, yes, no));
      };
      const p = get().catch(() => new Promise((r) => setTimeout(r, 1500)).then(get)); p.catch(() => {});
      this.kept.set(key, p);
    }
    return this.kept.get(key);
  }

  /** Before the browser lets sound start, have the opening ready. */
  ready(n) { if (n && this.list && !this.kept.size) this.part(n, 0); }

  /** Can piece `n` be heard now? A part that will not load gives the game's own music the floor for a while. */
  has(n) { return !!(n && this.list && !(this.bad[n] > this.c.currentTime)); }

  /** Every frame: the piece that should be playing, or 0. */
  tick(n) {
    const t = this.c.currentTime;
    if (!this.has(n)) n = 0;
    if (n !== this.n) { this.stop(t); this.n = n; if (n) this.start(n, t); }
    if (this.seat) this.feed(this.seat, t);
  }

  start(n, t) {
    const [name, loud, away] = TUNES[n], [parts, len] = this.list[name], was = this.left[n], g = this.c.createGain();
    const p = was && t - was.t < away ? was.p : 0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + (p ? 1.6 : 0.15)); g.connect(this.to);
    // `zero` is when the piece began, or would have. `k` counts parts, through as many repeats as it takes.
    this.seat = { n, g, parts, len, p, zero: 0, k: Math.floor(p / PART), fresh: true, on: [], wait: false };
  }

  stop(t) {
    const s = this.seat; this.seat = null; if (!s) return;
    this.left[s.n] = { t, p: s.fresh ? s.p : Math.max(0, t - s.zero) % (s.len + REST) };
    if (this.left[s.n].p > s.len - 1) this.left[s.n].p = 0;
    s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, 0.45);
    for (const q of s.on) q.stop(t + 3);
    setTimeout(() => s.g.disconnect(), 4000);
    for (const key of this.kept.keys()) if (key.startsWith(`${s.n}-`)) this.kept.delete(key);
  }

  at(s, k) { return s.zero + Math.floor(k / s.parts) * (s.len + REST) + (k % s.parts) * PART; }

  /** Keep the next part fetched and booked. */
  feed(s, t) {
    if (s.wait || !s.fresh && this.at(s, s.k) - t > 9) return;
    s.wait = true; const i = s.k % s.parts;
    this.part(s.n, i).then((buf) => {
      this.kept.delete(`${s.n}-${i}`);
      if (this.seat !== s) return;
      this.join(s, buf, i); s.k++; s.wait = false;
    }, () => { this.kept.delete(`${s.n}-${i}`); this.bad[s.n] = this.c.currentTime + 30; });
  }

  join(s, buf, i) {
    const c = this.c, now = c.currentTime + 0.03, src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; src.connect(g); g.connect(s.g);
    let at = this.at(s, s.k), from = 0;
    if (s.fresh) { // the first may start partway in, and starts whenever it arrives
      from = s.p % PART; at = now; s.zero = now - s.p;
    } else if (at < now) { s.zero += now - at; at = now; } // came late: the rest moves back with it
    const joins = i > 0 && !s.fresh, last = i === s.parts - 1;
    if (joins) { g.gain.setValueAtTime(0, at); g.gain.setValueAtTime(0, at + LAP[0]); g.gain.linearRampToValueAtTime(1, at + LAP[1]); }
    if (!last) { const end = at - from + PART; g.gain.setValueAtTime(1, end + LAP[0]); g.gain.linearRampToValueAtTime(0, end + LAP[1]); }
    src.start(at, from); if (!last) src.stop(at - from + PART + LAP[1] + 0.02);
    s.fresh = false; s.on.push(src); src.onended = () => { s.on = s.on.filter((q) => q !== src); g.disconnect(); };
  }
}
