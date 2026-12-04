/* Round 2 Fusion Studio Kit (merges 01-duolingo-ceramic + 07-teenage-hardware + 05-swiss-vignelli)
   Loads alongside ../shared-data.js via classic <script>. Zero external dependencies. */
(function () {
  var R2_STYLES = [
    {
      id: 'F01', file: 'f01-op1-field.html', name: 'OP-1 Field Ceramic Deck',
      blend: '07 Hardware + 01 3D Keycaps',
      tagline: 'Satin-white CNC deck, 4 OP-1 encoder colors, tight cockpit with mechanical push-keys.',
      palette: ['#F4F4F2', '#FFFFFF', '#18181B', '#FF4D2E', '#1E6BFF'],
      fonts: 'Space Grotesk + IBM Plex Mono'
    },
    {
      id: 'F02', file: 'f02-swiss-arcade.html', name: 'Swiss Arcade Grid',
      blend: '05 Swiss Rules + 01 3D Push',
      tagline: 'Edge-to-edge 1.5px Swiss bento grid + chunky 3D-press vermilion & cobalt action tiles.',
      palette: ['#F7F6F2', '#FFFFFF', '#141414', '#FF3B1F', '#0066FF'],
      fonts: 'Space Grotesk + JetBrains Mono'
    },
    {
      id: 'F03', file: 'f03-braun-studio.html', name: 'Dieter Rams Ceramic Console',
      blend: '07 Braun Precision + 05 Clarity',
      tagline: 'Warm alabaster console, circular SVG dials, matte charcoal rockers, signal-orange hits.',
      palette: ['#EFECE6', '#FAF8F5', '#1C1C1A', '#FF4F00', '#1E8E5A'],
      fonts: 'Inter + JetBrains Mono'
    },
    {
      id: 'F04', file: 'f04-nothing-matrix.html', name: 'Nothing Dot-Matrix & Ceramic',
      blend: '05 Stark Contrast + 07 Dot-LED',
      tagline: 'Bone-white canvas, jet-black contrast slabs, Silkscreen dot-matrix telemetry & red dot.',
      palette: ['#F5F5F3', '#121212', '#121212', '#E52521', '#737373'],
      fonts: 'Silkscreen + Space Grotesk'
    },
    {
      id: 'F05', file: 'f05-tokyo-metro-deck.html', name: 'Tokyo Transit Signage Deck',
      blend: '05 Wayfinding + 01/07 Tiles',
      tagline: 'Pure white subway-map station rail, departure-board study rooms, color-coded routes.',
      palette: ['#FFFFFF', '#F7F8FA', '#111827', '#00A651', '#E60012'],
      fonts: 'Plus Jakarta Sans + JetBrains Mono'
    },
    {
      id: 'F06', file: 'f06-ceramic-bento-pop.html', name: 'Kinetic Ceramic Bento',
      blend: '01 Grown-Up + 05 Tight Bento',
      tagline: 'Tight 10px full-viewport ceramic bento, 3D push tiles, vivid cobalt, lime & tangerine.',
      palette: ['#FAFAFC', '#FFFFFF', '#18181B', '#2563EB', '#65A30D'],
      fonts: 'Plus Jakarta Sans + Space Grotesk'
    },
    {
      id: 'F07', file: 'f07-graphite-synth.html', name: 'Matte Graphite Synth (OP-XY)',
      blend: '07 Matte Dark + 01 Keycaps',
      tagline: 'Neutral anodized graphite hardware (zero AI blue glow) with vermilion & mint micro-LEDs.',
      palette: ['#1A1B1E', '#23252A', '#F3F4F6', '#FF4820', '#00D68F'],
      fonts: 'Space Grotesk + IBM Plex Mono'
    },
    {
      id: 'F08', file: 'f08-modular-rack.html', name: 'Eurorack Patchboard Studio',
      blend: '07 Modular + 05 Grid + 01 Action',
      tagline: 'Silver-white vertical rack bays, color-coded jack LEDs, crisp sliders & terse labels.',
      palette: ['#ECEEEB', '#F7F8F6', '#18181B', '#16A34A', '#EA580C'],
      fonts: 'Outfit + JetBrains Mono'
    }
  ];

  var FAV_KEY = 'tll.r2.favs.v1';
  function getFavs() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveFavs(arr) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(arr)); } catch (e) {}
  }
  function isFav(id) {
    return getFavs().indexOf(id) !== -1;
  }
  function toggleFav(id) {
    var list = getFavs();
    var i = list.indexOf(id);
    if (i === -1) list.push(id);
    else list.splice(i, 1);
    saveFavs(list);
    return i === -1;
  }

  function mountBar(currentId) {
    if (typeof document === 'undefined') return;
    var run = function () {
      if (document.getElementById('r2StudioBar')) return;
      var idx = R2_STYLES.findIndex(function (s) { return s.id === currentId; });
      if (idx === -1) idx = 0;
      var cur = R2_STYLES[idx];
      var prev = R2_STYLES[(idx - 1 + R2_STYLES.length) % R2_STYLES.length];
      var next = R2_STYLES[(idx + 1) % R2_STYLES.length];
      var qMatch = location.search.match(/[?&]tab=([a-z]+)/i);
      var tabQ = qMatch ? ('?tab=' + encodeURIComponent(qMatch[1])) : '';

      var wrap = document.createElement('div');
      wrap.id = 'r2StudioBar';
      wrap.setAttribute('style', [
        'position:fixed', 'left:12px', 'bottom:12px', 'z-index:99999',
        'display:flex', 'align-items:center', 'gap:5px',
        'padding:5px 8px', 'border-radius:8px',
        'background:rgba(18,18,20,0.92)', 'color:#F4F4F5',
        'border:1px solid rgba(255,255,255,0.16)',
        'font:600 11.5px/1.1 system-ui,-apple-system,Segoe UI,sans-serif'
      ].join(';'));

      var aStyle = 'color:#F4F4F5;text-decoration:none;padding:5px 8px;border-radius:5px;background:rgba(255,255,255,0.1);display:inline-flex;align-items:center;';
      var bStyle = 'cursor:pointer;border:0;color:#F4F4F5;padding:5px 8px;border-radius:5px;background:rgba(255,255,255,0.1);font:600 11.5px/1 system-ui,sans-serif;';

      wrap.innerHTML =
        '<a href="' + prev.file + tabQ + '" style="' + aStyle + '" title="Prev (Alt+Left)">&#8592;</a>' +
        '<span style="padding:0 5px;white-space:nowrap;">' + cur.id + '/08 · ' + cur.name + '</span>' +
        '<button type="button" id="r2FavBtn" style="' + bStyle + '"></button>' +
        '<a href="index.html" style="' + aStyle + '">All 8</a>' +
        '<a href="' + next.file + tabQ + '" style="' + aStyle + '" title="Next (Alt+Right)">&#8594;</a>';

      document.body.appendChild(wrap);
      var favBtn = document.getElementById('r2FavBtn');
      var paint = function () {
        var on = isFav(cur.id);
        favBtn.textContent = on ? 'Saved ★' : 'Save ☆';
        favBtn.style.background = on ? '#FF4F00' : 'rgba(255,255,255,0.12)';
      };
      paint();
      favBtn.addEventListener('click', function () {
        toggleFav(cur.id);
        paint();
      });

      document.addEventListener('keydown', function (e) {
        if (!e.altKey) return;
        if (e.key === 'ArrowLeft') location.href = prev.file + tabQ;
        if (e.key === 'ArrowRight') location.href = next.file + tabQ;
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
  }

  window.R2Kit = {
    STYLES: R2_STYLES,
    mountBar: mountBar,
    getFavs: getFavs,
    toggleFav: toggleFav,
    isFav: isFav
  };
})();
