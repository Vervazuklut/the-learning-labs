'use strict';

const { handleApi } = require('../server/router');

/**
 * Vercel Serverless Function catch-all adapter.
 * Routes /api/* requests to the exact same router used by server/index.js (Render / local).
 */
module.exports = async function handler(req, res) {
  return handleApi(req, res);
};
