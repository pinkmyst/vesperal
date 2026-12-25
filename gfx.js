'use strict';
// Vesperal: drawing kit. Everything is painted by code at 256x192, then snapped to a 64-colour palette.
const W = 256, H = 192, $ = i => document.getElementById(i);
const cv = $('scr'); cv.width = W; cv.height = H;
const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47);
const { sin, cos, PI, min, max, abs, floor, round, hypot } = Math;
const TAU = PI * 2;

function rng(s) {
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// Paint with fn, then snap to the palette. d = dither strength, line = black outline.
function pix(w, h, fn, d = 0, line = false) {
  const c = mk(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.lineJoin = g.lineCap = 'round'; fn(g);
  const im = g.getImageData(0, 0, w, h), a = im.data;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    if (a[i + 3] < 128) { a[i + 3] = 0; continue; }
    a[i + 3] = 255; const b = B4[(y & 3) * 4 + (x & 3)] * d * 85;
    for (let k = 0; k < 3; k++) a[i + k] = max(0, min(3, round((a[i + k] + b) / 85))) * 85;
  }
  if (line) {
    const o = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) o[i] = a[i * 4 + 3] ? 1 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!o[i] && ((x && o[i - 1]) || (x < w - 1 && o[i + 1]) || (y && o[i - w]) || (y < h - 1 && o[i + w]))) { a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = 0; a[i * 4 + 3] = 255; }
    }
  }
  g.putImageData(im, 0, 0); return c;
}
const cache = new Map();
function art(key, make) { let c = cache.get(key); if (!c) cache.set(key, c = make()); return c; }
function whiteOf(c, col = '#fff') { return art0(c, col); }
const wcache = new WeakMap();
function art0(c, col) {
  let m = wcache.get(c); if (!m) wcache.set(c, m = {});
  if (!m[col]) { const o = mk(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, o.width, o.height); m[col] = o; }
  return m[col];
}

// Shape helpers: ellipse, polygon, line, rectangle, gradient
function E(g, c, x, y, rx, ry = rx, r = 0) { rx = max(.1, rx); ry = max(.1, ry); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, TAU); g.fill(); if (RL) { const q = max(rx, ry); CM(g, [x - q, y - q, x + q, y - q, x + q, y + q, x - q, y + q], 0); } }
function P(g, c, p) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); if (RL) CM(g, p, 0); }
function L(g, c, w, p) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); if (RL) CM(g, p, w); }
function Q(g, c, w, p) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); g.stroke(); if (RL) CM(g, p, w); }
function R(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); if (RL) CM(g, [x, y, x + w, y, x + w, y + h, x, y + h], 0); }

