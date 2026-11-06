/*
 * db.js - MySQL connection pool and schema initialisation.
 * Uses the mysql2 driver (https://github.com/sidorares/node-mysql2).
 * All queries use placeholders (?) so user input is never concatenated into SQL,
 * which protects against SQL injection.
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { config } from './config.js';

let pool;

/** Creates the database (if missing), the pool and the tables. */
export async function initDatabase() {
  const { host, port, user, password, database } = config.db;

  // 1. Connect without a database so we can create it on first run.
  const admin = await mysql.createConnection({ host, port, user, password });
  await admin.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4`);
  await admin.end();

  // 2. Shared connection pool for the rest of the application.
  pool = mysql.createPool({ host, port, user, password, database, connectionLimit: 10 });

  // 3. Run schema.sql statement by statement.
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  const statements = schema
    .replace(/--.*$/gm, '') // remove comments first (they may contain ';')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const stmt of statements) {
    await pool.query(stmt);
  }
  return pool;
}

export function getPool() {
  if (!pool) throw new Error('Database not initialised - call initDatabase() first');
  return pool;
}

/** Convenience helper: run a parameterised query and return the rows. */
export async function query(sql, params = []) {
  const [rows] = await getPool().query(sql, params);
  return rows;
}
