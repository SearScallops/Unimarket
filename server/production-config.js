'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { isIP } = require('node:net');
const { verificationKey } = require('./auth-rules');

function validateConfig(env = process.env, { mailMode, filesystem = fs, root = path.join(__dirname, '..') } = {}) {
  const fail = name => { throw new Error(`Invalid configuration: ${name}.`); };
  const mode = env.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(mode)) fail('NODE_ENV');
  const port = env.PORT ?? '3000';
  if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) fail('PORT');
  const production = mode === 'production';
  if (!production) return { port: Number(port), production };
  let origin, database;
  try { origin = new URL(env.UNIMARKET_PUBLIC_ORIGIN); } catch { fail('UNIMARKET_PUBLIC_ORIGIN'); }
  if (origin.protocol !== 'https:' || origin.origin !== env.UNIMARKET_PUBLIC_ORIGIN) fail('UNIMARKET_PUBLIC_ORIGIN (canonical HTTPS origin required)');
  try { database = new URL(env.DATABASE_URL); } catch { fail('DATABASE_URL'); }
  if (!['postgres:', 'postgresql:'].includes(database.protocol) || !database.hostname || database.pathname.length < 2 || !database.username) fail('DATABASE_URL');
  try { verificationKey(env); } catch { fail('UNIMARKET_CODE_SECRET'); }
  // Detect obvious placeholders; entropy itself cannot be proven by validation.
  if (new Set(env.UNIMARKET_CODE_SECRET.toLowerCase()).size < 8) fail('UNIMARKET_CODE_SECRET (generate a random key)');
  try { if (mailMode(env) !== 'email') fail('email delivery'); } catch { fail('email delivery'); }
  if (env.UNIMARKET_PROXY_MODE !== 'local') fail('UNIMARKET_PROXY_MODE (local required)');
  // A persistent pre-provisioned directory, outside the repository and public tree.
  let uploadDir;
  try {
    if (!env.UNIMARKET_UPLOAD_DIR || !path.isAbsolute(env.UNIMARKET_UPLOAD_DIR)) fail('UNIMARKET_UPLOAD_DIR');
    uploadDir = filesystem.realpathSync(env.UNIMARKET_UPLOAD_DIR);
    const repo = filesystem.realpathSync(root);
    const relative = path.relative(repo, uploadDir);
    const reverse = path.relative(uploadDir, repo);
    const inside = p => p === '' || (!path.isAbsolute(p) && p !== '..' && !p.startsWith('..' + path.sep));
    if (inside(relative) || inside(reverse) || !filesystem.statSync(uploadDir).isDirectory()) fail('UNIMARKET_UPLOAD_DIR');
    filesystem.accessSync(uploadDir, fs.constants.R_OK | fs.constants.W_OK | fs.constants.X_OK);
  } catch { fail('UNIMARKET_UPLOAD_DIR (existing writable directory outside repository required)'); }
  return { production, port: Number(port), host: '127.0.0.1', origin: origin.origin, uploadDir };
}

// The local TLS proxy MUST overwrite these headers, not append client values.
// No global Express trust proxy setting: trust applies only at this boundary.
function productionBoundary(config) {
  const host = config.production ? new URL(config.origin).host : null;
  return (req, res, next) => {
    if (!config.production) return next();
    const peer = req.socket?.remoteAddress;
    const address = req.get('x-forwarded-for');
    if (!['127.0.0.1', '::ffff:127.0.0.1'].includes(peer) ||
        req.get('x-forwarded-proto') !== 'https' || req.get('host')?.toLowerCase() !== host ||
        typeof address !== 'string' || !isIP(address) || address.includes('%')) {
      return res.status(403).json({ error: 'Invalid secure proxy request.' });
    }
    req.unimarketClientAddress = address;
    next();
  };
}
module.exports = { validateConfig, productionBoundary };