// ---- Relief: every shape gets volume, texture, a highlight and a contact shadow, then snaps to the palette ----
// Inside relief(), the shape helpers above hand each shape to CM, which lights it from the upper left.
let RL = null;
// Material for the shapes that follow: name, edge rounding in pixels, strength of light, texture scale
function MT(mat = '', rd = 12, k = 1, sc = 1) { if (RL) { RL.mat = mat; RL.rd = rd; RL.k = k; RL.sc = sc; } }
const hash2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function grain(x, y) { const X = floor(x), Y = floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash2(X, Y) * (1 - u) + hash2(X + 1, Y) * u) * (1 - v) + (hash2(X, Y + 1) * (1 - u) + hash2(X + 1, Y + 1) * u) * v; }
// Texture: how much lighter or darker one spot is. x, y in pixels, d = distance from the shape's edge
const TEX = {
  cloth: (x, y, d, n) => sin(x * .85 + sin(y * .09 + n) * 2 + n * 1.7) * min(1, d / 4) * .62,
  silk: (x, y, d, n) => sin(x * .5 + y * .12 + sin(y * .13 + n) * 1.6) * min(1, d / 4) * .75,
  fur: (x, y) => (grain(x * .8 + y * .25, y * .28) - .5) * 1.9 + (hash2(x + (y >> 2), y >> 1) - .5) * .5,
  scale(x, y) { const r = floor(y / 4), u = x + (r & 1) * 3, fx = u - floor(u / 6) * 6 - 2.5, fy = y - r * 4; return fy > 3.2 - abs(fx) * .6 ? -1.05 : fy < 1 ? .55 : 0; },
  rock(x, y) { const n = grain(x * .16, y * .16) * .65 + grain(x * .45, y * .45) * .35, c = abs(grain(x * .09 + 40, y * .11) - .5); return (n - .5) * 1.8 - (c < .018 ? 1.3 : 0); },
  shell: (x, y, d) => sin(d * 1.25) * .45 + (grain(x * .4, y * .4) - .5) * .7,
  skin: (x, y) => (grain(x * .3, y * .3) - .5) * .9 + (hash2(x, y) > .94 ? -.7 : 0),
  leaf: (x, y, d) => (abs(sin(x * .5 + y * .35)) < .18 ? -.7 : 0) + (grain(x * .3, y * .3) - .5) * .8,
  metal: (x, y, d, n, l) => (l > .9 ? .7 : 0) + (l < .2 && l > -.1 ? .5 : 0) + (grain(x * .25, y * .8) - .5) * .5,
  glass: (x, y, d, n, l) => (sin(x * .55 - y * .8) > .75 ? .8 : 0) + (l > .85 ? .5 : 0),
  wood: (x, y) => sin(y * 1.5 + grain(x * .08, y * .5) * 7) * .5,
  woodv: (x, y) => sin(x * 1.5 + grain(x * .5, y * .08) * 7) * .5,
  plaster: (x, y) => (grain(x * .1, y * .1) - .5) * 1 + (hash2(x, y) > .955 ? -.7 : 0) + (grain(x * .3 + 9, y * .07) > .8 ? -.4 : 0),
  clay: (x, y) => (grain(x * .07, y * .4) - .5) * .9 + (hash2(x, y) > .95 ? -.6 : hash2(y, x) > .97 ? .7 : 0),
  shingle(x, y) { const r = floor(y / 5), u = x + (r & 1) * 3.5 + r * 1.3, c = floor(u / 7), fx = u - c * 7, fy = y - r * 5; return (hash2(c, r) - .5) * .8 + (fy < 1 ? -1.1 : fx < 1 ? -.8 : fy < 2 ? .5 : 0); },
  brick(x, y) { const r = floor(y / 8), u = x + (r & 1) * 9, c = floor(u / 18), fx = u - c * 18, fy = y - r * 8; return fy < 1 || fx < 1 ? -1.6 : (hash2(c, r) - .5) * .7 + (fy < 2 || fx < 2 ? .65 : fy > 7 || fx > 17 ? -.6 : 0) + (grain(x * .4, y * .4) - .5) * .8 + (hash2(x, y) > .97 ? -.7 : 0); },
  stone(x, y) { const r = floor(y / 11), u = x + hash2(r, 3) * 20, c = floor(u / 15), fx = u - c * 15, fy = y - r * 11; return fy < 1 || fx < 1 ? -1.7 : (hash2(c, r) - .5) * 1.1 + (fy < 2 || fx < 2 ? .6 : fy > 10 || fx > 14 ? -.6 : 0) + (grain(x * .3, y * .3) - .5) * 1; },
  snow: (x, y) => (grain(x * .09, y * .16) - .5) * .9 + (hash2(x, y) > .97 ? .8 : 0),
  lawn: (x, y) => (grain(x * .22, y * .22) - .5) * .9 + (hash2(x, y >> 1) > .88 ? -.8 : hash2(x + 7, y >> 1) > .9 ? .8 : 0),
  sand: (x, y) => sin(y * .55 + grain(x * .06, y * .06) * 9) * .28 + (hash2(x, y) > .95 ? -.7 : hash2(y, x) > .96 ? .6 : 0),
  hair: (x, y, d, n) => sin(x * 1.25 + sin(y * .11) * 1.5 + n) * .55 + (grain(x * .7, y * .12) - .5) * .9,
};
function CM(g, p, lw) {
  if (!RL || RL.g !== g) return; const { w, h, on, rgb, val, sc } = RL, t = g.getTransform();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const pad = (lw || 0) * .75 * max(hypot(t.a, t.b), hypot(t.c, t.d)) + 2;
  if (p) for (let i = 0; i < p.length; i += 2) { const X = p[i] * t.a + p[i + 1] * t.c + t.e, Y = p[i] * t.b + p[i + 1] * t.d + t.f; x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); } else { x0 = y0 = 0; x1 = w; y1 = h; }
  x0 = max(0, floor(x0 - pad)); y0 = max(0, floor(y0 - pad)); x1 = min(w, Math.ceil(x1 + pad)); y1 = min(h, Math.ceil(y1 + pad)); const bw = x1 - x0, bh = y1 - y0; if (bw < 1 || bh < 1) return;
  const im = g.getImageData(x0, y0, bw, bh).data; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(x0, y0, bw, bh); g.restore();
  const pw = bw + 2, N = pw * (bh + 2), d = new Float32Array(N); let any = 0, md = 0; // distance from the edge, in pixels
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (im[(y * bw + x) * 4 + 3] >= 128) { d[(y + 1) * pw + x + 1] = 99; any = 1; } if (!any) return;
  if (x0 === 0) for (let y = 0; y < bh; y++) if (d[(y + 1) * pw + 1]) d[(y + 1) * pw] = 99; if (y0 === 0) for (let x = 0; x < bw; x++) if (d[pw + x + 1]) d[x + 1] = 99; if (x1 === w) for (let y = 0; y < bh; y++) if (d[(y + 1) * pw + bw]) d[(y + 1) * pw + bw + 1] = 99; if (y1 === h) for (let x = 0; x < bw; x++) if (d[bh * pw + x + 1]) d[(bh + 1) * pw + x + 1] = 99;
  for (const [c, n1, n2] of [[0, 1, pw], [pw - 1, pw - 2, 2 * pw - 1], [N - pw, N - pw + 1, N - 2 * pw], [N - 1, N - 2, N - pw - 1]]) if (d[n1] && d[n2]) d[c] = 99;
  for (let i = pw + 1; i < N; i++) if (d[i]) d[i] = min(d[i], d[i - 1] + 1, d[i - pw] + 1, d[i - pw - 1] + 1.41, d[i - pw + 1] + 1.41);
  for (let i = N - pw - 2; i >= 0; i--) if (d[i]) { d[i] = min(d[i], d[i + 1] + 1, d[i + pw] + 1, d[i + pw + 1] + 1.41, d[i + pw - 1] + 1.41); if (d[i] < 90) md = max(md, d[i]); }
  if (!md) md = 99; const rr = min(md, RL.rd), ht = new Float32Array(N); for (let i = 0; i < N; i++) if (d[i]) { const q = 1 - min(d[i], rr) / rr; ht[i] = rr * Math.sqrt(1 - q * q); }
  const n = RL.n++, k = RL.k, tex = TEX[RL.mat], at = (i, j) => { let s = 0, c = 0; for (const o of [0, -1, 1, -pw, pw]) { const q = i + j + o; if (q >= 0 && q < N) { s += ht[q]; c++; } } return s / c; };
  if (md >= 2.2 && !RL.noShade) for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { // soft shadow and line on whatever lies beneath
    const i = (y + 1) * pw + x + 1; if (d[i]) continue; const q = (y + y0) * w + x + x0; if (!on[q]) continue;
    if (d[i - pw] || d[i - 1]) val[q] -= 1.15; else if (d[i - pw - 1] || (y > 1 && d[i - 2 * pw])) val[q] -= .7; else if (d[i + pw] || d[i + 1]) val[q] -= .45;
  }
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const i = (y + 1) * pw + x + 1; if (!d[i]) continue; const q = (y + y0) * w + x + x0, j = (y * bw + x) * 4; let v = 0;
    if (md >= 1.6) { const gx = (at(i, -1) - at(i, 1)) / 2, gy = (at(i, -pw) - at(i, pw)) / 2, z = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      const lam = (-gx * .52 - gy * .62 + .59) * z; v = (lam > .59 ? (lam - .59) * 2.7 : (lam - .59) * 1.75) * k * min(1, md / 3.2); if (tex && md >= 2.6) v += tex((x + x0) / sc, (y + y0) / sc, d[i], n, lam); }
    on[q] = 1; val[q] = v; rgb[q * 3] = im[j]; rgb[q * 3 + 1] = im[j + 1]; rgb[q * 3 + 2] = im[j + 2];
  }
}
function relief(w, h, fn, mat = '', line = true, dit = .34) {
  const c = mk(w, h), g = c.getContext('2d', { willReadFrequently: true }), N = w * h, old = RL; g.lineJoin = g.lineCap = 'round';
  RL = { g, w, h, on: new Uint8Array(N), rgb: new Uint8Array(N * 3), val: new Float32Array(N), n: 1, mat, rd: 12, k: 1, sc: 1 }; const { on, rgb, val } = RL; try { fn(g); } finally { RL = old; }
  const im = g.createImageData(w, h), a = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = i * 4; if (!on[i]) { if (line && ((x && on[i - 1]) || (x < w - 1 && on[i + 1]) || (y && on[i - w]) || (y < h - 1 && on[i + w]))) a[o + 3] = 255; continue; }
    const r = rgb[i * 3] / 85, gg = rgb[i * 3 + 1] / 85, b = rgb[i * 3 + 2] / 85, dk = r + gg + b < .4, v = max(-2.2, min(dk ? 0 : 1.9, val[i])), neu = abs(r - gg) < .3 && b >= r - .1, q = B4[(y & 3) * 4 + (x & 3)] * dit;
    const f = (l, m) => max(0, min(3, round(l + (v > 0 ? (l > .3 ? v : max(0, v - .55) * .6) : v * m) + q))) * 85; a[o] = f(r, 1); a[o + 1] = f(gg, 1); a[o + 2] = f(b, neu ? .68 : 1); a[o + 3] = 255;
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(im, 0, 0); return c;
}
// Draw a shaded piece on top of a flat picture, at the picture's current position and scale
function RP(g, fn, mat, line = false) {
  if (RL && RL.g === g) { fn(g); return; } const t = g.getTransform(), c = relief(g.canvas.width, g.canvas.height, q => { q.setTransform(t); fn(q); }, mat, line);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore();
}
function LG(g, x0, y0, x1, y1, ...s) { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; }
function RG(g, x, y, r, ...s) { const q = g.createRadialGradient(x, y, 0, x, y, r); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; }

