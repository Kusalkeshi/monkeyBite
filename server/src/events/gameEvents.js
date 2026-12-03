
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
