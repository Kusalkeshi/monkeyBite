// Registration form. Validation here is for convenience; the server validates again.
// AI-assisted: generated with Claude (Anthropic), reviewed by the student.
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Monkey from '../components/Monkey.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // focus/blur events on the password inputs make the monkey cover its eyes
  const [hidingEyes, setHidingEyes] = useState(false);
  const eyeEvents = { onFocus: () => setHidingEyes(true), onBlur: () => setHidingEyes(false) };

  if (user) return <Navigate to="/" replace />;

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setBusy(true);
    try {
      await register(form.username, form.password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card auth-card">
      <div className="center"><Monkey mood={error ? 'sad' : hidingEyes ? 'shy' : 'wave'} size={140} /></div>
      <h1>Create account</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Username
          <input name="username" value={form.username} onChange={handleChange} autoComplete="username"
                 pattern="[A-Za-z0-9_]{3,20}" title="3-20 letters, numbers or underscore" required />
        </label>
        <label>
          Password
          <input name="password" type="password" value={form.password} onChange={handleChange}
                 autoComplete="new-password" minLength={8} required {...eyeEvents} />
        </label>
        <label>
          Confirm password
          <input name="confirm" type="password" value={form.confirm} onChange={handleChange}
                 autoComplete="new-password" minLength={8} required {...eyeEvents} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Register'}</button>
      </form>
      <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    </div>
  );
}
