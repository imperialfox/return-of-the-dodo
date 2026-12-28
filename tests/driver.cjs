// Drives the built page in Chromium with its loop stopped, so a slow machine still sees every tick.
// Real keyboard, mouse, touch and storage events go through the browser; only time is stepped by hand.
const { chromium } = require('playwright');
exports.open = async (opts = {}) => {
  // Seed 5 has no animals near (-20, 20), where several suites leave the dodo standing. New loot or breeds change what a seed makes: if idle dodos start dying, pick another.
  const url = opts.url || `http://localhost:8099/dist/index.html?still${opts.opening ? "" : "&brief"}&seed=${opts.seed || process.env.SEED || 5}`;
  const browser = opts.browser || await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = opts.ctx || await browser.newContext({ viewport: opts.size || { width: 1280, height: 720 }, deviceScaleFactor: opts.dpr || 1, hasTouch: !!opts.touch, isMobile: !!opts.touch, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/\/(guns|music)\//.test(m.location().url)) errors.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => document.body.classList.contains('ready') || document.body.classList.contains('failed'), null, { timeout: 90000 });
  if (await page.evaluate(() => document.body.classList.contains('failed'))) throw new Error('page failed: ' + await page.evaluate(() => document.getElementById('why').textContent));
  await page.evaluate(() => { const d = window.dodo; d.realDraw = d.draw; d.draw = () => {}; document.querySelector('#load').remove(); document.querySelector('canvas').style.transition = 'none'; });
  // RATE=120 draws as often as a fast screen does, so most pictures come with no tick before them.
  const fast = Math.max(1, Math.round((process.env.RATE || 60) / 60));
  const step = (n = 1, dt = 1 / 60 / fast) => page.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) window.dodo.frame(dt, false); return window.dodo.state; }, [dt === 1 / 60 / fast ? n * fast : n, dt]);
  const shot = async (path) => { await page.evaluate(() => { const d = window.dodo; d.draw = d.realDraw; d.frame(1 / 60, false); d.r.gl.finish(); window.shotData = document.getElementById('game').toDataURL('image/jpeg', 0.88); d.draw = () => {}; }); require('fs').writeFileSync(path, Buffer.from((await page.evaluate(() => window.shotData)).split(',')[1], 'base64')); };
  const tap = async (x, y) => { await page.touchscreen.tap(x, y); await step(3); };
  const click = async (x, y, button = 'left') => { await page.mouse.move(x, y); await step(1); await page.mouse.down({ button }); await step(1); await page.mouse.up({ button }); await step(2); };
  const key = async (k, n = 2) => { await page.keyboard.down(k); await step(1); await page.keyboard.up(k); await step(n); };
  return { browser, ctx, page, errors, step, shot, tap, click, key };
};
