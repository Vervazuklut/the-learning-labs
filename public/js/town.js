/* The town: a side-on street you walk through. Doors open rooms (see go() in app.js). */
const ME = Object.assign({ name: 'Newcomer', title: 'Night owl', level: 'igcse', card: 'waves', look: { ...LOOK0 } }, (() => { try { return JSON.parse(localStorage.getItem('tll-town') || '{}'); } catch { return {}; } })());
const SKIES = {
  day:   { sky: ['#79c8ec', '#a9def0', '#e4f6e4'], hill: ['#a9dcd9', '#8fd0b4', '#73c095'], tint: null },
  gold:  { sky: ['#6f9fe0', '#c3b4e0', '#ffc2a6', '#ffe6b0'], hill: ['#d9aec4', '#b497bd', '#8a8fb4'], tint: '#ffe4cf' },
  night: { sky: ['#232556', '#383b7c', '#6a5fa6', '#a585b8'], hill: ['#544f92', '#433f7d', '#343468'], tint: '#959bdc' }
};
const WORLD = 1500, SOIL = 62; let GROUND = SOIL;                          // width, and height of the soil strip
const PLACES = [
  { id: 'classroom', name: 'The Classroom', x: 230, door: 336, w: 178, h: 144 },
  { id: 'lab', name: 'The Lab', x: 512, door: 604, w: 170, h: 146 },
  { id: 'profile', name: 'Your house', x: 766, door: 800, w: 100, h: 92 },
  { id: 'library', name: 'The Library', x: 950, door: 1034, w: 170, h: 146 },
  { id: 'campfire', name: 'The Campfire', x: 1210, door: 1318, w: 220, h: 80 }
];
/* ledges you can jump onto: x, height above ground, width */
const LEDGES = [[266, 70, 136], [44, 60, 124], [512, 54, 42], [766, 44, 100], [962, 70, 146], [968, 102, 132], [430, 34, 38], [462, 62, 34], [700, 34, 34], [900, 40, 30], [1150, 36, 40]];
const PROPS = [['gold', 6], ['blossom', 418], ['oakS', 474], ['blossomS', 690], ['oak', 880], ['blossom', 1128], ['pine', 1180], ['pine', 1204], ['pine', 1420], ['oakS', 1456], ['pine', 1400]];
let time = 'day', back = null;
const soil = mk(WORLD, SOIL, g => {
  R(g, 0, 4, WORLD, SOIL, P.dirt);
  for (let i = 0; i < 900; i++) { const x = hash(i) * WORLD, y = 10 + hash(i * 7) * 52; R(g, x, y, 2 + hash(i * 3) * 5, 2, i % 3 ? P.dirtD : P.dirtL); }
  for (let x = 0; x < WORLD; x += 16) for (let y = 16; y < SOIL; y += 16) if (hash(x * 3 + y) > .8) { R(g, x, y, 12, 9, P.stone); R(g, x, y, 12, 2, P.stoneL); R(g, x + 2, y + 7, 10, 2, P.stoneD); }
  R(g, 0, 40, WORLD, SOIL, P.dirtD); for (let i = 0; i < 500; i++) R(g, hash(i * 11) * WORLD, 40 + hash(i * 5) * 24, 3, 2, i % 2 ? P.dirt : '#865247'); for (let i = 0; i < WORLD; i += 3) R(g, i, 38 + hash(i) * 4, 3, 4, P.dirtD);
  /* things people buried */
  const bone = x => { R(g, x, 26, 16, 3, P.page); [[-1, 24], [-1, 28], [14, 24], [14, 28]].forEach(a => R(g, x + a[0], a[1], 4, 4, P.page)); };
  const spiral = (x, y) => { disc(g, x, y, 8, P.page); disc(g, x, y, 6, P.pageD); disc(g, x + 1, y, 4, P.page); disc(g, x + 1, y, 2, P.pageD); };
  const gem = (x, y, c, l) => { for (let j = 0; j < 8; j++) { const w = j < 3 ? 4 + j : 7 - (j - 2) * 1.2; R(g, x - w, y + j, w * 2, 1, c); } R(g, x - 4, y + 1, 4, 2, l); };
  bone(150); bone(1120); spiral(454, 28); spiral(1390, 30); gem(700, 24, P.teal, P.tealL); gem(930, 30, P.lilac, P.lilacL); gem(280, 28, P.coral, P.coralL);
  R(g, 590, 20, 5, 44, P.stoneD); R(g, 590, 20, 2, 44, P.stoneL); R(g, 590, 30, 60, 5, P.stoneD); R(g, 590, 30, 60, 2, P.stoneL);
  /* turf */
  R(g, 0, 0, WORLD, 7, P.grass); R(g, 0, 0, WORLD, 2, P.grassL);
  for (let x = 0; x < WORLD; x += 3) R(g, x, 7, 3, hash(x) * 5, P.grass); for (let x = 0; x < WORLD; x += 2) if (hash(x * 9) > .6) R(g, x, 5, 2, 2 + hash(x) * 3, P.grassD);
  [[320, 32], [588, 32], [1020, 30]].forEach(p => { R(g, p[0] - 6, 0, p[1] + 12, 5, P.stone); R(g, p[0] - 6, 0, p[1] + 12, 1, P.stoneL); });
}, null);
const props = PROPS.map(p => ({ s: TREES[p[0]], x: p[1] }));
let home = homeSprite(ME.look);
const me = { x: 122, y: 0, vx: 0, vy: 0, dir: 1, step: 0, goal: null, enter: null, on: true };
const cam = { x: 0 };
const NPC = [
  { x: 440, look: { skin: 3, hair: 0, style: 'Cloud', top: 1, wear: 'Overalls', pants: 0, extra: 'None' } },
  { x: 660, look: { skin: 0, hair: 4, style: 'Buns', top: 4, wear: 'Lab coat', pants: 1, extra: 'Goggles' } },
  { x: 905, look: { skin: 2, hair: 2, style: 'Hijab', top: 5, wear: 'Stripes', pants: 2, extra: 'Glasses' } },
  { x: 1170, look: { skin: 1, hair: 3, style: 'Short', top: 3, wear: 'Hoodie', pants: 3, extra: 'Phones' } }
].map((n, i) => ({ ...n, home: n.x, dir: 1, i }));
const keys = {};
const typing = () => /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '');
addEventListener('keydown', e => { if (typing() || view !== 'town' || document.documentElement.dataset.skin === 'study') return; const k = e.key.toLowerCase(); keys[k] = 1; if ([' ', 'arrowup', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if ((k === 'enter' || k === 'e') && near && !e.target.closest('a,button')) go(near.id); if (/^(arrow|[adw]$)/.test(k)) me.goal = null; });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; });
addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = 0));
let near = null, view = 'gate', S = 4;

