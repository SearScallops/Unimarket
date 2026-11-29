# Package P7: local security regression gate

Run only on the isolated `unimarket_stabilisation` development database, console mail mode, and server on localhost:3001. Do not expose the test server or allow other clients to interact with the synthetic fixtures. Run from the repository root with the same environment as the server. Do not run on production. Use Node 22 and the installed dependencies.

The new `node scripts/security-regression-check.js` check creates two temporary verified students and sessions, confirms their identities against the running server, and uses one synthetic listing and generated PNG images. It checks owner-only metadata writes, cross-origin rejection, file upload ownership, failed replacement integrity, non-active listing restrictions, stale edits, revocation of image URLs, moderation permissions and logout. It cleans up fixture accounts and referenced uploads in a finally block. If interrupted or cleanup fails, inspect only the uniquely tagged `security-qa-` fixture records; do not delete unrelated records. Unreferenced files may require maintenance after crashes.

## Release gate

- `git -c core.whitespace=cr-at-eol diff --check`
- `npm test` and `npm audit`
- `node scripts/smoke-api.js`
- `node scripts/http-hardening-check.js`
- `node scripts/auth-limits-check.js`
- `node scripts/roommate-messaging-check.js`
- `node scripts/migration-check.js`
- `node scripts/auth-maintenance-check.js`
- `node scripts/security-regression-check.js`

Set `UNIMARKET_TEST_ORIGIN=http://localhost:3001` for scripts that honour it. Run checks sequentially. The recovery drill has its own offline procedure in database-recovery.md; do not run it while the server is active. Record actual results before committing. No `.env`, uploaded images, cookies, database dumps or recovery artefacts belong in Git.

Production release remains conditional on real email delivery, TLS and proxy configuration, remote database transport and permissions, persistent storage, encrypted independent backups and a recovery exercise. Local tests are not a penetration test or a guarantee of security.
