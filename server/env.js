'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Lightweight zero-dependency .env loader.
 * Loads key=value pairs from project root .env without overwriting existing process.env vars.
 */
function loadEnv(rootDir) {
  const envPath = path.join(rootDir || process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch (err) {
    console.warn('[env] Failed reading .env:', err.message);
  }
}

module.exports = { loadEnv };
