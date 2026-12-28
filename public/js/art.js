/* Pixel art kit. Every sprite in the prototype is drawn here, in code, at 1 art pixel = 1 canvas pixel.
   Canvases are then scaled by a whole number in CSS (image-rendering: pixelated).
   Light always comes from the upper left. Outlines are plum (P.ink), never black. */
const P = {
  ink:'#3d2f52', paper:'#fffdf8', white:'#ffffff',
  coral:'#f2766b', coralD:'#cf5560', coralL:'#ff9d86',
  butter:'#ffd877', butterD:'#efb04f', butterL:'#ffecb0',
  teal:'#45b8ac', tealD:'#2d8c91', tealL:'#8fe0cb',
  blue:'#5b8fd6', blueD:'#4169b0', blueL:'#93bff0',
  lilac:'#b195e0', lilacD:'#8a6cc2', lilacL:'#d6c2f5',
  grass:'#7fcf7a', grassD:'#4fa872', grassL:'#b6e88a',
  dirt:'#b97f5f', dirtD:'#9a6352', dirtL:'#d09a72',
  wood:'#c98a5b', woodD:'#9c6148', woodL:'#e6b079',
  stone:'#c9c3d6', stoneD:'#9c94b3', stoneL:'#e6e2ee',
  pink:'#f7a8bd', pinkD:'#dd7f9e', glass:'#c9eef0', page:'#fff3d9', pageD:'#e8d2ac'
};
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

