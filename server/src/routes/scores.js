/*
 * scores.js - leaderboard (public) and personal history (requires login).
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.get('/leaderboard', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT u.username, g.score, g.bananas, g.solved, g.level, g.ended_at AS endedAt
         FROM games g JOIN users u ON u.id = g.user_id
        WHERE g.status = 'finished' AND g.difficulty <> 'practice'
        ORDER BY g.score DESC, g.ended_at ASC
        LIMIT 10`
    );
    res.json({ leaderboard: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const [stats] = await query(
      'SELECT games_played AS gamesPlayed, best_score AS bestScore, total_solved AS totalSolved, total_bananas AS totalBananas FROM user_stats WHERE user_id = ?',
      [req.session.userId]
    );
    const history = await query(
      `SELECT id, level, score, bananas, solved, attempted, started_at AS startedAt
         FROM games WHERE user_id = ? AND status = 'finished' AND difficulty <> 'practice'
        ORDER BY started_at DESC LIMIT 10`,
      [req.session.userId]
    );
    res.json({
      stats: stats ?? { gamesPlayed: 0, bestScore: 0, totalSolved: 0, totalBananas: 0 },
      history,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
