// GLSL only. The uniform block mirrors `Scene.lens` in game/art/scene.blood.
const FRAME = `
layout(std140) uniform Frame {
  mat4 uView; mat4 uSunView;
  vec4 uEye;      // xyz, time
  vec4 uSunDir;   // xyz, storm
  vec4 uSunCol;   // rgb, exposure
  vec4 uSky;      // rgb, wetness
  vec4 uBounce;   // rgb, wind
  vec4 uMe;       // xyz, yaw
  vec4 uCone;     // half angle, near radius, darkness, map
  vec4 uHurt;     // hurt, low health, steady aim, fog density
  vec4 uFog;      // rgb, camera distance
  vec4 uHole;     // player on screen xy, radius, depth
  vec4 uMisc;     // how plainly sunbeams show, daylight indoors, shadow half width, lens
  vec4 uTurn; /* sin and cos of the camera's turn, how wide treetops part round a dodo indoors, width over height of the picture */ vec4 uTiltK; /* tilt 2, mist, map */ vec4 uGaps[3]; // the same as uHole for three animals in sight
  vec4 uRoom;     // the walls round the dodo: least x and z, greatest x and z
  vec4 uEdge;     // the borders of the picture: how red they are for bleeding, and how far they have closed in while aiming; then nothing, and how dry the swamp's arms are
};`;

const LIGHT = `
uniform highp sampler2DShadow uShadow;
uniform highp sampler2D uNoise;
uniform vec4 uLamps[24]; // place and reach; colour and how evenly it fills a room; the room that holds it in
uniform highp sampler2D uCaster; uniform float uFine;
uniform int uLampCount;
float shadow(vec3 p, vec3 n) {
  vec4 q = uSunView * vec4(p + n * 0.05 + uSunDir.xyz * 0.03, 1.0);
  vec3 c = q.xyz * 0.5 + 0.5;
  vec2 e = abs(q.xy);
  if (max(e.x, e.y) > 0.98 || c.z > 1.0) return 1.0;
#if PLAIN
  float s = texture(uShadow, vec3(c.xy, c.z - 0.0014));
#else
  // One dot of the map, and the reach of the search, which stays the same on the ground however fine the map.
  float t = 1.0 / DOTS, k = DOTS / 2048.0, s = 0.0;
  float a = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 r = vec2(cos(a), sin(a)) * t;
  if (uFine > 0.5) {
    // Sharp where a thing touches the ground, soft where its shadow falls from high up: first ask how far above the shade the thing is.
    r *= k;
    vec4 z = vec4(texture(uCaster, c.xy + r * 9.0).r, texture(uCaster, c.xy - r * 9.0).r, texture(uCaster, c.xy + vec2(-r.y, r.x) * 5.0).r, texture(uCaster, c.xy + vec2(r.y, -r.x) * 5.0).r);
    vec4 on = step(z, vec4(c.z - 0.0012)); float n4 = dot(on, vec4(1.0));
    // Many taps in a turned spiral, or two in open sun; the bias grows with the reach, or a slope would shade itself. The taps are written out one by one
    // (see spiral below): the very same taps in a loop whose length is only known at the point made a whole picture twice as slow on an M1 Pro.
    if (n4 > 0.5) { float wide = clamp((c.z - dot(z, on) / n4) * 68.0 * 0.050 * 1024.0 / uMisc.z, 1.2, 11.0), bias = 0.0007 + wide * 0.00016; MANY_TAPS }
    else { float wide = 1.2, bias = 0.0007 + wide * 0.00016; TWO_TAPS }
  } else {
    // Rotated four-tap over hardware 2x2: soft without banding.
    r *= 1.5;
    s += texture(uShadow, vec3(c.xy + r, c.z - 0.0009));
    s += texture(uShadow, vec3(c.xy - r, c.z - 0.0009));
    s += texture(uShadow, vec3(c.xy + vec2(-r.y, r.x), c.z - 0.0009));
    s += texture(uShadow, vec3(c.xy + vec2(r.y, -r.x), c.z - 0.0009));
    s *= 0.25;
  }
#endif
  // Cloud shadows sliding over the island.
  if (uCone.w < 0.5) {
    float cl = texture(uNoise, p.xz * 0.0065 + uEye.w * vec2(0.0035, 0.0012)).r;
    s *= mix(1.0, smoothstep(0.36, 0.56, cl), 0.55);
  }
  return s;
}
// The glint is the colour and strength of the highlight, the edge how much light gathers along the outline: cloth has next to none, metal has it all.
// On a leaf, two looks at the map are enough: it is small, it moves, and its neighbours hide the grain. Leaves lie many deep, so this is where the dots go.
float dapple(vec3 p, vec3 n) {
#if PLAIN
  return shadow(p, n);
#else
  vec4 q = uSunView * vec4(p + n * 0.05 + uSunDir.xyz * 0.03, 1.0);
  vec3 c = q.xyz * 0.5 + 0.5;
  if (max(abs(q.x), abs(q.y)) > 0.98 || c.z > 1.0) return 1.0;
  float a = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 r = vec2(cos(a), sin(a)) * (1.6 / 2048.0);
  return 0.5 * (texture(uShadow, vec3(c.xy + r, c.z - 0.0010)) + texture(uShadow, vec3(c.xy - r, c.z - 0.0010)));
#endif
}
vec3 lit(vec3 base, vec3 n, vec3 p, float rough, float ao, float leaf, float rim, vec3 glint, float edge) {
  vec3 v = normalize(uEye.xyz - p);
  float nl = dot(n, uSunDir.xyz);
  // What faces away from the sun is dark whether or not something stands in between.
#ifdef LEAFY
  float sh = dapple(p, n);
#else
  float sh = leaf > 0.5 ? dapple(p, n) : nl <= 0.0 ? 0.0 : shadow(p, n);
#endif
  float wrap = mix(max(nl, 0.0), max((nl + 0.35) / 1.35, 0.0), leaf);
  vec3 sun = uSunCol.rgb * wrap * sh;
  vec3 hemi = mix(uBounce.rgb, uSky.rgb, n.y * 0.5 + 0.5) * ao;
  vec3 h = normalize(v + uSunDir.xyz);
  float g = mix(120.0, 4.0, sqrt(rough));
  float spec = pow(max(dot(n, h), 0.0), g) * (g + 8.0) * 0.04 * (1.0 - rough) * step(0.0, nl) * sh;
  float fr = pow(1.0 - min(abs(dot(n, v)), 1.0), 4.0) * (1.0 - leaf * 0.85) * edge;
  // Shade keeps the colour of the sky instead of going black.
  hemi += (1.0 - uCone.w) * uSky.rgb * vec3(0.60, 0.66, 0.92) * 0.36 * ao * (1.0 - sh * max(nl, 0.0));
  vec3 c = base * (sun + hemi) + uSunCol.rgb * glint * spec * 0.55 + uSky.rgb * fr * (0.10 + (1.0 - rough) * 0.5) * ao;
  c += base * uSunCol.rgb * leaf * sh * pow(max(dot(-v, uSunDir.xyz), 0.0), 3.0) * 0.5;
  c += rim * fr * uSunCol.rgb * 0.25;
  for (int i = 0; i < uLampCount; i++) {
    vec4 a = uLamps[i * 3], b = uLamps[i * 3 + 1], w = uLamps[i * 3 + 2];
    vec3 d = a.xyz - p;
    float l2 = dot(d, d), k = clamp(1.0 - l2 / (a.w * a.w), 0.0, 1.0);
    if (k > 0.0) {
      float l = sqrt(l2);
      // Walls stop it: what burns in a room lights that room.
      vec2 out_ = max(max(w.xy - p.xz, p.xz - w.zw), 0.0);
      k *= k * smoothstep(0.45, 0.05, max(out_.x, out_.y));
      c += base * b.rgb * k * mix((max(dot(n, d / l), 0.0) * 0.8 + 0.2) / (1.0 + l2 * 0.35), ao * (0.75 + 0.25 * n.y), b.w);
    }
  }
  return c;
}
vec3 lit(vec3 base, vec3 n, vec3 p, float rough, float ao, float leaf, float rim) { return lit(base, n, p, rough, ao, leaf, rim, vec3(1.0), 1.0); }
vec3 fogged(vec3 c, vec3 p) {
  float d = length(uEye.xyz - p) - uFog.w;
  float f = 1.0 - exp(-max(d + 6.0, 0.0) * uHurt.w * 2.2);
  // Air: what lies further up the picture pales toward the light.
  float air = step(uCone.w, 0.5) * (1.0 - uTiltK.z);
  c = mix(c, uSky.rgb * 0.50 + uSunCol.rgb * 0.12, air * 0.20 * smoothstep(1.5, 11.0, d));
  c = mix(c, uFog.rgb * (uSky.rgb * 0.7 + uSunCol.rgb * 0.12), f * step(uCone.w, 0.5));
  // Mist thickens away from the dodo and drifts in banks.
  if (uTiltK.z > 0.0) {
    float bank = texture(uNoise, p.xz * 0.021 + uEye.w * vec2(0.006, 0.002)).r - 0.5;
    float m = smoothstep(4.0, 13.5, length(p.xz - uMe.xz) + bank * 7.0) * 0.86 + 0.07;
    c = mix(c, (vec3(0.80, 0.86, 0.88) + bank * 0.12) * (uSky.rgb * 0.78 + uSunCol.rgb * 0.24), m * uTiltK.z);
  }
  return c;
}`;

// How much detail, as numbers the compiler sees, so that what a level leaves out costs nothing. DOTS is the side of the shadow map, as LEVELS in gl.js has it for that grade.
export const GRADES = { plain: '#define PLAIN 1\n#define NOOKS 9\n#define DOTS 1024.0\n', full: '#define PLAIN 0\n#define NOOKS 9\n#define DOTS 2048.0\n', rich: '#define PLAIN 0\n#define NOOKS 16\n#define DOTS 4096.0\n' };
/** `n` taps in a spiral, each turned by the golden angle from the last, as lines for the shader. */
const spiral = (n) => `${Array.from({ length: n }, (_, i) => `s += texture(uShadow, vec3(c.xy + r * (wide * ${Math.sqrt((i + 0.5) / n).toFixed(5)}), c.z - bias));${i < n - 1 ? ' r = vec2(-0.7374 * r.x - 0.6755 * r.y, 0.6755 * r.x - 0.7374 * r.y);' : ''}`).join(' ')} s /= ${n}.0;`;
/** An effect at one of those grades. */
export const at = (src, grade) => ({ vs: src.vs, fs: src.fs.replace('#version 300 es\n', '#version 300 es\n' + GRADES[grade]).replace('MANY_TAPS', spiral(grade === 'rich' ? 14 : 8)).replace('TWO_TAPS', spiral(2)) });

// uTiltK.w is the number of the place: 3 is the highlands, 0 the coast, 5 the reef, which is a coast all round, and 6 the swamp, whose water stands still.
const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n#define HIGHLANDS (step(2.5, uTiltK.w) * step(uTiltK.w, 4.5))\n#define REEFY (step(4.5, uTiltK.w) * step(uTiltK.w, 5.5))\n#define SWAMP step(5.5, uTiltK.w)\n';

const VERTEX_IN = `
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aNor;   // normal, tint share
layout(location=2) in vec4 aCol;   // sqrt of linear colour, occlusion
layout(location=3) in vec4 aMat;   // roughness, glow / 8, wind, loose
layout(location=4) in vec4 iA;
layout(location=5) in vec4 iB;
layout(location=6) in vec4 iC;
layout(location=7) in vec4 iTint;  // rgb, flash
layout(location=8) in vec4 iFx;    // fade, cutaway, seed, glow; a cutaway below nothing is a bent back
// An animal's back, bent along an even curve. The same sum as M.along in game/art/spine.blood, which places its head and limbs.
void spine(inout vec3 p, inout vec3 n) {
  bool lengthwise = iFx.y < -2.5;
  float side = (-iFx.y - (lengthwise ? 3.5 : 1.5)) * 2.0, high = floor(iFx.z / 4096.0), tip = (high - 2048.0) / 1000.0, twist = (iFx.z - high * 4096.0 - 2048.0) / 1000.0;
  float at = lengthwise ? p.z : p.y, u = clamp(at / 0.5, lengthwise ? -1.0 : 0.0, 1.0), all = length(vec2(tip, side)) + 0.0001;
  vec3 w = lengthwise ? vec3(tip, side, 0.0) / all : vec3(tip, 0.0, side) / all, on = lengthwise ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  p -= on * u * 0.5;
  if (!lengthwise) { float s = sin(twist * u), c = cos(twist * u); p.xz = vec2(c * p.x + s * p.z, c * p.z - s * p.x); n.xz = vec2(c * n.x + s * n.z, c * n.z - s * n.x); }
  float s = sin(all * u), c = cos(all * u);
  p = p * c + cross(w, p) * s + w * dot(w, p) * (1.0 - c) + (on * s + cross(w, on) * (1.0 - c)) / all * 0.5;
  n = n * c + cross(w, n) * s + w * dot(w, n) * (1.0 - c);
}
vec3 place(out vec3 wn) {
  vec3 n = aNor.xyz, at = aPos;
#ifndef LEAFY
  if (iFx.y < -0.5) spine(at, n);
#endif
  vec4 q = vec4(at, 1.0);
  vec3 p = vec3(dot(iA, q), dot(iB, q), dot(iC, q));
  wn = vec3(dot(iA.xyz, n), dot(iB.xyz, n), dot(iC.xyz, n));
  float w = aMat.z;
  if (w > 0.0 && abs(aNor.w * 127.0 + 8.0) > 0.4) {
    float t = uEye.w, g = uBounce.w;
    float ph = p.x * 0.35 + p.z * 0.22 + iFx.z * 4.0;
    float gust = 0.6 + 0.4 * sin(t * 0.7 + p.x * 0.09 - p.z * 0.05);
    vec2 s = vec2(sin(t * 1.9 + ph) + 0.5 * sin(t * 4.7 + ph * 2.3), 0.6 * sin(t * 1.5 + ph * 1.3)) * 0.075 * g * gust + vec2(0.10, 0.035) * g * gust * g;
    // In a storm the palms stream out downwind and whip.
    s += vec2(0.62, 0.24) * smoothstep(0.45, 0.70, w) * max(g - 0.9, 0.0) * (0.55 + 0.30 * sin(t * 2.7 + ph * 0.6) + 0.15 * sin(t * 6.3 + ph));
    p.xz += s * w;
  }
#ifndef LEAFY
  // Cloth flaps: waves run from where it is pinned to its free edge, growing as they go, and it streams out in a gale. Loose cloth only, marked in game/art/homely.blood.
  if (w > 0.0 && abs(aNor.w * 127.0 + 8.0) < 0.4) {
    float t = uEye.w, g = uBounce.w, run = dot(p, vec3(1.9, 1.3, 1.9)) + iFx.z * 9.0;
    vec3 out_ = normalize(vec3(iA.z, iB.z, iC.z)), side = normalize(vec3(iA.x, iB.x, iC.x));
    float a = run * 3.1 - t * (4.2 + g * 2.6), b = run * 5.3 - t * (6.4 + g * 3.0), k = w * (0.05 + 0.10 * min(g, 2.0));
    p += out_ * (k * (sin(a) + 0.45 * sin(b)) + w * w * 0.10 * g * (0.7 + 0.3 * sin(t * 0.8 + p.x * 0.3)));
    wn += (side + vec3(0.0, 0.5, 0.0)) * (cos(a) + 0.6 * cos(b)) * w * (0.35 + 0.35 * min(g, 2.0));
  }
  // The loose ends of a dodo's feathers lift and shiver, by as much as the instance says.
  if (aMat.w > 0.0) {
    float t = uEye.w, ph = dot(aPos, vec3(9.0, 5.0, 11.0));
    float k = aMat.w * min(iFx.z, 1.5) * 0.05;
    p += normalize(wn) * k * (0.55 + 0.45 * sin(t * 13.0 - ph)) + vec3(sin(t * 8.3 + ph * 1.7), 0.0, sin(t * 7.1 - ph * 1.3)) * k * 0.7;
  }
#endif
  return p;
}`;

