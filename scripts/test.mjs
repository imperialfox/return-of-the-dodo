// Runs only the browser suites a change needs, or the full set before a release.
// node scripts/test.mjs                    what changed since origin/main, plus a sanity check
//   --plan        say which and why, run nothing        --full        every suite (once, on the joined game, before a page update)
//   --since REF   compare with something else            --failed      only what failed last time
//   --files a,b   as if these files had changed          --pictures    draw every picture, not two a page
//   --also a,b    add suites by name                     --runs 'a;b'  exactly these, as --matrix shares them out over several machines
//   --rules       the rule tests (blood test) the change needs; with --plan, says which; --lots shares them out over machines, --lot 2/3 runs one share
//   --colours     says yes if only colours changed on screens and models
// Needs scripts/build.sh first, except --rules. It starts its own server if none answers on 8099.
import { execFileSync, spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); process.chdir(root);
const argv = process.argv.slice(2), has = (n) => argv.includes(`--${n}`), opt = (n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? null : argv[i + 1]; };

const ALL = ['mouse', 'touch', 'pad'], S = {};
/** A suite: seconds for one run on GitHub's machines, four at a time (a thread's own machine takes about a third), the ways it can be run, and what it needs. `looks`: it measures its pictures, so all are drawn; `alone`: it keeps real time, so a busy machine makes it fail falsely. */
const suite = (names, s, ways = ALL, more = {}) => { for (const n of names.split(' ')) S[n] = { s, ways, ...more }; };
suite('about again chores compare find jobs keep loan loot marks roam sight vitals graphics ferry log', 15); suite('pause settings', 40); suite('deck', 30, ['']); suite('hatch', 20); suite('paths', 60); suite('photo colour tune dev markup', 25); suite('build paint tryout', 60); suite('line', 35); suite('home', 40); suite('zoom', 32);
suite('doors food glass fidget over parts tracker', 60); suite('bar blood bosses cartographer chief factor highlands proofs reef swamp throw wiki', 82);
suite('raid', 160); suite('shelf traps tape', 165); suite('horde', 190); suite('melee lab ship', 250);
suite('ropes sneak', 60); suite('scraps', 20); suite('breakables', 40); suite('hurdles', 35); suite('trial', 110, ['mouse', 'touch']); suite('wear', 25); suite('walls footing effort', 25, ['']); suite('emotes', 60); suite('drag piano encore', 20); suite('keys', 21, ['mouse', 'pad']); suite('weather', 80, ['mouse', 'touch'], { looks: true }); suite('coast', 42, ['boat', 'cyclone', 'boss']);
suite('pace speed pointer shots ears', 18, ['']); suite('feel flee gauge stick', 35, ['']); suite('saves foe', 83, ['']); suite('guns', 130, ['']); suite('music', 170, ['']); suite('design', 200, ['']);
suite('faults', 290, ['']); suite('edge', 160, ['coast wide', 'coast phone', 'highlands wide', 'highlands phone', 'reef wide', 'reef phone', 'swamp wide', 'swamp phone']); suite('monkey', 27, ['touch 3 500']); suite('together', 70, ['', 'highlands', 'crossing']);
suite('smooth', 16, [''], { alone: true }); suite('duel lobby nest', 50, [''], { alone: true }); suite('nightcrew', 45, ['']);
suite('party', 78, [''], { alone: true, relay: true }); suite('friends', 50, [''], { alone: true, relay: true }); suite('wire', 93, [''], { alone: true, ext: 'mjs' }); suite('hall', 1, [''], { ext: 'mjs' });
const SHARED = 'together nightcrew lobby nest smooth duel party friends wire hall';

