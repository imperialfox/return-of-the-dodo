// Building in dev mode on every device: into a draft, a thing added, chosen, moved, turned, copied, removed and undone, the draft played, and the real game back untouched.
// node tests/build.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright'), { open, hands, words, fake } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const DOOR = 4148, UNDO = 4149, REDO = 4150, PLAY = 4151, SEND = 4152, DONE = 4153, TOOL = 4155, DO = 4160, GROUP = 4173, ROW = 4174, MAKE = 4192, COPY = 4192, DEV = 36;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  build ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 600)}`); if (!ok) bad++; };

(async () => {
  const size = touch ? { width: 874, height: 402 } : { width: 1280, height: 720 };
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }); await ctx.addInitScript(fake, 'owner');
  const g = await open({ browser, ctx }), h = hands(g, how, (id) => [4171, 4172, 4173, 4196].includes(id)), { page, step } = g;
  const state = () => page.evaluate(() => dodo.state[0]), shot = async (n) => { if (out) await g.shot(`${out}/build-${how}-${n}.jpg`); };
  const says = async () => (await words(page)).map((w) => w.s);
  const shed = async () => { await step(45); await page.evaluate(() => dodo.pins.last); return page.evaluate(() => dodo.store.get('drafts')); };
  const list = async () => (await shed())?.drafts?.[0]?.changes || [];
  const set = (axes, b) => page.evaluate(([axes, b]) => { navigator.getGamepads = () => [{ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b === i, value: b === i ? 1 : 0 })) }]; }, [axes, b]);
  const finger = (kind, x, y) => page.evaluate(([kind, x, y]) => { const c = document.querySelector('canvas'), t = [new Touch({ identifier: 1, target: c, clientX: x, clientY: y })]; c.dispatchEvent(new TouchEvent(kind, { changedTouches: t, touches: kind === 'touchend' ? [] : t, bubbles: true, cancelable: true })); }, [kind, x, y]);
  const put = async (kind, x, y) => { if (touch) await finger({ down: 'touchstart', move: 'touchmove', up: 'touchend' }[kind], x, y); else if (kind === 'move') await page.mouse.move(x, y); else await page.mouse[kind](); };
  /** Press on a spot of the screen, or for a controller on whatever is under the cross. */
  const tap = async (x, y) => { if (pad) { await h.press(0); await step(3); return; } if (!touch) { await page.mouse.move(x, y); await step(2); } await put('down', x, y); await step(2); await put('up', x, y); await step(4); };
  const drag = async (x, y, u, v) => { if (!touch) { await page.mouse.move(x, y); await step(2); } await put('down', x, y); await step(2); for (let k = 1; k <= 6; k++) { await put('move', x + (u - x) * k / 6, y + (v - y) * k / 6); await step(1); } if (out) await shot('carry'); await put('up', u, v); await step(5); };
  const { width: W, height: H } = size, cx = W * 0.5, cy = H * 0.55;

  await h.setOut(); await step(40);
  if (pad) await h.press(9); else if (touch) await h.hit(2512); await step(4); await g.key('/'); await step(3);
  await page.evaluate(() => { const q = document.getElementById('ask'); q.value = '/dev build coast'; q.dispatchEvent(new Event('input')); }); await step(2); await g.key('Enter'); await step(25);
  if (pad) await set([0, 0, 0, 0], -1), await step(2);
  check(await state() === DEV && (await says()).some((s) => /Version 1/.test(s)), 'a draft of the coast is open', await says()); await shot('open');

  // From the list: searched by typing, or on a controller by paging.
  if (pad) await h.press(2); else if (touch) await h.hit(TOOL); else await g.key('Digit1'); await step(4);
  if (!pad) { await page.evaluate(() => { const q = document.getElementById('ask'); q.value = 'barrel'; q.dispatchEvent(new Event('input')); }); await step(4); }
  await shot('list'); check((await says()).some((s) => pad ? /palm/i.test(s) : /barrel/i.test(s)), 'the list of things', await says());
  await h.hit(ROW); await step(4); await tap(cx, cy);
  let c = await list(); check(c.length === 1 && c[0].was === null, 'one is put down', c);
  if (pad) await h.press(1); else if (touch) { await h.hit(TOOL); await h.hit(TOOL); } else await g.key('Escape'); await step(4);
  await tap(cx, cy); await shot('chosen'); check((await says()).some((s) => /new$/.test(s)), 'and chosen', await says());

  if (pad) { await h.hit(DO + 6); await step(3); await set([0.8, 0, 0, 0], -1); await step(20); await set([0, 0, 0, 0], -1); await step(3); await shot('carry'); await h.press(0); await step(4); } else await drag(cx, cy, cx - W * 0.12, cy);
  const was = c[0]; c = await list(); check(c.length === 1 && Math.hypot(c[0].x - was.x, c[0].z - was.z) > 1, 'it is moved', [was, c]);
  await h.hit(DO); await step(4); let d = await list(); check(Math.abs(d[0].yaw - c[0].yaw) > 0.1, 'turned', [c, d]);
  await h.hit(DO + 3); await step(4); d = await list(); check(d[0].s > c[0].s * 1.05, 'made bigger', d);
  await h.hit(DO + 4); await step(4); if (pad) { await set([0, 0.8, 0, 0], -1); await step(15); await set([0, 0, 0, 0], -1); await step(2); } await tap(cx, cy + H * 0.15); d = await list(); check(d.length === 2 && d[1].kind === d[0].kind, 'copied', d);
  if (pad) { await h.press(1); await step(3); await h.press(14); } else await h.hit(UNDO); await step(4); d = await list(); check(d.length === 1, 'undone', d);
  if (pad) await h.press(15); else await h.hit(REDO); await step(4); d = await list(); check(d.length === 2, 'and done again', d); await shot('two');

  if (pad) await h.press(13); else if (touch) await h.hit(TOOL + 1); else await g.key('Digit2'); await step(4); await shot('stamps'); await h.hit(ROW); await step(3); await shot('stamp'); await tap(cx, cy + H * 0.05); d = await list(); check(d.length === 9 && d.some((q) => q.sort === 3), 'a checkpoint with its staff', d.length);
  if (pad) await h.press(1); else if (touch) { await h.hit(TOOL); await h.hit(TOOL); } else await g.key('Escape'); await step(3); await shot('stamped');

  if (pad) await h.press(3); else if (touch) await h.hit(TOOL + 2); else await g.key('Digit3'); await step(4); await shot('versions'); check((await says()).some((s) => /9 changes/.test(s)), 'the versions of this place', await says());
  await h.hit(COPY); await step(4); let s = await shed(); check(s.drafts.length === 2 && s.drafts[1].changes.length === 9, 'one more, the same', s?.drafts?.map((q) => [q.name, q.changes.length]));
  if (pad) await h.press(1); else if (touch) await h.hit(TOOL + 2); else await g.key('Escape'); await step(3);

  if (!pad) { // Somebody with a beat.
    if (touch) await h.hit(TOOL); else await g.key('Digit1'); await step(4); await page.evaluate(() => { const q = document.getElementById('ask'); q.value = 'auditor'; q.dispatchEvent(new Event('input')); }); await step(4); await h.hit(ROW); await step(4); await tap(W * 0.32, H * 0.85);
    if (touch) { await h.hit(TOOL); await h.hit(TOOL); } else await g.key('Escape'); await step(4); await tap(W * 0.32, H * 0.85); await shot('staff'); await h.hit(DO + 7); await step(3); await tap(W * 0.5, H * 0.85); await tap(W * 0.5, H * 0.7); await h.hit(DO + 7); await step(3); await shot('beat');
    s = await shed(); const who = s.drafts[1].changes[9]; check(who?.sort === 3 && who.beat.length === 4, 'somebody walks a beat', who);
    if (!touch) await g.key('Escape'); await step(3);
  }
  if (pad) { await h.press(9); await step(1); }
  if (pad) { check(await state() !== DEV, 'the start button leaves', await state()); await h.press(9); await step(3); await g.key('/'); await step(3); await page.evaluate(() => { const q = document.getElementById('ask'); q.value = '/dev build coast'; q.dispatchEvent(new Event('input')); }); await step(2); await g.key('Enter'); await step(20); await set([0, 0, 0, 0], -1); await step(2); }
  if (pad) { await h.press(3); await step(3); } await h.hit(SEND); await step(6); await page.waitForTimeout(100); await step(4); const sent = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('db') || '{}')).filter((k) => k.startsWith('drafts/'))); check(sent.length === 1 || (await says()).some((q) => /^Sent/.test(q)), 'sent', [sent, await says()]);
  if (pad) { await h.press(1); await step(3); await h.press(12); } else await h.hit(PLAY); await step(30); check(await state() === 0 || (await says()).some((q) => /Trying/.test(q)), 'the draft is played', [await state(), await says()]); await shot('play');
  if (touch) { await h.hit(2512); await step(4); await shot('paused'); await h.hit(607); } else await page.keyboard.press(']'); await step(20);
  if (await state() === DEV) { await h.hit(DONE); await step(20); }
  // The way somebody at a keyboard goes, with every key really pressed: type, draw, fly, play, come back, take back. The text box must not swallow it.
  if (how === 'mouse') {
    const key = async (k, n = 4) => { await page.keyboard.press(k); await step(n); }, typed = () => page.evaluate(() => document.getElementById('ask').value), playing = async () => await state() === 0, held = async () => Number(((await says()).find((q) => /^Send( \d+)?$/.test(q)) || '').slice(5));
    if (await state() !== DEV) { await key('/'); await page.keyboard.type('dev build coast'); await step(3); await key('Enter', 25); }
    await key('3'); await key('1'); check((await says()).includes('Everything'), 'a number changes tools with the versions open', await says()); await key('Escape');
    const had = await held();
    await key('6'); await h.hit(4204); await step(3); await page.keyboard.type('three crates'); await step(3);
    const [W, H] = [size.width, size.height]; await page.mouse.move(W * 0.25, H * 0.35); await step(1); await page.mouse.down(); await step(1);
    for (const [x, y] of [[0.6, 0.35], [0.6, 0.8], [0.25, 0.8], [0.25, 0.4]]) { await page.mouse.move(W * x, H * y, { steps: 6 }); await step(2); } await page.mouse.up(); await step(4);
    const now = await held(); check(now > had, 'laid out from typed words', [had, now, await says()]);
    await page.keyboard.down('d'); await step(8); await page.keyboard.up('d'); await step(2); check(await typed() === 'three crates', 'flying types nothing', await typed());
    await key('Meta+z'); check(await held() === had, 'Cmd and Z takes it back', await held()); await key('Meta+Shift+z'); check(await held() === now, 'and with Shift it is there again', await held());
    await key('p', 25); check(await playing(), 'P plays', await state()); await key('p', 15); check(await state() === DEV, 'and P comes back', await state());
  }
  check(g.errors.length === 0, 'no errors', g.errors); await browser.close();
  console.log(bad ? `build ${how}: ${bad} FAILED` : `build ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  build ${how}: ${String(e.stack || e).slice(0, 900)}`); process.exit(1); });