// Whether this dot is left out: things fade by dots, and nothing tall hides the dodo. A painter that may leave dots out cannot skip what is already hidden,
// so whatever is always there in full is drawn by one that cannot (WHOLE).
const GONE = `
#ifndef WHOLE
bool gone(vec3 p, float fade, float cut) {
  float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float keep = fade;
  float up = p.y - uMe.y;
  if (cut > 0.0 && up > 0.9) {
    // Nothing tall hides the dodo, nor an animal it can see.
    vec4 q = uView * vec4(p, 1.0);
    vec2 at = q.xy / q.w, wide = vec2(uTurn.w, 1.0);
    float open = 0.0;
    if (q.w < uHole.w - 0.7) {
      float l = length((at - uHole.xy) * wide);
      open = smoothstep(uHole.z * 1.5, uHole.z * 0.7, l);
      if (uTurn.z > 0.0 && up > 2.5) open = max(open, smoothstep(uTurn.z * 1.4, uTurn.z * 0.8, l) * smoothstep(2.5, 3.0, up));
    }
    for (int i = 0; i < 3; i++) if (q.w < uGaps[i].w - 0.7) open = max(open, smoothstep(uGaps[i].z * 1.5, uGaps[i].z * 0.7, length((at - uGaps[i].xy) * wide)));
    keep *= 1.0 - open * 0.93;
  }
  return keep < 0.995 && keep <= ign;
}
#endif
`;

export const mesh = {
  vs: HEAD + FRAME + VERTEX_IN + `
out vec3 vP; out vec3 vN; out vec4 vC; out vec4 vM; out vec4 vF; out float vFlash; flat out int vStuff;
out vec3 vQ; out vec3 vO; out float vLow; flat out int vMade; flat out vec3 vWear;
void main() {
  vec3 n; vec3 p = place(n);
  vP = p; vN = n;
  // An enemy who has seen some wear says so with a blue below nothing: red is how much, green is its own number, and how far below, how wet. See game/art/wear.blood.
  bool worn = iTint.b < -0.5; float code = floor(max(-aNor.w, 0.0) * 127.0 + 0.5);
  // A dodo's scarf is cloth that takes its dye from the instance: it has the last number of all, with nothing after it.
  bool dyed = code == 112.0;
  vMade = dyed ? 1 : int(code) / 16; vLow = dyed ? 0.0 : mod(code, 16.0) / 15.0; vWear = vec3(worn ? iTint.rg : vec2(0.0), worn ? min(-1.0 - iTint.b, 1.0) : -1.0); vQ = aPos; vO = aNor.xyz;
  vC = vec4(aCol.rgb * aCol.rgb * mix(vec3(1.0), worn ? vec3(1.0) : iTint.rgb, dyed ? 1.0 : max(aNor.w, step(0.001, aMat.z))), aCol.a);
  vM = aMat; vF = iFx; vFlash = iTint.a;
  // What it is made of (Pen.stuff in game/art/mesh.blood): the numbers below sixteen. Those above are an enemy's clothes. Wood keeps its grain when the thing is turned.
  vStuff = code < 15.5 ? int(code) : 0;
  if (vStuff > 0 && vStuff < 4) { vec3 g = abs(vec3(iA[vStuff - 1], iB[vStuff - 1], iC[vStuff - 1])); vStuff = g.x >= g.y && g.x >= g.z ? 1 : g.y >= g.z ? 2 : 3; }
  gl_Position = uView * vec4(p, 1.0);
}`,
  fs: HEAD + FRAME + LIGHT + GONE + `
in vec3 vP; in vec3 vN; in vec4 vC; in vec4 vM; in vec4 vF; in float vFlash; flat in int vStuff;
in vec3 vQ; in vec3 vO; in float vLow; flat in int vMade; flat in vec3 vWear;
out vec4 o; uniform float uHero;
// Noise that sticks to a body however it moves: from three sides, by which way the surface faced when it was made.
vec4 grime(vec3 q, float k) {
  vec3 w = abs(vO); w *= w; w *= w; w /= w.x + w.y + w.z;
  return texture(uNoise, q.zy * k) * w.x + texture(uNoise, q.xz * k + 0.3) * w.y + texture(uNoise, q.xy * k + 0.7) * w.z;
}
// What clothes are made of, by touch: cloth is woven and dull, leather has a grain and a soft sheen, metal shines in its own colour, fur and skin hardly shine.
// Threads sit on the cloth however the body moves, and go before they are too fine to draw. Slubs, thicker than a thread, are what is left of them from the play camera.
void woven(inout vec3 raw, inout float rough, out vec3 glint, out float edge) {
  bool cloth = vMade == 1 || vMade == 6;
  glint = vec3(1.0); edge = 1.0;
#if PLAIN
  // On Saver nothing is woven, but it is as dull or as bright as it should be.
  if (cloth) { rough = 1.0; glint = vec3(0.0); edge = 0.12; }
  else if (vMade == 2) { rough = 0.38; glint = vec3(1.5); edge = 0.50; }
  else if (vMade != 3 && vMade != 7) edge = 0.35;
#else
  vec3 f = abs(vO); vec2 q = f.y > 0.65 ? vQ.xz : f.z > f.x ? vQ.xy : vQ.zy;
  vec4 a = texture(uNoise, cloth ? q * vec2(3.1, 0.55) : q * 4.3), b = texture(uNoise, q.yx * vec2(3.1, 0.55) + 0.41);
  vec2 h = q * 170.0; float fine = 1.0 - smoothstep(0.30, 0.75, max(fwidth(h.x), fwidth(h.y)));
  if (cloth) {
    // Wool is a twill, whose ribs run aslant; thinner stuff goes over one thread and under the next.
    vec2 t = abs(fract(h) - 0.5) * 2.0; float over = mod(floor(h.x) + floor(h.y), 2.0);
    float rib = abs(fract((h.x + h.y) * 0.5) - 0.5) * 2.0, plain_ = mix(t.x * t.x, t.y * t.y, over), wool = step(0.86, rough);
    raw *= 1.0 + fine * (0.10 - 0.27 * mix(plain_, rib * rib * (0.75 + 0.25 * t.x), wool));
    raw *= 0.80 + 0.22 * a.r + 0.18 * b.g;
    rough = 1.0; glint = vec3(0.0); edge = 0.12;
  } else if (vMade == 2) {
    float grain = smoothstep(0.35, 0.62, a.g);
    raw *= 0.80 + 0.28 * grain; rough = mix(0.46, 0.30, grain); glint = vec3(1.5); edge = 0.50;
  } else if (vMade == 3) glint = mix(vec3(1.0), raw / max(max(raw.r, max(raw.g, raw.b)), 0.02), 0.7) * 1.5;
  else edge = vMade == 7 ? 0.85 : vMade == 4 ? 0.30 : 0.38;
#endif
}
// Wear by rule: nothing here knows whose coat it is, only what it is made of (vMade) and how near the mud (vLow). True where the cloth is gone.
bool aged(inout vec3 raw, inout float rough) {
  float w = vWear.x, w2 = w * w; if (w < 0.01) return false;
  vec3 q = vQ + vWear.y * vec3(3.7, 1.9, 5.3);
  vec4 a = grime(q, 1.3), b = grime(q, 5.1);
  float grey = dot(raw, vec3(0.30, 0.59, 0.11));
  float mud = vLow;
  if (vMade == 1 || vMade == 6) {
    if (vMade == 6) {
      // A hem frays from the edge upwards, and in the end has holes.
      if (vLow + (b.r - 0.5) * 0.55 + (a.g - 0.5) * 0.45 > 1.16 - 0.36 * w2) return true;
      float hole = grime(q, 0.6).a * step(0.8, w) * step(0.2, vLow) * smoothstep(1.0, 0.75, vLow) - 1.02 + w * 0.10;
      if (hole > 0.0) return true;
      raw *= 1.0 - 0.5 * smoothstep(-0.06, 0.0, hole);
      raw *= 1.0 - 0.45 * w * smoothstep(0.30, 0.0, 1.16 - 0.36 * w2 - vLow - (b.r - 0.5) * 0.55 - (a.g - 0.5) * 0.45);
      mud = 0.35 + vLow * 0.65;
    }
    // The sun takes the colour out, unevenly. Then what was spilt.
    raw = mix(raw, mix(vec3(grey), raw, 0.55) * 1.30 + 0.012, w * clamp(0.42 + 1.1 * (a.r - 0.3), 0.0, 0.9));
    float spill = a.b + (b.b - 0.5) * 0.16 + 0.10 * w;
    raw *= mix(vec3(1.0), vec3(0.62, 0.50, 0.36), w * 0.75 * smoothstep(0.64, 0.86, spill) + w * 0.25 * smoothstep(0.03, 0.0, abs(spill - 0.70)));
  } else if (vMade == 2) {
    float s = smoothstep(0.60, 0.72, grime(q * vec3(1.0, 3.5, 1.0), 4.0).g);
    raw = mix(raw, vec3(grey * 1.6 + 0.05) * vec3(1.15, 1.0, 0.85), w * 0.55 * s); rough = mix(rough, 0.9, w * 0.7);
  } else if (vMade == 3) {
    float s = smoothstep(0.62 - 0.30 * w, 0.75 - 0.22 * w, a.g * 0.6 + b.r * 0.4);
    raw = mix(raw, raw * vec3(0.34, 0.33, 0.26) + vec3(0.0, 0.008, 0.004), w * 0.85 * s); rough = mix(rough, 0.75, w * 0.8);
  } else if (vMade == 4) {
    raw = mix(raw, vec3(grey), 0.22 * w) * (1.0 - 0.32 * w * smoothstep(0.42, 0.72, b.r));
  } else if (vMade == 7) {
    // Feathers lose their bloom, and soot and dust get into them.
    raw = mix(raw, vec3(grey) * vec3(1.02, 0.97, 0.90), 0.45 * w) * (1.0 - 0.12 * w) * (1.0 - 0.60 * w * smoothstep(0.40, 0.60, a.g * 0.6 + b.r * 0.4));
  } else raw *= 1.0 - 0.35 * w * smoothstep(0.50, 0.66, b.g);
  // Mud, from below, and a little of it anywhere.
  float d = smoothstep(0.92, 0.55, a.r * 0.55 + b.g * 0.35 + (1.0 - mud) * 0.62 + (1.0 - w) * 0.30);
  raw = mix(raw, vec3(0.115, 0.078, 0.046) * (0.7 + 0.7 * b.r), d * min(w * 1.4, 0.85)); rough = mix(rough, 0.97, d * w);
  return false;
}
// Rain. It starts on whatever faces the sky and soaks down from there; cloth and fur drink it, the rest shines. Runs of water go down the sides.
void soak(inout vec3 raw, inout float rough, inout vec3 n) {
  float up = n.y * 0.5 + 0.5;
  vec4 a = grime(vQ + vWear.y, 1.9);
  float s = smoothstep(0.0, 0.35, vWear.z * 1.75 - (1.0 - up) * 0.75 - a.r * 0.65);
  if (s <= 0.0) return;
  // How much it drinks, and how smooth the water lies on it.
  float drinks = vMade == 1 || vMade == 6 ? 0.52 : vMade == 4 ? 0.46 : vMade == 7 ? 0.40 : vMade == 2 ? 0.25 : vMade == 5 ? 0.14 : 0.10;
  float lies = vMade == 1 || vMade == 6 ? 0.80 : vMade == 4 ? 0.34 : vMade == 7 ? 0.52 : vMade == 5 ? 0.30 : 0.13;
  // Wet things are darker, and their colour is deeper.
  float grey = dot(raw, vec3(0.30, 0.59, 0.11));
  raw = mix(raw, max(mix(vec3(grey), raw, 1.22), 0.0) * (1.0 - drinks), s);
  if (vMade == 4 || vMade == 7) {
    // Fur and feathers cling together in points.
    float lock = texture(uNoise, vec2((vQ.x + vQ.z) * 9.0, vQ.y * 1.7) + vWear.y).g;
    float cling = vMade == 7 ? 0.45 : 1.0;
    raw *= 1.0 - 0.36 * cling * s * smoothstep(0.45, 0.62, lock); n = normalize(n + (lock - 0.5) * cling * s * vec3(0.9, 0.0, 0.9));
  }
  rough = mix(rough, min(rough, lies), s);
  float side = 1.0 - abs(n.y), lane = (abs(vO.x) > abs(vO.z) ? vQ.z : vQ.x) * 5.5;
  vec4 r = texture(uNoise, vec2(lane, vQ.y * 0.55 + uEye.w * 0.16) + vWear.y);
  float run = smoothstep(0.66, 0.74, r.b) * side * smoothstep(0.5, 1.0, vWear.z);
  rough = mix(rough, 0.06, run); raw *= 1.0 - 0.18 * run; n = normalize(n + (r.rgb - 0.5) * run * 1.3);
}
void main() {
#ifndef WHOLE
  if (gone(vP, vF.x, vF.y)) discard;
#endif
  vec3 n = normalize(vN);
  float leaf = step(0.001, vM.z);
  if (!gl_FrontFacing && leaf < 0.5 && dot(n, uEye.xyz - vP) < 0.0) n = -n;
  vec3 raw = vC.rgb; float made = vM.x, sheen = 0.0;
  vec3 glint = vec3(1.0); float edge = 1.0;
  if (vMade > 0) woven(raw, made, glint, edge);
#ifdef WHOLE
  if (vMade > 0) aged(raw, made);
#else
  if (vMade > 0 && aged(raw, made)) discard;
#endif
  if (vStuff > 0) {
    // Two looks at the noise serve every material: each says where to look (g) and how finely (ka, kb). A look inside each branch would cost all of them at once on some machines.
    vec3 f = abs(n); vec2 g = f.y > 0.6 ? vP.xz : f.z > f.x ? vP.xy : vP.zy, ka = vec2(0.17), kb = vec2(0.83);
    if (vStuff < 4) { g = vStuff == 1 ? vec2(vP.x, vP.y + vP.z) : vStuff == 2 ? vec2(vP.y, vP.x + vP.z) : vec2(vP.z, vP.x + vP.y); ka = vec2(0.055, 0.62); kb = vec2(0.16, 2.3); }
    else if (vStuff == 5) { g = vP.xz; ka = vec2(0.9); }
    else if (vStuff == 6) { ka = vec2(0.13); kb = vec2(0.71); }
    else if (vStuff == 7) { ka = vec2(0.12); kb = f.y > 0.6 ? vec2(0.95) : vec2(0.95, 0.07); }
    else if (vStuff == 8) { g = vP.xy; ka = vec2(1.3); }
    else if (vStuff == 9) { g = vec2(f.x > f.z ? vP.z : vP.x + 3.7, vP.y); ka = vec2(0.9, 0.144); kb = vec2(0.33, 0.231); }
    vec4 a = texture(uNoise, g * ka), b = texture(uNoise, g * kb + 0.37);
    if (vStuff < 4) {
      // Fibres run along the plank, with darker rings between them and now and then a knot.
      float ring = 0.5 + 0.5 * sin(g.y * 46.0 + a.g * 21.0);
      raw *= 0.60 + 0.52 * a.r + 0.30 * b.g - 0.16 * ring * ring;
      raw *= mix(vec3(1.0), vec3(0.42, 0.34, 0.30), smoothstep(0.86, 0.97, a.a));
      // Out in the salt wind paint cracks and comes away in long flakes, and the wood under it has gone grey.
      float paint = smoothstep(0.0, 0.05, max(vC.g, vC.b) - vC.r) * step(0.5, abs(uTiltK.w - 1.0));
      raw = mix(raw, vec3(0.215, 0.165, 0.120) * (0.55 + 0.6 * b.g + 0.25 * a.r), paint * smoothstep(0.56, 0.60, a.b * 0.72 + b.g * 0.36) * 0.85);
    } else if (vStuff == 4) {
      // Earth and stone: blotches, pits, and a surface that is not quite flat.
      raw *= 0.52 + 0.55 * a.r + 0.42 * b.g;
      raw *= mix(vec3(1.07, 1.0, 0.91), vec3(0.92, 0.99, 1.09), smoothstep(0.35, 0.65, a.b));
      raw *= 1.0 - 0.24 * smoothstep(0.66, 0.90, b.a);
      n = normalize(n + (b.rgb - 0.5) * 0.75);
      sheen = smoothstep(0.40, 0.62, b.r);
    } else if (vStuff == 5) {
      // Over one thread, under the next. The threads go before they are too fine to draw.
      vec2 h = vP.xz * 28.0; float fine = 1.0 - smoothstep(0.25, 0.6, fwidth(h.x) + fwidth(h.y) * 0.5);
      vec2 t = abs(fract(h) - 0.5) * 2.0; float over = mod(floor(h.x) + floor(h.y), 2.0);
      raw *= 0.86 + 0.28 * a.r - 0.34 * fine * mix(t.x * t.x, t.y * t.y, over);
    } else if (vStuff == 6) {
      // Tin: rust eats it from the seams, in blooms, and what is left still shines.
      float rust = smoothstep(0.52, 0.68, a.r * 0.72 + b.g * 0.34);
      raw *= 0.80 + 0.40 * b.r;
      raw = mix(raw, mix(vec3(0.130, 0.042, 0.018), vec3(0.330, 0.125, 0.045), b.b), rust * 0.78);
      made = mix(made * 0.85, 0.95, rust);
      sheen = (1.0 - rust) * smoothstep(0.35, 0.65, b.g);
    } else if (vStuff == 7) {
      // Lime plaster: rain draws grey streaks down it, damp blooms, and hairline cracks wander.
      raw *= 0.86 + 0.24 * a.r;
      raw = mix(raw, raw * vec3(0.66, 0.66, 0.60), smoothstep(0.54, 0.74, b.r * 0.75 + a.g * 0.28) * 0.75);
      raw *= 1.0 - 0.40 * smoothstep(0.012, 0.003, abs(a.r - a.g)) * smoothstep(0.50, 0.62, a.b);
    } else if (vStuff == 8) raw *= 0.90 + 0.16 * a.r;
    else if (vStuff == 9) {
      // Bark: furrows run up the trunk and split, moss climbs from the foot on the side away from the sun, and lichen dots the rest.
      float groove = smoothstep(0.24, 0.02, abs(a.r - 0.5) * 2.0);
      raw *= (0.78 + 0.50 * a.g) * (1.0 - 0.62 * groove);
      raw = mix(raw, raw * 0.5 + vec3(0.175, 0.185, 0.140), smoothstep(0.60, 0.70, b.g) * 0.55);
      float moss = smoothstep(0.42, 0.66, b.r * 0.60 + a.b * 0.18 + max(n.y, 0.0) * 0.35 - dot(n.xz, uSunDir.xz) * 0.16 + 0.22 * smoothstep(1.7, 0.1, vP.y));
      raw = mix(raw, mix(vec3(0.030, 0.062, 0.014), vec3(0.120, 0.190, 0.040), a.g), moss * 0.85);
      n = normalize(n + (a.rgb - 0.5) * 0.7);
    } else {
      // A boulder: chipped faces, pale lichen, and moss wherever rain can lie.
      raw *= 0.50 + 0.52 * a.r + 0.50 * b.g;
      raw = mix(raw, vec3(0.40, 0.41, 0.33), smoothstep(0.66, 0.74, b.r * 0.6 + a.g * 0.45) * 0.45);
      float moss = smoothstep(0.62, 0.80, n.y * 0.62 + b.r * 0.42 + (a.b - 0.5) * 0.7);
      raw = mix(raw, mix(vec3(0.034, 0.070, 0.016), vec3(0.150, 0.225, 0.045), b.g), moss * 0.92);
      n = normalize(n + (b.rgb - 0.5) * mix(0.55, 0.9, moss));
      sheen = (1.0 - moss) * smoothstep(0.40, 0.62, b.r);
    }
  }
  // Clothes still to be earned: a grey dodo with nothing on it but its shape.
  bool blank = vFlash < -2.0;
  if (blank) { raw = vec3(0.13); made = 0.95; glint = vec3(1.0); edge = 0.35; }
  // Whoever carries their own wet is as wet as that, and not as wet as the ground.
  float wet = vWear.z >= 0.0 ? 0.0 : uSky.w;
  if (vWear.z > 0.0) soak(raw, made, n);
  float rough = mix(made, made * 0.55, wet * smoothstep(0.2, 0.9, n.y));
  vec3 base = raw * mix(1.0, 0.72, wet * (1.0 - leaf * 0.5));
  vec3 c = lit(base, n, vP, rough, vC.a, leaf, 1.0, glint, edge);
  // Wet stone and tin show a little of the sky, in patches.
  c += uSky.rgb * sheen * wet * smoothstep(0.35, 0.95, n.y) * vC.a * 0.10;
  if (uHero > 0.5) {
    vec3 v = normalize(uEye.xyz - vP); float e = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.2);
    vec2 up = -vec2(uTurn.x, uTurn.y);
    float away = smoothstep(-0.2, 0.7, dot(n.xz, up) + n.y * 0.35);
    // On pure colours the line takes the colour, or a broad red back turns pink.
    vec3 hue = base / max(max(base.r, max(base.g, base.b)), 0.004);
    hue = mix(vec3(1.0), hue, smoothstep(0.85, 0.97, 1.0 - min(hue.r, min(hue.g, hue.b))));
    c += hue * (uSunCol.rgb * 0.34 + uSky.rgb * 0.40) * e * away * 1.1 * (1.0 - smoothstep(0.25, 0.7, base.g));
  }
  if (!blank) c += vC.rgb * vM.y * 8.0 * vF.w;
  if (blank) c = vec3(dot(c, vec3(0.30, 0.59, 0.11)));
  else c = mix(c, vFlash < 0.0 ? vec3(2.4, 0.05, 0.03) : vec3(2.6, 2.3, 1.9), min(abs(vFlash), 1.0) * 0.75);
  o = vec4(fogged(c, vP), 1.0);
}`,
};

