/*
 * logListener.js - simple audit log: prints every application event to the console.
 * Demonstrates that several independent listeners can subscribe to the same events.
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { gameEvents, GameEvent } from '../events/gameEvents.js';

export function registerLogListener() {
  for (const eventName of Object.values(GameEvent)) {
    gameEvents.on(eventName, (payload) => {
      const who = payload?.username ? ` user=${payload.username}` : '';
      console.log(`[event] ${new Date().toISOString()} ${eventName}${who}`);
    });
  }
}
