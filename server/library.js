'use strict';

const { loadDB, scheduleSave } = require('./store');

/**
 * Curated legal, open-access science library (OpenStax, Project Gutenberg, and full built-in articles).
 * Live search also queries Gutendex (Project Gutenberg), Open Library, and Wikipedia REST API.
 */
const CURATED_BOOKS = [
  { id: 'os-hs-physics', t: 'Physics', lv: 'igcse', by: 'OpenStax', s: 'Physics', topic: 'Forces', size: 3, url: 'https://openstax.org/details/books/physics', source: 'OpenStax (CC BY 4.0)', desc: 'Complete high-school physics textbook covering motion, forces, energy, waves, and electricity.' },
  { id: 'os-col-physics', t: 'College Physics 2e', lv: 'alevel', by: 'OpenStax', s: 'Physics', topic: 'Forces', size: 3, url: 'https://openstax.org/details/books/college-physics-2e', source: 'OpenStax (CC BY 4.0)', desc: 'Algebra-based physics ideal for AP / Honors mechanics, fields, thermodynamics, and optics.' },
  { id: 'os-uni-phys-1', t: 'University Physics, Volume 1', lv: 'uni', by: 'OpenStax', s: 'Physics', topic: 'Forces', size: 3, url: 'https://openstax.org/details/books/university-physics-volume-1', source: 'OpenStax (CC BY 4.0)', desc: 'Calculus-based mechanics, sound, oscillations, and waves for deeper reading.' },
  { id: 'os-uni-phys-2', t: 'University Physics, Volume 2', lv: 'uni', by: 'OpenStax', s: 'Physics', topic: 'Electricity', size: 3, url: 'https://openstax.org/details/books/university-physics-volume-2', source: 'OpenStax (CC BY 4.0)', desc: 'Thermodynamics, electricity, circuits, and electromagnetism.' },
  { id: 'pg-relativity', t: 'Relativity', lv: 'alevel', by: 'Albert Einstein, Project Gutenberg', s: 'Physics', topic: 'Space and time', size: 1, url: 'https://www.gutenberg.org/ebooks/5001', source: 'Project Gutenberg (Public Domain)', desc: 'Einstein’s own clear, accessible explanation of special and general relativity.' },
  { id: 'pg-opticks', t: 'Opticks', lv: 'uni', by: 'Isaac Newton, Project Gutenberg', s: 'Physics', topic: 'Light', size: 2, url: 'https://www.gutenberg.org/ebooks/33504', source: 'Project Gutenberg (Public Domain)', desc: 'Newton’s landmark treatise on prisms, colour, refraction, and light.' },
  { id: 'os-chem-2e', t: 'Chemistry 2e', lv: 'uni', by: 'OpenStax', s: 'Chemistry', topic: 'Titration', size: 3, url: 'https://openstax.org/details/books/chemistry-2e', source: 'OpenStax (CC BY 4.0)', desc: 'Full general chemistry textbook with dedicated chapters on stoichiometry, acid-base equilibria, and titration curves.' },
  { id: 'os-chem-atoms', t: 'Chemistry: Atoms First 2e', lv: 'uni', by: 'OpenStax', s: 'Chemistry', topic: 'Atoms', size: 3, url: 'https://openstax.org/details/books/chemistry-atoms-first-2e', source: 'OpenStax (CC BY 4.0)', desc: 'Starts from quantum shells and bonding before moving into reactions and energetics.' },
  { id: 'os-org-chem', t: 'Organic Chemistry', lv: 'uni', by: 'John McMurry, OpenStax', s: 'Chemistry', topic: 'Organic chemistry', size: 3, url: 'https://openstax.org/details/books/organic-chemistry', source: 'OpenStax (CC BY-NC-SA)', desc: 'McMurry’s classic 10th-edition organic chemistry textbook—free online with mechanisms and spectroscopy.' },
  { id: 'pg-candle', t: 'The Chemical History of a Candle', lv: 'igcse', by: 'Michael Faraday, Project Gutenberg', s: 'Chemistry', topic: 'Reactions', size: 1, url: 'https://www.gutenberg.org/ebooks/14474', source: 'Project Gutenberg (Public Domain)', desc: 'Six famous Christmas lectures unpacking combustion, capillary action, and carbon dioxide from a single flame.' },
  { id: 'os-bio-2e', t: 'Biology 2e', lv: 'uni', by: 'OpenStax', s: 'Biology', topic: 'Cells', size: 3, url: 'https://openstax.org/details/books/biology-2e', source: 'OpenStax (CC BY 4.0)', desc: 'Comprehensive biology reference covering cell structure, genetics, evolution, and physiology.' },
  { id: 'os-concepts-bio', t: 'Concepts of Biology', lv: 'alevel', by: 'OpenStax', s: 'Biology', topic: 'Cells', size: 2, url: 'https://openstax.org/details/books/concepts-biology', source: 'OpenStax (CC BY 4.0)', desc: 'Approachable biology textbook great for AP / Honors cell biology, metabolism, and ecology.' },
  { id: 'os-micro', t: 'Microbiology', lv: 'uni', by: 'OpenStax', s: 'Biology', topic: 'Microbes', size: 3, url: 'https://openstax.org/details/books/microbiology', source: 'OpenStax (CC BY 4.0)', desc: 'Bacteria, viruses, immunity, and laboratory microbiology techniques.' },
  { id: 'os-anatomy', t: 'Anatomy and Physiology 2e', lv: 'uni', by: 'OpenStax', s: 'Biology', topic: 'Human body', size: 3, url: 'https://openstax.org/details/books/anatomy-and-physiology-2e', source: 'OpenStax (CC BY 4.0)', desc: 'Detailed human body systems with crisp anatomical illustrations.' },
  { id: 'pg-origin', t: 'On the Origin of Species', lv: 'alevel', by: 'Charles Darwin, Project Gutenberg', s: 'Biology', topic: 'Evolution', size: 2, url: 'https://www.gutenberg.org/ebooks/1228', source: 'Project Gutenberg (Public Domain)', desc: 'Darwin’s foundational argument for natural selection and common descent.' },
  { id: 'os-astro', t: 'Astronomy 2e', lv: 'alevel', by: 'OpenStax', s: 'General', topic: 'Space and time', size: 3, url: 'https://openstax.org/details/books/astronomy-2e', source: 'OpenStax (CC BY 4.0)', desc: 'Orbits, spectra, stars, galaxies, and cosmology—bridging physics and chemistry.' },

  // Full readable short science articles
  {
    id: 'art-indicator', t: 'Which indicator, when?', lv: 'igcse', by: 'Town Library Desk', s: 'Chemistry', topic: 'Titration', kind: 'article', mins: 6,
    body: [
      'Picking the wrong indicator can ruin a perfectly careful titration. The trick is simple: an indicator must flip colour completely inside the steep vertical pH jump of your titration curve.',
      'For strong acid + strong base (like HCl + NaOH), the pH leaps from ~3 to ~11 in two drops, so almost any sharp indicator works—methyl orange, bromothymol blue, or phenolphthalein.',
      'For a weak acid + strong base (like ethanoic acid + NaOH), the equivalence point sits near pH 8.7. Phenolphthalein (pH 8.2–10.0) lands right on the cliff, whereas methyl orange changes far too early.',
      'For a strong acid + weak base (like HCl + ammonia), the equivalence point sits below pH 7 (~5.3), making methyl orange (pH 3.1–4.4) the clean choice.'
    ]
  },
  {
    id: 'art-benzene', t: 'Why benzene is so calm', lv: 'alevel', by: 'Town Library Desk', s: 'Chemistry', topic: 'Organic chemistry', kind: 'article', mins: 8,
    body: [
      'If benzene really had three alternating C=C double bonds (Kekulé’s structure), it would decolourise bromine water immediately like cyclohexene. Instead, benzene refuses to undergo addition reactions without a halogen-carrier catalyst.',
      'X-ray diffraction explains why: all six carbon–carbon bonds in benzene have the exact same length (0.139 nm)—halfway between a single bond (0.154 nm) and a double bond (0.134 nm).',
      'Each carbon leaves one unhybridised p-orbital perpendicular to the ring. All six p-orbitals overlap sideways above and below the ring, creating a continuous delocalised π-electron cloud.',
      'Hydrogenating benzene releases 152 kJ/mol less energy than three isolated double bonds would—that 152 kJ/mol stabilisation energy is why benzene prefers electrophilic substitution over addition.'
    ]
  },
  {
    id: 'art-volt', t: 'What a volt really is', lv: 'igcse', by: 'Town Library Desk', s: 'Physics', topic: 'Electricity', kind: 'article', mins: 5,
    body: [
      'Students often confuse current and voltage. Think of charge (coulombs) as delivery trucks on a loop road, and energy (joules) as the cargo they carry.',
      'Current (amperes) counts how many coulombs pass a checkpoint every second (1 A = 1 C/s). Voltage (volts) measures how many joules of energy each coulomb picks up at the battery—or drops off at a lamp (1 V = 1 J/C).',
      'That is why a voltmeter always connects in parallel across a component: it compares the energy per coulomb entering one side versus leaving the other.'
    ]
  },
  {
    id: 'art-skateboard', t: 'Skateboards and momentum', lv: 'igcse', by: 'Town Library Desk', s: 'Physics', topic: 'Forces', kind: 'article', mins: 7,
    body: [
      'Step forward off a stationary skateboard and the board shoots backward underneath you. Nobody pushed the board from outside—so why did it move?',
      'Before you stepped, total momentum of (you + skateboard) was zero. Momentum is conserved whenever no external horizontal force acts, so your forward momentum (+m₁v₁) must be balanced by equal backward momentum (−m₂v₂) of the board.',
      'Because the skateboard has much less mass than you, it flies backward much faster than you step forward—the exact same principle that launches rockets in empty space.'
    ]
  },
  {
    id: 'art-cell', t: 'A day inside a cell', lv: 'lower', by: 'Town Library Desk', s: 'Biology', topic: 'Cells', kind: 'article', mins: 9,
    body: [
      'Zoom into a single leaf or cheek cell and you will not find an empty bag of jelly—you will find a bustling miniature city running round the clock.',
      'In the nucleus, DNA holds the master recipe book. Whenever the cell needs a new enzyme or structural protein, a copy is sent out to tiny ribosomes, which stitch amino acids together in exact order.',
      'Meanwhile, mitochondria quietly burn glucose with oxygen to recharge ATP batteries that power every pump, muscle twitch, and cell division.'
    ]
  },
  {
    id: 'art-yeast', t: 'Yeast, bread and gas', lv: 'lower', by: 'Town Library Desk', s: 'General', topic: 'Reactions', kind: 'article', mins: 4,
    body: [
      'Why is bread full of soft little pockets instead of being a flat cracker? Thank a microscopic fungus called yeast.',
      'When warm dough mixes sugar and yeast without much oxygen, yeast performs anaerobic respiration (fermentation): glucose breaks down into ethanol and carbon dioxide gas.',
      'Stretchy gluten strands trap those tiny CO₂ bubbles so the dough rises, and the oven heat bakes the network firm while evaporating the trace ethanol away.'
    ]
  },
  {
    id: 'art-ice', t: 'Why ice floats', lv: 'lower', by: 'Town Library Desk', s: 'Chemistry', topic: 'Atoms', kind: 'article', mins: 3,
    body: [
      'Almost every substance shrinks and gets denser when it freezes—so solid iron sinks in molten iron. Water breaks that rule, and life in winter ponds depends on it.',
      'Each H₂O molecule forms directional hydrogen bonds with its neighbours. When water freezes into ice, those bonds lock the molecules into an open hexagonal lattice with tiny empty spaces inside.',
      'Because the same mass now takes up about 9% more volume, ice is less dense than liquid water—so it floats on top and insulates fish underneath.'
    ]
  },
  {
    id: 'art-foodweb', t: 'Who eats whom', lv: 'lower', by: 'Town Library Desk', s: 'Biology', topic: 'Ecosystems', kind: 'article', mins: 4,
    body: [
      'Every food chain starts with sunlight captured by producers—plants and algae—converting carbon dioxide and water into chemical energy.',
      'When a caterpillar eats a leaf, only about 10% of that stored energy becomes new caterpillar biomass; the rest is lost as heat during respiration, movement, and waste.',
      'That 10% bottleneck is why food chains rarely run longer than four or five steps and why top predators are always far rarer than the plants at the base.'
    ]
  }
];

