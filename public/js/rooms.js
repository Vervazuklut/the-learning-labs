/* Pixel scenes for the inside of each building, plus the small drawings used on cards. */
const box = (g, x, y, w, h, c, l, d) => { R(g, x - 1, y - 1, w + 2, h + 2, P.ink); R(g, x, y, w, h, c); if (l) R(g, x, y, w, 1, l); if (d) R(g, x, y + h - 2, w, 2, d); };

/* ---------- classroom ---------- */
const CLASSMATES = NPC.map(n => n.look);
function deskChair(g, x, y) { box(g, x - 17, y - 10, 34, 4, P.woodL, '#ffd29a', P.wood); R(g, x - 15, y - 5, 3, 8, P.woodD); R(g, x + 12, y - 5, 3, 8, P.woodD); }
function sceneClass(g, t, w, h) {
  const fy = h - 26; R(g, 0, 0, w, h, '#f9dfa6'); for (let x = 0; x < w; x += 12) R(g, x, 0, 6, fy, '#fbe6b8');
  R(g, 0, fy - 34, w, 34, P.woodL); for (let x = 0; x < w; x += 16) { R(g, x, fy - 34, 1, 34, P.wood); R(g, x + 3, fy - 27, 10, 22, '#efbd87'); R(g, x + 3, fy - 27, 10, 1, P.wood); } R(g, 0, fy - 36, w, 3, P.wood); R(g, 0, fy - 36, w, 1, P.woodL);
  R(g, 0, fy, w, 26, P.wood); for (let y = 0; y < 26; y += 7) { R(g, 0, fy + y, w, 1, P.woodD); for (let x = (y * 5) % 40; x < w; x += 46) R(g, x, fy + y, 1, 7, P.woodD); }
  for (let i = 0; i * 14 < w; i++) { const y = 4 + Math.sin(i / (w / 14) * Math.PI) * 9; R(g, i * 14, y - 1, 14, 1, P.ink); for (let j = 0; j < 8; j++) R(g, i * 14 + 2 + j * .6, y + j, 9 - j * 1.2, 1, [P.coral, P.teal, P.lilac, P.blue][i % 4]); }
  const wn = x => { box(g, x, 36, 52, 62, P.paper); const cx = x + 4; skyFill2(g, cx, 40, 44, 54); g.drawImage(CLOUDS[0], 0, 0, 44, 20, cx, 48, 44, 20); disc(g, cx + 12, 90, 11, P.grass, .5); disc(g, cx + 33, 89, 11, P.grassD, .6); R(g, cx, 90, 44, 4, P.grass); R(g, x, 94, 52, 4, P.paper); R(g, x + 25, 38, 2, 56, P.paper); R(g, x, 66, 52, 2, P.paper); box(g, x - 4, 98, 60, 4, P.woodL); };
  if (w > 360) { wn(16); wn(w - 68);
    [[30, P.coral], [40, P.teal]].forEach(([x, c]) => { box(g, x, 88, 7, 9, c); R(g, x + 1, 82, 2, 6, P.grassD); R(g, x + 4, 80, 2, 8, P.grass); });
    disc(g, w - 40, 86, 9, P.ink); disc(g, w - 40, 86, 8, P.blue); R(g, w - 45, 82, 6, 5, P.grass); R(g, w - 38, 86, 5, 4, P.grass); R(g, w - 41, 95, 3, 3, P.ink); }
  const n = w > 360 ? 5 : 2; for (let i = 0; i < n; i++) { const x = w * (i + .5) / n | 0, y = h - 6, L = i === 2 ? ME.look : CLASSMATES[(i > 2 ? i - 1 : i) % 4]; if (n === 2 && i === 0) { drawPerson(g, ME.look, x, y - 8, 1, 'sit', t % 3.1 < .12); } else drawPerson(g, L, x, y - 8, i % 2 ? 1 : -1, 'sit', (t + i) % 3.3 < .12); deskChair(g, x, y); if (i % 2) { R(g, x + 6, y - 13, 9, 3, P.lilac); R(g, x + 7, y - 15, 7, 2, P.coral); } else R(g, x - 14, y - 11, 9, 1, P.paper); }
}
function skyFill2(g, x, y, w, h) { g.save(); g.translate(x, y); skyFill(g, w, h, SKIES[time].sky, 6); g.restore(); }
const DOODLES = {
  flask: (g, w, h) => { R(g, 0, 0, w, h, '#cdeee5'); const x = w / 2, y = h / 2; R(g, x - 4, y - 14, 8, 11, '#fff'); for (let j = 0; j < 16; j++) R(g, x - 4 - j * .6, y - 4 + j, 8 + j * 1.2, 1, j > 6 ? P.pinkD : '#fff'); R(g, x - 6, y - 15, 12, 2, P.ink); R(g, x - 2, y + 5, 2, 2, P.pink); R(g, x + 4, y + 8, 2, 2, P.pink); },
  arc: (g, w, h) => { R(g, 0, 0, w, h, '#cfe4fa'); R(g, 0, h - 7, w, 7, P.grass); for (let i = 0; i < 9; i++) R(g, 3 + i * 3, h - 10 - Math.sin(i / 8 * 3.14) * 18, 1, 1, P.blueD); disc(g, 19, h - 28, 3, P.coral); },
  cell: (g, w, h) => { R(g, 0, 0, w, h, '#d8f1c8'); disc(g, w / 2 - 6, h / 2, 9, P.grassD); disc(g, w / 2 + 6, h / 2, 9, P.grassD); disc(g, w / 2 - 6, h / 2, 7, P.grassL); disc(g, w / 2 + 6, h / 2, 7, P.grassL); disc(g, w / 2 - 6, h / 2, 3, P.lilacD); disc(g, w / 2 + 6, h / 2, 3, P.lilacD); },
  bulb: (g, w, h) => { R(g, 0, 0, w, h, '#fff0bd'); disc(g, w / 2, h / 2 - 3, 9, P.butterD); disc(g, w / 2, h / 2 - 3, 7, P.butter); R(g, w / 2 - 4, h / 2 + 5, 8, 6, P.stoneD); R(g, w / 2 - 4, h / 2 + 7, 8, 1, P.stoneL); line(g, w / 2 - 3, h / 2 - 3, w / 2, h / 2 + 3, P.coralD); line(g, w / 2 + 3, h / 2 - 3, w / 2, h / 2 + 3, P.coralD); }
};

