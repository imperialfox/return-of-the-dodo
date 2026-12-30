// Starts the game and keeps the loop turning: devices in, Blood in the middle, picture and sound out.
import { LEVELS, Renderer } from './gl.js';
import { Game, furnish, hire, make, sheet } from './bridge.js';
import { makeFont } from './font.js';
import { Input, FLOATS, WORDS } from './input.js';
import { Sound } from './audio.js';
import { Post } from './post.js';
import { Wire } from './wire.js';
import { Gauge } from './gauge.js';
import { Tape, Meter } from './tape.js';
import { Shelf } from './shelf.js';
import { Ferry } from './ferry.js';
import { Pins } from './pins.js';
import { Store, download, pickFile } from './store.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game'), probe = $('safe');
const params = new URLSearchParams(location.search);
const encode = new TextEncoder(), decode = new TextDecoder();
const WIKI = 16, WRONG = 18, SHELF = 19, LINE = 29, FERRY = 31, DEV = 36, TEXT = new Set([2, 3, 13, WIKI, WRONG, SHELF, LINE, FERRY, DEV]); // the screens that have a text box, now and then or always
const NAME = ['Name', 'Find something in the stash'], ASKS = { [DEV]: ['What should change? Type it, or dictate', 'Comment on this pin'], 2: NAME, 3: NAME, 13: ['Name: rifle, bandage, scope', 'Find an item'], [LINE]: ['Type a command: give rifle', 'Command line'], [WIKI]: ['Ask anything: how do I heal?', 'Ask the wiki'], [WRONG]: ['What happened? You can leave this empty.', 'What felt wrong'], [FERRY]: ['Code', 'The code from the other device'], [SHELF]: ['A name, if you like', 'A name for this moment'] };
const BUILDS = [, ['Search: palm, sandbags, auditor', 'Find something to add'], ['What to call this version', 'Name of this version'], ['Dense palms, two clerks, a crate', 'What should this area be like?']]; // the builder's own text boxes
const OWN = 10000, KIN = 20000, OF_DODO = [[50, 62], [89, 98], [600, 636]].flatMap(([a, b]) => Array.from({ length: b - a }, (_, i) => a + i)); // its models, with what it wears: see game/art/models.blood
const pause = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

// Picture settings from best to plainest: [effects, share of the pixel budget]. Pixels go first, because they cost far more than ambient occlusion does.
const LADDER = [[3, 1], [3, 0.86], [3, 0.74], [3, 0.62], [3, 0.5], [2, 0.5], [1, 0.45], [0, 0.3]]; // which of LEVELS, and its share of the dots
const EASE = [1, 0.86, 0.74, 0.62, 0.5]; // on a level somebody chose, only the dots give way in a busy moment, never an effect
const CHOSEN = [, 3, 1, 0, 2, 4, 5, 3]; // the level each setting stands for; High and Low were there first
const DECK = 7, DECK_DOTS = 1.1e6; // the Steam Deck's own level: High, dot for dot on its screen of 1280 by 800
const ASLEEP = 5000; // no picture for this long means the machine slept or the page was covered
const SIXTY = 1000 / 60, FAST = 1000 / 120, FAST_FLOOR = 4; // the last rung worth stepping down to for more than 60 a second
const GENTLE = 2; // down to here the softening is hard to see, so a few late pictures are reason enough
// Copies of the game that help while loading. Each takes some 50 MB until then, so a phone gets fewer; one core stays free for this program.
const HELPERS = Math.max(0, Math.min(matchMedia('(pointer: coarse)').matches ? 2 : 3, (navigator.hardwareConcurrency || 2) - 1));
const LOOK = 45, FEW = 5; // pictures looked at together, and how many of them may come late
const CALM = 4, LONGEST = 120, SOON = 8; // seconds of quiet before trying sharper, the longest that wait grows, and how soon after a try trouble is blamed on it
const PHONE = 4, PROVEN = 10; // where a phone nobody has played on yet begins, half the dots, and the seconds a step must last before it is remembered
const AGAIN = 30, RARELY = 600; // seconds before doubting that softening does not help

