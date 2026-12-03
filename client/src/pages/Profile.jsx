// Profile.jsx - the logged-in player's own statistics and recent games.
// Only works with a valid session: the server identifies the user from the cookie.
// AI-assisted: generated with Claude (Anthropic), reviewed by the student.
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Monkey from '../components/Monkey.jsx';

export default function Profile() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/scores/me').then(setData).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted center">Loading…</p>;

  const { stats, history } = data;
  return (
    <div className="card">
      <div className="page-head">
        <Monkey mood="idle" size={110} />
        <h1 className="title">{user.username}</h1>
      </div>
      <div className="stats">
        <div><strong>{stats.gamesPlayed}</strong><span>games played</span></div>
        <div><strong>{stats.bestScore}</strong><span>best score</span></div>
        <div><strong>{stats.totalBananas}</strong><span>bananas eaten</span></div>
        <div><strong>{stats.totalSolved}</strong><span>puzzles solved</span></div>
      </div>
      <h2>Recent games</h2>
      {history.length === 0 ? (
        <p className="muted">You have not finished a game yet.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Date</th><th>Level</th><th>Score</th><th>Bananas</th><th>Puzzles solved</th></tr>
          </thead>
          <tbody>
            {history.map((g) => (
              <tr key={g.id}>
                <td>{new Date(g.startedAt).toLocaleString()}</td>
                <td>{g.level}</td>
                <td><strong>{g.score}</strong></td>
                <td>{g.bananas}</td>
                <td>{g.solved}/{g.attempted}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
