// Does a friend move smoothly on the other's screen? Two players in real time, with the post slow and uneven, one of them darting about.
// It measures what is drawn, not what is true. With a number the first player's connection pretends to be bad as well (web/rough.js).
// node tests/smooth.cjs [1, 2 or 3]    needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs');
const { chromium } = require('playwright');
const rough = +(process.argv[2] || 0);
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  smooth: ${what}  (${more})`); if (!ok) bad++; };

(async () => {
  const wall = new Map(), pages = [];
  const hang = async (page, id) => {
    await page.exposeFunction('wallPut', (note) => { setTimeout(() => { wall.set(id, note); pages.forEach((p) => p.look()); }, 90 + Math.random() * 90); });
    await page.addInitScript(() => { window.claude = { use: async (what) => what === 'room' ? { presence: async (p) => { window.wallPut(JSON.parse(JSON.stringify(p))); }, onPeers: (fn) => { window.wallSee = fn; } } : null }; });
    pages.push({ look: () => page.evaluate((peers) => window.wallSee?.({ peers, left: [] }), [...wall].map(([k, presence]) => ({ peer: k, kind: 'viewer', sameTab: k === id, presence }))).catch(() => {}) });
    wall.set(id, {});
  };
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const make = async (id) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' }), real = ctx.newPage.bind(ctx); ctx.newPage = async () => { const p = await real(); await hang(p, id); return p; }; return open({ browser, ctx }); };
  const one = await make('a'), two = await make('b'), both = [one, two];
  const pass = async (n) => { for (let i = 0; i < n; i += 3) { await Promise.all(both.map((g) => g.step(3))); await nap(50); } };
  const press = async (g, id) => { const c = await g.page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id); await g.click(...c); };
  for (const p of pages) await p.look();
  await pass(12); await press(one, 908); await pass(12); await press(two, 908); await pass(30);
  for (let i = 0; i < rough; i++) await press(one, 1203);
  await pass(rough ? 30 : 0); await press(one, 1200); if (rough) await pass(60);
  // The worst line goes dead for the last 4 of every 18 seconds, counted from when the page opened. This is about the time in between,
  // so it starts at the same point of that turn however long the page took to load.
  if (rough === 3) while (await one.page.evaluate(() => { const at = performance.now() % 18000; return at < 1500 || at > 3000; })) await pass(3);
  // From here each page runs by its own clock.
  const run = (g) => g.page.evaluate(() => { let was = performance.now(); window.seen = []; setInterval(() => { const t = performance.now(), dt = Math.min((t - was) / 1000, 0.1); was = t; dodo.frame(dt, false); const v = dodo.g.floats('mates', 13, 16), h = dodo.g.shared(); if (h && v.n) { const i = (1 - h.home) * 3; window.late = dodo.post.delay(); window.seen.push([dt, v.data[i], v.data[i + 1], v.data[i + 2], h.next[h.home] - h.next[1 - h.home], 0]); } }, 1000 / 60); });
  await run(one); await nap(600); await run(two); // the second machine is slower to begin
  await nap(500);
  for (const g of both) await g.page.mouse.move(900, 300);
  for (let i = 0; i < 14; i++) { const k = i % 2 ? 'a' : 'd', up = i % 3 ? 'w' : 's'; if (i === 4) for (const g of both) await g.page.evaluate(() => { window.seen = []; }); await Promise.all(both.flatMap((g) => [g.page.keyboard.down(k), g.page.keyboard.down(up)])); await nap(600); await Promise.all(both.flatMap((g) => [g.page.keyboard.up(k), g.page.keyboard.up(up)])); }
  for (const [name, g] of [['one', one], ['two', two]]) {
    const s = await g.page.evaluate(() => window.seen), jump = [], turn = [], lead = s.map((q) => q[4]).sort((a, b) => a - b);
    let far = 0;
    for (let i = 2; i < s.length; i++) { const v = (k, j) => (s[j][k] - s[j - 1][k]) / Math.max(s[j][0], 0.008); jump.push(Math.hypot(v(1, i) - v(1, i - 1), v(2, i) - v(2, i - 1))); let a = Math.abs(s[i][3] - s[i - 1][3]); if (a > Math.PI) a = 2 * Math.PI - a; turn.push(a); far += Math.hypot(s[i][1] - s[i - 1][1], s[i][2] - s[i - 1][2]); }
    const at = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)];
    // Before this was put right it was 360 metres a second. Turning right round at a run is about 9.
    const late = await g.page.evaluate(() => window.late);
    check(late > 60 && late < 1500, `machine ${name} knows how late the news is`, `${Math.round(late)} ms`);
    check(at(jump, 0.98) < (rough ? 14 : 9), `on screen ${name} the friend does not jump about`, `98 in 100 pictures change speed by under ${at(jump, 0.98).toFixed(1)} m/s, the worst ${at(jump, 1 - 1e-9).toFixed(1)}`);
    check(at(turn, 0.98) < 0.12, `on screen ${name} it does not twitch`, `98 in 100 turn under ${at(turn, 0.98).toFixed(2)} rad, the worst ${at(turn, 1 - 1e-9).toFixed(2)}`);
    check(far > 10 && Math.abs(lead[lead.length >> 1]) < (rough ? 60 : 25), `machine ${name} is not far ahead or behind`, `moved ${far.toFixed(0)} m, ${lead[lead.length >> 1]} ticks ahead`);
  }
  check(both.every((g) => !g.errors.length), 'no errors', both.flatMap((g) => g.errors).join());
  await browser.close(); console.log(bad ? `smooth: ${bad} FAILED` : 'smooth: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