class Host {
  async start() {
    const bar = (v) => { $('bar').style.transform = `scaleX(${v})`; };
    this.clock();
    // The game and the helpers are sent for first: both take a while to come, and the rest can be done meanwhile.
    const steps = this.steps = [], step = () => steps.push(Math.round(performance.now())); step(); // how long each part took, for the gauge
    const game = fetch(new URL('dodo.wasm', document.baseURI)); game.catch(() => {}); // told of below, where it is waited for
    this.crew = hire(HELPERS);
    this.store = await Store.open(); step();
    this.sound = new Sound();
    this.canvas = canvas;
    this.deck = this.onDeck();
    this.ask = $('ask');
    this.ask.addEventListener('input', () => { if (this.g && !this.g.broken) this.give(2, this.ask.value); });
    // A phone's Enter only puts the keyboard away, so the command line is told in so many words.
    this.ask.addEventListener('keydown', (e) => { if (e.key === 'Enter' && this.input.thumbs && this.state?.[0] === LINE) { this.give(9, this.ask.value); } });
    this.input = new Input(canvas, () => this.sound.wake?.(), this.ask);
    this.r = new Renderer(canvas); step();
    bar(0.05);
    // Tests ask for a known island; everyone else gets a new one.
    const seed = params.has('seed') ? new Uint32Array([+params.get('seed'), 0]) : crypto.getRandomValues(new Uint32Array(2));
    this.g = await Game.load(game, seed); step();
    await this.restore(); step();
    // Automatic goes on from where it ended last time on this machine. From the top a phone would spend its first half minute at 18 pictures a second.
    const kept = await this.store.get('rung').catch(() => undefined);
    this.known = Number.isInteger(kept) && LADDER[kept] ? kept : matchMedia('(pointer: coarse)').matches ? PHONE : 0;
    await this.dressUp((v) => bar(0.08 + v * 0.92));
    this.watch();
    this.reach();
    this.last = this.loaded = performance.now(); this.due = 0; this.afresh(); this.gauge = new Gauge(this); this.note(() => this.gauge.listen(canvas)); this.meter = new Meter(); this.shelf = new Shelf(this); this.ferry = new Ferry(this); this.pins = new Pins(this); await this.pins.load(); try { this.tape = new Tape(this); this.tape.listen(canvas, this.ask); } catch (e) { console.warn('no recording', e); this.tape = null; } this.ready = true;
    this.tryOut(); addEventListener('hashchange', () => this.tryOut());
    document.body.classList.add('ready');
    if (!params.has('still')) requestAnimationFrame((t) => this.loop(t));
  }

  /** Is this a Steam Deck showing the game on its own screen? A browser there says only Linux, so the size of the screen has to tell. It may be reported on its side, or scaled. */
  onDeck() {
    const [a, b] = [screen.width, screen.height].map((v) => Math.round(v * devicePixelRatio)).sort((p, q) => q - p);
    return /Linux/.test(navigator.userAgent) && !/Android|CrOS/.test(navigator.userAgent) && Math.abs(a - 1280) < 3 && Math.abs(b - 800) < 3;
  }

  /** While loading, before the game's own weight can hide it, see whether the screen refreshes faster than 60 times a second. */
  clock() {
    let was = 0; this.quick = 0;
    const look = (t) => { if (was && t - was > 3 && t - was < SIXTY * 0.8) this.quick++; was = t; if (!this.ready) requestAnimationFrame(look); };
    requestAnimationFrame(look);
  }

  /** Fill the graphics card. Runs again if the browser takes the card away. */
  async dressUp(note) {
    this.look = this.unfit = undefined; this.kins = new Map(); // the models are made in the usual look
    let mark = performance.now();
    const font = await makeFont(this.r.gl);
    this.r.font = font.texture;
    const b = this.g.buf('font', font.table.length, Float32Array);
    b.view.set(font.table); this.g.guard(() => this.g.x.dodo_font(this.g.h, b.ptr, font.table.length));
    this.helped = await furnish(this.g, this.r, async (i, n) => { note(i / n); if (performance.now() - mark > 24) { await pause(); mark = performance.now(); } }, this.crew.length ? this.crew : hire(HELPERS)); this.crew = []; if (!this.ready) this.steps.push(Math.round(performance.now()));
    if (!params.has('unrehearsed')) this.r.rehearse(); // tests rarely draw, and without a graphics card this is half of loading
  }

