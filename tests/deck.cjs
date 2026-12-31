// The Steam Deck's own screen, 1280 by 800, with its built-in controls as a browser there reports them: the settings it starts with, the names on its buttons,
// asking the wiki, and print big enough to read on every panel. node tests/deck.cjs [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, hands, words } = require('./driver.cjs');
const { chromium } = require('playwright'), out = process.argv[2], LEAST = 9; // pixels a capital letter stands high: Valve's own rule for the Deck
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  deck: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 600)}`); if (!ok) bad++; };
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const fresh = async (view, screen, dpr = 1, ua) => browser.newContext({ viewport: view, screen, deviceScaleFactor: dpr, serviceWorkers: 'block', ...(ua && { userAgent: ua }) });
  // Claude's own bar above the page takes some of the height.
  const VIEW = { width: 1280, height: 744 }, g = await open({ browser, ctx: await fresh(VIEW, { width: 1280, height: 800 }) }), { page, step } = g, h = hands(g, 'pad');
  const settings = () => page.evaluate(() => JSON.parse(dodo.take(1))), screenNo = () => page.evaluate(() => dodo.state[0]);
  await step(3); let s = await settings();
  check(s.quality === 7 && s.print === 1 && [45, 60].includes(s.cap) && s.decked, 'it starts with the settings that suit it', [s.quality, s.print, s.cap, s.decked]);
  const drawn = await page.evaluate(() => { const d = dodo, r = d.r, was = r.draw; let got; r.draw = (p, w, h) => { got = [r.quality, r.scale, w, h]; }; d.realDraw(innerWidth, innerHeight, d.state[4]); r.draw = was; return got; });
  check(drawn[0] === 3 && drawn[1] === 1 && drawn[2] === 1280, 'the world is drawn dot for dot at High', drawn);
  // How high the capitals stand of everything written: seven tenths of the letters' size.
  const small = () => page.evaluate(() => { const v = dodo.g.floats('ui', 6, 65536), d = v.data, n = Math.min(v.n, d.length), T = dodo.g.buf('font', 1, Float32Array).view, key = (u, w) => `${Math.round(u * 4096)},${Math.round(w * 4096)}`, at = new Map(); for (let i = 0; i < 448; i++) if (T[i * 9 + 3] > T[i * 9 + 1]) at.set(key(T[i * 9 + 5], T[i * 9 + 6]), i * 9); let low = 99; for (let q = 0; q + 15 < n; q += 16) if (d[q + 12] === 1) { const t = at.get(key(d[q + 8], d[q + 9])); if (t !== undefined) low = Math.min(low, d[q + 2] / (T[t + 3] - T[t + 1]) * 0.7); } return Math.round(low * 10) / 10; });
  const look = async (name) => {
    await step(2); if (out) await g.shot(`${out}/deck-${name}.jpg`);
    const { c } = await h.controls(), off = Object.entries(c).filter(([, q]) => q[0] < -1 || q[1] < -1 || q[0] + q[2] > VIEW.width + 1 || q[1] + q[3] > VIEW.height + 1), low = await small(), said = (await words(page)).map((w) => w.s);
    check(!off.length, `${name}: nothing off the edge`, off);
    check(low >= LEAST, `${name}: the smallest print can be read`, low);
    const odd = said.filter((t) => /\b(LB|RB|LT|RT|RS)\b/.test(t)); check(!odd.length, `${name}: buttons go by the Deck's names`, odd);
    return said;
  };
  await h.press(1); await look('title');
  await h.setOut(); await step(40); await look('trip');
  await h.press(8); await step(20); check((await look('pockets')).some((t) => /\b(L1|R1|L2)\b/.test(t)), 'the pockets name L1, R1 or L2'); await h.press(1);
  await step(20); if (await screenNo() !== 0) await h.press(1);
  await h.press(9); await step(4); await look('pause');
  await h.hit(601); await step(3); for (let i = 0; i < 6; i++) { await h.hit(4210 + i); await look(`settings ${i + 1}`); }
  await h.hit(706); await step(3); await look('graphics');
  await h.hit(3624); await step(2); s = await settings(); check(s.quality === 1, 'another level can be chosen', s.quality);
  await h.press(1); await step(2); await h.hit(708); await step(3); check((await look('buttons')).some((t) => t === 'L2'), 'the list of buttons says L2'); await h.press(1); await step(2);
  await h.press(1); await step(3); await h.hit(601); await step(1); await h.press(1); await step(3);
  // Nothing needs the Deck's own keyboard: the wiki spells with the controller.
  if (await screenNo() === 0) await h.press(9); await step(3); await h.hit(608); await step(3); check(await screenNo() === 16, 'the wiki opens from the pause panel', await screenNo());
  await h.hit(1201); await step(2); for (const id of [1210, 1212]) await h.hit(id); await step(2);
  { const q = await page.evaluate(() => dodo.take(2)); check(q === 'ac', 'and is asked without a keyboard', q); } await look('wiki');
  // The choice outlives a visit, and is not made again.
  await step(3); await page.waitForTimeout(300); const g2 = await open({ browser, ctx: g.ctx }); await g2.step(3);
  s = await g2.page.evaluate(() => JSON.parse(dodo.take(1))); check(s.quality === 1 && s.decked, 'what the player chose stays chosen', [s.quality, s.decked]);
  check(!g.errors.length && !g2.errors.length, 'no errors', [g.errors, g2.errors]);
  const LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
  for (const [name, size, dpr, ua, want] of [['scaled by 1.25', [1024, 640], 1.25, LINUX, true], ['reported on its side', [800, 1280], 1, LINUX, true], ['in a dock', [1920, 1080], 1, LINUX, false], ['a Mac of the same size', [1280, 800], 1, MAC, false]]) {
    const got = await page.evaluate(([size, dpr, ua]) => { const set = (o, k, v) => Object.defineProperty(o, k, { value: v, configurable: true }); set(screen, 'width', size[0]); set(screen, 'height', size[1]); set(window, 'devicePixelRatio', dpr); set(navigator, 'userAgent', ua); return dodo.onDeck(); }, [size, dpr, ua]);
    check(got === want, `${name}: ${want ? 'a Deck' : 'not a Deck'}`, got);
  }
  await browser.close(); console.log(bad ? `deck: ${bad} FAILED` : 'deck: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  deck: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
