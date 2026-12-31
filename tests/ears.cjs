// Where a sound seems to come from: rendered through the game's own speakers without playing it, then measured in each ear.
// node tests/ears.cjs [folder]   needs: scripts/build.sh && node scripts/serve.mjs 8099. With a folder it also writes listen.wav, to hear on headphones.
const { open } = require('./driver.cjs');
const fs = require('fs'), out = process.argv[2];
let bad = 0;
const check = (ok, name, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  ears: ${name}${ok ? '' : '  got ' + JSON.stringify(more).slice(0, 300)}`); if (!ok) bad++; };

(async () => {
  const g = await open(), { page } = g;
  await page.evaluate(async () => {
    const { Sound } = await import(new URL('audio.js', document.baseURI)), R = 48000;
    /** Render `sec` seconds of cues, [when, ...cue]. Chance is dealt from the same pack each time, so that two renders differ only in what was asked. */
    window.render = async (sec, cues) => {
      const was = window.AudioContext, dice = Math.random; let q = 7; Math.random = () => (q = (q * 48271) % 2147483647) / 2147483647;
      const c = new OfflineAudioContext(2, sec * R, R); window.AudioContext = function () { return c; };
      const s = new Sound(); if (window.low) { s.dull(window.low, 0.0001); } window.AudioContext = was; Object.defineProperty(c, 'state', { value: 'running', configurable: true });
      const by = new Map(); for (const [t, ...cue] of cues) { const k = Math.round(t * R / 128) * 128 / R; by.set(k, [...(by.get(k) || []), cue]); }
      for (const [t, list] of by) { const go = () => { q = 99 + Math.round(t * 50) * 7; for (const k of list) s.play(...k); }; if (t === 0) go(); else c.suspend(t).then(() => { delete c.state; Object.defineProperty(c, 'state', { value: 'running', configurable: true }); go(); delete c.state; c.resume(); }); }
      delete c.state; const b = await c.startRendering(); Math.random = dice; return [b.getChannelData(0), b.getChannelData(1)];
    };
    const sum = (d, a = 0, b = d.length) => { let e = 0; for (let i = a; i < b; i++) e += d[i] * d[i]; return e; };
    /** Loudness of each ear, how late the right ear is in ms, the share of it above about 2 kHz, and the share that comes after 0.2 s. */
    window.measure = async (...cue) => {
      const [l, r] = await render(1.6, [[0, ...cue]]), M = 40; let best = -1e9, lag = 0;
      for (let k = -M; k <= M; k++) { let e = 0; for (let i = M; i < 9600; i++) e += l[i] * r[i + k]; if (e > best) { best = e; lag = k; } }
      let hi = 0; const y = [0, 0, 0]; for (let i = 1; i < l.length; i++) { let x = l[i] + r[i]; for (let k = 0; k < 3; k++) { y[k] += 0.14 * (x - y[k]); x -= y[k]; } hi += x * x; }
      const all = sum(l) + sum(r), t = 9600; return { l: Math.sqrt(sum(l)), r: Math.sqrt(sum(r)), all: Math.sqrt(all), lag: lag / R * 1000, hi: hi / (all * 2), tail: (sum(l, t) + sum(r, t)) / all };
    };
    /** How loud a cue is to an ear, which hears little of the lowest tones, where the middle of it lies in octaves, and how long it lasts. */
    window.voice = async (...cue) => {
      const [d] = await render(0.8, [[0, ...cue]]), n = 8192; let all = 0, mid = 0, top = 0, end = 0;
      for (let k = 4; k < 2000; k += 2) {
        let re = 0, im = 0; const w = 2 * Math.PI * k / n, f = k * 48000 / n, q = f * f; for (let i = 0; i < n; i++) { re += d[i] * Math.cos(w * i); im += d[i] * Math.sin(w * i); }
        const a = 1.26 * 12194 ** 2 * q * q / ((q + 424) * Math.sqrt((q + 11599) * (q + 544496)) * (q + 12194 ** 2)), p = (re * re + im * im) * a * a; all += p; mid += p * Math.log2(f);
      }
      for (const v of d) top = Math.max(top, Math.abs(v)); for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > top * 0.1) end = i;
      return { loud: Math.sqrt(all), oct: mid / all, ms: end / 48 };
    };
  });
  // kind, gain, pan, two details, behind, dull, far, place
  const m = (...cue) => page.evaluate((c) => measure(...c), cue), step = (pan, back, dull = 0, far = 0, place = 0, a = 11) => m(7, 0.6, pan, a, 0.65, back, dull, far, place);
  const [right, left, front, behind, wall, corner, off, house, hall] = [await step(1, 0), await step(-1, 0), await step(0, -1), await step(0, 1), await step(1, 0, 1), await step(1, 0, 0.3), await step(1, 0, 0, 0.8), await step(1, 0, 0, 0, 1), await step(1, 0, 0, 0, 2)];
  check(right.r > right.l * 2.5 && left.l > left.r * 2.5, 'a step to the side is much louder in that ear', { right, left });
  check(right.lag < -0.3 && left.lag > 0.3 && Math.abs(front.lag) < 0.05, 'and reaches it first', [right.lag, left.lag, front.lag]);
  check(front.hi > behind.hi * 1.5, 'up the screen is brighter than down the screen', [front.hi, behind.hi]);
  check(behind.all > front.all * 0.45, 'but what is behind can still be heard', [front.all, behind.all]);
  check(wall.hi < right.hi * 0.4 && corner.hi > wall.hi * 1.3 && corner.hi < right.hi * 0.95, 'a wall dulls it, and a corner less so', [right.hi, corner.hi, wall.hi]);
  check(off.hi < right.hi * 0.85, 'far off is duller than near', [right.hi, off.hi]);
  check(hall.tail > house.tail * 2 && house.all > right.all * 0.8 && hall.all < right.all * 1.8, 'a hall rings longer than a room, and neither is much louder than the open', [right, house, hall]);
  // The dodo's own feet: every ground has a voice of its own, and those that carry further are louder. The numbers are TREAD in game/sim/sneak.blood.
  const under = {}; for (const [n, a, carry] of [['earth', 1, 1], ['sand', 2, 0.75], ['stone', 3, 1.2], ['planks', 6, 1.35], ['moss', 8, 0.5], ['mud', 9, 1.15]]) under[n] = await page.evaluate(([a, b]) => voice(7, 0.6, 0, a, b), [a, 11 * carry / 12]);
  const apart = []; for (const [i, p] of Object.keys(under).entries()) for (const q of Object.keys(under).slice(i + 1)) { const x = under[p], y = under[q]; if (Math.abs(x.oct - y.oct) < 0.6 && Math.max(x.ms / y.ms, y.ms / x.ms) < 1.8 && Math.max(x.loud / y.loud, y.loud / x.loud) < 4) apart.push([p, q, x, y]); }
  check(!apart.length, 'no two grounds sound alike underfoot', apart);
  check(under.moss.loud < under.sand.loud && under.sand.loud < under.stone.loud && under.earth.loud < under.stone.loud && under.earth.loud < under.mud.loud && under.earth.loud < under.planks.loud, 'and those that carry further are louder', under);
  // Badly hurt: the dodo's own steps and shots go dull, and the tap in a clerk's tread, which says where they are, does not.
  const hurt = await page.evaluate(async () => { const o = []; for (const low of [0, 0.3, 1]) { window.low = low; o.push([await measure(7, 0.6, 0, 3, 0.9), await measure(7, 0.6, 0.8, 11, 0.65, 0, 0, 0, 0), await measure(0, 1, 0, 1, 0)].map((q) => q.hi * q.all)); } window.low = 0; return o; });
  check(hurt[2][0] < hurt[0][0] * 0.3 && hurt[2][2] < hurt[0][2] * 0.3 && hurt[1][2] < hurt[0][2] * 0.95, 'badly hurt, the world goes dull', hurt);
  check(hurt[2][1] > hurt[0][1] * 0.7, 'but whoever is after the dodo stays clear', hurt);
  const breath = await page.evaluate(async () => { const o = []; for (const a of [0, 1, 4, 5]) o.push(await voice(74, 1, 0, a, 0.62)); return o; });
  check(breath[3].oct < breath[1].oct - 0.5 && breath[3].ms > breath[1].ms * 1.8 && breath[3].loud > breath[1].loud * 0.7 && breath[3].loud < breath[1].loud * 4, 'a hurt breath is deeper and longer than panting', breath);
  // A round that just missed drags a whoosh after it: deeper and longer than its whine, and never the climbing rush of a perfect roll.
  const [miss, graze, roll] = await page.evaluate(async () => { const o = []; for (const q of [[77, 1, 0, 1], [77, 0.6, 0, 0], [66, 1, 0]]) o.push(await voice(...q)); return o; });
  if (process.env.SAY) console.log(JSON.stringify({ miss, graze, roll }));
  check(miss.ms > 180 && miss.oct < roll.oct - 0.5, 'a near miss ends in a whoosh, deeper than the rush of a perfect roll', { miss, roll });
  check(miss.loud > graze.loud * 1.3 && miss.loud < roll.loud * 2, 'louder the closer it came, and not too loud', { miss, graze, roll });
  // Every kind of the staff can be told from the others by its feet.
  const feet = []; for (const k of [0, 2, 3, 4, 6]) feet.push((await step(0, -0.5, 0, 0, 0, 11 + k * 10)));
  // A hundred steps at once: the loudest are heard, and the rest are not made. One pair of feet, or a dodo's own, is never left out.
  const trod = await page.evaluate(async () => { const { Sound } = await import(new URL('audio.js', document.baseURI)), s = new Sound(), out = (list) => { s.din = []; let n = 0; s.step = () => { n++; }; for (const [v, a] of list) s.play(7, v, 0.5, a, 0.65, 0.2, 0, 0.1, 0); return n; }; return [out(Array.from({ length: 100 }, () => [0.3, 11])), out([...Array.from({ length: 100 }, () => [0.1, 11]), [0.9, 11]]), out(Array.from({ length: 6 }, () => [0.3, 11])), out(Array.from({ length: 40 }, () => [0.3, 1]))]; });
  check(trod.join() === '12,13,6,40', 'in a big crowd only the loudest steps are made', trod);
  // A horde shift used to leave every finished sound on the bus: after half a minute sound was made slower than it is played, and the game fell silent.
  const din = await page.evaluate(async () => {
    const { Sound } = await import(new URL('audio.js', document.baseURI)), s = new Sound(), c = s.c, air = new Float32Array(21), nap = (ms) => new Promise((r) => setTimeout(r, ms)); air[8] = 1; air[7] = 1;
    // Sixty of the staff shout, shoot, walk and get hurt sixty times a second, while the dodo fires ten times a second.
    const calls = []; for (let i = 0; i < 60; i++) calls.push([[0, 3, 7, 13, 14, 63][i % 6], 0.2 + i / 100, 0.6, i % 6 === 0 || i % 6 === 2 ? 11 : 0, 1, 0.2, 0, 0.3, 2]);
    calls.push([0, 1, 0, 1, 0, 0, 0, 0, 2]); const buf = new Float32Array(calls.flat());
    let own = 0, shots = 0, most = 0; const shot = s.shot; s.shot = function (v, p, a, b) { if (a < 10) own++; return shot.call(this, v, p, a, b); };
    await nap(300); const t0 = performance.now(), c0 = c.currentTime; let n = 0;
    while (performance.now() - t0 < 6000) { const fire = n++ % 6 === 0; if (fire) shots++; s.tick(buf, buf.length - (fire ? 0 : 9), air); most = Math.max(most, s.alive.length); await nap(16); }
    const late = (performance.now() - t0) / 1000 - (c.currentTime - c0); await nap(3000); s.tick(buf, 0, air); const left = s.alive.length;
    // Stopped from outside, it starts again by itself.
    await c.suspend(); s.tick(buf, 0, air); const off = s.trouble; await nap(1100); s.tick(buf, 0, air); await nap(300); const back = c.state; s.tick(buf, 0, air); const well = s.trouble; await c.close();
    return { shots, own, most, late, left, off, back, well };
  });
  if (process.env.SAY) console.log(JSON.stringify(din));
  check(din.late < 1, 'sound keeps time through the din of a horde', din);
  check(din.own === din.shots, 'and every shot of the dodo is in it', din);
  check(din.most < 130 && din.left === 0, 'a finished sound is cleared away', din);
  check(din.off === 'off' && din.back === 'running' && din.well === '', 'sound that was stopped from outside comes back by itself', din);
  check(feet[2].hi < feet[0].hi && feet[4].hi > feet[0].hi && feet[2].all > feet[4].all, 'a boar treads low and heavy, a Tracker high and light', feet.map((f) => [f.all, f.hi]));
  for (const k of [0, 1, 2, 3, 4, 5, 7, 8]) for (const y of [0, 1, 2]) { const q = await m(63, 0.5, 0.5, k, y, 0, 0, 0.2, 0); if (!(q.all > (y === 2 ? 0.05 : 0.5))) check(false, `kind ${k} murmurs ${y}`, q); } // 2 is the squeak of somebody shoved: a tenth of a second, so less of it in all
  // Shots keep the loudness they had. The one in the dodo's own hand is untouched; one from the side is as loud as before all this, both ears together.
  if (process.env.SAY) console.log(JSON.stringify({ right, front, behind, wall, corner, off, house, hall, feet }));
  const own = await m(0, 1, 0, 1, 0, 0, 0, 0, 0), plain = await m(0, 1, 0, 1, 0);
  check(Math.abs(own.all / plain.all - 1) < 0.01, 'the dodo\'s own shot is as loud as ever', [own.all, plain.all]);
  const side = await m(0, 0.4, 0.8, 11, 0.4, 0.1, 0, 0, 0), before = await m(0, 0.4, 0.8, 11, 0.4);
  check(side.all / before.all > 0.75 && side.all / before.all < 1.25, 'and one from the side as loud as before', [side.all, before.all]);
  const inHall = await m(0, 1, 0, 1, 2, 0, 0, 0, 2), inRoom = await m(0, 1, 0, 1, 2, 0, 0, 0, 1);
  check(inHall.all < inRoom.all * 1.35, 'a hall does not make a shot much louder than a room', [inHall.all, inRoom.all]);

  // Wood that gives way is heard through the shot that did it, from seven metres off, and more so each time.
  const wood = await page.evaluate(async () => {
    const loud = async (more) => { const [l, r] = await render(1.6, [[0, 0, 1, 0, 4, 0, 0, 0, 0, 0], ...more]); return [[3360, 14400], [19200, 43200]].map(([a, b]) => { let e = 0; for (let i = a; i < b; i++) e += l[i] ** 2 + r[i] ** 2; return Math.sqrt(e); }); };
    const all = [await loud([])]; for (const what of [0, 1, 2, 3]) for (const b of [1, 2, 3]) all.push(await loud([[0, 75, b === 3 ? 0.72 : 0.63, 0.3, what, b, -0.5, 0, 0.18, 0]])); return all;
  }), [alone, ...broken] = wood;
  if (process.env.SAY) console.log(JSON.stringify(wood));
  check(broken.every(([near]) => near > alone[0] * 1.3), 'wood cracks louder than the end of the shot that cracked it', wood);
  check(broken.every(([, late], i) => i % 3 !== 2 || late > alone[1] * 2.5 && late > broken[i - 2][1] * 2.5), 'and when it comes down the planks go on landing', wood);

  // In the game itself: the numbers arrive nine at a time, and every one of them is a sound the page knows.
  await page.evaluate(() => { const s = dodo.sound; window.cues = []; s.play = (...a) => window.cues.push(a.length === 9 && a.every(Number.isFinite)); });
  const hit = async (id) => { const p = await page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id); if (!p) throw new Error(`no control ${id}`); await g.click(...p); await g.step(4); };
  await g.step(5); await hit(901); await page.evaluate(() => dodo.g.x.dodo_debug_warp(dodo.g.h, -0.6, 3.4, 0, 0)); await g.step(20); await g.key('f', 6); await hit(410); await page.keyboard.down('w'); await g.step(120); await page.keyboard.up('w');
  const cues = await page.evaluate(() => window.cues); check(cues.length > 0 && cues.every(Boolean), 'the game sends whole cues', cues.length);
  check(!g.errors.length, 'no page errors', g.errors);

  if (out) {
    const n = await page.evaluate(async () => {
      // One clerk: once round the dodo, then off behind a wall and back; a boar passing; steps and a shot in a room, then in the mill; and two murmurs.
      const c = []; let t = 0.3;
      for (let i = 0; i <= 26; i++) { const a = -Math.PI / 2 + i / 26 * Math.PI * 2; c.push([t, 7, 0.55, Math.cos(a), 11, 0.65, Math.sin(a), 0, 0.1, 0]); t += 0.3; }
      t += 0.7; for (let i = 0; i < 12; i++) { const w = i > 2 && i < 9 ? 1 : 0; c.push([t, 7, 0.55 * (1 - 0.45 * w), 0.8, 11, 0.65, -0.3, w, 0.15, 0]); t += 0.3; }
      t += 0.7; for (let i = 0; i < 10; i++) { const x = -1 + i / 4.5; c.push([t, 7, 0.55, x, 41, 1, 0.3, 0, 0.1, 0]); t += 0.42; }
      t += 0.7; c.push([t, 63, 0.6, -0.9, 0, 0, 0, 0, 0.1, 1]); t += 1.6; c.push([t, 63, 0.6, 0.9, 2, 1, 0, 0, 0.1, 1]); t += 1.8;
      for (const place of [0, 1, 2]) { for (let i = 0; i < 5; i++) { c.push([t, 7, 0.55, -0.6, 13, 0.65, 0, 0, 0.2, place]); t += 0.3; } c.push([t, 0, 0.5, -0.6, 11, 0.2 + (place ? 2 : 0), 0, 0, 0, place]); t += 2; }
      const [l, r] = await render(Math.ceil(t + 1), c); let top = 0; for (const d of [l, r]) for (const v of d) top = Math.max(top, Math.abs(v));
      const w = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { w[i * 2] = l[i] / top * 29000; w[i * 2 + 1] = r[i] / top * 29000; }
      window.pcm = new Uint8Array(w.buffer); return window.pcm.length;
    });
    const parts = []; for (let i = 0; i < n; i += 300000) parts.push(Buffer.from(await page.evaluate((i) => btoa(String.fromCharCode.apply(null, window.pcm.slice(i, i + 60000)) + [1, 2, 3, 4].map((k) => String.fromCharCode.apply(null, window.pcm.slice(i + k * 60000, i + (k + 1) * 60000))).join('')), i), 'base64'));
    const data = Buffer.concat(parts), b = Buffer.alloc(44); b.write('RIFF', 0); b.writeUInt32LE(36 + data.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(192000, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(data.length, 40);
    fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/listen.wav`, Buffer.concat([b, data])); console.log(`wrote ${out}/listen.wav`);
  }
  await g.browser.close(); console.log(bad ? `ears: ${bad} FAILED` : 'ears: all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`FAIL  ears: ${String(e.stack || e).slice(0, 700)}`); process.exit(1); });