/* ---------- titration bench: 25.0 cm³ of 0.100 mol/dm³ HCl, with NaOH of the same strength ---------- */
const pH = v => { const n = 2.5 - .1 * v, V = 25 + v; return Math.abs(n) < 1e-6 ? 7 : n > 0 ? -Math.log10(n / V) : 14 + Math.log10(-n / V); };
let ml = 24;
let activeInk = 'thymol';
function inkNow() {
  const p = pH(ml), k = activeInk || (LESSONS[ME.level] && LESSONS[ME.level].ink) || 'thymol';
  if (k === 'universal') return p < 2.5 ? ['red', '#e9564f'] : p < 5 ? ['orange', '#f5a04c'] : p < 6.5 ? ['yellow', '#f6dc5c'] : p < 7.5 ? ['green', '#6cc46a'] : p < 10.5 ? ['blue', '#4f86d9'] : ['purple', '#8a5cc0'];
  const [lo, hi, c, n] = k === 'thymol' ? [9.3, 10.5, '#4f7fe0', 'blue'] : [8.2, 10, '#ee6fa8', 'pink'], f = Math.max(0, Math.min(1, (p - lo) / (hi - lo)));
  return [f ? n : 'colorless', mix('#f7f2fb', c, f)];
}
function sceneBurette(g, t, w, h) {
  R(g, 0, 0, w, h, '#bfe3ea'); R(g, 0, h - 12, w, 12, P.wood); R(g, 0, h - 12, w, 2, P.woodL);
  const cx = w / 2 | 0, col = inkNow()[1];
  R(g, cx + 26, 3, 3, h - 14, '#6a5a86'); R(g, cx + 14, h - 14, 26, 3, '#6a5a86'); R(g, cx + 3, 14, 25, 3, '#6a5a86');
  R(g, cx - 5, 0, 10, 38, P.ink); R(g, cx - 4, 0, 8, 37, '#eefafa'); const top = 2 + ml / 50 * 32; R(g, cx - 4, top, 8, 37 - top, P.blueL); for (let y = 4; y < 36; y += 4) R(g, cx, y, 4, 1, P.ink);
  R(g, cx - 2, 38, 4, 6, P.ink); R(g, cx - 7, 39, 14, 3, P.coral);
  const f = (t * 1.3) % 1; if (ml < 50) R(g, cx - 1, 44 + f * 12, 2, 2, P.blue);
  const fy = h - 34, Y = j => fy - 4 + j; R(g, cx - 5, fy - 6, 10, 4, '#eefafa');
  for (let j = 0; j < 27; j++) { const q = j < 5 ? 4 : 4 + (j - 5) * .85; R(g, cx - q - 1, Y(j), q * 2 + 2, 1, P.ink); R(g, cx - q, Y(j), q * 2, 1, j > 11 - ml * .08 ? col : '#eefafa'); if (j > 8) R(g, cx - q + 2, Y(j), 1, 1, '#fff'); }
  R(g, cx - 23, Y(26), 46, 1, P.ink); R(g, cx - 7, fy - 6, 14, 2, P.ink);
}
function sceneCurve(g, t, w, h) {
  R(g, 0, 0, w, h, '#fff'); for (let x = 0; x < w; x += 10) R(g, x, 0, 1, h, '#ece4f6'); for (let y = h - 1; y > 0; y -= 10) R(g, 0, y, w, 1, '#ece4f6');
  const Y = v => h - 3 - pH(v) / 14 * (h - 6); let py = Y(0);
  for (let x = 0; x < w; x++) { const y = Y(x / (w - 1) * 50), on = x / (w - 1) * 50 <= ml; for (let q = Math.min(y, py); q <= Math.max(y, py); q++) R(g, x, q, 2, 2, on ? P.pinkD : '#c9bbdd'); py = y; }
  const x = ml / 50 * (w - 1), y = Y(ml); disc(g, x, y, 4, P.ink); disc(g, x, y, 3, P.butter);
}

