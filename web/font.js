// Rasterises the typefaces and the drawn symbols into one sheet, and measures it for the Blood side.
const W = 2048, H = 1664, GLYPHS = 224;
// The display face is large, so it carries only the accents the island's French and Creole names use.
const ACCENTS = 'àâçèéêëîïôùûÈÉ';

// Symbols on a 100 by 100 board, in the order of the S_ constants in game/app/hud.blood.
// 'f' fills, 's' strokes at the given width, 'x' cuts out.
const SYMBOLS = [
  [['f', 'M50 90C20 66 8 50 8 33A21 21 0 0 1 50 26A21 21 0 0 1 92 33C92 50 80 66 50 90Z']],
  [['f', 'M88 8C50 10 22 30 20 66L10 90L18 94L28 74C64 76 88 48 88 8Z'], ['x', 'M28 74C36 56 50 40 68 28', 5]],
  [['f', 'M50 6C66 32 80 46 80 64A30 30 0 0 1 20 64C20 46 34 32 50 6Z']],
  [['f', 'M22 36H78L92 92H8Z'], ['s', 'M36 36A14 16 0 1 1 64 36', 9]],
  [['f', 'M50 8C24 8 10 24 10 46C10 60 16 68 26 73V90H74V73C84 68 90 60 90 46C90 24 76 8 50 8Z'], ['x', 'M33 50m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 9], ['x', 'M67 50m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 9], ['x', 'M42 78V92M58 78V92', 5]],
  [['s', 'M50 50m-38 0a38 38 0 1 0 76 0a38 38 0 1 0-76 0', 11], ['s', 'M50 28V52L66 60', 10]],
  [['f', 'M30 92C20 78 12 66 8 54C6 46 16 42 20 50L28 60V20C28 11 40 11 40 20V44V12C40 3 53 3 53 12V44V16C53 7 65 7 65 16V46V26C65 18 77 18 77 26V62C77 78 72 84 68 92Z']],
  [['s', 'M80 34A35 35 0 1 0 85 56', 12], ['f', 'M92 12V44H60Z']],
  [['s', 'M14 20L42 50L14 80M50 20L78 50L50 80', 14]],
  [['f', 'M6 34C22 14 52 12 72 28C90 34 96 52 90 76C82 60 70 56 56 58C38 62 18 56 6 34Z'], ['x', 'M12 38C36 46 56 42 78 46', 5], ['x', 'M44 30m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 5]],
  [['s', 'M6 50C22 24 78 24 94 50C78 76 22 76 6 50Z', 9], ['f', 'M50 50m-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0']],
  [['s', 'M12 34H78M88 66H22', 11], ['f', 'M66 12L94 34L66 56Z'], ['f', 'M34 44L6 66L34 88Z']],
  [['f', 'M36 10H64V36H90V64H64V90H36V64H10V36H36Z']],
  [['s', 'M20 20L80 80M80 20L20 80', 15]],
  [['s', 'M12 54L38 80L88 22', 15]],
  [['f', 'M50 50m-42 0a42 42 0 1 0 84 0a42 42 0 1 0-84 0'], ['x', 'M34 30H68M34 44H68M36 30C58 30 58 56 36 56L60 78', 7]],
  [['f', 'M16 44H84V92H16Z'], ['s', 'M30 46V30A20 20 0 0 1 70 30V46', 11], ['x', 'M50 60V76', 9]],
  [['f', 'M18 38C18 26 26 22 36 22H64C74 22 82 26 82 38V92H18Z'], ['s', 'M36 24V16C36 8 64 8 64 16V24', 8], ['x', 'M32 64H68', 7], ['x', 'M50 58V72', 7]],
  [['f', 'M6 20L34 10L66 22L94 10V80L66 92L34 80L6 90Z'], ['x', 'M34 12V80M66 22V90', 5]],
  [['f', 'M20 12H42V88H20ZM58 12H80V88H58Z']],
  [['s', 'M50 50C50 40 64 42 62 54C60 70 34 70 32 50C30 26 66 20 78 42', 10], ['s', 'M50 50C50 60 36 58 38 46C40 30 66 30 68 50C70 74 34 80 22 58', 10]],
  [['f', 'M50 6L88 20V48C88 70 72 86 50 94C28 86 12 70 12 48V20Z']],
  [['f', 'M34 40C34 22 42 10 50 6C58 10 66 22 66 40V78H34Z'], ['f', 'M30 82H70V94H30Z']],
  [['f', 'M8 10H54V26H24V74H54V90H8Z'], ['f', 'M36 40H64V22L94 50L64 78V60H36Z']],
  [['f', 'M24 56A18 18 0 0 1 24 20A24 24 0 0 1 70 18A19 19 0 0 1 76 56Z'], ['s', 'M30 68L24 86M52 68L46 86M74 68L68 86', 8]],
  [['s', 'M10 26H64M80 26H90M10 50H24M40 50H90M10 74H54M70 74H90', 11]],
  [['s', 'M8 38H58A13 13 0 1 0 46 22M8 58H78A13 13 0 1 1 66 74M8 78H40', 10]],
  [['f', 'M28 12H72V64H28Z'], ['f', 'M8 62H92V78H8Z'], ['x', 'M28 52H72', 7]],
  [['s', 'M24 8V94', 11], ['f', 'M24 10C44 0 58 22 88 12V54C58 64 44 42 24 52Z']],
  [['f', 'M26 12L86 50L26 88Z']],
  [['f', 'M42 6H58L61 20L71 24L83 16L94 27L86 39L90 49L94 58L80 61L76 71L84 83L73 94L61 86L58 94H42L39 80L29 76L17 84L6 73L14 61L6 58V42L20 39L24 29L16 17L27 6L39 14Z'], ['x', 'M50 50m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0', 17]],
  [['f', 'M8 28H28L36 14H64L72 28H92V84H8Z'], ['x', 'M50 55m-15 0a15 15 0 1 0 30 0a15 15 0 1 0-30 0', 8]],
  [['f', 'M50 50m-43 0a43 43 0 1 0 86 0a43 43 0 1 0-86 0'], ['x', 'M36 40C36 22 66 22 65 40C64 50 50 50 50 62M50 74V76', 10]],
  [['f', 'M4 18C20 10 38 12 47 22V88C36 78 20 78 4 84ZM96 18C80 10 62 12 53 22V88C64 78 80 78 96 84Z']],
  [['f', 'M20 8H82V92H20Z'], ['x', 'M34 30H68M34 48H68M34 66H56', 7]],
  [['f', 'M50 36m-28 0a28 28 0 1 0 56 0a28 28 0 1 0-56 0'], ['f', 'M30 58L22 94L50 80L78 94L70 58Z'], ['x', 'M38 36L47 45L63 27', 7]],
  [['f', 'M10 10H74L90 26V90H10Z'], ['x', 'M30 14V34H64V14M28 88V58H72V88', 7]],
  [['f', 'M6 6H50V94H6Z'], ['x', 'M23 80H33', 9], ['f', 'M58 41H74V26L98 50L74 74V59H58Z']],
  [['s', 'M50 50m-32 0a32 32 0 1 0 64 0a32 32 0 1 0-64 0', 9], ['f', 'M50 50m-11 0a11 11 0 1 0 22 0a11 11 0 1 0-22 0'], ['s', 'M50 4V26M50 74V96M4 50H26M74 50H96', 9]],
  [['f', 'M6 14H94V86H6Z'], ['x', 'M22 34L40 50L22 66M50 68H74', 9]],
  [['f', 'M8 10H92V72H52L30 94V72H8Z'], ['x', 'M50 22V44M50 56V60', 10]],
  [['s', 'M10 36V10H36M64 10H90V36M90 64V90H64M36 90H10V64', 12]],
  [['s', 'M8 26H92M8 50H92M8 74H92', 8], ['f', 'M56 13H72V39H56ZM24 37H40V63H24ZM62 61H78V87H62Z']],
  // The groups in Settings that have none of the symbols above: sound, picture, on screen, controls. Then back, and on.
  [['f', 'M6 36H26L50 14V86L26 64H6Z'], ['s', 'M64 36C72 44 72 56 64 64M76 22C92 38 92 62 76 78', 9]],
  [['f', 'M6 14H94V86H6Z'], ['x', 'M14 76L38 44L54 64L66 52L86 76', 8], ['x', 'M68 33m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 9]],
  [['s', 'M8 14H92V86H8Z', 9], ['f', 'M20 26H52V36H20ZM20 42H40V50H20ZM62 62H82V76H62Z']],
  [['f', 'M28 24H72C90 24 98 58 94 74C91 86 78 84 70 70H30C22 84 9 86 6 74C2 58 10 24 28 24Z'], ['x', 'M30 38V54M22 46H38M66 42V42.1M74 52V52.1', 8]],
  [['s', 'M62 16L28 50L62 84', 14]],
  [['s', 'M38 16L72 50L38 84', 14]],
];

// Drawings with colours of their own, for the health bar: how wide and high in the interface's units, then the strokes of a pen. In the order of the D_ constants in
// game/app/vitals.blood, from place FIRST among the symbols. The host only holds the pictures; which one, where and how much of it is the game's affair.
const FIRST = 96, INK = '#10201f', GOLD = '#f0b13e';
/** `d` filled, then lined. */
const shape = (g, d, fill, line, width) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (line) { g.strokeStyle = line; g.lineWidth = width; g.stroke(p); } };
const dot = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };
/** The feathers of the dodo's head, looking left, in greys to be coloured. The face goes over them. */
const nape = (g) => {
  g.translate(102, 9); g.scale(-1, 1);
  shape(g, 'M12 36C2 34 -4 26 -5 18C1 22 6 22 10 21C5 14 5 6 8 0C12 7 17 11 22 12C23 4 28 -3 35 -5C33 2 35 9 40 15Z', '#fff', INK, 2.4);
  shape(g, 'M8 74C0 40 12 12 38 12C56 12 62 26 60 44C58 60 58 70 62 80C46 90 20 88 8 74Z', '#d8d8d8', INK, 2.6);
  shape(g, 'M10 70C4 46 12 24 26 16C18 34 20 58 32 80C22 82 14 78 10 70Z', '#8f8f8f'); shape(g, 'M16 40q6 6 11 0M14 52q6 7 12 0M17 64q6 7 12 0', null, '#fff', 2.2);
};
/** Its face and what it wears: calm, worried or dizzy. Three separate heads, because a face is no place for a slider. */
const head = (mood) => (g) => {
  g.translate(102, 9); g.scale(-1, 1);
  shape(g, 'M46 34C62 24 84 28 92 44C98 56 94 68 88 74C84 62 74 60 62 62C50 64 42 50 46 34Z', '#f6c93d', INK, 2.6);
  shape(g, 'M72 30C86 32 94 42 95 54C95 64 92 70 88 74C84 63 77 60 70 61C77 52 78 40 72 30Z', '#a83a1e'); shape(g, 'M80 37C87 41 90 48 90 55', null, '#e58a62', 3);
  shape(g, 'M50 61C58 64 68 62 76 63C70 71 56 72 48 66Z', '#dca02c', INK, 2.2); dot(g, 61, 40, 1.8, INK);
  dot(g, 40, 34, 13.2, INK); dot(g, 40, 34, 10.8, '#fffdf5');
  if (mood < 2) { dot(g, 43 - mood, 35 + mood, 6.6, '#ef9a22'); dot(g, 44 - mood, 35 + mood, 3.6, INK); dot(g, 45.5 - mood, 33 + mood, 1.4, '#fff'); shape(g, mood ? 'M27 31Q38 17 53 21L53 27Q40 25 28 36Z' : 'M28 26Q39 16 52 25L52 28Q40 22 28 31Z', '#3a3f4a', INK, 1.6); }
  else shape(g, 'M34 28L46 40M46 28L34 40', null, INK, 3.6);
  if (mood) { g.save(); g.translate(22, 62); g.rotate(-0.42); shape(g, 'M-10 -5H11V4H-10Z', '#f3dcb4', INK, 1.6); shape(g, 'M-3 -4v7M4 -4v7', null, '#c9a878', 1.4); g.restore(); }
  shape(g, 'M4 76C20 88 46 90 66 80L69 91C46 102 16 100 1 88Z', mood === 2 ? '#e0573f' : GOLD, INK, 2.6);
};
/** The long body, 228 by 31, round at its tail end. */
const body = (g) => { g.beginPath(); g.roundRect(0, 0, 228, 31, [0, 15.5, 15.5, 0]); g.clip(); };
const DRAWINGS = [
  [108, 112, head(0)], [108, 112, head(1)], [108, 112, head(2)],
  // Its coat, in greys to be coloured, and the skin under it.
  [228, 31, (g) => { body(g); for (let row = 3; row >= 0; row--) for (let i = 0; i < 21; i++) { const x = 236 - i * 12 - (row % 2) * 6, y = row * 9 - 4; shape(g, `M${x - 7} ${y}h14v5a7 8 0 0 1 -14 0Z`, row % 2 ? '#c4c4c4' : '#fff', '#6f6f6f', 1.6); } }],
  [228, 31, (g) => { body(g); g.fillStyle = '#e6a591'; g.fillRect(0, 0, 228, 31); g.fillStyle = '#cf8a76'; g.fillRect(0, 21, 228, 10); for (let i = 0; i < 16; i++) dot(g, 9 + i * 14, 9 + (i % 3) * 6, 1.5, '#c07561'); }],
  // Its tail, and a foot.
  [52, 50, (g) => { g.translate(10, 3); shape(g, 'M-8 24C6 26 10 12 6 2C16 6 18 14 16 20C24 16 27 8 24 0C33 6 33 18 26 25C31 25 35 23 37 20C38 31 28 40 14 38L-8 36Z', '#fbf6ea', INK, 2.6); }],
  [22, 20, (g) => { shape(g, 'M11 3v12m-6 0h12', null, '#07100f', 7.4); shape(g, 'M11 3v12m-6 0h12', null, GOLD, 4); }],
  // One stroke of a feather from the upper side of its quill, and one from the lower, which is in the shade. In greys, to be coloured.
  ...['#fff', '#d2d2d2'].map((fill, i) => [32, 21, (g) => { if (i) { g.translate(0, 21); g.scale(1, -1); } shape(g, 'M2 20C5 6 15 2 29 2C30 9 19 14 11 20Z', fill, '#8b8b8b', 1); }]),
  [108, 112, nape],
];

export async function makeFont(gl) {
  await Promise.all([document.fonts.load('100px "Lilita One"', 'Dodo'), document.fonts.load('500 100px "Barlow Semi Condensed"', 'Dodo'), document.fonts.load('100px "Special Elite"', 'Dodo'), document.fonts.load('100px "Reenie Beanie"', 'Dodo')]);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'alphabetic'; g.lineJoin = g.lineCap = 'round';
  const table = new Float32Array(GLYPHS * 9 * 5), pad = 4;
  let x = pad, y = pad, row = 0;
  const place = (w, h) => { if (x + w + pad > W) { x = pad; y += row + pad; row = 0; } const at = [x, y]; x += w + pad; row = Math.max(row, h); return at; };
  const faces = [['"Lilita One"', 120], ['500 {} "Barlow Semi Condensed"', 72], null, ['"Special Elite"', 38], ['"Reenie Beanie"', 56]]; // the drawn symbols are the third, and the last two write on the Company's map
  faces.forEach((made, f) => {
    if (!made) return;
    const [face, em] = made;
    g.font = face.includes('{}') ? face.replace('{}', `${em}px`) : `${em}px ${face}`;
    for (let i = 0; i < GLYPHS; i++) {
      const code = i + 32;
      if (code > 126 && code < 160) continue;
      const s = String.fromCharCode(code), m = g.measureText(s), o = (f * GLYPHS + i) * 9;
      table[o] = m.width / em;
      const l = Math.ceil(m.actualBoundingBoxLeft) + 2, r = Math.ceil(m.actualBoundingBoxRight) + 2, a = Math.ceil(m.actualBoundingBoxAscent) + 2, d = Math.ceil(m.actualBoundingBoxDescent) + 2;
      if (l + r <= 4 || a + d <= 4 || code > 126 && f !== 1 && !ACCENTS.includes(s)) continue;
      const [px, py] = place(l + r, a + d);
      g.fillText(s, px + l, py + a);
      table.set([-l / em, -a / em, r / em, d / em, px / W, py / H, (px + l + r) / W, (py + a + d) / H], o + 1);
    }
  });
  const em = 84;
  SYMBOLS.forEach((parts, i) => {
    const [px, py] = place(em + 8, em + 8), o = (2 * GLYPHS + i) * 9;
    g.save(); g.translate(px + 4, py + 4); g.scale(em / 100, em / 100);
    for (const [how, d, width] of parts) {
      const p = new Path2D(d);
      g.globalCompositeOperation = how === 'x' ? 'destination-out' : 'source-over';
      if (how === 'f') g.fill(p); else { g.lineWidth = width; g.stroke(p); }
    }
    g.restore();
    const e = 4 / em;
    table.set([1, -e, -1 - e, 1 + e, e, px / W, py / H, (px + em + 8) / W, (py + em + 8) / H], o);
  });
  DRAWINGS.forEach(([w, h, draw], i) => {
    const fine = 2.2, pw = Math.ceil(w * fine), ph = Math.ceil(h * fine), [px, py] = place(pw, ph);
    g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip(); g.translate(px, py); g.scale(fine, fine); draw(g); g.restore();
    table.set([w / h, 0, -1, w / h, 0, px / W, py / H, (px + pw) / W, (py + ph) / H], (2 * GLYPHS + FIRST + i) * 9);
  });
  if (y + row > H) throw new Error('The glyph sheet overflowed.');
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  c.width = c.height = 1; // Safari keeps canvas memory until told otherwise.
  return { texture: t, table };
}
