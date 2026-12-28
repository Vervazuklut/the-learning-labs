'use strict';

const https = require('https');
const http = require('http');
const { loadDB, scheduleSave } = require('./store');

const LEVEL_DESC = {
  lower: { name: 'Middle School', hint: 'Grades 6–8 (ages 11–14)', tone: 'friendly, clear, concrete everyday analogies, simple word equations, US spelling and units (mL, M)' },
  igcse: { name: 'High School', hint: 'Grades 9–10 (Standard High School Physics / Chemistry / Biology)', tone: 'clear exam-focused explanations, balanced equations, standard definitions and molarity/formula calculations, US spelling and units (mL, M)' },
  alevel: { name: 'AP / Honors', hint: 'Grades 11–12 (AP Chemistry / AP Physics / AP Biology / Honors)', tone: 'rigorous quantitative reasoning, mechanisms/derivations, edge cases, and multi-step AP-style FRQ/MCQ calculations, US spelling and units (mL, M)' }
};

function getProvider() {
  if (process.env.LOCAL_LLM_URL && process.env.LOCAL_LLM_URL.trim()) {
    return {
      name: 'local',
      key: (process.env.LOCAL_LLM_KEY || 'local').trim(),
      url: process.env.LOCAL_LLM_URL.trim().replace(/\/$/, '') + (process.env.LOCAL_LLM_URL.includes('/chat/completions') ? '' : '/chat/completions'),
      model: (process.env.LOCAL_LLM_MODEL || 'qwen2.5-coder:7b').trim()
    };
  }
  if (process.env.DEEPSEEK_API_KEY && process.env.DEEPSEEK_API_KEY.trim()) {
    return {
      name: 'deepseek',
      key: process.env.DEEPSEEK_API_KEY.trim(),
      url: (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, '') + '/chat/completions',
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat'
    };
  }
  if (process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.trim()) {
    return {
      name: 'anthropic',
      key: process.env.ANTHROPIC_API_KEY.trim(),
      url: (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/$/, '') + '/v1/messages',
      model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5'
    };
  }
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) {
    return {
      name: 'openai',
      key: process.env.OPENAI_API_KEY.trim(),
      url: 'https://api.openai.com/v1/chat/completions',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini'
    };
  }
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return {
      name: 'gemini',
      key: process.env.GEMINI_API_KEY.trim(),
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash'
    };
  }
  return null;
}

/* ---------- Strict HTML Sanitizer for AI-written markup ---------- */

const ALLOWED_TAGS = new Set(['h2', 'h3', 'p', 'strong', 'em', 'ol', 'ul', 'li', 'sup', 'sub', 'span', 'code', 'br', 'b', 'i']);
const ALLOWED_CLASSES = new Set(['sum', 'inks']);

function sanitizeHtml(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  s = s.replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (match, tagName, attrs) => {
    const tag = tagName.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return '';
    if (match.startsWith('</')) return `</${tag}>`;
    if (tag === 'br') return '<br>';
    let safeAttrs = '';
    const clsMatch = attrs.match(/\bclass\s*=\s*["']([^"']+)["']/i);
    if (clsMatch) {
      const kept = clsMatch[1].split(/\s+/).filter(c => ALLOWED_CLASSES.has(c));
      if (kept.length) safeAttrs += ` class="${kept.join(' ')}"`;
    }
    if (tag === 'i') {
      const styleMatch = attrs.match(/\bstyle\s*=\s*["']([^"']+)["']/i);
      if (styleMatch) {
        const clean = styleMatch[1].match(/--[ab]:\s*#[0-9a-fA-F]{3,8}/g);
        if (clean) safeAttrs += ` style="${clean.join(';')}"`;
      }
    }
    return `<${tag}${safeAttrs}>`;
  });
  return s.trim();
}

function sanitizeQuestions(list, targetCount) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const rawQ = item.q || item.question || item.prompt;
    if (!rawQ) continue;
    const q = sanitizeHtml(String(rawQ)).replace(/^<p>|<\/p>$/g, '');
    const marks = Math.max(1, Math.min(6, Math.round(Number(item.marks ?? item.points ?? 1) || 1)));
    const rawOpts = item.opts || item.options || item.choices;
    const rawScheme = item.scheme || item.mark_scheme || item.markScheme || item.rubric;
    if (Array.isArray(rawOpts) && rawOpts.length >= 2) {
      const opts = rawOpts.slice(0, 4).map(o => String(o).replace(/[<>]/g, '').trim()).filter(Boolean);
      if (opts.length < 2) continue;
      let ok = Number(item.ok ?? item.correct ?? item.correctIndex ?? item.answerIndex ?? 0);
      if (!Number.isFinite(ok)) ok = 0;
      ok = Math.max(0, Math.min(opts.length - 1, Math.round(ok)));
      out.push({
        q,
        marks,
        opts,
        ok,
        why: String(item.why || item.explanation || 'Check the key concept above.').replace(/[<>]/g, '').trim()
      });
    } else if (Array.isArray(rawScheme) && rawScheme.length >= 1) {
      const scheme = rawScheme.slice(0, 6).map(p => sanitizeHtml(String(p)).replace(/^<p>|<\/p>$/g, '')).filter(Boolean);
      if (!scheme.length) continue;
      out.push({ q, marks: Math.max(marks, scheme.length), scheme });
    }
    if (targetCount && out.length >= targetCount) break;
  }
  return out;
}