/* ---------- the ten experiments, drawn around (x, y) ---------- */
const beaker = (g, x, y, w, h, c, lvl) => { R(g, x - w / 2 - 1, y - h, w + 2, h + 1, P.ink); R(g, x - w / 2, y - h, w, h, '#f1fbfb'); R(g, x - w / 2, y - h * lvl, w, h * lvl, c); R(g, x - w / 2 + 2, y - h + 2, 1, h - 4, '#fff'); };
const ball = (g, x, y, r, c) => { disc(g, x, y, r + 1, P.ink); disc(g, x, y, r, c); R(g, x - r * .5, y - r * .6, Math.max(1, r * .4), Math.max(1, r * .4), '#fff'); };
const DRAW = {
  'acid-base-solutions': (g, t, x, y) => { beaker(g, x, y + 15, 26, 24, P.pink, .72); for (let i = 0; i < 6; i++) R(g, x - 10 + hash(i) * 19 + Math.sin(t + i), y + 2 + hash(i * 4) * 11, 2, 2, i % 2 ? P.coralD : P.blueD); R(g, x + 4, y - 18, 3, 26, '#6a5a86'); box(g, x + 1, y - 19, 11, 7, P.butter); },
  'ph-scale': (g, t, x, y) => { const c = ['#ef5b57', '#f58c50', P.butter, '#b6d96a', P.grass, P.teal, P.blue, P.lilacD]; R(g, x - 6, y - 17, 12, 34, P.ink); c.forEach((q, i) => R(g, x - 5, y - 16 + i * 4, 10, 4, q)); const p = y + Math.sin(t) * 12; for (let i = 0; i < 5; i++) R(g, x + 7 + i, p - i, 1, i * 2 + 1, P.ink); },
  'molecule-shapes': (g, t, x, y) => { const p = [0, 2.1, 4.2].map(a => [Math.cos(a + t * .8) * 14, Math.sin(a + t * .8)]); p.filter(q => q[1] < 0).forEach(q => { line(g, x, y, x + q[0], y + 7 + q[1] * 4, P.ink, 2); ball(g, x + q[0], y + 7 + q[1] * 4, 4, P.blueL); }); line(g, x, y, x, y - 13, P.ink, 2); ball(g, x, y - 13, 4, P.butter); ball(g, x, y, 7, P.coral); p.filter(q => q[1] >= 0).forEach(q => { line(g, x, y + 3, x + q[0], y + 7 + q[1] * 4, P.ink, 2); ball(g, x + q[0], y + 7 + q[1] * 4, 4, P.blueL); }); },
  'build-an-atom': (g, t, x, y) => { for (let i = 0; i < 44; i++) { const a = i / 44 * 6.28; R(g, x + Math.cos(a) * 18, y + Math.sin(a) * 9, 1, 1, P.lilacD); R(g, x + Math.cos(a) * 9, y + Math.sin(a) * 17, 1, 1, P.lilacD); } [[-3, -2, P.coral], [3, -3, P.stone], [0, 3, P.coral], [4, 3, P.stone]].forEach(q => ball(g, x + q[0], y + q[1], 3, q[2])); ball(g, x + Math.cos(t * 2) * 18, y + Math.sin(t * 2) * 9, 2, P.blue); ball(g, x + Math.cos(-t * 1.6) * 9, y + Math.sin(-t * 1.6) * 17, 2, P.blue); },
  'build-a-molecule': (g, t, x, y) => { const d = 3 * (Math.sin(t * 1.4) + 1); line(g, x, y - 3, x - 12, y + 8, P.ink, 2); line(g, x, y - 3, x + 12, y + 8, P.ink, 2); ball(g, x, y - 4, 8, P.coral); ball(g, x - 12 - d, y + 8, 5, P.paper); ball(g, x + 12 + d, y + 8, 5, P.paper); },
  'balancing-chemical-equations': (g, t, x, y) => { const a = Math.sin(t) * 4; R(g, x - 1, y - 12, 3, 28, P.woodD); R(g, x - 9, y + 15, 19, 3, P.wood); line(g, x - 17, y - 10 + a, x + 17, y - 10 - a, P.ink, 2);[[-17, a, P.blue], [17, -a, P.coral]].forEach(([dx, dy, c]) => { line(g, x + dx, y - 10 + dy, x + dx, y + dy, P.ink); R(g, x + dx - 7, y + dy, 15, 3, P.butterD); ball(g, x + dx - 3, y - 4 + dy, 3, c); ball(g, x + dx + 3, y - 4 + dy, 3, c); }); },
  'reactants-products-and-leftovers': (g, t, x, y) => { const b = (X, Y) => { box(g, X - 9, Y - 5, 18, 4, P.woodL); R(g, X - 9, Y, 18, 2, P.butter); R(g, X - 10, Y + 2, 20, 1, P.grassD); box(g, X - 9, Y + 4, 18, 4, P.woodL); }; b(x, y - 8); b(x, y + 7); box(g, x + 13, y + 8 + Math.sin(t * 2), 9, 3, P.butter); },
  concentration: (g, t, x, y) => { beaker(g, x, y + 16, 28, 19, mix('#ffd9e2', '#e0557f', (Math.sin(t * .5) + 1) / 2), .75); g.save(); g.translate(x + 4, y - 12); box(g, -5, -6, 11, 9, P.stoneL); R(g, -5, 1, 11, 3, P.stoneD); g.restore(); for (let i = 0; i < 6; i++) R(g, x + hash(i) * 9, y - 6 + ((t * 14 + i * 5) % 11), 1, 1, P.pinkD); },
  'gas-properties': (g, t, x, y) => { box(g, x - 17, y - 12, 34, 26, '#e9f6fb'); for (let i = 0; i < 9; i++) { const f = (v, s) => Math.abs(((v * t * 9 + hash(i * s) * 60) % 60) - 30) / 30; R(g, x - 15 + f(.6 + hash(i), 3) * 28, y - 10 + f(.5 + hash(i * 2), 7) * 20, 2, 2, i % 3 ? P.blue : P.coral); } R(g, x + 6, y - 17, 7, 5, P.ink); },
  'states-of-matter-basics': (g, t, x, y) => { box(g, x - 9, y + 4, 18, 13, P.blueL, '#e2f3ff', P.blue); R(g, x - 6, y + 7, 3, 3, '#e2f3ff'); for (let i = 0; i < 3; i++) { const f = (t * .4 + i / 3) % 1; g.globalAlpha = 1 - f; disc(g, x - 8 + i * 8 + Math.sin(t + i) * 2, y - f * 18, 3 + f * 2, '#fff'); g.globalAlpha = 1; } R(g, x - 14, y + 17, 28, 2, P.blue); }
};
let sim = SIMS[0];
const sceneJar = s => (g, t, w, h) => { const x = w / 2 | 0; R(g, x - 24, 1, 48, h - 1, P.ink); R(g, x - 23, 2, 46, h - 2, '#eafaf6'); R(g, x - 23, 2, 46, 3, P.woodL); DRAW[s.id](g, t + s.id.length, x, h / 2 + 3 | 0); R(g, x - 22, 8, 1, h - 14, '#fff'); };
function sceneStage(g, t, w, h) {
  R(g, 0, 0, w, h, '#fbe3ea'); for (let x = 0; x < w; x += 8) for (let y = (x / 8 % 2) * 4; y < h; y += 8) R(g, x, y, 1, 1, '#f0c4d4'); const y = h * .72 | 0; R(g, 0, y, w, h, '#a27ab0'); R(g, 0, y, w, 2, '#c39fd0');
  g.globalAlpha = .25; disc(g, w / 2, y + 5, 24, P.ink, .2); g.globalAlpha = 1; DRAW[sim.id](g, t, w / 2 | 0, y - 14);
}

