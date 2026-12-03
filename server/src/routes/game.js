/*
 * game.js - game REST endpoints. All require a logged-in user.
 *
 * Game flow:
 *   1. MONKEY RUN  - the browser runs the monkey game, level by level. Level 1 is very simple;
 *                    eating enough bananas clears the level (POST /level-up) and the next one is
 *                    a little more complex. Each time the monkey hits a wall the browser calls
 *                    POST /crash, which takes one life and banks the bananas eaten.
 *   2. RESCUE      - when no lives are left, the player must solve one Banana API puzzle
 *                    (GET /puzzle, POST /answer). Correct = a new life and back to the run;
 *                    wrong or too slow = game over.
 *
 * Anti-cheat design: lives, score and the puzzle solution live in the server-side session.
 * The solution is NEVER sent to the browser before the player has answered, the server
 * measures the puzzle time itself, and reported bananas are capped at what is physically
 * possible in the time played (see creditedBananas in ../game/scoring.js).
 *
 *   POST /api/game/start                   -> starts a new game on level 1
 *   GET  /api/game/state                   -> current game (or null)
 *   POST /api/game/crash   { bananas }     -> monkey hit a wall: bank bananas, lose a life
 *   POST /api/game/level-up { bananas }    -> level cleared: bank bananas, go to the next level
 *   GET  /api/game/puzzle                  -> rescue puzzle image (only when lives are 0)
 *   POST /api/game/answer  { answer }      -> checks the answer (answer = null means time ran out)
 *   POST /api/game/quit    { bananas }     -> ends the game early
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { fetchPuzzle, BananaApiError } from '../services/bananaApi.js';
import { gameEvents, GameEvent } from '../events/gameEvents.js';
import {
  START_LIVES, LIVES_PER_PUZZLE, MIN_STEP_MS,
  levelSettings, isCorrect, isTimedOut, creditedBananas, pointsForBananas,
} from '../game/scoring.js';

const router = Router();
router.use(requireAuth);

/** What the client is allowed to see about the game (no solution!). */
function publicState(game) {
  if (!game) return null;
  const level = levelSettings(game.level);
  return {
    id: game.id,
    level: game.level,
    levelProgress: game.levelProgress, // bananas already eaten on this level
    bananasToClear: level.bananasToClear,
    score: game.score,
    bananas: game.bananas,
    lives: game.lives,
    maxLives: START_LIVES,
    needsPuzzle: game.lives <= 0, // out of lives: the rescue puzzle is next
    solved: game.solved,
    attempted: game.attempted,
    // settings the browser needs to run the monkey game
    stepMs: level.stepMs,
    minStepMs: MIN_STEP_MS,
    walls: level.walls,
    pointsPerBanana: level.pointsPerBanana,
    timeLimit: level.puzzleTime,
  };
}

/**
 * Adds the bananas eaten since the last report to the score. Capped at what is possible in
 * the time played (see scoring.js) and at what is still left to eat on this level.
 */
function bankBananas(game, reported) {
  const left = levelSettings(game.level).bananasToClear - game.levelProgress;
  const bananas = Math.min(left, creditedBananas(reported, Date.now() - game.runStartedAt));
  game.bananas += bananas;
  game.levelProgress += bananas;
  game.score += pointsForBananas(game.level, bananas);
  return bananas;
}

async function saveProgress(game) {
  await query(
    'UPDATE games SET score = ?, bananas = ?, level = ?, solved = ?, attempted = ?, lives = ? WHERE id = ?',
    [game.score, game.bananas, game.level, game.solved, game.attempted, game.lives, game.id]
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
    bananas: game.bananas,
    solved: game.solved,
    level: game.level,
  });
}

router.post('/start', async (req, res, next) => {
  try {
    // A game left running in this session is marked abandoned (not on the leaderboard).
    if (req.session.game) {
      await query("UPDATE games SET status = 'abandoned', ended_at = NOW() WHERE id = ?", [req.session.game.id]);
    }

    const result = await query('INSERT INTO games (user_id, lives) VALUES (?, ?)', [
      req.session.userId, START_LIVES,
    ]);

    req.session.game = {
      id: result.insertId, level: 1, levelProgress: 0, lives: START_LIVES, score: 0, bananas: 0, solved: 0, attempted: 0,
      runStartedAt: Date.now(), puzzle: null,
    };
    gameEvents.emit(GameEvent.GAME_STARTED, {
      userId: req.session.userId, username: req.session.username, gameId: result.insertId,
    });
    res.status(201).json({ game: publicState(req.session.game) });
  } catch (err) {
    next(err);
  }
});

