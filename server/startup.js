const path = require('node:path');
const fs = require('node:fs/promises');

const startupMigrations = ['roommate-messaging.sql'];

// Each migration file is sent as one query. Propagate failures to the caller.
async function runStartupMigrations(pool, { readFile = fs.readFile } = {}) {
  for (const file of startupMigrations) {
    try {
      const sql = await readFile(path.join(__dirname, '..', 'db', file), 'utf8');
      await pool.query(sql);
    } catch (err) {
      throw new Error(`Startup migration ${file} failed (${err.code || err.name || 'Error'}).`, { cause: err });
    }
  }
}

async function startServer({ app, pool, port, startReservationExpiry, log = console,
  migrate = runStartupMigrations }) {
  await migrate(pool);
  // Express returns a Node HTTP server. Observe listen errors, including EADDRINUSE.
  const server = app.listen(port);
  await new Promise((resolve, reject) => {
    const onError = (err) => {
      server.off('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve();
    };
    server.once('error', onError);
    server.once('listening', onListening);
  });
  startReservationExpiry(pool);
  log.log(`UniMarket server running at http://localhost:${port}`);
  return server;
}

module.exports = { runStartupMigrations, startServer };
