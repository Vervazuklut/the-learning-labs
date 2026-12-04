'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const { runCheck, assertOk, assertEq } = require('../lib/harness');

function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return {
    size: buf.length,
    hash: crypto.createHash('sha256').update(buf).digest('hex').toUpperCase()
  };
}

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function stripJsComments(js) {
  return js
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function listJsFiles(rootDir) {
  const jsDir = path.join(rootDir, 'js');
  if (!fs.existsSync(jsDir)) return [];
  return fs.readdirSync(jsDir)
    .filter((f) => f.endsWith('.js'))
    .sort()
    .map((f) => ({ name: f, path: path.join(jsDir, f) }));
}

function listCssFiles(rootDir) {
  const cssDir = path.join(rootDir, 'css');
  if (!fs.existsSync(cssDir)) return [];
  return fs.readdirSync(cssDir)
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((f) => ({ name: f, path: path.join(cssDir, f) }));
}

async function runStaticChecks(rootDir) {
  const results = [];

  results.push(await runCheck('ST-01', 'Untouched vendor/three.min.js SHA-256 and size', () => {
    const p = path.join(rootDir, 'vendor', 'three.min.js');
    assertOk(fs.existsSync(p), 'Missing vendor/three.min.js');
    const info = sha256File(p);
    assertEq(info.size, 607784, 'vendor/three.min.js size');
    assertEq(info.hash, 'F34446BF875B5FB0DCD93819FFE1D9E182D46634EE855F5D904C6C4AC7CDBC95', 'vendor/three.min.js SHA-256');
    return `size=${info.size}, sha256=${info.hash.slice(0, 12)}...`;
  }));

  results.push(await runCheck('ST-02', 'Untouched preview-option-a.html SHA-256 and size', () => {
    const p = path.join(rootDir, 'preview-option-a.html');
    assertOk(fs.existsSync(p), 'Missing preview-option-a.html');
    const info = sha256File(p);
    assertEq(info.size, 76505, 'preview-option-a.html size');
    assertEq(info.hash, 'E9D23BF32C31A482D5636B666E1A38BBA883663605CE63C65F47ED87D70C667C', 'preview-option-a.html SHA-256');
    return `size=${info.size}, sha256=${info.hash.slice(0, 12)}...`;
  }));

  results.push(await runCheck('ST-03', 'Classic <script> load order in index.html', () => {
    const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    assertOk(!/type\s*=\s*["']module["']/i.test(html), 'index.html must not use type="module"');
    const expected = [
      'vendor/three.min.js',
      'js/icons.js',
      'js/data.js',
      'js/store.js',
      'js/audio.js',
      'js/diagrams.js',
      'js/sobel.js',
      'js/pip3d.js',
      'js/world3d.js',
      'js/pet.js',
      'js/timer.js',
      'js/views-study.js',
      'js/views-campus.js',
      'js/views.js',
      'js/app.js'
    ];
    const srcs = [];
    const rx = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
    let m;
    while ((m = rx.exec(html)) !== null) srcs.push(m[1]);
    assertEq(JSON.stringify(srcs), JSON.stringify(expected), 'Script load order mismatch');
    return `${srcs.length} classic scripts in exact order`;
  }));

  results.push(await runCheck('ST-04', 'No ES module import/export syntax in js/*.js', () => {
    const files = listJsFiles(rootDir);
    const hits = [];
    for (const f of files) {
      const code = stripJsComments(fs.readFileSync(f.path, 'utf8'));
      const m = code.match(/^\s*(import|export)\s+/m);
      if (m) hits.push(`${f.name}: "${m[0].trim()}"`);
    }
    assertEq(hits.length, 0, `Found ES module syntax: ${hits.join(', ')}`);
    return `Scanned ${files.length} JS files cleanly`;
  }));

  results.push(await runCheck('ST-05', 'Required 19 Contract DOM IDs in index.html', () => {
    const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    const requiredIds = [
      'worldStage', 'titleOverlay', 'beginBtn', 'worldHud',
      'hudMapBtn', 'hudTimerBtn', 'hudSearchBtn', 'hudThemeBtn',
      'mapDrawer', 'proximityPrompt', 'roomShell', 'roomTopbar',
      'timerPill', 'authBtn', 'roomContent', 'petDock',
      'timer', 'authModal', 'toastHost'
    ];
    const missing = requiredIds.filter((id) => !new RegExp(`\\bid\\s*=\\s*["']${id}["']`).test(html));
    assertEq(missing.length, 0, `Missing Contract IDs in index.html: ${missing.join(', ')}`);
    return `All ${requiredIds.length} Contract DOM IDs present`;
  }));

  results.push(await runCheck('ST-06', 'Zero emojis in index.html, css/*.css, and js/*.js', () => {
    const targets = [
      { name: 'index.html', path: path.join(rootDir, 'index.html') },
      ...listCssFiles(rootDir),
      ...listJsFiles(rootDir)
    ];
    const rx = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;
    const hits = [];
    for (const t of targets) {
      const text = fs.readFileSync(t.path, 'utf8');
      const m = text.match(rx);
      if (m) hits.push(`${t.name}: ${[...new Set(m)].join(' ')}`);
    }
    assertEq(hits.length, 0, `Emojis found: ${hits.join('; ')}`);
    return `Scanned ${targets.length} source files cleanly`;
  }));

  results.push(await runCheck('ST-07', 'Zero backdrop-filter in css/styles.css', () => {
    const css = stripCssComments(fs.readFileSync(path.join(rootDir, 'css', 'styles.css'), 'utf8'));
    const matches = css.match(/(-webkit-)?backdrop-filter\s*:\s*(?!none\b)[^;}\n]+/gi) || [];
    assertEq(matches.length, 0, `Found backdrop-filter: ${matches.slice(0, 5).join('; ')}`);
    return '0 active backdrop-filter rules';
  }));

  results.push(await runCheck('ST-08', 'Zero blurred box-shadow in css/styles.css', () => {
    const css = stripCssComments(fs.readFileSync(path.join(rootDir, 'css', 'styles.css'), 'utf8'));
    const violations = [];
    const propRx = /(?:box-shadow|--shadow(?:-[a-z0-9-]+)?)\s*:\s*([^;}{]+)/gi;
    let m;
    while ((m = propRx.exec(css)) !== null) {
      const val = m[1].trim();
      if (!val || /^(none|inherit|initial|unset|0)$/i.test(val)) continue;
      const layers = [];
      let depth = 0;
      let start = 0;
      for (let i = 0; i < val.length; i++) {
        if (val[i] === '(') depth++;
        else if (val[i] === ')') depth = Math.max(0, depth - 1);
        else if (val[i] === ',' && depth === 0) {
          layers.push(val.slice(start, i).trim());
          start = i + 1;
        }
      }
      layers.push(val.slice(start).trim());
      for (const layer of layers) {
        if (/^var\(/i.test(layer)) continue;
        const clean = layer
          .replace(/rgba?\([^)]*\)/gi, ' ')
          .replace(/hsla?\([^)]*\)/gi, ' ')
          .replace(/#[0-9a-f]{3,8}/gi, ' ')
          .replace(/var\([^)]*\)/gi, ' ')
          .replace(/\binset\b/gi, ' ');
        const nums = clean.match(/-?\d*\.?\d+(?:px|em|rem)?/g) || [];
        if (nums.length >= 3) {
          const blur = parseFloat(nums[2]);
          if (Number.isFinite(blur) && blur > 0.01) {
            violations.push(`${m[0].slice(0, 60)} (blur=${nums[2]})`);
          }
        }
      }
    }
    assertEq(violations.length, 0, `Blurred shadows found: ${violations.slice(0, 5).join('; ')}`);
    return 'All box-shadows use 0px blur';
  }));

  results.push(await runCheck('ST-09', 'Zero gradients in css/styles.css and js/*.js', () => {
    const targets = [
      ...listCssFiles(rootDir),
      ...listJsFiles(rootDir)
    ];
    const hits = [];
    for (const t of targets) {
      const raw = fs.readFileSync(t.path, 'utf8');
      const m = raw.match(/(?:linear-gradient\s*\(|radial-gradient\s*\(|conic-gradient\s*\(|<linearGradient\b|<radialGradient\b)/gi);
      if (m) hits.push(`${t.name}: ${[...new Set(m)].join(', ')}`);
    }
    assertEq(hits.length, 0, `Gradients found: ${hits.join('; ')}`);
    return '0 CSS/SVG gradients';
  }));

  results.push(await runCheck('ST-10', 'Zero --h per-card hue tints in CSS and JS', () => {
    const targets = [...listCssFiles(rootDir), ...listJsFiles(rootDir)];
    const hits = [];
    for (const t of targets) {
      const text = fs.readFileSync(t.path, 'utf8');
      if (/--h\s*:|var\(\s*--h\b/.test(text)) hits.push(`${t.name}: --h CSS var`);
      if ((t.name === 'data.js' || t.name.startsWith('views')) && /\bhue\s*:/.test(text)) {
        hits.push(`${t.name}: hue property`);
      }
    }
    assertEq(hits.length, 0, `Per-card hue tints found: ${hits.join('; ')}`);
    return '0 --h / hue tint definitions';
  }));

  results.push(await runCheck('ST-11', 'Exact Light (:root) and Dark ([data-theme="dark"]) palette tokens', () => {
    const css = stripCssComments(fs.readFileSync(path.join(rootDir, 'css', 'styles.css'), 'utf8'));
    const rootBlock = (css.match(/:root\s*\{([^}]+)\}/) || [])[1] || '';
    const darkBlock = (css.match(/\[data-theme\s*=\s*["']dark["']\]\s*\{([^}]+)\}/) || [])[1] || '';
    assertOk(rootBlock.length > 0, 'Missing :root CSS token block');
    assertOk(darkBlock.length > 0, 'Missing [data-theme="dark"] CSS token block');

    const lightExpected = {
      '--bg': '#F4F1EA',
      '--bg-well': '#EAE5D9',
      '--surface': '#FCFBF7',
      '--surface-alt': '#F8F6F0',
      '--line': '#DCD6C8',
      '--ink-line': '#0E2148',
      '--ink': '#0E2148',
      '--text': '#1E2430',
      '--muted': '#5F6878',
      '--navy': '#0E2148',
      '--teal': '#0D9482',
      '--teal-bright': '#14C2A3',
      '--amber': '#D98B1C',
      '--amber-bright': '#F2A93B',
      '--coral': '#D65D45'
    };
    const darkExpected = {
      '--bg': '#0C121E',
      '--bg-well': '#080D16',
      '--surface': '#141D2E',
      '--surface-alt': '#192438',
      '--line': '#25334D',
      '--ink-line': '#3B5075',
      '--ink': '#E8EEF8',
      '--text': '#CFD8E6',
      '--muted': '#8796AF',
      '--shadow-ink': '#04070D'
    };

    const mismatches = [];
    for (const [k, v] of Object.entries(lightExpected)) {
      const m = rootBlock.match(new RegExp(`${k}\\s*:\\s*([^;\\n]+)`, 'i'));
      if (!m || m[1].trim().toUpperCase() !== v) {
        mismatches.push(`light ${k}=${m ? m[1].trim() : 'MISSING'} (expected ${v})`);
      }
    }
    for (const [k, v] of Object.entries(darkExpected)) {
      const m = darkBlock.match(new RegExp(`${k}\\s*:\\s*([^;\\n]+)`, 'i'));
      if (!m || m[1].trim().toUpperCase() !== v) {
        mismatches.push(`dark ${k}=${m ? m[1].trim() : 'MISSING'} (expected ${v})`);
      }
    }
    assertEq(mismatches.length, 0, `Palette token mismatches: ${mismatches.join('; ')}`);
    return 'Light & Dark Ligne Claire palettes verified';
  }));

  results.push(await runCheck('ST-12', 'Typography tokens & 15.5px / 1.65 / 64ch body spec', () => {
    const css = stripCssComments(fs.readFileSync(path.join(rootDir, 'css', 'styles.css'), 'utf8'));
    assertOk(/Space Grotesk/i.test(css), 'Missing Space Grotesk font declaration');
    assertOk(/Inter/i.test(css), 'Missing Inter font declaration');
    assertOk(/JetBrains Mono/i.test(css), 'Missing JetBrains Mono font declaration');
    assertOk(/font-size\s*:\s*15\.5px/i.test(css), 'Missing 15.5px body font-size');
    assertOk(/line-height\s*:\s*1\.65\b/i.test(css), 'Missing 1.65 line-height');
    assertOk(/max-width\s*:\s*64ch\b/i.test(css), 'Missing 64ch monograph max-width');
    return 'Typography tokens and 15.5px/1.65/64ch verified';
  }));

  results.push(await runCheck('ST-13', 'Zero .gen-orb spinning AI orbs & zero 4-boxed .stat.card KPIs', () => {
    const css = fs.readFileSync(path.join(rootDir, 'css', 'styles.css'), 'utf8');
    const viewFiles = listJsFiles(rootDir).filter((f) => f.name.startsWith('views'));
    assertOk(!/\.gen-orb\b/.test(css), 'Found .gen-orb in css/styles.css');
    for (const vf of viewFiles) {
      const txt = fs.readFileSync(vf.path, 'utf8');
      assertOk(!/gen-orb/.test(txt), `Found gen-orb in ${vf.name}`);
      assertOk(!/class=["'][^"']*\bstat\s+card\b/.test(txt), `Found boxed .stat.card KPI in ${vf.name}`);
    }
    return '0 .gen-orb and 0 .stat.card KPI boxes';
  }));

  results.push(await runCheck('ST-14', 'DATA integrity: 8 topics, 9 sims, 4 rooms, 12 elements, 19+ Qs across all 8 topics', () => {
    const dataPath = path.join(rootDir, 'js', 'data.js');
    const code = fs.readFileSync(dataPath, 'utf8');
    const sandbox = { window: {} };
    vm.runInNewContext(code, sandbox, { filename: 'js/data.js' });
    const DATA = sandbox.window.DATA;
    assertOk(DATA, 'window.DATA not defined');
    assertEq(DATA.topics.length, 8, 'DATA.topics.length');
    assertEq(DATA.sims.length, 9, 'DATA.sims.length');
    assertEq(DATA.rooms.length, 4, 'DATA.rooms.length');
    assertEq(DATA.elements.length, 12, 'DATA.elements.length');
    assertOk(DATA.questions.length >= 19, `Expected >=19 questions, got ${DATA.questions.length}`);
    const counts = {};
    for (const t of DATA.topics) counts[t.id] = 0;
    for (const q of DATA.questions) {
      if (counts[q.topic] !== undefined) counts[q.topic]++;
    }
    const zeroTopics = Object.entries(counts).filter(([, n]) => n < 1).map(([id]) => id);
    assertEq(zeroTopics.length, 0, `Topics missing quiz questions: ${zeroTopics.join(', ')}`);
    return `${DATA.topics.length} topics, ${DATA.questions.length} questions, all 8 topics covered`;
  }));

  return results;
}

module.exports = { runStaticChecks };
