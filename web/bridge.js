// The Blood module, seen from JavaScript: typed views over shared buffers and readable traps.
export class Game {
  static async load(url, seed) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Could not load the game (${res.status}).`);
    const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), {});
    return new Game(instance.exports, seed);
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
      throw new Error(`The game stopped${at}: ${e.message}`);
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
    const inst = this.floats('inst', 1, 40000), dust = this.floats('dust', 2, 8000), lamps = this.floats('lamps', 4, 64), rays = this.floats('rays', 5, 256), frame = this.floats('frame', 0, 96), runs = this.words('runs', 0, 2048);
    const v = (n, T) => this.buf(n, 1, T).view;
    const f = v('frame', Float32Array).subarray(0, 96);
    const home = f[59] > 0.5;
    return { inst: v('inst', Float32Array), instCount: inst.n, dust: v('dust', Float32Array), dustCount: dust.n, lamps: v('lamps', Float32Array), lampCount: Math.min(lamps.n, 64), rays: v('rays', Float32Array).subarray(0, 256), frame: f, runs: v('runs', Uint32Array), runCount: runs.n, home, world: 200 + 50 * Math.round(f[59]) };
  }
}

/** Build every model and texture. `note(done, total)` may be async, which keeps the page alive. */
export async function furnish(game, r, note = async () => {}) {
  const ids = [];
  for (let i = 0; i < 86; i++) ids.push(i);
  for (let i = 100; i < 164; i++) ids.push(i); // one per item, with room for more: numbers without a model come back empty
  for (let i = 250; i < 256; i++) ids.push(i);
  for (let i = 200; i < 240; i++) ids.push(i);
  for (let i = 300; i < 305; i++) ids.push(i); // the test room
  const total = ids.length + 2;
  let done = 0;
  for (const id of ids) {
    const m = game.mesh(id);
    if (m) r.addMesh(id, m.v, m.i, id === 201);
    await note(++done, total);
  }
  r.noise = r.image(game.paint(1), 256, 256, true); await note(++done, total);
  r.splat = r.image(game.paint(0), 512, 512, false); await note(++done, total);
  r.bakeIcons(100, 64);
}