// ---- 5x7 lettering ----
const GL = {}; ('A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010 G0E11101711110F H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F M111B1515111111 N11191513111111 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211 S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W11111115151B11 X11110A040A1111 Y11110A04040404 Z1F01020408101F ' +
  '00E11131519110E 1040C040404040E 20E11010608101F 31F02040201110E 402060A121F0202 51F101E0101110E 60608101E11110E 71F010204080808 80E11110E11110E 90E11110F01020C .00000000000C0C ,000000000C0408 !04040404040004 ?0E110102040004 \'0C040800000000 -0000001F000000 :000C0C000C0C00 /00010204081000 +0004041F040400 (02040808080402 )08040202020408 %18190204081303 "0A0A0A00000000 >10181C1E1C1810 *0004150E150400 =00001F001F0000 _0000000000001F').split(' ').forEach(s => { GL[s[0]] = s.slice(1).match(/../g).map(h => parseInt(h, 16)); });
const CW = 7;
function text(s, x, y, col = '#fff', g = cx) {
  g.fillStyle = col; x |= 0; y |= 0; s = String(s).toUpperCase();
  for (const ch of s) { const q = GL[ch]; if (q) for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) if (q[r] >> (4 - b) & 1) g.fillRect(x + b, y + r, 1, 1); x += CW; }
}
const tw = s => String(s).length * CW - 2;
function textC(s, y, col, g) { text(s, (W - tw(s)) / 2, y, col, g); }
function box(x, y, w, h, g = cx) {
  R(g, '#000', x, y + 1, w, h - 2); R(g, '#000', x + 1, y, w - 2, h);
  R(g, '#fff', x + 2, y + 1, w - 4, 2); R(g, '#fff', x + 2, y + h - 3, w - 4, 2);
  R(g, '#fff', x + 1, y + 2, 2, h - 4); R(g, '#fff', x + w - 3, y + 2, 2, h - 4);
}

