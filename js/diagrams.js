/* =========================================================================
   Interactive Ligne Claire Chemistry Diagrams & Quiz Schematics
   Zero gradients, zero blur/dropShadow filters, zero emojis.
   ========================================================================= */
window.Diagrams = (function () {
  const INK = 'var(--ink-line, var(--m4-ink-line, #0E2148))';
  const TEXT = 'var(--ink, var(--m4-ink, #0E2148))';
  const MUTED = 'var(--muted, var(--m4-muted, #5F6878))';
  const SURF = 'var(--surface, var(--m4-surface, #FCFBF7))';
  const SURF_ALT = 'var(--surface-alt, var(--m4-surface-alt, #F8F6F0))';
  const WELL = 'var(--bg-well, var(--m4-bg-well, #EAE5D9))';
  const LINE = 'var(--line, var(--m4-line, #DCD6C8))';
  const TEAL = 'var(--teal, #0D9482)';
  const TEAL_B = 'var(--teal-bright, #14C2A3)';
  const AMBER = 'var(--amber, #D98B1C)';
  const AMBER_B = 'var(--amber-bright, #F2A93B)';
  const CORAL = 'var(--coral, #D65D45)';
  const MONO = "var(--font-mono, 'JetBrains Mono', ui-monospace, Consolas, monospace)";
  const BODY = "var(--font-body, 'Inter', system-ui, sans-serif)";

  /* ---------- Exact Strong-Acid / Strong-Base Stoichiometry ---------- */
  // 100 mL of 0.10 M HCl titrated with 0.10 M NaOH (V in 0..200 mL)
  function calcTitrationPH(volMl) {
    const Va = 100;
    const Ca = 0.10;
    const Cb = 0.10;
    const Kw = 1e-14;
    const delta = (Ca * Va - Cb * volMl) / (Va + volMl);
    let hPlus;
    if (delta >= 0) {
      hPlus = (delta + Math.sqrt(delta * delta + 4 * Kw)) / 2;
    } else {
      hPlus = (2 * Kw) / (-delta + Math.sqrt(delta * delta + 4 * Kw));
    }
    return -Math.log10(hPlus);
  }

  function buildSCurvePath() {
    const pts = [];
    for (let v = 0; v <= 200; v += 4) {
      if (v > 92 && v < 108) continue;
      pts.push(v);
    }
    [93, 95, 97, 98, 99, 99.4, 99.8, 100, 100.2, 100.6, 101, 102, 103, 105, 107].forEach((v) => pts.push(v));
    pts.sort((a, b) => a - b);
    return pts.map((v, idx) => {
      const x = (295 + v * 1.1).toFixed(2);
      const y = (224 - calcTitrationPH(v) * 14).toFixed(2);
      return (idx === 0 ? 'M' : 'L') + x + ' ' + y;
    }).join(' ');
  }

  /* =====================================================================
     1. ACID-BASE: Titration Burette + Live pH S-Curve (Approved Mockup)
     ===================================================================== */
  function acidBaseDiagram() {
    const sPath = buildSCurvePath();
    const html = `
      <div class="lc-diagram-plate" data-diagram="acid-base">
        <div class="lc-diagram-head">
          <span class="lc-badge">INTERACTIVE TITRATION · 0.10 M HCl + 0.10 M NaOH</span>
          <span class="lc-diagram-hint mono">Equivalence: 100 mL · pH 7.00</span>
        </div>
        <div class="lc-diagram-canvas">
          <svg viewBox="0 0 560 270" width="100%" role="img" aria-label="Interactive Acid-Base Titration Burette and pH S-Curve" style="display:block;height:auto;">
            <!-- LEFT ZONE: RETORT STAND, BURETTE & ERLENMEYER FLASK -->
            <g>
              <!-- Stand base & foot pads -->
              <rect x="44" y="242" width="14" height="5" rx="1" fill="${INK}"/>
              <rect x="150" y="242" width="14" height="5" rx="1" fill="${INK}"/>
              <rect x="36" y="234" width="136" height="8" rx="1.5" fill="${SURF_ALT}" stroke="${INK}" stroke-width="2"/>
              <!-- Vertical rod -->
              <rect x="61" y="26" width="5" height="208" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
              <!-- Clamp assembly -->
              <rect x="57" y="81" width="13" height="14" rx="2" fill="${WELL}" stroke="${INK}" stroke-width="1.8"/>
              <rect x="70" y="85" width="44" height="6" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
              <circle cx="54" cy="88" r="3.5" fill="${INK}"/>
              <path d="M112 82 h22 v12 h-22" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>

              <!-- Burette glass column -->
              <rect x="115" y="24" width="16" height="114" fill="${SURF}" stroke="${INK}" stroke-width="1.9"/>
              <path d="M112 24 h22" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
              <!-- Burette dynamic liquid -->
              <rect id="ab-bur-liq" x="116.5" y="77" width="13" height="59.5" fill="${TEAL}"/>
              <line id="ab-bur-meniscus" x1="116.5" y1="77" x2="129.5" y2="77" stroke="${INK}" stroke-width="1.6"/>
              <!-- Burette graduation ticks -->
              <g stroke="${INK}" stroke-width="1.2" opacity="0.8">
                <line x1="125" y1="34" x2="131" y2="34"/>
                <line x1="127" y1="43" x2="131" y2="43"/>
                <line x1="125" y1="52" x2="131" y2="52"/>
                <line x1="127" y1="61" x2="131" y2="61"/>
                <line x1="125" y1="70" x2="131" y2="70"/>
                <line x1="127" y1="79" x2="131" y2="79"/>
                <line x1="125" y1="88" x2="131" y2="88"/>
                <line x1="127" y1="97" x2="131" y2="97"/>
                <line x1="125" y1="106" x2="131" y2="106"/>
                <line x1="127" y1="115" x2="131" y2="115"/>
                <line x1="125" y1="124" x2="131" y2="124"/>
              </g>
              <!-- Stopcock & tapered tip -->
              <path d="M119 138 L123 158 L127 138 Z" fill="${SURF}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
              <rect x="108" y="139" width="24" height="5" rx="1.5" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.6"/>
              <circle cx="133" cy="141.5" r="3" fill="${INK}"/>
              <!-- Falling droplet -->
              <path id="ab-drop" d="M123 161 C120 166 119.5 170 123 170 C126.5 170 126 166 123 161 Z" fill="${TEAL}" stroke="${INK}" stroke-width="1.2"/>

              <!-- Erlenmeyer Flask -->
              <path d="M113 176 H133 V195 L155 228 Q158 234 150 234 H96 Q88 234 91 228 L113 195 Z" fill="${SURF}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
              <!-- Dynamic flask liquid fill -->
              <polygon id="ab-flask-liq" points="103,212 143,212 153,229 149,232.5 97,232.5 93,229" fill="${TEAL}"/>
              <line id="ab-flask-meniscus" x1="103" y1="212" x2="143" y2="212" stroke="${INK}" stroke-width="1.6"/>
              <!-- Flask rim -->
              <rect x="110" y="173" width="26" height="4" rx="1.5" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
              <text x="123" y="258" text-anchor="middle" font-family="${MONO}" font-size="10.5" fill="${MUTED}">100 mL HCl</text>
            </g>

            <!-- RIGHT ZONE: LIVE pH S-CURVE -->
            <g>
              <!-- Reference crosshairs at (100 mL, pH 7) -->
              <line x1="405" y1="28" x2="405" y2="224" stroke="${LINE}" stroke-width="1.2" stroke-dasharray="4 3"/>
              <line x1="295" y1="126" x2="515" y2="126" stroke="${LINE}" stroke-width="1.2" stroke-dasharray="4 3"/>

              <!-- Axes -->
              <polyline points="295,24 295,224 519,224" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>

              <!-- Y-axis ticks & labels (0..14) -->
              <g font-family="${MONO}" font-size="10.5" fill="${TEXT}" text-anchor="end">
                <line x1="291" y1="224" x2="295" y2="224" stroke="${INK}" stroke-width="1.4"/><text x="287" y="228">0</text>
                <line x1="291" y1="196" x2="295" y2="196" stroke="${INK}" stroke-width="1.4"/><text x="287" y="200">2</text>
                <line x1="291" y1="168" x2="295" y2="168" stroke="${INK}" stroke-width="1.4"/><text x="287" y="172">4</text>
                <line x1="291" y1="140" x2="295" y2="140" stroke="${INK}" stroke-width="1.4"/><text x="287" y="144">6</text>
                <line x1="291" y1="112" x2="295" y2="112" stroke="${INK}" stroke-width="1.4"/><text x="287" y="116">8</text>
                <line x1="291" y1="84" x2="295" y2="84" stroke="${INK}" stroke-width="1.4"/><text x="287" y="88">10</text>
                <line x1="291" y1="56" x2="295" y2="56" stroke="${INK}" stroke-width="1.4"/><text x="287" y="60">12</text>
                <line x1="291" y1="28" x2="295" y2="28" stroke="${INK}" stroke-width="1.4"/><text x="287" y="32">14</text>
              </g>
              <text x="256" y="128" text-anchor="middle" transform="rotate(-90 256 128)" font-family="${BODY}" font-size="11.5" font-weight="600" fill="${TEXT}">pH</text>

              <!-- X-axis ticks & labels (0..200 mL) -->
              <g font-family="${MONO}" font-size="10.5" fill="${TEXT}" text-anchor="middle">
                <line x1="295" y1="224" x2="295" y2="228" stroke="${INK}" stroke-width="1.4"/><text x="295" y="240">0</text>
                <line x1="350" y1="224" x2="350" y2="228" stroke="${INK}" stroke-width="1.4"/><text x="350" y="240">50</text>
                <line x1="405" y1="224" x2="405" y2="228" stroke="${INK}" stroke-width="1.4"/><text x="405" y="240">100</text>
                <line x1="460" y1="224" x2="460" y2="228" stroke="${INK}" stroke-width="1.4"/><text x="460" y="240">150</text>
                <line x1="515" y1="224" x2="515" y2="228" stroke="${INK}" stroke-width="1.4"/><text x="515" y="240">200</text>
              </g>
              <text x="405" y="258" text-anchor="middle" font-family="${BODY}" font-size="11.5" font-weight="600" fill="${TEXT}">Volume NaOH mL</text>

              <!-- Exact pH S-Curve -->
              <path d="${sPath}" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>

              <!-- Static Equivalence Point dot & label -->
              <circle cx="405" cy="126" r="4.8" fill="${TEAL}" stroke="${SURF}" stroke-width="1.4"/>
              <text x="415" y="122" font-family="${BODY}" font-size="11" font-weight="600" fill="${TEAL}">Equivalence</text>
              <text x="415" y="135" font-family="${BODY}" font-size="11" font-weight="600" fill="${TEAL}">Point</text>

              <!-- Moving Amber tracer guide & dot -->
              <line id="ab-guide" x1="405" y1="126" x2="405" y2="224" stroke="${AMBER}" stroke-width="1.3" stroke-dasharray="3 2"/>
              <circle id="ab-tracer" cx="405" cy="126" r="5.5" fill="${AMBER_B}" stroke="${INK}" stroke-width="1.8"/>
            </g>
          </svg>
        </div>
        <div class="lc-diagram-controls">
          <div class="lc-dc-row">
            <label class="lc-dc-slider">
              <span class="mono">NaOH added</span>
              <input id="ab-vol" type="range" min="0" max="200" step="1" value="100" aria-label="Volume NaOH in milliliters"/>
            </label>
            <div class="lc-dc-btns">
              <button type="button" class="lc-btn lc-btn--teal lc-btn--sm" id="ab-play">Play</button>
              <button type="button" class="lc-btn lc-btn--sm" id="ab-reset">Reset (0 mL)</button>
              <button type="button" class="lc-btn lc-btn--sm" id="ab-eq">Equivalence (100 mL)</button>
            </div>
          </div>
          <div class="lc-dc-readout mono" id="ab-readout">
            <span>NaOH: <strong id="ab-out-v">100 mL</strong></span>
            <span><strong id="ab-out-ph">pH 7.00</strong></span>
            <span>Zone: <strong id="ab-out-zone">Equivalence Point</strong></span>
          </div>
        </div>
      </div>`;

    return {
      html,
      mount(rootEl) {
        const slider = rootEl.querySelector('#ab-vol');
        const playBtn = rootEl.querySelector('#ab-play');
        const resetBtn = rootEl.querySelector('#ab-reset');
        const eqBtn = rootEl.querySelector('#ab-eq');
        const burLiq = rootEl.querySelector('#ab-bur-liq');
        const burMen = rootEl.querySelector('#ab-bur-meniscus');
        const drop = rootEl.querySelector('#ab-drop');
        const flaskLiq = rootEl.querySelector('#ab-flask-liq');
        const flaskMen = rootEl.querySelector('#ab-flask-meniscus');
        const tracer = rootEl.querySelector('#ab-tracer');
        const guide = rootEl.querySelector('#ab-guide');
        const outV = rootEl.querySelector('#ab-out-v');
        const outPh = rootEl.querySelector('#ab-out-ph');
        const outZone = rootEl.querySelector('#ab-out-zone');

        let vol = 100;
        let playing = false;
        let animIv = null;
        let lastTs = 0;

        function paint(v) {
          vol = Math.max(0, Math.min(200, v));
          slider.value = Math.round(vol);
          const ph = calcTitrationPH(vol);
          const frac = vol / 200;

          // Burette level drops from y=32 (0 mL) down to y=132 (200 mL)
          const topY = 32 + frac * 100;
          const h = Math.max(1, 136.5 - topY);
          burLiq.setAttribute('y', topY.toFixed(1));
          burLiq.setAttribute('height', h.toFixed(1));
          burMen.setAttribute('y1', topY.toFixed(1));
          burMen.setAttribute('y2', topY.toFixed(1));

          // Droplet visibility & subtle bob
          const showDrop = vol > 0 && vol < 200;
          drop.style.opacity = showDrop ? '1' : '0';
          const dropOffset = playing ? ((vol * 3.5) % 10) : 0;
          drop.setAttribute('transform', 'translate(0, ' + dropOffset.toFixed(1) + ')');

          // Flask liquid rises slightly from y=217 to y=206 as NaOH is added
          const fTopY = 217 - frac * 11;
          const halfW = 16 + ((fTopY - 195) / 35) * 10;
          const xL = (123 - halfW).toFixed(1);
          const xR = (123 + halfW).toFixed(1);
          flaskLiq.setAttribute('points', `${xL},${fTopY.toFixed(1)} ${xR},${fTopY.toFixed(1)} 153,229 149,232.5 97,232.5 93,229`);
          flaskMen.setAttribute('x1', xL);
          flaskMen.setAttribute('x2', xR);
          flaskMen.setAttribute('y1', fTopY.toFixed(1));
          flaskMen.setAttribute('y2', fTopY.toFixed(1));

          let zoneText, liqFill;
          if (ph < 6.0) {
            zoneText = 'Acidic Bufferless (Excess HCl)';
            liqFill = WELL;
          } else if (ph <= 7.8) {
            zoneText = 'Equivalence Point';
            liqFill = TEAL;
          } else {
            zoneText = 'Basic Endpoint (Excess NaOH)';
            liqFill = CORAL;
          }
          flaskLiq.setAttribute('fill', liqFill);

          // Tracer dot on S-curve
          const cx = (295 + vol * 1.1).toFixed(2);
          const cy = (224 - ph * 14).toFixed(2);
          tracer.setAttribute('cx', cx);
          tracer.setAttribute('cy', cy);
          guide.setAttribute('x1', cx);
          guide.setAttribute('x2', cx);
          guide.setAttribute('y1', cy);

          outV.textContent = Math.round(vol) + ' mL';
          outPh.textContent = 'pH ' + ph.toFixed(2);
          outZone.textContent = zoneText;
        }

        function stopPlay() {
          playing = false;
          if (animIv) clearInterval(animIv);
          animIv = null;
          playBtn.textContent = 'Play';
        }

        function step() {
          if (!playing) return;
          const now = performance.now();
          const dt = lastTs ? Math.min(0.08, (now - lastTs) / 1000) : 0.04;
          lastTs = now;
          // Slow down slightly near 90..110 mL so steep S-curve jump is readable
          const speed = (vol > 92 && vol < 108) ? 14 : 38;
          vol += speed * dt;
          if (vol >= 200) {
            paint(200);
            stopPlay();
            return;
          }
          paint(vol);
        }

        const onSlider = () => {
          stopPlay();
          paint(+slider.value);
        };
        slider.addEventListener('input', onSlider);
        slider.addEventListener('change', onSlider);
        playBtn.addEventListener('click', () => {
          if (playing) { stopPlay(); return; }
          if (vol >= 199) vol = 0;
          playing = true;
          lastTs = performance.now();
          playBtn.textContent = 'Pause';
          step();
          animIv = setInterval(step, 40);
        });
        resetBtn.addEventListener('click', () => { stopPlay(); paint(0); });
        eqBtn.addEventListener('click', () => { stopPlay(); paint(100); });

        if (window.App && typeof App.onLeave === 'function') {
          App.onLeave(stopPlay);
        }
        paint(100);
      }
    };
  }

  /* =====================================================================
     2. STOICHIOMETRY: Mole Bridge & Limiting Reagent Scale
     ===================================================================== */
  function stoichiometryDiagram() {
    const html = `
      <div class="lc-diagram-plate" data-diagram="stoichiometry">
        <div class="lc-diagram-head">
          <span class="lc-badge">MOLE BRIDGE &amp; LIMITING REAGENT · 2H₂ + O₂ → 2H₂O</span>
          <span class="lc-diagram-hint mono">M(H₂O) = 18.0 g/mol</span>
        </div>
        <div class="lc-diagram-canvas">
          <svg viewBox="0 0 560 230" width="100%" role="img" aria-label="Stoichiometry Mole Bridge and Limiting Reagent Scale" style="display:block;height:auto;">
            <!-- Left: 3-step Mole Bridge -->
            <g>
              <rect x="20" y="22" width="236" height="186" rx="6" fill="${SURF_ALT}" stroke="${LINE}" stroke-width="1.2"/>
              <text x="138" y="42" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${MUTED}">THE MOLE BRIDGE</text>

              <rect x="34" y="56" width="64" height="36" rx="4" fill="${SURF}" stroke="${INK}" stroke-width="1.6"/>
              <text x="66" y="72" text-anchor="middle" font-family="${BODY}" font-size="10" font-weight="600" fill="${TEXT}">Mass A</text>
              <text x="66" y="85" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${MUTED}">grams (g)</text>

              <line x1="98" y1="74" x2="174" y2="74" stroke="${INK}" stroke-width="1.6"/>
              <polygon points="170,70 178,74 170,78" fill="${INK}"/>
              <text x="136" y="67" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${TEAL}">÷ M(A)</text>

              <rect x="178" y="56" width="64" height="36" rx="4" fill="${SURF}" stroke="${TEAL}" stroke-width="1.8"/>
              <text x="210" y="72" text-anchor="middle" font-family="${BODY}" font-size="10" font-weight="600" fill="${TEAL}">Moles A</text>
              <text x="210" y="85" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${MUTED}">mol</text>

              <line x1="210" y1="92" x2="210" y2="144" stroke="${INK}" stroke-width="1.6"/>
              <polygon points="206,140 210,148 214,140" fill="${INK}"/>
              <text x="172" y="122" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${AMBER}">× ratio</text>

              <rect x="178" y="148" width="64" height="36" rx="4" fill="${SURF}" stroke="${TEAL}" stroke-width="1.8"/>
              <text x="210" y="164" text-anchor="middle" font-family="${BODY}" font-size="10" font-weight="600" fill="${TEAL}">Moles B</text>
              <text x="210" y="177" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${MUTED}">mol</text>

              <line x1="178" y1="166" x2="102" y2="166" stroke="${INK}" stroke-width="1.6"/>
              <polygon points="106,162 98,166 106,170" fill="${INK}"/>
              <text x="138" y="159" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${TEAL}">× M(B)</text>

              <rect x="34" y="148" width="64" height="36" rx="4" fill="${SURF}" stroke="${INK}" stroke-width="1.6"/>
              <text x="66" y="164" text-anchor="middle" font-family="${BODY}" font-size="10" font-weight="600" fill="${TEXT}">Mass B</text>
              <text x="66" y="177" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${MUTED}">grams (g)</text>
            </g>

            <!-- Right: Limiting Reagent Balance Scale -->
            <g>
              <rect x="352" y="196" width="116" height="8" rx="2" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
              <line x1="410" y1="74" x2="410" y2="196" stroke="${INK}" stroke-width="2.2"/>
              <polygon points="410,66 403,78 417,78" fill="${TEAL}" stroke="${INK}" stroke-width="1.6"/>

              <!-- Rotating beam -->
              <g id="st-beam" transform="rotate(0 410 74)">
                <line x1="322" y1="74" x2="498" y2="74" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
                <!-- Left pan: H2 (needs 2x) -->
                <line x1="322" y1="74" x2="306" y2="122" stroke="${INK}" stroke-width="1.3"/>
                <line x1="322" y1="74" x2="338" y2="122" stroke="${INK}" stroke-width="1.3"/>
                <path d="M298 122 h48 l-6 11 h-36 z" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
                <text x="322" y="116" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${TEXT}" id="st-h2-lbl">4 H₂</text>
                <!-- Right pan: O2 (needs 1x) -->
                <line x1="498" y1="74" x2="482" y2="122" stroke="${INK}" stroke-width="1.3"/>
                <line x1="498" y1="74" x2="514" y2="122" stroke="${INK}" stroke-width="1.3"/>
                <path d="M474 122 h48 l-6 11 h-36 z" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
                <text x="498" y="116" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${TEXT}" id="st-o2-lbl">1.5 O₂</text>
              </g>

              <!-- Outcome Stamp -->
              <rect x="288" y="150" width="244" height="36" rx="5" fill="${SURF}" stroke="${INK}" stroke-width="1.6"/>
              <text x="410" y="166" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${TEAL}" id="st-res-top">LIMITING: O₂ · YIELD: 3.0 mol H₂O</text>
              <text x="410" y="180" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${AMBER}" id="st-res-sub">Excess: 1.0 mol H₂ (54.0 g H₂O)</text>
            </g>
          </svg>
        </div>
        <div class="lc-diagram-controls">
          <div class="lc-dc-row">
            <label class="lc-dc-slider">
              <span class="mono">H₂: <strong id="st-h2-val">4.0 mol</strong></span>
              <input id="st-h2" type="range" min="1" max="6" step="0.5" value="4" aria-label="Moles of H2"/>
            </label>
            <label class="lc-dc-slider">
              <span class="mono">O₂: <strong id="st-o2-val">1.5 mol</strong></span>
              <input id="st-o2" type="range" min="0.5" max="4" step="0.5" value="1.5" aria-label="Moles of O2"/>
            </label>
          </div>
        </div>
      </div>`;

    return {
      html,
      mount(rootEl) {
        const sH2 = rootEl.querySelector('#st-h2');
        const sO2 = rootEl.querySelector('#st-o2');
        const vH2 = rootEl.querySelector('#st-h2-val');
        const vO2 = rootEl.querySelector('#st-o2-val');
        const lblH2 = rootEl.querySelector('#st-h2-lbl');
        const lblO2 = rootEl.querySelector('#st-o2-lbl');
        const beam = rootEl.querySelector('#st-beam');
        const resTop = rootEl.querySelector('#st-res-top');
        const resSub = rootEl.querySelector('#st-res-sub');

        function update() {
          const h2 = +sH2.value;
          const o2 = +sO2.value;
          vH2.textContent = h2.toFixed(1) + ' mol';
          vO2.textContent = o2.toFixed(1) + ' mol';
          lblH2.textContent = h2.toFixed(1) + ' H₂';
          lblO2.textContent = o2.toFixed(1) + ' O₂';

          // Stoichiometric equivalents: 2 mol H2 per 1 mol O2
          const h2Equiv = h2 / 2;
          const o2Equiv = o2;
          const yieldH2O = Math.min(h2, 2 * o2);
          const grams = yieldH2O * 18.0;

          let tilt = 0;
          if (Math.abs(h2Equiv - o2Equiv) < 0.01) {
            tilt = 0;
            resTop.textContent = `EXACT RATIO · YIELD: ${yieldH2O.toFixed(1)} mol H₂O`;
            resSub.textContent = `0.0 mol excess (${grams.toFixed(1)} g H₂O formed)`;
          } else if (h2Equiv < o2Equiv) {
            tilt = 10; // O2 heavier/excess
            resTop.textContent = `LIMITING: H₂ · YIELD: ${yieldH2O.toFixed(1)} mol H₂O`;
            resSub.textContent = `Excess: ${(o2 - h2Equiv).toFixed(1)} mol O₂ (${grams.toFixed(1)} g H₂O)`;
          } else {
            tilt = -10; // H2 heavier/excess
            resTop.textContent = `LIMITING: O₂ · YIELD: ${yieldH2O.toFixed(1)} mol H₂O`;
            resSub.textContent = `Excess: ${(h2 - 2 * o2Equiv).toFixed(1)} mol H₂ (${grams.toFixed(1)} g H₂O)`;
          }
          beam.setAttribute('transform', `rotate(${tilt} 410 74)`);
        }
        sH2.addEventListener('input', update);
        sH2.addEventListener('change', update);
        sO2.addEventListener('input', update);
        sO2.addEventListener('change', update);
        update();
      }
    };
  }

  /* =====================================================================
     3. ATOMIC STRUCTURE: Orbital Shell & Isotope Inspector
     ===================================================================== */
  function atomicDiagram() {
    const ISOTOPES = {
      'O-16': { sym: 'O', name: 'Oxygen-16', z: 8, a: 16, shells: [2, 6], cfg: '1s² 2s² 2p⁴' },
      'Na-23': { sym: 'Na', name: 'Sodium-23', z: 11, a: 23, shells: [2, 8, 1], cfg: '1s² 2s² 2p⁶ 3s¹' },
      'Cl-35': { sym: 'Cl', name: 'Chlorine-35', z: 17, a: 35, shells: [2, 8, 7], cfg: '1s² 2s² 2p⁶ 3s² 3p⁵' },
      'Cl-37': { sym: 'Cl', name: 'Chlorine-37', z: 17, a: 37, shells: [2, 8, 7], cfg: '1s² 2s² 2p⁶ 3s² 3p⁵' }
    };

    const html = `
      <div class="lc-diagram-plate" data-diagram="atomic-structure">
        <div class="lc-diagram-head">
          <span class="lc-badge">BOHR SHELL &amp; ISOTOPE INSPECTOR</span>
          <span class="lc-diagram-hint mono" id="at-cfg">1s² 2s² 2p⁴</span>
        </div>
        <div class="lc-diagram-canvas">
          <svg viewBox="0 0 560 230" width="100%" role="img" aria-label="Bohr Orbital Shell and Isotope Diagram" style="display:block;height:auto;">
            <!-- Left: Bohr Rings -->
            <g id="at-rings">
              <circle cx="150" cy="115" r="34" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="4 3"/>
              <circle cx="150" cy="115" r="60" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="4 3"/>
              <circle id="at-shell3" cx="150" cy="115" r="86" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="4 3"/>
              <!-- Nucleus -->
              <circle cx="150" cy="115" r="16" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
              <text x="150" y="119" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${INK}" id="at-nuc">O</text>
              <g id="at-electrons"></g>
            </g>

            <!-- Right: Nuclide Tile + Z/N/A Breakdown -->
            <g>
              <rect x="295" y="28" width="235" height="174" rx="6" fill="${SURF_ALT}" stroke="${LINE}" stroke-width="1.2"/>
              <!-- Nuclide box -->
              <rect x="315" y="46" width="64" height="64" rx="5" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
              <text x="323" y="64" font-family="${MONO}" font-size="11" font-weight="700" fill="${TEAL}" id="at-a-num">16</text>
              <text x="323" y="102" font-family="${MONO}" font-size="11" font-weight="700" fill="${INK}" id="at-z-num">8</text>
              <text x="353" y="88" text-anchor="middle" font-family="${BODY}" font-size="22" font-weight="700" fill="${INK}" id="at-sym">O</text>

              <text x="394" y="62" font-family="${BODY}" font-size="13" font-weight="700" fill="${TEXT}" id="at-title">Oxygen-16</text>
              <text x="394" y="80" font-family="${MONO}" font-size="10.5" fill="${TEAL}" id="at-p-row">p⁺ = 8 (Atomic # Z)</text>
              <text x="394" y="96" font-family="${MONO}" font-size="10.5" fill="${TEXT}" id="at-n-row">n⁰ = 8 (N = A − Z)</text>
              <text x="394" y="112" font-family="${MONO}" font-size="10.5" fill="${AMBER}" id="at-e-row">e⁻ = 8 (Shells: 2, 6)</text>

              <line x1="315" y1="130" x2="510" y2="130" stroke="${LINE}" stroke-width="1"/>
              <text x="315" y="150" font-family="${MONO}" font-size="10" fill="${MUTED}">GROUND-STATE CONFIGURATION</text>
              <text x="315" y="170" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}" id="at-cfg-box">1s² 2s² 2p⁴</text>
              <text x="315" y="190" font-family="${BODY}" font-size="10.5" fill="${MUTED}" id="at-valence">Valence electrons: 6</text>
            </g>
          </svg>
        </div>
        <div class="lc-diagram-controls">
          <div class="lc-dc-btns" id="at-tabs">
            ${Object.keys(ISOTOPES).map((k, idx) => `<button type="button" class="lc-btn lc-btn--sm ${idx === 0 ? 'lc-btn--teal' : ''}" data-iso="${k}">${k}</button>`).join('')}
          </div>
        </div>
      </div>`;

    return {
      html,
      mount(rootEl) {
        const els = rootEl.querySelector('#at-electrons');
        const shell3 = rootEl.querySelector('#at-shell3');
        const radii = [34, 60, 86];

        function select(key) {
          const d = ISOTOPES[key];
          const n = d.a - d.z;
          rootEl.querySelectorAll('[data-iso]').forEach((b) => {
            b.classList.toggle('lc-btn--teal', b.dataset.iso === key);
          });
          shell3.style.opacity = d.shells.length >= 3 ? '1' : '0.25';
          rootEl.querySelector('#at-nuc').textContent = d.sym;
          rootEl.querySelector('#at-sym').textContent = d.sym;
          rootEl.querySelector('#at-a-num').textContent = d.a;
          rootEl.querySelector('#at-z-num').textContent = d.z;
          rootEl.querySelector('#at-title').textContent = d.name;
          rootEl.querySelector('#at-p-row').textContent = `p⁺ = ${d.z} (Atomic # Z)`;
          rootEl.querySelector('#at-n-row').textContent = `n⁰ = ${n} (N = A − Z)`;
          rootEl.querySelector('#at-e-row').textContent = `e⁻ = ${d.z} (Shells: ${d.shells.join(', ')})`;
          rootEl.querySelector('#at-cfg').textContent = d.cfg;
          rootEl.querySelector('#at-cfg-box').textContent = d.cfg;
          rootEl.querySelector('#at-valence').textContent = `Valence electrons: ${d.shells[d.shells.length - 1]}`;

          let dots = '';
          d.shells.forEach((count, sIdx) => {
            const r = radii[sIdx];
            const isVal = sIdx === d.shells.length - 1;
            for (let i = 0; i < count; i++) {
              const ang = (i / count) * Math.PI * 2 - Math.PI / 2;
              const cx = (150 + Math.cos(ang) * r).toFixed(1);
              const cy = (115 + Math.sin(ang) * r).toFixed(1);
              dots += `<circle cx="${cx}" cy="${cy}" r="${isVal ? 4.5 : 3.5}" fill="${isVal ? AMBER_B : TEAL}" stroke="${INK}" stroke-width="1.3"/>`;
            }
          });
          els.innerHTML = dots;
        }

        rootEl.querySelectorAll('[data-iso]').forEach((b) => {
          b.addEventListener('click', () => select(b.dataset.iso));
        });
        select('O-16');
      }
    };
  }

  /* =====================================================================
     4. CHEMICAL BONDING: VSEPR Geometry & Polarity Plate
     ===================================================================== */
  function bondingDiagram() {
    const SHAPES = {
      CO2: {
        name: 'CO₂ · Linear', angle: '180°', domains: '2 bonding · 0 lone pairs', polarity: 'Non-polar (dipoles cancel)',
        svg: `
          <line x1="78" y1="115" x2="146" y2="115" stroke="${INK}" stroke-width="2.2"/>
          <line x1="78" y1="121" x2="146" y2="121" stroke="${INK}" stroke-width="2.2"/>
          <line x1="174" y1="115" x2="242" y2="115" stroke="${INK}" stroke-width="2.2"/>
          <line x1="174" y1="121" x2="242" y2="121" stroke="${INK}" stroke-width="2.2"/>
          <circle cx="64" cy="118" r="17" fill="${CORAL}" stroke="${INK}" stroke-width="2"/>
          <circle cx="160" cy="118" r="19" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <circle cx="256" cy="118" r="17" fill="${CORAL}" stroke="${INK}" stroke-width="2"/>
          <text x="64" y="122" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="#FCFBF7">O</text>
          <text x="160" y="122" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="700" fill="${INK}">C</text>
          <text x="256" y="122" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="#FCFBF7">O</text>
          <path d="M126 95 A38 38 0 0 1 194 95" fill="none" stroke="${TEAL}" stroke-width="1.6" stroke-dasharray="3 2"/>
          <text x="160" y="76" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${TEAL}">180°</text>`
      },
      BF3: {
        name: 'BF₃ · Trigonal Planar', angle: '120°', domains: '3 bonding · 0 lone pairs', polarity: 'Non-polar (symmetric)',
        svg: `
          <line x1="160" y1="120" x2="160" y2="54" stroke="${INK}" stroke-width="2.2"/>
          <line x1="160" y1="120" x2="104" y2="156" stroke="${INK}" stroke-width="2.2"/>
          <line x1="160" y1="120" x2="216" y2="156" stroke="${INK}" stroke-width="2.2"/>
          <circle cx="160" cy="120" r="18" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <circle cx="160" cy="44" r="15" fill="${TEAL}" stroke="${INK}" stroke-width="2"/>
          <circle cx="96" cy="162" r="15" fill="${TEAL}" stroke="${INK}" stroke-width="2"/>
          <circle cx="224" cy="162" r="15" fill="${TEAL}" stroke="${INK}" stroke-width="2"/>
          <text x="160" y="125" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}">B</text>
          <text x="160" y="49" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="#FCFBF7">F</text>
          <text x="96" y="167" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="#FCFBF7">F</text>
          <text x="224" y="167" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="#FCFBF7">F</text>
          <path d="M160 88 A32 32 0 0 1 187 137" fill="none" stroke="${TEAL}" stroke-width="1.6"/>
          <text x="206" y="96" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${TEAL}">120°</text>`
      },
      CH4: {
        name: 'CH₄ · Tetrahedral', angle: '109.5°', domains: '4 bonding · 0 lone pairs', polarity: 'Non-polar (symmetric)',
        svg: `
          <line x1="160" y1="116" x2="160" y2="48" stroke="${INK}" stroke-width="2.2"/>
          <line x1="160" y1="116" x2="104" y2="148" stroke="${INK}" stroke-width="2.2"/>
          <polygon points="160,116 202,162 212,150" fill="${INK}"/>
          <line x1="160" y1="116" x2="216" y2="104" stroke="${INK}" stroke-width="2" stroke-dasharray="4 3"/>
          <circle cx="160" cy="116" r="18" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <circle cx="160" cy="42" r="13" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
          <circle cx="96" cy="154" r="13" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
          <circle cx="214" cy="162" r="13" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
          <circle cx="226" cy="102" r="13" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
          <text x="160" y="121" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}">C</text>
          <text x="160" y="46" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${TEXT}">H</text>
          <text x="96" y="158" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${TEXT}">H</text>
          <text x="214" y="166" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${TEXT}">H</text>
          <text x="226" y="106" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${TEXT}">H</text>
          <path d="M160 86 A30 30 0 0 0 134 132" fill="none" stroke="${TEAL}" stroke-width="1.6"/>
          <text x="115" y="92" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${TEAL}">109.5°</text>`
      },
      H2O: {
        name: 'H₂O · Bent', angle: '104.5°', domains: '2 bonding · 2 lone pairs', polarity: 'Polar (net dipole ↑ δ⁻)',
        svg: `
          <!-- Lone pair lobes -->
          <ellipse cx="144" cy="70" rx="12" ry="18" transform="rotate(-24 144 70)" fill="${AMBER_B}" fill-opacity="0.35" stroke="${AMBER}" stroke-width="1.5" stroke-dasharray="3 2"/>
          <ellipse cx="176" cy="70" rx="12" ry="18" transform="rotate(24 176 70)" fill="${AMBER_B}" fill-opacity="0.35" stroke="${AMBER}" stroke-width="1.5" stroke-dasharray="3 2"/>
          <circle cx="141" cy="64" r="2.2" fill="${INK}"/><circle cx="148" cy="67" r="2.2" fill="${INK}"/>
          <circle cx="172" cy="67" r="2.2" fill="${INK}"/><circle cx="179" cy="64" r="2.2" fill="${INK}"/>
          <line x1="160" y1="112" x2="108" y2="156" stroke="${INK}" stroke-width="2.2"/>
          <line x1="160" y1="112" x2="212" y2="156" stroke="${INK}" stroke-width="2.2"/>
          <circle cx="160" cy="112" r="19" fill="${CORAL}" stroke="${INK}" stroke-width="2"/>
          <circle cx="102" cy="162" r="13" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
          <circle cx="218" cy="162" r="13" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
          <text x="160" y="117" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="#FCFBF7">O</text>
          <text x="102" y="166" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${TEXT}">H</text>
          <text x="218" y="166" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${TEXT}">H</text>
          <path d="M136 132 A30 30 0 0 0 184 132" fill="none" stroke="${TEAL}" stroke-width="1.6"/>
          <text x="160" y="156" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${TEAL}">104.5°</text>`
      }
    };

    const html = `
      <div class="lc-diagram-plate" data-diagram="chemical-bonding">
        <div class="lc-diagram-head">
          <span class="lc-badge">VSEPR GEOMETRY &amp; POLARITY</span>
          <span class="lc-diagram-hint mono" id="bd-angle">109.5°</span>
        </div>
        <div class="lc-diagram-canvas">
          <svg viewBox="0 0 560 220" width="100%" role="img" aria-label="VSEPR Molecular Geometry Diagram" style="display:block;height:auto;">
            <g id="bd-stage"></g>
            <g>
              <rect x="296" y="28" width="236" height="164" rx="6" fill="${SURF_ALT}" stroke="${LINE}" stroke-width="1.2"/>
              <text x="314" y="54" font-family="${MONO}" font-size="10" fill="${MUTED}">GEOMETRY</text>
              <text x="314" y="74" font-family="${BODY}" font-size="14" font-weight="700" fill="${TEXT}" id="bd-name">CH₄ · Tetrahedral</text>
              <text x="314" y="102" font-family="${MONO}" font-size="10" fill="${MUTED}">ELECTRON DOMAINS</text>
              <text x="314" y="120" font-family="${MONO}" font-size="11.5" fill="${TEAL}" id="bd-dom">4 bonding · 0 lone pairs</text>
              <text x="314" y="148" font-family="${MONO}" font-size="10" fill="${MUTED}">NET MOLECULAR POLARITY</text>
              <text x="314" y="166" font-family="${BODY}" font-size="12" font-weight="600" fill="${TEXT}" id="bd-pol">Non-polar (symmetric)</text>
            </g>
          </svg>
        </div>
        <div class="lc-diagram-controls">
          <div class="lc-dc-btns">
            ${Object.keys(SHAPES).map((k) => `<button type="button" class="lc-btn lc-btn--sm ${k === 'CH4' ? 'lc-btn--teal' : ''}" data-shape="${k}">${k} (${SHAPES[k].angle})</button>`).join('')}
          </div>
        </div>
      </div>`;

    return {
      html,
      mount(rootEl) {
        function setShape(key) {
          const s = SHAPES[key];
          rootEl.querySelectorAll('[data-shape]').forEach((b) => b.classList.toggle('lc-btn--teal', b.dataset.shape === key));
          rootEl.querySelector('#bd-stage').innerHTML = s.svg;
          rootEl.querySelector('#bd-angle').textContent = s.angle;
          rootEl.querySelector('#bd-name').textContent = s.name;
          rootEl.querySelector('#bd-dom').textContent = s.domains;
          rootEl.querySelector('#bd-pol').textContent = s.polarity;
        }
        rootEl.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => setShape(b.dataset.shape)));
        setShape('CH4');
      }
    };
  }

  /* =====================================================================
     5. GAS LAWS: Piston Cylinder & Bourdon Gauge (PV = nRT)
     ===================================================================== */
  function gasDiagram() {
    const html = `
      <div class="lc-diagram-plate" data-diagram="gas-laws">
        <div class="lc-diagram-head">
          <span class="lc-badge">IDEAL GAS PISTON &amp; GAUGE · PV = nRT (n = 0.25 mol)</span>
          <span class="lc-diagram-hint mono" id="gl-eq">P = 2.80 atm</span>
        </div>
        <div class="lc-diagram-canvas">
          <svg viewBox="0 0 560 230" width="100%" role="img" aria-label="PV=nRT Piston Cylinder and Bourdon Pressure Gauge" style="display:block;height:auto;">
            <!-- Cylinder wall -->
            <rect x="78" y="34" width="120" height="168" fill="${SURF}" stroke="${INK}" stroke-width="2.2"/>
            <!-- Gas chamber dynamic height -->
            <rect id="gl-chamber" x="80" y="92" width="116" height="108" fill="${SURF_ALT}"/>
            <!-- Particles -->
            <g id="gl-particles"></g>
            <!-- Movable piston head -->
            <g id="gl-piston">
              <rect x="80" y="76" width="116" height="16" fill="${WELL}" stroke="${INK}" stroke-width="2"/>
              <rect x="133" y="20" width="10" height="56" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
              <rect x="120" y="16" width="36" height="7" rx="2" fill="${INK}"/>
            </g>
            <!-- Pipe to Bourdon gauge -->
            <polyline points="198,176 286,176 286,144" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>

            <!-- Bourdon Pressure Gauge -->
            <g>
              <circle cx="286" cy="96" r="48" fill="${SURF}" stroke="${INK}" stroke-width="2.2"/>
              <circle cx="286" cy="96" r="40" fill="none" stroke="${LINE}" stroke-width="1.2"/>
              <text x="286" y="70" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${MUTED}">ATM</text>
              <text x="253" y="114" font-family="${MONO}" font-size="9" fill="${TEXT}">0</text>
              <text x="286" y="61" text-anchor="middle" font-family="${MONO}" font-size="9" fill="${TEXT}">6</text>
              <text x="313" y="114" font-family="${MONO}" font-size="9" fill="${CORAL}">12</text>
              <line id="gl-needle" x1="286" y1="96" x2="262" y2="76" stroke="${TEAL}" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="286" cy="96" r="5" fill="${INK}"/>
              <text x="286" y="162" text-anchor="middle" font-family="${MONO}" font-size="11.5" font-weight="700" fill="${TEAL}" id="gl-p-read">2.80 atm</text>
            </g>

            <!-- Readout Panel -->
            <g>
              <rect x="366" y="34" width="166" height="168" rx="6" fill="${SURF_ALT}" stroke="${LINE}" stroke-width="1.2"/>
              <text x="382" y="58" font-family="${MONO}" font-size="10" fill="${MUTED}">STATE VARIABLES</text>
              <text x="382" y="84" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}" id="gl-v-read">V = 2.00 L</text>
              <text x="382" y="108" font-family="${MONO}" font-size="12" font-weight="700" fill="${AMBER}" id="gl-t-read">T = 273 K</text>
              <text x="382" y="132" font-family="${MONO}" font-size="12" font-weight="700" fill="${TEAL}" id="gl-p2-read">P = 2.80 atm</text>
              <line x1="382" y1="150" x2="516" y2="150" stroke="${LINE}" stroke-width="1"/>
              <text x="382" y="170" font-family="${BODY}" font-size="10.5" fill="${MUTED}">n = 0.25 mol fixed</text>
              <text x="382" y="186" font-family="${MONO}" font-size="10" fill="${MUTED}">R = 0.0821 L·atm/mol·K</text>
            </g>
          </svg>
        </div>
        <div class="lc-diagram-controls">
          <div class="lc-dc-row">
            <label class="lc-dc-slider">
              <span class="mono">Volume: <strong id="gl-v-lbl">2.0 L</strong></span>
              <input id="gl-vol" type="range" min="1.0" max="4.0" step="0.2" value="2.0" aria-label="Gas Volume in Liters"/>
            </label>
            <div class="lc-dc-btns">
              <button type="button" class="lc-btn lc-btn--sm lc-btn--teal" data-temp="273">273 K (0 °C)</button>
              <button type="button" class="lc-btn lc-btn--sm" data-temp="373">373 K (100 °C)</button>
              <button type="button" class="lc-btn lc-btn--sm" data-temp="546">546 K (273 °C)</button>
            </div>
          </div>
        </div>
      </div>`;

    return {
      html,
      mount(rootEl) {
        const slider = rootEl.querySelector('#gl-vol');
        const piston = rootEl.querySelector('#gl-piston');
        const chamber = rootEl.querySelector('#gl-chamber');
        const parts = rootEl.querySelector('#gl-particles');
        const needle = rootEl.querySelector('#gl-needle');
        let temp = 273;
        const seeds = [[0.18, 0.25], [0.42, 0.72], [0.68, 0.35], [0.85, 0.80], [0.28, 0.55], [0.55, 0.20], [0.76, 0.62], [0.35, 0.85]];

        function update() {
          const V = +slider.value;
          const P = (0.25 * 0.08206 * temp) / V;
          // Chamber height maps V (1..4 L) to 36..144 px (bottom fixed at y=200)
          const h = 36 + ((V - 1.0) / 3.0) * 108;
          const topY = 200 - h;
          chamber.setAttribute('y', topY.toFixed(1));
          chamber.setAttribute('height', h.toFixed(1));
          piston.setAttribute('transform', `translate(0, ${(topY - 92).toFixed(1)})`);

          // Needle angle from -210 deg (0 atm) to +30 deg (12 atm)
          const clampedP = Math.min(12, P);
          const ang = ((-210 + (clampedP / 12) * 240) * Math.PI) / 180;
          needle.setAttribute('x2', (286 + Math.cos(ang) * 32).toFixed(1));
          needle.setAttribute('y2', (96 + Math.sin(ang) * 32).toFixed(1));

          const arrowLen = temp >= 546 ? 12 : temp >= 373 ? 8 : 5;
          parts.innerHTML = seeds.map(([fx, fy], idx) => {
            const cx = 86 + fx * 102;
            const cy = topY + 6 + fy * (h - 12);
            const dx = idx % 2 === 0 ? arrowLen : -arrowLen;
            return `<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(cx + dx).toFixed(1)}" y2="${(cy - 3).toFixed(1)}" stroke="${AMBER}" stroke-width="1.3"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.4" fill="${TEAL}" stroke="${INK}" stroke-width="1.2"/>`;
          }).join('');

          rootEl.querySelector('#gl-v-lbl').textContent = V.toFixed(1) + ' L';
          rootEl.querySelector('#gl-v-read').textContent = 'V = ' + V.toFixed(2) + ' L';
          rootEl.querySelector('#gl-t-read').textContent = 'T = ' + temp + ' K';
          rootEl.querySelector('#gl-p-read').textContent = P.toFixed(2) + ' atm';
          rootEl.querySelector('#gl-p2-read').textContent = 'P = ' + P.toFixed(2) + ' atm';
          rootEl.querySelector('#gl-eq').textContent = 'P = ' + P.toFixed(2) + ' atm';
        }

        slider.addEventListener('input', update);
        slider.addEventListener('change', update);
        rootEl.querySelectorAll('[data-temp]').forEach((b) => b.addEventListener('click', () => {
          temp = +b.dataset.temp;
          rootEl.querySelectorAll('[data-temp]').forEach((x) => x.classList.toggle('lc-btn--teal', x === b));
          update();
        }));
        update();
      }
    };
  }

  /* =====================================================================
     6. THERMOCHEMISTRY: Enthalpy Reaction Coordinate (Exo / Endo + Catalyst)
     ===================================================================== */
  function thermoDiagram() {
    const html = `
      <div class="lc-diagram-plate" data-diagram="thermochemistry">
        <div class="lc-diagram-head">
          <span class="lc-badge">ENTHALPY REACTION COORDINATE · ΔH &amp; Eₐ</span>
          <span class="lc-diagram-hint mono" id="th-badge">Exothermic · ΔH = −92 kJ/mol</span>
        </div>
        <div class="lc-diagram-canvas">
          <svg viewBox="0 0 560 220" width="100%" role="img" aria-label="Thermochemistry Enthalpy Diagram" style="display:block;height:auto;">
            <polyline points="68,24 68,186 384,186" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
            <text x="34" y="106" text-anchor="middle" transform="rotate(-90 34 106)" font-family="${BODY}" font-size="11" font-weight="600" fill="${TEXT}">Energy (kJ/mol)</text>
            <text x="226" y="206" text-anchor="middle" font-family="${BODY}" font-size="11" font-weight="600" fill="${TEXT}">Reaction Progress</text>

            <path id="th-curve" d="" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
            <path id="th-cat" d="" fill="none" stroke="${TEAL}" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round"/>
            <line id="th-r-ref" x1="80" y1="100" x2="350" y2="100" stroke="${LINE}" stroke-width="1.2" stroke-dasharray="4 3"/>
            <line id="th-p-ref" x1="250" y1="150" x2="350" y2="150" stroke="${LINE}" stroke-width="1.2" stroke-dasharray="4 3"/>

            <!-- Ea Arrow -->
            <line id="th-ea-line" x1="196" y1="100" x2="196" y2="44" stroke="${AMBER}" stroke-width="2"/>
            <text id="th-ea-txt" x="204" y="64" font-family="${MONO}" font-size="11" font-weight="700" fill="${AMBER}">Eₐ = +65 kJ</text>

            <!-- Delta H Arrow -->
            <line id="th-dh-line" x1="336" y1="100" x2="336" y2="150" stroke="${TEAL}" stroke-width="2.2"/>
            <text id="th-dh-txt" x="344" y="130" font-family="${MONO}" font-size="11" font-weight="700" fill="${TEAL}">ΔH = −92 kJ</text>

            <!-- Labels -->
            <text x="96" y="92" font-family="${BODY}" font-size="10.5" font-weight="600" fill="${TEXT}">Reactants</text>
            <text id="th-p-lbl" x="276" y="142" font-family="${BODY}" font-size="10.5" font-weight="600" fill="${TEXT}">Products</text>

            <!-- Right readout box -->
            <rect x="400" y="34" width="136" height="150" rx="6" fill="${SURF_ALT}" stroke="${LINE}" stroke-width="1.2"/>
            <text x="414" y="58" font-family="${MONO}" font-size="10" fill="${MUTED}">SUMMARY</text>
            <text x="414" y="82" font-family="${BODY}" font-size="11.5" font-weight="700" fill="${TEXT}" id="th-sum-1">Releases heat</text>
            <text x="414" y="102" font-family="${MONO}" font-size="10.5" fill="${TEAL}" id="th-sum-2">ΔH &lt; 0</text>
            <text x="414" y="128" font-family="${BODY}" font-size="10.5" fill="${MUTED}" id="th-sum-3">Uncatalyzed path</text>
            <text x="414" y="152" font-family="${MONO}" font-size="10.5" fill="${AMBER}" id="th-sum-4">Eₐ unchanged</text>
          </svg>
        </div>
        <div class="lc-diagram-controls">
          <div class="lc-dc-btns">
            <button type="button" class="lc-btn lc-btn--sm lc-btn--teal" id="th-exo">Exothermic (ΔH &lt; 0)</button>
            <button type="button" class="lc-btn lc-btn--sm" id="th-endo">Endothermic (ΔH &gt; 0)</button>
            <button type="button" class="lc-btn lc-btn--sm" id="th-cat-btn">Toggle Catalyst (Lower Eₐ)</button>
          </div>
        </div>
      </div>`;

    return {
      html,
      mount(rootEl) {
        let mode = 'exo', cat = false;
        function draw() {
          rootEl.querySelector('#th-exo').classList.toggle('lc-btn--teal', mode === 'exo');
          rootEl.querySelector('#th-endo').classList.toggle('lc-btn--teal', mode === 'endo');
          rootEl.querySelector('#th-cat-btn').classList.toggle('lc-btn--amber', cat);

          const rY = mode === 'exo' ? 96 : 150;
          const pY = mode === 'exo' ? 152 : 86;
          const peakY = 38;
          const catPeakY = mode === 'exo' ? 66 : 62;

          rootEl.querySelector('#th-curve').setAttribute('d', `M80 ${rY} L124 ${rY} C152 ${rY} 166 ${peakY} 196 ${peakY} C226 ${peakY} 246 ${pY} 280 ${pY} L350 ${pY}`);
          const catEl = rootEl.querySelector('#th-cat');
          if (cat) {
            catEl.style.display = '';
            catEl.setAttribute('d', `M124 ${rY} C152 ${rY} 166 ${catPeakY} 196 ${catPeakY} C226 ${catPeakY} 246 ${pY} 280 ${pY}`);
          } else {
            catEl.style.display = 'none';
          }
          rootEl.querySelector('#th-r-ref').setAttribute('y1', rY);
          rootEl.querySelector('#th-r-ref').setAttribute('y2', rY);
          rootEl.querySelector('#th-p-ref').setAttribute('y1', pY);
          rootEl.querySelector('#th-p-ref').setAttribute('y2', pY);

          const eaTop = cat ? catPeakY : peakY;
          rootEl.querySelector('#th-ea-line').setAttribute('y1', rY);
          rootEl.querySelector('#th-ea-line').setAttribute('y2', eaTop);
          rootEl.querySelector('#th-ea-txt').setAttribute('y', Math.round((rY + eaTop) / 2));
          rootEl.querySelector('#th-ea-txt').textContent = cat ? (mode === 'exo' ? 'Eₐ = +35 kJ' : 'Eₐ = +95 kJ') : (mode === 'exo' ? 'Eₐ = +65 kJ' : 'Eₐ = +128 kJ');

          const dhLine = rootEl.querySelector('#th-dh-line');
          dhLine.setAttribute('y1', rY);
          dhLine.setAttribute('y2', pY);
          dhLine.setAttribute('stroke', mode === 'exo' ? TEAL : CORAL);

          const dhTxt = rootEl.querySelector('#th-dh-txt');
          dhTxt.setAttribute('y', Math.round((rY + pY) / 2 + 4));
          dhTxt.setAttribute('fill', mode === 'exo' ? TEAL : CORAL);
          dhTxt.textContent = mode === 'exo' ? 'ΔH = −92 kJ' : 'ΔH = +68 kJ';

          rootEl.querySelector('#th-p-lbl').setAttribute('y', pY - 8);
          rootEl.querySelector('#th-badge').textContent = mode === 'exo' ? 'Exothermic · ΔH = −92 kJ/mol' : 'Endothermic · ΔH = +68 kJ/mol';
          rootEl.querySelector('#th-sum-1').textContent = mode === 'exo' ? 'Releases heat' : 'Absorbs heat';
          rootEl.querySelector('#th-sum-2').textContent = mode === 'exo' ? 'ΔH < 0 (surr. warm)' : 'ΔH > 0 (surr. cool)';
          rootEl.querySelector('#th-sum-2').setAttribute('fill', mode === 'exo' ? TEAL : CORAL);
          rootEl.querySelector('#th-sum-3').textContent = cat ? 'Catalyzed path active' : 'Uncatalyzed path';
          rootEl.querySelector('#th-sum-4').textContent = cat ? 'Lower Eₐ · ΔH same' : 'Standard barrier';
        }
        rootEl.querySelector('#th-exo').addEventListener('click', () => { mode = 'exo'; draw(); });
        rootEl.querySelector('#th-endo').addEventListener('click', () => { mode = 'endo'; draw(); });
        rootEl.querySelector('#th-cat-btn').addEventListener('click', () => { cat = !cat; draw(); });
        draw();
      }
    };
  }

  /* =====================================================================
     7. EQUILIBRIUM: Le Chatelier Stress Simulator (A + B ⇌ C)
     ===================================================================== */
  function equilibriumDiagram() {
    const html = `
      <div class="lc-diagram-plate" data-diagram="equilibrium">
        <div class="lc-diagram-head">
          <span class="lc-badge">LE CHATELIER STRESS SIMULATOR · A + B ⇌ C</span>
          <span class="lc-diagram-hint mono">Kc remains constant at fixed T</span>
        </div>
        <div class="lc-diagram-canvas">
          <svg viewBox="0 0 560 220" width="100%" role="img" aria-label="Le Chatelier Equilibrium Vessels" style="display:block;height:auto;">
            <!-- Reactant vessel [A]+[B] -->
            <rect x="64" y="42" width="110" height="136" rx="4" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
            <rect id="eq-r-liq" x="66" y="106" width="106" height="70" fill="${TEAL}"/>
            <text x="119" y="198" text-anchor="middle" font-family="${MONO}" font-size="11.5" font-weight="700" fill="${TEXT}">[A] + [B]</text>

            <!-- Equilibrium Arrows & Fulcrum -->
            <text x="280" y="96" text-anchor="middle" font-family="${MONO}" font-size="22" font-weight="700" fill="${INK}">⇌</text>
            <g id="eq-beam" transform="rotate(0 280 132)">
              <line x1="216" y1="132" x2="344" y2="132" stroke="${INK}" stroke-width="2.2"/>
              <circle cx="216" cy="132" r="4" fill="${TEAL}"/>
              <circle cx="344" cy="132" r="4" fill="${AMBER}"/>
            </g>
            <polygon points="280,135 271,150 289,150" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.6"/>
            <text id="eq-shift-txt" x="280" y="176" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${TEAL}">Q = K · BALANCED</text>

            <!-- Product vessel [C] -->
            <rect x="386" y="42" width="110" height="136" rx="4" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
            <rect id="eq-p-liq" x="388" y="106" width="106" height="70" fill="${AMBER}"/>
            <text x="441" y="198" text-anchor="middle" font-family="${MONO}" font-size="11.5" font-weight="700" fill="${TEXT}">[C]</text>
          </svg>
        </div>
        <div class="lc-diagram-controls">
          <div class="lc-dc-btns">
            <button type="button" class="lc-btn lc-btn--sm lc-btn--teal" id="eq-add-a">+ Add Reactant A</button>
            <button type="button" class="lc-btn lc-btn--sm lc-btn--amber" id="eq-add-c">+ Add Product C</button>
            <button type="button" class="lc-btn lc-btn--sm" id="eq-reset">Reset Equilibrium</button>
          </div>
          <div class="lc-dc-readout mono" id="eq-read">State: Q = K (Forward rate = Reverse rate)</div>
        </div>
      </div>`;

    return {
      html,
      mount(rootEl) {
        const rLiq = rootEl.querySelector('#eq-r-liq');
        const pLiq = rootEl.querySelector('#eq-p-liq');
        const beam = rootEl.querySelector('#eq-beam');
        const shiftTxt = rootEl.querySelector('#eq-shift-txt');
        const read = rootEl.querySelector('#eq-read');

        function setState(mode) {
          if (mode === 'addA') {
            rLiq.setAttribute('y', '72'); rLiq.setAttribute('height', '104');
            pLiq.setAttribute('y', '94'); pLiq.setAttribute('height', '82');
            beam.setAttribute('transform', 'rotate(-10 280 132)');
            shiftTxt.setAttribute('fill', TEAL);
            shiftTxt.textContent = 'Q < K → SHIFTS RIGHT';
            read.textContent = 'Stress: +A added -> forward rate spikes to consume A & make C.';
          } else if (mode === 'addC') {
            rLiq.setAttribute('y', '94'); rLiq.setAttribute('height', '82');
            pLiq.setAttribute('y', '72'); pLiq.setAttribute('height', '104');
            beam.setAttribute('transform', 'rotate(10 280 132)');
            shiftTxt.setAttribute('fill', AMBER);
            shiftTxt.textContent = 'Q > K ← SHIFTS LEFT';
            read.textContent = 'Stress: +C added -> reverse rate spikes to consume C & reform A+B.';
          } else {
            rLiq.setAttribute('y', '106'); rLiq.setAttribute('height', '70');
            pLiq.setAttribute('y', '106'); pLiq.setAttribute('height', '70');
            beam.setAttribute('transform', 'rotate(0 280 132)');
            shiftTxt.setAttribute('fill', TEAL);
            shiftTxt.textContent = 'Q = K · BALANCED';
            read.textContent = 'State: Q = K (Forward rate = Reverse rate)';
          }
        }
        rootEl.querySelector('#eq-add-a').addEventListener('click', () => setState('addA'));
        rootEl.querySelector('#eq-add-c').addEventListener('click', () => setState('addC'));
        rootEl.querySelector('#eq-reset').addEventListener('click', () => setState('reset'));
      }
    };
  }

  /* =====================================================================
     8. ORGANIC BASICS: Carbon Valence & Functional Group Inspector
     ===================================================================== */
  function organicDiagram() {
    const GROUPS = {
      ethane: {
        label: 'Ethane · C₂H₆', suffix: '-ane (Alkane)', note: 'Single C–C bond · sp³ tetrahedral carbon',
        svg: `
          <line x1="90" y1="110" x2="155" y2="110" stroke="${INK}" stroke-width="2.2"/>
          <line x1="155" y1="110" x2="220" y2="110" stroke="${INK}" stroke-width="2.2"/>
          <line x1="90" y1="110" x2="90" y2="56" stroke="${INK}" stroke-width="2"/>
          <line x1="90" y1="110" x2="90" y2="164" stroke="${INK}" stroke-width="2"/>
          <line x1="90" y1="110" x2="42" y2="110" stroke="${INK}" stroke-width="2"/>
          <line x1="155" y1="110" x2="155" y2="56" stroke="${INK}" stroke-width="2"/>
          <line x1="155" y1="110" x2="155" y2="164" stroke="${INK}" stroke-width="2"/>
          <circle cx="90" cy="110" r="14" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <circle cx="155" cy="110" r="14" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <text x="90" y="114" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}">C</text>
          <text x="155" y="114" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}">C</text>
          <text x="90" y="48" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="90" y="178" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="32" y="114" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="155" y="48" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="155" y="178" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="230" y="114" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>`
      },
      ethene: {
        label: 'Ethene · C₂H₄', suffix: '-ene (Alkene C=C)', note: 'Planar C=C double bond · reactive π-bond',
        svg: `
          <rect x="78" y="88" width="114" height="44" rx="6" fill="none" stroke="${TEAL}" stroke-width="1.6" stroke-dasharray="4 3"/>
          <line x1="104" y1="106" x2="166" y2="106" stroke="${TEAL}" stroke-width="2.4"/>
          <line x1="104" y1="114" x2="166" y2="114" stroke="${TEAL}" stroke-width="2.4"/>
          <line x1="94" y1="110" x2="58" y2="74" stroke="${INK}" stroke-width="2"/>
          <line x1="94" y1="110" x2="58" y2="146" stroke="${INK}" stroke-width="2"/>
          <line x1="176" y1="110" x2="212" y2="74" stroke="${INK}" stroke-width="2"/>
          <line x1="176" y1="110" x2="212" y2="146" stroke="${INK}" stroke-width="2"/>
          <circle cx="96" cy="110" r="14" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <circle cx="174" cy="110" r="14" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <text x="96" y="114" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}">C</text>
          <text x="174" y="114" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}">C</text>
          <text x="50" y="70" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="50" y="156" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="220" y="70" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="220" y="156" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>`
      },
      ethanol: {
        label: 'Ethanol · C₂H₅OH', suffix: '-ol (Alcohol –OH)', note: 'Polar hydroxyl group enables H-bonding',
        svg: `
          <rect x="190" y="84" width="66" height="52" rx="6" fill="none" stroke="${TEAL}" stroke-width="1.6" stroke-dasharray="4 3"/>
          <line x1="66" y1="110" x2="124" y2="110" stroke="${INK}" stroke-width="2.2"/>
          <line x1="124" y1="110" x2="206" y2="110" stroke="${INK}" stroke-width="2.2"/>
          <line x1="66" y1="110" x2="66" y2="62" stroke="${INK}" stroke-width="2"/>
          <line x1="66" y1="110" x2="66" y2="158" stroke="${INK}" stroke-width="2"/>
          <line x1="124" y1="110" x2="124" y2="62" stroke="${INK}" stroke-width="2"/>
          <line x1="124" y1="110" x2="124" y2="158" stroke="${INK}" stroke-width="2"/>
          <circle cx="66" cy="110" r="14" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <circle cx="124" cy="110" r="14" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <text x="66" y="114" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}">C</text>
          <text x="124" y="114" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}">C</text>
          <text x="222" y="115" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="700" fill="${TEAL}">–OH</text>
          <text x="66" y="54" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="66" y="172" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="124" y="54" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>
          <text x="124" y="172" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${MUTED}">H</text>`
      },
      acid: {
        label: 'Ethanoic Acid · CH₃COOH', suffix: '-oic acid (–COOH)', note: 'Carbonyl (C=O) + hydroxyl (–OH) acidic proton',
        svg: `
          <rect x="134" y="42" width="114" height="114" rx="6" fill="none" stroke="${TEAL}" stroke-width="1.6" stroke-dasharray="4 3"/>
          <line x1="72" y1="114" x2="156" y2="114" stroke="${INK}" stroke-width="2.2"/>
          <line x1="152" y1="114" x2="152" y2="68" stroke="${TEAL}" stroke-width="2.2"/>
          <line x1="160" y1="114" x2="160" y2="68" stroke="${TEAL}" stroke-width="2.2"/>
          <line x1="156" y1="114" x2="212" y2="132" stroke="${TEAL}" stroke-width="2.2"/>
          <circle cx="72" cy="114" r="14" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <circle cx="156" cy="114" r="14" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
          <text x="72" y="118" text-anchor="middle" font-family="${MONO}" font-size="11.5" font-weight="700" fill="${INK}">CH₃</text>
          <text x="156" y="118" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}">C</text>
          <text x="156" y="60" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${TEAL}">O</text>
          <text x="226" y="138" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${TEAL}">OH</text>`
      }
    };

    const html = `
      <div class="lc-diagram-plate" data-diagram="organic-basics">
        <div class="lc-diagram-head">
          <span class="lc-badge">CARBON VALENCE &amp; FUNCTIONAL GROUPS</span>
          <span class="lc-diagram-hint mono">Every C forms 4 bonds</span>
        </div>
        <div class="lc-diagram-canvas">
          <svg viewBox="0 0 560 215" width="100%" role="img" aria-label="Organic Functional Group Structural Diagram" style="display:block;height:auto;">
            <g id="og-stage"></g>
            <g>
              <rect x="284" y="28" width="248" height="156" rx="6" fill="${SURF_ALT}" stroke="${LINE}" stroke-width="1.2"/>
              <text x="302" y="56" font-family="${MONO}" font-size="10" fill="${MUTED}">COMPOUND</text>
              <text x="302" y="76" font-family="${BODY}" font-size="14" font-weight="700" fill="${TEXT}" id="og-lbl"></text>
              <text x="302" y="106" font-family="${MONO}" font-size="10" fill="${MUTED}">IUPAC SUFFIX</text>
              <text x="302" y="124" font-family="${MONO}" font-size="11.5" font-weight="700" fill="${TEAL}" id="og-suf"></text>
              <text x="302" y="152" font-family="${BODY}" font-size="11" fill="${MUTED}" id="og-note"></text>
            </g>
          </svg>
        </div>
        <div class="lc-diagram-controls">
          <div class="lc-dc-btns">
            <button type="button" class="lc-btn lc-btn--sm lc-btn--teal" data-og="ethane">Ethane</button>
            <button type="button" class="lc-btn lc-btn--sm" data-og="ethene">Ethene (C=C)</button>
            <button type="button" class="lc-btn lc-btn--sm" data-og="ethanol">Ethanol (–OH)</button>
            <button type="button" class="lc-btn lc-btn--sm" data-og="acid">Ethanoic Acid (–COOH)</button>
          </div>
        </div>
      </div>`;

    return {
      html,
      mount(rootEl) {
        function setGroup(k) {
          const g = GROUPS[k];
          rootEl.querySelectorAll('[data-og]').forEach((b) => b.classList.toggle('lc-btn--teal', b.dataset.og === k));
          rootEl.querySelector('#og-stage').innerHTML = g.svg;
          rootEl.querySelector('#og-lbl').textContent = g.label;
          rootEl.querySelector('#og-suf').textContent = g.suffix;
          rootEl.querySelector('#og-note').textContent = g.note;
        }
        rootEl.querySelectorAll('[data-og]').forEach((b) => b.addEventListener('click', () => setGroup(b.dataset.og)));
        setGroup('ethane');
      }
    };
  }

  function forTopic(topicId) {
    switch (topicId) {
      case 'acid-base': return acidBaseDiagram();
      case 'stoichiometry': return stoichiometryDiagram();
      case 'atomic-structure': return atomicDiagram();
      case 'chemical-bonding': return bondingDiagram();
      case 'gas-laws': return gasDiagram();
      case 'thermochemistry': return thermoDiagram();
      case 'equilibrium': return equilibriumDiagram();
      case 'organic-basics': return organicDiagram();
      default: return stoichiometryDiagram();
    }
  }

  /* =====================================================================
     QUIZ INLINE DIAGRAMS (viewBox="0 0 220 145")
     ===================================================================== */
  function wrapQ(inner, label) {
    return `<svg viewBox="0 0 220 145" width="100%" role="img" aria-label="${label}" style="display:block;height:auto;">${inner}</svg>`;
  }

  function hclNaohBalanceSvg() {
    // Matches approved 2D mockup right panel: HCl vs NaOH two-pan balance scale
    return wrapQ(`
      <!-- Pedestal & column -->
      <rect x="64" y="128" width="92" height="6" rx="2" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.8"/>
      <rect x="82" y="122" width="56" height="6" rx="1.5" fill="${SURF}" stroke="${INK}" stroke-width="1.6"/>
      <line x1="110" y1="24" x2="110" y2="122" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <polygon points="110,18 104,29 116,29" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
      <!-- Balance beam -->
      <line x1="42" y1="28" x2="178" y2="28" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="42" cy="28" r="3" fill="${INK}"/>
      <circle cx="178" cy="28" r="3" fill="${INK}"/>
      <!-- Left pan strings & HCl flask -->
      <line x1="42" y1="28" x2="20" y2="96" stroke="${INK}" stroke-width="1.4"/>
      <line x1="42" y1="28" x2="64" y2="96" stroke="${INK}" stroke-width="1.4"/>
      <path d="M16 96 h52" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <path d="M36 52 h12 v13 l13 24 q2 5 -4 5 h-30 q-6 0 -4 -5 l13 -24 z" fill="${SURF}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <polygon points="30,82 54,82 60,92 24,92" fill="${WELL}"/>
      <text x="42" y="88" text-anchor="middle" font-family="${MONO}" font-size="9.5" font-weight="700" fill="${INK}">HCl</text>
      <!-- Right pan strings & NaOH flask -->
      <line x1="178" y1="28" x2="156" y2="96" stroke="${INK}" stroke-width="1.4"/>
      <line x1="178" y1="28" x2="200" y2="96" stroke="${INK}" stroke-width="1.4"/>
      <path d="M152 96 h52" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <path d="M172 52 h12 v13 l13 24 q2 5 -4 5 h-30 q-6 0 -4 -5 l13 -24 z" fill="${SURF}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <polygon points="166,82 190,82 196,92 160,92" fill="${TEAL}" fill-opacity="0.3"/>
      <text x="178" y="88" text-anchor="middle" font-family="${MONO}" font-size="9" font-weight="700" fill="${INK}">NaOH</text>
    `, 'HCl and NaOH neutralization balance scale');
  }

  function forQuestion(q) {
    if (!q) return '';
    const txt = (q.q || '') + ' ' + (q.id || '');

    // Neutralization / HCl + NaOH (exact mockup match)
    if (q.id === 'q6' || (/neutraliz/i.test(txt) && /NaOH/i.test(txt) && /HCl/i.test(txt))) {
      return hclNaohBalanceSvg();
    }

    // Specific IDs / keywords
    if (q.id === 'q5' || (q.topic === 'acid-base' && /pH of|strong acid|ionize/i.test(txt))) {
      return wrapQ(`
        <text x="110" y="28" text-anchor="middle" font-family="${MONO}" font-size="10" font-weight="700" fill="${MUTED}">pH LOG SCALE (0–14)</text>
        <rect x="22" y="54" width="176" height="18" rx="4" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.6"/>
        <rect x="22" y="54" width="76" height="18" rx="4" fill="${CORAL}" fill-opacity="0.22"/>
        <rect x="122" y="54" width="76" height="18" rx="4" fill="${TEAL}" fill-opacity="0.22"/>
        <line x1="110" y1="50" x2="110" y2="78" stroke="${INK}" stroke-width="1.6"/>
        <polygon points="48,46 42,36 54,36" fill="${AMBER_B}" stroke="${INK}" stroke-width="1.4"/>
        <text x="24" y="92" font-family="${MONO}" font-size="9.5" fill="${CORAL}">0 Acid</text>
        <text x="110" y="92" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${INK}">7</text>
        <text x="196" y="92" text-anchor="end" font-family="${MONO}" font-size="9.5" fill="${TEAL}">14 Base</text>
        <text x="110" y="122" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${INK}">pH = −log[H₃O⁺]</text>
      `, 'pH scale schematic');
    }

    if (q.topic === 'acid-base') {
      return wrapQ(`
        <polyline points="38,20 38,112 188,112" fill="none" stroke="${INK}" stroke-width="1.8"/>
        <path d="M44 96 C88 94 102 90 112 64 C122 38 134 34 180 30" fill="none" stroke="${INK}" stroke-width="2.2"/>
        <line x1="38" y1="64" x2="184" y2="64" stroke="${LINE}" stroke-width="1.2" stroke-dasharray="3 2"/>
        <circle cx="112" cy="64" r="4.5" fill="${TEAL}" stroke="${INK}" stroke-width="1.4"/>
        <text x="122" y="60" font-family="${MONO}" font-size="9.5" font-weight="700" fill="${TEAL}">Eq. Pt</text>
        <text x="28" y="68" text-anchor="end" font-family="${MONO}" font-size="9" fill="${MUTED}">7</text>
        <text x="112" y="128" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${MUTED}">Volume Titrant</text>
      `, 'Titration curve schematic');
    }

    if (q.id === 'q1' || (q.topic === 'stoichiometry' && /moles are in/i.test(txt))) {
      return wrapQ(`
        <rect x="18" y="42" width="70" height="44" rx="5" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <text x="53" y="61" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${INK}">36.0 g</text>
        <text x="53" y="77" text-anchor="middle" font-family="${MONO}" font-size="9.5" fill="${MUTED}">H₂O</text>
        <line x1="90" y1="64" x2="132" y2="64" stroke="${TEAL}" stroke-width="2"/>
        <polygon points="128,59 136,64 128,69" fill="${TEAL}"/>
        <text x="112" y="54" text-anchor="middle" font-family="${MONO}" font-size="9" font-weight="700" fill="${TEAL}">÷ 18.0</text>
        <rect x="138" y="42" width="64" height="44" rx="5" fill="${SURF_ALT}" stroke="${TEAL}" stroke-width="1.8"/>
        <text x="170" y="68" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${TEAL}">? mol</text>
        <text x="110" y="118" text-anchor="middle" font-family="${MONO}" font-size="10.5" fill="${INK}">n = m / M</text>
      `, 'Mole bridge mass to moles schematic');
    }

    if (q.id === 'q3' || (q.topic === 'stoichiometry' && /yield/i.test(txt))) {
      return wrapQ(`
        <rect x="44" y="24" width="38" height="94" rx="3" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <rect x="46" y="46" width="34" height="70" fill="${TEAL}" fill-opacity="0.35"/>
        <line x1="40" y1="34" x2="88" y2="34" stroke="${AMBER}" stroke-width="1.8" stroke-dasharray="4 2"/>
        <text x="96" y="38" font-family="${MONO}" font-size="9.5" font-weight="700" fill="${AMBER}">50.0 g theor.</text>
        <text x="96" y="58" font-family="${MONO}" font-size="9.5" font-weight="700" fill="${TEAL}">42.5 g actual</text>
        <text x="110" y="134" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${INK}">% yield = (act / theo) × 100</text>
      `, 'Percent yield graduated cylinder schematic');
    }

    if (q.topic === 'stoichiometry') {
      return wrapQ(`
        <rect x="20" y="34" width="76" height="42" rx="4" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <text x="58" y="59" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${INK}">Reactants</text>
        <line x1="98" y1="55" x2="124" y2="55" stroke="${TEAL}" stroke-width="2"/>
        <polygon points="120,50 128,55 120,60" fill="${TEAL}"/>
        <rect x="130" y="34" width="70" height="42" rx="4" fill="${SURF_ALT}" stroke="${TEAL}" stroke-width="1.8"/>
        <text x="165" y="59" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${TEAL}">Products</text>
        <text x="110" y="108" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${INK}">Mole Ratio from Coeffs</text>
      `, 'Stoichiometry mole ratio schematic');
    }

    if (q.topic === 'gas-laws') {
      return wrapQ(`
        <rect x="34" y="32" width="52" height="82" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <rect x="36" y="52" width="48" height="60" fill="${SURF_ALT}"/>
        <rect x="36" y="44" width="48" height="8" fill="${WELL}" stroke="${INK}" stroke-width="1.6"/>
        <text x="60" y="88" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${INK}">V₁</text>
        <line x1="94" y1="74" x2="122" y2="74" stroke="${TEAL}" stroke-width="2"/>
        <polygon points="118,69 126,74 118,79" fill="${TEAL}"/>
        <rect x="132" y="32" width="52" height="82" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <rect x="134" y="82" width="48" height="30" fill="${TEAL}" fill-opacity="0.25"/>
        <rect x="134" y="74" width="48" height="8" fill="${WELL}" stroke="${INK}" stroke-width="1.6"/>
        <text x="158" y="102" text-anchor="middle" font-family="${MONO}" font-size="10" font-weight="700" fill="${TEAL}">V₂</text>
        <text x="110" y="132" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${INK}">PV = nRT</text>
      `, 'Gas piston compression schematic');
    }

    if (q.topic === 'atomic-structure') {
      return wrapQ(`
        <circle cx="72" cy="72" r="22" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="3 2"/>
        <circle cx="72" cy="72" r="40" fill="none" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="3 2"/>
        <circle cx="72" cy="72" r="10" fill="${TEAL}" stroke="${INK}" stroke-width="1.8"/>
        <circle cx="94" cy="72" r="3.5" fill="${AMBER_B}" stroke="${INK}" stroke-width="1.2"/>
        <circle cx="50" cy="72" r="3.5" fill="${AMBER_B}" stroke="${INK}" stroke-width="1.2"/>
        <circle cx="72" cy="32" r="3.5" fill="${AMBER_B}" stroke="${INK}" stroke-width="1.2"/>
        <rect x="130" y="40" width="66" height="64" rx="5" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <text x="138" y="58" font-family="${MONO}" font-size="10" font-weight="700" fill="${TEAL}">A</text>
        <text x="138" y="96" font-family="${MONO}" font-size="10" font-weight="700" fill="${INK}">Z</text>
        <text x="168" y="80" text-anchor="middle" font-family="${MONO}" font-size="18" font-weight="700" fill="${INK}">X</text>
        <text x="110" y="132" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${MUTED}">N = A − Z</text>
      `, 'Atomic shell and nuclide schematic');
    }

    if (q.topic === 'chemical-bonding') {
      return wrapQ(`
        <line x1="110" y1="74" x2="110" y2="30" stroke="${INK}" stroke-width="2"/>
        <line x1="110" y1="74" x2="72" y2="100" stroke="${INK}" stroke-width="2"/>
        <polygon points="110,74 142,106 148,98" fill="${INK}"/>
        <line x1="110" y1="74" x2="148" y2="62" stroke="${INK}" stroke-width="1.8" stroke-dasharray="3 2"/>
        <circle cx="110" cy="74" r="13" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
        <circle cx="110" cy="26" r="8" fill="${TEAL}" stroke="${INK}" stroke-width="1.5"/>
        <circle cx="68" cy="102" r="8" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.5"/>
        <circle cx="150" cy="104" r="8" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.5"/>
        <text x="110" y="78" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${INK}">C</text>
        <text x="110" y="132" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${TEAL}">VSEPR · ΔEN</text>
      `, 'Chemical bonding VSEPR schematic');
    }

    if (q.topic === 'thermochemistry') {
      return wrapQ(`
        <rect x="64" y="40" width="76" height="72" rx="4" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <rect x="66" y="74" width="72" height="36" fill="${TEAL}" fill-opacity="0.22"/>
        <rect x="114" y="20" width="8" height="76" rx="4" fill="${SURF_ALT}" stroke="${INK}" stroke-width="1.5"/>
        <line x1="118" y1="42" x2="118" y2="88" stroke="${CORAL}" stroke-width="3"/>
        <text x="150" y="54" font-family="${MONO}" font-size="10" font-weight="700" fill="${CORAL}">+ΔT</text>
        <text x="110" y="132" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${INK}">q = mcΔT</text>
      `, 'Calorimetry beaker schematic');
    }

    if (q.topic === 'equilibrium') {
      return wrapQ(`
        <rect x="26" y="44" width="54" height="58" rx="4" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <rect x="28" y="64" width="50" height="36" fill="${TEAL}" fill-opacity="0.3"/>
        <text x="53" y="86" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${INK}">A+B</text>
        <text x="110" y="78" text-anchor="middle" font-family="${MONO}" font-size="18" font-weight="700" fill="${INK}">⇌</text>
        <rect x="140" y="44" width="54" height="58" rx="4" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <rect x="142" y="76" width="50" height="24" fill="${AMBER}" fill-opacity="0.3"/>
        <text x="167" y="92" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${INK}">C</text>
        <text x="110" y="128" text-anchor="middle" font-family="${MONO}" font-size="10" font-weight="700" fill="${TEAL}">Le Chatelier · Q vs K</text>
      `, 'Equilibrium reversible vessel schematic');
    }

    // Organic basics (including q17+ added by M3 or keyword matches)
    const isAlkene = /alkene|C=C|double/i.test(txt);
    const isAlcohol = /alcohol|hydroxyl|OH/i.test(txt);
    const isAcid = /carboxyl|COOH|acid/i.test(txt);
    if (isAlkene) {
      return wrapQ(`
        <line x1="78" y1="68" x2="142" y2="68" stroke="${TEAL}" stroke-width="2.4"/>
        <line x1="78" y1="76" x2="142" y2="76" stroke="${TEAL}" stroke-width="2.4"/>
        <line x1="74" y1="72" x2="46" y2="44" stroke="${INK}" stroke-width="1.8"/>
        <line x1="74" y1="72" x2="46" y2="100" stroke="${INK}" stroke-width="1.8"/>
        <line x1="146" y1="72" x2="174" y2="44" stroke="${INK}" stroke-width="1.8"/>
        <line x1="146" y1="72" x2="174" y2="100" stroke="${INK}" stroke-width="1.8"/>
        <circle cx="74" cy="72" r="12" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <circle cx="146" cy="72" r="12" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <text x="74" y="76" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${INK}">C</text>
        <text x="146" y="76" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${INK}">C</text>
        <text x="110" y="126" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${TEAL}">Alkene · C=C</text>
      `, 'Alkene C=C schematic');
    }
    if (isAlcohol || isAcid) {
      return wrapQ(`
        <line x1="56" y1="72" x2="112" y2="72" stroke="${INK}" stroke-width="2"/>
        <line x1="112" y1="72" x2="164" y2="72" stroke="${TEAL}" stroke-width="2"/>
        <circle cx="56" cy="72" r="12" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <circle cx="112" cy="72" r="12" fill="${SURF}" stroke="${INK}" stroke-width="1.8"/>
        <text x="56" y="76" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${INK}">R</text>
        <text x="112" y="76" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${INK}">C</text>
        <text x="182" y="76" text-anchor="middle" font-family="${MONO}" font-size="11.5" font-weight="700" fill="${TEAL}">${isAcid ? '–COOH' : '–OH'}</text>
        <text x="110" y="126" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${MUTED}">Functional Group</text>
      `, 'Organic functional group schematic');
    }
    return wrapQ(`
      <line x1="56" y1="72" x2="110" y2="72" stroke="${INK}" stroke-width="2"/>
      <line x1="110" y1="72" x2="164" y2="72" stroke="${INK}" stroke-width="2"/>
      <line x1="110" y1="72" x2="110" y2="30" stroke="${INK}" stroke-width="2"/>
      <line x1="110" y1="72" x2="110" y2="114" stroke="${INK}" stroke-width="2"/>
      <circle cx="110" cy="72" r="14" fill="${SURF}" stroke="${INK}" stroke-width="2"/>
      <text x="110" y="76" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="${INK}">C</text>
      <text x="46" y="76" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${MUTED}">R</text>
      <text x="174" y="76" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${MUTED}">R'</text>
      <text x="110" y="23" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${MUTED}">H</text>
      <text x="110" y="132" text-anchor="middle" font-family="${MONO}" font-size="10" fill="${TEAL}">4-Bond Carbon Valence</text>
    `, 'Organic carbon 4-bond valence schematic');
  }

  return { forTopic, forQuestion };
})();
