// WebGL2 renderer. It draws what the Blood side lists and decides nothing about the game.
import * as S from './shaders.js';

/**
 * How much of the world each level draws. `share` is how many dots, in parts of 2.4 million, and `top` how many may be drawn for one shown.
 * `edges` is multisampling, `map` the side of the shadow map, `soft` whether shadows soften with height, `nooks` whether corners darken,
 * `beams` sunlight in the air of a room. `grade` picks the wording of the effects (GRADES in shaders.js). What is thinned out of the
 * scene itself goes by the same number: `Scene.detail` in game/art/scene.blood.
 */
export const LEVELS = [
  { name: 'Saver', share: 0.25, top: 1, edges: 0, map: 1024, soft: 0, nooks: 0, beams: 0, grade: 'plain' },
  { name: 'Low', share: 0.45, top: 1, edges: 0, map: 2048, soft: 0, nooks: 0, beams: 0, grade: 'full' },
  { name: 'Balanced', share: 0.8, top: 1.25, edges: 4, map: 2048, soft: 1, nooks: 1, beams: 0, grade: 'full' },
  { name: 'High', share: 1.5, top: 1.5, edges: 4, map: 2048, soft: 1, nooks: 1, beams: 1, grade: 'full' },
  { name: 'Ultra', share: 2.4, top: 1.5, edges: 4, map: 4096, soft: 1, nooks: 1, beams: 1, grade: 'rich' },
  { name: 'Max', share: 4, top: 2, edges: 4, map: 4096, soft: 1, nooks: 1, beams: 1, grade: 'rich' },
];
/** Is this a plant and nothing else: wind in every triangle, no material, no glow, nothing loose? The bytes are as `pack` lays them: 15 what it is made of, 21 glow, 22 wind, 23 loose. */
function leafy(b, idx) {
  for (let o = 0; o < b.length; o += 24) if (b[o + 15] > 127 || b[o + 21] || b[o + 23]) return false;
  for (let i = 0; i < idx.length; i += 3) if (!b[idx[i] * 24 + 22] && !b[idx[i + 1] * 24 + 22] && !b[idx[i + 2] * 24 + 22]) return false;
  return idx.length > 0;
}
/** The effects that have something to leave out. */
const GRADED = ['mesh', 'mesh_whole', 'leaf', 'leaf_whole', 'ground', 'sea', 'marks', 'occlude', 'finish'];

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('This browser has no WebGL 2, which the game needs.');
    this.gl = gl;
    this.scale = 1;
    this.quality = 3; // which of LEVELS; edges are smoothed at all of them
    this.meshes = new Map();
    this.size = [0, 0];
    this.start();
  }

  start() {
    const gl = this.gl;
    const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    // The packed format is half the size of RGBA16F. Nothing reads the alpha it lacks, and moving pixels about is most of the cost on Apple's chips.
    this.hdr = gl.getExtension('EXT_color_buffer_float') ? [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT] : half ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
    const n = half ? gl.getInternalformatParameter(gl.RENDERBUFFER, this.hdr[0], gl.SAMPLES) : null;
    this.samples = n && n.length ? Math.min(4, n[0]) : (half ? 0 : 4);
    this.prog = {};
    // Compile everything first, then link-check, so drivers can work in parallel.
    const jobs = Object.entries({ mesh: S.mesh, mesh_whole: S.mesh_whole, leaf: S.leaf, leaf_whole: S.leaf_whole, depth: S.depth, ground: S.ground, sea: S.sea, marks: S.marks, nooks: S.nooks, dust: S.dust, rain: S.rain, occlude: S.occlude, down: S.down, up: S.up, finish: S.finish, smooth: S.smooth_, streak: S.streak, show: S.show, tinted: S.tinted, icon: S.icon, ui: S.ui }).flatMap(([k, v]) => (GRADED.includes(k) ? (k === 'occlude' ? ['full'] : ['full', 'plain']).map((q) => [`${k} ${q}`, this.compile(S.at(v, q))]) : [[k, this.compile(v)]]));
    for (const [k, p] of jobs) this.prog[k] = this.finishLink(k, p);
    this.frameBuf = gl.createBuffer();
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.frameBuf);
    gl.bufferData(gl.UNIFORM_BUFFER, 416, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.frameBuf);
    this.instBuf = gl.createBuffer();
    // Never empty, so models drawn without instances still have something bound.
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferData(gl.ARRAY_BUFFER, 80, gl.STREAM_DRAW);
    this.dustBuf = gl.createBuffer();
    this.trailBuf = gl.createBuffer();
    this.markBuf = gl.createBuffer();
    this.uiBuf = gl.createBuffer();
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.dustVao = this.quadVao(this.dustBuf, 56, [[4, 4, 0], [5, 4, 16], [6, 4, 32], [7, 2, 48]]);
    this.markVao = this.quadVao(this.markBuf, 56, [[4, 4, 0], [5, 4, 16], [6, 4, 32], [7, 2, 48]]);
    this.uiVao = this.quadVao(this.uiBuf, 64, [[4, 4, 0], [5, 4, 16], [6, 4, 32], [7, 4, 48]]);
    this.rainVao = this.quadVao(this.quad, 8, []);
    this.empty = gl.createVertexArray();
    this.shade(LEVELS[this.quality].map);
    // The same map read as plain distances, to tell how far a shadow has fallen.
    this.plain = gl.createSampler();
    for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.NONE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.samplerParameteri(this.plain, k, v);
    gl.bindSampler(7, this.plain);
    this.rays = this.texture(256, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    this.blank = this.texture(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, new Uint8Array([255, 255, 255, 255]));
    this.font = this.icons = this.map = this.noise = this.soil = this.turf = this.blank;
  }

  compile(src) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, src.vs], [gl.FRAGMENT_SHADER, src.fs]]) {
      const o = gl.createShader(t);
      gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    return p;
  }

  finishLink(name, p) {
    const gl = this.gl;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const logs = gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n');
      throw new Error(`shader ${name}: ${gl.getProgramInfoLog(p)}\n${logs}`);
    }
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    const b = gl.getUniformBlockIndex(p, 'Frame');
    if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, b, 0);
    return { p, u };
  }

  texture(w, h, inner, format, type, filter, data = null) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /** A mipmapped colour texture from RGBA bytes. */
  image(data, w, h, repeat) {
    const gl = this.gl, t = this.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, data);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (repeat) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); }
    return t;
  }

  target(color, depth) {
    const gl = this.gl, f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (color) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
    else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    return f;
  }

  quadVao(buf, stride, attrs) {
    const gl = this.gl, v = gl.createVertexArray();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (const [loc, n, off] of attrs) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(loc, 1); }
    gl.bindVertexArray(null);
    return v;
  }

  /** Upload a model that `pack` has squeezed. */
  addMesh(id, { buf, idx, lo, hi, sea, small }) {
    const gl = this.gl, stride = sea ? 32 : 24;
    const old = this.meshes.get(id);
    if (old) { gl.deleteVertexArray(old.vao); gl.deleteBuffer(old.vb); gl.deleteBuffer(old.ib); }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, stride, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, stride, 16);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, stride, 20);
    if (sea) { gl.enableVertexAttribArray(9); gl.vertexAttribPointer(9, 2, gl.FLOAT, false, stride, 24); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
    for (let k = 4; k < 9; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 80, (k - 4) * 16); gl.vertexAttribDivisor(k, 1); }
    gl.bindVertexArray(null);
    this.meshes.set(id, { vao, vb, ib, count: idx.length, type: small ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, lo, hi, bytes: buf.byteLength + idx.length * (small ? 2 : 4), tris: idx.length / 3, leafy: !sea && leafy(new Uint8Array(buf.buffer || buf, buf.byteOffset || 0, buf.byteLength), idx) });
  }

  resize(w, h) {
    const gl = this.gl, rw = Math.max(2, Math.round(w * this.scale)), rh = Math.max(2, Math.round(h * this.scale));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    if (this.size[0] === rw && this.size[1] === rh && this.builtQuality === this.quality) return;
    for (const o of this.dead || []) o();
    this.dead = [];
    const tex = (...a) => { const t = this.texture(...a); this.dead.push(() => gl.deleteTexture(t)); return t; };
    const fbo = (...a) => { const t = this.target(...a); this.dead.push(() => gl.deleteFramebuffer(t)); return t; };
    this.size = [rw, rh]; this.builtQuality = this.quality;
    const lv = LEVELS[this.quality]; if (this.shadowSide !== lv.map) this.shade(lv.map);
    this.color = tex(rw, rh, ...this.hdr, gl.LINEAR);
    this.depthTex = tex(rw, rh, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    this.flat = fbo(this.color, this.depthTex);
    const s = Math.min(lv.edges, this.samples);
    this.multi = null;
    if (s > 1) {
      const c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), f = gl.createFramebuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, this.hdr[0], rw, rh);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, rw, rh);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      this.dead.push(() => { gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); gl.deleteFramebuffer(f); });
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) this.multi = f;
    }
    const done = tex(rw, rh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    this.done = { t: done, f: fbo(done, null) };
    const even = tex(rw, rh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    this.even = { t: even, f: fbo(even, null), deep: fbo(even, this.depthTex) }; // the second also knows how far everything is, for `streaks`
    this.chain = [];
    for (let i = 1; i <= 5; i++) {
      const w1 = Math.max(2, rw >> i), h1 = Math.max(2, rh >> i), t = tex(w1, h1, ...this.hdr, gl.LINEAR);
      this.chain.push({ w: w1, h: h1, t, f: fbo(t, null) });
    }
    const t = tex(this.chain[0].w, this.chain[0].h, ...this.hdr, gl.LINEAR);
    this.halfTex = { t, f: fbo(t, null) };
    const a = tex(this.chain[0].w, this.chain[0].h, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, gl.NEAREST);
    this.ao = { t: a, f: fbo(a, null) };
  }

  /** Pick an effect up, at the grade of the level being drawn. The two that Automatic moves between are made while loading, the richest when first asked for. */
  use(name) {
    let k = name;
    if (GRADED.includes(name)) { const g = LEVELS[this.quality].grade; k = `${name} ${g}`; if (!this.prog[k]) this.prog[k] = this.finishLink(k, this.compile(S.at(S[name], g))); }
    const p = this.prog[k]; this.gl.useProgram(p.p); return p.u;
  }

  /** The sun's view of the world, `side` dots each way. */
  shade(side) {
    const gl = this.gl;
    if (this.shadowTex) { gl.deleteTexture(this.shadowTex); gl.deleteFramebuffer(this.shadowFbo); }
    this.shadowTex = this.texture(side, side, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.shadowFbo = this.target(null, this.shadowTex); this.shadowSide = side;
  }
  bind(loc, unit, tex) { const gl = this.gl; if (loc === undefined) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); }

  /** Point drawing at a target whose old contents are not wanted, so they are never fetched back. */
  onto(t, w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, t); gl.viewport(0, 0, w, h); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]); }

  /** Only the edges of a model whose arrays are bound, for /wireframe. They are worked out the first time they are asked for. */
  string(m, n) {
    const gl = this.gl, E = gl.ELEMENT_ARRAY_BUFFER;
    if (!m.edges) {
      const T = m.type === gl.UNSIGNED_SHORT ? Uint16Array : Uint32Array, tri = new T(m.count), out = new T(m.count * 2);
      gl.getBufferSubData(E, 0, tri);
      for (let i = 0; i < m.count; i += 3) for (let k = 0; k < 3; k++) { out[(i + k) * 2] = tri[i + k]; out[(i + k) * 2 + 1] = tri[i + (k + 1) % 3]; }
      m.edges = gl.createBuffer(); gl.bindBuffer(E, m.edges); gl.bufferData(E, out, gl.STATIC_DRAW);
    } else gl.bindBuffer(E, m.edges);
    gl.drawElementsInstanced(gl.LINES, m.count * 2, m.type, 0, n);
    gl.bindBuffer(E, m.ib);
  }

  runs(f, only, painter = 0) {
    const gl = this.gl, r = f.runs;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
    for (let i = 0; i < f.runCount; i += 4) {
      if (only ? !(r[i + 3] & 1) : r[i + 3] & 4) continue;
      const m = this.meshes.get(r[i]);
      if (!m || !only && painter !== (r[i + 3] & 8 ? 1 : 0) + (m.leafy ? 2 : 0)) continue;
      if (this.hero) gl.uniform1f(this.hero, r[i + 3] & 2);
      gl.bindVertexArray(m.vao);
      const o = r[i + 1] * 80;
      for (let k = 0; k < 5; k++) gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, 80, o + k * 16);
      if (this.wire && !only) this.string(m, r[i + 2]); else gl.drawElementsInstanced(gl.TRIANGLES, m.count, m.type, 0, r[i + 2]);
      this.stats.draws++; this.stats.tris += m.tris * r[i + 2];
    }
  }

  light(u, f) {
    const gl = this.gl;
    this.bind(u.uShadow, 0, this.shadowTex);
    this.bind(u.uNoise, 1, this.noise);
    this.bind(u.uCaster, 7, this.shadowTex); if (u.uFine) gl.uniform1f(u.uFine, LEVELS[this.quality].soft);
    gl.uniform1i(u.uLampCount, f.lampCount / 12);
    if (f.lampCount) gl.uniform4fv(u.uLamps, f.lamps.subarray(0, f.lampCount));
  }

  full(u) { const gl = this.gl; gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  /** One frame. `f` holds typed-array views filled by the game. */
  draw(f, w, h) {
    const gl = this.gl;
    if (gl.isContextLost()) return;
    this.resize(w, h);
    this.stats = { draws: 0, tris: 0 };
    const lv = LEVELS[this.quality], plain = lv.grade === 'plain';
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.frameBuf);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, f.frame);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, f.inst.subarray(0, f.instCount), gl.STREAM_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dustBuf);
    gl.bufferData(gl.ARRAY_BUFFER, f.dust.subarray(0, f.dustCount), gl.STREAM_DRAW);
    if (f.markCount) { gl.bindBuffer(gl.ARRAY_BUFFER, this.markBuf); gl.bufferData(gl.ARRAY_BUFFER, f.marks.subarray(0, f.markCount), gl.STREAM_DRAW); }
    gl.bindTexture(gl.TEXTURE_2D, this.rays);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA, gl.FLOAT, f.rays);

    // Sun's view.
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
    gl.viewport(0, 0, this.shadowSide, this.shadowSide);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
    this.use('depth');
    this.runs(f, true);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // The world.
    const [rw, rh] = this.size;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.multi || this.flat);
    gl.viewport(0, 0, rw, rh);
    const dark = f.home;
    gl.clearColor(dark ? 0.004 : 0.02, dark ? 0.0035 : 0.09, dark ? 0.004 : 0.14, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Four painters, from the one that can do everything to the one that does least. What each may draw: see `leaf` and WHOLE in shaders.js.
    let u;
    for (const [k, name] of ['mesh', 'mesh_whole', 'leaf', 'leaf_whole'].entries()) { u = this.use(name); this.hero = u.uHero; this.light(u, f); this.runs(f, false, k); }
    this.hero = null;
    const land = this.meshes.get(f.world);
    u = this.use('ground'); this.light(u, f); this.bind(u.uSplat, 2, this.lands[f.map] || this.lands[0]); this.bind(u.uSoil, 3, this.soil); this.bind(u.uTurf, 4, this.turf);
    if (land) { gl.bindVertexArray(land.vao); if (this.wire) this.string(land, 1); else gl.drawElements(gl.TRIANGLES, land.count, land.type, 0); this.stats.draws++; this.stats.tris += land.tris; }
    // Marks bring their colour already weighed by how solid they are, so that lamplight can be added and cover nothing.
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // The shade of a room comes first in the list, if there is any.
    let shades = 0; while (shades * 14 < f.markCount && f.marks[shades * 14 + 7] > 5.5) shades++;
    if (shades) { this.use('nooks'); gl.depthMask(false); gl.bindVertexArray(this.markVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shades); gl.depthMask(true); this.stats.draws++; }
    if (f.markCount > shades * 14) { u = this.use('marks'); this.light(u, f); gl.depthMask(false); gl.bindVertexArray(this.markVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.markCount / 14); gl.depthMask(true); this.stats.draws++; }
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const water = this.meshes.get(f.world + 1);
    if (water) { u = this.use('sea'); this.light(u, f); gl.bindVertexArray(water.vao); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, water.count, water.type, 0); this.stats.draws++; }
    gl.depthMask(false);
    if (f.dustCount) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = this.use('dust'); this.bind(u.uShadow, 0, this.shadowTex); this.bind(u.uNoise, 1, this.noise); gl.bindVertexArray(this.dustVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.dustCount / 14); this.stats.draws++; }
    if (f.rain[0] > 0) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = this.use('rain'); this.bind(u.uCover, 0, this.covers?.[f.map] || this.blank);
      gl.uniform4fv(u.uRain, f.rain); gl.uniform1f(u.uPixel, 1 / (f.frame[75] * rh));
      gl.bindVertexArray(this.rainVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.rain[0]); this.stats.draws++;
    }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    if (this.multi) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.multi); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.flat);
      gl.blitFramebuffer(0, 0, rw, rh, 0, 0, rw, rh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.blitFramebuffer(0, 0, rw, rh, 0, 0, rw, rh, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.multi); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    }
    const proj = [4, 90, rw / rh / f.frame[75], 1 / f.frame[75]];
    const c = this.chain;
    if (lv.nooks) {
      this.onto(this.ao.f, c[0].w, c[0].h);
      u = this.use('occlude'); this.bind(u.uDepth, 0, this.depthTex); this.bind(u.uShadow, 1, this.shadowTex); gl.uniform4fv(u.uProj, proj); gl.uniform1f(u.uBeams, lv.beams); this.full();
    }
    if (!plain) this.glow(rw, rh);
    gl.disable(gl.BLEND);
    this.onto(this.done.f, rw, rh);
    u = this.use('finish');
    this.bind(u.uColor, 0, this.color); this.bind(u.uGlow, 1, c[0].t); this.bind(u.uAo, 2, this.ao.t); this.bind(u.uDepth, 3, this.depthTex); this.bind(u.uHalf, 4, this.halfTex.t); this.bind(u.uRays, 5, this.rays);
    gl.uniform4fv(u.uProj, proj); gl.uniform4f(u.uTone, 1, lv.nooks, 0, 0);
    this.full();
    // Edges are smoothed at every quality level, at the size the world was drawn; only then is the picture brought up to the size of the screen.
    const fast = f.trailRunCount > 0;
    this.onto(fast ? this.even.deep : this.even.f, rw, rh);
    u = this.use('smooth'); this.bind(u.uTex, 0, this.done.t); gl.uniform3f(u.uStep, 1 / rw, 1 / rh, 0); this.full();
    if (fast) this.streaks(f, rw, rh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    // Fewer dots than the screen has are sharpened, the more so the fewer they are, until fine detail stands out as it would in the full picture. Saver goes without.
    const part = rw / w, crisp = part < 1 && this.quality ? 1 - 0.6 * part : 0;
    u = f.tint?.[0] ? this.colours(f.tint, w, h) : this.use('show'); this.bind(u.uTex, 0, this.even.t); gl.uniform1f(u.uCrisp, crisp); gl.uniform2f(u.uPixel, 1 / rw, 1 / rh); gl.uniform1f(u.uSeed, f.frame[35] % 1); this.full();
  }

  /** Smear what moves fast over the finished picture, from the one before its edges were smoothed. See `streak` in shaders.js. */
  streaks(f, rw, rh) {
    const gl = this.gl, r = f.trailRuns, u = this.use('streak');
    this.bind(u.uTex, 0, this.done.t); gl.uniform2f(u.uPixel, 1 / rw, 1 / rh);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.trailBuf); gl.bufferData(gl.ARRAY_BUFFER, f.trail.subarray(0, f.trailCount), gl.STREAM_DRAW);
    // Behind whatever it is behind, and a little nearer than itself.
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -8);
    for (let i = 0; i < f.trailRunCount; i += 4) {
      const m = this.meshes.get(r[i]); if (!m) continue;
      const at = r[i + 1] * 112, n = r[i + 2]; gl.bindVertexArray(m.vao);
      // Where it is, its fade and seed, and the way it came.
      for (const [k, o] of [[4, 0], [5, 16], [6, 32], [8, 48], [9, 64], [10, 80], [11, 96]]) { gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 112, at + o); if (k > 8) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); } }
      for (const then of [1, 0]) { gl.uniform1f(u.uThen, then); gl.drawElementsInstanced(gl.TRIANGLES, m.count, m.type, 0, n); }
      for (let k = 9; k < 12; k++) gl.disableVertexAttribArray(k);
      this.stats.draws += 2; this.stats.tris += m.tris * n * 2;
    }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
  }

  /** Ready the last step for the player's own colours, as `Look.out` in game/app/colour.blood gives them. */
  colours([, edge, from, to, amp, dye, tall, jx, jy, line], w, h) {
    const gl = this.gl, u = this.use('tinted');
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, this.cube); gl.uniform1i(u.uCube, 1); this.bind(u.uFilm, 2, this.film);
    gl.uniform4f(u.uEdge, edge, from, to, line);
    // Half a clump of grain, 0.018 mm across, in dots of this screen: a picture on the film is `tall` mm high.
    gl.uniform4f(u.uGrain, amp, dye, 1 / Math.max(0.018 / tall * Math.max(h, w * 9 / 16) / 2, 0.7), 0); gl.uniform4f(u.uJump, jx, jy, 0, 0);
    return u;
  }

  /** Take over a new cube of colours, 32 to a side. */
  recolour(bytes, rev) {
    const gl = this.gl; this.cubeRev = rev; gl.activeTexture(gl.TEXTURE1);
    if (!this.cube) {
      this.cube = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, this.cube);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
    } else gl.bindTexture(gl.TEXTURE_3D, this.cube);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 32, 32, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
  }

  /** The glow round bright things, and the soft copy for the edges of the frame. */
  glow(rw, rh) {
    const gl = this.gl, c = this.chain; let u;
    // Bloom, and a soft half-size copy for the blurred edges of the frame.
    u = this.use('down');
    this.onto(this.halfTex.f, c[0].w, c[0].h);
    this.bind(u.uTex, 0, this.color); gl.uniform3f(u.uStep, 1.6 / rw, 1.6 / rh, 0); this.full();
    for (let i = 0; i < c.length; i++) {
      this.onto(c[i].f, c[i].w, c[i].h);
      const s = i ? c[i - 1] : { w: rw, h: rh, t: this.halfTex.t };
      this.bind(u.uTex, 0, s.t); gl.uniform3f(u.uStep, 1 / s.w, 1 / s.h, i ? 0 : 1); this.full();
    }
    u = this.use('up'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = c.length - 1; i > 0; i--) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, c[i - 1].f); gl.viewport(0, 0, c[i - 1].w, c[i - 1].h);
      this.bind(u.uTex, 0, c[i].t); gl.uniform3f(u.uStep, 1 / c[i].w, 1 / c[i].h, 0); this.full();
    }
  }

  /**
   * Draw one of everything, too small to see, behind the loading screen. Browsers put off much of the work of a model or an effect
   * until it is first drawn, and that must not fall in the middle of a raid. Plain edges and smoothed ones are prepared apart.
   */
  rehearse() {
    const gl = this.gl, was = [this.quality, this.scale], worlds = [1000, 1100, 1150, 1200];
    const apart = new Set(worlds.flatMap((w) => [w, w + 1])), ids = [...this.meshes.keys()].filter((id) => !apart.has(id));
    // One for each painter of models: something solid and a plant, each as a thing that may be cut away and as one that may not. See `draw`.
    const plant = ids.find((id) => this.meshes.get(id).leafy) ?? ids[0], solid = ids.find((id) => !this.meshes.get(id).leafy) ?? ids[0], some = [solid, plant].flatMap((id) => [id, 0, 1, 1, id, 0, 1, 9]);
    const frame = new Float32Array(100), lamps = new Float32Array(96);
    frame[0] = frame[75] = 1; // the lens, which is divided by
    const f = { frame, lamps, lampCount: 12, rays: new Float32Array(1024), inst: new Float32Array(20), instCount: 20, dust: new Float32Array(14), dustCount: 14, rain: new Float32Array([1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1]), marks: Float32Array.from({ length: 28 }, (_, i) => (i === 7 ? 6 : 0)) /* the shade of a room, and a stain */, markCount: 28, runs: new Uint32Array([...some, ...ids.flatMap((id) => [id, 0, 1, 1])]), runCount: some.length + ids.length * 4, map: 0, home: false };
    this.scale = 1;
    // Every model the first time; after that four stand for all, since only the effects differ.
    for (const [q, w, n] of [[3, 1000, f.runCount], [3, 1100, 16], [3, 1150, 16], [3, 1200, 16], [1, 1000, 16], [0, 1000, 16]]) {
      this.quality = q;
      this.draw({ ...f, trail: new Float32Array(28), trailCount: 28, trailRuns: new Uint32Array([ids[0], 0, 1, 0]), trailRunCount: n > 16 ? 4 : 0, runCount: n, world: w, map: w === 1150 ? 3 : 0, tint: n > 16 ? [1, 0, 0, 1, 0.01, 0, 16, 0, 0, -1] : null }, 64, 64);
    }
    this.drawUi(new Float32Array(16), 16, 64, 64);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // wait for it here, not later
    [this.quality, this.scale] = was;
  }

  /** The interface, in CSS pixels, straight onto the canvas. */
  drawUi(data, floats, cssW, cssH) {
    if (!floats) return;
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.uiBuf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, floats), gl.STREAM_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = this.use('ui');
    this.bind(u.uFont, 0, this.font); this.bind(u.uIcons, 1, this.icons); this.bind(u.uMap, 2, this.map);
    gl.uniform2f(u.uScreen, cssW, cssH);
    gl.bindVertexArray(this.uiVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, floats / 16);
    gl.disable(gl.BLEND);
  }

  /** Photograph every pocketable thing once, into pages of 8 by 8, side by side on one sheet. */
  bakeIcons(first, count) {
    const gl = this.gl, cell = 128, size = cell * 8, pages = count >> 6;
    this.icons = this.texture(size * pages, size, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    const big = this.texture(size * 2, size * 2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), d = this.texture(size * 2, size * 2, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    const f = this.target(big, d), g = this.target(this.icons, null), u = this.use('icon');
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0);
    for (let page = 0; page < pages; page++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, size * 2, size * 2); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (let i = 0; i < 64; i++) {
        const m = this.meshes.get(first + page * 64 + i);
        if (!m) continue;
        const c = [0, 1, 2].map((k) => (m.lo[k] + m.hi[k]) / 2), e = [0, 1, 2].map((k) => (m.hi[k] - m.lo[k]) / 2);
        gl.uniform4f(u.uFit, ...c, 0.94 / Math.max(e[0] * 0.82 + e[2] * 0.58, e[1] * 0.83 + (e[0] + e[2]) * 0.40));
        gl.uniform4f(u.uTile, ((i % 8) + 0.5) / 4 - 1, ((i >> 3) + 0.5) / 4 - 1, 0.118, 0.118);
        gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.count, m.type, 0);
      }
      // Halve it for clean edges.
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, g);
      gl.blitFramebuffer(0, 0, size * 2, size * 2, size * page, 0, size * (page + 1), size, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.icons); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.deleteFramebuffer(f); gl.deleteFramebuffer(g); gl.deleteTexture(big); gl.deleteTexture(d); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