function backdrop(w, h) {                                 // sky + hills, redrawn only on resize or time change
  const k = [w, h, time].join(); if (back && back.k === k) return back;
  const T = SKIES[time], hy = h - GROUND; back = { k };
  back.sky = mk(w, h, g => {
    skyFill(g, w, hy, T.sky, 12);
    if (time === 'night') for (let i = 0; i < w / 5; i++) R(g, hash(i) * w, hash(i * 3) * hy * .6, i % 7 ? 1 : 2, i % 7 ? 1 : 2, i % 3 ? '#cfc8f5' : '#fff');
    const sx = w * .8 | 0, sy = time === 'gold' ? hy * .5 : hy * .24;
    if (time === 'night') { disc(g, sx, sy, 13, '#fff4d6'); disc(g, sx + 6, sy - 3, 11, mix(T.sky[0], T.sky[1], .7)); } else { g.globalAlpha = .25; disc(g, sx, sy, 24, '#fff8d8'); g.globalAlpha = 1; disc(g, sx, sy, 15, '#fff3c0'); disc(g, sx - 1, sy - 1, 12, '#fffbe6'); }
  }, null);
  back.hills = [0, 1, 2].map(n => mk(w + 500, h, (g, W) => {
    for (let x = 0; x < W; x++) { const y = hy - [74, 50, 24][n] - Math.sin(x * [.013, .021, .03][n] + n * 2) * [20, 13, 7][n] - Math.sin(x * .05 + n) * 4; R(g, x, y, 1, h - y, T.hill[n]); if (n && x % 9 === 0 && hash(x + n) > .35) { const r = 3 + hash(x) * 4 * n; disc(g, x, y - r * .5, r, T.hill[n]); } }
  }, null));
  return back;
}
function drawTown(g, t, w, h, dt, k) {
  S = k; GROUND = h > w * 1.2 ? Math.max(SOIL, h * .36 | 0) : SOIL;   // on a phone the soil is taller, so thumbs never cover the street
  const gy = h - GROUND, B = backdrop(w, h), T = SKIES[time];
  /* walk */
  const active = view === 'town'; let mv = 0;
  if (active) { if (keys.a || keys.arrowleft || keys.padl) mv = -1; if (keys.d || keys.arrowright || keys.padr) mv = 1; }
  if (!mv && me.goal != null) { const d = me.goal - me.x; if (Math.abs(d) < 3) { me.goal = null; if (me.enter) { const p = me.enter; me.enter = null; go(p); } } else mv = Math.sign(d); }
  me.vx += (mv * 108 - me.vx) * Math.min(1, dt * 12); if (mv) me.dir = mv;
  const floor = Math.max(0, ...LEDGES.filter(l => me.x > l[0] && me.x < l[0] + l[2] && me.y >= l[1] - .01).map(l => l[1]));
  if (active && (keys.w || keys.arrowup || keys[' '] || keys.padu) && me.y <= floor + .01 && me.vy <= 0) me.vy = 235;
  me.vy -= 620 * dt; let ny = me.y + me.vy * dt; if (me.vy <= 0 && ny <= floor) { ny = floor; me.vy = 0; } me.y = ny;
  me.x = Math.max(12, Math.min(WORLD - 12, me.x + me.vx * dt)); me.step += Math.abs(me.vx) * dt;
  const want = view === 'gate' ? gateX(w) : me.x - w / 2; cam.x += (Math.max(0, Math.min(WORLD - w, want)) - cam.x) * (RM ? 1 : Math.min(1, dt * 5));
  if (WORLD < w) cam.x = 0; const cx = Math.round(cam.x), X = x => x - cx;
  /* far away */
  g.drawImage(B.sky, 0, 0); g.globalAlpha = time === 'night' ? .3 : .92;
  for (let i = 0; i < 7; i++) { const x = ((i * 97 + t * (2 + i % 3) - cam.x * .08) % (w + 130) + w + 130) % (w + 130) - 70; g.drawImage(CLOUDS[i % 2], x | 0, 12 + hash(i * 4) * gy * .38 | 0); }
  g.globalAlpha = 1; B.hills.forEach((c, i) => g.drawImage(c, -Math.round(cam.x * [.08, .16, .28][i]) , 0));
  /* street */
  g.drawImage(stop, X(178), gy - 60);
  props.forEach(p => g.drawImage(p.s, X(p.x), gy - p.s.height + 1)); 
  g.drawImage(tram, X(40), gy - 66);
  g.drawImage(SCHOOL.img, X(230), gy - 144); const hr = new Date(), a = (hr.getHours() % 12 + hr.getMinutes() / 60) / 12 * 6.283, b = hr.getMinutes() / 60 * 6.283, kx = X(336) - 0, ky = gy - 85;
  line(g, kx, ky, kx + Math.sin(a) * 4, ky - Math.cos(a) * 4, P.ink); line(g, kx, ky, kx + Math.sin(b) * 6, ky - Math.cos(b) * 6, P.coralD);
  g.drawImage(LAB.img, X(512), gy - 146); labLiquid(g, X(512), gy - 146, t); g.drawImage(LAB.over, X(512), gy - 146);
  g.drawImage(home.img, X(766), gy - 92); for (let i = 0; i < 3; i++) { const f = (t * .15 + i / 3) % 1; g.globalAlpha = .8 * (1 - f); disc(g, X(842) + Math.sin(f * 6) * 4, gy - 88 - f * 26, 2 + f * 4, P.paper); } g.globalAlpha = 1;
  g.drawImage(LIB.img, X(950), gy - 146);
  g.drawImage(TENTS[0], X(1226), gy - 42); g.drawImage(TENTS[1], X(1352), gy - 42);
  [[430, 34, 38], [462, 62, 34], [700, 34, 34], [900, 40, 30], [1150, 36, 40]].forEach(l => { const x = X(l[0]), y = gy - l[1]; R(g, x - 1, y - 1, l[2] + 2, 12, P.ink); R(g, x, y, l[2], 5, P.grass); R(g, x, y, l[2], 1, P.grassL); R(g, x, y + 5, l[2], 5, P.dirt); R(g, x + 6, y + 6, 5, 2, P.dirtD); R(g, x + 3, y + 11, l[2] - 6, 3, P.ink); R(g, x + 4, y + 10, l[2] - 8, 3, P.dirtD); });
  [[216, 0], [498, 0], [742, 0], [932, 0]].forEach(l => g.drawImage(lamp, X(l[0]), gy - 56));
  g.drawImage(bench, X(720), gy - 18); g.drawImage(bench, X(442), gy - 18); [404, 686, 872, 1134].forEach(x => g.drawImage(bush, X(x), gy - 17));
  g.drawImage(soil, X(0), gy); if (GROUND > SOIL) { R(g, 0, gy + SOIL, w, GROUND, P.dirtD); for (let i = 0; i < WORLD / 4; i++) { const x = X(hash(i * 11) * WORLD); if (x > -4 && x < w) R(g, x, gy + SOIL + hash(i * 5) * (GROUND - SOIL), 3, 2, i % 2 ? P.dirt : '#865247'); } }
  fire(g, X(1320), gy, t, .95); 
  NPC.forEach(n => { const c = Math.sin(t * .22 + n.i * 2), nx = n.home + c * 44, v = Math.cos(t * .22 + n.i * 2), walk = Math.abs(v) > .35 && !RM; drawPerson(g, n.look, X(nx), gy, v > 0 ? 1 : -1, walk ? [1, 0, 2, 0][(t * 6 + n.i | 0) % 4] : 0, (t + n.i) % 3.4 < .13); });
  /* time of day, then lights on top */
  if (T.tint) { g.globalCompositeOperation = 'multiply'; R(g, 0, 0, w, h, T.tint); g.globalCompositeOperation = 'source-over'; if (time === 'night') { g.globalAlpha = .0; } g.globalAlpha = 1; }
  if (time === 'night') {
    [[SCHOOL, 230, 144], [home, 766, 92], [LIB, 950, 146]].forEach(([o, x, H]) => o.lit.forEach((q, i) => { if (hash(i + x) < .2) return; R(g, X(x + q[0]), gy - H + q[1], q[2], q[3], i % 3 ? '#ffd98a' : '#ffe9b0'); R(g, X(x + q[0]) + (q[2] >> 1), gy - H + q[1], 1, q[3], '#d99a62'); R(g, X(x + q[0]), gy - H + q[1] + (q[3] >> 1), q[2], 1, '#d99a62'); }));
    [216, 498, 742, 932].forEach(x => { R(g, X(x) + 4, gy - 51, 11, 10, '#fff0b8'); glow(g, X(x) + 9, gy - 46, 34, '#ffd98a', .1); }); glow(g, X(604), gy - 50, 60, '#6ff0d8', .1); fire(g, X(1320), gy, t, .95); glow(g, X(1320), gy - 18, 74, '#ffb060', .1);
  }
  if (view !== 'gate' || gateStep === 0) { const air = me.y > floor + 1, run = Math.abs(me.vx) > 14; if (view !== 'gate') { g.globalAlpha = .2; R(g, X(me.x) - 7, gy - floor, 14, 2, P.ink); g.globalAlpha = 1; } drawPerson(g, ME.look, X(me.x), gy - me.y, me.dir, air ? 1 : run ? [1, 0, 2, 0][(me.step / 7 | 0) % 4] : 0, t % 3 < .12); }
  /* labels that follow the world */
  near = me.y < 6 ? PLACES.find(p => Math.abs(p.door - me.x) < 24) || null : null;
  const tag = document.getElementById('tag'), who = document.getElementById('who'); 
  who.hidden = view !== 'town'; who.style.transform = `translate(${X(me.x) * k}px,${(gy - me.y - 36) * k}px) translate(-50%,-100%)`; if (who.textContent !== ME.name) who.textContent = ME.name;
  tag.hidden = view !== 'town' || !near; if (near) { tag.style.transform = `translate(${X(near.door) * k}px,${(gy - 56) * k}px) translate(-50%,-100%)`; if (tag.dataset.id !== near.id) { tag.dataset.id = near.id; tag.firstElementChild.textContent = near.name; } }
}
function townClick(e) {
  if (view !== 'town') return; const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / S + cam.x, y = (b.bottom - e.clientY) / S - GROUND;
  const p = PLACES.find(p => x > p.x && x < p.x + p.w && y > 0 && y < p.h); me.goal = p ? p.door : x; me.enter = p ? p.id : null;
}
