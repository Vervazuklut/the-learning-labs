/* =========================================================================
   Pre-generated, cached content (zero emojis in UI chrome, zero hue tints)
   ========================================================================= */
window.DATA = (function () {
  const yt = (q) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);

  const topics = [
    {
      id: 'stoichiometry', title: 'Stoichiometry', unit: 'Unit 3 · Quantities', icon: 'scale',
      minutes: 18, level: 'Core', keywords: ['stoichiometry', 'stoich', 'mole', 'moles', 'molar mass', 'limiting', 'yield', 'percent yield', 'reagent', 'mass', 'balancing', 'equation', 'equations', 'molarity', 'concentration', 'avogadro'],
      tagline: 'The recipe math of chemistry — turning balanced equations into real grams.',
      summary: 'Stoichiometry uses the mole ratios in a balanced chemical equation to predict how much product forms or how much reactant is needed. The core move is always the same: convert to moles, use the ratio, convert back.',
      keyPoints: [
        'Always start from a balanced equation — coefficients are mole ratios.',
        'Grams → moles (÷ molar mass) → mole ratio → moles → grams (× molar mass).',
        'The limiting reagent runs out first and caps how much product you can make.',
        'Percent yield compares what you actually got with the theoretical maximum.'
      ],
      notes: [
        { h: 'The mole bridge', p: 'Atoms are far too small to count individually, so chemists count them in moles. One mole is 6.022 × 10²³ particles (Avogadro\'s number). The molar mass on the periodic table tells you how many grams one mole of a substance weighs.' },
        { h: 'Mole ratios from balanced equations', p: 'In 2H₂ + O₂ → 2H₂O, the coefficients say 2 mol of H₂ react with 1 mol of O₂ to form 2 mol of H₂O. Those ratios are the conversion factors that connect any two substances in the reaction.', list: ['2 mol H₂ : 1 mol O₂', '1 mol O₂ : 2 mol H₂O', '2 mol H₂ : 2 mol H₂O'] },
        { h: 'Limiting reagent', p: 'Work out how much product each reactant could make on its own. Whichever reactant produces the smaller amount is limiting; the other is in excess.' },
        { h: 'Exam tip', p: 'Write units on every number and cancel them like fractions — it is almost impossible to set up a stoichiometry problem wrong if the units cancel to what you want.', tip: true }
      ],
      formulas: [
        { name: 'Moles from mass', eq: 'n = m / M', note: 'n in mol, m in g, M in g·mol⁻¹' },
        { name: 'Particles', eq: 'N = n × N<sub>A</sub>', note: 'N<sub>A</sub> = 6.022 × 10²³ mol⁻¹' },
        { name: 'Percent yield', eq: '% yield = (actual / theoretical) × 100', note: 'Usually below 100% in real labs' },
        { name: 'Molarity', eq: 'c = n / V', note: 'c in mol·L⁻¹, V in L' }
      ],
      video: { title: 'Stoichiometry in 4 moves', scenes: [
        { cap: 'Every stoichiometry problem is a bridge built on moles.', big: 'grams → moles → moles → grams' },
        { cap: 'Step 1 — turn grams into moles with the molar mass.', big: 'n = m / M' },
        { cap: 'Step 2 — use the balanced equation as a mole ratio.', big: '2H₂ + O₂ → 2H₂O' },
        { cap: 'Step 3 — convert back to grams of what you want.', big: 'm = n × M' },
        { cap: 'Check: the limiting reagent sets the ceiling.', big: 'smallest product wins' }
      ] },
      sims: ['reactants-products-and-leftovers', 'balancing-chemical-equations', 'concentration'],
      videos: [
        { t: 'Stoichiometry Basic Introduction, Mole to Mole, Grams to Grams', ch: 'The Organic Chemistry Tutor', d: '26:13', r: 4.9 },
        { t: 'Stoichiometry: Crash Course Chemistry', ch: 'CrashCourse', d: '12:46', r: 4.8 },
        { t: 'Limiting Reactant Practice Problems', ch: 'Tyler DeWitt', d: '14:02', r: 4.9 },
        { t: 'Percent Yield Explained Simply', ch: 'Khan Academy', d: '9:31', r: 4.7 }
      ],
      articles: [
        { t: 'Stoichiometry — overview & worked examples', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Stoichiometry', min: 9 },
        { t: 'Limiting reagent', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Limiting_reagent', min: 5 },
        { t: 'Stoichiometry & balancing reactions', src: 'Khan Academy', url: 'https://www.khanacademy.org/science/chemistry', min: 12 }
      ]
    },
    {
      id: 'acid-base', title: 'Acids, Bases & Titration', unit: 'Unit 7 · Reactions', icon: 'flask',
      minutes: 22, level: 'Core', keywords: ['acid', 'base', 'titration', 'ph', 'poh', 'neutralization', 'indicator', 'equivalence', 'buffer', 'acid-base', 'acid base', 'hydronium', 'hydroxide', 'conjugate', 'phenolphthalein'],
      tagline: 'Proton swaps, pH, and the art of the perfect colour change.',
      summary: 'Acids donate protons (H⁺) and bases accept them. A titration adds a solution of known concentration to an unknown until they exactly neutralize — the equivalence point — usually spotted with an indicator colour change.',
      keyPoints: [
        'pH = −log[H₃O⁺]; each pH unit is a 10× change in acidity.',
        'Strong acids/bases ionize completely; weak ones only partially.',
        'At equivalence, moles of acid = moles of base (for 1:1 reactions).',
        'Choose an indicator whose colour change range contains the equivalence pH.'
      ],
      notes: [
        { h: 'Brønsted–Lowry definitions', p: 'An acid is a proton (H⁺) donor and a base is a proton acceptor. When an acid loses a proton it becomes its conjugate base; when a base gains one it becomes its conjugate acid.' },
        { h: 'The pH scale', p: 'pH measures hydronium concentration on a log scale. Neutral water at 25 °C has pH 7. Below 7 is acidic, above 7 is basic. Since pH + pOH = 14, you can always get one from the other.' },
        { h: 'Reading a titration curve', p: 'Plotting pH against volume of titrant gives an S-shaped curve. The steep vertical section contains the equivalence point.', list: ['Strong acid + strong base → equivalence at pH 7', 'Weak acid + strong base → equivalence above 7', 'Strong acid + weak base → equivalence below 7'] },
        { h: 'Lab tip', p: 'Swirl constantly and add titrant drop-by-drop near the end point. A faint pink that lasts 30 seconds (phenolphthalein) is your signal to stop.', tip: true }
      ],
      formulas: [
        { name: 'pH', eq: 'pH = −log[H<sub>3</sub>O<sup>+</sup>]', note: 'Concentration in mol·L⁻¹' },
        { name: 'Water', eq: 'pH + pOH = 14', note: 'At 25 °C (K<sub>w</sub> = 1.0 × 10⁻¹⁴)' },
        { name: 'Titration (1:1)', eq: 'M<sub>a</sub>V<sub>a</sub> = M<sub>b</sub>V<sub>b</sub>', note: 'At the equivalence point' },
        { name: 'Henderson–Hasselbalch', eq: 'pH = pK<sub>a</sub> + log([A<sup>−</sup>]/[HA])', note: 'For buffer solutions' }
      ],
      video: { title: 'Titration, visually', scenes: [
        { cap: 'Acids donate protons. Bases accept them.', big: 'HA + B ⇌ A⁻ + HB⁺' },
        { cap: 'pH tracks how much H₃O⁺ is around — on a log scale.', big: 'pH = −log[H₃O⁺]' },
        { cap: 'Add base drop by drop and watch the pH climb…', big: 'pH 3 → 5 → 7 → 11' },
        { cap: 'At equivalence, moles of acid equal moles of base.', big: 'MₐVₐ = M_bV_b' },
        { cap: 'Pick an indicator that changes colour right there.', big: 'clear → faint pink' }
      ] },
      sims: ['acid-base-solutions', 'ph-scale'],
      videos: [
        { t: 'Acid Base Titration Curves — pH Calculations', ch: 'The Organic Chemistry Tutor', d: '35:20', r: 4.9 },
        { t: 'Acid-Base Reactions in Solution: Crash Course Chemistry', ch: 'CrashCourse', d: '11:18', r: 4.8 },
        { t: 'How to Do a Titration — Lab Technique', ch: 'MIT OpenCourseWare', d: '7:45', r: 4.8 },
        { t: 'Titration Calculations Made Easy', ch: 'Tyler DeWitt', d: '13:56', r: 4.9 }
      ],
      articles: [
        { t: 'Titration — methods, curves and indicators', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Titration', min: 11 },
        { t: 'Acid–base titration', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Acid%E2%80%93base_titration', min: 7 },
        { t: 'pH — definition and measurement', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/PH', min: 10 }
      ]
    },
    {
      id: 'atomic-structure', title: 'Atomic Structure', unit: 'Unit 1 · Foundations', icon: 'atom',
      minutes: 14, level: 'Intro', keywords: ['atomic', 'atomic structure', 'atom', 'proton', 'neutron', 'electron', 'isotope', 'orbital', 'configuration', 'nucleus', 'mass number', 'shell'],
      tagline: 'Protons, neutrons, electrons — and where those electrons live.',
      summary: 'Atoms have a tiny dense nucleus of protons and neutrons, surrounded by electrons arranged in shells and orbitals. The number of protons (atomic number) defines the element; electrons decide how it reacts.',
      keyPoints: ['Atomic number Z = number of protons.', 'Mass number A = protons + neutrons.', 'Isotopes: same Z, different number of neutrons.', 'Electrons fill orbitals in order: 1s 2s 2p 3s 3p 4s 3d…'],
      notes: [
        { h: 'Inside the atom', p: 'Protons (+1) and neutrons (0) sit in the nucleus and make up almost all the mass. Electrons (−1) occupy the space around it. A neutral atom has equal numbers of protons and electrons.' },
        { h: 'Isotopes', p: 'Chlorine-35 and chlorine-37 are both chlorine (17 protons) but have 18 and 20 neutrons respectively. The periodic table mass (35.45) is a weighted average.' },
        { h: 'Electron configuration', p: 'Electrons fill the lowest energy orbitals first (Aufbau), each orbital holds two electrons of opposite spin (Pauli), and they spread out across equal-energy orbitals before pairing (Hund).', list: ['O (8 e⁻): 1s² 2s² 2p⁴', 'Na (11 e⁻): 1s² 2s² 2p⁶ 3s¹'] }
      ],
      formulas: [
        { name: 'Neutrons', eq: 'N = A − Z', note: 'Mass number minus atomic number' },
        { name: 'Average atomic mass', eq: 'M = Σ (mass<sub>i</sub> × abundance<sub>i</sub>)', note: 'Abundance as a fraction' },
        { name: 'Photon energy', eq: 'E = hν = hc / λ', note: 'h = 6.626 × 10⁻³⁴ J·s' }
      ],
      video: { title: 'Build an atom in 60 seconds', scenes: [
        { cap: 'Protons decide which element you are.', big: 'Z = protons' },
        { cap: 'Add neutrons to get the mass number.', big: 'A = Z + N' },
        { cap: 'Electrons fill orbitals from low energy up.', big: '1s² 2s² 2p⁶' }
      ] },
      sims: ['build-an-atom'],
      videos: [
        { t: 'Atomic Structure: Protons, Neutrons, Electrons', ch: 'Khan Academy', d: '10:05', r: 4.8 },
        { t: 'Electron Configuration — Quick Review', ch: 'The Organic Chemistry Tutor', d: '20:41', r: 4.9 }
      ],
      articles: [{ t: 'Atom', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Atom', min: 15 }, { t: 'Electron configuration', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Electron_configuration', min: 12 }]
    },
    {
      id: 'chemical-bonding', title: 'Chemical Bonding', unit: 'Unit 2 · Structure', icon: 'bond',
      minutes: 16, level: 'Core', keywords: ['bonding', 'chemical bonding', 'bond', 'ionic', 'covalent', 'vsepr', 'polar', 'electronegativity', 'lewis', 'shape', 'geometry', 'lone pair', 'dipole', 'molecule'],
      tagline: 'Why atoms stick together — and the shapes they make when they do.',
      summary: 'Atoms bond to reach more stable electron arrangements. Ionic bonds transfer electrons between metals and non-metals; covalent bonds share them. VSEPR theory predicts molecular shape from electron-pair repulsion.',
      keyPoints: ['Large electronegativity difference → ionic; small → covalent.', 'Lewis structures show bonding and lone pairs.', 'VSEPR: electron pairs spread out as far as possible.', 'Polar bonds + asymmetric shape → polar molecule.'],
      notes: [
        { h: 'Ionic vs covalent', p: 'Sodium gives an electron to chlorine to form Na⁺ and Cl⁻, held by electrostatic attraction. In H₂O, oxygen and hydrogen share electron pairs instead.' },
        { h: 'VSEPR shapes', p: 'Count electron domains around the central atom.', list: ['2 domains → linear (180°)', '3 → trigonal planar (120°)', '4 → tetrahedral (109.5°)', '4 with 2 lone pairs → bent (≈104.5°)'] }
      ],
      formulas: [
        { name: 'Bond type rule of thumb', eq: 'ΔEN > 1.7 → ionic', note: '0.4–1.7 polar covalent, < 0.4 non-polar' },
        { name: 'Formal charge', eq: 'FC = V − L − B/2', note: 'Valence, lone, bonding electrons' }
      ],
      video: { title: 'Shapes of molecules', scenes: [
        { cap: 'Electron pairs push each other apart.', big: 'VSEPR' },
        { cap: 'Four pairs make a tetrahedron.', big: 'CH₄ · 109.5°' },
        { cap: 'Lone pairs squeeze the angle.', big: 'H₂O · 104.5°' }
      ] },
      sims: ['molecule-shapes'],
      videos: [{ t: 'VSEPR Theory and Molecular Geometry', ch: 'The Organic Chemistry Tutor', d: '24:10', r: 4.9 }, { t: 'Chemical Bonds: Crash Course Chemistry', ch: 'CrashCourse', d: '9:38', r: 4.8 }],
      articles: [{ t: 'Chemical bond', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Chemical_bond', min: 13 }, { t: 'VSEPR theory', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/VSEPR_theory', min: 10 }]
    },
    {
      id: 'gas-laws', title: 'Gas Laws', unit: 'Unit 4 · States', icon: 'wind',
      minutes: 15, level: 'Core', keywords: ['gas laws', 'gas', 'boyle', 'charles', 'dalton', 'ideal', 'pressure', 'volume', 'temperature', 'kelvin', 'pv', 'pv=nrt', 'stp', 'states of matter'],
      tagline: 'Squeeze it, heat it, count it — PV = nRT ties it all together.',
      summary: 'Gas behaviour is described by four variables: pressure, volume, temperature and amount. The ideal gas law PV = nRT connects them, and Boyle\'s, Charles\'s and Avogadro\'s laws are special cases.',
      keyPoints: ['Always use temperature in kelvin (K = °C + 273.15).', 'Boyle: P₁V₁ = P₂V₂ at constant T.', 'Charles: V₁/T₁ = V₂/T₂ at constant P.', '1 mol of ideal gas at STP occupies 22.4 L.'],
      notes: [
        { h: 'Kinetic molecular theory', p: 'Gas particles move randomly, collide elastically, and have negligible volume. Pressure is the result of countless collisions with container walls.' },
        { h: 'Combined gas law', p: 'When n is constant you can combine Boyle and Charles: P₁V₁/T₁ = P₂V₂/T₂.' }
      ],
      formulas: [
        { name: 'Ideal gas law', eq: 'PV = nRT', note: 'R = 0.08206 L·atm·mol⁻¹·K⁻¹' },
        { name: 'Combined gas law', eq: 'P<sub>1</sub>V<sub>1</sub>/T<sub>1</sub> = P<sub>2</sub>V<sub>2</sub>/T<sub>2</sub>', note: 'Fixed amount of gas' },
        { name: 'Dalton\'s law', eq: 'P<sub>total</sub> = ΣP<sub>i</sub>', note: 'Partial pressures add' }
      ],
      video: { title: 'PV = nRT, felt', scenes: [
        { cap: 'Squeeze a gas and its pressure rises.', big: 'P₁V₁ = P₂V₂' },
        { cap: 'Heat a gas and it expands.', big: 'V ∝ T' },
        { cap: 'One law to rule them all.', big: 'PV = nRT' }
      ] },
      sims: ['gas-properties'],
      videos: [{ t: 'Gas Laws — Formulas and Practice Problems', ch: 'The Organic Chemistry Tutor', d: '29:44', r: 4.9 }, { t: 'Ideal Gas Law: Crash Course Chemistry', ch: 'CrashCourse', d: '10:24', r: 4.8 }],
      articles: [{ t: 'Ideal gas law', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Ideal_gas_law', min: 9 }]
    },
    {
      id: 'thermochemistry', title: 'Thermochemistry', unit: 'Unit 5 · Energy', icon: 'flame',
      minutes: 17, level: 'Core', keywords: ['thermochemistry', 'thermo', 'heat', 'enthalpy', 'hess', 'calorimetry', 'exothermic', 'endothermic', 'energy', 'specific heat', 'electrochemistry', 'electrolysis', 'redox', 'galvanic', 'voltaic', 'electrode', 'oxidation', 'reduction'],
      tagline: 'Where the energy goes when bonds break and form.',
      summary: 'Thermochemistry tracks heat flow in reactions. Exothermic reactions release heat (ΔH < 0); endothermic ones absorb it (ΔH > 0). Calorimetry measures heat, and Hess\'s law lets you add reaction enthalpies like building blocks.',
      keyPoints: ['q = mcΔT for heating or cooling a substance.', 'Exothermic: ΔH negative, surroundings warm up.', 'Hess\'s law: total ΔH is path-independent.', 'Breaking bonds costs energy; forming bonds releases it.'],
      notes: [{ h: 'Calorimetry', p: 'In a coffee-cup calorimeter, the heat released by a reaction is absorbed by the water: q_reaction = −q_water.' }],
      formulas: [
        { name: 'Heat', eq: 'q = mcΔT', note: 'c(water) = 4.18 J·g⁻¹·°C⁻¹' },
        { name: 'Standard enthalpy', eq: 'ΔH° = ΣΔH°<sub>f</sub>(prod) − ΣΔH°<sub>f</sub>(react)', note: 'Hess\'s law in action' }
      ],
      video: { title: 'Heat, in one picture', scenes: [{ cap: 'Heat depends on mass, material, and temperature change.', big: 'q = mcΔT' }, { cap: 'Negative ΔH means energy leaves.', big: 'ΔH < 0 · exothermic' }] },
      sims: ['energy-forms-and-changes', 'states-of-matter'],
      videos: [{ t: 'Calorimetry Problems — Thermochemistry', ch: 'The Organic Chemistry Tutor', d: '27:30', r: 4.8 }],
      articles: [{ t: 'Thermochemistry', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Thermochemistry', min: 8 }]
    },
    {
      id: 'equilibrium', title: 'Chemical Equilibrium', unit: 'Unit 6 · Dynamics', icon: 'refresh',
      minutes: 19, level: 'Advanced', keywords: ['equilibrium', 'kinetics', 'reaction rate', 'rate', 'rates', 'dynamics', 'catalyst', 'activation energy', 'collision', 'le chatelier', 'kc', 'kp', 'reversible', 'reaction quotient', 'ice table'],
      tagline: 'Reactions that never really stop — they just balance out.',
      summary: 'In a reversible reaction, equilibrium is reached when forward and reverse rates are equal. Concentrations stay constant (not equal!). Le Chatelier\'s principle predicts how the system shifts when disturbed.',
      keyPoints: ['Equilibrium is dynamic — both reactions continue.', 'K > 1 favours products; K < 1 favours reactants.', 'Add reactant → shift right; remove product → shift right.', 'Only temperature changes the value of K.'],
      notes: [{ h: 'ICE tables', p: 'Organize Initial, Change and Equilibrium concentrations in a table, then substitute into the K expression.' }],
      formulas: [
        { name: 'Equilibrium constant', eq: 'K<sub>c</sub> = [C]<sup>c</sup>[D]<sup>d</sup> / [A]<sup>a</sup>[B]<sup>b</sup>', note: 'For aA + bB ⇌ cC + dD' },
        { name: 'Reaction quotient', eq: 'Q < K → shifts right', note: 'Q > K → shifts left' }
      ],
      video: { title: 'Le Chatelier\'s balancing act', scenes: [{ cap: 'Forward and reverse rates become equal.', big: 'A + B ⇌ C + D' }, { cap: 'Disturb it, and it pushes back.', big: '+A → shift right' }] },
      sims: ['reversible-reactions', 'concentration', 'acid-base-solutions'],
      videos: [{ t: 'Le Chatelier\'s Principle', ch: 'Khan Academy', d: '11:12', r: 4.8 }],
      articles: [{ t: 'Chemical equilibrium', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Chemical_equilibrium', min: 11 }]
    },
    {
      id: 'organic-basics', title: 'Intro to Organic Chemistry', unit: 'Unit 8 · Carbon', icon: 'leaf',
      minutes: 20, level: 'Advanced', keywords: ['organic', 'orgo', 'alkane', 'alkene', 'alkyne', 'functional group', 'hydroxyl', 'carboxyl', 'hydrocarbon', 'isomer', 'carbon', 'iupac'],
      tagline: 'Carbon\'s endless Lego set: chains, rings, and functional groups.',
      summary: 'Organic chemistry studies carbon compounds. Carbon forms four bonds and links into chains and rings. Functional groups — like –OH, –COOH and C=C — determine how a molecule behaves.',
      keyPoints: ['Alkanes (C–C), alkenes (C=C), alkynes (C≡C).', 'IUPAC names: longest chain + substituents + suffix.', 'Isomers share a formula but differ in structure.', 'Functional groups predict reactivity.'],
      notes: [{ h: 'Naming in 3 steps', p: 'Find the longest carbon chain, number it to give substituents the lowest locants, then add prefixes and the functional-group suffix.', list: ['CH₃CH₂OH → ethanol', 'CH₃COOH → ethanoic acid', 'CH₂=CH₂ → ethene'] }],
      formulas: [
        { name: 'Alkanes', eq: 'C<sub>n</sub>H<sub>2n+2</sub>', note: 'Saturated hydrocarbons' },
        { name: 'Alkenes', eq: 'C<sub>n</sub>H<sub>2n</sub>', note: 'One C=C double bond' }
      ],
      video: { title: 'Carbon\'s superpower', scenes: [{ cap: 'Carbon makes four bonds — always.', big: '—C—' }, { cap: 'Chains and rings, decorated with functional groups.', big: 'R–OH · R–COOH' }] },
      sims: ['molecule-shapes'],
      videos: [{ t: 'Organic Chemistry — Basic Introduction', ch: 'The Organic Chemistry Tutor', d: '31:03', r: 4.9 }, { t: 'Orgo Naming Made Easy', ch: 'Leah4Sci', d: '16:20', r: 4.8 }],
      articles: [{ t: 'Organic chemistry', src: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Organic_chemistry', min: 14 }]
    }
  ];
  topics.forEach((t) => t.videos.forEach((v) => (v.url = yt(v.t + ' ' + v.ch))));

  const sims = [
    { id: 'balancing-chemical-equations', title: 'Balancing Chemical Equations', topic: 'stoichiometry', glyph: '⇌', mins: 15, keywords: ['stoichiometry', 'stoich', 'balancing', 'equations', 'mole ratio', 'conservation'], desc: 'Balance real reactions by adjusting coefficients and watch the scales tip.' },
    { id: 'reactants-products-and-leftovers', title: 'Reactants, Products & Leftovers', topic: 'stoichiometry', glyph: '2:1', mins: 20, keywords: ['stoichiometry', 'stoich', 'limiting reagent', 'excess', 'yield', 'moles'], desc: 'Make sandwiches, then molecules — discover limiting reagents by doing.' },
    { id: 'acid-base-solutions', title: 'Acid–Base Solutions', topic: 'acid-base', glyph: 'pH', mins: 20, keywords: ['titration', 'acid-base', 'acid base', 'acid', 'base', 'ph', 'neutralization', 'strong acid', 'weak acid', 'conductivity', 'indicator', 'equilibrium'], desc: 'Compare strong vs weak acids, pH, neutralization, and titration behavior with a virtual pH meter, paper, and conductivity.' },
    { id: 'ph-scale', title: 'pH Scale', topic: 'acid-base', glyph: '7.0', mins: 12, keywords: ['ph', 'acid', 'base', 'acid-base', 'titration', 'neutralization', 'dilution', 'hydronium', 'hydroxide'], desc: 'Test coffee, soap, and stomach acid. Dilute and see pH change live.' },
    { id: 'build-an-atom', title: 'Build an Atom', topic: 'atomic-structure', glyph: 'Z', mins: 15, keywords: ['atomic-structure', 'atom', 'proton', 'neutron', 'electron', 'isotope', 'ion', 'nucleus'], desc: 'Drag protons, neutrons and electrons to build any element and ion.' },
    { id: 'molecule-shapes', title: 'Molecule Shapes', topic: 'chemical-bonding', glyph: '109°', mins: 15, keywords: ['chemical-bonding', 'bonding', 'bond', 'vsepr', 'molecule', 'geometry', 'lone pair', 'organic'], desc: 'Add bonds and lone pairs in 3D and watch VSEPR geometry snap into place.' },
    { id: 'gas-properties', title: 'Gas Properties', topic: 'gas-laws', glyph: 'PV', mins: 20, keywords: ['gas-laws', 'gas', 'boyle', 'charles', 'pressure', 'volume', 'temperature', 'ideal gas', 'kinetics'], desc: 'Pump gas into a box, heat it, shrink it — and measure everything.' },
    { id: 'concentration', title: 'Concentration', topic: 'stoichiometry', glyph: 'M', mins: 12, keywords: ['stoichiometry', 'molarity', 'concentration', 'solution', 'dilution', 'equilibrium', 'titration'], desc: 'Add solute, evaporate water, and see molarity change with a concentration meter.' },
    { id: 'states-of-matter', title: 'States of Matter', topic: 'gas-laws', glyph: 'K', mins: 15, keywords: ['gas-laws', 'thermochemistry', 'states', 'phase change', 'solid', 'liquid', 'gas', 'temperature', 'heat', 'electrochemistry'], desc: 'Heat and cool atoms and molecules to watch phase changes at the particle level.' }
  ];
  sims.forEach((s) => (s.url = 'https://phet.colorado.edu/sims/html/' + s.id + '/latest/' + s.id + '_all.html'));

  const labVideos = [
    { t: 'Elephant Toothpaste — catalytic decomposition of H₂O₂', ch: 'Royal Society of Chemistry', d: '3:12', icon: 'beaker' },
    { t: 'Acid–Base Titration with Phenolphthalein', ch: 'MIT OpenCourseWare', d: '7:45', icon: 'droplet' },
    { t: 'Flame Tests for Metal Ions', ch: 'Royal Institution', d: '4:08', icon: 'flame' },
    { t: 'Iodine Clock Reaction', ch: 'NileRed', d: '6:31', icon: 'clock' },
    { t: 'Alkali Metals in Water', ch: 'Periodic Videos', d: '5:54', icon: 'bolt' },
    { t: 'Electrolysis of Water', ch: 'Khan Academy', d: '4:40', icon: 'flask' }
  ];
  labVideos.forEach((v) => (v.url = yt(v.t + ' ' + v.ch)));

  const questions = [
    { id: 'q1', topic: 'stoichiometry', diff: 1, keywords: ['stoichiometry', 'mole', 'molar mass'], q: 'How many moles are in 36.0 g of water (H₂O, M = 18.0 g·mol⁻¹)?', opts: ['0.500 mol', '2.00 mol', '18.0 mol', '648 mol'], a: 1,
      steps: ['Use the mole bridge: n = m / M.', 'Substitute: n = 36.0 g ÷ 18.0 g·mol⁻¹.', 'Grams cancel, leaving n = 2.00 mol.'] },
    { id: 'q2', topic: 'stoichiometry', diff: 2, keywords: ['stoichiometry', 'limiting reagent', 'mole ratio'], q: 'For 2H₂ + O₂ → 2H₂O, you mix 4.0 mol H₂ with 1.5 mol O₂. Which is the limiting reagent?', opts: ['H₂', 'O₂', 'H₂O', 'Neither — exact ratio'], a: 1,
      steps: ['The ratio needed is 2 mol H₂ : 1 mol O₂.', '4.0 mol H₂ would need 4.0 ÷ 2 = 2.0 mol O₂.', 'Only 1.5 mol O₂ is present, so O₂ runs out first → limiting.'] },
    { id: 'q3', topic: 'stoichiometry', diff: 1, keywords: ['stoichiometry', 'percent yield', 'yield'], q: 'A reaction has a theoretical yield of 50.0 g but you collect 42.5 g. What is the percent yield?', opts: ['17.6%', '85.0%', '92.5%', '117.6%'], a: 1,
      steps: ['% yield = (actual ÷ theoretical) × 100.', '= (42.5 ÷ 50.0) × 100.', '= 0.850 × 100 = 85.0%.'] },
    { id: 'q4', topic: 'stoichiometry', diff: 3, keywords: ['stoichiometry', 'mole ratio', 'mass'], q: 'Propane burns: C₃H₈ + 5O₂ → 3CO₂ + 4H₂O. What mass of CO₂ forms from 1.00 mol C₃H₈? (M(CO₂) = 44.0 g·mol⁻¹)', opts: ['44.0 g', '88.0 g', '132 g', '176 g'], a: 2,
      steps: ['Mole ratio C₃H₈ : CO₂ = 1 : 3.', '1.00 mol C₃H₈ → 3.00 mol CO₂.', 'm = n × M = 3.00 × 44.0 = 132 g.'] },
    { id: 'q5', topic: 'acid-base', diff: 1, keywords: ['acid-base', 'acid', 'ph', 'titration'], q: 'What is the pH of 0.010 M HCl (a strong acid)?', opts: ['1.00', '2.00', '12.00', '0.010'], a: 1,
      steps: ['HCl ionizes completely, so [H₃O⁺] = 0.010 M = 1.0 × 10⁻² M.', 'pH = −log(1.0 × 10⁻²).', 'pH = 2.00.'] },
    { id: 'q6', topic: 'acid-base', diff: 2, keywords: ['acid-base', 'acid', 'base', 'titration', 'neutralization', 'ph'], q: '25.0 mL of 0.100 M NaOH is exactly neutralized by 0.125 M HCl in a titration. What volume of HCl was used?', opts: ['15.6 mL', '20.0 mL', '25.0 mL', '31.3 mL'], a: 1,
      steps: ['Moles NaOH = 0.100 mol·L⁻¹ × 0.0250 L = 2.50 × 10⁻³ mol.', 'HCl + NaOH react 1 : 1, so moles HCl = 2.50 × 10⁻³ mol.', 'V = n ÷ c = 2.50 × 10⁻³ ÷ 0.125 = 0.0200 L = 20.0 mL.'] },
    { id: 'q7', topic: 'acid-base', diff: 2, keywords: ['acid-base', 'acid', 'base', 'titration', 'equivalence', 'ph'], q: 'At the equivalence point of a weak acid titrated with a strong base, the pH is:', opts: ['Exactly 7', 'Below 7', 'Above 7', 'Equal to the pKₐ'], a: 2,
      steps: ['At equivalence, all the weak acid HA has become its conjugate base A⁻.', 'A⁻ reacts with water: A⁻ + H₂O ⇌ HA + OH⁻.', 'The OH⁻ produced makes the solution basic → pH > 7.'] },
    { id: 'q8', topic: 'acid-base', diff: 3, keywords: ['acid-base', 'acid', 'base', 'titration', 'indicator', 'ph', 'neutralization'], q: 'Which indicator is the best choice for a strong acid–strong base titration (equivalence pH ≈ 7)?', opts: ['Methyl orange (3.1–4.4)', 'Bromothymol blue (6.0–7.6)', 'Alizarin yellow (10.1–12.0)', 'Thymol blue (1.2–2.8)'], a: 1,
      steps: ['The equivalence point is at pH ≈ 7.', 'The indicator\'s colour change range should include that pH.', 'Bromothymol blue changes between 6.0 and 7.6 → best match.'] },
    { id: 'q9', topic: 'gas-laws', diff: 1, keywords: ['gas-laws', 'boyle', 'pressure', 'volume'], q: 'A gas at 2.00 atm occupies 3.00 L. At constant temperature it is compressed to 1.50 L. New pressure?', opts: ['1.00 atm', '3.00 atm', '4.00 atm', '6.00 atm'], a: 2,
      steps: ['Constant T → Boyle\'s law: P₁V₁ = P₂V₂.', 'P₂ = P₁V₁ ÷ V₂ = (2.00 × 3.00) ÷ 1.50.', 'P₂ = 4.00 atm — half the volume, double the pressure.'] },
    { id: 'q10', topic: 'gas-laws', diff: 2, keywords: ['gas-laws', 'ideal gas', 'stp'], q: 'How many moles of an ideal gas occupy 22.4 L at STP (0 °C, 1 atm)?', opts: ['0.500 mol', '1.00 mol', '2.24 mol', '22.4 mol'], a: 1,
      steps: ['n = PV ÷ RT.', 'n = (1.00 × 22.4) ÷ (0.08206 × 273.15).', 'n ≈ 1.00 mol — the classic molar volume at STP.'] },
    { id: 'q11', topic: 'atomic-structure', diff: 1, keywords: ['atomic-structure', 'neutron', 'isotope'], q: 'How many neutrons are in chlorine-37 (Z = 17)?', opts: ['17', '20', '37', '54'], a: 1,
      steps: ['Neutrons N = A − Z.', 'N = 37 − 17.', 'N = 20 neutrons.'] },
    { id: 'q12', topic: 'atomic-structure', diff: 2, keywords: ['atomic-structure', 'electron', 'configuration'], q: 'What is the ground-state electron configuration of oxygen (8 electrons)?', opts: ['1s² 2s² 2p⁴', '1s² 2s⁴ 2p²', '1s² 2p⁶', '1s² 2s² 2p⁶'], a: 0,
      steps: ['Fill lowest energy first: 1s holds 2 → 6 left.', '2s holds 2 → 4 left.', 'The remaining 4 go into 2p → 1s² 2s² 2p⁴.'] },
    { id: 'q13', topic: 'chemical-bonding', diff: 1, keywords: ['chemical-bonding', 'bonding', 'vsepr', 'shape'], q: 'What is the molecular geometry of methane, CH₄?', opts: ['Linear', 'Trigonal planar', 'Tetrahedral', 'Bent'], a: 2,
      steps: ['Carbon has 4 bonding pairs and no lone pairs.', '4 electron domains spread out as far as possible.', 'That gives a tetrahedral shape with 109.5° angles.'] },
    { id: 'q14', topic: 'chemical-bonding', diff: 2, keywords: ['chemical-bonding', 'bonding', 'polar', 'electronegativity'], q: 'Which bond is the most polar?', opts: ['C–H', 'N–H', 'O–H', 'H–F'], a: 3,
      steps: ['Polarity grows with electronegativity difference (ΔEN).', 'F is the most electronegative element (4.0) vs H (2.1).', 'ΔEN(H–F) = 1.9 — the largest of the options.'] },
    { id: 'q15', topic: 'thermochemistry', diff: 2, keywords: ['thermochemistry', 'heat', 'calorimetry', 'electrochemistry'], q: 'How much heat is needed to warm 100 g of water by 10.0 °C? (c = 4.18 J·g⁻¹·°C⁻¹)', opts: ['41.8 J', '418 J', '4180 J', '41 800 J'], a: 2,
      steps: ['q = mcΔT.', 'q = 100 g × 4.18 J·g⁻¹·°C⁻¹ × 10.0 °C.', 'q = 4180 J (4.18 kJ).'] },
    { id: 'q16', topic: 'equilibrium', diff: 2, keywords: ['equilibrium', 'kinetics', 'le chatelier'], q: 'For A + B ⇌ C, extra A is added to a system at equilibrium. The system will:', opts: ['Shift left', 'Shift right', 'Not change', 'Change the value of K'], a: 1,
      steps: ['Le Chatelier: a system counteracts any disturbance.', 'Adding A increases reactant concentration (Q < K).', 'The forward reaction speeds up → shift right toward C. K is unchanged.'] },
    { id: 'q17', topic: 'organic-basics', diff: 1, diagram: 'alkane-formula', keywords: ['organic', 'alkane', 'hydrocarbon'], q: 'What is the molecular formula of butane, a four-carbon straight-chain alkane?', opts: ['C₄H₈', 'C₄H₁₀', 'C₄H₆', 'C₃H₈'], a: 1,
      steps: ['Alkanes are saturated hydrocarbons with general formula CₙH₂ₙ₊₂.', 'For butane (but- = 4 carbons), set n = 4.', 'H = 2(4) + 2 = 10 → C₄H₁₀.'] },
    { id: 'q18', topic: 'organic-basics', diff: 2, diagram: 'functional-groups', keywords: ['organic', 'functional group', 'carboxyl', 'acid'], q: 'Which functional group characterizes a carboxylic acid such as ethanoic acid (CH₃COOH)?', opts: ['Hydroxyl (–OH)', 'Carbonyl ketone (C=O)', 'Carboxyl (–COOH)', 'Alkene (C=C)'], a: 2,
      steps: ['A hydroxyl (–OH) on a saturated carbon forms an alcohol (e.g., ethanol).', 'Carboxylic acids combine C=O and –OH on the same terminal carbon: –COOH.', 'CH₃COOH contains the carboxyl (–COOH) group, which donates H⁺ as a weak acid.'] },
    { id: 'q19', topic: 'organic-basics', diff: 2, diagram: 'iupac-numbering', keywords: ['organic', 'iupac', 'alkane'], q: 'What is the correct IUPAC name for CH₃–CH(CH₃)–CH₂–CH₃?', opts: ['1-methylbutane', '2-methylbutane', '3-methylbutane', 'Pentane'], a: 1,
      steps: ['Find the longest continuous carbon chain: 4 carbons → butane.', 'Number from the end closer to the methyl (–CH₃) branch to give the lowest locant (2, not 3).', 'Combine locant, substituent, and parent chain → 2-methylbutane.'] },
    { id: 'q20', topic: 'organic-basics', diff: 3, diagram: 'structural-isomers', keywords: ['organic', 'isomer', 'functional group'], q: 'Ethanol (CH₃CH₂OH) and dimethyl ether (CH₃OCH₃) both have the formula C₂H₆O. They are best classified as:', opts: ['Isotopes', 'Allotropes', 'Structural isomers', 'Resonance structures'], a: 2,
      steps: ['Both molecules share the exact molecular formula C₂H₆O.', 'Ethanol has an O–H alcohol group; dimethyl ether has a C–O–C ether linkage.', 'Molecules with the same formula but different atom connectivity are structural isomers.'] }
  ];

  const people = [
    { n: 'Aisha K.', c: '#14C2A3' }, { n: 'Marco P.', c: '#F2A93B' }, { n: 'Lin Wei', c: '#7C9CFF' },
    { n: 'Sofía R.', c: '#FF7A90' }, { n: 'Kwame A.', c: '#B07CFF' }, { n: 'Priya S.', c: '#34D399' },
    { n: 'Jonas M.', c: '#60A5FA' }, { n: 'Hana T.', c: '#F472B6' }, { n: 'Diego L.', c: '#FBBF24' },
    { n: 'Noor F.', c: '#2DD4BF' }, { n: 'Ethan B.', c: '#A3E635' }, { n: 'Yuki N.', c: '#FB923C' }
  ];

  const statuses = ['Grinding Organic Chem', 'Stoich problem set 4', 'Titration lab report', 'Flashcards: ions', 'Reviewing gas laws', 'AP Chem FRQs', 'Balancing equations', 'Mock exam prep', 'Reading Ch. 7', 'On break', 'Electron configs', 'Le Chatelier drills'];

  const rooms = [
    { id: 'orgo-grind', name: 'Organic Chem Grind', icon: 'leaf', desc: 'Mechanisms, naming, and moral support. Camera-free.', tag: 'Organic', members: [0, 2, 4, 5, 7, 9, 11], cycle: 50, brk: 10, vibe: 'Lofi beats',
      qa: [
        { who: 2, t: 'Why does Markovnikov\'s rule put the H on the carbon with more H\'s already?', ago: '6m', votes: 4, answers: [{ who: 5, t: 'It\'s about carbocation stability — the H adds so the positive charge ends up on the more substituted carbon (more stable).', ago: '4m' }] },
        { who: 7, t: 'Is there an easy trick for IUPAC numbering when there\'s a double bond AND a substituent?', ago: '12m', votes: 2, answers: [] }
      ] },
    { id: 'stoich-sprint', name: 'Stoich Speedrun', icon: 'scale', desc: '25/5 sprints on mole problems. Post your toughest one.', tag: 'Stoichiometry', members: [1, 3, 6, 8, 10], cycle: 25, brk: 5, vibe: 'Rain',
      qa: [
        { who: 3, t: 'When finding limiting reagent, should I compare moles of reactants directly?', ago: '3m', votes: 6, answers: [{ who: 1, t: 'Not directly — divide each by its coefficient first (or calculate product from each). Smallest wins.', ago: '1m' }] }
      ] },
    { id: 'night-library', name: 'Late-Night Library', icon: 'moon', desc: 'Quiet focus for night owls. Status tags only, no chat during focus.', tag: 'Any topic', members: [0, 1, 2, 3, 6, 8, 9, 10, 11], cycle: 45, brk: 15, vibe: 'Brown noise', qa: [] },
    { id: 'ap-exam', name: 'AP / A-Level Exam Prep', icon: 'target', desc: 'Past papers, FRQs and timed practice. Exam in 3 weeks!', tag: 'Exam prep', members: [4, 5, 7, 2], cycle: 30, brk: 5, vibe: 'Silence',
      qa: [{ who: 4, t: 'Anyone have a good way to remember strong acids?', ago: '20m', votes: 9, answers: [{ who: 7, t: '"So I Brought No Clean Clothes" → H₂SO₄, HI, HBr, HNO₃, HCl, HClO₄ (+ HClO₃).', ago: '18m' }, { who: 2, t: 'Saving this forever.', ago: '15m' }] }] }
  ];

  const elements = [
    ['Na', 'Sodium'], ['Fe', 'Iron'], ['K', 'Potassium'], ['Au', 'Gold'], ['Ag', 'Silver'], ['Hg', 'Mercury'],
    ['Pb', 'Lead'], ['Sn', 'Tin'], ['Cu', 'Copper'], ['W', 'Tungsten'], ['Sb', 'Antimony'], ['Cl', 'Chlorine']
  ];

  return { topics, sims, labVideos, questions, people, statuses, rooms, elements, yt };
})();
