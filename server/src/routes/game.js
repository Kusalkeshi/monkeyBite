/*
 * game.js - game REST endpoints. All require a logged-in user.
 *
 * Anti-cheat design: the puzzle solution from the Banana API is kept in the
 * server-side session and is NEVER sent to the browser until the player has answered.
 * The server also measures the time taken itself instead of trusting the client.
 *
 *   POST /api/game/start   { difficulty }  -> starts a new game
 *   GET  /api/game/state                   -> current game (or null)
 *   GET  /api/game/puzzle                  -> next puzzle image (calls the Banana API)
 *   POST /api/game/hint                    -> narrows the answer down to 3 digits (halves the points)
 *   POST /api/game/answer  { answer }      -> checks the answer (answer = null means time ran out)
 *   POST /api/game/quit                    -> ends the game early
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { fetchPuzzle, BananaApiError } from '../services/bananaApi.js';
import { gameEvents, GameEvent } from '../events/gameEvents.js';
import {
  DIFFICULTIES, isValidDifficulty, isCorrect, isTimedOut, pointsFor, isRanked, losesLifeOnMistake, hintOptions,
} from '../game/scoring.js';

const router = Router();
router.use(requireAuth);

/** What the client is allowed to see about the game (no solution!). */
function publicState(game) {
  if (!game) return null;
  return {
    id: game.id,
    difficulty: game.difficulty,
    timeLimit: DIFFICULTIES[game.difficulty].timeLimit,
    score: game.score,
    lives: game.lives,
    maxLives: DIFFICULTIES[game.difficulty].lives,
    solved: game.solved,
    attempted: game.attempted,
    streak: game.streak,
    bestStreak: game.bestStreak,
    ranked: isRanked(game.difficulty),
  };
}

async function saveProgress(game) {
  await query(
    'UPDATE games SET score = ?, solved = ?, attempted = ?, lives = ?, best_streak = ? WHERE id = ?',
    [game.score, game.solved, game.attempted, game.lives, game.bestStreak, game.id]
  );
}

async function finishGame(req, game) {
  await saveProgress(game);
  await query("UPDATE games SET status = 'finished', ended_at = NOW() WHERE id = ?", [game.id]);
  req.session.game = null;
  gameEvents.emit(GameEvent.GAME_OVER, {
    userId: req.session.userId,
    username: req.session.username,
    gameId: game.id,
    score: game.score,
    solved: game.solved,
    difficulty: game.difficulty,
    ranked: isRanked(game.difficulty),
  });
}

router.post('/start', async (req, res, next) => {
  try {
    const difficulty = req.body?.difficulty ?? 'normal';
    if (!isValidDifficulty(difficulty)) return res.status(400).json({ error: 'Unknown difficulty' });

    // A game left running in this session is marked abandoned (not on the leaderboard).
    if (req.session.game) {
      await query("UPDATE games SET status = 'abandoned', ended_at = NOW() WHERE id = ?", [req.session.game.id]);
    }

    const lives = DIFFICULTIES[difficulty].lives;
    const result = await query('INSERT INTO games (user_id, difficulty, lives) VALUES (?, ?, ?)', [
      req.session.userId, difficulty, lives,
    ]);

    req.session.game = {
      id: result.insertId, difficulty, lives, score: 0, solved: 0, attempted: 0,
      streak: 0, bestStreak: 0, puzzle: null,
    };
    gameEvents.emit(GameEvent.GAME_STARTED, {
      userId: req.session.userId, username: req.session.username, gameId: result.insertId, difficulty,
    });
    res.status(201).json({ game: publicState(req.session.game) });
  } catch (err) {
    next(err);
  }
});

router.get('/state', (req, res) => {
  res.json({ game: publicState(req.session.game) });
});

router.get('/puzzle', async (req, res, next) => {
  try {
    const game = req.session.game;
    if (!game) return res.status(409).json({ error: 'No active game - start one first' });

    // Page refresh: hand back the same puzzle instead of giving a free new one.
    if (game.puzzle) {
      return res.json({
        image: game.puzzle.image, issuedAt: game.puzzle.issuedAt, hint: game.puzzle.hint ?? null, game: publicState(game),
      });
    }

    const { image, solution } = await fetchPuzzle();
    game.puzzle = { image, solution, issuedAt: Date.now(), hint: null };
    res.json({ image, issuedAt: game.puzzle.issuedAt, hint: null, game: publicState(game) });
  } catch (err) {
    if (err instanceof BananaApiError) {
      return res.status(502).json({ error: 'The puzzle service is unavailable, please try again' });
    }
    next(err);
  }
});

router.post('/hint', (req, res) => {
  const game = req.session.game;
  if (!game?.puzzle) return res.status(409).json({ error: 'No puzzle waiting for an answer' });
  // Generated once per puzzle, so asking again cannot reveal more digits.
  game.puzzle.hint ??= hintOptions(game.puzzle.solution);
  res.json({ hint: game.puzzle.hint });
});

router.post('/answer', async (req, res, next) => {
  try {
    const game = req.session.game;
    if (!game?.puzzle) return res.status(409).json({ error: 'No puzzle waiting for an answer' });

    const { solution, issuedAt, hint } = game.puzzle;
    const secondsTaken = (Date.now() - issuedAt) / 1000;
    const answer = req.body?.answer ?? null;

    let correct = false;
    let reason;
    let points = 0;

    if (answer === null) reason = 'timeout';
    else if (isTimedOut(game.difficulty, secondsTaken)) reason = 'too-late';
    else if (isCorrect(answer, solution)) correct = true;
    else reason = 'wrong';

    game.attempted += 1;
    game.puzzle = null;

    if (correct) {
      points = pointsFor({ difficulty: game.difficulty, secondsTaken, streak: game.streak, hintUsed: Boolean(hint) });
      game.score += points;
      game.solved += 1;
      game.streak += 1;
      game.bestStreak = Math.max(game.bestStreak, game.streak);
      gameEvents.emit(GameEvent.PUZZLE_SOLVED, {
        userId: req.session.userId, username: req.session.username, gameId: game.id, points,
        ranked: isRanked(game.difficulty),
      });
    } else {
      if (losesLifeOnMistake(game.difficulty)) game.lives -= 1;
      game.streak = 0;
      gameEvents.emit(GameEvent.PUZZLE_FAILED, {
        userId: req.session.userId, username: req.session.username, gameId: game.id, reason,
      });
    }

    const gameOver = game.lives <= 0;
    const state = publicState(game);
    if (gameOver) await finishGame(req, game);
    else await saveProgress(game);

    res.json({ correct, reason, points, solution, secondsTaken: Math.round(secondsTaken), gameOver, game: state });
  } catch (err) {
    next(err);
  }
});

router.post('/quit', async (req, res, next) => {
  try {
    const game = req.session.game;
    if (!game) return res.status(409).json({ error: 'No active game' });
    const state = publicState(game);
    await finishGame(req, game);
    res.json({ gameOver: true, game: state });
  } catch (err) {
    next(err);
  }
});

export default router;