/* ---------- library ---------- */
function sceneLib(g, t, w, h) {
  R(g, 0, 0, w, h, '#5d7fb8'); for (let x = 0; x < w; x += 14) for (let y = 4 + (x / 14 % 2) * 7; y < h; y += 14) { R(g, x + 4, y, 2, 4, '#6b8dc4'); R(g, x + 3, y + 1, 4, 2, '#6b8dc4'); }
  const fy = h - 8; R(g, 0, fy, w, 8, '#6b4560'); R(g, 0, fy, w, 1, P.ink);
  if (w < 250) return; const X = Math.max(w * .56, 190) | 0;
  for (let j = 0; j < 40; j++) { const q = Math.sqrt(1 - Math.pow((40 - j) / 40, 2)) * 24; R(g, X + 30 - q - 3, 6 + j, q * 2 + 6, 1, P.woodL); } R(g, X + 3, 46, 54, 40, P.woodL);
  for (let j = 0; j < 76; j++) { const q = j < 38 ? Math.sqrt(1 - Math.pow((38 - j) / 38, 2)) * 24 : 24; R(g, X + 30 - q, 8 + j, q * 2, 1, j < 26 ? '#8fcdf0' : j < 48 ? '#b9e4ee' : P.grass); } disc(g, X + 42, 28, 5, '#fff3c0'); R(g, X + 29, 6, 2, 78, P.woodL); R(g, X + 5, 48, 50, 2, P.woodL); box(g, X - 1, 84, 62, 4, P.wood, P.woodL);
  const L = X + 92; box(g, L, fy - 30, 38, 30, P.coral, P.coralL, P.coralD); box(g, L - 6, fy - 18, 9, 18, P.coral, P.coralL); box(g, L + 35, fy - 18, 9, 18, P.coral, P.coralL); drawPerson(g, ME.look, L + 18, fy - 6, -1, 'sit', t % 3 < .12); R(g, L + 4, fy - 17, 13, 7, P.ink); R(g, L + 5, fy - 16, 5, 5, P.paper); R(g, L + 11, fy - 16, 5, 5, P.paper); R(g, L, fy - 9, 38, 9, P.coralD); R(g, L, fy - 9, 38, 1, P.coralL);
  R(g, L + 58, fy - 52, 2, 52, P.ink); for (let j = 0; j < 12; j++) R(g, L + 59 - 6 - j * .7, fy - 64 + j, 12 + j * 1.4, 1, P.butter); glow(g, L + 59, fy - 48, 26, '#ffe9a8', .1); R(g, L + 52, fy - 2, 14, 2, P.ink);
  for (let i = 0; i < 6; i++) box(g, X + 62 + (i % 2) * 2, fy - 5 - i * 5, 20, 4, [P.teal, P.butter, P.lilac, P.coral, P.grass, P.blue][i], null);
  if (w > 470) { const c = L + 84; disc(g, c, fy - 5, 6, P.ink); disc(g, c, fy - 5, 5, '#8a7aa6'); disc(g, c + 6, fy - 8, 4, P.ink); disc(g, c + 6, fy - 8, 3, '#8a7aa6'); R(g, c + 4, fy - 13, 2, 2, P.ink); R(g, c + 8, fy - 13, 2, 2, P.ink); R(g, c - 8 - (Math.sin(t) > 0), fy - 3, 5, 2, P.ink); }
}
const SUBJ = { General: ['#ffd877', '#ffe59e', '#f6bd68'], Physics: ['#7fb0ec', '#93bff0', '#a5c6ff'], Chemistry: ['#5fcabb', '#8fe0cb', '#76d3d0'], Biology: ['#8fd884', '#b6e88a', '#a3d99b'] };
let book = BOOKS[0];
function sceneCover(g, t, w, h) {
  const c = SUBJ[book.s] || SUBJ.General; R(g, 0, 0, w, h, c[0]); R(g, 0, 0, 4, h, mix(c[0], P.ink, .3)); for (let i = 0; i < 14; i++) disc(g, 8 + hash(i + book.t.length) * w, hash(i * 3 + book.t.length) * h, 3 + hash(i) * 7, c[1 + i % 2]);
  const x = w / 2 | 0, y = h / 2 | 0, k = { Physics: 'build-an-atom', Chemistry: 'acid-base-solutions', General: 'molecule-shapes' }[book.s]; disc(g, x, y, 27, P.ink); disc(g, x, y, 26, P.paper); if (k) DRAW[k](g, t, x, y); else { disc(g, x, y, 17, P.grassD); disc(g, x, y, 15, P.grassL); ball(g, x - 3, y + 2, 6, P.lilac); for (let i = 0; i < 5; i++) { const a = i * 1.3 + t * .3; R(g, x + Math.cos(a) * 11, y + Math.sin(a) * 11, 3, 2, P.coral); } }
}