function normalizeKey(topic, level) {
  const lv = LEVEL_DESC[level] ? level : 'igcse';
  const norm = String(topic || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return `${lv}::${norm}`;
}

function guessSubjectAndArt(topic) {
  const t = String(topic || '').toLowerCase();
  if (/cell|mitosis|meiosis|enzyme|dna|rna|protein|photo|respir|ecology|food chain|blood|heart|neuron|osmosis|bacteria|virus|gene|evolution|plant/.test(t)) {
    return { subject: 'Biology', art: 'cell' };
  }
  if (/circuit|volt|current|resist|emf|magnet|electric|wave|light|optic|lens|sound|nuclear|radioact|energy|heat/.test(t)) {
    return { subject: 'Physics', art: 'bulb' };
  }
  if (/force|motion|speed|veloc|accel|moment|projectile|circular|gravity|newton|momentum|kinematic|pressure|density|sky/.test(t)) {
    return { subject: 'Physics', art: 'arc' };
  }
  return { subject: 'Chemistry', art: 'flask' };
}

function isTitrationTopic(topic) {
  const t = String(topic || '').toLowerCase();
  return /titrat|neutralis|neutraliz|acid.*alkali|acid.*base|ph curve|indicator/.test(t);
}

/* ---------- Built-in Rich Curated Lessons (Instant, Works Without API Key) ---------- */

const inks = rows => `<ul class="inks">${rows.map(r => `<li><i style="--a:${r[2]};--b:${r[3]}"></i><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ul>`;

const BUILTIN_TITRATION = {
  lower: {
    title: 'Neutralizing an acid', subject: 'Chemistry', art: 'flask', hasBench: true,
    about: 'Chemistry · Middle School. About 3 minutes to read, then 5 points of questions.', ink: 'universal', curve: false, dp: 1,
    html: `<h2>Acids and bases cancel out</h2>
      <p>Lemon juice is an acid. Soapy water is a base. Mix the right amounts of an acid and a base and you get something that is neither. We say it is <strong>neutral</strong>.</p>
      <p>The reaction is called <strong>neutralization</strong>. It makes a salt and water.</p>
      <p class="sum">acid + base → salt + water</p>
      <h2>Find the green spot</h2>
      <p>The flask has acid in it, with a few drops of <strong>universal indicator</strong>. The indicator changes color to show the pH. Drip in the base and try to stop right on green.</p>{bench}
      <p>It's harder than it looks. A tiny bit too much base and you shoot straight past.</p>
      <h2>What the colors mean</h2>
      ${inks([['Acid', 'below pH 7', '#e9564f', '#f5a04c'], ['Neutral', 'pH 7', '#6cc46a', '#6cc46a'], ['Base', 'above pH 7', '#4f86d9', '#8a5cc0']])}
      <h2>Where you've seen it before</h2>
      <p>Toothpaste is slightly basic, so it neutralizes the acid that bacteria make on your teeth. Farmers spread lime on soil that has become too acidic.</p>`,
    qs: [
      { q: 'State the pH of a neutral solution.', marks: 1, opts: ['pH 1', 'pH 5', 'pH 7', 'pH 14'], ok: 2, why: 'Below 7 is acidic. Above 7 is basic.' },
      { q: 'Base is added slowly to an acid containing universal indicator. Describe the color changes until the solution is neutral.', marks: 2, scheme: ['Starts red (or orange)', 'Turns green when it is neutral'] },
      { q: 'Heartburn can be caused by too much acid in the stomach. Explain how an antacid tablet helps.', marks: 2, scheme: ['The tablet contains a base', 'It neutralizes some of the stomach acid'] }
    ],
    packQs: [
      { q: 'Which two products are always formed when an acid neutralises an alkali?', marks: 1, opts: ['Salt and hydrogen', 'Salt and water', 'Water and carbon dioxide', 'Hydrogen and oxygen'], ok: 1, why: 'Neutralisation of an acid with an alkali always forms a salt and water.' },
      { q: 'What colour is universal indicator in a strong alkali (pH 13)?', marks: 1, opts: ['Red', 'Yellow', 'Green', 'Purple'], ok: 3, why: 'Strong alkalis turn universal indicator dark blue or purple.' },
      { q: 'Hydrochloric acid reacts with sodium hydroxide. Name the salt produced.', marks: 1, opts: ['Sodium sulfate', 'Sodium chloride', 'Sodium nitrate', 'Hydrogen chloride'], ok: 1, why: 'Hydrochloric acid forms chloride salts, so sodium hydroxide gives sodium chloride.' },
      { q: 'Why do farmers spread powdered limestone (calcium carbonate) onto acidic soil?', marks: 2, scheme: ['Limestone is a base / alkaline', 'It neutralises the excess acid so crops grow better'] },
      { q: 'A bee sting is acidic. Baking soda solution is weakly alkaline. Explain why baking soda can soothe a bee sting.', marks: 2, scheme: ['Baking soda neutralises the acid from the sting', 'It is weak enough not to burn the skin'] },
      { q: 'Which pH value represents the strongest acid?', marks: 1, opts: ['pH 1', 'pH 6', 'pH 7', 'pH 11'], ok: 0, why: 'The lower the pH below 7, the stronger the acid.' },
      { q: 'Write the word equation for the reaction between nitric acid and potassium hydroxide.', marks: 2, scheme: ['Reactants: nitric acid + potassium hydroxide', 'Products: potassium nitrate + water'] },
      { q: 'Why is it tricky to stop exactly on green when adding alkali to acid?', marks: 2, scheme: ['Near pH 7 a single extra drop changes the pH rapidly', 'Adding too much shoots past green into blue/purple'] }
    ]
  },
  igcse: {
    title: 'Acid-base titration', subject: 'Chemistry', art: 'flask', hasBench: true,
    about: 'Chemistry · High School. About 5 minutes to read, then 5 points of questions.', ink: 'thymol', curve: false, dp: 2,
    html: `<h2>Finding out how concentrated the acid is</h2>
      <p>You have an acid solution and don't know its molarity. So you add a base you <em>do</em> know, a little at a time, until the acid is exactly neutralized. The volume you needed reveals the concentration. That's a <strong>titration</strong>.</p>
      <p class="sum">H<sup>+</sup> + OH<sup>−</sup> → H<sub>2</sub>O</p>
      <h2>Doing it properly</h2>
      <ol><li>Use a <strong>pipette</strong> to put 25.0 mL of acid in an Erlenmeyer flask.</li><li>Add a few drops of indicator.</li><li>Fill a <strong>burette</strong> with the base and record the starting volume.</li><li>Add base while swirling. Go drop by drop near the end.</li><li>Stop when the color just changes. This is the <strong>endpoint</strong>.</li><li>Repeat until your trials agree closely.</li></ol>
      <p>Turn the tap and find the endpoint.</p>{bench}
      <h2>Pick an indicator with a sharp color change</h2>
      ${inks([['Methyl orange', 'red to yellow', '#ee5a52', '#ffd24f'], ['Thymolphthalein', 'colorless to blue', '#f6f3fa', '#4f7fe0']])}
      <p>Don't use universal indicator here. It shifts gradually through many colors, so there's no sharp endpoint.</p>
      <h2>Now do the molarity math</h2>
      <p>25.0 mL of HCl needed 25.0 mL of 0.100 M NaOH. Convert mL to L first by dividing by 1000.</p>
      <p class="sum">moles of NaOH = 0.0250 L × 0.100 M = 0.00250 mol</p>
      <p>They react 1:1, so there were 0.00250 moles of acid too.</p>
      <p class="sum">M<sub>HCl</sub> = 0.00250 mol ÷ 0.0250 L = 0.100 M</p>`,
    qs: [
      { q: 'State the color of methyl orange in acid.', marks: 1, opts: ['Red', 'Yellow', 'Blue', 'Colorless'], ok: 0, why: 'Red in acid, yellow in base, and orange right at the endpoint.' },
      { q: '25.0 mL of 0.100 M NaOH is neutralized by 20.0 mL of HCl. Calculate the molarity of the HCl.', marks: 3, scheme: ['Moles of NaOH = 0.0250 × 0.100 = 0.00250 mol', 'Ratio is 1 : 1, so moles of HCl = 0.00250 mol', '0.00250 ÷ 0.0200 = 0.125 M'] },
      { q: 'Why is a pipette used to measure the acid instead of a graduated cylinder?', marks: 1, scheme: ['A pipette delivers a much more precise/accurate volume'] }
    ],
    packQs: [
      { q: 'Why is universal indicator NOT suitable for an acid-alkali titration?', marks: 1, opts: ['It reacts with the glass flask', 'It changes gradually with no sharp colour change', 'It only works above 100 °C', 'It is colourless in acid'], ok: 1, why: 'Universal indicator shifts through many shades instead of giving one sharp end point.' },
      { q: 'What colour is thymolphthalein in an alkaline solution?', marks: 1, opts: ['Colourless', 'Red', 'Blue', 'Green'], ok: 2, why: 'Thymolphthalein is colourless in acid/neutral solution and turns blue in alkali.' },
      { q: 'Which two titres are concordant (within 0.20 cm<sup>3</sup>)?', marks: 1, opts: ['24.10 and 24.80 cm³', '24.50 and 24.60 cm³', '23.90 and 24.40 cm³', '25.00 and 25.50 cm³'], ok: 1, why: '24.50 and 24.60 cm³ differ by only 0.10 cm³, so they are concordant.' },
      { q: 'Why should the conical flask be placed on a white tile during a titration?', marks: 1, scheme: ['Makes the indicator colour change easier to see clearly'] },
      { q: '25.0 cm<sup>3</sup> of 0.200 mol/dm<sup>3</sup> NaOH reacts with H<sub>2</sub>SO<sub>4</sub> (2NaOH + H<sub>2</sub>SO<sub>4</sub> → Na<sub>2</sub>SO<sub>4</sub> + 2H<sub>2</sub>O). Calculate the moles of H<sub>2</sub>SO<sub>4</sub> needed.', marks: 2, scheme: ['Moles of NaOH = 0.0250 × 0.200 = 0.00500 mol', 'Ratio 2 : 1, so moles of H<sub>2</sub>SO<sub>4</sub> = 0.00250 mol'] },
      { q: 'Why do we rinse the burette with the alkali before filling it, rather than leaving water inside?', marks: 2, scheme: ['Water left inside would dilute the alkali', 'That would make the titre volume inaccurately large'] },
      { q: 'How do you convert 25.0 cm<sup>3</sup> into dm<sup>3</sup>?', marks: 1, opts: ['Multiply by 1000', 'Divide by 1000', 'Divide by 100', 'Multiply by 10'], ok: 1, why: '1 dm³ = 1000 cm³, so divide by 1000 to get 0.0250 dm³.' },
      { q: 'Explain why you swirl the conical flask continuously as you add solution from the burette.', marks: 2, scheme: ['Mixes the reactants thoroughly so they react immediately', 'Prevents a false premature colour change in one spot'] }
    ]
  },
  alevel: {
    title: 'Titration curves', subject: 'Chemistry', art: 'flask', hasBench: true,
    about: 'Chemistry · AP / Honors. About 6 minutes to read, then 6 points of questions.', ink: 'phenol', curve: true, dp: 2,
    html: `<h2>Nothing happens, then everything happens</h2>
      <p>This flask holds 25.0 mL of 0.100 M HCl. You're adding 0.100 M NaOH. For the first 20 mL the pH only rises by about 1, because pH is a log scale.</p>
      <p>Close to 25 mL the acid runs out. Two drops send the pH jumping from about 4 to about 10.</p>{bench}
      <p>The midpoint of that vertical cliff is the <strong>equivalence point</strong>, where moles of H<sup>+</sup> and OH<sup>−</sup> added are equal. The <strong>endpoint</strong> is where the indicator flips color. You pick an indicator so the two match.</p>
      <h2>The indicator has to change on the cliff</h2>
      ${inks([['Methyl orange', 'pH 3.1 to 4.4', '#ee5a52', '#ffd24f'], ['Bromothymol blue', 'pH 6.0 to 7.6', '#f3d85a', '#4f86d9'], ['Phenolphthalein', 'pH 8.2 to 10.0', '#f6f3fa', '#ee6fa8']])}
      <p>For a strong acid with a strong base, all three work—the vertical cliff spans every range.</p>
      <h2>A weak acid shifts the cliff upward</h2>
      <p>With acetic acid (CH<sub>3</sub>COOH) the curve starts higher, the vertical jump is shorter, and the equivalence point sits above pH 7. Acetate ions hydrolyze water and leave excess OH<sup>−</sup>:</p>
      <p class="sum">CH<sub>3</sub>COO<sup>−</sup> + H<sub>2</sub>O ⇌ CH<sub>3</sub>COOH + OH<sup>−</sup></p>
      <p>Phenolphthalein still flips on the vertical jump. Methyl orange flips far too early.</p>
      <h2>Finding pH before equivalence</h2>
      <p>After 24.00 mL of NaOH, 0.000100 mol of H<sup>+</sup> remains in 49.0 mL (0.0490 L).</p>
      <p class="sum">[H<sup>+</sup>] = 0.000100 ÷ 0.0490 = 0.00204 M</p>
      <p class="sum">pH = −log(0.00204) = 2.69</p>`,
    qs: [
      { q: 'Which indicator is suitable for titrating acetic acid with sodium hydroxide?', marks: 1, opts: ['Methyl orange', 'Phenolphthalein', 'Either one', 'Neither one'], ok: 1, why: 'Its range, 8.2 to 10.0, falls on the vertical jump. Methyl orange changes too early.' },
      { q: 'Explain why the equivalence point of that titration is above pH 7.', marks: 2, scheme: ['Acetate is the conjugate base of a weak acid', 'It hydrolyzes water to produce OH<sup>−</sup> ions'] },
      { q: '20.0 mL of 0.100 M NaOH is added to 25.0 mL of 0.100 M HCl. Calculate the pH.', marks: 3, scheme: ['H<sup>+</sup> left = 0.00250 − 0.00200 = 0.00050 mol', '[H<sup>+</sup>] = 0.00050 ÷ 0.0450 L = 0.0111 M', 'pH = −log(0.0111) = 1.95'] }
    ],
    packQs: [
      { q: 'At the half-equivalence point of a weak acid–strong base titration, what equals the pH?', marks: 1, opts: ['7.00', 'pKₐ of the weak acid', '14 − pKₐ', '0.5 × pKₐ'], ok: 1, why: 'When [HA] = [A⁻], the Henderson–Hasselbalch equation simplifies to pH = pKₐ.' },
      { q: 'Which indicator fits a strong acid (HCl) titrated with a weak base (NH₃)?', marks: 1, opts: ['Phenolphthalein (8.2–10.0)', 'Methyl orange (3.1–4.4)', 'Thymolphthalein (9.3–10.5)', 'No indicator works'], ok: 1, why: 'The vertical section lies in the acidic region (~pH 3–7), matching methyl orange.' },
      { q: 'Why does a weak acid–weak base titration have no suitable colour indicator?', marks: 2, scheme: ['There is no sharp vertical pH jump at equivalence', 'Any indicator changes colour slowly over several cm³'] },
      { q: 'What creates the shallow "buffer region" before equivalence when titrating CH₃COOH with NaOH?', marks: 2, scheme: ['Solution contains both unreacted weak acid CH₃COOH and its conjugate base CH₃COO⁻', 'This mixture resists pH change as small amounts of OH⁻ are added'] },
      { q: 'Calculate the pH of 0.100 mol dm⁻³ HCl before any NaOH is added.', marks: 1, opts: ['0.10', '1.00', '2.00', '7.00'], ok: 1, why: 'HCl dissociates completely: [H⁺] = 0.100, so pH = −log(0.100) = 1.00.' },
      { q: '25.0 cm³ of 0.100 mol dm⁻³ HCl has 30.0 cm³ of 0.100 mol dm⁻³ NaOH added. Calculate the pH at 298 K (K_w = 1.00×10⁻¹⁴).', marks: 3, scheme: ['Excess OH⁻ = (0.0300 − 0.0250) × 0.100 = 0.00050 mol', '[OH⁻] = 0.00050 ÷ 0.0550 = 0.00909 mol dm⁻³', 'pOH = 2.04, so pH = 14.00 − 2.04 = 11.96'] },
      { q: 'Distinguish between the equivalence point and the end point of a titration.', marks: 2, scheme: ['Equivalence point: stoichiometrically exact mole ratio of acid and base reacted', 'End point: the volume where the indicator visibly changes colour'] },
      { q: 'A weak acid HA has Kₐ = 1.8 × 10⁻⁵ mol dm⁻³. State the pH at the half-equivalence point.', marks: 1, opts: ['2.87', '4.74', '7.00', '9.26'], ok: 1, why: 'pH = pKₐ = −log(1.8 × 10⁻⁵) = 4.74.' }
    ]
  }
};

function buildFallbackLesson(topic, level) {
  const lv = LEVEL_DESC[level] ? level : 'igcse';
  if (isTitrationTopic(topic)) {
    return { ...BUILTIN_TITRATION[lv], source: 'builtin' };
  }
  const { subject, art } = guessSubjectAndArt(topic);
  const cleanTitle = topic.trim().replace(/^\w/, c => c.toUpperCase());
  const levelLabel = LEVEL_DESC[lv].name;

  // Curated rich built-in fallbacks for popular board picks when running without an API key
  const lowerT = topic.toLowerCase();
  if (/projectile|forces|speed and distance|circular motion|moments/.test(lowerT)) {
    return {
      title: cleanTitle,
      subject: 'Physics',
      art: 'arc',
      hasBench: false,
      about: `Physics · ${levelLabel}. About 4 minutes to read, then 5 marks of questions.`,
      ink: 'universal',
      curve: false,
      dp: 1,
      source: 'builtin',
      html: `<h2>Splitting motion into clean pieces</h2>
        <p>Forces change an object's velocity. When an object moves under a constant net force, its acceleration stays steady and we can predict its exact path using kinematics.</p>
        <p class="sum">F = m × a &nbsp;|&nbsp; v = u + a t &nbsp;|&nbsp; s = u t + ½ a t<sup>2</sup></p>
        <h2>Horizontal and vertical stay independent</h2>
        <p>For a projectile in air (ignoring air resistance), gravity pulls straight down at <strong>g = 9.81 m s<sup>−2</sup></strong> while horizontal velocity stays constant. Time <em>t</em> links the two directions.</p>
        <h2>Common exam traps</h2>
        <ol><li>Always pick a positive direction first and keep signs consistent.</li><li>At the highest point of a flight, vertical velocity is zero—horizontal velocity is <strong>not</strong> zero.</li><li>Convert km/h or minutes into SI units (m and s) before substituting.</li></ol>`,
      qs: [
        { q: 'Ignoring air resistance, what happens to the horizontal component of a projectile’s velocity during flight?', marks: 1, opts: ['It increases steadily', 'It decreases to zero at the peak', 'It stays constant', 'It reverses direction'], ok: 2, why: 'No horizontal force acts (ignoring drag), so horizontal acceleration is zero.' },
        { q: 'A 2.0 kg trolley accelerates from rest to 6.0 m/s in 3.0 s. Calculate the resultant force acting on it.', marks: 2, scheme: ['a = (6.0 − 0) ÷ 3.0 = 2.0 m/s²', 'F = m × a = 2.0 × 2.0 = 4.0 N'] },
        { q: 'Explain why a ball dropped straight down and a ball launched horizontally from the same height hit the ground at the same time.', marks: 2, scheme: ['Both start with zero vertical velocity', 'Both accelerate downward at the same rate g over the same vertical distance'] }
      ],
      packQs: [
        { q: 'What is the gradient of a velocity–time graph equal to?', marks: 1, opts: ['Displacement', 'Acceleration', 'Speed', 'Momentum'], ok: 1, why: 'Gradient = Δv / Δt, which is acceleration.' },
        { q: 'What does the area under a velocity–time graph represent?', marks: 1, opts: ['Acceleration', 'Force', 'Displacement', 'Power'], ok: 2, why: 'Area under v–t gives displacement (distance in a direction).' },
        { q: 'A car travels 150 m in 12 s at constant speed. Calculate its speed.', marks: 1, opts: ['10.5 m/s', '12.5 m/s', '15.0 m/s', '18.0 m/s'], ok: 1, why: '150 ÷ 12 = 12.5 m/s.' },
        { q: 'State Newton’s Second Law in words or symbols.', marks: 2, scheme: ['Resultant force is proportional to rate of change of momentum', 'For constant mass: F = m a'] },
        { q: 'A ball is thrown vertically upward at 20 m/s. Take g = 10 m/s². How long does it take to reach maximum height?', marks: 2, scheme: ['At peak v = 0, so 0 = 20 − 10 t', 't = 2.0 s'] },
        { q: 'State two forces that oppose motion in real-world experiments.', marks: 2, scheme: ['Friction between surfaces', 'Air resistance / drag'] },
        { q: 'If the resultant force on a moving object becomes zero, what happens to its motion?', marks: 1, opts: ['It stops immediately', 'It slows down steadily', 'It continues at constant velocity', 'It moves in a circle'], ok: 2, why: 'By Newton’s First Law, zero net force means zero acceleration.' },
        { q: 'Explain why doubling the mass while keeping the same resultant force halves the acceleration.', marks: 2, scheme: ['a = F / m', 'Acceleration is inversely proportional to mass for fixed F'] }
      ]
    };
  }

  if (/cell|mitosis|enzyme|protein|food chain/.test(lowerT)) {
    return {
      title: cleanTitle,
      subject: 'Biology',
      art: 'cell',
      hasBench: false,
      about: `Biology · ${levelLabel}. About 4 minutes to read, then 5 marks of questions.`,
      ink: 'universal',
      curve: false,
      dp: 1,
      source: 'builtin',
      html: `<h2>Why cells stay organised</h2>
        <p>Living organisms are built from tiny membrane-bound compartments called <strong>cells</strong>. Each organelle handles a specific job so chemical reactions never interfere with one another.</p>
        <p class="sum">DNA → (transcription) → mRNA → (translation) → Protein</p>
        <h2>Growth, repair, and identical copies</h2>
        <p>Before a cell divides by <strong>mitosis</strong>, it copies every chromosome during interphase. The sister chromatids line up across the equator, pull apart to opposite poles, and the cytoplasm splits into two genetically identical daughter cells.</p>
        <h2>Key structures to remember</h2>
        <ol><li><strong>Nucleus:</strong> stores genetic information on chromosomes.</li><li><strong>Mitochondria:</strong> site of aerobic respiration releasing ATP.</li><li><strong>Ribosomes:</strong> assemble amino acids into polypeptide chains.</li></ol>`,
      qs: [
        { q: 'Which organelle is the main site of aerobic respiration in eukaryotic cells?', marks: 1, opts: ['Ribosome', 'Mitochondrion', 'Vacuole', 'Cell wall'], ok: 1, why: 'Mitochondria release ATP through aerobic respiration.' },
        { q: 'State two reasons why multicellular organisms rely on mitosis.', marks: 2, scheme: ['Growth by producing more cells', 'Repair / replacement of damaged or worn-out cells'] },
        { q: 'Explain why DNA must replicate before a cell enters mitosis.', marks: 2, scheme: ['Each daughter cell must receive a complete set of chromosomes', 'Ensures daughter cells are genetically identical to the parent cell'] }
      ],
      packQs: [
        { q: 'Which structure is found in plant cells but NOT animal cells?', marks: 1, opts: ['Cell membrane', 'Cytoplasm', 'Cellulose cell wall', 'Ribosome'], ok: 2, why: 'Plant cells have a rigid cellulose cell wall; animal cells do not.' },
        { q: 'During which stage of mitosis do chromosomes align along the cell equator?', marks: 1, opts: ['Prophase', 'Metaphase', 'Anaphase', 'Telophase'], ok: 1, why: 'M for Middle — chromosomes line up at the equator in metaphase.' },
        { q: 'What is the role of ribosomes inside a cell?', marks: 1, opts: ['Storing starch', 'Synthesising proteins', 'Breaking down glucose', 'Absorbing sunlight'], ok: 1, why: 'Ribosomes translate mRNA into polypeptide chains (proteins).' },
        { q: 'Compare the number of daughter cells produced in mitosis vs meiosis.', marks: 2, scheme: ['Mitosis produces 2 genetically identical diploid cells', 'Meiosis produces 4 genetically varied haploid gametes'] },
        { q: 'Explain what happens to an enzyme when heated far above its optimum temperature.', marks: 2, scheme: ['Hydrogen/ionic bonds holding its 3D shape break (denaturation)', 'Active site changes shape so the substrate can no longer bind'] },
        { q: 'Which molecule carries the genetic code from the nucleus to the ribosome?', marks: 1, opts: ['tRNA', 'mRNA', 'ATP', 'Glucose'], ok: 1, why: 'Messenger RNA (mRNA) carries the transcribed code out of the nucleus.' },
        { q: 'State two differences between prokaryotic and eukaryotic cells.', marks: 2, scheme: ['Prokaryotes lack a membrane-bound nucleus (DNA free in cytoplasm)', 'Prokaryotes lack membrane-bound organelles like mitochondria'] },
        { q: 'Why is the cell membrane described as partially permeable?', marks: 2, scheme: ['Allows small/non-polar molecules to pass freely', 'Controls or blocks larger/charged molecules unless transport proteins assist'] }
      ]
    };
  }

  return {
    title: cleanTitle,
    subject,
    art,
    hasBench: false,
    about: `${subject} · ${levelLabel}. Built-in study sheet (add an AI key in .env for custom AI-written pages).`,
    ink: 'universal',
    curve: false,
    dp: 1,
    source: 'builtin',
    html: `<h2>Core idea: ${cleanTitle}</h2>
      <p><strong>${cleanTitle}</strong> is a core ${subject.toLowerCase()} concept at <strong>${levelLabel}</strong> level. Start by separating the physical mechanism (<em>why</em> it happens) from the quantitative rule (<em>how</em> we calculate it).</p>
      <p class="sum">Key rule: identify known quantities → check units → apply the governing law</p>
      <h2>How to master this topic fast</h2>
      <ol><li>Write down the standard definition in one crisp sentence using syllabus keywords.</li><li>Sketch a quick labelled diagram showing inputs, outputs, and what changes.</li><li>Test yourself with the exam-style questions below, then unlock the 8-question practice pack.</li></ol>
      <p><em>Tip:</em> Add <code>DEEPSEEK_API_KEY</code>, <code>OPENAI_API_KEY</code>, or <code>GEMINI_API_KEY</code> to your <code>.env</code> file to generate a bespoke AI explanation and custom exam questions for <strong>${cleanTitle}</strong> automatically.</p>`,
    qs: [
      { q: `Which approach best avoids calculation errors in ${cleanTitle} problems?`, marks: 1, opts: ['Guess the final unit at the end', 'Convert all measurements into consistent SI units first', 'Skip writing the formula', 'Round every intermediate step to 1 significant figure'], ok: 1, why: 'Consistent units prevent factor-of-1000 mistakes and earn method marks.' },
      { q: `In your own words, state the central principle behind ${cleanTitle} and give one real-world example.`, marks: 2, scheme: ['Clear statement of the core scientific mechanism or definition', 'Accurate real-world or laboratory application linked to the principle'] },
      { q: `Describe one common mistake students make on ${cleanTitle} exam questions and how to check against it.`, marks: 2, scheme: ['Identifies a specific conceptual, sign, or unit pitfall', 'Gives a concrete verification check'] }
    ],
    packQs: [
      { q: `When revising ${cleanTitle}, which recall habit builds the strongest long-term memory?`, marks: 1, opts: ['Re-reading highlighted notes passively', 'Testing yourself without looking, then checking the mark scheme', 'Copying paragraphs verbatim', 'Studying only the night before'], ok: 1, why: 'Active retrieval with immediate feedback builds durable exam recall.' },
      { q: `Explain the difference between describing an observation and explaining its cause in ${cleanTitle}.`, marks: 2, scheme: ['Description states what happens / the pattern seen', 'Explanation gives the underlying scientific mechanism causing it'] },
      { q: 'How many significant figures should a final calculated science answer usually match?', marks: 1, opts: ['Always 1 s.f.', 'The least number of s.f. in the given data', 'Always 6 s.f.', 'Whatever the calculator displays'], ok: 1, why: 'Match the precision of the least precise measurement given in the question.' },
      { q: `Design a quick control check for a lab experiment investigating ${cleanTitle}.`, marks: 2, scheme: ['Names one key variable kept constant (control variable)', 'Explains how keeping it constant ensures a fair test'] },
      { q: 'Why do mark schemes award marks for showing intermediate working?', marks: 2, scheme: ['Demonstrates correct method/formula selection', 'Allows error-carried-forward credit even after a small arithmetic slip'] },
      { q: 'Which graph feature shows a directly proportional relationship?', marks: 1, opts: ['A curved line not through the origin', 'A straight line passing through the origin (0, 0)', 'A horizontal flat line', 'Scattered random dots'], ok: 1, why: 'y = k x produces a straight line passing cleanly through (0, 0).' },
      { q: `Summarise two syllabus keywords that examiners look for in ${cleanTitle}.`, marks: 2, scheme: ['First accurate technical keyword used in context', 'Second accurate technical keyword used in context'] },
      { q: 'What should you always verify immediately after writing a numerical answer?', marks: 1, opts: ['That it has the right unit and realistic order of magnitude', 'That it is a whole number', 'That it is positive', 'That it ends in zero'], ok: 0, why: 'Checking units and magnitude catches 90% of calculation slips.' }
    ]
  };
}

/* ---------- Live LLM JSON Caller ---------- */

/* ---------- Native HTTPS JSON POST (IPv4 + Connection: close avoids Windows undici ECONNRESET) ---------- */

function postJson(rawUrl, headers, payload, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const u = new URL(rawUrl);
    const mod = u.protocol === 'http:' ? http : https;
    const body = JSON.stringify(payload);
    const req = mod.request(
      {
        hostname: u.hostname,
        port: u.port || (u.protocol === 'http:' ? 80 : 443),
        path: u.pathname + u.search,
        method: 'POST',
        family: 4,
        timeout: timeoutMs,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          Connection: 'close',
          ...headers
        }
      },
      res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          resolve({ status: res.statusCode || 0, text });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('Request timed out'));
    });
    req.on('error', reject);
    req.end(body);
  });
}

async function callLLMJson(systemPrompt, userPrompt) {
  const prov = getProvider();
  if (!prov) return null;

  if (prov.name === 'anthropic') {
    const modelsToTry = process.env.ANTHROPIC_MODEL
      ? [prov.model]
      : [prov.model, 'claude-haiku-4-5', 'claude-3-5-haiku-latest'];
    let lastErr = null;
    for (const model of modelsToTry) {
      const res = await postJson(
        prov.url,
        {
          'x-api-key': prov.key,
          'anthropic-version': '2023-06-01'
        },
        {
          model,
          max_tokens: 2800,
          temperature: 0.4,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt + '\n\nReturn ONLY raw valid JSON with no markdown fences.' }]
        },
        60000
      );
      if (res.status === 404) {
        lastErr = new Error(`Anthropic model ${model} not found (404)`);
        continue;
      }
      if (res.status < 200 || res.status >= 300) throw new Error(`Anthropic HTTP ${res.status}`);
      const data = JSON.parse(res.text);
      const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      return JSON.parse(extractJson(text));
    }
    throw lastErr || new Error('Anthropic request failed');
  }

  if (prov.name === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(prov.model)}:generateContent?key=${encodeURIComponent(prov.key)}`;
    const res = await postJson(
      url,
      {},
      {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.4 }
      },
      60000
    );
    if (res.status < 200 || res.status >= 300) throw new Error(`Gemini HTTP ${res.status}`);
    const data = JSON.parse(res.text);
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return JSON.parse(extractJson(text));
  }

  // OpenAI-compatible (DeepSeek or OpenAI) with 1 automatic retry on transient network error
  let lastNetErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await postJson(
        prov.url,
        { Authorization: `Bearer ${prov.key}` },
        {
          model: prov.model,
          temperature: 0.4,
          max_tokens: 2800,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        },
        60000
      );
      if (res.status >= 500 && attempt === 0) {
        lastNetErr = new Error(`${prov.name} HTTP ${res.status}`);
        continue;
      }
      if (res.status < 200 || res.status >= 300) throw new Error(`${prov.name} HTTP ${res.status}`);
      const data = JSON.parse(res.text);
      const text = data.choices?.[0]?.message?.content || '';
      return JSON.parse(extractJson(text));
    } catch (err) {
      lastNetErr = err;
      if (attempt === 0) continue;
      throw err;
    }
  }
  throw lastNetErr;
}

