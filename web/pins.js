// Keeps the pins of dev mode on this device, each with a picture, and hands them over when the player sends them. What a pin is, and every panel, is in game/app/dev.blood.
// Sent pins go to the page's own database, which only its owner can read or write:
//   pins/<round>-<number>   one pin with its picture, a JPEG as a data address
//   rounds/<round>          how many went, and all of them in words
//   drafts/<round>         a place changed by hand in the builder: the list of changes, and the same in words
//   mended/<round>-<number> written by whoever has seen to a pin: { at, state: 'fixed' }. It then stays out of the picture.
import { COMMIT } from './tape.js';

const WIDE = 960, LIMIT = 230000; // how wide a kept picture is at most, and how long as text: a document may hold 256 KB
const BLANK = { no: 0, tag: 9, note: '', flat: false, what: '', kind: '', place: '', map: 0, x: 0, y: 0, z: 0, sx: 0, sy: 0, wide: 0, tall: 0, hands: '', seed: '', moved: 0, today: 0, hour: 0, build: '', shape: 0, pts: [], state: 0, round: '' };
const picture = (no) => `pin-${no}`, count = (n) => (n === 1 ? '1 pin' : `${n} pins`);

/** A list of changes, small enough for one document however much was painted: [sort, kind, x, z, turn, size, tier, look, gone, [kind, x, z] of what it was or 0, corners]. */
const pack = (all) => { const r = (v) => Math.round(v * 100) / 100; return JSON.stringify(all.map((c) => [c.sort, c.kind, r(c.x), r(c.z), r(c.yaw), r(c.s), c.tier, r(c.v), +c.gone, c.was ? [c.was.kind, r(c.was.x), r(c.was.z)] : 0, c.beat.map(r)])); };

export class Pins {
  constructor(host) { this.host = host; this.db = null; this.last = Promise.resolve(); }

  /** What was kept in earlier visits. Pins from an older version get whatever they lack. */
  async load() {
    const [kept, heat, shed] = await Promise.all(['pins', 'heat', 'drafts'].map((k) => this.host.store.get(k).catch(() => null))), good = Array.isArray(kept?.pins);
    this.book = good ? { next: kept.next || 1, rounds: kept.rounds || 0, pins: kept.pins.map((p) => ({ ...BLANK, ...p })) } : null;
    if (!this.host.give(23, JSON.stringify({ build: COMMIT, book: this.book, heat: Array.isArray(heat?.grounds) ? heat : null }))) console.warn('the pins could not be read');
    // Drafts go by themselves, so that a bad one cannot take the pins with it.
    if (Array.isArray(shed?.drafts) && !this.host.give(26, JSON.stringify(shed))) console.warn('the drafts could not be read');
  }

  /** The page turned out to be its owner's: see what has been fixed since. */
  async open(db) {
    this.db = db;
    const waits = new Map((this.book?.pins || []).filter((p) => p.state === 1).map((p) => [`${p.round}-${p.no}`, p.no]));
    if (!waits.size) return;
    const done = (await db.collection('mended').orderBy('at', 'desc').limit(400).get()).docs.filter((d) => waits.has(d.id) && d.data().state === 'fixed');
    if (done.length) this.tell({ fixed: done.map((d) => waits.get(d.id)) });
  }

  tell(more) { return this.host.give(24, JSON.stringify({ ok: true, say: '', line: '', round: '', sent: [], fixed: [], ...more })); }

  /** Writes follow each other, so that an older list can never land on a newer one. */
  write(key, value) { this.last = this.last.then(() => this.host.store.put(key, value)).catch((e) => { console.warn('pins', e); if (!this.told) { this.told = true; this.tell({ ok: false, say: 'This browser will not keep the pins. Copy them in words before you leave.' }); } }); return this.last; }

  obey({ acts, shot, dropped, book, says, heat, shed, plan, ground }) {
    this.book = book;
    // First of all, while the picture on the glass is still the one that was meant.
    if (acts.includes('shot') && shot) this.shoot(shot);
    for (const no of dropped) this.write(picture(no), null);
    this.write('pins', book);
    // Where trips went, and where the ones on record ended.
    if (heat) this.write('heat', heat);
    if (acts.includes('falls')) this.host.give(25, JSON.stringify({ falls: (this.host.shelf?.trips || []).filter((t) => t.tale && !t.tale.won && Number.isFinite(t.tale.x) && Number.isFinite(t.tale.z)).slice(0, 300).map(({ tale }) => ({ map: tale.map || 0, x: tale.x, z: tale.z, cause: String(tale.cause || '') })) }));
    if (acts.includes('copy')) this.copy(says.join('\n')).then((ok) => this.tell({ ok, say: ok ? `${count(says.length)} copied, in words.` : 'This browser will not let the game copy.' }));
    if (acts.includes('send')) this.send(book, says);
    if (ground?.length) this.reground(ground);
    if (shed) this.write('drafts', shed);
    if (plan && acts.includes('words')) this.copy(`${plan.place}, ${plan.name}\n${plan.words.join('\n')}`).then((ok) => this.tell({ ok, say: ok ? 'Copied, in words.' : 'This browser will not let the game copy.' }));
    if (plan && acts.includes('plan')) this.hand(plan);
  }

