/* Paperback covers for the study look. Every title gets a picture of its own topic in its subject's colours:
   Covers.of('Titration', 'Chemistry') -> { bg, art }  (art is a CSS url() of a square svg, same title = same cover) */
const Covers = (() => {
  // ground, light, accent, deep
  const INKS = {
    Physics: [['#1f4fd8', '#a9ccff', '#ffd02e', '#0d2a80'], ['#152f86', '#8fb8ff', '#ff7a59', '#0a1a52'], ['#1668b8', '#bfe0ff', '#ffd02e', '#0a3a70']],
    Chemistry: [['#d3361d', '#ffc2ae', '#ffd02e', '#7d1212'], ['#a51f3e', '#ffb7c5', '#ffcf4a', '#5c0a20'], ['#b9450d', '#ffd3ac', '#ffe07a', '#6b2204']],
    Biology: [['#0f7549', '#b6e6a0', '#ffd02e', '#064029'], ['#3d7619', '#dcf2a6', '#ff9b78', '#1f4a0b'], ['#0b6868', '#a8e5d6', '#ffd02e', '#053a3d']],
    General: [['#2e3440', '#c9d0dc', '#ffd02e', '#171b22']]
  };
  const seed = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }; };
  const C = (x, y, r, f, more = '') => `<circle cx="${+x.toFixed(1)}" cy="${+y.toFixed(1)}" r="${+r.toFixed(1)}" fill="${f}" ${more}/>`;
  const P = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
  const L = (d, s, w, more = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" ${more}/>`;
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const hexPts = (x, y, r) => many(6, i => `${i ? 'L' : 'M'}${(x + r * Math.sin(i * Math.PI / 3)).toFixed(1)} ${(y - r * Math.cos(i * Math.PI / 3)).toFixed(1)}`) + 'Z';

  const DRAW = {
    flask: ([b, l, a, d], r) => { const f = 'M122 20V108L28 268Q18 292 46 292H254Q282 292 272 268L178 108V20Z'; return `<clipPath id="k"><path d="${f}"/></clipPath>` + P(f, l) + `<g clip-path="url(#k)">${P('M0 176Q75 156 150 176T300 176V300H0Z', a)}${P('M150 0H300V300H190Z', d, 'fill-opacity=".16"')}${many(9, i => C(70 + r() * 160, 196 + r() * 84, 4 + r() * 11, '#fff', 'fill-opacity=".75"'))}</g>` + P('M108 12H192V30H108Z', d) + many(4, i => C(140 + r() * 22, 150 - i * 26, 5 + r() * 4, a)); },
    cellpair: ([b, l, a, d]) => P('M-30 176C-30 96 60 78 108 112C134 130 166 130 192 112C240 78 330 96 330 176S240 274 192 240C166 222 134 222 108 240C60 274-30 256-30 176Z', l) + [58, 242].map((x, k) => C(x, 176, 47, d) + many(5, i => L(`M${x - 26 + i * 13} ${152 + (i % 2) * 8}q${k ? 12 : -12} 22 0 40`, a, 8, 'stroke-linecap="round"'))).join('') + many(6, i => L(`M${100} 176Q150 ${116 + i * 24} 200 176`, b, 2.5)),
    beaker: ([b, l, a, d], r) => P('M34 74H266V270Q266 292 244 292H56Q34 292 34 270Z', l) + P('M34 142H266V270Q266 292 244 292H56Q34 292 34 270Z', a) + P('M84 26H118V244H84Z', d) + P('M182 26H216V244H182Z', '#fff') + L('M101 26V-10M199 26V-10', '#fff', 5) + many(13, i => C(66 + r() * 66, 156 + r() * 100, 3 + r() * 6, '#fff')) + many(6, i => C(226 + r() * 20, 170 + r() * 80, 3 + r() * 5, '#fff')),
    hex: ([b, l, a, d]) => { const R = 58, w = R * Math.sqrt(3); let o = ''; const at = [[0, 0, l], [1, 0, d], [2, 0, a], [0.5, 1, a], [1.5, 1, l], [0, 2, d], [1, 2, l], [2, 2, d], [2.5, 1, d], [-.5, 1, d]]; for (const [i, j, f] of at) o += P(hexPts(48 + i * w, 72 + j * R * 1.5, R - 5), f); return o + C(48 + 1.5 * w, 72 + R * 1.5, 27, 'none', `stroke="${b}" stroke-width="7"`) + C(48, 72, 27, 'none', `stroke="${b}" stroke-width="7"`) + C(48 + w, 72 + R * 3, 27, 'none', `stroke="${b}" stroke-width="7"`); },
    atom: ([b, l, a, d]) => many(3, i => `<ellipse cx="150" cy="160" rx="142" ry="50" fill="none" stroke="${l}" stroke-width="7" transform="rotate(${i * 60 + 12} 150 160)"/>`) + C(150, 160, 36, d) + [[140, 148, a], [162, 154, '#fff'], [146, 172, '#fff'], [166, 172, a]].map(([x, y, f]) => C(x, y, 15, f)).join('') + [[24, 116], [214, 38], [118, 290]].map(([x, y]) => C(x, y, 13, a)).join(''),
    gas: ([b, l, a, d], r) => many(64, i => { const c = i % 8, k = i / 8 | 0, s = (7 - k) / 7; return C(24 + c * 36 + (r() - .5) * 62 * s, 280 - (7 - k) * 36 * (1) * .98 + (r() - .5) * 40 * s, 14 - s * 3, s > .8 ? a : s > .45 ? '#fff' : l); }),
    waves: ([b, l, a, d]) => many(9, i => C(66, 300, 26 + i * 34, 'none', `stroke="${l}" stroke-width="11"`)) + many(9, i => C(234, 300, 26 + i * 34, 'none', `stroke="${a}" stroke-width="11" style="mix-blend-mode:${'normal'}" stroke-opacity=".85"`)) + C(66, 300, 14, '#fff') + C(234, 300, 14, '#fff'),
    prism: ([b, l, a, d]) => ['#ff5a47', '#ff9a3d', '#ffd93b', '#5fd08a', '#4fb7ff', '#9b7bff'].map((c, i) => P(`M190 ${150 + i * 7}L320 ${132 + i * 30}V${162 + i * 30}L194 ${157 + i * 7}Z`, c)).join('') + P('M-10 236L112 178L116 190L-10 254Z', '#fff') + P('M150 44L264 254H36Z', l, 'fill-opacity=".92"') + P('M150 44L264 254H172Z', d, 'fill-opacity=".28"') + P('M112 178L190 150L194 192L116 190Z', '#fff', 'fill-opacity=".75"'),
    bounce: ([b, l, a, d]) => { let o = P('M0 270H300V300H0Z', d); const arcs = [[20, 134, 214], [134, 226, 128], [226, 284, 74]]; arcs.forEach(([x0, x1, h], k) => { const n = [9, 7, 5][k]; for (let i = 0; i < n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = 254 - h * 4 * u * (1 - u); o += C(x, y, 15, k === 2 && i === 2 ? a : i % 2 ? '#fff' : l); } }); return o; },
    magnet: ([b, l, a, d]) => many(5, i => `<ellipse cx="150" cy="${150 - 26 - i * 22}" rx="${58 + i * 30}" ry="${26 + i * 22}" fill="none" stroke="${l}" stroke-width="6"/><ellipse cx="150" cy="${150 + 26 + i * 22}" rx="${58 + i * 30}" ry="${26 + i * 22}" fill="none" stroke="${l}" stroke-width="6"/>`) + P('M66 118H150V182H66Z', a) + P('M150 118H234V182H150Z', '#fff'),
    bulb: ([b, l, a, d]) => many(12, i => `<path d="M150 -4V22" stroke="${l}" stroke-width="9" transform="rotate(${i * 30} 150 132)"/>`) + P('M150 36A92 92 0 0 1 204 202Q190 214 190 232H110Q110 214 96 202A92 92 0 0 1 150 36Z', a) + L('M124 230V160L138 130L150 160L162 130L176 160V230', b, 7, 'stroke-linejoin="round"') + P('M110 240H190V256H110ZM116 264H184V280H116ZM130 288H170V300H130Z', '#fff'),
    helix: ([b, l, a, d]) => { const X = (y, p) => 150 + 96 * Math.sin(y / 48 + p); let o = ''; for (let y = -4; y < 310; y += 16) { const p = X(y, 0), q = X(y, Math.PI); o += `<path d="M${p.toFixed(1)} ${y}H${((p + q) / 2).toFixed(1)}" stroke="${a}" stroke-width="7"/><path d="M${((p + q) / 2).toFixed(1)} ${y}H${q.toFixed(1)}" stroke="#fff" stroke-width="7"/>`; } const ln = p => { let s = ''; for (let y = -10; y <= 310; y += 6) s += `${s ? 'L' : 'M'}${X(y, p).toFixed(1)} ${y}`; return s; }; return o + L(ln(0), l, 17) + L(ln(Math.PI), d, 17); },
    leaf: ([b, l, a, d]) => P('M40 296C-20 150 90 20 282 14C296 190 190 320 40 296Z', l) + P('M40 296C120 190 190 110 282 14C296 190 190 320 40 296Z', a, 'fill-opacity=".9"') + L('M14 326C100 200 180 110 282 14', b, 8) + many(5, i => L(`M${84 + i * 36} ${236 - i * 41}q${-30 + i * 2} ${-30} ${-36 + i * 3} ${-76 + i * 9}M${84 + i * 36} ${236 - i * 41}q44 6 ${84 - i * 13} ${-8}`, b, 5)),
    eye: ([b, l, a, d]) => P('M-10 160Q150 10 310 160Q150 310 -10 160Z', '#fff') + C(150, 160, 78, l) + many(28, i => `<path d="M150 88V126" stroke="${d}" stroke-width="5" transform="rotate(${i * 360 / 28} 150 160)"/>`) + C(150, 160, 37, d) + C(170, 140, 14, a),
    microbes: ([b, l, a, d], r) => many(13, i => { const x = (i % 4) * 88 + (i / 4 | 0) % 2 * 40 - 6 + r() * 20, y = 36 + (i / 4 | 0) * 80 + r() * 20, f = [l, a, '#fff', d][i % 4]; return i % 3 ? `<rect x="${x - 38}" y="${y - 16}" width="76" height="32" rx="16" fill="${f}" transform="rotate(${r() * 180 | 0} ${x} ${y})"/>` : many(10, k => `<path d="M${x} ${y - 38}V${y}" stroke="${f}" stroke-width="5" transform="rotate(${k * 36} ${x} ${y})"/>`) + C(x, y, 25, f); }),
    planet: ([b, l, a, d], r) => many(22, i => C(r() * 300, r() * 300, 1.5 + r() * 2.5, '#fff')) + `<g transform="translate(2 10) scale(.92)"><clipPath id="k"><circle cx="150" cy="166" r="88"/></clipPath>` + C(150, 166, 88, a) + `<g clip-path="url(#k)">${P('M0 140Q150 180 300 130V160Q150 210 0 170Z', '#fff', 'fill-opacity=".55"')}${P('M170 60H300V300H120Q230 220 170 60Z', d, 'fill-opacity=".3"')}</g>` + L('M66 194C-30 236-10 262 90 238C200 210 330 140 316 112C308 96 270 102 232 118', l, 13, 'stroke-linecap="round"') + C(252, 54, 17, l) + '</g>',
    shell: ([b, l, a, d]) => { let o = ''; for (let i = 44; i >= 0; i--) { const t = i / 44 * 5.1 * Math.PI, R = 7 * Math.exp(.17 * t); o += C(146 + R * Math.cos(t), 168 + R * Math.sin(t), R * .47, [l, a, '#fff', l, d][i % 5]); } return o; },
    dots: ([b, l, a, d], r) => many(36, i => C(25 + i % 6 * 50, 25 + (i / 6 | 0) * 50, 6 + r() * 17, [l, '#fff', l, a][r() * 4 | 0]))
  };
  const RULES = [
    [/electroly|redox|batter|electrochem/i, 'beaker'], [/titrat|acid|alkali|base|\bph\b|solution|concentrat|buffer|salt/i, 'flask'], [/gene|dna|inherit|protein|crispr|rna/i, 'helix'],
    [/divid|division|mitosis|meiosis|\bcells?\b|membrane/i, 'cellpair'], [/microb|bacteri|virus|disease|immun|vaccin|enzym/i, 'microbes'], [/evolution|species|darwin|fossil|beagle|origin/i, 'shell'],
    [/plant|leaf|photosynth|ecosystem|food chain|ecolog|flower|tree/i, 'leaf'], [/body|anatomy|heart|brain|human|nerv|hormone|eye|vision/i, 'eye'], [/refract|prism|colou?r|optic|light|sky/i, 'prism'],
    [/wave|sound|interfer|doppler/i, 'waves'], [/magnet|field/i, 'magnet'], [/circuit|current|electric|resist|volt/i, 'bulb'], [/space|planet|star|relativ|gravit|orbit|cosmo|time/i, 'planet'],
    [/atom|nuclear|radioact|isotope|quantum|periodic|element/i, 'atom'], [/organic|alkane|molecul|bond|polymer|carbon|benzene/i, 'hex'], [/gas|solid|liquid|heat|thermo|states|energy|temperature|mole/i, 'gas'],
    [/force|motion|speed|momentum|torque|moment|project|newton|lever|mechanic/i, 'bounce']
  ];
  const USUAL = { Physics: ['bounce', 'waves', 'atom', 'magnet'], Chemistry: ['hex', 'flask', 'gas', 'atom'], Biology: ['leaf', 'cellpair', 'helix', 'microbes'], General: ['dots'] };
  const BELONGS = { flask: 'Chemistry', beaker: 'Chemistry', hex: 'Chemistry', gas: 'Chemistry', atom: 'Chemistry', helix: 'Biology', cellpair: 'Biology', microbes: 'Biology', shell: 'Biology', leaf: 'Biology', eye: 'Biology', prism: 'Physics', waves: 'Physics', magnet: 'Physics', bulb: 'Physics', planet: 'Physics', bounce: 'Physics' };
  const kept = new Map();
  function of(title, subject, topic = '') {
    const key = title + '|' + subject + '|' + topic; if (kept.has(key)) return kept.get(key);
    const r = seed(title), own = RULES.find(x => x[0].test(title)), about = RULES.find(x => x[0].test(topic)), hit = own || about, s = INKS[subject] ? subject : hit ? BELONGS[hit[1]] : 'General', pick = r(), motif = own ? own[1] : about && r() < .4 ? about[1] : about && s === 'General' ? about[1] : USUAL[s][r() * USUAL[s].length | 0], ink = INKS[s][pick * INKS[s].length | 0];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">${DRAW[motif](ink, r)}</svg>`;
    const out = { bg: ink[0], art: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, subject: s, motif }; kept.set(key, out); return out;
  }
  /* put a cover on an element: study.css reads --cover and --ground */
  const dress = (n, ...a) => { const c = of(...a); n.style.setProperty('--cover', c.art); n.style.setProperty('--ground', c.bg); return n; };
  return { of, dress };
})();