/** Plants whose every part bends in the wind: `mesh` without cloth, bark, rust, wear and all else a leaf never has. Some machines work through every branch of a shader for every dot. */
export const leaf = {
  vs: HEAD.replace('\n', '\n#define LEAFY 1\n') + FRAME + VERTEX_IN + `
out vec3 vP; out vec3 vN; out vec4 vC; out vec3 vL;
void main() {
  vec3 n; vec3 p = place(n);
  vP = p; vN = n; vL = vec3(iFx.xy, aMat.x);
  vC = vec4(aCol.rgb * aCol.rgb * mix(vec3(1.0), iTint.rgb, max(aNor.w, step(0.001, aMat.z))), aCol.a);
  gl_Position = uView * vec4(p, 1.0);
}`,
  fs: HEAD.replace('\n', '\n#define LEAFY 1\n') + FRAME + LIGHT + GONE + `
in vec3 vP; in vec3 vN; in vec4 vC; in vec3 vL;
out vec4 o;
void main() {
#ifndef WHOLE
  if (gone(vP, vL.x, vL.y)) discard;
#endif
  vec3 n = normalize(vN);
  float rough = mix(vL.z, vL.z * 0.55, uSky.w * smoothstep(0.2, 0.9, n.y));
  o = vec4(fogged(lit(vC.rgb * mix(1.0, 0.72, uSky.w * 0.5), n, vP, rough, vC.a, 1.0, 1.0), vP), 1.0);
}`,
};
/** The same two for what is always there in full. */
const whole = (s) => ({ vs: s.vs, fs: s.fs.replace('\n', '\n#define WHOLE 1\n') });
export const mesh_whole = whole(mesh), leaf_whole = whole(leaf);

export const depth = {
  vs: HEAD + FRAME + VERTEX_IN + `
out float vKeep;
void main() { vec3 n; vec3 p = place(n); vKeep = iFx.x; gl_Position = uSunView * vec4(p, 1.0); }`,
  fs: HEAD + `in float vKeep; void main() { if (vKeep < 0.5) discard; }`,
};

const ROLL = `uniform highp sampler2D uNoise;
float rolling(vec2 w) { return textureLod(uNoise, w * 0.0055 + 0.2, 0.0).r * 2.1; }`;
// Waves come in sets. x is how far through its wave this spot is, 0 as the crest passes; y how high that wave will climb the sand, in metres.
// Ground and sea both ask, so the foam that breaks offshore is the foam that runs up the beach.
const SWELL = `
// The roll bends the crests. It changes over tens of metres, so the corners of the ground and the water carry it and no point has to look it up.
vec2 swell(float roll, float d) {
  float q = uEye.w * 0.13 + roll + d * 0.62, id = floor(q);
  return vec2(q - id, (0.10 + 0.17 * fract(sin(id * 12.99) * 437.58)) * (1.0 + uSunDir.w * 0.45));
}
// How far up it is now: quick to come, slow to go.
float climb(vec2 s) { return s.y * smoothstep(0.0, 0.26, s.x) * (1.0 - smoothstep(0.30, 0.94, s.x)); }
`;

