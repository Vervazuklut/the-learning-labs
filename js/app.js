/* =========================================================================
   App shell — 3D Campus / 2D Room router, zero-friction auth gate,
   modals, toasts, unified search, theme sync, Pip Study Pet.
   ========================================================================= */
window.App = (function () {
  const $ = (id) => document.getElementById(id);
  const view = $('roomContent') || $('view');
  const worldStage = $('worldStage');
  const canvasHost = $('worldCanvas') || worldStage;
  const titleOverlay = $('titleOverlay');
  const beginBtn = $('beginBtn');
  const hudMapBtn = $('hudMapBtn');
  const hudTimerBtn = $('hudTimerBtn');
  const hudSearchBtn = $('hudSearchBtn');
  const hudThemeBtn = $('hudThemeBtn');
  const mapDrawer = $('mapDrawer');
  const mapDrawerClose = $('mapDrawerClose');
  const nearPrompt = $('proximityPrompt') || $('nearPrompt');
  const nearText = $('nearText');
  const roomShell = $('roomShell');
  const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let leaveFns = [];
  let worldReady = false;
  let activeNearRoom = null;
  let worldMode = 'title';
  let activeModalClose = null;

  function onLeave(f) { if (typeof f === 'function') leaveFns.push(f); }

  function navigate(hash) {
    const target = String(hash || '#/');
    location.hash = target.startsWith('#') ? target : '#' + target;
  }

  function parse() {
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = h.split('?');
    return { parts: path.split('/').filter(Boolean), params: new URLSearchParams(qs || '') };
  }

  function resolveRoom(roomOrId) {
    if (!roomOrId) return null;
    if (typeof roomOrId === 'object' && roomOrId.route) return roomOrId;
    const id = typeof roomOrId === 'object' ? roomOrId.id : roomOrId;
    const list = (window.World3D && Array.isArray(World3D.ROOMS)) ? World3D.ROOMS : [];
    const found = list.find((x) => x.id === id);
    if (found) return found;
    const fallbackRoutes = {
      classroom: '#/classroom',
      lab: '#/lab',
      quiz: '#/quiz',
      groups: '#/groups',
      cafe: '#/cafe'
    };
    return fallbackRoutes[id] ? { id, name: id, route: fallbackRoutes[id] } : null;
  }

  function handleNear(room) {
    activeNearRoom = room || null;
    if (!nearPrompt) return;
    if (room) {
      if (nearText) nearText.textContent = String(room.name || room.id || 'BUILDING').toUpperCase();
      nearPrompt.hidden = false;
    } else {
      nearPrompt.hidden = true;
    }
  }

  function handleEnter(roomOrId) {
    const r = resolveRoom(roomOrId);
    if (!r || !r.route) return;
    if (window.Ambient && typeof Ambient.sfx === 'function') Ambient.sfx('enter');
    navigate(r.route);
  }

  function handleModeChange(mode) {
    worldMode = mode || 'explore';
    document.body.dataset.worldMode = worldMode;
    if (titleOverlay) titleOverlay.hidden = worldMode !== 'title';
    if (mapDrawer) mapDrawer.hidden = worldMode !== 'overview';
    if (hudMapBtn) hudMapBtn.classList.toggle('active', worldMode === 'overview');
  }

  function setMapDrawerOpen(open) {
    if (!mapDrawer) return;
    const next = !!open;
    mapDrawer.hidden = !next;
    if (hudMapBtn) hudMapBtn.classList.toggle('active', next);
    if (next) {
      worldMode = 'overview';
      document.body.dataset.worldMode = 'overview';
      if (titleOverlay) titleOverlay.hidden = true;
    } else if (worldMode === 'overview') {
      worldMode = 'explore';
      document.body.dataset.worldMode = 'explore';
    }
  }

  function toggleMap() {
    if (window.World3D && typeof World3D.toggleOverview === 'function') {
      const prevMode = worldMode;
      World3D.toggleOverview();
      if (worldMode === prevMode && mapDrawer) setMapDrawerOpen(mapDrawer.hidden);
    } else if (mapDrawer) {
      setMapDrawerOpen(mapDrawer.hidden);
    }
  }

  function renderWorldFallback() {
    if (!canvasHost) return;
    if (titleOverlay) titleOverlay.hidden = true;
    const rooms = [
      { id: 'classroom', name: 'The Classroom', sub: '8 cached chemistry units', route: '#/classroom' },
      { id: 'lab', name: 'Laboratorium', sub: '9 PhET simulations & demos', route: '#/lab' },
      { id: 'quiz', name: 'Quiz Room', sub: 'Adaptive mastery drills', route: '#/quiz' },
      { id: 'groups', name: 'The Auditorium', sub: 'Quiet reading halls & Q&A', route: '#/groups' },
      { id: 'cafe', name: 'Boardgame Café', sub: 'Element Match & 5-min tea', route: '#/cafe' }
    ];
    canvasHost.innerHTML = `<div class="world-fallback lc-plate"><div class="wf-head"><span class="lc-badge lc-badge--teal">Campus Directory</span><h2>The Learning Labs</h2><p class="muted">Select any study hall below.</p></div><div class="wf-grid">${rooms.map((r) => `<a class="wf-card" href="${r.route}"><strong>${r.name}</strong><span>${r.sub}</span></a>`).join('')}</div></div>`;
  }

  function ensureWorld() {
    if (worldReady) return;
    worldReady = true;
    if (window.World3D && typeof World3D.init === 'function' && canvasHost) {
      const ok = World3D.init(canvasHost, {
        theme: Store.theme,
        onNear: handleNear,
        onNearRoom: handleNear,
        onEnter: handleEnter,
        onEnterRoom: handleEnter,
        onModeChange: handleModeChange
      });
      if (ok === false) renderWorldFallback();
    } else {
      renderWorldFallback();
    }
  }

  function initWorldHud() {
    if (beginBtn) {
      beginBtn.addEventListener('click', () => {
        if (window.Ambient && typeof Ambient.sfx === 'function') Ambient.sfx('click');
        if (window.World3D && typeof World3D.begin === 'function') World3D.begin();
        handleModeChange('explore');
      });
    }
    if (hudMapBtn) hudMapBtn.addEventListener('click', toggleMap);
    if (mapDrawerClose) {
      mapDrawerClose.addEventListener('click', () => {
        if (window.World3D && typeof World3D.setOverview === 'function') World3D.setOverview(false);
        setMapDrawerOpen(false);
      });
    }
    if (mapDrawer) {
      mapDrawer.querySelectorAll('[data-room]').forEach((a) => {
        a.addEventListener('mouseenter', () => {
          if (window.World3D && typeof World3D.focusRoom === 'function') World3D.focusRoom(a.dataset.room);
        });
      });
      mapDrawer.querySelectorAll('a').forEach((a) => {
        a.addEventListener('click', () => {
          if (window.World3D && typeof World3D.setOverview === 'function') World3D.setOverview(false);
          setMapDrawerOpen(false);
        });
      });
    }
    if (hudTimerBtn) {
      hudTimerBtn.addEventListener('click', () => {
        if (window.Timer && typeof Timer.open === 'function') Timer.open();
      });
    }
    if (hudSearchBtn) {
      hudSearchBtn.addEventListener('click', () => navigate('#/search'));
    }
    if (nearPrompt) {
      nearPrompt.addEventListener('click', () => {
        const target = activeNearRoom || (window.World3D && World3D.getState && World3D.getState().nearRoom);
        if (target) handleEnter(target);
      });
    }
  }

  function route() {
    leaveFns.forEach((f) => { try { f(); } catch (e) {} });
    leaveFns = [];
    const sug = $('searchSuggest');
    if (sug) sug.classList.remove('open');
    const { parts, params } = parse();
    const [a, b] = parts;
    const isHome = !a;

    if (isHome) {
      ensureWorld();
      if (worldStage) worldStage.hidden = false;
      if (roomShell) roomShell.hidden = true;
      document.body.dataset.mode = 'world';
      document.body.dataset.route = 'home';
      if (window.World3D) {
        if (typeof World3D.setTheme === 'function') World3D.setTheme(Store.theme);
        if (typeof World3D.setActive === 'function') World3D.setActive(true);
      }
      if (window.Pet && typeof Pet.show === 'function') Pet.show(false);
      return;
    }

    // Inside a 2D room: always pause 3D loop for near-zero GPU usage and show Pip companion
    if (window.World3D && typeof World3D.setActive === 'function') World3D.setActive(false);
    handleNear(null);
    if (mapDrawer) mapDrawer.hidden = true;
    if (hudMapBtn) hudMapBtn.classList.remove('active');
    if (worldStage) worldStage.hidden = true;
    if (roomShell) roomShell.hidden = false;
    document.body.dataset.mode = 'room';
    if (window.Pet && typeof Pet.show === 'function') Pet.show(true);

    let v, nav = a;
    const V = window.Views;
    if (!V) {
      v = { html: '<div class="empty"><h2>Loading room…</h2></div>' };
    } else {
      switch (a) {
        case 'classroom': v = b ? (V.lesson ? V.lesson(b) : V.notFound()) : V.classroom(); break;
        case 'lab': v = b ? (V.sim ? V.sim(b) : V.notFound()) : V.lab(params.get('tab') === 'demos' ? 'demos' : 'sims'); break;
        case 'quiz': v = V.quiz(params); break;
        case 'search': v = V.search(params); nav = ''; break;
        case 'groups': v = b ? (V.room ? V.room(b) : V.notFound()) : V.groups(); break;
        case 'profile': v = V.profile(); break;
        case 'cafe': v = V.cafe(); break;
        case 'about': v = V.about(); nav = ''; break;
        default: v = V.notFound();
      }
    }

    if (view) {
      view.classList.remove('enter');
      view.innerHTML = v.html;
      if (window.hydrateIcons) hydrateIcons(view);
      void view.offsetWidth;
      view.classList.add('enter');
      if (v.mount) v.mount(view);
    }

    document.querySelectorAll('[data-nav]').forEach((n) => n.classList.toggle('active', n.dataset.nav === nav));
    document.body.dataset.route = nav || a;

    const qVal = a === 'search' ? (params.get('q') || '') : '';
    const si = $('searchInput');
    if (si) si.value = qVal;
    const wsi = $('worldSearchInput');
    if (wsi) wsi.value = qVal;
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  /* ---------- toasts ---------- */
  function toast(msg, tone) {
    const root = $('toastHost') || $('toastRoot');
    if (!root) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (tone || 'navy');
    t.innerHTML = '<span class="toast-dot"></span><span>' + escHtml(msg) + '</span>';
    root.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3400);
  }

  /* ---------- modal ---------- */
  function modal(html, opts) {
    const root = $('authModal') || $('modalRoot');
    if (!root) return { root: null, close() {} };
    const closeIcon = window.icon ? icon('x') : '×';
    root.innerHTML = '<div class="modal-backdrop"></div><div class="modal lc-plate ' + ((opts && opts.cls) || '') + '" role="dialog" aria-modal="true"><button class="icon-btn sm modal-x" type="button" aria-label="Close">' + closeIcon + '</button>' + html + '</div>';
    if (window.hydrateIcons) hydrateIcons(root);
    requestAnimationFrame(() => root.classList.add('open'));
    const close = () => {
      activeModalClose = null;
      root.classList.remove('open');
      root.innerHTML = '';
    };
    activeModalClose = close;
    root.querySelector('.modal-backdrop').addEventListener('click', close);
    root.querySelector('.modal-x').addEventListener('click', close);
    const first = root.querySelector('input, .lc-btn, .btn');
    if (first) setTimeout(() => first.focus(), 60);
    return { root: root.querySelector('.modal'), close };
  }

  /* ---------- auth (zero-friction gate) ---------- */
  function requireAuth(reason, cb) {
    if (Store.user) return cb && cb();
    const m = modal(`
      <div class="auth">
        <div class="auth-art" aria-hidden="true"><span>${icon('flask')}</span><span>${icon('atom')}</span><span>${icon('book')}</span></div>
        <h2>Create your free account</h2>
        <p class="muted">to <b>${escHtml(reason || 'save your progress')}</b>. Everything else stays open — no account needed to learn.</p>
        <button class="lc-btn btn-google full" type="button" id="gBtn">${icon('google')} Continue with Google</button>
        <div class="or"><span>or with email</span></div>
        <form id="authForm" class="auth-form">
          <label><span>Your name</span><input name="name" class="lc-input" required placeholder="Ada Lovelace" autocomplete="name"/></label>
          <label><span>Email</span><input name="email" class="lc-input" type="email" required placeholder="ada@school.edu" autocomplete="email"/></label>
          <button class="lc-btn lc-btn--primary full btn-lg" type="submit">Create free account ${icon('arrowRight')}</button>
        </form>
        <ul class="perks">
          <li>${icon('check')} Free forever</li><li>${icon('check')} No ads</li><li>${icon('check')} No credit card</li>
        </ul>
      </div>`, { cls: 'auth-modal' });
    let pendingCb = typeof cb === 'function' ? cb : null;
    const done = (name, email) => {
      const nextCb = pendingCb;
      pendingCb = null;
      const cleanName = String(name || '').trim() || 'Chemist';
      m.close();
      Store.signIn(cleanName, email);
      renderAuth();
      toast('Welcome to campus, ' + cleanName.split(' ')[0], 'teal');
      if (nextCb) nextCb();
    };
    m.root.querySelector('#gBtn').addEventListener('click', () => done('Alex Rivera', 'alex@gmail.com'));
    m.root.querySelector('#authForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      done(f.get('name'), f.get('email'));
    });
  }

  function renderAuth() {
    const u = Store.user;
    const streak = Store.getStreak ? Store.getStreak().current : 0;
    const ic = window.icon ? window.icon : () => '';
    const initials = u
      ? escHtml(String(u.name || '?').split(/\s+/).filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '?')
      : '';
    const html = u
      ? `<a id="authBtn" href="#/profile" class="user-chip" title="Your profile"><span class="avatar sm">${initials}</span><span class="uc-name">${escHtml(u.name)}</span><span class="uc-streak mono">${ic('flame')} ${streak}</span></a>`
      : `<button id="authBtn" class="lc-btn" type="button" data-auth="save your progress">Sign in</button>`;
    const slot = $('authSlot');
    if (slot) slot.innerHTML = html;
  }

  /* ---------- break prompt ---------- */
  function breakPrompt(mins, suggestCafe) {
    const m = modal(`
      <div class="break">
        <div class="break-art" aria-hidden="true">${icon('coffee')}</div>
        <h2>Focus session complete</h2>
        <p class="muted">You earned a <b>${mins}-minute</b> break. ${suggestCafe ? 'Take five at the Boardgame Café for a quick Element Match?' : 'Stand up, stretch, hydrate.'}</p>
        <div class="break-actions">
          ${suggestCafe ? `<button class="lc-btn lc-btn--amber btn-lg" type="button" id="goCafe">${icon('coffee')} Break at the Café</button>` : ''}
          <button class="lc-btn btn-lg" type="button" id="justRest">${icon('play')} Start break here</button>
        </div>
      </div>`, { cls: 'break-modal' });
    if (window.Pet && typeof Pet.react === 'function') Pet.react('tea', 'Break earned! Grab some water or play Element Match.');
    confetti(m.root ? m.root.querySelector('.break-art') : null);
    const go = m.root && m.root.querySelector('#goCafe');
    if (go) go.addEventListener('click', () => { m.close(); Timer.start(); navigate('#/cafe'); });
    const rest = m.root && m.root.querySelector('#justRest');
    if (rest) rest.addEventListener('click', () => { m.close(); Timer.start(); });
  }

  /* ---------- confetti (strict 3-accent geometric shapes, zero blur) ---------- */
  function confetti(anchor) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = anchor && anchor.getBoundingClientRect
      ? anchor.getBoundingClientRect()
      : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const box = document.createElement('div');
    box.className = 'confetti';
    box.style.left = r.left + r.width / 2 + 'px';
    box.style.top = r.top + r.height / 2 + 'px';
    const cols = ['#0E2148', '#0D9482', '#14C2A3', '#D98B1C', '#F2A93B'];
    for (let i = 0; i < 24; i++) {
      const p = document.createElement('i');
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 110;
      p.style.setProperty('--x', Math.cos(a) * d + 'px');
      p.style.setProperty('--y', Math.sin(a) * d - 40 + 'px');
      p.style.setProperty('--r', Math.random() * 720 - 360 + 'deg');
      p.style.background = cols[i % cols.length];
      p.style.animationDelay = Math.random() * 80 + 'ms';
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 1300);
  }

  /* ---------- search ---------- */
  function attachSearch(formId, inputId, sugId) {
    const form = $(formId), input = $(inputId), sug = $(sugId);
    if (!form || !input || !sug) return;
    let sel = -1;
    const ic = window.icon ? window.icon : () => '';
    const items = () => [...sug.querySelectorAll('a')];
    const show = () => {
      const raw = input.value.trim();
      const q = raw.toLowerCase();
      const topics = (window.DATA && DATA.topics) || [];
      const list = topics.filter((t) => !q || t.title.toLowerCase().includes(q) || t.unit.toLowerCase().includes(q) || t.keywords.some((k) => k.includes(q) || q.includes(k))).slice(0, 5);
      sug.innerHTML = (q ? `<a href="#/search?q=${encodeURIComponent(raw)}" class="sg-search">${ic('sparkles')}<span>Curate a feed for "<b>${escHtml(raw)}</b>"</span><kbd>Enter</kbd></a>` : '<div class="sg-label">Cached topics · instant</div>') +
        list.map((t) => `<a href="#/search?q=${encodeURIComponent(t.title)}"><span class="sg-ic">${ic(t.icon)}</span><span><b>${escHtml(t.title)}</b><small>${escHtml(t.unit)}</small></span><span class="lc-badge lc-badge--teal sm">${ic('bolt')}</span></a>`).join('');
      sug.classList.add('open');
      sel = -1;
    };
    input.addEventListener('focus', show);
    input.addEventListener('input', show);
    input.addEventListener('keydown', (e) => {
      const it = items();
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(it.length - 1, sel + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(-1, sel - 1); }
      else if (e.key === 'Escape') { input.blur(); sug.classList.remove('open'); return; }
      else return;
      it.forEach((a, i) => a.classList.toggle('sel', i === sel));
    });
    document.addEventListener('click', (e) => { if (!form.contains(e.target)) sug.classList.remove('open'); });
    sug.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (link) {
        const href = link.getAttribute('href');
        sug.classList.remove('open');
        input.blur();
        if (href && location.hash === href) {
          e.preventDefault();
          route();
        }
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const it = items();
      if (sel >= 0 && it[sel]) navigate(it[sel].getAttribute('href'));
      else if (input.value.trim()) navigate('#/search?q=' + encodeURIComponent(input.value.trim()));
      sug.classList.remove('open');
      input.blur();
    });
  }

  function openSearch() {
    const si = $('searchInput');
    if (document.body.dataset.mode === 'room' && si) {
      si.focus();
      return;
    }
    navigate('#/search');
  }

  function toggleTheme() {
    const t = Store.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.add('theme-anim');
    Store.setTheme(t);
    if (worldReady && window.World3D && typeof World3D.setTheme === 'function') World3D.setTheme(t);
    setTimeout(() => document.documentElement.classList.remove('theme-anim'), 500);
    return t;
  }

  function initTheme() {
    const tt = $('themeToggle');
    if (tt) tt.addEventListener('click', toggleTheme);
    const htb = $('hudThemeBtn') || $('worldThemeBtn');
    if (htb) htb.addEventListener('click', toggleTheme);
  }

  function initShortcuts() {
    let g = false;
    window.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;

      if (e.key === 'Escape') {
        if (activeModalClose) { activeModalClose(); return; }
        if (mapDrawer && !mapDrawer.hidden) {
          if (window.World3D && typeof World3D.setOverview === 'function') World3D.setOverview(false);
          setMapDrawerOpen(false);
          return;
        }
        const tm = $('timer');
        if (tm && tm.dataset.open === 'true' && window.Timer) { Timer.open(false); return; }
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();

      if (e.key === '/') {
        e.preventDefault();
        openSearch();
      } else if (k === 'm' && document.body.dataset.mode === 'world') {
        if (!e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); toggleMap(); }
      } else if (k === 'e' && document.body.dataset.mode === 'world') {
        const nearTarget = activeNearRoom || (window.World3D && World3D.getState && World3D.getState().nearRoom);
        if (nearTarget && !e.defaultPrevented && !(window.World3D && World3D.getState && World3D.getState().webglActive)) {
          e.preventDefault();
          handleEnter(nearTarget);
        }
      } else if (k === 't') {
        if (window.Timer && typeof Timer.open === 'function') Timer.open();
      } else if (e.key === ' ' && document.body.classList.contains('timer-open')) {
        e.preventDefault();
        if (window.Timer && typeof Timer.toggle === 'function') Timer.toggle();
      } else if (k === 'g') {
        g = true;
        setTimeout(() => { g = false; }, 800);
      } else if (g && k === 'h') {
        navigate('#/');
      }
    });
  }

  function init() {
    const qs = new URLSearchParams(location.search);
    const qt = qs.get('theme');
    if (qt === 'dark' || qt === 'light') Store.setTheme(qt);

    if (window.hydrateIcons) hydrateIcons(document);
    renderAuth();
    if (window.Pet && typeof Pet.init === 'function') Pet.init();

    Store.on('auth', () => {
      renderAuth();
      if (window.hydrateIcons) hydrateIcons();
      if (document.body.dataset.mode === 'room') route();
    });
    Store.on('activity', () => {
      if (Store.user) renderAuth();
    });

    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-auth]');
      if (a) { e.preventDefault(); requireAuth(a.dataset.auth); }
    });

    initWorldHud();
    attachSearch('worldSearchForm', 'worldSearchInput', 'worldSearchSuggest');
    attachSearch('searchForm', 'searchInput', 'searchSuggest');
    initTheme();
    initShortcuts();
    if (window.Timer && typeof Timer.init === 'function') Timer.init();

    if (qs.get('signin') && !Store.user) Store.signIn(qs.get('signin'), 'demo');
    if (qs.get('timer') === 'open' && window.Timer && typeof Timer.open === 'function') Timer.open(true);
    window.addEventListener('hashchange', route);
    route();
  }

  return { init, route, navigate, toast, modal, requireAuth, breakPrompt, confetti, toggleTheme, openSearch, onLeave };
})();

document.addEventListener('DOMContentLoaded', App.init);