// Which suites cover which files. The first word of a rule says how: "screen" runs every way of playing, "rule" runs the mouse only.
const RULES = [
  [/^game\/sim\/(nightcrew(_tests)?|horde|throng)\.blood$|^game\/app\/horde\.blood$/, 'rule', 'nightcrew horde'],
  [/^game\/(sim|app|art)\/(cartographer|chief|factor|chores|doors|food|glass|highlands|horde|jobs|loan|melee|proofs|reef|swamp|ship|tracker|weather|about|again|bar|compare|hatch|keep|loot|lab|line|marks|shelf|ferry|sight|tape|wiki|fidget|over|hurdles|wear|graphics|log|photo|walls|footing|effort|colour|tune|trial|emotes|drag|dev|markup)(_tests)?\.blood$/, 'own'],
  [/^game\/(sim|app)\/paths\.blood$/, 'screen', 'paths'], [/^game\/sim\/paths\.blood$/, 'rule', 'together saves shelf'],
  [/^game\/words\//, 'rule', 'scraps trial raid'], [/^scripts\/words(-rules|-menus)?\.mjs$/, 'rule', 'scraps'],
  [/^game\/app\/settings\.blood$/, 'screen', 'settings sight graphics colour vitals keys stick guns music deck design pause'],
  [/^game\/app\/pause\.blood$/, 'screen', 'pause log ropes lab line horde trial shelf ferry design'],
  [/^game\/app\/asks\.blood$/, 'screen', 'trial'], [/^game\/sim\/aim(_tests)?\.blood$/, 'rule', 'tune shots raid'],
  [/^game\/(app|art)\/scraps(_tests)?\.blood$/, 'screen', 'scraps'],
  [/^game\/((sim|app)\/heavy(_tests)?|art\/piano)\.blood$/, 'screen', 'piano encore'], [/^game\/app\/encore(_tests)?\.blood$/, 'screen', 'encore nest'],
  [/^game\/app\/(kit|input|bind)\.blood$|^web\/input\.js$/, 'screen', 'raid keys settings bar pointer stick feel design monkey zoom roam throw'],
  [/^game\/(sim\/salvo(_tests)?|art\/gulls)\.blood$/, 'screen', 'reef'],
  [/^game\/app\/panels\.blood$/, 'screen', 'raid compare keep loot roam find design saves'], [/^game\/app\/hud\.blood$/, 'screen', 'raid bar compare marks design'], [/^game\/app\/vitals\.blood$/, 'screen', 'vitals compare'],
  [/^game\/(sim|art)\/sluice(_tests)?\.blood$|^game\/app\/old_map\.blood$/, 'screen', 'swamp'],
  [/^game\/(app|art)\/charts\.blood$/, 'screen', 'marks hatch highlands reef swamp design'], [/^game\/app\/stalls\.blood$/, 'screen', 'again hatch jobs chores design'], [/^game\/app\/(state|root)\.blood$/, 'rule', 'raid saves tape shelf lab faults monkey pace ears'],
  [/^game\/app\/lab_(goods|foes|lay|range|rooms|tests)\.blood$/, 'screen', 'lab'], [/^game\/sim\/(range|rooms)(_tests)?\.blood$/, 'rule', 'lab line'],
  [/^game\/app\/(commands|spy|silly)(_tests)?\.blood$/, 'screen', 'line'], [/^game\/sim\/(cheats|sides)(_tests)?\.blood$|^game\/art\/silly\.blood$/, 'rule', 'line lab'],
  [/^game\/(app\/(friends|games)|sim\/(house|match))(_tests)?\.blood$/, 'rule', 'line friends wire hall'],
  [/^game\/app\/(sift|exits)\.blood$/, 'screen', 'find'], [/^game\/app\/tip\.blood$/, 'screen', 'compare about'], [/^game\/app\/watch\.blood$/, 'screen', 'shelf tape'],
  [/^game\/(app\/(ropes|advice)|sim\/first)\.blood$/, 'screen', 'ropes'], [/^game\/app\/story\.blood$/, 'screen', 'ship ropes'], [/^game\/app\/(crew|party)\.blood$/, 'rule', SHARED], [/^game\/app\/fall\.blood$/, 'rule', 'horde nightcrew'],
  [/^game\/app\/(hands|rumble)\.blood$|^game\/art\/(reload|spent)\.blood$/, 'rule', 'shots guns'], [/^game\/app\/ears\.blood$/, 'rule', 'ears raid horde'], [/^game\/app\/(pages|search|wiki)\.blood$|^wiki\//, 'rule', 'wiki'],
  [/^game\/sim\/(crew|party|company|order)\.blood$|^relay\/|^web\/(wire|post|rough)\.js$/, 'rule', SHARED],
  [/^game\/sim\/(save|profile|state)\.blood$/, 'rule', `saves parts shelf tape raid ship lab together wire`], [/^game\/sim\/reel\.blood$/, 'rule', 'tape shelf wire'],
  [/^game\/sim\/(gentle|ways|rising|purse|signs|shift|sights)(_tests)?\.blood$|^game\/app\/exits\.blood$/, 'rule', 'raid coast loan find compare'], [/^game\/sim\/(sim|player|util)\.blood$/, 'rule', 'raid coast throw melee flee lab saves shelf monkey faults together wire'],
  [/^game\/sim\/(mobs|hunt|sight|nav|throng|issue)(_tests)?\.blood$/, 'rule', 'raid flee foe chief factor tracker cartographer horde coast lab'],
  [/^game\/sim\/swipe(_tests)?\.blood$/, 'screen', 'bosses'], [/^game\/sim\/sneak\.blood$/, 'screen', 'sneak throw'], [/^game\/sim\/peep(_tests)?\.blood$/, 'rule', 'walls sneak throw'], [/^game\/(app\/pal|art\/prank)\.blood$/, 'screen', 'emotes nest'],
  [/^game\/sim\/items\.blood$/, 'rule', 'raid parts lab compare about find'], [/^game\/sim\/fittings\.blood$/, 'rule', 'parts shots'], [/^game\/sim\/outfit\.blood$|^game\/(app|sim)\/tweaks(_tests)?\.blood$/, 'screen', 'hatch'],
  [/^game\/sim\/(cases|demand|glean|cover|tidy)\.blood$/, 'rule', 'about find again hatch loot'], [/^game\/sim\/clothes\.blood$|^game\/art\/clothes\.blood$/, 'rule', 'glass'],
  [/^game\/(sim\/frail|art\/broken)\.blood$/, 'screen', 'breakables'], [/^game\/sim\/shelter\.blood$/, 'rule', 'breakables raid'], [/^game\/sim\/(kegs|traps|works)\.blood$|^game\/art\/yard\.blood$/, 'rule', 'traps highlands'], [/^game\/sim\/pots\.blood$/, 'rule', 'throw'], [/^game\/(sim|art)\/(mill|overrun)\.blood$|^game\/art\/(still|lights)\.blood$|^game\/sim\/(motor|drill|workshop|rum)\.blood$/, 'rule', 'horde'],
  [/^game\/sim\/(world|region)\.blood$/, 'rule', 'raid coast doors highlands reef swamp paths edge traps flee horde together'],
  [/^game\/art\/(land|props|mesh|models|part)\.blood$/, 'rule', 'graphics raid highlands reef swamp edge pace speed'], [/^game\/art\/(beasts|poses|spine|macaque|rats|hogs|clay)\.blood$/, 'rule', 'wear raid foe chief factor tracker lab speed'], [/^game\/art\/(gunsmith|pistols|longarms)\.blood$/, 'rule', 'shots guns shelf raid speed'],
  [/^game\/art\/(poses|scene|fx|idle)\.blood$/, 'rule', 'footing effort'], [/^game\/art\/(dodo|gait|plumage|bird)\.blood$/, 'rule', 'raid melee glass'], [/^game\/art\/nest\.blood$/, 'rule', 'home'], [/^game\/art\/rain\.blood$/, 'rule', 'weather pace'],
  [/^game\/art\/(goods|rupees)\.blood$/, 'rule', 'fidget compare'], [/^game\/art\/fx\.blood$/, 'rule', 'shots blood raid'], [/^game\/art\/(marks|lamplight|nooks|mood)\.blood$/, 'rule', 'blood shots marks'],
  [/^game\/art\/(indoors|rocks|flora)\.blood$/, 'screen', 'coast highlands'],
  [/^game\/art\/trail\.blood$/, 'rule', 'graphics shots speed'],
  [/^game\/art\/(scene|package)\.blood$|^web\/(gl|shaders|pace)\.js$/, 'rule', 'graphics raid shots weather sight pace edge highlands reef swamp blood speed'],
  [/^game\/app\/dread\.blood$/, 'rule', 'music weather'],
  [/^web\/(audio|tunes)\.js$/, 'rule', 'guns music shots ears'], [/^web\/(store|sw|bridge|crew|main)\.js$|^web\/index\.html$/, 'rule', 'raid saves faults tape pace keys guns find deck'],
  [/^game\/(app\/build|sim\/draft)(_tests)?\.blood$/, 'screen', 'build paint'], [/^game\/app\/(paint|wish)(_tests)?\.blood$/, 'screen', 'paint'], [/^game\/app\/robots(_tests)?\.blood$/, 'screen', 'tryout'], [/^game\/pilot\//, 'rule', 'tryout'], [/^game\/sim\/mixes\.blood$/, 'rule', 'build raid'],
  [/^game\/art\/studio\.blood$/, 'screen', 'photo dev'], [/^game\/app\/things\.blood$|^web\/pins\.js$/, 'screen', 'dev markup build'], [/^game\/app\/(dev|heat)(_tests)?\.blood$/, 'screen', 'markup'], [/^game\/art\/tint\.blood$/, 'screen', 'colour'],
  [/^game\/app\/news\.blood$/, 'rule', 'log'],
  [/^game\/app\/deck\.blood$/, 'rule', 'deck graphics'],
  [/^game\/app\/qr\.blood$|^web\/ferry\.js$/, 'screen', 'ferry'], [/^web\/gauge\.js$/, 'rule', 'gauge'], [/^web\/(tape|shelf)\.js$/, 'screen', 'tape shelf'], [/^web\/font\.js$|^web\/fonts\//, 'rule', 'design wiki marks vitals'],
  [/^tests\/driver\.cjs$/, 'rule', 'raid saves design'], [/^tests\/data\//, 'rule', 'saves parts'], [/^scripts\/(build\.sh|serve\.mjs|test\.mjs)$|^\.github\//, 'rule', 'raid'],
];
/** Nothing on the page comes from these, or the rule tests cover them. */
const IDLE = /\.md$|^research\/|^game\/bots\/|_tests\.blood$|^scripts\/(robots|cut-music|wiki)|^tests\/(spots|look|cost|site)|^\.gitignore$|^wiki\/(facts\.json|words\.txt)$|^(web|game)\/[^/]*\.(png|webmanifest)$|^web\/(icons\/|manifest)|^site\/|^wrangler\.jsonc$|^workspace\.blood$/;

/**
 * Whether nothing but colours changed: numbers such as 0xf0b13e, or the names of the shared ones in kit.blood. Read from the text itself, so that nobody has to judge what is small.
 * A number used as a mask or shifted is no colour, and stays as it is. Anything else that differs, a new file or one that went, means no.
 */
const NAMED = [...fs.readFileSync('game/app/kit.blood', 'utf8').matchAll(/^pub const (\w+): u32 = 0x[0-9a-f]{6}$/gmi)].map((m) => m[1]);
const bare = (text) => text.replace(/(?<![&|^]\s*)\b0x[0-9a-f]{6}\b(?!\s*(?:[&|^]|<<|>>))/gi, 'COLOUR').replace(new RegExp(`(?<![.\\w]|const )(?:${NAMED.join('|')})\\b`, 'g'), 'COLOUR');
const coloursOnly = (files, base) => {
  const real = files.filter((f) => !IDLE.test(f)); if (!base || !real.length) return false;
  return real.every((f) => { if (!/^game\/(app|art)\/\w+\.blood$/.test(f) || !fs.existsSync(f)) return false; try { return bare(execFileSync('git', ['show', `${base}:${f}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 })) === bare(fs.readFileSync(f, 'utf8')); } catch { return false; } });
};
/** Suites that measure the colours of a picture: a change of colours still needs those that cover it. */
const SEES = ['colour', 'edge', 'faults', 'graphics', 'paint', 'weather'];

/** The rule tests, by file, and roughly how many seconds the long ones take. A file not named here takes about one. */
const SLOW = { shift: 80, fault: 30, robots: 14, party: 18, sim: 18, gentle: 14, brain: 18, ways: 9, chores: 9, trial: 9, ship: 8, rising: 8, bots: 14, horde: 6, paths: 6, finds: 6, cartographer: 6, line: 9, paint: 6 };
const ruleFiles = (files) => {
  // app uses art and everything under it; sim, words and pilot use neither. So a change to the screens or the models cannot reach the rules of the game.
  const near = files.every((f) => IDLE.test(f) && !/^game\/(sim|words|pilot|bots)\/|^workspace/.test(f) || /^(wiki|tests|web)\//.test(f) || /^game\/(app|art)\//.test(f)), art = files.some((f) => /^game\/art\//.test(f));
  const dirs = !near ? ['sim', 'words', 'pilot', 'bots', 'art', 'app'] : art ? ['art', 'app'] : ['app'];
  return dirs.flatMap((d) => fs.readdirSync(`game/${d}`).filter((f) => f.endsWith('.blood')).map((f) => `game/${d}/${f}`)).map((f) => ({ f, tests: (fs.readFileSync(f, 'utf8').match(/^\s*test "/gm) || []).length })).filter((q) => q.tests);
};

/** What to run: { 'raid mouse': why }. */
const choose = (files) => {
  const picked = new Map(), add = (name, ways, why) => { for (const w of ways) { const k = `${name} ${w}`.trim(); if (!picked.has(k)) picked.set(k, why); } };
  let game = false;
  for (const f of files) {
    const own = /^tests\/(\w+)\.[cm]js$/.exec(f); if (own && S[own[1]]) { add(own[1], S[own[1]].ways, f); continue; }
    if (IDLE.test(f) && !f.startsWith('wiki/')) continue;
    let known = false; if (!/^(wiki\/|game\/app\/pages)/.test(f)) game = true;
    for (const [re, how, names] of RULES) {
      const m = re.exec(f); if (!m) continue; known = true;
      if (how === 'own') { if (S[m[2]]) add(m[2], m[1] === 'app' ? S[m[2]].ways : S[m[2]].ways.slice(0, 1), f); continue; }
      for (const n of names.split(' ')) add(n, how === 'screen' || ['coast', 'edge'].includes(n) ? S[n].ways : S[n].ways.slice(0, 1), f);
    }
    if (!known) for (const n of ['raid', 'saves', 'design', 'faults']) add(n, S[n].ways.slice(0, 1), `${f}, which no rule in scripts/test.mjs names`);
  }
  if (game) add('raid', ['mouse'], 'sanity check');
  return picked;
};
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).split('\n').filter(Boolean);
const fork = () => git('merge-base', opt('since') || 'origin/main', 'HEAD')[0];
const changed = (base) => [...new Set([...git('diff', '--name-only', base), ...git('ls-files', '--others', '--exclude-standard')])];

const lost = Object.keys(S).filter((n) => !fs.existsSync(`tests/${n}.${S[n].ext || 'cjs'}`)), stray = fs.readdirSync('tests').filter((f) => /\.[cm]js$/.test(f) && !['driver.cjs', 'spots.cjs', 'cost.cjs', 'site.cjs'].includes(f) && !S[f.split('.')[0]]);
if (lost.length || stray.length) { console.error(`The list of suites in scripts/test.mjs is out of step with tests/: ${[...lost.map((n) => `${n} is gone`), ...stray.map((f) => `${f} is not listed`)].join(', ')}`); process.exit(2); }

const base = opt('files') || opt('runs') || has('failed') || has('full') ? null : fork(), files = opt('files') ? opt('files').split(',') : base ? changed(base) : [], tint = coloursOnly(files, base);
if (has('colours')) { console.log(tint ? 'yes' : 'no'); process.exit(0); }
if (has('rules')) {
  const all = ruleFiles(has('full') ? ['game/sim'] : files), dirs = [...new Set(all.map((q) => q.f.split('/')[1]))].join(', '), n = all.reduce((a, q) => a + q.tests, 0);
  if (!has('lots')) console.log(`${n} rule tests: ${dirs}`); if (has('plan')) process.exit(0);
  const weight = (q) => SLOW[path.basename(q.f, '.blood').replace(/_tests$/, '')] || 0.8, load = all.reduce((a, q) => a + weight(q), 0), [mine, of] = (opt('lot') || '0/0').split('/').map(Number);
  // One run of blood test keeps a whole machine busy, so more of them on one machine gain nothing: GitHub gets one lot a machine.
  const lots = Array.from({ length: of || Math.max(1, Math.min(3, Math.ceil(load / 120))) }, () => ({ s: 0, qs: [] }));
  for (const q of all.sort((a, b) => weight(b) - weight(a))) { const l = lots.reduce((a, c) => (c.s < a.s ? c : a)); l.qs.push(q); l.s += weight(q); }
  if (has('lots')) { console.log(JSON.stringify(lots.map((_, i) => `${i + 1}/${lots.length}`))); process.exit(0); }
  if (mine > lots.length || of && !mine) { console.error('No such lot.'); process.exit(2); }
  const began = Date.now(), ok = await Promise.all(lots.filter((l, i) => l.qs.length && (!mine || i === mine - 1)).map((l) => new Promise((done) => {
    const c = spawn('blood', ['test', ...l.qs.map((q) => q.f)]); let said = ''; c.stdout.on('data', (d) => { said += d; }); c.stderr.on('data', (d) => { said += d; });
    c.on('error', (e) => { console.log(`FAIL  ${e.message}`); done(false); });
    c.on('close', (code) => {
      // Every test in these files must have passed, now or in an earlier run of the same code: a lot that quietly ran fewer has not.
      const want = l.qs.reduce((a, q) => a + q.tests, 0), ran = +(/ passed=(\d+)/.exec(said) || [0, 0])[1], good = code === 0 && ran >= want;
      console.log(`${good ? 'ok  ' : 'FAIL'}  ${ran} of ${want} rule tests in ${l.qs.length} files  ${Math.round((Date.now() - began) / 1000)} s`); if (!good) console.log(said.split('\n').slice(-60).join('\n')); done(good);
    });
  })));
  process.exit(ok.every(Boolean) ? 0 : 1);
}
const memo = 'tests/out/failed.txt'; let picked;
if (has('failed')) picked = new Map((fs.existsSync(memo) ? fs.readFileSync(memo, 'utf8').split('\n').filter(Boolean) : []).map((k) => [k, 'failed last time']));
else if (opt('runs')) picked = new Map(opt('runs').split(';').map((k) => [k, 'asked for']));
else if (has('full')) picked = new Map(Object.entries(S).flatMap(([n, q]) => q.ways.map((w) => [`${n} ${w}`.trim(), 'full set'])));
else picked = choose(files);
if (tint) { for (const k of [...picked.keys()]) if (k !== 'raid mouse' && !SEES.includes(k.split(' ')[0])) picked.delete(k); picked.set('raid mouse', 'only colours changed: one trip, and look at a picture of it yourself'); }
for (const n of (opt('also') || '').split(',').filter(Boolean)) { const [a, ...w] = n.trim().split(' '); if (!S[a]) { console.error(`There is no suite called ${a}.`); process.exit(2); } for (const v of w.length ? [w.join(' ')] : S[a].ways) picked.set(`${a} ${v}`.trim(), 'asked for'); }

// GitHub lends 20 machines in all, so a pull request takes a few and leaves room for the full set, which holds up a page update.
// Machines: those that keep real time go on machines of their own, one at a time; the rest four at a time, longest first.
const of = (k) => S[k.split(' ')[0]], cost = (k) => of(k).s, long = (a, b) => cost(b) - cost(a), keys = [...picked.keys()].sort(long);
const spread = (ks, n) => { const bins = Array.from({ length: n }, () => ({ s: 0, ks: [] })); for (const k of ks) { const b = bins.reduce((a, c) => (c.s < a.s ? c : a)); b.ks.push(k); b.s += cost(k); } return bins.map((b) => b.ks).filter((b) => b.length); };
const alone = keys.filter((k) => of(k).alone), rest = keys.filter((k) => !of(k).alone), total = (ks) => ks.reduce((a, k) => a + cost(k), 0);
const shards = [...spread(rest, Math.min(has('full') ? 15 : 3, Math.ceil(total(rest) / 500))), ...spread(alone, Math.min(has('full') ? 3 : 1, Math.ceil(total(alone) / 130)))];
if (has('matrix')) { console.log(JSON.stringify(shards.map((ks, i) => ({ n: i + 1, of: shards.length, runs: ks.join(';'), relay: ks.some((k) => of(k).relay) })))); process.exit(0); }
if (has('plan')) { const by = new Map(); for (const k of keys) by.set(picked.get(k), [...(by.get(picked.get(k)) || []), k]); for (const [why, ks] of by) console.log(`${why}\n    ${ks.join(', ')}`); console.log(keys.length ? `${keys.length} browser runs, about ${Math.ceil((total(rest) / 12 + total(alone)) / 60)} min here` : 'No browser suite covers this change. blood test is enough.'); process.exit(0); }
const mine = keys;
if (!mine.length) { console.log('Nothing to run.'); process.exit(0); }

if (!fs.existsSync('dist/dodo.wasm')) { console.error('Build first: scripts/build.sh'); process.exit(2); }
const up = () => new Promise((r) => http.get('http://localhost:8099/dist/index.html', (q) => { q.resume(); r(q.statusCode === 200); }).on('error', () => r(false)));
let server; if (!await up()) { server = spawn(process.execPath, ['scripts/serve.mjs', '8099'], { stdio: 'ignore' }); for (let i = 0; i < 50 && !await up(); i++) await new Promise((r) => setTimeout(r, 100)); }
fs.mkdirSync('tests/out/logs', { recursive: true });
const failed = [], began = Date.now();
const run = (k) => new Promise((done) => {
  const [n, ...w] = k.split(' '), log = `tests/out/logs/${k.replace(/ /g, '_')}.log`, t = Date.now(), to = fs.createWriteStream(log);
  const c = spawn(process.execPath, [`tests/${n}.${of(k).ext || 'cjs'}`, ...w], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...(of(k).looks || has('pictures') ? {} : { PICTURES: 'few' }) } }), clock = setTimeout(() => { to.write('\nFAIL  took more than ten minutes\n'); c.kill('SIGKILL'); }, 6e5);
  c.stdout.pipe(to, { end: false }); c.stderr.pipe(to, { end: false });
  c.on('close', (code) => { clearTimeout(clock); to.end(() => { const s = Math.round((Date.now() - t) / 1000); console.log(`${code === 0 ? 'ok  ' : 'FAIL'}  ${k}  ${s} s`); if (code !== 0) { failed.push(k); const l = fs.readFileSync(log, 'utf8').split('\n').filter((q) => q && !/^pass/.test(q)); console.log(l.slice(0, 12).map((q) => `      ${q.slice(0, 400)}`).join('\n')); } done(); }); });
});
const queue = mine.filter((k) => !of(k).alone); await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) await run(queue.shift()); }));
for (const k of mine.filter((q) => of(q).alone)) await run(k);
fs.writeFileSync(memo, failed.join('\n')); server?.kill();
console.log(`${mine.length - failed.length} of ${mine.length} browser runs passed in ${((Date.now() - began) / 60000).toFixed(1)} min${failed.length ? `. Failed: ${failed.join(', ')}. After the fix: node scripts/test.mjs --failed` : ''}`);
process.exit(failed.length ? 1 : 0);
