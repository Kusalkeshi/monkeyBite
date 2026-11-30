/*
 * auth.js - registration, login, logout (VIRTUAL IDENTITY).
 *
 * - Passwords are hashed with bcrypt (salted, deliberately slow) - only the hash is stored.
 * - After login the user id is stored in a server-side session (MySQL "sessions" table);
 *   the browser only receives a signed, httpOnly session-id cookie.
 * - The session id is regenerated at login to prevent session fixation.
 * - Login attempts are rate-limited to slow down brute-force attacks.
 *
 * bcryptjs: https://github.com/dcodeIO/bcrypt.js
 * express-rate-limit: https://github.com/express-rate-limit/express-rate-limit
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import { gameEvents, GameEvent } from '../events/gameEvents.js';

export const SESSION_COOKIE = 'banana.sid';
const BCRYPT_ROUNDS = 12;
// Used when the username does not exist so the response time is the same either way.
const DUMMY_HASH = bcrypt.hashSync('timing-attack-protection', BCRYPT_ROUNDS);

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again in 15 minutes' },
});

function validate(username, password) {
  if (typeof username !== 'string' || !/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return 'Username must be 3-20 characters: letters, numbers or underscore';
  }
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (Buffer.byteLength(password) > 72) {
    return 'Password is too long (bcrypt uses at most 72 bytes)';
  }
  return null;
}

/** Wraps the callback-based session.regenerate in a Promise. */
function startSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = user.id;
      req.session.username = user.username;
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

router.post('/register', async (req, res, next) => {
  try {
    const { username, password } = req.body ?? {};
    const problem = validate(username, password);
    if (problem) return res.status(400).json({ error: problem });

    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    let result;
    try {
      result = await query('INSERT INTO users (username, password_hash) VALUES (?, ?)', [username, hash]);
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Username is already taken' });
      throw err;
    }

    const user = { id: result.insertId, username };
    await startSession(req, user);
    gameEvents.emit(GameEvent.USER_REGISTERED, { userId: user.id, username });
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const [row] = await query('SELECT id, username, password_hash FROM users WHERE username = ?', [username]);
    const ok = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
    // Same message for "no such user" and "wrong password" - do not reveal which usernames exist.
    if (!row || !ok) return res.status(401).json({ error: 'Invalid username or password' });

    const user = { id: row.id, username: row.username };
    await startSession(req, user);
    await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);
    gameEvents.emit(GameEvent.USER_LOGGED_IN, { userId: user.id, username: user.username });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res, next) => {
  const { userId, username } = req.session ?? {};
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie(SESSION_COOKIE);
    if (userId) gameEvents.emit(GameEvent.USER_LOGGED_OUT, { userId, username });
    res.json({ ok: true });
  });
});

router.get('/me', (req, res) => {
  if (!req.session?.userId) return res.status(401).json({ error: 'Not logged in' });
  res.json({ user: { id: req.session.userId, username: req.session.username } });
});

export default router;