async function callLLMText(systemPrompt, userPrompt, maxTokens = 4500) {
  const prov = getProvider();
  if (!prov) return null;

  if (prov.name === 'anthropic') {
    const modelsToTry = process.env.ANTHROPIC_MODEL
      ? [prov.model]
      : [prov.model, 'claude-haiku-4-5', 'claude-3-5-haiku-latest'];
    let lastErr = null;
    for (const model of modelsToTry) {
      const res = await postJson(
        prov.url,
        { 'x-api-key': prov.key, 'anthropic-version': '2023-06-01' },
        {
          model,
          max_tokens: maxTokens,
          temperature: 0.4,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }]
        },
        75000
      );
      if (res.status === 404) { lastErr = new Error(`Anthropic model ${model} not found`); continue; }
      if (res.status < 200 || res.status >= 300) throw new Error(`Anthropic HTTP ${res.status}`);
      const data = JSON.parse(res.text);
      return (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    }
    throw lastErr || new Error('Anthropic request failed');
  }

  if (prov.name === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(prov.model)}:generateContent?key=${encodeURIComponent(prov.key)}`;
    const res = await postJson(
      url,
      {},
      {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: maxTokens }
      },
      75000
    );
    if (res.status < 200 || res.status >= 300) throw new Error(`Gemini HTTP ${res.status}`);
    const data = JSON.parse(res.text);
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  let lastNetErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await postJson(
        prov.url,
        { Authorization: `Bearer ${prov.key}` },
        {
          model: prov.model,
          temperature: 0.4,
          max_tokens: maxTokens,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        },
        75000
      );
      if (res.status >= 500 && attempt === 0) { lastNetErr = new Error(`${prov.name} HTTP ${res.status}`); continue; }
      if (res.status < 200 || res.status >= 300) throw new Error(`${prov.name} HTTP ${res.status}`);
      const data = JSON.parse(res.text);
      return data.choices?.[0]?.message?.content || '';
    } catch (err) {
      lastNetErr = err;
      if (attempt === 0) continue;
      throw err;
    }
  }
  throw lastNetErr;
}

function extractJson(text) {
  const s = String(text || '').trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) return s.slice(start, end + 1);
  return s;
}

/* ---------- Public Classroom AI API ---------- */

async function generateLesson(topic, level) {
  const lv = LEVEL_DESC[level] ? level : 'igcse';
  const cleanTopic = String(topic || '').trim().slice(0, 100);
  if (!cleanTopic) throw new Error('Please enter a topic to learn.');

  const key = normalizeKey(cleanTopic, lv);
  const db = loadDB();
  const cached = db.lessonsCache[key];
  const prov = getProvider();

  // Return cached AI lesson immediately (or cached builtin if still no key)
  if (cached && (cached.source === 'ai' || !prov)) {
    return { lesson: cached, cached: true, provider: cached.source === 'ai' ? (cached.provider || 'ai') : 'builtin' };
  }

  if (!prov) {
    const fb = buildFallbackLesson(cleanTopic, lv);
    const record = {
      key,
      topic: cleanTopic,
      level: lv,
      ...fb,
      createdAt: Date.now()
    };
    db.lessonsCache[key] = record;
    scheduleSave();
    return { lesson: record, cached: false, provider: 'builtin' };
  }

  const info = LEVEL_DESC[lv];
  const includeBench = isTitrationTopic(cleanTopic);
  const systemPrompt = `You are a gifted, warm science teacher writing a crisp interactive study sheet for "${info.name}" (${info.hint}).
