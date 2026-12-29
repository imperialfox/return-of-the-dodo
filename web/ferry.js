// Carries a save from one of the player's devices to another, through the page's own database, which only its owner can read or write.
// Every code is one small document there. The panel, and every choice, is in game/app/ferry.blood.
import { squeeze, unsqueeze, COMMIT } from './tape.js';
import { MOVED } from './shelf.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', DAY = 864e5, FRESH = 18e5, KEPT = 5; // how long a code works, how long one is offered unasked, and how many there can be
const HOME = 'home'; // the one document that is no save: where the page can be opened, for the QR code
const code = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (v) => LETTERS[v % 32]).join('');
const ago = (at) => { const m = Math.max(0, Math.round((Date.now() - new Date(at)) / 6e4)); return m < 1 ? 'just now' : m === 1 ? 'a minute ago' : m < 60 ? `${m} minutes ago` : m < 90 ? 'an hour ago' : `${Math.round(m / 60)} hours ago`; };
const kind = () => {
  const a = navigator.userAgent;
  return /iPhone/.test(a) ? 'iPhone' : /iPad/.test(a) || (/Macintosh/.test(a) && navigator.maxTouchPoints > 1) ? 'iPad' : /Macintosh/.test(a) ? 'Mac' : /Android/.test(a) ? 'Android' : /Windows/.test(a) ? 'Windows PC' : 'computer';
};

export class Ferry {
  constructor(host) { this.host = host; this.desk = { device: kind(), code: '', link: '', sent: 0, look: 0 }; this.link = ''; this.turn = 0; }

  /** The page turned out to be its owner's. If another device has just sent something, offer it. */
  async open(db) {
    const get = (k) => this.host.store.get(k).catch(() => null);
    this.me = await get('device');
    if (!this.me) { this.me = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); await this.host.store.put('device', this.me).catch(() => {}); }
    this.seen = (await get('ferried')) || [];
    this.db = db; this.tell();
    const d = (await this.list()).find((q) => q.by !== this.me && !this.seen.includes(q.id) && Date.now() - new Date(q.at) < FRESH);
    if (d && (this.host.state?.[0] ?? 1) === 1) await this.show(d);
  }

  /** What has been sent in the last day, newest first. Older ones are cleared away. */
  async list() {
    const all = (await this.db.collection('ferry').orderBy('at', 'desc').limit(50).get()).docs.map((d) => ({ id: d.id, ...d.data() }));
    this.link = all.find((d) => d.id === HOME)?.link || '';
    const saves = all.filter((d) => d.id !== HOME), good = saves.filter((d, i) => i < KEPT && Date.now() - new Date(d.at) < DAY);
    for (const d of saves) if (!good.includes(d)) this.db.doc(`ferry/${d.id}`).delete().catch(() => {});
    return good;
  }

  tell(more = {}) { Object.assign(this.desk, more); this.host.give(20, JSON.stringify(this.desk)); }

  async show(d) {
    const text = await unsqueeze(d.text);
    this.held = { id: d.id, text };
    return this.host.give(21, JSON.stringify({ from: String(d.from).slice(0, 20), when: ago(d.at), code: d.id, text }));
  }
  /** Not to be offered again by itself. Its code still works. */
  async done(id) { this.seen = [id, ...this.seen].slice(0, 20); await this.host.store.put('ferried', this.seen).catch(() => {}); }

  async obey({ act, code: asked, keep }) {
    const turn = ++this.turn, late = () => turn !== this.turn; // an answer nobody waits for any more
    if (act === 'send') {
      this.tell({ sent: 1, code: '', link: '', look: 0 });
      try {
        const id = code(), text = await squeeze(this.host.take(0));
        await this.list();
        await this.db.doc(`ferry/${id}`).set({ v: 1, at: new Date().toISOString(), by: this.me, from: this.desk.device, commit: COMMIT, text });
        if (!late()) this.tell({ sent: 2, code: id, link: this.link });
      } catch (e) { console.warn('ferry', e); if (!late()) this.tell({ sent: 3 }); }
      return;
    }
    if (act === 'look') { this.tell({ sent: 0, code: '', link: '', look: 0 }); return; }
    if (act === 'leave') { await this.done(asked); return; }
    if (act === 'find' || act === 'newest') {
      this.tell({ look: 1 });
      try {
        const d = (await this.list()).find((q) => (act === 'find' ? q.id === asked : q.by !== this.me));
        if (late()) return;
        this.tell({ look: d ? 0 : 2 });
        if (d) await this.show(d);
      } catch (e) { console.warn('ferry', e); if (!late()) this.tell({ look: 3 }); }
      return;
    }
    if (act === 'take' && this.held?.id === asked) {
      const h = this.host, { text } = this.held;
      // Nothing is replaced before what is here has been written down.
      if (keep && !await h.shelf.putBy(MOVED)) { this.tell({ look: 4 }); return; }
      if (!h.give(0, text)) { h.say(3); return; }
      h.say(keep ? 16 : 2); this.held = null;
      await this.done(asked);
      await h.store.save(h.take(0)).catch(() => h.say(4));
    }
  }
}
