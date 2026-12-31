// Every sound is synthesised here from short recipes, except gunfire and music where the build has recordings of them (music is in tunes.js). Blood decides what is heard, how loud, and from which side.
import { Tunes } from './tunes.js';
const CROWD = 12; // sounds of one kind heard in a quarter of a second, see `lostInCrowd`
const FULL = 60; // sounds playing at once before more of the crowd is left out: half as many again for its warnings, half when the device cannot keep up
const EV = ['shot', 'dry', 'impact', 'hit', 'crit', 'kill', 'hurt', 'step', 'dodge', 'reload', 'loaded', 'peck', 'peckHit', 'notice', 'alert', 'lost', 'snort', 'crash', 'open', 'reveal', 'take', 'equip', 'heal', 'healed', 'bell', 'boat', 'extract', 'death', 'thunder', 'coin', 'deny', 'quest', 'build', 'rustle', 'swap', 'drop', 'laser', 'toss', 'blast', 'smash', 'sneeze', 'panic', 'rocket', '', 'swing', 'whack'];
EV[47] = 'mark'; EV[48] = 'flock'; EV[55] = 'hands';
EV[56] = 'egg'; EV[57] = 'thud'; EV[58] = 'tally'; EV[59] = 'scratch';
EV[60] = 'farThunder'; EV[61] = 'twirl'; EV[62] = 'hat'; EV[63] = 'murmur'; EV[64] = 'honk'; EV[65] = 'marker'; EV[66] = 'slip'; EV[67] = 'puff'; EV[68] = 'thump'; EV[69] = 'land'; EV[70] = 'vault'; EV[71] = 'prank'; EV[79] = 'romp'; EV[74] = 'huff'; EV[72] = 'tune'; EV[73] = 'shatter';
[EV[50], EV[51], EV[52], EV[53]] = ['lit', 'lay', 'twang', 'engine'];
EV[75] = 'splinter'; EV[76] = 'hollow'; EV[77] = 'whizz'; EV[78] = 'piano'; EV[82] = 'sluice';
// Warnings, by number: they stay clear when low health muffles the rest. Peck, notice, alert, lost, snort, crash, laser, blast, panic, rocket, lit fuse, trip wire, murmur, own breath, a near miss.
const KEEN = new Set([11, 13, 14, 15, 16, 17, 36, 38, 41, 42, 50, 52, 63, 74, 77]);
// A recording for each gun, by its number (`gun_no` in game/sim/items.blood), and how loud it plays. They are not in the repository: see scripts/build.sh.
const TAPES = [null, ['pistol', 0.7], ['smg', 0.58], ['shotgun', 0.85], ['carbine', 0.85], ['rifle', 0.9], ['revolver', 0.85]];
const rnd = (a, b) => a + Math.random() * (b - a);
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

/** A spot in the world a sound comes from, as `Heard` in game/app/ears.blood tells it. Recipes pass it on as their `p`; in a sum it is only its left and right. */
class Spot {
  constructor(pan, back, dull, far, place) { Object.assign(this, { pan, back, dull, far, place }); this.here = !pan && !back && !dull && !far; }
  valueOf() { return this.pan * 0.85; }
}

