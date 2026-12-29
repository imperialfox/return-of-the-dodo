// Plays recorded music, where the build has it. Blood says which piece; this fetches it a piece at a time and joins the pieces.
// The files are cut by scripts/cut-music.sh: 20 seconds each, with a little of the next one on the end to join them by.
const PART = 20, LAP = [0.2, 0.3], REST = 2.5;
// How much faster a piece goes at its most hurried.
const RUSH = 0.16;
// How a piece sounds when it has drawn right back: how loud, and the highest note that gets through.
const BACK = [0.35, 420];
// The fight, by number. Coming out of it, in seconds: how slowly it goes, how long the next piece waits, and how slowly that comes.
const FIGHT = 3, EASE = { go: 1.8, wait: 2.5, come: 2.2 };
// By number, as in App.tune (game/app/state.blood): file name, loudness, and how many seconds away before it starts over.
const TUNES = [null, ['choclo', 0.75, 60], ['symphony', 0.46, Infinity], ['concerto', 0.85, 45], ['swan', 0.55, 90], ['cygnets', 0.5, 0]];

export class Tunes {
  constructor(c, to) {
    this.c = c; this.to = to; this.open = 1; this.tail = null;
    this.list = null; this.n = 0; this.seat = null; this.left = []; this.bad = []; this.kept = new Map(); this.rate = 1; this.turned = 0; this.find();
  }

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

  /** Every frame: the piece that should be playing, or 0, how hurried it is, and how near it sounds: 1 is as recorded, 0 is through a wall. */
  tick(n, rush = 0, open = 1) {
    const t = this.c.currentTime;
        // One small step at a time, so nobody hears it change, only that it has.
    if (t - this.turned > 0.6 || t < this.turned) { const to = 1 + RUSH * Math.round(rush * 10) / 10, d = to - this.rate; if (Math.abs(d) > 0.004) { this.turned = t; this.pace(this.rate + Math.sign(d) * Math.min(Math.abs(d), 0.012)); } }
    if (!this.has(n)) n = 0;
    // Out of a fight the old piece takes its time to go, and the next one waits for it and comes in gently.
    if (n !== this.n) { const slow = this.n === FIGHT && n > 0; this.open = open; this.stop(t, slow); this.n = n; if (n) this.start(n, t, slow); }
    // Only the piece that is wanted moves: one that is on its way out keeps the place it had.
    if (this.seat && Math.abs(open - this.open) > 0.004) { this.open = open; const [v, f] = this.at(open); this.seat.near.gain.setTargetAtTime(v, t, 0.35); this.seat.far.frequency.setTargetAtTime(f, t, 0.35); }
    if (this.seat) this.feed(this.seat, t);
  }

  /** Loudness and highest note of a piece that sounds this near. */
  at(open) { return [BACK[0] + (1 - BACK[0]) * open, BACK[1] * (20000 / BACK[1]) ** open]; }

  start(n, t, slow) {
    const [name, loud, away] = TUNES[n], [parts, len] = this.list[name], was = this.left[n], g = this.c.createGain();
    const p = was && t - was.t < away ? was.p : 0;
    const far = this.c.createBiquadFilter(), near = this.c.createGain(), [v, f] = this.at(this.open);
    far.type = 'lowpass'; far.Q.value = 0; far.frequency.value = f; near.gain.value = v; g.connect(far); far.connect(near); near.connect(this.to);
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(loud, t + (slow ? EASE.wait : 0), slow ? EASE.come : p ? 0.5 : 0.05);
    // A fight that starts again before the last one has died away must not be heard twice over.
    if (!slow && this.tail && t < this.tail.end) this.tail.g.gain.setTargetAtTime(0, t, 0.3);
    // At `t0` the piece had got to `p0`, and since then it has gone at `rate`. `k` counts parts, through as many repeats as it takes.
    this.seat = { n, g, far, near, parts, len, p, t0: 0, p0: p, rate: this.rate, k: Math.floor(p / PART), fresh: true, on: [], wait: false };
  }

