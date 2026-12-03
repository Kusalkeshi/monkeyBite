
import { gameEvents, GameEvent } from '../events/gameEvents.js';

const clients = new Set();

/** Express handler for GET /api/events */
export function sseHandler(req, res) {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  res.write('retry: 3000\n\n');

  clients.add(res);
  // 'close' is itself an event: fired when the browser tab disconnects.
  req.on('close', () => clients.delete(res));
}

function broadcast(eventName, data) {
  const message = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(message);
}

export function registerSseListener() {
  gameEvents.on(GameEvent.LEVEL_CLEARED, ({ username, level }) => {
    broadcast('activity', { text: `${username} reached level ${level}`, at: Date.now() });
  });
  gameEvents.on(GameEvent.PUZZLE_SOLVED, ({ username }) => {
    broadcast('activity', { text: `${username} solved a puzzle and won a new life`, at: Date.now() });
  });
  gameEvents.on(GameEvent.GAME_OVER, ({ username, score, bananas, level }) => {
    broadcast('activity', {
      text: `${username} finished on level ${level}: ${bananas} bananas, ${score} points`, at: Date.now(),
    });
    broadcast('leaderboard', { changed: true });
  });

  // Heartbeat comment keeps proxies from closing idle connections.
  setInterval(() => {
    for (const res of clients) res.write(': ping\n\n');
  }, 25_000).unref();
}