Tone: ${info.tone}.
Return STRICT JSON ONLY with this exact schema:
{
  "title": "Short clear title (3-6 words)",
  "subject": "Physics" | "Chemistry" | "Biology" | "General",
  "art": "flask" | "arc" | "cell" | "bulb",
  "about": "One short line: Subject. About X minutes to read, then Y marks of questions.",
  "html": "Clean HTML using ONLY <h2>, <p>, <p class=\\"sum\\">, <strong>, <em>, <ol>, <ul>, <li>, <sup>, <sub>. 3 to 4 concise sections. Include 1-2 formula/equation callouts with <p class=\\"sum\\">. Zero emojis. Keep paragraphs short and crisp.${includeBench ? ' Include the literal placeholder {bench} once where the interactive titration bench belongs.' : ''}",
  "qs": [
    { "q": "Question 1 (MCQ)", "marks": 1, "opts": ["A", "B", "C", "D"], "ok": 0, "why": "Short crisp explanation" },
    { "q": "Question 2 (Written, 2 marks)", "marks": 2, "scheme": ["Mark point 1", "Mark point 2"] },
    { "q": "Question 3 (Written, 2-3 marks)", "marks": 2, "scheme": ["Mark point 1", "Mark point 2"] }
  ]
}`;

  try {
    const raw = await callLLMJson(systemPrompt, `Write a ${info.name} explanation sheet and 3 starter exam-style questions for the science topic: "${cleanTopic}".`);
    const guess = guessSubjectAndArt(cleanTopic);
    const html = sanitizeHtml(raw.html || '');
    const qs = sanitizeQuestions(raw.qs, 3);
    if (!html || qs.length < 2) throw new Error('Incomplete AI response');

    const record = {
      key,
      topic: cleanTopic,
      level: lv,
      title: String(raw.title || cleanTopic).slice(0, 80),
      subject: ['Physics', 'Chemistry', 'Biology', 'General'].includes(raw.subject) ? raw.subject : guess.subject,
      art: ['flask', 'arc', 'cell', 'bulb'].includes(raw.art) ? raw.art : guess.art,
      about: String(raw.about || `${guess.subject}. About 4 minutes to read, then ${qs.reduce((s, q) => s + q.marks, 0)} marks of questions.`).slice(0, 140),
      hasBench: includeBench,
      ink: lv === 'lower' ? 'universal' : lv === 'igcse' ? 'thymol' : 'phenol',
      curve: lv === 'alevel',
      dp: lv === 'lower' ? 1 : 2,
      html: includeBench && !html.includes('{bench}') ? html + '{bench}' : html,
      qs,
      packQs: null,
      source: 'ai',
      provider: prov.name,
      createdAt: Date.now()
    };
    db.lessonsCache[key] = record;
    scheduleSave();
    return { lesson: record, cached: false, provider: prov.name };
  } catch (err) {
    console.warn('[ai] Lesson generation failed, falling back:', err.message);
    const fb = buildFallbackLesson(cleanTopic, lv);
    const record = { key, topic: cleanTopic, level: lv, ...fb, createdAt: Date.now() };
    db.lessonsCache[key] = record;
    scheduleSave();
    return { lesson: record, cached: false, provider: 'builtin', warning: 'AI provider unreachable; loaded built-in sheet.' };
  }
}

async function generatePracticePack(lessonKey) {
  const db = loadDB();
  const lesson = db.lessonsCache[lessonKey];
  if (!lesson) throw new Error('Lesson not found. Open the lesson first.');

  const prov = getProvider();
  if (Array.isArray(lesson.packQs) && lesson.packQs.length >= 6 && (lesson.packSource === 'ai' || !prov)) {
    return { packQs: lesson.packQs, cached: true, provider: lesson.packSource || 'builtin' };
  }

  if (!prov) {
    const fb = buildFallbackLesson(lesson.topic || lesson.title, lesson.level);
    lesson.packQs = fb.packQs;
    lesson.packSource = 'builtin';
    scheduleSave();
    return { packQs: lesson.packQs, cached: false, provider: 'builtin' };
  }

  const info = LEVEL_DESC[lesson.level] || LEVEL_DESC.igcse;
  const systemPrompt = `You are a ${info.name} science examiner (${info.hint}).
