/* =========================================================================
   Pocket Chronometer — Pomodoro / custom focus timer persistent across rooms
   ========================================================================= */
window.Timer = (function () {
  const MIN = 60000;
  const SPEED = /[?&]demo/.test(location.search) ? 60 : 1;
  const presets = {
    classic: { focus: 25, short: 5, long: 15, label: '25', sub: '25/5 Classic' },
    deep: { focus: 50, short: 10, long: 20, label: '50', sub: '50/10 Deep' },
    sprint: { focus: 5, short: 5, long: 10, label: '5', sub: '5m Sprint' }
  };
  const modeLabel = { focus: 'Focus', short: 'Short break', long: 'Long break' };

  let st = Object.assign({
    mode: 'focus',
    preset: 'classic',
    dur: { focus: 25, short: 5, long: 15 },
    running: false,
    startedAt: 0,
    remaining: 25 * MIN,
    cycles: 0,
    cafe: true,
    sound: 'off'
  }, Store.read('timer', {}));
  st.sound = 'off'; // audio needs a user gesture after reload
  if (!st.dur || typeof st.dur !== 'object') st.dur = { focus: 25, short: 5, long: 15 };
  if (!modeLabel[st.mode]) st.mode = 'focus';

  let el, tick, onChange = [];
  const save = () => Store.write('timer', st);
  const total = () => (st.dur[st.mode] || 25) * MIN;
  const left = () => {
    if (!st.running) return Math.max(0, st.remaining);
    const elapsed = Math.max(0, Date.now() - (st.startedAt || Date.now()));
    return Math.max(0, st.remaining - elapsed * SPEED);
  };

  (function clampInit() {
    const initTot = total();
    if (st.running) {
      if (st.startedAt > 0) {
        const rem = st.remaining - Math.max(0, Date.now() - st.startedAt) * SPEED;
        if (rem <= 0) {
          st.running = false;
          st.startedAt = 0;
          st.remaining = initTot;
        } else {
          st.remaining = Math.min(initTot, rem);
          st.startedAt = Date.now();
        }
      } else {
        st.running = false;
        st.startedAt = 0;
        st.remaining = initTot;
      }
    }
    if (!Number.isFinite(st.remaining) || st.remaining <= 0 || st.remaining > initTot) {
      st.remaining = initTot;
    }
  })();

  const fmt = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  };
  const iconHtml = (name) => (window.icon ? window.icon(name) : '');

  function stopLoop() {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(tick);
    clearInterval(loop._iv);
    loop._iv = null;
  }

  function start() {
    if (st.running) return;
    if (!Number.isFinite(st.remaining) || st.remaining <= 0 || st.remaining > total()) st.remaining = total();
    st.startedAt = Date.now();
    st.running = true;
    save();
    loop();
    paint();
  }
  function pause() {
    if (!st.running) return;
    st.remaining = left();
    st.startedAt = 0;
    st.running = false;
    stopLoop();
    save();
    paint();
  }
  function toggle() { st.running ? pause() : start(); }
  function reset() {
    st.running = false;
    st.startedAt = 0;
    st.remaining = total();
    stopLoop();
    save();
    paint();
  }

  function setPreset(p) {
    st.preset = p;
    st.mode = 'focus';
    if (presets[p]) {
      st.dur = { focus: presets[p].focus, short: presets[p].short, long: presets[p].long };
    }
    st.running = false;
    st.startedAt = 0;
    st.remaining = total();
    stopLoop();
    save();
    if (el) render();
    else paint();
  }

  function setMode(m, autostart) {
    if (m === 'classic' || m === 'deep' || m === 'sprint') {
      st.mode = 'focus';
      setPreset(m);
      if (autostart) start();
      return;
    }
    if (m === 'custom') {
      st.preset = 'custom';
      st.mode = 'focus';
      st.running = false;
      st.startedAt = 0;
      st.remaining = total();
      stopLoop();
      save();
      if (el) render();
      else paint();
      if (autostart) start();
      return;
    }
    if (m === 'focus' || m === 'short' || m === 'long') {
      st.mode = m;
      st.running = false;
      st.startedAt = 0;
      st.remaining = total();
      stopLoop();
      save();
      paint();
      if (autostart) start();
    }
  }

  function setCustom(f, b) {
    const focus = Math.max(1, Math.min(180, Number(f) || 25));
    const brk = Math.max(1, Math.min(60, Number(b) || 5));
    st.preset = 'custom';
    st.dur = { focus, short: brk, long: Math.max(brk * 3, 10) };
    st.running = false;
    st.startedAt = 0;
    st.remaining = total();
    stopLoop();
    save();
    paint();
  }

  function complete() {
    st.running = false;
    st.startedAt = 0;
    st.remaining = 0;
    stopLoop();
    if (window.Ambient && typeof Ambient.chime === 'function') Ambient.chime();
    if (st.mode === 'focus') {
      Store.log('focus', st.dur.focus);
      st.cycles++;
      const next = st.cycles % 4 === 0 ? 'long' : 'short';
      st.mode = next;
      st.remaining = total();
      save();
      paint();
      if (window.App && typeof App.breakPrompt === 'function') App.breakPrompt(st.dur[next], st.cafe);
    } else {
      st.mode = 'focus';
      st.remaining = total();
      save();
      paint();
      if (window.App && typeof App.toast === 'function') App.toast('Break is over — ready for another focus sprint.', 'teal');
    }
    if (typeof document !== 'undefined' && document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('The Learning Labs', { body: st.mode === 'focus' ? 'Break over!' : 'Focus session complete — time for a break.' });
    }
  }

  function loop() {
    stopLoop();
    let lastSec = -1;
    const step = () => {
      if (!st.running) return;
      const l = left();
      const sec = Math.ceil(l / 1000);
      if (sec !== lastSec) { lastSec = sec; paint(); }
      if (l <= 0) { complete(); return; }
    };
    const f = () => {
      if (!st.running) return;
      step();
      if (st.running && typeof requestAnimationFrame === 'function') tick = requestAnimationFrame(f);
    };
    loop._iv = setInterval(step, SPEED > 1 ? 50 : 250);
    if (typeof requestAnimationFrame === 'function') tick = requestAnimationFrame(f);
  }

  /* ---------------- UI ---------------- */
  const R = 88, CIRC = 2 * Math.PI * R;
  function render() {
    if (typeof document === 'undefined') return;
    el = document.getElementById('timer');
    if (!el) return;
    const p = st.preset;
    const donePips = st.cycles % 4;
    const pipsHtml = Array.from({ length: 4 }, (_, i) => `<span class="pc-pip${i < donePips ? ' on' : ''}"></span>`).join('');
    el.innerHTML = `
      <div class="timer-backdrop" data-act="close"></div>
      <div class="timer-card lc-plate" role="dialog" aria-label="Pocket Chronometer focus timer">
        <div class="timer-head" id="timerDrag">
          <span class="grip" aria-hidden="true"></span>
          <strong><i data-icon="clock"></i> Pocket Chronometer</strong>
          <span class="timer-cycles" title="Completed focus sessions">${pipsHtml}</span>
          <button class="icon-btn sm" type="button" data-act="close" aria-label="Minimize timer"><i data-icon="minus"></i></button>
        </div>
        <div class="seg" role="tablist">
          ${['focus', 'short', 'long'].map((m) => `<button type="button" role="tab" data-mode="${m}" class="${st.mode === m ? 'on' : ''}">${modeLabel[m]}</button>`).join('')}
        </div>
        <div class="ring-wrap">
          <svg viewBox="0 0 200 200" class="ring" aria-hidden="true">
            <circle cx="100" cy="100" r="${R}" class="ring-bg"/>
            <circle cx="100" cy="100" r="${R}" class="ring-fg" id="ringFg" stroke-dasharray="${CIRC}" />
            ${Array.from({ length: 60 }, (_, i) => {
              const a = (i / 60) * Math.PI * 2;
              const r1 = i % 5 ? 76 : 72;
              return `<line x1="${(100 + Math.sin(a) * r1).toFixed(2)}" y1="${(100 - Math.cos(a) * r1).toFixed(2)}" x2="${(100 + Math.sin(a) * 79).toFixed(2)}" y2="${(100 - Math.cos(a) * 79).toFixed(2)}" class="tick${i % 5 ? '' : ' major'}"/>`;
            }).join('')}
          </svg>
          <div class="ring-center">
            <span class="ring-mode" id="ringMode">${modeLabel[st.mode]}</span>
            <span class="ring-time mono" id="ringTime">${fmt(left())}</span>
            <span class="ring-sub" id="ringSub"></span>
          </div>
        </div>
        <div class="timer-controls">
          <button class="lc-btn icon-only" type="button" data-act="reset" aria-label="Reset timer"><i data-icon="rotateCcw"></i></button>
          <button class="play-btn" type="button" data-act="toggle" aria-label="Start or pause timer" id="playBtn"></button>
          <button class="lc-btn icon-only" type="button" data-act="skip" aria-label="Skip phase"><i data-icon="skip"></i></button>
        </div>
        <div class="timer-section">
          <label class="mini-label">Rocker · 25 / 50 / 5</label>
          <div class="rocker" role="group" aria-label="Duration presets">
            ${Object.keys(presets).map((k) => `<button type="button" class="rocker-btn ${p === k ? 'on' : ''}" data-preset="${k}" title="${presets[k].sub}"><span class="mono">${presets[k].label}</span></button>`).join('')}
            <button type="button" class="rocker-btn ${p === 'custom' ? 'on' : ''}" data-preset="custom">Custom</button>
          </div>
          <div class="custom-row" ${p === 'custom' ? '' : 'hidden'}>
            <label>Focus <input type="number" min="1" max="180" value="${st.dur.focus}" id="cFocus" class="mono"/> min</label>
            <label>Break <input type="number" min="1" max="60" value="${st.dur.short}" id="cBreak" class="mono"/> min</label>
          </div>
        </div>
        <div class="timer-section">
          <label class="mini-label">Ambience <span class="muted">· 0 MB Web Audio</span></label>
          <div class="chips sound-chips">
            ${[['off', 'volumeOff', 'Off'], ['lofi', 'music', 'Lofi'], ['rain', 'rain', 'Rain'], ['brown', 'wave', 'Brown noise']].map((s) => `<button type="button" class="chip ${(window.Ambient ? Ambient.current === s[0] : st.sound === s[0]) ? 'on' : ''}" data-sound="${s[0]}"><i data-icon="${s[1]}"></i>${s[2]}</button>`).join('')}
          </div>
          <div class="vol-row"><i data-icon="volume"></i><input type="range" min="0" max="1" step="0.01" value="${window.Ambient ? Ambient.volume : 0.5}" id="vol" aria-label="Volume"/>
            ${window.Ambient && Ambient.current !== 'off' ? '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' : ''}
          </div>
        </div>
        <label class="switch-row">
          <input type="checkbox" id="cafeToggle" ${st.cafe ? 'checked' : ''}/>
          <span class="switch"></span>
          <span>Suggest a break at the <b>Boardgame Café</b></span>
        </label>
      </div>`;
    if (window.hydrateIcons) hydrateIcons(el);
    bind();
    paint();
  }

  function bind() {
    if (!el) return;
    el.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.act;
      if (a === 'toggle') toggle();
      if (a === 'reset') reset();
      if (a === 'skip') {
        st.running = false;
        st.startedAt = 0;
        st.mode = st.mode === 'focus' ? 'short' : 'focus';
        st.remaining = total();
        stopLoop();
        save();
        paint();
      }
      if (a === 'close') open(false);
    }));
    el.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
    el.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.preset === 'custom') {
        st.preset = 'custom';
        st.mode = 'focus';
        st.running = false;
        st.startedAt = 0;
        st.remaining = total();
        stopLoop();
        save();
        render();
      } else {
        setPreset(b.dataset.preset);
      }
    }));
    const cf = el.querySelector('#cFocus'), cb = el.querySelector('#cBreak');
    const applyCustom = () => setCustom(Math.max(1, Math.min(180, +cf.value || 25)), Math.max(1, Math.min(60, +cb.value || 5)));
    if (cf && cb) {
      cf.addEventListener('input', applyCustom);
      cb.addEventListener('input', applyCustom);
      cf.addEventListener('change', applyCustom);
      cb.addEventListener('change', applyCustom);
    }
    el.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => {
      const mode = b.dataset.sound;
      if (window.Ambient && typeof Ambient.play === 'function') Ambient.play(mode);
      st.sound = mode;
      save();
      render();
    }));
    const vol = el.querySelector('#vol');
    if (vol) vol.addEventListener('input', (e) => window.Ambient && Ambient.setVolume(+e.target.value));
    const cafeT = el.querySelector('#cafeToggle');
    if (cafeT) cafeT.addEventListener('change', (e) => { st.cafe = e.target.checked; save(); });
    drag();
  }

  function drag() {
    if (!el) return;
    const h = el.querySelector('#timerDrag'), card = el.querySelector('.timer-card');
    if (!h || !card) return;
    let sx, sy, ox, oy, dragging = false;
    const pos = Store.read('timerPos', null);
    if (pos && innerWidth > 760) {
      card.style.left = Math.max(8, Math.min(innerWidth - 350, pos[0])) + 'px';
      card.style.top = Math.max(8, Math.min(innerHeight - 120, pos[1])) + 'px';
      card.style.right = 'auto';
      card.style.bottom = 'auto';
    }
    h.addEventListener('pointerdown', (e) => {
      if (innerWidth <= 760 || e.target.closest('button')) return;
      dragging = true;
      const r = card.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
      if (h.setPointerCapture) h.setPointerCapture(e.pointerId);
      card.classList.add('dragging');
    });
    h.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const x = Math.max(8, Math.min(innerWidth - card.offsetWidth - 8, ox + e.clientX - sx));
      const y = Math.max(8, Math.min(innerHeight - card.offsetHeight - 8, oy + e.clientY - sy));
      card.style.left = x + 'px'; card.style.top = y + 'px';
      card.style.right = 'auto'; card.style.bottom = 'auto';
    });
    h.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      card.classList.remove('dragging');
      Store.write('timerPos', [parseInt(card.style.left, 10), parseInt(card.style.top, 10)]);
    });
  }

  function paint() {
    const l = left(), tot = total(), frac = tot ? 1 - l / tot : 0;
    const t = fmt(l);
    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('#timerPill, .timer-pill').forEach((pill) => {
        const tm = pill.querySelector('.tp-time');
        const md = pill.querySelector('.tp-mode');
        const ring = pill.querySelector('.tp-fg');
        if (tm) tm.textContent = t;
        if (md) md.textContent = st.running ? modeLabel[st.mode] : (l < tot && l > 0 ? 'Paused' : modeLabel[st.mode]);
        if (ring) {
          const c = 2 * Math.PI * 15;
          ring.style.strokeDasharray = c;
          ring.style.strokeDashoffset = c * (1 - frac);
        }
        pill.dataset.running = st.running;
        pill.dataset.mode = st.mode;
        pill.classList.toggle('alert', st.running && l < 60000 && st.mode === 'focus');
      });
      const hudBtn = typeof document.getElementById === 'function' ? document.getElementById('hudTimerBtn') : null;
      if (hudBtn) {
        hudBtn.dataset.running = st.running;
        hudBtn.dataset.mode = st.mode;
        hudBtn.title = 'Focus Timer (' + t + ' · ' + modeLabel[st.mode] + ')';
      }
      document.title = st.running ? t + ' · ' + modeLabel[st.mode] + ' — The Learning Labs' : 'The Learning Labs — Chemistry Campus';
    }
    if (el) {
      el.dataset.mode = st.mode;
      const fg = el.querySelector('#ringFg');
      if (fg) fg.style.strokeDashoffset = CIRC * (1 - frac);
      const rt = el.querySelector('#ringTime'); if (rt) rt.textContent = t;
      const rm = el.querySelector('#ringMode'); if (rm) rm.textContent = modeLabel[st.mode];
      const rs = el.querySelector('#ringSub');
      if (rs) rs.textContent = st.running ? (st.mode === 'focus' ? 'Stay in flow' : 'Breathe. Stretch. Sip water.') : (l === tot ? (st.dur[st.mode] || 25) + ' min session' : 'Paused');
      const pb = el.querySelector('#playBtn');
      if (pb) { pb.innerHTML = iconHtml(st.running ? 'pause' : 'play'); pb.classList.toggle('running', st.running); }
      el.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === st.mode));
    }
    onChange.forEach((f) => { try { f(st, l); } catch (e) {} });
  }

  function open(v) {
    if (!el && typeof document !== 'undefined') el = document.getElementById('timer');
    if (!el) return;
    el.dataset.open = v === undefined ? (el.dataset.open !== 'true') : String(!!v);
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('timer-open', el.dataset.open === 'true');
      const hudBtn = document.getElementById('hudTimerBtn');
      if (hudBtn) hudBtn.classList.toggle('active', el.dataset.open === 'true');
    }
  }

  function init() {
    render();
    if (st.running) loop();
    if (typeof document !== 'undefined') {
      document.querySelectorAll('#timerPill, .timer-pill').forEach((p) => p.addEventListener('click', () => open()));
      document.addEventListener('visibilitychange', paint);
    }
  }

  return {
    init, open, start, pause, toggle, reset, setMode, setPreset, setCustom, fmt,
    get state() { return st; },
    getState() { return st; },
    left, total,
    onChange(f) { onChange.push(f); },
    syncTo(focus, brk) { setCustom(focus, brk); setMode('focus', true); render(); }
  };
})();
