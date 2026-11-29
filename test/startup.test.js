const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { runStartupMigrations, startServer } = require('../server/startup');

function fixture({ listenError } = {}) {
  const events = [];
  const pool = {};
  const server = new EventEmitter();
  const app = { listen(port) {
    events.push(['listen', port]);
    queueMicrotask(() => listenError ? server.emit('error', listenError) : server.emit('listening'));
    return server;
  } };
  return { events, server, options: { app, pool, port: 3001,
    startReservationExpiry(p) { assert.equal(p, pool); events.push('worker'); },
    log: { log() { events.push('log'); } } } };
}

test('startup waits for migrations before listening or starting the worker', async () => {
  const { events, server, options } = fixture();
  let finish;
  const pending = startServer({ ...options, migrate: () => new Promise(resolve => { finish = resolve; }) });
  assert.deepEqual(events, []);
  finish();
  assert.equal(await pending, server);
  assert.deepEqual(events, [['listen', 3001], 'worker', 'log']);
});

test('migration failure prevents the listener and worker from starting', async () => {
  const { events, options } = fixture();
  await assert.rejects(startServer({ ...options, migrate: async () => { throw new Error('migration failed'); } }), /migration failed/);
  assert.deepEqual(events, []);
});

test('listen failure prevents the worker and success log', async () => {
  const err = Object.assign(new Error('port in use'), { code: 'EADDRINUSE' });
  const { events, options } = fixture({ listenError: err });
  await assert.rejects(startServer({ ...options, migrate: async () => {} }), { code: 'EADDRINUSE' });
  assert.deepEqual(events, [['listen', 3001]]);
});

test('required migration is read and executed as one query', async () => {
  const queries = [];
  await runStartupMigrations({ query: async sql => queries.push(sql) }, {
    readFile: async (file, encoding) => {
      assert.match(file, /roommate-messaging\.sql$/);
      assert.equal(encoding, 'utf8');
      return 'SELECT 1; SELECT 2;';
    }
  });
  assert.deepEqual(queries, ['SELECT 1; SELECT 2;']);
});

test('migration query errors propagate without exposing database error text', async () => {
  const err = Object.assign(new Error('sensitive database detail'), { code: '42P01' });
  await assert.rejects(runStartupMigrations({ query: async () => { throw err; } }, {
    readFile: async () => 'SELECT 1;'
  }), e => e.cause === err && e.message === 'Startup migration roommate-messaging.sql failed (42P01).');
});

test('missing migration file prevents execution and fails startup', async () => {
  const err = Object.assign(new Error('file not found'), { code: 'ENOENT' });
  await assert.rejects(runStartupMigrations({ query: async () => assert.fail('must not query') }, {
    readFile: async () => { throw err; }
  }), e => e.cause === err && /ENOENT/.test(e.message));
});
