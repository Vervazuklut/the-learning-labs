/* =========================================================================
   Pip — Interactive 2D Goggled Lab-Owl Study Companion
   Draftsman's Ligne Claire SVG + crisp 1.5px ink-bordered speech bubble.
   Zero emojis, zero gradients, zero blurred shadows, zero backdrop-filter.
   Classic <script> IIFE (file://-safe, zero ES imports/exports).
   ========================================================================= */
window.Pet = (function () {
  var TIPS = [
    'Units cancel like fractions — write them on every step.',
    'Stuck on a limiting reagent? Pick the reactant that makes less product.',
    'Each pH unit is a 10x shift in hydronium concentration.',
    'Always convert Celsius to Kelvin before using PV = nRT.',
    'M1V1 = M2V2 works for dilutions because moles of solute stay constant.',
    'Short breaks help memory stick. Try the Boardgame Cafe when the timer chimes.',
    'Click any formula tray to copy it straight to your clipboard.',
    'Equilibrium means equal forward and reverse rates — not equal concentrations.'
  ];

  var VALID_MOODS = {
    idle: 'Study companion',
    happy: 'Cheering you on',
    thinking: 'Thinking with you',
    tea: 'Break time',
    cheer: 'Cheering you on'
  };

  var BUBBLE_STYLE = [
    'background:var(--surface, #FCFBF7)',
    'color:var(--text, #1E2430)',
    'border:1.5px solid var(--ink-line, #0E2148)',
    'border-radius:10px 10px 2px 10px',
    'box-shadow:2px 2px 0 var(--shadow-ink, #0E2148)',
    'backdrop-filter:none',
    '-webkit-backdrop-filter:none'
  ].join(';');

  var PILL_STYLE = [
    'background:var(--surface, #FCFBF7)',
    'color:var(--text, #1E2430)',
    'border:1.5px solid var(--ink-line, #0E2148)',
    'border-radius:10px',
    'box-shadow:2px 2px 0 var(--shadow-ink, #0E2148)',
    'backdrop-filter:none',
    '-webkit-backdrop-filter:none'
  ].join(';');

  var dock = null;
  var visible = false;
  var minimized = false;
  var mood = 'idle';
  var bubbleText = '';
  var bubbleVisible = false;
  var bubbleTimer = null;
  var moodTimer = null;
  var tipIndex = 0;

  function pipSvg() {
    return [
      '<svg class="pet-svg" viewBox="0 0 80 88" aria-hidden="true">',
      '  <ellipse cx="40" cy="82" rx="18" ry="3" fill="#0E2148" fill-opacity="0.16"/>',
      '  <g class="pet-body-grp">',
      '    <!-- Tail feathers (Oxford Navy + Emerald Teal tip) -->',
      '    <path d="M33 69 L29 79 L36 75 L40 80 L44 75 L51 79 L47 69 Z" fill="#1E2E4A" stroke="#0E2148" stroke-width="1.6" stroke-linejoin="round"/>',
      '    <path d="M36 75 L40 80 L44 75 Z" fill="#0D9482" stroke="#0E2148" stroke-width="1.3" stroke-linejoin="round"/>',
      '    <!-- Amber 3-toed talons -->',
      '    <g stroke="#0E2148" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="#F2A93B">',
      '      <path d="M31 74 L28 80 M31 74 L31 81 M31 74 L34 80"/>',
      '      <path d="M49 74 L46 80 M49 74 L49 81 M49 74 L52 80"/>',
      '    </g>',
      '    <!-- Round alabaster owl body & head -->',
      '    <path d="M21 48 C21 31, 59 31, 59 48 C61 65, 53 75, 40 75 C27 75, 19 65, 21 48 Z" fill="#FCFBF7" stroke="#0E2148" stroke-width="1.8" stroke-linejoin="round"/>',
      '    <ellipse cx="40" cy="29" rx="17.5" ry="13.5" fill="#FCFBF7" stroke="#0E2148" stroke-width="1.8"/>',
      '    <!-- Warm parchment facial disc -->',
      '    <path d="M25 28 C25 22, 35 21, 40 25 C45 21, 55 22, 55 28 C55 36, 48 40, 40 40 C32 40, 25 36, 25 28 Z" fill="#F3ECE0" stroke="#0E2148" stroke-width="1.3" stroke-linejoin="round"/>',
      '    <!-- Delicate Oxford Navy chest feather V-flecks -->',
      '    <path d="M32 52 L34.5 54.8 L37 52 M43 52 L45.5 54.8 L48 52 M37.5 59 L40 61.8 L42.5 59 M33 65 L35.2 67.5 L37.4 65 M42.6 65 L44.8 67.5 L47 65" fill="none" stroke="#1E2E4A" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
      '    <!-- Emerald-teal scarf collar & trailing tab -->',
      '    <path d="M25 40 Q40 46 55 40 Q56 45 40 48 Q24 45 25 40 Z" fill="#0D9482" stroke="#0E2148" stroke-width="1.6" stroke-linejoin="round"/>',
      '    <path class="pet-scarf-tail" d="M48 44 L54 53 L47 54 L44 46 Z" fill="#14C2A3" stroke="#0E2148" stroke-width="1.5" stroke-linejoin="round"/>',
      '    <!-- Left wing (viewer left): rest & wave variants (Oxford Navy + Emerald Teal tip) -->',
      '    <g class="pet-wing-l-rest">',
      '      <path d="M22 44 C14 50, 14 64, 23 68 C25 60, 25 51, 22 44 Z" fill="#1E2E4A" stroke="#0E2148" stroke-width="1.8" stroke-linejoin="round"/>',
      '      <path d="M17.5 56 C16.5 62, 18.5 66, 23 67 C23 63, 21.5 59, 17.5 56 Z" fill="#0D9482" stroke="#0E2148" stroke-width="1.3" stroke-linejoin="round"/>',
      '    </g>',
      '    <g class="pet-wing-l-wave" style="display:none;">',
      '      <path d="M22 47 C13 42, 8 31, 13 26 C18 28, 22 36, 24 44 Z" fill="#1E2E4A" stroke="#0E2148" stroke-width="1.8" stroke-linejoin="round"/>',
      '      <path d="M13 26 C11 30, 12 35, 16 37 C17 33, 16 28, 13 26 Z" fill="#14C2A3" stroke="#0E2148" stroke-width="1.3" stroke-linejoin="round"/>',
      '    </g>',
      '    <!-- Right wing (viewer right): rest, thinking, & cheer variants -->',
      '    <g class="pet-wing-r-rest">',
      '      <path d="M58 44 C66 50, 66 64, 57 68 C55 60, 55 51, 58 44 Z" fill="#1E2E4A" stroke="#0E2148" stroke-width="1.8" stroke-linejoin="round"/>',
      '      <path d="M62.5 56 C63.5 62, 61.5 66, 57 67 C57 63, 58.5 59, 62.5 56 Z" fill="#0D9482" stroke="#0E2148" stroke-width="1.3" stroke-linejoin="round"/>',
      '    </g>',
      '    <g class="pet-wing-r-think" style="display:none;">',
      '      <path d="M57 48 C63 45, 62 36, 51 36 C49 40, 52 45, 57 48 Z" fill="#1E2E4A" stroke="#0E2148" stroke-width="1.8" stroke-linejoin="round"/>',
      '      <path d="M54 36 C51 36, 50 38, 51 40 C54 40, 56 38, 54 36 Z" fill="#14C2A3" stroke="#0E2148" stroke-width="1.3" stroke-linejoin="round"/>',
      '    </g>',
      '    <g class="pet-wing-r-cheer" style="display:none;">',
      '      <path d="M58 47 C67 42, 72 31, 67 26 C62 28, 58 36, 56 44 Z" fill="#1E2E4A" stroke="#0E2148" stroke-width="1.8" stroke-linejoin="round"/>',
      '      <path d="M67 26 C69 30, 68 35, 64 37 C63 33, 64 28, 67 26 Z" fill="#14C2A3" stroke="#0E2148" stroke-width="1.3" stroke-linejoin="round"/>',
      '    </g>',
      '    <!-- Oxford Navy crown & pointed ear tufts -->',
      '    <path d="M22 24 L19 10 L31 18.5 C36 15.5, 44 15.5, 49 18.5 L61 10 L58 24 C53 19.5, 45 18.5, 40 22 C35 18.5, 27 19.5, 22 24 Z" fill="#1E2E4A" stroke="#0E2148" stroke-width="1.7" stroke-linejoin="round"/>',
      '    <!-- Oxford Navy goggle strap -->',
      '    <rect x="21" y="25.5" width="38" height="3.8" rx="1.5" fill="#0E2148"/>',
      '    <!-- Emerald Teal + Brass laboratory goggles with flat ice-teal lenses -->',
      '    <circle cx="31.5" cy="28" r="8.6" fill="#0D9482" stroke="#0E2148" stroke-width="1.4"/>',
      '    <circle cx="31.5" cy="28" r="7.2" fill="#D2F4EE" stroke="#D98B1C" stroke-width="2.1"/>',
      '    <circle cx="48.5" cy="28" r="8.6" fill="#0D9482" stroke="#0E2148" stroke-width="1.4"/>',
      '    <circle cx="48.5" cy="28" r="7.2" fill="#D2F4EE" stroke="#D98B1C" stroke-width="2.1"/>',
      '    <rect x="38.2" y="26.5" width="3.6" height="3" rx="1" fill="#F2A93B" stroke="#0E2148" stroke-width="1.2"/>',
      '    <!-- Crisp Ligne Claire lens highlights -->',
      '    <path d="M26.8 24.2 L29.4 22.3 M43.8 24.2 L46.4 22.3" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>',
      '    <!-- Crisp bright eyes inside goggles -->',
      '    <g class="pet-eyes">',
      '      <g class="pet-eyes-open">',
      '        <circle cx="31.5" cy="28.2" r="4.1" fill="#FFFFFF"/>',
      '        <circle cx="48.5" cy="28.2" r="4.1" fill="#FFFFFF"/>',
      '        <circle class="pet-pupil-l" cx="31.5" cy="28.2" r="2.7" fill="#0E2148"/>',
      '        <circle class="pet-pupil-r" cx="48.5" cy="28.2" r="2.7" fill="#0E2148"/>',
      '        <circle cx="32.5" cy="27" r="1.0" fill="#FFFFFF"/>',
      '        <circle cx="49.5" cy="27" r="1.0" fill="#FFFFFF"/>',
      '      </g>',
      '      <g class="pet-eyes-happy" style="display:none;">',
      '        <path d="M27.8 29 Q31.5 24.5 35.2 29" fill="none" stroke="#0E2148" stroke-width="2.1" stroke-linecap="round"/>',
      '        <path d="M44.8 29 Q48.5 24.5 52.2 29" fill="none" stroke="#0E2148" stroke-width="2.1" stroke-linecap="round"/>',
      '      </g>',
      '    </g>',
      '    <!-- Tiny amber beak -->',
      '    <path class="pet-beak-closed" d="M37 33 L43 33 L40 39 Z" fill="#F2A93B" stroke="#0E2148" stroke-width="1.5" stroke-linejoin="round"/>',
      '    <g class="pet-beak-open" style="display:none;">',
      '      <path d="M37 32.5 L43 32.5 L40 37 Z" fill="#F2A93B" stroke="#0E2148" stroke-width="1.4" stroke-linejoin="round"/>',
      '      <path d="M38 35.5 L42 35.5 L40 40 Z" fill="#D98B1C" stroke="#0E2148" stroke-width="1.3" stroke-linejoin="round"/>',
      '    </g>',
      '    <!-- Tea cup & rising geometric steam (tea mood) -->',
      '    <g class="pet-teacup" style="display:none;opacity:0;">',
      '      <path d="M56 56 h11 v7 a5.5 4 0 0 1 -11 0 z" fill="#FCFBF7" stroke="#0E2148" stroke-width="1.6" stroke-linejoin="round"/>',
      '      <rect x="56.8" y="59" width="9.4" height="2.4" fill="#0D9482"/>',
      '      <path d="M67 58 a2.5 2.5 0 0 1 0 4" fill="none" stroke="#0E2148" stroke-width="1.5"/>',
      '      <path class="pet-steam" d="M59.5 53 q-1.5 -3 0 -6 M63.5 53 q1.5 -3 0 -6" fill="none" stroke="#0D9482" stroke-width="1.5" stroke-linecap="round"/>',
      '    </g>',
      '  </g>',
      '  <!-- Thinking thought mark with tiny Erlenmeyer flask (thinking mood) -->',
      '  <g class="pet-think" style="display:none;opacity:0;">',
      '    <circle cx="58" cy="18" r="1.8" fill="#FCFBF7" stroke="#0E2148" stroke-width="1.4"/>',
      '    <circle cx="62.5" cy="14" r="2.4" fill="#FCFBF7" stroke="#0E2148" stroke-width="1.4"/>',
      '    <circle cx="69.5" cy="8.5" r="7" fill="#FCFBF7" stroke="#0E2148" stroke-width="1.5"/>',
      '    <path d="M68 4.5 h3 M68.7 4.5 v2.5 L66 11.5 h7 L70.3 7 v-2.5" fill="#0D9482" stroke="#0E2148" stroke-width="1.2" stroke-linejoin="round"/>',
      '  </g>',
      '  <!-- Crisp Ligne Claire geometric sparkle stars (happy / cheer moods) -->',
      '  <g class="pet-sparkles" style="display:none;opacity:0;">',
      '    <path d="M10 14 l1.8 3.6 3.6 1.8 -3.6 1.8 -1.8 3.6 -1.8 -3.6 -3.6 -1.8 3.6 -1.8 Z" fill="#F2A93B" stroke="#0E2148" stroke-width="1.2" stroke-linejoin="round"/>',
      '    <path d="M69 12 l1.5 3 3 1.5 -3 1.5 -1.5 3 -1.5 -3 -3 -1.5 3 -1.5 Z" fill="#14C2A3" stroke="#0E2148" stroke-width="1.2" stroke-linejoin="round"/>',
      '  </g>',
      '</svg>'
    ].join('\n');
  }

  function chime() {
    try {
      if (window.Ambient && typeof window.Ambient.sfx === 'function') {
        window.Ambient.sfx('pet');
      }
    } catch (e) {}
  }

  function fallbackMinIcon(isMin) {
    return isMin
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>'
      : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
  }

  function statusLabel(m) {
    return VALID_MOODS[m] || VALID_MOODS.idle;
  }

  function setElDisplay(selector, showEl) {
    if (!dock) return;
    var el = dock.querySelector(selector);
    if (el) el.style.display = showEl ? '' : 'none';
  }

  function applyMoodVisuals(currentMood) {
    if (!dock) return;
    var isWaveL = currentMood === 'happy' || currentMood === 'cheer';
    var isThink = currentMood === 'thinking';
    var isTea = currentMood === 'tea';
    var isCheer = currentMood === 'cheer';
    var isHappyEyes = currentMood === 'happy' || currentMood === 'tea' || currentMood === 'cheer';

    setElDisplay('.pet-wing-l-rest', !isWaveL);
    setElDisplay('.pet-wing-l-wave', isWaveL);

    setElDisplay('.pet-wing-r-rest', !isThink && !isCheer);
    setElDisplay('.pet-wing-r-think', isThink);
    setElDisplay('.pet-wing-r-cheer', isCheer);

    setElDisplay('.pet-eyes-open', !isHappyEyes);
    setElDisplay('.pet-eyes-happy', isHappyEyes);

    setElDisplay('.pet-beak-closed', !(currentMood === 'happy' || isCheer));
    setElDisplay('.pet-beak-open', currentMood === 'happy' || isCheer);

    var pupilL = dock.querySelector('.pet-pupil-l');
    var pupilR = dock.querySelector('.pet-pupil-r');
    if (pupilL && pupilR) {
      pupilL.setAttribute('cx', isThink ? '33.0' : '31.5');
      pupilL.setAttribute('cy', isThink ? '26.8' : '28.2');
      pupilR.setAttribute('cx', isThink ? '50.0' : '48.5');
      pupilR.setAttribute('cy', isThink ? '26.8' : '28.2');
    }

    var bodyGrp = dock.querySelector('.pet-body-grp');
    if (bodyGrp) {
      bodyGrp.style.transform = isThink ? 'rotate(-5deg)' : '';
    }

    var teacup = dock.querySelector('.pet-teacup');
    if (teacup) {
      teacup.style.display = isTea ? '' : 'none';
      teacup.style.opacity = isTea ? '1' : '0';
    }

    var thinkMark = dock.querySelector('.pet-think');
    if (thinkMark) {
      thinkMark.style.display = isThink ? '' : 'none';
      thinkMark.style.opacity = isThink ? '1' : '0';
    }

    var sparkles = dock.querySelector('.pet-sparkles');
    if (sparkles) {
      var showSparkles = currentMood === 'happy' || isCheer;
      sparkles.style.display = showSparkles ? '' : 'none';
      sparkles.style.opacity = showSparkles ? '1' : '0';
    }
  }

  function syncVisibilityAttrs() {
    if (!dock) return;
    dock.dataset.visible = String(visible);
    dock.style.pointerEvents = visible ? '' : 'none';
    var outerDock = document.getElementById('petDock');
    if (outerDock && outerDock !== dock) {
      outerDock.dataset.visible = String(visible);
    }
  }

  function cycleTip() {
    if (minimized) {
      minimized = false;
      render();
    }
    var idx = tipIndex++;
    var tip = TIPS[idx % TIPS.length];
    var clickMood = (idx % 3 === 2) ? 'cheer' : 'happy';
    react(clickMood, tip, 4600);
    chime();
    return tip;
  }

  function render() {
    if (typeof document === 'undefined') return null;
    var root = document.getElementById('petRoot');
    var host = root || document.getElementById('petDock');
    if (!host) return null;

    var minIconHtml = (typeof window.icon === 'function')
      ? window.icon(minimized ? 'chevronLeft' : 'minus')
      : fallbackMinIcon(minimized);

    var inner = [
      '<div class="pet-bubble' + (bubbleVisible && bubbleText ? ' show' : '') + '" id="petBubble" role="status" aria-live="polite" style="' + BUBBLE_STYLE + '"></div>',
      '<div class="pet-pill" style="' + PILL_STYLE + '">',
      '  <button class="pet-avatar-btn pet-btn" id="petTap" type="button" aria-label="Say hello to Pip, your study companion" style="background:transparent;border:0;padding:0;cursor:pointer;">',
           pipSvg(),
      '  </button>',
      '  <div class="pet-meta">',
      '    <strong>Pip</strong>',
      '    <span id="petStatus">' + statusLabel(mood) + '</span>',
      '  </div>',
      '  <button class="pet-min-btn" id="petMin" type="button" aria-label="' + (minimized ? 'Expand Pip' : 'Minimize Pip') + '" title="' + (minimized ? 'Show Pip' : 'Tuck Pip away') + '" style="background:transparent;border:1px solid transparent;border-radius:6px;cursor:pointer;">',
           minIconHtml,
      '  </button>',
      '</div>'
    ].join('\n');

    if (host.id === 'petDock') {
      dock = host;
      dock.classList.add('pet-dock');
      dock.innerHTML = inner;
    } else {
      var existingDock = document.getElementById('petDock');
      var dockIdAttr = (existingDock && existingDock !== host) ? '' : ' id="petDock"';
      host.innerHTML = '<div class="pet-dock"' + dockIdAttr + '>' + inner + '</div>';
      dock = host.querySelector('.pet-dock');
    }

    dock.dataset.min = String(minimized);
    dock.dataset.mood = mood;
    syncVisibilityAttrs();

    var bubble = dock.querySelector('#petBubble');
    if (bubble && bubbleText) {
      bubble.textContent = bubbleText;
    }

    applyMoodVisuals(mood);

    var tap = dock.querySelector('#petTap');
    var minBtn = dock.querySelector('#petMin');

    if (tap) {
      tap.addEventListener('click', function () {
        cycleTip();
      });
    }

    if (minBtn) {
      minBtn.addEventListener('click', function () {
        minimized = !minimized;
        render();
      });
    }

    return dock;
  }

  function setMood(nextMood, durationMs) {
    if (!dock || !dock.isConnected) render();
    mood = VALID_MOODS[nextMood] ? nextMood : 'idle';

    clearTimeout(moodTimer);
    if (dock) {
      dock.dataset.mood = mood;
      var status = dock.querySelector('#petStatus');
      if (status) status.textContent = statusLabel(mood);
      applyMoodVisuals(mood);
    }

    if (mood !== 'idle' && typeof durationMs === 'number' && durationMs > 0) {
      moodTimer = setTimeout(function () {
        setMood('idle');
      }, durationMs);
    }
    return mood;
  }

  function react(nextMood, msg, durationMs) {
    if (!dock || !dock.isConnected) init();
    if (!dock) return;

    var revertDelay = (typeof durationMs === 'number' && durationMs > 0) ? durationMs : 3400;
    setMood(nextMood, revertDelay);

    var bubble = dock.querySelector('#petBubble');
    if (typeof msg === 'string' && msg.trim() && bubble) {
      bubbleText = msg;
      bubbleVisible = true;
      bubble.textContent = msg;
      bubble.classList.add('show');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(function () {
        bubbleVisible = false;
        if (dock) {
          var b = dock.querySelector('#petBubble');
          if (b) b.classList.remove('show');
        }
      }, (typeof durationMs === 'number' && durationMs > 0) ? durationMs : 3800);
    }
  }

  function show(v) {
    visible = !!v;
    if (!dock || !dock.isConnected) init();
    if (!dock) return;
    syncVisibilityAttrs();
  }

  function init() {
    render();
  }

  return {
    init: init,
    render: render,
    show: show,
    setMood: setMood,
    react: react,
    cycleTip: cycleTip,
    getMood: function () { return mood; },
    isVisible: function () { return visible; }
  };
})();
