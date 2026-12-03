
import { gameEvents, GameEvent } from '../events/gameEvents.js';

export function registerLogListener() {
  for (const eventName of Object.values(GameEvent)) {
    gameEvents.on(eventName, (payload) => {
      const who = payload?.username ? ` user=${payload.username}` : '';
      console.log(`[event] ${new Date().toISOString()} ${eventName}${who}`);
    });
  }
}