  stop(t, slow) {
    const s = this.seat; this.seat = null; if (!s) return;
    this.left[s.n] = { t, p: s.fresh ? s.p : this.where(s, t) % (s.len + REST) };
    if (this.left[s.n].p > s.len - 1) this.left[s.n].p = 0;
    s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, slow ? EASE.go : 0.45);
    const last = slow ? 8.5 : 3; for (const q of s.on) q.src.stop(t + last);
    if (slow) this.tail = { g: s.g, end: t + last };
    setTimeout(() => s.near.disconnect(), last * 1000 + 1000);
    for (const key of this.kept.keys()) if (key.startsWith(`${s.n}-`)) this.kept.delete(key);
  }

  /** How far into the piece it is at time `t`, repeats included, and the other way round. */
  where(s, t) { return Math.max(0, s.p0 + (t - s.t0) * s.rate); }
  when(s, p) { return s.t0 + (p - s.p0) / s.rate; }
  /** Where part `k` begins in the piece. */
  begins(s, k) { return Math.floor(k / s.parts) * (s.len + REST) + (k % s.parts) * PART; }

  /** Faster or slower, like a gramophone somebody is leaning on: the pitch goes with it. Everything booked is booked again. */
  pace(rate) {
    this.rate = rate; const s = this.seat; if (!s || s.rate === rate) return;
    if (s.fresh) { s.rate = rate; return; }
    const t = this.c.currentTime + 0.03, on = s.on; s.p0 = this.where(s, t); s.t0 = t; s.rate = rate; s.on = [];
    for (const q of on) { q.src.onended = () => q.g.disconnect(); q.src.stop(t); if (this.begins(s, q.k) + q.buf.duration > s.p0) this.book(s, q.buf, q.k, t); }
  }

  /** Keep the next part fetched and booked. */
  feed(s, t) {
    if (s.wait || !s.fresh && this.when(s, this.begins(s, s.k)) - t > 9) return;
    s.wait = true; const i = s.k % s.parts;
    this.part(s.n, i).then((buf) => {
      this.kept.delete(`${s.n}-${i}`);
      if (this.seat !== s) return;
      const now = this.c.currentTime + 0.03, at = this.begins(s, s.k);
      // The first may start partway in, and starts whenever it arrives. Any other that comes late holds the rest up with it.
      if (s.fresh) { s.t0 = now; s.p0 = s.p; s.fresh = false; s.first = s.k; } else if (this.when(s, at) < now) { s.t0 = now; s.p0 = at; }
      this.book(s, buf, s.k, now); s.k++; s.wait = false;
    }, () => { this.kept.delete(`${s.n}-${i}`); this.bad[s.n] = this.c.currentTime + 30; });
  }

  /** Have part `k` heard from its place in the piece on, or from `now` if that has gone by. It fades in over the end of the one before. */
  book(s, buf, k, now) {
    const c = this.c, src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; src.playbackRate.value = s.rate; src.connect(g); g.connect(s.g);
    const from0 = this.begins(s, k), at = Math.max(now, this.when(s, from0)), from = Math.max(0, this.where(s, at) - from0), i = k % s.parts, last = i === s.parts - 1;
    // Loudness along the part: a point is [seconds into it, how loud].
    const line = [...(i > 0 && k !== s.first ? [[0, 0], [LAP[0], 0], [LAP[1], 1]] : [[0, 1]]), ...(last ? [] : [[PART + LAP[0], 1], [PART + LAP[1], 0]])];
    let v = line[0][1]; for (let j = 1; j < line.length; j++) { const [a, x] = line[j - 1], [b, y] = line[j]; if (from >= b) v = y; else if (from > a) v = x + (y - x) * (from - a) / (b - a); }
    g.gain.setValueAtTime(v, at); let was = v;
    for (const [p, y] of line) if (p > from) { const q = at + (p - from) / s.rate; if (y === was) g.gain.setValueAtTime(y, q); else g.gain.linearRampToValueAtTime(y, q); was = y; }
    src.start(at, from); if (!last) src.stop(at + (PART + LAP[1] + 0.02 - from) / s.rate);
    const e = { src, g, buf, k }; s.on.push(e); src.onended = () => { s.on = s.on.filter((q) => q !== e); g.disconnect(); };
  }
}
