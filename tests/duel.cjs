// Is a hit you see a hit? Two players in real time, with the post slow and uneven, one darting about and one shooting at where the screen draws the other. Then the other way round.
// A hit is heard at once (sound 3 or 4). The other dodo's cry (sound 6) comes only when it is certain, so the two are counted against each other.
// node tests/duel.cjs    needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const { chromium } = require('playwright');
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  duel: ${what}  (${more})`); if (!ok) bad++; };

const round = async (browser, first) => {
  const wall = new Map(), pages = [];
  const hang = async (page, id) => {
    await page.exposeFunction('wallPut', (note) => { setTimeout(() => { wall.set(id, note); pages.forEach((p) => p.look()); }, 90 + Math.random() * 90); });
    await page.addInitScript(() => { window.claude = { use: async (what) => what === 'room' ? { presence: async (p) => { window.wallPut(JSON.parse(JSON.stringify(p))); }, onPeers: (fn) => { window.wallSee = fn; } } : null }; });
    pages.push({ look: () => page.evaluate((peers) => window.wallSee?.({ peers, left: [] }), [...wall].map(([k, presence]) => ({ peer: k, kind: 'viewer', sameTab: k === id, presence }))).catch(() => {}) });
    wall.set(id, {});
  };
  const make = async (id) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' }), real = ctx.newPage.bind(ctx); ctx.newPage = async () => { const p = await real(); await hang(p, id); return p; }; return open({ browser, ctx }); };
  const one = await make('a'), two = await make('b'), both = [one, two];
  const pass = async (n) => { for (let i = 0; i < n; i += 3) { await Promise.all(both.map((g) => g.step(3))); await nap(50); } };
  const press = async (g, id) => { const c = await g.page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id); await g.click(...c); };
  for (const p of pages) await p.look();
  // Plenty of rounds, and as hard to put down as a dodo gets.
  for (const g of both) await g.page.evaluate(() => { const was = dodo.g.profile.bind(dodo.g); dodo.g.profile = () => { const p = JSON.parse(was()); p.levels[3] = 2; const it = p.worn[0]; p.worn[0] = { ...it, id: 1, n: 1, cond: 1, load: 14, round: 6 }; p.worn[2] = { ...it, id: 14, n: 1, cond: 1, load: 0, round: 0 }; for (let i = 0; i < 6; i++) p.pack[i] = { ...it, id: 6, n: 30, cond: 1, load: 0, round: 0 }; return JSON.stringify(p); }; });
  await pass(12); await press(one, 908); await pass(12); await press(two, 908); await pass(30); await press(one, 1200); await pass(45);
  // From here each page runs by its own clock, and points its mouse at whatever it draws.
  const run = (g, fires) => g.page.evaluate((fires) => {
    let was = performance.now(), angle = 0, n = 0; window.count = { shown: 0, sure: 0, shots: 0, down: false };
    const canvas = document.getElementById('game'), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const mouse = (type, buttons) => canvas.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0, buttons, clientX: innerWidth / 2 + Math.sin(angle) * 260, clientY: innerHeight / 2 + Math.cos(angle) * 260 }));
    window.timer = setInterval(() => {
      const t = performance.now(), dt = Math.min((t - was) / 1000, 0.1); was = t; n++;
      const h = dodo.g.shared(), v = dodo.g.floats('mates', 13, 16), me = dodo.g.floats('probe', 9, 256).data;
      if (!h || !v.n) return;
      const i = (1 - h.home) * 3, off = wrap(Math.atan2(v.data[i] - me[0], v.data[i + 1] - me[1]) - me[3]);
      angle += off * 0.5;
      const beat = n % 26, on = fires && beat >= 1 && beat < 4;
      mouse('mousemove', on ? 1 : 0); if (fires && beat === 1) mouse('mousedown', 1); if (fires && beat === 4) mouse('mouseup', 0);
      dodo.frame(dt, false);
      const s = dodo.g.floats('noise', 7, 1024); for (let k = 0; k < s.n; k += 9) { const kind = s.data[k]; if (kind === 3 || kind === 4) window.count.shown++; if (kind === 6) window.count.sure++; if (kind === 0) window.count.shots++; }
    }, 1000 / 60);
  }, fires);
  const [gun, prey] = first ? [one, two] : [two, one];
  if (process.env.SAY) console.log(await gun.page.evaluate(() => JSON.stringify([dodo.state, dodo.g.shared(), Array.from(dodo.g.floats('mates', 13, 16).data)])), await prey.page.evaluate(() => JSON.stringify([dodo.state, dodo.g.shared()])));
  await run(gun, true); await run(prey, false);
  // Away from each other first, then to and fro across the line of fire.
  const hold = async (keys, ms) => { for (const k of keys) await prey.page.keyboard.down(k); await nap(ms); for (const k of keys) await prey.page.keyboard.up(k); };
  await hold(['s'], 900);
  for (let i = 0; i < 40; i++) { await hold([i % 2 ? 'a' : 'd'], 450 + (i * 7 % 5) * 60); if (i % 6 === 5) await prey.page.keyboard.press('Space'); if (await prey.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256); return dodo.state[6] !== 1 || v.data[2] < 20; })) break; }
  await nap(1200);
  const n = await gun.page.evaluate(() => window.count);
  for (const g of both) { await g.page.evaluate(() => clearInterval(window.timer)); }
  await gun.shot(`/tmp/duel_${first ? 'a' : 'b'}.jpg`);
  const errors = both.flatMap((g) => g.errors);
  for (const g of both) await g.ctx.close();
  return { ...n, errors };
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const all = [await round(browser, true), await round(browser, false)], sum = (k) => all.reduce((n, q) => n + q[k], 0);
  check(sum('sure') >= 6, 'the shooter hits', `${sum('shots')} shots heard, ${sum('sure')} real hits`);
  check(Math.abs(sum('shown') - sum('sure')) <= Math.max(1, sum('shown') * 0.15), 'what is shown as a hit is one, and is shown once', all.map((q) => `${q.shown} shown, ${q.sure} real`).join('; '));
  check(all.every((q) => !q.errors.length), 'no errors', all.flatMap((q) => q.errors).join());
  await browser.close(); console.log(bad ? `duel: ${bad} FAILED` : 'duel: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