export const ground = {
  vs: HEAD + FRAME + ROLL + `
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNor; layout(location=2) in vec4 aCol;
out vec3 vP; out vec3 vN; out vec2 vK; out float vRoll;
void main() { vRoll = rolling(aPos.xz); vP = aPos; vN = aNor.xyz; vK = aCol.rg * aCol.rg; gl_Position = uView * vec4(aPos, 1.0); }`,
  fs: HEAD + FRAME + LIGHT + SWELL + `
in vec3 vP; in vec3 vN; in vec2 vK; in float vRoll;
uniform sampler2D uSplat, uSoil, uTurf;
out vec4 o;
void main() {
  vec2 w = vP.xz;
  mat2 r1 = mat2(0.829, 0.559, -0.559, 0.829), r2 = mat2(0.454, -0.891, 0.891, 0.454);
  vec4 n1 = texture(uNoise, r1 * w * 0.031), n2 = texture(uNoise, r2 * w * 0.133 + 0.3);
  vec3 n = normalize(vN);
  vec3 c; float rough = 0.95, ao = 1.0, pud = 0.0, brim = 0.0, gloss = 0.0;
  if (uCone.w > 0.5) {
    c = vec3(0.030, 0.024, 0.020) * (0.6 + n2.r * 0.8);
  } else {
    vec4 s = texture(uSplat, (w + (n2.rg - 0.5) * 0.9) / 128.0 + 0.5);
    ao = texture(uSplat, w / 128.0 + 0.5).a;
    // Earth and turf, painted in game/art/soil.blood. Each is laid twice, turned and shifted, and one gives way to the other in patches, so no eye finds the repeat.
    float swap = smoothstep(0.44, 0.56, n2.b);
#if PLAIN
    vec4 e = texture(uSoil, r1 * w * 0.34), g = texture(uTurf, r2 * w * 0.40);
    e.ba = (e.ba - 0.5) * r1; g.ba = (g.ba - 0.5) * r2;
#else
    vec4 e1 = texture(uSoil, r1 * w * 0.34), e2 = texture(uSoil, r2 * w * 0.29 + 0.37), g1 = texture(uTurf, r2 * w * 0.40), g2 = texture(uTurf, r1 * w * 0.35 + 0.61);
    e1.ba = (e1.ba - 0.5) * r1; e2.ba = (e2.ba - 0.5) * r2; g1.ba = (g1.ba - 0.5) * r2; g2.ba = (g2.ba - 0.5) * r1;
    vec4 e = mix(e1, e2, swap), g = mix(g1, g2, swap);
#endif
    float stone = smoothstep(0.30, 0.42, e.g), high = max(HIGHLANDS, SWAMP), t = vK.x;
    // Whichever stands higher at the border wins it, so grass ends in blades and stones stick out of it.
    float stand = (e.r - g.r) * 0.55;
    vec3 grass = mix(vec3(0.062, 0.122, 0.030), vec3(0.190, 0.200, 0.055), smoothstep(0.25, 0.75, t * 0.75 + n1.r * 0.35));
    vec3 blades = grass * mix(0.42, 1.42, smoothstep(0.10, 0.95, g.r)) * mix(vec3(0.86, 1.0, 0.92), vec3(1.22, 1.06, 0.84), g.g);
    // The highlands are greener and darker, and moss takes the bare places.
    blades = mix(blades, blades * vec3(0.55, 0.84, 0.95), high);
    vec3 earth = mix(vec3(0.235, 0.105, 0.052), vec3(0.40, 0.205, 0.105), n2.r) * mix(0.60, 1.30, smoothstep(0.16, 0.58, e.r));
    vec3 pebble = mix(vec3(0.27, 0.205, 0.155), vec3(0.50, 0.41, 0.31), smoothstep(0.42, 1.0, e.g)) * mix(0.62, 1.12, smoothstep(0.40, 0.80, e.r));
    earth = mix(earth, pebble, stone * 0.92);
    // Bare red earth shows through where the grass is thin.
    float bare = smoothstep(-0.05, 0.05, n1.g - mix(0.68, 0.73, high) + stand * 0.42);
    float road = smoothstep(-0.10, 0.10, s.r - 0.5 + stand * 0.75);
    float open = max(road, bare);
    c = mix(blades, mix(earth, earth * mix(0.90, 1.14, n1.b), road), open);
    // The turf is thicker than the road, and throws a thin shade on it.
    c *= 1.0 - 0.34 * open * smoothstep(0.30, 0.0, max(s.r - 0.5, n1.g - mix(0.68, 0.73, high)) * 2.0 + stand * 0.4);
    vec3 straw = mix(vec3(0.17, 0.110, 0.046), vec3(0.42, 0.32, 0.145), smoothstep(0.1, 0.95, g.r)) * mix(0.85, 1.15, g.g);
    float husk = s.b * smoothstep(0.02, 0.14, n2.b - 0.38 + (g.r - 0.5) * 0.3);
    c = mix(c, straw, husk);
    float rise = mix(0.80, 1.5, open);
    vec2 tip = mix(g.ba, e.ba, open * (1.0 - husk));
    // Sand: long ripples that wander and fork, and now and then something washed up.
    float bank = (w.x * 0.6 + w.y * 2.6) * 1.5 + n1.r * 14.0 + n2.g * 5.0, dune = sin(bank);
    float shore = smoothstep(-0.10, 0.10, s.g - 0.5 + (mix(e.r, g.r, step(0.5, s.g)) - 0.42) * 0.35);
    vec3 sand = mix(vec3(0.62, 0.47, 0.285), vec3(0.80, 0.655, 0.44), n2.g) * (0.94 + 0.075 * dune) * mix(0.93, 1.05, smoothstep(0.2, 0.55, e.r));
    sand = mix(sand, mix(vec3(0.74, 0.62, 0.50), vec3(0.92, 0.86, 0.76), fract(e.g * 7.0)), stone * step(0.74, e.g) * 0.8);
    sand = mix(sand, mix(vec3(0.085, 0.072, 0.064), vec3(0.19, 0.165, 0.145), smoothstep(0.25, 0.75, e.r)), high);
    c = mix(c, sand, shore);
    tip = mix(tip, e.ba * mix(0.45, 1.3, high) + vec2(0.22, 0.97) * cos(bank) * 0.05 * (1.0 - high), shore);
    vec3 rock = mix(vec3(0.070, 0.067, 0.074), vec3(0.19, 0.175, 0.165), n2.r) * mix(0.6, 1.35, smoothstep(0.2, 0.7, e.r));
    float crag = clamp(vK.y + smoothstep(0.86, 0.68, n.y), 0.0, 1.0) * (1.0 - smoothstep(0.8, 1.0, n.y) * 0.4);
    c = mix(c, rock, crag);
    // Sand the waves reach stays dark, and each wave runs up it as a thin sheet with a lace of foam, then drains back.
    float film = 0.0, froth = 0.0;
    float wet = smoothstep(0.17, 0.05, vP.y + (n1.r - 0.5) * 0.06), mirror = 0.0;
    // Only where there is sand: a hollow inland is not the beach.
    float strand = smoothstep(0.25, 0.65, s.g); wet *= strand;
    if (vP.y < 0.45 && high < 0.5 && strand > 0.0) {
      vec2 sw = swell(vRoll, 0.0);
      float deep = climb(sw) - vP.y - (n2.r - 0.5) * 0.045 - (e.r - 0.42) * 0.02;
      film = smoothstep(0.0, 0.014, deep) * strand;
      vec4 torn = texture(uNoise, w * 0.40 + vec2(0.0, uEye.w * 0.02)); float lace = torn.r - torn.g;
      froth = film * max(smoothstep(0.045, 0.004, deep + lace * 0.05), smoothstep(0.075, 0.02, abs(lace)) * smoothstep(0.80, 0.20, sw.x) * 0.50) * mix(1.0, smoothstep(-0.15, -0.03, vP.y), REEFY);
      // What a wave leaves behind at its highest: a thin line of foam, going out.
      float line = sw.y - vP.y - (n2.r - 0.5) * 0.045;
      froth = max(froth, smoothstep(0.012, 0.0, abs(line)) * smoothstep(0.28, 0.34, sw.x) * smoothstep(0.9, 0.4, sw.x) * smoothstep(0.35, 0.6, e.r + n2.g * 0.3) * 0.5);
      wet = max(wet, film);
      // Sand is darkest where a wave has just been, shines for a moment as the water drains out of it, and dries before the third wave after.
      float level = vP.y + (n2.r - 0.5) * 0.045, b1 = swell(vRoll - 1.0, 0.0).y, b2 = swell(vRoll - 2.0, 0.0).y;
      vec3 been = smoothstep(vec3(-0.004), vec3(0.016), vec3(sw.y * smoothstep(0.0, 0.26, sw.x), b1, b2) - level) * max(1.0 - (sw.x + vec3(0.0, 1.0, 2.0)) * 0.38, 0.0);
      float damp = max(been.x, max(been.y, been.z)) * strand;
      wet = max(wet, damp); mirror = smoothstep(0.62, 0.92, damp) * (1.0 - film);
    } else if (high > 0.5) wet = smoothstep(0.22, 0.02, vP.y);
    c *= mix(1.0, 0.52, wet); rough = mix(rough, 0.28, wet); gloss = mirror;
    c = mix(c, c * vec3(0.70, 0.92, 0.90) + vec3(0.0, 0.030, 0.032), film); rough = mix(rough, 0.07, film);
    c = mix(c, vec3(0.86, 0.90, 0.90), froth * 0.85);
    // The bed of a drained channel: brown mud with a shine on it, and no light playing through water that is gone.
    float dried = SWAMP * step(0.0005, uEdge.w) * smoothstep(0.0, 1.0, max(uEdge.w / 1000.0, fract(uEdge.w) / 0.99)) * smoothstep(-0.22, -0.32, vP.y);
    c = mix(c, mix(vec3(0.115, 0.074, 0.046), vec3(0.260, 0.180, 0.110), smoothstep(0.2, 0.75, e.r * 0.6 + n1.r * 0.45)), dried * 0.85); rough = mix(rough, 0.42, dried);
    if (vP.y < 0.05) {
      float k = texture(uNoise, w * 0.22 + uEye.w * vec2(0.021, 0.013)).r - texture(uNoise, w * 0.22 - uEye.w * vec2(0.017, 0.022) + 0.4).r;
      c *= 1.0 + 1.4 * pow(1.0 - min(abs(k) * 5.0, 1.0), 4.0) * smoothstep(-2.5, -0.1, vP.y) * (1.0 - dried);
    }
    // Rain fills the low places first: puddles creep out from between the stones.
    float low = n1.r * 0.60 + n2.r * 0.40 + s.r * 0.05 + (0.42 - e.r) * 0.10, dry = (1.0 - shore) * (1.0 - crag) * smoothstep(0.30, 0.50, uSky.w);
    pud = dry * smoothstep(0.646, 0.659, low); brim = dry * smoothstep(0.612, 0.648, low);
    c *= mix(1.0, 0.62, uSky.w); c *= 1.0 - 0.38 * brim; rough = mix(rough, 0.05, pud);
    n = normalize(n + vec3(tip.x, 0.0, tip.y) * 1.9 * rise * (1.0 - pud) * (1.0 - film * 0.85));
  }
  // Ground is the stage: less colour and less speckle than whoever stands on it.
  if (uCone.w < 0.5) { float q = dot(c, vec3(0.3, 0.55, 0.15)); vec3 calm = mix(vec3(q), c, 0.93); calm = calm * mix(1.0, pow(0.16 / max(q, 0.02), 0.20), 0.8); c = calm * 0.97; }
  vec3 done = lit(c, n, vP, rough, ao, 0.0, 0.0) * mix(0.72, 1.0, ao);
  // Still water shows the sky, clouds and all, and a little of the mud under it.
  done = mix(done, done * 0.45 + uSky.rgb * mix(vec3(0.17, 0.20, 0.23), vec3(0.40, 0.44, 0.47), smoothstep(0.35, 0.65, n2.b)) * ao, max(pud * 0.88, gloss * 0.34));
  // Below the edge of the highlands lies cloud.
  if (HIGHLANDS > 0.5) done = mix(done, (vec3(0.74, 0.80, 0.82) + (texture(uNoise, w * 0.02 + uEye.w * 0.004).r - 0.5) * 0.35) * (uSky.rgb * 0.7 + uSunCol.rgb * 0.2), smoothstep(-1.5, -8.0, vP.y) * 0.94);
  o = vec4(fogged(done, vP), 1.0);
}`,
};

export const sea = {
  vs: HEAD + FRAME + ROLL + `
layout(location=0) in vec3 aPos; layout(location=2) in vec4 aCol; layout(location=9) in vec2 aDeep;
out vec3 vP; out vec2 vK; out float vRoll; out float vEbb;
void main() {
  vRoll = rolling(aPos.xz); vEbb = 0.0;
  vec3 p = aPos; float d = aDeep.x;
  // The swamp's arms can be drained: how far each has run dry is in one number, and the third colour says which arm this is and how much of it goes.
  if (SWAMP > 0.5 && uEdge.w > 0.0) { float east = floor(uEdge.w) / 1000.0, south = fract(uEdge.w) / 0.99, low = 0.95 * (aCol.b > 0.505 ? (aCol.b - 0.51) / 0.49 * east : aCol.b / 0.49 * south); p.y -= low; d -= low; vEbb = low; }
  float h = smoothstep(0.0, 2.2, d);
  p.y += (sin(p.x * 0.42 + uEye.w * 1.1) * 0.05 + sin(p.z * 0.33 - uEye.w * 0.9 + p.x * 0.13) * 0.05) * h * (1.0 + uSunDir.w * 2.5);
  vP = p; vK = vec2(d, aDeep.y); gl_Position = uView * vec4(p, 1.0);
}`,
  fs: HEAD + FRAME + LIGHT + SWELL + `
in vec3 vP; in vec2 vK; in float vRoll; in float vEbb; out vec4 o;
void main() {
  vec2 w = vP.xz; float t = uEye.w;
  // Where a channel has drained, what is left lies in puddles with a ragged edge.
  float deep = vK.x + (vEbb > 0.0 ? (texture(uNoise, w * 0.11).g - 0.5) * 0.55 * smoothstep(0.0, 0.3, vEbb) : 0.0);
  if (deep < (vEbb > 0.05 ? 0.0 : -0.12)) discard;
  float a = texture(uNoise, w * 0.055 + t * vec2(0.008, 0.005)).r;
  float b = texture(uNoise, w * 0.12 - t * vec2(0.013, -0.009)).g;
  float c2 = texture(uNoise, w * 0.31 + t * vec2(0.02, 0.026)).b;
  float d = max(deep, 0.0), high = max(HIGHLANDS, SWAMP);
  vec2 sw = swell(vRoll, d + (b - 0.5) * 0.35);
  // Which way is out to sea, from how the depth changes across the picture.
  vec2 wx = dFdx(w), wy = dFdy(w); float dx = dFdx(vK.x), dy = dFdy(vK.x), det = wx.x * wy.y - wx.y * wy.x;
  vec2 out_ = vec2(wy.y * dx - wx.y * dy, wx.x * dy - wy.x * dx) / (abs(det) < 1e-9 ? 1e-9 : det); out_ /= max(length(out_), 1e-4);
  // The face of a wave leans to the land and its back to the sea.
  float lift = smoothstep(0.80, 0.99, sw.x);
  float back = smoothstep(0.30, 0.02, sw.x), tall = smoothstep(2.6, 0.7, d) * smoothstep(0.02, 0.2, d) * (1.0 - high);
  vec2 lean = out_ * (back * 0.22 - lift * 0.42) * tall;
  vec3 n = normalize(vec3((a - b) * 0.8 + (c2 - 0.5) * 0.35 + lean.x, 1.0, (b - c2) * 0.55 + lean.y));
  // Pale over the sand, turquoise in the lagoon, ink past the reef; dark heads of coral show through, and light comes through a wave about to break.
  float far = d + (a - 0.5) * 0.7;
  vec3 body = mix(vec3(0.16, 0.62, 0.53), vec3(0.020, 0.300, 0.340), smoothstep(0.1, 1.3, far));
  body = mix(body, vec3(0.006, 0.090, 0.180), smoothstep(1.2, 3.0, far));
  float coral = texture(uNoise, w * 0.045 + 0.7).g + (b - 0.5) * 0.35;
  body *= 1.0 - 0.45 * smoothstep(0.56, 0.64, coral) * smoothstep(0.5, 1.0, d) * smoothstep(3.4, 2.0, d) * (1.0 - high);
  body += vec3(0.05, 0.20, 0.15) * lift * tall;
  body = mix(body, mix(vec3(0.085, 0.120, 0.050), vec3(0.010, 0.040, 0.032), smoothstep(0.12, 0.62, d + (a - 0.5) * 0.35)), SWAMP); // Green over the mud, black in the channels.
  body = mix(body, vec3(0.05, 0.50, 0.47), REEFY * smoothstep(1.4, 0.5, d) * 0.7);
  // Mountain water: clear brown over the stones, black in the deep, and hardly any surf.
  body = mix(body, mix(vec3(0.115, 0.150, 0.085), vec3(0.008, 0.040, 0.046), smoothstep(0.1, 1.5, d + (a - 0.5) * 0.4)), high);
  body *= mix(1.0, 0.5, uSunDir.w);
  float sh = shadow(vP, vec3(0.0, 1.0, 0.0));
  vec3 v = normalize(uEye.xyz - vP);
  vec3 h = normalize(v + uSunDir.xyz);
  float sp = pow(max(dot(n, h), 0.0), 260.0) * 7.0 * sh;
  float fr = 0.03 + 0.5 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
  // The sun on the water: small flakes of light on whichever faces lean to it, more of them out where it is deep. Never a mirror.
  float flake = texture(uNoise, mat2(0.80, 0.60, -0.60, 0.80) * w * vec2(0.62, 1.05) + t * vec2(0.05, 0.03)).r + (c2 - 0.5) * 0.75 + (a - 0.5) * 0.9;
  flake = smoothstep(0.80, 0.98, flake) * smoothstep(-0.02, 0.14, dot(n.xz, normalize(uSunDir.xz + 1e-4)));
  sp += flake * 0.34 * sh * (1.0 - uSunDir.w) * mix(0.45, 1.0, smoothstep(0.4, 1.8, d));
  vec3 c = body * (uSky.rgb * 0.8 + uSunCol.rgb * 0.42 * (0.4 + 0.6 * sh)) + uSky.rgb * fr + uSunCol.rgb * sp;
  // Each wave lifts as it comes in, whitens as it breaks, and trails torn foam behind it.
  float lace = abs(a - b + (c2 - 0.5) * 0.30), breaking = smoothstep(1.35, 0.45, d);
  float foam = smoothstep(0.13, 0.02, sw.x + (c2 - 0.5) * 0.12) * breaking * step(0.0, sw.x);
  foam = max(foam, smoothstep(0.075, 0.02, lace) * smoothstep(0.62, 0.05, sw.x) * smoothstep(1.7, 0.3, d) * mix(0.72, 0.16, REEFY)); // Over a wide shoal it would cover everything.
  foam = max(foam, smoothstep(0.10, 0.0, d - climb(swell(vRoll, 0.0)) * 0.2 + (c2 - 0.5) * 0.10) * 0.55);
  // Broken water on the reef, further out.
  foam = max(foam, smoothstep(0.60, 0.72, b * 0.6 + a * 0.55 + sin(d * 2.1 - t * 0.7) * 0.05) * smoothstep(1.7, 2.5, d) * 0.55);
  // The river runs south, and only breaks up where it is thin or falling.
  float run = texture(uNoise, vec2(w.x * 0.34, w.y * 0.07 - t * 0.11)).r;
  float thin = smoothstep(0.62, 0.74, run) * smoothstep(0.75, 0.15, d) * 0.6 + smoothstep(-0.15, -0.8, vP.y) * smoothstep(0.42, 0.62, texture(uNoise, vec2(w.x * 0.5, w.y * 0.16 - t * 0.5)).g);
  foam = mix(foam, thin * smoothstep(-31.0, -25.0, w.y) * (1.0 - SWAMP), high);
  c = mix(c, (uSky.rgb * 0.7 + uSunCol.rgb * 0.33) * vec3(0.95, 0.98, 1.0), clamp(foam, 0.0, 0.92));
  float alpha = clamp(smoothstep(-0.06, 1.7, d) * 0.9 + 0.22 * smoothstep(-0.05, 0.1, d) + foam * 0.8 + sp, 0.0, 1.0) * max(high, smoothstep(0.01, 0.26, deep)); // The sea thins to nothing before it dips under the sand, so the edge never shows as a line.
  alpha = max(alpha, SWAMP * 0.80 * smoothstep(0.02, 0.22, deep));
  alpha = max(alpha, REEFY * 0.42 * smoothstep(0.03, 0.17, vK.x)); // A shoal is wide enough to have a colour of its own.
  o = vec4(fogged(c, vP), alpha);
}`,
};

