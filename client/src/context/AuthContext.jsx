import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('civicdesk_token')));

  // Restore the session on page load
  useEffect(() => {
    if (!localStorage.getItem('civicdesk_token')) return;
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('civicdesk_token'))
      .finally(() => setLoading(false));
  }, []);

  const handleAuth = useCallback((res) => {
    localStorage.setItem('civicdesk_token', res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const login = useCallback(async (email, password) => handleAuth(await api.post('/auth/login', { email, password })), [handleAuth]);
  const register = useCallback(async (data) => handleAuth(await api.post('/auth/register', data)), [handleAuth]);
  const logout = useCallback(() => {
    localStorage.removeItem('civicdesk_token');
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
