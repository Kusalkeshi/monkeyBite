/*
 * config.js - central place for all configuration.
 * Values come from environment variables (.env file) so that secrets such as the
 * database password and session secret are never committed to version control.
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

export const config = {
  port: Number(process.env.PORT) || 5000,
  isProd,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'banana_rush',
  },
  sessionSecret: process.env.SESSION_SECRET || 'dev-only-insecure-secret',
  bananaApiUrl:
    process.env.BANANA_API_URL || 'https://marcconrad.com/uob/banana/api.php?out=json',
};

if (isProd && config.sessionSecret === 'dev-only-insecure-secret') {
  throw new Error('SESSION_SECRET must be set in production');
}
