// Everything the game says is in game/words/lines.txt. This turns it into game/words/lines.blood, and looks after it.
// node scripts/words.mjs                   check the lines, then write lines.blood
// node scripts/words.mjs --check           change nothing; fail if anything is wrong or out of date
// node scripts/words.mjs --hub FILE        write what the Words tab of the hub shows; lines that FILE did not have yet get today's date
// node scripts/words.mjs --apply FILE      put a batch of changes from the hub into lines.txt, then write lines.blood
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), SOURCE = join(root, 'game/words/lines.txt'), MADE = join(root, 'game/words/lines.blood');

// ── how long a line may be ──
// How far the pen moves for each letter, in thousandths of the size: Barlow Semi Condensed Medium, the face all of this is set in, as web/font.js measures it.
const ACCENTS = 'àâçèéêëîïôùûÈÉ';
const PEN = `200 295 286 634 495 808 619 141 272 272 379 468 227 360 238 395 507 309 480 471 505 471 472 431 478 463 291 260 468 468 468 438 791 533 540 530 544 515 487 535 560 240 507 541 488 623 587 542 522 516 533 507 507 559 529 762 526 514 476 355 395 355 432 445 202 471 492 470 492 478 326 483 487 233 227 467 213 742 487 490 497 497 341 437 322 485 445 659 449 432 408 313 169 313 492
  470 470 470 477 477 477 477 199 199 483 487 487 515 515`.split(/\s+/).map(Number);
export const ADVANCE = Object.fromEntries([...Array.from({ length: 95 }, (_, i) => String.fromCharCode(i + 32)), ...ACCENTS].map((c, i) => [c, PEN[i]]));
/** On an iPhone, the smallest picture the game is played on: the size of the letters, how wide the words may run, and in how many lines. */
export const ROOMS = {
  mutter: { what: 'a slip over somebody\'s head', size: 14, wide: 250, rows: 3 }, note: { what: 'a slip of paper', size: 15, wide: 250, rows: 3 },
  toast: { what: 'a message at the top', size: 15, wide: 560, rows: 1 }, test: { what: 'a message at the top', size: 15, wide: 730, rows: 1 },
  page: { what: 'a page of the story', size: 18, wide: 720, rows: 5 }, bell: { what: 'beside the bell of the ship', size: 14.5, wide: 340, rows: 4 }, part: { what: 'the card of a part of the ship', size: 13, wide: 340, rows: 3 },
};
export const width = (s, size) => [...s].reduce((w, c) => w + (ADVANCE[c] ?? 500), 0) * size / 1000;
/** The rows a text falls into, broken at spaces as Ui.para breaks it. */
export const wrap = (s, size, wide) => { const out = []; let row = ''; for (const w of s.split(' ')) { const next = row ? `${row} ${w}` : w; if (row && width(next, size) > wide) { out.push(row); row = w; } else row = next; } return [...out, row]; };
const roomOf = (g) => g.room || (g.kind === 'story' ? (g.many ? 'page' : 'toast') : g.kind === 'note' ? 'note' : g.kind === 'speech' && g.many ? 'mutter' : g.kind === 'test' ? 'test' : 'toast');
export const example = (g, s) => s.replace(/\{(\w+)\}/g, (all, id) => g.fills.find((f) => f.id === id)?.like ?? all);

// ── reading ──
export const KINDS = ['speech', 'note', 'story', 'message', 'test'];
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
    else if ((m = LINE.exec(row))) { const f = m[2] ? m[2].split(', ') : []; g.lines.push({ code: m[1], off: f.includes('off'), story: f.find((q) => q !== 'off') ?? '', text: m[3], at: i }); for (const q of f) if (!['off', 'ship', 'certificate'].includes(q)) bad(`"${q}" is not a label a line can have`); }
    else bad(`"${row.slice(0, 40)}" has no name. A line is "k7: The words."`);
  });
  return { groups, wrong };
};
const constant = (name) => name.toUpperCase().replace(/[.-]/g, '_');

/** What is wrong with one line, in words for whoever wrote it. The Words tab asks the same (words.js in the hub). */
export const faults = (g, l) => {
  const out = [], t = l.text, room = ROOMS[roomOf(g)];
  if (!t.trim()) return ['it is empty. Mute it instead'];
  if (t !== t.trim() || t.includes('  ')) out.push('it has a space too many');
  const odd = [...new Set([...t].filter((c) => !(c in ADVANCE)))]; if (odd.length) out.push(`the game's letters have no ${odd.join(' ')}`);
  if (/[$\\]/.test(t)) out.push('it cannot have a $ or a \\');
  if (['speech', 'note'].includes(g.kind) && t.includes('!')) out.push('nobody shouts: no exclamation mark');
  const holes = [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  for (const f of g.fills) if (holes.filter((h) => h === f.id).length !== 1) out.push(`it needs {${f.id}}, ${f.what}, once`);
  for (const h of holes) if (!g.fills.some((f) => f.id === h)) out.push(`the game has nothing to put in {${h}}`);
  if (/[{}]/.test(t.replace(/\{\w+\}/g, ''))) out.push('it has a stray { or }');
  const rows = wrap(example(g, t), room.size, room.wide);
  if (rows.length > room.rows || rows.some((r) => width(r, room.size) > room.wide)) out.push(`it is too long for ${room.what} on a phone`);
  return out;
};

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
  return out;
};

