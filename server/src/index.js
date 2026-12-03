/*
 * index.js - entry point of the Banana Rush API server.
 *
 * Architecture (distributed):
 *   React SPA (browser) --HTTP/JSON--> this Express API --SQL--> MySQL
 *                                             |
 *                                             +--HTTPS/JSON--> Banana API (PHP, external server)
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import express from 'express';
import session from 'express-session';
import MySQLStoreFactory from 'express-mysql-session';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { config } from './config.js';
import { initDatabase } from './db.js';
import authRoutes, { SESSION_COOKIE } from './routes/auth.js';
import gameRoutes from './routes/game.js';
import scoreRoutes from './routes/scores.js';
import { sseHandler, registerSseListener } from './realtime/sse.js';
import { registerStatsListener } from './listeners/statsListener.js';
import { registerLogListener } from './listeners/logListener.js';

async function main() {
  const pool = await initDatabase();
  console.log(`[db] connected to MySQL database "${config.db.database}"`);

  const app = express();
  if (config.isProd) app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  // --- Sessions (virtual identity) -------------------------------------------
  // Session data lives in MySQL; the browser only holds a signed random session id.
  const MySQLStore = MySQLStoreFactory(session);
  const sessionStore = new MySQLStore({ createDatabaseTable: true }, pool);

  app.use(
    session({
      name: SESSION_COOKIE,
      secret: config.sessionSecret,
      store: sessionStore,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true, // JavaScript in the page cannot read the cookie (mitigates XSS theft)
        sameSite: 'lax', // not sent on cross-site POSTs (mitigates CSRF)
        secure: config.isProd, // HTTPS only in production
        maxAge: 1000 * 60 * 60 * 24, // 1 day
      },
    })
  );

  // --- Event listeners (event-driven) ----------------------------------------
  registerLogListener();
  registerStatsListener();
  registerSseListener();

  // --- REST API -----------------------------------------------------------------
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);
  app.use('/api/game', gameRoutes);
  app.use('/api/scores', scoreRoutes);
  app.get('/api/events', sseHandler);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // --- Serve the built React app in production -------------------------------
  const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
  if (existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res) => res.sendFile('index.html', { root: clientDist }));
  }

  // --- Central error handler ---------------------------------------------------
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('[error]', err);
    res.status(500).json({ error: 'Something went wrong on the server' });
  });

  app.listen(config.port, () => console.log(`[http] API listening on http://localhost:${config.port}`));
}

main().catch((err) => {
  console.error('[startup] failed:', err.message);
  if (err.code === 'ECONNREFUSED') {
    console.error('Is MySQL running? Start WAMP (or your MySQL service) and check server/.env');
  }
  process.exit(1);
});
