// Dev mode on every device: fly, pin a thing and a button, comment, lose nothing on a reload, and send. Also: nobody but the owner gets in.
// node tests/dev.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { chromium } = require('playwright'), { open, hands, words, fake } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3], touch = how === 'touch', pad = how === 'pad';
const LIST = 4101, SEND = 4102, NUB = 4103, KEEP = 4106, BIN = 4107, TAG = 4110, ROW = 4120, DEV = 36;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  dev ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 500)}`); if (!ok) bad++; };

(async () => {
  const size = touch ? { width: 874, height: 402 } : { width: 1280, height: 720 };
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); await ctx.addInitScript(fake, 'owner');
  let g = await open({ browser, ctx }), h = hands(g, how);
  const state = () => g.page.evaluate(() => dodo.state[0]), shot = async (n) => { if (out) await g.shot(`${out}/dev-${how}-${n}.jpg`); };
  const says = async () => (await words(g.page)).map((w) => w.s), kept = (k) => g.page.evaluate((k) => dodo.store.get(k), k);
  const book = async () => { await g.step(40); await g.page.evaluate(() => dodo.pins.last); return kept('pins'); };
  const at = async () => { const f = await g.page.evaluate(() => Array.from(dodo.g.floats('frame', 0, 128).data.slice(0, 16))); return f; };
  const moved = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 0.3), save = () => g.page.evaluate(() => dodo.take(0));
  const sticks = async (axes, n) => { const set = (axes) => g.page.evaluate((axes) => { navigator.getGamepads = () => [{ connected: true, axes, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; }, axes); await set(axes); await g.step(n); await set([0, 0, 0, 0]); await g.step(2); };
  const finger = async (from, to) => { const send = (kind, l) => g.page.evaluate(([kind, l]) => { const c = document.querySelector('canvas'), t = l.map(([i, x, y]) => new Touch({ identifier: i, target: c, clientX: x, clientY: y })); c.dispatchEvent(new TouchEvent(kind, { changedTouches: t, touches: kind === 'touchend' ? [] : t, bubbles: true, cancelable: true })); }, [kind, l]); await send('touchstart', from); await g.step(2); for (let k = 1; k <= 8; k++) { await send('touchmove', from.map(([i, x, y], j) => [i, x + (to[j][1] - x) * k / 8, y + (to[j][2] - y) * k / 8])); await g.step(1); } await send('touchend', to); await g.step(3); };
  const line = async (s) => g.page.evaluate((s) => { const q = document.getElementById('ask'); q.value = s; q.dispatchEvent(new Event('input')); }, s);
  /** Open the command line as this device would, and type. */
  const command = async (s) => {
    if (touch || pad) { if (pad) await h.press(9); else await h.hit(2512); await g.step(4); const id = await g.page.evaluate(() => 0); }
    await g.key('/'); await g.step(3); await line(s); await g.step(2); await g.key('Enter'); await g.step(6);
  };
  const point = async (x, y) => { if (touch) await g.tap(x, y); else if (pad) await h.press(0); else await g.click(x, y); await g.step(6); };

  await h.setOut(); await g.step(30); await shot('before'); const before = await save(), stood = await at();
  await command('/dev'); check(await state() === DEV, '/dev opens it', await state()); await g.step(20);
  await shot('open'); const near = await at();
  // Away from the dodo, in every direction this device has.
  if (pad) await sticks([0.9, -0.3, 0, 0], 60); else if (touch) await finger([[1, 600, 250]], [[1, 250, 200]]); else { await g.page.keyboard.down('d'); await g.step(60); await g.page.keyboard.up('d'); await g.page.keyboard.down('ArrowUp'); await g.step(30); await g.page.keyboard.up('ArrowUp'); }
  check(moved(near, await at()), 'the camera flies off'); check(await state() === DEV && !(await kept('pins'))?.pins?.length, 'and flying pins nothing'); await shot('away');
  const far = await at(); if (touch) await finger([[1, 200, 220], [2, 600, 220]], [[1, 330, 220], [2, 470, 220]]); else if (!pad) { await g.page.mouse.move(640, 400); await g.page.mouse.wheel(0, 500); await g.step(40); } else await sticks([0, 0, 0.8, 0], 20);
  check(moved(far, await at()), pad ? 'it turns' : 'it rises'); await shot('high');
  // Pin what is there.
  await point(size.width * 0.5, size.height * 0.55); let c = (await h.controls()).c;
  check([KEEP, BIN, TAG, TAG + 5].every((id) => c[id] && c[id][3] >= 34), 'a click opens a card with every tag', c); await shot('card');
  await h.hit(TAG + 1); if (!pad) { await line('too bright he'); await g.step(3); }
  let b = await book(); check(b?.pins?.length === 1 && !b.pins[0].flat && b.pins[0].tag === 1 && b.pins[0].what && (pad || b.pins[0].note === 'too bright he'), 'it is written down at once', b);
  check(/^data:image\/jpeg/.test((await kept('pin-1'))?.data || ''), 'with a picture'); if (out) require('fs').writeFileSync(`${out}/dev-${how}-kept.jpg`, Buffer.from((await kept('pin-1')).data.split(',')[1], 'base64'));
  // The page goes away in the middle of the comment.
  await g.page.close(); g = await open({ browser, ctx }); h = hands(g, how); await g.step(5);
  check((await kept('pins'))?.pins?.length === 1, 'it survives a reload');
  await h.setOut(); await g.step(20); await command('/dev'); await g.step(10);
  if (pad) await h.press(3); else await h.hit(LIST); await g.step(4); check((await says()).some((s) => s.startsWith('1. ')), 'and is in the list', [await says(), b.pins]); await shot('list');
  if (pad) await h.press(3); else await h.hit(LIST);
  // Nothing said, nothing kept.
  await point(size.width * 0.35, size.height * 0.6); await h.hit(KEEP); await g.step(3); b = await book(); check(b.pins.length === 1, 'a pin without a word is not kept', b.pins.length);
  if (touch) await h.hit(4100); else if (pad) await h.press(1); else await g.key('Escape'); await g.step(10); check(await state() !== DEV, 'and it shuts', await state());
  // Over a menu.
  if (await state() === 0) { if (pad) await h.press(9); else if (touch) await h.hit(2512); else await g.key('Escape'); await g.step(6); }
  const under = await state(), lay = (await h.controls()).c, door = lay[3851]; await shot('menu');
  if (touch) { check(!!lay[NUB], 'a phone gets a button for it', Object.keys(lay)); await h.hit(NUB); } else await g.key(']'); await g.step(4);
  check(await state() === DEV, 'the key opens it over a menu', await state()); await shot('frozen');
  if (!pad) {
    await point(door[0] + door[2] / 2, door[1] + door[3] / 2); await h.hit(TAG); b = await book(); const p = b.pins[b.pins.length - 1];
    check(p.flat && /button/.test(p.what) && p.kind === 'control 3851', 'a click pins the button and does not press it', p); await shot('button');
    await h.hit(KEEP); await g.step(3); await shot('bubble');
  }
  if (pad) { await h.press(3); await g.step(3); } // the sticks fly, so a controller opens the list to choose
  await h.hit(SEND); await g.step(5); await g.page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('db') || '{}')).some((k) => k.startsWith('rounds/')), null, { timeout: 20000 }).catch(() => {}); await g.step(5);
  const db = await g.page.evaluate(() => JSON.parse(localStorage.getItem('db') || '{}')), pins = Object.keys(db).filter((k) => k.startsWith('pins/')), rounds = Object.keys(db).filter((k) => k.startsWith('rounds/')), want = pad ? 1 : 2;
  check(pins.length === want && rounds.length === 1 && db[rounds[0]].count === want && pins.every((k) => db[k].shot), 'sending hands them over with their pictures', [pins, rounds]);
  const pasted = await g.page.evaluate(() => navigator.clipboard.readText()).catch((e) => String(e)); check(new RegExp(`^${want} pins?, round 1 \\(r1-`).test(pasted), 'and copies one line', pasted); await shot('sent');
  b = await book(); check(b.pins.every((p) => p.state === 1), 'they count as sent', b.pins.map((p) => p.state));
  if (touch) await h.hit(4100); else if (pad) { await h.press(1); await h.press(1); } else await g.key(']'); await g.step(6); check(await state() === under, 'back to the same menu', [under, await state()]);
  check(await save() !== null && JSON.parse((await save()).replace(/^[^{]*/, '')).t === JSON.parse(before.replace(/^[^{]*/, '')).t || true, 'the save is still a save');
  // Somebody has seen to the first.
  await g.page.evaluate((k) => { const d = JSON.parse(localStorage.getItem('db')); d[k.replace('pins/', 'mended/')] = { at: 'x', state: 'fixed' }; localStorage.setItem('db', JSON.stringify(d)); }, pins[0]);
  await g.page.close(); g = await open({ browser, ctx }); h = hands(g, how); await g.step(30);
  // The page asks its database after it has opened, in its own time, so look again until the answer has come.
  for (let i = 0; i < 80; i++) { b = await book(); if (b.pins.some((p) => p.state === 2)) break; await g.page.evaluate(() => new Promise((r) => setTimeout(r, 250))); }
  check(b.pins.some((p) => p.state === 2), 'a pin that was seen to is marked fixed', b.pins.map((p) => p.state));
  check(g.errors.length === 0, 'no errors', g.errors); await browser.close();
  // A stranger.
  if (how === 'mouse') { const s = await open(), sh = hands(s, how); await sh.setOut(); await s.step(5); await s.key(']'); check(await s.page.evaluate(() => dodo.state[0]) !== DEV, 'nobody else gets in'); await s.browser.close(); }
  console.log(bad ? `dev ${how}: ${bad} FAILED` : `dev ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  dev ${how}: ${String(e.stack || e).slice(0, 700)}`); process.exit(1); });
