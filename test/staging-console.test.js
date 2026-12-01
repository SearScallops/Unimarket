// Temporary fork-only tests.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { assertStaging, allowedEmail, stagingGate } = require('../server/staging-console');
const env = { NODE_ENV:'production', RENDER:'true', UNIMARKET_PROXY_MODE:'render', UNIMARKET_PUBLIC_ORIGIN:'https://unimarket-k5z9.onrender.com', UNIMARKET_MAIL_MODE:'staging-console', UNIMARKET_STAGING_PASSWORD:crypto.randomBytes(32).toString('hex'), UNIMARKET_STAGING_DB_NAME:'isolated', DATABASE_URL:'postgresql://demo:fake@localhost/isolated' };
test('staging mode requires exact origin, platform, isolated database name and strong secret', () => {
  assert.equal(assertStaging(env), env.UNIMARKET_STAGING_PASSWORD);
  for (const bad of [{NODE_ENV:'development'}, {RENDER:'false'}, {UNIMARKET_PUBLIC_ORIGIN:'https://other.onrender.com'}, {UNIMARKET_PROXY_MODE:'local'}, {UNIMARKET_STAGING_PASSWORD:'weak'}, {UNIMARKET_STAGING_DB_NAME:'other'}, {UNIMARKET_MAIL_MODE:'console'}, {UNIMARKET_CODE_SECRET:env.UNIMARKET_STAGING_PASSWORD}]) assert.throws(() => assertStaging({...env,...bad}));
});
test('staging gate requires the correct basic credentials before forwarding requests', () => {
  const gate = stagingGate(env);
  for (const [value, expected] of [[undefined,false], ['Basic wrong',false], ['Basic '+Buffer.from('staging:'+env.UNIMARKET_STAGING_PASSWORD).toString('base64'),true]]) {
    let next=false; const headers={}; const res={setHeader(k,v){headers[k]=v;},status(n){this.code=n;return this;},json(){}};
    gate({get:()=>value},res,()=>{next=true;}); assert.equal(next,expected); assert.equal(headers['Cache-Control'],'private, no-store'); if(!expected) assert.equal(res.code,401);
  }
});
test('only the two synthetic acceptance addresses can use console authentication', () => {
  assert.equal(allowedEmail('unimarket-u5-alpha@patriots.uttyler.edu'),true); assert.equal(allowedEmail('unimarket-u5-beta@patriots.uttyler.edu'),true); assert.equal(allowedEmail('someone@uttyler.edu'),false); assert.equal(allowedEmail(null),false);
});
