// One wiki, two places. The pages in wiki/ are what GitHub shows; this script turns them into game/app/pages.blood, which is what the game shows.
// node scripts/wiki.mjs           fill the number tables from the game's own rules, then write pages.blood
// node scripts/wiki.mjs --check   change nothing; fail if anything is out of date
// A row in the rules that ends with the comment "wiki: skip" is left out of every table.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from './words.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), check = process.argv.includes('--check');
const read = (p) => readFileSync(join(root, p), 'utf8');
const wrong = [], stale = [];
// Names and texts are in lines.txt. Put back where the game asks for them, the tables read as they always did.
const said = Object.fromEntries(parse(read('game/words/lines.txt')).groups.filter((g) => !g.many).map((g) => [g.name.toUpperCase().replace(/[.-]/g, '_'), g.lines[0]?.off ? '' : g.lines[0]?.text ?? '']));
const whole = (s) => s.replace(/\bwords\.([A-Z][A-Z0-9_]*)\b(?!\()/g, (all, n) => (n in said ? JSON.stringify(said[n]) : all));

// ── the rules, read from the source ──
const src = Object.fromEntries(['sim/items', 'sim/fittings', 'sim/state', 'sim/profile', 'sim/jobs', 'sim/chores', 'sim/sim', 'sim/player', 'sim/pots', 'sim/mobs', 'sim/doors', 'sim/chief', 'sim/weather', 'sim/ship', 'sim/food', 'sim/melee', 'sim/proofs', 'sim/clothes', 'sim/finds', 'sim/tonics', 'app/bind', 'app/panels'].map((n) => [n, whole(read(`game/${n}.blood`))]));
const rows = (file, re, want) => {
  const out = src[file].split('\n').flatMap((line) => [...line.matchAll(re)].map((m) => ({ m, skip: line.includes('wiki: skip') })));
  if (out.length < want) throw new Error(`game/${file}.blood: found ${out.length} rows for ${re}, expected at least ${want}. Has the table changed shape?`);
  return out;
};
const text = (s) => s.replace(/\\"/g, '"');
const fields = (s) => Object.fromEntries(s.split(',').map((f) => f.split(':').map((q) => q.trim())).map(([k, v]) => [k, +v]));
const items = rows('sim/items', /\brow\("((?:[^"\\]|\\.)*)", "((?:[^"\\]|\\.)*)", \.(\w+), ([\d.]+), (\d+), (\d+), (\d+), (\d+), (\d+)\)/g, 48)
  .map(({ m, skip }, id) => ({ id, skip, name: text(m[1]), note: text(m[2]), kind: m[3], weight: +m[4], value: +m[5], stack: +m[6], rarity: +m[7], a: +m[8], b: +m[9] }));
const structs = (file, name, want) => rows(file, new RegExp(`\\b${name} \\{ (\\w+: [\\d.]+[^}]*) \\}`, 'g'), want).filter((r) => !r.skip).map((r) => fields(r.m[1]));
const guns = structs('sim/items', 'GunDef', 5), breeds = structs('sim/state', 'Breed', 5), melees = structs('sim/melee', 'Melee', 5);
const wares = structs('sim/profile', 'Ware', 21), recipes = structs('sim/profile', 'Recipe', 15), upgrades = structs('sim/profile', 'Upgrade', 8), jobs = structs('sim/jobs', 'Job', 8), repairs = structs('sim/ship', 'Repair', 2);
const ids = Object.fromEntries([...src['sim/items'].matchAll(/pub const (\w+): u32 = (\d+)/g)].map((m) => [m[1], +m[2]]));
const errands = rows('sim/profile', /\berrand\("((?:[^"\\]|\\.)*)", "((?:[^"\\]|\\.)*)", \.(\w+), ([^,]+), (\d+), (\d+), (\w+), (\d+), (-?\d+)\)/g, +src['sim/profile'].match(/pub const ERRANDS: u64 = (\d+)/)[1])
  .map(({ m, skip }) => ({ skip, name: text(m[1]), text: text(m[2]), cash: +m[6], gift: ids[m[7]] ?? +m[7], n: +m[8], after: +m[9] }));
const chores = rows('sim/chores', /\bchore\("((?:[^"\\]|\\.)*)", "((?:[^"\\]|\\.)*)", \.(\w+), ([^,]+), (\d+), (\d+), (\w+), (\d+), (\d+), (\w+)\)/g, +src['sim/chores'].match(/pub const CHORES: u64 = (\d+)/)[1])
  .map(({ m, skip }) => ({ skip, name: text(m[1]), text: text(m[2]), cash: +m[6], gift: ids[m[7]] ?? +m[7], n: +m[8], after: +m[9] }));
const list = (name, file = 'app/bind') => { const m = src[file].match(new RegExp(`${name}: \\[[^\\]]*\\] = \\[([^\\]]*)\\]`)); if (!m) throw new Error(`no ${name}`); return JSON.parse(`[${m[1]}]`); };
const proofs = rows('sim/proofs', /Proof \{ name: "([^"]+)", text: "([^"]+)" \}/g, 30).map(({ m }) => ({ name: m[1], text: m[2] }));
const outfits = rows('sim/clothes', /\bOutfit \{ name: "((?:[^"\\]|\\.)*)", text: "((?:[^"\\]|\\.)*)", cash: (\d+), proof: (-?\d+) \}/g, 8).filter((r) => !r.skip).map(({ m }) => ({ name: text(m[1]), note: text(m[2]), cash: +m[3], proof: +m[4] }));

// ── words for numbers ──
const n = (x, d = 1) => String(+x.toFixed(d));
const thing = (id, k) => (k > 1 ? `${k} ${items[id].name}` : items[id].name);
const seen = (kind) => items.filter((i) => i.kind === kind && !i.skip);
const rarity = ['Common', 'Uncommon', 'Rare', 'One of a kind'];
const trips = (k) => (k === 0 ? 'from the start' : k === 1 ? 'after 1 escape' : `after ${k} escapes`);
const cost = (r) => [[r.a, r.an], [r.b, r.bn], [r.c, r.cn]].filter(([id]) => id).map(([id, k]) => thing(id, k)).join(', ');
const bench = ['any workbench', 'workbench level 1', 'workbench level 2'];
// Where a thing turns up: about the island or on its staff, or only behind a locked door.
const body = (file, fn) => { const at = src[file].indexOf(`fn Sim.${fn}(`); if (at < 0) throw new Error(`no ${fn} in game/${file}.blood`); return src[file].slice(at, src[file].indexOf('\n}', at)); };
const about = body('sim/sim', 'roll_loot') + body('sim/mobs', 'fell') + body('sim/doors', 'stray_key') + body('sim/melee', 'lay_arms') + body('sim/finds', 'scatter_finds'), vaults = body('sim/doors', 'roll_vault');
const names = Object.fromEntries(Object.entries(ids).filter(([k]) => /^[A-Z]_/.test(k)).map(([k, v]) => [v, k]));
const lies = (id, place) => new RegExp(`\\b${names[id]}\\b`).test(place);
const found = (id) => ['Part', 'Pot', 'Fit'].includes(items[id].kind) || lies(id, about) || breeds.some((b) => b.gun === id);
const source = (id) => {
  const w = wares.find((q) => q.id === id), r = recipes.find((q) => q.out === id), out = [];
  if (w) out.push(`trader ${trips(w.after)}`);
  if (r) out.push(`${bench[r.level]}${page(id) ? ', once you have read its page' : ''}: ${cost(r)}`);
  if (found(id)) out.push('found'); else if (lies(id, vaults)) out.push('found in locked rooms');
  for (const e of errands) if (e.gift === id && !out.length) out.push(`reward for the errand ${e.name}`);
  if (id === ids.H_COCO) out.push('what is left of a green coconut');
  if (id === ids.K_LIME) out.push('the workbench in the old mill, in horde mode');
  if (!out.length) wrong.push(`nothing says where to get ${items[id].name}`);
  return out.join('; ').replace(/^./, (c) => c.toUpperCase());
};
// The page a recipe is on, and the place a treasure belongs to.
const page = (id) => items.find((i) => i.kind === 'Page' && i.a === id);
const home = Object.fromEntries([...src['sim/finds'].matchAll(/Find \{ id: (\w+), place: "([^"]+)" \}/g)].map((m) => [ids[m[1]], m[2]]));
const tonics = [ids.M_PORTER, ids.M_GUNNER, ids.M_RUNNER];
const cal = ['Light', 'Shells', 'Heavy'], places = ['Muzzle', 'Sight', 'Magazine'];
const KEYS = { 36: 'Space', 37: 'Tab', 38: 'Esc', 39: 'Enter', 40: 'Shift' };
const keyName = (k) => (k < 26 ? String.fromCharCode(65 + k) : k < 36 ? String(k - 26) : KEYS[k] || [',', '.', '/', ';', "'", '[', ']', '-', '=', '`'][k - 47]);
const BUTTONS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Left stick click', 'Right stick click', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right'];
const FOES = ['Clerk', 'Auditor', 'Macaque', 'Bailiff', 'The Factor', 'The Chief Bailiff', 'Tracker', 'The Cartographer', 'Temp'];
const FOE_ALSO = ['rat', 'rat rifle sniper laser', 'monkey', 'boar pig', 'boss rat', 'boss boar pig', 'mongoose smell scent trail dog hound', 'boss rat rockets flags bombs shells artillery', 'rat ledger horde mode mill night shift temporary'];
const PARTS = { K_COB: ['60 % quieter, almost no flash', '15 % of the range'], K_HORN: ['40 % less kick', '15 % louder'], K_GLASS: ['Twice as steady when aimed, 15 % more range', 'A little slower to raise'], K_RING: ['A third tighter from the hip', 'Nothing'], K_LIME: ['Half the spread, 15 % more range, and a green line to where the shot will go', 'Whoever it touches comes for you, and the dark no longer hides you'], K_BOX: ['Half as many rounds again', '20 % slower to reload'], K_SPRING: ['30 % faster to reload', 'Nothing'] };
// More to find an item by, for the search only.
const ALSO = { H_COCO: 'hat helmet lunch shell half', M_PORTER: 'buff strength weight carry stim stimulant injector', M_GUNNER: 'buff recoil stim stimulant injector', M_RUNNER: 'buff speed faster stim stimulant injector', R_PORTER: 'blueprint schematic', R_GUNNER: 'blueprint schematic', R_RUNNER: 'blueprint schematic', R_MORION: 'blueprint schematic', T_MUSIC: 'noise loud tune', T_FLOAT: 'fragile break glass ball', T_TEAPOT: 'fragile break china', T_SUGAR: 'melt rain wet', B_STICKY: 'sticky grenade grenades semtex bomb molasses glue', C_MACHETE: 'knife blade sword', C_CUTLASS: 'pirate sword sabre blade', C_BAT: 'bat club baseball', C_OAR: 'paddle knockback heavy', C_BOTTLE: 'broken bottle smash glass', O_CRATE: 'ammo case box bullets storage', O_CHEST: 'meds case med box storage', O_HOOKS: 'keyring key ring case storage', K_COB: 'quiet silent silencer suppressor silence', K_HORN: 'recoil muzzle brake compensator', K_GLASS: 'scope sniper zoom optic', K_RING: 'hip fire iron sight laser', K_LIME: 'laser beam pointer sight aim line hip fire green', K_BOX: 'extended bigger magazine clip', K_SPRING: 'fast quick reload', B_POWDER: 'grenade bomb explosive powder tin', B_PEPPER: 'smoke gas flashbang blind', B_FLAME: 'molotov fire', M_BAND: 'heal bleed stop bleeding', M_POULT: 'heal medkit most health', M_RUM: 'stamina wind drink', F_TEA: 'teapot teacup stamina drink thirst thirsty breath energy', F_COCO: 'stamina drink water thirst thirsty', F_PURI: 'food eat hunger hungry bread', F_CAKE: 'food eat hunger hungry snack', G_PISTOL: 'pistol starting gun', G_SMG: 'smg submachine burst', G_SHOT: 'shotgun', G_CARB: 'automatic assault rifle carbine', G_BOLT: 'sniper rifle bolt', V_PLATE: 'best armour vest', P_FRAME: 'biggest best bag backpack', T_PORTRAIT: 'most valuable expensive' };
const also = (id) => ALSO[Object.keys(ALSO).find((k) => ids[k] === id)] || '';
// What each action is on a touch screen, by its name in bind.blood.
const TOUCH = { 'Limelight on, off': 'Green dot, while you hold one', Run: 'Push the left thumb further', Dodge: 'Double chevron', Creep: 'Eye', Peck: 'Beak', Reload: 'Circling arrow', 'Change rounds': 'Tap the gun in hand on the hotbar', Mend: 'Cross', Throw: 'Drag its button and let go, or tap', 'Swap throw': 'Small arrows beside the throw button', 'Use slot, throw': 'Tap it on the hotbar, or drag to throw', 'Next slot': 'Tap the one you want', ...Object.fromEntries([3, 4, 5, 6, 7, 8, 9].map((n) => [`Slot ${n}`, 'Tap it on the hotbar'])), 'Search, use': 'Gold hand', Pockets: 'Bag, top right', Map: 'Map, top right', Wiki: 'Question mark, top right', Steady: 'Right thumb', Fire: 'Right thumb, past the red ring', 'Swap gun': 'Two arrows', 'Mark a place': 'Press the map', 'Ways out': 'Tap the clock', Twirl: 'Standing still, tap with the left thumb' };

// A table is a heading row and rows of cells. `id` puts an item's picture beside the row; `also` is only for the search.
const tables = {
  guns: () => [['Gun', 'Damage', 'Fires', 'Holds', 'Rounds', 'Reload', 'Reach', 'Heard at', 'Weight', 'Price', 'Where'], ...seen('Gun').map((i) => { const g = guns[i.a]; return { id: i.id, c: [i.name, g.pellets > 1 ? `${g.dmg} each, ${g.pellets} at once` : n(g.dmg), `${g.burst === 0 ? 'while held' : g.burst === 1 ? 'one at a time' : `${g.burst} at a time`}, up to ${n(1 / g.gap)} a second`, g.mag, cal[g.cal], `${n(g.reload, 2)} s`, `${g.range} m`, `${g.noise} m`, `${n(i.weight)} kg`, i.value, source(i.id)] }; })],
  rounds: () => [['Rounds', 'What they are', 'Get through armour', 'Per pocket', 'Weight of 10', 'Price of 10', 'Where'], ...seen('Ammo').map((i) => ({ id: i.id, c: [i.name, i.note, ['', 'Poorly', 'Fairly', 'Well', 'Very well'][i.b], i.stack, `${n(i.weight * 10, 2)} kg`, i.value * 10, source(i.id)] }))],
  parts: () => [['Part', 'Goes on', 'Gives', 'Costs you', 'Price', 'Where'], ...seen('Fit').map((i) => { const k = Object.keys(PARTS).find((q) => ids[q] === i.id); if (!k) { wrong.push(`say what ${i.name} does, in PARTS in scripts/wiki.mjs`); return null; } return { id: i.id, c: [i.name, places[i.a], ...PARTS[k], i.value, source(i.id)] }; }).filter(Boolean)],
  armour: () => [['Piece', 'What it is', 'Class', 'Stops when new', 'Weight', 'Price', 'Where'], ...[...seen('Vest'), ...seen('Helm')].map((i) => ({ id: i.id, c: [i.name, `${i.kind === 'Vest' ? 'Vest' : 'Helmet'}. ${i.note}`, i.a, `${Math.round(Math.min(0.72, i.a * 0.22) * 100)} % of a hit`, `${n(i.weight)} kg`, i.value, source(i.id)] }))],
  bags: () => [['Bag', 'Extra pockets', 'Weight', 'Price', 'Where'], ...seen('Pack').map((i) => ({ id: i.id, c: [i.name, i.a, `${n(i.weight)} kg`, i.value, source(i.id)] }))],
  cases: () => [['Case', 'Makes room for', 'About it', 'Price', 'Where'], ...seen('Case').map((i) => ({ id: i.id, c: [i.name, list('CASE_BLURBS', 'app/panels')[i.a], i.note, i.value, source(i.id)] }))],
  food: () => { const rate = +src['sim/food'].match(/MEAL_RATE: f32 = ([\d.]+)/)[1]; return [['What', 'About it', 'Does', 'Weight', 'Price', 'Where'], ...seen('Food').map((i) => ({ id: i.id, c: [i.name, i.note, i.b ? `Easy wind for ${i.b} seconds` : `${i.a} health over ${Math.floor(i.a / rate)} seconds`, `${n(i.weight)} kg`, i.value, source(i.id)] }))]; },
  mending: () => [['What', 'Gives back', 'Takes', 'Also', 'Weight', 'Price', 'Where'], ...seen('Med').filter((i) => !tonics.includes(i.id)).map((i) => ({ id: i.id, c: [i.name, `${i.a} health`, `${{ 11: '1.7', 12: '3' }[i.id] || '1.4'} s`, i.b === 1 ? 'Stops bleeding' : 'Fills your wind', `${n(i.weight)} kg`, i.value, source(i.id)] }))],
  melee: () => { const does = list('MELEE_BLURBS', 'app/panels'); return [['Weapon', 'Damage', 'Swings', 'Reach', 'What it does', 'Weight', 'Price', 'Where'], ...seen('Melee').map((i) => { const m = melees[i.a]; return { id: i.id, c: [i.name, n(m.dmg), `${n(1 / m.gap)} a second`, `${n(m.reach, 2)} m`, does[i.a].replace(/^./, (c) => c.toUpperCase()), `${n(i.weight)} kg`, i.value, source(i.id)] }; })]; },
  throwables: () => [['What', 'About it', 'Weight', 'Price', 'Where'], ...seen('Pot').map((i) => ({ id: i.id, c: [i.name, i.note, `${n(i.weight)} kg`, i.value, source(i.id)] }))],
  materials: () => [['Material', 'About it', 'Used for', 'Weight', 'Price'], ...seen('Part').map((i) => { const used = [...recipes.filter((r) => [r.a, r.b, r.c].includes(i.id)).map((r) => items[r.out].name), ...[...new Set(upgrades.filter((u) => [u.a, u.b].includes(i.id)).map((u) => ['workbench', 'stash', 'gizzard', 'nest'][u.what]))].map((w) => `a better ${w}`), ...(repairs.some((r) => [r.a, r.b].includes(i.id)) ? ['the ship'] : [])]; return { id: i.id, c: [i.name, i.note, used.join(', '), `${n(i.weight)} kg`, i.value] }; })],
  tonics: () => { const does = Object.fromEntries([...src['sim/tonics'].match(/fn tonic_does[^\n]*/)[0].matchAll(/"([^"]+)"/g)].map((m, k) => [tonics[k], m[1]])); return [['Tonic', 'About it', 'Does', 'Weight', 'Where'], ...tonics.map((id) => ({ id, c: [items[id].name, items[id].note, does[id], `${n(items[id].weight)} kg`, source(id)] }))]; },
  pages: () => [['Page', 'About it', 'Teaches', 'Sells for', 'Where'], ...seen('Page').map((i) => ({ id: i.id, c: [i.name, i.note, items[i.a].name, Math.floor(i.value * 0.55), source(i.id)] }))],
  valuables: () => [['Valuable', 'About it', 'Found at', 'How rare', 'Weight', 'Sells for'], ...seen('Trade').map((i) => ({ id: i.id, c: [i.name, i.note, home[i.id] || 'Anywhere', rarity[i.rarity], `${n(i.weight)} kg`, Math.floor(i.value * 0.55)] }))],
  keys: () => [['Key', 'What it opens', 'Sells for', 'Where'], ...seen('Key').map((i) => ({ id: i.id, c: [i.name, i.note, Math.floor(i.value * 0.55), source(i.id)] }))],
  papers: () => [['Paper', 'About it'], ...seen('Quest').map((i) => ({ id: i.id, c: [i.name, i.note] }))],
  enemies: () => [['Who', 'Health', 'Armour class', 'Gun', 'Sees', 'Runs', 'Warning before attacking', 'Damage'], ...breeds.map((b, k) => { if (!FOES[k]) { wrong.push(`name enemy number ${k}, in FOES in scripts/wiki.mjs`); return null; } const g = b.gun ? guns[b.gun - 1] : null; return { also: FOE_ALSO[k], c: [FOES[k], b.hp, b.armour || 'none', b.gun ? items[b.gun].name : 'none', `${b.sight} m`, `${n(b.run)} m a second`, `${n(b.raise, 2)} s`, g?.pellets > 1 ? `${b.harm} each, ${g.pellets} at once` : n(b.harm)] }; }).filter(Boolean)],
  wares: () => [['For sale', 'How many', 'Price', 'When'], ...wares.map((w) => ({ id: w.id, c: [items[w.id].name, w.n, items[w.id].value * w.n, trips(w.after).replace(/^./, (c) => c.toUpperCase())] }))],
  recipes: () => [['Make', 'How many', 'From', 'Needs'], ...recipes.map((r) => ({ id: r.out, c: [items[r.out].name, r.n, cost(r), bench[r.level].replace(/^./, (c) => c.toUpperCase()) + (page(r.out) ? ', and its page' : '')] }))],
  jobs: () => [['Come back to', 'How many', 'Leave there', 'Needs'], ...jobs.map((j) => ({ id: j.out, c: [items[j.out].name, j.n, cost({ ...j, c: 0 }), bench[j.level].replace(/^./, (c) => c.toUpperCase())] }))],
  upgrades: () => [['Improvement', 'Rupees', 'Materials', 'What you get'], ...upgrades.map((u) => ({ c: [`${['Workbench', 'Stash', 'Gizzard', 'Nest'][u.what]}, level ${u.to}`, u.cash, cost({ ...u, c: 0 }), [['More things to make', 'Everything there is to make'], ['42 places instead of 30', '60 places'], ['Two things kept safe instead of one', 'Three things kept safe'], ['112 health', '124 health']][u.what][u.to - 1]] }))],
  repairs: () => [['Part', 'From'], ...list('REPAIR_NAMES', 'sim/ship').map((name, i) => ({ c: [name, cost({ ...repairs[i], c: 0 })] }))],
  errands: () => [['Errand', 'What to do', 'Reward', 'Opens after'], ...errands.filter((e) => !e.skip).map((e) => ({ c: [e.name, e.text, `${e.cash} rupees, ${thing(e.gift, e.n)}`, e.after < 0 ? 'Open from the start' : errands[e.after].name] }))],
  chores: () => [['Small job', 'What to do', 'Reward', 'Offered'], ...chores.filter((c) => !c.skip).map((c) => ({ c: [c.name, c.text, `${c.cash} rupees${c.gift ? `, ${thing(c.gift, c.n)}` : ''}`, trips(Math.max(c.after, 1)).replace(/^./, (q) => q.toUpperCase())] }))],
  proofs: () => [['Proof', 'How to get it'], ...proofs.map((p) => ({ c: [p.name, p.text] }))],
  clothes: () => [['Outfit', 'About it', 'How to get it'], ...outfits.map((o) => ({ c: [o.name, o.note, o.proof >= 0 ? `The proof "${proofs[o.proof].name}": ${proofs[o.proof].text}` : o.cash ? `${o.cash} rupees` : 'Yours already'] }))],
  keyboard: () => controls('ACTION_NAMES', 'HOME_KEYS', keyName, 'k'),
  controller: () => controls('BUTTON_NAMES', 'HOME_BUTTONS', (b) => BUTTONS[b], 'b'),
};
/** The game puts the player's own choice where GitHub shows the usual one: a cell may differ, as [GitHub, game]. */
function controls(names, homes, name, sign) {
  const home = list(homes);
  return [[sign === 'k' ? 'Keyboard' : 'Controller', sign === 'k' ? 'Key' : 'Button', 'On a touch screen'], ...list(names).map((a, i) => ({ c: [a, [name(home[i]), `{${sign}${i}}`], TOUCH[a] || (/^(Up|Left|Down|Right)$/.test(a) ? 'Left thumb' : /gun$/.test(a) ? 'Two arrows' : '-')] }))];
}

// ── the pages ──
const blurb = Object.fromEntries([...read('wiki/README.md').matchAll(/^- \[[^\]]+\]\(([\w-]+)\.md\): (.*)$/gm)].map((m) => [m[1], m[2]])), order = Object.keys(blurb);
for (const f of readdirSync(join(root, 'wiki'))) if (f.endsWith('.md') && f !== 'README.md' && !order.includes(f.slice(0, -3))) wrong.push(`${f} is not listed in wiki/README.md`);
const put = (path, now) => { const was = (() => { try { return read(path); } catch { return ''; } })(); if (was === now) return; stale.push(path); if (!check) writeFileSync(join(root, path), now); };

const HEAD = 'àâçèéêëîïôùûÉ';
const plain = (s, head) => {
  const t = s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|`/g, '');
  for (const c of t) if (c > '~' && (head ? !HEAD.includes(c) : c > 'ÿ' || c < '\u00a0')) throw new Error(`The game's fonts have no "${c}": ${t}`);
  if (/[|<>_*]/.test(t)) throw new Error(`Only plain text, links, bold, lists and tables work in the game: ${t}`);
  return t;
};
const out = [], done = {}, first = new Set();
for (const slug of order) {
  const path = `wiki/${slug}.md`, made = {};
  const page = read(path).replace(/<!-- table: (\w+) -->\n[\s\S]*?<!-- end -->/g, (_, name) => {
    if (!tables[name]) throw new Error(`${path}: no table called ${name}`);
    const [head, ...body] = made[name] = tables[name]();
    const line = (c) => `| ${c.map((q) => (Array.isArray(q) ? q[0] : q)).join(' | ')} |`;
    return [`<!-- table: ${name} -->`, line(head), `|${head.map(() => '---').join('|')}|`, ...body.map((r) => line(r.c)), '<!-- end -->'].join('\n');
  });
  put(path, page); done[slug] = page;
  let table = null, head = null, last = -1;
  for (const raw of page.split('\n')) {
    const l = raw.trim();
    let m;
    if (!l) continue;
    if ((m = l.match(/^<!-- table: (\w+) -->$/))) {
      const [labels, ...body] = made[m[1]];
      for (const r of body) { out.push(`|${r.id || 0}|${plain(r.c[0], true)}|${r.also || (first.has(r.id) ? '' : also(r.id))}|${r.c.slice(1).map((c, i) => `${plain(labels[i + 1])}=${Array.isArray(c) ? c[1] : plain(String(c))}`).join('|')}`); if (r.id) first.add(r.id); }
      table = m[1]; continue;
    }
    if (l === '<!-- end -->') { table = null; continue; }
    if (table) continue;
    if ((m = l.match(/^<!-- also: (.*) -->$/))) { out[last] += `|${m[1]}`; continue; }
    if ((m = l.match(/^See also: (.*)$/))) { const to = [...m[1].matchAll(/\]\(([\w-]+)\.md\)/g)].map((q) => q[1]); for (const t of to) if (!order.includes(t)) throw new Error(`${path}: no page ${t}`); out.push(`>${to.join(' ')}`); continue; }
    if ((m = l.match(/^# (.*)$/))) { last = out.push(`#${slug}|${plain(m[1], true)}|${plain(blurb[slug])}`) - 1; continue; }
    if ((m = l.match(/^## (.*)$/))) { last = out.push(`=${plain(m[1], true)}`) - 1; continue; }
    if ((m = l.match(/^(?:-|\d+\.) (.*)$/))) { out.push(`-${plain(m[1])}`); continue; }
    if (/^[<|#]/.test(l)) throw new Error(`${path}: the game cannot show this line: ${l}`);
    out.push(`.${plain(l)}`);
  }
}

// ── promises made in sentences ──
// Each is a piece of source the words rest on, and the words. If the source moves, the sentence needs reading again.
const facts = JSON.parse(read('wiki/facts.json'));
for (const [file, code, page, words] of facts) {
  if (!src[file]) src[file] = read(`game/${file}.blood`);
  if (!src[file].includes(code)) wrong.push(`${page}.md says "${words}", but game/${file}.blood no longer has: ${code}`);
  else if (!done[page]?.includes(words)) wrong.push(`${page}.md no longer says "${words}". Change it in wiki/facts.json too.`);
}

// Other words people use for things: a line is a word the pages use, then what somebody might type instead.
const words = read('wiki/words.txt').split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean).map((l) => { const [to, from] = l.split(':'); if (!from) throw new Error(`wiki/words.txt: ${l}`); return `${to.trim()}|${from.trim().replace(/[\s,]+/g, ' ')}`; });
const lit = (s) => `    r#"${s}"#,`;
put('game/app/pages.blood', `/// The wiki as the game shows it. Written by scripts/wiki.mjs from the pages in wiki/: change those, not this.
/// The first character of a line is what it is: # page, = heading, . paragraph, - list, | table row, > other pages.
namespace app

pub const PAGE_LINES: u64 = ${out.length}
pub const PAGES: [str; ${out.length}] = [
${out.map(lit).join('\n')}
]

/// A word the pages use, then others that mean it.
pub const WORD_LINES: u64 = ${words.length}
pub const WORDS: [str; ${words.length}] = [
${words.map(lit).join('\n')}
]
`);

for (const w of wrong) console.error(`wiki: ${w}`);
if (check) for (const f of stale) console.error(`wiki: ${f} is out of date. Run node scripts/wiki.mjs`);
console.log(`wiki: ${order.length} pages, ${out.length} lines${wrong.length ? `, ${wrong.length} to look at` : ''}${!check && stale.length ? `, wrote ${stale.join(', ')}` : ''}`);
if (check && (wrong.length || stale.length)) process.exit(1);