router.get('/state', (req, res) => {
  res.json({ game: publicState(req.session.game) });
});

router.post('/crash', async (req, res, next) => {
  try {
    const game = req.session.game;
    if (!game) return res.status(409).json({ error: 'No active game - start one first' });
    if (game.lives <= 0) return res.status(409).json({ error: 'No lives left - solve the puzzle first' });

    const banked = bankBananas(game, req.body?.bananas);
    game.lives -= 1;
    game.runStartedAt = Date.now();
    await saveProgress(game);

    gameEvents.emit(GameEvent.MONKEY_CRASHED, {
      userId: req.session.userId, username: req.session.username, gameId: game.id, livesLeft: game.lives,
    });
    res.json({ banked, game: publicState(game) });
  } catch (err) {
    next(err);
  }
});

router.post('/level-up', async (req, res, next) => {
  try {
    const game = req.session.game;
    if (!game) return res.status(409).json({ error: 'No active game - start one first' });
    if (game.lives <= 0) return res.status(409).json({ error: 'No lives left - solve the puzzle first' });

    bankBananas(game, req.body?.bananas);
    // Only move on if the server agrees that every banana of this level has been eaten.
    const cleared = game.levelProgress >= levelSettings(game.level).bananasToClear;
    if (cleared) {
      game.level += 1;
      game.levelProgress = 0;
      gameEvents.emit(GameEvent.LEVEL_CLEARED, {
        userId: req.session.userId, username: req.session.username, gameId: game.id, level: game.level,
      });
    }
    game.runStartedAt = Date.now();
    await saveProgress(game);
    res.json({ cleared, game: publicState(game) });
  } catch (err) {
    next(err);
  }
});

router.get('/puzzle', async (req, res, next) => {
  try {
    const game = req.session.game;
    if (!game) return res.status(409).json({ error: 'No active game - start one first' });
    if (game.lives > 0) return res.status(409).json({ error: 'You still have lives - keep running!' });

    // Page refresh: hand back the same puzzle instead of giving a free new one.
    if (game.puzzle) {
      return res.json({ image: game.puzzle.image, issuedAt: game.puzzle.issuedAt, game: publicState(game) });
    }

    const { image, solution } = await fetchPuzzle();
    game.puzzle = { image, solution, issuedAt: Date.now() };
    res.json({ image, issuedAt: game.puzzle.issuedAt, game: publicState(game) });
  } catch (err) {
    if (err instanceof BananaApiError) {
      return res.status(502).json({ error: 'The puzzle service is unavailable, please try again' });
    }
    next(err);
  }
});

router.post('/answer', async (req, res, next) => {
  try {
    const game = req.session.game;
    if (!game?.puzzle) return res.status(409).json({ error: 'No puzzle waiting for an answer' });

    const { solution, issuedAt } = game.puzzle;
    const secondsTaken = (Date.now() - issuedAt) / 1000;
    const answer = req.body?.answer ?? null;

    let correct = false;
    let reason;

    if (answer === null) reason = 'timeout';
    else if (isTimedOut(game.level, secondsTaken)) reason = 'too-late';
    else if (isCorrect(answer, solution)) correct = true;
    else reason = 'wrong';

    game.attempted += 1;
    game.puzzle = null;

    if (correct) {
      // Rescued: the monkey gets a new life and the run continues.
      game.solved += 1;
      game.lives = LIVES_PER_PUZZLE;
      game.runStartedAt = Date.now();
      gameEvents.emit(GameEvent.PUZZLE_SOLVED, {
        userId: req.session.userId, username: req.session.username, gameId: game.id,
      });
    } else {
      gameEvents.emit(GameEvent.PUZZLE_FAILED, {
        userId: req.session.userId, username: req.session.username, gameId: game.id, reason,
      });
    }

    const gameOver = !correct;
    const state = publicState(game);
    if (gameOver) await finishGame(req, game);
    else await saveProgress(game);

    res.json({ correct, reason, solution, secondsTaken: Math.round(secondsTaken), gameOver, game: state });
  } catch (err) {
    next(err);
  }
});

router.post('/quit', async (req, res, next) => {
  try {
    const game = req.session.game;
    if (!game) return res.status(409).json({ error: 'No active game' });
    if (game.lives > 0) bankBananas(game, req.body?.bananas); // bananas eaten since the last crash
    const state = publicState(game);
    await finishGame(req, game);
    res.json({ gameOver: true, game: state });
  } catch (err) {
    next(err);
  }
});

export default router;
