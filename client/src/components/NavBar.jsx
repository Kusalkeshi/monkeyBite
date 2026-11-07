// Top navigation bar.
// AI-assisted: generated with Claude (Anthropic), reviewed by the student.
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand"><span className="brand-icon">🐒</span> Banana Rush</Link>
      <nav>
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