// ── words that are written somewhere else ──
const CALLS = /(?:\.say|\.say_all|\bnotes\.push|\ba\.no|\ba\.remark)\(|\bToast \{ text: /g;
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
export const strays = (file, text) => text.split('\n').flatMap((row, i) => row.includes('// words: skip') || /^\s*\/\//.test(row) ? [] : [...row.matchAll(CALLS)].flatMap((m) => spoken(row, m.index + m[0].length)).filter((t) => /[A-Za-z]{2}/.test(t)).map((t) => `${file}:${i + 1}: "${t}" is written in the code. Give it a name in game/words/lines.txt, and say words.THAT_NAME here`));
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
  return { commit, at: today, advance: ADVANCE, rooms: ROOMS, groups: groups.map((g) => ({ name: g.name, kind: g.kind, who: g.who, when: g.when, room: roomOf(g), many: g.many, clue: g.clue, fills: g.fills, gone: g.gone,
    lines: g.lines.map((l) => { const o = old.get(`${g.name}.${l.code}`); return { code: l.code, text: l.text, ...(l.off && { off: true }), ...(l.story && { story: l.story }), ...(o ? { ...(o.added && { added: o.added }), ...(o.text !== l.text ? { before: o.text, changed: today } : { ...(o.before && { before: o.before, changed: o.changed }) }) } : was ? { added: today } : {}) }; }) })) };
};

/** A batch from the hub: [{ do: 'edit' | 'mute' | 'unmute' | 'gone' | 'add', group, code, was, text }]. Answers the new file, and what could not be done. */
export const apply = (text, batch) => {
  const failed = [], notes = [];
  for (const b of batch) {
    const rows = text.split('\n'), g = parse(text).groups.find((q) => q.name === b.group), l = g?.lines.find((q) => q.code === b.code), no = (why) => failed.push({ ...b, why });
    if (!g) { no('there is no such place'); continue; }
    if (b.do !== 'add' && !l) { no('that line is not there any more'); continue; }
    const row = (q) => `${q.code}${q.off || q.story ? ` (${[q.off && 'off', q.story].filter(Boolean).join(', ')})` : ''}: ${q.text}`;
    if (b.do === 'edit') { if (b.was !== undefined && b.was !== l.text) { no(`it says something else by now: ${l.text}`); continue; } const f = faults(g, { ...l, text: b.text }); if (f.length) { no(f.join('; ')); continue; } rows[l.at] = row({ ...l, text: b.text }); }
    else if (b.do === 'mute' || b.do === 'unmute') rows[l.at] = row({ ...l, off: b.do === 'mute' });
    else if (b.do === 'gone') {
      if (!g.many) { no('the game asks for exactly one line here. Mute it instead'); continue; }
      rows.splice(l.at, 1); const k = rows.findIndex((r, i) => i > g.at && r.startsWith('gone: ')), end = rows.findIndex((r, i) => i > g.at && !r.trim());
      if (k > 0 && (end < 0 || k < end)) rows[k] += ` ${l.code}`; else rows.splice(rows.findIndex((r, i) => i > g.at + 1 && (LINE.test(r) || !r.trim())), 0, `gone: ${l.code}`);
    } else if (b.do === 'add') {
      if (g.many !== 'turns') { no('there is room for one line only here'); continue; }
      const f = faults(g, { text: b.text }); if (f.length) { no(f.join('; ')); continue; }
      const taken = new Set([...g.gone, ...g.lines.map((q) => q.code)]); let code = b.code; for (let k = 0; !code || taken.has(code); k++) code = 'abcdefghjkmnpqrstuvwxyz'[(b.text.length * 7 + k * 5) % 23] + '23456789'[(b.text.length + (k * 5 / 23 | 0)) % 8];
      if (!/^[a-z][2-9]$/.test(code)) { no('that is no name for a line'); continue; }
      rows.splice((g.lines.at(-1)?.at ?? rows.findIndex((r, i) => i > g.at && !r.trim()) - 1) + 1, 0, row({ code, text: b.text })); if (b.code !== code) notes.push({ ...b, code });
    } else { no('nothing is known of doing that'); continue; }
    text = rows.join('\n');
  }
  return { text, failed, notes };
};

// ── from the command line ──
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? null : argv[i + 1]; }, check = argv.includes('--check');
  let text = readFileSync(SOURCE, 'utf8');
  if (opt('apply')) {
    const r = apply(text, JSON.parse(readFileSync(opt('apply'), 'utf8'))); text = r.text;
    for (const f of r.failed) console.error(`words: not done, ${f.do} ${f.group}.${f.code ?? 'new'}: ${f.why}`);
    const bad = verify(parse(text)); if (!bad.length) writeFileSync(SOURCE, text); if (r.failed.length) process.exitCode = 1;
  }
  const got = parse(text), bad = [...verify(got), ...elsewhere()];
  for (const b of bad) console.error(`words: ${b}`);
  if (bad.length) process.exit(1);
  const made = blood(got.groups), was = existsSync(MADE) ? readFileSync(MADE, 'utf8') : '';
  if (check) { if (made !== was) { console.error('words: game/words/lines.blood is out of date. Run node scripts/words.mjs'); process.exit(1); } } else if (made !== was) writeFileSync(MADE, made);
  if (opt('hub')) {
    const f = opt('hub'), old = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
    writeFileSync(f, JSON.stringify(hub(got.groups, old, new Date().toISOString().slice(0, 10), process.env.COMMIT ?? '')));
  }
  console.log(`words: ${got.groups.reduce((n, g) => n + g.lines.length, 0)} lines in ${got.groups.length} places`);
}
