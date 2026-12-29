// The Blood module, seen from JavaScript: typed views over shared buffers and readable traps.
export class Game {
  static async load(url, seed) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Could not load the game (${res.status}).`);
    const bytes = await res.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes, {});
    const g = new Game(instance.exports, seed);
    /** Which build this is: a recording plays back only on the one it was made with. */
    g.build = crypto.subtle?.digest('SHA-256', bytes).then((d) => Array.from(new Uint8Array(d).slice(0, 4), (v) => v.toString(16).padStart(2, '0')).join('')).catch(() => '');
    return g;
  }

  constructor(x, seed) {
    this.x = x;
    this.bufs = {};
    x.__wasm_call_ctors?.();
    this.h = this.guard(() => x.dodo_new(seed[0], seed[1]));
  }

  /** Run a call; if the module traps, say where in the Blood source it stopped. */
  guard(f) {
    try { return f(); } catch (e) {
      this.broken = true;
      let at = '';
      try {
        const p = this.x.__blood_last_trap_ptr() >>> 0, v = new DataView(this.x.memory.buffer);
        const fn = v.getUint32(p + 8, true), n = v.getUint32(p + 12, true);
        if (n && n < 500) at = ` in ${new TextDecoder().decode(new Uint8Array(this.x.memory.buffer, fn, n))} (kind ${v.getUint32(p, true)}, expression ${v.getUint32(p + 4, true)})`;
      } catch { /* the trap record itself is unreadable */ }
      this.why = `The game stopped${at}: ${e.message}`;
      throw new Error(this.why, { cause: e });
    }
  }

  /** A named buffer in module memory that only ever grows. */
  buf(name, count, Type) {
    let b = this.bufs[name];
    if (!b || b.count < count) {
      if (b) this.x.blood_free(b.ptr, b.count * Type.BYTES_PER_ELEMENT, 16);
      const size = Math.max(16, Math.ceil(count * 1.3));
      b = this.bufs[name] = { ptr: this.x.blood_alloc(size * Type.BYTES_PER_ELEMENT, 16) >>> 0, count: size, Type, view: null };
    }
    if (!b.view || b.view.buffer !== this.x.memory.buffer) b.view = new Type(this.x.memory.buffer, b.ptr, b.count);
    return b;
  }

  pull(fn, name, what, Type, guess) {
    let b = this.buf(name, guess, Type);
    let n = this.guard(() => this.x[fn](this.h, what, b.ptr, b.count));
    if (n > b.count) { b = this.buf(name, n, Type); n = this.guard(() => this.x[fn](this.h, what, b.ptr, b.count)); }
    b = this.buf(name, 1, Type);
    return { data: b.view, n };
  }

  floats(name, what, guess = 1024) { return this.pull('dodo_floats', name, what, Float32Array, guess); }
  words(name, what, guess = 1024) { return this.pull('dodo_words', name, what, Uint32Array, guess); }
  bytes(name, what, guess = 1024) { return this.pull('dodo_bytes', name, what, Uint8Array, guess); }

  /** This player's dodo, as text the others need before a shared raid. */
  profile() { const n = this.guard(() => this.x.dodo_write(this.h, 4)); return new TextDecoder().decode(this.bytes('text', 0, n).data.slice(0, n)); }

  /** Begin a shared raid. `crew` is everyone's `{ name, profile }`, in seat order, and `home` is this player's seat. With `again` it holds still until `release()`. */
  setOut(seed, home, crew, pvp, again = false) {
    const b = new TextEncoder().encode(`[${crew.map((p) => `{"name":${JSON.stringify(p.name)},"pro":${p.profile}}`).join(',')}]`), at = this.buf('crew', b.length, Uint8Array);
    at.view.set(b);
    return this.guard(() => this.x.dodo_set_out(this.h, seed[0], seed[1], home, (again ? 1 : 0) | (pvp ? 2 : 0), at.ptr, b.length)) === 1;
  }

  /** What this player has done since last asked, to send to the others: the first tick, then the turns. Null if nothing. */
  news() {
    const w = this.words('news', 3, 256);
    if (!w.n) return null;
    const out = w.data.slice(0, w.n);
    this.guard(() => this.x.dodo_sent(this.h));
    return out;
  }

  /** News from the player in `seat`. False if it made no sense. */
  heard(seat, news) {
    const at = this.buf('heard', news.length, Uint32Array);
    at.view.set(news.subarray(1));
    return this.guard(() => this.x.dodo_heard(this.h, seat, news[0], at.ptr, news.length - 1)) === 1;
  }

  /** The player in `seat` is here again from tick `at`. False if this copy can no longer agree with the others. */
  back(seat, at) { return this.guard(() => this.x.dodo_back(this.h, seat, at)) === 1; }

  /** Up to date again: this player may move. */
  release() { this.guard(() => this.x.dodo_release(this.h)); }

  left(seat) { this.guard(() => this.x.dodo_left(this.h, seat)); }

  /** How the shared raid stands, or null: `mark` at tick `markAt` must be the same for everyone. */
  shared() {
    const w = this.words('shared', 4, 16), [crew, home, ticks, slow, markAt, mark] = w.data;
    return w.n ? { crew, home, ticks, slow: slow === 9 ? -1 : slow, markAt, mark, next: Array.from(w.data.slice(6, w.n)) } : null;
  }

  mesh(id) {
    const n = this.guard(() => this.x.dodo_mesh(this.h, id));
    if (!n) return null;
    const i = this.words('meshI', 1, n / 8), v = this.floats('meshV', 3, n);
    return { v: v.data.subarray(0, v.n), i: this.buf('meshI', 1, Uint32Array).view.slice(0, i.n) };
  }

  paint(what, guess) {
    const n = this.guard(() => this.x.dodo_paint(this.h, what));
    return this.bytes('paint', 0, n).data.slice(0, n);
  }

  /** Everything the renderer needs for the frame just built. */
  picture() {
    const inst = this.floats('inst', 1, 40000), dust = this.floats('dust', 2, 8000), marks = this.floats('marks', 15, 2048), lamps = this.floats('lamps', 4, 96), rays = this.floats('rays', 5, 1024), frame = this.floats('frame', 0, 100), runs = this.words('runs', 0, 2048);
    this.floats('rain', 14, 12);
    const v = (n, T) => this.buf(n, 1, T).view;
    const f = v('frame', Float32Array).subarray(0, 100);
    const home = f[59] > 0.5;
    return { inst: v('inst', Float32Array), instCount: inst.n, dust: v('dust', Float32Array), dustCount: dust.n, rain: v('rain', Float32Array).subarray(0, 12), marks: v('marks', Float32Array), markCount: marks.n, lamps: v('lamps', Float32Array), lampCount: Math.min(lamps.n, 96), rays: v('rays', Float32Array).subarray(0, 1024), frame: f, runs: v('runs', Uint32Array), runCount: runs.n, home, map: Math.round(f[83]), world: WORLD + 50 * Math.round(f[83]) };
  }
}

/** Where the items' models start, and the places': see M_GOODS and M_WORLD. */
export const GOODS = 800, WORLD = 1000;

/** The drawn map with this number, as the state gives it: the place, and 16 for each step in style. Only one style is kept at a time. */
export function sheet(game, r, code) {
  if (!r.maps[code]) {
    for (const k of Object.keys(r.maps)) if (k >> 4 !== code >> 4) { r.gl.deleteTexture(r.maps[k]); delete r.maps[k]; }
    const px = game.paint(256 + code), side = Math.sqrt(px.length / 4);
    r.maps[code] = r.image(px, side, side, false);
  }
  return r.maps[code];
}

/** Build every model and texture. `note(done, total)` may be async, which keeps the page alive. */
export async function furnish(game, r, note = async () => {}) {
  // Everything there could be; numbers without a model come back empty. The same numbers are in game/art/models.blood.
  const ids = [], some = (from, to) => { for (let i = from; i < to; i++) ids.push(i); };
  some(0, GOODS + 128);
  for (const [map, parts] of [[1, 13], [0, 40], [2, 5], [3, 26], [4, 5]]) some(WORLD + map * 50, WORLD + map * 50 + parts); // the Nest, the coast, the test room, the highlands, the mill of horde mode
  const total = ids.length + 9;
  let done = 0;
  for (const id of ids) {
    const m = game.mesh(id);
    if (m) r.addMesh(id, m.v, m.i, id === WORLD + 1 || id === WORLD + 151);
    await note(++done, total);
  }
  r.noise = r.image(game.paint(1), 256, 256, true); await note(++done, total);
  r.soil = r.image(game.paint(7), 512, 512, true); await note(++done, total);
  r.turf = r.image(game.paint(8), 512, 512, true); await note(++done, total);
  r.lands = {}; r.maps = {}; r.covers = {}; // by map number
  const hand = game.words('state', 2, 32).data[9] >> 4;
  for (const [map, splat, cover] of [[0, 0, 5], [3, 3, 6]]) {
    r.covers[map] = r.texture(256, 256, r.gl.RGBA8, r.gl.RGBA, r.gl.UNSIGNED_BYTE, r.gl.NEAREST, game.paint(cover)); await note(++done, total);
    r.lands[map] = r.image(game.paint(splat), 512, 512, false); await note(++done, total);
    sheet(game, r, map + hand * 16); await note(++done, total);
  }
  r.bakeIcons(GOODS, 128);
}
