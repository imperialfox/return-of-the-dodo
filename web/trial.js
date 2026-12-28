// A rough trial of three cameras. It starts on the island, starts again when a trip ends, and keeps nothing.
const VIEWS = { // turn, tilt, lens, how far back, how much of the new light
  turned: [0.6, 0.86, 3.7, 21, 1],
  today: [0, 0.93, 3.7, 21, 0],
  down: [0.6, 1.5, 3.7, 28, 1],
};
const ORDER = Object.keys(VIEWS), OVER = 12, TITLE = 1, PLAY = 0;

export class Trial {
  constructor(host) {
    this.host = host; this.now = [...VIEWS.turned]; this.name = 'turned'; this.wait = 0;
    this.box = document.getElementById('views');
    // A press here is about the camera, never a shot.
    for (const n of ['mousedown', 'pointerdown', 'touchstart', 'touchend']) this.box.addEventListener(n, (e) => e.stopPropagation());
    this.box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { this.pick(b.dataset.v); b.blur(); } });
    addEventListener('keydown', (e) => { if (e.code === 'KeyB' && !e.repeat && !e.metaKey && !e.ctrlKey) this.pick(ORDER[(ORDER.indexOf(this.name) + 1) % ORDER.length]); });
  }

  pick(name) { this.name = name; for (const b of this.box.children) b.setAttribute('aria-pressed', b.dataset.v === name); }

  async begin() {
    this.start ||= await (await fetch(new URL('trial-start.txt', document.baseURI))).text();
    this.load();
  }

  /** Put the dodo by the village and go straight to walking. */
  load() {
    if (!this.host.give(0, this.start)) throw new Error('The trial could not set out.');
    const g = this.host.g;
    g.guard(() => g.x.dodo_debug_warp(g.h, 3, 41, 0, 20));
    g.guard(() => g.x.dodo_debug_play(g.h));
  }

  tick(dt) {
    const g = this.host.g, to = VIEWS[this.name], k = 1 - Math.exp(-dt * 7);
    this.now = this.now.map((v, i) => (Math.abs(to[i] - v) < 0.0005 ? to[i] : v + (to[i] - v) * k));
    g.guard(() => g.x.dodo_debug_view(g.h, ...this.now));
    const screen = this.host.state?.[0];
    this.box.hidden = screen !== PLAY; // out of the way of the menus
    if (this.start && screen === OVER) { this.wait += dt; if (this.wait > 2.5) { this.wait = 0; this.load(); } } else this.wait = 0;
    // Leaving the trip by the pause menu comes back here too: there is nothing else in the trial.
    if (this.start && screen === TITLE) this.load();
  }
}
