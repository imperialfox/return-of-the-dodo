// A bad connection on purpose, to find out what co-op does on one before a friend does. 0 is the real thing.
const KINDS = [null, { wait: 150, sway: 60 }, { wait: 180, sway: 250, lose: 0.12 }, { wait: 180, sway: 250, lose: 0.12, every: 18000, cut: 4000 }];

export class Rough {
  kind = 0; due = [0, 0];

  /** Hand something over, late if it must be. `way` is 0 for out and 1 for in; each keeps its order. `sure` is a line that repeats what it loses, so a loss is only a delay. */
  pass(way, sure, give) {
    const k = KINDS[this.kind], now = performance.now();
    if (!k && this.due[way] <= now) return give();
    let at = now;
    if (k) {
      const lost = Math.random() < (k.lose ?? 0);
      if (lost && !sure) return;
      at += k.wait + Math.random() * k.sway + (lost ? 500 : 0);
      const into = k.every ? now % k.every - (k.every - k.cut) : -1;
      if (into > 0) { if (!sure) return; at = Math.max(at, now + k.cut - into); }
    }
    this.due[way] = Math.max(at, this.due[way]);
    setTimeout(give, this.due[way] - now);
  }
}
