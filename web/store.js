// Where the game's text is kept. Two save slots are written in turn, so one good copy always survives a write that fails.
// The text itself is made, checked and understood only by the Blood side.
const NAME = 'return-of-the-dodo';
const wrap = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

/** What belongs to somebody's own game. None of it is written while something is only being tried out. */
const OWN = /^(save-|night$|trip|moments$|damaged$)/;

export class Store {
  static async open() {
    const s = new Store();
    try {
      await s.connect();
      s.kind = 'IndexedDB';
    } catch {
      try { localStorage.setItem(NAME, '1'); s.kind = 'localStorage'; } catch { s.kind = 'none'; s.mem = new Map(); }
    }
    return s;
  }

  async connect() {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('text');
    const db = await Promise.race([wrap(r), new Promise((_, no) => setTimeout(() => no(new Error('IndexedDB did not answer')), 3000))]);
    db.onversionchange = () => db.close();
    this.db = db;
  }

  /** Safari drops the connection of a page left in the background. Connect again and repeat, once. */
  async steady(work) {
    try { return await work(); } catch (e) {
      if (e?.name === 'QuotaExceededError') throw e;
      await this.connect();
      return work();
    }
  }

  async get(key) {
    if (this.db) return this.steady(() => wrap(this.db.transaction('text').objectStore('text').get(key)));
    const t = this.mem ? this.mem.get(key) : localStorage.getItem(`${NAME}:${key}`);
    return t ? JSON.parse(t) : undefined;
  }

  async put(key, value) {
    if (this.held && OWN.test(key)) return;
    if (this.db) return this.steady(() => {
      const t = this.db.transaction('text', 'readwrite', { durability: 'strict' });
      t.objectStore('text').put(value, key);
      return new Promise((ok, no) => { t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error); });
    });
    if (this.mem) this.mem.set(key, JSON.stringify(value)); else localStorage.setItem(`${NAME}:${key}`, JSON.stringify(value));
  }

  /** Both slots, newest first. */
  async saves() {
    const all = await Promise.all(['save-a', 'save-b'].map(async (k) => ({ k, v: await this.get(k).catch(() => undefined) })));
    const good = all.filter((s) => s.v && typeof s.v.text === 'string').sort((a, b) => b.v.n - a.v.n);
    this.n = good.length ? good[0].v.n : 0;
    this.slot = good.length ? good[0].k : 'save-b';
    return good.map((s) => ({ slot: s.k, text: s.v.text, at: s.v.at }));
  }

  /** The slot a good save was read from: the next write must not land on it. */
  trust(slot) { this.slot = slot; }

  /** Write to the older slot. Calls that arrive while one is under way collapse into a single later write. */
  save(text) {
    if (this.held) return Promise.resolve();
    this.next = text;
    this.busy ||= (async () => {
      try {
        while (this.next !== null) {
          const t = this.next, slot = this.slot === 'save-a' ? 'save-b' : 'save-a';
          this.next = null;
          await this.put(slot, { n: ++this.n, at: Date.now(), text: t });
          this.slot = slot;
        }
      } finally { this.busy = null; }
    })();
    return this.busy;
  }
}

export async function download(text, name = 'dodo', kind = 'txt') {
  const a = document.createElement('a'), d = new Date();
  a.href = URL.createObjectURL(kind === 'txt' ? new Blob([text], { type: 'text/plain' }) : text);
  a.download = `${name}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.${kind}`;
  // Hosted as a Claude artifact, the frame refuses ordinary downloads and offers its own.
  if (window.claude?.use) {
    const files = await window.claude.use('downloads');
    if (files) { await files.save({ filename: a.download, data: text }).catch(() => {}); return; }
  }
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}

export function pickFile() {
  return new Promise((done) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = '.txt,text/plain'; i.style.display = 'none';
    i.onchange = async () => { const f = i.files[0]; i.remove(); done(f && f.size < 3e7 ? await f.text() : f ? '' : null); };
    i.oncancel = () => { i.remove(); done(null); };
    document.body.append(i); i.click();
  });
}
