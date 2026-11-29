'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const crypto = require('node:crypto');
const { validateConfig, productionBoundary } = require('../server/production-config');
const { enforceAuthThrottle } = require('../server/auth-throttle');

function fixture(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'um-config-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const root = path.join(base, 'repo'), upload = path.join(base, 'photos');
  fs.mkdirSync(root); fs.mkdirSync(upload);
  const env = { NODE_ENV: 'production', PORT: '3001', UNIMARKET_PUBLIC_ORIGIN: 'https://market.example', DATABASE_URL: 'postgres://app:private@localhost/market', UNIMARKET_CODE_SECRET: crypto.randomBytes(32).toString('hex'), UNIMARKET_PROXY_MODE: 'local', UNIMARKET_UPLOAD_DIR: upload };
  return { env, root, upload, validate: overrides => validateConfig({ ...env, ...overrides }, { root, mailMode: () => 'email' }) };
}
test('development remains compatible and invalid modes and ports fail early', () => {
  assert.deepEqual(validateConfig({}), { production: false, port: 3000 });
  assert.deepEqual(validateConfig({ NODE_ENV: 'development', PORT: '3001' }), { production: false, port: 3001 });
  for (const port of ['', '0', '-1', '65536', '1.5', 'abc']) assert.throws(() => validateConfig({ PORT: port }), /PORT/);
  assert.throws(() => validateConfig({ NODE_ENV: 'prod' }), /NODE_ENV/);
});
test('valid production configuration binds only to IPv4 loopback and resolves upload storage', t => {
  const f = fixture(t);
  assert.deepEqual(f.validate(), { production: true, host: '127.0.0.1', port: 3001, origin: 'https://market.example', uploadDir: fs.realpathSync(f.upload) });
});
test('production rejects missing, insecure, noncanonical or credential-bearing public origins', t => {
  const f = fixture(t);
  for (const value of [undefined, 'http://market.example', 'https://market.example/', 'https://market.example/path', 'https://user:private@market.example', 'https://market.example?q=1']) assert.throws(() => f.validate({ UNIMARKET_PUBLIC_ORIGIN: value }), /UNIMARKET_PUBLIC_ORIGIN/);
});
test('production requires explicit PostgreSQL URL, random-format code secret and local proxy mode', t => {
  const f = fixture(t);
  for (const value of [undefined, 'mysql://app:private@localhost/market', 'postgres://localhost/', 'postgres://localhost/market']) assert.throws(() => f.validate({ DATABASE_URL: value }), /DATABASE_URL/);
  for (const value of [undefined, 'private', 'a'.repeat(64)]) assert.throws(() => f.validate({ UNIMARKET_CODE_SECRET: value }), /UNIMARKET_CODE_SECRET/);
  assert.throws(() => f.validate({ UNIMARKET_PROXY_MODE: undefined }), /UNIMARKET_PROXY_MODE/);
});
test('production fails closed when email mode is unavailable without leaking provider errors', t => {
  const f = fixture(t);
  for (const mailMode of [() => 'console', () => { throw Error('private credential'); }]) assert.throws(() => validateConfig(f.env, { root: f.root, mailMode }), { message: 'Invalid configuration: email delivery.' });
});
test('production upload directory must exist outside repository and cannot encompass it', t => {
  const f = fixture(t);
  const nested = path.join(f.root, 'uploads'); fs.mkdirSync(nested);
  const file = path.join(f.upload, 'file'); fs.writeFileSync(file, 'test');
  for (const dir of [undefined, 'relative', nested, f.root, path.dirname(f.root), file, path.join(f.upload, 'missing')]) assert.throws(() => f.validate({ UNIMARKET_UPLOAD_DIR: dir }), /UNIMARKET_UPLOAD_DIR/);
});
function request(config, { peer = '127.0.0.1', headers = {} } = {}) {
  const req = { socket: { remoteAddress: peer }, get: name => ({ host: 'market.example', 'x-forwarded-proto': 'https', 'x-forwarded-for': '192.0.2.20', ...headers })[name] };
  const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
  let passed = false; productionBoundary(config)(req, res, () => { passed = true; }); return { req, res, passed };
}
test('only validated local HTTPS proxy requests can supply a client address', () => {
  const config = { production: true, origin: 'https://market.example' };
  for (const options of [{ peer: '192.0.2.1' }, { headers: { 'x-forwarded-proto': 'http' } }, { headers: { 'x-forwarded-proto': 'https,http' } }, { headers: { 'x-forwarded-for': '192.0.2.1, 192.0.2.2' } }, { headers: { 'x-forwarded-for': undefined } }, { headers: { host: 'other.example' } }]) {
    const result = request(config, options); assert.equal(result.passed, false); assert.equal(result.res.code, 403); assert.equal(result.req.unimarketClientAddress, undefined);
  }
  const { req, passed } = request(config); assert.equal(passed, true);
  assert.equal(req.unimarketClientAddress, '192.0.2.20');
  assert.equal(enforceAuthThrottle((kind, ip) => { assert.equal(ip, '192.0.2.20'); return 0; }, 'request', req, {}), true);
});
test('development boundary ignores forwarded identity entirely', () => {
  const { req, passed } = request({ production: false }); assert.equal(passed, true);
  assert.equal(req.unimarketClientAddress, undefined);
  assert.equal(enforceAuthThrottle((kind, ip) => { assert.equal(ip, '127.0.0.1'); return 0; }, 'request', req, {}), true);
});
test('startup passes the configured loopback host to the HTTP listener', async () => {
  const { EventEmitter } = require('node:events');
  const { startServer } = require('../server/startup');
  const server = new EventEmitter();
  const app = { listen(port, host) {
    assert.equal(port, 3001); assert.equal(host, '127.0.0.1');
    queueMicrotask(() => server.emit('listening')); return server;
  } };
  assert.equal(await startServer({ app, pool: {}, port: 3001, host: '127.0.0.1', migrate: async () => {}, startReservationExpiry: () => {}, log: { log() {} } }), server);
});
