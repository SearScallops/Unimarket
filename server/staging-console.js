// Temporary fork-only acceptance harness. Never integrate into the release branch.
'use strict';
const crypto = require('node:crypto');
const ORIGIN = 'https://unimarket-k5z9.onrender.com';
const ACCOUNTS = new Set(['unimarket-u5-alpha@patriots.uttyler.edu', 'unimarket-u5-beta@patriots.uttyler.edu']);
function assertStaging(env) {
  const password = env.UNIMARKET_STAGING_PASSWORD;
  let db;
  try { db = new URL(env.DATABASE_URL); } catch { throw Error('Invalid staging configuration.'); }
  if (env.NODE_ENV !== 'production' || env.RENDER !== 'true' || env.UNIMARKET_PROXY_MODE !== 'render' ||
      env.UNIMARKET_PUBLIC_ORIGIN !== ORIGIN || env.UNIMARKET_MAIL_MODE !== 'staging-console' ||
      !/^[a-f0-9]{64}$/.test(password || '') || new Set(password).size < 8 || password === env.UNIMARKET_CODE_SECRET ||
      !env.UNIMARKET_STAGING_DB_NAME || db.pathname !== '/' + env.UNIMARKET_STAGING_DB_NAME) throw Error('Invalid staging configuration.');
  return password;
}
function allowedEmail(email) { return ACCOUNTS.has(email); }
function stagingGate(env) {
  const password = assertStaging(env);
  const hash = s => crypto.createHash('sha256').update(s).digest();
  const expected = hash('Basic ' + Buffer.from('staging:' + password).toString('base64'));
  return (req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const actual = req.get('authorization') || '';
    if (actual.length <= 256 && crypto.timingSafeEqual(hash(actual), expected)) return next();
    res.setHeader('WWW-Authenticate', 'Basic realm="UniMarket isolated acceptance", charset="UTF-8"');
    return res.status(401).json({ error: 'Restricted staging service.' });
  };
}
function proxyFingerprint(req, res) {
  const fingerprint = crypto.createHmac('sha256', assertStaging(process.env)).update(req.unimarketClientAddress).digest('hex');
  res.json({ fingerprint });
}
module.exports = { assertStaging, allowedEmail, stagingGate, proxyFingerprint };
