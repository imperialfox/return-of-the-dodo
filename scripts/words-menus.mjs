// The words on menus, buttons and settings, for the Words tab of the hub. They stay in the code beside what they do, unlike what is said (game/words/lines.txt):
// this finds them there, names them, and puts a new wording back in the same place. Used by scripts/words.mjs --hub and --apply; nothing has to be done for a new button.
// A name comes from the words. Once they are changed, game/words/menus.json remembers which name goes with the new ones, so that Ivan's changes keep their place.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { faults, width } from './words-rules.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), APP = join(root, 'game/app'), KEPT = join(root, 'game/words/menus.json');
/** The files with something to read in them, and what a reader calls each. Left out: the map's names, commands, the tools for building and testing, and anything that is hidden on purpose. */
const PLACES = { panels: 'The main menus and pockets', pause: 'The pause menu', hud: 'On screen while you play', bind: 'Controls', settings: 'Settings', graphics: 'Settings', tweaks: 'Difficulty', hatch: 'The hatch', stalls: 'The trader', jobs: 'The workbench', chores: 'The board', about: 'What is it for?', tip: 'The card on an item', compare: 'The card on an item',
  shelf: 'Trips and saves', story: 'The story pages', ropes: 'The first trip', again: 'After a death', fall: 'After a death', advice: 'After a death', vitals: 'On screen while you play', bar: 'The hotbar', loot: 'Searching', sift: 'Searching', search: 'Searching', keep: 'Pockets', drag: 'Friends', emotes: 'Friends', crew: 'Friends', friends: 'Friends', party: 'Friends', games: 'Games with friends',
  horde: 'The mill at night', photo: 'Photographs', proofs: 'Medals', glass: 'The looking-glass', mirror: 'The looking-glass', colour: 'Colours', ferry: 'Moving a save', log: 'The Ship\'s Log', exits: 'Ways out' };
/** What draws words, and what a reader calls it. Words given to anything else are left alone. */
const DRAWN = { 'a.ui.button': 'A button', 'a.ui.entry': 'A button', 'a.group': 'A heading', 'a.key_button': 'A button', 'a.firm': 'A button', 'a.ui.choice': 'A choice', slide: 'A setting', flick: 'A setting', pick: 'A setting', door: 'A setting', titled: 'A heading', 'a.ui.slider': 'A slider', 'a.sheet': 'The title of the page', 'a.tabs': 'A tab', head: 'A heading', 'a.grid': 'A heading', 'a.ui.label': 'A label', 'a.stall': 'A label', 'a.tidy_chip': 'A label', 'a.ui.para': 'An explanation', 'a.whisper': 'A hint at the foot', 'a.offer': 'What you can do here', 'a.offer_on': 'What you can do here', 'a.one': 'A step', cue: 'A step',
  'a.ui.text': 'Text', 'out.push': 'Text', line: 'Text', words: 'Text', figure: 'Text', 'a.piece': 'Text', 'a.tight': 'Text', 'a.lead': 'Text', 'a.power': 'Text', 'want.push': 'Text', 'a.not_open': 'Text', no: 'An answer', done: 'An answer' };

