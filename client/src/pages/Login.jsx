// Login form. onChange / onSubmit are DOM events handled by React.
// AI-assisted: generated with Claude (Anthropic), reviewed by the student.
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Monkey from '../components/Monkey.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // focus/blur events on the password inputs make the monkey cover its eyes
  const [hidingEyes, setHidingEyes] = useState(false);
  const eyeEvents = { onFocus: () => setHidingEyes(true), onBlur: () => setHidingEyes(false) };

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser's default full-page form submit
    setError('');
    setBusy(true);
    try {
      await login(username, password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card auth-card">
      <div className="center"><Monkey mood={error ? 'sad' : hidingEyes ? 'shy' : 'wave'} size={140} /></div>
      <h1>Log in</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                 autoComplete="current-password" required {...eyeEvents} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="muted">No account? <Link to="/register">Register</Link></p>
    </div>
  );
}