  /** Can other players be reached from this page? Only then does the game offer it. */
  async reach() {
    const room = await window.claude?.use?.('room').catch(() => null);
    // "here": the relay is at the page's own address, as on the public copy (site/).
    const said = window.dodoRelay ?? document.querySelector('meta[name=relay]')?.content, relay = said === 'here' ? location.origin.replace(/^http/, 'ws') : said;
    if (!room && !relay) return;
    const build = await this.g.build;
    const host = { g: this.g, name: () => this.take(5), profile: () => this.g.profile(), rules: () => (JSON.parse(this.take(1)).pvp ? 1 : 0) | Number(this.take(17)) << 1, here: () => JSON.parse(this.take(11)), tag: () => this.take(16), show: (l) => this.give(3, JSON.stringify(l)), begin: (...a) => this.g.setOut(...a) };
    this.post = room ? new Post(room, host, build) : new Wire(relay, host, build);
    this.input.linked = true;
    this.post.find?.();
    if (this.post.invited && this.say(15)) this.post.open();
  }

  watch() {
    // A module that has trapped may hold half a change, so it is never asked to save again.
    const leave = () => { if (this.ready && !this.g.broken) { this.input.release(); this.frame(0.001, true); } };
    document.addEventListener('visibilitychange', () => { this.note(() => { this.gauge.rest(); if (document.hidden) this.gauge.save(); }); if (document.hidden) this.shelf?.rest(); if (document.hidden) leave(); else this.last = performance.now(); });
    window.addEventListener('pagehide', leave);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', async () => { this.r = new Renderer(canvas); await this.dressUp(() => {}); this.note(() => { this.gauge.fresh(); this.gauge.rest(); }); this.lost = false; });
  }

  // ── text in and out ──
  give(what, text) {
    const d = encode.encode(text), b = this.g.buf('text', d.length + 1, Uint8Array);
    b.view.set(d);
    return this.g.guard(() => this.g.x.dodo_read(this.g.h, what, b.ptr, d.length)) === 1;
  }
  take(what) { this.g.guard(() => this.g.x.dodo_write(this.g.h, what)); const t = this.g.bytes('out', 0); return decode.decode(t.data.slice(0, t.n)); }
  say(n) { return this.g.guard(() => this.g.x.dodo_say(this.g.h, n)) === 1; }

  /** An address ending in `#try-rum-still` opens on the Rum Still, with the player's own game set aside: see game/app/trial.blood. Nothing of that game is written down until it is back. */
  tryOut() {
    const name = /^#try-([a-z0-9-]{1,40})$/.exec(location.hash)?.[1];
    if (!name || this.store.held || this.g.broken) return;
    this.store.held = true;
    if (!this.give(22, name)) this.store.held = false;
  }
  /** Back from it. What is stored may be newer than what this page set aside, if the game was open in another tab, so it is read again. */
  async tried() {
    this.back = true;
    await this.restore().catch((e) => console.warn('not read again', e));
    this.store.held = this.back = false;
  }

  async restore() {
    const set = await this.store.get('settings').catch(() => null);
    if (typeof set === 'string') this.give(1, set);
    else if (matchMedia('(prefers-reduced-motion: reduce)').matches) { const d = JSON.parse(this.take(1)); d.shake = 0; d.calm = 1; d.blur = 2; this.give(1, JSON.stringify(d)); }
    const night = await this.store.get('night').catch(() => null);
    if (night) this.give(8, night);
    const saves = await this.store.saves();
    for (let i = 0; i < saves.length; i++) {
      if (this.give(0, saves[i].text)) { this.store.trust(saves[i].slot); if (i) this.say(1); return; }
    }
    if (saves.length) { this.say(0); await this.store.put('damaged', saves[0].text).catch(() => {}); }
  }