/* ---------- campfire ---------- */
const CAMP = {
  lake: { sky: ['#20224f', '#38397a', '#7463ac'], ground: ['#3c5a6e', '#2b4159'] }, roof: { sky: ['#2b1f4d', '#6a3f7a', '#e07f82'], ground: ['#8a6a86', '#5f4a6b'] },
  snow: { sky: ['#1c2c58', '#33568a', '#7fa6c9'], ground: ['#dfeaf8', '#a9c0de'] }, dune: { sky: ['#2c1f52', '#6a4180', '#d98a80'], ground: ['#d99b72', '#a96a62'] }
};
let camp = CAMPS[0], fuel = 1, lit = false;
const skyCache = new Map();
function campBack(map, w, h, fy) {
  const k = [map, w, h].join(); if (skyCache.has(k)) return skyCache.get(k); if (skyCache.size > 30) skyCache.clear();
  const C = CAMP[map] || CAMP.lake, c = mk(w, h, g => {
    skyFill(g, w, fy, C.sky, 10); for (let i = 0; i < w / 4; i++) R(g, hash(i) * w, hash(i * 3) * fy * .7, 1, 1, i % 3 ? '#cfc8f5' : '#fff'); const s = Math.min(1, h / 150);
    disc(g, w * .82, fy * .24, 13 * s, '#fff4d6'); disc(g, w * .82 - 3 * s, fy * .24 + 2, 3 * s, '#ecdcb8'); disc(g, w * .82 + 5 * s, fy * .24 - 4 * s, 2 * s, '#ecdcb8');
    if (map === 'lake' || map === 'snow') for (let x = 0; x < w; x++) { const q = (Math.abs(((x / s + 40) % 130) - 65) * .75 + Math.abs(((x / s) % 47) - 23) * .4), H = Math.max(6, 74 - q) * s; R(g, x, fy - H - 8 * s, 1, H, map === 'lake' ? '#453f7e' : '#52709f'); if (H > 48 * s) R(g, x, fy - H - 8 * s, 1, Math.min(12, H - 48 * s), '#d9dcf5'); }
    if (map === 'lake') { R(g, 0, fy - 16 * s, w, 16 * s, '#4d5fa6'); for (let i = 0; i < w / 6; i++) R(g, hash(i * 5) * w, fy - 15 * s + hash(i) * 14 * s, 4 + hash(i * 2) * 8, 1, i % 3 ? '#6b7cc0' : '#aeb4e8'); }
    if (map === 'roof') for (let i = 0, x = 0; x < w; i++) { const W = (14 + hash(i) * 20) * s, H = (26 + hash(i * 3) * 62) * s; R(g, x, fy - H, W, H, i % 2 ? '#4b3466' : '#3d2b59'); for (let y = 4; y < H - 3; y += 5) for (let q = 2; q < W - 3; q += 4) if (hash(i * 50 + y * 7 + q) > .55) R(g, x + q, fy - H + y, 2, 2, '#ffd98a'); x += W + 1; }
    if (map === 'dune') { for (let n = 0; n < 2; n++) for (let x = 0; x < w; x++) { const H = (30 - n * 12 + Math.sin(x / s * .02 + n * 2) * 12) * s; R(g, x, fy - H, 1, H, n ? '#b87570' : '#8d5a78'); } }
    R(g, 0, fy, w, h - fy, C.ground[0]); R(g, 0, fy, w, 1, mix(C.ground[0], '#ffffff', .3)); for (let i = 0; i < w * (h - fy) / 60; i++) R(g, hash(i) * w, fy + 3 + hash(i * 7) * (h - fy), 3 + hash(i * 2) * 5, 1, C.ground[1]);
    if (h > 90) { if (map === 'lake' || map === 'snow')[.03, .1, .9, .97].forEach((f, i) => g.drawImage(pine, w * f - 20, fy - 70 + i % 2 * 4)); if (map === 'snow') { const x = w * .2 | 0; for (let j = 0; j < 26; j++) R(g, x - 5 + 26 - j, fy - 56 + j, 12 + j * 2, 1, '#eef4ff'); box(g, x + 4, fy - 30, 56, 30, P.woodD, P.wood); for (let j = 5; j < 30; j += 6) R(g, x + 4, fy - 30 + j, 56, 1, '#7b4a40'); box(g, x + 12, fy - 21, 13, 11, '#ffd98a'); box(g, x + 38, fy - 23, 13, 23, '#7b4a40'); }
      if (map === 'dune')[.1, .88].forEach(f => { const x = w * f | 0; box(g, x, fy - 40, 9, 40, '#4c8a70', '#7fb98a'); box(g, x - 9, fy - 26, 8, 5, '#4c8a70'); box(g, x - 10, fy - 34, 5, 11, '#4c8a70'); box(g, x + 10, fy - 20, 8, 5, '#4c8a70'); box(g, x + 14, fy - 30, 5, 13, '#4c8a70'); });
      if (map === 'roof') { box(g, w * .08, fy - 34, 30, 26, '#8a7aa6', '#a99bc4'); [3, 22].forEach(q => R(g, w * .08 + q, fy - 8, 3, 8, P.ink)); for (let x = 0; x < w; x += 9) { const y = fy - 74 + Math.sin(x / w * 12.6) ** 2 * 10; R(g, x, y, 9, 1, P.ink); R(g, x + 3, y + 1, 3, 3, ['#ffd98a', '#ff9d86', '#8fe0cb'][x / 9 % 3 | 0]); } }
      const T = w * .72 | 0; if (map !== 'roof') { g.drawImage(TENTS[map === 'dune' ? 2 : 0], T, fy - 40); } }
  }, null); skyCache.set(k, c); return c;
}
const sceneMap = m => (g, t, w, h) => { const fy = h - 9; g.drawImage(campBack(typeof m === 'function' ? m() : m, w, h, fy), 0, 0); fire(g, w >> 1, h - 4, t, .45, 1); };
function sceneCamp(g, t, w, h) {
  const fy = h - 34, cx = w >> 1, y = h - 12; g.drawImage(campBack(camp.map, w, h, fy), 0, 0);
  const gap = Math.min(30, (w / 2 - 22) / 4), seats = Array.from({ length: camp.max }, (_, i) => { const side = i % 2 ? 1 : -1; return [cx + side * (30 + (i >> 1) * gap), y - (i >> 1) % 2 * 9, -side]; });
  g.globalAlpha = .3; disc(g, cx, y, 60, '#ffb060', .22); g.globalAlpha = 1;
  const members = Array.isArray(camp.members) ? camp.members : null;
  seats.map((s, i) => [s, i]).sort((a, b) => a[0][1] - b[0][1]).forEach(([s, i]) => {
    box(g, s[0] - 9, s[1] - 5, 18, 6, P.wood, P.woodL, P.woodD);
    if (i < camp.n) {
      const look = members && members[i] && members[i].look
        ? members[i].look
        : (i ? lookFor(i + camp.name.length) : ME.look);
      drawPerson(g, look, s[0], s[1] - 1, s[2], 'sit', (t + i * .7) % 3.2 < .12);
    }
  });
  fire(g, cx, y + 2, t, lit ? .45 + fuel * .7 : .55, 1 + Math.ceil(fuel * 4)); glow(g, cx, y - 16, 62, '#ffb060', .09);
}