  copy(text) { return (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(() => true, () => false); }

  /** Draw once more, because the canvas forgets its picture as soon as the browser has shown it, and keep that smaller. */
  shoot(no) {
    const h = this.host;
    try {
      h.draw(innerWidth, innerHeight, h.state[4]);
      const from = h.canvas, k = Math.min(1, WIDE / from.width), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(from.width * k)); c.height = Math.max(1, Math.round(from.height * k));
      c.getContext('2d').drawImage(from, 0, 0, c.width, c.height);
      let data = ''; for (const q of [0.8, 0.6, 0.4, 0.2]) { data = c.toDataURL('image/jpeg', q); if (data.length < LIMIT) break; }
      this.write(picture(no), { at: new Date().toISOString(), data: data.length < LIMIT ? data : '' });
    } catch (e) { console.warn('no picture of the pin', e); }
  }

  /** Paths of a draft are painted on the ground a part at a time, 32 dots a side, and painted over when the draft is left. */
  reground(parts) {
    const { r, g } = this.host, gl = r.gl, maps = new Set();
    for (const t of parts) {
      const map = t >> 8, land = r.lands[map]; if (!land) continue;
      const px = g.paint(8192 + t); gl.bindTexture(gl.TEXTURE_2D, land); gl.texSubImage2D(gl.TEXTURE_2D, 0, (t & 15) * 32, (t >> 4 & 15) * 32, 32, 32, gl.RGBA, gl.UNSIGNED_BYTE, px); maps.add(land);
    }
    for (const land of maps) { gl.bindTexture(gl.TEXTURE_2D, land); gl.generateMipmap(gl.TEXTURE_2D); }
  }

  /** A draft of the builder goes whole, in one document. */
  async hand(plan) {
    if (!this.db) { this.tell({ ok: false, say: 'It cannot be sent from here. "Copy in words" under Versions works.' }); return; }
    if (this.busy) return;
    this.busy = true;
    const round = `d${plan.no}-${Date.now().toString(36).slice(-4)}`, n = plan.changes.length, line = `Draft of the ${plan.place}, ${n === 1 ? '1 change' : `${n} changes`} (${round})`, copied = this.copy(line);
    try {
      await this.db.doc(`drafts/${round}`).set({ v: 1, at: new Date().toISOString(), round, commit: COMMIT, map: plan.map, place: plan.place, name: plan.name, count: n, changes: pack(plan.changes), words: plan.words.join('\n').slice(0, 60000) });
      this.tell({ say: `Sent. ${await copied ? 'Paste the line I copied to Claude.' : `Tell Claude: ${line}`}`, line, round });
    } catch (e) { console.warn('draft', e); this.tell({ ok: false, say: 'That did not go through. Your draft is safe, so try again.' }); } finally { this.busy = false; }
  }

  async send(book, says) {
    const open = book.pins.filter((p) => p.state === 0), n = book.rounds + 1;
    if (!this.db) { this.tell({ ok: false, say: 'They cannot be sent from here. "Copy in words" works.' }); return; }
    if (this.busy) return;
    this.busy = true;
    // The number is for people. The letters keep two devices, or one that has forgotten, from writing over each other.
    const round = `r${n}-${Date.now().toString(36).slice(-4)}`, line = `${count(open.length)}, round ${n} (${round})`, sent = [];
    // A browser only lets a page copy just after a press, so this cannot wait for the sending.
    const copied = this.copy(line);
    try {
      await this.last;
      const at = new Date().toISOString();
      for (let i = 0; i < open.length; i++) {
        const p = open[i], shot = await this.host.store.get(picture(p.no)).catch(() => null);
        await this.db.doc(`pins/${round}-${p.no}`).set({ v: 1, at, round, pin: { ...p, state: 1, round }, words: says[i] || '', taken: shot?.at || '', shot: shot?.data || '' });
        sent.push(p.no);
      }
      await this.db.doc(`rounds/${round}`).set({ v: 1, at, n, round, commit: COMMIT, count: open.length, pins: sent, words: says.join('\n').slice(0, 200000) });
      this.tell({ say: `Sent ${count(sent.length)}. ${await copied ? 'Paste the line I copied to Claude.' : `Tell Claude: ${line}`}`, line, round, sent });
    } catch (e) {
      console.warn('pins', e);
      // Nothing counts as sent until all of it has gone; a second try makes a round of its own.
      this.tell({ ok: false, say: 'That did not go through. Your pins are safe, so try again.' });
    } finally { this.busy = false; }
  }
}
