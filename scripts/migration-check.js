// Local-only check of the startup migration ledger. No test data is created.
'use strict';
const assert = require('node:assert/strict');
require('dotenv').config({quiet:true});
const pool = require('../server/db');
const {runStartupMigrations} = require('../server/startup');
async function run() {
  assert.equal(process.env.NODE_ENV, 'development');
  const url = new URL(process.env.DATABASE_URL);
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname));
  assert.equal((await pool.query('SELECT current_database() AS name')).rows[0].name, 'unimarket_stabilisation');
  const read = async () => (await pool.query('SELECT filename,checksum,applied_at::text FROM public.unimarket_schema_migrations ORDER BY filename')).rows;
  const before = await read();
  assert.ok(before.some(row => row.filename === 'roommate-messaging.sql' && /^[0-9a-f]{64}$/.test(row.checksum)));
  console.log('PASS startup recorded the roommate migration');
  await Promise.all([runStartupMigrations(pool),runStartupMigrations(pool),runStartupMigrations(pool)]);
  assert.deepEqual(await read(),before);
  console.log('PASS three parallel migration runs preserve the existing ledger');
}
run().catch(error => { console.error('Migration check failed:',error.message); process.exitCode=1; }).finally(() => pool.end());