/* ---------- real study garden backed by user's studyLogs ---------- */
window.STUDY_LOGS = {};
function dateKeyLocal(ago) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ago);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const DAYS = 7 * 20 - (6 - (new Date().getDay() + 6) % 7);
const minutesOn = ago => {
  const k = dateKeyLocal(ago);
  return Number(window.STUDY_LOGS[k] || 0);
};
const stageOf = m => m === 0 ? 0 : m < 30 ? 1 : m < 60 ? 2 : m < 100 ? 3 : 4;
const PLOTS = [0, 1, 2, 3, 4].map(n => [0, 1, 2].map(v => mk(12, 12, g => {
  R(g, 0, 0, 12, 12, '#6b4a5c'); R(g, 1, 1, 10, 10, '#80586400'.slice(0, 7)); R(g, 1, 4, 10, 1, '#6f4c5c'); R(g, 1, 8, 10, 1, '#6f4c5c'); if (!n) return;
  const H = [0, 2, 4, 6, 7][n]; R(g, 5, 11 - H, 2, H, P.grassD); if (n === 1) R(g, 4, 8, 4, 1, P.grassL); if (n > 1) { R(g, 3, 8, 2, 1, P.grass); R(g, 7, 7, 2, 1, P.grass); R(g, 2, 7, 2, 1, P.grassL); R(g, 8, 6, 2, 1, P.grassL); }
  const c = [P.butter, P.pink, P.lilacL][v], d = [P.coral, P.butter, P.lilacD][v]; if (n === 3) { R(g, 4, 2, 4, 4, c); } if (n === 4) { R(g, 3, 1, 6, 6, c); R(g, 4, 0, 4, 8, c); R(g, 2, 2, 8, 4, c); R(g, 5, 3, 2, 2, d); }
}, null)));
let plotHover = null;
function sceneGarden(g, t, w, h) { const cols = Math.min(20, w / 13 | 0); for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) { const ago = DAYS - 1 - ((20 - cols + c) * 7 + r); if (ago < 0) continue; g.drawImage(PLOTS[stageOf(minutesOn(ago))][ago % 3], c * 13, r * 13); if (plotHover === ago) { g.strokeStyle = '#fff'; g.strokeRect(c * 13 + .5, r * 13 + .5, 11, 11); } } }

