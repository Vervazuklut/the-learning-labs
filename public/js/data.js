/* SAMPLE CONTENT. Replace these arrays with real data; the screens only read from here. */
/* Everything a student sees is keyed by level. ME.level is one of these keys. */
const LEVELS = {
  lower: { name: 'Middle School', tag: 'MS', hint: 'Grades 6–8' },
  igcse: { name: 'High School', tag: 'HS', hint: 'Grades 9–10' },
  alevel: { name: 'AP / Honors', tag: 'AP', hint: 'Grades 11–12' }
};
const sheet = (t, s, when, art, done) => ({ t, s, when, art, done });
const SHEETS = {
  lower: [sheet('Neutralizing an acid', 'Chemistry', 'Yesterday', 'flask', 60), sheet('Speed and distance', 'Physics', 'Tuesday', 'arc', 100), sheet('Plant and animal cells', 'Biology', 'Monday', 'cell', 100), sheet('Simple circuits', 'Physics', 'Last week', 'bulb', 35)],
  igcse: [sheet('Acid-base titration', 'Chemistry', 'Yesterday', 'flask', 60), sheet('Forces and motion', 'Physics', 'Tuesday', 'arc', 100), sheet('How cells divide', 'Biology', 'Monday', 'cell', 100), sheet('Current and resistance', 'Physics', 'Last week', 'bulb', 35)],
  alevel: [sheet('Titration curves', 'Chemistry', 'Yesterday', 'flask', 60), sheet('Projectile motion', 'Physics', 'Tuesday', 'arc', 100), sheet('Stages of mitosis', 'Biology', 'Monday', 'cell', 100), sheet('EMF and internal resistance', 'Physics', 'Last week', 'bulb', 35)]
};
const QUIZZES = {
  lower: [['Solids, liquids, gases', 'Chemistry', 9, 10], ['Balanced forces', 'Physics', 6, 10], ['Food chains', 'Biology', 8, 8], ['Acids and bases', 'Chemistry', 7, 12]],
  igcse: [['Moles and molar mass', 'Chemistry', 13, 15], ['Torque and levers', 'Physics', 6, 10], ['Enzymes', 'Biology', 8, 8], ['Naming alkanes', 'Chemistry', 7, 12]],
  alevel: [['Enthalpy cycles', 'Chemistry', 17, 20], ['Circular motion', 'Physics', 9, 15], ['Protein synthesis', 'Biology', 12, 12], ['Naming isomers', 'Chemistry', 7, 12]]
};
const PICKS = {
  lower: ['Neutralizing an acid', 'Food chains', 'Why the sky is blue', 'Magnets'],
  igcse: ['Titration', 'How cells divide', 'Electrolysis', 'Forces and motion'],
  alevel: ['Titration curves', 'Buffer solutions', 'Circular motion', 'Protein synthesis']
};
/* One sample lesson, written three ways. {bench} is where the burette sits on a phone.
   Questions: `opts` + `ok` is multiple choice; `scheme` is a written answer marked against its points. */
