/* Two looks over the same page and the same data.
   town  = town.css   (pixel town)
   study = study.css  (paperback covers, drawn by covers.js)
   Loaded last. It never touches app state: it swaps the stylesheet, the wording and a few drawings,
   so typed answers, timers and running experiments survive a swap. */
const Skin = (() => {
  const root = document.documentElement;
  const isStudy = () => root.dataset.skin === 'study';

  /* ---------- wording ---------- */
  const WORDS = {
    'Town': 'Home', 'Campfire': 'Focus', 'You': 'Profile',
    'Move into town': 'Create your account', 'I already live here': 'I have an account', 'Visit as guest': 'Continue as guest', 'Welcome back to town': 'Welcome back',
    'A small place to learn physics, chemistry and biology, on your own or around the fire with friends.': 'Learn physics, chemistry and biology, on your own or in a study group.',
    'Sign in with your email and password to pick up your sheets, garden, and friends.': 'Sign in to pick up where you left off.',
    "Who's moving in?": 'Set up your profile', 'Your name in town': 'Display name', 'Step off the tram': 'Continue',
    'Or pick one from the board:': 'Suggested topics', 'Sheets on your desk': 'Your lessons', "Quizzes you've handed in": 'Quiz results', 'Back to the board': 'All lessons',
    'Turn the tap': 'Volume added', 'Hand in starter quiz': 'Submit answers', 'Hand in practice pack': 'Submit answers',
    'Pick something off the shelf': 'Virtual lab', 'Everything': 'All',
    'Find something to read': 'Library', 'Put it back': 'Close', 'Saved on your shelf': 'Saved', 'Articles, for when you only have a minute': 'Articles',
    'Light the fire': 'Start', 'Keep going': 'Resume', 'Go again': 'Start again', 'Camps with a seat free': 'Study groups', 'Start your own camp': 'Create a group',
    'Here': 'Joined', 'Camp name': 'Group name', 'Set up camp': 'Create group', 'Your study garden': 'Study activity', 'Day off': 'None', 'Resting': 'None today',
    'Your house': 'Profile', 'Wardrobe': 'Details'
  };
  const PHRASES = [
    [/^Waiting to light the fire$/, 'Not started'], [/^Fire lit · /, 'In session, '],
    [/^Session finished · taking a break$/, 'On a break'], [/^(.*), (?:moon lake|city rooftop|snow cabin|quiet dunes)\. (\d+) of (\d+) seats taken$/i, '$1, $2 of $3 members'],
    [/^(?:Moon lake|City rooftop|Snow cabin|Quiet dunes)\. /, ''],
    [/One plot is one day, and longer days grow taller\. Point at a plot to see it\./, 'Point at a square to see that day.'],
    [/^Your garden is ready to plant!.*/, 'No study time yet. Start the timer or submit a quiz to begin.'],
    [/: a day off$/, ': no study'], [/^In town, right now$/, 'Online now'], [/^Camp: (.*), right now$/, 'In $1 now'], [/, right now$/, ' now'],
    [/\(added to the shelves below\)/, '(added to the list below)'], [/^Nothing on the local shelves matches that\./, 'Nothing in the library matches that.'],
    [/local shel(?:f|ves)/, 'library'], [/ (?:on|to) your desk\b/, ' in your lessons']
  ];
  const TOASTS = [
    [/^Welcome to town, /, 'Welcome, '], [/^Sat down at (.*)\.$/, 'You joined $1.'], [/^Copied camp code/, 'Copied group code'], [/^Private camp ready!/, 'Private group ready.'], [/^Camp ("?.*"?) is open!$/, 'Group $1 is open.'],
    [/saved to your desk/, 'saved'], [/Your study garden grew\./, 'Time logged.'], [/added to your study garden/, 'added to your study time'], [/ to garden\b/, ' of study time'], [/\bcamp\b/g, 'group'], [/^Handed in!/, 'Submitted.'], [/handed in!/, 'submitted.']
  ];
  /* never reword what a person or the AI wrote */
  const KEEP = '#lessonBody,#lessonTitle,#aiBench,#qs,#packQs,#readerBody,#readerTitle,#home,#who,#cardName,#ptitle,.camp h3,.friends li>div>b,.sheet b,.quiz b,.spine,.reading h2,script,style';
  const said = new WeakMap();
  function reword(n) {
    const p = n.parentElement; if (!p || p.closest(KEEP)) return;
    const s = n.data.trim(); if (!s) return;
    let out = Object.hasOwn(WORDS, s) ? WORDS[s] : s;
    if (out === s) for (const [a, b] of p.id === 'toast' ? TOASTS : PHRASES) out = out.replace(a, b);
    if (out !== s) { said.set(n, { was: n.data, now: out }); n.data = out; }
  }
  const eachText = (el, fn) => { if (el.nodeType === 3) return fn(el); if (el.nodeType !== 1) return; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const all = []; while (w.nextNode()) all.push(w.currentNode); all.forEach(fn); };
  const watch = new MutationObserver(list => list.forEach(m => m.type === 'characterData' ? reword(m.target) : m.addedNodes.forEach(n => eachText(n, reword))));
  new MutationObserver(list => { if (!isStudy()) return; dial(); if (list.some(m => m.target.id !== 'clock' && m.target.parentElement?.id !== 'clock')) { clearTimeout(dressing); dressing = setTimeout(dressAll); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
  function wording(study) {
    watch.disconnect();
    if (study) { eachText(document.body, reword); watch.observe(document.body, { childList: true, subtree: true, characterData: true }); }
    else eachText(document.body, n => { const s = said.get(n); if (s && n.data === s.now) n.data = s.was; said.delete(n); });
    $('#q').placeholder = study ? 'Title, author or topic' : 'Title, author or topic (press Enter to search open-access web)';
    $('#topic').placeholder = study ? 'Type any science topic' : 'Type any science topic (e.g. buffer solutions, refraction, mitosis)';
  }

  /* ---------- covers and the timer dial ---------- */
  let dressing = 0;
  const CARD = { waves: ['Waves', 'Physics'], stars: ['Planets', 'Physics'], leaves: ['Plants', 'Biology'], tiles: ['Molecules', 'Chemistry'] };
  function dressAll() {
    if (!isStudy()) return;
    $$('.sheet').forEach(n => Covers.dress(n, n.querySelector('b').textContent, n.querySelector('span').textContent.split('.')[0]));
    $$('#picks button').forEach(n => Covers.dress(n, n.textContent, ''));
    const books = new Map(combinedBooks().map(b => [b.t + b.by, b]));
    $$('.spine').forEach(n => { const b = books.get(n.querySelector('span').textContent + n.querySelector('small').textContent); if (b) Covers.dress(n, b.t, b.s, b.topic || ''); });
    if (book) Covers.dress($('#reading'), book.t, book.s, book.topic || '');
    Covers.dress($('.lessonhead'), $('#lessonTitle').textContent, $('#lessonAbout').textContent.split(' ')[0].replace(/\W/g, ''));
    $$('#cards button').forEach(n => Covers.dress(n, ...CARD[n.dataset.card] || CARD.waves));
    Covers.dress($('.namecard'), ...CARD[ME.card] || CARD.waves);
  }
  function dial() { const [m, s] = $('#clock').textContent.split(':').map(Number), min = m + (s || 0) / 60; $('.timer').style.setProperty('--turn', Math.min(1, min / (min > 60 ? 120 : 60)) || 0); }
  $('#cards').addEventListener('click', () => dressAll());
  $('#gateArt').replaceChildren(...[['How cells divide', 'Biology'], ['Refraction', 'Physics'], ['Organic chemistry', 'Chemistry'], ['Forces and motion', 'Physics'], ['Titration', 'Chemistry'], ['Food chains', 'Biology'], ['Atoms', 'Chemistry'], ['DNA', 'Biology'], ['Relativity', 'Physics'], ['Microbes', 'Biology'], ['Sound waves', 'Physics'], ['Electrolysis', 'Chemistry']].map(c => Covers.dress(el('i'), ...c)));

  /* ---------- drawings that carry information get a clean version ---------- */
  const sharp = () => 1 / Math.min(2, devicePixelRatio || 1);
  function redraw(id, draw, crisp = true) {                 // same canvas, second drawing
    const s = stages.find(s => s.cv.id === id); if (!s) return;
    const d0 = s.draw, k0 = s.scale;
    s.scale = b => isStudy() && crisp ? sharp() : typeof k0 === 'function' ? k0(b) : k0;
    s.draw = (g, t, w, h, dt, k) => {
      if (!isStudy()) return d0(g, t, w, h, dt, k);
      if (!crisp) return draw(g, t, w, h);
      g.save(); g.scale(1 / k, 1 / k); draw(g, t, w * k, h * k); g.restore();
    };
  }
  const INK = '#14171f', RULE = '#d5d9e0', MUTE = '#5a6170';
  redraw('curve', (g, t, w, h) => {
    const L = 30, B = 22, T = 10, X = v => L + v / 50 * (w - L - 8), Y = p => T + (1 - p / 14) * (h - T - B);
    g.font = '12px "Schibsted Grotesk",sans-serif'; g.fillStyle = MUTE; g.strokeStyle = RULE; g.lineWidth = 1; g.textBaseline = 'middle';
    [0, 7, 14].forEach(p => { g.beginPath(); g.moveTo(L, Y(p)); g.lineTo(w - 8, Y(p)); g.stroke(); g.textAlign = 'right'; g.fillText(p, L - 8, Y(p)); });
    g.textBaseline = 'alphabetic'; [0, 25, 50].forEach(v => { g.textAlign = v ? v === 50 ? 'right' : 'center' : 'left'; g.fillText(v, X(v), h - 5); });
    const path = to => { g.beginPath(); for (let v = 0; v <= to; v += .1) g.lineTo(X(v), Y(pH(v))); g.stroke(); };
    g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = '#b3bac6'; path(50); g.lineWidth = 3; g.strokeStyle = INK; path(ml);
    g.beginPath(); g.arc(X(ml), Y(pH(ml)), 6, 0, 7); g.fillStyle = '#ffd02e'; g.fill(); g.lineWidth = 2; g.stroke();
  });
  redraw('burette', (g, t, w, h) => {
    const x = w / 2, base = h - 26, col = inkNow()[1], top = 14, len = h * .46, f = (t * 1.1) % 1;
    g.lineWidth = 2; g.strokeStyle = '#8b93a1'; g.beginPath(); g.moveTo(x + 86, 10); g.lineTo(x + 86, base); g.moveTo(x + 40, base); g.lineTo(x + 116, base); g.moveTo(x + 9, 42); g.lineTo(x + 86, 42); g.stroke();
    g.fillStyle = '#a9cdf0'; const lv = top + ml / 50 * len; g.fillRect(x - 9, lv, 18, top + len - lv);
    g.strokeStyle = INK; g.strokeRect(x - 9, top - 6, 18, len + 6); g.lineWidth = 1; for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(x + 9, top + i * len / 10); g.lineTo(x + (i % 5 ? 4 : 0), top + i * len / 10); g.stroke(); }
    g.font = '12px "Schibsted Grotesk",sans-serif'; g.fillStyle = MUTE; g.textAlign = 'right'; g.textBaseline = 'middle'; [0, 25, 50].forEach(v => g.fillText(v, x - 16, top + v / 50 * len));
    const tip = top + len; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 9, tip); g.lineTo(x - 2, tip + 14); g.lineTo(x - 2, tip + 24); g.moveTo(x + 9, tip); g.lineTo(x + 2, tip + 14); g.lineTo(x + 2, tip + 24); g.stroke(); g.fillStyle = INK; g.fillRect(x - 13, tip + 5, 26, 4);
    const nk = base - h * .33; if (ml < 50) { g.fillStyle = '#6fa8e0'; g.beginPath(); g.arc(x, tip + 28 + f * (nk - tip - 20), 2.6, 0, 7); g.fill(); }
    const flask = () => { g.beginPath(); g.moveTo(x - 13, nk); g.lineTo(x - 13, nk + 24); g.lineTo(x - 56, base - 9); g.quadraticCurveTo(x - 59, base, x - 49, base); g.lineTo(x + 49, base); g.quadraticCurveTo(x + 59, base, x + 56, base - 9); g.lineTo(x + 13, nk + 24); g.lineTo(x + 13, nk); };
    g.save(); flask(); g.clip(); g.fillStyle = '#fff'; g.fillRect(x - 70, nk, 140, h); g.fillStyle = col; g.fillRect(x - 70, base - h * .15 - ml * .35, 140, h); g.restore(); flask(); g.stroke(); g.beginPath(); g.moveTo(x - 18, nk); g.lineTo(x + 18, nk); g.stroke();
  });
  const HEAT = ['#e8ebf0', '#bcd0ff', '#7fa3ff', '#3767ec', '#152f86'];
  redraw('garden', (g, t, w, h) => {                          // same grid as the garden, so pointing at a day still works
    const cols = Math.min(20, w / 13 | 0);
    for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) { const ago = DAYS - 1 - ((20 - cols + c) * 7 + r); if (ago < 0) continue; R(g, c * 13, r * 13, 12, 12, plotHover === ago ? '#ffd02e' : HEAT[stageOf(minutesOn(ago))]); }
  }, false);

  /* experiment previews: PhET's own pictures, fetched only when this look is used */
  const shot = (id, px) => `url("https://phet.colorado.edu/sims/html/${id}/latest/${id}-${px}.png")`;
  function previews() { $$('.jar').forEach(j => j.style.setProperty('--shot', shot(j.dataset.id, 128))); const s = $('#stage'); if (s.dataset.sim) s.style.setProperty('--shot', shot(s.dataset.sim, 600)); }
  new MutationObserver(() => isStudy() && previews()).observe($('#stage'), { attributes: true, attributeFilter: ['data-sim'] });

  $('#stage').addEventListener('click', e => { if (isStudy() && $('#simFrame').hidden && !e.target.closest('button')) $('#simGo').click(); });

  /* ---------- home: what the town becomes in the study look ---------- */
  function home() {
    if (!isStudy() || view !== 'town') return;
    const h = new Date().getHours(), sheets = userSheets.slice(0, 4), first = sheets[0], pct = first ? first.done || 25 : 0;
    $('#homeHi').textContent = `Good ${h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}, ${ME.name}`;
    const read = s => openLesson(s.t, ME.level), bar = p => { const i = el('i'); i.style.width = p + '%'; return el('span', { className: 'bar' }, i); };
    Covers.dress($('#homeHero'), first ? first.t : PICKS[ME.level][0], first ? first.s : '');
    const tile = (t, sub, go, more = '') => Covers.dress(el('button', { type: 'button', className: 'cover', onclick: go }, el('b', { textContent: t }), more), t, sub);
    $('#homeNow').replaceChildren(...first ? [
      el('h2', { textContent: first.t }), bar(pct), el('p', { textContent: `${first.s}, ${pct}% done` }),
      el('button', { className: 'btn big', type: 'button', textContent: pct >= 100 ? 'Review lesson' : 'Continue lesson', onclick: () => read(first) })
    ] : [
      el('h2', { textContent: PICKS[ME.level][0] }), el('p', { textContent: 'A good first lesson. About 5 minutes to read.' }),
      el('button', { className: 'btn big', type: 'button', textContent: 'Start lesson', onclick: () => openLesson(PICKS[ME.level][0], ME.level) })
    ]);
    const days = [6, 5, 4, 3, 2, 1, 0].map(a => { const d = new Date(); d.setDate(d.getDate() - a); return [d.toLocaleDateString('en-US', { weekday: 'short' }), minutesOn(a)]; }), most = Math.max(30, ...days.map(d => d[1]));
    $('#homeTotal').textContent = dur(days.reduce((s, d) => s + d[1], 0));
    $('#homeWeek').replaceChildren(...days.map(([d, m], i) => { const b = el('i'); b.style.height = Math.max(3, m / most * 100) + '%'; return el('div', { className: i === 6 ? 'today' : '', title: `${d}: ${dur(m)}` }, el('span', { className: 'col' }, b), el('small', { textContent: d })); }));
    const rest = sheets.slice(1), fill = PICKS[ME.level].filter(t => !sheets.some(s => s.t.toLowerCase().includes(t.toLowerCase())) && (first || t !== PICKS[ME.level][0])).slice(0, 3 - rest.length);
    $('#homeRecent').textContent = rest.length ? 'Pick up again' : 'Try one of these';
    $('#homeSheets').replaceChildren(...rest.map(s => tile(s.t, s.s, () => read(s), bar(s.done || 25))), ...fill.map(t => tile(t, '', () => openLesson(t, ME.level))));
    const on = friendsList.filter(f => f.online);
    $('#homeGroup').replaceChildren(el('b', { textContent: camp.name }), el('span', { textContent: `${camp.n} of ${camp.max} members` }));
    $('#homeFriends').textContent = on.length ? `${on.map(f => f.name).join(', ')} ${on.length > 1 ? 'are' : 'is'} online` : 'No friends online right now';
  }
  $('#homeAsk').onsubmit = async e => { e.preventDefault(); const i = $('#homeTopic'), b = $('#homeAsk button'), t = i.value.trim(); if (!t) return i.focus(); b.disabled = true; b.textContent = 'Writing your lesson'; await openLesson(t, ME.level); b.disabled = false; b.textContent = 'Teach me'; i.value = ''; };
  /* re-draw home whenever the app refreshes the data behind it */
  const after = fn => function (...a) { const r = fn.apply(this, a); home(); return r; };
  renderDesk = after(renderDesk); renderFriends = after(renderFriends); renderCamps = after(renderCamps); updateGardenSummary = after(updateGardenSummary); show = after(show);
  addEventListener('hashchange', () => { root.classList.remove('repainting'); home(); });

  /* ---------- the swap ---------- */
  function apply(skin) {
    root.dataset.skin = skin; $('#cssTown').media = skin === 'town' ? 'all' : 'not all'; $('#cssStudy').media = skin === 'study' ? 'all' : 'not all';
    $('meta[name=theme-color]').content = skin === 'study' ? '#ffffff' : '#3d2f52';
    wording(skin === 'study'); if (skin === 'study') { previews(); dressAll(); dial(); }
    const to = skin === 'study' ? 'Town view' : 'Study view'; $('#swap').textContent = to; $('#swap').setAttribute('aria-label', `Switch to ${to.toLowerCase()}`);
    try { localStorage.setItem('tll-skin', skin); } catch {}
    home();
  }
  /* remember what the reader was looking at: page heights differ between the looks */
  function anchor() {
    if (scrollY < 40) return () => scrollTo(0, 0);
    const list = $$('.room:not([hidden]) :is(h1,h2,h3,p,.q,.sheet,.quiz,.camp,.jar,.spine,.bench,#garden,.clip,.friends li)').filter(n => n.offsetParent), n = list.find(n => n.getBoundingClientRect().top > 60);
    if (!n) return () => {}; const y = n.getBoundingClientRect().top; return () => scrollBy(0, n.getBoundingClientRect().top - y);
  }
  /* your character, pushing a paint roller as tall as the screen */
  function drawRunner(dir, paint) {
    const dark = mix(paint, P.ink, .3), light = mix(paint, '#ffffff', .45);
    return (g, t, w, h) => {
      g.save(); if (dir < 0) { g.translate(w, 0); g.scale(-1, 1); }
      for (let y = 0; y < h; y += 3) { const n = 3 + hash(y * 1.7) * 13 * (.7 + .3 * Math.sin(t * 9 + y)); R(g, 42 - n, y, n, 3, y % 2 ? paint : dark); }
      for (let i = 0; i < 26; i++) { const f = (t * 1.6 + hash(i)) % 1; R(g, 34 - f * 30, hash(i * 7) * h + f * f * 26, f < .5 ? 3 : 2, f < .5 ? 3 : 2, i % 3 ? paint : light); }
      R(g, 41, 0, 14, h, P.ink); R(g, 42, 0, 12, h, paint); R(g, 51, 0, 3, h, light); R(g, 42, 0, 3, h, dark);
      for (let y = -(t * 90 % 14); y < h; y += 14) R(g, 42, y, 12, 1, dark);
      const foot = Math.round(h * .78); R(g, 26, foot - 13, 16, 4, P.ink); R(g, 27, foot - 12, 15, 2, P.woodL);
      drawPerson(g, ME.look, 19, foot, 1, [1, 0, 2, 0][(t * 13 | 0) % 4]); g.restore();
    };
  }
  let busy = false;
  async function swap() {
    if (busy) return; const next = isStudy() ? 'town' : 'study', keep = anchor(), change = () => { apply(next); keep(); };
    if (RM || !document.startViewTransition) { root.classList.add('repainting'); return change(); }
    busy = true; root.classList.add('repainting');              // stays on until the next room, so its door animation doesn't replay
    const dir = next === 'study' ? 1 : -1, cv = el('canvas', { id: 'runner' }), W = innerWidth, time = { duration: Math.min(1700, 1000 + W * .4), easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' };
    cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); stage(cv, drawRunner(dir, dir > 0 ? '#ffd25a' : P.teal), 4);
    try {
      const vt = document.startViewTransition(change); await vt.ready;
      const from = dir > 0 ? -240 : W, to = dir > 0 ? W : -240, seam = 192, cut = x => dir > 0 ? `inset(0 ${W - x - seam}px 0 0)` : `inset(0 0 0 ${x + 240 - seam}px)`;
      root.animate({ clipPath: [cut(from), cut(to)] }, { ...time, pseudoElement: '::view-transition-new(root)' });
      root.animate({ transform: [`translateX(${from}px)`, `translateX(${to}px)`] }, { ...time, pseudoElement: '::view-transition-group(runner)' });
      await vt.finished;
    } catch { if (root.dataset.skin !== next) change(); } finally { cv.remove(); busy = false; }
  }
  $('#swap').onclick = swap;
  apply(root.dataset.skin === 'study' ? 'study' : 'town');
  return { swap, apply };
})();