Generate 8 fresh exam-style practice questions on the given topic (do NOT repeat the 3 starter questions).
Include 4 multiple-choice questions and 4 structured written questions using US spelling and units.
Return STRICT JSON ONLY with this exact schema:
{
  "questions": [
    { "q": "MCQ question text", "marks": 1, "opts": ["Option A", "Option B", "Option C", "Option D"], "ok": 0, "why": "Short explanation" },
    { "q": "Written question text", "marks": 2, "scheme": ["First mark point", "Second mark point"] }
  ]
}`;

  const existingQs = (lesson.qs || []).map(q => q.q).join(' | ');
  try {
    const raw = await callLLMJson(systemPrompt, `Topic: "${lesson.title}" (${lesson.subject}, ${info.name}). Avoid duplicating: ${existingQs}`);
    const packQs = sanitizeQuestions(raw.questions || raw.qs, 8);
    if (packQs.length < 4) throw new Error('Too few AI practice questions');
    lesson.packQs = packQs;
    lesson.packSource = 'ai';
    scheduleSave();
    return { packQs, cached: false, provider: prov.name };
  } catch (err) {
    console.warn('[ai] Practice pack generation failed, falling back:', err.message);
    const fb = buildFallbackLesson(lesson.topic || lesson.title, lesson.level);
    lesson.packQs = fb.packQs;
    lesson.packSource = 'builtin';
    scheduleSave();
    return { packQs: lesson.packQs, cached: false, provider: 'builtin' };
  }
}

/* ---------- Sandboxed Interactive Mini-Experiment Generator ---------- */

function sanitizeExperimentHtml(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw.trim();
  const fenced = s.match(/```(?:html)?\s*([\s\S]*?)```/i);
  if (fenced) s = fenced[1].trim();
  // Strip external scripts/iframes/network calls so experiments stay 100% self-contained & offline-safe
  s = s
    .replace(/<script[^>]+src\s*=[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<link[^>]+href\s*=\s*["']https?:[^>]*>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\s*\(/g, 'void(')
    .replace(/\bwindow\.(parent|top|opener)\b/g, 'window')
    .replace(/\bdocument\.cookie\b/g, '""');
  if (!/<html|<body|<canvas|<svg/i.test(s)) return '';
  if (!/<html/i.test(s)) {
    s = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${s}</body></html>`;
  }
  return s;
}