const inks = rows => `<ul class="inks">${rows.map(r => `<li><i style="--a:${r[2]};--b:${r[3]}"></i><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ul>`;
const LESSONS = {
  lower: {
    title: 'Neutralising an acid', about: 'Chemistry. About 3 minutes to read, then 5 marks of questions.', ink: 'universal', curve: false, dp: 1,
    html: `<h2>Acids and alkalis cancel out</h2>
      <p>Lemon juice is an acid. Soapy water is an alkali. Mix the right amounts of an acid and an alkali and you get something that is neither. We say it is <strong>neutral</strong>.</p>
      <p>The reaction is called <strong>neutralisation</strong>. It makes a salt and water.</p>
      <p class="sum">acid + alkali → salt + water</p>
      <h2>Find the green spot</h2>
      <p>The flask has acid in it, with a few drops of <strong>universal indicator</strong>. The indicator changes colour to show the pH. Drip in the alkali and try to stop exactly on green.</p>{bench}
      <p>It's harder than it looks. A tiny bit too much alkali and you shoot straight past.</p>
      <h2>What the colours mean</h2>
      ${inks([['Acid', 'below pH 7', '#e9564f', '#f5a04c'], ['Neutral', 'pH 7', '#6cc46a', '#6cc46a'], ['Alkali', 'above pH 7', '#4f86d9', '#8a5cc0']])}
      <h2>Where you've seen it before</h2>
      <p>Toothpaste is slightly alkaline, so it neutralises the acid that bacteria make on your teeth. Farmers spread lime on soil that has become too acidic.</p>`,
    qs: [
      { q: 'State the pH of a neutral solution.', marks: 1, opts: ['pH 1', 'pH 5', 'pH 7', 'pH 14'], ok: 2, why: 'Below 7 is acidic. Above 7 is alkaline.' },
      { q: 'Alkali is added slowly to an acid containing universal indicator. Describe the colour changes until the solution is neutral.', marks: 2, scheme: ['Starts red (or orange)', 'Turns green when it is neutral'] },
      { q: 'Indigestion can be caused by too much acid in the stomach. Explain how an indigestion tablet helps.', marks: 2, scheme: ['The tablet contains a base (or alkali)', 'It neutralises some of the acid'] }
    ]
  },
  igcse: {
    title: 'Acid and alkali titration', about: 'Chemistry. About 5 minutes to read, then 5 marks of questions.', ink: 'thymol', curve: false, dp: 2,
    html: `<h2>Finding out how strong the acid is</h2>
      <p>You have some acid and don't know its concentration. So you add an alkali you <em>do</em> know, a little at a time, until the acid is exactly neutralised. The volume you needed tells you the answer. That's a <strong>titration</strong>.</p>
      <p class="sum">H<sup>+</sup> + OH<sup>−</sup> → H<sub>2</sub>O</p>
      <h2>Doing it properly</h2>
      <ol><li>Use a <strong>pipette</strong> to put 25.0 cm<sup>3</sup> of acid in a conical flask.</li><li>Add a few drops of indicator.</li><li>Fill a <strong>burette</strong> with the alkali and write down the first reading.</li><li>Add alkali while you swirl. Go drop by drop near the end.</li><li>Stop when the colour just changes. This is the <strong>end point</strong>.</li><li>Repeat until your results are close together.</li></ol>
      <p>Turn the tap and find the end point.</p>{bench}
      <h2>Pick an indicator with a clear change</h2>
      ${inks([['Methyl orange', 'red to yellow', '#ee5a52', '#ffd24f'], ['Thymolphthalein', 'colourless to blue', '#f6f3fa', '#4f7fe0']])}
      <p>Don't use universal indicator here. It changes gradually through lots of colours, so there's no sharp end point.</p>
      <h2>Now do the calculation</h2>
      <p>25.0 cm<sup>3</sup> of hydrochloric acid needed 25.0 cm<sup>3</sup> of 0.100 mol/dm<sup>3</sup> sodium hydroxide. Change cm<sup>3</sup> to dm<sup>3</sup> first by dividing by 1000.</p>
      <p class="sum">moles of NaOH = 0.0250 × 0.100 = 0.00250</p>
      <p>They react one to one, so there were 0.00250 moles of acid too.</p>
      <p class="sum">0.00250 ÷ 0.0250 = 0.100 mol/dm<sup>3</sup></p>`,
    qs: [
      { q: 'State the colour of methyl orange in acid.', marks: 1, opts: ['Red', 'Yellow', 'Blue', 'Colourless'], ok: 0, why: 'Red in acid, yellow in alkali, and orange right at the end point.' },
      { q: '25.0 cm<sup>3</sup> of 0.100 mol/dm<sup>3</sup> NaOH is neutralised by 20.0 cm<sup>3</sup> of HCl. Calculate the concentration of the HCl.', marks: 3, scheme: ['Moles of NaOH = 0.0250 × 0.100 = 0.00250', 'Ratio is 1 : 1, so moles of HCl = 0.00250', '0.00250 ÷ 0.0200 = 0.125 mol/dm<sup>3</sup>'] },
      { q: 'Suggest why a pipette is used to measure the acid, not a measuring cylinder.', marks: 1, scheme: ['A pipette is more accurate'] }
    ]
  },
  alevel: {
    title: 'Titration curves', about: 'Chemistry. About 6 minutes to read, then 6 marks of questions.', ink: 'phenol', curve: true, dp: 2,
    html: `<h2>Nothing happens, then everything happens</h2>
      <p>This flask holds 25.0 cm<sup>3</sup> of 0.100 mol dm<sup>−3</sup> HCl. You're adding NaOH of the same concentration. For the first 20 cm<sup>3</sup> the pH only rises by about 1, because pH is a log scale.</p>
      <p>Close to 25 cm<sup>3</sup> the acid runs out. Two drops take the pH from about 4 to about 10.</p>{bench}
      <p>The middle of that vertical section is the <strong>equivalence point</strong>, where the moles of H<sup>+</sup> and OH<sup>−</sup> added are equal. The <strong>end point</strong> is where the indicator changes. You choose the indicator so the two match.</p>
      <h2>The indicator has to change on the cliff</h2>
      ${inks([['Methyl orange', 'pH 3.1 to 4.4', '#ee5a52', '#ffd24f'], ['Bromothymol blue', 'pH 6.0 to 7.6', '#f3d85a', '#4f86d9'], ['Phenolphthalein', 'pH 8.2 to 10.0', '#f6f3fa', '#ee6fa8']])}
      <p>For a strong acid with a strong base, all three work. The vertical section covers every range.</p>
      <h2>A weak acid moves the cliff</h2>
      <p>With ethanoic acid the curve starts higher, the vertical section is shorter, and the equivalence point is above pH 7. Ethanoate ions react with water and leave some OH<sup>−</sup> behind:</p>
      <p class="sum">CH<sub>3</sub>COO<sup>−</sup> + H<sub>2</sub>O ⇌ CH<sub>3</sub>COOH + OH<sup>−</sup></p>
      <p>Phenolphthalein still changes on the vertical section. Methyl orange changes far too early.</p>
      <h2>Finding pH before equivalence</h2>
      <p>After 24.00 cm<sup>3</sup> of NaOH, 0.000100 mol of H<sup>+</sup> is left in 49.0 cm<sup>3</sup>.</p>
      <p class="sum">[H<sup>+</sup>] = 0.000100 ÷ 0.0490 = 0.00204</p>
      <p class="sum">pH = −log(0.00204) = 2.69</p>`,
    qs: [
      { q: 'Which indicator is suitable for titrating ethanoic acid with sodium hydroxide?', marks: 1, opts: ['Methyl orange', 'Phenolphthalein', 'Either one', 'Neither one'], ok: 1, why: 'Its range, 8.2 to 10.0, falls on the vertical section. Methyl orange changes too early.' },
      { q: 'Explain why the equivalence point of that titration is above pH 7.', marks: 2, scheme: ['Ethanoate is the conjugate base of a weak acid', 'It reacts with water to produce OH<sup>−</sup> ions'] },
      { q: '20.0 cm<sup>3</sup> of 0.100 mol dm<sup>−3</sup> NaOH is added to 25.0 cm<sup>3</sup> of 0.100 mol dm<sup>−3</sup> HCl. Calculate the pH.', marks: 3, scheme: ['H<sup>+</sup> left = 0.00250 − 0.00200 = 0.00050 mol', '[H<sup>+</sup>] = 0.00050 ÷ 0.0450 = 0.0111 mol dm<sup>−3</sup>', 'pH = −log(0.0111) = 1.95'] }
    ]
  }
};
const SIMS = [
  { id: 'acid-base-solutions', name: 'Acid-base solutions', cat: 'Acids and pH', desc: 'Strong and weak acids side by side, down to the ions.', steps: ['Dip the pH probe in a strong acid', 'Swap it for a weak one', 'Say why the bulb got dimmer'] },
  { id: 'ph-scale', name: 'pH scale', cat: 'Acids and pH', desc: 'Test coffee, soap and spit, then water them down.', steps: ['Measure three liquids', 'Add water to each', 'Find one that crosses pH 7'] },
  { id: 'molecule-shapes', name: 'Molecule shapes', cat: 'Atoms and bonds', desc: 'Add bonds and lone pairs and watch the angles shift.', steps: ['Build a four-bond molecule', 'Trade a bond for a lone pair', 'Write down the new angle'] },
  { id: 'build-an-atom', name: 'Build an atom', cat: 'Atoms and bonds', desc: 'Protons, neutrons, electrons. See what holds together.', steps: ['Make a stable carbon', 'Turn it into an ion', 'Make an isotope of it'] },
  { id: 'build-a-molecule', name: 'Build a molecule', cat: 'Atoms and bonds', desc: 'Snap atoms together until they make something real.', steps: ['Make water', 'Make carbon dioxide', 'Make one nobody asked for'] },
  { id: 'balancing-chemical-equations', name: 'Balancing equations', cat: 'Reactions', desc: 'Same atoms in, same atoms out. Level the scales.', steps: ['Balance ammonia', 'Balance burning methane', 'Beat the first game level'] },
  { id: 'reactants-products-and-leftovers', name: 'Leftovers', cat: 'Reactions', desc: 'Make sandwiches, then reactions. Something always runs out.', steps: ['Run out of bread', 'Run out of hydrogen', 'Predict the leftovers first'] },
  { id: 'concentration', name: 'Concentration', cat: 'Reactions', desc: 'Shake in powder, add water, let it dry out. The sim writes mol/L, which is the same as mol/dm³.', steps: ['Make a 1 mol/dm³ solution', 'Halve it with water', 'Keep going until it saturates'] },
  { id: 'gas-properties', name: 'Gas properties', cat: 'Gases and heat', desc: 'Pump particles into a box, then heat it or squash it.', steps: ['Pump in 100 particles', 'Halve the box', 'Note what the pressure did'] },
  { id: 'states-of-matter-basics', name: 'States of matter', cat: 'Gases and heat', desc: 'Melt, freeze and boil neon, argon, oxygen and water.', steps: ['Freeze water', 'Warm it until it melts', 'Compare it with argon'] }
];
/* size: 1 slim, 2 medium, 3 thick. kind: book or article. General shows everything. */
/* lv is my estimate of where each book fits a UK course: lower, igcse, alevel, or uni (first-year university). Have a teacher check it. */
const BOOKS = [
  { t: 'Physics', lv: 'igcse', by: 'OpenStax', s: 'Physics', topic: 'Forces', size: 3 },
  { t: 'College Physics 2e', lv: 'alevel', by: 'OpenStax', s: 'Physics', topic: 'Forces', size: 3 }, { t: 'University Physics, Volume 1', lv: 'uni', by: 'OpenStax', s: 'Physics', topic: 'Forces', size: 3 },
  { t: 'University Physics, Volume 2', lv: 'uni', by: 'OpenStax', s: 'Physics', topic: 'Electricity', size: 3 }, { t: 'Relativity', lv: 'alevel', by: 'Albert Einstein, Project Gutenberg', s: 'Physics', topic: 'Space and time', size: 1 },
  { t: 'Opticks', lv: 'uni', by: 'Isaac Newton, Project Gutenberg', s: 'Physics', topic: 'Light', size: 2 },
  { t: 'Chemistry 2e', lv: 'uni', by: 'OpenStax', s: 'Chemistry', topic: 'Titration', size: 3 }, { t: 'Chemistry: Atoms First 2e', lv: 'uni', by: 'OpenStax', s: 'Chemistry', topic: 'Atoms', size: 3 },
  { t: 'Organic Chemistry', lv: 'uni', by: 'John McMurry, OpenStax', s: 'Chemistry', topic: 'Organic chemistry', size: 3 }, { t: 'The Chemical History of a Candle', lv: 'igcse', by: 'Michael Faraday, Project Gutenberg', s: 'Chemistry', topic: 'Reactions', size: 1 },
  { t: 'Biology 2e', lv: 'uni', by: 'OpenStax', s: 'Biology', topic: 'Cells', size: 3 }, { t: 'Concepts of Biology', lv: 'alevel', by: 'OpenStax', s: 'Biology', topic: 'Cells', size: 2 }, { t: 'Microbiology', lv: 'uni', by: 'OpenStax', s: 'Biology', topic: 'Microbes', size: 3 },
  { t: 'Anatomy and Physiology 2e', lv: 'uni', by: 'OpenStax', s: 'Biology', topic: 'Human body', size: 3 }, { t: 'On the Origin of Species', lv: 'alevel', by: 'Charles Darwin, Project Gutenberg', s: 'Biology', topic: 'Evolution', size: 2 },
  { t: 'Astronomy 2e', lv: 'alevel', by: 'OpenStax', s: 'General', topic: 'Space and time', size: 3 },
  { t: 'Which indicator, when?', lv: 'igcse', by: 'Sample article', s: 'Chemistry', topic: 'Titration', kind: 'article', mins: 6 }, { t: 'Why benzene is so calm', lv: 'alevel', by: 'Sample article', s: 'Chemistry', topic: 'Organic chemistry', kind: 'article', mins: 8 },
  { t: 'What a volt really is', lv: 'igcse', by: 'Sample article', s: 'Physics', topic: 'Electricity', kind: 'article', mins: 5 }, { t: 'Skateboards and momentum', lv: 'igcse', by: 'Sample article', s: 'Physics', topic: 'Forces', kind: 'article', mins: 7 },
  { t: 'A day inside a cell', lv: 'lower', by: 'Sample article', s: 'Biology', topic: 'Cells', kind: 'article', mins: 9 }, { t: 'Yeast, bread and gas', lv: 'lower', by: 'Sample article', s: 'General', topic: 'Reactions', kind: 'article', mins: 4 },
  { t: 'Why ice floats', lv: 'lower', by: 'Sample article', s: 'Chemistry', topic: 'Atoms', kind: 'article', mins: 3 }, { t: 'Who eats whom', lv: 'lower', by: 'Sample article', s: 'Biology', topic: 'Ecosystems', kind: 'article', mins: 4 }
];
const MAPS = { lake: 'Moon lake', roof: 'City rooftop', snow: 'Snow cabin', dune: 'Quiet dunes' };
const CAMPS = [
  { name: 'Moths', map: 'lake', n: 3, max: 7, on: 'Chemistry', left: 'Waiting to light the fire' }, { name: 'Physics before breakfast', map: 'roof', n: 4, max: 7, on: 'Physics', left: 'On a break' },
  { name: 'Cell mates', map: 'snow', n: 3, max: 4, on: 'Biology', left: 'Break in 31 min' }, { name: 'No talking, just vibes', map: 'dune', n: 2, max: 5, on: 'Anything', left: 'Starting now' }
];
const FRIENDS = [['Milo', 'Organic chemistry', 134, 1], ['Suki', 'Projectile motion', 86, 1], ['Dara', 'Cell division', 52, 1], ['Ollie', '', 25, 0], ['Wren', '', 0, 0]];
const TITLES = ['Night owl', 'Titration ace', 'First to the fire', 'Bookworm', 'Lab gremlin', 'Quiet genius'];
const lookFor = i => ({ skin: hash(i * 3 + 1) * 6 | 0, hair: hash(i * 5 + 2) * 8 | 0, style: Object.keys(HAIR_STYLES)[hash(i * 7 + 3) * 7 | 0], top: hash(i * 11 + 4) * 7 | 0, wear: WEAR[hash(i * 13) * 5 | 0], pants: hash(i * 17) * 5 | 0, extra: Object.keys(EXTRAS)[hash(i * 19) * 6 | 0] });