/* ---------- your house ---------- */
const CARDS = {
  waves: (g, w, h) => { R(g, 0, 0, w, h, '#a9def0'); for (let y = 0; y < h + 8; y += 8) for (let x = (y / 8 % 2) * 8 - 8; x < w; x += 16) { disc(g, x + 8, y + 6, 8, '#fff'); disc(g, x + 8, y + 7, 6, P.blueL); disc(g, x + 8, y + 8, 4, '#fff'); disc(g, x + 8, y + 9, 2, P.blue); } },
  stars: (g, w, h) => { skyFill(g, w, h, SKIES.night.sky, 8); for (let i = 0; i < 40; i++) { const x = hash(i) * w, y = hash(i * 3) * h; R(g, x, y, 1, 1, '#fff'); if (i % 6 === 0) { R(g, x - 2, y, 5, 1, P.butter); R(g, x, y - 2, 1, 5, P.butter); } } },
  leaves: (g, w, h) => { R(g, 0, 0, w, h, P.grass); for (let i = 0; i < w * h / 90; i++) { const x = hash(i) * w, y = hash(i * 5) * h; for (let j = 0; j < 7; j++) R(g, x + j, y + j * .6 - 2, 5, 3, i % 2 ? P.grassD : P.grassL); } },
  tiles: (g, w, h) => { for (let x = 0; x < w; x += 10) for (let y = 0; y < h; y += 10) { R(g, x, y, 10, 10, (x + y) / 10 % 2 ? P.coral : P.butter); disc(g, x + 5, y + 5, 3, (x + y) / 10 % 2 ? P.butter : P.coral); } }
};
function sceneCard(g, t, w, h) {
  CARDS[ME.card](g, w, h); const x = w / 2 | 0; R(g, 0, h - 9, w, 9, P.ink); R(g, 0, h - 8, w, 8, P.paper); g.globalAlpha = .2; disc(g, x, h - 5, 10, P.ink, .25); g.globalAlpha = 1; drawPerson(g, ME.look, x, h - 4, 1, RM ? 0 : t % 6 > 4.4 ? [1, 0, 2, 0][(t * 6 | 0) % 4] : 0, t % 3 < .12);
}
function sceneMirror(g, t, w, h) { R(g, 0, 0, w, h, '#a9def0'); const x = w / 2 | 0, y = h - (h > 50 ? h * .22 | 0 : 4); g.drawImage(CLOUDS[0], x - 40, 4); R(g, 0, y, w, h, P.grass); R(g, 0, y, w, 1, P.grassL); for (let i = 0; i < 20; i++) R(g, hash(i) * w, y + 3 + hash(i * 3) * 10, 2, 1, P.grassD); drawPerson(g, ME.look, x, y + 2, 1, RM ? 0 : t % 6 > 4.4 ? [1, 0, 2, 0][(t * 6 | 0) % 4] : 0, t % 3 < .12); }
const ICONS = {
  town: g => { R(g, 1, 8, 14, 7, P.grass); R(g, 1, 8, 14, 1, P.grassL); R(g, 1, 12, 14, 3, P.dirt); disc(g, 5, 5, 4, P.grassD); R(g, 4, 7, 2, 3, P.woodD); R(g, 9, 4, 5, 5, P.butter); R(g, 8, 3, 7, 2, P.coral); },
  classroom: g => { for (let i = 0; i < 9; i++) R(g, 3 + i, 11 - i, 3, 3, i > 7 ? P.pink : P.butter); R(g, 2, 12, 3, 3, P.woodL); R(g, 2, 14, 1, 1, P.ink); R(g, 11, 2, 3, 3, P.pink); },
  lab: g => { R(g, 6, 1, 4, 6, P.glass); R(g, 5, 1, 6, 1, '#fff'); for (let j = 0; j < 8; j++) R(g, 6 - j * .7, 7 + j, 4 + j * 1.4, 1, j > 2 ? P.teal : P.glass); R(g, 6, 11, 2, 2, P.tealL); },
  library: g => { R(g, 2, 3, 4, 12, P.coral); R(g, 6, 1, 4, 14, P.blueL); R(g, 10, 4, 4, 11, P.butter); [[2, 5], [6, 3], [10, 6]].forEach(a => R(g, a[0], a[1], 4, 1, '#fff')); },
  campfire: g => { R(g, 2, 12, 12, 3, P.wood); disc(g, 8, 8, 4, '#f2766b'); R(g, 7, 1, 2, 5, '#f2766b'); R(g, 5, 3, 2, 4, '#f2766b'); disc(g, 8, 9, 2, P.butter); },
  profile: g => { for (let j = 0; j < 6; j++) R(g, 8 - j - 1, 2 + j, j * 2 + 2, 1, P.teal); R(g, 3, 8, 10, 7, P.paper); R(g, 6, 10, 4, 5, P.coral); }
};