export class Sound {
  constructor() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const c = this.c = new C({ latencyHint: 'interactive' });
    const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const squash = c.createDynamicsCompressor();
    squash.threshold.value = -14; squash.ratio.value = 5; squash.attack.value = 0.002; squash.release.value = 0.18; squash.connect(c.destination);
    this.master = gain(0.9, squash);
    this.sfx = gain(0.8, this.master); this.music = gain(0, this.master); this.amb = gain(0, this.master);
    // Low health closes the world in; menus muffle it.
    this.veil = c.createBiquadFilter(); this.veil.type = 'lowpass'; this.veil.frequency.value = 18000; this.veil.connect(this.sfx);
    // What a badly hurt dodo still hears well: whoever is after it, its own breath, and the buttons.
    this.keen = c.createBiquadFilter(); this.keen.type = 'lowpass'; this.keen.frequency.value = 18000; this.keen.connect(this.sfx);
    this.white = this.noise(2, () => Math.random() * 2 - 1);
    let b = 0; this.brown = this.noise(6, () => (b = (b + (Math.random() * 2 - 1) * 0.04) * 0.985) * 5);
    // An outdoor tail: dense at first, thinning out.
    const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) { const t = i / d.length; d[i] = (Math.random() * 2 - 1) * (1 - t) ** 4 * (Math.random() < 0.25 + 0.75 * (1 - t) ? 1 : 0); } }
    this.verb = c.createConvolver(); this.verb.buffer = ir; const vf = c.createBiquadFilter(); vf.type = 'lowpass'; vf.frequency.value = 2600; this.verb.connect(vf); vf.connect(gain(0.5, this.veil));
    // Under a roof: a short, hard tail, thick from the start and brighter than the one outside.
    const hall = c.createBuffer(2, c.sampleRate * 0.34, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = hall.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / c.sampleRate / 0.055); for (const [at, g] of [[0.007, 3], [0.013, -2.4], [0.021, 1.8]]) d[Math.round((at + ch * 0.0015) * c.sampleRate)] += g; }
    this.room = c.createConvolver(); this.room.buffer = hall; const rf = c.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 5200; this.room.connect(rf); rf.connect(gain(1.1, this.veil));
    // In a hall, such as the old mill: the far walls answer one after another, then a long dark tail.
    const nave = c.createBuffer(2, c.sampleRate * 1.3, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = nave.getChannelData(ch); for (let i = 0; i < d.length; i++) { const t = i / c.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.min(t / 0.03, 1) * Math.exp(-t / 0.26); } for (const [at, g] of [[0.019, 5], [0.034, -4], [0.052, 3.4], [0.077, -2.6]]) d[Math.round((at + ch * 0.004) * c.sampleRate)] += g; }
    this.hall = c.createConvolver(); this.hall.buffer = nave; const hf = c.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 3400; this.hall.connect(hf); hf.connect(gain(0.95, this.veil));
    // Under the sky: the hills answer twice, each time later, duller and from the other side.
    this.hills = c.createGain();
    for (const [at, tone, loud, side] of [[0.29, 1300, 0.24, -0.6], [0.61, 750, 0.16, 0.6]]) {
      const d = c.createDelay(1), f = c.createBiquadFilter(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
      d.delayTime.value = at; f.type = 'lowpass'; f.frequency.value = tone; if (p.pan) p.pan.value = side;
      this.hills.connect(d); d.connect(f); f.connect(p); p.connect(gain(loud, this.veil)); p.connect(gain(loud * 0.5, this.verb));
    }
    // Looping beds, always running and usually silent.
    this.beds = { surf: this.bed(this.brown, 'lowpass', 620, 0.5, 0.11), wind: this.bed(this.brown, 'bandpass', 340, 0.7, 0.07), storm: this.bed(this.white, 'highpass', 2600, 0.4, 0), rain: this.bed(this.patter(), 'highpass', 500, 0.3, 0), roof: this.bed(this.patter(), 'lowpass', 850, 1.1, 0), roar: this.bed(this.brown, 'lowpass', 190, 0.6, 0.05), cane: this.bed(this.white, 'bandpass', 5200, 0.8, 0.23) };
    this.home = gain(0, this.music); this.field = gain(0, this.music); this.fear = gain(0, this.music);
    this.drone();
    this.alive = []; // sounds still playing, see `clear`
    this.din = []; // what the crowd was heard doing just now, by number, see `lostInCrowd`
    this.trouble = ''; this.clock = null; this.tried = 0;
    this.beat = 0; this.next = 0; this.pulse = 0; this.pulseNext = 0; this.birdAt = 3; this.pluckAt = 4; this.air = null;
    this.strings = new Map();
    this.tapes = null; this.taped = false; this.fetchTapes();
    this.tunes = new Tunes(c, this.music);
    const wake = () => { if (c.state !== 'running') c.resume().catch(() => {}); };
    this.wake = wake;
    document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend().catch(() => {}); else wake(); });
  }

  noise(sec, f) { const b = this.c.createBuffer(1, this.c.sampleRate * sec, this.c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / d.length); const n = 2000; for (let i = 0; i < n; i++) d[d.length - n + i] = d[d.length - n + i] * (1 - i / n) + d[i] * (i / n); return b; }

  /** Three seconds of single drops, near and far, over a soft wash. */
  patter() {
    const r = this.c.sampleRate, b = this.noise(3, () => (Math.random() * 2 - 1) * 0.035), d = b.getChannelData(0);
    for (let i = 0; i < 1500; i++) {
      const near = Math.random() ** 6, at = Math.floor(Math.random() * (d.length - 2400)), f = rnd(900, 5200) * 6.2832 / r, len = rnd(0.002, 0.006) * r * (1 + near * 1.5), v = 0.05 + near * 0.45;
      for (let k = 0; k < len * 5 && at + k < d.length; k++) d[at + k] += Math.sin(k * f * (1 + k / len * 0.04)) * Math.exp(-k / len) * v;
    }
    return b;
  }

  bed(buf, type, freq, q, wobble) {
    const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; s.loop = true; s.loopStart = 0.05; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(this.amb); s.start();
    if (wobble) { const l = c.createOscillator(), a = c.createGain(); l.frequency.value = wobble; a.gain.value = freq * 0.35; l.connect(a); a.connect(f.frequency); l.start(); }
    return g;
  }

  drone() {
    const c = this.c, f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; f.connect(this.field);
    for (const [n, d] of [[38, 0], [38, 7], [45, -4], [50, 3]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = d; g.gain.value = 0.05; o.connect(g); g.connect(f); o.start(); }
    const l = c.createOscillator(), a = c.createGain(); l.frequency.value = 0.06; a.gain.value = 110; l.connect(a); a.connect(f.frequency); l.start();
  }

  // ── building blocks ──
  out(gain, pan, wet = 0, shot = false) {
    const c = this.c, g = c.createGain(), at = pan instanceof Spot ? pan : null; g.gain.value = gain;
    let end = g;
    if (at && !at.here) end = this.ears(g, at);
    else if (c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = at ? 0 : pan; g.connect(end); }
    end.connect(this.near ? this.keen : this.veil);
    const ends = [end], send = (v, to) => { const w = c.createGain(); w.gain.value = v; end.connect(w); w.connect(to); ends.push(w); };
    g.ends = ends; g.until = c.currentTime + 0.1; this.alive.push(g);
    // Under a roof the room answers instead of the open air. The further off, the more of a sound is echo.
    if (at?.place && !shot) send((at.place === 2 ? 0.24 : 0.32) + wet * 0.5 + at.far * 0.5, at.place === 2 ? this.hall : this.room);
    else if (wet || at?.far) send(wet + (at && !shot ? at.far * 0.35 : 0), this.verb);
    return g;
  }

  /**
   * Is it really playing? A device can stop the sound by itself (a call, another pair of speakers, a busy machine), and then nothing would start it again before the next key press.
   * `now` is the time in seconds. What is wrong goes in `trouble`: 'off', 'stuck' (it says it runs, and does not), or 'slow' (made slower than it is played, so there are gaps).
   */
  mind(now) {
    const c = this.c, q = this.clock;
    if (c.state !== 'running') {
      this.clock = null;
      if (!q && !this.ran) return; // nobody has touched anything yet, so the browser does not allow it
      this.trouble = 'off';
      if (now - this.tried > 1) { this.tried = now; this.wake(); }
      return;
    }
    this.ran = true;
    if (!q || now - q[0] > 5) { this.clock = [now, c.currentTime]; if (!q) this.trouble = ''; return; } // a wait that long is the page being put aside
    if (now - q[0] < 2) return;
    const pace = (c.currentTime - q[1]) / (now - q[0]); this.clock = [now, c.currentTime];
    this.trouble = pace < 0.05 ? 'stuck' : pace < 0.93 ? 'slow' : '';
    if (this.trouble === 'stuck') c.suspend().then(this.wake, this.wake);
  }

  /** Something plays into `to` until `t`. */
  hold(to, t) { if (to.until < t) to.until = t; }

  /**
   * Take finished sounds off the bus. The browser goes on working out every part that is still joined to it, silent or not, until it happens to tidy up:
   * twenty seconds of a horde shift left so many that sound was made slower than it is played, and the speakers fell silent.
   */
  clear() {
    const t = this.c.currentTime - 0.05, on = [];
    for (const g of this.alive) { if (g.until > t) on.push(g); else for (const e of g.ends) e.disconnect(); }
    this.alive = on;
  }

  /**
   * Put a sound somewhere round the head. Sideways, the far ear gets it quieter and up to 0.6 ms later, which is how ears tell.
   * In front (up the screen) it is a little brighter, and behind (down the screen) duller, as a head and its feathers make it.
   * Walls and distance take the top off as well.
   */
  ears(g, at) {
    const c = this.c, f = c.createBiquadFilter(), m = c.createChannelMerger(2), x = Math.max(-1, Math.min(1, at.pan)), behind = Math.max(at.back, 0), front = Math.max(-at.back, 0);
    // Little of a footstep lies above 5 kHz, so the first bit of dullness brings the filter down to where it is heard.
    const lost = at.dull ** 0.6 * 0.95 + behind * 0.5 * (1 - at.dull * 0.6) + at.far * 0.7;
    f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.value = Math.max(600, 18000 * 0.06 ** (lost + Math.min(lost * 1.7, 0.25)));
    g.connect(f); let from = f;
    if (front > 0.15) { const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = 3200; b.Q.value = 0.7; b.gain.value = 4.5 * front; f.connect(b); from = b; }
    const turn = (x * 0.88 + 1) * Math.PI / 4, lift = 1 + behind * 0.15;
    for (const [i, v, late] of [[0, Math.cos(turn), x], [1, Math.sin(turn), -x]]) {
      const e = c.createGain(), d = c.createDelay(0.002); e.gain.value = v * lift; d.delayTime.value = Math.max(late, 0) * 0.0006; from.connect(e); e.connect(d); d.connect(m, 0, i);
    }
    return m;
  }

  /** Where a shot goes off: `wet` of the open air, or the ring of a room and none of the hills. */
  bang(gain, pan, wet, roof) {
    const o = this.out(gain, pan, roof ? 0 : wet, true), w = this.c.createGain();
    w.gain.value = roof ? 0.35 + wet * 0.5 : Math.min(wet * 2.2, 0.9); o.connect(w); w.connect(roof ? (pan.place === 2 ? this.hall : this.room) : this.hills); o.ends.push(w);
    return o;
  }

  /** A pitched blip that slides from `a` to `b`. */
  tone(to, type, a, b, len, vol, at = 0, attack = 0.004) {
    const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(b, 1), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + len + attack);
    o.connect(g); g.connect(to); o.start(t); o.stop(t + len + attack + 0.03); this.hold(to, t + len + attack + 0.03);
  }

  /** A burst of filtered noise. */
  hiss(to, type, a, b, q, len, vol, at = 0, attack = 0.001) {
    const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.white; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + len + attack);
    s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random() * 1.2, len + attack + 0.05); this.hold(to, t + len + attack + 0.05);
  }

  /** A plucked string, worked out once per note. */
  pluck(n) {
    let b = this.strings.get(n);
    if (!b) {
      const r = this.c.sampleRate, d = Math.round(r / hz(n)), len = Math.round(r * 1.5); b = this.c.createBuffer(1, len, r);
      const o = b.getChannelData(0); for (let i = 0; i < d; i++) o[i] = (Math.random() * 2 - 1) * (i % 2 ? 0.7 : 1);
      for (let i = d + 1; i < len; i++) o[i] = (o[i - d] * 0.5 + o[i - d - 1] * 0.5) * 0.995;
      for (let i = len - 2000; i < len; i++) o[i] *= (len - i) / 2000;
      this.strings.set(n, b);
    }
    return b;
  }

  string(to, n, vol, t) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = this.pluck(n); f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(to); s.start(t); }

  /** Fetch the gun recordings. A gun without one has its shots made here. */
  async fetchTapes() {
    const got = [];
    try {
      for (const row of TAPES) {
        if (!row) { got.push(null); continue; }
        const r = await fetch(new URL(`guns/${row[0]}.mp3`, document.baseURI));
        if (!r.ok) { got.push(null); continue; }
        const data = await r.arrayBuffer(), buf = await new Promise((yes, no) => this.c.decodeAudioData(data, yes, no));
        // The files open with a little silence. Skip it, or every shot is heard late.
        const d = buf.getChannelData(0); let top = 0, i = 0;
        for (const v of d) top = Math.max(top, Math.abs(v));
        while (i < d.length && Math.abs(d[i]) < top * 0.08) i++;
        got.push({ buf, from: Math.max(0, i / buf.sampleRate - 0.002), gain: row[1] });
      }
      if (got.some(Boolean)) this.tapes = got;
    } catch { /* no recordings, or none this browser can read */ }
  }

  /** A recorded shot. Distance and walls dull it; a corn cob swallows most of it. */
  tape(v, p, id, foe, cob, far, roof) {
    const c = this.c, k = this.tapes[id], s = c.createBufferSource(), f = c.createBiquadFilter();
    // Placed round the head, both sides of a recording become one, which costs it 3 dB.
    const o = this.bang(v * k.gain * (p instanceof Spot && !p.here ? 1.4 : 1) * (foe ? 0.9 : 0.8) * (cob ? 0.38 : 1), p, cob ? 0.08 : 0.12 + far * 0.8, roof);
    s.buffer = k.buf; s.playbackRate.value = rnd(0.97, 1.03);
    f.type = 'lowpass'; f.frequency.value = (cob ? 1100 : 18000) * (1 - far * 0.85);
    // The recordings were made outside. Under a roof their own tail is cut short, and the room's takes over.
    if (roof) { const g = c.createGain(), t = c.currentTime; g.gain.setValueAtTime(1, t + 0.09); g.gain.exponentialRampToValueAtTime(0.12, t + 0.38); f.connect(g); g.connect(o); } else f.connect(o);
    s.connect(f); s.start(0, k.from); this.hold(o, c.currentTime + (k.buf.duration - k.from) / 0.97);
  }

  // ── recipes ──
  play(kind, gain, pan, a, b, ...where) {
    if (!this.c || this.c.state !== 'running') return;
    this.near = kind >= 100 || KEEN.has(kind) || (kind === 0 || kind === 7) && a >= 10;
    if (kind >= 100) { const o = this.out(0.35, 0); if (kind === 101) this.tone(o, 'triangle', 900, 760, 0.03, 0.25); else if (kind === 102) { this.tone(o, 'triangle', 420, 260, 0.07, 0.7); this.hiss(o, 'highpass', 3000, 3000, 0.5, 0.02, 0.25); } else if (kind === 103) this.hiss(o, 'bandpass', 700, 2200, 0.8, 0.12, 0.45, 0, 0.03); else this.hiss(o, 'bandpass', 1900, 600, 0.8, 0.10, 0.4, 0, 0.02); return; }
    const p = where.length ? new Spot(pan, ...where) : pan, own = kind === 0 || kind === 7 ? a < 10 : !where.length || p.here;
    if (own || !this.lostInCrowd(kind, gain)) this[EV[kind]]?.(gain, p, a, b);
    this.near = false;
  }

  shot(v, p, a, how) {
    const roof = how >= 2, far = roof ? how - 2 : how, foe = a >= 10, id = Math.floor(a) % 10;
    if (this.taped && this.tapes?.[id]) { this.tape(v, p, id, foe, !foe && a % 1 > 0.25, far, roof); return; }
    if (!foe && a % 1 > 0.25) { // through a corn cob
      const o = this.bang(v * 0.42, p, 0.08, roof), j = rnd(0.94, 1.06);
      this.hiss(o, 'lowpass', 900 * j, 240, 0.8, 0.09, 1); this.tone(o, 'sine', 190 * j, 70, 0.07, 0.9); this.hiss(o, 'bandpass', 2600 * j, 1800, 3, 0.03, 0.35, 0.05);
      return;
    }
    // body pitch, crack, tail length, loudness: pistol, submachine gun, shotgun, carbine, rifle, revolver
    const [low, crack, tail, loud] = [[150, 3400, 0.20, 0.75], [150, 3400, 0.20, 0.75], [190, 4200, 0.13, 0.6], [85, 1900, 0.42, 1], [125, 3000, 0.30, 0.85], [95, 2600, 0.55, 1], [105, 2300, 0.36, 0.95]][id] || [150, 3400, 0.2, 0.75];
    const o = this.bang(v * loud * (foe ? 0.8 : 0.72), p, 0.25 + far * 0.8, roof), dull = 1 - far * 0.75, j = rnd(0.94, 1.07);
    this.hiss(o, 'lowpass', crack * 2.2 * dull * j, 260, 0.6, tail, 1.0);
    this.tone(o, 'sine', low * 2.1 * j, low * 0.42, 0.13 + tail * 0.2, 1.1);
    if (far < 0.5) { this.hiss(o, 'highpass', 3800, 5200, 0.7, 0.025, 0.7); this.tone(o, 'square', crack * 0.32 * j, 120, 0.03, 0.22); }
    if (id === 6) { this.tone(o, 'triangle', 340 * j, 90, 0.09, 0.5); this.hiss(o, 'lowpass', 700, 120, 0.8, 0.5, 0.35, 0.05, 0.03); if (!foe) this.hiss(this.out(v * 0.28, p), 'bandpass', 3400, 2600, 6, 0.03, 0.7, 0.24); } // a rounder thump, then the cylinder clicking round
    if (!foe && (id === 3 || id === 5)) { const m = this.out(v * 0.35, p); this.hiss(m, 'bandpass', 2400, 1600, 4, 0.05, 0.6, 0.30); this.hiss(m, 'bandpass', 3000, 2200, 4, 0.05, 0.7, 0.42); }
  }
  /** Wings leaving a tree in a hurry, a few birds not quite together, and one that has something to say. */
  flock(v, p) {
    const o = this.out(v * 0.5, p, 0.1);
    for (let k = 0; k < 4; k++) { let t = 0.12 + rnd(0, 0.2), gap = rnd(0.052, 0.07); const f = rnd(700, 1500); for (let i = 0; i < 11; i++) { this.hiss(o, 'bandpass', f, f * 0.6, 1.1, 0.035, 0.6 * (1 - i / 12), t, 0.008); t += gap; gap *= 1.05; } }
    const f = rnd(2300, 3400); for (let i = 0; i < 3; i++) this.tone(o, 'sine', f * rnd(0.95, 1.1), f * 0.8, 0.05, 0.22, 0.2 + i * rnd(0.09, 0.14), 0.006);
  }
  /** The hammer falls on nothing. The rules may say so twice in a tick, once for the trigger and once for the empty pockets. */
  dry(v, p) {
    if (this.c.currentTime - (this.dried || -1) < 0.03) return;
    this.dried = this.c.currentTime;
    const o = this.out(v * 0.75, p), j = rnd(0.97, 1.04);
    this.hiss(o, 'bandpass', 2300 * j, 1900, 5, 0.018, 0.5); // the trigger
    this.hiss(o, 'bandpass', 3700 * j, 2900, 6, 0.03, 1.1, 0.035); this.tone(o, 'triangle', 1150 * j, 760, 0.03, 0.4, 0.035, 0.001); this.tone(o, 'sine', 310 * j, 210, 0.05, 0.35, 0.035, 0.002); // the pin, and the hollow behind it
  }
  /** What a gun with little left in it adds to a shot: a click with nothing behind it, lower and emptier as `a` goes from 0 to 1. `b` is the last one, and the works stay open. */
  hollow(v, p, a, b) {
    const o = this.out(v * (0.24 + 0.22 * a), p), j = rnd(0.98, 1.02), at = 0.035;
    this.hiss(o, 'bandpass', (3300 - 1200 * a) * j, 1900, 6, 0.022, 0.9, at, 0.0005);
    this.tone(o, 'triangle', (980 - 420 * a) * j, (760 - 340 * a) * j, 0.05 + 0.05 * a, 0.55, at, 0.001); this.tone(o, 'sine', (430 - 190 * a) * j, (330 - 150 * a) * j, 0.07 + 0.09 * a, 0.6, at, 0.002);
    if (b) { this.hiss(o, 'bandpass', 2500 * j, 1700, 5, 0.03, 1.1, at + 0.075, 0.0005); this.tone(o, 'triangle', 640 * j, 520, 0.09, 0.5, at + 0.075, 0.001); }
  }
  /**
   * One that only just missed: a thin crack and whine, and the air it dragged along, which swells after it, falls and goes out the other side.
   * A perfect roll's rush climbs instead. `a` is how close, 0 to 1.
   */
  whizz(v, p, a) {
    const o = this.out(v * (1.5 + 0.9 * a), p * 0.9), air = this.out(v * (1.5 + 0.9 * a), p * 0.6), gone = this.out(v * (1.0 + 0.7 * a), -p * 0.7), j = rnd(0.88, 1.12);
    this.hiss(o, 'highpass', 5600, 7600, 0.8, 0.012, 0.9, 0, 0.0005);
    this.hiss(o, 'bandpass', 5200 * j, 1500 * j, 5, 0.12, 1.5, 0.002, 0.006); this.tone(o, 'sine', 3300 * j, 1250 * j, 0.11, 0.13, 0.002, 0.005);
    this.hiss(air, 'bandpass', 1700 * j, 420 * j, 1.1, 0.2, 0.9, 0.012, 0.045); this.hiss(gone, 'bandpass', 900 * j, 260 * j, 0.9, 0.24, 0.85, 0.07, 0.05);
  }
  impact(v, p, a) { if (a < 0) { this.hiss(this.out(v * 0.4, p, 0.12), 'lowpass', 700, 260, 0.8, 0.09, 0.9); return; } if (a) { this.thock(v, p, a - 1); return; } const o = this.out(v * 0.5, p, 0.1); this.hiss(o, 'bandpass', rnd(900, 2200), 500, 1.2, 0.08, 0.8); this.tone(o, 'triangle', rnd(300, 520), 120, 0.05, 0.4); }
  hit(v, p) { const o = this.out(v * 0.7, p); this.hiss(o, 'lowpass', 1400, 300, 0.8, 0.07, 0.8); this.tone(o, 'sine', 230, 80, 0.08, 0.8); }
  /** Your shot landed: a thin, bright tick, sharp at the front and gone at once. A critical hit ticks twice, the second one higher. */
  marker(v, p, a) {
    const o = this.out(v * 0.6, 0), tick = (f, g, at) => { this.hiss(o, 'highpass', 5200, 7000, 0.8, 0.012, 0.9 * g, at, 0.0005); this.tone(o, 'square', f, f * 0.94, 0.016, 0.22 * g, at, 0.0005); this.tone(o, 'triangle', f * 1.62, f * 1.55, 0.022, 0.5 * g, at, 0.0005); };
    tick(2900, 1, 0); if (a) tick(3900, 1, 0.045);
  }
  /** Something meant for you goes past your head: it rushes up, cuts off, and is gone to the other side. `p` is where it came from. */
  slip(v, p) {
    const near = this.out(v * 0.95, p * 0.7), gone = this.out(v * 0.7, -p * 0.7);
    this.hiss(near, 'bandpass', 1100, 5200, 1.3, 0.075, 1.5, 0, 0.05); this.tone(near, 'sine', 520, 1500, 0.07, 0.16, 0, 0.04);
    this.hiss(gone, 'bandpass', 4600, 900, 1.2, 0.15, 1.1, 0.07, 0.012); this.tone(gone, 'sine', 1300, 420, 0.12, 0.12, 0.07, 0.01);
  }
  /** A dodo and a wall. `a` is what it is made of: 0 wood, 1 stone, 2 plaster, 3 iron, 4 sand; 10 more is only its feet slipping. `b` is how hard, 0 to 1. */
  thump(v, p, a, b) {
    const j = rnd(0.93, 1.07);
    if (a >= 10) { const o = this.out(v * 0.22, p); this.hiss(o, 'bandpass', (a === 10 ? 1500 : 2300) * j, a === 10 ? 800 : 1300, a === 10 ? 2.2 : 0.9, 0.09, 0.8, 0, 0.02); return; }
    // The feathers and the weight are the same every time; a knock on top says what it met.
    const o = this.out(v * (0.34 + 0.42 * b), p), [f, len, g, q] = [[330, 0.09, 0.8, 1300], [190, 0.045, 0.45, 1900], [240, 0.06, 0.55, 1000], [620, 0.34, 0.5, 2600], [130, 0.05, 0.3, 600]][a] || [330, 0.09, 0.8, 1300];
    this.tone(o, 'sine', 135 * j, 52, 0.13, 1); this.hiss(o, 'lowpass', 820, 180, 0.7, 0.10, 0.9, 0, 0.004);
    this.tone(o, 'triangle', f * j, f * j * 0.86, len, g, 0.004); this.hiss(o, 'bandpass', q * j, q * 0.7, 1.6, 0.035, 0.5);
    if (a === 3) this.tone(o, 'sine', f * 2.41 * j, f * 2.39 * j, 0.5, 0.16, 0.004);
  }

  /** Down on both feet, on the ground `a`, `b` hard (0 to 1): a soft weight, and what the ground says to it. Water takes the thud away. */
  land(v, p, a, b) {
    const o = this.out(v * (0.16 + 0.34 * b), p), j = rnd(0.94, 1.06), wet = a === 5;
    if (!wet) { this.tone(o, 'sine', 118 * j, 46, 0.12, 1); this.hiss(o, 'lowpass', 640, 170, 0.7, 0.09, 0.8, 0, 0.004); }
    if (a === 3 || a === 6) this.tone(o, 'triangle', 205 * j, 120, 0.1, 0.5, 0.004); // boards answer
    this.step(v * 0.52, p, a, 1); if (wet) this.step(v * 0.36, p, a, 1);
  }

  /** The dodo's own breath, `b` how hard: 0 in, 1 out, 2 out under a load, 3 the push into a sprint, 4 in and 5 out when badly hurt. Close by and soft, as it comes round again and again. */
  huff(v, p, a, b) {
    const o = this.out(v * (a === 3 ? 0.3 : 0.05 + 0.13 * b), p), j = rnd(0.92, 1.09);
    if (a === 3) { this.hiss(o, 'lowpass', 1500 * j, 320, 0.8, 0.1, 0.9, 0, 0.006); this.hiss(o, 'bandpass', 420 * j, 1250, 0.9, 0.17, 0.8, 0.03, 0.05); return; } // feet, then feathers
    if (a === 4) { this.hiss(o, 'bandpass', 700 * j, 1150, 1.6, 0.5, 0.9, 0, 0.3); this.hiss(o, 'bandpass', 1900 * j, 2300, 3, 0.09, 0.35, 0.36, 0.03); return; } // drawn in slowly, with a catch at the top
    if (a === 5) { this.hiss(o, 'lowpass', 1000 * j, 330, 1, 0.75, 1.5, 0, 0.07); for (let i = 0; i < 5; i++) this.tone(o, 'triangle', (150 - i * 6) * j, 120, 0.075, 0.42 - i * 0.05, 0.04 + i * 0.085, 0.02); return; } // let go again, shaking, from the chest
    if (a === 0) { this.hiss(o, 'bandpass', 1500 * j, 2300, 1.3, 0.13, 0.55, 0, 0.06); return; }
    this.hiss(o, 'bandpass', (a === 2 ? 900 : 1250) * j, a === 2 ? 420 : 640, 1.1, 0.2, 1, 0, 0.035);
    this.tone(o, 'triangle', (a === 2 ? 235 : 330) * j, a === 2 ? 170 : 265, 0.11, a === 2 ? 0.3 : 0.14, 0.01, 0.03);
  }

  /** A lantern: 0 blown out, a breath and then nothing, 1 lit again, a match that scratches and catches. */
  puff(v, p, a) {
    const o = this.out(Math.max(v, 0.15) * 0.7, p);
    if (a) { this.hiss(o, 'bandpass', 3200, 5200, 1.6, 0.13, 0.7, 0, 0.05); this.hiss(o, 'lowpass', 900, 500, 0.8, 0.3, 0.6, 0.12, 0.04); }
    else { this.hiss(o, 'bandpass', 900, 1500, 0.7, 0.2, 0.9, 0, 0.08); this.hiss(o, 'lowpass', 380, 120, 0.8, 0.16, 0.6, 0.17, 0.01); }
  }
  crit(v, p) { this.hit(v, p); const o = this.out(0.26, 0); this.tone(o, 'triangle', 2350, 2300, 0.10, 0.5); this.tone(o, 'sine', 3520, 3500, 0.14, 0.3, 0.02); }
  /** `b` is how many in a row: each one rings a step higher, up to the tenth. */
  kill(v, p, a, b) {
    // A thunk: a knock with a hard front, and the weight that goes down behind it. Several at once are one heavy one and some lighter.
    const now = this.c.currentTime, more = now - (this.thunked ?? -1) < 0.05; this.thunked = now;
    const o = this.out(Math.max(v, 0.4) * (more ? 0.45 : 1.05), p * 0.5), j = rnd(0.95, 1.05);
    this.tone(o, 'triangle', 330 * j, 82, 0.055, 0.9, 0, 0.0008); this.tone(o, 'sine', 128 * j, 38, 0.32, 1.25, 0.004, 0.002); this.hiss(o, 'lowpass', 1500, 140, 0.8, 0.14, 0.95, 0, 0.001);
    const q = this.out(0.22, 0); const k = 2 ** ([0, 0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(b || 0, 10)] / 12); this.tone(q, 'triangle', 880 * k, 880 * k, 0.09, 0.5, 0.05); this.tone(q, 'triangle', 1318 * k, 1318 * k, 0.16, 0.5, 0.12); }
  hurt(v, p) { const o = this.out(0.75, 0); this.tone(o, 'sine', 150, 55, 0.2, 1); this.hiss(o, 'lowpass', 1100, 200, 0.8, 0.12, 0.9); this.squawk(0.4, 0, 520, 300, 0.16); }
  /** Something heavy through the air: the longer it is, the lower and slower. 54 machete, cutlass, bat, oar, 58 bottle. */
  swing(v, p, a) { const [lo, hi, len, loud] = [[1100, 4200, 0.12, 0.5], [900, 4800, 0.15, 0.5], [420, 1700, 0.17, 0.75], [170, 760, 0.36, 1], [600, 2000, 0.13, 0.5]][a - 54] || [900, 3200, 0.12, 0.5], o = this.out(Math.max(v, 0.2) * loud, p), at = a === 57 ? 0.16 : 0.02;
    this.hiss(o, 'bandpass', lo * rnd(0.92, 1.08), hi, 1.2, len, 0.9, at, len * 0.5); if (a === 55) this.tone(o, 'sine', 2900, 3300, 0.16, 0.06, at, 0.03); }
  /** What it sounds like when it arrives. */
  whack(v, p, a) { const o = this.out(Math.max(v, 0.25) * 0.95, p, 0.1), j = rnd(0.96, 1.05);
    if (a === 54 || a === 55) { this.hiss(o, 'bandpass', 3400 * j, 900, 1.4, 0.07, 1); this.tone(o, 'sine', 210, 75, 0.1, 0.9); if (a === 55) for (const f of [2350, 3710]) this.tone(o, 'triangle', f * j, f * j * 0.99, 0.3, 0.12, 0.01); }
    else if (a === 56) { for (const [f, g, l] of [[520, 1, 0.11], [1290, 0.7, 0.06], [2480, 0.4, 0.035]]) this.tone(o, 'triangle', f * j, f * j * 0.93, l, g); this.hiss(o, 'highpass', 2600, 4200, 0.7, 0.02, 0.9); this.tone(o, 'sine', 150, 60, 0.12, 1); } // the sound of a good one leaving the ground
    else if (a === 57) { this.tone(o, 'sine', 120 * j, 38, 0.28, 1.4); this.tone(o, 'triangle', 300 * j, 210, 0.1, 0.8); this.hiss(o, 'lowpass', 1500, 200, 0.7, 0.16, 1); for (let i = 0; i < 2; i++) this.hiss(o, 'bandpass', rnd(900, 1500), 700, 4, 0.03, 0.5, 0.05 + i * 0.06); }
    else { this.tone(o, 'sine', 190, 70, 0.1, 1); this.tone(o, 'triangle', 700 * j, 420, 0.04, 0.6); } }
  /** Something bird-like: a buzzy source through two moving throats. */
  squawk(v, p, a, b, len, at = 0) {
    const c = this.c, t = c.currentTime + at, o = c.createOscillator(), w = c.createOscillator(), wg = c.createGain(), g = c.createGain(), out = this.out(v, p, 0.15);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); w.frequency.value = 34; wg.gain.value = a * 0.09; w.connect(wg); wg.connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.8, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    for (const [k, q] of [[1.9, 5], [3.4, 7]]) { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a * k, t); f.frequency.exponentialRampToValueAtTime(b * k, t + len); o.connect(f); f.connect(g); }
    g.connect(out); o.start(t); w.start(t); o.stop(t + len); w.stop(t + len); this.hold(out, t + len);
  }
  /**
   * A hundred of the staff take some 300 steps a second, and each step is made of about twenty parts: making them all stopped the game for a moment.
   * An ear picks out only the loudest, so a sound goes unheard when `CROWD` of its kind, as loud or louder, fell in the last quarter of a second.
   * What the dodo does itself never comes through here.
   */
  lostInCrowd(kind, v) {
    const now = this.c.currentTime, r = (this.din[kind] || []).filter((q) => now - q[0] < 0.25);
    this.din[kind] = r;
    if (this.alive.length >= FULL * (this.near ? 1.5 : 1) / (this.trouble ? 2 : 1) || r.filter((q) => q[1] >= v).length >= CROWD) return true;
    r.push([now, v]); return false;
  }
  /** `a` is the ground, plus 10 for the staff and 10 more for each kind after the first: the ground says where, and the tread says who. */
  step(v, p, a, b) {
    const foe = a >= 10, s = Math.round(a) % 10, who = foe ? Math.floor(a / 10) - 1 : -1, o = this.out(v * (foe ? 0.135 + b * 0.459 : 0.196 + b * 0.476), p), j = rnd(0.88, 1.14);
    if (s === 0) this.hiss(o, 'bandpass', 1500 * j, 900, 0.8, 0.07, 0.6, 0, 0.012);
    else if (s === 1) { this.hiss(o, 'lowpass', 1000 * j, 300, 0.8, 0.08, 1.7, 0, 0.004); this.tone(o, 'sine', 150 * j, 80, 0.05, 0.3); }
    else if (s === 2) { this.hiss(o, 'bandpass', 2600 * j, 1400, 0.7, 0.17, 0.19, 0, 0.045); this.hiss(o, 'bandpass', 4200 * j, 3000, 1, 0.09, 0.08, 0.07, 0.03); } // sand gives, and runs back into the hole
    else if (s === 3) { for (const [t, k] of [[0, 1], [0.022, 0.6]]) { this.hiss(o, 'bandpass', 3300 * j, 2600, 3, 0.02, 2.2 * k, t, 0.001); this.tone(o, 'triangle', 1050 * j, 880, 0.035, 0.6 * k, t, 0.001); } this.tone(o, 'sine', 170 * j, 90, 0.04, 0.35); } // stone: claws, and nothing gives
    else if (s === 4) { this.hiss(o, 'highpass', 2800 * j, 4000, 0.7, 0.09, 0.5, 0, 0.01); this.hiss(o, 'highpass', 3600, 5000, 0.7, 0.05, 0.3, 0.05); }
    else if (s === 5) { if (b > 0.6) { this.hiss(o, 'lowpass', 1400 * j, 380, 0.7, 0.2, 0.9, 0, 0.012); for (let i = 0; i < 3; i++) this.hiss(o, 'bandpass', rnd(1800, 3600), 1500, 5, 0.03, 0.5, 0.1 + i * rnd(0.03, 0.06)); } this.hiss(o, 'bandpass', 700 * j, 1700, 1.4, 0.16, 0.9, 0, 0.02); this.tone(o, 'sine', 380 * j, 720, 0.07, 0.2, 0.05); }
    else if (s === 7) { this.hiss(o, 'highpass', 2400 * j, 3600, 0.8, 0.05, 0.8, 0, 0.004); for (let i = 0; i < 4; i++) this.hiss(o, 'bandpass', rnd(2600, 5200), 2200, 3, 0.018, rnd(0.5, 1.1), 0.02 + i * rnd(0.014, 0.03), 0.002); } // dry leaves
    else if (s === 8) this.hiss(o, 'lowpass', 420 * j, 180, 0.7, 0.1, 1, 0, 0.02); // moss
    else if (s === 9) { this.hiss(o, 'lowpass', 620 * j, 190, 0.8, 0.09, 0.95, 0, 0.006); this.hiss(o, 'bandpass', 380 * j, 1500, 5, 0.13, 0.95, 0.07, 0.05); this.tone(o, 'sine', 240 * j, 560, 0.05, 0.3, 0.15, 0.01); } // mud: in it goes, and then it has to come out again
    else { this.tone(o, 'sine', 104 * j, 52, 0.13, 0.7 + 0.6 * b, 0.004); this.tone(o, 'triangle', 330 * j, 205, 0.09, 1.6, 0, 0.002); this.hiss(o, 'bandpass', 800, 500, 1.5, 0.04, 1); if (Math.random() < 0.22) { this.tone(o, 'sawtooth', 340 * j, 460 * j, 0.13, 0.07, 0.05, 0.04); this.tone(o, 'sawtooth', 460 * j, 390 * j, 0.09, 0.05, 0.17, 0.02); } } // boards, and now and then one that creaks
    if (foe) this.tread(o, who, j);
  }
  tread(o, who, j) {
    if (who === 2) { for (const t of [0, 0.055]) { this.tone(o, 'sine', 190 * j, 95, 0.05, 0.45, t); this.hiss(o, 'bandpass', 1500 * j, 1000, 1.4, 0.03, 0.9, t); } return; } // a macaque: feet, then knuckles
    if (who === 6) { for (let i = 0; i < 3; i++) this.hiss(o, 'bandpass', 3300 * j, 2700, 4, 0.012, 0.9, i * 0.035); return; } // the Tracker: claws
    if (who === 3 || who === 5) { this.tone(o, 'sine', 92 * j, 40, 0.16, 1.5); this.hiss(o, 'lowpass', 520, 140, 0.8, 0.1, 1); this.hiss(o, 'bandpass', 1350 * j, 800, 1.6, 0.04, 1.3, 0.05); return; } // hooves, and the ground feels it
    if (who === 4) { this.tone(o, 'sine', 100, 45, 0.13, 1.1); for (let i = 0; i < 3; i++) this.tone(o, 'triangle', rnd(2600, 3900), 2400, 0.04, 0.3, 0.04 + i * 0.03); return; } // the Factor: his weight, and his keys
    this.tone(o, 'sine', 105, 60, 0.07, 0.45); this.hiss(o, 'bandpass', 2300 * j, 1700, 1.6, 0.024, 1.5); this.tone(o, 'triangle', 1150 * j, 700, 0.018, 0.4, 0, 0.001); // office shoes. The tap is what an ear can place: a thump comes from everywhere
  }
  dodge(v, p, a) {
    if (a === 1) { const o = this.out(Math.max(v, 0.2) * 0.55, p); this.hiss(o, 'bandpass', 700, 3000, 0.9, 0.24, 0.8, 0, 0.03); this.tone(o, 'sine', 130, 60, 0.09, 0.9); for (let i = 0; i < 3; i++) this.hiss(o, 'bandpass', rnd(1200, 2000), 700, 1.5, 0.035, 0.5, 0.03 + i * 0.05); return; } // off out of a roll
    const o = this.out(0.5, 0); this.hiss(o, 'bandpass', 500, 1900, 0.9, 0.2, 0.7, 0, 0.05); this.hiss(o, 'lowpass', 700, 200, 0.8, 0.1, 0.7, 0.2); }
  /** Over something low: a push off the ground and two beats of short wings. Coming down (`a` is 1) is a landing like any other, and not heard from here. */
  vault(v, p, a) {
    if (a) return; const o = this.out(Math.max(v, 0.2) * 0.6, p), j = rnd(0.94, 1.06);
    this.tone(o, 'sine', 120 * j, 70, 0.07, 0.6); this.hiss(o, 'bandpass', 1300 * j, 700, 1.2, 0.05, 0.5);
    for (const t of [0.05, 0.17]) { this.hiss(o, 'bandpass', 520 * j, 1500, 0.9, 0.09, 0.9 - t, t, 0.03); this.hiss(o, 'lowpass', 420, 190, 0.8, 0.08, 0.7, t + 0.04, 0.02); }
  }
  /** One more hurdle in a row: a wooden note that climbs, and starts over an octave up every ten. `a` 0 is the row breaking, and -1 legs that have come right. */
  romp(v, p, a) {
    const o = this.out(v * (a < 0 ? 0.4 : 0.2), p), scale = [0, 2, 4, 7, 9], wood = (f, g, at) => { this.tone(o, 'sine', f, f * 0.995, 0.22, g, at, 0.002); this.tone(o, 'triangle', f * 3.9, f * 3.8, 0.05, g * 0.35, at, 0.001); };
    const note = (n) => 392 * 2 ** ((scale[n % 5] + 12 * Math.floor(n / 5)) / 12);
    if (a < 0) [0, 2, 4, 5, 7].forEach((n, i) => wood(note(n), 0.7, i * 0.075));
    else if (a === 0) { wood(294, 0.6, 0); wood(220, 0.6, 0.12); }
    else wood(note((a - 10) % 10), 0.9, 0);
  }
  /** `a` is an item id for a dodo, whose hands are heard step by step (see `hands`), and a gun number for the staff, who get two of them. */
  reload(v, p, a, b) { if (b) { this.hands(v, p, a, 0); this.hands(v, p, a, 1, 0.55); } }
  loaded(v, p, a) { if (a) this.hands(v, p, a === 53 ? 6 : a, 5); else { const o = this.out(v * 0.55, p); this.tone(o, 'triangle', 260, 150, 0.05, 0.8); this.hiss(o, 'bandpass', 3100, 2300, 5, 0.035, 1); } }
  /** One thing hands do while loading: 0 magazine out or action open, 1 magazine in, 2 slap, 3 pull back, 4 a round in, 5 let go, 6 what falls out landing on something hard, 7 on something soft. */
  hands(v, p, gun, k, at = 0) {
    // How big the metal sounds: small guns are higher and lighter. Pistol, submachine gun, shotgun, carbine, rifle, revolver.
    const m = [1, 1.18, 1.05, 0.72, 0.84, 0.78, 0.95][gun] || 1, o = this.out(v * 0.62, p, 0.05), j = rnd(0.96, 1.05) * m;
    const click = (f, g, t) => { this.hiss(o, 'bandpass', f * j, f * j * 0.8, 6, 0.022, g, at + t); this.tone(o, 'triangle', f * j * 0.42, f * j * 0.3, 0.02, g * 0.3, at + t, 0.001); };
    const thud = (f, g, t) => { this.tone(o, 'triangle', f * j, f * j * 0.5, 0.055, g, at + t, 0.002); this.hiss(o, 'lowpass', f * 6, f * 2, 0.8, 0.04, g * 0.6, at + t); };
    const slide = (a, b, len, g, t) => this.hiss(o, 'bandpass', a * j, b * j, 2.2, len, g, at + t, len * 0.4);
    if (k >= 6) { this.fallen(o, gun, k === 7, j, at); return; }
    if (gun === 3) { // breaks open, two paper shells drop in, shuts like a good door
      if (k === 0) { click(2300, 0.9, 0); thud(210, 0.7, 0.05); slide(900, 1700, 0.10, 0.4, 0.06); }
      else if (k === 4) { slide(1300, 700, 0.09, 0.6, 0); thud(330, 0.8, 0.08); }
      else if (k === 5) { thud(170, 1.3, 0); click(2000, 1, 0.012); }
    } else if (gun === 5) { // bolt up and back, rounds pressed down past the lips, bolt home
      if (k === 0) { click(2700, 1.2, 0); slide(1500, 2600, 0.11, 1.1, 0.07); thud(240, 0.8, 0.17); }
      else if (k === 4) { slide(2100, 1500, 0.05, 0.7, 0); click(3000, 1.4, 0.05); thud(380, 0.4, 0.05); }
      else if (k === 5) { slide(2600, 1500, 0.09, 0.7, 0); thud(230, 0.9, 0.08); click(2500, 1, 0.16); }
    } else if (gun === 6) { // cylinder out, empties on the ground, rounds in, shut and spun
      if (k === 0) { click(2900, 0.9, 0); slide(1500, 2100, 0.06, 0.4, 0.04); }
      else if (k === 4) { click(3400, 1, 0); thud(420, 0.5, 0.02); }
      else if (k === 5) { thud(250, 0.9, 0); click(2600, 1, 0.01); for (let i = 0; i < 5; i++) click(3800, 0.3 - i * 0.045, 0.07 + i * (0.022 + i * 0.005)); }
    } else if (k === 0) { click(2600, 1.3, 0); slide(1900, 1100, 0.10, 1.1, 0.03); thud(300, 0.4, 0.09); }
    else if (k === 1) { slide(1000, 1800, 0.07, 0.5, 0); thud(270, 1.15, 0.06); this.tone(o, 'sine', 135 * j, 70 * j, 0.07, 0.8, at + 0.06, 0.002); click(2400, 1, 0.07); }
    else if (k === 2) thud(360, 0.8, 0);
    else if (k === 3 && gun === 1) { click(2500, 0.8, 0); slide(1900, 2700, 0.05, 0.45, 0.01); click(3300, 1.1, 0.065); thud(420, 0.4, 0.065); } // its lock is cocked, two notches
    else if (k === 3) { click(2100, 0.7, 0); slide(1700, 2900, 0.08, 0.9, 0.005); click(2800, 0.7, 0.085); thud(300, 0.45, 0.085); }
    else if (k === 5) { slide(3000, 1900, 0.03, 0.5, 0); click(3000, 1.1, 0.025); thud(300, 0.7, 0.025); }
  }
  /** What a gun leaves behind, landing: a tin magazine, two paper hulls or a wingful of brass. Soft ground takes the ring out of it. */
  fallen(o, gun, soft, j, at) {
    if (gun === 3) { for (const t of [0, rnd(0.05, 0.09)]) { this.hiss(o, 'bandpass', (soft ? 700 : 1300) * j, 500, 1.6, 0.03, soft ? 0.5 : 0.9, at + t); this.tone(o, 'triangle', 300 * j, 190, 0.03, soft ? 0.2 : 0.45, at + t); } return; }
    if (gun === 6) { for (let i = 0; i < 5; i++) { const t = at + i * rnd(0.02, 0.045); if (soft) this.hiss(o, 'bandpass', rnd(900, 1500), 700, 2, 0.022, 0.5, t); else this.tone(o, 'sine', rnd(3300, 5200), rnd(3000, 4200), 0.08, 0.2, t); } return; }
    this.tone(o, 'triangle', (soft ? 170 : 240) * j, 90, 0.05, 0.9, at, 0.002); this.hiss(o, 'lowpass', soft ? 700 : 1900, 300, 0.8, 0.05, 0.8, at);
    if (!soft) for (const [t, g] of [[0, 0.5], [0.085, 0.3], [0.135, 0.16]]) { this.tone(o, 'triangle', 1500 * j, 1420 * j, 0.06, g, at + t, 0.001); this.hiss(o, 'bandpass', 3100 * j, 2300, 5, 0.025, g * 1.4, at + t); }
  }
  peck(v) { const o = this.out(0.45, 0); this.hiss(o, 'bandpass', 900, 3200, 1, 0.09, 0.6, 0, 0.03); this.squawk(0.22, 0, 640, 460, 0.09, 0.03); }
  peckHit(v, p, a) { const o = this.out(0.8, p); this.tone(o, 'square', 480, 130, 0.05, 0.4); this.tone(o, 'sine', 200, 70, 0.12, 1); this.hiss(o, 'bandpass', 1800, 700, 1.5, 0.06, 0.9); if (a) this.tone(this.out(0.3, 0), 'triangle', 1760, 1760, 0.2, 0.5, 0.06); }
  voice(v, p, k, notes) { const base = [560, 620, 470, 700, 190, 150, 1240, 330, 610][k] || 560, deep = k === 4 || k === 5; notes.forEach(([r, len], i) => this.squawk(v, p, base * r, base * r * (deep ? 0.8 : 1.12), len, i * 0.11)); }
  notice(v, p, k) { this.voice(v * 0.42, p, k, [[1, 0.1], [1.3, 0.13]]); }
  alert(v, p, k) { this.voice(v * 0.7, p, k, [[1.5, 0.09], [1.5, 0.09], [1.9, 0.17]]); }
  lost(v, p, k) { this.voice(v * 0.36, p, k, [[1.1, 0.14], [0.8, 0.2]]); }
  /** To itself: humming while it stands about, or a question while it searches. */
  murmur(v, p, k, seeks) {
    if (seeks === 2) { const f = rnd(1.35, 1.75); this.voice(v * 0.3, p, k, rnd(0, 1) < 0.6 ? [[f, 0.07]] : [[f, 0.05], [f * 0.8, 0.08]]); return; } // shoved
    if (k === 3 || k === 5) { const o = this.out(v * 0.55, p, 0.1); for (let i = 0; i < 3; i++) this.hiss(o, 'bandpass', rnd(380, 560), 260, 2, 0.1, 1.1, i * rnd(0.13, 0.2), 0.03); if (seeks) this.tone(o, 'sawtooth', 84, 110, 0.22, 0.3, 0.5, 0.05); return; } // rooting about
    const tunes = seeks ? [[[0.8, 0.12], [1.2, 0.2]], [[1, 0.09], [0.9, 0.09], [1.3, 0.16]]] : [[[0.8, 0.2], [0.9, 0.16], [0.72, 0.26]], [[0.75, 0.14], [0.75, 0.14], [0.95, 0.24]], [[0.9, 0.3], [0.7, 0.3]]];
    this.voice(v * (seeks ? 0.42 : 0.34), p, k, tunes[Math.floor(rnd(0, tunes.length))].map(([f, l]) => [f * rnd(0.96, 1.04), l]));
  }
  snort(v, p, a) {
    if (a === 2) { for (let i = 0; i < 6; i++) this.squawk(v * (0.3 + i * 0.06), p, 1500 + i * 130, 1100 + i * 130, 0.045, i * 0.07); return; } // a Tracker about to spring
    const o = this.out(v * 0.9, p); for (const t of [0, 0.22]) { this.hiss(o, 'bandpass', 520, 240, 1.6, 0.17, 1.2, t, 0.02); this.tone(o, 'sawtooth', 92, 62, 0.16, 0.35, t); } }
  crash(v, p) { const o = this.out(v, p, 0.3); this.tone(o, 'sine', 110, 34, 0.35, 1.2); this.hiss(o, 'lowpass', 2400, 180, 0.7, 0.35, 1); for (let i = 0; i < 5; i++) this.hiss(o, 'bandpass', rnd(700, 2600), 600, 3, 0.05, 0.5, 0.05 + i * rnd(0.03, 0.07)); }
  /** One piece of wood struck: a hollow note, a second one that does not agree with it, and the click of the blow. */
  knock(o, f, len, vol, at = 0) {
    this.tone(o, 'triangle', f, f * 0.92, len, vol, at, 0.001); this.tone(o, 'sine', f * 2.63, f * 2.5, len * 0.5, vol * 0.5, at, 0.001);
    this.hiss(o, 'bandpass', f * 4.5, f * 2.5, 1.2, 0.022, vol * 0.9, at);
  }
  /** A round goes into wood that breaks. `a`: 0 a fence, 1 a barrel, 2 a crate, 3 a stack. */
  thock(v, p, a) {
    const o = this.out(v * 0.75, p, 0.08), f = [560, 270, 340, 300][a] * rnd(0.9, 1.1);
    this.knock(o, f, 0.09, 0.9, 0.012); this.hiss(o, 'highpass', 3200, 2200, 0.8, 0.03, 0.4, 0.012);
  }
  /**
   * Wood giving way: `a` what, as above, and `b` how far gone it is now. 1 cracks, 2 cracks and lets go of some planks, 3 comes down.
   * The shot that did it covers the first moment, so the crack is there at once but most of it comes just after.
   */
  splinter(v, p, a, b) {
    const t = this.c.currentTime, busy = t - (this.wood ?? -1) < 0.06; this.wood = t; // a blast takes several at once: the first has all its planks
    const o = this.out(v * [0, 0.9, 0.9, 0.7][b] * (busy ? 0.6 : 1), p, 0.14), f = [560, 270, 330, 260][a] * rnd(0.95, 1.05), down = b >= 3;
    // The crack: a hard edge, then the grain tearing in quick, uneven snaps.
    for (const at of down ? [0, 0.075] : [0, 0.06]) { this.hiss(o, 'highpass', 1900, 1100, 0.7, 0.035, 1, at, 0.0005); this.hiss(o, 'bandpass', 1500, 600, 1, 0.09, 1.1, at); this.knock(o, f * 1.5, 0.08, 0.9, at); }
    for (let i = 0, at = 0.1; i < (busy ? 2 : 3 + b * 2); i++, at += rnd(0.016, 0.05)) this.hiss(o, 'bandpass', rnd(1500, 3600), 1200, 3.5, 0.022, rnd(0.6, 1.1), at, 0.0005);
    if (b >= 2) { this.tone(o, 'sine', 165, 58, 0.16, 1, 0.05); for (let i = 0; i < (busy || down ? 0 : 3); i++) this.knock(o, f * rnd(0.8, 1.5), 0.1, 0.7 - i * 0.12, 0.2 + i * rnd(0.07, 0.11)); }
    if (!down) return;
    // Down it comes: the weight of it, the rush of splinters, and planks that go on landing for most of a second.
    this.tone(o, 'sine', 118, 36, 0.36, 1.5, 0.09); this.hiss(o, 'lowpass', 3000, 260, 0.6, 0.42, 1.2, 0.09, 0.006); this.hiss(o, 'bandpass', 2400, 900, 0.7, 0.5, 0.35, 0.14, 0.03);
    for (let i = 0, at = 0.2; i < (busy ? 3 : 9); i++, at += rnd(0.045, 0.085) * (1 + i * 0.09)) this.knock(o, f * rnd(0.7, 1.7), rnd(0.07, 0.13), 0.95 * 0.88 ** i, at);
    if (a === 1) for (const [r, g] of [[1270, 0.2], [1910, 0.13], [3040, 0.08]]) this.tone(o, 'sine', r, r * 0.995, 0.75, g, 0.34, 0.002); // its hoop rings on the ground
  }
  open(v, p) { const o = this.out(0.5, p); this.tone(o, 'sawtooth', 130, 210, 0.16, 0.10, 0, 0.05); this.hiss(o, 'bandpass', 1000, 1700, 2.5, 0.16, 0.4, 0, 0.05); this.tone(o, 'triangle', 190, 100, 0.08, 0.7, 0.16); }
  reveal(v, p, a) { const o = this.out(0.24, 0), n = [72, 76, 79, 84][Math.round(a)] || 72; this.tone(o, 'triangle', hz(n), hz(n), 0.09 + a * 0.07, 0.6); if (a >= 2) this.tone(o, 'triangle', hz(n + 7), hz(n + 7), 0.3, 0.45, 0.07); if (a >= 3) this.tone(o, 'triangle', hz(n + 12), hz(n + 12), 0.5, 0.4, 0.15); }
  /** Something into a pocket. `b` is what it is made of (`stuff` in game/app/fidget.blood), and in its tenths how many came just before: each a little higher. */
  take(v, p, a, b) {
    const o = this.out(0.42, 0), kind = Math.floor(b + 0.001), up = 2 ** (Math.round((b - kind) * 10) * 0.7 / 12), j = rnd(0.95, 1.05) * up;
    const crunch = (n, lo, hi, q, gap, vol) => { for (let i = 0; i < n; i++) this.hiss(o, 'bandpass', rnd(lo, hi) * up, lo * 0.7, q, rnd(0.02, 0.04), vol * rnd(0.6, 1), i * gap * rnd(0.8, 1.2)); };
    if (kind === 1) { for (let i = 0; i < 4; i++) this.tone(o, 'triangle', rnd(1900, 2900) * up, 1700, 0.045, 0.32, i * 0.028); crunch(4, 2600, 4200, 5, 0.026, 0.7); } // rounds: a rattle of brass
    else if (kind === 2) { this.tone(o, 'triangle', 1480 * j, 1420 * j, 0.10, 0.4); this.tone(o, 'sine', 2960 * j, 2900 * j, 0.07, 0.2, 0.01); this.tone(o, 'sine', 260 * j, 170, 0.06, 0.7); crunch(2, 1500, 2300, 3, 0.04, 0.6); }
    else if (kind === 3) { this.hiss(o, 'bandpass', 700 * j, 1700, 0.9, 0.13, 0.8, 0, 0.02); this.tone(o, 'sine', 150 * j, 80, 0.08, 0.8, 0.06); crunch(3, 1400, 2400, 2, 0.045, 0.5); }
    else if (kind === 4) { crunch(6, 1500, 3800, 4, 0.022, 0.95); this.tone(o, 'triangle', 620 * j, 380, 0.05, 0.6); this.tone(o, 'triangle', 1130 * j, 860, 0.05, 0.35, 0.05); } // scrap: a good crunch
    else if (kind === 5) { crunch(2, 1500, 2600, 2, 0.03, 0.6); this.tone(o, 'triangle', hz(88) * j, hz(88) * j, 0.12, 0.35, 0.03); this.tone(o, 'triangle', hz(95) * j, hz(95) * j, 0.22, 0.3, 0.09); }
    else if (kind === 6) { this.tone(o, 'triangle', 240 * j, 130, 0.08, 1); crunch(3, 2200, 3400, 6, 0.05, 1); this.tone(o, 'square', 900 * j, 620, 0.02, 0.2, 0.05); }
    else if (kind === 7) { crunch(5, 1100, 2400, 1.6, 0.035, 1); this.tone(o, 'sine', 210 * j, 130, 0.06, 0.5); }
    else if (kind === 8) { this.hiss(o, 'highpass', 2600 * j, 4800, 0.6, 0.11, 0.5, 0, 0.02); crunch(4, 3000, 5200, 1.5, 0.03, 0.5); }
    else { crunch(4, 1200, 2600, 1.8, 0.03, 0.8); this.tone(o, 'triangle', 380 * j, 520 * j, 0.05, 0.4); }
  }
  /** A turn for no reason: feathers, and a pleased word at the end of it. */
  hat(v, p) { const o = this.out(v * 0.3, p); this.hiss(o, 'bandpass', 500, 1700, 1.1, 0.34, 0.6, 0, 0.1); this.hiss(o, 'lowpass', 420, 160, 0.8, 0.07, 0.5, 0.62, 0.01); }
  twirl(v, p, a) { const o = this.out(v * 0.34, p); this.hiss(o, 'bandpass', 600, 2100, 1, 0.3, 0.7, 0, 0.12); if (a === 2) for (let i = 0; i < 4; i++) this.hiss(o, 'bandpass', 900, 500, 1.2, 0.05, 0.7, 0.06 + i * 0.07, 0.01); this.squawk(v * 0.15, p, a === 1 ? 700 : 620, a === 2 ? 1010 : 880, 0.08, 0.40); this.tone(o, 'sine', 140, 80, 0.06, 0.7, 0.47); }
  /** Two dodos meeting, and the little noises of an emote. The tenths of `a` say who, as no two dodos sound quite alike. */
  prank(v, p, a, b) {
    const what = Math.floor(a + 0.001), j = [1, 1.16, 0.88, 1.3][Math.round((a - what) * 10)] * rnd(0.95, 1.06), o = this.out(v * 0.4, p), say = (g, f, t, l, at) => this.squawk(v * g, p, f * j, t * j, l, at);
    const feathers = (g, len, at = 0) => this.hiss(o, 'bandpass', 620, 1700, 1, len, g, at, 0.03), thud = (g, at = 0) => { this.tone(o, 'sine', 130, 50, 0.12, g, at); this.hiss(o, 'lowpass', 700, 180, 0.7, 0.09, g * 0.8, at, 0.004); };
    if (what === 0) { thud(0.5 * b); feathers(0.5, 0.22, 0.03); say(0.26 + 0.2 * b, 560, 1180, 0.09, 0.02); say(0.22 + 0.16 * b, 1020, 430, 0.2, 0.13); } // affronted
    else if (what === 50) { thud(0.35 * b); feathers(0.35, 0.18); }
    else if (what === 51) { thud(0.9 * b); feathers(0.5, 0.3, 0.02); say(0.12 * b, 520, 300, 0.16, 0.06); }
    else if (what === 52) { this.hiss(o, 'bandpass', 380 * j, 260, 0.9, 0.22, 0.7 * b, 0, 0.05); this.hiss(o, 'highpass', 2600, 1800, 0.6, 0.12, 0.14 * b, 0.05, 0.03); } // a heavy bird over gravel
    else if (what === 53) { this.tone(o, 'triangle', 520 * j, 240, 0.05, 1, 0, 0.002); this.hiss(o, 'lowpass', 900, 260, 0.8, 0.07, 0.8, 0, 0.003); say(0.1, 420, 380, 0.14, 0.35); say(0.1, 460, 400, 0.14, 0.75); say(0.12, 520, 430, 0.16, 1.05); }
    else if (what === 54) { this.tone(o, 'sine', 260 * j, 1050, 0.06, 1.3, 0, 0.002); this.hiss(o, 'bandpass', 1500, 2600, 2, 0.03, 0.6); say(0.15, 700, 1250, 0.09, 0.09); }
    else if (what === 55) { for (let i = 0; i < 13; i++) this.tone(o, 'sawtooth', (190 - i * 8) * j * rnd(0.92, 1.08), (150 - i * 7) * j, 0.03, 0.34 - i * 0.016, i * 0.036, 0.003); this.hiss(o, 'bandpass', 1400, 500, 1.2, 0.48, 0.3); }
    else if (what === 56) this.tone(o, 'sine', 1500 * j, 420 * j, 0.34, 0.5, 0, 0.03);
    else if (what === 1) { say(0.13, 660, 940, 0.09, 0.05); say(0.12, 760, 1080, 0.12, 0.2); }
    else if (what === 7) { for (let i = 0; i < 9; i++) feathers(0.75 - i * 0.03, 0.07, 0.3 + i * 0.125); say(0.13, 480, 1050, 0.5, 0.75); }
    else if (what === 13 || what === 14) say(0.12, 600, 900, 0.13, 0.1);
    else if (what === 15) { this.hiss(o, 'bandpass', 1900 * j, 900, 0.8, 0.05, 1.4, 0, 0.002); thud(0.5); say(0.15, 800, 1300, 0.09, 0.12); this.squawk(v * 0.13, p, 950, 1450, 0.1, 0.24); }
    else if (what === 16) { feathers(0.8, 0.5); say(0.12, 420, 330, 0.4, 0.15); this.squawk(v * 0.1, p, 520, 390, 0.45, 0.3); }
    else if (what === 9) say(0.12, 820, 1150, 0.08, 0.15);
    else if (what === 10) say(0.2, 980, 210, 0.5, 0);
    else if (what === 12) { feathers(0.6, 0.3); say(0.13, 330, 420, 0.28, 0.2); }
  }
  /** The loudest thing a dodo can say, twice: two reeds that do not agree. */
  honk(v, p) { const o = this.out(Math.max(v, 0.3) * 0.8, p, 0.35), j = rnd(0.94, 1.06); for (const [t, l] of [[0, 0.15], [0.21, 0.36]]) { for (const [f, g] of [[233, 0.5], [294, 0.42], [471, 0.14]]) this.tone(o, 'sawtooth', f * j, f * j * 0.9, l, g, t, 0.02); this.hiss(o, 'bandpass', 900, 620, 3, l, 0.35, t, 0.02); } }
  equip() { const o = this.out(0.5, 0); this.hiss(o, 'bandpass', 800, 1700, 1, 0.14, 0.7, 0, 0.03); this.hiss(o, 'bandpass', 2700, 2100, 6, 0.04, 0.8, 0.13); }
  heal(v, p, a) { const o = this.out(0.4, 0);
    if (a === 49 || a === 50) { for (let i = 0; i < 3; i++) this.tone(o, 'sine', 260 + i * 25, 520 + i * 40, 0.09, 0.8, 0.25 + i * 0.34, 0.02); return; } // tea, coconut: gulps
    if (a === 51 || a === 52) { for (let i = 0; i < 6; i++) this.hiss(o, 'bandpass', rnd(1500, 2600), 900, 2.5, 0.06, 0.9, i * 0.36, 0.005); return; } // puri, cakes: crunching
    for (let i = 0; i < 3; i++) this.hiss(o, 'bandpass', 1500 + i * 300, 2500, 1, 0.13, 0.5, i * 0.2, 0.05); }
  healed() { const o = this.out(0.3, 0); [67, 71, 74].forEach((n, i) => this.tone(o, 'triangle', hz(n), hz(n), 0.28, 0.5, i * 0.07)); }
  /** The boat's bell, or with `a` the shift bell in the mill: thinner in the body, with more ring on top. */
  bell(v, p, a) {
    const o = this.out(v * 0.6, p, 0.6), rings = a ? [[1, 0.44, 1.7], [2.01, 0.36, 1.2], [2.76, 0.38, 1], [5.4, 0.3, 0.7], [8.1, 0.17, 0.5], [11.3, 0.09, 0.32]] : [[1, 0.6, 1.8], [2.01, 0.4, 1.2], [2.76, 0.35, 0.9], [5.4, 0.2, 0.4]];
    for (let k = 0; k < 4; k++) { for (const [r, g, l] of rings) this.tone(o, 'sine', 620 * r, 618 * r, l, g, k * 0.42, 0.002); if (a) this.hiss(o, 'highpass', 5200, 6500, 0.7, 0.02, 0.16, k * 0.42); }
  }
  boat(v, p) { const o = this.out(Math.max(v, 0.25) * 0.8, p, 0.6), c = this.c; for (const t of [0, 0.7]) for (const f of [174, 175.6, 262]) this.tone(o, 'sawtooth', f, f * 0.985, 0.55, 0.16, t, 0.07); }
  extract() { const o = this.out(0.4, 0, 0.3); [60, 64, 67, 72, 76].forEach((n, i) => { this.tone(o, 'triangle', hz(n), hz(n), 0.6, 0.45, i * 0.11); this.tone(o, 'sine', hz(n + 12), hz(n + 12), 0.5, 0.16, i * 0.11); }); }
  death() { const o = this.out(0.7, 0, 0.5); this.squawk(0.6, 0, 700, 170, 0.7); this.tone(o, 'sine', 130, 30, 1.3, 1, 0.1); [57, 53, 50, 45].forEach((n, i) => this.tone(o, 'triangle', hz(n), hz(n) * 0.99, 0.9, 0.35, 0.5 + i * 0.28)); }
  /** Claws on the underside of a drain lid: three or four strokes, then a knock. */
  scratch(v, p, a) { const o = this.out(Math.max(v, 0.08) * 0.9 * a, p, 0.35), n = 3 + Math.floor(rnd(0, 2)); let at = 0;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) this.hiss(o, 'bandpass', rnd(2300, 3400), rnd(1200, 1700), 5, 0.13, 0.55, at + k * 0.017, 0.015); at += rnd(0.2, 0.32); }
    this.tone(o, 'triangle', 240, 110, 0.12, 0.8, at + 0.05); this.tone(o, 'sine', 95, 55, 0.2, 0.9, at + 0.05); }
  /** Laid: a small rising promise. Taken: the shell goes, and a chord of its own for each kind. */
  egg(v, p, a, b) { const k = Math.min(Math.round(a), 2);
    if (!b) { const o = this.out(v * 0.45, p, 0.5); [[72, 76, 79], [74, 79, 83], [72, 79, 84]][k].forEach((n, i) => { this.tone(o, 'triangle', hz(n), hz(n), 0.4, 0.5, i * 0.1); this.tone(o, 'sine', hz(n + 12), hz(n + 12), 0.7, 0.22, i * 0.1); }); return; }
    const o = this.out(0.75, 0, 0.35); for (let i = 0; i < 5; i++) this.hiss(o, 'bandpass', rnd(2400, 4600), 1500, 3, 0.035, 0.9, i * rnd(0.012, 0.03)); this.tone(o, 'sine', 180, 48, 0.3, 1.1, 0.03);
    this.hiss(o, 'highpass', 2500, 7500, 0.6, 0.5, 0.28, 0.05, 0.15);
    [[57, 64, 69, 73, 76], [60, 67, 72, 76, 84], [55, 62, 67, 74, 79]][k].forEach((n, i) => { this.tone(o, 'triangle', hz(n), hz(n), 0.8 - i * 0.06, 0.42, 0.06 + i * 0.055, 0.01); this.tone(o, 'sine', hz(n + 12), hz(n + 12), 0.9, 0.16, 0.06 + i * 0.055, 0.01); }); }
  /** A heavy stamp on a wooden desk, with the room behind it. */
  thud(v, p, a) { const o = this.out(v * 0.85, 0, 0.55); this.tone(o, 'sine', 150, 34, 0.5 + a * 0.6, 1.3); this.hiss(o, 'lowpass', 900, 160, 0.8, 0.14, 1.1); this.tone(o, 'triangle', 78, 40, 0.9 * a + 0.2, 0.5, 0.02); }
  /** One more on the count, a little higher each time. */
  tally(v, p, a) { const o = this.out(v * 0.4, 0), f = 420 + 460 * a; this.tone(o, 'triangle', f, f * 0.94, 0.05, 0.7); this.hiss(o, 'bandpass', 2600, 1800, 3, 0.03, 0.8); }
  /** A long low roll of noise that swells and dies away, `len` seconds. */
  roll(to, hi, lo, len, vol, at, attack) {
    const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.white; s.loop = true; f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(hi, t); f.frequency.exponentialRampToValueAtTime(lo, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + len + 0.05); this.hold(to, t + len + 0.05);
  }
  /** Close by, and it has the roar of a cyclone to get over. */
  thunder(v, p, a) { const o = this.out(1.4 + a, rnd(-0.5, 0.5)); if (a > 0.7) this.hiss(o, 'highpass', 1800, 700, 0.5, 0.16, 0.6); this.roll(o, 420, 60, 2.8, 1.3, 0.05, 0.12); this.roll(o, 180, 50, 2.6, 1.2, 0.6, 0.3); }
  /** Miles off: no crack and no beginning, only a slow roll, so it cannot be taken for a gun. It belongs to the surroundings, and follows their volume. */
  farThunder(v, p) {
    const c = this.c, o = c.createGain(), s = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); o.gain.value = v * 2.4; if (s.pan) s.pan.value = p; o.connect(s); s.connect(this.amb);
    let at = 0; for (let i = 0, n = 3 + Math.floor(rnd(0, 3)); i < n; i++) { this.roll(o, rnd(210, 330), 70, rnd(1.8, 3.2), rnd(0.5, 1) * (1 - i * 0.12), at, rnd(0.45, 0.9)); at += rnd(0.5, 1.2); }
  }
  mark(v, p, a) { const o = this.out(0.3, 0); this.tone(o, 'triangle', a ? 880 : 660, a ? 880 : 660, 0.09, 0.4); this.tone(o, 'triangle', a ? 1320 : 990, a ? 1320 : 990, 0.16, 0.4, 0.09); }
  /** Money coming in: the coins jump, then land in the pocket one after another. The count and the times are those of game/art/rupees.blood. */
  coin(v, p, a, b) {
    const o = this.out(0.3, 0); if (b !== 1) { for (let i = 0; i < 3; i++) this.tone(o, 'triangle', rnd(2300, 3300), 2200, 0.09, 0.4, i * 0.05); return; }
    const n = a < 8 ? 2 : a < 25 ? 3 : a < 60 ? 5 : a < 150 ? 7 : 9;
    this.tone(o, 'triangle', 2600, 3300, 0.07, 0.3); this.hiss(o, 'highpass', 5000, 7000, 0.8, 0.05, 0.25);
    for (let i = 0; i < n; i++) { const f = hz(96 + [0, 2, 4, 7, 9, 12, 14, 16, 19][i]) * rnd(0.99, 1.01), t = 0.54 + i * 0.045; this.tone(o, 'triangle', f, f * 0.995, 0.11, 0.4, t); this.tone(o, 'sine', f * 2.7, f * 2.7, 0.05, 0.12, t); }
  }
  deny() { const o = this.out(0.35, 0); this.tone(o, 'square', 170, 150, 0.07, 0.35); this.tone(o, 'square', 128, 112, 0.1, 0.35, 0.09); }
  quest(v, p, a) { const o = this.out(0.34, 0, 0.2); (a ? [67, 71, 74, 79] : [67, 74]).forEach((n, i) => this.tone(o, 'triangle', hz(n), hz(n), 0.35, 0.5, i * 0.1)); }
  build() { const o = this.out(0.5, 0); for (let i = 0; i < 3; i++) { this.tone(o, 'triangle', 330, 170, 0.06, 0.8, i * 0.15); this.hiss(o, 'bandpass', 2500, 1600, 2, 0.03, 0.7, i * 0.15); } }
  rustle(v, p, a) { const o = this.out(v * 0.3 * a, p); this.hiss(o, 'highpass', 3200, 4600, 0.5, 0.18, 0.5, 0, 0.05); }
  swap() { const o = this.out(0.4, 0); this.hiss(o, 'bandpass', 900, 1900, 1, 0.09, 0.6, 0, 0.02); this.hiss(o, 'bandpass', 2900, 2200, 6, 0.035, 0.9, 0.1); }
  /** A barrel catching: a scratch, then a hiss that climbs. */
  lit(v, p) { const o = this.out(Math.max(v, 0.15) * 0.7, p); this.hiss(o, 'highpass', 1800, 6200, 0.7, 0.62, 0.9, 0, 0.04); this.tone(o, 'triangle', 240, 520, 0.5, 0.35, 0.05, 0.05); }
  /** Rope being drawn tight, and then the knot. */
  lay(v, p, done) { const o = this.out(v * 0.4, p); if (done) { this.tone(o, 'triangle', 300, 420, 0.09, 0.7); this.hiss(o, 'bandpass', 2400, 1500, 3, 0.05, 0.7, 0.02); } else for (let i = 0; i < 4; i++) this.hiss(o, 'bandpass', rnd(900, 1400), 1900, 2, 0.16, 0.5, i * 0.33, 0.05); }
  twang(v, p) { const o = this.out(v * 0.8, p, 0.1); for (const [f, g] of [[196, 0.8], [394, 0.4], [590, 0.2]]) this.tone(o, 'triangle', f * 1.12, f, 0.32, g); this.hiss(o, 'highpass', 2600, 4200, 0.8, 0.05, 0.5); }
  /** 0 the lever and the first roar, 1 one turn of the wheel (`b` is how fast, 0 once it runs), 2 the whistle. */
  /** A dry wheel going round three times, and then a channel's worth of water on its way. */
  sluice(v, p) { const o = this.out(v * 0.8, p, 0.3); for (let i = 0; i < 3; i++) { const t = i * 0.42; this.tone(o, 'triangle', rnd(620, 700), rnd(880, 960), 0.26, 0.13, t, 0.05); this.tone(o, 'sine', 96, 70, 0.12, 0.5, t + 0.3); } this.hiss(o, 'lowpass', 900, 320, 0.6, 2.8, 0.55, 0.7, 0.8); this.hiss(o, 'bandpass', 420, 1300, 1.2, 1.9, 0.22, 1.1, 0.5); }

  engine(v, p, a, b) {
    if (a === 1) { const o = this.out(v * 0.6, p, 0.2), k = 1 + b * 0.4; this.tone(o, 'sine', 92 * k, 44, 0.16, 1); this.hiss(o, 'bandpass', 620 * k, 260, 1, 0.2, 0.55, 0.03, 0.02); this.hiss(o, 'highpass', 2800, 1900, 0.7, 0.12, 0.2, 0.3, 0.03); return; }
    const o = this.out(Math.max(v, 0.16), p, 0.5);
    if (a === 0) { this.hiss(o, 'bandpass', 2600, 1500, 4, 0.05, 0.8); this.hiss(o, 'lowpass', 240, 900, 0.7, 1.7, 1.2, 0.08, 0.5); this.tone(o, 'sawtooth', 46, 74, 1.6, 0.4, 0.1, 0.4); this.tone(o, 'sine', 70, 38, 0.5, 1, 0.1); return; }
    for (const [f, g] of [[587, 0.34], [740, 0.24], [880, 0.2]]) this.tone(o, 'triangle', f * 0.94, f, 1.1, g, 0, 0.09);
    this.hiss(o, 'highpass', 2600, 3400, 0.7, 1.1, 0.35, 0, 0.08);
  }
  drop() { const o = this.out(0.4, 0); this.tone(o, 'sine', 170, 75, 0.1, 0.8); this.hiss(o, 'lowpass', 900, 300, 0.8, 0.08, 0.6); }
  laser(v, p) { const o = this.out(v * 0.3, p); this.tone(o, 'sine', 900, 2100, 0.5, 0.4, 0, 0.1); }

  toss(v, p) { const o = this.out(Math.max(v, 0.2) * 0.5, p); this.hiss(o, 'bandpass', 420, 1500, 1.1, 0.2, 0.9, 0, 0.05); }
  blast(v, p) {
    const o = this.out(Math.max(v, 0.12) * 1.25, p, 0.55), j = rnd(0.92, 1.06);
    this.hiss(o, 'lowpass', 5200 * j, 110, 0.6, 0.75, 1.3); this.tone(o, 'sine', 150 * j, 26, 0.6, 1.5); this.tone(o, 'triangle', 310, 40, 0.12, 0.8); this.hiss(o, 'lowpass', 480, 60, 0.7, 1.5, 0.8, 0.08, 0.05);
    for (let i = 0; i < 6; i++) this.hiss(o, 'bandpass', rnd(900, 3200), 700, 3, 0.04, 0.25, 0.35 + i * rnd(0.05, 0.13));
  }
  /** A music box in a pocket: one note a step, always the same sixteen, and a comb with a tooth missing. */
  tune(v, p, i) {
    const n = [76, 79, 84, 83, 79, 76, 77, 74, 72, 76, 79, 77, 74, 0, 71, 72][i & 15], o = this.out(Math.max(v, 0.2) * 0.42, p, 0.12);
    this.hiss(o, 'bandpass', 4200, 3600, 6, 0.012, 0.35);
    if (n) { this.tone(o, 'sine', hz(n + 12), hz(n + 12), 0.5, 0.6, 0, 0.002); this.tone(o, 'triangle', hz(n + 24) * 1.004, hz(n + 24), 0.22, 0.22, 0, 0.002); }
  }
  /** The grand piano: a note by its number on a keyboard, sour if `b`, or everything at once when it is put down, harder if `b`. */
  piano(v, p, n, b) {
    const o = this.out(v * (n ? 0.5 : b ? 0.8 : 0.4), p, 0.3), key = (k, off, loud, len, at = 0) => { const f = hz(k) * off; this.tone(o, 'triangle', f, f, len, 0.5 * loud, at, 0.004); this.tone(o, 'sine', f * 2.001, f * 2.001, len * 0.6, 0.22 * loud, at, 0.003); this.tone(o, 'sine', f * 3.004, f * 3.004, len * 0.35, 0.1 * loud, at, 0.002); };
    if (n) { key(n, b ? rnd(0.955, 0.985) : 1, 1, 1.1); if (b) { key(n - 1, 1.01, 0.5, 0.5, 0.03); this.hiss(o, 'bandpass', 420, 300, 3, 0.3, 0.5, 0, 0.05); } else key(n - 24, 1, 0.45, 0.9); return; }
    for (const k of b ? [28, 35, 41, 46, 52, 59, 63, 70] : [35, 42, 47, 54]) key(k, rnd(0.985, 1.015), b ? 0.42 : 0.3, b ? 2.2 : 1.1, rnd(0, 0.05));
    if (b) { this.hiss(o, 'lowpass', 900, 120, 0.8, 0.16, 1); this.tone(o, 'sine', 90, 42, 0.16, 0.9); }
  }
  /** Something thin and round that was whole a moment ago. */
  shatter(v, p) {
    const o = this.out(Math.max(v, 0.3) * 0.7, p, 0.1);
    this.hiss(o, 'highpass', 3400, 5600, 0.8, 0.07, 0.8);
    for (let i = 0; i < 7; i++) this.tone(o, 'triangle', rnd(2600, 5600), rnd(2000, 3400), 0.06, 0.26, 0.01 + i * rnd(0.012, 0.035));
  }
  smash(v, p, a) {
    const o = this.out(v * 0.8, p, 0.15);
    for (let i = 0; i < 6; i++) this.tone(o, 'triangle', rnd(2300, 5200), rnd(1800, 3000), 0.05 + i * 0.012, 0.32, i * rnd(0.004, 0.03));
    this.hiss(o, 'highpass', 3000, 5200, 0.8, 0.09, 0.8);
    if (a === 2) { this.hiss(o, 'lowpass', 300, 1500, 0.7, 0.5, 1.1, 0.03, 0.12); this.hiss(o, 'bandpass', 900, 500, 0.6, 2.4, 0.4, 0.3, 0.4); } else this.hiss(o, 'bandpass', 1900, 700, 0.6, 0.9, 0.5, 0.02, 0.08);
  }
  rocket(v, p, fuse) { const o = this.out(Math.max(v, 0.2) * 0.5, p); this.tone(o, 'sine', 2300, 620, fuse, 0.32); this.tone(o, 'triangle', 2340, 640, fuse, 0.1); this.hiss(o, 'bandpass', 3600, 1400, 2, fuse, 0.16); }
  panic(v, p, k) { const f = [980, 860, 760, 300, 260, 200, 1700, 400][k] || 900; for (let i = 0; i < 4; i++) this.squawk(v * 0.4, p, f * (i % 2 ? 1.3 : 1), f * (i % 2 ? 0.9 : 1.35), 0.09, i * 0.11); }
  sneeze(v, p, k) { const f = [600, 640, 520, 260, 210, 160, 1150, 350][k] || 600; this.squawk(v * 0.35, p, f, f * 1.25, 0.12); this.hiss(this.out(v * 0.6, p), 'bandpass', 2600, 1100, 0.9, 0.15, 1, 0.13); }

  /** `low` is 0 at two fifths of the dodo's health and 1 at none. The world closes in by equal steps to an ear, and has closed in at a seventh. Whoever is after the dodo keeps the taps that say where they are. */
  dull(low, ease = 0.35) { const k = Math.min(low * 1.5, 1), t = this.c.currentTime; this.veil.frequency.setTargetAtTime(18000 * 0.05 ** k, t, ease); this.keen.frequency.setTargetAtTime(18000 * 0.4 ** k, t, ease); }

  // ── every frame ──
  tick(events, n, air) {
    if (!this.c) return;
    this.taped = air[12] === 1; this.clear(); this.mind(performance.now() / 1000);
    for (let i = 0; i + 8 < n; i += 9) this.play(...events.subarray(i, i + 9));
    if (air.length < 12) return;
    if (this.c.state !== 'running') { this.tunes.ready(air[13]); return; }
    const t = this.c.currentTime, [surf, wind, storm, birds, home, danger, low, still, sfx, music, amb, cane] = air;
    const ease = (p, v, s = 0.4) => p.setTargetAtTime(v, t, s), room = 1 - (air[18] || 0) * 0.35 * (1 - danger * 0.6); // somebody unseen is about: make way
    ease(this.sfx.gain, sfx * sfx * 1.3, 0.05); ease(this.music.gain, music * music * 1.1 * (0.4 + still * 0.6) * room, 0.25); ease(this.amb.gain, amb * amb * 1.2 * still * room, 0.25);
    this.dull(low);
    ease(this.beds.surf.gain, surf * (0.34 + 0.22 * Math.sin(t * 0.62) * Math.sin(t * 0.17 + 1)), 0.5); ease(this.beds.wind.gain, wind * 0.55); this.rains(air[14] || 0, air[15], storm); this.croaks(t, (air[16] || 0) * still); ease(this.beds.roar.gain, storm * 0.9); ease(this.beds.cane.gain, cane * (0.014 + wind * 0.05));
    // A recording takes the place of the tune made here. The heartbeat of a badly hurt dodo stays, because it is a warning.
    const rush = air[17] || 0; this.tunes.tick(air[13] || 0, rush, air[19] ?? 1); const rec = this.tunes.n > 0, own = rec ? 0 : 1, beat = rec ? air[20] || 0 : danger;
    ease(this.home.gain, home * 0.8 * own, rec ? 0.3 : 0.8); ease(this.field.gain, (1 - home) * (0.55 - danger * 0.2) * own, rec ? 0.4 : 1.2); ease(this.fear.gain, (1 - home) * Math.max(beat, low * 0.7), beat > 0.5 ? 0.3 : 1.8);
    if (birds > 0.05 && t > this.birdAt) { this.birdAt = t + rnd(1.5, 7); this.bird(birds * amb); }
    if (home > 0.5 && !rec) this.sega(t); else this.next = 0;
    if (home < 0.5 && danger < 0.5 && !rec && t > this.pluckAt) { this.pluckAt = t + rnd(3.5, 9) * (1 + danger * 2); const s = [50, 53, 55, 57, 60, 62, 65]; let n = s[Math.floor(rnd(0, 7))]; const k = 1 + Math.floor(rnd(0, 3)); for (let i = 0; i < k; i++) { this.string(this.field, n, 0.5, t + 0.05 + i * rnd(0.24, 0.4)); n = s[Math.max(0, Math.min(6, s.indexOf(n) + Math.round(rnd(-2, 2))))]; } }
    if (home < 0.5 && (beat > 0.02 || low > 0.05)) this.drums(t, low > 0.05 ? 1 : beat, rush); else this.pulseNext = 0;
  }

  /** Out in the open it patters and hisses; under a roof it drums. */
  rains(wet, roof, storm) {
    const t = this.c.currentTime, k = roof ? 0 : 1, set = (b, v) => this.beds[b].gain.setTargetAtTime(v, t, 0.4);
    set('rain', wet * 0.20 * k); set('roof', wet * 0.85 * (1 - k)); set('storm', wet * 0.032 + storm * 0.075);
  }

  /** Five frogs, each with a place and a voice of its own, taking turns once the rain has passed. */
  croaks(t, v) {
    if (v < 0.05) { this.frogAt = t + rnd(0.5, 2); return; }
    if (t < (this.frogAt || 0)) return;
    this.frogs ||= [-0.75, -0.4, 0.15, 0.5, 0.8].map((p, i) => ({ p, f: [74, 96, 61, 118, 84][i], v: rnd(0.5, 1), n: [2, 3, 1, 4, 2][i] }));
    this.frogAt = t + rnd(0.35, 1.8) / v;
    const q = this.frogs[Math.floor(rnd(0, 5))];
    this.frog(v * q.v, q);
  }

  /** A buzz from the throat through two bubbles: low, short and wet, nothing like a clerk. */
  frog(v, q) {
    const c = this.c, g = c.createGain(), s = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); g.gain.value = v * 0.6; if (s.pan) s.pan.value = q.p; g.connect(s); s.connect(this.amb);
    const j = rnd(0.95, 1.05), len = q.n > 2 ? 0.09 : 0.19;
    for (let i = 0; i < q.n; i++) {
      const t = c.currentTime + 0.02 + i * (len + 0.07), o = c.createOscillator(), e = c.createGain(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(q.f * j * 0.85, t); o.frequency.linearRampToValueAtTime(q.f * j * 1.2, t + len);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + len * 0.45); e.gain.linearRampToValueAtTime(0, t + len);
      for (const [f, w] of [[q.f * 7, 1], [q.f * 17, 0.5]]) { const b = c.createBiquadFilter(), m = c.createGain(); b.type = 'bandpass'; b.Q.value = 5; b.frequency.setValueAtTime(f * 0.8, t); b.frequency.linearRampToValueAtTime(f * 1.15, t + len); m.gain.value = w; o.connect(b); b.connect(m); m.connect(e); }
      e.connect(g); o.start(t); o.stop(t + len + 0.02);
    }
  }

  bird(v) {
    const c = this.c, t = c.currentTime, p = rnd(-0.8, 0.8), g = c.createGain(), s = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); g.gain.value = v * rnd(0.03, 0.1); if (s.pan) s.pan.value = p; g.connect(s); s.connect(this.amb);
    const f = rnd(2100, 4200), k = 2 + Math.floor(rnd(0, 5)), gap = rnd(0.07, 0.17), up = Math.random() < 0.5;
    for (let i = 0; i < k; i++) this.tone(g, 'sine', f * (up ? 1 : 1.25) * rnd(0.97, 1.03), f * (up ? 1.3 : 0.95), gap * 0.7, 1, i * gap, 0.012);
  }

  /** The Nest's own tune: a lazy sega in six-eight, shaker, goatskin drum, triangle and a small guitar. */
  sega(t) {
    const len = 60 / 132 / 1.5 * 0.98; // one quaver
    if (!this.next || this.next < t - 1) { this.next = t + 0.1; this.beat = 0; }
    const chords = [[55, 59, 62, 67], [60, 64, 67, 72], [62, 66, 69, 74], [55, 59, 62, 67], [52, 55, 59, 64], [60, 64, 67, 72], [62, 66, 69, 72], [55, 59, 62, 67]];
    const tune = [[74, 0, 71, 74, 0, 76], [79, 0, 0, 76, 0, 0], [78, 0, 76, 74, 0, 69], [71, 0, 0, 0, 0, 0], [71, 0, 74, 76, 0, 74], [72, 0, 0, 76, 74, 72], [74, 0, 72, 69, 0, 66], [67, 0, 0, 0, 0, 0]];
    while (this.next < t + 0.18) {
      const at = this.next - t, s = this.beat % 6, bar = Math.floor(this.beat / 6), ch = chords[bar % 8], turn = Math.floor(bar / 8) % 4, h = this.home;
      this.hiss(h, 'highpass', 5200, 6200, 0.7, s % 3 === 0 ? 0.07 : 0.04, (s % 3 === 0 ? 0.13 : 0.07) * rnd(0.8, 1.1), at, 0.012);
      if (s === 0 || s === 4 || (s === 3 && bar % 2)) { this.tone(h, 'sine', s === 0 ? 120 : 165, s === 0 ? 62 : 95, 0.16, s === 0 ? 0.5 : 0.3, at); this.hiss(h, 'bandpass', 420, 300, 1.5, 0.05, 0.16, at); }
      if (turn > 0 && (s === 2 || s === 5)) this.tone(h, 'sine', 4150, 4130, s === 5 ? 0.35 : 0.06, 0.028, at);
      if (s === 0 || s === 3) this.tone(h, 'triangle', hz(ch[s ? 2 : 0] - 12), hz(ch[s ? 2 : 0] - 12), 0.28, 0.24, at, 0.01);
      if (s === 1 || s === 2 || s === 4 || s === 5) this.string(h, ch[[0, 1, 2, 0, 3, 2][s]], 0.26, this.next);
      const m = tune[bar % 8][s];
      if (m && turn !== 0 && (turn !== 2 || bar % 8 < 6)) this.string(h, m + (turn === 3 && s === 0 ? 12 : 0), 0.42, this.next + rnd(0, 0.012));
      this.next += len * (s % 3 === 0 ? 1.06 : 0.97); this.beat++;
    }
  }

  /** A drum that keeps its nerve. Far off it is one slow knock; the nearer the danger `k`, the quicker it goes and the more joins in. */
  drums(t, k, rush = 0) {
    if (!this.pulseNext || this.pulseNext < t - 1) { this.pulseNext = t + 0.05; this.pulse = 0; }
    while (this.pulseNext < t + 0.18) {
      const at = this.pulseNext - t, s = this.pulse % 12, f = this.fear, more = (from) => Math.min(Math.max((k - from) / 0.2, 0), 1);
      if (s === 0) this.tone(f, 'sine', 82, 40, 0.24, 0.8, at);
      if ((s === 6 || s === 7) && more(0.12)) this.tone(f, 'sine', 95, 40, 0.24, 0.45 * more(0.12), at);
      if ((s === 3 || s === 9 || s === 10) && more(0.3)) { this.tone(f, 'triangle', 190, 105, 0.09, 0.22 * more(0.3), at); this.hiss(f, 'bandpass', 700, 420, 1.4, 0.05, 0.13 * more(0.3), at); }
      if (s % 2 === 0 && more(0.5)) this.hiss(f, 'highpass', 6500, 7000, 0.7, 0.03, 0.05 * more(0.5), at);
      if (s === 0 && this.pulse % 24 === 0 && more(0.5)) this.tone(f, 'sawtooth', hz(26), hz(26), 1.5, 0.12 * more(0.5), at, 0.2);
      this.pulseNext += (0.152 + 0.08 * (1 - Math.min(k / 0.7, 1))) / (1 + rush * 0.35); this.pulse++;
    }
  }
}