/** The shade of a room leaves this out: it needs a texture the shade never asks for. */
const WASHED = `  // A footprint goes with the first wave that has climbed past it since it was made. Its age is where the others say how dry they are.
  if (iB.w > 2.5 && iB.w < 3.5 && (uTiltK.w < 0.5 || uTiltK.w > 4.5) && iA.y < 0.42) {
    float roll = rolling(iA.xz); vec2 s = swell(roll, 0.0);
    for (int k = 0; k < 20; k++) {
      float high = swell(roll - float(k), 0.0).y, ago = s.x + float(k) - 0.26 * clamp(iA.y / high, 0.0, 1.0);
      if (high > iA.y + 0.004 && ago > 0.0 && ago < iC.w * 0.13) vK.w *= 1.0 - smoothstep(0.0, 0.10, ago);
    }
  }`;
// Whatever lies flat on a floor or a wall. The numbers are those in game/art/marks.blood: 0 a spray, 1 a pool, 2 a bullet hole, 3 a footprint.
const markVs = (nook) => HEAD + FRAME + (nook ? '' : ROLL + SWELL) + `
layout(location=0) in vec2 aQ;
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iC; layout(location=7) in vec2 iD;
out vec2 vQ; out vec3 vP; flat out vec3 vN; flat out vec3 vT; flat out vec4 vK; flat out float vS;
void main() {
  vS = iD.y;
  vec3 n = iB.xyz, d = n.y > 0.5 ? vec3(iC.x, 0.0, iC.y) : vec3(0.0, -1.0, 0.0);
  vec3 a = normalize(d - n * dot(d, n)), b = cross(n, a);
  vec3 p = iA.xyz + (a * aQ.y + b * aQ.x) * iA.w * 1.3;
  vQ = aQ * 1.3; vP = p; vN = n; vT = a; vK = vec4(iB.w, iC.zw, iD.x);
${nook ? '' : WASHED}
  // Judged a little nearer than it is, so boards, flagstones and the grain of the land do not swallow it.
  vec4 q = uView * vec4(p, 1.0), near = uView * vec4(p + normalize(uEye.xyz - p) * 0.07, 1.0);
  gl_Position = vec4(q.xy, near.z / near.w * q.w, q.w);
  if ((iB.w > 5.5) != ${nook}) gl_Position = vec4(0.0, 0.0, -2.0, 1.0); // the other program's
}`;
export const marks = {
  vs: markVs(false),
  fs: HEAD + FRAME + LIGHT + `
in vec2 vQ; in vec3 vP; flat in vec3 vN; flat in vec3 vT; flat in vec4 vK; flat in float vS; out vec4 o;
vec3 hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
void main() {
  float seed = vK.y, dry = vK.z, r = length(vQ), a, thick; vec3 n = vN;
  if (vK.x > 3.5) {
    // Lamplight. It is added to what is there and hides nothing, so nobody behind a window goes unseen.
    vec3 warm = vec3(1.25, 0.40, 0.05) * vK.w;
    if (vK.x > 4.5) {
      vec2 e = smoothstep(vec2(vK.y, vK.z), vec2(vK.y, vK.z) - 0.10, abs(vQ));
      // The lamp stands somewhere in the room: brightest low down and off to one side, and the corners keep their dark.
      vec2 m = (vQ - vec2(vS, 0.18)) / vec2(vK.y, vK.z); float d = dot(m, m);
      o = vec4(warm * e.x * e.y * (0.05 + 0.34 * exp(-d * 0.9) + 1.5 * exp(-d * 9.0)), 0.0); return;
    }
    // On the ground it is as wide as the window at the wall, and wider and weaker further out.
    float t = vQ.y / 2.6 + 0.5, w = mix(0.62, 1.22, t);
    float k = smoothstep(w, w * 0.35, abs(vQ.x)) * smoothstep(0.0, 0.05, t) * pow(1.0 - t, 1.4);
    vec4 g = texture(uNoise, vP.xz * 0.9 + seed);
    o = vec4(warm * vec3(1.0, 0.86, 0.72) * k * (0.75 + (g.r - 0.5) * 0.5), 0.0); return;
  }
  if (vK.x > 2.5) {
    // Pressed into sand or mud: three toes and a heel for a bird, a pad and toes for a paw, two halves for a hoof. The far edge catches the light. A seed below 0 is mud.
    vec2 q = vec2(abs(vQ.x), vQ.y); float e;
    if (vS < 0.25) {
      vec2 m = vec2(vQ.x, vQ.y + 0.25), k = vec2(abs(m.x), m.y), t = vec2(0.62, 0.78);
      e = min(length(m - vec2(0.0, clamp(m.y, -0.45, 1.1))) - 0.20 + 0.06 * m.y, length(k - t * clamp(dot(k, t) / dot(t, t), 0.0, 1.0)) - 0.17);
    } else if (vS < 0.75) e = min(length((vQ + vec2(0.0, 0.28)) * vec2(0.9, 1.15)) - 0.42, min(length(q - vec2(0.17, 0.62)) - 0.17, length(q - vec2(0.50, 0.32)) - 0.16));
    else e = length((q - vec2(0.27, 0.05)) * vec2(1.8, 0.85)) - 0.42;
    e += (texture(uNoise, vP.xz * 1.7 + seed).r - 0.5) * 0.14;
    vec2 g = vec2(dFdx(e), dFdy(e)); vec3 slope = dFdx(vP) * g.x + dFdy(vP) * g.y;
    float in_ = smoothstep(0.05, -0.08, e), rim = smoothstep(0.22, 0.04, e) * (1.0 - in_);
    a = max(in_ * 0.78, rim * 0.38) * vK.w; if (a < 0.01) discard;
    n = normalize(n + normalize(slope + vec3(1e-5)) * (in_ * smoothstep(-0.25, 0.0, e) - rim) * 0.8);
    o = vec4(fogged(lit(seed < 0.0 ? mix(vec3(0.25, 0.135, 0.085), vec3(0.050, 0.028, 0.018), in_) : mix(vec3(0.74, 0.60, 0.40), vec3(0.20, 0.13, 0.075), in_), n, vP, 0.95, 1.0, 0.0, 0.0), vP) * a, a); return;
  }
  if (vK.x > 1.5) {
    // A dark hole in a pale, splintered rim.
    float t = atan(vQ.y, vQ.x), q = r * (1.0 + 0.16 * sin(t * 5.0 + seed * 40.0) + 0.10 * sin(t * 9.0 - seed * 70.0));
    a = smoothstep(1.0, mix(0.86, 0.1, vS), q) * vK.w; if (a < 0.01) discard;
    vec3 c = mix(vec3(0.010, 0.008, 0.007), vec3(0.20, 0.16, 0.12), smoothstep(0.52, 0.66, q) * (1.0 - vS));
    o = vec4(fogged(lit(c, n, vP, 0.95, 1.0, 0.0, 0.0), vP) * a, a); return;
  }
  vec2 w = vN.y > 0.5 ? vP.xz : vec2(vP.x + vP.z, vP.y);
  vec4 big = texture(uNoise, w * 0.23 + seed), fine = texture(uNoise, w * 0.9 + seed);
  if (vK.x > 0.5) {
    // The noise belongs to the floor and not to the pool, so a growing pool finds its way round the high places.
    float in_ = 1.0 - r + (big.r - 0.5) * 0.52 + (fine.g - 0.5) * 0.10;
    a = smoothstep(0.0, 0.05, in_); thick = smoothstep(0.0, 0.5, in_);
    // Rounded at the rim, like anything that wets a floor.
    vec3 b = cross(vN, vT);
    n = normalize(n + (vT * vQ.y + b * vQ.x) / max(r, 0.05) * smoothstep(0.22, 0.02, in_) * 0.55 + vec3(fine.r - 0.5, 0.0, fine.b - 0.5) * 0.10);
  } else {
    // One wet patch where most of it came down, and drops that get smaller the further they flew.
    float d = length((vQ - vec2(0.0, -0.34)) * vec2(1.45, 1.0)) + (big.g - 0.5) * 0.5 + (fine.r - 0.5) * 0.34;
    a = smoothstep(0.42, 0.36, d);
    for (int i = 0; i < 2; i++) {
      vec2 g = vQ * (i == 0 ? vec2(4.2, 3.0) : vec2(7.5, 5.5)) + seed * 37.0 + float(i) * 11.3, id = floor(g); vec3 h = hash(id + floor(seed * 91.0));
      float s = h.z * h.z * 0.40 * smoothstep(1.15, 0.25, length(vQ - vec2(0.0, 0.05)));
      a = max(a, smoothstep(s, s * 0.7, length((g - id - 0.5 - (h.xy - 0.5) * 0.35))) * step(0.05, s));
    }
    // On a wall it runs.
    if (vN.y < 0.5) { float k = vQ.x * 4.5 + seed * 9.0; vec3 h = hash(vec2(floor(k), seed * 50.0)); a = max(a, smoothstep(0.16, 0.10, abs(fract(k) - 0.5)) * step(-0.3, vQ.y) * smoothstep(h.x * 1.1 + 0.02, h.x * 1.1 - 0.06, vQ.y) * step(abs(vQ.x), 0.42)); }
    thick = 0.45 + 0.4 * smoothstep(0.4, 0.1, d);
    n = normalize(n + vec3(fine.r - 0.5, 0.0, fine.b - 0.5) * 0.25);
  }
  a *= vK.w * mix(0.80, 0.95, thick);
  if (a < 0.01) discard;
  vec3 c = mix(mix(vec3(0.20, 0.006, 0.006), vec3(0.085, 0.002, 0.003), thick), vec3(0.062, 0.008, 0.007), dry);
  o = vec4(fogged(lit(c, n, vP, mix(0.10, 0.75, dry), 1.0, 0.0, 0.0), vP) * a, a);
}`,
};

// Shade in a room: round the foot of a thing, or in from the walls. It only darkens what is there. A program of its own, because it covers whole floors and the one for marks is long.
export const nooks = {
  vs: markVs(true),
  fs: HEAD + `
in vec2 vQ; flat in vec4 vK; flat in float vS; out vec4 o;
void main() {
  vec2 e = abs(vQ) - vK.yz; float d = vK.x > 6.5 ? -max(e.x, e.y) : length(max(e, 0.0));
  float k = d < 0.0 ? 0.0 : 1.0 - min(d / vS, 1.0);
  o = vec4(0.0, 0.0, 0.0, k * k * vK.w);
}`,
};

