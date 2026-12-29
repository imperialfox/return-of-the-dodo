// Three friends (mouse, phone, mouse) meet over the real relay and type at each other: who is in charge, cheats, chat, watching, sending home.
// node tests/friends.cjs [folder for pictures]   needs: scripts/build.sh, node scripts/serve.mjs 8099, and `npm install` in relay/
const { open, words } = require('./driver.cjs');
const { chromium } = require('playwright');
const { spawn } = require('node:child_process'), path = require('node:path');
const out = process.argv[2] || '/tmp', nap = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9300 + Math.floor(Math.random() * 400);
let bad = 0;
const check = (ok, what, more) => { console.log(`${ok ? 'pass' : 'FAIL'}  friends: ${what}${ok || more === undefined ? '' : '  got ' + JSON.stringify(more).slice(0, 600)}`); if (!ok) bad++; };

(async () => {
  const relay = spawn('node', ['node_modules/wrangler/bin/wrangler.js', 'dev', '--port', PORT, '--var', 'PAGES:http://localhost:8099'], { cwd: path.join(__dirname, '../relay'), stdio: 'pipe', env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } });
  process.on('exit', () => relay.kill());
  let said = ''; for (const s of [relay.stdout, relay.stderr]) s.on('data', (d) => { said += d; });
  for (let i = 0; !/Ready on/.test(said); i++) { if (i > 150) throw new Error('the relay did not start: ' + said.slice(-500)); await nap(200); }
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const make = async (touch, hash = '') => {
    const ctx = await browser.newContext({ viewport: touch ? { width: 874, height: 402 } : { width: 1280, height: 720 }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
    await ctx.addInitScript((p) => { window.dodoRelay = `ws://localhost:${p}`; }, PORT);
    return { ...await open({ browser, ctx, url: `http://localhost:8099/dist/index.html?still&brief&seed=5${hash}` }), touch };
  };
  const all = [await make(false)];
  const pass = async (n, who = all) => { for (let i = 0; i < n; i += 3) { const t = Date.now(); await Promise.all(who.map((g) => g.step(3))); await nap(Math.max(0, 50 - (Date.now() - t))); } };
  const spot = (g, id) => g.page.evaluate((id) => { const v = dodo.g.floats('ctl', 10, 1024), d = v.data; for (let i = 1; i < v.n; i += 5) if (d[i] === id) return [d[i + 1] + d[i + 3] / 2, d[i + 2] + d[i + 4] / 2]; return null; }, id);
  const read = (g) => g.page.evaluate(() => { const v = dodo.g.floats('probe', 9, 256), d = v.data; return { x: d[0], z: d[1], hp: d[2], t: d[4], screen: dodo.state[0], phase: dodo.state[6], shared: dodo.g.shared() }; });
  const press = async (g, id) => { const c = await spot(g, id); if (!c) throw new Error(`no control ${id}: ${JSON.stringify(await read(g))}`); await (g.touch ? g.tap(...c) : g.click(...c)); };
  const lines = async (g) => { await g.step(1); return (await words(g.page)).map((w) => w.s).join(' | '); };
  /** Type a command the way a player would. A phone has no slash key, so there the box is opened by the same key sent to the page. */
  const type = async (g, s, wait = 45) => { await g.page.keyboard.press('/'); await g.step(3); if (g.touch) await g.page.focus('#ask'); await g.page.keyboard.type(s); await g.step(2); await g.page.keyboard.press('Enter'); await g.step(3); const said = await lines(g); if ((await read(g)).screen === 29) { await g.page.keyboard.press('Escape'); await g.step(3); } await pass(wait); return said; };
  const agree = async (rounds, who = all) => { const marks = new Map(); let same = 0, differs = 0; for (let i = 0; i < rounds; i++) { await pass(6, who); for (const g of who) { const s = (await read(g)).shared; if (!s?.markAt) continue; const was = marks.get(s.markAt); if (was === undefined) marks.set(s.markAt, s.mark); else if (was === s.mark) same++; else differs++; } } return { same, differs }; };

  await pass(6); await press(all[0], 908); for (let i = 0; i < 60 && !await spot(all[0], 1202); i++) await pass(6); await press(all[0], 1202); await pass(6);
  const hash = new URL(await all[0].page.evaluate(() => navigator.clipboard.readText())).hash;
  for (const touch of [true, false]) all.push(await make(touch, hash));
  await pass(60);
  const [a, b, c] = all;
  await type(a, 'name Raphus'); await type(b, 'name Sam'); await type(c, 'name Pip'); await pass(90);
  await a.shot(`${out}/friends_lobby.jpg`); check((await read(a)).screen === 17, 'back among the others after typing', await read(a));
  await press(a, 1200); await pass(60);
  check((await Promise.all(all.map(read))).every((q) => q.phase === 1 && q.shared?.crew === 3), 'three set out');

  check(/Raphus/.test(await lines(b)) || /Sam/.test(await lines(a)), 'names are the ones they gave themselves', [await lines(a), await lines(b)]);
  await type(b, 'say behind you'); let q = [await lines(a), await lines(c)];
  check(q.every((s) => /behind you/.test(s)), 'what one says, all read', q);
  await type(b, 'w pip only you'); q = [await lines(a), await lines(c)];
  check(/only you/.test(q[1]) && !/only you/.test(q[0]), 'a whisper goes to one', q);
  await type(c, 'colour red'); await type(a, 'emote wave', 12); await a.shot(`${out}/friends_wave.jpg`); await type(a, 'dance together', 30); await a.shot(`${out}/friends_dance.jpg`); await b.shot(`${out}/friends_phone.jpg`);
  for (const word of ['cheats on', 'bring sam', 'give rifle']) { q = await type(a, word, 9); check(/test room/i.test(q), `/${word} is refused, even to whoever is in charge`, q); }
  q = await type(b, 'pauseall', 9); check(/charge/i.test(q), 'and the others may not stop the trip', q);
  const t0 = (await read(b)).t; await type(a, 'pauseall', 90); const t1 = (await read(b)).t; await pass(60); const t2 = (await read(b)).t;
  await b.shot(`${out}/friends_stopped.jpg`); check(t2 - t1 < 0.1, 'the one in charge can stop everything', [t0, t1, t2]);
  await type(a, 'pauseall', 60); check((await read(b)).t > t2 + 0.3, 'and start it again', [t2, (await read(b)).t]);
  let m = await agree(20); check(m.same > 4 && !m.differs, 'three copies agree through all of it', m);

  // Games: whoever is in charge starts them, and all three screens keep the score.
  q = await type(b, 'ffa', 9); check(/charge/i.test(q), 'only the one in charge starts a game', q);
  await type(a, 'guns pistols', 9); await type(a, 'duel sam', 20);
  await Promise.all([a.shot(`${out}/friends_ready.jpg`), b.shot(`${out}/friends_ready_phone.jpg`)]);
  q = await Promise.all(all.map(lines)); check(q.every((s) => /First to 2/.test(s) && /Raphus \| 0/.test(s) && /Sam \| 0/.test(s) && !/Pip \| 0/.test(s)), 'a duel shows its score to all three', q);
  await pass(210); await a.shot(`${out}/friends_duel.jpg`);
  for (const [word, sign] of [['tag sam', /Sam \| \d+ s as it/], ['hideandseek sam', /Sam \| seeking/], ['infected sam', /Sam \| caught/], ['race exit', /Raphus \| \d+ m/], ['kingofthehill', /First to 30 s/], ['gungame', /Pip \| 0/], ['ffa', /First to 10/]]) {
    await type(a, word, 9); const name = word.split(' ')[0];
    // The news takes as long as the machine is busy, but not for ever.
    q = await Promise.all(all.map(lines)); for (let i = 0; i < 12 && !q.every((s) => sign.test(s)); i++) { await pass(6); q = await Promise.all(all.map(lines)); } check(q.every((s) => sign.test(s)), `/${name} starts for all three`, q.map((s) => sign.test(s) || s));
    if (name === 'hideandseek') check(!/(Raphus|Pip), \d+ m/.test(q[1]), 'and whoever seeks sees nobody, not even a name', q[1]);
    if (name === 'hideandseek') await b.shot(`${out}/friends_blind.jpg`);
    if (/hide|race|king/.test(name)) { if (name !== 'hideandseek') await pass(210); await a.shot(`${out}/friends_${name}.jpg`); }
  }
  m = await agree(20); check(m.same > 4 && !m.differs, 'and the copies agree through the games', m);
  await type(a, 'endgame', 30); q = await Promise.all(all.map(lines)); check(q.every((s) => !/First to/.test(s)), 'a game can be called off', q);
  await type(a, 'restart', 150); check((await Promise.all(all.map(read))).every((g) => g.phase === 1 && g.shared?.crew === 3), 'and a new trip started for all', await Promise.all(all.map(read)));

  // One gives up, and watches the others.
  await c.page.keyboard.press('Escape'); await pass(6); await press(c, 604); await pass(3); await press(c, 604); await pass(180);
  await c.shot(`${out}/friends_over.jpg`);
  await press(c, 3610); await pass(30); await c.shot(`${out}/friends_watch.jpg`);
  const w0 = await lines(c); await press(c, 3611); await pass(9); const w1 = await lines(c);
  check(/With (Raphus|Sam)/.test(w0) && /With (Raphus|Sam)/.test(w1) && w0.match(/With \w+/)[0] !== w1.match(/With \w+/)[0], 'whose trip is over can watch the others in turn', [w0, w1]);
  await type(c, 'say on your left'); check(/on your left/.test(await lines(a)) && /on your left/.test(await lines(c)), 'and still talk to them', [await lines(a), await lines(c)]);
  await press(c, 3612); await pass(6); check(await spot(c, 950), 'and stop watching');
  m = await agree(12); check(m.same > 3 && !m.differs, 'which changes nothing', m);

  await type(a, 'kick sam', 180); check(/Sent home/.test(await lines(b)), 'somebody can be sent home', await lines(b)); await b.shot(`${out}/friends_sent.jpg`);
  await press(b, 950); await pass(30); check((await read(b)).phase === 0, 'and is back in their own Nest', await read(b));
  const t3 = (await read(a)).t; await pass(60, [a, c]); check((await read(a)).t > t3 + 0.5, 'and the others go on', [t3, (await read(a)).t]);
  check(all.every((g) => !g.errors.length), 'no errors in any page', all.flatMap((g) => g.errors));
  await browser.close();
  console.log(bad ? `friends: ${bad} FAILED` : 'friends: all passed');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
