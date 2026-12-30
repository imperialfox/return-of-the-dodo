// What a line may be: which letters, how long, and what the game fills in. scripts/words.mjs asks before it writes the game's copy, and the Words tab of the hub
// asks while Ivan types: it is published there as words-rules.js, unchanged, so nothing here may need Node.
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
  // Names and what is said about things: as long as the longest that has been seen to fit.
  name: { what: 'a name', size: 15, wide: 160, rows: 1 }, about: { what: 'the line under a name', size: 14.5, wide: 415, rows: 1 }, job: { what: 'a paper on the board', size: 15, wide: 345, rows: 3 },
  medal: { what: 'the line under a name', size: 15, wide: 365, rows: 1 }, tip: { what: 'the advice after a death', size: 15, wide: 375, rows: 3 },
  // Menus differ, so there each place brings its own limit, `wide`: a quarter more than what stands there.
  menu: { what: 'its place', size: 16, wide: 560, rows: 9 },
};
/** Kinds that the game always needs words for, so that they can be rewritten and not muted. */
export const NEEDED = ['item', 'job', 'medal', 'menu'];
export const width = (s, size) => [...s].reduce((w, c) => w + (ADVANCE[c] ?? 500), 0) * size / 1000;
/** The rows a text falls into, broken at spaces as Ui.para breaks it. */
export const wrap = (s, size, wide) => { const out = []; let row = ''; for (const w of s.split(' ')) { const next = row ? `${row} ${w}` : w; if (row && width(next, size) > wide) { out.push(row); row = w; } else row = next; } return [...out, row]; };
/** Where a place in lines.txt is shown. */
export const roomOf = (g) => g.room || (g.kind === 'story' ? (g.many ? 'page' : 'toast') : g.kind === 'note' ? 'note' : g.kind === 'speech' && g.many ? 'mutter' : g.kind === 'test' ? 'test' : 'toast');
export const example = (g, s) => s.replace(/\{(\w+)\}/g, (all, id) => g.fills.find((f) => f.id === id)?.like ?? all);

/** What is wrong with one line, in words for whoever wrote it. 
    `own`: Ivan wrote it so on purpose, so it may shout, and run on for two rows more. */
export const faults = (g, l) => {
  const out = [], t = l.text, room = ROOMS[roomOf(g)];
  if (!t.trim()) return [NEEDED.includes(g.kind) ? 'it is empty' : 'it is empty. Mute it instead'];
  if (NEEDED.includes(g.kind) && l.off) out.push('it cannot be muted: the game needs something here');
  if (t !== t.trim() || t.includes('  ')) out.push('it has a space too many');
  const odd = [...new Set([...t].filter((c) => !(c in ADVANCE)))]; if (odd.length) out.push(`the game's letters have no ${odd.join(' ')}`);
  if (/[$\\]/.test(t)) out.push('it cannot have a $ or a \\');
  if (!l.own && ['speech', 'note'].includes(g.kind) && t.includes('!')) out.push('nobody shouts: no exclamation mark');
  const holes = [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  for (const f of g.fills) if (holes.filter((h) => h === f.id).length !== 1) out.push(`it needs {${f.id}}, ${f.what}, once`);
  for (const h of holes) if (!g.fills.some((f) => f.id === h)) out.push(`the game has nothing to put in {${h}}`);
  if (/[{}]/.test(t.replace(/\{\w+\}/g, ''))) out.push('it has a stray { or }');
  const rows = wrap(example(g, t), room.size, room.wide);
  if (rows.length > room.rows + (l.own && room.rows > 1 ? 2 : 0) || rows.some((r) => width(r, room.size) > room.wide)) out.push(`it is too long for ${room.what} on a phone`);
  else if (g.wide && width(example(g, t), room.size) > Math.max(g.wide, width(example(g, g.lines?.[0]?.text ?? ''), room.size))) out.push(`it is too long for ${room.what} on a phone`);
  return out;
};