function buildFallbackExperiment(topic, subject) {
  const t = String(topic || '').toLowerCase();
  if (/mitosis|cell|divid/.test(t)) {
    return {
      title: 'Interactive Mitosis Stage Explorer',
      caption: 'Step through PMAT + cytokinesis and watch chromosomes separate.',
      html: `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
body{font:14px/1.4 system-ui,-apple-system,sans-serif;background:#fffdf8;color:#3d2f52;padding:12px;overflow:hidden}
canvas{display:block;width:100%;height:230px;background:#eef8f5;border:2px solid #3d2f52}
.bar{display:flex;justify-content:space-between;align-items:center;background:#3d2f52;color:#fff;padding:7px 12px;font-weight:700;font-size:13px;margin:8px 0}
.bar b{color:#ffd877}
.btns{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
button{border:2px solid #3d2f52;background:#fffdf8;color:#3d2f52;font:700 12px system-ui,sans-serif;padding:5px 9px;cursor:pointer}
button.on{background:#ffd877}
.note{font-size:12.5px;color:#5a4d70;min-height:34px}
</style></head><body>
<canvas id="c"></canvas>
<div class="bar"><span id="st">Prophase</span><b id="chr">2n = 4 chromosomes</b></div>
<div class="btns" id="btns"></div>
<p class="note" id="note"></p>
<script>
const STAGES=[
  {n:'Interphase',c:'DNA replicates (S phase)',d:'Chromatin duplicates inside the intact nuclear envelope before division starts.'},
  {n:'Prophase',c:'Chromosomes condense',d:'Condensed X-shaped sister chromatids appear; nuclear membrane breaks down and spindle fibers grow.'},
  {n:'Metaphase',c:'Aligned at equator',d:'Spindle fibers attach to centromeres and line all chromosomes cleanly along the metaphase plate.'},
  {n:'Anaphase',c:'Chromatids pulled apart',d:'Spindle fibers shorten, pulling identical sister chromatids toward opposite poles of the cell.'},
  {n:'Telophase',c:'2 nuclei reform',d:'New nuclear envelopes form around each pole as the cleavage furrow pinches the cell into two identical 2n cells.'}
];
let cur=1,prog=1,anim=0;
const cv=document.getElementById('c'),g=cv.getContext('2d'),btns=document.getElementById('btns');
STAGES.forEach((s,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+s.n;b.onclick=()=>{cur=i;prog=0;sync();};btns.appendChild(b);});
function sync(){[...btns.children].forEach((b,i)=>b.className=i===cur?'on':'');document.getElementById('st').textContent=STAGES[cur].n;document.getElementById('chr').textContent=STAGES[cur].c;document.getElementById('note').textContent=STAGES[cur].d;}
sync();
function draw(ts){
  const dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth||340,h=230;
  if(cv.width!==w*dpr){cv.width=w*dpr;cv.height=h*dpr;}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  prog=Math.min(1,prog+0.035);const t=ts*0.002,cx=w/2,cy=h/2;
  const pinch=cur===4?prog*34:0,spread=cur===3?prog*54:(cur===4?58:0);
  g.fillStyle='#d8f1c8';g.strokeStyle='#3d2f52';g.lineWidth=3;
  if(cur===4&&prog>0.5){
    [-46,46].forEach(dx=>{g.beginPath();g.ellipse(cx+dx,cy,56,64,0,0,7);g.fill();g.stroke();});
  }else{
    g.beginPath();g.ellipse(cx,cy,96+spread*0.25,74-pinch*0.4,0,0,7);g.fill();g.stroke();
  }
  if(cur===0||(cur===1&&prog<0.7)){
    g.save();g.setLineDash(cur===1?[6,5]:[]);g.fillStyle='#e6dafa';g.beginPath();g.arc(cx,cy,44,0,7);g.fill();g.stroke();g.restore();
  }
  if(cur===4){
    [-46,46].forEach(dx=>{g.fillStyle='#e6dafa';g.beginPath();g.arc(cx+dx,cy,28*prog,0,7);g.fill();g.stroke();});
  }
  // Centrosomes & spindle fibers
  if(cur>=1&&cur<=3){
    const px=84;
    [-px,px].forEach(dx=>{g.fillStyle='#ffd877';g.beginPath();g.arc(cx+dx,cy,6,0,7);g.fill();g.stroke();});
    g.strokeStyle='rgba(91,143,214,0.55)';g.lineWidth=1.5;
    [-34,-11,11,34].forEach(dy=>{
      g.beginPath();g.moveTo(cx-px,cy);g.quadraticCurveTo(cx,cy+dy*1.2,cx+px,cy);g.stroke();
    });
  }
  // 4 Chromosomes
  const cols=['#f2766b','#5b8fd6','#45b8ac','#b195e0'];
  [-32,-10,12,34].forEach((dy,i)=>{
    const col=cols[i];g.strokeStyle=col;g.lineWidth=4;g.lineCap='round';
    if(cur===0){
      g.beginPath();g.moveTo(cx-20+i*10,cy+dy*0.5);g.bezierCurveTo(cx-5,cy+dy+Math.sin(t+i)*5,cx+12,cy-dy*0.4,cx+18-i*6,cy+dy*0.4);g.stroke();
    }else if(cur===1){
      const ox=Math.cos(i*1.7+t*0.3)*22,oy=Math.sin(i*2.1)*24;
      g.beginPath();g.moveTo(cx+ox-6,cy+oy-8);g.lineTo(cx+ox+6,cy+oy+8);g.moveTo(cx+ox+6,cy+oy-8);g.lineTo(cx+ox-6,cy+oy+8);g.stroke();
    }else if(cur===2){
      const y=cy+dy;
      g.beginPath();g.moveTo(cx-5,y-8);g.lineTo(cx+5,y+8);g.moveTo(cx+5,y-8);g.lineTo(cx-5,y+8);g.stroke();
      g.fillStyle='#3d2f52';g.beginPath();g.arc(cx,y,2.5,0,7);g.fill();
    }else{
      const y=cy+dy*0.75;
      [-spread,spread].forEach(dx=>{
        const s=Math.sign(dx);
        g.beginPath();g.moveTo(cx+dx-s*5,y-6);g.lineTo(cx+dx+s*3,y);g.lineTo(cx+dx-s*5,y+6);g.stroke();
      });
    }
  });
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
</script></body></html>`
    };
  }

  return {
    title: `Interactive ${topic} Lab`,
    caption: 'Adjust variables below and watch the live response curve update.',
    html: `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
body{font:14px/1.4 system-ui,-apple-system,sans-serif;background:#fffdf8;color:#3d2f52;padding:12px;overflow:hidden}
canvas{display:block;width:100%;height:220px;background:#eef6fb;border:2px solid #3d2f52}
.bar{display:flex;justify-content:space-between;background:#3d2f52;color:#fff;padding:7px 12px;font-weight:700;font-size:13px;margin:8px 0}
.bar b{color:#ffd877}
label{display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin:6px 0 2px}
input[type=range]{width:100%;accent-color:#f2766b}
</style></head><body>
<canvas id="c"></canvas>
<div class="bar"><span id="r1">Launch angle: 45°</span><b id="r2">Range: 40.8 m</b></div>
<label><span>Initial speed (v₀)</span><span id="vo">20 m/s</span></label><input id="v" type="range" min="8" max="32" value="20">
<label><span>Angle (θ)</span><span id="ao">45°</span></label><input id="a" type="range" min="15" max="80" value="45">
<script>
const cv=document.getElementById('c'),g=cv.getContext('2d'),vEl=document.getElementById('v'),aEl=document.getElementById('a');
let animT=0;
function draw(){
  const dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth||340,h=220;
  if(cv.width!==w*dpr){cv.width=w*dpr;cv.height=h*dpr;}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  const v0=+vEl.value,deg=+aEl.value,rad=deg*Math.PI/180,gAcc=9.81;
  const vx=v0*Math.cos(rad),vy=v0*Math.sin(rad),T=2*vy/gAcc,R=vx*T,H=vy*vy/(2*gAcc);
  document.getElementById('vo').textContent=v0+' m/s';
  document.getElementById('ao').textContent=deg+'°';
  document.getElementById('r1').textContent='Peak: '+H.toFixed(1)+' m';
  document.getElementById('r2').textContent='Range: '+R.toFixed(1)+' m';
  const gy=h-24,pad=24,scale=Math.min((w-pad*2)/110,(gy-18)/55);
  g.fillStyle='#7fcf7a';g.fillRect(0,gy,w,24);g.fillStyle='#3d2f52';g.fillRect(0,gy,w,2);
  g.strokeStyle='#5b8fd6';g.lineWidth=3;g.beginPath();
  for(let i=0;i<=60;i++){const t=T*i/60,x=pad+vx*t*scale,y=gy-(vy*t-0.5*gAcc*t*t)*scale;if(i===0)g.moveTo(x,y);else g.lineTo(x,y);}
  g.stroke();
  animT=(animT+0.02)%1;const bt=T*animT,bx=pad+vx*bt*scale,by=gy-(vy*bt-0.5*gAcc*bt*bt)*scale;
  g.fillStyle='#f2766b';g.strokeStyle='#3d2f52';g.lineWidth=2;g.beginPath();g.arc(bx,by,7,0,7);g.fill();g.stroke();
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
</script></body></html>`
  };
}