function getCuratedBooks() {
  return CURATED_BOOKS;
}

function getArticleById(id) {
  return CURATED_BOOKS.find(b => b.id === id) || null;
}

function inferSubject(text, fallback) {
  if (fallback && fallback !== 'General') return fallback;
  const s = String(text || '').toLowerCase();
  if (/chem|acid|alkali|titrat|molecul|atom|organic|benzene|polymer|stoichiom|periodic/.test(s)) return 'Chemistry';
  if (/physic|force|motion|quantum|relativ|optic|electr|magnet|thermo|circuit|energy|astron/.test(s)) return 'Physics';
  if (/biolog|cell|gene|dna|evolu|ecolog|microb|anatom|botan|zoolog|enzyme|protein/.test(s)) return 'Biology';
  return 'General';
}

async function searchExternalLibrary(query, subject = 'General') {
  const q = String(query || '').trim().slice(0, 80);
  if (!q) return { results: [], cached: false };

  const db = loadDB();
  const cacheKey = `${subject}::${q.toLowerCase()}`;
  const hit = db.libraryCache[cacheKey];
  if (hit && Date.now() - hit.fetchedAt < 30 * 60 * 1000) {
    return { results: hit.results, cached: true };
  }

  const searchTerm = subject && subject !== 'General' && !q.toLowerCase().includes(subject.toLowerCase())
    ? `${q} ${subject}`
    : q;

  const [gutenRes, olRes, wikiRes] = await Promise.allSettled([
    fetch(`https://gutendex.com/books/?search=${encodeURIComponent(searchTerm)}`, { signal: AbortSignal.timeout(7000) })
      .then(r => (r.ok ? r.json() : null)),
    fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(searchTerm)}&limit=6&fields=key,title,author_name,first_publish_year,subject,ia`, { signal: AbortSignal.timeout(7000) })
      .then(r => (r.ok ? r.json() : null)),
    fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchTerm + ' science')}&srlimit=4&format=json`, { signal: AbortSignal.timeout(6000) })
      .then(r => (r.ok ? r.json() : null))
  ]);

  const results = [];

  // 1. Project Gutenberg (Gutendex) — direct legal HTML/EPUB reads
  if (gutenRes.status === 'fulfilled' && gutenRes.value?.results) {
    for (const b of gutenRes.value.results.slice(0, 5)) {
      const readUrl = b.formats?.['text/html'] || b.formats?.['text/html; charset=utf-8'] || `https://www.gutenberg.org/ebooks/${b.id}`;
      const author = b.authors?.[0]?.name || 'Project Gutenberg';
      results.push({
        id: `pg-${b.id}`,
        t: String(b.title || 'Untitled').slice(0, 72),
        lv: 'alevel',
        by: `${author} · Project Gutenberg`,
        s: inferSubject(`${b.title} ${(b.subjects || []).join(' ')}`, subject),
        topic: q.replace(/^\w/, c => c.toUpperCase()),
        size: 2,
        url: readUrl,
        source: 'Project Gutenberg (Open Access)',
        desc: (b.subjects || []).slice(0, 3).join(' · ') || 'Public domain e-book free to read online.',
        external: true
      });
    }
  }

  // 2. Open Library
  if (olRes.status === 'fulfilled' && olRes.value?.docs) {
    for (const d of olRes.value.docs.slice(0, 5)) {
      if (!d.title || !d.key) continue;
      const author = (d.author_name && d.author_name[0]) || 'Open Library';
      results.push({
        id: `ol-${d.key.replace(/[^a-z0-9]/gi, '')}`,
        t: String(d.title).slice(0, 72),
        lv: 'uni',
        by: `${author}${d.first_publish_year ? ` (${d.first_publish_year})` : ''}`,
        s: inferSubject(`${d.title} ${(d.subject || []).slice(0, 4).join(' ')}`, subject),
        topic: q.replace(/^\w/, c => c.toUpperCase()),
        size: 3,
        url: `https://openlibrary.org${d.key}`,
        source: 'Open Library',
        desc: d.ia?.length ? 'Available to preview or borrow free on Open Library / Internet Archive.' : 'Catalog entry & references on Open Library.',
        external: true
      });
    }
  }

  // 3. Wikipedia concise science articles (readable right inside our Library modal!)
  if (wikiRes.status === 'fulfilled' && wikiRes.value?.query?.search) {
    for (const w of wikiRes.value.query.search.slice(0, 4)) {
      const cleanSnippet = String(w.snippet || '').replace(/<[^>]+>/g, '').trim();
      results.push({
        id: `wiki-${w.pageid}`,
        t: String(w.title || '').slice(0, 72),
        lv: 'igcse',
        by: 'Wikipedia Science',
        s: inferSubject(`${w.title} ${cleanSnippet}`, subject),
        topic: q.replace(/^\w/, c => c.toUpperCase()),
        kind: 'article',
        mins: Math.max(3, Math.min(12, Math.round((w.wordcount || 900) / 250))),
        wikiTitle: w.title,
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(w.title.replace(/ /g, '_'))}`,
        source: 'Wikipedia (CC BY-SA)',
        desc: cleanSnippet + '…',
        external: true
      });
    }
  }

  db.libraryCache[cacheKey] = { results, fetchedAt: Date.now() };
  // Cap cache size to 80 queries
  const keys = Object.keys(db.libraryCache);
  if (keys.length > 80) delete db.libraryCache[keys[0]];
  scheduleSave();

  return { results, cached: false };
}

async function fetchWikiArticle(title) {
  const clean = String(title || '').trim();
  if (!clean) throw new Error('Missing article title');
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean.replace(/ /g, '_'))}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TheLearningLabs/1.0 (student science library)' },
    signal: AbortSignal.timeout(7000)
  });
  if (!res.ok) throw new Error(`Wikipedia HTTP ${res.status}`);
  const d = await res.json();
  return {
    title: d.title || clean,
    description: d.description || '',
    extract: d.extract || 'No summary available.',
    url: d.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(clean.replace(/ /g, '_'))}`
  };
}

module.exports = {
  getCuratedBooks,
  getArticleById,
  searchExternalLibrary,
  fetchWikiArticle
};
