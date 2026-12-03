/*
 * gameEvents.js - the application's event bus (EVENT-DRIVEN PROGRAMMING).
 *
 * Route handlers *emit* events when something happens in the game; independent
 * listeners (see ../listeners) *react* to them. The emitter does not know who is
 * listening, so new behaviour (statistics, logging, real-time push) can be added
 * without changing the game logic (publish/subscribe, loose coupling).
 *
 * Built on Node's EventEmitter: https://nodejs.org/api/events.html
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { EventEmitter } from 'node:events';

export const GameEvent = Object.freeze({
  USER_REGISTERED: 'user:registered',
  USER_LOGGED_IN: 'user:loggedIn',
  USER_LOGGED_OUT: 'user:loggedOut',
  GAME_STARTED: 'game:started',
  LEVEL_CLEARED: 'level:cleared',
  MONKEY_CRASHED: 'monkey:crashed',
  PUZZLE_SOLVED: 'puzzle:solved',
  PUZZLE_FAILED: 'puzzle:failed',
  GAME_OVER: 'game:over',
});

export const gameEvents = new EventEmitter();

// Never let a failing listener crash the server.
gameEvents.on('error', (err) => console.error('[events] listener error:', err));
