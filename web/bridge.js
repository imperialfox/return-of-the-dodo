// The Blood module, seen from JavaScript: typed views over shared buffers and readable traps.
export class Game {
  /** `from` is the address of the game, or the answer to a request already on its way. */
  static async load(from, seed) {
    const res = await (from instanceof Promise ? from : fetch(from));
    if (!res.ok) throw new Error(`Could not load the game (${res.status}).`);
    const bytes = await res.arrayBuffer();
    const module = await WebAssembly.compile(bytes), g = new Game((await WebAssembly.instantiate(module, {})).exports, seed);
    g.module = module; // for the helpers, who need not compile it again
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

  /** Begin a shared raid. `crew` is everyone's `{ name, profile }`, in seat order, and `home` is this player's seat. `night` is 0 for a trip, or which night in the mill it is. With `again` it holds still until `release()`. */
  setOut(seed, home, crew, pvp, again = false, night = 0) {
    const b = new TextEncoder().encode(`[${crew.map((p) => `{"name":${JSON.stringify(p.name)},"pro":${p.profile}}`).join(',')}]`), at = this.buf('crew', b.length, Uint8Array);
    at.view.set(b);
    return this.guard(() => this.x.dodo_set_out(this.h, seed[0], seed[1], home, (again ? 1 : 0) | (pvp ? 2 : 0) | night << 2, at.ptr, b.length)) === 1;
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
    this.floats('rain', 14, 12); this.floats('tint', 16, 10); const trail = this.floats('trail', 17, 4000), trailRuns = this.words('trailRuns', 6, 512);
    const v = (n, T) => this.buf(n, 1, T).view;
    const f = v('frame', Float32Array).subarray(0, 104);
    const home = f[59] > 0.5;
    return { trail: v('trail', Float32Array), trailCount: trail.n, trailRuns: v('trailRuns', Uint32Array), trailRunCount: trailRuns.n, inst: v('inst', Float32Array), instCount: inst.n, dust: v('dust', Float32Array), dustCount: dust.n, rain: v('rain', Float32Array).subarray(0, 12), marks: v('marks', Float32Array), markCount: marks.n, lamps: v('lamps', Float32Array), lampCount: Math.min(lamps.n, 96), rays: v('rays', Float32Array).subarray(0, 1024), frame: f, tint: v('tint', Float32Array).subarray(0, 10), runs: v('runs', Uint32Array), runCount: runs.n, home, map: Math.round(f[83]), world: WORLD + 50 * Math.round(f[83]) };
  }
}

/** Where the items' models start, and the places': see M_GOODS and M_WORLD. And the clerks dressed for a place: M_LOCAL in game/art/rats.blood. */
export const GOODS = 800, WORLD = 1000, LOCAL = 5000;

/** The drawn map with this number, as the state gives it: the place, and 16 for each step in style. Only one style is kept at a time. */
export function sheet(game, r, code, ready) {
  if (!r.maps[code]) {
    for (const k of Object.keys(r.maps)) if (k >> 4 !== code >> 4) { r.gl.deleteTexture(r.maps[k]); delete r.maps[k]; }
    const px = ready || game.paint(256 + code), side = Math.sqrt(px.length / 4);
    r.maps[code] = r.image(px, side, side, false);
  }
  return r.maps[code];
}

// Which way the camera looks (Scene.lens): only photo mode turns it.
const LOOK = [-0.368, -0.758, -0.538], DOWN = [0, -1, 0];

/**
 * The same triangles, the nearest to the camera first. A card skips a dot that something already drawn hides, so what lies underneath (a floor under its
 * boards, the bottom of a treetop) is never painted. `step` metres count as equally near and keep their order, which lets corners be shared.
 * A triangle is as near as its farthest corner, or a floor all in one piece would come before the boards on it.
 */
export function nearest(v, i, way, step) {
  const n = i.length / 3, far = new Int32Array(n); let lo = 1e9, hi = -1e9;
  for (let t = 0; t < n; t++) {
    let m = -1e9;
    for (let k = t * 3; k < t * 3 + 3; k++) { const a = i[k] * 14; m = Math.max(m, v[a] * way[0] + v[a + 1] * way[1] + v[a + 2] * way[2]); }
    far[t] = Math.floor(m / step); if (far[t] < lo) lo = far[t]; if (far[t] > hi) hi = far[t];
  }
  // Counted out, not compared, so that it is quick and equals stay in order.
  const at = new Uint32Array(hi - lo + 2), out = new Uint32Array(i.length);
  for (let t = 0; t < n; t++) at[far[t] - lo + 1]++;
  for (let k = 1; k < at.length; k++) at[k] += at[k - 1];
  for (let t = 0; t < n; t++) { const o = at[far[t] - lo]++ * 3; out[o] = i[t * 3]; out[o + 1] = i[t * 3 + 1]; out[o + 2] = i[t * 3 + 2]; }
  return out;
}

/** Whether a model is worth putting in order, and how: buildings stand as they were made, plants are turned every way, so for them only the height counts. Land hides nothing of itself. */
const ordered = (id, v, i) => id > WORLD && id < LOCAL && (id - WORLD) % 50 && i.length > 6000 ? nearest(v, i, LOOK, 0.05) : (id < 60 || id >= 700 && id < 770) && i.length > 600 ? nearest(v, i, DOWN, 0.2) : i;

/** Squeeze a model for the graphics card: 14 floats a vertex into 24 bytes (32 for the sea, which carries depth). */
export function pack(v, i, sea) {
  const n = v.length / 14, stride = sea ? 32 : 24, small = n < 65536;
  const buf = new ArrayBuffer(n * stride), f = new Float32Array(buf), b = new Int8Array(buf), u = new Uint8Array(buf);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  const c8 = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
  for (let i = 0, a = 0, o = 0; i < n; i++, a += 14, o += stride) {
    for (let k = 0; k < 3; k++) { const q = v[a + k]; f[o / 4 + k] = q; if (q < lo[k]) lo[k] = q; if (q > hi[k]) hi[k] = q; b[o + 12 + k] = Math.round(v[a + 3 + k] * 127); u[o + 16 + k] = c8(Math.sqrt(Math.max(v[a + 6 + k], 0))); }
    b[o + 15] = Math.round(v[a + 13] * 127);
    u[o + 19] = c8(v[a + 9]); u[o + 20] = c8(v[a + 10]); u[o + 21] = c8(v[a + 11] / 8); u[o + 22] = c8(v[a + 12]); u[o + 23] = c8(-v[a + 12]);
    if (sea) { f[o / 4 + 6] = v[a + 6]; f[o / 4 + 7] = v[a + 7]; }
  }
  return { buf, idx: small ? new Uint16Array(i) : i, lo, hi, sea, small };
}

/** Do one job of furnishing: a model by its number, or `p` and the number of a texture. The same job gives the same answer in any copy of the game. */
export function make(game, job) {
  if (job[0] === 'p') return game.paint(+job.slice(1));
  const id = +job, m = game.mesh(id);
  if (!m) return m;
  const sea = id === WORLD + 1 || id === WORLD + 151 || id === WORLD + 251 || id === WORLD + 301;
  return pack(m.v, sea ? m.i : ordered(id, m.v, m.i), sea);
}

/** Call for helpers (crew.js). They take a moment to arrive, so call early: `furnish` tells them what to do. */
export function hire(n) {
  const crew = [];
  for (let i = 0; i < n; i++) try {
    const w = new Worker(new URL('crew.js', import.meta.url), { type: 'module' });
    w.onerror = (e) => { e.preventDefault?.(); w.terminate(); };
    crew.push(w);
  } catch { break; }
  return crew;
}

/**
 * Build every model and texture. `note(done, total)` may be async, which keeps the page alive.
 * Helpers beside this program (crew.js) take a share of the work, a few jobs at a time. This one works through the same list, so a helper that is slow,
 * or never answers, costs nothing but its help: whatever is still out at the end is simply done again here.
 */
export async function furnish(game, r, note = async () => {}, crew = []) {
  // Everything there could be; numbers without a model come back empty. The same numbers are in game/art/models.blood.
  const hand = game.words('state', 2, 32).data[9] >> 4, drawn = (map) => 'p' + (256 + map + hand * 16); // the style the map is drawn in
  const jobs = ['p10', 'p7', 'p1', 'p0', drawn(0), drawn(3), drawn(5), drawn(6), 'p3', 'p11', 'p13', 'p8', 'p5', 'p6', 'p12', 'p14'], some = (from, to) => { for (let i = from; i < to; i++) jobs.push(String(i)); };
  for (const [map, parts] of [[1, 13], [0, 40], [2, 5], [3, 26], [4, 26], [5, 11], [6, 26]]) some(WORLD + map * 50, WORLD + map * 50 + parts); // the Nest, the coast, the test room, the highlands, the mill of horde mode, the reef, the swamp
  some(0, WORLD);
  some(LOCAL, LOCAL + 120); // the clerks as four places dress them; the fourth is the swamp
  const total = jobs.length, made = new Set(), out = new Set(), got = [], paints = {};
  let next = 0, helped = 0, wake = () => {};
  const take = (n) => { const a = jobs.slice(next, next += n); return a; };
  const keep = (job, what) => {
    if (made.has(job)) return;
    made.add(job); out.delete(job);
    if (job[0] === 'p') paints[job] = what; else if (what) r.addMesh(+job, what);
  };
  if (game.module) for (const w of crew) {
    const send = (n) => { const a = take(n); for (const j of a) out.add(j); if (a.length) w.postMessage(a); };
    w.onmessage = ({ data }) => { if (data) { got.push(...data); send(BATCH); } else { send(BATCH); send(BATCH); } wake(); }; // two lots at a time, so that it never waits for the post
    w.postMessage(game.module);
  }
  while (made.size < total) {
    let job;
    if (got.length) { const [j, what] = got.shift(); if (!made.has(j)) helped++; keep(j, what); }
    else if ([job] = take(1), job) keep(job, make(game, job));
    else {
      // Only what the helpers hold is left. Give them a moment, then do it here.
      await Promise.race([new Promise((ok) => { wake = ok; }), new Promise((ok) => setTimeout(ok, PATIENCE))]);
      if (!got.length) { const [last] = [...out].slice(-1); keep(last, make(game, last)); }
    }
    await note(made.size, total);
  }
  for (const w of crew) w.terminate();
  r.noise = r.image(paints.p1, 256, 256, true);
  r.soil = r.image(paints.p7, 512, 512, true);
  r.turf = r.image(paints.p8, 512, 512, true);
  r.film = r.texture(512, 512, r.gl.RGBA8, r.gl.RGBA, r.gl.UNSIGNED_BYTE, r.gl.LINEAR, paints.p10);
  for (const k of [r.gl.TEXTURE_WRAP_S, r.gl.TEXTURE_WRAP_T]) r.gl.texParameteri(r.gl.TEXTURE_2D, k, r.gl.REPEAT);
  r.recolour(game.paint(9), 0); // so that the last step has one to be rehearsed with
  r.lands = {}; r.maps = {}; r.covers = {}; // by map number
  for (const [map, splat, cover] of [[0, 'p0', 'p5'], [3, 'p3', 'p6'], [5, 'p11', 'p12'], [6, 'p13', 'p14']]) {
    r.covers[map] = r.texture(256, 256, r.gl.RGBA8, r.gl.RGBA, r.gl.UNSIGNED_BYTE, r.gl.NEAREST, paints[cover]);
    r.lands[map] = r.image(paints[splat], 512, 512, false);
    sheet(game, r, map + hand * 16, paints[drawn(map)]);
  }
  r.bakeIcons(GOODS, 128);
  return helped / total;
}
const BATCH = 6, PATIENCE = 120; // jobs a helper is handed at once, and the milliseconds its last ones are waited for
