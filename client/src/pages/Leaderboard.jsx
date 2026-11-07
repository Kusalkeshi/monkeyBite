/*
 * Leaderboard.jsx - top 10 scores, updated LIVE.
 * The browser opens an EventSource (Server-Sent Events) to GET /api/events. When the
 * server emits a "leaderboard" event (someone finished a game) we reload the table;
 * "activity" events are shown in the live feed. This is server -> client event handling.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import Monkey from '../components/Monkey.jsx';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function Leaderboard() {
  const [rows, setRows] = useState([]);
  const [feed, setFeed] = useState([]);
  const [live, setLive] = useState(false);
  const [error, setError] = useState('');

  const loadLeaderboard = useCallback(() => {
    api('/scores/leaderboard')
      .then((data) => setRows(data.leaderboard))
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadLeaderboard();

    const source = new EventSource('/api/events');
    source.onopen = () => setLive(true);
    source.onerror = () => setLive(false); // EventSource reconnects automatically
    source.addEventListener('leaderboard', loadLeaderboard);
    source.addEventListener('activity', (event) => {
      const item = JSON.parse(event.data);
      setFeed((prev) => [item, ...prev].slice(0, 8));
    });
    return () => source.close();
  }, [loadLeaderboard]);

  return (
    <div className="grid-2">
      <div className="card">
        <div className="page-head">
          <Monkey mood="happy" size={110} />
          <h1 className="title">Leaderboard</h1>
        </div>
        {error && <p className="error">{error}</p>}
        {rows.length === 0 ? (
          <p className="muted">No finished games yet – be the first!</p>
        ) : (
          <table>
            <thead>
              <tr><th>#</th><th>Player</th><th>Score</th><th>Solved</th><th>Level</th></tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.username}-${r.endedAt}-${i}`}>
                  <td className="rank">{MEDALS[i] ?? i + 1}</td><td>{r.username}</td><td><strong>{r.score}</strong></td>
                  <td>{r.solved}</td><td className="cap">{r.difficulty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="card">
        <h2>Live activity <span className={live ? 'dot on' : 'dot'} title={live ? 'connected' : 'disconnected'} /></h2>
        {feed.length === 0 ? (
          <p className="muted">Waiting for players…</p>
        ) : (
          <ul className="feed">
            {feed.map((f, i) => (
              <li key={`${f.at}-${i}`}>
                <span className="muted">{new Date(f.at).toLocaleTimeString()}</span> {f.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