export const dust = {
  vs: HEAD + FRAME + `
layout(location=0) in vec2 aQ; uniform highp sampler2DShadow uShadow;
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iC; layout(location=7) in vec2 iD;
out vec2 vQ; out vec4 vC; flat out float vK; out float vS; out vec2 vW;
void main() {
  vec3 p = iA.xyz; float s = iA.w, k = iB.w; vQ = aQ; vC = iC; vK = k; vS = iD.x;
  vec3 r = vec3(uTurn.y, 0.0, -uTurn.x), v = normalize(uEye.xyz - p), u = normalize(cross(v, r));
  if (k > 16.5) {
    vec3 d = iB.xyz - p; vec2 e = normalize(d.xz + vec2(0.0, 0.0001));
    p += d * (aQ.y * 0.5 + 0.5) + vec3(-e.y, 0.0, e.x) * aQ.x * s;
  } else if (k > 15.5) { p += vec3(aQ.x, 0.0, aQ.y) * s; }
  else if (k > 0.5 && k < 1.5 || k > 6.5) {
    vec3 d = iB.xyz - p; vec3 e = normalize(cross(d + vec3(0.0, 0.0001, 0.0), v));
    p += d * (aQ.y * 0.5 + 0.5) + e * aQ.x * s;
  } else if (k > 2.5 && k < 3.5) { p += vec3(aQ.x, 0.0, aQ.y) * s; }
  else {
    float c = cos(iD.x), n = sin(iD.x);
    vec2 q = vec2(aQ.x * c - aQ.y * n, aQ.x * n + aQ.y * c);
    if (k > 1.5 && k < 2.5 || k > 5.5) { q.y *= 0.35 + 0.65 * abs(sin(iD.x * 1.7)); }
    p += (r * q.x + u * q.y) * s;
  }
  vW = p.xz; gl_Position = uView * vec4(p, 1.0);
  // A mote is only seen where the sun falls on it. Asked once for each, not at every dot.
  if (iD.y > 0.5) { vec3 q = (uSunView * vec4(iA.xyz, 1.0)).xyz * 0.5 + 0.5; vC.a *= 0.02 + 0.98 * textureLod(uShadow, vec3(q.xy, q.z - 0.0012), 0.0); }
  // A big flash stands on the ground, not in it: without this the near half of a blast is cut off along a straight line.
  if (k > 3.5 && k < 5.5 && s > 1.0) { vec4 m = uView * vec4(iA.xyz + v * s * 0.9, 1.0); gl_Position.z = m.z / m.w * gl_Position.w; }
}`,
  fs: HEAD + FRAME + `
in vec2 vQ; in vec4 vC; flat in float vK; in float vS; in vec2 vW; out vec4 o;
uniform highp sampler2D uNoise;
void main() {
  if (vK > 16.5) {
    // A light in the wet, drawn out toward whoever looks: whole on water, on land only where the puddles lie. They are the same sums as in the ground shader.
    float t = uEye.w; vec4 m = texture(uNoise, vW * 0.42 + t * vec2(0.03, 0.05));
    float x = vQ.x + sin(vQ.y * 13.0 + t * 1.7) * 0.10 + (m.r - 0.5) * 0.45, k = exp(-x * x * 7.0) * pow(max(1.0 - vQ.y * vQ.y, 0.0), 1.5) * (0.72 + 0.28 * sin(vQ.y * 25.0 + m.g * 7.0 - t * 2.3));
    if (vS < 0.5) {
      mat2 r1 = mat2(0.829, 0.559, -0.559, 0.829), r2 = mat2(0.454, -0.891, 0.891, 0.454);
      float low = texture(uNoise, r1 * vW * 0.031).r * 0.60 + texture(uNoise, r2 * vW * 0.133 + 0.3).r * 0.40;
      k *= 0.20 + 0.80 * smoothstep(0.622, 0.652, low);
    } else k *= 0.35 + 0.65 * smoothstep(0.40, 0.58, m.g);
    o = vec4(vC.rgb * vC.a * k, 0.0); return;
  }
  if (vK > 15.5) {
    // Rings on water: the side of each that leans to the sun is light, the other dark.
    float r = length(vQ), torn = 0.55 + 0.9 * (texture(uNoise, vW * 0.7).r - 0.2);
    float w = sin(r * 17.0) * smoothstep(1.0, 0.72, r) * smoothstep(0.12, 0.45, r) * dot(vQ / max(r, 0.01), normalize(uSunDir.xz + 1e-4)) * vC.a * torn;
    o = vec4((uSky.rgb * 0.55 + uSunCol.rgb * 0.30) * max(w, 0.0), max(-w, 0.0) * 0.42); return;
  }
  float r = length(vQ), a; vec3 c = vC.rgb; float add = 0.0;
  vec3 amb = uSky.rgb * 0.75 + uSunCol.rgb * 0.4;
  if (vK < 0.5) { a = smoothstep(1.0, 0.1, r); a *= a * vC.a; c *= amb; }
  else if (vK < 1.5) { a = (1.0 - abs(vQ.x)) * (0.5 - vQ.y * 0.5) * vC.a; add = 1.0; }
  else if (vK < 2.5) { a = step(abs(vQ.x) + abs(vQ.y) * 0.7, 0.8) * vC.a; c *= amb; }
  else if (vK < 3.5) { a = smoothstep(0.16, 0.0, abs(r - 0.82)) * vC.a; add = 0.5; }
  else if (vK < 4.5) { float t = atan(vQ.y, vQ.x); float s = 0.42 + 0.5 * pow(abs(cos(t * 2.5 + vS)), 6.0); a = smoothstep(s, s * 0.25, r); add = 1.0; }
  else if (vK < 5.5) { a = pow(max(1.0 - r, 0.0), 2.0) * vC.a; add = 1.0; }
  else if (vK > 10.5) {                 // small wings, from above, head at the top: 11 a butterfly, 12 a dragonfly, 13 a bat, 14 a gull, 15 a fish
    float x = abs(vQ.x), y = vQ.y, wing, body;
    if (vK < 11.5) {
      float f = x / (0.22 + 0.78 * abs(sin(vS)));
      float fore = step(length(vec2((f - 0.50) * 1.0, (y - 0.32 - f * 0.25) * 1.25)), 0.50), hind = step(length(vec2((f - 0.36) * 1.25, (y + 0.36 + f * 0.1) * 1.3)), 0.42);
      wing = max(fore, hind); body = step(length(vec2(vQ.x * 9.0, y * 1.25)), 0.75);
      float edge = max(fore * smoothstep(0.34, 0.50, length(vec2(f - 0.50, (y - 0.32 - f * 0.25) * 1.25))), hind * (1.0 - fore) * smoothstep(0.28, 0.42, length(vec2((f - 0.36) * 1.25, (y + 0.36 + f * 0.1) * 1.3))));
      c = mix(c, vec3(0.03, 0.02, 0.02), max(edge * 0.75, body)); a = max(wing, body) * vC.a; c *= amb;
    } else if (vK < 12.5) {
      wing = max(step(abs(y - 0.42 - x * 0.10), 0.115 * (1.1 - x * 0.35)), step(abs(y - 0.12 + x * 0.12), 0.115 * (1.1 - x * 0.35))) * step(x, 0.97);
      body = max(step(length(vec2(vQ.x * 6.0, (y - 0.42) * 2.2)), 0.75), step(x, 0.055) * step(y, 0.4)); 
      a = max(wing * 0.34, body) * vC.a; c = mix(vec3(0.75, 0.85, 0.90), c, body) * amb;
    } else if (vK < 13.5) {
      float f = x / (0.35 + 0.65 * abs(sin(vS)));
      wing = step(f, 1.0) * step(y, 0.45 - f * f * 0.35) * step(-0.12 - 0.34 * f + 0.20 * abs(sin(f * 9.4)), y); body = step(length(vec2(vQ.x * 4.5, y - 0.12)), 0.55);
      a = max(wing, body) * vC.a; c *= amb;
    } else if (vK < 14.5) {
      float f = x / max(abs(sin(vS)), 0.35), bow = 0.30 + 0.34 * f - 0.72 * f * f;
      wing = step(f, 1.0) * step(abs(y - bow), 0.17 * (1.05 - f)); body = step(length(vec2(vQ.x * 6.5, (y - 0.12) * 1.15)), 0.78); float tail = step(x, 0.02 - 0.09 * y) * step(-0.90, y) * step(y, -0.5);
      a = max(wing, max(body, tail)) * vC.a; c = mix(c, c * 0.62, wing * (1.0 - body)); c = mix(c, vec3(0.02), wing * smoothstep(0.80, 0.84, f)); c = mix(c, vec3(0.80, 0.45, 0.08) * step(0.5, vC.r), step(0.80, y) * body); c *= amb;
    } else {
      body = step(length(vec2(vQ.x * 1.5, y * 1.1 - 0.15)), 0.80); float tail = step(x, 0.10 - (y + 0.55) * 1.5) * step(-0.98, y) * step(y, -0.52);
      a = max(body, tail) * vC.a; c = mix(c, c * 0.45, smoothstep(0.35, 0.0, x)) * amb * 1.4;
    }
  }
  else if (vK > 9.5) {                  // a bird from above, head at the top: swept wings that shorten as they beat
    float x = abs(vQ.x) / (0.4 + 0.6 * abs(sin(vS))), y = vQ.y;
    float wing = step(x, 1.0) * step(abs(y - 0.28 + 0.62 * x * x), 0.30 * (1.0 - x * 0.75));
    float body = step(length(vec2(vQ.x * 5.2, y - 0.1)), 0.78), tail = step(abs(vQ.x), 0.05 - 0.14 * (y + 0.4)) * step(y, -0.4) * step(-0.95, y);
    a = max(wing, max(body, tail)) * vC.a; c *= amb * (1.0 - 0.55 * max(x * wing * (1.0 - body), tail * 0.6)) * 1.15;
  }
  else if (vK > 8.5) { a = smoothstep(1.0, 0.6, length(vec2(vQ.x, max(vQ.y - 0.6, (vQ.y - 0.6) * 0.62)))) * vC.a; c *= amb; }
  else if (vK > 6.5) {                  // a tongue of flame from its root to its tip, ragged, white inside and red at the edge
    float t = vQ.y * 0.5 + 0.5, w = pow(t, 0.4) * (1.0 - t) * 1.75 * (1.0 + 0.26 * sin(t * 15.0 + vS * 5.0 + vQ.x * 2.0) + 0.16 * sin(t * 33.0 - vS * 9.0));
    float e = 1.0 - abs(vQ.x) / max(w, 0.001), hot = e * (1.0 - t * 0.75);
    a = smoothstep(0.0, 0.45, e) * vC.a; add = 1.0;
    c = mix(c * vec3(0.75, 0.30, 0.12), c, smoothstep(0.05, 0.55, hot)) + c.r * vec3(0.5, 0.75, 0.7) * smoothstep(0.45, 0.9, hot);
  }
  else { a = step(abs(vQ.x) * 2.3 + vQ.y * vQ.y, 0.9) * vC.a * (0.75 + 0.25 * step(0.06, abs(vQ.x))); c *= amb; }
  if (a < 0.004) discard;
  o = vec4(c * a, a * (1.0 - add));
}`,
};

// Rain. Each drop is one instance and knows only its number: from that and the time it works out where it falls, what is under it, and its splash.
// `uRain` mirrors `Scene.pour` and `uCover` mirrors `cover`, both in game/art/rain.blood.
export const rain = {
  vs: HEAD + FRAME + `
layout(location=0) in vec2 aQ;
uniform vec4 uRain[3]; uniform float uPixel; uniform highp sampler2D uCover;
out vec2 vQ; flat out vec4 vK; flat out vec3 vC;
vec4 dice(uint a, uint b) {
  uvec4 v = uvec4(a, b, a ^ 0x9E3779B9u, b + 0x7F4A7C15u) * 1664525u + 1013904223u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z; v ^= v >> 16u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return vec4(v >> 8u) / 16777216.0;
}
vec4 under(vec2 p) { return texelFetch(uCover, clamp(ivec2((p + 64.0) * 2.0), 0, 255), 0) * 255.0; }
bool dry(vec4 c) { return c.z > 254.5 || c.z > 0.5 && abs(c.z - uRain[2].x) < 0.5; } // indoors with the roof lifted off, or a ruin
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vQ = aQ; vK = vec4(0.0); vC = vec3(0.0);
  uint id = uint(gl_InstanceID);
  vec4 own = dice(id, 77u);
  // A quarter are fat drops, near enough to see one by one; the rest are the grey of the rain behind them.
  float fat = step(0.75, own.x), storm = uRain[0].y, speed = uRain[2].z * (0.85 + 0.3 * own.y) * mix(0.9, 1.1, fat), top = uRain[2].y;
  float fall = top / speed, rest = 0.34, turn = uEye.w / (fall + rest) + own.z, t = fract(turn) * (fall + rest);
  vec4 h = dice(id, uint(floor(turn)));
  // Where it lands: a spot in the world, not on the screen, so walking does not drag the rain along.
  vec2 at = uRain[1].xy + uRain[1].zw * (fract(h.xy - uRain[1].xy / uRain[1].zw) - 0.5);
  vec2 spot = vec2(at.x * uTurn.y + at.y * uTurn.x, at.y * uTurn.y - at.x * uTurn.x);
  vec4 c = under(spot);
  if (dry(c)) return;
  float floor_ = (c.x * 256.0 + c.y) / 65535.0 * 100.0 - 40.0;
  // Gusts come over in sheets.
  vec2 w = spot - vec2(1.0, 0.3) * uEye.w * (3.0 + storm * 8.0);
  float sheet = 0.5 + 0.5 * sin(w.x * 0.33 + sin(w.y * 0.21) * 1.7) * sin(w.y * 0.27 - w.x * 0.11);
  float a = mix(1.0, 0.35 + 1.1 * sheet, 0.35 + storm * 0.55);
  vec3 p = vec3(spot.x, floor_, spot.y), amb = uSky.rgb * 0.62 + uSunCol.rgb * 0.30 + 0.10;
  vec3 r = vec3(uTurn.y, 0.0, -uTurn.x);
  if (t < fall) {
    vec3 way = vec3(-uRain[0].z, 1.0, -uRain[0].w); // up the streak, against the wind
    float y = top - t * speed, len = min(speed * mix(0.050, 0.062, fat), top - y);
    vec3 low = p + way * y;
    if (dry(under(low.xz)) && low.y < floor_ + 4.0) return;
    vec3 v = uEye.xyz - low;
    // From indoors, rain in front of the house would seem to fall in the room.
    if (uRain[2].x > 0.5) { vec3 g = low - v * (low.y - uMe.y) / v.y; if (dry(under(g.xz))) return; }
    float px = length(v) * uPixel, wide = mix(0.006, 0.010, fat), thick = max(wide, px * 0.75);
    vec3 e = normalize(cross(way, v));
    gl_Position = uView * vec4(low + way * len * (aQ.y * 0.5 + 0.5) + e * aQ.x * thick, 1.0);
    vK = vec4(0.0, 0.0, 0.0, a * mix(0.22, 0.50, fat) * pow(wide / thick, 0.6)); vC = amb * vec3(0.86, 0.96, 1.06);
  } else {
    float k = (t - fall) / rest, pool = step(100.0, c.w) * step(c.w, 200.0), tin = step(200.0, c.w);
    // The mist of drops too small to follow leaves only some splashes, or the ground boils.
    if (fat < 0.5 && h.z > 0.3) return;
    float size = mix(0.15, 0.24, fat) * mix(1.0, 1.5, pool) * (0.8 + 0.4 * h.w);
    vec3 v = normalize(uEye.xyz - p), u = cross(v, r);
    gl_Position = uView * vec4(p + v * 0.16 + (r * aQ.x + u * aQ.y) * size, 1.0);
    vK = vec4(1.0 + pool + tin * 2.0, k, h.w * 6.28, a * mix(0.55, 0.85, fat)); vC = amb * vec3(0.92, 0.99, 1.05);
  }
}`,
  fs: HEAD + FRAME + `
in vec2 vQ; flat in vec4 vK; flat in vec3 vC; out vec4 o;
void main() {
  float a, k = vK.y;
  if (vK.x < 0.5) { float s = vQ.y * 0.5 + 0.5; a = (1.0 - vQ.x * vQ.x) * smoothstep(0.0, 0.06, s) * pow(1.0 - s, 0.7); }
  else {
    // Beads thrown up in a crown, over a faint ring lying on the ground. Water has two clear rings instead; a roof only beads.
    float r = length(vec2(vQ.x, vQ.y / uTiltK.x)), ring = 0.0;
    if (vK.x < 1.5) ring = smoothstep(0.16, 0.0, abs(r - 0.10 - 0.55 * sqrt(k))) * (1.0 - k) * (1.0 - k) * 0.42;
    else if (vK.x < 2.5) ring = (smoothstep(0.10, 0.0, abs(r - 0.10 - 0.78 * sqrt(k))) * 0.8 + smoothstep(0.10, 0.0, abs(r - 0.62 * k)) * 0.5) * (1.0 - k);
    float beads = 0.0;
    if (vK.x < 1.5 || vK.x > 2.5) for (int i = 0; i < 5; i++) {
      float t = vK.z + float(i) * 1.2566, up = 0.7 + 0.6 * fract(vK.z * 3.7 + float(i) * 0.37);
      vec2 q = vec2(cos(t) * 0.85 * k, sin(t) * 0.45 * k + up * 2.2 * k * (0.85 - k)), way = normalize(vec2(cos(t) * 0.85, sin(t) * 0.45 + up * 2.2 * (0.85 - 2.0 * k))), d = vQ - q;
      float along = dot(d, way), off = dot(d, vec2(-way.y, way.x));
      beads = max(beads, smoothstep(1.0, 0.3, length(vec2(along / 0.20, off / 0.075))));
    }
    a = max(ring, beads * (1.0 - k * k * k));
  }
  a *= vK.w;
  if (a < 0.004) discard;
  o = vec4(vC * a, a * 0.55); // half light laid on top, half cover, so it shows on pale sand and on dark leaves alike
}`,
};