async function generateExperiment(lessonKey, tweakPrompt = '', force = false) {
  const db = loadDB();
  const lesson = db.lessonsCache[lessonKey];
  if (!lesson) throw new Error('Lesson not found. Open a lesson first.');

  const prov = getProvider();
  const cleanTweak = String(tweakPrompt || '').trim().slice(0, 160);

  // Return cached experiment for $0 unless user explicitly tweaks or forces regenerate
  if (!cleanTweak && !force && lesson.experiment && lesson.experiment.html && (lesson.experiment.source === 'ai' || !prov)) {
    return { experiment: lesson.experiment, cached: true, provider: lesson.experiment.provider || lesson.experiment.source || 'builtin' };
  }

  if (!prov) {
    const fb = buildFallbackExperiment(lesson.topic || lesson.title, lesson.subject);
    const record = { ...fb, source: 'builtin', provider: 'builtin', updatedAt: Date.now() };
    if (!cleanTweak) {
      lesson.experiment = record;
      scheduleSave();
    }
    return { experiment: record, cached: false, provider: 'builtin' };
  }

  const info = LEVEL_DESC[lesson.level] || LEVEL_DESC.igcse;
  const systemPrompt = `You design crisp, tactile, compact, self-contained HTML5 interactive science mini-experiments for ${info.name} students (${info.hint}).
Respond using EXACTLY this lightweight format (NO JSON):
TITLE: <short 3-6 word experiment title>
CAPTION: <one crisp sentence telling the student what to drag or click>
\`\`\`html
<!doctype html>
<html>...complete single-file HTML with inline <style> and <script>...</html>
\`\`\`
STRICT RULES FOR THE HTML:
- Keep it compact and clean (under 140 lines total!).
- Fits cleanly inside a compact panel (width 100%, total height <= 410px, body overflow:hidden, padding:10px, margin:0, box-sizing:border-box).
- Palette: warm paper background #fffdf8, deep plum ink #3d2f52, teal #45b8ac, coral #f2766b, butter #ffd877, sky blue #5b8fd6, grass #7fcf7a, lilac #b195e0.
- Use a crisp <canvas> (scaled by window.devicePixelRatio, height 215px-230px, width 100%) or crisp <svg> with live animation or direct manipulation.
- Include a dark readout bar (#3d2f52 background, #fff text, #ffd877 highlighted value) showing live quantitative values or states.
- Include 1 to 3 simple controls (range sliders, play/pause button, or stage buttons) that immediately change the live visual and readout.
- Zero external libraries, zero CDN links, zero network calls, zero fetch/localStorage/alert, zero emojis.
- Scientifically accurate for ${info.name} using US units (mL, M, m/s, °C, etc.).`;

  let userPrompt = `Create a live interactive mini-experiment for the ${lesson.subject} topic: "${lesson.title}" (${info.name}). Make it genuinely visual, hands-on, and memorable.`;
  if (cleanTweak && lesson.experiment && lesson.experiment.html) {
    userPrompt = `Modify this interactive mini-experiment for "${lesson.title}" (${info.name}) according to the student's request: "${cleanTweak}".\n\nExisting HTML:\n${lesson.experiment.html.slice(0, 6000)}`;
  } else if (cleanTweak) {
    userPrompt += ` Specific student request: "${cleanTweak}".`;
  }

  try {
    const text = await callLLMText(systemPrompt, userPrompt, 4200);
    const titleMatch = text.match(/^TITLE:\s*(.+)$/im);
    const capMatch = text.match(/^CAPTION:\s*(.+)$/im);
    const html = sanitizeExperimentHtml(text);
    if (!html || html.length < 180) throw new Error('Incomplete AI experiment HTML');
    const record = {
      title: String((titleMatch && titleMatch[1]) || `Interactive ${lesson.title}`).trim().slice(0, 64),
      caption: String((capMatch && capMatch[1]) || 'Adjust the controls to explore how this system responds.').trim().slice(0, 140),
      html,
      source: 'ai',
      provider: prov.name,
      tweak: cleanTweak || null,
      updatedAt: Date.now()
    };
    if (!cleanTweak) {
      lesson.experiment = record;
      scheduleSave();
    }
    return { experiment: record, cached: false, provider: prov.name };
  } catch (err) {
    console.warn('[ai] Experiment generation failed, falling back:', err.message);
    const fb = buildFallbackExperiment(lesson.topic || lesson.title, lesson.subject);
    const record = { ...fb, source: 'builtin', provider: 'builtin', updatedAt: Date.now() };
    return { experiment: record, cached: false, provider: 'builtin', warning: 'AI experiment failed; loaded built-in interactive lab.' };
  }
}

module.exports = {
  getProvider,
  normalizeKey,
  sanitizeHtml,
  generateLesson,
  generatePracticePack,
  generateExperiment
};