  async obey(asks) {
    // Keeping, moving or loading a save is for the player's own game.
    if (this.store.held && asks & (8 | 2048 | 524288)) { this.say(11); asks &= ~(8 | 2048 | 524288); }
    if (asks & 1) this.store.save(this.take(0)).then(() => { this.saved = performance.now(); }, () => { if (!this.told) { this.told = true; this.say(4); } });
    if (asks & 2) this.store.put('settings', this.take(1)).catch(() => {});
    if (asks & 4) download(this.take(0));
    if (asks & 8) { const t = await pickFile(); if (t !== null) { const ok = this.give(0, t.trim()); this.say(ok ? 2 : 3); if (ok) this.store.save(this.take(0)).catch(() => {}); } }
    if (asks & 16) {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.fullscreenEnabled) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
      else this.say(5);
    }
    if (asks & 4194304) this.pins.obey(JSON.parse(this.take(18)));
    if (asks & 2097152) this.post?.act(this.take(15));
    if (asks & 64) this.post?.open();
    if (asks & 128) this.post?.go();
    if (asks & 256) this.post?.close();
    if (asks & 32768) this.post?.stay();
    if (asks & 512) { const ok = await this.tape?.wrong(JSON.parse(this.take(7))); this.say(ok ? 6 : 7); }
    if (asks & 1024) this.shelf.tell();
    if (asks & 2048) await this.shelf.obey(JSON.parse(this.take(9)));
    if (asks & 524288) await this.ferry.obey(JSON.parse(this.take(20)));
    if (asks & 4096) navigator.clipboard?.writeText(this.post.link()).catch(() => {});
    if (asks & 65536) this.store.put('night', this.take(12)).catch(() => {});
    if (asks & 131072) this.snap();
    if (asks & 262144) navigator.clipboard?.writeText(this.take(13)).catch(() => {}); // a room's code
    if (asks & 1048576) { const kept = await navigator.clipboard?.writeText(this.take(14)).then(() => true, () => false); this.say(kept ? 17 : 18); }
    if (asks & 32) this.afresh();
  }

  /** Keep the picture just drawn. Drawn again here, because the canvas forgets it as soon as the browser has shown it. */
  snap() {
    this.draw(innerWidth, innerHeight, this.state[4]);
    this.canvas.toBlob((b) => { if (b) download(b, 'dodo', 'png').catch(() => {}); }, 'image/png');
  }

  // ── the loop ──
  loop(now) {
    // Broken outside the loop, by a key in a text box for one: that must not look like a game that merely stopped listening.
    if (this.g.broken) { this.broke(new Error(this.g.why || 'The game stopped.')); return; }
    requestAnimationFrame((t) => this.loop(t));
    // A limit the player set, and Saver never draws more than 60 a second, to keep a phone with a faster screen cool.
    // It keeps a time the next picture is due, so that a screen of 75 or 90 a second still gets its 60 and not every other one.
    // A picture that is on time sets the clock by it, or a screen that is a hair off 60 or 120 would skip a beat now and then.
    const every = this.every();
    if (every) { if (now < this.due - 2) return; this.due = (Math.abs(now - this.due) < 1 ? now : Math.max(this.due, now - every)) + every; }
    // The first picture can be stamped earlier than the end of loading, and time that runs backwards throws the camera and the feathers far away.
    const gap = Math.max(now - this.last, 0), dt = Math.min(gap / 1000, 0.1);
    this.last = now;
    if (document.hidden || this.lost) return;
    const t = performance.now();
    // A Steam Deck put to sleep in the middle of a trip never says that the page was hidden. It wakes to a paused game.
    try { this.frame(dt, gap > ASLEEP); } catch (e) { this.note(() => this.gauge.broke(e)); this.broke(e); return; }
    this.meter.picture(now, gap);
    this.note(() => { const busy = performance.now() - t; this.gauge.picture(now, busy); this.gauge.after(busy); });
    this.pace(dt, performance.now() - t);
  }

  /** The least time between two pictures, in milliseconds, or 0 where the screen decides. */
  every() { const cap = this.state?.[16] || 0; return Math.max(cap ? 1000 / cap : 0, this.state?.[4] === 3 ? SIXTY : 0); }

  /** Measuring is a guest here: if it ever fails, it is shown out and play goes on. */
  note(work) { if (this.gauge) try { return work(); } catch (e) { console.warn('measuring stopped', e); this.gauge = null; } }

  /** The same courtesy for the recording. */
  tell(work) { if (this.tape) try { return work(); } catch (e) { console.warn('recording stopped', e); this.tape = null; } }

  /** The game cannot go on. Say so, and keep what led up to it. */
  broke(e) {
    if (this.stopped) return;
    this.stopped = true;
    fail(e);
    this.tape?.broke(e).then((kept) => { if (kept) $('kept').textContent = 'What led up to it has been kept, so it can be looked into.'; }, () => {});
  }

  frame(dt, hidden) {
    const g = this.g, w = innerWidth, h = innerHeight, s = getComputedStyle(probe);
    this.input.read(w, h, [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat), hidden, !!this.sound.tapes, !!this.sound.tunes?.list, this.state?.[3] === 1);
    const f = g.buf('in', FLOATS, Float32Array), k = g.buf('wd', WORDS, Uint32Array);
    // It jumps with every message, so show it evened out over about a second.
    const now = this.post?.delay?.(); this.far = now == null ? null : this.far == null ? now : this.far + (now - this.far) * Math.min(1, dt * 2);
    this.input.f.set([...this.meter.show, this.far ?? -1, document.hasFocus() ? 1 : 0, this.post?.rough?.kind || 0], 56);
    if (this.tape?.can) this.input.w[8] |= 32;
    if (params.has('brief')) this.input.w[8] |= 64; // for tests that are about something else: no opening
    if (this.deck) this.input.w[8] |= 128 | (this.quick > 7 ? 256 : 0);
    if (this.rung > 1) this.input.w[8] |= 512; // pictures come late: a crowd is drawn more plainly (game/art/crowd.blood)
    f.view.set(this.input.f); k.view.set(this.input.w);
    const detail = this.level(this.state?.[4])[0]; if (detail !== this.detail) { this.detail = detail; g.guard(() => g.x.dodo_detail(g.h, detail)); }
    g.guard(() => g.x.dodo_frame(g.h, dt * (this.post?.pace ?? 1), f.ptr, FLOATS, k.ptr, WORDS));
    const st = g.words('state', 2, 32).data; this.state = Array.from(st.subarray(0, 25)); this.r.wire = st[15] === 1;
    this.r.map = sheet(g, this.r, st[9]);
    if (this.post) this.post.rough.kind = st[11];
    const [, asks, buzz, dev, quality] = this.state;
    if (this.store.held && !this.state[23] && !this.back) this.tried();
    if (this.pointer !== st[8]) { this.pointer = st[8]; this.canvas.style.cursor = ['none', 'default', 'pointer', 'grabbing'][st[8]]; }
    this.tell(() => this.tape.frame());
    if (TEXT.has(st[0]) || this.asking) this.lend(dev);
    if (!hidden) {
      dev === 1 ? this.input.shake(this.state[13], this.state[14]) : this.input.buzz(buzz);
      document.body.dataset.device = dev;
      this.draw(w, h, quality);
      const n = g.floats('snd', 7, 256).n, m = g.floats('air', 8, 32).n;
      this.sound.tick(g.buf('snd', 1, Float32Array).view, n, g.buf('air', 1, Float32Array).view.slice(0, m));
    }
    this.input.tabs = st[0] === LINE;
    if (asks) this.obey(asks);
    this.post?.tick(performance.now());
  }

  /** The wiki draws its own search box, but only the browser can bring up a phone's keyboard, so a bare text field lies over it. */
  lend(dev) {
    const [x, y, w, h, size, on, rev, kind] = this.g.floats('ask', 11, 16).data, q = this.ask;
    if (!!on !== !!this.asking) {
      this.asking = !!on; q.maxLength = this.state[0] === DEV ? 600 : 80; q.classList.toggle('on', !!on);
      // A phone's keyboard hides half the screen, so there it waits to be tapped.
      if (!on) { q.blur(); window.scrollTo(0, 0); } else if (dev === 0) q.focus({ preventScroll: true });
    }
    if (!on) { this.at = ''; return; }
    if (rev !== this.rev) { this.rev = rev; q.value = this.take(2); const [hint, name] = BUILDS[kind] || ASKS[this.state[0]] || ASKS[WIKI]; q.placeholder = hint; q.setAttribute('aria-label', name); }
    const at = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;font-size:${size}px`;
    if (at !== this.at) { this.at = at; q.style.cssText = at; }
  }

  /** Watch a recording: stretches of `{ still, words }`, the words as Uint32Array. After the first a still may be null; those that are there can be jumped to. */
  replay(raid) {
    if (!raid.length || !this.give(4, raid[0].still)) return false;
    raid.forEach((p, i) => {
      if (i && p.still) this.give(6, p.still);
      const b = this.g.buf('watch', p.words.length + 1, Uint32Array);
      b.view[0] = 0xFFFFFFFF; b.view.set(p.words, 1); // no tick begins with this: a new stretch does
      this.g.guard(() => this.g.x.dodo_watch(this.g.h, b.ptr, p.words.length + 1));
    });
    return true;
  }

  /** Which of LEVELS to draw at, and its share of the dots: the player's choice, eased a little while pictures come late, or how far Automatic has gone down. */
  level(quality) { return quality ? [CHOSEN[quality], EASE[Math.min(this.rung, EASE.length - 1)]] : LADDER[this.rung]; }

  draw(w, h, quality) {
    const r = this.r, dpr = Math.min(devicePixelRatio || 1, 3), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    // The world has a budget of its own; the interface is always drawn at the screen's full size.
    const [fx, part] = this.level(quality), share = quality ? LEVELS[fx].share : part;
    // Four samples a dot at the richest levels take more memory than a phone's browser lets a page have.
    const budget = quality === DECK ? DECK_DOTS * part : 2.4e6 * (matchMedia('(pointer: coarse)').matches ? Math.min(share, 1.5) : share) * (quality ? part : 1);
    // Screens with room to spare get more than one drawn pixel per shown one, for finer edges.
    r.quality = fx; r.scale = Math.min(quality === DECK ? 1 : LEVELS[fx].top, Math.round(Math.sqrt(budget / (cw * ch)) * 50) / 50);
    const timed = this.note(() => this.gauge.start(r.gl));
    let f = this.g.picture();
    // A colour slider moved. Making the cube may move the game's memory, so the picture is asked for again.
    if (f.tint[0] && f.tint[0] !== r.cubeRev) { const rev = f.tint[0]; r.recolour(this.g.paint(9), rev); f = this.g.picture(); }
    // Models that had to be made may have moved it too.
    this.look ??= this.state[18]; this.made = false; if (this.look !== this.state[17]) this.refit(f); this.kin(f); this.room(f); if (this.made) f = this.g.picture();
    r.draw(f, cw, ch);
    if (timed) this.note(() => this.gauge.stop(r.gl));
    const ui = this.g.floats('ui', 6, 16384);
    r.drawUi(ui.data, ui.n, w, h);
  }

  /** The dodo has been given another look: build again whatever of it is in the picture, and the rest when it is first seen. */
  refit(seen) {
    const from = performance.now(), waits = () => { for (let i = 0; i < seen.runCount; i += 4) if (this.unfit.has(seen.runs[i])) return seen.runs[i]; };
    // While a slider moves, what is in the picture is finished before a newer look begins, or the last of it would never get its turn.
    if (!this.unfit || this.fitting !== this.state[17] && waits() === undefined) { this.fitting = this.state[17]; this.unfit = new Set(OF_DODO); }
    for (let id; performance.now() - from < 12 && (id = waits()) !== undefined;) { this.unfit.delete(id); this.refresh(id); }
    // Then what nobody sees yet, one a picture.
    if (performance.now() - from < 2) for (const id of this.unfit) { this.unfit.delete(id); this.refresh(id); break; }
    if (!this.unfit.size) this.look = this.fitting;
  }

  refresh(id) { const m = make(this.g, OWN + id); this.made = true; if (m) this.r.addMesh(id, m); }

  /** Friends whose look is not the player's have models of their own, a thousand numbers to a seat, made when they are first seen: one a picture. */
  kin(seen) {
    for (let i = 0; i < seen.runCount; i += 4) {
      const id = seen.runs[i], seat = Math.floor((id - KIN) / 1000), look = this.state[19 + seat];
      if (id < KIN || this.kins.get(id) === look) continue;
      this.kins.set(id, look); const m = make(this.g, id); this.made = true; if (m) this.r.addMesh(id, m);
      return;
    }
  }

  /** The Nest has been arranged another way: build its floor and walls again when they are next in the picture. */
  room(seen) {
    const now = this.state[24]; if (this.laid === undefined) this.laid = 0;
    if (this.laid !== now) { this.laid = now; this.bare = new Set([1060, 1061, 1062]); }
    if (!this.bare?.size) return;
    for (let i = 0; i < seen.runCount; i += 4) if (this.bare.has(seen.runs[i])) { const id = seen.runs[i], m = make(this.g, id); this.bare.delete(id); this.made = true; if (m) this.r.addMesh(id, m); return; }
  }

  /** Judge the screen and the card from the beginning: a chosen level at its best picture, Automatic from what this machine is known to manage. */
  afresh() {
    this.times = []; this.ours = this.since = this.quiet = this.first = 0; this.stuck = false; this.rung = this.state?.[4] ? 0 : this.known;
    this.wait = CALM; this.again = AGAIN; this.rose = this.settled = false; this.fast = this.quick > 7 && !this.state?.[4] && this.every() < SIXTY * 0.9;
  }

  /** Has the player tapped, clicked or typed here yet? */
  greeted() { return navigator.userActivation?.hasBeenActive ?? true; }

  /** A step of Automatic that has lasted is where the next visit begins. */
  learn(rung) { this.known = rung; this.store.put('rung', rung).catch(() => {}); }

  /** Change the picture, and look at what follows with fresh eyes. */
  step(rung, rose = false) { this.rung = rung; this.rose = rose; this.since = this.quiet = 0; }

  /**
   * Ease the picture down when frames come late, and back up after a calm. A few late ones cost one small step, hard to see;
   * a card that is slow all the time goes down in larger ones. A try at sharper that fails makes the next wait twice as long.
   * A screen that has shown it can go faster than 60 is worth a few steps to keep there; 60 is worth all of them.
   * `busy` is how much of the frame was our own work, in milliseconds.
   */
  pace(dt, busy = 0) {
    const setting = this.state?.[4] ?? 0, chosen = setting !== 0;
    if (setting !== this.judged) { this.judged = setting; this.afresh(); } // another level is another picture
    this.times.push(dt);
    if (busy > SIXTY * 0.7) this.ours++; // late because of our own work: a softer picture would not have helped
    if (this.times.length < LOOK) return;
    const spent = this.times.reduce((a, b) => a + b, 0);
    this.times.sort((a, b) => a - b);
    // Held to 60 on a screen of 90, pictures wait one refresh and two by turns, so then the usual wait is what they average, a few stumbles aside.
    const every = this.every(), mid = (every ? this.times.slice(0, LOOK - 4).reduce((a, b) => a + b, 0) / (LOOK - 4) : this.times[27]) * 1000;
    if (this.times[4] * 1000 < SIXTY * 0.8 && !this.settled && !chosen && every < SIXTY * 0.9) this.fast = true; // more than 60 is only worth giving something up for on Automatic
    const reach = this.fast && this.rung <= FAST_FLOOR, goal = Math.max(reach ? FAST : SIXTY, every), last = chosen ? EASE.length - 1 : reach ? FAST_FLOOR : LADDER.length - 1;
    const late = this.times.filter((v) => v * 1000 > (every ? every + SIXTY * 1.1 : goal * 1.5)).length - this.ours;
    this.times = []; this.ours = 0; this.mid = mid; this.since += spent;
    // Safari holds a page inside another page to 30 a second until it is first touched. That says nothing about the card.
    if (mid > 30 && mid < 38 && !this.greeted()) return;
    if (!chosen && !this.stuck && this.since > PROVEN && this.rung !== this.known) this.learn(this.rung);
    const slow = mid > goal * 1.17, well = mid < goal * 1.1, // Safari's pictures drift a little, so the best it does is not quite the goal
      uneven = late >= FEW && this.rung <= GENTLE;
    if ((!well || uneven) && this.rose && this.since < SOON) { // sharper was too much
      this.wait = Math.min(LONGEST, this.wait * 2); this.first = 0;
      this.step(this.rung + 1);
    } else if (slow) {
      if (this.stuck) { // softening did not help, but that can be a mistake, so it is looked into again later
        if (this.since < this.again) return;
        this.again = Math.min(RARELY, this.again * 2); this.stuck = false; this.first = 0;
      }
      if (!this.first) { this.first = mid; this.whence = this.rung; }
      this.wait = CALM; this.quiet = 0;
      if (this.rung < last) this.step(this.rung < FAST_FLOOR ? Math.min(FAST_FLOOR, this.rung + 2) : this.rung + 1);
      else if (reach) { this.known = 0; this.afresh(); this.fast = false; this.settled = true; } // out of reach: give the picture back and be content with 60
      // Only the whole way down tells: on an iPhone the steps in the middle bought next to nothing, and the last ones a great deal.
      // If even that did not help, the limit is elsewhere, such as a phone saving power.
      else if (this.first < mid * 1.1 && this.whence < this.rung) { this.stuck = true; this.step(this.whence); }
    } else if (uneven) {
      this.quiet = 0;
      if (this.rung < GENTLE && !this.stuck) { this.wait = CALM; this.step(this.rung + 1); }
    } else if (well) {
      this.again = AGAIN; this.stuck = false; this.first = 0; this.quiet += spent;
      if (this.rung > 0 && this.quiet > this.wait) this.step(this.rung - 1, true);
    }
  }
}

function fail(e) {
  console.error(e);
  $('why').textContent = e.message;
  document.body.classList.add('failed');
}

const host = window.dodo = new Host();
host.start().catch(fail);
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window && !params.has('nocache')) navigator.serviceWorker.register('sw.js').catch(() => {});