const FULL = HEAD + `out vec2 vT; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vT = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

// Two things that need the shape of the picture and may be coarse: how closed in a spot is, and how much sunlight crosses the air in front of it.
export const occlude = {
  vs: FULL,
  fs: HEAD + FRAME + `
in vec2 vT; uniform highp sampler2D uDepth; uniform highp sampler2DShadow uShadow; uniform vec4 uProj; uniform float uBeams; out vec4 o;  // near, far, x scale, y scale
float z(vec2 t) { float d = texture(uDepth, t).r * 2.0 - 1.0; return 2.0 * uProj.x * uProj.y / (uProj.y + uProj.x - d * (uProj.y - uProj.x)); }
vec3 at(vec2 t) { float d = z(t); return vec3((t * 2.0 - 1.0) * uProj.zw * d, d); }
void main() {
  vec3 p = at(vT);
  vec3 n = normalize(cross(dFdy(p), dFdx(p)));
  if (n.z > 0.0) n = -n;
  float a = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float occ = 0.0;
  for (int i = 0; i < NOOKS; i++) {
    float f = (float(i) + 0.5) / float(NOOKS), r = f * 0.75;
    float t = a + float(i) * 2.4;
    vec2 q = vT + vec2(cos(t), sin(t)) * r / (p.z * uProj.zw * 2.0);
    vec3 d = at(q) - p;
    float l = length(d);
    occ += max(dot(n, d) / (l + 0.001) - 0.12, 0.0) * smoothstep(1.3, 0.3, l);
  }
  float beam = 0.0;
  if (uBeams > 0.5 && uMisc.x > 0.01) {
    // From the ground up towards the eye, as far as the eaves, and only within the room: out of doors all air is lit, and would be haze. Air is only seen to be lit where what lies behind it is not.
    vec2 e = (vT * 2.0 - 1.0) * uProj.zw * p.z; float bk = -uTiltK.x * e.y - uTiltK.y * p.z;
    vec3 q = uEye.xyz + vec3(uTurn.y * e.x + uTurn.x * bk, uTiltK.y * e.y - uTiltK.x * p.z, -uTurn.x * e.x + uTurn.y * bk);
    vec3 up = normalize(uEye.xyz - q) * 0.44; 
    // Four starts in turn, laid out so that the four neighbours blended by the last pass hold one of each: nothing of the pattern is left to see.
    // Light is asked for in two places a hand apart, so that a crack between two boards makes no beam: such threads would only shimmer.
    ivec2 k = (ivec2(gl_FragCoord.xy) >> 1) & 1; q += up * (float(k.x * 2 + k.y) * 0.25 + 0.15);
    for (int i = 0; i < 8; i++, q += up) { vec4 s = uSunView * vec4(q, 1.0); vec2 w = max(uRoom.xy - q.xz, q.xz - uRoom.zw); if (max(max(w.x, w.y), q.y - uMe.y - 2.7) > 0.0) continue; vec3 c = s.xyz * 0.5 + 0.5; beam += min(textureLod(uShadow, c + vec3(0.0017, 0.0017, -0.001), 0.0), textureLod(uShadow, c - vec3(0.0017, 0.0017, 0.001), 0.0)); }
    beam /= 8.0;
  }
  o = vec4(clamp(1.0 - occ / float(NOOKS) * 2.3, 0.0, 1.0), beam, 0.0, 1.0);
}`,
};

export const down = {
  vs: FULL,
  fs: HEAD + `
in vec2 vT; uniform sampler2D uTex; uniform vec3 uStep; out vec4 o;
void main() {
  vec2 s = uStep.xy;
  vec3 c = texture(uTex, vT).rgb * 4.0;
  c += texture(uTex, vT + s).rgb + texture(uTex, vT - s).rgb + texture(uTex, vT + vec2(s.x, -s.y)).rgb + texture(uTex, vT + vec2(-s.x, s.y)).rgb;
  c /= 8.0;
  if (uStep.z > 0.5) { float l = max(max(c.r, c.g), c.b); c = min(c, vec3(12.0)) * smoothstep(0.95, 2.2, l); }
  o = vec4(c, 1.0);
}`,
};

export const up = {
  vs: FULL,
  fs: HEAD + `
in vec2 vT; uniform sampler2D uTex; uniform vec3 uStep; out vec4 o;
void main() {
  vec2 s = uStep.xy; vec3 c = vec3(0.0);
  c += texture(uTex, vT + vec2(s.x, 0.0)).rgb * 2.0 + texture(uTex, vT - vec2(s.x, 0.0)).rgb * 2.0;
  c += texture(uTex, vT + vec2(0.0, s.y)).rgb * 2.0 + texture(uTex, vT - vec2(0.0, s.y)).rgb * 2.0;
  c += texture(uTex, vT + s).rgb + texture(uTex, vT - s).rgb + texture(uTex, vT + vec2(s.x, -s.y)).rgb + texture(uTex, vT + vec2(-s.x, s.y)).rgb;
  o = vec4(c / 12.0, 1.0);
}`,
};

export const finish = {
  vs: FULL,
  fs: HEAD + FRAME + `
