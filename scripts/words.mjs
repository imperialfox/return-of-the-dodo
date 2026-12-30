// Everything the game says is in game/words/lines.txt. This turns it into game/words/lines.blood, and looks after it.
// node scripts/words.mjs                   check the lines, then write lines.blood
// node scripts/words.mjs --check           change nothing; fail if anything is wrong or out of date
// node scripts/words.mjs --hub FILE        write what the Words tab of the hub shows; lines that FILE did not have yet get today's date
// node scripts/words.mjs --apply FILE      put a batch of changes from the hub into lines.txt, and those to menus into the code, then write lines.blood
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOMS, faults, roomOf } from './words-rules.mjs';
import { applyMenus, menus } from './words-menus.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), SOURCE = join(root, 'game/words/lines.txt'), MADE = join(root, 'game/words/lines.blood');

// ── reading ──
export const KINDS = ['speech', 'note', 'story', 'message', 'test', 'item', 'job', 'medal', 'tip'];
const LINE = /^([a-z][2-9])(?: \(([^)]*)\))?: (.*)$/;
export const parse = (text) => {
  const groups = [], wrong = []; let g = null;
  text.split('\n').forEach((row, i) => {
    const bad = (why) => wrong.push(`lines.txt:${i + 1}: ${why}`);
    if (!row.trim() || row.startsWith('#')) return;
    let m;
    if ((m = /^\[([a-z][a-z0-9-]*\.[a-z][a-z0-9-]*)\]$/.exec(row))) { g = { name: m[1], at: i, kind: '', who: '', when: '', many: '', room: '', clue: '', gone: [], fills: [], lines: [] }; groups.push(g); }
    else if (row.startsWith('[')) { bad(`"${row}" is no name. It is [who.when], in small letters`); g = null; }
    else if (!g) bad('this stands under no name');
    else if (!g.kind) { const p = row.split(' | '); if (p.length !== 3 || !KINDS.includes(p[0]) || p.some((q) => !q.trim())) bad(`after [${g.name}] comes "kind | who | when", and the kind is one of ${KINDS.join(', ')}`); [g.kind, g.who, g.when] = [KINDS.includes(p[0]) ? p[0] : 'message', p[1] ?? '', p[2] ?? '']; }
    else if ((m = /^many: (turns|pages)$/.exec(row))) g.many = m[1];
    else if ((m = /^room: (\w+)$/.exec(row)) && ROOMS[m[1]]) g.room = m[1];
    else if ((m = /^fill: (\w+) = ([^=]+) = (.+)$/.exec(row))) g.fills.push({ id: m[1], what: m[2].trim(), like: m[3].trim() });
    else if ((m = /^clue: (.+)$/.exec(row))) g.clue = m[1];
    else if ((m = /^gone: (.+)$/.exec(row))) g.gone = m[1].trim().split(/\s+/);
    else if ((m = LINE.exec(row))) { const f = m[2] ? m[2].split(', ') : []; g.lines.push({ code: m[1], off: f.includes('off'), own: f.includes('own'), story: f.find((q) => q !== 'off' && q !== 'own') ?? '', text: m[3], at: i }); for (const q of f) if (!['off', 'own', 'ship', 'certificate'].includes(q)) bad(`"${q}" is not a label a line can have`); }
    else bad(`"${row.slice(0, 40)}" has no name. A line is "k7: The words."`);
  });
  return { groups, wrong };
};
const constant = (name) => name.toUpperCase().replace(/[.-]/g, '_');

export const verify = ({ groups, wrong }) => {
  const out = [...wrong], names = new Map(), said = new Map();
  for (const g of groups) {
    const c = constant(g.name), bad = (why, at = g.at) => out.push(`lines.txt:${at + 1}: [${g.name}] ${why}`);
    if (names.has(c)) bad(`has the same name as [${names.get(c)}]`); names.set(c, g.name);
    if (!g.kind) bad('does not say who and when');
    if (!g.many && g.lines.length !== 1) bad(`has ${g.lines.length} lines. The game asks for exactly one here, or say "many: turns"`);
    if (g.many === 'pages' && !g.lines.some((l) => !l.off)) bad('is a tale without a page');
    if (g.many && g.fills.length) bad('takes turns, and lines that do cannot have gaps yet');
    if (g.kind === 'note' && g.many !== 'turns') bad('is a note, so it needs "many: turns"');
    const codes = new Set();
    for (const l of g.lines) {
      if (codes.has(l.code)) bad(`has ${l.code} twice`, l.at); codes.add(l.code);
      if (g.gone.includes(l.code)) bad(`${l.code} was the name of a line that is gone. Take another`, l.at);
      for (const f of faults(g, l)) bad(`${l.code}: ${f}`, l.at);
      if (g.many && said.has(l.text)) bad(`${l.code} says the same as ${said.get(l.text)}`, l.at); if (g.many) said.set(l.text, `${g.name}.${l.code}`);
    }
  }
  // A medal is found by its name when it is shown to have been won.
  const medals = groups.filter((g) => g.name.startsWith('proof.')).map((g) => g.lines[0]?.text); for (const t of new Set(medals.filter((t, i) => medals.indexOf(t) !== i))) out.push(`lines.txt: two medals are called "${t}"`);
  return out;
};

