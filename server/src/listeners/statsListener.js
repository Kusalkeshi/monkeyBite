/*
 * statsListener.js - reacts to GAME_OVER by updating the player's lifetime statistics.
 * The game route does not need to know this happens; it only emits the event.
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { gameEvents, GameEvent } from '../events/gameEvents.js';
import { query } from '../db.js';

export function registerStatsListener() {
  gameEvents.on(GameEvent.GAME_OVER, async ({ userId, score, solved, ranked }) => {
    if (!ranked) return; // practice games do not count
    try {
      await query(
        `INSERT INTO user_stats (user_id, games_played, best_score, total_solved)
         VALUES (?, 1, ?, ?)
         ON DUPLICATE KEY UPDATE
           games_played = games_played + 1,
           best_score   = GREATEST(best_score, VALUES(best_score)),
           total_solved = total_solved + VALUES(total_solved)`,
        [userId, score, solved]
      );
    } catch (err) {
      gameEvents.emit('error', err);
    }
  });
}
