// Redirects to /login when nobody is logged in.
// Note: this is only for user experience - the real protection is requireAuth on the server.
// AI-assisted: generated with Claude (Anthropic), reviewed by the student.
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="muted center">Loading…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
