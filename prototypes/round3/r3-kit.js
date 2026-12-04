/* Round 3 Studio Kit — 4 Balanced F01 OP-1 Ceramic Variations
   Loads alongside ../shared-data.js via classic <script>. */
(function () {
  var R3_STYLES = [
    {
      id: 'V1', file: 'v1-f01-studio-bento.html', name: 'F01 Studio Bento',
      tagline: 'Tactile search bar above a 4-card visual studio dock (Titration Flask, 50:00 Study Room, A-D Quiz, Pip).',
      palette: ['#F5F5F2', '#FFFFFF', '#141416', '#1E6BFF', '#FF4D2E']
    },
    {
      id: 'V2', file: 'v2-f01-split-hero.html', name: 'F01 Split Toy Stage',
      tagline: '55/45 desktop split — clean Search Engine left, live interactive Titration Flask & Pip toy right.',
      palette: ['#F5F5F2', '#FFFFFF', '#141416', '#E89B1C', '#19B87A']
    },
    {
      id: 'V3', file: 'v3-f01-duolingo-deck.html', name: 'F01 x Duolingo Deck',
      tagline: 'Slim F01 keycap rail + search strip + sculptural winding skill path + compact Live Room card.',
      palette: ['#F5F5F2', '#FFFFFF', '#141416', '#19B87A', '#1E6BFF']
    },
    {
      id: 'V4', file: 'v4-f01-product-grid.html', name: 'F01 Object Showcase',
      tagline: 'Teenage Engineering hairline showcase frames with huge custom SVG objects below a clean search strip.',
      palette: ['#F5F5F2', '#FFFFFF', '#141416', '#FF4D2E', '#E89B1C']
    }
  ];

  var FAV_KEY = 'tll.r3.favs.v1';
  function getFavs() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveFavs(arr) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(arr)); } catch (e) {}
  }
  function isFav(id) { return getFavs().indexOf(id) !== -1; }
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
      if (document.getElementById('r3StudioBar')) return;
      var idx = R3_STYLES.findIndex(function (s) { return s.id === currentId; });
      if (idx === -1) idx = 0;
      var cur = R3_STYLES[idx];
      var prev = R3_STYLES[(idx - 1 + R3_STYLES.length) % R3_STYLES.length];
      var next = R3_STYLES[(idx + 1) % R3_STYLES.length];
      var qMatch = location.search.match(/[?&]tab=([a-z]+)/i);
      var tabQ = qMatch ? ('?tab=' + encodeURIComponent(qMatch[1])) : '';

      var wrap = document.createElement('div');
      wrap.id = 'r3StudioBar';
      wrap.setAttribute('style', [
        'position:fixed', 'left:12px', 'bottom:12px', 'z-index:99999',
        'display:flex', 'align-items:center', 'gap:5px',
        'padding:5px 8px', 'border-radius:10px',
        'background:rgba(20,20,22,0.92)', 'color:#F5F5F2',
        'border:1px solid rgba(255,255,255,0.16)',
        'font:600 11.5px/1.1 system-ui,-apple-system,Segoe UI,sans-serif'
      ].join(';'));

      var aStyle = 'color:#F5F5F2;text-decoration:none;padding:5px 8px;border-radius:6px;background:rgba(255,255,255,0.12);display:inline-flex;align-items:center;';
      var bStyle = 'cursor:pointer;border:0;color:#F5F5F2;padding:5px 8px;border-radius:6px;background:rgba(255,255,255,0.12);font:600 11.5px/1 system-ui,sans-serif;';

      wrap.innerHTML =
        '<a href="' + prev.file + tabQ + '" style="' + aStyle + '" title="Prev (Alt+Left)">&#8592;</a>' +
        '<span style="padding:0 5px;white-space:nowrap;">' + cur.id + '/04 · ' + cur.name + '</span>' +
        '<button type="button" id="r3FavBtn" style="' + bStyle + '"></button>' +
        '<a href="index.html" style="' + aStyle + '">All 4</a>' +
        '<a href="' + next.file + tabQ + '" style="' + aStyle + '" title="Next (Alt+Right)">&#8594;</a>';

      document.body.appendChild(wrap);
      var favBtn = document.getElementById('r3FavBtn');
      var paint = function () {
        var on = isFav(cur.id);
        favBtn.textContent = on ? 'Saved ★' : 'Save ☆';
        favBtn.style.background = on ? '#E89B1C' : 'rgba(255,255,255,0.12)';
        favBtn.style.color = on ? '#141416' : '#F5F5F2';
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

  window.R3Kit = {
    STYLES: R3_STYLES,
    mountBar: mountBar,
    getFavs: getFavs,
    toggleFav: toggleFav,
    isFav: isFav
  };
})();
