/*
 * AuthContext.jsx - holds "who is logged in" for the whole React app (VIRTUAL IDENTITY, client side).
 * On start-up it asks the server GET /api/auth/me; the browser automatically sends the
 * httpOnly session cookie, so the page itself never sees or stores any token or password.
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await api('/auth/login', { method: 'POST', body: { username, password } });
    setUser(data.user);
  }, []);

  const register = useCallback(async (username, password) => {
    const data = await api('/auth/register', { method: 'POST', body: { username, password } });
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
