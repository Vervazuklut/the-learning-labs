/* =========================================================================
   2D Study Views (Classroom, Laboratorium, Quiz Room, Smart Topic Search)
   Draftsman's Ligne Claire design system — zero gradients, zero blur,
   zero emojis, zero per-card hue tints, zero fake AI orbs.
   ========================================================================= */
window.ViewsStudy = (function () {
  const D = window.DATA;

  /* ---------- Defensive M3 / Pre-M3 Compatibility Adapters ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pct = (v) => Math.round((v || 0) * 100) + '%';
  const topicById = (id) => D.topics.find((t) => t.id === id);
  const simById = (id) => D.sims.find((s) => s.id === id);

  function safeIcon(name, fallback) {
    if (typeof window.icon !== 'function') return '';
    // Pre-M3 icons.js does not have copy, rotateCcw, dayNight; map to confirmed keys
    const map = { copy: 'file', rotateCcw: 'reset', dayNight: 'moon' };
    const key = name in map ? map[name] : name;
    return window.icon(key || fallback || 'sparkles');
  }

  function getUser() {
    if (!window.Store) return null;
    return typeof Store.getUser === 'function' ? Store.getUser() : Store.user;
  }
  function getMastery() {
    if (!window.Store) return {};
    return typeof Store.getMastery === 'function' ? Store.getMastery() : Store.mastery();
  }
  function updateMastery(topicId, ok) {
    if (!window.Store) return 0.5;
    if (typeof Store.updateMastery === 'function') return Store.updateMastery(topicId, ok);
    if (typeof Store.bumpMastery === 'function') return Store.bumpMastery(topicId, ok ? 0.1 : -0.07);
    return 0.5;
  }
  function getActivity() {
    if (!window.Store) return {};
    return typeof Store.getActivity === 'function' ? Store.getActivity() : Store.activity();
  }
  function logActivity(mins, quizzes) {
    if (!window.Store) return;
    if (typeof Store.logActivity === 'function') { Store.logActivity(mins, quizzes); return; }
    if (typeof Store.log === 'function') {
      if (mins) Store.log('focus', mins);
      if (quizzes) Store.log('quizzes', quizzes);
    }
  }
  function getDone() {
    if (!window.Store) return [];
    if (typeof Store.getDone === 'function') return Store.getDone();
    return Store.read ? Store.read('done', []) : [];
  }
  function markDone(topicId) {
    if (!window.Store) return [];
    if (typeof Store.markDone === 'function') return Store.markDone(topicId, true);
    const list = Store.read ? Store.read('done', []) : [];
    if (!list.includes(topicId)) {
      list.push(topicId);
      if (Store.write) Store.write('done', list);
    }
    return list;
  }
  function getLabChecklist(simId) {
    if (!window.Store) return {};
    if (typeof Store.getLabChecklist === 'function') return Store.getLabChecklist(simId);
    return Store.read ? Store.read('lab.' + simId, {}) : {};
  }
  function setLabChecklist(simId, idx, val) {
    if (!window.Store) return;
    if (typeof Store.setLabChecklist === 'function') { Store.setLabChecklist(simId, idx, val); return; }
    const obj = Store.read ? Store.read('lab.' + simId, {}) : {};
    obj[idx] = !!val;
    if (Store.write) Store.write('lab.' + simId, obj);
  }
  function getFieldNote(dateStr) {
    if (!window.Store) return '';
    if (typeof Store.getFieldNote === 'function') return Store.getFieldNote(dateStr);
    const notes = Store.read ? Store.read('fieldNotes', {}) : {};
    return notes[dateStr] || '';
  }
  function setFieldNote(dateStr, text) {
    if (!window.Store) return;
    if (typeof Store.setFieldNote === 'function') { Store.setFieldNote(dateStr, text); return; }
    const notes = Store.read ? Store.read('fieldNotes', {}) : {};
    notes[dateStr] = text;
    if (Store.write) Store.write('fieldNotes', notes);
  }
  function timerState() {
    if (!window.Timer) return { mode: 'focus', running: false, dur: { focus: 25, short: 5 } };
    return typeof Timer.state === 'function' ? Timer.state() : Timer.state;
  }
  function stopAmbient() {
    if (!window.Ambient) return;
    if (typeof Ambient.stop === 'function') Ambient.stop();
    else if (typeof Ambient.play === 'function') Ambient.play('off');
  }
  function petReact(mood, msg, dur) {
    if (window.Pet && typeof Pet.react === 'function') Pet.react(mood, msg, dur);
  }
  function toast(msg, tone) {
    if (window.App && typeof App.toast === 'function') App.toast(msg, tone);
  }
  function onLeave(fn) {
    if (window.App && typeof App.onLeave === 'function') App.onLeave(fn);
  }
  function requireAuth(reason, cb) {
    if (window.App && typeof App.requireAuth === 'function') App.requireAuth(reason, cb);
    else if (cb) cb();
  }
  function confetti(el) {
    if (window.App && typeof App.confetti === 'function') App.confetti(el);
  }
  function sfx(kind) {
    try { if (window.Ambient && typeof Ambient.sfx === 'function') Ambient.sfx(kind); } catch (e) {}
  }

  /* ---------- Self-Scoped Ligne Claire CSS (Pre-M3 + M3 Safe) ---------- */
  function ensureStyles() {
    if (document.getElementById('lc-m4-styles')) return;
    const st = document.createElement('style');
    st.id = 'lc-m4-styles';
    st.textContent = `
      .lc-m4-scope {
        --m4-bg: #F4F1EA;
        --m4-bg-well: #EAE5D9;
        --m4-surface: #FCFBF7;
        --m4-surface-alt: #F8F6F0;
        --m4-line: #DCD6C8;
        --m4-ink-line: #0E2148;
        --m4-ink: #0E2148;
        --m4-text: #1E2430;
        --m4-muted: #5F6878;
        --m4-shadow-ink: #0E2148;
        --m4-navy: #0E2148;
        --m4-teal: #0D9482;
        --m4-teal-bright: #14C2A3;
        --m4-amber: #D98B1C;
        --m4-amber-bright: #F2A93B;
        --m4-coral: #D65D45;
        font-family: var(--font-body, 'Inter', system-ui, sans-serif);
        font-size: 15.5px;
        line-height: 1.65;
        color: var(--text, var(--m4-text));
        box-sizing: border-box;
      }
      [data-theme="dark"] .lc-m4-scope {
        --m4-bg: #0C121E;
        --m4-bg-well: #080D16;
        --m4-surface: #141D2E;
        --m4-surface-alt: #192438;
        --m4-line: #25334D;
        --m4-ink-line: #3B5075;
        --m4-ink: #E8EEF8;
        --m4-text: #CFD8E6;
        --m4-muted: #8796AF;
        --m4-shadow-ink: #04070D;
      }
      .lc-m4-scope *, .lc-m4-scope *::before, .lc-m4-scope *::after { box-sizing: border-box; }
      .lc-m4-scope h1, .lc-m4-scope h2, .lc-m4-scope h3 {
        font-family: var(--font-head, 'Space Grotesk', system-ui, sans-serif);
        color: var(--ink, var(--m4-ink));
        margin: 0;
        letter-spacing: -0.02em;
      }
      .lc-m4-scope .mono { font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, Consolas, monospace); }
      .lc-m4-scope .muted { color: var(--muted, var(--m4-muted)); }

      /* Core Ligne Claire Primitives */
      .lc-m4-scope .lc-plate {
        background: var(--surface, var(--m4-surface));
        border: 1.5px solid var(--ink-line, var(--m4-ink-line));
        box-shadow: 3px 3px 0 var(--shadow-ink, var(--m4-shadow-ink));
        border-radius: 8px;
      }
      .lc-m4-scope .lc-well {
        background: var(--bg-well, var(--m4-bg-well));
        border: 1px solid var(--line, var(--m4-line));
        border-radius: 6px;
      }
      .lc-m4-scope .lc-divider {
        border: 0;
        border-top: 1px solid var(--line, var(--m4-line));
        margin: 16px 0;
      }
      .lc-m4-scope .lc-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 8px;
        font-family: var(--font-mono, 'JetBrains Mono', ui-monospace, monospace);
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        border: 1px solid var(--ink-line, var(--m4-ink-line));
        border-radius: 4px;
        background: var(--surface-alt, var(--m4-surface-alt));
        color: var(--ink, var(--m4-ink));
      }
      .lc-m4-scope .lc-badge--teal { border-color: var(--teal, #0D9482); color: var(--teal, #0D9482); }
      .lc-m4-scope .lc-badge--amber { border-color: var(--amber, #D98B1C); color: var(--amber, #D98B1C); background: var(--surface, var(--m4-surface)); }
      .lc-m4-scope .lc-badge--coral { border-color: var(--coral, #D65D45); color: var(--coral, #D65D45); }

      .lc-m4-scope .lc-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 8px 14px;
        font-family: var(--font-body, 'Inter', sans-serif);
        font-size: 13.5px;
        font-weight: 600;
        color: var(--ink, var(--m4-ink));
        background: var(--surface, var(--m4-surface));
        border: 1.5px solid var(--ink-line, var(--m4-ink-line));
        border-radius: 6px;
        box-shadow: 2px 2px 0 var(--shadow-ink, var(--m4-shadow-ink));
        cursor: pointer;
        text-decoration: none;
        transition: transform 0.1s ease, box-shadow 0.1s ease, background-color 0.12s ease;
      }
      .lc-m4-scope .lc-btn:hover:not(:disabled) {
        transform: translate(-1px, -1px);
        box-shadow: 3px 3px 0 var(--shadow-ink, var(--m4-shadow-ink));
      }
      .lc-m4-scope .lc-btn:active:not(:disabled) {
        transform: translate(2px, 2px);
        box-shadow: 0 0 0 var(--shadow-ink, var(--m4-shadow-ink));
      }
      .lc-m4-scope .lc-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .lc-m4-scope .lc-btn--sm { padding: 5px 10px; font-size: 12.5px; }
      .lc-m4-scope .lc-btn--primary { background: var(--navy, #0E2148); color: #FCFBF7; border-color: var(--ink-line, var(--m4-ink-line)); }
      .lc-m4-scope .lc-btn--teal { background: var(--teal, #0D9482); color: #FCFBF7; border-color: var(--ink-line, var(--m4-ink-line)); }
      .lc-m4-scope .lc-btn--amber { background: var(--amber-bright, #F2A93B); color: #0E2148; border-color: var(--ink-line, var(--m4-ink-line)); }
      .lc-m4-scope .lc-btn--full { width: 100%; }

      .lc-m4-scope .lc-bar {
        display: block;
        width: 100%;
        height: 6px;
        background: var(--bg-well, var(--m4-bg-well));
        border: 1px solid var(--line, var(--m4-line));
        border-radius: 3px;
        overflow: hidden;
      }
      .lc-m4-scope .lc-bar > i {
        display: block;
        height: 100%;
        background: var(--teal, #0D9482);
      }

      /* Diagram Plate (hairline recessed tray inside monograph plate — zero nested .lc-plate) */
      .lc-m4-scope .lc-diagram-plate {
        margin: 18px 0;
        overflow: hidden;
        border: 1px solid var(--line, var(--m4-line));
        border-radius: 6px;
        background: var(--bg-well, var(--m4-bg-well));
      }
      .lc-m4-scope .lc-diagram-head {
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
        padding: 10px 14px;
        background: var(--surface-alt, var(--m4-surface-alt));
        border-bottom: 1px solid var(--line, var(--m4-line));
      }
      .lc-m4-scope .lc-diagram-hint { font-size: 12px; color: var(--muted, var(--m4-muted)); }
      .lc-m4-scope .lc-diagram-canvas { padding: 10px 12px; background: var(--surface, var(--m4-surface)); }
      .lc-m4-scope .lc-diagram-controls {
        padding: 10px 14px;
        background: var(--surface-alt, var(--m4-surface-alt));
        border-top: 1px solid var(--line, var(--m4-line));
        display: flex; flex-direction: column; gap: 8px;
      }
      .lc-m4-scope .lc-dc-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
      .lc-m4-scope .lc-dc-slider { display: flex; align-items: center; gap: 10px; font-size: 12.5px; flex: 1 1 220px; }
      .lc-m4-scope .lc-dc-slider input[type="range"] { flex: 1; accent-color: var(--teal, #0D9482); cursor: pointer; }
      .lc-m4-scope .lc-dc-btns { display: flex; flex-wrap: wrap; gap: 8px; }
      .lc-m4-scope .lc-dc-readout { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12.5px; color: var(--ink, var(--m4-ink)); }

      /* Room Header Bar (flat Ligne Claire, zero gradient banners) */
      .lc-m4-scope .lc-room-head {
        display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap;
        padding-bottom: 16px;
        margin-bottom: 20px;
        border-bottom: 1.5px solid var(--ink-line, var(--m4-ink-line));
      }
      .lc-m4-scope .lc-room-head h1 { font-size: clamp(1.5rem, 2.6vw, 2.05rem); line-height: 1.15; margin-top: 4px; }
      .lc-m4-scope .lc-room-sub { max-width: 64ch; margin: 6px 0 0; color: var(--muted, var(--m4-muted)); font-size: 14.5px; }
      .lc-m4-scope .lc-head-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

      /* 1. CLASSROOM: Syllabus Ledger + Open Textbook Monograph */
      .lc-m4-scope .lc-classroom-grid {
        display: grid;
        grid-template-columns: minmax(260px, 310px) minmax(0, 1fr);
        gap: 20px;
        align-items: start;
      }
      .lc-m4-scope .lc-syllabus-rail { padding: 14px; position: sticky; top: 80px; }
      .lc-m4-scope .lc-rail-filters { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 12px; }
      .lc-m4-scope .lc-ledger-list { display: flex; flex-direction: column; border-top: 1px solid var(--line, var(--m4-line)); }
      .lc-m4-scope .lc-ledger-row {
        display: grid; grid-template-columns: 28px minmax(0, 1fr) auto; gap: 8px; align-items: center;
        padding: 10px 8px;
        text-decoration: none;
        color: var(--text, var(--m4-text));
        border-bottom: 1px solid var(--line, var(--m4-line));
        transition: background-color 0.1s ease;
      }
      .lc-m4-scope .lc-ledger-row:hover { background: var(--surface-alt, var(--m4-surface-alt)); }
      .lc-m4-scope .lc-ledger-row.active {
        background: var(--bg-well, var(--m4-bg-well));
        box-shadow: inset 3px 0 0 var(--teal, #0D9482);
      }
      .lc-m4-scope .lc-ledger-num { font-size: 12px; font-weight: 700; color: var(--muted, var(--m4-muted)); }
      .lc-m4-scope .lc-ledger-title { font-weight: 600; font-size: 13.5px; display: block; color: var(--ink, var(--m4-ink)); }
      .lc-m4-scope .lc-ledger-sub { font-size: 11.5px; color: var(--muted, var(--m4-muted)); display: block; }
      .lc-m4-scope .lc-ledger-pct { font-size: 11.5px; font-weight: 700; color: var(--teal, #0D9482); display: inline-flex; align-items: center; gap: 4px; }

      .lc-m4-scope .lc-monograph { padding: clamp(18px, 3vw, 30px); }
      .lc-m4-scope .lc-mono-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
        padding-bottom: 12px; margin-bottom: 18px;
        border-bottom: 1px solid var(--line, var(--m4-line));
        font-size: 13px;
      }
      .lc-m4-scope .lc-prose { max-width: 64ch; }
      .lc-m4-scope .lc-formula-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 12px;
        margin: 18px 0;
      }
      .lc-m4-scope .lc-formula-tray {
        padding: 12px 14px;
        display: flex; flex-direction: column; gap: 5px;
      }
      .lc-m4-scope .lc-formula-tray code {
        font-family: var(--font-mono, 'JetBrains Mono', monospace);
        font-size: 15px; font-weight: 700; color: var(--ink, var(--m4-ink));
      }
      .lc-m4-scope .lc-copy-btn { flex-shrink: 0; }
      .lc-m4-scope .lc-walkthrough { padding: 14px; margin: 18px 0; }
      .lc-m4-scope .lc-wt-stage {
        padding: 16px;
        background: var(--surface, var(--m4-surface));
        border: 1.5px solid var(--ink-line, var(--m4-ink-line));
        border-radius: 6px;
        margin: 10px 0;
      }
      .lc-m4-scope .lc-wt-big { font-size: 19px; font-weight: 700; color: var(--teal, #0D9482); display: block; margin: 6px 0; }
      .lc-m4-scope .lc-wt-controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .lc-m4-scope .lc-wt-controls input[type="range"] { flex: 1; min-width: 140px; accent-color: var(--teal, #0D9482); }
      .lc-m4-scope .lc-check-list { list-style: none; padding: 0; margin: 12px 0; display: flex; flex-direction: column; gap: 8px; max-width: 64ch; }
      .lc-m4-scope .lc-check-list li { display: flex; align-items: flex-start; gap: 8px; }
      .lc-m4-scope .lc-check-list li svg { color: var(--teal, #0D9482); flex-shrink: 0; margin-top: 3px; }
      .lc-m4-scope .lc-notes-list { display: flex; flex-direction: column; gap: 12px; margin: 18px 0; max-width: 64ch; }
      .lc-m4-scope .lc-note-row {
        display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: 12px;
        padding: 12px 14px;
        border: 1px solid var(--line, var(--m4-line));
        border-radius: 6px;
        background: var(--surface-alt, var(--m4-surface-alt));
      }
      .lc-m4-scope .lc-note-row.is-tip { border-left: 3px solid var(--amber, #D98B1C); }
      .lc-m4-scope .lc-note-num { font-weight: 700; font-size: 12.5px; color: var(--teal, #0D9482); padding-top: 2px; }
      .lc-m4-scope .lc-crosslinks {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px;
        margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--line, var(--m4-line));
      }

      /* 2. LABORATORIUM: Hardware Workbench 70/30 + Filmstrip Drawer */
      .lc-m4-scope .lc-sim-strip {
        display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 14px;
      }
      .lc-m4-scope .lc-filmstrip { padding: 14px; margin-bottom: 16px; }
      .lc-m4-scope .lc-film-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-top: 10px;
      }
      .lc-m4-scope .lc-film-item {
        padding: 10px 12px; color: var(--text, var(--m4-text));
        border: 1px solid var(--line, var(--m4-line)); border-radius: 6px;
        background: var(--surface, var(--m4-surface));
        display: flex; flex-direction: column; gap: 6px;
      }
      .lc-m4-scope .lc-film-item a.lc-film-link {
        text-decoration: none; color: inherit; display: flex; flex-direction: column; gap: 4px;
      }
      .lc-m4-scope .lc-film-item a.lc-film-link:hover strong { color: var(--teal, #0D9482); }
      .lc-m4-scope .lc-film-item details { font-size: 12.5px; border-top: 1px solid var(--line, var(--m4-line)); padding-top: 6px; }
      .lc-m4-scope .lc-film-item summary { cursor: pointer; font-weight: 600; color: var(--teal, #0D9482); }
      .lc-m4-scope .lc-film-item:hover { border-color: var(--ink-line, var(--m4-ink-line)); }
      .lc-m4-scope .lc-workbench-grid {
        display: grid;
        grid-template-columns: minmax(0, 7fr) minmax(270px, 3fr);
        gap: 18px;
        align-items: start;
      }
      .lc-m4-scope .lc-workbench-stage { overflow: hidden; }
      .lc-m4-scope .lc-viewport-box {
        min-height: 430px;
        background: var(--bg-well, var(--m4-bg-well));
        border-bottom: 1.5px solid var(--ink-line, var(--m4-ink-line));
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        padding: 24px; text-align: center; position: relative;
      }
      .lc-m4-scope .lc-viewport-box iframe {
        width: 100%; height: 470px; border: 0; display: block; background: var(--surface, var(--m4-surface));
      }
      .lc-m4-scope .lc-viewport-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
        padding: 10px 14px; font-size: 12.5px;
      }
      .lc-m4-scope .lc-clipboard { padding: 16px; }
      .lc-m4-scope .lc-step-check {
        display: flex; align-items: flex-start; gap: 10px; padding: 9px 10px;
        border: 1px solid var(--line, var(--m4-line)); border-radius: 6px; cursor: pointer;
        background: var(--surface-alt, var(--m4-surface-alt)); margin-bottom: 8px; font-size: 13.5px;
      }
      .lc-m4-scope .lc-step-check input { margin-top: 4px; accent-color: var(--teal, #0D9482); }
      .lc-m4-scope .lc-step-check.checked span.lc-step-txt { text-decoration: line-through; color: var(--muted, var(--m4-muted)); }

      /* 3. QUIZ ROOM: 680px Exam Desk + Vernier Ruler + Keycaps */
      .lc-m4-scope .lc-exam-desk { max-width: 680px; margin: 0 auto; }
      .lc-m4-scope .lc-matrix-row {
        display: grid; grid-template-columns: 32px minmax(0, 1fr) 90px auto auto; gap: 10px; align-items: center;
        padding: 10px 12px;
        border-bottom: 1px solid var(--line, var(--m4-line));
      }
      .lc-m4-scope .lc-matrix-row:last-child { border-bottom: 0; }
      .lc-m4-scope .lc-vernier {
        display: flex; align-items: center; gap: 8px; margin-bottom: 14px;
      }
      .lc-m4-scope .lc-vernier-track {
        flex: 1; display: grid; gap: 5px;
      }
      .lc-m4-scope .lc-vernier-seg {
        height: 10px; border-radius: 3px;
        background: var(--bg-well, var(--m4-bg-well));
        border: 1px solid var(--ink-line, var(--m4-ink-line));
      }
      .lc-m4-scope .lc-vernier-seg.done { background: var(--teal, #0D9482); }
      .lc-m4-scope .lc-vernier-seg.cur { background: var(--amber-bright, #F2A93B); }
      .lc-m4-scope .lc-q-plate { padding: 18px; margin-bottom: 14px; }
      .lc-m4-scope .lc-q-split {
        display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(180px, 1fr); gap: 16px; align-items: center; margin-top: 10px;
      }
      .lc-m4-scope .lc-q-diagram {
        padding: 8px; background: var(--surface-alt, var(--m4-surface-alt));
        border: 1px solid var(--line, var(--m4-line)); border-radius: 6px;
      }
      .lc-m4-scope .lc-opts-grid {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px;
      }
      .lc-m4-scope .lc-keycap-opt {
        display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; align-items: center;
        padding: 0; text-align: left;
        background: var(--surface, var(--m4-surface));
        color: var(--ink, var(--m4-ink));
        border: 1.5px solid var(--ink-line, var(--m4-ink-line));
        border-radius: 6px;
        box-shadow: 2px 2px 0 var(--shadow-ink, var(--m4-shadow-ink));
        cursor: pointer;
        font-size: 14.5px; font-weight: 500;
      }
      .lc-m4-scope .lc-keycap-opt:hover:not(:disabled) { transform: translate(-1px, -1px); box-shadow: 3px 3px 0 var(--shadow-ink, var(--m4-shadow-ink)); }
      .lc-m4-scope .lc-keycap-k {
        padding: 12px 0; text-align: center; font-weight: 700;
        border-right: 1px solid var(--line, var(--m4-line));
        background: var(--surface-alt, var(--m4-surface-alt));
        border-radius: 5px 0 0 5px;
      }
      .lc-m4-scope .lc-keycap-txt { padding: 10px 12px; }
      .lc-m4-scope .lc-keycap-mark { padding-right: 10px; }
      .lc-m4-scope .lc-keycap-opt.is-right { background: var(--teal, #0D9482); color: #FCFBF7; border-color: var(--ink-line, var(--m4-ink-line)); }
      .lc-m4-scope .lc-keycap-opt.is-right .lc-keycap-k { background: var(--navy, #0E2148); color: #FCFBF7; }
      .lc-m4-scope .lc-keycap-opt.is-wrong { background: var(--coral, #D65D45); color: #FCFBF7; }
      .lc-m4-scope .lc-keycap-opt.is-dim { opacity: 0.52; }
      .lc-m4-scope .lc-breakdown { padding: 16px; }
      .lc-m4-scope .lc-breakdown ol { margin: 10px 0 14px; padding-left: 20px; }

      /* 4. SEARCH INDEX DOSSIER */
      .lc-m4-scope .lc-search-bar { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
      .lc-m4-scope .lc-input {
        flex: 1 1 240px; padding: 9px 12px;
        font-family: var(--font-body, 'Inter', sans-serif); font-size: 14.5px;
        background: var(--surface, var(--m4-surface)); color: var(--ink, var(--m4-ink));
        border: 1.5px solid var(--ink-line, var(--m4-ink-line)); border-radius: 6px;
      }
      .lc-m4-scope .lc-track-shelf {
        display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
        margin-top: 16px;
      }
      .lc-m4-scope .lc-track-col { padding: 14px 16px; }
      .lc-m4-scope .lc-track-col + .lc-track-col { border-left: 1px solid var(--line, var(--m4-line)); }
      .lc-m4-scope .lc-track-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 8px 0; text-decoration: none; color: var(--text, var(--m4-text));
        border-bottom: 1px solid var(--line, var(--m4-line)); font-size: 13.5px;
      }
      .lc-m4-scope .lc-track-row:last-child { border-bottom: 0; }
      .lc-m4-scope .lc-track-row:hover strong { color: var(--teal, #0D9482); }

      /* 5. AUDITORIUM */
      .lc-m4-scope .lc-timetable { overflow-x: auto; }
      .lc-m4-scope .lc-hall-row {
        display: grid; grid-template-columns: minmax(180px, 1.5fr) 120px 100px 120px auto; gap: 12px; align-items: center;
        padding: 12px 16px; border-bottom: 1px solid var(--line, var(--m4-line));
      }
      .lc-m4-scope .lc-hall-row:last-child { border-bottom: 0; }
      .lc-m4-scope .lc-room-grid {
        display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(240px, 1fr); gap: 18px; margin-top: 16px; align-items: start;
      }
      .lc-m4-scope .lc-beam-bar {
        height: 14px; display: grid; grid-template-columns: repeat(20, 1fr); gap: 3px;
        padding: 3px; background: var(--bg-well, var(--m4-bg-well));
        border: 1.5px solid var(--ink-line, var(--m4-ink-line)); border-radius: 4px; margin: 10px 0;
      }
      .lc-m4-scope .lc-beam-bar i { display: block; height: 100%; background: var(--line, var(--m4-line)); border-radius: 1px; }
      .lc-m4-scope .lc-beam-bar i.on { background: var(--teal, #0D9482); }
      .lc-m4-scope .lc-beam-bar.is-break i.on { background: var(--amber, #D98B1C); }
      .lc-m4-scope .lc-qa-row { padding: 12px 0; border-bottom: 1px solid var(--line, var(--m4-line)); }
      .lc-m4-scope .lc-qa-row:last-child { border-bottom: 0; }
      .lc-m4-scope .lc-mono-avatar {
        width: 28px; height: 28px; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center;
        font-family: var(--font-mono, 'JetBrains Mono', monospace); font-size: 11px; font-weight: 700;
        border: 1.5px solid var(--ink-line, var(--m4-ink-line));
        flex-shrink: 0;
      }

      /* 6. PROFILE / FOCUS HEATMAP: Monograph Stat Strip + 4px 52-week Calendar */
      .lc-m4-scope .lc-stat-strip {
        display: grid; grid-template-columns: repeat(5, minmax(0, 1fr));
        margin: 16px 0;
      }
      .lc-m4-scope .lc-stat-cell { padding: 14px 16px; }
      .lc-m4-scope .lc-stat-cell + .lc-stat-cell { border-left: 1px solid var(--line, var(--m4-line)); }
      .lc-m4-scope .lc-stat-val { font-size: 1.55rem; font-weight: 700; color: var(--ink, var(--m4-ink)); display: block; line-height: 1.2; }
      .lc-m4-scope .lc-stat-lbl { font-size: 12px; color: var(--muted, var(--m4-muted)); text-transform: uppercase; letter-spacing: 0.04em; }
      .lc-m4-scope .lc-cal-scroll { overflow-x: auto; padding-bottom: 6px; }
      .lc-m4-scope .lc-cal-grid { display: flex; gap: 3px; }
      .lc-m4-scope .lc-cal-week { display: flex; flex-direction: column; gap: 3px; }
      .lc-m4-scope .lc-cal-cell {
        width: 11px; height: 11px; padding: 0; border: 1px solid var(--line, var(--m4-line));
        border-radius: 1px; background: var(--bg-well, var(--m4-bg-well)); cursor: pointer;
      }
      .lc-m4-scope .lc-cal-cell.l1 { background: #B8E3DB; border-color: #8BC9BE; }
      .lc-m4-scope .lc-cal-cell.l2 { background: #66C4B4; border-color: #3EA695; }
      .lc-m4-scope .lc-cal-cell.l3 { background: #14C2A3; border-color: #0D9482; }
      .lc-m4-scope .lc-cal-cell.l4 { background: #0D9482; border-color: #0E2148; }
      .lc-m4-scope .lc-cal-cell.l5 { background: #0E2148; border-color: #0E2148; }
      [data-theme="dark"] .lc-m4-scope .lc-cal-cell.l1 { background: #123735; border-color: #1A4E4B; }
      [data-theme="dark"] .lc-m4-scope .lc-cal-cell.l2 { background: #135852; border-color: #1B776F; }
      [data-theme="dark"] .lc-m4-scope .lc-cal-cell.l3 { background: #0D9482; border-color: #14C2A3; }
      [data-theme="dark"] .lc-m4-scope .lc-cal-cell.l4 { background: #14C2A3; border-color: #5EEAD4; }
      [data-theme="dark"] .lc-m4-scope .lc-cal-cell.l5 { background: #F2A93B; border-color: #FCFBF7; }
      .lc-m4-scope .lc-cal-cell.selected { outline: 2px solid var(--amber, #D98B1C); outline-offset: 1px; }

      /* 7. CAFE: Recessed Tabletop Mat + Ceramic Tiles + Slim Menu */
      .lc-m4-scope .lc-cafe-grid {
        display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(260px, 0.9fr); gap: 18px; align-items: start;
      }
      .lc-m4-scope .lc-playmat {
        padding: 18px;
        border: 1.5px solid var(--ink-line, var(--m4-ink-line));
        border-radius: 8px;
        background: var(--bg-well, var(--m4-bg-well));
      }
      .lc-m4-scope .lc-tile-grid {
        display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 14px;
      }
      .lc-m4-scope .lc-ceramic-tile {
        height: 88px; padding: 8px; cursor: pointer;
        border: 1.5px solid var(--ink-line, var(--m4-ink-line));
        border-radius: 6px;
        box-shadow: 2px 2px 0 var(--shadow-ink, var(--m4-shadow-ink));
        background: var(--navy, #0E2148);
        color: #FCFBF7;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
        font-weight: 700; text-align: center;
      }
      .lc-m4-scope .lc-ceramic-tile.is-open,
      .lc-m4-scope .lc-ceramic-tile.is-done {
        background: var(--surface, var(--m4-surface));
        color: var(--ink, var(--m4-ink));
      }
      .lc-m4-scope .lc-ceramic-tile.is-done {
        border-color: var(--teal, #0D9482);
        color: var(--teal, #0D9482);
      }

      /* 8. ABOUT */
      .lc-m4-scope .lc-pipeline-grid {
        display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 16px 0;
      }
      .lc-m4-scope .lc-pipe-col { padding: 18px; }
      .lc-m4-scope .lc-pipe-col + .lc-pipe-col { border-left: 1px solid var(--line, var(--m4-line)); }
      .lc-m4-scope .lc-tiers-grid {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;
      }

      /* Responsive */
      @media (max-width: 900px) {
        .lc-m4-scope .lc-classroom-grid,
        .lc-m4-scope .lc-workbench-grid,
        .lc-m4-scope .lc-room-grid,
        .lc-m4-scope .lc-cafe-grid,
        .lc-m4-scope .lc-track-shelf,
        .lc-m4-scope .lc-pipeline-grid,
        .lc-m4-scope .lc-tiers-grid { grid-template-columns: 1fr; }
        .lc-m4-scope .lc-syllabus-rail { position: static; }
        .lc-m4-scope .lc-track-col + .lc-track-col,
        .lc-m4-scope .lc-pipe-col + .lc-pipe-col { border-left: 0; border-top: 1px solid var(--line, var(--m4-line)); }
        .lc-m4-scope .lc-stat-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .lc-m4-scope .lc-stat-cell + .lc-stat-cell { border-left: 0; border-top: 1px solid var(--line, var(--m4-line)); }
      }
      @media (max-width: 620px) {
        .lc-m4-scope .lc-q-split,
        .lc-m4-scope .lc-opts-grid,
        .lc-m4-scope .lc-matrix-row,
        .lc-m4-scope .lc-hall-row { grid-template-columns: 1fr; }
        .lc-m4-scope .lc-tile-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      }
    `;
    document.head.appendChild(st);
  }

  window._LCM4 = {
    esc, pct, topicById, simById, safeIcon,
    getUser, getMastery, updateMastery, getActivity, logActivity,
    getDone, markDone, getLabChecklist, setLabChecklist, getFieldNote, setFieldNote,
    timerState, stopAmbient, petReact, toast, onLeave, requireAuth, confetti, sfx,
    ensureStyles
  };

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    } catch (e) {}
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        const p = navigator.clipboard.writeText(text);
        if (p && typeof p.catch === 'function') p.catch(() => fallbackCopy(text));
        return;
      } catch (e) {}
    }
    fallbackCopy(text);
  }

  /* =====================================================================
     1. THE CLASSROOM (Syllabus Ledger 01-08 + Open Textbook Monograph)
     ===================================================================== */
  function renderClassroom(selectedId) {
    ensureStyles();
    const t = topicById(selectedId);
    if (!t) return null;
    if (window.Store && Store.write) Store.write('lastTopic', t.id);

    const m = getMastery();
    const doneList = getDone();
    const isDone = doneList.includes(t.id);
    const idx = D.topics.indexOf(t);
    const next = D.topics[(idx + 1) % D.topics.length];
    const sims = t.sims.map(simById).filter(Boolean);
    const diag = window.Diagrams ? Diagrams.forTopic(t.id) : { html: '', mount: null };

    const ledgerHtml = (filterLevel, latestDone) => {
      const activeDone = Array.isArray(latestDone) ? latestDone : getDone();
      return D.topics
        .filter((u) => filterLevel === 'All' || u.level === filterLevel)
        .map((u) => {
          const uIdx = D.topics.indexOf(u) + 1;
          const uDone = activeDone.includes(u.id);
          const uPct = pct(m[u.id] ?? 0);
          return `
          <a class="lc-ledger-row ${u.id === t.id ? 'active' : ''}" href="#/classroom/${u.id}" data-unit="${u.id}">
            <span class="lc-ledger-num mono">${String(uIdx).padStart(2, '0')}</span>
            <span>
              <span class="lc-ledger-title">${esc(u.title)}</span>
              <span class="lc-ledger-sub">${esc(u.unit)} · ${u.minutes} min · ${esc(u.level)}</span>
            </span>
            <span class="lc-ledger-pct mono">${uDone ? safeIcon('check') : ''} ${uPct}</span>
          </a>`;
        }).join('');
    };

    const html = `
      <div class="lc-m4-scope lc-classroom">
        <header class="lc-room-head">
          <div>
            <span class="lc-badge">${safeIcon('book')} THE CLASSROOM</span>
            <h1>Open Textbook &amp; Syllabus Ledger</h1>
            <p class="lc-room-sub">01–08 pre-generated study monographs with interactive chemistry apparatus, formula trays, and cached visual walkthroughs.</p>
          </div>
          <div class="lc-head-meta">
            <span class="lc-badge lc-badge--teal">${D.topics.length} UNITS CACHED</span>
            <span class="lc-badge mono" id="lc-done-badge">${doneList.length}/${D.topics.length} COMPLETE</span>
          </div>
        </header>

        <div class="lc-classroom-grid">
          <aside class="lc-plate lc-syllabus-rail" aria-label="Syllabus Ledger">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <strong class="mono" style="font-size:12px;letter-spacing:0.04em;">SYLLABUS LEDGER</strong>
              <span class="mono muted" style="font-size:11.5px;">01–08</span>
            </div>
            <div class="lc-rail-filters" id="lc-lvl-filters">
              ${['All', 'Intro', 'Core', 'Advanced'].map((f, i) => `<button type="button" class="lc-btn lc-btn--sm ${i === 0 ? 'lc-btn--teal' : ''}" data-level="${f}">${f}</button>`).join('')}
            </div>
            <nav class="lc-ledger-list" id="lc-ledger-list">
              ${ledgerHtml('All')}
            </nav>
          </aside>

          <article class="lc-plate lc-monograph">
            <div class="lc-mono-bar">
              <div class="mono" style="font-size:12.5px;">
                <a href="#/" style="color:inherit;text-decoration:none;">Campus</a> / <span>${esc(t.unit)}</span> / <strong>Lesson ${String(idx + 1).padStart(2, '0')}</strong>
              </div>
              <div class="lc-head-meta">
                <span class="lc-badge">${safeIcon('clock')} ${t.minutes} min</span>
                <span class="lc-badge lc-badge--teal">${safeIcon('bolt')} CACHED · 0 AI CALLS</span>
              </div>
            </div>

            <h2 style="font-size:clamp(1.45rem,2.4vw,1.95rem);margin-bottom:8px;">${esc(t.title)}</h2>
            <p class="lc-prose" style="font-weight:500;margin:0 0 8px;">${esc(t.tagline)}</p>
            <p class="lc-prose muted" style="margin:0 0 14px;">${esc(t.summary)}</p>

            <!-- Interactive Chemistry Diagram -->
            <div id="lc-topic-diagram">${diag.html}</div>

            <!-- Recessed Copyable Formula Trays -->
            <h3 style="font-size:1rem;margin-top:20px;">Formula Reference Trays</h3>
            <div class="lc-formula-grid">
              ${t.formulas.map((f) => `
                <div class="lc-well lc-formula-tray">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <span class="mono muted" style="font-size:11px;text-transform:uppercase;">${esc(f.name)}</span>
                    <button type="button" class="lc-btn lc-btn--sm copy-btn lc-copy-btn" data-copy="${esc(f.eq.replace(/<[^>]+>/g, ''))}" aria-label="Copy formula ${esc(f.name)}">${safeIcon('copy', 'file')} <span>Copy</span></button>
                  </div>
                  <code>${f.eq}</code>
                  <span class="muted" style="font-size:12px;">${f.note}</span>
                </div>`).join('')}
            </div>

            <!-- Key Points -->
            <hr class="lc-divider"/>
            <h3 style="font-size:1rem;">Key Takeaways</h3>
            <ul class="lc-check-list">
              ${t.keyPoints.map((k) => `<li>${safeIcon('check')}<span>${esc(k)}</span></li>`).join('')}
            </ul>

            <!-- Cached Visual Walkthrough Player -->
            <div class="lc-well lc-walkthrough" id="lc-wt">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="lc-badge lc-badge--teal">${safeIcon('bolt')} CACHED WALKTHROUGH · ${t.video.scenes.length * 5}s</span>
                <strong style="font-size:13.5px;">${esc(t.video.title)}</strong>
              </div>
              <div class="lc-wt-stage">
                <span class="mono muted" id="lc-wt-step" style="font-size:11.5px;">SCENE 01 / ${String(t.video.scenes.length).padStart(2, '0')}</span>
                <span class="lc-wt-big mono" id="lc-wt-big">${esc(t.video.scenes[0].big)}</span>
                <span id="lc-wt-cap" style="font-size:14px;">${esc(t.video.scenes[0].cap)}</span>
              </div>
              <div class="lc-wt-controls">
                <button type="button" class="lc-btn lc-btn--teal lc-btn--sm" id="lc-wt-play">${safeIcon('play')} <span>Play</span></button>
                <input type="range" id="lc-wt-scrub" min="0" max="${t.video.scenes.length * 5000}" step="50" value="0" aria-label="Walkthrough timeline"/>
                <span class="mono" id="lc-wt-time" style="font-size:12px;">0:00 / 0:${String(t.video.scenes.length * 5).padStart(2, '0')}</span>
              </div>
            </div>

            <!-- Numbered Notes -->
            <h3 style="font-size:1rem;">Structured Monograph Notes</h3>
            <div class="lc-notes-list">
              ${t.notes.map((n, nIdx) => `
                <div class="lc-note-row ${n.tip ? 'is-tip' : ''}">
                  <span class="lc-note-num mono">${n.tip ? 'TIP' : String(nIdx + 1).padStart(2, '0')}</span>
                  <div>
                    <strong style="display:block;margin-bottom:4px;">${esc(n.h)}</strong>
                    <p style="margin:0;">${esc(n.p)}</p>
                    ${n.list ? `<ul style="margin:8px 0 0;padding-left:18px;">${n.list.map((li) => `<li class="mono" style="font-size:13px;">${esc(li)}</li>`).join('')}</ul>` : ''}
                  </div>
                </div>`).join('')}
            </div>

            <!-- Completion & Cross-Links -->
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:20px;">
              <button type="button" class="lc-btn ${isDone ? 'lc-btn--teal' : 'lc-btn--primary'}" id="markDone" data-act="done">
                ${safeIcon('check')} ${isDone ? 'Completed' : 'Mark lesson complete'}
              </button>
              <a class="lc-btn" href="#/classroom/${next.id}">Next: ${esc(next.title)} ${safeIcon('arrowRight')}</a>
            </div>

            <div class="lc-crosslinks">
              ${sims.length ? `<a class="lc-btn" href="#/lab/${sims[0].id}">${safeIcon('flask')} Lab: ${esc(sims[0].title)}</a>` : ''}
              <a class="lc-btn lc-btn--amber" href="#/quiz?topic=${t.id}">${safeIcon('target')} Quiz: ${esc(t.title)}</a>
              <a class="lc-btn" href="#/search?q=${encodeURIComponent(t.title)}">${safeIcon('search')} Index Dossier</a>
            </div>
          </article>
        </div>
      </div>`;

    return {
      html,
      mount(el) {
        petReact('happy', 'Loaded ' + t.title + '. Try the interactive diagram and formula trays.');

        // Mount interactive diagram
        if (diag.mount) {
          const dHost = el.querySelector('#lc-topic-diagram');
          if (dHost) diag.mount(dHost);
        }

        // Level filter in Syllabus Ledger
        let activeLevel = 'All';
        el.querySelectorAll('#lc-lvl-filters [data-level]').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeLevel = btn.dataset.level;
            el.querySelectorAll('#lc-lvl-filters [data-level]').forEach((b) => b.classList.toggle('lc-btn--teal', b === btn));
            el.querySelector('#lc-ledger-list').innerHTML = ledgerHtml(activeLevel);
          });
        });

        // Copyable formula trays
        el.querySelectorAll('.copy-btn[data-copy]').forEach((btn) => {
          let resetTimer = null;
          btn.addEventListener('click', () => {
            const text = btn.dataset.copy || '';
            copyToClipboard(text);
            btn.classList.add('lc-btn--teal');
            btn.innerHTML = safeIcon('check') + ' <span>Copied</span>';
            if (resetTimer) clearTimeout(resetTimer);
            resetTimer = setTimeout(() => {
              btn.classList.remove('lc-btn--teal');
              btn.innerHTML = safeIcon('copy', 'file') + ' <span>Copy</span>';
            }, 1800);
            toast('Formula copied: ' + text, 'navy');
            petReact('happy', 'Formula copied to your clipboard.');
          });
        });

        // Mark Complete
        const doneBtn = el.querySelector('#markDone');
        doneBtn.addEventListener('click', () => {
          const updated = markDone(t.id);
          doneBtn.className = 'lc-btn lc-btn--teal';
          doneBtn.innerHTML = safeIcon('check') + ' Completed';
          const badge = el.querySelector('#lc-done-badge');
          if (badge) badge.textContent = updated.length + '/' + D.topics.length + ' COMPLETE';
          const ledger = el.querySelector('#lc-ledger-list');
          if (ledger) ledger.innerHTML = ledgerHtml(activeLevel, updated);
          toast('Unit marked complete', 'teal');
          confetti(doneBtn);
          petReact('happy', 'Unit complete! Head to the Quiz Room to lock it in.');
        });

        // Cached visual walkthrough player
        const scenes = t.video.scenes;
        const SEG = 5000;
        const TOTAL = scenes.length * SEG;
        let playing = false, elapsed = 0, lastTs = 0, raf = null;

        const playBtn = el.querySelector('#lc-wt-play');
        const scrub = el.querySelector('#lc-wt-scrub');
        const stepEl = el.querySelector('#lc-wt-step');
        const bigEl = el.querySelector('#lc-wt-big');
        const capEl = el.querySelector('#lc-wt-cap');
        const timeEl = el.querySelector('#lc-wt-time');

        function renderWt(ms) {
          elapsed = Math.max(0, Math.min(TOTAL, ms));
          const i = Math.min(scenes.length - 1, Math.floor(elapsed / SEG));
          stepEl.textContent = 'SCENE ' + String(i + 1).padStart(2, '0') + ' / ' + String(scenes.length).padStart(2, '0');
          bigEl.textContent = scenes[i].big;
          capEl.textContent = scenes[i].cap;
          scrub.value = Math.round(elapsed);
          const s = Math.floor(elapsed / 1000);
          timeEl.textContent = '0:' + String(s).padStart(2, '0') + ' / 0:' + String(TOTAL / 1000).padStart(2, '0');
        }
        function stopWt() {
          playing = false;
          if (raf) cancelAnimationFrame(raf);
          raf = null;
          playBtn.innerHTML = safeIcon('play') + ' <span>Play</span>';
        }
        function tickWt(ts) {
          if (!playing) return;
          if (!lastTs) lastTs = ts;
          const dt = Math.min(100, ts - lastTs);
          lastTs = ts;
          elapsed += dt;
          if (elapsed >= TOTAL) {
            renderWt(TOTAL);
            stopWt();
            return;
          }
          renderWt(elapsed);
          raf = requestAnimationFrame(tickWt);
        }

        playBtn.addEventListener('click', () => {
          if (playing) { stopWt(); return; }
          if (elapsed >= TOTAL) elapsed = 0;
          playing = true;
          lastTs = 0;
          playBtn.innerHTML = safeIcon('pause') + ' <span>Pause</span>';
          petReact('thinking', 'Walking through ' + t.title + ' step by step.');
          raf = requestAnimationFrame(tickWt);
        });
        const onScrub = () => {
          stopWt();
          renderWt(+scrub.value);
        };
        scrub.addEventListener('input', onScrub);
        scrub.addEventListener('change', onScrub);
        onLeave(stopWt);
      }
    };
  }

  function classroom() {
    const last = window.Store && Store.read ? Store.read('lastTopic', D.topics[0].id) : D.topics[0].id;
    return renderClassroom(topicById(last) ? last : D.topics[0].id);
  }
  function lesson(id) {
    return renderClassroom(id) || window.ViewsCampus.notFound();
  }

  /* =====================================================================
     2. LABORATORIUM (70/30 Hardware Workbench Console + Filmstrip Drawer)
     ===================================================================== */
  const WORKSHEETS = {
    'balancing-chemical-equations': {
      obj: 'Balance chemical equations by conserving atoms on both sides.',
      steps: ['Open "Introduction" and select "Make Ammonia".', 'Adjust coefficients until both pans on the balance scale level.', 'Switch to "Game" mode and solve Level 2.'],
      q: 'Why can you not change subscripts to balance an equation?',
      a: 'Subscripts define the chemical identity itself (H₂O vs H₂O₂); only coefficients may change.'
    },
    'reactants-products-and-leftovers': {
      obj: 'Discover limiting reagents by comparing molecules and leftovers.',
      steps: ['Start in "Sandwiches" (2 bread + 1 cheese -> 1 sandwich).', 'Vary reactant quantities and predict the limiting ingredient.', 'Switch to "Molecules" and test real chemical reactions.'],
      q: 'With 10 bread slices and 3 cheese slices, which is limiting?',
      a: 'Cheese — 3 cheese slices make 3 sandwiches using 6 bread, leaving 4 bread in excess.'
    },
    'acid-base-solutions': {
      obj: 'Compare strong vs weak acids with pH meter, paper, and conductivity.',
      steps: ['Select "Strong Acid" and record the pH meter reading.', 'Switch to "Weak Acid" at the same initial concentration.', 'Compare the conductivity bulb brightness between both solutions.'],
      q: 'Why does a weak acid conduct less current at equal molarity?',
      a: 'Weak acids ionize only partially, producing far fewer mobile H₃O⁺ and A⁻ ions.'
    },
    'ph-scale': {
      obj: 'Measure pH across everyday solutions and test 10x dilution shifts.',
      steps: ['Load "Coffee" and record its starting pH.', 'Add water using the faucet and observe pH drifting toward 7.0.', 'Test "Drain Cleaner" and compare [OH⁻] vs [H₃O⁺].'],
      q: 'Diluting a strong acid by 10x shifts its pH by how much?',
      a: 'Approximately +1.0 pH unit, because the pH scale is base-10 logarithmic.'
    },
    'build-an-atom': {
      obj: 'Construct neutral atoms, isotopes, and ions from subatomic particles.',
      steps: ['Add 6 protons to establish Carbon (Z = 6).', 'Add 6 neutrons, then add 2 more neutrons to observe Carbon-14.', 'Add electrons until net charge equals 0, then test an ion.'],
      q: 'Which particle alone determines the element identity?',
      a: 'Protons (atomic number Z). Changing neutrons creates isotopes; changing electrons creates ions.'
    },
    'molecule-shapes': {
      obj: 'Explore 3D VSEPR electron-domain geometry and bond-angle compression.',
      steps: ['Add 4 single bonds to the central atom and observe 109.5°.', 'Replace one bond with a lone pair and note the squeezed angle.', 'Compare "Model" vs "Real Molecules" using H₂O and CO₂.'],
      q: 'Why is the H–O–H angle in water (104.5°) smaller than 109.5°?',
      a: 'Water has two lone pairs, which repel bonding pairs more strongly than bonds repel each other.'
    },
    'gas-properties': {
      obj: 'Verify Boyle’s and Charles’s laws using a live particle chamber.',
      steps: ['Pump 100 heavy particles into the chamber and read initial pressure.', 'Drag the left wall inward (halve V at fixed T) and observe P double.', 'Raise temperature using the heater and track wall-collision frequency.'],
      q: 'At constant V and n, why does heating raise gas pressure?',
      a: 'Higher temperature increases average particle speed, producing harder and more frequent wall collisions.'
    },
    'concentration': {
      obj: 'Track molarity (c = n / V) during solute addition and evaporation.',
      steps: ['Shake Drink Mix solute into 0.50 L water and read molarity.', 'Open the drain and add water to dilute the solution.', 'Use the bottom evaporator slider and observe concentration climb until saturation.'],
      q: 'Once a solution is saturated, what happens if you add more solid?',
      a: 'Molarity stays constant at the solubility limit while undissolved crystals settle at the bottom.'
    },
    'states-of-matter': {
      obj: 'Compare solid, liquid, and gas particle motion across phase transitions.',
      steps: ['Select Neon and view Solid, Liquid, and Gas presets.', 'Cool the sample near 0 K and observe lattice vibration.', 'Add heat steadily and note when intermolecular attractions break.'],
      q: 'What distinguishes liquid particles from gas particles at the molecular scale?',
      a: 'Liquid particles remain closely packed while sliding past each other; gas particles move independently across the container.'
    }
  };

  const DEMO_NOTES = [
    'Potassium iodide catalyzes rapid H₂O₂ decomposition into O₂ gas and steam trapped in dish soap.',
    'Phenolphthalein stays clear in acid and turns faint permanent pink at the pH 8.2 endpoint.',
    'Excited valence electrons emit characteristic photon wavelengths as they drop back to lower shells.',
    'Iodine remains colourless until thiosulfate is consumed, then starch traps triiodide as deep blue-black.',
    'Group 1 reactivity increases down the column because the outer s-electron is further from the nucleus.',
    'Passing DC current splits H₂O into 2 volumes H₂ at the cathode and 1 volume O₂ at the anode.'
  ];

  function renderWorkbench(simId, showDemos) {
    ensureStyles();
    const s = simById(simId);
    if (!s) return null;
    if (window.Store && Store.write) Store.write('lastSim', s.id);

    const t = topicById(s.topic) || D.topics[0];
    const w = WORKSHEETS[s.id];
    const checks = getLabChecklist(s.id);

    const html = `
      <div class="lc-m4-scope lc-lab">
        <header class="lc-room-head">
          <div>
            <span class="lc-badge">${safeIcon('flask')} THE LABORATORIUM</span>
            <h1>Hardware Workbench Console</h1>
            <p class="lc-room-sub">Click-to-launch PhET simulations paired directly to a persisted 3-step Lab Clipboard — zero auto-loading iframes.</p>
          </div>
          <div class="lc-head-meta" role="tablist" aria-label="Laboratorium mode">
            <button type="button" role="tab" aria-selected="${!showDemos}" class="lc-btn lc-btn--sm ${!showDemos ? 'lc-btn--teal active' : ''}" data-tab="sims" id="lc-tab-sims">
              ${safeIcon('flask')} PhET Simulations (${D.sims.length})
            </button>
            <button type="button" role="tab" aria-selected="${showDemos}" class="lc-btn lc-btn--sm ${showDemos ? 'lc-btn--amber active' : ''}" data-tab="demos" id="lc-tab-demos">
              ${safeIcon('video')} Lab Demonstrations (${D.labVideos.length})
            </button>
          </div>
        </header>

        <!-- Toggleable Lab Demo Filmstrip Drawer -->
        <section class="lc-well lc-filmstrip" id="lc-filmstrip" ${showDemos ? '' : 'hidden'}>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <strong class="mono" style="font-size:12px;">CURATED LAB DEMONSTRATIONS · REACTION NOTES &amp; CLIPS</strong>
            <button type="button" class="lc-btn lc-btn--sm" id="lc-close-demos">${safeIcon('x')} Hide Demos</button>
          </div>
          <div class="lc-film-grid">
            ${D.labVideos.map((v, vIdx) => `
              <div class="lc-film-item">
                <a class="lc-film-link" href="${v.url}" target="_blank" rel="noopener">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                    <span class="lc-badge">${safeIcon(v.icon || 'video')} ${esc(v.d)}</span>
                    ${safeIcon('external')}
                  </div>
                  <strong style="font-size:13.5px;color:var(--ink,var(--m4-ink));">${esc(v.t)}</strong>
                  <span class="muted" style="font-size:12px;">${esc(v.ch)}</span>
                </a>
                <details>
                  <summary class="mono">Key observation &amp; explanation</summary>
                  <p style="margin:6px 0 0;">${esc(DEMO_NOTES[vIdx] || '')}</p>
                </details>
              </div>`).join('')}
          </div>
        </section>

        <!-- 9-Sim Selector Strip -->
        <div class="lc-sim-strip" role="navigation" aria-label="Simulation Selector">
          ${D.sims.map((item) => `
            <a href="#/lab/${item.id}" class="lc-btn lc-btn--sm ${item.id === s.id ? 'lc-btn--teal' : ''}" data-sim="${item.id}">
              <span class="mono">${esc(item.glyph)}</span> ${esc(item.title)}
            </a>`).join('')}
        </div>

        <!-- 70% Viewport / 30% Lab Clipboard Split -->
        <div class="lc-workbench-grid">
          <section class="lc-plate lc-workbench-stage">
            <div class="lc-viewport-box" id="lc-sim-frame">
              <span class="lc-badge lc-badge--teal mono">${esc(t.title)} · ~${s.mins} min</span>
              <div class="mono" style="font-size:2.2rem;font-weight:700;margin:10px 0 4px;color:var(--ink,var(--m4-ink));">${esc(s.glyph)}</div>
              <h2 style="font-size:1.45rem;margin-bottom:8px;">${esc(s.title)}</h2>
              <p class="lc-prose muted" style="margin:0 0 18px;max-width:50ch;">${esc(s.desc)}</p>
              <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
                <button type="button" class="lc-btn lc-btn--teal" id="lc-launch-sim">${safeIcon('play')} Launch Simulation (~4 MB)</button>
                <a class="lc-btn" href="${s.url}" target="_blank" rel="noopener">${safeIcon('external')} Open PhET Direct</a>
              </div>
              <span class="mono muted" style="font-size:11.5px;margin-top:12px;">Click-to-launch preserves mobile data &amp; works offline cleanly.</span>
            </div>
            <div class="lc-viewport-bar">
              <span class="muted">Simulation by <a href="https://phet.colorado.edu" target="_blank" rel="noopener" style="color:inherit;">PhET Interactive Simulations</a> (CC-BY 4.0)</span>
              <button type="button" class="lc-btn lc-btn--sm" id="lc-sim-fs">${safeIcon('expand')} Fullscreen</button>
            </div>
          </section>

          <aside class="lc-plate lc-clipboard">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
              <span class="lc-badge">LAB CLIPBOARD</span>
              <span class="mono muted" style="font-size:11.5px;" id="lc-clip-count">${Object.values(checks).filter(Boolean).length}/3</span>
            </div>
            <h3 style="font-size:1rem;margin-bottom:6px;">Objective</h3>
            <p style="margin:0 0 14px;font-size:14px;">${esc(w.obj)}</p>

            <h3 style="font-size:1rem;margin-bottom:8px;">Procedure</h3>
            <div id="lc-steps-wrap">
              ${w.steps.map((stepTxt, i) => `
                <label class="lc-step-check ${checks[i] ? 'checked' : ''}">
                  <input type="checkbox" data-step="${i}" ${checks[i] ? 'checked' : ''}/>
                  <span class="mono" style="font-weight:700;color:var(--teal,#0D9482);">${i + 1}.</span>
                  <span class="lc-step-txt">${esc(stepTxt)}</span>
                </label>`).join('')}
            </div>

            <hr class="lc-divider"/>
            <h3 style="font-size:1rem;margin-bottom:6px;">Think About It</h3>
            <p style="margin:0 0 8px;font-size:14px;">${esc(w.q)}</p>
            <details style="font-size:13.5px;">
              <summary class="mono" style="cursor:pointer;font-weight:700;color:var(--teal,#0D9482);">Reveal explanation</summary>
              <p style="margin:8px 0 0;">${esc(w.a)}</p>
            </details>

            <hr class="lc-divider"/>
            <a class="lc-btn lc-btn--full" href="#/classroom/${t.id}">${safeIcon('book')} Review ${esc(t.title)} Lesson</a>
          </aside>
        </div>
      </div>`;

    return {
      html,
      mount(el) {
        petReact('thinking', 'Check off each lab step as you experiment.');
        const drawer = el.querySelector('#lc-filmstrip');
        const tabSims = el.querySelector('[data-tab="sims"]');
        const tabDemos = el.querySelector('[data-tab="demos"]');
        const closeBtn = el.querySelector('#lc-close-demos');

        const setDrawer = (open) => {
          drawer.hidden = !open;
          if (tabSims) {
            tabSims.classList.toggle('lc-btn--teal', !open);
            tabSims.classList.toggle('active', !open);
            tabSims.setAttribute('aria-selected', String(!open));
          }
          if (tabDemos) {
            tabDemos.classList.toggle('lc-btn--amber', open);
            tabDemos.classList.toggle('active', open);
            tabDemos.setAttribute('aria-selected', String(open));
          }
        };
        if (tabSims) tabSims.addEventListener('click', () => setDrawer(false));
        if (tabDemos) tabDemos.addEventListener('click', () => setDrawer(true));
        if (closeBtn) closeBtn.addEventListener('click', () => setDrawer(false));

        // Click-to-launch PhET iframe with clean fallback
        const frame = el.querySelector('#lc-sim-frame');
        const launchBtn = el.querySelector('#lc-launch-sim');
        launchBtn.addEventListener('click', () => {
          frame.style.padding = '0';
          frame.innerHTML = `
            <div style="width:100%;padding:8px 12px;background:var(--surface-alt,var(--m4-surface-alt));border-bottom:1px solid var(--line,var(--m4-line));display:flex;justify-content:space-between;align-items:center;font-size:12px;">
              <span class="mono">PhET Bench Active · ${esc(s.title)}</span>
              <a href="${s.url}" target="_blank" rel="noopener" class="mono" style="color:var(--teal,#0D9482);">Open externally if offline</a>
            </div>
            <iframe src="${s.url}" title="${esc(s.title)}" allowfullscreen loading="lazy"></iframe>`;
          petReact('happy', 'Bench warmed up! Change one variable at a time.');
        });

        el.querySelector('#lc-sim-fs').addEventListener('click', () => {
          if (frame.requestFullscreen) frame.requestFullscreen();
        });

        // Persisted 3-step checklist
        el.querySelectorAll('[data-step]').forEach((cb) => {
          cb.addEventListener('change', () => {
            const idx = +cb.dataset.step;
            setLabChecklist(s.id, idx, cb.checked);
            cb.closest('.lc-step-check').classList.toggle('checked', cb.checked);
            const cur = getLabChecklist(s.id);
            const doneCount = [0, 1, 2].filter((k) => !!cur[k]).length;
            el.querySelector('#lc-clip-count').textContent = doneCount + '/3';
            if (cb.checked) {
              petReact(doneCount === 3 ? 'cheer' : 'happy', doneCount === 3 ? 'All 3 lab steps verified!' : 'Step ' + (idx + 1) + ' checked off.');
            }
          });
        });
      }
    };
  }

  function lab(tab) {
    const last = window.Store && Store.read ? Store.read('lastSim', D.sims[0].id) : D.sims[0].id;
    const simId = simById(last) ? last : D.sims[0].id;
    return renderWorkbench(simId, tab === 'demos');
  }
  function sim(id) {
    const showDemos = typeof location !== 'undefined' && location.hash.includes('tab=demos');
    return renderWorkbench(id, showDemos) || window.ViewsCampus.notFound();
  }

  /* =====================================================================
     3. QUIZ ROOM (680px Exam Desk + Vernier Ruler + Keycaps 1-4)
     ===================================================================== */
  let Q = null;
  let activeQuizKeyHandler = null;

  function quiz(params) {
    ensureStyles();
    const m = getMastery();
    const sorted = D.topics.slice().sort((a, b) => (m[a.id] ?? 0) - (m[b.id] ?? 0));
    const qCounts = {};
    D.topics.forEach((t) => { qCounts[t.id] = D.questions.filter((q) => q.topic === t.id).length; });
    const weakTopics = sorted.filter((t) => qCounts[t.id] > 0).slice(0, 2);

    const html = `
      <div class="lc-m4-scope lc-quiz">
        <div class="lc-exam-desk" id="lc-quiz-desk">
          <header class="lc-room-head">
            <div>
              <span class="lc-badge">${safeIcon('target')} THE QUIZ ROOM</span>
              <h1>Adaptive Exam Desk</h1>
              <p class="lc-room-sub">Tactile A–D keycaps (<span class="mono">1–4</span> hotkeys), inline chemistry schematics, and worked step-by-step breakdowns.</p>
            </div>
            <div class="lc-head-meta">
              <span class="lc-badge mono">${D.questions.length} QUESTIONS</span>
            </div>
          </header>

          <section class="lc-plate" style="padding:18px;margin-bottom:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <span class="lc-badge lc-badge--amber">ADAPTIVE ENGINE READY</span>
                <h2 style="font-size:1.25rem;margin-top:8px;">Start Adaptive 5-Question Set</h2>
                <p class="muted" style="margin:4px 0 0;font-size:14px;">
                  Targets your lowest mastery units${weakTopics.length ? ': <strong>' + weakTopics.map((w) => esc(w.title)).join(' &amp; ') + '</strong>' : ''}.
                </p>
              </div>
              <button type="button" class="lc-btn lc-btn--amber" id="lc-start-adaptive">${safeIcon('play')} Start Adaptive Set</button>
            </div>
          </section>

          <section class="lc-plate" style="overflow:hidden;">
            <div style="padding:12px 14px;background:var(--surface-alt,var(--m4-surface-alt));border-bottom:1px solid var(--line,var(--m4-line));display:flex;justify-content:space-between;align-items:center;">
              <strong class="mono" style="font-size:12px;">DIAGNOSTIC MATRIX · ALL 8 UNITS</strong>
              <span class="mono muted" style="font-size:11.5px;">${getUser() ? 'SYNCED TO ACCOUNT' : 'LOCAL DEVICE'}</span>
            </div>
            <div>
              ${sorted.map((t, idx) => {
                const v = m[t.id] ?? 0;
                const cnt = qCounts[t.id];
                const isWeak = idx < 2;
                return `
                  <div class="lc-matrix-row">
                    <span class="mono muted" style="font-size:12px;">${String(D.topics.indexOf(t) + 1).padStart(2, '0')}</span>
                    <div>
                      <strong style="font-size:14px;color:var(--ink,var(--m4-ink));">${esc(t.title)}</strong>
                      ${isWeak ? '<span class="lc-badge lc-badge--coral" style="margin-left:6px;padding:1px 5px;font-size:10px;">WEAK SPOT</span>' : ''}
                    </div>
                    <span class="lc-bar" aria-label="Mastery ${pct(v)}"><i style="width:${pct(v)}"></i></span>
                    <span class="mono" style="font-size:12.5px;font-weight:700;">${pct(v)}</span>
                    ${cnt > 0
                      ? `<button type="button" class="lc-btn lc-btn--sm" data-quiz-topic="${t.id}">Drill (${cnt})</button>`
                      : `<button type="button" class="lc-btn lc-btn--sm" data-quiz-topic="${t.id}">0 Qs · Info</button>`}
                  </div>`;
              }).join('')}
            </div>
          </section>
        </div>
      </div>`;

    return {
      html,
      mount(el) {
        const desk = el.querySelector('#lc-quiz-desk');
        petReact('idle', 'Ready for an adaptive run? Use keys 1–4 to answer fast.');

        el.querySelector('#lc-start-adaptive').addEventListener('click', () => startRun(desk, null, true));
        el.querySelectorAll('[data-quiz-topic]').forEach((b) => {
          b.addEventListener('click', () => startRun(desk, b.dataset.quizTopic, false));
        });

        const topicParam = params && typeof params.get === 'function' ? params.get('topic') : null;
        if (topicParam) startRun(desk, topicParam, false);
      }
    };
  }

  function startRun(desk, topicId, adaptive) {
    let pool = topicId ? D.questions.filter((q) => q.topic === topicId) : D.questions.slice();
    if (adaptive && !topicId) {
      const m = getMastery();
      const availTopics = [...new Set(D.questions.map((q) => q.topic))].sort((a, b) => (m[a] ?? 0) - (m[b] ?? 0));
      let filtered = [];
      for (let k = 0; k < availTopics.length && (k < 3 || filtered.length < 5); k++) {
        filtered = filtered.concat(D.questions.filter((q) => q.topic === availTopics[k]));
      }
      if (filtered.length > 0) pool = filtered;
    }

    // Graceful 0-question guard (e.g. pre-M3 organic-basics)
    if (pool.length === 0) {
      const t = topicById(topicId);
      desk.innerHTML = `
        <div class="lc-plate" style="padding:24px;">
          <span class="lc-badge lc-badge--amber">0 QUESTIONS CACHED FOR UNIT</span>
          <h2 style="font-size:1.35rem;margin-top:10px;">${t ? esc(t.title) : 'Topic'} Drill Not Yet Populated</h2>
          <p class="lc-prose muted" style="margin:8px 0 18px;">
            This unit currently has 0 standalone quiz items cached in the local question bank. Review its Classroom monograph or run a mixed adaptive set across the active units.
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="lc-btn lc-btn--amber" id="lc-fallback-adaptive">${safeIcon('play')} Start Mixed Adaptive Set</button>
            ${t ? `<a class="lc-btn lc-btn--teal" href="#/classroom/${t.id}">${safeIcon('book')} Open ${esc(t.title)} Lesson</a>` : ''}
            <button type="button" class="lc-btn" id="lc-back-matrix">${safeIcon('arrowLeft')} Diagnostic Matrix</button>
          </div>
        </div>`;
      desk.querySelector('#lc-fallback-adaptive').addEventListener('click', () => startRun(desk, null, true));
      desk.querySelector('#lc-back-matrix').addEventListener('click', () => App.route());
      return;
    }

    Q = {
      pool,
      used: new Set(),
      idx: 0,
      total: Math.min(5, pool.length),
      correct: 0,
      streak: 0,
      log: [],
      adaptive,
      topicId,
      start: Date.now(),
      nextQ: null,
      answered: false
    };

    // Single global keydown listener cleaned up via App.onLeave or next startRun
    if (activeQuizKeyHandler) {
      document.removeEventListener('keydown', activeQuizKeyHandler);
      activeQuizKeyHandler = null;
    }
    const onKey = (e) => {
      if (!Q || !desk.isConnected) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (!Q.answered && ['1', '2', '3', '4'].includes(e.key)) {
        const optIdx = +e.key - 1;
        const btn = desk.querySelector(`.lc-keycap-opt[data-opt="${optIdx}"]`);
        if (btn) { e.preventDefault(); submitAnswer(desk, optIdx); }
      } else if (Q.answered && (e.key === 'Enter' || e.key === 'ArrowRight')) {
        const nextBtn = desk.querySelector('#lc-q-next');
        if (nextBtn) { e.preventDefault(); renderQuestion(desk); }
      }
    };
    activeQuizKeyHandler = onKey;
    document.addEventListener('keydown', onKey);
    onLeave(() => {
      if (activeQuizKeyHandler === onKey) {
        document.removeEventListener('keydown', onKey);
        activeQuizKeyHandler = null;
      }
      Q = null;
    });

    renderQuestion(desk);
  }

  function pickNext() {
    const m = getMastery();
    const cands = Q.pool.filter((q) => !Q.used.has(q.id));
    if (!cands.length) return null;
    const weights = cands.map((q) => {
      const v = m[q.topic] ?? 0.5;
      const target = v < 0.4 ? 1 : v < 0.7 ? 2 : 3;
      return (Math.pow(1 - v, 2) + 0.05) * (q.diff === target ? 1.8 : 1);
    });
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < cands.length; i++) {
      r -= weights[i];
      if (r <= 0) return cands[i];
    }
    return cands[0];
  }

  function renderQuestion(desk) {
    if (Q.idx >= Q.total) return renderResults(desk);
    const q = Q.nextQ || pickNext();
    if (!q) return renderResults(desk);
    Q.nextQ = null;
    Q.used.add(q.id);
    Q.cur = q;
    Q.answered = false;

    const t = topicById(q.topic) || { title: q.topic };
    const diagSvg = window.Diagrams ? Diagrams.forQuestion(q) : '';
    const letters = ['A', 'B', 'C', 'D'];

    desk.innerHTML = `
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <button type="button" class="lc-btn lc-btn--sm" id="lc-q-quit" aria-label="Exit to matrix">${safeIcon('x')} Exit</button>
            <strong style="font-size:14px;">The Quiz Room · ${Q.adaptive ? 'Adaptive Practice' : esc(t.title)}</strong>
          </div>
          <span class="lc-badge lc-badge--amber mono">${Q.streak}x Streak</span>
        </div>

        <!-- Vernier Stepped Progress Ruler -->
        <div class="lc-vernier">
          <div class="lc-vernier-track" style="grid-template-columns:repeat(${Q.total}, 1fr);">
            ${Array.from({ length: Q.total }, (_, i) => `<span class="lc-vernier-seg ${i < Q.idx ? 'done' : i === Q.idx ? 'cur' : ''}"></span>`).join('')}
          </div>
          <span class="mono" style="font-size:12.5px;font-weight:700;">${Q.idx + 1}/${Q.total}</span>
        </div>

        <!-- Question Plate + Inline Diagram -->
        <article class="lc-plate lc-q-plate">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span class="lc-badge">${esc(t.title)}</span>
            <span class="mono muted" style="font-size:11.5px;">${['', 'Warm-up', 'Standard', 'Challenge'][q.diff] || 'Standard'} · Keys 1–4</span>
          </div>
          <div class="lc-q-split">
            <h2 style="font-size:1.18rem;line-height:1.4;">${esc(q.q)}</h2>
            <div class="lc-q-diagram">${diagSvg}</div>
          </div>
        </article>

        <!-- 2x2 Tactile A-D Keycap Plates -->
        <div class="lc-opts-grid" id="lc-opts">
          ${q.opts.map((opt, i) => `
            <button type="button" class="lc-keycap-opt" data-opt="${i}">
              <span class="lc-keycap-k mono">${letters[i]}</span>
              <span class="lc-keycap-txt">${esc(opt)}</span>
              <span class="lc-keycap-mark"></span>
            </button>`).join('')}
        </div>

        <div id="lc-q-fb"></div>
      </div>`;

    desk.querySelector('#lc-q-quit').addEventListener('click', () => App.route());
    desk.querySelectorAll('.lc-keycap-opt').forEach((btn) => {
      btn.addEventListener('click', () => submitAnswer(desk, +btn.dataset.opt));
    });
  }

  function submitAnswer(desk, optIdx) {
    if (!Q || Q.answered) return;
    Q.answered = true;
    const q = Q.cur;
    const ok = optIdx === q.a;
    if (ok) { Q.correct++; Q.streak++; }
    else { Q.streak = 0; }

    desk.querySelectorAll('.lc-keycap-opt').forEach((btn, k) => {
      btn.disabled = true;
      const mark = btn.querySelector('.lc-keycap-mark');
      if (k === q.a) {
        btn.classList.add('is-right');
        mark.innerHTML = safeIcon('check');
      } else if (k === optIdx) {
        btn.classList.add('is-wrong');
        mark.innerHTML = safeIcon('x');
      } else {
        btn.classList.add('is-dim');
      }
    });

    const before = getMastery()[q.topic] ?? 0.5;
    const after = updateMastery(q.topic, ok);
    Q.log.push({ q, ok, before, after });
    Q.idx++;

    sfx(ok ? 'correct' : 'wrong');
    petReact(ok ? 'cheer' : 'thinking', ok ? 'Clean solve! Watch your mastery climb.' : 'Walk through step 1 in the breakdown below.');

    Q.nextQ = Q.idx < Q.total ? pickNext() : null;
    const upcoming = Q.nextQ ? topicById(Q.nextQ.topic) : null;
    const deltaPct = Math.round((after - before) * 100);

    const fb = desk.querySelector('#lc-q-fb');
    fb.innerHTML = `
      <section class="lc-plate lc-breakdown">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <span class="lc-badge ${ok ? 'lc-badge--teal' : 'lc-badge--coral'}">${ok ? safeIcon('check') + ' Correct' : safeIcon('x') + ' Not quite'}</span>
          <span class="mono" style="font-size:12.5px;font-weight:700;color:${deltaPct >= 0 ? 'var(--teal,#0D9482)' : 'var(--coral,#D65D45)'};">
            ${deltaPct >= 0 ? '+' : ''}${deltaPct}% mastery
          </span>
        </div>
        <details open style="margin-top:10px;">
          <summary class="mono" style="cursor:pointer;font-size:14px;font-weight:700;color:var(--ink,var(--m4-ink));">Step-by-step breakdown</summary>
          <ol class="mono" style="font-size:13px;line-height:1.6;">
            ${q.steps.map((s) => `<li>${esc(s)}</li>`).join('')}
          </ol>
        </details>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <span class="muted" style="font-size:13px;">
            ${upcoming ? `Adapting: next leans toward <strong>${esc(upcoming.title)}</strong>` : 'Final question complete'}
          </span>
          <button type="button" class="lc-btn lc-btn--primary" id="lc-q-next">
            ${Q.idx >= Q.total ? 'See Results' : 'Next Question'} ${safeIcon('arrowRight')}
          </button>
        </div>
      </section>`;

    fb.querySelector('#lc-q-next').addEventListener('click', () => renderQuestion(desk));
  }

  function renderResults(desk) {
    const score = Q.total > 0 ? Q.correct / Q.total : 0;
    const byTopic = {};
    Q.log.forEach((l) => {
      if (!byTopic[l.q.topic]) byTopic[l.q.topic] = { first: l.before, last: l.after };
      byTopic[l.q.topic].last = l.after;
    });

    logActivity(0, 1);
    petReact(score >= 0.6 ? 'cheer' : 'happy', score >= 0.6 ? 'Great round! Save your results to update your logbook.' : 'Good effort! Review the steps and drill again.');

    desk.innerHTML = `
      <section class="lc-plate" style="padding:24px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <span class="lc-badge lc-badge--teal">EXAM DESK SUMMARY</span>
          <span class="mono muted" style="font-size:12px;">${Math.max(1, Math.round((Date.now() - Q.start) / 60000))} min</span>
        </div>
        <div style="margin:14px 0 18px;">
          <div class="mono" style="font-size:2.4rem;font-weight:700;color:var(--ink,var(--m4-ink));line-height:1.1;">${Q.correct} / ${Q.total} <span style="font-size:1.1rem;color:var(--teal,#0D9482);">(${Math.round(score * 100)}%)</span></div>
          <h2 style="font-size:1.35rem;margin-top:6px;">${score >= 0.8 ? 'Sharp chemistry thinking' : score >= 0.5 ? 'Building real momentum' : 'Every mistake is useful data'}</h2>
        </div>

        <div class="lc-well" style="padding:12px 14px;margin-bottom:18px;">
          ${Object.keys(byTopic).map((k) => {
            const t = topicById(k) || { title: k };
            const b = byTopic[k];
            return `
              <div style="display:grid;grid-template-columns:minmax(0,1fr) 90px auto;gap:10px;align-items:center;padding:6px 0;">
                <strong style="font-size:13.5px;">${esc(t.title)}</strong>
                <span class="lc-bar"><i style="width:${pct(b.last)}"></i></span>
                <span class="mono" style="font-size:12.5px;">${pct(b.first)} -> ${pct(b.last)}</span>
              </div>`;
          }).join('')}
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="lc-btn lc-btn--amber" id="qSave" data-auth="true" data-save="true">${safeIcon('download')} Save Progress</button>
          <button type="button" class="lc-btn lc-btn--teal" id="lc-again">${safeIcon('reset')} Retry Set</button>
          <button type="button" class="lc-btn" id="lc-matrix-back">${safeIcon('arrowLeft')} Diagnostic Matrix</button>
        </div>
      </section>`;

    if (score >= 0.6) confetti(desk);
    desk.querySelector('#lc-again').addEventListener('click', () => startRun(desk, Q.topicId, Q.adaptive));
    desk.querySelector('#lc-matrix-back').addEventListener('click', () => App.route());
    desk.querySelector('#qSave').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const btn = e.currentTarget;
      requireAuth('save your quiz progress', () => {
        if (window.Store && Store.write) {
          Store.write('lastQuiz', { correct: Q ? Q.correct : 0, total: Q ? Q.total : 5, topicId: Q ? Q.topicId : null, at: Date.now() });
        }
        btn.classList.remove('lc-btn--amber');
        btn.classList.add('lc-btn--teal');
        btn.innerHTML = safeIcon('check') + ' Saved to Profile';
        toast('Progress saved to your Focus Heatmap', 'teal');
        petReact('cheer', 'Progress saved! Your mastery map is locked in.');
      });
    });
  }

  /* =====================================================================
     4. SMART TOPIC SEARCH (Index Dossier + 3-Track Shelf)
     ===================================================================== */
  function matchTopic(q) {
    const s = String(q || '').toLowerCase().trim();
    if (!s) return null;
    let best = null, bestScore = 0;
    D.topics.forEach((t) => {
      let sc = 0;
      if (t.title.toLowerCase().includes(s) || s.includes(t.title.toLowerCase())) sc += 10;
      t.keywords.forEach((k) => {
        if (s.includes(k)) sc += 3 + k.length / 10;
        else if (s.length >= 3 && k.includes(s)) sc += 3;
      });
      s.split(/\s+/).forEach((w) => { if (w.length > 2 && t.title.toLowerCase().includes(w)) sc += 2; });
      if (sc > bestScore) { bestScore = sc; best = t; }
    });
    return bestScore >= 2 ? best : null;
  }

  function search(params) {
    ensureStyles();
    const rawQ = (params && typeof params.get === 'function' ? params.get('q') : '') || '';
    const trimmed = rawQ.trim();
    const t = trimmed ? matchTopic(trimmed) : null;
    const live = Boolean(trimmed && !t);
    const displayQ = trimmed ? trimmed.replace(/\b\w/g, (c) => c.toUpperCase()) : '';
    const enc = encodeURIComponent(trimmed);

    const sims = t ? t.sims.map(simById).filter(Boolean) : [];
    const videos = t ? t.videos : (trimmed ? [
      { t: displayQ + ' explained simply', ch: 'The Organic Chemistry Tutor', d: '18:20', url: D.yt(trimmed + ' chemistry') },
      { t: displayQ + ' — Crash Course', ch: 'CrashCourse', d: '11:05', url: D.yt(trimmed + ' crash course chemistry') },
      { t: displayQ + ' practice problems', ch: 'Khan Academy', d: '9:42', url: D.yt(trimmed + ' khan academy') }
    ] : []);
    const articles = t ? t.articles : (trimmed ? [
      { t: displayQ + ' — encyclopedia overview', src: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=' + enc, min: 8 },
      { t: displayQ + ' — open textbook chapters', src: 'LibreTexts Chemistry', url: 'https://chem.libretexts.org/Special:Search?query=' + enc, min: 12 },
      { t: displayQ + ' — lessons & exercises', src: 'Khan Academy', url: 'https://www.khanacademy.org/search?page_search_query=' + enc, min: 10 }
    ] : []);

    const summaryText = t
      ? t.summary
      : (trimmed ? `"${trimmed}" isn't in our pre-built library yet, so we curated this dossier live. Start with the overview article, watch one video end-to-end, then drill problems.` : '');

    const html = `
      <div class="lc-m4-scope lc-search-dossier">
        <header class="lc-room-head">
          <div>
            <span class="lc-badge">${safeIcon('search')} INDEX DOSSIER</span>
            <h1>${trimmed ? esc(displayQ) : 'Smart Topic Search &amp; Curation'}</h1>
            <p class="lc-room-sub">Instant lookup across cached monographs, PhET labs, and curated clips — press <span class="mono">/</span> anywhere to jump.</p>
          </div>
          ${trimmed ? `
            <div class="lc-head-meta">
              <span class="lc-badge ${live ? 'lc-badge--amber' : 'lc-badge--teal'}">
                ${live ? safeIcon('sparkles') + ' LIVE AI · 1 CALL' : safeIcon('bolt') + ' CACHED · 0 AI CALLS'}
              </span>
            </div>` : ''}
        </header>

        <form class="lc-search-bar" id="lc-dossier-form">
          <input class="lc-input" id="lc-dossier-in" type="search" value="${esc(trimmed)}" placeholder="Jump to any chemistry topic — titration, VSEPR, enthalpy, alkene..." aria-label="Search chemistry topics"/>
          <button type="submit" class="lc-btn lc-btn--primary">${safeIcon('search')} Lookup Dossier</button>
        </form>

        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:18px;">
          ${D.topics.map((u) => `<a href="#/search?q=${encodeURIComponent(u.title)}" class="lc-btn lc-btn--sm ${t && t.id === u.id ? 'lc-btn--teal' : ''}">${esc(u.title)}</a>`).join('')}
        </div>

        ${trimmed ? `
          <article class="lc-plate" style="padding:20px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
              <strong class="mono" style="font-size:12px;">CONCEPT PLATE</strong>
              <span class="mono muted" style="font-size:12px;">${t ? esc(t.unit) : 'Live Dossier'}</span>
            </div>
            <p class="lc-prose" id="lc-sum-text" style="margin:0 0 12px;">${live ? '' : esc(summaryText)}</p>

            ${t ? `
              <ul class="lc-check-list">${t.keyPoints.map((k) => `<li>${safeIcon('check')}<span>${esc(k)}</span></li>`).join('')}</ul>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;">
                ${t.formulas.slice(0, 3).map((f) => `<code class="lc-well mono" style="padding:6px 10px;font-size:13px;">${f.eq}</code>`).join('')}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
                <a class="lc-btn lc-btn--primary lc-btn--sm" href="#/classroom/${t.id}">${safeIcon('book')} Open Full Lesson</a>
                <a class="lc-btn lc-btn--amber lc-btn--sm" href="#/quiz?topic=${t.id}">${safeIcon('target')} Practice Quiz</a>
              </div>` : `
              <div style="margin-top:12px;">
                <a class="lc-btn lc-btn--sm" href="#/classroom">${safeIcon('book')} Browse All 8 Units</a>
              </div>`}

            <!-- Hairline-Divided 3-Track Shelf: Notes · Lab · Quiz / Clips -->
            <hr class="lc-divider"/>
            <div class="lc-track-shelf lc-well">
              <div class="lc-track-col">
                <strong class="mono" style="font-size:11.5px;display:block;margin-bottom:8px;">TRACK 01 · NOTES</strong>
                ${t ? `
                  <a class="lc-track-row" href="#/classroom/${t.id}">
                    <span><strong>${esc(t.title)} — Classroom Notes</strong><br/><small class="muted">${esc(t.unit)} · ${t.minutes} min</small></span>
                    ${safeIcon('book')}
                  </a>` : `
                  <a class="lc-track-row" href="#/classroom">
                    <span><strong>Browse All 8 Classroom Units</strong><br/><small class="muted">Open Textbook Monographs</small></span>
                    ${safeIcon('book')}
                  </a>`}
                ${articles.map((a) => `
                  <a class="lc-track-row" href="${a.url}" target="_blank" rel="noopener">
                    <span><strong>${esc(a.t)}</strong><br/><small class="muted">${esc(a.src)} · ${a.min} min</small></span>
                    ${safeIcon('external')}
                  </a>`).join('')}
              </div>
              <div class="lc-track-col">
                <strong class="mono" style="font-size:11.5px;display:block;margin-bottom:8px;">TRACK 02 · LAB</strong>
                ${sims.length ? sims.map((s) => `
                  <a class="lc-track-row" href="#/lab/${s.id}">
                    <span><strong>${esc(s.title)}</strong><br/><small class="muted">PhET · ~${s.mins} min</small></span>
                    ${safeIcon('arrowRight')}
                  </a>`).join('') : `
                  <a class="lc-track-row" href="#/lab">
                    <span><strong>Laboratorium (9 PhET Sims)</strong><br/><small class="muted">Interactive simulations &amp; demos</small></span>
                    ${safeIcon('flask')}
                  </a>`}
              </div>
              <div class="lc-track-col">
                <strong class="mono" style="font-size:11.5px;display:block;margin-bottom:8px;">TRACK 03 · QUIZ / CLIPS</strong>
                ${t ? `
                  <a class="lc-track-row" href="#/quiz?topic=${t.id}">
                    <span><strong>${esc(t.title)} — Practice Quiz Drill</strong><br/><small class="muted">${D.questions.filter((q) => q.topic === t.id).length} adaptive questions</small></span>
                    ${safeIcon('target')}
                  </a>` : `
                  <a class="lc-track-row" href="#/quiz">
                    <span><strong>Adaptive Chemistry Quiz</strong><br/><small class="muted">Diagnostic matrix &amp; drills</small></span>
                    ${safeIcon('target')}
                  </a>`}
                ${videos.map((v) => `
                  <a class="lc-track-row" href="${v.url}" target="_blank" rel="noopener">
                    <span><strong>${esc(v.t)}</strong><br/><small class="muted">${esc(v.ch)} · ${esc(v.d)}</small></span>
                    ${safeIcon('play')}
                  </a>`).join('')}
              </div>
            </div>
          </article>` : `
          <div class="lc-plate" style="padding:20px;">
            <strong class="mono" style="font-size:12px;">INDEX READY</strong>
            <p class="lc-prose muted" style="margin:6px 0 0;">Type a concept above or pick any unit chip to open its Concept Plate and 3-track shelf (Notes · Lab · Clips).</p>
          </div>`}
      </div>`;

    return {
      html,
      mount(el) {
        petReact('idle', live ? 'Curated live and cached for the next student.' : 'Select a topic chip or enter any query.');
        el.querySelector('#lc-dossier-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const val = el.querySelector('#lc-dossier-in').value.trim();
          if (val) location.hash = '#/search?q=' + encodeURIComponent(val);
        });
        if (live) {
          const p = el.querySelector('#lc-sum-text');
          let i = 0;
          const iv = setInterval(() => {
            i += 4;
            p.textContent = summaryText.slice(0, i);
            if (i >= summaryText.length) clearInterval(iv);
          }, 16);
          onLeave(() => clearInterval(iv));
        }
      }
    };
  }

  return { classroom, lesson, lab, sim, quiz, search, matchTopic };
})();
