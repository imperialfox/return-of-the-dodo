// Painting in the builder on every device: a mixture, a path that shows on the ground, plants cleared, wear, the look of a spot, the air, an area described in words, and yours beside a blended one.
// node tests/paint.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright'), { open, hands, words, fake } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const UNDO = 4149, SEND = 4152, DONE = 4153, PAINT = 4198, BLEND = 4199, STROKE = 4174, COPY = 4192, MINE = 4192, MIXED = 4193, KEEP = 4195, WIDE = 4173, DEV = 36, LEAF = 4201, AGAIN = 4205;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  paint ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 600)}`); if (!ok) bad++; };

(async () => {
  const size = touch ? { width: 874, height: 402 } : { width: 1280, height: 720 };
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }); await ctx.addInitScript(fake, 'owner');
  const g = await open({ browser, ctx }), h = hands(g, how, (id) => [4171, 4172, 4173, 4196].includes(id)), { page, step } = g;
  const shot = async (n) => { if (out) await g.shot(`${out}/paint-${how}-${n}.jpg`); }, says = async () => (await words(page)).map((w) => w.s);
  const shed = async () => { await step(45); await page.evaluate(() => dodo.pins.last); return page.evaluate(() => dodo.store.get('drafts')); };
  const list = async (n = 0) => (await shed())?.drafts?.[n]?.changes || [];
  const set = (axes, b) => page.evaluate(([axes, b]) => { navigator.getGamepads = () => [{ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b === i, value: b === i ? 1 : 0 })) }]; }, [axes, b]);
  const finger = (kind, x, y) => page.evaluate(([kind, x, y]) => { const c = document.querySelector('canvas'), t = [new Touch({ identifier: 1, target: c, clientX: x, clientY: y })]; c.dispatchEvent(new TouchEvent(kind, { changedTouches: t, touches: kind === 'touchend' ? [] : t, bubbles: true, cancelable: true })); }, [kind, x, y]);
  const put = async (kind, x, y) => { if (touch) await finger({ down: 'touchstart', move: 'touchmove', up: 'touchend' }[kind], x, y); else if (kind === 'move') await page.mouse.move(x, y); else await page.mouse[kind](); };
  const { width: W, height: H } = size, at = (x, y) => [W * x, H * y];
  /** A stroke through spots of the screen; a controller holds the button and flies, there and back again. */
  const stroke = async (spots, mid) => {
    if (pad) { await set([0, 0, 0, 0], 0); await step(2); await set([0.9, 0, 0, 0], 0); await step(25); if (mid) await shot(mid); await set([0, 0, 0, 0], 0); await step(1); await set([0, 0, 0, 0], -1); await step(3); await set([-0.9, 0, 0, 0], -1); await step(25); await set([0, 0, 0, 0], -1); await step(3); return; }
    let [x, y] = spots[0]; if (!touch) { await page.mouse.move(x, y); await step(1); } await put('down', x, y); await step(1);
    for (const [u, v] of spots.slice(1)) { for (let k = 1; k <= 8; k++) { await put('move', x + (u - x) * k / 8, y + (v - y) * k / 8); await step(1); } [x, y] = [u, v]; }
    if (mid) await shot(mid); await put('up', x, y); await step(4);
  };
  let mine = false; const brushes = async () => { await h.press(2); await step(3); if (!mine) { await h.hit(PAINT); await step(4); mine = true; } };
  /** Take a brush: on a controller the list is opened for it each time. */
  let leaf = 0; const page_of = async (n) => { if (n !== leaf) { await h.hit(LEAF + n); await step(3); leaf = n; } };
  const brush = async (n) => { if (pad) await brushes(); await page_of(n < 8 ? 0 : n < 12 ? 1 : 2); await h.hit(STROKE + n); await step(3); };
  const undo = async () => { if (pad) await h.press(14); else await h.hit(UNDO); await step(3); };
  const ground = () => page.evaluate(() => { const gl = dodo.r.gl, f = gl.createFramebuffer(), b = new Uint8Array(512 * 512 * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dodo.r.lands[0], 0); gl.readPixels(0, 0, 512, 512, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); let s = 0, q = 0; for (let i = 0; i < b.length; i += 4) { s += b[i]; q = (q * 31 + b[i] + b[i + 1] * 7 + b[i + 3] * 13) % 1000000007; } return [s, q]; });

  await h.setOut(); await step(40); const bare = await ground();
  if (pad) await h.press(9); else if (touch) await h.hit(2512); await step(4); await g.key('/'); await step(3);
  await page.evaluate(() => { const q = document.getElementById('ask'); q.value = '/dev build coast'; q.dispatchEvent(new Event('input')); }); await step(2); await g.key('Enter'); await step(25);
  if (pad) await set([0, 0, 0, 0], -1), await step(2); else { if (touch) await h.hit(PAINT); else await g.key('Digit6'); await step(4); }
  await step(60); // every kind weighed

  await brush(0); await shot('panel'); check((await says()).some((s) => /Undergrowth/.test(s)) || pad, 'the brushes', await says());
  const line = [at(0.22, 0.75), at(0.4, 0.85), at(0.6, 0.8)];
  await stroke(line, 'wet'); let s0, c = await list(); check(c.length > (pad ? 1 : 6) && c.every((q) => q.sort === 0 && !q.was) && (pad || new Set(c.map((q) => q.kind)).size > 1), 'a stroke of undergrowth, mixed', [c.length, await says()]); await shot('undergrowth');
  check(new Set(c.map((q) => q.yaw.toFixed(2))).size > c.length * 0.8, 'no two alike'); const n = c.length;
  await stroke(line); c = await list(); check(c.length < n * 1.35, 'and over it again adds next to nothing', [n, c.length]);
  await undo(); if (c.length > n) c = await list(); else { check((await list()).length === 0, 'one stroke is one step', (await list()).length); if (pad) await h.press(15); else await h.hit(4150); await step(3); c = await list(); } check(c.length === n, 'undone to what it was', [n, c.length]);

  await brush(8); await stroke([at(0.25, 0.45), at(0.4, 0.5), at(0.62, 0.6)], 'way'); c = await list(); const way = c.find((q) => q.sort === 4); check(way?.beat.length >= 4, 'a path', [way, await says()]); await shot('path');
  const trod = await ground(); check(trod[0] > bare[0] + 5000, 'which shows on the ground', [bare, trod]);
  await brush(9); await stroke([at(0.3, 0.3), at(0.5, 0.35)]); await shot('worn');
  await brush(10); await stroke(line); const d = await list(); check(d.length < c.length || d.filter((q) => q.gone).length > 0, 'cleared', [c.length, d.length]); await undo();

  if (pad) await brushes(); await page_of(1);
  await h.hit(COPY); await step(3); if (pad) await h.press(0); else { await put(touch ? 'down' : 'move', ...at(0.4, 0.83)); await step(1); if (!touch) await put('down', ...at(0.4, 0.83)); await step(1); await put('up', ...at(0.4, 0.83)); } await step(4);
  check((await says()).some((s) => /look of that spot|Nothing stands/.test(s)), 'the look of a spot', await says()); await shot('like');

  // The air: only looks, and it is one thing in the list.
  await brush(13); await shot('airs'); await stroke([at(0.25, 0.45), at(0.4, 0.5), at(0.62, 0.6)], 'air'); let m = await list(); check(m.filter((q) => q.sort === 5 && q.kind === 1).length === 1, 'cool and misty air', [m.length, await says()]); await shot('misty');
  await undo(); check((await list()).every((q) => q.sort !== 5), 'and gone again');

  // An area in words: what was understood is said, and all of it lands inside the line.
  const before = await list(); if (pad) await brushes(); await page_of(3); await shot('words');
  if (pad) { await h.hit(STROKE); await step(3); } else { await page.evaluate(() => { const q = document.getElementById('ask'); q.value = 'dense palms, two clerks, a crate and a zeppelin'; q.dispatchEvent(new Event('input')); }); await step(4); s0 = await says(); check(s0.some((q) => /^Read as: /.test(q)) && s0.some((q) => /Not known: .*zeppelin/.test(q)), 'what it understood, and what not', s0); }
  const fly = async (x, z, n) => { await set([x, z, 0, 0], 0); await step(n); };
  if (pad) { await set([0, 0, 0, 0], 0); await step(2); await fly(0.9, 0, 30); await fly(0, 0.9, 30); await fly(-0.9, 0, 30); await fly(0, -0.9, 24); await shot('round'); await set([0, 0, 0, 0], 0); await step(1); await set([0, 0, 0, 0], -1); await step(4); }
  else await stroke([at(0.2, 0.35), at(0.6, 0.35), at(0.62, 0.85), at(0.2, 0.85), at(0.2, 0.4)], 'round');
  const told = await says(); m = await list(); check(m.length > before.length + 3 && m.some((q) => q.sort === 0 && !before.some((o) => o.x === q.x && o.z === q.z)) && told.some((q) => /laid out/.test(q)), 'laid out from words', [before.length, m.length, told]); await shot('laid');
  if (!pad) check(m.filter((q) => q.sort === 3).reduce((n, q) => n + q.tier, 0) === 2, 'with its two clerks', m.filter((q) => q.sort === 3));
  if (pad) await brushes(); await h.hit(AGAIN); await step(5); const other = await list(); check(other.length > before.length + 3 && JSON.stringify(other) !== JSON.stringify(m), 'another way', [m.length, other.length, await says()]); await shot('another');
  if (pad) { await h.press(1); await step(3); mine = false; } await undo(); check((await list()).length === before.length, 'one step to take it all back', [before.length, (await list()).length]); if (pad) await brushes(); await page_of(0); leaf = 0;

  if (pad) { await h.press(1); await step(3); await h.press(2); await step(3); await h.hit(BLEND); } else if (touch) await h.hit(BLEND); else await g.key('Digit7'); await step(6); await shot('blend');
  let s = await says(); check(s.includes('Does it belong here?') && s.some((q) => /fits|moved|grow here|left out/.test(q)), 'the check says what it found', s);
  if (s.includes('Blended')) { const b = await shed(); check(b.drafts.length === 2 && /blended/.test(b.drafts[1].name), 'yours beside a blended one', b.drafts.map((q) => [q.name, q.changes.length])); await h.hit(MINE); await step(4); await shot('mine'); await h.hit(MIXED); await step(4); }
  await h.hit(KEEP); await step(4); await shot('kept');
  if (pad) { await h.press(9); } else await h.hit(DONE); await step(20); check(await page.evaluate(() => dodo.state[0]) !== DEV, 'done'); const after = await ground(); check(after[1] === bare[1], 'and the ground is as it was', [bare, after]);
  check(g.errors.length === 0, 'no errors', g.errors); await browser.close();
  console.log(bad ? `paint ${how}: ${bad} FAILED` : `paint ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  paint ${how}: ${String(e.stack || e).slice(0, 900)}`); process.exit(1); });
