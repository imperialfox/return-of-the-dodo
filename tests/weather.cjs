// The day's weather in the page: the forecast at the hatch is what is outside, each kind draws, and none disturbs a raid.
// node tests/weather.cjs [mouse|touch] [folder for pictures]   needs: scripts/build.sh && node scripts/serve.mjs 8099
const { open } = require('./driver.cjs'), fs = require('fs'), path = require('path');
const how = process.argv[2] || 'mouse', out = process.argv[3] || '/tmp', touch = how === 'touch';
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  weather ${how}: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 200)}`); if (!ok) bad++; };
const sum = (s) => { let h = 0xcbf29ce484222325n; for (const b of Buffer.from(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn; return h; };
const DAYS = [[1, 'fair'], [2, 'showers'], [3, 'mist'], [5, 'wind']];

(async () => {
  const g = await open(touch ? { touch: true, dpr: 2, size: { width: 874, height: 402 } } : {}), { page, step } = g;
  const text = () => page.evaluate(() => dodo.take(0)), give = (t) => page.evaluate((t) => dodo.give(0, t), t), screen = () => page.evaluate(() => dodo.state[0]);
  const at = (id) => page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
  const hit = async (id) => { const p = await at(id); if (p) await (touch ? g.tap(...p) : g.click(...p)); return !!p; };
  const file = (n) => fs.readFileSync(path.join(__dirname, 'data', n), 'utf8').trim();
  // What the ambient sounds are told: rain is the fifteenth number, wind the second.
  const air = () => page.evaluate(() => { const v = dodo.g.floats('air', 8, 64); return Array.from(v.data.slice(0, v.n)); });
  // Mean brightness, and how sharp the far edge of the picture is.
  const look = async (name) => { await g.shot(`${out}/weather_${how}_${name}.jpg`); return page.evaluate(async () => { const i = new Image(); i.src = window.shotData; await i.decode(); const c = new OffscreenCanvas(160, 90).getContext('2d'); c.drawImage(i, 0, 0, 160, 90); const d = c.getImageData(0, 0, 160, 90).data; let s = 0, e = 0; const v = (k) => (d[k * 4] + d[k * 4 + 1] + d[k * 4 + 2]) / 3; for (let k = 0; k < 14400; k++) s += v(k); for (let y = 8; y < 24; y++) for (let x = 30; x < 68; x++) e += Math.abs(v(y * 160 + x) - v(y * 160 + x + 1)); return [s / 14400, e / 608]; }); };
  await step(5); await give(file('save_v1_raid.txt'));
  const raid = await text(), b = raid.slice(raid.indexOf('{')).replace(/"mobs":\[.*\],"caches"/, '"mobs":[],"caches"').replace(/"breed":\d+/g, '"breed":0');
  const seen = {};
  for (const [n, name] of DAYS) {
    const q = b.replace(/"raids":\d+/, `"raids":${n}`);
    check(await give(`DODO 3 ${sum(q)} ${q}`), `a raid with ${name} loads`);
    await step(5); for (let i = 0; i < 6 && await screen() !== 0; i++) { await hit(900) || await hit(600); await step(5); }
    await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -20, 20, 0, 60)); await step(60);
    seen[name] = [await look(name), await air()];
  }
  // How many drops the card is asked for, and what is heard once the shower has gone.
  const drops = () => page.evaluate(() => dodo.g.floats('rain', 14, 12).data[0]);
  const q2 = b.replace(/"raids":\d+/, '"raids":2'); await give(`DODO 3 ${sum(q2)} ${q2}`); await step(5);
  for (let i = 0; i < 6 && await screen() !== 0; i++) { await hit(900) || await hit(600); await step(5); }
  const after = async (t) => { await page.evaluate((t) => dodo.g.x.dodo_debug_warp(dodo.g.h, -20, 20, 0, t), t); await step(4); return [await drops(), (await air())[16]]; };
  const [wet, dried] = [await after(60), await after(140)];
  check(wet[0] > 1000 && dried[0] === 0, 'drops fall in the shower and stop with it', [wet, dried]);
  check(wet[1] === 0 && dried[1] > 0.3, 'frogs wait for the rain to pass', [wet, dried]);
  const { fair, showers, mist, wind } = seen;
  check(showers[1][14] > 0.4 && fair[1][14] === 0, 'rain is heard only in a shower', [showers[1][14], fair[1][14]]);
  check(wind[1][1] > fair[1][1] * 2, 'the wind blows harder on a windy day', [wind[1][1], fair[1][1]]);
  check(showers[0][0] < fair[0][0] * 0.95, 'a shower darkens the island', [showers[0], fair[0]]);
  check(mist[0][1] < fair[0][1] * 0.85, 'mist hides what is far off', [mist[0], fair[0]]);

  // The hatch says it first. Someone with two raids behind them goes up into mist.
  await give(file('save_v2_home.txt')); let h = await text(); h = h.slice(h.indexOf('{')).replace(/"raids":\d+/, '"raids":2');
  check(await give(`DODO 3 ${sum(h)} ${h}`), 'a dodo with two raids behind it loads');
  await step(5); for (let i = 0; i < 6 && await screen() !== 0; i++) { await hit(900) || await hit(600); await step(5); }
  await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -0.6, 3.4, 0, 0)); await step(20);
  if (touch) await hit(2064); else await g.key('f', 6);
  await step(10); check(await screen() === 6, 'the hatch opens', await screen()); await g.shot(`${out}/weather_${how}_hatch.jpg`);
  await hit(410); await step(5); if (await screen() === 11) await hit(800); await step(30); await g.shot(`${out}/weather_${how}_out.jpg`);
  h = JSON.parse((await text()).replace(/^[^{]*/, '')); check(h.pro.raids === 3 && h.raid.length === 1, 'and the third day begins', h.pro.raids);
  check(g.errors.length === 0, 'no page errors', g.errors);
  await g.browser.close(); console.log(bad ? `weather ${how}: ${bad} FAILED` : `weather ${how}: all passed`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  weather ${how}: ${String(e.stack || e).slice(0, 900)}`); process.exit(1); });
