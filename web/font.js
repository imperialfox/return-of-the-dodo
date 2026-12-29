// Rasterises the typefaces and the drawn symbols into one sheet, and measures it for the Blood side.
const W = 2048, GLYPHS = 224;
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
];

export async function makeFont(gl) {
  await Promise.all([document.fonts.load('100px "Lilita One"', 'Dodo'), document.fonts.load('500 100px "Barlow Semi Condensed"', 'Dodo'), document.fonts.load('100px "Special Elite"', 'Dodo'), document.fonts.load('100px "Reenie Beanie"', 'Dodo')]);
  const c = document.createElement('canvas'); c.width = W; c.height = 1024;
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
      table.set([-l / em, -a / em, r / em, d / em, px / W, py / 1024, (px + l + r) / W, (py + a + d) / 1024], o + 1);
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
    table.set([1, -e, -1 - e, 1 + e, e, px / W, py / 1024, (px + em + 8) / W, (py + em + 8) / 1024], o);
  });
  if (y + row > 1024) throw new Error('The glyph sheet overflowed.');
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
