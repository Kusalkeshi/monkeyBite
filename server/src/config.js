
import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

export const config = {
  port: Number(process.env.PORT) || 5000,
  isProd,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3308,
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
