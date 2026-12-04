/* Shared Chemistry & Virtual Study Groups Data + Studio Switcher Kit
   Used across all 16 prototypes in /prototypes/ (classic script, file:// safe). */
(function () {
  var STYLES = [
    {
      id: '01', file: '01-duolingo-ceramic.html', name: 'Elevated Duolingo Ceramic',
      category: 'playful', lineage: 'Gamified Tactile Craft',
      tagline: 'Pure white ceramic cards, 3D-lip buttons, joyful skill path.',
      palette: ['#FFFFFF', '#F7F8FA', '#2B303A', '#1CB0F6', '#58CC02'],
      fonts: 'Fredoka + Nunito',
      layoutNote: 'Fixed left icon rail · Winding S-curve skill path · Glossy ceramic quiz & study pills'
    },
    {
      id: '02', file: '02-nintendo-plaza.html', name: 'Nintendo Cozy Plaza',
      category: 'playful', lineage: 'Switch / Wii Porcelain UI',
      tagline: 'Crisp porcelain floating tiles, sky glow, coral & aqua focus states.',
      palette: ['#F2F4F8', '#FFFFFF', '#262B36', '#00B8D9', '#FF5252'],
      fonts: 'Plus Jakarta Sans',
      layoutNote: 'Horizontal game-card shelf · Top user status header · Floating bottom channel dock'
    },
    {
      id: '03', file: '03-hobonichi-stationery.html', name: 'Hobonichi Techo Planner',
      category: 'craft', lineage: 'Japanese Stationery & Fountain Ink',
      tagline: '3.7mm Tomoe River cream graph grid, charcoal ink, vermilion stamp.',
      palette: ['#FAF6EB', '#FFFDF7', '#2D2A26', '#D14B3A', '#5C8A62'],
      fonts: 'Noto Serif + DM Mono',
      layoutNote: 'Open two-page planner spread · Right-edge physical index tabs · Ruled Q&A margin'
    },
    {
      id: '04', file: '04-ghibli-storybook.html', name: 'Sunlit Ghibli Storybook',
      category: 'atmospheric', lineage: 'Watercolor & Picture Book',
      tagline: 'Warm sunlit linen, painterly sage & terracotta washes, cozy margin Pip.',
      palette: ['#F6F0E4', '#FFFBF2', '#332C26', '#D46B48', '#528265'],
      fonts: 'Fraunces + Nunito',
      layoutNote: 'Asymmetric illustrated folio · Wavy SVG chapter dividers · Storybook reading margin'
    },
    {
      id: '05', file: '05-swiss-vignelli.html', name: 'Swiss Vignelli Print',
      category: 'editorial', lineage: 'International Typographic Style',
      tagline: 'Warm museum newsprint, stark black ink, single vermilion red.',
      palette: ['#F5F3EE', '#F5F3EE', '#111111', '#E03C28', '#111111'],
      fonts: 'Space Grotesk + JetBrains Mono',
      layoutNote: 'Strict 12-col typographic grid · Giant tabular index numerals · Zero rounded boxes'
    },
    {
      id: '06', file: '06-risograph-zine.html', name: 'Indie Risograph Zine',
      category: 'print', lineage: 'Two-Ink Overprint Zine',
      tagline: 'Recycled stock, cobalt blue + fluorescent coral duotone offset layers.',
      palette: ['#F4EFE4', '#FCF9F2', '#172347', '#1B4DFF', '#FF5A36'],
      fonts: 'Syne + Work Sans',
      layoutNote: 'Overprint duotone plates · Halftone dot headers · Angled zine stamp navigation'
    },
    {
      id: '07', file: '07-teenage-hardware.html', name: 'Braun / Teenage Instrument',
      category: 'craft', lineage: 'Industrial Synth & Dieter Rams',
      tagline: 'Anodized light aluminum chassis, recessed LCDs, signal-orange keys.',
      palette: ['#E7E9ED', '#F5F6F8', '#1B1E23', '#FF5500', '#18A96B'],
      fonts: 'IBM Plex Mono + Inter',
      layoutNote: 'Segmented hardware faceplate · Dark green/amber LCD wells · Circular hardware dials'
    },
    {
      id: '08', file: '08-classic-aqua-craft.html', name: 'Warm Tactile Aqua Craft',
      category: 'craft', lineage: 'Classic Mac Linen & Gloss',
      tagline: 'Brushed pearl top chrome, recessed search capsule, physical folder tabs.',
      palette: ['#EDEAE4', '#FFFFFF', '#222831', '#007AFF', '#34C759'],
      fonts: 'Inter + JetBrains Mono',
      layoutNote: 'Desktop folder tab strip · Unified titlebar search pill · Tactile beveled buttons'
    },
    {
      id: '09', file: '09-lofi-cafe-desk.html', name: 'Cozy Lo-Fi Kraft Desk',
      category: 'atmospheric', lineage: 'Espresso & Kraft Paper Desk',
      tagline: 'Warm latte parchment, kraft note cards, sticky-note Study Group tags.',
      palette: ['#F2E9DB', '#FAF4EA', '#2B2118', '#B85D3B', '#5F7D58'],
      fonts: 'Lora + DM Sans',
      layoutNote: 'Desk-blotter workspace · Pinned kraft index cards · Handwritten-style sticky Q&A notes'
    },
    {
      id: '10', file: '10-botanical-atlas.html', name: 'Botanical Herbarium Atlas',
      category: 'print', lineage: 'Oxford Naturalist Plates',
      tagline: 'Aged ivory plates, deep botanical pine green, antique ochre gold.',
      palette: ['#F7F3E8', '#FCF9F0', '#1B3025', '#1C5D43', '#B88326'],
      fonts: 'Newsreader + JetBrains Mono',
      layoutNote: 'Double engraved rule frame · Botanical specimen numbering · Classical left sidebar'
    },
    {
      id: '11', file: '11-korean-studygram.html', name: 'Korean Mildliner Studygram',
      category: 'editorial', lineage: 'Airy Stationery & Pastel Ink',
      tagline: 'Snow-white breathing room with soft butter, mint & peach highlighter strokes.',
      palette: ['#FFFFFF', '#FBFBFD', '#242933', '#3AA68D', '#F5B841'],
      fonts: 'Plus Jakarta Sans + Noto Sans',
      layoutNote: 'Centered ultra-airy canvas · Marker-highlighted titles · Soft pill check-in roster'
    },
    {
      id: '12', file: '12-playdate-pocket.html', name: 'Playdate Pocket Quest',
      category: 'playful', lineage: 'Handheld Retro Cartridge',
      tagline: 'Cream handheld screen, stepped ink corners, Mario red & coin gold.',
      palette: ['#F3EED9', '#FFFDF5', '#1E1B18', '#E0443E', '#E3A71B'],
      fonts: 'Silkscreen + Inter',
      layoutNote: 'Stepped pixel bezel chrome · Overworld RPG quest trail · Study-party tavern board'
    },
    {
      id: '13', file: '13-soft-clay-3d.html', name: 'Soft 3D Claymorphism',
      category: 'playful', lineage: 'Tactile Toy Studio Sculpture',
      tagline: 'Sculpted inflated 3D clay tiles, studio daylight, butter/mint/coral tokens.',
      palette: ['#EAF0F7', '#F9FBFF', '#242C3D', '#FF6B5B', '#2BB89A'],
      fonts: 'Fredoka + Plus Jakarta Sans',
      layoutNote: 'Floating sculpted clay islands · Soft inner bevels · Squishy 3D reaction pills'
    },
    {
      id: '14', file: '14-green-chalkboard.html', name: 'Warm Classroom Chalkboard',
      category: 'atmospheric', lineage: 'Lecture Slate & Oak Trim',
      tagline: 'Deep green slate framed in warm oak with powdery white/butter/rose chalk.',
      palette: ['#1E332B', '#243D33', '#F4F1E6', '#F4CA64', '#E5989B'],
      fonts: 'Caveat + Plus Jakarta Sans',
      layoutNote: 'Oak wood slate frame · Bottom chalk-ledge tab tray · Handwritten chalk callouts'
    },
    {
      id: '15', file: '15-bauhaus-workshop.html', name: 'Bauhaus Primary Workshop',
      category: 'print', lineage: '1926 Dessau Constructivism',
      tagline: 'Warm cream field divided by bold black rules and pure primary geometry.',
      palette: ['#F4EFE4', '#FFFFFF', '#141414', '#1652E5', '#E53928'],
      fonts: 'Outfit + JetBrains Mono',
      layoutNote: 'Intersecting structural rules · Circle/triangle/square module icons · Primary color blocks'
    },
    {
      id: '16', file: '16-editorial-paper.html', name: 'Minimal Paper & Ink',
      category: 'editorial', lineage: 'Are.na / New Yorker Typographic',
      tagline: 'Pure bright paper, whisper-thin hairlines, refined serif + serene search.',
      palette: ['#FCFCFA', '#FFFFFF', '#18181B', '#2563EB', '#18181B'],
      fonts: 'Instrument Serif + Inter',
      layoutNote: 'Google-pure centered search canvas · Quiet horizontal text tabs · Zero card chrome'
    }
  ];

  var TOPICS = [
    {
      id: 'atomic-structure', num: '01', title: 'Atomic Structure & Orbitals', unit: 'Foundations',
      status: 'done', progress: 100, xp: 120, formula: 'E_n = -13.6 eV / n^2',
      summary: 'Protons define the element; valence electron configuration governs every bond and periodic trend.',
      keywords: ['atom', 'electron', 'orbital', 'periodic', 'shells', 'proton']
    },
    {
      id: 'chemical-bonding', num: '02', title: 'Chemical Bonding & VSEPR', unit: 'Structure',
      status: 'done', progress: 100, xp: 140, formula: 'EN_diff > 1.7 -> Ionic | < 1.7 -> Covalent',
      summary: 'Valence electron pairs repel into 3D molecular shapes — tetrahedral, trigonal planar, or bent.',
      keywords: ['bonding', 'vsepr', 'covalent', 'ionic', 'lewis', 'polarity', 'shape']
    },
    {
      id: 'stoichiometry', num: '03', title: 'Stoichiometry & Mole Ratios', unit: 'Quantities',
      status: 'done', progress: 100, xp: 160, formula: 'n = m / M  |  n1 / nu1 = n2 / nu2',
      summary: 'Convert mass to moles, apply balanced coefficients, find the limiting reagent, then convert back.',
      keywords: ['stoichiometry', 'mole', 'molar mass', 'limiting reagent', 'yield', 'balanced']
    },
    {
      id: 'gas-laws', num: '04', title: 'Ideal Gases & Kinetic Theory', unit: 'States',
      status: 'done', progress: 100, xp: 130, formula: 'PV = nRT  (R = 0.08206 L*atm/mol*K)',
      summary: 'Pressure arises from molecular collisions with container walls; temperature tracks mean kinetic energy.',
      keywords: ['gas', 'pressure', 'boyle', 'charles', 'ideal gas', 'volume', 'kelvin']
    },
    {
      id: 'acid-base', num: '05', title: 'Acids, Bases & Titration', unit: 'Reactions',
      status: 'active', progress: 65, xp: 95, formula: 'pH = -log[H3O+]  |  C1*V1 = C2*V2',
      summary: 'Track proton transfer and strong/weak equivalence points with live burette neutralization curves.',
      keywords: ['titration', 'acid', 'base', 'ph', 'neutralization', 'burette', 'equivalence', 'buffer']
    },
    {
      id: 'equilibrium', num: '06', title: 'Equilibrium & Le Chatelier', unit: 'Dynamics',
      status: 'active', progress: 30, xp: 45, formula: 'Kc = [C]^c [D]^d / ([A]^a [B]^b)',
      summary: 'Dynamic equilibrium balances forward and reverse rates; stressing concentrations shifts K_c recovery.',
      keywords: ['equilibrium', 'le chatelier', 'kc', 'reversible', 'rate', 'kinetics']
    },
    {
      id: 'thermochemistry', num: '07', title: 'Enthalpy & Electrochemistry', unit: 'Energy',
      status: 'locked', progress: 0, xp: 0, formula: 'q = m*c*dT  |  dG = dH - T*dS',
      summary: 'Measure heat exchange in calorimeters and electron flow across spontaneous redox cells.',
      keywords: ['thermochemistry', 'enthalpy', 'entropy', 'redox', 'electrochemistry', 'calorimetry']
    },
    {
      id: 'organic-foundations', num: '08', title: 'Organic Functional Groups', unit: 'Synthesis',
      status: 'locked', progress: 0, xp: 0, formula: 'R-OH | R-COOH | R-CHO | R-NH2',
      summary: 'Recognize electrophiles, nucleophiles, and reaction mechanisms across carbon frameworks.',
      keywords: ['organic', 'alkane', 'alkene', 'alcohol', 'carboxylic', 'mechanism', 'functional']
    }
  ];

  var SEARCH_INDEX = [
    {
      id: 'n-acid-base', type: 'notes', title: 'Acids, Bases & Titration Monograph',
      subtitle: 'Classroom · Unit 05 · 18 min read', meta: 'C1V1 = C2V2 · Equivalence point pH',
      snippet: 'Interactive burette titration of 25.0 mL of 0.10 M HCl with 0.10 M NaOH, indicator selection, and Henderson-Hasselbalch buffers.',
      tags: ['titration', 'acid', 'base', 'ph', 'burette', 'neutralization', 'buffer']
    },
    {
      id: 'n-stoich', type: 'notes', title: 'Stoichiometry & Limiting Reagents',
      subtitle: 'Classroom · Unit 03 · 16 min read', meta: 'n = m / M · Percent yield',
      snippet: 'Step-by-step mole bridge converting grams of reactants to limiting reagent moles and theoretical product mass.',
      tags: ['stoichiometry', 'mole', 'limiting', 'yield', 'equation', 'mass']
    },
    {
      id: 'n-organic', type: 'notes', title: 'Organic Functional Groups & Mechanisms',
      subtitle: 'Classroom · Unit 08 · 22 min read', meta: 'Nucleophilic substitution & alcohols',
      snippet: 'Classify alkanes, alkenes, alcohols, carbonyls, and amines by polarity and reactive electron sites.',
      tags: ['organic', 'alkene', 'alcohol', 'functional', 'mechanism', 'carbonyl']
    },
    {
      id: 'n-bonding', type: 'notes', title: 'Chemical Bonding & VSEPR Geometry',
      subtitle: 'Classroom · Unit 02 · 15 min read', meta: '109.5 deg tetrahedral · Dipole moments',
      snippet: 'Predict ionic vs. covalent bonds and electron-domain angles using Lewis structures and lone-pair repulsion.',
      tags: ['bonding', 'vsepr', 'covalent', 'ionic', 'lewis', 'shape', 'molecular']
    },
    {
      id: 'l-acid-base', type: 'labs', title: 'PhET Simulation: Acid-Base Solutions & Titration',
      subtitle: 'Virtual Lab · Interactive App + 3-Step Bench', meta: 'Strong vs. weak dissociation · Conductivity probe',
      snippet: 'Measure pH meter readings, dip litmus strips, and test electrical conductivity across weak and strong acid dilutions.',
      tags: ['titration', 'acid', 'base', 'ph', 'lab', 'phet', 'conductivity']
    },
    {
      id: 'l-reactants', type: 'labs', title: 'PhET Simulation: Reactants, Products & Leftovers',
      subtitle: 'Virtual Lab · Stoichiometry Sandwich & Molecule Bench', meta: 'Limiting reagent visual balance',
      snippet: 'Visualize leftover reactant molecules after balancing combustion, ammonia synthesis, and water formation.',
      tags: ['stoichiometry', 'mole', 'limiting', 'reactants', 'lab', 'phet']
    },
    {
      id: 'l-shapes', type: 'labs', title: 'PhET Simulation: Molecule Shapes (3D VSEPR)',
      subtitle: 'Virtual Lab · Single/Double Bonds & Lone Pairs', meta: 'Real vs. model bond angles',
      snippet: 'Rotate real 3D molecules and observe how lone pairs compress ideal bond angles.',
      tags: ['bonding', 'vsepr', 'shape', 'geometry', 'lab', 'phet']
    },
    {
      id: 'q-titration', type: 'quizzes', title: 'Titration Curve & pH Calculation Drill (5 Qs)',
      subtitle: 'Quiz Arena · Adaptive Practice', meta: 'Includes worked calculations & pip hints',
      snippet: 'Master equivalence-point volumes, half-equivalence pKa shortcuts, and phenolphthalein vs. methyl orange choice.',
      tags: ['titration', 'ph', 'acid', 'base', 'quiz', 'equivalence']
    },
    {
      id: 'q-stoich', type: 'quizzes', title: 'Mole Bridge & Limiting Reagent Sprint (5 Qs)',
      subtitle: 'Quiz Arena · Core Exam Prep', meta: 'Grams <-> Moles <-> Molecules',
      snippet: 'Fast drills on empirical formulas, gas stoichiometry, and excess reactant calculations.',
      tags: ['stoichiometry', 'mole', 'limiting', 'quiz', 'yield']
    },
    {
      id: 'c-titration', type: 'clips', title: '2-Min Lab Bench: Reading a Meniscus & Faint Pink Endpoint',
      subtitle: 'Curated Demo · Cached Offline Guide', meta: 'Stopcock control & overshooting fix',
      snippet: 'Why a 30-second swirling pink tint beats magenta dark pink — zero-wait rinse and half-drop technique.',
      tags: ['titration', 'burette', 'endpoint', 'phenolphthalein', 'lab', 'clip']
    },
    {
      id: 'c-equil', type: 'clips', title: 'Visual Walkthrough: Le Chatelier Color Shift (NO2 / N2O4)',
      subtitle: 'Curated Demo · Temperature Perturbation', meta: 'Endothermic vs. exothermic direction',
      snippet: 'Ice-bath vs. warm-bath tubes showing how temperature alters Kc and equilibrium color intensity.',
      tags: ['equilibrium', 'kc', 'le chatelier', 'clip', 'kinetics']
    }
  ];

  var KNOWLEDGE_CARDS = {
    titration: {
      title: 'Acid-Base Titration (Neutralization)',
      formula: 'n(H+) = n(OH-)   ->   Ma * Va = Mb * Vb',
      summary: 'Gradually add standard titrant from a burette into an analyte flask until the stoichiometric equivalence point is reached. For 25.0 mL of 0.10 M HCl + 0.10 M NaOH, equivalence occurs cleanly at V = 25.0 mL (pH = 7.00).',
      unitId: 'acid-base'
    },
    stoichiometry: {
      title: 'Stoichiometry & Limiting Reagent',
      formula: 'Moles = Mass (g) / Molar Mass (g/mol)',
      summary: 'Compare actual mole ratios against balanced coefficients. The reactant producing the fewest moles of product runs out first and dictates theoretical yield.',
      unitId: 'stoichiometry'
    },
    organic: {
      title: 'Organic Functional Groups',
      formula: 'Hydroxyl (-OH) · Carbonyl (C=O) · Carboxyl (-COOH) · Amino (-NH2)',
      summary: 'Carbon skeleton reactivity concentrates at heteroatom functional groups where bond dipoles create electrophilic or nucleophilic centers.',
      unitId: 'organic-foundations'
    },
    bonding: {
      title: 'Chemical Bonding & VSEPR',
      formula: 'Steric Number = Bonded Atoms + Lone Pairs',
      summary: 'Electron regions space out symmetrically around a central atom; lone pairs repel harder than bonding pairs, compressing bond angles.',
      unitId: 'chemical-bonding'
    },
    equilibrium: {
      title: 'Dynamic Chemical Equilibrium',
      formula: 'Kc = [Products]^coeff / [Reactants]^coeff',
      summary: 'Equilibrium occurs when forward and reverse reaction rates match so macroscopic concentrations stay constant without reaction stopping.',
      unitId: 'equilibrium'
    }
  };

  var STUDY_GROUPS = [
    {
      id: 'organic-grind',
      name: 'Organic Chem & Mechanisms Hall',
      topic: 'Unit 08 · Functional Groups & SN1/SN2',
      online: 14,
      cycleFocus: 50,
      cycleBreak: 10,
      roomStatus: 'Deep Focus · 50/10 Sprint',
      members: [
        { name: 'Maya Chen', initials: 'MC', status: 'Grinding Organic Chem', state: 'focus', color: '#2F6FED' },
        { name: 'Arjun Patel', initials: 'AP', status: 'Drawing SN2 arrows', state: 'focus', color: '#16A34A' },
        { name: 'Sora Takahashi', initials: 'ST', status: 'Memorizing carbonyl IR peaks', state: 'focus', color: '#D97706' },
        { name: 'Liam O\'Connor', initials: 'LO', status: 'Checking Q&A board', state: 'helper', color: '#7C3AED' }
      ],
      qa: [
        {
          id: 'qa1', author: 'Maya Chen', tag: 'Grinding Organic Chem', time: '4m ago',
          text: 'Why do tertiary haloalkanes prefer SN1 over SN2 even in polar aprotic solvents?',
          replies: [
            { author: 'Liam O\'Connor', text: 'Steric hindrance blocks backside attack, while three alkyl groups stabilize the carbocation intermediate.' }
          ]
        },
        {
          id: 'qa2', author: 'Arjun Patel', tag: 'Drawing SN2 arrows', time: '11m ago',
          text: 'Quick tip: protic solvents solvate F- heavily, making I- the stronger nucleophile in water.',
          replies: []
        }
      ]
    },
    {
      id: 'titration-prep',
      name: 'Titration & Acid-Base Bench',
      topic: 'Unit 05 · Buffers & Weak Acid Curves',
      online: 9,
      cycleFocus: 25,
      cycleBreak: 5,
      roomStatus: 'Active Q&A · 25/5 Classic',
      members: [
        { name: 'Elena Novak', initials: 'EN', status: 'Titration Lab Prep', state: 'focus', color: '#0D9488' },
        { name: 'Noah Brooks', initials: 'NB', status: 'Henderson-Hasselbalch drills', state: 'focus', color: '#E11D48' },
        { name: 'Priya Nair', initials: 'PN', status: 'Checking pKa table', state: 'helper', color: '#2563EB' }
      ],
      qa: [
        {
          id: 'qa3', author: 'Elena Novak', tag: 'Titration Lab Prep', time: '2m ago',
          text: 'At the equivalence point of CH3COOH + NaOH, is the solution pH equal to 7 or slightly basic?',
          replies: [
            { author: 'Priya Nair', text: 'Slightly basic (around 8.7) because conjugate base CH3COO- hydrolyzes water to produce OH-!' }
          ]
        }
      ]
    },
    {
      id: 'past-paper-sprint',
      name: 'Silent Past-Paper Library',
      topic: 'Mixed Timed Review · Zero Chatter',
      online: 23,
      cycleFocus: 50,
      cycleBreak: 10,
      roomStatus: 'Silent Sprint · 50m Block',
      members: [
        { name: 'Hana Kim', initials: 'HK', status: 'Past Paper 2 Timed', state: 'focus', color: '#0F766E' },
        { name: 'Mateo Silva', initials: 'MS', status: 'Thermochemistry MCQ', state: 'focus', color: '#B45309' },
        { name: 'Zoe Laurent', initials: 'ZL', status: 'Reviewing mistakes', state: 'focus', color: '#4338CA' }
      ],
      qa: [
        {
          id: 'qa4', author: 'Hana Kim', tag: 'Past Paper 2 Timed', time: '18m ago',
          text: 'Quiet check-in: dropping 2x50m sets before dinner. Good luck everyone!',
          replies: []
        }
      ]
    },
    {
      id: 'stoich-helpdesk',
      name: 'Stoichiometry & Mole Helpdesk',
      topic: 'Unit 03 · Mass-Mole-Volume Walkthroughs',
      online: 7,
      cycleFocus: 25,
      cycleBreak: 5,
      roomStatus: 'Open Help · Drop-in Q&A',
      members: [
        { name: 'Samira Hassan', initials: 'SH', status: 'Limiting reagent practice', state: 'focus', color: '#0284C7' },
        { name: 'Ben Turner', initials: 'BT', status: 'Answering Q&A questions', state: 'helper', color: '#15803D' }
      ],
      qa: [
        {
          id: 'qa5', author: 'Samira Hassan', tag: 'Limiting reagent practice', time: '6m ago',
          text: 'If 4.0 g H2 reacts with 32.0 g O2 in 2H2 + O2 -> 2H2O, which reactant is in excess?',
          replies: [
            { author: 'Ben Turner', text: 'n(H2)=2.0 mol and n(O2)=1.0 mol — ratio is exact 2:1, so neither is left over (both finish simultaneously)!' }
          ]
        }
      ]
    }
  ];

  var QUIZ_QUESTIONS = [
    {
      id: 'q1',
      topic: 'Acids & Titration',
      prompt: '25.0 mL of 0.100 M HCl is titrated with 0.100 M NaOH. What volume of NaOH reaches the equivalence point, and what is the pH there?',
      formula: 'HCl(aq) + NaOH(aq) -> NaCl(aq) + H2O(l)',
      options: [
        '12.5 mL, pH = 4.50',
        '25.0 mL, pH = 7.00',
        '25.0 mL, pH = 8.72',
        '50.0 mL, pH = 7.00'
      ],
      correct: 1,
      explain: 'Equimolar strong acid and strong base neutralize at equal volumes (25.0 mL). Neither Na+ nor Cl- hydrolyzes water, so pH = 7.00 at 25 C.'
    },
    {
      id: 'q2',
      topic: 'Stoichiometry',
      prompt: 'In N2 + 3H2 -> 2NH3, if 2.0 mol of N2 react with 3.0 mol of H2, how many moles of NH3 can form?',
      formula: 'Limiting check: compare mol / coefficient',
      options: [
        '1.0 mol NH3 (N2 limits)',
        '2.0 mol NH3 (H2 limits)',
        '3.0 mol NH3 (H2 limits)',
        '4.0 mol NH3 (N2 limits)'
      ],
      correct: 1,
      explain: 'H2 needs 3 mol per 1 mol N2: 3.0 mol H2 / 3 = 1.0 reaction unit, whereas 2.0 mol N2 / 1 = 2.0 units. H2 runs out first, producing 2.0 mol NH3.'
    },
    {
      id: 'q3',
      topic: 'Chemical Bonding',
      prompt: 'Ammonia (NH3) has 3 bonding pairs and 1 lone pair around nitrogen. What molecular geometry and approximate bond angle result?',
      formula: 'Steric number = 4 -> lone pair > bond pair repulsion',
      options: [
        'Trigonal planar, 120 deg',
        'Tetrahedral, 109.5 deg',
        'Trigonal pyramidal, ~107 deg',
        'Bent, 104.5 deg'
      ],
      correct: 2,
      explain: 'Four electron domains arrange tetrahedrally, while the 1 lone pair leaves a trigonal pyramidal atom shape and compresses H-N-H to ~107 deg.'
    }
  ];

  var LAB_SIM = {
    id: 'acid-base-solutions',
    title: 'PhET Bench: Acid-Base Solutions & Titration',
    url: 'https://phet.colorado.edu/sims/html/acid-base-solutions/latest/acid-base-solutions_en.html',
    objective: 'Compare hydronium concentration, pH meter readout, and bulb brightness between strong and weak acids at equal 0.010 M molarity.',
    checklist: [
      { id: 'c1', text: 'Select Strong Acid at 0.010 M and dip the pH meter (expect pH 2.00).' },
      { id: 'c2', text: 'Switch to Weak Acid at the same 0.010 M molarity and compare the pH rise.' },
      { id: 'c3', text: 'Test the conductivity bulb — observe why complete ionization glows brighter.' }
    ]
  };

  function calcTitrationPH(volMl) {
    var v = Math.max(0, Math.min(50, Number(volMl) || 0));
    var va = 25.0, ma = 0.10, mb = 0.10;
    var nH = va * ma;
    var nOH = v * mb;
    var totalV = va + v;
    var ph;
    if (Math.abs(nH - nOH) < 0.015) {
      ph = 7.00;
    } else if (nH > nOH) {
      var concH = (nH - nOH) / totalV;
      ph = -Math.log10(Math.max(1e-7, concH));
    } else {
      var concOH = (nOH - nH) / totalV;
      ph = 14 + Math.log10(Math.max(1e-7, concOH));
    }
    ph = Math.max(0.5, Math.min(13.5, ph));
    var stage = ph < 6.5 ? 'Acidic (excess H+)' : (ph <= 7.5 ? 'Equivalence Point!' : 'Basic (excess OH-)');
    var colorHex = ph < 7.0 ? '#E8F4FA' : (ph < 8.4 ? '#FBD5E5' : '#EE5A9A');
    var indicator = ph < 7.0 ? 'Colorless' : (ph < 8.4 ? 'Faint Pink Endpoint' : 'Magenta Overshoot');
    return { vol: v, ph: ph.toFixed(2), phNum: ph, stage: stage, colorHex: colorHex, indicator: indicator };
  }

  function search(rawQuery) {
    var q = String(rawQuery || '').trim().toLowerCase();
    if (!q) {
      return {
        query: '',
        knowledge: KNOWLEDGE_CARDS.titration,
        results: SEARCH_INDEX.slice()
      };
    }
    var terms = q.split(/\s+/).filter(Boolean);
    var results = SEARCH_INDEX.filter(function (item) {
      var hay = (item.title + ' ' + item.subtitle + ' ' + item.snippet + ' ' + item.tags.join(' ')).toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) !== -1; });
    });
    if (!results.length) {
      results = SEARCH_INDEX.filter(function (item) {
        var hay = (item.title + ' ' + item.snippet + ' ' + item.tags.join(' ')).toLowerCase();
        return terms.some(function (t) { return hay.indexOf(t) !== -1; });
      });
    }
    var knowledge = null;
    Object.keys(KNOWLEDGE_CARDS).forEach(function (k) {
      if (!knowledge && (q.indexOf(k) !== -1 || k.indexOf(q) !== -1)) knowledge = KNOWLEDGE_CARDS[k];
    });
    if (!knowledge && (q.indexOf('ph') !== -1 || q.indexOf('acid') !== -1 || q.indexOf('base') !== -1)) {
      knowledge = KNOWLEDGE_CARDS.titration;
    } else if (!knowledge && (q.indexOf('mole') !== -1 || q.indexOf('limit') !== -1)) {
      knowledge = KNOWLEDGE_CARDS.stoichiometry;
    } else if (!knowledge && (q.indexOf('vsepr') !== -1 || q.indexOf('covalent') !== -1)) {
      knowledge = KNOWLEDGE_CARDS.bonding;
    }
    return { query: rawQuery, knowledge: knowledge, results: results };
  }

  /* ---- Pip Goggled Lab-Owl SVG (adaptable across all 16 styles, zero emojis) ---- */
  function pipSvg(optOrSize, accentArg, inkArg) {
    var o = typeof optOrSize === 'object' && optOrSize !== null ? optOrSize : {
      size: optOrSize || 54,
      accent: accentArg || '#1CB0F6',
      ink: inkArg || '#1E2430'
    };
    var size = o.size || 54;
    var accent = o.accent || '#1CB0F6';
    var ink = o.ink || '#1E2430';
    var body = o.body || '#FCFBF7';
    var trim = o.trim || '#F2A93B';
    var mood = o.mood || 'idle';
    var wingAnim = mood === 'cheer' ? 'transform="rotate(-18 20 44)"' : '';
    var wingAnimR = mood === 'cheer' ? 'transform="rotate(18 60 44)"' : '';
    var sparkle = mood === 'cheer'
      ? '<polygon points="40,3 42,8 47,10 42,12 40,17 38,12 33,10 38,8" fill="' + trim + '" stroke="' + ink + '" stroke-width="1.4"/>'
      : '';
    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Pip the goggled lab owl">' +
      sparkle +
      '<ellipse cx="40" cy="48" rx="22" ry="24" fill="' + body + '" stroke="' + ink + '" stroke-width="2.6"/>' +
      '<path d="M22 25 L16 14 L29 20 Z" fill="' + accent + '" stroke="' + ink + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M58 25 L64 14 L51 20 Z" fill="' + accent + '" stroke="' + ink + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<ellipse cx="40" cy="54" rx="13" ry="14" fill="#EFE8D8" stroke="' + ink + '" stroke-width="2"/>' +
      '<path d="M18 40 C10 46 11 58 20 60" fill="' + accent + '" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round" ' + wingAnim + '/>' +
      '<path d="M62 40 C70 46 69 58 60 60" fill="' + accent + '" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round" ' + wingAnimR + '/>' +
      '<rect x="19" y="29" width="42" height="6" rx="3" fill="' + ink + '"/>' +
      '<circle cx="30" cy="34" r="9.5" fill="' + accent + '" stroke="' + ink + '" stroke-width="2.5"/>' +
      '<circle cx="50" cy="34" r="9.5" fill="' + accent + '" stroke="' + ink + '" stroke-width="2.5"/>' +
      '<circle cx="30" cy="34" r="6.2" fill="#FFFFFF" stroke="' + ink + '" stroke-width="1.8"/>' +
      '<circle cx="50" cy="34" r="6.2" fill="#FFFFFF" stroke="' + ink + '" stroke-width="1.8"/>' +
      '<circle cx="31" cy="34" r="2.7" fill="' + ink + '"/>' +
      '<circle cx="51" cy="34" r="2.7" fill="' + ink + '"/>' +
      '<circle cx="32.2" cy="32.5" r="1" fill="#FFFFFF"/>' +
      '<circle cx="52.2" cy="32.5" r="1" fill="#FFFFFF"/>' +
      '<polygon points="40,39 36,44 44,44" fill="' + trim + '" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M31 71 L28 76 M31 71 L33 76 M49 71 L47 76 M49 71 L52 76" stroke="' + trim + '" stroke-width="2.5" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  /* ---- Floating Studio Switcher Bar & Favorites Storage ---- */
  var FAV_KEY = 'tll.proto.favs.v1';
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
    var idx = list.indexOf(id);
    if (idx === -1) list.push(id);
    else list.splice(idx, 1);
    saveFavs(list);
    return idx === -1;
  }

  function getInitialTab(fallback) {
    try {
      var m = location.search.match(/[?&]tab=([a-z]+)/i);
      if (m && /^(search|path|groups|quiz|lab)$/i.test(m[1])) return m[1].toLowerCase();
    } catch (e) {}
    return fallback || 'search';
  }

  function mountBar(currentId) {
    if (typeof document === 'undefined') return;
    var run = function () {
      if (document.getElementById('protoStudioBar')) return;
      var idx = STYLES.findIndex(function (s) { return s.id === currentId; });
      if (idx === -1) idx = 0;
      var cur = STYLES[idx];
      var prev = STYLES[(idx - 1 + STYLES.length) % STYLES.length];
      var next = STYLES[(idx + 1) % STYLES.length];
      var qMatch = location.search.match(/[?&]tab=([a-z]+)/i);
      var tabQ = qMatch ? ('?tab=' + encodeURIComponent(qMatch[1])) : '';

      var wrap = document.createElement('div');
      wrap.id = 'protoStudioBar';
      wrap.setAttribute('style', [
        'position:fixed', 'left:14px', 'bottom:14px', 'z-index:99999',
        'display:flex', 'align-items:center', 'gap:6px',
        'padding:6px 10px', 'border-radius:999px',
        'background:rgba(20,23,31,0.92)', 'color:#F8FAFC',
        'border:1px solid rgba(255,255,255,0.18)',
        'box-shadow:0 8px 24px rgba(0,0,0,0.22)',
        'font:600 12px/1.2 system-ui,-apple-system,Segoe UI,sans-serif'
      ].join(';'));

      var linkStyle = 'color:#F8FAFC;text-decoration:none;padding:5px 8px;border-radius:999px;background:rgba(255,255,255,0.1);display:inline-flex;align-items:center;gap:4px;';
      var btnStyle = 'cursor:pointer;border:0;color:#F8FAFC;padding:5px 9px;border-radius:999px;background:rgba(255,255,255,0.1);font:600 12px/1 system-ui,sans-serif;';

      wrap.innerHTML =
        '<a href="' + prev.file + tabQ + '" style="' + linkStyle + '" title="Prev prototype (Alt+Left)">&#8592;</a>' +
        '<span style="padding:0 4px;white-space:nowrap;">' + cur.id + '/16 · ' + cur.name + '</span>' +
        '<button type="button" id="psFavBtn" style="' + btnStyle + '"></button>' +
        '<a href="index.html" style="' + linkStyle + '">All 16</a>' +
        '<a href="' + next.file + tabQ + '" style="' + linkStyle + '" title="Next prototype (Alt+Right)">&#8594;</a>';

      document.body.appendChild(wrap);
      var favBtn = document.getElementById('psFavBtn');
      var paintFav = function () {
        var on = isFav(cur.id);
        favBtn.textContent = on ? 'Saved ★' : 'Save ☆';
        favBtn.style.background = on ? '#F59E0B' : 'rgba(255,255,255,0.12)';
        favBtn.style.color = on ? '#111827' : '#F8FAFC';
      };
      paintFav();
      favBtn.addEventListener('click', function () {
        toggleFav(cur.id);
        paintFav();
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

  window.ProtoData = {
    STYLES: STYLES,
    TOPICS: TOPICS,
    SEARCH_INDEX: SEARCH_INDEX,
    STUDY_GROUPS: STUDY_GROUPS,
    QUIZ_QUESTIONS: QUIZ_QUESTIONS,
    LAB_SIM: LAB_SIM,
    search: search,
    calcTitrationPH: calcTitrationPH
  };

  window.ProtoKit = {
    pipSvg: pipSvg,
    mountBar: mountBar,
    getInitialTab: getInitialTab,
    getFavs: getFavs,
    toggleFav: toggleFav,
    isFav: isFav
  };
})();