/** Every string in a file: where it stands, what it is given to, and whether something is compared with it. */
export const strings = (s) => {
  const out = [], open = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === "'") { const m = /^'(\\.|[^\\])'/u.exec(s.slice(i, i + 5)); i += m ? m[0].length : 1; continue; }
    if (c === '"') {
      const from = i++;
      while (s[i] !== '"') {
        if (s[i] === '\\') { i += 2; continue; }
        if (s[i] !== '$' || s[i + 1] !== '{') { i++; continue; }
        let deep = 1; i += 2; while (deep) { if (s[i] === '"') { i++; while (s[i] !== '"') i += s[i] === '\\' ? 2 : 1; } else if (s[i] === '{') deep++; else if (s[i] === '}') deep--; i++; }
      }
      i++; const to = open.filter((q) => q.to).at(-1)?.to ?? '';
      out.push({ from, end: i, raw: s.slice(from + 1, i - 1), to, asked: /[=!]=\s*$/.test(s.slice(Math.max(0, from - 9), from)) || /^\s*[=!]=/.test(s.slice(i, i + 9)) || /(contains|starts_with|ends_with|replace|find)$/.test(to) }); continue;
    }
    if ('([{'.includes(c)) open.push({ to: c === '(' ? /([\w.]+)$/.exec(s.slice(Math.max(0, i - 50), i))?.[1] ?? '' : '' });
    if (')]}'.includes(c)) open.pop();
    i++;
  }
  return out;
};
const HOLE = /\$\{([^}]*)\}|\$([a-z_]\w*)/g;
const slug = (t) => t.normalize('NFD').toLowerCase().replace(/[^\x20-\x7e]|'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 7).join('-') || 'words';
/** A gap's name, what it is and an example. */
const hole = (code, i) => ({ id: 'abcdefgh'[i], what: 'what the game fills in', like: /name|foe|called|friend|who/.test(code) ? 'Somebody' : /button|key|hint/.test(code) ? 'Space' : String(12 + i) });

/** All of them as groups for the hub, each with the strings in the code it stands for. */
export const menus = () => {
  const kept = existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) : {}, code = readdirSync(APP).filter((f) => f.endsWith('.blood') && !f.endsWith('_tests.blood')).map((f) => [f.slice(0, -6), strings(readFileSync(join(APP, f), 'utf8'))]);
  const asked = new Set(code.flatMap(([, q]) => q.filter((s) => s.asked).map((s) => s.raw))), out = [];
  for (const [file, all] of code) {
    if (!PLACES[file]) continue;
    const by = new Map(); // In advice, what stands alone is a cause of death that is looked for by its words; a piece with a space at its end is put together with others.
    for (const s of all) {
      const bare = s.raw.replace(HOLE, ''), what = DRAWN[s.to] ?? (!s.to && file !== 'advice' && /^(\$|[A-Z])/.test(s.raw) && /[a-z]{2}/.test(bare) ? 'Text' : null);
      if (!what || s.raw !== s.raw.trim() || s.asked || asked.has(s.raw) || !/[A-Za-z]{3}/.test(bare) || /\\[^"]/.test(s.raw) || [...s.raw.matchAll(HOLE)].some((m) => /["{]/.test(m[1] ?? '')) || (s.raw.match(/\$/g) ?? []).length !== [...s.raw.matchAll(HOLE)].length || /[{}]/.test(bare)) continue;
      by.has(s.raw) ? by.get(s.raw).at.push(s) : by.set(s.raw, { what, at: [s] });
    }
    const names = new Set(Object.entries(kept).filter(([n, q]) => q.file === file && by.has(q.raw)).map(([n]) => n));
    for (const [raw, q] of by) {
      let name = Object.entries(kept).find(([, k]) => k.file === file && k.raw === raw)?.[0];
      if (!name) { const base = `menu-${file}.${slug(raw.replace(HOLE, ' '))}`; name = base; for (let i = 2; names.has(name); i++) name = `${base}-${i}`; names.add(name); }
      const holes = [...raw.matchAll(HOLE)], fills = holes.map((m, i) => hole(m[1] ?? m[2], i)); let i = 0;
      const text = raw.replace(HOLE, () => `{${fills[i++].id}}`).replace(/\\"/g, '"'), long = width(text, 16);
      out.push({ name, kind: 'menu', who: PLACES[file], when: q.at.length > 1 ? `${q.what}, in ${q.at.length} places` : q.what, room: 'menu', many: '', clue: '', fills, gone: [], wide: Math.ceil(Math.max(long * 1.25, long + 40)), lines: [{ code: 'a2', text }], file, raw, holes: holes.map((m) => m[0]), at: q.at });
    }
  }
  return out;
};

/** Put a batch's changes to menus into the code. Answers what could not be done, and where tests or the wiki still say the old words. */
export const applyMenus = (batch) => {
  const failed = [], told = [];
  for (const b of batch) {
    const g = menus().find((q) => q.name === b.group), no = (why) => failed.push({ ...b, why }); if (!g) { no('these words are not in the code any more'); continue; }
    const now = g.lines[0].text; if (b.text === now && !b.off && !b.gone) continue;
    if (b.off || b.gone || b.add) { no('a menu needs its words: they can only be changed'); continue; }
    if (b.was && !b.was.includes(now)) { no(`it says something else by now: ${now}`); continue; }
    const f = faults(g, { text: b.text, own: true }); if (f.length) { no(f.join('; ')); continue; }
    const raw = b.text.replace(/"/g, '\\"').replace(/\{([a-h])\}/g, (_, id) => g.holes[g.fills.findIndex((q) => q.id === id)]), path = join(APP, `${g.file}.blood`); let s = readFileSync(path, 'utf8');
    if (menus().some((q) => q.file === g.file && q.raw === raw)) { no('something else on the same page says exactly that already'); continue; }
    for (const at of [...g.at].reverse()) s = `${s.slice(0, at.from)}"${raw}"${s.slice(at.end)}`;
    writeFileSync(path, s);
    const kept = existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) : {}; kept[g.name] = { file: g.file, raw }; writeFileSync(KEPT, `${JSON.stringify(kept, null, 1)}\n`);
    for (const d of ['tests', 'wiki', 'game/app', 'game/sim']) for (const n of readdirSync(join(root, d))) if (/\.(cjs|mjs|md)$|_tests\.blood$/.test(n) && readFileSync(join(root, d, n), 'utf8').includes(now)) told.push(`${d}/${n} still says "${now}"`);
  }
  return { failed, told };
};
