// The wiki: opened, asked, read and closed, by real browser events. Answers are read back from the game.
// node tests/wiki.cjs [mouse|touch|pad] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open, word } = require('./driver.cjs');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', pad = how === 'pad', touch = how === 'touch';
const WIKI = 16, PAUSE = 9, BAG = 2, T_WIKI = 2000 + 8192;
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  wiki ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g;
  const screen = () => page.evaluate(() => dodo.state[0]);
  const controls = () => page.evaluate(() => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data, c = {}; for (let i = 1; i < v.n; i += 5) c[d[i]] = [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2, d[i + 3], d[i + 4]]; return { focus: d[0], c }; });
  const put = (b, axes = [0, 0, 0, 0]) => page.evaluate(([b, axes]) => { navigator.getGamepads = () => [{ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })) }]; }, [b, axes]);
  const press = async (i) => { await put([i]); await step(2); await put([]); await step(3); };
  const steer = async (id) => {
    for (let k = 0; k < 60; k++) {
      const { focus, c } = await controls(), a = c[focus] || [0, 0], b = c[id];
      if (!b) throw new Error(`no control ${id}`);
      if (focus === id) return;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      await press(Math.abs(dy) > 8 ? (dy > 0 ? 13 : 12) : dx > 0 ? 15 : 14);
    }
    throw new Error(`could not steer to ${id}`);
  };
  const hit = async (id) => { if (pad) { await steer(id); await press(0); } else { const p = (await controls()).c[id]; if (!p) throw new Error(`no control ${id}`); if (touch) await g.tap(p[0], p[1]); else await g.click(p[0], p[1]); } await step(3); };
  const shown = () => page.evaluate(() => dodo.take(3).trim().split('\n'));
  const query = () => page.evaluate(() => dodo.take(2));
  const field = () => page.evaluate(() => { const q = document.getElementById('ask'), r = q.getBoundingClientRect(); return { on: getComputedStyle(q).display !== 'none', focus: document.activeElement === q, value: q.value, x: r.x, y: r.y, w: r.width, h: r.height, size: parseFloat(getComputedStyle(q).fontSize) }; });
  const picture = () => page.evaluate(() => { const v = dodo.g.floats('ui', 6, 16384), d = Array.from(v.data.slice(0, v.n)); let s = 0; for (let i = 0; i < d.length; i++) s = (s * 31 + d[i] * 100) % 1e9; return s; });
  const wikiKey = async () => { if (pad) { await put([9]); await step(45); await put([]); await step(3); } else if (touch) await hit(T_WIKI); else await g.key('k', 3); };
  const back = async () => { if (pad) await press(1); else if (touch) await hit(1203); else await g.key('Escape', 3); };
  const shut = async () => { if (pad) await press(1); else if (touch) await hit(1); else await g.key('Escape', 3); };
  // Asking: typing on a keyboard, the phone's own keyboard, or letters picked one by one.
  const ask = async (q) => {
    if (pad) {
      if (!(await controls()).c[1210]) await hit(1201);
      while ((await query()).length) await press(2);
      for (const ch of q) await hit(ch === ' ' ? 1236 : 1210 + ch.charCodeAt(0) - 97);
    } else {
      const f = await field();
      if (touch) { if ((await controls()).c[1202]) { await hit(1202); await page.evaluate(() => 0); } await page.touchscreen.tap(f.x + f.w / 2, f.y + f.h / 2); await step(2); }
      else { await g.click(f.x + 20, f.y + f.h / 2); await page.keyboard.press('Control+a'); await page.keyboard.press('Backspace'); }
      await page.keyboard.type(q);
    }
    await step(3);
  };

  await step(20);
  if (pad) await press(1);
  if (touch) await g.tap(5, 5);
  // From the title.
  await hit(907); check(await screen() === WIKI, 'opens from the title screen', await screen());
  const f0 = await field();
  if (!pad) check(f0.on && f0.size >= 16 && f0.h >= 38 && (touch ? !f0.focus : f0.focus), touch ? 'the text box waits for a tap' : 'the text box is ready to type in', f0);
  else check(!f0.on, 'no text box for a controller', f0);
  await g.shot(`${out}/wiki_list_${how}.jpg`);
  const pages = Object.keys((await controls()).c).filter((i) => i >= 1300 && i < 1400).length;
  check(pages === 17, 'every page is on the list', pages);
  await shut(); check(await screen() === 1, 'and closes back to the title', await screen());

  await hit(901); await step(20);
  for (let i = 0; i < 4 && await screen() !== 0; i++) { if (touch) await hit((await controls()).c[800] ? 800 : 1); else await shut(); }
  check(await screen() === 0, 'in the Nest', await screen());
  if (pad) { await put([9]); await step(3); check(await screen() === PAUSE, 'a press of Menu pauses at once', await screen()); await put([]); await step(20); check(await screen() === PAUSE, 'and stays there', await screen()); await press(1); await step(3); }
  // Outside, with the clock running.
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -0.6, 3.4, 0, 0)); await step(10);
  await wikiKey(); check(await screen() === WIKI, 'its own button opens it', await screen());
  const ticks = await page.evaluate(() => dodo.state[7]); await step(30);
  check(await page.evaluate(() => dodo.state[7]) === ticks, 'the world waits meanwhile');

  await ask('heal'); let got = await shown();
  check(got.includes('Mending') && got.length > 2, 'heal finds mending', got);
  check((await query()).trim() === 'heal', 'the question is what was typed', await query());
  await g.shot(`${out}/wiki_heal_${how}.jpg`);
  // The canvas alone leaves the text box out.
  await page.evaluate(() => { dodo.draw = dodo.realDraw; dodo.frame(1 / 60, false); }); await page.screenshot({ path: `${out}/wiki_page_${how}.png` }); await page.evaluate(() => { dodo.draw = () => {}; });
  await ask('quiet gun'); got = await shown();
  check(got[0] === word('item.corn-cob'), 'quiet gun finds the corn cob first', got);
  await ask('grenad'); got = await shown(); check(got.slice(0, 3).includes(word('item.short-answer')), 'half a word is enough', got);
  await ask('qqzzxx'); got = await shown(); check(got.join('') === '', 'nonsense finds nothing', got);
  await g.shot(`${out}/wiki_none_${how}.jpg`);
  await ask(pad ? 'ciclone' : 'where is the ciclone?'); got = await shown(); check(got.includes('The cyclone'), 'a slip of the finger is forgiven', got);
  await ask('quiet gun');
  if (pad) await press(1);
  if (!pad && !touch) {
    // The keyboard alone: down to the second answer, up again, Enter.
    await g.key('ArrowDown', 2); check((await controls()).focus === 1301, 'arrows choose an answer', (await controls()).focus);
    await g.key('ArrowUp', 2); await g.key('Enter', 3);
  } else { if (touch) { await page.keyboard.press('Enter'); await step(2); check(!(await field()).focus && await screen() === WIKI, 'Enter puts the keyboard away', await field()); } await hit(1300); }
  check((await shown())[0] === 'Guns', 'the answer opens its page', await shown());
  check(!(await field()).on, 'the text box is gone while reading');
  await step(5); await g.shot(`${out}/wiki_page_${how}.jpg`);
  // Up from where the answer was, then down.
  const p0 = await picture();
  if (pad) { await put([], [0, -1, 0, 0]); await step(40); await put([]); await step(40); }
  else if (touch) { await page.evaluate(() => { const c = document.getElementById('game'), t = (type, y) => c.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, changedTouches: [new Touch({ identifier: 7, target: c, clientX: 400, clientY: y })] })); window.drag = t; drag('touchstart', 120); }); await step(2); for (let y = 130; y < 330; y += 20) { await page.evaluate((y) => drag('touchmove', y), y); await step(1); } await page.evaluate(() => drag('touchend', 330)); await step(60); }
  else { await page.mouse.move(640, 400); await page.mouse.wheel(0, -400); await step(20); }
  const p1 = await picture(); check(p0 !== p1 && await screen() === WIKI && (await shown())[0] === 'Guns', 'the page scrolls');
  // All the way down, to the buttons at its foot.
  if (pad) { await put([13]); await step(400); await put([]); await step(60); }
  else if (touch) { for (let k = 0; k < 14; k++) { await page.evaluate(() => drag('touchstart', 350)); await step(1); for (let y = 330; y > 90; y -= 30) { await page.evaluate((y) => drag('touchmove', y), y); await step(1); } await page.evaluate(() => drag('touchend', 90)); await step(30); } await step(120); }
  else { await page.mouse.wheel(0, 9000); await step(20); }
  const foot = await controls(); check(foot.c[1400], 'the foot of the page has buttons to others', Object.keys(foot.c));
  await g.shot(`${out}/wiki_foot_${how}.jpg`);
  if (foot.c[1400]) { await hit(1400); check((await shown())[0] !== 'Guns' && await screen() === WIKI, 'which open them', await shown()); }
  await back(); check((await shown()).includes(word('item.corn-cob')), 'back shows the answers again', await shown());
  if (pad) await press(1);
  await shut(); check(await screen() === 0, 'closes back to play', await screen());

  // Something chosen in the pockets.
  if (pad) await press(8); else if (touch) await hit(2128); else await g.key('Tab', 3);
  check(await screen() === BAG, 'pockets open', await screen());
  if (!pad) {
    const worn = Object.entries((await controls()).c).find(([i]) => +i >= 1200 && +i < 1400); await g.shot(`${out}/wiki_bag_${how}.jpg`);
    if (!touch) { await hit(+worn[0]); await g.key('k', 3); check(await screen() === WIKI && (await shown())[0] === 'Guns', 'opens at the thing chosen', await shown()); await g.key('k', 3); check(await screen() === BAG, 'the same key closes it, back to the pockets', await screen()); }
  }
  if (!pad && !touch) {
    // The key itself must not end up in the text box, held or not.
    await g.key('Tab', 3); await page.keyboard.down('k'); await step(2); await page.keyboard.down('k'); await page.keyboard.down('k'); await step(2); await page.keyboard.up('k'); await step(2);
    check(await screen() === WIKI && (await field()).value === '', 'holding the key does not type it', await field());
    await page.keyboard.type('mk'); await step(3); check(await screen() === WIKI && await query() === 'mk', 'keys with jobs of their own can be typed', await query());
    await g.key('Escape', 3); check(await screen() === 0, 'Escape closes it', await screen());
    await page.keyboard.down('d'); await step(10); await page.keyboard.up('d'); check(await screen() === 0, 'and the keys are the dodo\'s again');
  }
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `wiki ${how}: ${bad} FAILED` : `wiki ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  wiki ${how}: ${String(e.stack || e).slice(0, 500)}`); process.exit(1); });