// ── words that are written somewhere else ──
const CALLS = /(?:\.say|\.say_all|\bnotes\.push|\ba\.no|\ba\.remark)\(|\bToast \{ text: |\berrand\(|\bchore\(|\b(?:Proof|Outfit) \{ name: /g;
/** The strings from `i` to the bracket that closes the call, without what is inside ${}. */
const spoken = (s, i) => {
  const out = []; let deep = 1;
  while (i < s.length && deep > 0) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') break;
    if (c === "'") { i += s[i + 1] === '\\' ? 4 : 3; continue; }
    if ('([{'.includes(c)) deep++; if (')]}'.includes(c)) deep--;
    if (c === '"') {
      const asked = /[=!]=\s*$/.test(s.slice(0, i)); let t = ''; i++;
      while (i < s.length && s[i] !== '"') {
        if (s[i] === '\\') { t += s[i + 1]; i += 2; }
        else if (s[i] === '$' && s[i + 1] === '{') { let d = 1, j = i + 2; const from = j; while (j < s.length && d) { if (s[j] === '"') { j++; while (j < s.length && s[j] !== '"') j += s[j] === '\\' ? 2 : 1; } else if (s[j] === '{') d++; else if (s[j] === '}') d--; j++; } out.push(...spoken(s.slice(from, j - 1), 0)); i = j; }
        else if (s[i] === '$') { i++; while (/\w/.test(s[i] ?? '')) i++; }
        else t += s[i++];
      }
      if (!asked) out.push(t); // what a name is compared with is not said
    }
    i++;
  }
  return out;
};
export const strays = (file, text) => text.split('\n').flatMap((row, i) => row.includes('// words: skip') || /^\s*\/\//.test(row) ? [] : [...row.matchAll(file.endsWith('sim/items.blood') ? /\brow\(/g : CALLS)].flatMap((m) => spoken(row, m.index + m[0].length)).filter((t) => /[A-Za-z]{2}/.test(t)).map((t) => `${file}:${i + 1}: "${t}" is written in the code. Give it a name in game/words/lines.txt, and say words.THAT_NAME here`));
const elsewhere = () => ['sim', 'app', 'art', 'pilot'].flatMap((d) => readdirSync(join(root, 'game', d)).filter((f) => f.endsWith('.blood') && !f.endsWith('_tests.blood')).flatMap((f) => strays(`game/${d}/${f}`, readFileSync(join(root, 'game', d, f), 'utf8'))));

// ── writing lines.blood ──
const quoted = (s) => `"${s.replace(/"/g, '\\"')}"`;
export const blood = (groups) => {
  const out = ['/// Everything the game says. Written by scripts/words.mjs from game/words/lines.txt: change that, not this.', 'namespace words', ''];
  const notes = groups.filter((g) => g.kind === 'note'), live = (g) => g.lines.filter((l) => !l.off);
  for (const g of groups) {
    if (g.kind === 'note') continue;
    const c = constant(g.name), ls = live(g);
    if (g.many) out.push(`pub const ${c}: [str; ${ls.length}] = [`, ...ls.map((l) => `    ${quoted(l.text)},`), ']');
    else if (g.fills.length) out.push(`pub fn ${c}(${g.fills.map((_, i) => `a${i}: str`).join(', ')}) -> str { ${ls.length ? quoted(ls[0].text).replace(/\{(\w+)\}/g, (_, id) => `\${a${g.fills.findIndex((f) => f.id === id)}}`) : '""'} }`);
    else out.push(`pub const ${c}: str = ${ls.length ? quoted(ls[0].text) : '""'}`);
  }
  const all = notes.flatMap(live); let from = 0;
  out.push('', '/// Notes, notices and boards: all of their lines, and for each where its own begin and how many there are.', `pub const NOTES: [str; ${all.length}] = [`, ...all.map((l) => `    ${quoted(l.text)},`), ']');
  out.push(`pub const NOTES_AT: [(u64, u64); ${notes.length}] = [${notes.map((g) => { const n = live(g).length, r = `(${from}, ${n})`; from += n; return r; }).join(', ')}]`);
  notes.forEach((g, i) => out.push(`pub const ${constant(g.name)}: u64 = ${i}`));
  return out.join('\n') + '\n';
};

// ── the hub ──
/** What the Words tab shows. `was` is what it showed before, so that a new line can be told from an old one. */
export const hub = (groups, was, today, commit) => {
  const old = new Map((was?.groups ?? []).flatMap((g) => g.lines.map((l) => [`${g.name}.${l.code}`, l])));
  const now = new Set(groups.flatMap((g) => g.lines.map((l) => `${g.name}.${l.code}`)));
  const gone = [...(was?.old ?? []), ...(was?.groups ?? []).flatMap((g) => g.lines.filter((l) => !now.has(`${g.name}.${l.code}`)).map((l) => ({ group: g.name, who: g.who, kind: g.kind, code: l.code, text: l.text, at: today })))];
  return { commit, at: today, old: gone, groups: groups.map((g) => ({ name: g.name, kind: g.kind, who: g.who, when: g.when, room: roomOf(g), many: g.many, clue: g.clue, fills: g.fills, gone: g.gone, ...(g.wide && { wide: g.wide }),
    lines: g.lines.map((l) => { const o = old.get(`${g.name}.${l.code}`); return { code: l.code, text: l.text, ...(l.off && { off: true }), ...(l.own && { own: true }), ...(l.story && { story: l.story }), ...(o ? { ...(o.added && { added: o.added }), ...(o.text !== l.text ? { before: o.text, changed: today } : { ...(o.before && { before: o.before, changed: o.changed }) }) } : was ? { added: today } : {}) }; }) })) };
};

/** A batch from the hub, each change saying how a line should be: { group, code, text, off, gone, add, was: [what it may say until now] }. Answers the new file, and what could not be done. */
export const apply = (text, batch) => {
  const failed = [];
  for (const b of batch) {
    const rows = text.split('\n'), g = parse(text).groups.find((q) => q.name === b.group), l = g?.lines.find((q) => q.code === b.code), no = (why) => failed.push({ ...b, why });
    const row = (q) => { const f = [q.off && 'off', q.own && 'own', q.story].filter(Boolean); return `${q.code}${f.length ? ` (${f.join(', ')})` : ''}: ${q.text}`; };
    const next = (from, ok) => { const i = rows.findIndex((r, k) => k > from && ok(r)); return i < 0 ? rows.length : i; };
    if (!g) { no('there is no such place'); continue; }
    if (b.gone) {
      if (!l) continue;
      if (!g.many) { no('the game asks for exactly one line here. Mute it instead'); continue; }
      rows.splice(l.at, 1); const end = next(g.at, (r) => !r.trim()), k = next(g.at, (r) => r.startsWith('gone: '));
      if (k < end) rows[k] += ` ${l.code}`; else rows.splice(next(g.at + 1, (r) => LINE.test(r) || !r.trim()), 0, `gone: ${l.code}`);
    } else {
      if (!l && !b.add) { no('that line is not there any more'); continue; }
      if (!l && (g.many !== 'turns' || !/^[a-z][2-9]$/.test(b.code) || g.gone.includes(b.code))) { no('a line cannot be added there under that name'); continue; }
      if (l && b.text !== l.text && b.was && !b.was.includes(l.text)) { no(`it says something else by now: ${l.text}`); continue; }
      if (b.off && faults(g, { text: b.text, own: true, off: true }).some((f) => f.includes('cannot be muted'))) { no('it cannot be muted: the game needs something here'); continue; }
      const want = { code: b.code, story: l?.story ?? '', own: l?.own && l.text === b.text, off: !!b.off, text: b.text };
      if (faults(g, want).length) want.own = true;
      const f = l && l.text === want.text ? [] : faults(g, want); if (f.length) { no(f.join('; ')); continue; }
      if (l) rows[l.at] = row(want); else rows.splice(g.lines.length ? g.lines.at(-1).at + 1 : next(g.at, (r) => !r.trim()), 0, row(want));
    }
    text = rows.join('\n');
  }
  return { text, failed };
};

// ── from the command line ──
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? null : argv[i + 1]; }, check = argv.includes('--check');
  let text = readFileSync(SOURCE, 'utf8');
  if (opt('apply')) {
    const batch = JSON.parse(readFileSync(opt('apply'), 'utf8')).filter((b) => !b.soon), r = apply(text, batch.filter((b) => !b.group.startsWith('menu-'))), m = applyMenus(batch.filter((b) => b.group.startsWith('menu-'))); text = r.text; r.failed.push(...m.failed);
    for (const t of m.told) console.log(`words: ${t}`);
    for (const f of r.failed) console.error(`words: not done, ${f.group}.${f.code}: ${f.why}`);
    const bad = verify(parse(text)); if (!bad.length) writeFileSync(SOURCE, text); if (r.failed.length) process.exitCode = 1;
  }
  const got = parse(text), bad = [...verify(got), ...elsewhere()];
  for (const b of bad) console.error(`words: ${b}`);
  if (bad.length) process.exit(1);
  const made = blood(got.groups), was = existsSync(MADE) ? readFileSync(MADE, 'utf8') : '';
  if (check) { if (made !== was) { console.error('words: game/words/lines.blood is out of date. Run node scripts/words.mjs'); process.exit(1); } } else if (made !== was) writeFileSync(MADE, made);
  if (opt('hub')) {
    const f = opt('hub'), old = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
    writeFileSync(f, JSON.stringify(hub([...got.groups, ...menus()], old, new Date().toISOString().slice(0, 10), process.env.COMMIT ?? '')));
  }
  console.log(`words: ${got.groups.reduce((n, g) => n + g.lines.length, 0)} lines in ${got.groups.length} places`);
}