in vec2 vT; out vec4 o;
uniform sampler2D uColor, uGlow, uAo, uHalf, uRays; uniform highp sampler2D uDepth; uniform vec4 uProj; uniform vec4 uTone;
float z(vec2 t) { float d = texture(uDepth, t).r * 2.0 - 1.0; return 2.0 * uProj.x * uProj.y / (uProj.y + uProj.x - d * (uProj.y - uProj.x)); }
vec3 film(vec3 x) { x *= 0.62; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec3 c = texture(uColor, vT).rgb;
#if !PLAIN
  // Edges of the frame go soft, like a photograph of a model.
  float tilt = smoothstep(0.30, 0.52, abs(vT.y - 0.52)) * 0.75;
  c = mix(c, texture(uHalf, vT).rgb, tilt * uTone.x);
#endif
  float d = z(vT);
  if (uTone.y > 0.5) {
    vec2 px = 1.0 / vec2(textureSize(uAo, 0));
    vec2 ao = vec2(0.0); float ws = 0.0;
    for (int i = 0; i < 4; i++) { vec2 q = vT + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px * 2.0; float k = 1.0 / (0.05 + abs(z(q) - d)); ao += texture(uAo, q).rg * k; ws += k; }
    ao /= ws; c *= mix(1.0, ao.x, 0.8);
    c += uSunCol.rgb * ao.y * uMisc.x * (1.0 - smoothstep(0.0, 1.1, dot(c, vec3(0.3, 0.55, 0.15))));
  }
  // Back to the world, to ask whether the dodo can see this spot.
  vec2 e = (vT * 2.0 - 1.0) * uProj.zw * d;
  float s = uTiltK.x, k = uTiltK.y;
  float bk = -s * e.y - k * d; vec3 p = uEye.xyz + vec3(uTurn.y * e.x + uTurn.x * bk, k * e.y - s * d, -uTurn.x * e.x + uTurn.y * bk);
  vec2 m = p.xz - uMe.xz; float r = length(m);
  float a = atan(m.x, m.y);
  float off = abs(mod(a - uMe.w + 3.14159265, 6.2831853) - 3.14159265);
  float cone = smoothstep(uCone.x + 0.10, uCone.x - 0.06, off);
  float near = smoothstep(uCone.y + 0.8, uCone.y - 0.8, r);
  // Edges of what cannot be seen soften with distance, like the edge of a shadow: an even share of eight neighbouring rays.
  float open = 0.0, eyes = max(cone, near);
  if (eyes > 0.0) {
    float x = a / 6.2831853 * 256.0, j = floor(x); x -= j;
    // Most of the picture is well inside what all eight can see, or well outside.
    vec4 q = texelFetch(uRays, ivec2(int(j) & 255, 0), 0);
    if (r <= q.y + 0.35) open = 7.0;
    else if (r < q.z + 1.8) for (int i = -3; i <= 4; i++) open += smoothstep(1.8, 0.35, r - texelFetch(uRays, ivec2((int(j) + i) & 255, 0), 0).r) * (i == -3 ? 1.0 - x : i == 4 ? x : 1.0);
  }
  float seen = eyes * open / 7.0;
  // The dodo's sight is lit like the beam of a torch: a hot middle, weaker light round it, and all of it fading with distance.
  // Nothing in it goes darker than about half, so whoever stands at the side can still be made out. Close by it is even all round.
  float side = off / uCone.x, away = 1.0 / (1.0 + r * r / 110.0), beam = 0.50 + away * (0.12 + 0.95 * exp(-side * side * 6.5));
  c *= mix(1.0, mix(beam, 1.0, smoothstep(3.0, 0.4, r)), seen * min(uCone.z, 1.0));
  float dim = (1.0 - seen) * min(uCone.z, 1.0), deep = max(uCone.z - 1.0, 0.0);
  float l = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(c, (vec3(l) * vec3(0.62, 0.80, 1.05) * 0.16 + c * 0.20) * (1.0 - deep), dim * (0.86 + 0.14 * deep));
#if !PLAIN
  c += texture(uGlow, vT).rgb * 0.16;
#endif
  c = film(c * uSunCol.w * 1.32);
  // Grade: warm lights, teal shadows, a little contrast.
  float g = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(vec3(g), c, 1.16 - uHurt.y * 0.75);
  c = mix(c * vec3(0.93, 1.0, 1.055), c * vec3(1.045, 1.0, 0.94), smoothstep(0.15, 0.75, g));
  c = pow(c, vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
  vec2 v = vT - 0.5;
  float vig = dot(v, v);
  c *= 1.0 - vig * 0.62;
  float beat = 0.6 + 0.4 * sin(uEye.w * 6.5);
  c = mix(c, vec3(0.50, 0.03, 0.02), smoothstep(0.16, 0.62, vig * 1.35) * clamp(uHurt.x * 0.9 + uHurt.y * 0.5 * beat, 0.0, 0.85));
  // Aiming: the soft dark edges close in. They only ever take a share of the light, so whoever stands there still stands out as much.
  float far = length(v * vec2(mix(uTurn.w, 1.0, 0.65), 1.0)) * 2.0, from = mix(1.25, 0.62, uEdge.y);
  c *= 1.0 - smoothstep(from, from + 0.75, far) * uEdge.z;
  // Bleeding: a little red at the very rim, an eighth of the picture's height wide. A boss's dark edges are drawn later, by the interface.
  vec2 rim = (0.5 - abs(v)) * vec2(uTurn.w, 1.0);
  float thin = 1.0 - min(smoothstep(0.0, 0.13, rim.x), smoothstep(0.0, 0.13, rim.y));
  // Fainter where the picture is dark, as in the mill, or the same red would glow there.
  c = mix(c, vec3(0.58, 0.05, 0.03), thin * thin * uEdge.x * mix(0.17, 0.42, smoothstep(0.04, 0.36, dot(c, vec3(0.3, 0.55, 0.15)))));
  // Brightness rides along for the edge pass.
  o = vec4(c, dot(c, vec3(0.299, 0.587, 0.114)));
}`,
};

// The last pass: find stair-stepped edges in the finished picture and blend along them, before it is brought up to size.
// Multisampling alone cannot do this. It averages light before the film curve, so an edge between
// sunlight and shade still lands hard on one side, and it does nothing for cut-out leaves or shadows.
export const smooth_ = {
  vs: FULL,
  fs: HEAD + `
in vec2 vT; out vec4 o; uniform sampler2D uTex; uniform vec3 uStep;
float lum(vec2 t) { return textureLod(uTex, t, 0.0).a; }
void main() {
  vec2 px = uStep.xy; vec4 m = textureLod(uTex, vT, 0.0); vec3 c = m.rgb;
  float n = lum(vT + vec2(0.0, px.y)), s = lum(vT - vec2(0.0, px.y)), e = lum(vT + vec2(px.x, 0.0)), w = lum(vT - vec2(px.x, 0.0));
  float hi = max(m.a, max(max(n, s), max(e, w))), lo = min(m.a, min(min(n, s), min(e, w))), range = hi - lo;
  if (range > max(0.035, hi * 0.11)) {
    float ne = lum(vT + px), sw = lum(vT - px), nw = lum(vT + vec2(-px.x, px.y)), se = lum(vT + vec2(px.x, -px.y));
    // Is the step mostly up and down, or side to side?
    float flat_ = abs(nw + sw - 2.0 * w) + 2.0 * abs(n + s - 2.0 * m.a) + abs(ne + se - 2.0 * e);
    float tall = abs(nw + ne - 2.0 * n) + 2.0 * abs(w + e - 2.0 * m.a) + abs(sw + se - 2.0 * s);
    bool level = flat_ >= tall;
    vec2 across = level ? vec2(0.0, px.y) : vec2(px.x, 0.0), along = level ? vec2(px.x, 0.0) : vec2(0.0, px.y);
    float a = level ? n : e, b = level ? s : w, ga = abs(a - m.a), gb = abs(b - m.a);
    float side = ga >= gb ? 1.0 : -1.0, mid = 0.5 * (m.a + (ga >= gb ? a : b)), stop = max(ga, gb) * 0.25;
    // Walk both ways along the edge until it ends; the nearer end says how far this pixel should lean.
    vec2 on = vT + across * side * 0.5; float dl = 0.0, dr = 0.0, el = 0.0, er = 0.0; bool fl = false, fr = false; float reach = 1.0;
    for (int i = 0; i < 9; i++) {
      if (!fl) { dl += reach; el = lum(on - along * dl) - mid; fl = abs(el) >= stop; }
      if (!fr) { dr += reach; er = lum(on + along * dr) - mid; fr = abs(er) >= stop; }
      if (fl && fr) break;
      reach = i < 3 ? 1.0 : i < 6 ? 2.0 : 4.0;
    }
    float near = min(dl, dr), end = dl < dr ? el : er;
    float lean = (m.a - mid < 0.0) != (end < 0.0) ? 0.5 - near / (dl + dr) : 0.0;
    // Specks and hairlines have no edge to follow, so they are softened by how much they stand out.
    float avg = (2.0 * (n + s + e + w) + ne + nw + se + sw) / 12.0, spot = smoothstep(0.0, 1.0, clamp(abs(avg - m.a) / range, 0.0, 1.0));
    lean = max(lean, spot * spot * 0.6);
    c = textureLod(uTex, vT + across * side * lean, 0.0).rgb;
  }
  o = vec4(c, 1.0);
}`,
};

/**
 * Motion blur, for what game/art/trail.blood lists and nothing else. Each part is drawn where it is and once more where it was when
 * the picture opened, and every dot of both takes the average of the finished picture along the way between. So it costs by the size
 * of what moves, and a picture in which nothing is fast costs nothing. The taps are written out: a loop is slow on Apple's chips.
 */
export const streak = {
  vs: HEAD + FRAME + VERTEX_IN + `
layout(location=9) in vec4 iU;     // what to add to where it is, to get where it was
layout(location=10) in vec4 iV;
layout(location=11) in vec4 iW;
uniform float uThen; uniform vec2 uPixel; out vec3 vNow; out vec3 vWas;
void main() {
  vec3 n; vec3 p = place(n), at = aPos; n = aNor.xyz;
  if (iFx.y < -0.5) spine(at, n);
  vec4 q = vec4(at, 1.0), a = uView * vec4(p, 1.0), b = uView * vec4(p + vec3(dot(iU, q), dot(iV, q), dot(iW, q)), 1.0);
  vNow = a.xyw; vWas = b.xyw;
  // Two dots further on than it is, or the smoothed edge in front would stay behind as a sharp line.
  vec2 d = (a.xy / a.w - b.xy / b.w) / uPixel; a.xy += d * uPixel * min(1.0, 4.0 / max(length(d), 1e-3)) * a.w;
  gl_Position = uThen > 0.5 ? b : a;
}`,
  fs: HEAD + `
in vec3 vNow; in vec3 vWas; out vec4 o; uniform sampler2D uTex; uniform vec2 uPixel;
vec3 tap(vec2 t) { vec3 c = textureLod(uTex, t, 0.0).rgb; return c * c; }
void main() {
  // From where it was to where it is, as a part of the picture, and never further than a sixteenth of its height.
  vec2 t = gl_FragCoord.xy * uPixel, way = (vNow.xy / vNow.z - vWas.xy / vWas.z) * 0.5, tall = way * vec2(uPixel.y / uPixel.x, 1.0);
  way *= min(1.0, 0.0625 / max(length(tall), 1e-5));
  vec3 c = tap(t) + tap(t + way * 0.2) + tap(t + way * 0.4) + tap(t + way * 0.6) + tap(t + way * 0.8) + tap(t + way);
  o = vec4(sqrt(c / 6.0), 1.0);
}`,
};

/**
 * Up to the size of the screen, with a little grain. A picture drawn with fewer dots than the screen has is sharpened on the way,
 * after the sharpening half (RCAS) of AMD FidelityFX Super Resolution 1.0, Copyright (c) 2021 Advanced Micro Devices, Inc., MIT licence.
 * Its other half, which enlarges along edges, was tried: on an M1 Pro it costs more than drawing enough dots to look as good.
 */
export const show = {
  vs: FULL,
  fs: HEAD + `
in vec2 vT; out vec4 o; uniform sampler2D uTex; uniform float uSeed, uCrisp; uniform vec2 uPixel;
void main() {
  vec3 c = textureLod(uTex, vT, 0.0).rgb;
  if (uCrisp > 0.0) {
    // As crisp as it can be without going past the darkest or the brightest of its neighbours.
    vec3 n = textureLod(uTex, vT + vec2(0.0, uPixel.y), 0.0).rgb, s = textureLod(uTex, vT - vec2(0.0, uPixel.y), 0.0).rgb, e = textureLod(uTex, vT + vec2(uPixel.x, 0.0), 0.0).rgb, w = textureLod(uTex, vT - vec2(uPixel.x, 0.0), 0.0).rgb;
    vec3 lo = min(min(n, s), min(e, w)), hi = max(max(n, s), max(e, w));
    vec3 a = min(lo, c) / max(4.0 * hi, 1e-4), b = (1.0 - max(hi, c)) / min(4.0 * lo - 4.0, -1e-4), k = max(-a, b);
    float lobe = max(-0.1875, min(max(k.r, max(k.g, k.b)), 0.0)) * uCrisp;
    c = (lobe * (n + s + e + w) + c) / (4.0 * lobe + 1.0);
  }
  c += (fract(sin(dot(gl_FragCoord.xy + uSeed * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.018;
  o = vec4(c, 1.0);
}`,
};

/** The same with the player's own colours on top: a cube that says what becomes of every colour, then the vignette and the grain. The sums are in game/art/tint.blood. */
export const tinted = {
  vs: FULL,
  fs: show.fs.replace('uniform sampler2D uTex;', 'uniform sampler2D uTex, uFilm; uniform highp sampler3D uCube; uniform vec4 uEdge, uGrain, uJump;')
    .replace('  c += (fract(', `  if (vT.x >= uEdge.w) {
    c = textureLod(uCube, clamp(c, 0.0, 1.0) * (31.0 / 32.0) + 0.5 / 32.0, 0.0).rgb;
    c *= 1.0 - uEdge.x * smoothstep(uEdge.y, uEdge.z, length((vT - 0.5) * vec2(1.15, 1.0)));
    if (uGrain.x > 0.0) {
      vec4 g = (textureLod(uFilm, gl_FragCoord.xy * uGrain.z / 512.0 + uJump.xy, 0.0) - 0.5) * 5.0; float l = clamp(dot(c, vec3(0.3, 0.59, 0.11)), 0.0, 1.0);
      c += mix(vec3(g.a), g.rgb, uGrain.y) * uGrain.x * (0.18 + 2.4 * pow(l, 0.7) * (1.0 - l));   // most in the middle tones, as on film
    }
  }
  c += (fract(`),
};

// Icons: one light, no shadows, straight alpha.
export const icon = {
  vs: HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNor; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aMat;
uniform vec4 uFit; uniform vec4 uTile;  // centre xyz, scale; tile offset xy, size
out vec3 vN; out vec4 vC; out vec4 vM;
void main() {
  vec3 p = (aPos - uFit.xyz) * uFit.w; vec3 n = aNor.xyz;
  float a = -0.62, b = 0.60; mat3 ry = mat3(cos(a), 0.0, -sin(a), 0.0, 1.0, 0.0, sin(a), 0.0, cos(a)); mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cos(b), sin(b), 0.0, -sin(b), cos(b));
  p = rx * (ry * p); vN = rx * (ry * n); vC = vec4(aCol.rgb * aCol.rgb, aCol.a); vM = aMat;
  gl_Position = vec4(uTile.xy + p.xy * uTile.zw, -p.z * 0.4, 1.0);
}`,
  fs: HEAD + `
in vec3 vN; in vec4 vC; in vec4 vM; out vec4 o;
void main() {
  vec3 n = normalize(vN); if (n.z < 0.0) n = -n;
  float k = max(dot(n, normalize(vec3(-0.5, 0.85, 0.6))), 0.0), s = pow(max(dot(n, normalize(vec3(-0.35, 0.6, 1.0))), 0.0), 30.0) * (1.0 - vM.x);
  vec3 c = vC.rgb * (0.42 + 1.15 * k) * vC.a + s * 0.8 + pow(1.0 - n.z, 3.0) * 0.10 + vC.rgb * vM.y * 5.0;
  o = vec4(pow(clamp(c * 1.25, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`,
};

// Interface: rounded boxes, glyphs, icons, arcs and the map, all in one draw.
export const ui = {
  vs: HEAD + `
layout(location=0) in vec2 aQ;
layout(location=4) in vec4 iRect; layout(location=5) in vec4 iCol; layout(location=6) in vec4 iUv; layout(location=7) in vec4 iFx;
uniform vec2 uScreen;
out vec2 vL; out vec2 vT; flat out vec4 vR; flat out vec4 vC; flat out vec4 vF; flat out vec4 vU;
void main() {
  vec2 h = iRect.zw * 0.5; float pad = iFx.x < 0.5 ? iFx.w + 1.5 : 0.0;
  vec2 l = aQ * (h + pad); vL = l; vR = vec4(h, 0.0, 0.0); vC = iCol; vF = iFx; vU = iUv;
  vT = mix(iUv.xy, iUv.zw, aQ * 0.5 + 0.5);
  float a = iFx.x > 3.5 && iFx.x < 4.5 ? iFx.y : 0.0;
  l = vec2(l.x * cos(a) - l.y * sin(a), l.x * sin(a) + l.y * cos(a));
  vec2 p = iRect.xy + h + l;
  gl_Position = vec4(p.x / uScreen.x * 2.0 - 1.0, 1.0 - p.y / uScreen.y * 2.0, 0.0, 1.0);
}`,
  fs: HEAD + `
in vec2 vL; in vec2 vT; flat in vec4 vR; flat in vec4 vC; flat in vec4 vF; flat in vec4 vU; out vec4 o;
uniform sampler2D uFont, uIcons, uMap;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r; }
void main() {
  float k = vF.x; vec4 c = vC;
  if (k < 0.5) {                        // box: radius y, border z, softness w; border colour in uv
    float d = box(vL, vR.xy, min(vF.y, min(vR.x, vR.y))), s = max(vF.w, 0.7);
    float a = smoothstep(s, -s * 0.4, d);
    if (vF.z > 0.0) { float b = smoothstep(-vF.z - 0.6, -vF.z + 0.6, d); c = mix(c, vU, b * step(0.001, vU.a)); }
    c.a *= a;
  } else if (k < 1.5) { c.a *= texture(uFont, vT, -0.7).a; }
  else if (k < 2.5) { vec4 t = texture(uIcons, vT); c = vec4(t.rgb * c.rgb / max(t.a, 0.001), t.a * c.a); c.rgb = min(c.rgb, 1.0); }
  else if (k < 3.5) {                   // arc: thickness y, start z, sweep w (turns)
    float r = length(vL), a = fract(atan(vL.x, -vL.y) / 6.2831853 - vF.z);
    float ring = smoothstep(0.8, -0.8, abs(r - vR.x + vF.y * 0.5) - vF.y * 0.5);
    c.a *= ring * (vF.w >= 1.0 ? 1.0 : step(a, vF.w));
  } else if (k < 4.5) {                 // triangle pointing up, turned clockwise by y; with z a slim one with a notch, which shows its direction at any angle
    vec2 p = vL / vR.xy; float d = vF.z > 0.5 ? max(p.y - 0.55 - abs(p.x) * 0.6, abs(p.x) * 1.25 - p.y * 0.5 - 0.5) : max(p.y - 1.0, abs(p.x) * 0.9 - p.y * 0.5 - 0.5); c.a *= smoothstep(0.08, -0.08, d);
  } else if (k < 5.5) {                 // the map. With z a scanner's: rings and, past a half, a beam that goes round from c.rg as c.b runs from 0 to 1
    vec3 t = texture(uMap, vT, -0.4).rgb;
    if (vF.z > 0.0) {
      vec2 d = vT - c.rg; float r = length(d) * 6.0, px = 3.0 / vR.x;   // a ring every 25 metres
      t += vec3(0.30, 0.80, 0.76) * smoothstep(px, 0.0, abs(fract(r + 0.5) - 0.5)) * step(0.5, r) * 0.16;
      if (vF.z > 0.5) { float w = fract(c.b - atan(d.x, -d.y) / 6.2831853); t += vec3(0.20, 0.62, 0.56) * (pow(1.0 - w, 6.0) * 0.42 + smoothstep(0.004, 0.0, w) * 0.35) * smoothstep(0.0, 0.25, r); }
      t *= 0.95 + 0.05 * sin(vL.y * 2.1);
    }
    c = vec4(t, c.a * smoothstep(0.8, -0.8, box(vL, vR.xy, vF.y)));
  } else { vec4 t = texture(uFont, vT, -0.7); c = vec4(t.rgb / max(t.a, 0.001) * c.rgb, t.a * c.a); }   // a drawing with colours of its own, times the one asked for
  if (c.a < 0.003) discard;
  o = vec4(c.rgb * c.a, c.a);
}`,
};
