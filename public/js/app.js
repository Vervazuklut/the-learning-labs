/* Full-stack Pixel Town controller: Auth, AI Classroom + Practice Packs, Embedded PhET Lab, Open-Access Library, Live Campfire & Friends. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', b === on));
let gateStep = 0, packOpen = false, authMode = 'signup';
let currentUser = null;
let currentLesson = null;
let userSheets = [];
let userQuizzes = [];
let allBooks = [...BOOKS];
let externalBooks = [];
let liveCamps = [...CAMPS];
let friendsList = [];
let campSSE = null;
let saveProfileTimer = null;
let toastTimer = null;

const gateX = w => gateStep ? 190 : w > 300 ? 232 - w * .5 : 226;

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
}

function saveLocal() {
  try { localStorage.setItem('tll-town', JSON.stringify(ME)); } catch {}
}

function syncProfileToServer(immediate = false) {
  saveLocal();
  if (!currentUser) return;
  const run = () => {
    API.updateMe({
      name: ME.name,
      title: ME.title,
      level: ME.level,
      card: ME.card,
      look: ME.look,
      labSteps: ME.labSteps || {},
      bookmarks: ME.bookmarks || []
    }).then(r => {
      if (r.user) applyUserStats(r.user);
    }).catch(() => {});
  };
  clearTimeout(saveProfileTimer);
  if (immediate) run();
  else saveProfileTimer = setTimeout(run, 350);
}

function applyUser(u) {
  currentUser = u;
  if (!u) return;
  ME.name = u.name || 'Newcomer';
  ME.title = u.title || 'Night owl';
  ME.level = LEVELS[u.level] ? u.level : 'igcse';
  ME.card = CARDS[u.card] ? u.card : 'waves';
  ME.look = Object.assign({ ...LOOK0 }, u.look || {});
  ME.labSteps = u.labSteps || {};
  ME.bookmarks = u.bookmarks || [];
  ME.friendCode = u.friendCode || 'TLL-0000';
  home = homeSprite(ME.look);
  saveLocal();
  applyUserStats(u);
  $('#ptitle').value = ME.title;
  const fc = $('#myFriendCode');
  if (fc) fc.textContent = ME.friendCode;
  $$('#cards button').forEach(b => b.setAttribute('aria-pressed', b.dataset.card === ME.card));
  drawEditors();
  leveled();
  names();
}

function applyUserStats(u) {
  if (!u || !u.stats) return;
  $('#week').textContent = dur(u.stats.weekMinutes || 0);
  $('#streak').textContent = u.stats.streak || 0;
  $('#quizCount').textContent = u.stats.quizCount || 0;
}

/* ---------- navigation: #town, #classroom, #lesson, #lab, #library, #campfire, #profile ---------- */
const NAV = [['town', 'Town'], ['classroom', 'Classroom'], ['lab', 'Lab'], ['library', 'Library'], ['campfire', 'Campfire'], ['profile', 'You']];
$('#dock').append(...NAV.map(([id, n]) => { const a = el('a', { href: '#' + id }, mk(16, 16, ICONS[id]), n); a.dataset.id = id; return a; }));
function go(id) { location.hash = id; }
function show() {
  const raw = location.hash.slice(1);
  const ids = [...NAV.map(n => n[0]), 'lesson'];
  if (!currentUser && raw && raw !== 'gate') {
    view = 'gate';
  } else {
    view = ids.includes(raw) ? raw : (currentUser ? 'town' : 'gate');
  }
  document.body.dataset.view = view;
  document.body.dataset.step = gateStep;
  $$('.room').forEach(r => r.hidden = r.id !== view);
  $$('#dock a').forEach(a => a.dataset.id === (view === 'lesson' ? 'classroom' : view) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  Object.keys(keys).forEach(k => keys[k] = 0);
  me.goal = me.enter = null;
  const p = PLACES.find(p => p.id === lastRoom);
  if (view === 'town' && p) { me.x = p.door; me.y = 0; cam.x = p.door - innerWidth / S / 2; }
  if (view !== 'town') lastRoom = view === 'lesson' ? 'classroom' : view;
  if (view === 'lesson' && !currentLesson) openLesson(LESSONS[ME.level].title || 'Titration', ME.level);
  if (view === 'campfire') { refreshCamps(); refreshGarden(); refreshFriends(); }
  if (view === 'classroom') refreshDesk();
  if (view === 'profile' && currentUser) API.me().then(r => { if (r.user) applyUserStats(r.user); }).catch(() => {});
  scrollTo(0, 0);
}
let lastRoom = null;
addEventListener('hashchange', show);

/* ---------- town ---------- */
stage($('#world'), drawTown, b => b.width < 640 ? 2 : Math.max(2, Math.floor(b.height / 225)));
$('#world').onclick = townClick;
$('#sky').onclick = e => { const o = Object.keys(SKIES); time = o[(o.indexOf(time) + 1) % 3]; e.target.textContent = 'Sky: ' + { day: 'day', gold: 'sunset', night: 'night' }[time]; };
$$('#pad button').forEach(b => { b.onpointerdown = () => { me.goal = null; keys[b.dataset.k] = 1; }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { keys[b.dataset.k] = 0; }; });

/* ---------- character editor, used at sign-up and in your house ---------- */
function drawEditors() {
  const L = ME.look, pic = (k, v, body) => { const b = el('button', { type: 'button', className: 'pic' + (body ? ' body' : ''), title: v }, el('img', { alt: '', src: person({ ...L, [k]: v }).toDataURL() })); b.setAttribute('aria-label', v); return b; };
  const sw = (c, i, n) => { const b = el('button', { type: 'button' }); b.style.setProperty('--c', c); b.setAttribute('aria-label', `${n} ${i + 1}`); return b; };
  const rows = [
    ['Skin', 'skin', SKINS.map((c, i) => [i, sw(c, i, 'Skin')])],
    ['Hair', 'style', Object.keys(HAIR_STYLES).map(v => [v, pic('style', v)])],
    ['Hair color', 'hair', HAIRS.map((c, i) => [i, sw(c, i, 'Hair color')])],
    ['Outfit', 'wear', WEAR.map(v => [v, pic('wear', v, 1)])],
    ['Outfit color', 'top', TOPS.map((c, i) => [i, sw(c, i, 'Outfit color')])],
    ['On your head', 'extra', Object.keys(EXTRAS).map(v => [v, pic('extra', v)])]
  ];
  $$('.editor').forEach((ed, n) => ed.replaceChildren(...rows.map(([label, k, opts]) => el('fieldset', {}, el('legend', { textContent: label }), el('div', { className: 'opts' }, ...opts.map(([v, b]) => { b = n ? b : b.cloneNode(true); b.dataset.key = k + v; b.setAttribute('aria-pressed', L[k] === v); b.onclick = () => { L[k] = v; changed(`[data-key="${k + v}"]`, ed); }; return b; }))))));
}
function changed(focus, ed) { home = homeSprite(ME.look); drawEditors(); names(); syncProfileToServer(); if (focus && ed) ed.querySelector(focus)?.focus(); }
function names() {
  $('#cardName').textContent = ME.name;
  $('#cardTitle').textContent = `${ME.title}, ${LEVELS[ME.level].name}`;
  ['#newname', '#pname'].forEach(s => { if (document.activeElement !== $(s)) $(s).value = ME.name; });
}
['#newname', '#pname'].forEach(s => $(s).oninput = e => { ME.name = e.target.value.trim() || 'Newcomer'; names(); syncProfileToServer(); });
$$('[data-shuffle]').forEach(b => b.onclick = () => { ME.look = lookFor(Math.random() * 999 | 0); changed(); });
stage($('#mirror1'), sceneMirror, b => Math.max(4, Math.floor(Math.min(b.height / 42, b.width / 24))));

/* ---------- auth gate (real signup, login, guest) ---------- */
function setAuthError(msg) {
  const box = $('#authErr');
  if (!msg) { box.hidden = true; box.textContent = ''; return; }
  box.textContent = msg;
  box.hidden = false;
}

function updateAuthUI() {
  const isLogin = authMode === 'login';
  $('#authTitle').textContent = isLogin ? 'Welcome back to town' : 'Move into town';
  $('#authSub').textContent = isLogin
    ? 'Sign in with your email and password to pick up your sheets, garden, and friends.'
    : 'A small place to learn physics, chemistry and biology, on your own or around the fire with friends.';
  $('#authSubmit').textContent = isLogin ? 'Sign in' : 'Create account';
  $('#pass').autocomplete = isLogin ? 'current-password' : 'new-password';
  $('#toggleAuth').textContent = isLogin ? 'New here? Create an account' : 'I already live here';
  setAuthError('');
}

$('#toggleAuth').onclick = () => {
  authMode = authMode === 'signup' ? 'login' : 'signup';
  updateAuthUI();
};

$('#account').onsubmit = async e => {
  e.preventDefault();
  setAuthError('');
  const email = $('#email').value.trim();
  const password = $('#pass').value;
  const btn = $('#authSubmit');
  btn.disabled = true;
  try {
    if (authMode === 'login') {
      const res = await API.login({ email, password });
      applyUser(res.user);
      await hydrateAppData();
      go('town');
      toast(`Welcome back, ${ME.name}!`);
    } else {
      const res = await API.signup({ email, password, name: ME.name, level: ME.level, look: ME.look });
      applyUser(res.user);
      gateStep = 1;
      document.body.dataset.step = 1;
      $('#account').hidden = true;
      $('#maker').hidden = false;
      scrollTo(0, 0);
    }
  } catch (err) {
    setAuthError(err.message || 'Could not sign in.');
  } finally {
    btn.disabled = false;
  }
};

$('#guestBtn').onclick = async () => {
  setAuthError('');
  const btn = $('#guestBtn');
  btn.disabled = true;
  try {
    const res = await API.guest({ name: 'Newcomer', level: ME.level, look: ME.look });
    applyUser(res.user);
    gateStep = 1;
    document.body.dataset.step = 1;
    $('#account').hidden = true;
    $('#maker').hidden = false;
    scrollTo(0, 0);
  } catch (err) {
    setAuthError(err.message || 'Could not start guest visit.');
  } finally {
    btn.disabled = false;
  }
};

$('#enter').onclick = async () => {
  ME.name = $('#newname').value.trim() || 'Newcomer';
  syncProfileToServer(true);
  await hydrateAppData();
  me.x = 122;
  lastRoom = null;
  gateStep = 0;
  $('#account').hidden = false;
  $('#maker').hidden = true;
  go('town');
  toast(`Welcome to town, ${ME.name}!`);
};

$('#signOutBtn').onclick = async () => {
  try { await API.logout(); } catch {}
  currentUser = null;
  userSheets = [];
  userQuizzes = [];
  window.STUDY_LOGS = {};
  if (campSSE) { campSSE.close(); campSSE = null; }
  authMode = 'login';
  updateAuthUI();
  gateStep = 0;
  $('#account').hidden = false;
  $('#maker').hidden = true;
  location.hash = '';
  show();
  toast('Signed out.');
};

/* ---------- classroom + AI lesson + practice pack ---------- */
stage($('#classScene'), sceneClass, b => b.width < 640 ? 2 : 3);

async function openLesson(topicText, levelOverride) {
  const lv = levelOverride || ME.level;
  const w = $('#writing');
  const teachBtn = $('#teachBtn');
  if (w) {
    w.className = 'writing';
    w.textContent = `Writing your ${LEVELS[lv].name} page on ${topicText.toLowerCase()}`;
  }
  if (teachBtn) teachBtn.disabled = true;
  try {
    const res = await API.teach(topicText, lv);
    currentLesson = res.lesson;
    renderLesson(res.lesson, res.provider, res.cached);
    if (res.warning) toast(res.warning);
    await refreshDesk();
    if (view !== 'lesson') go('lesson');
  } catch (err) {
    toast(err.message || 'Could not load lesson.');
  } finally {
    if (w) { w.className = ''; w.textContent = 'Or pick one from the board:'; }
    if (teachBtn) teachBtn.disabled = false;
  }
}

$('#ask').onsubmit = e => {
  e.preventDefault();
  const t = $('#topic').value.trim();
  t ? openLesson(t, ME.level) : $('#topic').focus();
};

/* ---------- level picker (onboarding & profile settings only) ---------- */
$$('.levels').forEach(box => box.append(...Object.keys(LEVELS).map(k => {
  const b = el('button', {
    type: 'button',
    onclick: () => {
      ME.level = k;
      syncProfileToServer();
      leveled();
    }
  }, el('b', { textContent: LEVELS[k].name }), el('span', { textContent: LEVELS[k].hint }));
  b.dataset.k = k;
  return b;
})));

async function refreshDesk() {
  try {
    const data = await API.getDesk();
    userSheets = data.sheets || [];
    userQuizzes = data.quizzes || [];
  } catch {
    userSheets = [];
    userQuizzes = [];
  }
  renderDesk();
}

function renderDesk() {
  const sheetsToShow = userSheets.length ? userSheets : SHEETS[ME.level].map(s => ({ ...s, level: ME.level }));
  const quizzesToShow = userQuizzes.length
    ? userQuizzes.map(q => ({ title: q.title, subject: `${q.subject}${q.kind === 'pack' ? ' · Pack' : ''}`, score: q.score, total: q.total, topic: q.title, level: q.level }))
    : QUIZZES[ME.level].map(q => ({ title: q[0], subject: q[1], score: q[2], total: q[3], topic: q[0], level: ME.level }));

  $('#sheets').replaceChildren(...sheetsToShow.map(s => {
    const c = el('canvas'), bar = el('i');
    bar.style.width = (s.done || 25) + '%';
    const artKey = DOODLES[s.art] ? s.art : 'flask';
    stage(c, (g, t, w, h) => DOODLES[artKey](g, w, h), 3);
    return el('button', {
      className: 'sheet',
      type: 'button',
      onclick: () => openLesson(s.t, ME.level)
    }, c, el('div', {}, el('b', { textContent: s.t }), el('span', { textContent: `${s.s}. ${s.when || 'Today'}` }), el('span', { className: 'bar', title: `${s.done || 25}% read` }, bar)));
  }));

  $('#quizzes').replaceChildren(...quizzesToShow.map(q => el('button', {
    className: 'quiz',
    type: 'button',
    onclick: () => openLesson(q.topic, ME.level)
  }, el('div', {}, el('b', { textContent: q.title }), el('span', { textContent: q.subject })), el('em', { textContent: `${q.score}/${q.total}` }))));

  const first = sheetsToShow[0];
  if (first) {
    $('#resume b').textContent = first.t;
    $('#resume .bar i').style.width = (first.done || 25) + '%';
    $('#resume').onclick = e => { e.preventDefault(); openLesson(first.t, ME.level); };
  }
}

function leveled() {
  $$('.levels button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === ME.level));
  $('#picks').replaceChildren(...PICKS[ME.level].map(t => el('button', {
    type: 'button',
    textContent: t,
    onclick: () => { $('#topic').value = t; openLesson(t, ME.level); }
  })));
  renderDesk();
  names();
  openBook(book);
}

/* ---------- explanation page & interactive questions ---------- */
stage($('#burette'), sceneBurette, 3);
stage($('#curve'), sceneCurve, 3);
const narrow = matchMedia('(max-width: 760px)');
function placeBench() {
  if (!currentLesson || !currentLesson.hasBench) return;
  const slot = $('#benchslot');
  if (narrow.matches && slot) slot.append($('#bench'));
  else $('#lessonSpread').append($('#bench'));
}
narrow.addEventListener('change', placeBench);

function tap() {
  const dp = currentLesson ? (currentLesson.dp ?? 2) : 2;
  const showCurve = currentLesson ? !!currentLesson.curve : false;
  $('#mlOut').textContent = ml.toFixed(dp);
  $('#phOut').replaceChildren(showCurve ? 'pH ' : '', el('b', { textContent: showCurve ? pH(ml).toFixed(2) : inkNow()[0] }));
}
$('#ml').oninput = e => { ml = +e.target.value; tap(); };

function buildQuestionCard(q, n, onScoreChange) {
  const marks = m => `${m} mark${m > 1 ? 's' : ''}`;
  const state = { earned: 0, max: q.marks || 1, answered: false };
  const head = el('div', { className: 'qtop' }, el('b', { textContent: n + 1 }), el('span', { textContent: `[${marks(state.max)}]` }));
  const text = el('p', { innerHTML: q.q });

  if (q.opts) {
    const why = el('p', { className: 'why', hidden: true, textContent: q.why });
    const bs = q.opts.map((a, i) => el('button', {
      type: 'button',
      textContent: a,
      onclick: e => {
        if (i === q.ok) {
          e.target.className = 'yes';
          why.hidden = false;
          bs.forEach(b => b.disabled = true);
          if (!state.answered) {
            state.earned = state.max;
            state.answered = true;
            onScoreChange && onScoreChange();
          }
        } else {
          e.target.className = 'no';
          e.target.disabled = true;
          if (!state.answered) {
            state.earned = 0;
            state.answered = true;
            onScoreChange && onScoreChange();
          }
        }
      }
    }));
    const card = el('div', { className: 'q' }, head, text, el('div', { className: 'opt' }, ...bs), why);
    card._qState = state;
    return card;
  }

  const area = el('textarea', { rows: Math.min(5, (q.marks || 2) + 1), placeholder: 'Write your answer' });
  const score = el('p', { className: 'why' });
  const list = el('div', { className: 'scheme', hidden: true });
  area.setAttribute('aria-label', `Your answer to question ${n + 1}`);
  const count = () => {
    const checked = list.querySelectorAll('input:checked').length;
    state.earned = Math.min(state.max, checked);
    state.answered = true;
    score.textContent = `You gave yourself ${state.earned} of ${marks(state.max)}.`;
    onScoreChange && onScoreChange();
  };
  list.append(
    el('b', { textContent: 'Tick each point you made' }),
    ...q.scheme.map(p => el('label', {}, el('input', { type: 'checkbox', onchange: count }), el('span', { innerHTML: p }))),
    score
  );
  count();
  state.answered = false;
  const card = el('div', { className: 'q' }, head, text, area, el('button', {
    className: 'btn plain',
    type: 'button',
    textContent: 'Show the mark scheme',
    onclick: e => { list.hidden = false; state.answered = true; e.target.remove(); onScoreChange && onScoreChange(); }
  }), list);
  card._qState = state;
  return card;
}

function renderLesson(L, provider, cached) {
  activeInk = L.ink || 'thymol';
  $('#lessonTitle').textContent = L.title;
  $('#lessonAbout').textContent = L.about;
  const lvName = LEVELS[L.level || ME.level]?.name || LEVELS[ME.level].name;
  const srcLabel = provider === 'builtin'
    ? 'Built-in sheet'
    : `AI (${provider})${cached ? ' · cached' : ' · fresh'}`;
  $('#lessonSource').textContent = `${lvName} · ${srcLabel}`;

  const hasBench = !!L.hasBench;
  $('#bench').hidden = !hasBench;
  $('#aiBench').hidden = hasBench;
  $('#curveBox').hidden = !L.curve;
  $('#lessonSpread').classList.toggle('solo', false);
  if ($('#bench').parentElement !== $('#lessonSpread')) $('#lessonSpread').append($('#bench'));
  if ($('#aiBench').parentElement !== $('#lessonSpread')) $('#lessonSpread').append($('#aiBench'));
  $('#lessonBody').innerHTML = (L.html || '').replace('{bench}', hasBench ? '<div id="benchslot"></div>' : '');
  if (hasBench) { placeBench(); tap(); }
  else { renderExperimentState(L.experiment || null, L.experiment ? true : false); }

  const totalMarks = (L.qs || []).reduce((s, q) => s + (q.marks || 1), 0);
  $('#qhead').textContent = `Starter exam questions, ${totalMarks} marks`;
  $('#qs').replaceChildren(...(L.qs || []).map((q, idx) => buildQuestionCard(q, idx)));

  const hasPack = Array.isArray(L.packQs) && L.packQs.length >= 4;
  packOpen = hasPack;
  $('#pack').classList.toggle('open', hasPack);
  $('#packText').textContent = hasPack
    ? `${L.packQs.length} extra ${LEVELS[L.level || ME.level].name} questions are unlocked and saved on your desk.`
    : `Eight more ${LEVELS[L.level || ME.level].name} questions get written once you've finished this page.`;
  $('#done').textContent = hasPack ? 'Start practicing' : "I've finished reading";

  if (currentUser && L.key) {
    API.saveProgress(L.key, hasPack ? 100 : 60).catch(() => {});
  }
}

function renderExperimentState(exp, wasCached) {
  const frame = $('#expFrame');
  if (!exp || !exp.html) {
    $('#expTitle').textContent = currentLesson ? `Live lab: ${currentLesson.title}` : 'Live mini-experiment';
    $('#expCap').textContent = 'Click below to build a hands-on interactive model right on your bench.';
    $('#expMeta').textContent = 'On demand';
    $('#expEmpty').hidden = false;
    $('#expStage').hidden = true;
    $('#expTweakForm').hidden = true;
    frame.srcdoc = '';
    return;
  }
  $('#expTitle').textContent = exp.title || 'Live mini-experiment';
  $('#expCap').textContent = exp.caption || 'Drag or click controls to explore how it reacts.';
  $('#expMeta').textContent = exp.provider === 'builtin'
    ? 'Built-in lab'
    : `${exp.provider}${wasCached ? ' · cached' : ' · live'}`;
  $('#expEmpty').hidden = true;
  $('#expStage').hidden = false;
  $('#expTweakForm').hidden = false;
  frame.srcdoc = exp.html;
}

async function runBuildExperiment(tweak = '', force = false) {
  if (!currentLesson || !currentLesson.key) return;
  const buildBtn = $('#buildExpBtn');
  const tweakBtn = $('#expTweakBtn');
  const regenBtn = $('#expRegenBtn');
  if (buildBtn) { buildBtn.disabled = true; buildBtn.textContent = 'Building live lab...'; }
  if (tweakBtn) tweakBtn.disabled = true;
  if (regenBtn) regenBtn.disabled = true;
  $('#expMeta').textContent = tweak ? 'Tweaking...' : 'Building...';
  try {
    const res = await API.generateExperiment(currentLesson.key, tweak, force);
    if (!tweak) currentLesson.experiment = res.experiment;
    renderExperimentState(res.experiment, res.cached);
    if (res.warning) toast(res.warning);
    else toast(tweak ? 'Experiment updated!' : (res.cached ? 'Loaded cached experiment.' : 'Live experiment ready!'));
  } catch (err) {
    toast(err.message || 'Could not build experiment.');
    $('#expMeta').textContent = 'Error';
  } finally {
    if (buildBtn) { buildBtn.disabled = false; buildBtn.textContent = 'Build live experiment'; }
    if (tweakBtn) tweakBtn.disabled = false;
    if (regenBtn) regenBtn.disabled = false;
  }
}

$('#buildExpBtn').onclick = () => runBuildExperiment('', false);
$('#expRegenBtn').onclick = () => runBuildExperiment('', true);
$('#expTweakForm').onsubmit = e => {
  e.preventDefault();
  const val = $('#expTweakIn').value.trim();
  if (!val) return;
  $('#expTweakIn').value = '';
  runBuildExperiment(val, false);
};

$('#handInStarter').onclick = async () => {
  if (!currentLesson) return;
  const cards = $$('#qs .q');
  const score = cards.reduce((s, c) => s + (c._qState?.earned || 0), 0);
  const total = cards.reduce((s, c) => s + (c._qState?.max || 1), 0);
  try {
    const res = await API.submitQuiz({
      lessonKey: currentLesson.key,
      title: currentLesson.title,
      subject: currentLesson.subject,
      score,
      total,
      kind: 'starter'
    });
    if (res.user) applyUserStats(res.user);
    await refreshDesk();
    await refreshGarden();
    toast(`Handed in! ${score}/${total} marks saved to your desk (+3 min to garden).`);
  } catch (err) {
    toast(err.message || 'Sign in to save your quiz score.');
  }
};

stage($('#packArt'), (g, t, w, h) => {
  const x = w / 2 | 0, y = h / 2 | 0;
  for (let i = packOpen ? 3 : 0; i >= 0; i--) box(g, x - 9 + i * 2, y - 11 - i * 3, 18, 22, P.paper, null, P.pageD);
  for (let i = 0; i < 4; i++) R(g, x - 6, y - 7 + i * 4, 11 - i % 2 * 4, 1, P.stoneD);
  if (!packOpen) { R(g, x - 11, y - 1, 22, 3, P.coral); box(g, x - 4, y - 4, 8, 8, P.butter, P.butterL, P.butterD); R(g, x - 1, y - 1, 2, 3, P.ink); }
}, 3);

function openPackModal() {
  if (!currentLesson || !Array.isArray(currentLesson.packQs)) return;
  $('#packTitle').textContent = `${currentLesson.title} — Practice pack`;
  $('#packSub').textContent = `${currentLesson.packQs.length} ${LEVELS[currentLesson.level || ME.level].name} questions`;
  const updateLiveScore = () => {
    const cards = $$('#packQs .q');
    const score = cards.reduce((s, c) => s + (c._qState?.earned || 0), 0);
    const total = cards.reduce((s, c) => s + (c._qState?.max || 1), 0);
    $('#packScoreLive').textContent = `Current marks: ${score} / ${total}`;
  };
  $('#packQs').replaceChildren(...currentLesson.packQs.map((q, i) => buildQuestionCard(q, i, updateLiveScore)));
  updateLiveScore();
  $('#packModal').showModal();
}

$('#done').onclick = async e => {
  if (!currentLesson) return;
  if (packOpen && Array.isArray(currentLesson.packQs) && currentLesson.packQs.length) {
    openPackModal();
    return;
  }
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.textContent = 'Writing 8 questions...';
  $('#packText').textContent = 'Putting together a fresh practice pack for this topic...';
  try {
    const res = await API.generatePack(currentLesson.key);
    currentLesson.packQs = res.packQs;
    packOpen = true;
    $('#pack').classList.add('open');
    $('#packText').textContent = `${res.packQs.length} new questions, ready when you are. They'll stay in this pack on your desk.`;
    btn.textContent = 'Start practicing';
    await refreshDesk();
    toast('Practice pack unlocked!');
  } catch (err) {
    toast(err.message || 'Could not generate practice pack.');
    btn.textContent = "I've finished reading";
  } finally {
    btn.disabled = false;
  }
};

$('#closePack').onclick = () => $('#packModal').close();
$('#submitPack').onclick = async () => {
  if (!currentLesson) return;
  const cards = $$('#packQs .q');
  const score = cards.reduce((s, c) => s + (c._qState?.earned || 0), 0);
  const total = cards.reduce((s, c) => s + (c._qState?.max || 1), 0);
  try {
    const res = await API.submitQuiz({
      lessonKey: currentLesson.key,
      title: currentLesson.title,
      subject: currentLesson.subject,
      score,
      total,
      kind: 'pack'
    });
    if (res.user) applyUserStats(res.user);
    await refreshDesk();
    await refreshGarden();
    $('#packModal').close();
    toast(`Practice pack handed in! ${score}/${total} marks (+8 min to garden).`);
  } catch (err) {
    toast(err.message || 'Could not submit practice pack.');
  }
};

/* ---------- lab (real embedded PhET iframe + checkable clipboard steps) ---------- */
stage($('#stageArt'), sceneStage, b => Math.max(4, Math.floor(b.height / 60)));
$('#jars').append(...SIMS.map(s => {
  const c = el('canvas');
  stage(c, sceneJar(s), 3);
  const b = el('button', { type: 'button', className: 'jar', onclick: () => pickSim(s) }, c, el('span', { textContent: s.name }));
  b.dataset.id = s.id;
  b.dataset.cat = s.cat;
  return b;
}));

function stopSimEmbed() {
  const frame = $('#simFrame');
  frame.hidden = true;
  frame.src = 'about:blank';
  $('#simBar').hidden = true;
  $('#stageArt').hidden = false;
  $('#simGo').textContent = 'Start experiment';
}

function launchSimEmbed() {
  const url = `https://phet.colorado.edu/sims/html/${sim.id}/latest/${sim.id}_en.html`;
  $('#stageArt').hidden = true;
  $('#simBar').hidden = false;
  $('#simBarTitle').textContent = sim.name;
  $('#simPop').href = url;
  const frame = $('#simFrame');
  frame.hidden = false;
  frame.src = url;
  $('#simGo').textContent = 'Restart experiment';
  if (currentUser) API.updateMe({ currentActivity: `Lab: ${sim.name}` }).catch(() => {});
}

function pickSim(s) {
  sim = s;
  stopSimEmbed();
  press($$('.jar'), $(`.jar[data-id="${s.id}"]`));
  $('#stage').dataset.sim = s.id;
  $('#simName').textContent = s.name;
  $('#simDesc').textContent = s.desc;
  $('#simExt').href = `https://phet.colorado.edu/sims/html/${s.id}/latest/${s.id}_en.html`;

  if (!ME.labSteps) ME.labSteps = {};
  const doneArr = ME.labSteps[s.id] || [];
  $('#simSteps').replaceChildren(...s.steps.map((t, i) => {
    const checked = !!doneArr[i];
    const cb = el('input', {
      type: 'checkbox',
      checked,
      onchange: () => {
        if (!ME.labSteps[s.id]) ME.labSteps[s.id] = [];
        ME.labSteps[s.id][i] = cb.checked;
        li.classList.toggle('done', cb.checked);
        syncProfileToServer();
      }
    });
    const li = el('li', { className: checked ? 'done' : '' }, el('label', {}, cb, el('span', { textContent: t })));
    return li;
  }));
}

$('#simGo').onclick = launchSimEmbed;
$('#simStop').onclick = stopSimEmbed;
$('#simFull').onclick = () => {
  const box = $('#stage');
  if (box.requestFullscreen) box.requestFullscreen().catch(() => {});
};

const cats = ['Everything', ...new Set(SIMS.map(s => s.cat))];
$('#labcats').append(...cats.map((c, i) => {
  const b = el('button', {
    type: 'button',
    textContent: c,
    onclick: () => {
      press([...$('#labcats').children], b);
      $$('.jar').forEach(j => j.toggleAttribute('data-off', !!i && j.dataset.cat !== c));
    }
  });
  b.setAttribute('aria-pressed', !i);
  return b;
}));
pickSim(sim);

/* ---------- library (curated OpenStax/Gutenberg/Articles + live web search + reader modal) ---------- */
stage($('#libScene'), sceneLib, 3);
let subject = 'General', topic = null, bookLv = null;
const BOOKLV = { ...LEVELS, uni: { name: 'College', tag: 'Col' } };
const bookSub = b => b.kind ? `Short read, about ${b.mins || 5} minutes` : ['', 'Slim book', 'Medium book', 'Big textbook'][b.size || 2];

function combinedBooks() {
  return [...allBooks, ...externalBooks];
}

function shelves() {
  const q = $('#q').value.trim().toLowerCase();
  const pool = combinedBooks();
  const inS = pool.filter(b => subject === 'General' || b.s === subject);
  const hit = inS.filter(b =>
    (!topic || b.topic === topic) &&
    (!bookLv || b.lv === bookLv) &&
    (!q || (b.t + ' ' + b.by + ' ' + b.topic + ' ' + b.s + ' ' + (b.desc || '')).toLowerCase().includes(q))
  );

  $('#booklevels').replaceChildren(...[null, ...Object.keys(BOOKLV)].map(k => {
    const b = el('button', { type: 'button', onclick: () => { bookLv = k; shelves(); } }, k ? el('i', { textContent: BOOKLV[k].tag }) : '', k ? BOOKLV[k].name : 'All levels');
    b.setAttribute('aria-pressed', bookLv === k);
    return b;
  }));

  $('#topics').replaceChildren(...[null, ...new Set(inS.map(b => b.topic))].slice(0, 14).map(t => {
    const b = el('button', { type: 'button', textContent: t || 'All topics', onclick: () => { topic = t; shelves(); } });
    b.setAttribute('aria-pressed', topic === t);
    return b;
  }));

  const row = (name, list) => list.length ? el('section', { className: 'shelf' }, el('h2', { textContent: name }), el('div', { className: 'planks' }, ...list.map((b, idx) => {
    const i = pool.indexOf(b) >= 0 ? pool.indexOf(b) : idx;
    const subjPalette = SUBJ[b.s] || SUBJ.General;
    const s = el('button', {
      type: 'button',
      className: 'spine' + (b.kind ? ' thin' : ''),
      onclick: () => { openBook(b); press($$('.spine'), s); $('#reading').classList.add('up'); }
    }, el('span', { textContent: b.t }), el('small', { textContent: b.by }), el('i', { textContent: (BOOKLV[b.lv] || BOOKLV.igcse).tag, title: (BOOKLV[b.lv] || BOOKLV.igcse).name }));
    s.style.cssText = `--c:${subjPalette[i % 3]};--w:${b.kind ? 39 : [0, 42, 54, 69][b.size || 2]}px;--h:${b.kind ? 216 : Math.max(192 + (hash(i) * 9 | 0) * 3, Math.min(228, b.t.length * 9 + 54))}px`;
    s.setAttribute('aria-pressed', b === book);
    return el('span', {}, s);
  }))) : '';

  $('#shelves').replaceChildren(
    row('Books', hit.filter(b => !b.kind)),
    row('Articles, for when you only have a minute', hit.filter(b => b.kind)),
    hit.length ? '' : el('p', { className: 'empty', textContent: 'Nothing on the local shelves matches that. Click "Search web" above to search Project Gutenberg, Open Library & Wikipedia!' })
  );
}

function fit(b) {
  const o = Object.keys(BOOKLV), d = o.indexOf(b.lv || 'igcse') - o.indexOf(ME.level), n = (BOOKLV[b.lv] || BOOKLV.igcse).name;
  return d === 0 ? `${n}. That's your level.` : b.lv === 'uni' ? 'College level. Great for looking something up, too heavy to read cover to cover.' : d > 0 ? `${n}. A step up from where you are.` : `${n}. A quick review for you.`;
}

async function openArticleReader(b) {
  $('#readerTitle').textContent = b.t;
  $('#readerMeta').textContent = `${b.by} · ${b.s} · ${bookSub(b)}`;
  $('#readerBody').replaceChildren(el('p', { textContent: 'Fetching article...' }));
  const ext = $('#readerExt');
  if (b.url) { ext.href = b.url; ext.hidden = false; } else { ext.hidden = true; }
  $('#readerModal').showModal();
  try {
    const res = await API.getArticle(b.wikiTitle ? { wiki: b.wikiTitle } : { id: b.id });
    const art = res.article;
    const paras = art.paragraphs || (art.extract ? art.extract.split(/\n+/) : [b.desc || '']);
    $('#readerBody').replaceChildren(...paras.map(p => el('p', { textContent: p })));
    if (art.url) { ext.href = art.url; ext.hidden = false; }
  } catch (err) {
    $('#readerBody').replaceChildren(el('p', { textContent: b.desc || err.message || 'Could not load article.' }));
  }
}

function openBook(b) {
  if (!b) return;
  book = b;
  const c = el('canvas');
  stage(c, sceneCover, 3);
  const isArticle = b.kind === 'article';
  const readBtn = isArticle
    ? el('button', { className: 'btn big', type: 'button', textContent: 'Read article', onclick: () => openArticleReader(b) })
    : el('a', { className: 'btn big', href: b.url || 'https://openstax.org/subjects/science', target: '_blank', rel: 'noopener', textContent: 'Read book' });
  const saved = (ME.bookmarks || []).includes(b.id || b.t);
  const bmBtn = el('button', {
    className: 'btn plain small',
    type: 'button',
    textContent: saved ? 'Saved on your shelf' : 'Bookmark',
    onclick: () => {
      const id = b.id || b.t;
      if (!ME.bookmarks) ME.bookmarks = [];
      const idx = ME.bookmarks.indexOf(id);
      if (idx >= 0) ME.bookmarks.splice(idx, 1); else ME.bookmarks.push(id);
      syncProfileToServer();
      openBook(b);
    }
  });
  $('#reading').replaceChildren(
    c,
    el('h2', { textContent: b.t }),
    el('p', { textContent: b.by }),
    el('p', { textContent: `${b.s}, ${(b.topic || 'science').toLowerCase()}. ${bookSub(b)}.` }),
    b.desc ? el('p', { className: 'booksrc', textContent: b.desc }) : '',
    b.source ? el('p', { className: 'booksrc', textContent: b.source }) : '',
    el('p', { className: 'fit', textContent: fit(b) }),
    readBtn,
    bmBtn,
    el('button', { className: 'link shut', type: 'button', textContent: 'Put it back', onclick: () => $('#reading').classList.remove('up') })
  );
}

$('#closeReader').onclick = () => $('#readerModal').close();
$('#readerDone').onclick = async () => {
  $('#readerModal').close();
  if (currentUser) {
    try {
      const res = await API.logStudy(3, `Read: ${book.t}`);
      window.STUDY_LOGS = res.logs || window.STUDY_LOGS;
      if (res.user) applyUserStats(res.user);
      updateGardenSummary();
      toast('Finished reading! +3 min added to your study garden.');
    } catch {}
  }
};

$('#subjects').append(...Object.keys(SUBJ).map(s => {
  const b = el('button', { type: 'button', textContent: s, onclick: () => { subject = s; topic = null; press([...$('#subjects').children], b); shelves(); } });
  b.style.setProperty('--c', SUBJ[s][0]);
  b.setAttribute('aria-pressed', s === subject);
  return b;
}));

$('#q').oninput = shelves;
$('#libsearch').onsubmit = async e => {
  e.preventDefault();
  const q = $('#q').value.trim();
  if (!q) { externalBooks = []; shelves(); return; }
  const btn = $('#webSearchBtn');
  btn.disabled = true;
  $('#libStatus').textContent = `Searching Project Gutenberg, Open Library & Wikipedia for "${q}"...`;
  try {
    const res = await API.searchLibrary(q, subject);
    externalBooks = res.results || [];
    topic = null;
    bookLv = null;
    shelves();
    $('#libStatus').textContent = externalBooks.length
      ? `Found ${externalBooks.length} open-access titles for "${q}" (added to the shelves below).`
      : `No external matches found for "${q}". Showing local shelf matches.`;
  } catch (err) {
    $('#libStatus').textContent = 'Could not reach external libraries right now; showing curated local shelves.';
  } finally {
    btn.disabled = false;
  }
};

/* ---------- campfire (live multiplayer camps, shared timer, real study garden & friends) ---------- */
stage($('#campScene'), sceneCamp, b => b.width < 640 ? 2 : 3);
let total = 25 * 60, left = total, tick = null, activeSecondsStudied = 0;

const clock = () => {
  $('#clock').textContent = `${String(left / 60 | 0).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  fuel = total ? left / total : 1;
};

function syncTimerFromCamp(c) {
  if (!c || !c.timer) return;
  total = c.timer.totalSec || (c.timer.modeMins || 25) * 60;
  left = c.timer.remainingSec ?? total;
  lit = !!c.timer.running;
  clearInterval(tick);
  tick = null;
  if (lit && left > 0) {
    $('#light').textContent = 'Pause';
    tick = setInterval(onTimerSecond, 1000);
  } else {
    $('#light').textContent = left === 0 ? 'Go again' : (left < total ? 'Keep going' : 'Light the fire');
  }
  clock();
}

async function flushStudiedMinutes(forceMin = false) {
  const mins = Math.floor(activeSecondsStudied / 60);
  const toLog = mins > 0 ? mins : (forceMin && activeSecondsStudied >= 20 ? 1 : 0);
  if (!toLog || !currentUser) return;
  activeSecondsStudied = Math.max(0, activeSecondsStudied - toLog * 60);
  try {
    const res = await API.logStudy(toLog, camp ? `Camp: ${camp.name}` : 'Campfire focus');
    window.STUDY_LOGS = res.logs || window.STUDY_LOGS;
    if (res.user) applyUserStats(res.user);
    updateGardenSummary();
  } catch {}
}

function onTimerSecond() {
  left = Math.max(0, left - 1);
  activeSecondsStudied++;
  clock();
  if (activeSecondsStudied > 0 && activeSecondsStudied % 60 === 0) {
    flushStudiedMinutes(false);
  }
  if (!left) {
    clearInterval(tick);
    tick = null;
    lit = false;
    $('#light').textContent = 'Go again';
    flushStudiedMinutes(true);
    toast('Focus session complete! Your study garden grew.');
  }
}

async function setTimerMode(m) {
  clearInterval(tick);
  tick = null;
  lit = false;
  total = left = m * 60;
  $('#light').textContent = 'Light the fire';
  clock();
  if (currentUser && camp && camp.id) {
    try { await API.campTimer(camp.id, 'set', m); } catch {}
  }
}

$('#modes').append(...[['25 min, 5 off', 25], ['50 min, 10 off', 50], ['Your own', 0]].map(([n, m], i) => {
  const b = el('button', {
    type: 'button',
    textContent: n,
    onclick: () => {
      press([...$('#modes').children], b);
      $('#customRow').hidden = !!m;
      setTimerMode(m || +$('#mins').value);
    }
  });
  b.setAttribute('aria-pressed', !i);
  return b;
}));

$('#mins').oninput = e => { $('#minsOut').textContent = e.target.value; setTimerMode(+e.target.value); };

$('#light').onclick = async () => {
  if (tick) {
    clearInterval(tick);
    tick = null;
    lit = false;
    $('#light').textContent = 'Keep going';
    flushStudiedMinutes(true);
    if (currentUser && camp && camp.id) {
      try { await API.campTimer(camp.id, 'pause'); } catch {}
    }
    return;
  }
  if (!left) left = total;
  lit = true;
  $('#light').textContent = 'Pause';
  tick = setInterval(onTimerSecond, 1000);
  if (currentUser && camp && camp.id) {
    try { await API.campTimer(camp.id, 'start'); } catch {}
  }
};

$('#resetFire').onclick = async () => {
  flushStudiedMinutes(true);
  clearInterval(tick);
  tick = null;
  lit = false;
  left = total;
  $('#light').textContent = 'Light the fire';
  clock();
  if (currentUser && camp && camp.id) {
    try { await API.campTimer(camp.id, 'reset'); } catch {}
  }
};

function renderCamps() {
  if (!liveCamps.length) return;
  const active = liveCamps.find(c => c.isMember) || liveCamps.find(c => camp && c.id === camp.id) || liveCamps[0];
  camp = active;
  $('#campName').textContent = `${camp.name}, ${(MAPS[camp.map] || 'Moon lake').toLowerCase()}. ${camp.n} of ${camp.max} seats taken`;
  const pill = $('#campCodePill');
  if (camp.code) {
    pill.textContent = `${camp.isPrivate ? 'Private' : 'Invite'} code: ${camp.code}`;
    pill.hidden = false;
    pill.onclick = () => {
      navigator.clipboard?.writeText(camp.code).catch(() => {});
      toast(`Copied camp code ${camp.code}!`);
    };
  } else {
    pill.hidden = true;
  }

  $('#camps').replaceChildren(...liveCamps.map(c => {
    const cv = el('canvas'), here = c.id === camp.id && (c.isMember || liveCamps.every(x => !x.isMember));
    stage(cv, sceneMap(c.map), 2);
    const full = !here && c.n >= c.max;
    const btn = el('button', {
      className: 'btn small',
      type: 'button',
      textContent: here ? 'Here' : (full ? 'Full' : 'Join'),
      disabled: here || full,
      onclick: async () => {
        try {
          const res = await API.joinCamp(c.id);
          liveCamps = res.camps || liveCamps;
          camp = res.camp;
          renderCamps();
          syncTimerFromCamp(camp);
          $('#campfire .hero').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
          toast(`Sat down at ${camp.name}.`);
        } catch (err) {
          toast(err.message || 'Could not join camp.');
        }
      }
    });
    return el('article', { className: 'camp' + (here ? ' here' : '') },
      cv,
      el('div', {},
        el('h3', { textContent: c.name }),
        el('p', { textContent: `${MAPS[c.map] || c.map}. ${c.on}` }),
        el('p', { textContent: c.left }),
        el('div', { className: 'seatrow' }, ...Array.from({ length: c.max }, (_, i) => el('i', { className: i < c.n ? 'on' : '' })))
      ),
      el('div', { className: 'count' }, `${c.n}/${c.max}`, btn)
    );
  }));
}

async function refreshCamps() {
  try {
    const res = await API.getCamps();
    if (res.camps && res.camps.length) {
      liveCamps = res.camps;
      renderCamps();
      syncTimerFromCamp(camp);
    }
  } catch {}
}

let newMap = 'lake';
$('#maps').append(...Object.keys(MAPS).map((m, i) => {
  const c = el('canvas');
  stage(c, sceneMap(m), 2);
  const b = el('button', { type: 'button', onclick: () => { newMap = m; press([...$('#maps').children], b); } }, c, MAPS[m]);
  b.setAttribute('aria-pressed', !i);
  return b;
}));
[...$('#vis').children].forEach(b => b.onclick = () => press([...$('#vis').children], b));
$('#seats').oninput = e => $('#seatsOut').textContent = e.target.value;
$('#host').onclick = () => $('#hostbox').showModal();

$('#hostbox').onclose = async e => {
  if (e.target.returnValue !== 'ok') return;
  const priv = $('#vis').children[1].getAttribute('aria-pressed') === 'true';
  try {
    const res = await API.createCamp({
      name: $('#cname').value.trim() || 'Quiet corner',
      subject: $('#csubj').value.trim() || 'Anything',
      map: newMap,
      max: +$('#seats').value,
      isPrivate: priv,
      modeMins: Math.round(total / 60)
    });
    liveCamps = res.camps || liveCamps;
    camp = res.camp;
    renderCamps();
    syncTimerFromCamp(camp);
    scrollTo(0, 0);
    toast(priv ? `Private camp ready! Share code ${camp.code}.` : `Camp "${camp.name}" is open!`);
  } catch (err) {
    toast(err.message || 'Could not start camp.');
  }
};

$('#joinCodeForm').onsubmit = async e => {
  e.preventDefault();
  const code = $('#joinCodeIn').value.trim().toUpperCase();
  if (!code) return;
  try {
    const res = await API.joinCampByCode(code);
    liveCamps = res.camps || liveCamps;
    camp = res.camp;
    $('#joinCodeIn').value = '';
    renderCamps();
    syncTimerFromCamp(camp);
    $('#campfire .hero').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
    toast(`Joined ${camp.name}!`);
  } catch (err) {
    toast(err.message || 'Invalid camp code.');
  }
};

/* ---------- study garden & friends ---------- */
stage($('#garden'), sceneGarden, b => b.width < 520 ? 2 : 3);
const dur = m => m < 60 ? `${m} min` : `${m / 60 | 0} h${m % 60 ? ' ' + m % 60 + ' min' : ''}`;

function updateGardenSummary() {
  const all = Array.from({ length: 28 }, (_, i) => minutesOn(i));
  const days = all.filter(Boolean).length;
  const base = days
    ? `You studied on ${days} of the last 28 days. One plot is one day, and longer days grow taller. Point at a plot to see it.`
    : 'Your garden is ready to plant! Light the campfire timer or hand in a quiz to grow today’s plot.';
  $('#gardenSum').dataset.base = base;
  if (plotHover == null) $('#gardenSum').textContent = base;
}

async function refreshGarden() {
  try {
    const res = await API.getGarden();
    window.STUDY_LOGS = res.logs || {};
  } catch {}
  updateGardenSummary();
}

$('#garden').onpointermove = $('#garden').onpointerdown = e => {
  const b = e.currentTarget.getBoundingClientRect(), k = b.width < 520 ? 2 : 3;
  const cols = Math.min(20, Math.ceil(b.width / k) / 13 | 0);
  const c = (e.clientX - b.left) / k / 13 | 0, r = (e.clientY - b.top) / k / 13 | 0;
  const ago = DAYS - 1 - ((20 - cols + c) * 7 + r);
  if (c >= cols || r > 6 || ago < 0) return;
  plotHover = ago;
  const d = new Date(); d.setDate(d.getDate() - ago);
  const m = minutesOn(ago);
  $('#gardenSum').textContent = `${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}: ${m ? dur(m) : 'a day off'}`;
};
$('#garden').onpointerleave = () => { plotHover = null; $('#gardenSum').textContent = $('#gardenSum').dataset.base; };
$('#gkey').append(...['Day off', 'Under 30 min', '30 to 60', '60 to 100', 'Over 100'].map((t, i) => el('span', {}, el('img', { alt: '', src: PLOTS[i][1].toDataURL() }), t)));

function renderFriends() {
  $('#friends').replaceChildren(...friendsList.map(f => el('li', { className: f.online ? '' : 'away' },
    el('img', { alt: '', src: person(f.look || LOOK0, 0, !f.online).toDataURL() }),
    el('div', {},
      el('b', { textContent: f.name }),
      el('span', { textContent: f.online ? `${f.activity || 'In town'}, right now` : 'Away' })
    ),
    el('b', { textContent: f.todayMinutes ? dur(f.todayMinutes) : 'Resting' })
  )));
}

async function refreshFriends() {
  try {
    const res = await API.getFriends();
    friendsList = res.friends || [];
    renderFriends();
  } catch {}
}

$('#friendForm').onsubmit = async e => {
  e.preventDefault();
  const q = $('#friendIn').value.trim();
  if (!q) return;
  try {
    const res = await API.addFriend(q);
    friendsList = res.friends || friendsList;
    $('#friendIn').value = '';
    renderFriends();
    toast(`Added ${res.added} as a friend!`);
  } catch (err) {
    toast(err.message || 'Could not find that friend.');
  }
};

/* ---------- your house (profile) ---------- */
stage($('#cardArt'), sceneCard, b => Math.max(4, Math.floor(b.height / 50)));
$('#ptitle').append(...TITLES.map(t => el('option', { textContent: t })));
$('#ptitle').value = ME.title;
$('#ptitle').onchange = e => { ME.title = e.target.value; names(); syncProfileToServer(); };
$('#cards').append(...Object.keys(CARDS).map(k => {
  const c = el('canvas');
  stage(c, (g, t, w, h) => CARDS[k](g, w, h), 2);
  const b = el('button', { type: 'button', onclick: () => { ME.card = k; press([...$('#cards').children], b); syncProfileToServer(); } }, c);
  b.dataset.card = k;
  b.setAttribute('aria-label', 'Namecard: ' + k);
  b.setAttribute('aria-pressed', k === ME.card);
  return b;
}));
$('#myFriendCode').onclick = () => {
  const code = ME.friendCode || 'TLL-0000';
  navigator.clipboard?.writeText(code).catch(() => {});
  toast(`Copied your friend code: ${code}`);
};

/* ---------- initial bootstrap ---------- */
async function hydrateAppData() {
  await Promise.all([
    refreshDesk(),
    refreshGarden(),
    refreshCamps(),
    refreshFriends(),
    API.getBooks().then(r => { if (r.books) { allBooks = r.books; book = allBooks[0]; openBook(book); shelves(); } }).catch(() => {})
  ]);
  if (!campSSE) {
    campSSE = API.subscribeCamps(updatedCamps => {
      if (Array.isArray(updatedCamps) && updatedCamps.length) {
        liveCamps = updatedCamps;
        renderCamps();
      }
    });
  }
}

(async function boot() {
  drawEditors();
  leveled();
  clock();
  updateGardenSummary();
  shelves();
  openBook(book);

  try {
    const auth = await API.me();
    const badge = $('#aiBadge');
    if (badge) {
      if (auth.aiLive) {
        badge.textContent = `Live AI · ${auth.aiProvider}`;
        badge.className = 'aibadge';
      } else {
        badge.textContent = 'Built-in sheets · Add AI key in .env';
        badge.className = 'aibadge demo';
      }
    }
    if (auth.user) {
      applyUser(auth.user);
      await hydrateAppData();
    } else {
      const bRes = await API.getBooks().catch(() => null);
      if (bRes && bRes.books) { allBooks = bRes.books; book = allBooks[0]; openBook(book); shelves(); }
    }
  } catch (err) {
    console.warn('[boot]', err);
  }
  show();
})();
