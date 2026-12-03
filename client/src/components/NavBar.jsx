// Top navigation bar.
// AI-assisted: generated with Claude (Anthropic), reviewed by the student.
import { useSyncExternalStore } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { isMuted, playSound, setMuted, subscribe } from '../audio/sounds.js';

export default function NavBar({ videoOpen, onToggleVideo }) {
  const muted = useSyncExternalStore(subscribe, isMuted);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function toggleSound(event) {
    setMuted(!muted);
    playSound('pick'); // only heard when sound was just switched on
    event.currentTarget.blur(); // so Enter / Space go back to the game
  }

  function toggleVideo(event) {
    onToggleVideo();
    event.currentTarget.blur();
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand"><span className="brand-icon">🐒</span> Banana Rush</Link>
      <nav>
        <button className="icon-btn" onClick={toggleSound} aria-pressed={!muted}
                title={muted ? 'Turn sound effects on' : 'Turn sound effects off'} aria-label="Sound effects">
          {muted ? '🔇' : '🔊'}
        </button>
        <button className="icon-btn" onClick={toggleVideo} aria-pressed={videoOpen}
                title={videoOpen ? 'Close video' : 'Watch a YouTube video'} aria-label="YouTube video">
          🎬
        </button>
        {user && <NavLink to="/" end>Play</NavLink>}
        <NavLink to="/leaderboard">Leaderboard</NavLink>
        {user && <NavLink to="/profile">Profile</NavLink>}
        {user ? (
          <>
            <span className="muted user-tag">{user.username}</span>
            <button className="btn btn-small btn-ghost" onClick={handleLogout}>Log out</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