// ---- First-person dungeon view: a small ray caster with outlined bricks and depth-banded colour ----
const RB = new ImageData(W, H), R32 = new Uint32Array(RB.data.buffer), ZB = new Float32Array(W);
const BANDS = 6;
function shadeRow(hex) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255], out = [];
  for (let b = 0; b < BANDS; b++) { const f = [1, .8, .58, .38, .2, 0][b], q = c.map(v => max(0, min(3, round(v * f / 85))) * 85); out.push((255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0); }
  return out;
}
function dunPal(w, f, c, hi) { return { w: shadeRow(w), f: shadeRow(f), c: shadeRow(c), h: shadeRow(hi), k: shadeRow('#000000') }; }
// wall texture lookups, u and v from 0 to 1. Returns k (line), w (face), h (highlight), f, or 0 (void)
function brick(u, v, e) {
  const r = floor(v * 5), fv = v * 5 - r, uu = u * 2 + (r & 1) * .5, fu = uu - floor(uu);
  if (fv < e * 5 || fu < e * 2) return 'k'; if (fv < e * 10 || fu < e * 4) return 'h'; if (fv > 1 - e * 6 || fu > 1 - e * 2.4) return 'x';
  const id = hash2(floor(uu) + r * 7, r), cu = floor(u * 60), cv = floor(v * 60); if (e < .012 && hash2(cu + 5, cv) > .985) return 'x'; if (id > .8 && abs(fu - .5 - sin(v * 40) * .03) < e * 1.6 && fv < .6) return 'x'; return id > .66 ? 'y' : 'w'; // x: shadow and pits, y: a darker brick
}
function wallTex(t, u, v, e) {
  if (t === 1 || t === 6) return brick(u, v, e);
  const a = abs(u - .5);
  if (t === 2 || t === 5) { // door: iron, or sealed by song
    if (a > .36 || v < .13) return brick(u, v, e);
    if (a > .33 || v < .17) return 'k'; if (a > .3 || v < .2) return 'h';
    if (a < e) return 'k';
    if (t === 5) { const d = hypot(u - .5, (v - .55) * .9); return abs(d - .16) < .02 || abs(d - .08) < .015 ? 'h' : 'f'; }
    return (floor(v * 9) !== floor((v + e) * 9)) ? 'k' : (a > .07 && a < .11 && v > .5 && v < .62) ? 'h' : 'f';
  }
  // stairs, up (4) or down (3), or the way out (7)
  if (a > .34 || v < .12) return brick(u, v, e);
  if (a > .31 || v < .15) return 'k';
  if (t === 7) return a < .27 && v > .19 ? 'z' : 'h';
  if (t === 4) { const s = floor((1 - v) * 9); if (s > 5) return 0; const half = .31 - s * .03; if (a > half) return 0; return (1 - v) * 9 - s > .75 ? 'h' : 'f'; }
  const s = floor((1 - v) * 9); if (s > 2) return 0; const half = .2 + (2 - s) * -.05 + .1; return a > half ? 0 : (1 - v) * 9 - s > .75 ? 'h' : 'f';
}
function cast(cell, px, py, ang, pal, far, objs) {
  const F = 212, WH = .76, hz = 90, dx = cos(ang), dy = sin(ang), ox = px - dx * .42, oy = py - dy * .42;
  const zcol = 0xffffaa55, bk = 0xff000000;
  for (let y = 0; y < H; y++) { // floor and ceiling slabs
    const dyy = y - hz + .5, dist = F * WH / 2 / abs(dyy), isF = dyy > 0, row = isF ? pal.f : pal.c, lw = dist / F * 1.1;
    if (dist > far) { R32.fill(bk, y * W, y * W + W); continue; }
    for (let x = 0; x < W; x++) {
      const s = (x - 127.5) / F, wx = ox + (dx - dy * s) * dist, wy = oy + (dy + dx * s) * dist;
      const sp = dist < 3 ? (hash2(floor(wx * 26), floor(wy * 26)) > .965 ? .9 : 0) + ((floor(wx * 2) + floor(wy)) & 1 ? .22 : 0) : 0, b = sp + dist * .82 + B4[(y & 3) * 4 + (x & 3)] * .7 + (max(0, abs(x - 128) - 108) + max(0, abs(y - 90) - 76)) * .05;
      const bi = b < 0 ? 0 : b >= BANDS ? BANDS - 1 : b | 0, fx = wx - floor(wx), fy = wy - floor(wy);
      const ln = fx < lw || fy < lw * 1.4 || abs(fx - .5) < lw * .5;
      R32[y * W + x] = ln ? bk : row[bi];
    }
  }
  for (let x = 0; x < W; x++) {
    const s = (x - 127.5) / F, rx = dx - dy * s, ry = dy + dx * s;
    let mx = floor(ox), my = floor(oy), side = 0, d = 0, t = 0;
    const ddx = abs(1 / (rx || 1e-9)), ddy = abs(1 / (ry || 1e-9)), sx = rx < 0 ? -1 : 1, sy = ry < 0 ? -1 : 1;
    let tx = (rx < 0 ? ox - mx : mx + 1 - ox) * ddx, ty = (ry < 0 ? oy - my : my + 1 - oy) * ddy;
    for (let n = 0; n < 24; n++) { if (tx < ty) { d = tx; tx += ddx; mx += sx; side = 0; } else { d = ty; ty += ddy; my += sy; side = 1; } if ((t = cell(mx, my)) || d > far) break; }
    ZB[x] = d; if (!t || d > far) { for (let y = 0; y < H; y++) { const dist = F * WH / 2 / abs(y - hz + .5); if (dist > d) R32[y * W + x] = bk; } continue; }
    let u = side ? ox + rx * d : oy + ry * d; u -= floor(u); if (side ? ry < 0 : rx > 0) { } else u = 1 - u;
    const hh = F * WH / 2 / d, y0 = hz - hh, y1 = hz + hh, e = .5 * d / F * 1.5;
    for (let y = max(0, y0 | 0); y < min(H, y1); y++) {
      const v = (y + .5 - y0) / (2 * hh), k = y1 - y < 1.2 || y - y0 < 1 ? 'k' : wallTex(t, u, v, e);
      const b = d * .82 + (side ? .25 : 0) + B4[(y & 3) * 4 + (x & 3)] * .7 + (max(0, abs(x - 128) - 108) + max(0, abs(y - 90) - 76)) * .05;
      const q = k === 'x' ? b + 1.15 : k === 'y' ? b + .5 : b; R32[y * W + x] = k === 0 ? bk : k === 'z' ? zcol : pal[k === 'x' || k === 'y' ? 'w' : k][q < 0 ? 0 : q >= BANDS ? BANDS - 1 : q | 0];
    }
  }
  cx.putImageData(RB, 0, 0);
  if (objs) for (const o of objs.map(o => { const rx = o.x - ox, ry = o.y - oy; return { o, z: rx * dx + ry * dy, s: -rx * dy + ry * dx }; }).filter(q => q.z > .35 && q.z < min(far, 5)).sort((a, b) => b.z - a.z)) {
    const k = F / o.z, w = o.o.w * k, h = w * o.o.img.height / o.o.img.width, X = 128 + o.s * k - w / 2, Y = hz + WH / 2 * k - h - (o.o.lift || 0) * k, mid = max(0, min(W - 1, X + w / 2 | 0));
    if (ZB[mid] > o.z - .3) cx.drawImage(o.o.img, X, Y, w, h);
  }
}