function mk(w, h, draw, line = P.ink) {               // new sprite; line = auto outline colour, or null
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h);
  if (line) outline(g, w, h, line);
  return c;
}
function outline(g, w, h, col) {
  const a = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 100;
  g.fillStyle = col;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
}
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function disc(g, cx, cy, r, c, sy = 1) {
  g.fillStyle = c;
  for (let y = -Math.ceil(r * sy); y <= r * sy; y++) {
    const w = Math.sqrt(Math.max(0, r * r - (y / sy) * (y / sy))) | 0;
    if (w) g.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2, 1);
  }
}
function line(g, x0, y0, x1, y1, c, t = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); g.fillStyle = c;
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t);
}
const mix = (a, b, t) => {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function skyFill(g, w, h, stops, steps = 9) {          // dithered vertical gradient
  const cols = Array.from({ length: steps }, (_, i) => {
    const f = i / (steps - 1) * (stops.length - 1), k = Math.min(stops.length - 2, f | 0); return mix(stops[k], stops[k + 1], f - k);
  });
  for (let y = 0; y < h; y++) {
    const f = y / h * (steps - 1), k = f | 0, fr = f - k;
    R(g, 0, y, w, 1, cols[k]); g.fillStyle = cols[Math.min(steps - 1, k + 1)];
    const d = Math.max(0, (fr - .6) / .4);
    if (d > 0) for (let x = 0; x < w; x++) if (BAYER[(y % 4) * 4 + x % 4] / 16 < d) g.fillRect(x, y, 1, 1);
  }
}

/* ---------- people ---------- */
const SKINS = ['#ffe0c7', '#f6c6a0', '#dda074', '#b57850', '#855238', '#5c382c'];
const HAIRS = ['#4a3550', '#7a4a3c', '#c0683f', '#f0b95a', '#f08aa0', '#7f8fe0', '#5dbfa8', '#e8e0ee'];
const TOPS = ['#f2766b', '#ffcf66', '#45b8ac', '#5b8fd6', '#b195e0', '#f7a8bd', '#7fcf7a', '#fff6ea'];
const PANTS = ['#4d5a92', '#6b4a62', '#3f7c80', '#c08a5c', '#8a83a6'];
const HAIR_STYLES = {
  Short: { y: 0, r: ['....ooooooo.....', '...ohhhhhhhoo...', '..ohhLLhhhhhho..', '.ohhLhhhhhhhhho.', '.ohhhhhhhhhhhho.', '.ohhhhhhh.hh.ho.', '.ohhhH.......o..', '.ohhH...........', '..oHh...........'] },
  Bob: { y: 0, r: ['....ooooooo.....', '...ohhhhhhhoo...', '..ohhLLhhhhhho..', '.ohhLhhhhhhhhho.', '.ohhhhhhhhhhhho.', '.ohhhhhhhhhh.ho.', '.ohhhhH.....Hho.', '.ohhhH.......ho.', '.ohhhH.......ho.', '.ohhhH.......ho.', '.ohhhhH.....hho.', '..ohhho.....oo..', '...ooo..........'] },
  Long: { y: 0, r: ['....ooooooo.....', '...ohhhhhhhoo...', '..ohhLLhhhhhho..', '.ohhLhhhhhhhhho.', '.ohhhhhhhhhhhho.', '.ohhhhhhhhhh.ho.', '.ohhhhH......ho.', '.ohhhH.......o..', '.ohhhH..........', '.ohhhH..........', '.ohhhH..........', '.ohhhH..........', '.ohhhHo.........', '.ohhhho.........', '.oHhhHo.........', '..ohho..........', '...oo...........'] },
  Cloud: { y: -2, r: ['....ooo.ooo.....', '..oohhhohhhoo...', '.ohhLLhhLhhhho..', '.ohLhhhhhhhhhho.', 'ohhhhhHhhhHhhhho', 'ohhHhhhhhhhhhhho', 'ohhhhhhhhhhhHhho', 'ohhhhhHh.hh.hhho', 'ohHhhh......Hho.', 'ohhhhH.......oo.', '.ohhhh..........', '.ohhH...........', '..ooo...........'] },
  Buns: { y: -3, r: ['..ooo.....ooo...', '.ohhho...ohhho..', '.ohHhooooohHho..', '..oohhhhhhhoo...', '..ohhLLhhhhhoo..', '..ohLhhhhhhhhho.', '.ohhhhhhhhhhhho.', '.ohhhhhhhhhhhho.', '.ohhhhhh.hhh.ho.', '.ohhhH.......o..', '.ohhH...........', '..oHh...........'] },
  Tail: { y: 0, r: ['....ooooooo.....', '...ohhhhhhhoo...', '..ohhLLhhhhhho..', 'oohhLhhhhhhhhho.', 'hhohhhhhhhhhhho.', 'hhhohhhhh.hh.ho.', 'hhhohH.......o..', 'hhHohH..........', 'hhHooh..........', 'hhHo............', 'ohHo............', '.oo.............'] },
  Hijab: { y: 0, r: ['....ooooooo.....', '...ohhhhhhhoo...', '..ohhLLhhhhhho..', '.ohhLhhhhhhhhho.', '.ohhhhhhhhhhhho.', '.ohhhhh.....hho.', '.ohhhH.......ho.', '.ohhhH.......ho.', '.ohhhH.......ho.', '.ohhhH.......ho.', '.ohhhhH.....hho.', '..ohhhhHHHhhho..', '..ohhhhhhhhhho..', '...oohhhhhhoo...'] }
};
const EXTRAS = {
  None: null,
  Glasses: { y: 6, r: ['......KKK.KKK...', '....KKKwKKKwK...', '......KKK.KKK...'] },
  Cap: { y: -1, r: ['....ooooooo.....', '...occccccco....', '..occCccccccoo..', '.occcccccccccoo.', '.occccccccCCCCCo', '..ooooooooooooo.'] },
  Phones: { y: -1, r: ['....ooooooo.....', '...oKKKKKKKoo...', '..oK.......Ko...', '..o.........o...', '................', '................', '..occo..........', '.occcco.........', '.occcCo.........', '.ocCcCo.........', '..oooo..........'] },
  Sprout: { y: -5, r: ['..ooo..ooo......', '.ogggoogGGo.....', '..oggGGggo......', '...oooggo.......', '......go........', '......go........'] },
  Goggles: { y: 2, r: ['................', '.KKKKKKKKKKKKKK.', '.KKoqqqoKoqqoKK.', '...oqwqoooqwqo..', '....ooo...ooo...'] }
};
const WEAR = ['Tee', 'Hoodie', 'Stripes', 'Overalls', 'Lab coat'];
const HEAD = ['....oooooooo....', '...osssssssso...', '..osssssssssso..', '..osssssssssso..', '..osssssssssso..', '..osssskssskso..', '..osssskssskso..', '..ossbsssssbso..', '..oSssssssssoo..', '...oSSSSSSSo....', '....oooooooo....'];
const BODY = ['.....ottttto....', '....otttttTto...', '....otttttTto...', '....osttttTso...', '....oottttToo...'];
const LEGS = [
  ['.....oppppPo....', '.....oppoPPo....', '.....offooffo...', '......oo..oo....'],
  ['.....oppppPo....', '....opppoPPPo...', '...offo..offo...', '....oo....oo....'],
  ['.....oppppPo....', '......opPPo.....', '......offffo....', '.......oooo.....']
];
const SIT = ['.....opppppppo..', '.....oPPPPPffo..', '......oooooooo..'];
const LOOK0 = { skin: 1, hair: 1, style: 'Bob', top: 2, wear: 'Hoodie', pants: 0, extra: 'Sprout' };
const cache = new Map();
/* person(look, frame, opts) -> 18x30 sprite, feet at y=29. frame 0 stand, 1 and 2 walk, 'sit' seated */
function person(L, frame = 0, blink = false) {
  const key = JSON.stringify([L, frame, blink]); if (cache.has(key)) return cache.get(key);
  const sk = SKINS[L.skin], hr = HAIRS[L.hair], tp = TOPS[L.top], pn = PANTS[L.pants];
  const m = { o: P.ink, s: sk, S: mix(sk, '#b0506a', .28), k: L.skin > 3 ? '#1d1229' : P.ink, b: mix(sk, '#ff6b7c', .42), h: hr, H: mix(hr, P.ink, .34), L: mix(hr, '#ffffff', .42),
    t: tp, T: mix(tp, P.ink, .24), p: pn, P: mix(pn, P.ink, .3), f: '#fff6ea', K: P.ink, w: '#ffffff', q: '#8fe0cb', c: P.coral, C: P.coralD, g: P.grass, G: P.grassD };
  const c = mk(18, 32, g => {
    const put = (rows, y, map = m) => rows.forEach((r, j) => { for (let i = 0; i < 16; i++) { const q = r[i]; if (q && q !== '.') R(g, i + 1, y + j, 1, 1, map[q]); } });
    const bob = frame === 1 ? 1 : 0, sit = frame === 'sit', by = sit ? 23 : 22 - bob, hy = by - 11;
    if (sit) put(SIT, 28); else put(LEGS[frame], 27);
    put(BODY, by);
    if (L.wear === 'Hoodie') { R(g, 7, by, 4, 1, m.T); R(g, 8, by + 1, 1, 2, m.w); R(g, 10, by + 1, 1, 2, m.w); }
    if (L.wear === 'Stripes') { R(g, 6, by + 1, 6, 1, '#fff6ea'); R(g, 6, by + 3, 5, 1, '#fff6ea'); }
    if (L.wear === 'Overalls') { R(g, 7, by, 1, 2, pn); R(g, 10, by, 1, 2, pn); R(g, 7, by + 2, 4, 3, pn); R(g, 8, by + 3, 2, 1, m.P); }
    if (L.wear === 'Lab coat') { R(g, 5, by + 1, 3, 4, '#ffffff'); R(g, 6, by, 2, 1, '#fff'); R(g, 10, by, 1, 5, '#fff'); R(g, 11, by + 1, 1, 4, '#dcd8ea'); R(g, 5, by + 3, 1, 1, sk); }
    put(HEAD, hy);
    if (blink) { R(g, 8, hy + 5, 1, 2, sk); R(g, 12, hy + 5, 1, 2, sk); R(g, 8, hy + 6, 1, 1, m.H); R(g, 12, hy + 6, 1, 1, m.H); }
    const h = HAIR_STYLES[L.style]; put(h.r, hy - 1 + h.y);
    const e = EXTRAS[L.extra]; if (e) put(e.r, hy - 1 + e.y);
  }, null);
  cache.set(key, c); return c;
}
function drawPerson(g, L, x, foot, dir = 1, frame = 0, blink = false) {
  const s = person(L, frame, blink); x = Math.round(x); foot = Math.round(foot);
  if (dir < 0) { g.save(); g.translate(x + 9, foot - 31); g.scale(-1, 1); g.drawImage(s, 0, 0); g.restore(); }
  else g.drawImage(s, x - 9, foot - 31);
}

/* ---------- building parts ---------- */
function win(g, x, y, w, h, lit) {
  R(g, x - 2, y - 2, w + 4, h + 4, P.paper); R(g, x - 2, y + h + 1, w + 4, 2, P.pageD);
  R(g, x, y, w, h, P.blueD); R(g, x, y, w, h - 2, '#7db4dd');
  for (let i = 0; i < 4; i++) R(g, x + 1 + i, y + h - 5 - i * 2, 2, 2, '#b9e2f0');
  R(g, x + (w >> 1), y, 1, h, P.paper); R(g, x, y + (h >> 1), w, 1, P.paper);
  lit && lit.push([x, y, w, h]);
}
function shingles(g, y, h, span, c, d, l) {              // span(row) -> [x,w]
  for (let j = 0; j < h; j++) {
    const [x, w] = span(j); R(g, x, y + j, w, 1, j % 5 === 4 ? d : c);
    if (j % 5 !== 4) for (let i = ((j / 5 | 0) % 2) * 4; i < w; i += 8) { R(g, x + i - x % 8 + 8 > x + w ? x : x + i, y + j, 1, 1, d); }
    if (j % 5 === 0) R(g, x + 1, y + j, w * .55, 1, l);
  }
}
function flowers(g, x, y, w, seed = 1) {
  R(g, x, y, w, 4, P.woodD); R(g, x, y, w, 1, P.woodL);
  for (let i = 0; i < w; i += 3) { R(g, x + i, y - 2 - (hash(i + seed) * 2 | 0), 3, 3, P.grassD); R(g, x + i + 1, y - 4 + (hash(i * 3 + seed) * 2 | 0), 2, 2, [P.coral, P.butter, P.pink, P.white][hash(i + seed * 7) * 4 | 0]); }
}
function door(g, x, y, w, h, c, d, l) {
  R(g, x - 3, y - 3, w + 6, h + 3, P.paper); R(g, x, y, w, h, c); R(g, x, y, 1, h, l); R(g, x + (w >> 1), y, 1, h, d);
  R(g, x + 3, y + 4, (w >> 1) - 5, 9, '#ffe9a8'); R(g, x + (w >> 1) + 3, y + 4, (w >> 1) - 5, 9, '#ffe9a8');
  R(g, x + (w >> 1) - 3, y + h / 2 + 2, 2, 3, P.butter); R(g, x + (w >> 1) + 2, y + h / 2 + 2, 2, 3, P.butter); R(g, x, y + h - 4, w, 4, d);
}

/* Classroom: a schoolhouse with a pencil for a bell tower */
const SCHOOL = { lit: [] };
SCHOOL.img = mk(178, 144, (g, W, H) => {
  const L = SCHOOL.lit;
  R(g, 42, 74, 128, 70, P.butterL); R(g, 42, 74, 128, 5, P.butterD); R(g, 160, 79, 10, 60, P.butter);
  for (let i = 0; i < 26; i++) { const x = 44 + hash(i) * 112, y = 82 + hash(i * 5) * 50; R(g, x, y, 6, 1, P.butter); }
  R(g, 42, 134, 128, 10, P.stone); for (let i = 0; i < 128; i += 9) R(g, 42 + i, 134, 1, 5, P.stoneD); for (let i = 4; i < 128; i += 9) R(g, 42 + i, 139, 1, 5, P.stoneD); R(g, 42, 139, 128, 1, P.stoneD); R(g, 42, 134, 128, 1, P.stoneL);
  shingles(g, 46, 30, j => [54 - j * .55 | 0, 104 + j * 1.1 | 0], P.coral, P.coralD, P.coralL);
  R(g, 36, 75, 140, 2, P.coralD);
  R(g, 86, 40, 40, 44, P.butterL); R(g, 120, 44, 6, 40, P.butter);
  shingles(g, 18, 28, j => [106 - j * .95 - 2 | 0, j * 1.9 + 4 | 0], P.coral, P.coralD, P.coralL);
  R(g, 105, 4, 2, 15, P.woodD); R(g, 107, 5, 13, 8, P.teal); R(g, 107, 11, 13, 2, P.tealD); R(g, 116, 5, 4, 8, P.tealL);
  disc(g, 106, 59, 11, P.woodD); disc(g, 106, 59, 9, P.paper); [[0, -7], [7, 0], [0, 7], [-7, 0]].forEach(a => R(g, 105 + a[0], 58 + a[1], 2, 2, P.stoneD));
  win(g, 50, 90, 13, 24, L); win(g, 70, 90, 13, 24, L); win(g, 129, 90, 13, 24, L); win(g, 149, 90, 13, 24, L);
  flowers(g, 48, 119, 18, 2); flowers(g, 68, 119, 18, 5); flowers(g, 127, 119, 18, 8); flowers(g, 147, 119, 18, 3);
  R(g, 88, 84, 36, 6, P.tealD); for (let i = 0; i < 36; i += 6) R(g, 88 + i, 84, 3, 9, P.tealL); for (let i = 3; i < 36; i += 6) R(g, 88 + i, 84, 3, 9, P.teal);
  door(g, 94, 102, 24, 38, P.teal, P.tealD, P.tealL); R(g, 88, 140, 36, 4, P.stoneL);
  /* pencil */
  R(g, 8, 40, 26, 84, P.butter); R(g, 8, 40, 8, 84, P.butterL); R(g, 26, 40, 8, 84, P.butterD);
  for (let j = 0; j < 30; j++) { const w = 26 * (j + 3) / 33; R(g, 21 - w / 2, 10 + j, w, 1, P.woodL); R(g, 21 + w * .16, 10 + j, w * .34, 1, P.wood); if (j < 10) R(g, 21 - w / 2, 10 + j, w, 1, j < 9 ? '#5a4a70' : P.ink); }
  for (let i = 0; i < 26; i++) R(g, 8 + i, 38, 1, [2, 4, 5, 4, 2, 1][i % 9 > 5 ? 0 : i % 9], i < 8 ? P.butterL : i > 17 ? P.butterD : P.butter);
  R(g, 7, 118, 28, 10, P.stone); R(g, 7, 118, 9, 10, P.stoneL); R(g, 27, 118, 8, 10, P.stoneD); R(g, 7, 121, 28, 1, P.stoneD); R(g, 7, 125, 28, 1, P.stoneD);
  R(g, 8, 128, 26, 16, P.pink); R(g, 8, 128, 7, 16, '#ffc9d4'); R(g, 27, 128, 7, 16, P.pinkD);
  win(g, 17, 52, 8, 12, L); win(g, 17, 76, 8, 12, L); win(g, 17, 98, 8, 12, L);
});
/* Lab: you walk into a giant Erlenmeyer flask */
const LAB = { lit: [] };
const flaskHalf = y => y < 12 ? 14 : y < 50 ? 10 : y < 122 ? 10 + (y - 50) * .72 : 62;
LAB.img = mk(170, 146, g => {
  for (let y = 8; y < 124; y++) {
    const h = flaskHalf(y); R(g, 92 - h, y, h * 2, 1, '#dff6f3'); if (y > 13) { R(g, 92 + h * .55, y, h * .45, 1, '#bfe6e6'); }
  }
  R(g, 78, 8, 28, 5, P.white); R(g, 98, 8, 8, 5, P.glass);
  R(g, 28, 122, 128, 24, P.stone); R(g, 28, 122, 128, 3, P.stoneL); R(g, 142, 125, 14, 21, P.stoneD);
  for (let j = 0; j < 3; j++) for (let i = (j % 2) * 7; i < 122; i += 14) { R(g, 30 + i, 127 + j * 7, 1, 6, P.stoneD); R(g, 30 + i, 126 + j * 7, 12, 1, P.stoneD); }
  /* test tube rack annex */
  [[4, P.coral, P.coralD, 34], [16, P.butter, P.butterD, 24], [28, P.lilac, P.lilacD, 40]].forEach(([x, c, d, f]) => {
    R(g, x, 74, 9, 66, '#e4f7f5'); R(g, x - 1, 74, 11, 3, P.white); R(g, x, 140 - f, 9, f, c); R(g, x + 6, 140 - f, 3, f, d); R(g, x + 2, 80, 1, 54, P.white);
  });
  R(g, 0, 92, 42, 5, P.wood); R(g, 0, 92, 42, 1, P.woodL); R(g, 0, 96, 42, 1, P.woodD); R(g, 0, 138, 42, 8, P.wood); R(g, 0, 138, 42, 1, P.woodL);
});
LAB.over = mk(170, 146, g => {                            // drawn over the animated liquid
  R(g, 74, 100, 36, 46, P.paper); R(g, 78, 97, 28, 3, P.paper);
  R(g, 78, 104, 28, 42, P.coral); R(g, 81, 101, 22, 3, P.coral); R(g, 78, 104, 2, 42, P.coralL); R(g, 91, 102, 1, 44, P.coralD); R(g, 78, 142, 28, 4, P.coralD);
  disc(g, 85, 114, 5, P.paper); disc(g, 85, 114, 4, '#ffe9a8'); disc(g, 99, 114, 5, P.paper); disc(g, 99, 114, 4, '#ffe9a8'); R(g, 88, 126, 2, 3, P.butter); R(g, 93, 126, 2, 3, P.butter);
}, P.ink);
{ const g = LAB.over.getContext('2d');                    // glass markings: added after the outline pass
  for (let i = 0; i < 5; i++) { const y = 70 + i * 10, h = flaskHalf(y); R(g, 92 - h + 7, y, i % 2 ? 6 : 10, 2, '#f4fffc'); }
  for (let y = 56; y < 98; y++) R(g, 92 + flaskHalf(y) * .68, y, y < 84 ? 3 : 2, 1, '#eafffb'); }
function labLiquid(g, x, y, t) {
  for (let j = 74; j < 122; j++) {
    const h = flaskHalf(j) - 2; R(g, x + 92 - h, y + j, h * 2, 1, j < 78 ? P.tealL : P.teal); R(g, x + 92 + h * .5, y + j, h * .5, 1, j < 78 ? P.teal : P.tealD);
  }
  for (let i = -26; i < 26; i++) if (Math.sin(i * .45 + t * 2) > .1) R(g, x + 92 + i, y + 73, 1, 1, P.tealL);
  for (let i = 0; i < 11; i++) { const f = (t * .16 + hash(i)) % 1, yy = 118 - f * 42, h = flaskHalf(yy) - 9, r = 1 + (i % 3); R(g, x + 92 + (hash(i * 9) * 2 - 1) * h + Math.sin(t * 2 + i) * 1.5, y + yy, r + 1, r + 1, P.tealL); }
  for (let i = 0; i < 4; i++) { const f = (t * .12 + i / 4) % 1; g.globalAlpha = 1 - f; disc(g, x + 92 + Math.sin(f * 5 + i) * 5, y + 4 - f * 26, 2 + f * 4, P.paper); g.globalAlpha = 1; }
}
/* Library: a stack of books, with one more left face-down as the roof */
const LIB = { lit: [] };
LIB.img = mk(170, 146, g => {
  const L = LIB.lit;
  for (let j = 0; j < 34; j++) {                          // face-down open book
    const h = 6 + j * 2.0; R(g, 84 - h, 10 + j, h * 2, 1, P.teal); R(g, 84 + 2, 10 + j, h - 2, 1, P.tealD);
    if (j > 5) { R(g, 84 - h, 10 + j, 5, 1, P.tealL); R(g, 84 + h - 5, 10 + j, 5, 1, P.teal); }
    if (j > 9) { R(g, 84 - h * .62, 10 + j, 2, 1, P.butter); R(g, 84 + h * .62, 10 + j, 2, 1, P.butterD); }
  }
  R(g, 80, 8, 8, 38, P.tealL); R(g, 85, 8, 3, 38, P.teal);
  R(g, 18, 44, 132, 6, P.page); R(g, 18, 46, 132, 1, P.pageD); R(g, 18, 48, 132, 1, P.pageD);
  R(g, 24, 50, 118, 26, P.butter); R(g, 24, 50, 118, 3, P.butterL); R(g, 24, 72, 118, 4, P.butterD); R(g, 34, 50, 4, 26, P.coral); R(g, 128, 50, 4, 26, P.coral); R(g, 40, 50, 1, 26, P.butterD); R(g, 126, 50, 1, 26, P.butterD);
  R(g, 12, 76, 146, 32, P.lilacD); R(g, 12, 76, 146, 3, P.lilac); R(g, 18, 80, 140, 24, P.page); for (let i = 82; i < 104; i += 3) R(g, 18, i, 140, 1, P.pageD); R(g, 12, 76, 6, 32, P.lilac);
  R(g, 4, 108, 160, 38, P.blue); R(g, 4, 108, 160, 3, P.blueL); R(g, 4, 140, 160, 6, P.blueD); R(g, 16, 108, 5, 38, P.butter); R(g, 147, 108, 5, 38, P.butterD); R(g, 24, 108, 1, 38, P.blueD); R(g, 144, 108, 1, 38, P.blueD);
  win(g, 50, 56, 11, 12, L); win(g, 78, 56, 11, 12, L); win(g, 106, 56, 11, 12, L);
  win(g, 30, 84, 20, 15, L); win(g, 118, 84, 20, 15, L);
  win(g, 34, 116, 18, 16, L); win(g, 116, 116, 18, 16, L);
  R(g, 60, 84, 48, 5, P.butterD); R(g, 60, 84, 48, 2, P.butter);
  door(g, 70, 98, 28, 44, P.woodD, '#7b4a40', P.wood); R(g, 62, 142, 44, 4, P.stoneL);
});
/* Home: roof takes the colour of your outfit */
function homeSprite(L) {
  const c = TOPS[L.top], d = mix(c, P.ink, .25), l = mix(c, '#ffffff', .4), lit = [];
  const img = mk(100, 92, g => {
    R(g, 70, 8, 11, 30, P.stone); R(g, 78, 8, 3, 30, P.stoneD); R(g, 68, 6, 15, 4, P.stoneL);
    R(g, 14, 46, 72, 46, '#fff4e2'); R(g, 78, 46, 8, 46, '#f0dcc4'); R(g, 14, 84, 72, 8, P.stone); R(g, 14, 84, 72, 1, P.stoneL);
    [14, 48, 83].forEach(x => R(g, x, 48, 3, 38, P.wood)); R(g, 14, 48, 72, 3, P.wood);
    shingles(g, 16, 34, j => [26 - j * .7 | 0, 48 + j * 1.4 | 0], c, d, l); R(g, 1, 49, 98, 2, d);
    disc(g, 65, 66, 9, P.paper); disc(g, 65, 66, 7, '#7db4dd'); R(g, 65, 59, 1, 14, P.paper); R(g, 58, 66, 14, 1, P.paper); lit.push([59, 60, 12, 12]);
    disc(g, 34, 68, 11, P.woodD); R(g, 23, 68, 22, 24, P.woodD); disc(g, 34, 69, 9, d); R(g, 25, 69, 18, 23, d); R(g, 27, 69, 5, 23, c); disc(g, 34, 70, 3, '#ffe9a8'); R(g, 39, 79, 2, 3, P.butter);
    flowers(g, 55, 79, 21, 4);
  });
  return { img, lit };
}
/* ---------- nature and props ---------- */
function tree(kind, s = 1) {
  const C = { oak: [P.grassD, P.grass, P.grassL], blossom: [P.pinkD, P.pink, '#ffd0da'], gold: ['#e08a4c', P.butterD, P.butter] }[kind];
  return mk(58 * s | 0, 78 * s | 0, (g, w, h) => {
    const cx = w / 2; R(g, cx - 4 * s, h * .55, 8 * s, h * .45, P.wood); R(g, cx + 1, h * .55, 3 * s, h * .45, P.woodD); R(g, cx - 7 * s, h - 3, 14 * s, 3, P.wood); line(g, cx, h * .68, cx + 11 * s, h * .56, P.woodD, 2);
    const puff = [[0, 18, 16], [-14, 28, 13], [14, 28, 13], [-7, 38, 14], [9, 38, 13]];
    puff.forEach(p => disc(g, cx + p[0] * s, p[1] * s + 2, p[2] * s, C[0]));
    puff.forEach(p => disc(g, cx + (p[0] - 2) * s, (p[1] - 2) * s + 2, (p[2] - 2) * s, C[1]));
    puff.forEach((p, i) => { if (i < 4) disc(g, cx + (p[0] - 5) * s, (p[1] - 6) * s + 2, p[2] * .5 * s, C[2]); });
    for (let i = 0; i < 26; i++) { const p = puff[i % 5], a = hash(i) * 6.3, r = hash(i * 3) * p[2] * .8; R(g, cx + (p[0] + Math.cos(a) * r) * s, (p[1] + Math.sin(a) * r) * s, 2, 1, i % 2 ? C[0] : C[2]); }
  });
}
const pine = mk(40, 74, g => {
  R(g, 17, 60, 6, 14, P.woodD);
  [[8, 22, 14], [22, 24, 16], [38, 26, 19]].forEach(([y, h, r]) => { for (let j = 0; j < h; j++) { const w = r * j / h + 1; R(g, 20 - w, y + j - 4, w * 2, 1, '#3f9477'); R(g, 20 - w, y + j - 4, w * .8, 1, '#66b985'); if (j > h - 3) R(g, 20 - w, y + j - 4, w * 2, 1, '#2f7568'); } });
});
const TREES = { oak: tree('oak'), oakS: tree('oak', .7), blossom: tree('blossom'), blossomS: tree('blossom', .72), gold: tree('gold', .85), pine };
const bush = mk(34, 18, g => { [[9, 11, 8], [18, 9, 9], [26, 12, 7]].forEach(b => disc(g, b[0], b[1], b[2], P.grassD)); R(g, 2, 14, 31, 4, P.grassD);[[8, 9, 6], [17, 7, 7], [25, 10, 5]].forEach(b => disc(g, b[0], b[1], b[2], P.grass)); [[6, 6], [15, 3], [23, 8], [19, 11], [10, 12]].forEach(b => R(g, b[0], b[1], 2, 2, P.pink)); });
const lamp = mk(18, 56, g => { R(g, 8, 14, 3, 42, '#6a5a86'); R(g, 8, 14, 1, 42, '#9385b0'); R(g, 5, 52, 9, 4, '#6a5a86'); R(g, 4, 4, 11, 11, '#ffe9a8'); R(g, 3, 2, 13, 3, '#6a5a86'); R(g, 5, 14, 9, 2, '#6a5a86'); });
const bench = mk(38, 18, g => { R(g, 2, 2, 34, 4, P.wood); R(g, 2, 2, 34, 1, P.woodL); R(g, 1, 9, 36, 4, P.wood); R(g, 1, 9, 36, 1, P.woodL); [4, 31].forEach(x => { R(g, x, 6, 3, 12, '#6a5a86'); }); });
const tram = mk(132, 66, g => {
  R(g, 4, 12, 124, 44, P.coral); R(g, 4, 12, 124, 4, P.coralL); R(g, 4, 40, 124, 4, P.paper); R(g, 4, 50, 124, 6, P.coralD); R(g, 10, 6, 112, 7, P.stoneL); R(g, 10, 11, 112, 2, P.stoneD);
  [12, 34, 82, 104].forEach(x => { R(g, x, 19, 17, 17, P.paper); R(g, x + 1, 20, 15, 15, '#7db4dd'); for (let i = 0; i < 5; i++) R(g, x + 3 + i, 31 - i * 2, 3, 2, '#b9e2f0'); });
  R(g, 55, 17, 22, 37, P.paper); R(g, 57, 19, 8, 35, '#7db4dd'); R(g, 67, 19, 8, 35, '#7db4dd');
  R(g, 122, 44, 5, 4, P.butterL); [24, 38, 94, 108].forEach(x => { disc(g, x, 60, 6, P.ink); disc(g, x, 60, 3, P.stone); }); R(g, 60, 1, 14, 6, P.ink);
});
const stop = mk(56, 60, g => { R(g, 6, 18, 3, 42, P.woodD); R(g, 47, 18, 3, 42, P.woodD); shingles(g, 4, 15, j => [6 - j * .3 | 0, 44 + j * .6 | 0], P.teal, P.tealD, P.tealL); R(g, 11, 26, 34, 16, P.paper); R(g, 13, 28, 30, 12, P.glass); R(g, 9, 48, 38, 4, P.wood); });
const tent = (c, d, l) => mk(64, 42, g => { for (let j = 0; j < 38; j++) { const h = j * .74 + 1; R(g, 30 - h, 4 + j, h * 2 + 2, 1, c); R(g, 30 - h, 4 + j, h * .5, 1, l); R(g, 30 + h * .45, 4 + j, h * .55 + 2, 1, d); if (j > 10) R(g, 30 - (j - 10) * .32, 4 + j, (j - 10) * .64, 1, '#5a4468'); } R(g, 29, 0, 3, 6, P.woodD); });
const TENTS = [tent(P.butter, P.butterD, P.butterL), tent(P.lilac, P.lilacD, P.lilacL), tent(P.coral, P.coralD, P.coralL)];
const cloud = s => mk(64, 26, g => { const b = s ? [[14, 17, 9], [28, 12, 11], [44, 16, 10]] : [[18, 18, 8], [34, 13, 10], [48, 18, 7]]; b.forEach(p => disc(g, p[0], p[1], p[2], '#fff')); R(g, 8, 18, 50, 8, '#fff'); R(g, 8, 23, 50, 3, '#e3e6f5'); }, null);
const CLOUDS = [cloud(0), cloud(1)];
function fire(g, x, y, t, s = 1, logs = 3) {               // y = ground line
  for (let i = 0; i < logs; i++) { const o = i - (logs - 1) / 2; R(g, x - 13 + o * 3, y - 4 - Math.abs(o) * 0 - (i % 2) * 3, 26, 4, i % 2 ? P.wood : P.woodD); R(g, x - 13 + o * 3, y - 4 - (i % 2) * 3, 26, 1, P.woodL); R(g, x + 11 + o * 3, y - 4 - (i % 2) * 3, 2, 4, P.page); }
  [[1, '#ec5f52'], [.72, '#ff9a4d'], [.42, '#ffd46b'], [.2, '#fff6cf']].forEach(([k, c], n) => {
    const H = 30 * s * k; g.fillStyle = c;
    for (let j = 0; j < H; j++) { const f = j / H, w = 11 * s * k * Math.sin(Math.PI * Math.pow(1 - f, .8) * .82 + .1), o = Math.sin(t * 7 + j * .35 + n) * f * 3.2 * s; g.fillRect(Math.round(x - w + o), Math.round(y - 5 - j), Math.round(w * 2), 1); }
  });
  for (let i = 0; i < 6 * s; i++) { const f = (t * .45 + hash(i)) % 1; if (f < .85) R(g, x + Math.sin(i * 9 + f * 6) * 12 * s, y - 14 - f * 52 * s, 1, 1, f > .5 ? '#ff9a4d' : '#ffd46b'); }
}
function glow(g, x, y, r, c, a = .16) { g.globalAlpha = a; for (let i = 3; i > 0; i--) disc(g, x, y, r * i / 3, c); g.globalAlpha = 1; }

/* One render loop for every canvas on screen. draw(g, t, w, h) works in art pixels. */
const stages = [];
function stage(cv, draw, scale = 4) {
  const s = { cv, draw, scale, g: cv.getContext('2d'), w: 0, h: 0 }; stages.push(s); return s;
}
let last = 0;
function loop(ms) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (ms - last) / 1000); last = ms;
  for (const s of stages) {
    if (!s.cv.isConnected) { stages.splice(stages.indexOf(s), 1); break; }
    const b = s.cv.getBoundingClientRect(); if (!b.width || b.bottom < 0 || b.top > innerHeight) continue;
    const k = typeof s.scale === 'function' ? s.scale(b) : s.scale, w = Math.ceil(b.width / k), h = Math.ceil(b.height / k);
    if (s.cv.width !== w || s.cv.height !== h) { s.cv.width = s.w = w; s.cv.height = s.h = h; }
    s.g.imageSmoothingEnabled = false; s.g.clearRect(0, 0, w, h); s.draw(s.g, RM ? 1.3 : ms / 1000, w, h, dt, k);
  }
}
requestAnimationFrame(loop);
