// Time spent in Blood per picture (rules, animation, camera, interface), without the graphics card. node tests/speed.cjs
const { open } = require('./driver.cjs');
(async () => {
  const g = await open();
  const r = await g.page.evaluate(async () => {
    const h = dodo.g.h, x = dodo.g.x, out = {}; dodo.frame(1 / 60, false);
    const hit = (id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + 5, d[i + 2] + 5]; };
    const click = (id) => { const p = hit(id); if (!p) throw new Error('no control ' + id); const c = document.getElementById('game'), e = (n, t) => t.dispatchEvent(new MouseEvent(n, { clientX: p[0], clientY: p[1], button: 0, bubbles: true, movementX: 1 })); e('mousemove', window); dodo.frame(.016, false); e('mousedown', c); dodo.frame(.016, false); e('mouseup', window); dodo.frame(.016, false); dodo.frame(.016, false); };
    const time = (name, n) => { const a = []; for (let i = 0; i < n; i++) { const t = performance.now(); dodo.frame(1 / 60, false); dodo.g.picture(); a.push(performance.now() - t); } a.sort((p, q) => p - q); const v = dodo.g.floats('probe', 9, 256).data; out[name] = { screen: dodo.state[0], phase: dodo.state[6], clock: +v[4].toFixed(1), health: v[2], instances: dodo.g.picture().instCount / 20, mid: +a[n >> 1].toFixed(2), worst1in100: +a[Math.floor(n * 0.99)].toFixed(2) }; };
    click(901); time('nest', 300);
    x.dodo_debug_warp(h, -0.6, 3.4, 0, 0); for (let i = 0; i < 10; i++) dodo.frame(.016, false);
    const key = (t) => window.dispatchEvent(new KeyboardEvent(t, { code: 'KeyF' })); key('keydown'); dodo.frame(.016, false); key('keyup'); for (let i = 0; i < 4; i++) dodo.frame(.016, false);
    click(400); click(410); click(800);
    for (const [n, a, b] of [['beach', -37, 43], ['village', 0, 40], ['mill', 28, -34], ['cane', 18, 8]]) { x.dodo_debug_warp(h, a, b, 0, 0); time(n, 300); }
    const heap = x.memory.buffer.byteLength; x.dodo_debug_warp(h, 0, 40, 0, 0); for (let i = 0; i < 3000; i++) dodo.frame(1 / 60, false);
    out.memoryMB = [heap / 1e6, x.memory.buffer.byteLength / 1e6]; return out;
  });
  console.log(JSON.stringify(r, null, 1), g.errors); await g.browser.close();
})().catch((e) => { console.log(String(e.stack || e).slice(0, 500)); process.exit(1); });
