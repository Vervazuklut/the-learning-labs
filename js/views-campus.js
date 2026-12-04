/* =========================================================================
   2D Campus Views (The Auditorium, Focus Heatmap, Boardgame Café, About)
   Draftsman's Ligne Claire design system — zero gradients, zero blur,
   zero emojis, zero per-card hue tints, zero nested .lc-plate containers.
   ========================================================================= */
window.ViewsCampus = (function () {
  const D = window.DATA;
  const sessionQa = {};

  function M() {
    return window._LCM4 || {
      esc: (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
      pct: (v) => Math.round((v || 0) * 100) + '%',
      topicById: (id) => D.topics.find((t) => t.id === id),
      safeIcon: (n) => (typeof window.icon === 'function' ? window.icon(n) : ''),
      getUser: () => (window.Store ? (Store.getUser ? Store.getUser() : Store.user) : null),
      getMastery: () => (window.Store ? (Store.getMastery ? Store.getMastery() : Store.mastery()) : {}),
      getActivity: () => (window.Store ? (Store.getActivity ? Store.getActivity() : Store.activity()) : {}),
      getFieldNote: (d) => (window.Store && Store.getFieldNote ? Store.getFieldNote(d) : ''),
      setFieldNote: (d, t) => { if (window.Store && Store.setFieldNote) Store.setFieldNote(d, t); },
      timerState: () => (window.Timer ? (typeof Timer.state === 'function' ? Timer.state() : Timer.state) : {}),
      stopAmbient: () => { if (window.Ambient) (Ambient.stop ? Ambient.stop() : Ambient.play('off')); },
      petReact: (m, msg, d) => { if (window.Pet) Pet.react(m, msg, d); },
      toast: (msg, tone) => { if (window.App) App.toast(msg, tone); },
      onLeave: (fn) => { if (window.App) App.onLeave(fn); },
      requireAuth: (r, cb) => { if (window.App) App.requireAuth(r, cb); else if (cb) cb(); },
      confetti: (el) => { if (window.App) App.confetti(el); },
      ensureStyles: () => {}
    };
  }

  function ensureCampusStyles() {
    M().ensureStyles();
    if (typeof document === 'undefined' || document.getElementById('lc-campus-styles')) return;
    const st = document.createElement('style');
    st.id = 'lc-campus-styles';
    st.textContent = `
      .lc-m4-scope .lc-stat-strip {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        margin: 16px 0;
      }
      @media (max-width: 900px) {
        .lc-m4-scope .lc-stat-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .lc-m4-scope .lc-stat-strip .lc-stat-cell:nth-child(3) { border-left: 0; border-top: 1px solid var(--line, var(--m4-line)); }
        .lc-m4-scope .lc-stat-strip .lc-stat-cell:nth-child(4) { border-top: 1px solid var(--line, var(--m4-line)); }
      }
      .lc-m4-scope .lc-stat-sub {
        display: block;
        margin-top: 2px;
        font-size: 11.5px;
        color: var(--muted, var(--m4-muted));
      }
      .lc-m4-scope .lc-link-btn {
        background: none;
        border: 0;
        padding: 0;
        font: inherit;
        color: var(--teal, #0D9482);
        text-decoration: underline;
        text-underline-offset: 2px;
        cursor: pointer;
        font-weight: 600;
      }

      /* Sharp 4px 52-week Heatmap Cells */
      .lc-m4-scope .hm-cell {
        width: 12px;
        height: 12px;
        padding: 0;
        border: 1px solid var(--line, var(--m4-line));
        border-radius: 4px;
        background: var(--bg-well, var(--m4-bg-well));
        cursor: pointer;
        display: block;
        flex: none;
      }
      .lc-m4-scope .hm-cell.l1 { background: #B8E3DB; border-color: #8BC9BE; }
      .lc-m4-scope .hm-cell.l2 { background: #66C4B4; border-color: #3EA695; }
      .lc-m4-scope .hm-cell.l3 { background: #14C2A3; border-color: #0D9482; }
      .lc-m4-scope .hm-cell.l4 { background: #0D9482; border-color: #0E2148; }
      .lc-m4-scope .hm-cell.l5 { background: #0E2148; border-color: #0E2148; }
      [data-theme="dark"] .lc-m4-scope .hm-cell.l1 { background: #123735; border-color: #1A4E4B; }
      [data-theme="dark"] .lc-m4-scope .hm-cell.l2 { background: #135852; border-color: #1B776F; }
      [data-theme="dark"] .lc-m4-scope .hm-cell.l3 { background: #0D9482; border-color: #14C2A3; }
      [data-theme="dark"] .lc-m4-scope .hm-cell.l4 { background: #14C2A3; border-color: #5EEAD4; }
      [data-theme="dark"] .lc-m4-scope .hm-cell.l5 { background: #F2A93B; border-color: #FCFBF7; }
      .lc-m4-scope .hm-cell.selected {
        outline: 2px solid var(--amber, #D98B1C);
        outline-offset: 1px;
      }

      /* Ceramic Element Match Tiles (3D Flip, Ivory / Oxford Navy) */
      .lc-m4-scope .lc-tile-grid {
        perspective: 900px;
      }
      .lc-m4-scope .cafe-tile {
        position: relative;
        height: 92px;
        padding: 0;
        border: 0;
        background: transparent;
        cursor: pointer;
        perspective: 700px;
      }
      .lc-m4-scope .cafe-tile-inner {
        position: relative;
        display: block;
        width: 100%;
        height: 100%;
        transform-style: preserve-3d;
        transition: transform 0.36s ease;
      }
      .lc-m4-scope .cafe-tile.is-open .cafe-tile-inner,
      .lc-m4-scope .cafe-tile.flip .cafe-tile-inner,
      .lc-m4-scope .cafe-tile.matched .cafe-tile-inner,
      .lc-m4-scope .cafe-tile.is-done .cafe-tile-inner {
        transform: rotateY(180deg);
      }
      .lc-m4-scope .cafe-tile-back,
      .lc-m4-scope .cafe-tile-front {
        position: absolute;
        inset: 0;
        border-radius: 6px;
        border: 1.5px solid var(--ink-line, var(--m4-ink-line));
        box-shadow: 2px 2px 0 var(--shadow-ink, var(--m4-shadow-ink));
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 8px;
        text-align: center;
      }
      .lc-m4-scope .cafe-tile-back {
        background: var(--navy, #0E2148);
        color: #FCFBF7;
      }
      .lc-m4-scope .cafe-tile-back .ic {
        width: 24px;
        height: 24px;
        color: var(--teal-bright, #14C2A3);
      }
      .lc-m4-scope .cafe-tile-front {
        transform: rotateY(180deg);
        background: var(--surface, var(--m4-surface));
        color: var(--ink, var(--m4-ink));
      }
      .lc-m4-scope .cafe-tile.matched .cafe-tile-front,
      .lc-m4-scope .cafe-tile.is-done .cafe-tile-front {
        border-color: var(--teal, #0D9482);
        background: var(--teal-soft, #E2F4F0);
        color: var(--teal, #0D9482);
      }
      [data-theme="dark"] .lc-m4-scope .cafe-tile.matched .cafe-tile-front,
      [data-theme="dark"] .lc-m4-scope .cafe-tile.is-done .cafe-tile-front {
        color: var(--teal-bright, #14C2A3);
      }
      .lc-m4-scope .cafe-tile-kind {
        font-size: 10px;
        letter-spacing: 0.06em;
        opacity: 0.72;
      }
      .lc-m4-scope .cafe-tile-val {
        font-family: var(--font-head, 'Space Grotesk', sans-serif);
        font-size: 15px;
        font-weight: 700;
        line-height: 1.2;
      }
      .lc-m4-scope .cafe-tile[data-kind="SYM"] .cafe-tile-val {
        font-family: var(--font-mono, 'JetBrains Mono', monospace);
        font-size: 22px;
      }

      /* Active ambient sound button */
      .lc-m4-scope [data-sound].on {
        background: var(--teal, #0D9482);
        color: #FCFBF7;
        border-color: var(--ink-line, var(--m4-ink-line));
      }

      @media (prefers-reduced-motion: reduce) {
        .lc-m4-scope .cafe-tile-inner { transition: none; }
      }
    `;
    document.head.appendChild(st);
  }

  const initials = (n) => String(n || '?').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  // Strict 3-accent palette for member avatars (zero rainbow hexes)
  const ACCENT_PALETTE = [
    { bg: 'var(--navy, #0E2148)', fg: '#FCFBF7' },
    { bg: 'var(--teal, #0D9482)', fg: '#FCFBF7' },
    { bg: 'var(--amber-bright, #F2A93B)', fg: '#0E2148' }
  ];
  function monoAvatar(name, idx) {
    const pal = ACCENT_PALETTE[Math.abs(idx) % ACCENT_PALETTE.length];
    return `<span class="lc-mono-avatar" style="background:${pal.bg};color:${pal.fg};" title="${M().esc(name)}">${initials(name)}</span>`;
  }

  /* =====================================================================
     5. THE AUDITORIUM (Hall Timetable + Acoustic Beam + Q&A + Roster)
     ===================================================================== */
  function roomPhase(r) {
    const cyc = (r.cycle + r.brk) * 60;
    const t = (Date.now() / 1000 + r.id.length * 137) % cyc;
    if (t < r.cycle * 60) return { mode: 'focus', left: r.cycle * 60 - t, total: r.cycle * 60 };
    return { mode: 'break', left: cyc - t, total: r.brk * 60 };
  }
  const mmss = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const liveCount = () => D.rooms.reduce((a, r) => a + r.members.length, 0) + 3;

  function groups() {
    const u = M();
    ensureCampusStyles();
    const html = `
      <div class="lc-m4-scope lc-auditorium">
        <header class="lc-room-head">
          <div>
            <span class="lc-badge">${u.safeIcon('users')} THE AUDITORIUM</span>
            <h1>Quiet Reading Hall</h1>
            <p class="lc-room-sub">Zero-server synchronized focus halls, deterministic Acoustic Beam clocks, and calm text Q&amp;A ledgers.</p>
          </div>
          <div class="lc-head-meta">
            <span class="lc-badge lc-badge--teal mono">${liveCount()} STUDYING NOW</span>
            <button type="button" class="lc-btn lc-btn--sm lc-btn--amber" id="lc-create-hall">+ Start a Hall</button>
          </div>
        </header>

        <!-- Horizontal Hall Timetable Directory -->
        <section class="lc-plate lc-timetable" aria-label="Hall Timetable Directory">
          <div style="padding:10px 16px;background:var(--surface-alt,var(--m4-surface-alt));border-bottom:1px solid var(--line,var(--m4-line));display:flex;justify-content:space-between;align-items:center;">
            <strong class="mono" style="font-size:12px;">HALL TIMETABLE · DETERMINISTIC SYNC</strong>
            <span class="mono muted" style="font-size:11.5px;">${D.rooms.length} OPEN TABLES</span>
          </div>
          <div>
            ${D.rooms.map((r) => {
              const ph = roomPhase(r);
              return `
                <div class="lc-hall-row">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <strong style="font-size:15px;color:var(--ink,var(--m4-ink));">${u.esc(r.name)}</strong>
                      <span class="lc-badge">${u.esc(r.tag)}</span>
                    </div>
                    <div class="muted" style="font-size:13px;margin-top:2px;">${u.esc(r.desc)}</div>
                    <div class="mono muted" style="font-size:11.5px;margin-top:4px;" data-ticker="${r.id}">
                      ${u.esc(D.people[r.members[0]].n)} · ${u.esc(D.statuses[r.members[0]])}
                    </div>
                  </div>
                  <div class="mono" style="font-size:13px;font-weight:700;" data-room-timer="${r.id}">
                    <span class="lc-badge ${ph.mode === 'focus' ? 'lc-badge--teal' : 'lc-badge--amber'}">${mmss(ph.left)} ${ph.mode}</span>
                  </div>
                  <div class="mono muted" style="font-size:12.5px;">${r.cycle}/${r.brk} min</div>
                  <div class="muted" style="font-size:12.5px;">${r.members.length} desks · ${u.esc(r.vibe)}</div>
                  <div>
                    <a class="lc-btn lc-btn--primary lc-btn--sm" href="#/groups/${r.id}">Enter Hall ${u.safeIcon('arrowRight')}</a>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </section>
      </div>`;

    return {
      html,
      mount(el) {
        u.petReact('idle', 'Pick any hall from the timetable to sync your clock.');
        el.querySelector('#lc-create-hall').addEventListener('click', () => {
          u.requireAuth('start a Study Group', () => u.toast('Room creation opens in the full backend release', 'navy'));
        });

        const iv = setInterval(() => {
          D.rooms.forEach((r) => {
            const node = el.querySelector('[data-room-timer="' + r.id + '"]');
            if (!node) return;
            const ph = roomPhase(r);
            node.innerHTML = `<span class="lc-badge ${ph.mode === 'focus' ? 'lc-badge--teal' : 'lc-badge--amber'}">${mmss(ph.left)} ${ph.mode}</span>`;
          });
        }, 1000);

        let k = 0;
        const iv2 = setInterval(() => {
          k++;
          D.rooms.forEach((r, ri) => {
            const node = el.querySelector('[data-ticker="' + r.id + '"]');
            if (!node) return;
            const pi = r.members[(k + ri) % r.members.length];
            node.textContent = D.people[pi].n + ' · ' + D.statuses[(pi + k) % D.statuses.length];
          });
        }, 3200);

        u.onLeave(() => { clearInterval(iv); clearInterval(iv2); });
      }
    };
  }

  function room(id) {
    const u = M();
    ensureCampusStyles();
    const r = D.rooms.find((x) => x.id === id);
    if (!r) return notFound();
    const user = u.getUser();
    const members = r.members.map((i, k) => ({
      idx: i,
      name: D.people[i].n,
      status: D.statuses[(i + k) % D.statuses.length]
    }));
    const allQa = (sessionQa[r.id] || []).concat(r.qa || []);

    const renderQaRow = (q) => {
      const p = q.who === -1 ? { n: user ? user.name : 'Chemist' } : D.people[q.who];
      const pIdx = q.who === -1 ? 2 : q.who;
      return `
        <div class="lc-qa-row">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
            <div style="display:flex;gap:10px;align-items:flex-start;">
              ${monoAvatar(p.n, pIdx)}
              <div>
                <strong style="font-size:13.5px;color:var(--ink,var(--m4-ink));">${u.esc(p.n)}</strong>
                <span class="mono muted" style="font-size:11.5px;margin-left:6px;">${u.esc(q.ago)}</span>
                <p style="margin:4px 0 0;font-size:14.5px;">${u.esc(q.t)}</p>
              </div>
            </div>
            <button type="button" class="lc-btn lc-btn--sm lc-vote-btn" aria-label="Upvote question">
              ${u.safeIcon('thumbsUp')} <span class="mono">${q.votes}</span>
            </button>
          </div>
          <div class="lc-qa-answers" style="margin-left:38px;margin-top:8px;">
            ${(q.answers || []).map((a) => `
              <div class="lc-well" style="padding:8px 10px;margin-top:6px;font-size:13.5px;">
                <strong style="font-size:12.5px;">${u.esc(D.people[a.who].n)}</strong>
                <span class="mono muted" style="font-size:11px;margin-left:6px;">${u.esc(a.ago)}</span>
                <p style="margin:3px 0 0;">${u.esc(a.t)}</p>
              </div>`).join('')}
          </div>
        </div>`;
    };

    const html = `
      <div class="lc-m4-scope lc-hall-room">
        <header class="lc-room-head">
          <div>
            <div class="mono" style="font-size:12.5px;margin-bottom:4px;">
              <a href="#/groups" style="color:inherit;text-decoration:none;">&larr; Hall Timetable</a> / <span>${u.esc(r.name)}</span>
            </div>
            <h1>${u.esc(r.name)}</h1>
            <p class="lc-room-sub">${u.esc(r.desc)}</p>
          </div>
          <div class="lc-head-meta">
            ${D.rooms.map((tab) => `<a href="#/groups/${tab.id}" class="lc-btn lc-btn--sm ${tab.id === r.id ? 'lc-btn--teal' : ''}">${u.esc(tab.tag)}</a>`).join('')}
          </div>
        </header>

        <!-- Synchronized Deterministic Acoustic Beam Shared Timer -->
        <section class="lc-plate" style="padding:16px 18px;" id="lc-beam-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <span class="lc-badge lc-badge--teal" id="lc-beam-mode">FOCUS PHASE</span>
              <span class="mono muted" style="font-size:12px;margin-left:8px;">${r.cycle}/${r.brk} min · ${u.esc(r.vibe)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
              <span class="mono" id="lc-beam-clock" style="font-size:1.55rem;font-weight:700;color:var(--ink,var(--m4-ink));">--:--</span>
              <button type="button" class="lc-btn lc-btn--amber lc-btn--sm" id="syncRoomTimer" data-sync-timer="true">${u.safeIcon('clock')} Sync Timer</button>
            </div>
          </div>
          <div class="lc-beam-bar" id="lc-beam-bar" aria-label="Synchronized phase progress">
            ${Array.from({ length: 20 }, () => '<i></i>').join('')}
          </div>
          <div class="mono muted" style="font-size:11.5px;display:flex;justify-content:space-between;">
            <span>Deterministic UTC-synced Acoustic Beam (zero server polling)</span>
            <span>${members.length + (user ? 1 : 0)} desks active</span>
          </div>
        </section>

        <!-- Wide Q&A Ledger + Slim Desk Roster -->
        <div class="lc-room-grid">
          <section class="lc-plate" style="padding:18px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;">
              <h2 style="font-size:1.15rem;">Quiet Text Q&amp;A Ledger</h2>
              <span class="mono muted" style="font-size:11.5px;">Text only · calm pace</span>
            </div>
            <form id="askForm" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
              <input class="lc-input" id="askIn" placeholder="${user ? 'Ask the reading hall a question...' : 'Ask a question (sign in free to post)...'}" aria-label="Ask the reading hall a question" />
              <button type="submit" class="lc-btn lc-btn--primary lc-btn--sm" id="askSubmit">${u.safeIcon('send')} Post</button>
            </form>
            ${user ? '' : `
              <div class="mono muted" id="askGuestPrompt" style="font-size:11.5px;margin-bottom:12px;">
                Reading as guest — <button type="button" class="lc-link-btn" id="askGuestSignIn">sign in free</button> to publish questions to the ledger.
              </div>`}
            <div id="lc-qa-list">
              ${allQa.length ? allQa.map(renderQaRow).join('') : `
                <div class="lc-well" id="lc-qa-empty" style="padding:18px;text-align:center;">
                  <strong style="display:block;">Quiet reading hall</strong>
                  <p class="muted" style="margin:4px 0 0;font-size:13.5px;">No active Q&amp;A threads right now — silent focus is the point.</p>
                </div>`}
            </div>
          </section>

          <aside class="lc-plate" style="padding:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
              <strong class="mono" style="font-size:12px;">DESK ROSTER</strong>
              <span class="lc-badge mono">${members.length + (user ? 1 : 0)}</span>
            </div>

            <div class="lc-well" style="padding:10px;margin-bottom:12px;">
              <label class="mono muted" style="font-size:11px;display:block;margin-bottom:6px;">YOUR STATUS TAG</label>
              <div style="display:flex;gap:6px;">
                <input class="lc-input" id="lc-status-in" style="padding:5px 8px;font-size:13px;" value="${user ? 'Stoich problem set 4' : ''}" placeholder="What are you studying?" />
                <button type="button" class="lc-btn lc-btn--sm" id="lc-status-set" aria-label="Update status">${u.safeIcon('check')}</button>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px;">
                ${['Titration lab', 'AP FRQs', 'Flashcards', 'On break'].map((tag) => `<button type="button" class="lc-btn lc-btn--sm" style="padding:3px 7px;font-size:11px;" data-status-chip="${tag}">${tag}</button>`).join('')}
              </div>
            </div>

            <ul id="lc-roster" style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:8px;">
              ${user ? `
                <li data-me="1" style="display:flex;align-items:center;gap:8px;padding-bottom:8px;border-bottom:1px solid var(--line,var(--m4-line));">
                  ${monoAvatar(user.name, 2)}
                  <div style="min-width:0;">
                    <strong style="font-size:13px;display:block;">${u.esc(user.name)} <span class="mono" style="font-size:11px;color:var(--teal,#0D9482);">(you)</span></strong>
                    <span class="muted" id="lc-my-status" style="font-size:12px;">Stoich problem set 4</span>
                  </div>
                </li>` : ''}
              ${members.map((m) => `
                <li data-peer="1" style="display:flex;align-items:center;gap:8px;">
                  ${monoAvatar(m.name, m.idx)}
                  <div style="min-width:0;">
                    <strong style="font-size:13px;display:block;">${u.esc(m.name)}</strong>
                    <span class="muted lc-peer-status" style="font-size:12px;">${u.esc(m.status)}</span>
                  </div>
                </li>`).join('')}
            </ul>
          </aside>
        </div>
      </div>`;

    return {
      html,
      mount(el) {
        u.petReact('happy', 'Joined ' + r.name + '. Sync your timer or post a question.');
        const replyTimers = [];

        const tickBeam = () => {
          const ph = roomPhase(r);
          const clock = el.querySelector('#lc-beam-clock');
          const modeEl = el.querySelector('#lc-beam-mode');
          const bar = el.querySelector('#lc-beam-bar');
          if (!clock) return;
          clock.textContent = mmss(ph.left);
          const isFocus = ph.mode === 'focus';
          modeEl.textContent = isFocus ? 'FOCUS PHASE' : 'BREAK PHASE';
          modeEl.className = 'lc-badge ' + (isFocus ? 'lc-badge--teal' : 'lc-badge--amber');
          bar.classList.toggle('is-break', !isFocus);
          const frac = 1 - ph.left / ph.total;
          const activeCount = Math.max(1, Math.round(frac * 20));
          bar.querySelectorAll('i').forEach((seg, idx) => seg.classList.toggle('on', idx < activeCount));
        };
        tickBeam();
        const ivBeam = setInterval(tickBeam, 1000);

        const syncBtn = el.querySelector('#syncRoomTimer');
        if (syncBtn) {
          syncBtn.addEventListener('click', () => {
            if (window.Timer && typeof Timer.syncTo === 'function') Timer.syncTo(r.cycle, r.brk);
            u.petReact('happy', 'Synced to ' + r.name + ' (' + r.cycle + '/' + r.brk + ' min).');
            u.toast('Timer synced to ' + r.name + ' (' + r.cycle + '/' + r.brk + ')', 'teal');
          });
        }

        const applyStatus = (txt) => {
          u.requireAuth('set your live presence status', () => {
            const val = (txt || 'Studying').trim();
            const statusIn = document.querySelector('#lc-status-in');
            if (statusIn) statusIn.value = val;
            const meSt = document.querySelector('#lc-my-status');
            if (meSt) meSt.textContent = val;
            u.toast('Status updated', 'navy');
          });
        };
        el.querySelector('#lc-status-set').addEventListener('click', () => applyStatus(el.querySelector('#lc-status-in').value));
        el.querySelectorAll('[data-status-chip]').forEach((b) => b.addEventListener('click', () => applyStatus(b.dataset.statusChip)));

        function bindVotes(scopeRoot) {
          const root = scopeRoot || el;
          root.querySelectorAll('.lc-vote-btn:not([data-bound])').forEach((b) => {
            b.dataset.bound = '1';
            b.addEventListener('click', () => u.requireAuth('upvote questions', () => {
              if (b.classList.contains('lc-btn--teal')) return;
              b.classList.add('lc-btn--teal');
              const sp = b.querySelector('span');
              sp.textContent = +sp.textContent + 1;
            }));
          });
        }
        bindVotes(el);

        const guestSignIn = el.querySelector('#askGuestSignIn');
        if (guestSignIn) {
          guestSignIn.addEventListener('click', () => {
            u.requireAuth('post a question in The Auditorium');
          });
        }

        function publishQuestion(txt) {
          if (!txt) return;
          const entry = { who: -1, t: txt, ago: 'just now', votes: 0, answers: [] };
          sessionQa[r.id] = sessionQa[r.id] || [];
          sessionQa[r.id].unshift(entry);
          const list = el.isConnected ? el.querySelector('#lc-qa-list') : document.querySelector('#lc-qa-list');
          const inputNow = el.isConnected ? el.querySelector('#askIn') : document.querySelector('#askIn');
          if (inputNow) inputNow.value = '';
          if (!list) return;
          const empty = list.querySelector('#lc-qa-empty');
          if (empty) empty.remove();
          list.insertAdjacentHTML('afterbegin', renderQaRow(entry));
          bindVotes(list);
          const tid = setTimeout(() => {
            const firstAns = list.querySelector('.lc-qa-answers');
            if (!firstAns || !list.isConnected) return;
            const helper = D.people[r.members[1] || 0];
            const replyObj = { who: r.members[1] || 0, t: 'Good question — share what step you got stuck on and we can check it together.', ago: 'just now' };
            entry.answers.push(replyObj);
            firstAns.insertAdjacentHTML('beforeend', `
              <div class="lc-well" style="padding:8px 10px;margin-top:6px;font-size:13.5px;border-left:3px solid var(--teal,#0D9482);">
                <strong style="font-size:12.5px;">${u.esc(helper.n)}</strong>
                <span class="mono muted" style="font-size:11px;margin-left:6px;">just now</span>
                <p style="margin:3px 0 0;">${u.esc(replyObj.t)}</p>
              </div>`);
          }, 3500);
          replyTimers.push(tid);
        }

        el.querySelector('#askForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const input = el.querySelector('#askIn');
          const txt = input.value.trim();
          if (!u.getUser()) {
            u.requireAuth('post a question in The Auditorium', () => {
              if (txt) publishQuestion(txt);
            });
            return;
          }
          if (!txt) {
            input.focus();
            return;
          }
          publishQuestion(txt);
        });

        const ivRoster = setInterval(() => {
          const rows = el.querySelectorAll('#lc-roster [data-peer] .lc-peer-status');
          if (!rows.length) return;
          const pick = rows[Math.floor(Math.random() * rows.length)];
          pick.textContent = D.statuses[Math.floor(Math.random() * D.statuses.length)];
        }, 4200);

        u.onLeave(() => {
          clearInterval(ivBeam);
          clearInterval(ivRoster);
          replyTimers.forEach(clearTimeout);
        });
      }
    };
  }

  /* =====================================================================
     6. FOCUS HEATMAP (Single Monograph Stat Strip + 52-Wk Calendar + Field Notes)
     ===================================================================== */
  function buildHeatDays() {
    const u = M();
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const act = u.getActivity();
    const days = [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const start = new Date(now);
    start.setDate(start.getDate() - 7 * 52 - now.getDay());
    for (let d = new Date(start); d <= now; d.setDate(d.getDate() + 1)) {
      const age = (now - d) / 86400000;
      const ramp = Math.max(0, 1 - age / 330);
      const dow = d.getDay();
      let focus = rnd() < 0.18 + ramp * 0.7 ? Math.round((20 + rnd() * 150) * (0.4 + ramp) * (dow === 0 || dow === 6 ? 0.6 : 1)) : 0;
      if (age < 12) focus = Math.max(focus, 40 + Math.round(rnd() * 120));
      let quizzes = focus ? Math.floor(rnd() * 4) : 0;
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (act[key]) {
        focus += act[key].focus || 0;
        quizzes += act[key].quizzes || 0;
      }
      days.push({ date: new Date(d), key, focus, quizzes });
    }
    return days;
  }

  function profile() {
    const u = M();
    ensureCampusStyles();
    const user = u.getUser();
    const days = buildHeatDays();
    const totalFocus = days.reduce((a, d) => a + d.focus, 0);
    const totalQ = days.reduce((a, d) => a + d.quizzes, 0);
    let streak = 0;
    for (let i = days.length - 1; i >= 0 && days[i].focus > 0; i--) streak++;
    let best = 0, cur = 0;
    days.forEach((d) => { cur = d.focus ? cur + 1 : 0; best = Math.max(best, cur); });
    const m = u.getMastery();
    const mVals = Object.values(m);
    const avgMastery = mVals.length ? mVals.reduce((a, b) => a + b, 0) / mVals.length : 0;
    const doneList = (window.Store && typeof Store.getDone === 'function') ? Store.getDone() : [];
    const masteredCount = D.topics.filter((t) => (m[t.id] ?? 0) >= 0.7 || doneList.includes(t.id)).length;
    const todayDay = days[days.length - 1];

    const html = `
      <div class="lc-m4-scope lc-profile">
        <header class="lc-room-head">
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
            ${monoAvatar(user ? user.name : '?', 2)}
            <div>
              <span class="lc-badge">${u.safeIcon('grid')} ANNUAL LAB LOGBOOK</span>
              <h1>${user ? u.esc(user.name) : 'Focus Heatmap &amp; Mastery Logbook'}</h1>
              <p class="lc-room-sub">${user ? 'Active chemist logbook · synced on device.' : 'Sign in free to save streaks, field notes, and topic mastery.'}</p>
            </div>
          </div>
          <div class="lc-head-meta">
            ${user
              ? `<button type="button" class="lc-btn lc-btn--sm" id="signOut">${u.safeIcon('logout')} Sign out</button>`
              : `<button type="button" class="lc-btn lc-btn--amber" id="lc-unlock-profile">${u.safeIcon('lock')} Sign in to save &amp; sync</button>`}
          </div>
        </header>

        <!-- SINGLE full-width hairline-divided Monograph Stat Strip (NO 4 boxed KPI cards) -->
        <section class="lc-plate lc-stat-strip" aria-label="Annual Study Summary">
          <div class="lc-stat-cell">
            <span class="lc-stat-val mono">${streak}d</span>
            <span class="lc-stat-lbl">Streak</span>
            <span class="lc-stat-sub mono">Best ${best}d</span>
          </div>
          <div class="lc-stat-cell">
            <span class="lc-stat-val mono">${Math.round(totalFocus / 60)}h</span>
            <span class="lc-stat-lbl">Focus Hours</span>
            <span class="lc-stat-sub mono">${totalFocus} min total</span>
          </div>
          <div class="lc-stat-cell">
            <span class="lc-stat-val mono">${totalQ}</span>
            <span class="lc-stat-lbl">Quizzes</span>
            <span class="lc-stat-sub mono">Completed drills</span>
          </div>
          <div class="lc-stat-cell">
            <span class="lc-stat-val mono">${masteredCount}/${D.topics.length}</span>
            <span class="lc-stat-lbl">Units Mastered</span>
            <span class="lc-stat-sub mono">${u.pct(avgMastery)} avg mastery</span>
          </div>
        </section>

        <!-- 52-Week Contribution Calendar + Daily Field Note Readout -->
        <section class="lc-plate" style="padding:18px;margin-bottom:16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <div>
              <strong class="mono" style="font-size:12px;">52-WEEK CONTRIBUTION LOG</strong>
              <span class="muted" style="font-size:13px;margin-left:8px;">${days.filter((d) => d.focus > 0).length} active days</span>
            </div>
            <div style="display:flex;gap:6px;" id="lc-metric-btns">
              <button type="button" class="lc-btn lc-btn--sm lc-btn--teal" data-metric="combined">Combined</button>
              <button type="button" class="lc-btn lc-btn--sm" data-metric="focus">Focus</button>
              <button type="button" class="lc-btn lc-btn--sm" data-metric="quizzes">Quizzes</button>
            </div>
          </div>

          <div class="lc-cal-scroll" id="lc-cal-wrap"></div>

          <!-- Daily Field Note Readout & Editor -->
          <div class="lc-well" style="padding:14px;margin-top:12px;" id="lc-fn-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
              <strong class="mono" style="font-size:12.5px;" id="lc-fn-date">${todayDay.key}</strong>
              <span class="mono muted" style="font-size:12px;" id="lc-fn-stats">${todayDay.focus} min focus · ${todayDay.quizzes} quizzes</span>
            </div>
            <form id="lc-fn-form" style="display:flex;gap:8px;flex-wrap:wrap;">
              <input class="lc-input" id="lc-fn-input" value="${u.esc(u.getFieldNote(todayDay.key))}" placeholder="Add a daily chemistry field note for this date..." aria-label="Daily field note"/>
              <button type="submit" class="lc-btn lc-btn--primary lc-btn--sm">${u.safeIcon('check')} Save Field Note</button>
            </form>
          </div>
        </section>

        <!-- Topic Mastery Ledger -->
        <section class="lc-plate" style="padding:18px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">
            <strong class="mono" style="font-size:12px;">TOPIC MASTERY LEDGER</strong>
            <a class="lc-btn lc-btn--sm lc-btn--amber" href="#/quiz">${u.safeIcon('target')} Train Weak Spots</a>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
            ${D.topics.map((t) => {
              const v = m[t.id] ?? 0;
              return `
                <div class="lc-well" style="padding:10px 12px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                    <strong style="font-size:13.5px;">${u.esc(t.title)}</strong>
                    <span class="mono" style="font-size:12px;font-weight:700;">${u.pct(v)}</span>
                  </div>
                  <span class="lc-bar"><i style="width:${u.pct(v)}"></i></span>
                </div>`;
            }).join('')}
          </div>
        </section>
      </div>`;

    return {
      html,
      mount(el) {
        u.petReact('idle', 'Click or hover any day square to inspect its daily field note.');
        let selectedKey = todayDay.key;

        const fnDate = el.querySelector('#lc-fn-date');
        const fnStats = el.querySelector('#lc-fn-stats');
        const fnInput = el.querySelector('#lc-fn-input');
        const dayByKey = new Map(days.map((d) => [d.key, d]));

        function updateReadout(dayObj, commitSelection) {
          if (!dayObj) return;
          fnDate.textContent = dayObj.key;
          fnStats.textContent = `${dayObj.focus} min focus · ${dayObj.quizzes} quizzes`;
          if (commitSelection || document.activeElement !== fnInput) {
            fnInput.value = u.getFieldNote(dayObj.key);
          }
          if (commitSelection) {
            selectedKey = dayObj.key;
            el.querySelectorAll('.hm-cell').forEach((c) => c.classList.toggle('selected', c.dataset.date === selectedKey));
          }
        }

        function drawCalendar(metric) {
          const val = (d) => metric === 'focus' ? d.focus : metric === 'quizzes' ? d.quizzes * 40 : d.focus + d.quizzes * 20;
          const lvl = (v) => v <= 0 ? 0 : v < 45 ? 1 : v < 90 ? 2 : v < 140 ? 3 : v < 200 ? 4 : 5;
          const weeks = [];
          for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
          const wrap = el.querySelector('#lc-cal-wrap');
          wrap.innerHTML = `<div class="lc-cal-grid">${weeks.map((w) => `
            <div class="lc-cal-week">
              ${w.map((d) => `<button type="button" class="hm-cell l${lvl(val(d))} ${d.key === selectedKey ? 'selected' : ''}" data-date="${d.key}" title="${d.key}: ${d.focus} min, ${d.quizzes} quizzes" aria-label="${d.key}: ${d.focus} min focus, ${d.quizzes} quizzes"></button>`).join('')}
            </div>`).join('')}</div>`;
          wrap.scrollLeft = wrap.scrollWidth;
          wrap.querySelectorAll('.hm-cell').forEach((cell) => {
            const found = dayByKey.get(cell.dataset.date);
            cell.addEventListener('mouseenter', () => {
              if (found) updateReadout(found, false);
            });
            cell.addEventListener('click', () => {
              if (found) updateReadout(found, true);
            });
          });
          wrap.addEventListener('mouseleave', () => {
            const sel = dayByKey.get(selectedKey);
            if (sel) updateReadout(sel, false);
          });
        }

        drawCalendar('combined');

        el.querySelectorAll('#lc-metric-btns [data-metric]').forEach((b) => {
          b.addEventListener('click', () => {
            el.querySelectorAll('#lc-metric-btns [data-metric]').forEach((x) => x.classList.toggle('lc-btn--teal', x === b));
            drawCalendar(b.dataset.metric);
          });
        });

        el.querySelector('#lc-fn-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const txt = fnInput.value.trim();
          u.requireAuth('save daily lab field notes', () => {
            u.setFieldNote(selectedKey, txt);
            u.toast('Field note saved for ' + selectedKey, 'teal');
            u.petReact('happy', 'Field note recorded in your lab logbook.');
          });
        });

        const unlockBtn = el.querySelector('#lc-unlock-profile');
        if (unlockBtn) {
          unlockBtn.addEventListener('click', () => u.requireAuth('save & sync your Focus Heatmap'));
        }

        const signOutBtn = el.querySelector('#signOut');
        if (signOutBtn) {
          signOutBtn.addEventListener('click', () => {
            if (window.Store && typeof Store.signOut === 'function') Store.signOut();
            u.toast('Signed out. All lessons stay open.', 'navy');
            if (!/^#\/profile/.test(location.hash) && el.isConnected) {
              const nextView = profile();
              el.innerHTML = nextView.html;
              if (window.hydrateIcons) hydrateIcons(el);
              if (nextView.mount) nextView.mount(el);
            }
          });
        }
      }
    };
  }

  /* =====================================================================
     7. BOARDGAME CAFE (Tabletop Mat Ceramic Tiles + Audio & Tea Menu)
     ===================================================================== */
  function cafe() {
    const u = M();
    ensureCampusStyles();
    const curAudio = window.Ambient ? Ambient.current : 'off';

    const html = `
      <div class="lc-m4-scope lc-cafe">
        <header class="lc-room-head">
          <div>
            <span class="lc-badge">${u.safeIcon('coffee')} THE BOARDGAME CAFÉ</span>
            <h1>Tabletop Break Mat</h1>
            <p class="lc-room-sub">Five guilt-free minutes: match ceramic element tiles, brew ambient audio, or start a 5-minute tea timer.</p>
          </div>
          <div class="lc-head-meta">
            <span class="lc-badge lc-badge--amber mono" id="lc-cafe-clock">05:00</span>
          </div>
        </header>

        <div class="lc-cafe-grid">
          <!-- Recessed Tabletop Playmat (Zero card-in-card nesting) -->
          <section class="lc-playmat" aria-label="Element Match Tabletop Mat">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <div>
                <strong class="mono" style="font-size:12px;">ELEMENT MATCH · CERAMIC TILES</strong>
                <div class="mono muted" style="font-size:12px;margin-top:2px;">
                  Moves: <strong id="lc-moves">0</strong> · Pairs: <strong id="lc-pairs">0/6</strong>
                </div>
              </div>
              <button type="button" class="lc-btn lc-btn--sm" id="lc-shuffle">${u.safeIcon('reset')} New Game</button>
            </div>
            <div class="lc-tile-grid" id="lc-memory"></div>
          </section>

          <!-- Slim Café Menu (Ambient Audio + 5-min Tea Timer) -->
          <aside class="lc-plate lc-cafe-menu" style="padding:18px;">
            <span class="lc-badge">CAFÉ MENU</span>
            <h2 style="font-size:1.1rem;margin-top:10px;">Synthesized Ambience</h2>
            <p class="muted" style="font-size:13px;margin:4px 0 10px;">Zero-MB Web Audio soundscapes while you rest.</p>
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;" id="lc-ambient-btns">
              ${[['off', 'volumeOff', 'Off'], ['lofi', 'music', 'Lofi'], ['rain', 'rain', 'Rain'], ['brown', 'wave', 'Brown Noise']].map(([k, ic, lbl]) => `
                <button type="button" class="lc-btn lc-btn--sm ${curAudio === k ? 'on lc-btn--teal' : ''}" data-sound="${k}">
                  ${u.safeIcon(ic)} ${lbl}
                </button>`).join('')}
            </div>

            <hr class="lc-divider"/>
            <h2 style="font-size:1.1rem;">5-Minute Tea Timer</h2>
            <p class="muted" style="font-size:13px;margin:4px 0 12px;">Syncs directly with your Pocket Chronometer.</p>
            <div style="display:flex;flex-direction:column;gap:8px;">
              <button type="button" class="lc-btn lc-btn--amber lc-btn--full" id="lc-tea-start">${u.safeIcon('coffee')} Start 5m Tea Timer</button>
              <button type="button" class="lc-btn lc-btn--primary lc-btn--full" id="lc-back-focus">${u.safeIcon('play')} Back to Focus</button>
            </div>
          </aside>
        </div>
      </div>`;

    return {
      html,
      mount(el) {
        u.petReact('tea', 'Take five! Flip two ceramic tiles to match symbol and element.');
        let first = null, lock = false, moves = 0, pairs = 0;
        const timers = [];

        function deal() {
          const picks = D.elements.slice().sort(() => Math.random() - 0.5).slice(0, 6);
          const deck = picks.flatMap(([sym, name]) => [
            { pair: sym, face: sym, kind: 'SYM' },
            { pair: sym, face: name, kind: 'NAME' }
          ]).sort(() => Math.random() - 0.5);

          moves = 0; pairs = 0; first = null; lock = false;
          el.querySelector('#lc-moves').textContent = '0';
          el.querySelector('#lc-pairs').textContent = '0/6';

          const grid = el.querySelector('#lc-memory');
          grid.innerHTML = deck.map((c, idx) => `
            <button type="button" class="cafe-tile" data-tile="${idx}" data-pair="${u.esc(c.pair)}" data-kind="${c.kind}" data-face="${u.esc(c.face)}" aria-label="Hidden ceramic tile" aria-pressed="false">
              <span class="cafe-tile-inner">
                <span class="cafe-tile-back">${u.safeIcon('atom')}</span>
                <span class="cafe-tile-front">
                  <span class="mono cafe-tile-kind">${c.kind}</span>
                  <span class="cafe-tile-val">${u.esc(c.face)}</span>
                </span>
              </span>
            </button>`).join('');

          grid.querySelectorAll('.cafe-tile').forEach((tile) => {
            tile.addEventListener('click', () => {
              if (lock || tile.classList.contains('is-open') || tile.classList.contains('matched')) return;
              tile.classList.add('is-open', 'flip');
              tile.setAttribute('aria-pressed', 'true');
              tile.setAttribute('aria-label', tile.dataset.face);

              if (!first) { first = tile; return; }
              moves++;
              el.querySelector('#lc-moves').textContent = String(moves);

              if (first.dataset.pair === tile.dataset.pair) {
                first.classList.add('matched', 'is-done');
                tile.classList.add('matched', 'is-done');
                first = null;
                pairs++;
                el.querySelector('#lc-pairs').textContent = pairs + '/6';
                if (pairs === 6) {
                  u.petReact('cheer', 'All 6 element pairs matched in ' + moves + ' moves!');
                  u.confetti(grid);
                  u.toast('Matched all 6 pairs in ' + moves + ' moves', 'amber');
                }
              } else {
                lock = true;
                const a = first;
                first = null;
                const tid = setTimeout(() => {
                  [a, tile].forEach((node) => {
                    node.classList.remove('is-open', 'flip');
                    node.setAttribute('aria-pressed', 'false');
                    node.setAttribute('aria-label', 'Hidden ceramic tile');
                  });
                  lock = false;
                }, 650);
                timers.push(tid);
              }
            });
          });
        }

        deal();
        el.querySelector('#lc-shuffle').addEventListener('click', deal);

        // Ambient audio buttons
        el.querySelectorAll('#lc-ambient-btns [data-sound]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const mode = btn.dataset.sound;
            if (window.Ambient && typeof Ambient.play === 'function') Ambient.play(mode);
            else if (mode === 'off') u.stopAmbient();
            el.querySelectorAll('#lc-ambient-btns [data-sound]').forEach((b) => {
              const active = b === btn;
              b.classList.toggle('on', active);
              b.classList.toggle('lc-btn--teal', active);
            });
            u.toast('Ambience: ' + mode, 'navy');
          });
        });

        // 5-min Tea Timer & Back to Focus
        el.querySelector('#lc-tea-start').addEventListener('click', () => {
          if (window.Timer) {
            const st = u.timerState();
            if (st && st.dur && st.dur.short !== 5 && typeof Timer.setCustom === 'function') {
              Timer.setCustom(st.dur.focus || 25, 5);
            }
            if (typeof Timer.setMode === 'function') Timer.setMode('short', true);
            else if (typeof Timer.start === 'function') Timer.start();
          }
          u.petReact('tea', '5-minute tea break started. Enjoy your rest.');
          u.toast('5-minute tea timer running', 'amber');
        });

        el.querySelector('#lc-back-focus').addEventListener('click', () => {
          if (window.Timer) {
            if (typeof Timer.setCustom === 'function') Timer.setCustom(25, 5);
            if (typeof Timer.setMode === 'function') {
              try { Timer.setMode('focus', true); } catch (e) {}
            }
            if (typeof Timer.start === 'function') Timer.start();
            if (typeof Timer.open === 'function') Timer.open(true);
          }
        });

        const clock = el.querySelector('#lc-cafe-clock');
        const updClock = () => {
          const st = u.timerState();
          if (window.Timer && typeof Timer.left === 'function' && (st.running || st.mode !== 'focus')) {
            clock.textContent = Timer.fmt(Timer.left());
          } else {
            clock.textContent = '05:00';
          }
        };
        updClock();
        const iv = setInterval(updClock, 500);
        u.onLeave(() => { clearInterval(iv); timers.forEach(clearTimeout); });
      }
    };
  }

  /* =====================================================================
     8. HOW WE STAY FREE & NOT FOUND
     ===================================================================== */
  function about() {
    const u = M();
    ensureCampusStyles();
    const html = `
      <div class="lc-m4-scope lc-about">
        <header class="lc-room-head">
          <div>
            <span class="lc-badge">${u.safeIcon('heart')} NON-PROFIT BY DESIGN</span>
            <h1>How The Learning Labs Stays Free</h1>
            <p class="lc-room-sub">Smart static caching keeps compute bills tiny so every Chemistry room, timer, and study hall stays open to all.</p>
          </div>
        </header>

        <section class="lc-plate lc-pipeline-grid" aria-label="3-Stage Cache Pipeline">
          <div class="lc-pipe-col">
            <span class="lc-badge lc-badge--teal">${u.safeIcon('bolt')} ~95% CACHED</span>
            <h2 style="font-size:1.15rem;margin-top:10px;">Pre-generated &amp; Reviewed</h2>
            <p class="muted" style="margin:6px 0 0;font-size:14px;">Core lessons, formula trays, diagrams, and curated playlists are authored once and stored statically.</p>
          </div>
          <div class="lc-pipe-col">
            <span class="lc-badge">${u.safeIcon('layers')} 0 AI CALLS</span>
            <h2 style="font-size:1.15rem;margin-top:10px;">Served Locally / Edge</h2>
            <p class="muted" style="margin:6px 0 0;font-size:14px;">Pages work cleanly offline and over slow mobile connections with zero backend latency.</p>
          </div>
          <div class="lc-pipe-col">
            <span class="lc-badge lc-badge--amber">${u.safeIcon('sparkles')} ~5% LIVE AI</span>
            <h2 style="font-size:1.15rem;margin-top:10px;">Live Only When Needed</h2>
            <p class="muted" style="margin:6px 0 0;font-size:14px;">Brand-new custom queries are generated once and cached for the next student.</p>
          </div>
        </section>

        <section class="lc-tiers-grid">
          <div class="lc-plate" style="padding:20px;">
            <span class="lc-badge lc-badge--teal">FOREVER</span>
            <h2 style="font-size:1.3rem;margin-top:8px;">Free Tier <span class="mono" style="color:var(--teal,#0D9482);">$0</span></h2>
            <ul class="lc-check-list">
              ${['All 8 Chemistry monographs & diagrams', 'All 9 PhET labs & clipboards', 'Adaptive quizzes & step breakdowns', 'Pocket Chronometer + Web Audio', 'Auditorium halls & Focus Heatmap'].map((x) => `<li>${u.safeIcon('check')}<span>${x}</span></li>`).join('')}
            </ul>
          </div>
          <div class="lc-plate" style="padding:20px;">
            <span class="lc-badge">OPTIONAL</span>
            <h2 style="font-size:1.3rem;margin-top:8px;">Supporter <span class="mono muted">later</span></h2>
            <ul class="lc-check-list">
              ${['Offline printable pack exports', 'Extended custom AI lab feedback', 'Helps keep servers free for every student'].map((x) => `<li>${u.safeIcon('check')}<span>${x}</span></li>`).join('')}
            </ul>
          </div>
        </section>

        <section class="lc-plate" style="padding:18px;margin-top:16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;" aria-label="Jump back into study rooms">
          <div>
            <strong class="mono" style="font-size:12px;">CONTINUE STUDYING</strong>
            <p class="muted" style="margin:2px 0 0;font-size:13.5px;">Jump straight back into any Chemistry study hall — no account required.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a class="lc-btn lc-btn--primary lc-btn--sm" href="#/classroom">${u.safeIcon('book')} Classroom</a>
            <a class="lc-btn lc-btn--teal lc-btn--sm" href="#/lab">${u.safeIcon('flask')} Laboratorium</a>
            <a class="lc-btn lc-btn--amber lc-btn--sm" href="#/quiz">${u.safeIcon('target')} Quiz Room</a>
          </div>
        </section>
      </div>`;
    return { html, mount() { u.petReact('happy', 'Open science for everyone — zero ads, zero paywalls.'); } };
  }

  function notFound() {
    const u = M();
    ensureCampusStyles();
    return {
      html: `
        <div class="lc-m4-scope">
          <div class="lc-plate" style="padding:28px;max-width:520px;margin:24px auto;text-align:center;">
            <span class="lc-badge">${u.safeIcon('compass')} 404 · UNCHARTED WING</span>
            <h1 style="font-size:1.6rem;margin-top:10px;">Lost on Campus?</h1>
            <p class="muted" style="margin:8px 0 18px;">That study room does not exist yet.</p>
            <a class="lc-btn lc-btn--primary" href="#/">Back to Campus Island</a>
          </div>
        </div>`,
      mount() {}
    };
  }

  return { groups, room, profile, cafe, about, notFound };
})();
